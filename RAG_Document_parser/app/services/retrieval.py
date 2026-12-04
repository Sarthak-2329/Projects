import os
from functools import lru_cache

from sentence_transformers import CrossEncoder

from app.database.vector_store import document_lock
from app.services.hybrid_search import hybrid_query


def enabled(name: str, default: str = "false") -> bool:
    return os.getenv(name, default).strip().lower() in {"1", "true", "yes"}


@lru_cache(maxsize=2)
def get_reranker(model_name: str) -> CrossEncoder:
    return CrossEncoder(model_name, revision=os.getenv("RAG_RERANK_MODEL_REVISION"))


def score_candidates(question, chunks, model_name):
    if not chunks:
        return []
    model = get_reranker(model_name)
    scores = model.predict([(question, chunk["text"]) for chunk in chunks], show_progress_bar=False)
    return [{**chunk, "rerank_score": float(score)} for chunk, score in zip(chunks, scores)]


def _normalize(scores):
    low, high = min(scores), max(scores)
    return [(score - low) / (high - low) if high > low else 0.0 for score in scores]


def rank_candidates(chunks, top_k, blend=0.0, protected=()):
    if not chunks:
        return []
    raw = [chunk["rerank_score"] for chunk in chunks]
    scores = raw
    if blend:
        rrf = _normalize([chunk.get("rrf_score", 0.0) for chunk in chunks])
        scores = [(1 - blend) * cross + blend * hybrid for cross, hybrid in zip(_normalize(raw), rrf)]
    ranked = [chunks[index] for index in sorted(range(len(chunks)), key=scores.__getitem__, reverse=True)]
    mandatory = [chunk for chunk in ranked if chunk["chunk_id"] in protected] if protected else []
    remaining = top_k - len(mandatory)
    chosen = []
    for chunk in ranked:
        if chunk in mandatory:
            chosen.append(chunk)
        elif remaining > 0:
            chosen.append(chunk)
            remaining -= 1
    return chosen[:top_k]


def candidate_pool(question, document_id, count, store, anchors):
    chunks = hybrid_query(question, top_k=count, document_id=document_id, store=store)
    present = {chunk["chunk_id"] for chunk in chunks}
    return chunks + [chunk for chunk in anchors if chunk["chunk_id"] not in present]


def retrieve(question: str, document_id: str | None, top_k: int, mode: str, store):
    if mode == "vector":
        from app.services.embedding import generate_embeddings

        embedding = generate_embeddings([question])[0]
        with document_lock:
            return store.query_chunks(embedding, top_k=top_k, document_id=document_id)
    if mode == "hybrid":
        with document_lock:
            return hybrid_query(question, top_k=top_k, document_id=document_id, store=store)
    if mode != "rerank":
        raise ValueError(f"Unknown retrieval mode: {mode}")

    candidates = max(top_k, int(os.getenv("RAG_RERANK_CANDIDATES", "30")))
    keep = min(top_k, max(0, int(os.getenv("RAG_RERANK_KEEP_HYBRID", "0"))))
    blend = float(os.getenv("RAG_RERANK_RRF_WEIGHT", "0"))
    if not 0 <= blend <= 1:
        raise ValueError("RAG_RERANK_RRF_WEIGHT must be between 0 and 1")
    with document_lock:
        anchors = hybrid_query(question, top_k=top_k, document_id=document_id, store=store)[:keep] if keep else []
        chunks = candidate_pool(question, document_id, candidates, store, anchors)
    model = os.getenv("RAG_RERANK_MODEL", "cross-encoder/ms-marco-MiniLM-L6-v2")
    return rank_candidates(score_candidates(question, chunks, model), top_k, blend, {c["chunk_id"] for c in anchors})


def retrieval_confidence(chunks: list[dict]) -> str:
    if not chunks:
        return "low"
    if "rerank_score" in chunks[0]:
        score = chunks[0]["rerank_score"]
        low = float(os.getenv("RAG_RERANK_MEDIUM_MIN", "-2.0"))
        high = float(os.getenv("RAG_RERANK_HIGH_MIN", "3.0"))
    else:
        # Chroma's default distance is squared L2. Closer evidence scores higher.
        distances = [chunk["distance"] for chunk in chunks if chunk.get("distance") is not None]
        score = -min(distances, default=float("inf"))
        low = -float(os.getenv("RAG_VECTOR_MEDIUM_MAX_DISTANCE", "1.55"))
        high = -float(os.getenv("RAG_VECTOR_HIGH_MAX_DISTANCE", "1.15"))
    if low >= high:
        raise ValueError("Confidence thresholds must place high above medium")
    if score >= high:
        return "high"
    return "medium" if score >= low else "low"
