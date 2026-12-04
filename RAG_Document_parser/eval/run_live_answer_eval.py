"""Opt-in answer evaluation for a local run with a configured provider."""

import argparse
import json
import re
import time
from pathlib import Path

import httpx

from app.services.llm import retry_after_seconds
from eval.run_eval import DIRECTORY, MODES, TOP_K, benchmark_corpus, normalize


def answer_is_correct(case, answer):
    if case["type"] == "no_answer":
        return bool(re.search(r"\b(?:i (?:don't|do not) know|cannot answer|insufficient information)\b", answer, re.I))
    text = f" {normalize(answer)} "
    return all(f" {normalize(keyword)} " in text for keyword in case["answer_keywords"])


def request_answer(call, interval, retries):
    for attempt in range(retries + 1):
        time.sleep(interval)
        try:
            return call()
        except httpx.HTTPStatusError as exc:
            if exc.response.status_code != 429 or attempt == retries:
                raise
            retry_after = exc.response.headers.get("Retry-After", "")
            wait = retry_after_seconds(retry_after) or 15 * 2**attempt
            time.sleep(wait)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--allow-provider", action="store_true", help="Send synthetic passages and questions to the configured LLM provider")
    parser.add_argument("--output", type=Path, default=DIRECTORY / "live_answer_results.json")
    parser.add_argument("--interval", type=float, default=12, help="Seconds to wait before each generation attempt")
    parser.add_argument("--retries", type=int, default=4, help="Additional attempts after HTTP 429")
    parser.add_argument("--resume", action="store_true", help="Reuse completed cases from the same output file")
    args = parser.parse_args()
    if not args.allow_provider:
        parser.error("--allow-provider is required to send the benchmark data to your provider")

    if args.interval < 0 or args.retries < 0:
        parser.error("--interval and --retries must be nonnegative")
    rows = []
    if args.resume and args.output.exists():
        rows = [row for row in json.loads(args.output.read_text(encoding="utf-8"))["results"] if "correct" in row]
    finished = {(row["id"], row["mode"]) for row in rows}
    rate_limited = False
    with benchmark_corpus() as (store, questions):
        from app.services.query import answer_from_chunks
        from app.services.retrieval import retrieve

        for case in questions:
            for mode in MODES:
                if (case["id"], mode) in finished:
                    continue
                chunks = retrieve(case["question"], None, TOP_K, mode, store)
                try:
                    result = request_answer(lambda: answer_from_chunks(case["question"], chunks), args.interval, args.retries)
                except Exception as exc:
                    rows.append({"id": case["id"], "mode": mode, "error": type(exc).__name__})
                    rate_limited = isinstance(exc, httpx.HTTPStatusError) and exc.response.status_code == 429
                else:
                    rows.append({"id": case["id"], "mode": mode, **result, "correct": answer_is_correct(case, result["answer"])})
                checkpoint = args.output.with_suffix(args.output.suffix + ".tmp")
                checkpoint.write_text(json.dumps({"results": rows}, indent=2) + "\n", encoding="utf-8")
                checkpoint.replace(args.output)
                if rate_limited:
                    break
            if rate_limited:
                break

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
