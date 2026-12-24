# RAG Document Parser — interview prep

Evidence baseline: project history through commit `10a511b`. Repository links are relative to this document. Proposed designs are labeled as such. A recorded benchmark is an observation under its fixture and hardware conditions. Authorship below means Git attribution unless explicitly confirmed.

## 1. Project snapshot

**Elevator pitch.** A document question-answering workspace that ingests PDFs, DOCX, Markdown, and text, retrieves relevant passages with keyword and semantic search, and streams an answer with citations. The user can narrow retrieval to one document and open a PDF citation at its source page. The local implementation includes document lifecycle management, a provider adapter, retrieval evaluation, and reproducible browser checks. [README.md](README.md), [routes.py — upload_document, query_document_stream](app/api/routes.py), [pdf-viewer.js — PdfViewer](frontend/app/pdf-viewer.js)

**30 seconds.** “This is a document Q&A app for someone who needs to check an answer against the original source. I can upload a document and watch ingestion progress. A question combines keyword and vector retrieval, optionally reranks the passages, and streams a cited answer. The held-out passage benchmark improved from 12 to 15 complete cases out of 16 with reranking, at a measurable CPU cost. That is a retrieval result on synthetic documents.”

**Two minutes.** “Imagine a team with a pile of manuals. Finding the right passage is a separate problem from writing the answer. This project exposes both steps. Upload checks the file, hashes the exact bytes, extracts text and embeds chunks, and keeps the original separately so citations can reopen the PDF. A repeated upload returns the existing document. A changed file with the same name requires explicit replacement. At query time the server can rewrite a follow-up using recent messages. It looks up candidate passages with BM25 and dense vectors, combines their ranks, and can rerank a larger pool with a cross-encoder. It gives the model numbered excerpts and maps citation numbers back to file and page metadata. The client receives tokens over SSE and can show the original page. The offline eval checks which passages were retrieved, and the browser fixture checks the integration with deterministic generation. The deployment design is deliberately small: one worker, local persistent storage and process-local jobs, cache, and rate limits. The highest-priority changes before public use would be authentication, document-level authorization, and stronger storage and job durability.” [ingestion.py — ingest_document](app/services/ingestion.py), [query.py — rewrite_question, stream_query](app/services/query.py), [retrieval.py — retrieve](app/services/retrieval.py), [tuning_report.md](eval/tuning_report.md), [README.md](README.md)

**Problem and flows.** [INFERRED] The target is a reader who needs traceable answers from their own document collection. Keyword search helps with literal identifiers, and embeddings help with paraphrases. Citations preserve a path back to evidence. Key flows are upload/job polling → scope selection → streamed answer → PDF page, plus replace/delete and feedback. Actual users, original motivation, and intended deployment audience: [UNKNOWN - ASK ME] U1. [Workspace](frontend/app/page.js), [hybrid_query](app/services/hybrid_search.py), [route definitions](app/api/routes.py)

**Size.** Roughly 3,950 nonblank lines across 40 app/test/script/eval source files counted under `app/`, `frontend/app/`, `tests/`, `scripts/`, and `eval/`. That includes about 1,420 Python backend lines across 16 files, 530 frontend JS/MJS/CSS lines across six files, and 1,360 Python test lines. The backend has eight implementation modules under `app/services/`. Entry points and ancillary frontend tests and browser scripts are outside that count. The main languages are Python, JavaScript and CSS, with YAML infrastructure. [Backend](app), [Frontend](frontend/app), [Tests](tests), [Scripts](scripts), [Eval](eval)

## 2. Tech stack and the “why”

Every motivation in this table is **[INFERRED]**. Personal reasons are [UNKNOWN - ASK ME] U2.

| Choice | Use and evidence | Likely justification, alternative, and trade-off |
|---|---|---|
| Python, FastAPI, Pydantic, Uvicorn | Typed HTTP routes, ASGI streaming, validation. [main.py](main.py), [QueryRequest](app/api/routes.py) | Python keeps inference and API code together. Flask offers a leaner framework with more validation wiring. Django brings mature auth/ORM but more project machinery. Sync ML work still consumes CPU and threads. |
| Next.js, React, Tailwind | App Router workspace, state, styling, deferred viewer. [package.json](frontend/package.json), [Workspace](frontend/app/page.js), [globals.css](frontend/app/globals.css) | React makes streams, jobs and dialogs composable. Vite plus React would fit this client-heavy app with fewer server/build conventions. CSS Modules could supply locally scoped styles without a framework. |
| Chroma PersistentClient | Embeddings, passages and filters. [VectorStore](app/database/vector_store.py) | Embedded setup avoids a separate search service. Postgres/pgvector can combine transactional metadata with vectors. A dedicated vector service can scale search separately at greater operating cost. |
| SQLite, stdlib sqlite3 | Feedback upsert; no ORM. [record_feedback](app/api/routes.py) | Small single-service SQL workload. PostgreSQL improves concurrent writes and operational access. An ORM helps with growing schemas and migrations, at a cost in abstraction. |
| pdfplumber, zip/XML, UTF-8 | Document parsing. [extract_document](app/services/extraction.py) | Local text extraction keeps ingestion self-contained. OCR or a managed document processor adds scanned and complex layout coverage with higher latency, expense or data-sharing requirements. |
| Sentence Transformers MiniLM, rank-bm25, CrossEncoder | Local bi-encoder, keyword candidates, local reranker. [get_model](app/services/embedding.py), [hybrid_query](app/services/hybrid_search.py), [retrieve](app/services/retrieval.py) | Lexical and semantic errors differ. Hosted embeddings reduce local resource requirements but introduce traffic, cost and outages. An indexed lexical engine avoids rebuilding BM25 on every request. |
| HTTPX and provider adapters | Gemini, OpenAI and Anthropic requests. [llm.py — _make_request, _request_tokens](app/services/llm.py) | One interface limits provider coupling. SDKs could reduce protocol maintenance but introduce separate dependencies and differences in retry policy. |
| BackgroundTasks, locks, in-memory LRU | Jobs, mutation coordination and answer reuse. [IngestionJobs](app/services/ingestion_jobs.py), [document_lock](app/database/vector_store.py), [_generate](app/services/llm.py) | Minimal operational footprint. Redis plus a durable worker queue would permit multiple replicas and recoverable jobs, with extra failure modes. |
| ReactMarkdown and PDF.js | Render answers and open source pages. [Markdown](frontend/app/page.js), [PdfViewer](frontend/app/pdf-viewer.js) | Accessible source inspection is central. A browser PDF tab is simpler but gives less control over page highlighting and UI integration. |
| Docker Compose, GitHub Actions, Render/Vercel config | Single-worker local packaging, checks, optional hosting. [docker-compose.yml](docker-compose.yml), [workflow](../.github/workflows/rag-ci.yml), [render.yaml](render.yaml), [vercel.json](frontend/vercel.json) | Repeatable local setup and independent UI/API hosting. A managed container platform can strengthen operations at higher complexity. Hosted outcome: U3. |

## 3. Architecture

```mermaid
flowchart LR
  UI[Next.js workspace] -->|HTTP and SSE| API[FastAPI]
  UI --> Local[Browser history and theme]
  API --> Job[In-process ingestion jobs]
  Job --> Ingest[Extraction and embedding]
  Ingest --> Chroma[(Chroma documents)]
  Ingest --> Disk[(Original files)]
  API --> Retrieve[BM25 vector RRF rerank]
  Retrieve --> Chroma
  Retrieve --> Provider[LLM provider adapter]
  API --> Feed[(SQLite feedback)]
  Disk --> API
```

**Module map.** `main.py` assembles CORS, query logs and the router. `app/api/` handles HTTP contracts and request controls. `app/services/` handles extraction, ingestion, jobs, search, embeddings, orchestration and providers. `app/database/vector_store.py` wraps Chroma. `frontend/app/` holds workspace, transport, CSS and PDF viewer. `eval/` contains corpora, ranking harnesses and gates. `tests/` covers backend behavior. `scripts/` contains seed, migration and browser fixture entry points. `docs/phase5/` holds validation artifacts. [main.py](main.py), [routes.py](app/api/routes.py), [docs/phase5/README.md](docs/phase5/README.md)

### Upload and replacement

```mermaid
sequenceDiagram
  participant UI as Workspace
  participant API as FastAPI
  participant J as IngestionJobs
  participant S as Chroma and files
  UI->>API: POST upload background=true
  API->>API: Validate name and size, hash, check duplicate
  API-->>UI: 202 job ID or 200 duplicate or 409 conflict
  API->>J: Run background task after response
  J->>J: Extract, chunk, embed
  J->>S: Recheck under lock, replace if requested, upsert and commit file
  UI->>API: GET job ID until terminal
  API-->>UI: Progress or result or failure
```

[upload_document and read_upload](app/api/routes.py), [IngestionJobs.run](app/services/ingestion_jobs.py), [ingest_document and _remove_existing](app/services/ingestion.py)

### Streaming query

```mermaid
sequenceDiagram
  participant UI as Workspace
  participant API as Query routes
  participant R as Retrieval
  participant L as Provider adapter
  UI->>API: POST query/stream with scope and recent messages
  API->>API: Validate and consume IP quota
  API->>L: Optional standalone-question rewrite
  API->>R: Retrieve within requested scope
  R-->>API: Top evidence passages
  API->>L: Grounded prompt
  L-->>API: Tokens or cached answer
  API-->>UI: SSE tokens then final citations and confidence
  API->>API: Record status and elapsed request time
```

[query_arguments and query_document_stream](app/api/routes.py), [QueryLogMiddleware](app/api/query_runtime.py), [stream_query](app/services/query.py), [queryStream](frontend/app/transport.mjs)

### Citation inspection

```mermaid
sequenceDiagram
  participant UI as Citation chip
  participant V as Lazy PDF viewer
  participant A as Download route
  participant S as Registry and files
  UI->>V: Open cited document and page
  V->>A: GET documents/id/file
  A->>S: Resolve registry entry and storage key
  S-->>A: Original bytes
  A-->>V: PDF with inline disposition
  V->>V: Render cited page and highlight matching text if available
```

[PdfViewer](frontend/app/pdf-viewer.js), [get_document_file](app/api/routes.py), [_resolve_document and _stored_path](app/services/ingestion.py)

**Patterns and state.** Routes/services/data access form a layered design. `VectorStore` is a thin repository-style wrapper. `_make_request` and `_extract_text` adapt provider protocols. `QueryLogMiddleware` wraps ASGI sends. React state drives the active workspace and browser storage keeps history by scope and the theme. Jobs, limiter and answer cache live in one backend process. SSE is one-way, and uploads poll jobs. [Workspace](frontend/app/page.js), [QueryRateLimiter](app/api/query_runtime.py), [IngestionJobs](app/services/ingestion_jobs.py), [_generate](app/services/llm.py)

**Spoken architecture answer.** “The browser holds presentation state and recent conversation. FastAPI owns validation and document access. Chroma stores vector-backed passages and metadata, the filesystem holds originals, and feedback is separate SQLite. I deduplicate by byte identity, then extract and embed before taking the lock used to install or replace records. Jobs report stages through polling. At query time the state sent by the browser can resolve a follow-up, but scope remains a separate server-side retrieval filter. Candidate fusion and the reranker pull out evidence before any answer call. The provider sends text that I wrap as SSE, and the final record contains citations resolved from that request's passages. Once I’ve sent a token, switching providers could concatenate incompatible partial answers, so a later failure ends with an error event. This app assumes one worker. To scale it, I would externalize durable document state and jobs before adding replicas.” [ingest_document](app/services/ingestion.py), [query.py](app/services/query.py), [_generate](app/services/llm.py), [docker-compose.yml](docker-compose.yml)

## 4. Database and schema

This is the **application-owned schema**. Chroma's implementation-owned physical tables and indexes vary by installed version and the repo has no app DDL for them. Exact production index settings and storage versions: [UNKNOWN - ASK ME] U4. [requirements.txt](requirements.txt), [VectorStore.collection](app/database/vector_store.py)

| Store | Fields and keys | Relationships and indexes |
|---|---|---|
| Chroma `documents` | String chunk ID generated from source, page and chunk index. Text document. Embedding list of floats, 384 dimensions with configured embedding model. Metadata `source` string, `page` integer, `chunk_index` integer, plus `filename` string and `storage_key` string on new uploads. | Chunk ID identifies upserts. Vector search and metadata predicate `source` use Chroma. No custom app-declared indexes or explicit metric configuration. Logical document listing groups repeated metadata by source. [chunk_text](app/services/chunking.py), [get_model](app/services/embedding.py), [VectorStore](app/database/vector_store.py), [ingest_document](app/services/ingestion.py) |
| Original file store | Opaque UUID hex filename under upload root, byte contents. Legacy registered hash-named files are supported through enumeration. | Repeated chunk metadata maps document to file key. No cross-store foreign key. [ingestion.py — _stored_path](app/services/ingestion.py) |
| SQLite `feedback` | `answer_id TEXT PRIMARY KEY`; `document_id TEXT` nullable; `question TEXT NOT NULL`; `answer TEXT NOT NULL`; `rating TEXT NOT NULL`; `updated_at TEXT NOT NULL`. | PK index. No declared secondary indexes, FK or SQL CHECK. Pydantic limits rating to up/down. Conflict updates rating and timestamp. [record_feedback and AnswerFeedback](app/api/routes.py) |

```mermaid
erDiagram
  LOGICAL_DOCUMENT ||--|{ CHROMA_CHUNK : groups
  LOGICAL_DOCUMENT ||--o| ORIGINAL_FILE : references
  LOGICAL_DOCUMENT o|--o{ FEEDBACK : optional_unenforced_reference
  CHROMA_CHUNK {
    string chunk_id PK
    string source
    string text
    float_array embedding
    int page
    int chunk_index
    string filename
    string storage_key
  }
  ORIGINAL_FILE {
    string storage_key PK
    bytes file_content
  }
  FEEDBACK {
    string answer_id PK
    string document_id
    string question
    string answer
    string rating
    string updated_at
  }
```

**Queries to explain.** `collection.query(query_embeddings=[embedding], n_results=k, where={"source": id})` does filtered nearest-neighbor retrieval. `collection.get(include=["metadatas"])` lists metadata for all chunks and groups in Python, with work proportional to chunk count. `collection.delete(where={"source": id})` removes document chunks. Feedback uses `INSERT … ON CONFLICT(answer_id) DO UPDATE` and parameters. A proposed feedback report, `SELECT rating, COUNT(*) FROM feedback WHERE document_id = ? GROUP BY rating`, scans without a supporting document index. [VectorStore.query_chunks/get_all_documents](app/database/vector_store.py), [_remove_existing](app/services/ingestion.py), [record_feedback](app/api/routes.py)

**Data design.** Chunks deliberately repeat filename and storage key. There is no SQL join or classic ORM N+1 in listing, but the full metadata scan costs more than fetching one row per document. SQLite writes use a connection transaction. Chroma and disk use compensation, without a shared transaction. The re-key script needs original bytes to compute exact hashes and defaults to dry run; feedback schema is lazily created without a migration framework. [ingestion.py](app/services/ingestion.py), [scripts/rekey_legacy_documents.py — migrate](scripts/rekey_legacy_documents.py), [record_feedback](app/api/routes.py)

**Spoken SQL answer.** “The bulk storage is a vector-and-text search workload, and Chroma gives that to me locally. Feedback is keyed relational data and SQLite fits this single-worker deployment. For multiple tenants I would first give document ownership and lifecycle a transactional SQL catalog. I could use Postgres with pgvector or keep a separate retrieval index that is rebuilt from that catalog.”

## 5. API design

App-level routes from [main.py](main.py) and [app/api/routes.py](app/api/routes.py). No user authentication required by these handlers. `422` also applies when Pydantic/request parsing rejects a required shape. Unexpected failures can become `500`.

| Method/path | Auth | Input and response | Important statuses |
|---|---|---|---|
| GET `/` | None | Welcome JSON | 200 |
| GET `/health` | None | Chroma status JSON | 200, 503 |
| POST `/upload` | None | Multipart file; optional `background`, `replace`. Completed document descriptor or job ID/progress and Location | 200 including duplicate, 202, 400 invalid name, 409 conflict, 413 size/page limit, 415 type, 422 invalid/empty extraction, 503 jobs full. Late async failures appear in the job result. |
| GET `/jobs/{job_id}` | None | Status/progress with terminal result or error | 200, 404 expired/missing |
| GET `/documents` | None | Array of ID, filename, chunk count inside `documents` | 200 |
| GET `/documents/{document_id}/file` | None | Original bytes, MIME, inline disposition and nosniff | 200, 400 invalid ID, 404 no entry/original |
| DELETE `/documents/{document_id}` | None | Empty body | 204, 400 invalid ID, 404 missing |
| POST `/query` | None | Question, optional scope, bounded chat history. Answer, citations and confidence | 200, 400 blank, 422, 429 with Retry-After, 500 |
| POST `/query/stream` | None | Same input. SSE token, final or error events | 200 after stream starts, 400/422/429 before it starts. Later errors are events. |
| POST `/feedback` | None | Answer ID, optional document ID, question, answer and up/down rating | 204, 422, 500 |
| GET `/docs`, `/docs/oauth2-redirect`, `/redoc`, `/openapi.json` | None | FastAPI's default documentation and schema routes | 200 |

**Defense.** The resource routes handle documents and jobs, while query naturally models a command. Upload retains two modes for synchronous callers and the newer polling client. Repeat bytes are deduplicated; repeated DELETE returns 404 after the first success; same answer ID updates one feedback row. App version metadata is not path versioning. Document listing has no backend pagination. Query IP quotas are process-local. Conflict detail can be an object, validation can return an array, and SSE errors have another envelope. I'd introduce an explicit error contract, server pagination and scoped ownership. [routes.py](app/api/routes.py), [QueryRateLimiter.consume](app/api/query_runtime.py), [errorText](frontend/app/transport.mjs)

## 6. Authentication and authorization

No signup, login, password hashes, sessions, JWTs, refresh/expiry, logout, password reset, OAuth application flow or roles are implemented. The provider API keys authenticate the **server’s outbound requests**. Browser storage contains history and theme, not app login tokens. A document ID is a retrieval selector, not an entitlement. The same access gap affects job status, list, read, query, upload, delete, replace and feedback. FastAPI's default OAuth redirect documentation helper does not implement app login. External gateway/private access: [UNKNOWN - ASK ME] U3. [main.py](main.py), [routes.py](app/api/routes.py), [Workspace](frontend/app/page.js), [_provider_settings](app/services/llm.py)

**What to build first.** Add an identity dependency, a tenant/document ownership catalog and object-level authorization on every lookup including original downloads and jobs. Apply tenant scope to retrieval, deduplication and cache namespaces. Require authorization in tests for both read and mutation. Prefer maintained identity integration over custom password reset. If using cookies, also design CSRF, scope, rotation and cookie flags.

## 7. Security review

Code review only. A current advisory scan, hosted security headers, production proxy settings, and incident history are [UNKNOWN - ASK ME] U5. No exploitation or live scanning was needed to substantiate these design findings.

| Area | Present behavior and gap | Proposed fix |
|---|---|---|
| Access control | File registry prevents arbitrary path lookup. Routes still lack caller identity and ownership, including destructive operations. [routes.py](app/api/routes.py), [_resolve_document](app/services/ingestion.py) | Authorize every operation by tenant and role before reading bytes or chunks. |
| SQL and metadata filters | Feedback binds values. Chroma receives a typed string in a structured equality filter. Main systemic risk is missing ownership filters. [record_feedback](app/api/routes.py), [query_chunks](app/database/vector_store.py) | Preserve parameters and compose server-owned tenant constraints. |
| XSS and file rendering | ReactMarkdown renders answer text, disables images in its component map and uses link handling. PDF.js has `isEvalSupported:false`; files have nosniff but are served inline. [Markdown](frontend/app/page.js), [PdfViewer](frontend/app/pdf-viewer.js), [download](app/api/routes.py) | Keep raw HTML disabled; review URL policy; isolate untrusted document rendering and add CSP and dependency checks. |
| CSRF and CORS | No cookie-auth flow or CSRF tokens. Application defaults to wildcard CORS with credentials permitted in config; Compose supplies local origins and Render config uses wildcard. CORS is a browser policy. [main.py](main.py), [docker-compose.yml](docker-compose.yml), [render.yaml](render.yaml) | Explicit production origins and credential policy. If adding cookie auth, enforce CSRF protections for writes. |
| Request validation | Question is unbounded server-side besides nonblank validation; individual history messages and count are bounded. Query limiter keys by client address, and upload/feedback routes are outside it. [QueryRequest/query_arguments](app/api/routes.py), [QueryRateLimiter](app/api/query_runtime.py) | Add question and aggregate request/token budgets, tenant quotas and trusted-proxy configuration. |
| Upload | Size, PDF page count, filenames, supported types and parsing restrictions exist. Multipart processing precedes route-level checks. Embedding/parse cost is still exposed; files and chunks are separate writes. [read_upload](app/api/routes.py), [extract_document](app/services/extraction.py) | Body limits at ingress, parser isolation, decode budgets, quotas and reconciliation. |
| Secrets and dependencies | Provider credentials come from environment; example values are empty and build context excludes env files. Frontend has lockfile and override; Python requirement ranges are unpinned. A Chroma directory existed in Git history before `e459279`. Its contents were not inspected for sensitive data. [.env.example](.env.example), [.dockerignore](.dockerignore), [package.json](frontend/package.json), [requirements.txt](requirements.txt) | Lock Python dependencies, automate audits, review historical artifacts privately, rotate credentials if exposure is confirmed and keep secrets in managed storage. |
| Headers and logs | File download sets nosniff, stream sets no-cache; app code adds no general CSP/security-header layer. Query logs route/status/time and exception class. Feedback stores full text and prompts can send retrieved text to a provider. [routes.py](app/api/routes.py), [QueryLogMiddleware](app/api/query_runtime.py), [construct_prompt](app/services/query.py) | Set headers at a trusted edge, enforce retention and provider data policy, and add redacted trace IDs. |
| Prompt injection | Untrusted passages are delimited in prompts, with a regression test. Citation parsing validates reference indices rather than entailment. [construct_prompt/parse_citations](app/services/query.py), [test_retrieval_quality.py](tests/test_retrieval_quality.py) | Treat outputs as untrusted, avoid privileged actions, test adversarial passages, and evaluate claim-level grounding. |

**Polished answer.** “Feedback uses SQLite placeholders and separate bound values. Retrieval uses a Chroma metadata equality predicate built by the server. The UI renders through React and ReactMarkdown, with raw HTML disabled, and isolates PDF rendering through PDF.js’s viewer path with evaluation disabled. I would still add a restrictive CSP and object authorization before public exposure. Query filters need tenant checks even when values are safely parameterized.” [record_feedback](app/api/routes.py), [VectorStore.query_chunks](app/database/vector_store.py), [Workspace](frontend/app/page.js), [PdfViewer](frontend/app/pdf-viewer.js)

## 8. Scalability and performance

Recorded local fixture, cached weights, mocked provider, serial CPU workload. **Hybrid** warm p50/p95 41.5/47.1 ms, cold first query 569.5 ms, peak RSS 536.6 MiB. **Rerank-30** warm p50/p95 1,314.2/1,507.7 ms, cold first query 2,112.2 ms, peak RSS 707.8 MiB. Real production traffic and provider-inclusive latency: [UNKNOWN - ASK ME] U6. [latency_results.json](eval/latency_results.json), [benchmark_latency.py](eval/benchmark_latency.py)

**Bottlenecks.** BM25 reads and rebuilds on each query, with a candidate sort. Hybrid search runs inside a shared lock, including query embedding and lexical work; reranking runs outside it. Provider work is blocking I/O, with optional rewrite before retrieval. The LLM cache occurs after retrieval, and concurrent misses can duplicate generation. Downloads read full originals under the lock. Job bytes remain in process memory during processing. [hybrid_query](app/services/hybrid_search.py), [retrieve](app/services/retrieval.py), [stream_query](app/services/query.py), [_generate](app/services/llm.py), [get_document_file](app/services/ingestion.py)

**Cut latency in order.** Measure queue time, embedding, retrieval, reranking, rewrite, provider first token and full response independently. Compare smaller candidate pools or conditional reranking against the held-out gate. Cache/version the lexical index and request embeddings without using shared cross-tenant cache entries. Limit lock scope or serve versioned immutable snapshots. Use a request-wide provider deadline and reuse connections where measurements justify it. Keep lazy model loading, caching, SSE and lazy PDF.js as existing optimizations. [retrieval.py](app/services/retrieval.py), [llm.py](app/services/llm.py), [Workspace](frontend/app/page.js)

**100× spoken answer.** “I would first measure what increased: queries, documents, uploads or concurrent SSE streams. Then move authoritative metadata and permissions into a transactional store, originals into object storage, uploads into durable jobs and quotas into shared infrastructure. I’d put stateless API replicas behind a load balancer only after moving process-local state. Index the catalog by tenant and document, and use persistent lexical/vector indexes. Read replicas help read-heavy workloads after checking consistency; shard by tenant only when measurements justify it. Use a CDN for static assets and controlled signed delivery for originals. Observe queue lag, errors, cache hits and first-token p95 before increasing capacity.” [Current design baseline](README.md), [Docker service topology](docker-compose.yml)

## 9. Deployment and DevOps

| Evidence | What to say |
|---|---|
| [Dockerfile](Dockerfile), [Dockerfile.frontend](Dockerfile.frontend), [docker-compose.yml](docker-compose.yml) | CPU Python backend and Node/Next build, non-root runtimes, loopback ports, one Uvicorn worker, readiness checks, named Chroma/uploads/model-cache volumes. Frontend waits for backend health. |
| [.env.example](.env.example), [.dockerignore](.dockerignore), [transport.mjs](frontend/app/transport.mjs) | Supply provider key only to backend. Browser bundle gets a public API URL at build time. Runtime data and env files are excluded from build context. |
| [CI workflow](../.github/workflows/rag-ci.yml), [eval/check_retrieval.py](eval/check_retrieval.py) | Ubuntu/Python 3.12, CPU Torch, cached pinned model revisions, pytest and offline retrieval gate with blank provider keys. No deploy step visible. Frontend build/browser checks are documented separately. |
| [render.yaml](render.yaml), [frontend/vercel.json](frontend/vercel.json), [seed_on_startup.py](scripts/seed_on_startup.py) | Render/Vercel configuration exists. Render starts one worker after optional sample seeding. A configuration file establishes intent; run history, domain, TLS termination and deployment ownership are U3. |

**Spoken deployment walkthrough.** “I can reproduce the deployment locally: set the environment from the example, set the public browser API address, and build/start Compose. I check the backend health and the frontend, then verify persistence across recreation. CI exercises Python and offline retrieval using cached model weights. For a hosted version I would set provider secrets server-side, set a production origin allowlist, and verify TLS, backups and restore procedures. The hosting manifests show the proposed setup; I would describe an actual live release only after confirming the operational details.” [README.md](README.md), [docker-compose.yml](docker-compose.yml), [CI](../.github/workflows/rag-ci.yml)

**Operations gaps.** Health checks collection access only. JSON request duration logging exists. There is no checked-in alert/SLO, backup schedule, restore drill, staging gate or rollback automation. Volume persistence alone does not provide backup. Actual operating practices: U4/U5/U6. [health](app/api/routes.py), [QueryLogMiddleware](app/api/query_runtime.py), [CI](../.github/workflows/rag-ci.yml)

## 10. Failure cases and edge cases

| Case | Current behavior and impact | Better design |
|---|---|---|
| Chroma unavailable | Health reports 503; queries fail with generic error, including SSE error after start. [health/query routes](app/api/routes.py) | Separate liveness/readiness and add operation error metrics. |
| Provider error or timeout | Retry/fallback before emitted output; after partial output the stream terminates with an error and incomplete output is not cached. Missing/corrupt rewrite can fall back to original question. [llm.py](app/services/llm.py), [rewrite_question](app/services/query.py) | End-to-end deadline, jitter, circuit breaker and clear retry UI. |
| Replacement fails | Snapshot and staged file allow exception compensation; process failure between operations can leave inconsistent states. [ingest_document/_remove_existing](app/services/ingestion.py) | Durable operation journal and restart reconciliation. |
| Concurrent uploads | Recheck under lock preserves duplicate/replace semantics in one process, but embedding work can be duplicated before lock. [ingest_document](app/services/ingestion.py) | Reserve a content hash transactionally before work. |
| Query concurrent with delete | Epoch blocks stale cache reinsertion; in-flight answer already holding passages can still finish. [cache_epoch/_generate](app/services/llm.py), [_retrieve_for_question](app/services/query.py) | Define snapshot semantics and tombstone behavior explicitly. |
| Duplicate feedback or upload | Same answer ID updates rating, same bytes returns existing descriptor. Global ID ownership is absent. [record_feedback](app/api/routes.py), [_check_upload](app/services/ingestion.py) | Scope keys to authenticated principals and define collision behavior. |
| Invalid or huge file | Clear 400/413/415/422 or terminal job error, depending on where the failure occurs. An oversized request can reach the multipart parser. [read_upload/extract_document](app/api/routes.py), [extraction.py](app/services/extraction.py) | Ingress body cap and resource-isolated extraction. |
| Lost worker or expired job | Jobs disappear on restart; polling returns 404 for missing/expired IDs. UI has a polling deadline. [IngestionJobs](app/services/ingestion_jobs.py), [uploadFile](frontend/app/page.js) | Durable status, resumable job IDs and explicit retry semantics. |
| Browser disconnect | Client detects incomplete SSE; no explicit persisted answer resume protocol. [queryStream](frontend/app/transport.mjs) | Bounded upstream cancellation and an explicit resume/error contract. |
| Expired login token | There is no app token. Outbound provider auth errors follow adapter failure behavior. [routes.py](app/api/routes.py), [_retry_delay](app/services/llm.py) | Define login expiry, revoked sessions and appropriate 401/403 responses when auth is added. |

Logs omit raw questions on the explicit query middleware path, but a streamed failure still follows an HTTP 200 start. Count terminal errors separately from HTTP status and use request/job correlation IDs. [QueryLogMiddleware](app/api/query_runtime.py), [query_document_stream](app/api/routes.py)

## 11. Testing and quality

- Backend pytest covers ingestion, lifecycle rollback and path rejection, hybrid/RRF and scope, queries, jobs, retry/fallback/cache, SSE and feedback. Fixtures isolate storage and use deterministic generation. [tests](tests), [conftest.py](tests/conftest.py)
- Node tests cover scope payload construction, fragmented SSE and Retry-After. Playwright covers six viewport/theme combinations with real local API and mocked generation. [query-request.test.mjs](frontend/query-request.test.mjs), [transport.test.mjs](frontend/transport.test.mjs), [Phase 5 report](docs/phase5/README.md)
- Documented result is 50 pytest and 4 frontend tests. Offline gates exercise retrieval; separate live harness exists. Percentage coverage, live response quality and hosted CI run status are [UNKNOWN - ASK ME] U7. [Phase 5 report](docs/phase5/README.md), [run_live_answer_eval.py](eval/run_live_answer_eval.py)
- GitHub workflow currently runs Python tests and retrieval. No dedicated formatter/linter/type-check job is declared. Python type hints and Pydantic are useful but have different purposes; the client is JavaScript. Add frontend tests/build to CI and then exercise owner denial, process crash during replacement, load/cancellation and a larger external held-out corpus. [workflow](../.github/workflows/rag-ci.yml), [requirements.txt](requirements.txt), [frontend/package.json](frontend/package.json)

## 12. Trade-offs and design decisions

All “why” entries are **[INFERRED]**; use U2 to confirm.

| Decision | Alternative | Why, cost, and when to change |
|---|---|---|
| Byte-hash ID | Generated IDs plus hash column | Simple deduplication; collapses filename aliases and changes identity on replacement. Use catalog IDs for stable versions and tenant ownership. [ingestion.py](app/services/ingestion.py) |
| Original file stored separately | Embed bytes in DB, object store | Easy local download; compensation across stores. Move to object storage with durable catalog and recovery. [ingestion.py](app/services/ingestion.py) |
| Fixed 500/50 character chunks | Token/section-aware segmentation | Simple and repeatable; can split concepts. Tune on varied document structures. [chunking.py](app/services/chunking.py) |
| BM25 rebuild on read | Persistent lexical index | Deletion immediately follows source store; high repeated cost. Switch when corpus/query rate grows. [hybrid_search.py](app/services/hybrid_search.py) |
| RRF | Weighted raw scores | Rank fusion avoids much score calibration; discards score magnitudes. Blend only on measured validation. [reciprocal_rank_fusion](app/services/hybrid_search.py) |
| Rerank 30 → 5 | Plain hybrid, smaller pool | Improves held-out evidence coverage on this fixture; much slower on measured CPU. Disable on small hosts or tune per traffic. [retrieve](app/services/retrieval.py), [tuning_report.md](eval/tuning_report.md) |
| SSE answer / job polling | WebSocket, durable event stream | Matches one-way answers and simple job status; polling and no replay. Change if resumption or bidirectional control is needed. [routes.py](app/api/routes.py) |
| Single worker with in-memory state | Redis/shared queue | Simple consistent local state; restart loss and replication unavailable. Externalize state first. [ingestion_jobs.py](app/services/ingestion_jobs.py), [llm.py](app/services/llm.py) |
| Provider fallback before first token | Restart after partial output | Avoids mixed answers; partially emitted requests can fail. Add explicit client restart if useful. [_generate](app/services/llm.py) |
| SQLite feedback and browser history | Central relational conversation DB | Lightweight; local history, no cross-device sync and content retention risk. Add durable scoped history when required. [record_feedback](app/api/routes.py), [Workspace](frontend/app/page.js) |

## 13. Challenges and hardest bugs

These are rehearsal stories inferred from changes and tests, not claims about who personally debugged them. Confirm discovery context, individual involvement and outcomes in U8.

| Story | Situation | Task | Action | Result |
|---|---|---|---|---|
| Document scoping, `b129585` | Optional scope could be conflated with falsy input. | Keep selected-document retrieval isolated. | Treat only null as unscoped and filter both retrievers. | Regression exercises both; this is retrieval isolation only. [test_hybrid_search.py](tests/test_hybrid_search.py) |
| Replacing documents, `283e8c4`, `96de2ce` | A replacement must coordinate chunks and original file bytes. | Protect previous data if a normal write fails. | Recheck under lock, stage the file and retain a compensating snapshot. | Rollback is tested; crash recovery is still the next design step. [test_document_lifecycle.py](tests/test_document_lifecycle.py) |
| Cache freshness, `96de2ce` | An older request can finish after document mutation. | Keep the cache from retaining stale grounded output. | Include epoch/scope/provider and guard writeback by current epoch. | Test covers invalidation and context separation; absolute in-flight freshness is not promised. [llm.py](app/services/llm.py), [test_query_runtime.py](tests/test_query_runtime.py) |
| Reranker misses, `058a528` | Smaller candidate pools can lose useful evidence. | Choose a candidate depth on measured coverage and latency. | Sweep settings in-sample and check a separate held-out corpus. | Selected reranking moved complete evidence from 12/16 to 15/16 held-out. [tuning_report.md](eval/tuning_report.md) |
| Streaming UI, `befd861`, `10a511b` | Stream boundaries, final metadata and scroll-follow must coexist. | Render incremental answers while preserving review position. | Buffer SSE frames, apply final payload, test split data and browser scroll/jump. | Six browser combinations pass with controlled provider. [transport.test.mjs](frontend/transport.test.mjs), [Phase 5 report](docs/phase5/README.md) |

## 14. What I'd change if rebuilding

| Priority | Change | Effort and reason |
|---|---|---|
| P0 | Identity, tenant catalog and authorization everywhere | High. The current public handlers share a corpus. [routes.py](app/api/routes.py) |
| P0 | Edge body/token limits and tenant quotas | Medium. Route checks and process-local query IP limits do not protect every workload. [read_upload](app/api/routes.py), [QueryRateLimiter](app/api/query_runtime.py) |
| P1 | Durable ingest operation state, queue and object storage | High. Supports restart recovery and independent workers. [IngestionJobs](app/services/ingestion_jobs.py), [ingest_document](app/services/ingestion.py) |
| P1 | Persistent lexical index and benchmark-guided reranking | Medium–high. Removes repeated corpus construction and makes the quality/latency budget explicit. [hybrid_query](app/services/hybrid_search.py), [latency results](eval/latency_results.json) |
| P1 | Telemetry and recovery checks | Medium. Track first token, terminal errors, queue lag and restore drills. [QueryLogMiddleware](app/api/query_runtime.py), [workflow](../.github/workflows/rag-ci.yml) |
| P2 | CI build/browser gate, Python lockfile, broader labeled corpus | Medium. Catch client and retrieval regressions with reproducible inputs. [requirements.txt](requirements.txt), [workflow](../.github/workflows/rag-ci.yml), [Phase 5 report](docs/phase5/README.md) |

## 15. My contribution

Project-scoped `git shortlog -sn HEAD -- .` returned **16 commits attributed to Sarthak-2329**. Sample `git blame` attributed 187 lines of ingestion, 280 of query and 266 of the frontend page to that account. One author identity and blame cannot distinguish direct authorship, AI assistance, coauthors, templates, or squash history. [UNKNOWN - ASK ME] U8.

| Evidence | Areas to discuss after confirming your role |
|---|---|
| `2a22783`, `8800778`, `bfccd4e`, `70bcfe2` from Aug–Sep 2026 | Initial parser, query/backend work, frontend integration and hybrid retrieval. Git blame places the hybrid module's opening at `70bcfe2`. |
| `b129585`, `4ae5a4e`, `058a528` | Scope bug, evaluation design, candidate/reranking trade-offs. |
| `283e8c4`, `1948f7f`, `96de2ce` | Hash identity, compensation, durable originals, jobs/streaming, cache and storage hardening. |
| `f7fa128`, `cc0ef22`, `befd861`, `10a511b` | Infrastructure, frontend configuration, workspace and browser validation. |

History shows clustered September work and a December implementation burst. Distinguish your design/review/testing decisions from implementation assistance. FastAPI framework docs, generated npm lockfile and conventional Vercel/Docker config are boilerplate or tooling output; no basis to identify additional copied source from similarity alone. Strong ownership claims require U8. [frontend/vercel.json](frontend/vercel.json), [package-lock.json](frontend/package-lock.json), [main.py](main.py)

## 16. Resume material

Use these only after confirming your role U8.

- Built a document Q&A workspace with scoped hybrid retrieval, streamed answers, and PDF citations that open at the cited page. [retrieve](app/services/retrieval.py), [stream_query](app/services/query.py), [PdfViewer](frontend/app/pdf-viewer.js)
- Evaluated a 30-candidate cross-encoder reranker that increased complete passage coverage from **12/16 to 15/16** on a synthetic held-out set, and measured its CPU latency cost. [tuning_report.md](eval/tuning_report.md), [latency_results.json](eval/latency_results.json)
- Implemented content-hash deduplication, explicit replacement, and cache invalidation for document lifecycle changes. [ingest_document](app/services/ingestion.py), [_generate](app/services/llm.py)
- Added six browser viewport/theme runs and a retrieval regression gate using cached model weights and mocked generation. [Phase 5 report](docs/phase5/README.md), [workflow](../.github/workflows/rag-ci.yml)

**Collect next.** Provider-inclusive first-token and completed p50/p95 from instrumented requests; ingestion pages/minute and failure rate from job stage timestamps; cache hit rate and reranker cost from labeled counters; test coverage using coverage.py and a JS instrumenter; citation support rate from blind annotation per claim; user counts only after defining authenticated active-user windows. Use placeholders such as **[baseline → new p95]** or **[N verified questions]** until measured. [QueryLogMiddleware](app/api/query_runtime.py), [benchmark_latency.py](eval/benchmark_latency.py), [run_live_answer_eval.py](eval/run_live_answer_eval.py)

## 17. Interview Q&A bank

### Core answers

| Interview question | Model answer |
|---|---|
| Why build it? | “The problem it addresses is answering questions over documents while letting a reader verify the source. The project tests retrieval separately from generation.” Confirm personal motivation U1. [README.md](README.md) |
| Explain the architecture. | “Next.js talks to a single FastAPI worker. Ingestion persists chunks in Chroma and originals on disk. Retrieval combines BM25 and vectors, then optionally reranks. The provider adapter streams text and the server maps citations.” [main.py](main.py), [query.py](app/services/query.py), [ingestion.py](app/services/ingestion.py) |
| Why FastAPI? | “[INFERRED] It fit Python model libraries and gave typed request validation and an ASGI stream with little wiring. A batteries-included app might prefer Django, especially if account management were central.” [routes.py](app/api/routes.py) |
| SQL or NoSQL? | “I separated vector search from keyed feedback. I would put ownership and document versions in transactional SQL before scaling tenants.” [VectorStore](app/database/vector_store.py), [record_feedback](app/api/routes.py) |
| How did you design endpoints? | “Document operations are resource-oriented. Upload can return a job resource, and query is a command with both JSON and SSE responses. Error normalization and pagination would be next.” [routes.py](app/api/routes.py) |
| How is auth done? | “The application assumes a trusted local environment. Outbound provider credentials authenticate the backend; incoming document access has no authorization layer. That's my first public-release blocker.” [main.py](main.py), [routes.py](app/api/routes.py) |
| How prevent SQL injection and XSS? | “Bound SQLite values, structured Chroma filters, ReactMarkdown without raw HTML, and PDF.js evaluation disabled. I’d add CSP and tenant authorization in a hosted release.” [routes.py](app/api/routes.py), [page.js](frontend/app/page.js), [pdf-viewer.js](frontend/app/pdf-viewer.js) |
| What about 100× traffic? | “Measure the constrained resource, then externalize job state and document ownership, persist the retrieval indexes and distribute quotas before adding replicas.” [IngestionJobs](app/services/ingestion_jobs.py), [hybrid_query](app/services/hybrid_search.py), [README.md](README.md) |
| How reduce latency? | “The fixture shows reranking dominates CPU latency. Benchmark conditional reranking, persist BM25, instrument first token and consider a shared/versioned retrieval cache.” [latency results](eval/latency_results.json), [retrieve](app/services/retrieval.py) |
| How deploy? | “Run the two Compose services and keep their named volumes. CI gates pytest and offline retrieval. I can describe the Render/Vercel plan from config; actual hosted details need confirmation.” [docker-compose.yml](docker-compose.yml), [workflow](../.github/workflows/rag-ci.yml), [render.yaml](render.yaml) |
| Hardest bug? | “My prepared example is safe replacement. File and vector state can diverge. The code stages replacement, snapshots the predecessor, and compensates on failure. A durable journal would cover crashes.” Confirm role and observed incident U8. [test_document_lifecycle.py](tests/test_document_lifecycle.py) |
| What change first? | “Put authentication and ownership before public access; then move ingest state to a recoverable catalog and queue.” [routes.py](app/api/routes.py), [ingestion_jobs.py](app/services/ingestion_jobs.py) |
| What exactly did you implement? | “I can explain the specific modules below and identify my design, implementation, review and testing work. Git shows one attribution identity; my personal contribution should be phrased using the confirmed facts in U8.” [Module map](#3-architecture) |

### Project-specific probes

| Probe | Model answer |
|---|---|
| Why combine keyword and vector search? | “Literal IDs and paraphrases reward different signals. RRF combines their positions without requiring comparable scores.” [hybrid_query](app/services/hybrid_search.py) |
| Where can reranking fail? | “It can only reorder eligible candidates. A relevant item outside the pool cannot be rescued. Even retained candidates can fall below the final five.” [candidate_pool](app/services/retrieval.py), [tuning_report.md](eval/tuning_report.md) |
| What does complete@5 measure? | “All expected passage labels must match text in the top five. Rank one checks the first returned passage. Neither proves a model answer is correct.” [run_eval.py](eval/run_eval.py), [check_retrieval.py](eval/check_retrieval.py) |
| Why is 40/40 weaker evidence? | “Those cases informed tuning and many reuse question templates. The separate 16 answerable held-out cases are better evidence, with a small synthetic sample caveat.” [README.md](README.md), [tuning_report.md](eval/tuning_report.md) |
| Is high confidence a probability? | “It is a configurable score-band hint, based on reranker score or vector distance. It is not calibrated and is not used as an answer gate.” [retrieval_confidence](app/services/retrieval.py), [answer_from_chunks](app/services/query.py) |
| Can I bypass scope with a follow-up? | “The standalone rewrite changes the search text while scope stays a separate metadata filter in both retrievers. Any unauthenticated caller can choose a different scope, which requires authorization to fix.” [rewrite_question](app/services/query.py), [hybrid_query](app/services/hybrid_search.py) |
| How are citations obtained? | “The prompt numbers chunks. The server parses referenced indices and resolves metadata against this request’s chunk list. Index validity does not prove the claim is entailed.” [construct_prompt/parse_citations](app/services/query.py) |
| Why no OCR? | “The text extractor rejects scanned input with a clear message. OCR would broaden coverage with quality and resource costs.” [extract_text_from_pdf](app/services/extraction.py) |
| Is deduplication by filename? | “It is by SHA-256 of the original bytes. Filename collisions of different bytes require explicit replacement.” [_check_upload/inspect_upload](app/services/ingestion.py) |
| What if two requests upload the same bytes? | “Both can do early work; final registry checks under the single-process lock prevent two commits. I'd reserve the hash before costly preprocessing in a multi-worker design.” [ingest_document](app/services/ingestion.py) |
| How does a cache invalidate in-flight work? | “The epoch is part of the key and is checked before caching. Existing responses may still conclude using earlier passages.” [_generate](app/services/llm.py), [_retrieve_for_question](app/services/query.py) |
| Why not fallback after a token? | “A second provider could send a different continuation and confuse the answer and citations. Complete the failure as an SSE error instead.” [_generate](app/services/llm.py), [query_document_stream](app/api/routes.py) |
| Can you retry background jobs after crash? | “The registry is in memory and there is no durable resume protocol. A queue plus an idempotent operation record would add that feature.” [IngestionJobs](app/services/ingestion_jobs.py) |
| Why not simply open all file paths? | “Downloads resolve a registered document record and opaque storage key. Stored filenames are display metadata with validation. That still needs authorization.” [_stored_path/_resolve_document](app/services/ingestion.py) |
| What if the PDF highlight is missing? | “The viewer still opens the cited page. Highlighting depends on the PDF text layer and normalized text matching.” [PdfViewer](frontend/app/pdf-viewer.js) |
| How do you know the stream finished? | “The client buffers SSE frames and requires the final metadata before EOF. An early close surfaces an error instead of an incomplete final answer.” [queryStream](frontend/app/transport.mjs) |
| What should dashboards show? | “First-token and completion latency, terminal SSE failures, queue lag and saturation, cache hit rate, provider fallback and index health. HTTP status alone misses errors after a stream begins.” [QueryLogMiddleware](app/api/query_runtime.py), [query_document_stream](app/api/routes.py) |
| What data leaves the machine? | “Local parsing and embedding use local document bytes; an enabled external provider can receive the rewrite prompt and retrieved text used to answer. The browser validation uses a deterministic provider fixture.” [construct_prompt/rewrite_question](app/services/query.py), [_make_request](app/services/llm.py), [phase5_fixture.py](scripts/phase5_fixture.py) |

## 18. Code walkthrough cheat sheet

| Read line by line | Explain |
|---|---|
| [main.py — app](main.py) | Middleware registration, route assembly and CORS scope. |
| [routes.py — upload_document, query_document_stream, record_feedback](app/api/routes.py) | HTTP contract boundaries, statuses, SSE, parameterized feedback. |
| [ingestion.py — inspect_upload, ingest_document, _remove_existing](app/services/ingestion.py) | Hashing, lock placement, race check and compensation. |
| [extraction.py — extract_document](app/services/extraction.py) | Format checks, extraction and rejection limits. |
| [vector_store.py — VectorStore](app/database/vector_store.py) | Metadata filters, document aggregation and upsert IDs. |
| [hybrid_search.py — hybrid_query, reciprocal_rank_fusion](app/services/hybrid_search.py) | Per-retriever candidates, rank fusion and scope. |
| [retrieval.py — retrieve, retrieval_confidence](app/services/retrieval.py) | Candidate reranking, optional blend and score bands. |
| [query.py — stream_query, parse_citations](app/services/query.py) | Context assembly, output sequence and source lookup. |
| [llm.py — _request_tokens, _generate](app/services/llm.py) | Provider protocol, deadline trade-offs, fallback, epoch and caching. |
| [page.js — Workspace](frontend/app/page.js) and [transport.mjs — queryStream](frontend/app/transport.mjs) | Request construction, React updates, scope history and stream parsing. |

**Revise.** BM25 and lexical scoring; bi-encoder vs cross-encoder; vector distances and ANN; RRF; precision/recall and complete passage coverage; ASGI and SSE framing; byte-hash idempotency; SQL parameters/indexes; transactional outbox and compensation; cache generation/version semantics; CORS vs CSRF vs authorization; request deadlines and retries; persistent volumes and runner cache reproducibility.

## 19. Open items

- [ ] U1 [UNKNOWN - ASK ME] What prompted the project, who was the intended user, and did anyone actually use it?
- [ ] U2 [UNKNOWN - ASK ME] Which alternatives did you genuinely consider, and what constraints or preferences drove each major decision?
- [ ] U3 [UNKNOWN - ASK ME] Did you deploy the app, on which exact environment, under what domain/TLS/access controls, and what steps did you personally perform?
- [ ] U4 [UNKNOWN - ASK ME] What data volume, Chroma version/configuration, physical index settings, backup and restore practices were used in any real environment?
- [ ] U5 [UNKNOWN - ASK ME] What is the latest dependency/security scan, edge headers/proxy setup and incident history? Was the historical stored Chroma data synthetic or otherwise safe to share?
- [ ] U6 [UNKNOWN - ASK ME] What are actual usage, provider-inclusive latency, throughput, error rate, costs and operational SLOs?
- [ ] U7 [UNKNOWN - ASK ME] Do you have coverage numbers, live answer-quality results or hosted CI evidence?
- [ ] U8 [UNKNOWN - ASK ME] Which commits and artifacts did you design, write, review or validate personally? What assistance did you use, and which bug stories happened as described?

**Handle the hard questions.** Lead with the intended trust boundary when asked about auth. Give the held-out denominator and CPU cost when citing gains. Describe replacement as compensation and process-local jobs as ephemeral. Distinguish mocked integration results from live answer quality. Speak from verified personal contributions rather than inferring sole authorship from blame. [README.md](README.md), [tuning_report.md](eval/tuning_report.md), [Phase 5 report](docs/phase5/README.md), [ingestion.py](app/services/ingestion.py)
