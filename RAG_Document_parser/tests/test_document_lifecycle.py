from hashlib import sha256
from io import BytesIO
from zipfile import ZipFile

import pytest
from httpx import ASGITransport, AsyncClient
from reportlab.pdfgen import canvas

from app.database.vector_store import VectorStore
from app.services import ingestion
from app.services.extraction import MEDIA_TYPES
from main import app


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
        assert not ingestion._stored_path(new_id).exists()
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
