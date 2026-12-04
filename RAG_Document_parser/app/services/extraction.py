import io
import os
from pathlib import Path
from xml.etree import ElementTree
from zipfile import BadZipFile, ZipFile

import pdfplumber
from pdfplumber.utils.exceptions import PdfminerException


class DocumentError(Exception):
    def __init__(self, status, detail):
        super().__init__(detail)
        self.status = status
        self.detail = detail


MEDIA_TYPES = {
    ".pdf": "application/pdf",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".markdown": "text/markdown",
}
WORD_NAMESPACE = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def max_upload_bytes():
    return int(os.getenv("RAG_MAX_UPLOAD_BYTES", str(20 * 1024 * 1024)))


def extract_text_from_pdf(file_bytes, filename):
    max_pages = int(os.getenv("RAG_MAX_PDF_PAGES", "300"))
    if b"%PDF-" not in file_bytes[:1024]:
        raise DocumentError(415, "The uploaded bytes are not a PDF.")
    try:
        with pdfplumber.open(io.BytesIO(file_bytes)) as pdf:
            if len(pdf.pages) > max_pages:
                raise DocumentError(413, f"PDF exceeds the {max_pages}-page limit.")
            pages = [
                {"page_number": index, "text": text, "source": filename}
                for index, page in enumerate(pdf.pages, 1)
                if (text := (page.extract_text() or "").strip())
            ]
    except (PdfminerException, ValueError, OSError):
        raise DocumentError(422, "Unable to read this PDF. Check that it is valid and unencrypted.") from None
    if not pages:
        raise DocumentError(422, "The PDF contains no extractable text. Scan it with OCR before uploading.")
    return pages


def _docx_text(file_bytes):
    try:
        with ZipFile(io.BytesIO(file_bytes)) as archive:
            document = archive.getinfo("word/document.xml")
            if document.file_size > max_upload_bytes():
                raise DocumentError(413, "The expanded DOCX document exceeds the size limit.")
            raw = archive.read(document)
            encoding = "utf-16" if raw.startswith((b"\xff\xfe", b"\xfe\xff")) else "utf-8-sig"
            xml = raw.decode(encoding)
            if "<!DOCTYPE" in xml:
                raise DocumentError(422, "DOCX document type declarations are unsupported.")
            root = ElementTree.fromstring(xml)
            if root.tag != f"{WORD_NAMESPACE}document":
                raise DocumentError(422, "The DOCX does not contain a Word document.")
    except (BadZipFile, KeyError, UnicodeError, ElementTree.ParseError, RuntimeError, OSError):
        raise DocumentError(422, "Unable to read this DOCX document.") from None
    return "\n".join(
        "".join(node.text or "" for node in paragraph.iter(f"{WORD_NAMESPACE}t"))
        for paragraph in root.iter(f"{WORD_NAMESPACE}p")
    )


def extract_document(file_bytes, filename, content_type):
    suffix = Path(filename).suffix.lower()
    expected = MEDIA_TYPES.get(suffix)
    if expected is None:
        raise DocumentError(415, "Supported formats are PDF, DOCX, TXT, and Markdown.")
    actual = (content_type or "").split(";", 1)[0].strip().lower()
    allowed = {"", "application/octet-stream", expected}
    if expected == "text/markdown":
        allowed.add("text/plain")
    if actual not in allowed:
        raise DocumentError(415, "The upload MIME type does not match the file extension.")
    if suffix == ".pdf":
        return extract_text_from_pdf(file_bytes, filename)
    if suffix == ".docx":
        text = _docx_text(file_bytes)
    else:
        try:
            text = file_bytes.decode("utf-8-sig")
        except UnicodeDecodeError:
            raise DocumentError(422, "Text and Markdown files must contain UTF-8 text.") from None
        if any(ord(character) < 32 and character not in "\t\r\n\f" for character in text):
            raise DocumentError(415, "This upload contains binary data instead of text.")
    if not text.strip():
        raise DocumentError(422, "The document contains no extractable text.")
    return [{"page_number": 1, "text": text.strip(), "source": filename}]
