import json
import logging
import math
import os
from collections import OrderedDict, deque
from threading import Lock
from time import monotonic, perf_counter

from fastapi import HTTPException


logger = logging.getLogger("rag.query")
logger.setLevel(logging.INFO)
logger.addHandler(logging.StreamHandler())
logger.propagate = False


class QueryRateLimiter:
    def __init__(self):
        self._users = OrderedDict()
        self._lock = Lock()

    def consume(self, client):
        limit = int(os.getenv("RAG_QUERY_RATE_LIMIT", "30"))
        if limit <= 0:
            return
        window = max(1, int(os.getenv("RAG_QUERY_RATE_WINDOW_SECONDS", "60")))
        with self._lock:
            now = monotonic()
            timestamps = self._users.pop(client, deque())
            self._users[client] = timestamps
            if len(self._users) > 4096:
                self._users.popitem(last=False)
            while timestamps and timestamps[0] <= now - window:
                timestamps.popleft()
            if len(timestamps) >= limit:
                retry_after = str(max(1, math.ceil(timestamps[0] + window - now)))
                raise HTTPException(429, "Query rate limit exceeded.", headers={"Retry-After": retry_after})
            timestamps.append(now)


class QueryLogMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        path = scope.get("path")
        if scope["type"] != "http" or scope.get("method") != "POST" or path not in {"/query", "/query/stream"}:
            await self.app(scope, receive, send)
            return
        started = perf_counter()
        status = 500

        async def observe(message):
            nonlocal status
            if message["type"] == "http.response.start":
                status = message["status"]
            await send(message)

        try:
            await self.app(scope, receive, observe)
        finally:
            logger.info(json.dumps({
                "event": "query_completed", "path": path, "status": status,
                "latency_ms": round((perf_counter() - started) * 1000, 2),
            }))
