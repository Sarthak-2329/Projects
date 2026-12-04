"""Compare local retrievers on exact passage coverage without an LLM."""

import json
import re
import sys
from contextlib import contextmanager, nullcontext
from pathlib import Path
from tempfile import TemporaryDirectory

DIRECTORY = Path(__file__).resolve().parent
if __package__ in (None, ""):
    sys.path.insert(0, str(DIRECTORY.parent))

from app.database import vector_store
from app.services.chunking import chunk_text
from app.services.embedding import generate_embeddings

MODES = {"vector": "Vector only", "hybrid": "Hybrid", "rerank": "Hybrid + rerank"}
TOP_K = 5


def normalize(text):
    return " ".join(re.findall(r"\w+", text.casefold()))


def passage_ranks(evidence, chunks):
    texts = [f" {normalize(chunk['text'])} " for chunk in chunks]
    return [
        next((rank for rank, text in enumerate(texts, 1) if f" {normalize(passage)} " in text), None)
        for passage in evidence
    ]


@contextmanager
def benchmark_corpus(held_out=False, data_path=None):
    directory = nullcontext(data_path) if data_path else TemporaryDirectory(prefix="rag-benchmark-", ignore_cleanup_errors=True)
    with directory as temp:
        # Retrieval modules also initialize serving stores on import. Point all stores
        # at the benchmark database while this standalone process runs the evaluation.
        original_path = vector_store.CHROMA_DATA_PATH
        vector_store.CHROMA_DATA_PATH = temp
        try:
            store = vector_store.VectorStore()
            chunks = []
            paths = sorted((DIRECTORY / "corpus").glob("*.txt"))
            if held_out:
                paths += sorted((DIRECTORY / "held_out_corpus").glob("*.txt"))
            for path in paths:
                pages = [
                    {"text": text.strip(), "source": path.name, "page_number": index}
                    for index, text in enumerate(path.read_text(encoding="utf-8").strip().split("\n\n"), 1)
                ]
                chunks.extend(chunk_text(pages))
            texts = [chunk["text"] for chunk in chunks]
            store.add_chunks(
                [chunk["chunk_id"] for chunk in chunks], generate_embeddings(texts),
                texts, [chunk["metadata"] for chunk in chunks],
            )
            name = "held_out_questions.json" if held_out else "retrieval_questions.json"
            questions = json.loads((DIRECTORY / name).read_text(encoding="utf-8"))
            for case in questions:
                if None in passage_ranks(case["evidence"], chunks):
                    raise ValueError(f"Gold passage missing from corpus for {case['id']}")
            yield store, questions
        finally:
            vector_store.CHROMA_DATA_PATH = original_path


def evidence_at(result, k):
    ranks = result["ranks"]
    return bool(ranks) and all(rank is not None and rank <= k for rank in ranks)


def build_report(rows):
    answerable = [row for row in rows if row["evidence"]]
    no_answer = [row for row in rows if not row["evidence"]]
    table = [
        "| Metric | " + " | ".join(MODES.values()) + " |",
        "| --- | ---: | ---: | ---: |",
    ]

    def add(label, cases, passes):
        values = [f"{sum(passes(case['methods'][mode]) for case in cases)}/{len(cases)}" for mode in MODES]
        table.append(f"| {label} | " + " | ".join(values) + " |")

    add("Complete evidence at 5", answerable, lambda result: evidence_at(result, TOP_K))
    add("First passage at rank 1", answerable, lambda result: 1 in result["ranks"])
    for kind, label in (("paraphrase", "Paraphrase"), ("exact_id", "Exact ID"), ("multi_chunk", "Multi-chunk")):
        cases = [row for row in answerable if row["type"] == kind]
        add(f"{label} complete at 5", cases, lambda result: evidence_at(result, TOP_K))
    add("No-answer flagged low", no_answer, lambda result: result["confidence"] == "low")
    add("Answerable flagged low", answerable, lambda result: result["confidence"] == "low")

    details = [
        "| Case | Type | Question | " + " | ".join(MODES.values()) + " |",
        "| --- | --- | --- | --- | --- | --- |",
    ]
    for row in rows:
        values = []
        for result in row["methods"].values():
            if row["evidence"]:
                ranks = ", ".join(str(rank) if rank is not None else "miss" for rank in result["ranks"])
                values.append(ranks)
            else:
                values.append(result["confidence"])
        details.append(f"| {row['id']} | {row['type']} | {row['question']} | " + " | ".join(values) + " |")
    return "\n".join(table), "\n".join(details)


def run_eval():
    rows = []
    with benchmark_corpus() as (store, questions):
        from app.services.retrieval import retrieval_confidence, retrieve

        for case in questions:
            methods = {}
            for mode in MODES:
                chunks = retrieve(case["question"], None, TOP_K, mode, store)
                methods[mode] = {
                    "ranks": passage_ranks(case["evidence"], chunks),
                    "confidence": retrieval_confidence(chunks),
                    "chunks": [chunk["chunk_id"] for chunk in chunks],
                }
            rows.append({**case, "methods": methods})

    table, details = build_report(rows)
    report = (
        "# Retrieval benchmark\n\n"
        "Four synthetic campus operations documents. All methods return five chunks. "
        "Every labeled passage must appear in the top five for complete evidence. "
        "Low confidence is a UI hint. The no-answer row measures how often that hint appears.\n\n"
        f"{table}\n\n## Per-question results\n\n"
        "Cells show one rank per expected passage, or the confidence for no-answer cases.\n\n"
        f"{details}\n"
    )
    (DIRECTORY / "retrieval_results.json").write_text(json.dumps(rows, indent=2) + "\n", encoding="utf-8")
    (DIRECTORY / "retrieval_results.md").write_text(report, encoding="utf-8")
    print(table)


if __name__ == "__main__":
    run_eval()
