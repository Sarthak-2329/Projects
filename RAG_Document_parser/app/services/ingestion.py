import hashlib
import os
import re
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory

from app.database.vector_store import VectorStore, document_lock
from app.services.chunking import chunk_text
from app.services.embedding import generate_embeddings
from app.services.extraction import MEDIA_TYPES, DocumentError, extract_document, max_upload_bytes

vector_store = VectorStore()


def _upload_root():
    default = Path(__file__).resolve().parents[2] / "data" / "uploads"
    return Path(os.getenv("RAG_UPLOAD_DIR", str(default)))


def _stored_path(document_id):
    if re.fullmatch(r"[0-9a-f]{64}", document_id):
        return _upload_root() / document_id
    return None


def list_documents():
    with document_lock:
        return vector_store.get_all_documents()


def _find(documents, document_id):
    return next((doc for doc in documents if doc["document_id"] == document_id), None)


def _check_upload(document_id, filename, replace):
    documents = vector_store.get_all_documents()
    duplicate = _find(documents, document_id)
    if duplicate:
        return {
            **duplicate, "duplicate": True, "chunks_created": 0,
            "message": f"Identical content already exists as {duplicate['filename']}.",
        }, None
    existing = next((doc for doc in documents if doc["filename"].casefold() == filename.casefold()), None)
    if existing and not replace:
        raise DocumentError(409, {
            "message": "This filename already exists with different content. Use replace=true to replace it.",
            "document_id": existing["document_id"],
        })
    return None, existing


@contextmanager
def _remove_existing(document, backup):
    if document is None:
        yield
        return
    old_id = document["document_id"]
    path = _stored_path(old_id)
    collection = vector_store.collection
    snapshot = collection.get(where={"source": old_id}, include=["documents", "metadatas", "embeddings"])
    moved = path is not None and path.is_file()
    if moved:
        path.replace(backup)
    try:
        collection.delete(where={"source": old_id})
        yield
    except Exception:
        if moved:
            backup.replace(path)
        if snapshot["ids"]:
            vector_store.add_chunks(snapshot["ids"], snapshot["embeddings"], snapshot["documents"], snapshot["metadatas"])
        raise


def inspect_upload(file_bytes, filename, replace):
    if not filename or filename in {".", ".."} or any(c in filename for c in "/\\") or any(ord(c) < 32 for c in filename):
        raise DocumentError(400, "Upload a file with a valid filename.")
    if len(file_bytes) > max_upload_bytes():
        raise DocumentError(413, "The uploaded file exceeds the size limit.")
    document_id = hashlib.sha256(file_bytes).hexdigest()
    with document_lock:
        duplicate, _ = _check_upload(document_id, filename, replace)
    return document_id, duplicate


def ingest_document(file_bytes, filename, content_type=None, replace=False, progress=None):
    document_id, duplicate = inspect_upload(file_bytes, filename, replace)
    if duplicate:
        return duplicate

    if progress:
        progress("extracting")
    pages = extract_document(file_bytes, filename, content_type)
    if progress:
        progress("chunking")
    for page in pages:
        page["source"] = document_id
    chunks = chunk_text(pages)
    for chunk in chunks:
        chunk["metadata"]["filename"] = filename
    texts = [chunk["text"] for chunk in chunks]
    if progress:
        progress("embedding")
    embeddings = generate_embeddings(texts)
    if progress:
        progress("storing")

    with document_lock:
        duplicate, existing = _check_upload(document_id, filename, replace)
        if duplicate:
            return duplicate
        root = _upload_root()
        root.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=root, prefix=".ingest-") as scratch:
            pending = Path(scratch) / "pending"
            pending.write_bytes(file_bytes)
            with _remove_existing(existing, Path(scratch) / "previous"):
                try:
                    vector_store.add_chunks(
                        [chunk["chunk_id"] for chunk in chunks], embeddings, texts,
                        [chunk["metadata"] for chunk in chunks],
                    )
                    pending.replace(_stored_path(document_id))
                except Exception:
                    vector_store.collection.delete(where={"source": document_id})
                    raise
    return {
        "document_id": document_id, "filename": filename, "chunks_created": len(chunks),
        "chunk_count": len(chunks), "duplicate": False,
        "message": "Document replaced." if existing else "Document uploaded.",
    }


def ingest_pdf(file_bytes, filename):
    return ingest_document(file_bytes, filename, "application/pdf")


def delete_document(document_id):
    with document_lock:
        record = _find(vector_store.get_all_documents(), document_id)
        if record is None:
            raise DocumentError(404, "Document not found.")
        root = _upload_root()
        root.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=root, prefix=".delete-") as scratch:
            with _remove_existing(record, Path(scratch) / "previous"):
                pass


def get_document_file(document_id):
    with document_lock:
        record = _find(vector_store.get_all_documents(), document_id)
        path = _stored_path(document_id)
        if record is None or path is None or not path.is_file():
            raise DocumentError(404, "The original file is unavailable.")
        filename = record["filename"]
        return path.read_bytes(), filename, MEDIA_TYPES[Path(filename).suffix.lower()]
