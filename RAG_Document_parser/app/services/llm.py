"""Provider-independent generation, streaming, retries, and response caching."""

import hashlib
import json
import os
import time
from collections import OrderedDict
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from threading import Lock

import httpx


PROVIDERS = {
    "gemini": "gemini-3.1-flash-lite",
    "openai": "gpt-4o-mini",
    "anthropic": "claude-haiku-4-5-20251001",
}
_override_fn = None
_cache = OrderedDict()
_cache_lock = Lock()
_cache_epoch = 0


def cache_epoch():
    with _cache_lock:
        return _cache_epoch


def invalidate_answer_cache():
    global _cache_epoch
    with _cache_lock:
        _cache_epoch += 1
        _cache.clear()


class ProviderResponseError(RuntimeError):
    pass


def set_generate_override(fn):
    """Use a deterministic callable in tests without contacting a provider."""
    global _override_fn
    _override_fn = fn


def _provider_settings():
    primary = os.getenv("LLM_PROVIDER", "").lower()
    fallback = os.getenv("LLM_FALLBACK_PROVIDER", "").lower()
    for name in (primary, fallback):
        if name and name not in PROVIDERS:
            raise RuntimeError(f"Unsupported LLM provider: {name}")
    keys = {name: os.getenv(f"{name.upper()}_API_KEY") for name in PROVIDERS}
    primary = primary or next((name for name, key in keys.items() if key), "")
    settings = tuple(
        (name, os.getenv(f"LLM_{name.upper()}_MODEL", PROVIDERS[name]), keys[name])
        for name in dict.fromkeys((primary, fallback)) if keys.get(name)
    )
    if not settings:
        raise RuntimeError("Configure an API key for the primary or fallback LLM provider.")
    return settings


def _make_request(provider, model, key, prompt, stream):
    if provider == "gemini":
        method = "streamGenerateContent" if stream else "generateContent"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:{method}"
        return url, {
            "headers": {"x-goog-api-key": key}, "params": {"alt": "sse"} if stream else {},
            "json": {
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"temperature": 0.2, "maxOutputTokens": 1024},
            },
        }
    payload = {"model": model, "messages": [{"role": "user", "content": prompt}], "temperature": 0.2, "max_tokens": 1024, "stream": stream}
    if provider == "openai":
        return "https://api.openai.com/v1/chat/completions", {"headers": {"Authorization": f"Bearer {key}"}, "json": payload}
    return "https://api.anthropic.com/v1/messages", {
        "headers": {"x-api-key": key, "anthropic-version": "2023-06-01"}, "json": payload,
    }


def _extract_text(provider, data, stream):
    if data.get("error"):
        raise ProviderResponseError("Provider returned an error event.")
    if provider == "gemini":
        choices = data.get("candidates") or [{}]
        parts = choices[0].get("content", {}).get("parts", [])
        return "".join(part.get("text", "") for part in parts if not part.get("thought"))
    if provider == "openai":
        choices = data.get("choices") or [{}]
        return choices[0].get("delta" if stream else "message", {}).get("content") or ""
    if stream:
        delta = data.get("delta", {})
        return delta.get("text", "") if data.get("type") == "content_block_delta" and delta.get("type") == "text_delta" else ""
    return "".join(part.get("text", "") for part in data.get("content", []) if part.get("type") == "text")


def _sse_data(lines):
    data_lines = []
    for line in lines:
        if line.startswith("data:"):
            data_lines.append(line[5:].removeprefix(" "))
        elif not line and data_lines:
            yield "\n".join(data_lines)
            data_lines.clear()
    if data_lines:
        yield "\n".join(data_lines)


def _request_tokens(provider, model, key, prompt, stream):
    url, request = _make_request(provider, model, key, prompt, stream)
    if not stream:
        response = httpx.post(url, timeout=60, **request)
        response.raise_for_status()
        yield _extract_text(provider, response.json(), False)
        return
    finished = False
    with httpx.stream("POST", url, timeout=60, **request) as response:
        response.raise_for_status()
        for frame in _sse_data(response.iter_lines()):
            if frame == "[DONE]":
                finished = True
                break
            data = json.loads(frame)
            if provider == "gemini":
                finished |= bool((data.get("candidates") or [{}])[0].get("finishReason"))
            elif provider == "openai":
                finished |= bool((data.get("choices") or [{}])[0].get("finish_reason"))
            else:
                finished |= data.get("type") == "message_stop"
            token = _extract_text(provider, data, True)
            if token:
                yield token
    if not finished:
        raise ProviderResponseError("Provider stream ended before the completion event.")


def retry_after_seconds(value):
    if value.isdecimal():
        return float(value)
    if value:
        try:
            date = parsedate_to_datetime(value)
            return max(0.0, (date - datetime.now(timezone.utc)).total_seconds())
        except (TypeError, ValueError, OverflowError):
            pass
    return 0.0


def _retry_delay(error, attempt):
    baseline = 2 ** attempt
    if isinstance(error, httpx.HTTPStatusError):
        code = error.response.status_code
        if code not in (408, 429) and not 500 <= code < 600:
            return None
        wait = retry_after_seconds(error.response.headers.get("Retry-After", ""))
        return min(60, max(baseline, wait))
    return baseline


def _generate(prompt, stream, cache_context):
    if _override_fn is not None:
        yield _override_fn(prompt)
        return
    providers = _provider_settings()
    cache_size = max(0, int(os.getenv("LLM_CACHE_SIZE", "64")))
    cache_ttl = max(0, int(os.getenv("LLM_CACHE_TTL_SECONDS", "300")))
    epoch, scope, rewritten = cache_context if cache_context is not None else (cache_epoch(), None, None)
    cache_key = hashlib.sha256(repr((epoch, scope, rewritten, providers, prompt)).encode()).digest()
    with _cache_lock:
        entry = _cache.pop(cache_key, None)
        cached = entry and epoch == _cache_epoch and cache_size and time.monotonic() - entry[0] < cache_ttl
        if cached:
            _cache[cache_key] = entry
    if cached:
        yield entry[1]
        return

    retries = min(5, max(0, int(os.getenv("LLM_MAX_RETRIES", "2"))))
    for provider in providers:
        for attempt in range(retries + 1):
            parts = []
            try:
                for token in _request_tokens(*provider, prompt, stream):
                    if token:
                        parts.append(token)
                        yield token
                if not parts:
                    raise ProviderResponseError("Provider returned no answer text.")
            except (httpx.HTTPError, ProviderResponseError, ValueError, TypeError, KeyError) as exc:
                if parts:
                    raise
                last_error = exc
                delay = _retry_delay(exc, attempt)
                if delay is None or attempt == retries:
                    break
                time.sleep(delay)
            else:
                if cache_size and cache_ttl:
                    with _cache_lock:
                        if epoch == _cache_epoch:
                            _cache[cache_key] = (time.monotonic(), "".join(parts))
                            while len(_cache) > cache_size:
                                _cache.popitem(last=False)
                return
    raise last_error


def generate_answer(prompt, *, cache_context=None):
    return "".join(_generate(prompt, stream=False, cache_context=cache_context))


def stream_answer(prompt, *, cache_context=None):
    yield from _generate(prompt, stream=True, cache_context=cache_context)
