import hashlib
import os
import re
from contextlib import contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4

from app.database.vector_store import VectorStore, document_lock
from app.services.chunking import chunk_text
from app.services.embedding import generate_embeddings
from app.services.extraction import MEDIA_TYPES, DocumentError, extract_document, max_upload_bytes
from app.services.llm import invalidate_answer_cache

vector_store = VectorStore()


def _upload_root():
    default = Path(__file__).resolve().parents[2] / "data" / "uploads"
    return Path(os.getenv("RAG_UPLOAD_DIR", str(default)))


def validate_filename(filename):
    if (
        not filename or len(filename) > 255 or filename != filename.strip().rstrip(".")
        or filename in {".", ".."} or re.search(r'[<>:"/\\|?*\x00-\x1f\x7f]', filename)
        or re.fullmatch(r"(?i:CON|PRN|AUX|NUL|COM[1-9¹²³]|LPT[1-9¹²³])", filename.split(".", 1)[0].rstrip())
    ):
        raise DocumentError(400, "Upload a file with a valid filename.")
    return filename


def _stored_path(record):
    root = _upload_root().resolve()
    key = record["storage_key"]
    if key and re.fullmatch(r"[a-f0-9]{32}", key):
        path = root / key
        return path if not path.is_symlink() and path.is_file() else None
    # Phase 2 stored hash-named originals before registry storage keys existed.
    # Discover those files by enumeration only after an exact registry match.
    if not key and record["has_filename"] and re.fullmatch(r"[a-f0-9]{64}", record["document_id"]) and root.is_dir():
        return next((path for path in root.iterdir()
                     if path.name == record["document_id"] and not path.is_symlink() and path.is_file()), None)
    return None


def _resolve_document(document_id):
    validate_filename(document_id)
    record = _find(vector_store.get_all_documents(include_storage=True), document_id)
    if record is None:
        raise DocumentError(404, "Document not found.")
    return record


def list_documents():
    with document_lock:
        return vector_store.get_all_documents()


def _find(documents, document_id):
    return next((doc for doc in documents if doc["document_id"] == document_id), None)


def _check_upload(document_id, filename, replace):
    documents = vector_store.get_all_documents(include_storage=True)
    duplicate = _find(documents, document_id)
    if duplicate:
        return {
            "document_id": duplicate["document_id"], "filename": duplicate["filename"],
            "chunk_count": duplicate["chunk_count"], "duplicate": True, "chunks_created": 0,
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
    path = _stored_path(document)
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
    validate_filename(filename)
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
    storage_key = uuid4().hex
    for chunk in chunks:
        chunk["metadata"].update(filename=filename, storage_key=storage_key)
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
                    pending.replace(root / storage_key)
                except Exception:
                    vector_store.collection.delete(where={"source": document_id})
                    raise
        invalidate_answer_cache()
    return {
        "document_id": document_id, "filename": filename, "chunks_created": len(chunks),
        "chunk_count": len(chunks), "duplicate": False,
        "message": "Document replaced." if existing else "Document uploaded.",
    }


def ingest_pdf(file_bytes, filename):
    return ingest_document(file_bytes, filename, "application/pdf")


def delete_document(document_id):
    with document_lock:
        record = _resolve_document(document_id)
        root = _upload_root()
        root.mkdir(parents=True, exist_ok=True)
        with TemporaryDirectory(dir=root, prefix=".delete-") as scratch:
            with _remove_existing(record, Path(scratch) / "previous"):
                pass
        invalidate_answer_cache()


def get_document_file(document_id):
    with document_lock:
        record = _resolve_document(document_id)
        path = _stored_path(record)
        if path is None:
            raise DocumentError(404, "The original file is unavailable.")
        filename = validate_filename(record["filename"])
        return path.read_bytes(), filename, MEDIA_TYPES[Path(filename).suffix.lower()]
