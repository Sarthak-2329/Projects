"""Opt-in answer evaluation for a local run with a configured provider."""

import argparse
import json
import re
from pathlib import Path

from eval.run_eval import DIRECTORY, MODES, TOP_K, benchmark_corpus, normalize


def answer_is_correct(case, answer):
    if case["type"] == "no_answer":
        return bool(re.search(r"\b(?:i (?:don't|do not) know|cannot answer|insufficient information)\b", answer, re.I))
    text = f" {normalize(answer)} "
    return all(f" {normalize(keyword)} " in text for keyword in case["answer_keywords"])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--allow-provider", action="store_true", help="Send synthetic passages and questions to the configured LLM provider")
    parser.add_argument("--output", type=Path, default=DIRECTORY / "live_answer_results.json")
    args = parser.parse_args()
    if not args.allow_provider:
        parser.error("--allow-provider is required to send the benchmark data to your provider")

    rows = []
    with benchmark_corpus() as (store, questions):
        from app.services.query import answer_from_chunks
        from app.services.retrieval import retrieve

        for case in questions:
            for mode in MODES:
                chunks = retrieve(case["question"], None, TOP_K, mode, store)
                try:
                    result = answer_from_chunks(case["question"], chunks)
                except Exception as exc:
                    rows.append({"id": case["id"], "mode": mode, "error": type(exc).__name__})
                    continue
                rows.append({"id": case["id"], "mode": mode, **result, "correct": answer_is_correct(case, result["answer"])})

    summary = {}
    for mode in MODES:
        results = [row for row in rows if row["mode"] == mode]
        summary[mode] = {
            "correct": sum(row.get("correct", False) for row in results),
            "total": len(results),
            "errors": sum("error" in row for row in results),
        }
    args.output.write_text(json.dumps({"summary": summary, "results": rows}, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(summary, indent=2))
    return int(any(result["errors"] for result in summary.values()))


if __name__ == "__main__":
    raise SystemExit(main())
