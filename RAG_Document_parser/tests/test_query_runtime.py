import json
import sqlite3
from pathlib import Path

import httpx
import pytest

import app.services.ingestion_jobs as ingestion_jobs
import app.services.llm as llm
import app.services.query as query
from app.api import routes
from app.api.query_runtime import QueryRateLimiter
from app.database import vector_store
from main import app


@pytest.mark.asyncio
async def test_feedback_is_persisted_and_can_be_updated():
    feedback = {"answer_id": "answer-test", "document_id": "doc-test", "question": "When?", "answer": "Tuesday.", "rating": "up"}
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        assert (await client.post("/feedback", json=feedback)).status_code == 204
        assert (await client.post("/feedback", json={**feedback, "rating": "down"})).status_code == 204
        assert (await client.post("/feedback", json={**feedback, "rating": "invalid"})).status_code == 422
    with sqlite3.connect(Path(vector_store.CHROMA_DATA_PATH) / "answer_feedback.sqlite3") as connection:
        assert connection.execute("SELECT document_id, question, answer, rating FROM feedback WHERE answer_id = ?", (feedback["answer_id"],)).fetchone() == ("doc-test", "When?", "Tuesday.", "down")


@pytest.mark.asyncio
async def test_stream_has_tokens_final_citations_and_latency(monkeypatch, caplog):
    monkeypatch.setattr(routes.logger, "propagate", True)
    monkeypatch.setattr(routes, "query_limiter", QueryRateLimiter())
    monkeypatch.setattr(query, "retrieve", lambda *args: [
        {"text": "The gate opened Tuesday.", "metadata": {"source": "abc", "filename": "record.txt", "page": 1}, "distance": 0.7},
    ])
    monkeypatch.setattr(query, "stream_answer", lambda prompt, **kwargs: iter(["Tuesday", " [1]."]))
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/query/stream", json={"question": "When did the gate open?", "document_id": "abc"})

    assert response.headers["content-type"].startswith("text/event-stream")
    frames = [frame.splitlines() for frame in response.text.strip().split("\n\n")]
    assert [lines[0] for lines in frames] == ["event: token", "event: token", "event: final"]
    final = json.loads(frames[-1][1].removeprefix("data: "))
    assert final["answer"] == "Tuesday [1]."
    assert final["citations"][0]["document_id"] == "abc"
    assert final["confidence"] == "high"
    log = next(json.loads(record.message) for record in caplog.records if record.name == "rag.query")
    assert log["path"] == "/query/stream" and log["status"] == 200 and log["latency_ms"] >= 0


@pytest.mark.asyncio
async def test_query_rate_limit_applies_across_both_routes(monkeypatch):
    monkeypatch.setenv("RAG_QUERY_RATE_LIMIT", "1")
    monkeypatch.setattr(routes, "query_limiter", QueryRateLimiter())
    monkeypatch.setattr(query, "retrieve", lambda *args: [])
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        payload = {"question": "When?"}
        assert (await client.post("/query", json=payload)).status_code == 200
        response = await client.post("/query/stream", json=payload)
        assert response.status_code == 429 and int(response.headers["retry-after"]) > 0


@pytest.mark.asyncio
async def test_background_upload_reports_progress_success_and_failure(monkeypatch):
    registry = ingestion_jobs.IngestionJobs()
    monkeypatch.setattr(routes, "jobs", registry)
    monkeypatch.setattr(routes.ingestion, "inspect_upload", lambda *args: ("test-hash", None))
    seen = []

    def ingest(file_bytes, filename, content_type, replace, progress):
        if file_bytes == b"invalid":
            raise routes.DocumentError(422, "Invalid file.")
        for stage in ("extracting", "chunking", "embedding", "storing"):
            progress(stage)
            job_id = next(iter(registry._records))
            seen.append(registry.get(job_id)["status"])
        return {"document_id": "test-hash"}

    monkeypatch.setattr(ingestion_jobs, "ingest_document", ingest)
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/upload?background=true", files={"file": ("notice.txt", b"text", "text/plain")})
        assert response.status_code == 202 and response.json()["status"] == "queued"
        job = (await client.get(response.headers["location"])).json()
        assert (job["status"], job["progress"], job["result"]["document_id"]) == ("completed", 100, "test-hash")
        failed = await client.post("/upload?background=true", files={"file": ("bad.txt", b"invalid", "text/plain")})
        failure = (await client.get(failed.headers["location"])).json()
        assert failure["status"] == "failed" and failure["error_status"] == 422
        assert (await client.get("/jobs/unknown")).status_code == 404
        assert (await client.get("/health")).json() == {"status": "ok", "chroma": "ok"}
    assert seen == ["extracting", "chunking", "embedding", "storing"]


def provider_configuration(monkeypatch):
    monkeypatch.setattr(llm, "_cache", llm.OrderedDict())
    monkeypatch.setenv("LLM_PROVIDER", "gemini")
    monkeypatch.setenv("LLM_FALLBACK_PROVIDER", "openai")
    monkeypatch.setenv("LLM_MAX_RETRIES", "1")
    monkeypatch.setenv("LLM_CACHE_SIZE", "5")
    monkeypatch.setenv("LLM_CACHE_TTL_SECONDS", "60")
    monkeypatch.setenv("GEMINI_API_KEY", "test-gemini")
    monkeypatch.setenv("OPENAI_API_KEY", "test-openai")


def test_provider_retry_fallback_and_shared_cache(monkeypatch):
    provider_configuration(monkeypatch)
    calls, waits = [], []
    monkeypatch.setattr(llm.time, "sleep", waits.append)

    def request(provider, model, key, prompt, stream):
        calls.append(provider)
        if provider == "gemini":
            result = httpx.Response(429, headers={"Retry-After": "3"}, request=httpx.Request("POST", "https://example.invalid"))
            result.raise_for_status()
        yield "Fallback result."

    monkeypatch.setattr(llm, "_request_tokens", request)
    assert llm.generate_answer("Prompt") == "Fallback result."
    assert list(llm.stream_answer("Prompt")) == ["Fallback result."]
    assert calls == ["gemini", "gemini", "openai"] and waits == [3]


def test_cache_key_distinguishes_scope_rewritten_query_and_provider_model(monkeypatch):
    provider_configuration(monkeypatch)
    calls = []

    def request(provider, model, key, prompt, stream):
        calls.append((provider, model))
        yield str(len(calls))

    monkeypatch.setattr(llm, "_request_tokens", request)

    def answer(scope, rewrite):
        return llm.generate_answer("Same prompt", cache_context=(llm.cache_epoch(), scope, rewrite))

    assert answer(None, "A") == answer(None, "A") == "1"
    assert answer("doc", "A") == "2"
    assert answer("doc", "B") == "3"
    monkeypatch.setenv("LLM_GEMINI_MODEL", "different-model")
    assert answer("doc", "B") == "4"
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    assert answer("doc", "B") == "5"


def test_failed_partial_stream_does_not_retry_switch_or_cache(monkeypatch):
    provider_configuration(monkeypatch)
    calls = []

    def request(provider, model, key, prompt, stream):
        calls.append(provider)
        yield "Partial"
        raise httpx.ReadTimeout("connection lost")

    monkeypatch.setattr(llm, "_request_tokens", request)
    stream = llm.stream_answer("Prompt")
    assert next(stream) == "Partial"
    with pytest.raises(httpx.ReadTimeout):
        next(stream)
    assert calls == ["gemini"] and not llm._cache


@pytest.mark.parametrize(("provider", "frames"), [
    ("gemini", [
        {"candidates": [{"content": {"parts": [{"text": "Hi"}]}}]},
        {"candidates": [{"finishReason": "STOP"}]},
    ]),
    ("openai", [{"choices": [{"delta": {"content": "Hi"}}]}, "[DONE]"]),
    ("anthropic", [
        {"type": "content_block_delta", "delta": {"type": "text_delta", "text": "Hi"}},
        {"type": "message_stop"},
    ]),
])
def test_provider_sse_formats_work_with_mock_transport(monkeypatch, provider, frames):
    response = "".join(f"data: {frame if isinstance(frame, str) else json.dumps(frame)}\n\n" for frame in frames)
    transport = httpx.MockTransport(lambda request: httpx.Response(200, text=response))
    with httpx.Client(transport=transport) as client:
        monkeypatch.setattr(llm.httpx, "stream", client.stream)
        assert list(llm._request_tokens(provider, "test-model", "test-key", "Prompt", True)) == ["Hi"]
