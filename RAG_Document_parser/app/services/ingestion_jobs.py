import logging
import os
from threading import Lock
from time import monotonic
from uuid import uuid4

from app.services.extraction import DocumentError
from app.services.ingestion import ingest_document


_logger = logging.getLogger(__name__)
_progress = {"extracting": 15, "chunking": 35, "embedding": 55, "storing": 85}


class IngestionJobs:
    def __init__(self):
        self._records = {}
        self._lock = Lock()

    def _prune(self):
        now = monotonic()
        retained = [(key, expires) for key, (_, expires) in self._records.items() if expires is not None]
        for index, (key, expires) in enumerate(sorted(retained, key=lambda item: item[1], reverse=True)):
            if expires <= now or index >= 256:
                del self._records[key]

    def reserve(self):
        limit = max(1, int(os.getenv("RAG_MAX_UPLOAD_JOBS", "8")))
        with self._lock:
            self._prune()
            if sum(expires is None for _, expires in self._records.values()) >= limit:
                raise DocumentError(503, "The upload queue is full. Try again shortly.")
            job_id = uuid4().hex
            self._records[job_id] = ({"job_id": job_id, "status": "queued", "progress": 0}, None)
        return job_id

    def get(self, job_id):
        with self._lock:
            self._prune()
            if job_id not in self._records:
                raise DocumentError(404, "Upload job not found or expired.")
            return self._records[job_id][0].copy()

    def run(self, job_id, file_bytes, filename, content_type, replace):
        def update(stage):
            with self._lock:
                job, _ = self._records[job_id]
                job.update(status=stage, progress=_progress[stage])

        try:
            result = ingest_document(file_bytes, filename, content_type, replace, progress=update)
        except DocumentError as exc:
            final = {"status": "failed", "error": exc.detail, "error_status": exc.status}
        except Exception:
            _logger.error("Background document ingestion failed", extra={"job_id": job_id})
            final = {"status": "failed", "error": "Ingestion failed.", "error_status": 500}
        else:
            final = {"status": "completed", "progress": 100, "result": result}
        with self._lock:
            job, _ = self._records[job_id]
            job.update(final)
            ttl = max(1, int(os.getenv("RAG_JOB_TTL_SECONDS", "3600")))
            self._records[job_id] = (job, monotonic() + ttl)


jobs = IngestionJobs()
