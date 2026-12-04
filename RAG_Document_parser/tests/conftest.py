import os
from pathlib import Path
from tempfile import TemporaryDirectory


def pytest_configure(config):
    from app.database import vector_store

    # Fixtures recreate collections, so keep each pytest process off the app database.
    directory = TemporaryDirectory(prefix="rag-pytest-", ignore_cleanup_errors=True)
    config.add_cleanup(directory.cleanup)
    vector_store.CHROMA_DATA_PATH = directory.name
    os.environ["RAG_UPLOAD_DIR"] = str(Path(directory.name) / "uploads")
