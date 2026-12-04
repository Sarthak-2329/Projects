from hashlib import sha256
from io import BytesIO
import json
from urllib.parse import quote
from zipfile import ZipFile

import pytest
from httpx import ASGITransport, AsyncClient
from reportlab.pdfgen import canvas

from app.database.vector_store import VectorStore
from app.services import ingestion
from app.services import llm
from app.services.extraction import MEDIA_TYPES
from main import app
from scripts.rekey_legacy_documents import migrate


@pytest.fixture
def store(tmp_path, monkeypatch):
    store = VectorStore(data_path=str(tmp_path / "chroma"))
    monkeypatch.setattr(ingestion, "vector_store", store)
    monkeypatch.setattr(ingestion, "generate_embeddings", lambda texts: [[1.0] + [0.0] * 383 for _ in texts])
    monkeypatch.setenv("RAG_UPLOAD_DIR", str(tmp_path / "uploads"))
    return store


def pdf_bytes(*pages):
    buffer = BytesIO()
    pdf = canvas.Canvas(buffer)
    for text in pages:
        if text:
            pdf.drawString(72, 720, text)
        pdf.showPage()
    pdf.save()
    return buffer.getvalue()


def docx_bytes():
    buffer = BytesIO()
    with ZipFile(buffer, "w") as archive:
        archive.writestr("word/document.xml", '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Archive code: D72.</w:t></w:r></w:p></w:body></w:document>')
    return buffer.getvalue()


def add_legacy(store, document_id):
    store.add_chunks([f"legacy-{document_id}"], [[1.0] + [0.0] * 383], ["Legacy text"],
                     [{"source": document_id, "page": 1, "chunk_index": 0}])


@pytest.mark.asyncio
@pytest.mark.parametrize("payload", ["../outside.txt", "/outside.txt", r"C:\outside.txt", r"..\outside.txt"])
async def test_path_payload_never_uses_even_an_exact_legacy_registry_match(store, tmp_path, payload):
    add_legacy(store, payload)
    sentinel = tmp_path / "outside.txt"
    sentinel.write_bytes(b"Do not touch")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        encoded = quote(payload, safe="")
        assert (await client.get(f"/documents/{encoded}/file")).status_code in (400, 404)
        assert (await client.delete(f"/documents/{encoded}")).status_code in (400, 404)
        upload = await client.post("/upload", files={"file": (payload, b"Path payload.", "text/plain")})
        assert upload.status_code == 400
    with pytest.raises(ingestion.DocumentError):
        ingestion.get_document_file(payload)
    with pytest.raises(ingestion.DocumentError):
        ingestion.delete_document(payload)
    assert sentinel.read_bytes() == b"Do not touch"
    assert store.count_chunks_for_document(payload) == 1


def test_legacy_id_never_resolves_same_named_file_and_rekey_is_dry_by_default(store, tmp_path):
    add_legacy(store, "legacy.txt")
    root = ingestion._upload_root()
    root.mkdir()
    unrelated = root / "legacy.txt"
    unrelated.write_text("Unregistered file", encoding="utf-8")
    original = tmp_path / "original.txt"
    original.write_bytes(b"Legacy text")
    manifest = tmp_path / "manifest.json"
    manifest.write_text(json.dumps({"legacy.txt": original.name}), encoding="utf-8")
    with pytest.raises(ingestion.DocumentError, match="unavailable"):
        ingestion.get_document_file("legacy.txt")
    expected = sha256(original.read_bytes()).hexdigest()
    assert migrate(manifest) == [{"old_id": "legacy.txt", "new_id": expected, "status": "planned"}]
    assert store.count_chunks_for_document("legacy.txt") == 1
    assert store.count_chunks_for_document(expected) == 0
    assert migrate(manifest, apply=True)[0]["status"] == "migrated"
    assert store.count_chunks_for_document("legacy.txt") == 0
    assert ingestion.get_document_file(expected)[0] == original.read_bytes()
    assert unrelated.read_text(encoding="utf-8") == "Unregistered file"


def test_replace_and_delete_invalidate_cached_answers(store, monkeypatch):
    monkeypatch.setenv("LLM_PROVIDER", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "mock-key")
    original = ingestion.ingest_document(b"Old content", "archive.txt")["document_id"]
    calls = []

    def generate(*args):
        calls.append(args[0])
        yield str(len(calls))

    monkeypatch.setattr(llm, "_request_tokens", generate)

    def ask():
        return llm.generate_answer("Same prompt", cache_context=(llm.cache_epoch(), None, "Rewritten query"))

    assert ask() == ask() == "1"
    new_id = ingestion.ingest_document(b"New content", "archive.txt", replace=True)["document_id"]
    assert ask() == ask() == "2"
    assert not store.count_chunks_for_document(original)
    ingestion.delete_document(new_id)
    assert ask() == ask() == "3"


def test_failed_replacement_restores_old_file_and_chunks(store, monkeypatch):
    original = b"Archive record before replacement."
    old_id = ingestion.ingest_document(original, "archive.txt")["document_id"]
    add_chunks = store.add_chunks

    def fail_replacement(ids, embeddings, documents, metadatas):
        if metadatas[0]["source"] != old_id:
            raise RuntimeError("simulated vector write failure")
        return add_chunks(ids, embeddings, documents, metadatas)

    monkeypatch.setattr(store, "add_chunks", fail_replacement)
    with pytest.raises(RuntimeError, match="simulated vector write failure"):
        ingestion.ingest_document(b"Replacement archive record.", "archive.txt", replace=True)
    assert store.count_chunks_for_document(old_id) == 1
    assert ingestion.get_document_file(old_id)[0] == original


@pytest.mark.asyncio
async def test_duplicate_conflict_replace_download_and_delete(store):
    original = b"Old record with an obsolete gate code. " * 40
    replacement = b"New record with one short paragraph."
    old_id = sha256(original).hexdigest()
    new_id = sha256(replacement).hexdigest()
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        async def upload(data, name="record.txt", suffix=""):
            return await client.post(f"/upload{suffix}", files={"file": (name, data, "text/plain")})

        uploaded = await upload(original)
        assert uploaded.json()["document_id"] == old_id
        assert uploaded.json()["chunks_created"] > 1
        renamed = await upload(original, "other.txt")
        assert renamed.json()["duplicate"] and renamed.json()["document_id"] == old_id
        assert renamed.json()["filename"] == "record.txt"
        conflict = await upload(replacement)
        assert conflict.status_code == 409
        assert conflict.json()["detail"]["document_id"] == old_id
        invalid = await upload(b"\0", suffix="?replace=true")
        assert invalid.status_code == 415
        assert (await client.get(f"/documents/{old_id}/file")).content == original
        replaced = await upload(replacement, suffix="?replace=true")
        assert replaced.json()["document_id"] == new_id
        assert store.count_chunks_for_document(old_id) == 0
        assert (await client.get(f"/documents/{old_id}/file")).status_code == 404
        downloaded = await client.get(f"/documents/{new_id}/file")
        assert downloaded.content == replacement
        assert downloaded.headers["content-disposition"].endswith("record.txt")
        assert (await client.delete(f"/documents/{new_id}")).status_code == 204
        assert list(ingestion._upload_root().iterdir()) == []
        assert (await client.get("/documents")).json() == {"documents": []}


@pytest.mark.asyncio
async def test_upload_formats_and_validation(store, monkeypatch):
    with_pdf = pdf_bytes("Public archive notice")
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        for name, raw in (("archive.docx", docx_bytes()), ("policy.md", b"# Archive rules"), ("maps.PDF", with_pdf)):
            response = await client.post("/upload", files={"file": (name, raw, MEDIA_TYPES["." + name.rsplit(".", 1)[1].lower()])})
            assert response.status_code == 200, response.text
        blank = await client.post("/upload", files={"file": ("blank.pdf", pdf_bytes(""), "application/pdf")})
        assert blank.status_code == 422 and "OCR" in blank.json()["detail"]
        wrong_mime = await client.post("/upload", files={"file": ("fake.pdf", b"plain", "text/plain")})
        assert wrong_mime.status_code == 415
        monkeypatch.setenv("RAG_MAX_PDF_PAGES", "1")
        too_many = await client.post("/upload", files={"file": ("long.pdf", pdf_bytes("first", "second"), "application/pdf")})
        assert too_many.status_code == 413
        monkeypatch.setenv("RAG_MAX_UPLOAD_BYTES", "3")
        too_large = await client.post("/upload", files={"file": ("notes.txt", b"four", "text/plain")})
        assert too_large.status_code == 413
