import json
import sqlite3
from contextlib import closing
from email.message import Message
from pathlib import Path
from typing import Literal
from urllib.parse import quote

from fastapi import APIRouter, BackgroundTasks, File, HTTPException, Request, Response, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool

from app.api.query_runtime import QueryRateLimiter, logger
from app.database import vector_store
from app.services import ingestion
from app.services.extraction import DocumentError, max_upload_bytes
from app.services.ingestion_jobs import jobs
from app.services.query import run_query, stream_query

router = APIRouter()
query_limiter = QueryRateLimiter()


class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=8000)


class QueryRequest(BaseModel):
    question: str
    document_id: str | None = None
    history: list[ChatMessage] = Field(default_factory=list, max_length=20)


class Citation(BaseModel):
    chunk_text: str
    filename: str
    document_id: str | None = None
    page: int
    chunk_index: int


class QueryResponse(BaseModel):
    answer: str
    citations: list[Citation]
    confidence: Literal["low", "medium", "high"]


class AnswerFeedback(BaseModel):
    answer_id: str = Field(min_length=1, max_length=64)
    document_id: str | None = Field(default=None, max_length=255)
    question: str = Field(min_length=1, max_length=8000)
    answer: str = Field(min_length=1, max_length=32000)
    rating: Literal["up", "down"]


@router.post("/feedback", status_code=204)
def record_feedback(feedback: AnswerFeedback):
    path = Path(vector_store.CHROMA_DATA_PATH) / "answer_feedback.sqlite3"
    with closing(sqlite3.connect(path)) as connection, connection:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS feedback (
              answer_id TEXT PRIMARY KEY, document_id TEXT, question TEXT NOT NULL,
              answer TEXT NOT NULL, rating TEXT NOT NULL, updated_at TEXT NOT NULL
            )
        """)
        connection.execute("""
            INSERT INTO feedback VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
            ON CONFLICT(answer_id) DO UPDATE SET rating = excluded.rating, updated_at = CURRENT_TIMESTAMP
        """, (feedback.answer_id, feedback.document_id, feedback.question, feedback.answer, feedback.rating))
    return Response(status_code=204)


async def read_upload(file):
    disposition = Message()
    disposition["Content-Disposition"] = file.headers.get("content-disposition", "")
    # The multipart parser can strip a client-supplied Windows drive path.
    # Validate the original name before accepting the parsed basename.
    original_name = disposition.get_filename()
    if original_name is not None:
        try:
            ingestion.validate_filename(original_name)
        except DocumentError as exc:
            raise HTTPException(status_code=exc.status, detail=exc.detail) from exc
    limit = max_upload_bytes()
    if file.size is not None and file.size > limit:
        raise HTTPException(status_code=413, detail="The uploaded file exceeds the size limit.")
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(status_code=413, detail="The uploaded file exceeds the size limit.")
    return data


@router.post("/upload", responses={202: {"description": "Ingestion job accepted"}})
async def upload_document(tasks: BackgroundTasks, file: UploadFile = File(...), replace: bool = False, background: bool = False):
    file_bytes = await read_upload(file)
    try:
        if background:
            _, duplicate = await run_in_threadpool(ingestion.inspect_upload, file_bytes, file.filename, replace)
            if duplicate:
                return duplicate
            job_id = jobs.reserve()
            tasks.add_task(jobs.run, job_id, file_bytes, file.filename, file.content_type, replace)
            return JSONResponse(
                {"job_id": job_id, "status": "queued", "progress": 0}, status_code=202,
                headers={"Location": f"/jobs/{job_id}"},
            )
        return await run_in_threadpool(ingestion.ingest_document, file_bytes, file.filename, file.content_type, replace)
    except DocumentError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.detail) from exc


@router.get("/jobs/{job_id}")
def get_job(job_id: str):
    try:
        return jobs.get(job_id)
    except DocumentError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.detail) from exc


@router.get("/health")
def health():
    try:
        ingestion.vector_store.collection.count()
    except Exception:
        return JSONResponse({"status": "unavailable", "chroma": "unavailable"}, status_code=503)
    return {"status": "ok", "chroma": "ok"}


@router.get("/documents")
def list_documents():
    return {"documents": ingestion.list_documents()}


@router.delete("/documents/{document_id}", status_code=204)
def delete_document(document_id: str):
    try:
        ingestion.delete_document(document_id)
    except DocumentError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.detail) from exc
    return Response(status_code=204)


@router.get("/documents/{document_id}/file")
def get_document_file(document_id: str):
    try:
        file_bytes, filename, content_type = ingestion.get_document_file(document_id)
    except DocumentError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.detail) from exc
    return Response(file_bytes, media_type=content_type, headers={
        "Content-Disposition": f"inline; filename*=UTF-8''{quote(filename, safe='')}",
        "X-Content-Type-Options": "nosniff",
    })


def query_arguments(payload, request):
    if not payload.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")
    query_limiter.consume(request.client.host if request.client else "unknown")
    return {
        "question": payload.question, "document_id": payload.document_id,
        "history": [message.model_dump() for message in payload.history],
    }


@router.post("/query", response_model=QueryResponse)
def query_document(payload: QueryRequest, request: Request):
    arguments = query_arguments(payload, request)
    try:
        return run_query(**arguments)
    except Exception as exc:
        logger.error(json.dumps({"event": "query_failed", "path": "/query", "error": type(exc).__name__}))
        raise HTTPException(status_code=500, detail="Unable to answer the question.") from exc


def _event(event, data):
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


@router.post("/query/stream", response_class=StreamingResponse)
def query_document_stream(payload: QueryRequest, request: Request):
    arguments = query_arguments(payload, request)

    def events():
        try:
            for name, data in stream_query(**arguments):
                yield _event(name, data)
        except Exception as exc:
            logger.error(json.dumps({"event": "query_failed", "path": "/query/stream", "error": type(exc).__name__}))
            yield _event("error", {"detail": "Unable to complete the answer."})

    return StreamingResponse(events(), media_type="text/event-stream", headers={
        "Cache-Control": "no-cache", "X-Accel-Buffering": "no",
    })
