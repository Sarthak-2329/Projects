# Full-Stack RAG Document Parser

A portfolio project demonstrating a production-grade Retrieval-Augmented Generation (RAG) pipeline, built end-to-end over four weeks. Upload PDFs, ask natural-language questions, and get grounded answers with exact citations — powered by **hybrid keyword + semantic search**, a fully evaluated pipeline, and a live deployed demo.

**[🚀 Live Demo](https://your-app.vercel.app)** · **[📖 API Docs](https://your-service.onrender.com/docs)**

> **Note:** The live demo is seeded with a sample document (world geography, space exploration, history, climate, biology) since the free hosting tier doesn't persist uploads across restarts. Upload your own PDFs and they'll be queryable immediately — until the next cold start.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Next.js Frontend (Vercel)               │
│   Upload PDF → Browse Docs → Ask Questions → Cite Sources   │
└───────────────────────────┬─────────────────────────────────┘
                            │  HTTP (CORS-enabled)
┌───────────────────────────▼─────────────────────────────────┐
│                   FastAPI Backend (Render)                   │
│                                                             │
│  POST /upload          POST /query         GET /documents   │
│       │                     │                               │
│  ┌────▼────────────┐  ┌─────▼──────────────────────────┐   │
│  │ Ingestion        │  │ Hybrid Query Pipeline           │   │
│  │ Pipeline         │  │                                 │   │
│  │ PDF → Extract   │  │  Embed question                 │   │
│  │     → Chunk     │  │  ├─ Vector search (ChromaDB)    │   │
│  │     → Embed     │  │  └─ BM25 keyword search         │   │
│  │     → Store     │  │       ↓                         │   │
│  └────────┬────────┘  │  Reciprocal Rank Fusion (k=60)  │   │
│           │           │       ↓                         │   │
│  ┌────────▼────────────────── Top-K chunks              │   │
│  │       ChromaDB (local persistent store)              │   │
│  └──────────────────────────────────────────────────────┘   │
│                            │                                 │
│                    ┌───────▼────────┐                        │
│                    │  LLM Answer    │                        │
│                    │  Generation    │                        │
│                    │  (Gemini /     │                        │
│                    │   OpenAI /     │                        │
│                    │   Anthropic)   │                        │
│                    └───────┬────────┘                        │
│                            │ Answer + Citations              │
└────────────────────────────┼────────────────────────────────┘
                             │
                    JSON response with answer text
                    + list of {filename, page, chunk_text}
```

**Hybrid Search Detail:**
Every query runs through two retrievers in parallel:
1. **Vector search** — `all-MiniLM-L6-v2` embeddings → ChromaDB cosine similarity. Great for semantic paraphrases.
2. **BM25 keyword search** — built on-the-fly from all stored chunks. Great for exact matches: proper nouns, version numbers, rare terms.

Both ranked lists are merged with **Reciprocal Rank Fusion** (`score = Σ 1/(k + rank)`, k = 60). No manual score scaling needed — RRF is naturally scale-invariant.

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | Next.js 15 (App Router), React 19 |
| **Backend** | FastAPI, Python 3.14 |
| **PDF parsing** | `pdfplumber` |
| **Chunking** | Custom overlapping-window (500 chars, 50 overlap) |
| **Embeddings** | `sentence-transformers` (`all-MiniLM-L6-v2`, 384-dim) |
| **Vector DB** | ChromaDB (local persistent client) |
| **Keyword search** | `rank-bm25` (BM25Okapi) |
| **Retrieval** | Hybrid: BM25 + Vector via Reciprocal Rank Fusion |
| **LLM** | Provider-agnostic: Gemini, OpenAI, or Anthropic |
| **Backend hosting** | Render (free tier, auto-seeded on cold start) |
| **Frontend hosting** | Vercel |

---

## Evaluation Results

**Held-out headline: 15/16 complete at five and 12/16 at rank one** with MiniLM reranking over 30 hybrid candidates. Plain hybrid scored 12/16 and 11/16 respectively. The held-out set contains 20 questions across six synthetic documents, including four no-answer cases without passage ranks. This small benchmark measures retrieval evidence, while live answer correctness requires a separate run. See the [full tuning sweep and held-out comparison](eval/tuning_report.md).

The **in-sample** tuning benchmark below uses 48 questions built from 12 templates across four synthetic campus documents. The 40/40 result comes from the same corpus used to choose reranker settings. Complete evidence means every expected passage appears in the five retrieved chunks. No-answer cases measure the low-confidence hint separately.

<!-- EVAL_RESULTS_TABLE_START -->

| Metric | Vector only | Hybrid | Hybrid + rerank |
| --- | ---: | ---: | ---: |
| Complete evidence at 5 | 35/40 | 40/40 | 40/40 |
| First passage at rank 1 | 37/40 | 28/40 | 40/40 |
| Paraphrase complete at 5 | 20/20 | 20/20 | 20/20 |
| Exact ID complete at 5 | 8/8 | 8/8 | 8/8 |
| Multi-chunk complete at 5 | 7/12 | 12/12 | 12/12 |
| No-answer flagged low | 0/8 | 0/8 | 3/8 |
| Answerable flagged low | 0/40 | 0/40 | 1/40 |

The 20-candidate reranker missed the Birch acoustic liner (`q15`), which the 30-candidate reranker restored. Hybrid found both passages for the Cedar annual drill and entry waiver (`q34`), while vector search missed the review passage. Reranking moved the VX-714 lookup (`q30`) from rank four in hybrid to rank one. See the [per-question ranks](eval/retrieval_results.md).
<!-- EVAL_RESULTS_TABLE_END -->

### Local query performance

Measured on Windows 11 with an Intel Core i5-12500H and one Torch CPU thread. Each mode ran in a fresh process with weights already downloaded, a mocked provider, and 60 serial warm queries over the held-out corpus. First-query time includes lazy model loading. Startup measures imports and Chroma initialization separately. Peak RSS covers the entire query process. These timings exclude network calls and HTTP transport.

| Mode | Startup | Cold first query | Warm p50 | Warm p95 | Peak RSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hybrid | 17,436.2 ms | 569.5 ms | 41.5 ms | 47.1 ms | 536.6 MiB |
| Hybrid + MiniLM rerank-30 | 13,906.4 ms | 2,112.2 ms | 1,314.2 ms | 1,507.7 ms | 707.8 MiB |

Use `RAG_RERANK_ENABLED=false` on small hosts to select plain hybrid. Reproduce with `python -m eval.benchmark_latency` after downloading the model weights. [Raw measurements](eval/latency_results.json)

---

## Local Setup

### 1. Clone and create virtual environment

```bash
git clone https://github.com/your-username/RAG_Document_parser.git
cd RAG_Document_parser
python3 -m venv venv
source venv/bin/activate   # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure an LLM provider

Set **one** of these environment variables:

```bash
export GEMINI_API_KEY="your-key-here"
# OR
export OPENAI_API_KEY="your-key-here"
# OR
export ANTHROPIC_API_KEY="your-key-here"
```

The system auto-detects the first available key (Gemini → OpenAI → Anthropic).
Override with `LLM_PROVIDER=gemini|openai|anthropic` to force a specific provider.

### 3. (Optional) Seed with the sample document

```bash
python scripts/seed_on_startup.py
```

This ingests `data/sample_documents/rag_sample.pdf` so you can query immediately without uploading anything.

### 4. Start the backend

```bash
uvicorn main:app --reload
```

API at `http://127.0.0.1:8000` · Swagger UI at `http://127.0.0.1:8000/docs`

### 5. Start the frontend

In a second terminal:

```bash
cd frontend
npm install   # first time only
npm run dev
```

Open `http://localhost:3000`.

> The frontend reads `frontend/.env.local`. Default is `http://localhost:8000`. Change `NEXT_PUBLIC_API_URL` to point at a different backend.

### 6. Run tests

```bash
pytest tests/ -v                        # all tests (no API key required)
pytest tests/test_hybrid_search.py -v -s  # hybrid search tests with verbose output
node --test frontend/query-request.test.mjs
```

### 7. Run the evaluation harness

Run from the project root. The retrieval benchmark builds a temporary index, uses local models, and requires no LLM key. The first run may download model weights from Hugging Face.

```bash
python eval/run_eval.py
```

Outputs are `eval/retrieval_results.json` and `eval/retrieval_results.md`. For live answers, configure a provider in the shell and explicitly allow it to receive the synthetic passages and questions:

```bash
python -m eval.run_live_answer_eval --allow-provider
```

The live script writes `eval/live_answer_results.json` with per-method keyword and refusal checks. It waits 12 seconds between attempts by default and retries HTTP 429 responses. Use `--interval` to match your provider's rate limit and `--resume` to continue from the same file after a quota reset. The repository also includes the historical [single-PDF results](eval/eval_results.md).

---

## Deployment

### Backend → Render

1. Push this repo to GitHub.
2. Go to [render.com](https://render.com) → **New → Blueprint** → connect your repo.
3. Render detects `render.yaml` and sets up the web service automatically.
4. In the Render dashboard → **Environment** tab, add your `GEMINI_API_KEY` (or `OPENAI_API_KEY`/`ANTHROPIC_API_KEY`).
5. Once deployed, copy your service URL (e.g. `https://rag-document-parser.onrender.com`).

**Cold-start seeding:** The `startCommand` in `render.yaml` runs `seed_on_startup.py` before uvicorn. On every cold start (Render's free tier spins down after 15 min of inactivity), ChromaDB is empty — the seed script re-ingests `rag_sample.pdf` automatically (~10–15s). The demo is always populated.

### Frontend → Vercel

1. Go to [vercel.com](https://vercel.com) → **New Project** → import your repo → set **Root Directory** to `frontend`.
2. In Vercel's **Environment Variables**, add:
   ```
   NEXT_PUBLIC_API_URL = https://your-service.onrender.com
   ```
3. Deploy. Your frontend URL will be `https://your-app.vercel.app`.
4. Update `CORS_ORIGINS` in Render's Environment tab to your Vercel URL to lock down CORS:
   ```
   CORS_ORIGINS = https://your-app.vercel.app
   ```
5. Redeploy the Render service (or it will pick up on next restart).

---

## API Reference

### `POST /upload` — Ingest a document

```bash
curl -X POST http://127.0.0.1:8000/upload \
  -F "file=@document.pdf"
```

```json
{ "document_id": "<sha256>", "filename": "document.pdf", "chunks_created": 42, "chunk_count": 42, "duplicate": false, "message": "Document uploaded." }
```

Uploads support PDF, DOCX, UTF-8 TXT, and UTF-8 Markdown. The API checks the extension, declared MIME type, and file contents. The defaults are 20 MiB per upload and 300 pages per PDF, configurable with `RAG_MAX_UPLOAD_BYTES` and `RAG_MAX_PDF_PAGES`. Scanned PDFs without extractable text return `422` and ask for OCR.

New IDs are the lowercase SHA-256 of the original bytes. Identical content returns the existing document with `duplicate: true` and `chunks_created: 0`, regardless of its uploaded filename. A filename already in use by different bytes returns `409` with the existing `detail.document_id`. Send `POST /upload?replace=true` to remove the old file and chunks before storing the replacement. The replacement has a new ID.

Use `POST /upload?background=true` for `202 Accepted` with a `job_id` and `Location` header. The frontend uses this option. Plain `POST /upload` returns the completed result for existing clients. A known duplicate still returns `200`, and a known filename conflict still returns `409`.

Poll `GET /jobs/{id}` for `status` and `progress` from 0 to 100. Stages are `queued`, `extracting`, `chunking`, `embedding`, and `storing`. A `completed` job includes the upload `result`. A `failed` job includes `error` and `error_status`. Jobs are process-local and expire after an hour by default. Set `RAG_JOB_TTL_SECONDS` or `RAG_MAX_UPLOAD_JOBS` to adjust retention or the default limit of eight active jobs.

### `GET /documents` — List Ingested Documents

```bash
curl http://127.0.0.1:8000/documents
```

```json
{ "documents": [{ "document_id": "<sha256>", "filename": "document.pdf", "chunk_count": 42 }] }
```

### Download and delete documents

`GET /documents/{id}/file` returns the original bytes with an inline content disposition. `DELETE /documents/{id}` returns `204` and removes the file and vector chunks. BM25 reads chunks from Chroma at query time, so deletion also removes them from keyword retrieval. New uploads are stored in `data/uploads` by default. Set `RAG_UPLOAD_DIR` to use another directory. Legacy filename IDs remain queryable and deletable. Their originals are available after re-uploading with replacement.

### Re-key legacy filename IDs

Stop the backend and back up Chroma and uploads. Prepare a JSON manifest mapping each old filename ID to its original file path. Paths may be absolute or relative to the manifest. Chroma chunks alone cannot recover a SHA-256 of the original bytes. The tool reports unmapped originals separately and does not invent hashes for them.

```bash
python -m scripts.rekey_legacy_documents originals.json
python -m scripts.rekey_legacy_documents originals.json --apply
```

The first command uses a temporary copy of the index. Inspect the old-to-new mapping before applying. Applying reindexes available originals, stores their file bytes, and retires their old IDs. Update saved client references from the reported mapping.

### `POST /query` — Ask a Question

```bash
curl -X POST http://127.0.0.1:8000/query \
  -H "Content-Type: application/json" \
  -d '{"question": "Who first summited Mount Everest?", "document_id": "<sha256>"}'
```

```json
{
  "answer": "Mount Everest was first summited by Edmund Hillary and Tenzing Norgay on May 29, 1953 [1].",
  "confidence": "high",
  "citations": [
    {
      "chunk_text": "Its peak stands at 8,848 metres... first summited by Edmund Hillary and Tenzing Norgay...",
      "filename": "rag_sample.pdf",
      "document_id": "<sha256>",
      "page": 2,
      "chunk_index": 5
    }
  ]
}
```

Omit `document_id` or pass `null` to search across all ingested documents. Any string, including an empty string, is an exact document filter. If no document matches, the query returns the standard no-answer response with no citations.

The request can include `history`, an array of up to 20 prior messages in chronological order. Each item has a `role` of `user` or `assistant` and a `content` string of up to 8,000 characters. The backend rewrites follow-ups for retrieval and answering. The frontend displays the original question. The response adds `confidence` (`low`, `medium`, or `high`) alongside `answer` and `citations`.

| Environment variable | Default | Purpose |
| --- | --- | --- |
| `RAG_RERANK_ENABLED` | `true` | Reorder hybrid candidates with a cross-encoder. Set to `false` for plain hybrid. |
| `RAG_RERANK_MODEL` | `cross-encoder/ms-marco-MiniLM-L6-v2` | Model name or local path. |
| `RAG_RERANK_CANDIDATES` | `30` | Number of candidates scored before retaining the top five. |
| `RAG_RERANK_RRF_WEIGHT` | `0` | Weight of min-max normalized hybrid RRF in the blended score, from 0 to 1. |
| `RAG_RERANK_KEEP_HYBRID` | `0` | Number of original hybrid leaders guaranteed a place in the final results. |
| `RAG_HISTORY_MESSAGES` | `6` | Prior messages used for rewriting. Set to `0` to disable. |
| `RAG_VECTOR_MEDIUM_MAX_DISTANCE` / `RAG_VECTOR_HIGH_MAX_DISTANCE` | `1.55` / `1.15` | Maximum squared L2 distance for each confidence level in vector and hybrid search. |
| `RAG_RERANK_MEDIUM_MIN` / `RAG_RERANK_HIGH_MIN` | `-2.0` / `3.0` | Minimum cross-encoder score for each confidence level. Tune when changing models. |

Confidence is a UI hint only. It does not change the answer prompt, block generation, or trigger abstention. The answer prompt asks the model to abstain when the source passages lack direct evidence.

### Streaming and rate limits

`POST /query/stream` accepts the regular query body and returns `text/event-stream`. Each `token` event contains a JSON `text` fragment. The `final` event contains the same answer, citations, and confidence as a standard query. A mid-stream failure ends with an `error` event. The synchronous endpoint remains available.

Both query routes share a per-client limit of 30 requests in 60 seconds by default. Set `RAG_QUERY_RATE_LIMIT` and `RAG_QUERY_RATE_WINDOW_SECONDS` to change it. A limit of zero disables it. A throttled request receives `429` and `Retry-After`. Limits are process-local and use the client address resolved by the server.

### Provider reliability and health

Transient provider failures get exponential-backoff retries. Set `LLM_MAX_RETRIES` to change the default of two additional attempts and `LLM_FALLBACK_PROVIDER` to enable a second provider with a configured key. Streaming can retry or fall back until the first token has been sent. The process-local response cache defaults to 64 entries and a 300-second lifetime, configurable with `LLM_CACHE_SIZE` and `LLM_CACHE_TTL_SECONDS`. Set either to zero to disable it. Responses are cached only after successful generation.

Answer cache keys include document scope, rewritten query, provider and model configuration, and the grounded prompt. Successful document writes invalidate existing cached answers. Jobs, rate limits, and the cache are process-local. **Run exactly one backend worker and one backend replica** to keep job lookups, rate limits, and cache invalidation consistent.

`LLM_GEMINI_MODEL`, `LLM_OPENAI_MODEL`, and `LLM_ANTHROPIC_MODEL` override the provider model. The Anthropic default now uses `claude-haiku-4-5-20251001` because Claude Haiku 3.5 was retired. [Anthropic model deprecations](https://platform.claude.com/docs/en/about-claude/model-deprecations)

`GET /health` checks Chroma availability without contacting an LLM. Both query routes log JSON with route, status, and latency through the end of the response. The logs omit prompts, document content, and provider keys.

---

## Architectural Decisions

### Hybrid Search (Week 4)

#### Why hybrid search?
Pure semantic (vector) search uses embedding similarity. The embedding model (`all-MiniLM-L6-v2`) has no semantic representation for rare proper nouns, version numbers, or invented terms — all unknown words look the same in embedding space. A query like "What is the Zylophantium Protocol?" may retrieve chunks about "procedures" (semantically adjacent) rather than the one chunk that literally contains the term.

BM25 is the complementary tool: it scores documents by exact token matches using TF-IDF-like statistics. It reliably surfaces the chunk that contains every query token, even if the model can't understand what those tokens mean.

#### Why Reciprocal Rank Fusion?
The challenge with combining BM25 and vector search is that their scores live in entirely different numeric spaces (BM25 is unbounded; cosine distance is 0–2). Normalising and blending raw scores requires tuning. RRF sidesteps this entirely: it only uses *rank position*, not raw score. The formula `1/(k + rank)` gives each document a contribution based solely on where it appeared in each list. Documents that rank well in **both** lists accumulate the highest combined score.

The standard `k = 60` is used (from Cormack, Clarke & Buettcher, SIGIR 2009). It means rank 1 contributes ~0.0164 and rank 20 contributes ~0.0125 — a gentle slope that rewards consistency across retrievers over excellence in one.

See [`tests/test_hybrid_search.py::test_hybrid_favors_exact_keyword_over_pure_vector`](tests/test_hybrid_search.py) for a concrete demonstration: the test shows the exact failure mode (vector alone misranks a rare-keyword chunk) and verifies that hybrid fixes it.

### Evaluation Harness (Week 4)

The retrieval benchmark matches normalized expected passages against chunk text. Multi-chunk questions require all labeled passages. The separate live eval uses the same cases and production answer prompt to score keyword coverage and refusals.

### Ingestion Pipeline (Week 1)

#### Custom Chunking & Overlap
Hand-rolled chunking (500 characters, 50-character overlap) instead of a framework splitter. The overlap ensures context at a chunk boundary appears in both adjacent chunks — important because a chunk boundary might cut through a sentence mid-idea.

#### Metadata Storage Strategy
Every chunk stores `{source, page, chunk_index}` in ChromaDB. This enables:
- Exact page citations in answers (verifiable by the user).
- Scoped search: `document_id` parameter limits retrieval to a single file.
- Future contextual retrieval: neighbours of a relevant chunk can be fetched by `chunk_index ± 1`.

### Query Pipeline (Week 2)

#### Provider-Agnostic LLM Wrapper
`generate_answer(prompt) → str` is the only place that touches an LLM API. One env var change swaps the provider. Tests inject a deterministic callable via `set_generate_override()` — no API key needed to run the test suite.

#### Grounded Prompt Construction
The system prompt instructs the LLM to: cite every claim with `[N]` references, answer only from the numbered context blocks, and say *"I don't know based on the provided context."* if the context is insufficient. This is verifiable — `parse_citations()` extracts `[N]` references and maps them back to exact chunk metadata, which is shown to the user.

### Deployment (Week 4)

#### Render Free Tier: Self-Healing Cold Starts
Render's free web service has no persistent disk — the filesystem is reset on restart. ChromaDB's `PersistentClient` writes to disk, so it would be empty on every cold start. `scripts/seed_on_startup.py` solves this: it checks `collection.count()` and re-ingests `rag_sample.pdf` if empty. The seeding step runs in the `startCommand` before uvicorn, so the API is never alive with an empty DB.

---

## Known Limitations

| Limitation | Impact | Why it's acceptable here |
|------------|--------|--------------------------|
| **No persistent disk on Render free tier** | Uploaded PDFs are lost on restart; only the seed document survives. | Solved by auto-seeding. Users can re-upload; noted prominently in the UI. |
| **BM25 corpus built on every query** | O(N) memory + time at query time. Fine for hundreds of chunks; would need a persistent index for 10k+ chunks. | Demo scale only. A production system would cache the corpus or use Elasticsearch. |
| **Keyword-only answer checking in eval** | Doesn't catch fluent paraphrases; may under-count correct answers. | A threshold-based keyword check is deterministic and repeatable without an LLM-as-judge dependency. |
| **Single-node, no queue** | FastAPI runs on one worker; concurrent requests are serialized. | Fine for a demo. Production would add workers or move LLM calls to a task queue. |
| **Render free tier sleeps after 15 min** | First request after sleep takes ~30s (spin-up + re-seeding). | Normal for free tier; noted in the demo page. |
| **LLM API key in env var only** | Key must be manually set in Render dashboard; not checked into source. | Correct security practice for a demo. Production would use a secrets manager. |
