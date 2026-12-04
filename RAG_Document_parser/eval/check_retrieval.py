"""Gate CI on held-out evidence coverage without contacting an LLM."""

import argparse
import json
from pathlib import Path

from eval.run_eval import DIRECTORY, TOP_K, benchmark_corpus, passage_ranks


def evaluate(config):
    metrics = {mode: {"complete_at_5": 0, "rank_1": 0} for mode in ("hybrid", "rerank")}
    with benchmark_corpus(held_out=True) as (store, questions):
        from app.services.retrieval import retrieve

        answerable = [case for case in questions if case["evidence"]]
        if len(answerable) != config["answerable"]:
            raise ValueError("Held-out answerable case count differs from the threshold configuration.")
        for case in answerable:
            for mode, counts in metrics.items():
                chunks = retrieve(case["question"], None, TOP_K, mode, store)
                ranks = passage_ranks(case["evidence"], chunks)
                counts["complete_at_5"] += None not in ranks
                counts["rank_1"] += 1 in ranks
    return metrics


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--thresholds", type=Path, default=DIRECTORY / "retrieval_thresholds.json")
    args = parser.parse_args()
    config = json.loads(args.thresholds.read_text(encoding="utf-8"))
    metrics = evaluate(config)
    failed = False
    for mode, counts in metrics.items():
        for metric, score in counts.items():
            floor = config[mode][metric]
            if not 0 <= floor <= config["answerable"]:
                raise ValueError(f"Invalid floor for {mode} {metric}: {floor}")
            passes = score >= floor
            print(f"{'PASS' if passes else 'FAIL'} {mode} {metric}: {score}/{config['answerable']} (minimum {floor})")
            failed |= not passes
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
