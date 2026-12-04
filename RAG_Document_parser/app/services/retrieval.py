import os
from functools import lru_cache

from sentence_transformers import CrossEncoder

from app.services.hybrid_search import hybrid_query


def enabled(name: str) -> bool:
    return os.getenv(name, "false").strip().lower() in {"1", "true", "yes"}


@lru_cache(maxsize=1)
def get_reranker(model_name: str) -> CrossEncoder:
    return CrossEncoder(model_name)


def retrieve(question: str, document_id: str | None, top_k: int, mode: str, store):
    if mode == "vector":
        from app.services.embedding import generate_embeddings

        embedding = generate_embeddings([question])[0]
        return store.query_chunks(embedding, top_k=top_k, document_id=document_id)
    if mode == "hybrid":
        return hybrid_query(question, top_k=top_k, document_id=document_id, store=store)
    if mode != "rerank":
        raise ValueError(f"Unknown retrieval mode: {mode}")

    candidates = max(top_k, int(os.getenv("RAG_RERANK_CANDIDATES", "20")))
    chunks = hybrid_query(question, top_k=candidates, document_id=document_id, store=store)
    if not chunks:
        return []
    model = get_reranker(os.getenv("RAG_RERANK_MODEL", "cross-encoder/ms-marco-MiniLM-L6-v2"))
    scores = model.predict([(question, chunk["text"]) for chunk in chunks], show_progress_bar=False)
    ranked = [{**chunk, "rerank_score": float(score)} for chunk, score in zip(chunks, scores)]
    return sorted(ranked, key=lambda chunk: chunk["rerank_score"], reverse=True)[:top_k]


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
