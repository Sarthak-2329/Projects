from urllib.parse import quote

from fastapi import APIRouter, UploadFile, File, HTTPException, Response
from pydantic import BaseModel, Field
from starlette.concurrency import run_in_threadpool
from typing import List, Literal, Optional
from app.services import ingestion
from app.services.extraction import DocumentError, max_upload_bytes
from app.services.query import run_query

router = APIRouter()


# ---------------------------------------------------------------------------
# Pydantic models for the /query endpoint
# ---------------------------------------------------------------------------

class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=8000)


class QueryRequest(BaseModel):
    question: str
    document_id: Optional[str] = None
    history: list[ChatMessage] = Field(default_factory=list, max_length=20)


class Citation(BaseModel):
    chunk_text: str
    filename: str
    document_id: str | None = None
    page: int
    chunk_index: int


class QueryResponse(BaseModel):
    answer: str
    citations: List[Citation]
    confidence: Literal["low", "medium", "high"]


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

async def read_upload(file):
    limit = max_upload_bytes()
    if file.size is not None and file.size > limit:
        raise HTTPException(status_code=413, detail="The uploaded file exceeds the size limit.")
    data = await file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(status_code=413, detail="The uploaded file exceeds the size limit.")
    return data


@router.post("/upload")
async def upload_document(file: UploadFile = File(...), replace: bool = False):
    file_bytes = await read_upload(file)
    try:
        return await run_in_threadpool(ingestion.ingest_document, file_bytes, file.filename, file.content_type, replace)
    except DocumentError as exc:
        raise HTTPException(status_code=exc.status, detail=exc.detail) from exc

@router.get("/documents")
def list_documents():
    """
    Endpoint to list all ingested documents and their corresponding chunk counts.
    """
    try:
        documents = ingestion.list_documents()
        return {"documents": documents}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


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

@router.post("/query", response_model=QueryResponse)
def query_document(request: QueryRequest):
    """
    Endpoint to ask a question against the ingested documents.

    Accepts a question (and optionally a document_id to scope the search),
    retrieves the most relevant chunks, generates a grounded answer using
    an LLM, and returns the answer with citations mapped back to source chunks.
    """
    if not request.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    try:
        result = run_query(
            question=request.question,
            document_id=request.document_id,
            history=[message.model_dump() for message in request.history],
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

