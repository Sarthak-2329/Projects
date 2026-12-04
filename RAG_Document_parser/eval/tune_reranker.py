"""Select settings on the original cases, then evaluate the frozen selection separately."""

import argparse
import itertools
import json

from eval.run_eval import DIRECTORY, TOP_K, benchmark_corpus, passage_ranks

MODELS = {"MiniLM": "cross-encoder/ms-marco-MiniLM-L6-v2", "BGE": "BAAI/bge-reranker-base"}
VARIANTS = list(itertools.product(MODELS, (20, 30), (0.0, 0.5), (0, 2)))


def evaluate(variants, held_out=False):
    cases = {}
    hints = {}
    with benchmark_corpus(held_out) as (store, questions):
        from app.services.retrieval import candidate_pool, rank_candidates, retrieval_confidence, retrieve, score_candidates

        for case in questions:
            question, evidence = case["question"], case["evidence"]
            hybrid = retrieve(question, None, TOP_K, "hybrid", store)
            anchors = hybrid[:2]
            pools = {count: candidate_pool(question, None, count, store, []) for _, count, _, _ in variants}
            union = {chunk["chunk_id"]: chunk for chunk in [*anchors, *(c for pool in pools.values() for c in pool)]}
            scores = {
                label: {c["chunk_id"]: c["rerank_score"] for c in score_candidates(question, union.values(), MODELS[label])}
                for label in dict.fromkeys(variant[0] for variant in variants)
            }
            results = {"Hybrid": hybrid}
            for label, count, weight, keep in variants:
                protected = {c["chunk_id"] for c in anchors[:keep]}
                pool = pools[count]
                ids = {c["chunk_id"] for c in pool}
                pool = pool + [c for c in anchors[:keep] if c["chunk_id"] not in ids]
                scored = [{**c, "rerank_score": scores[label][c["chunk_id"]]} for c in pool]
                ranked = rank_candidates(scored, TOP_K, weight, protected)
                results[f"{label} / {count} / {weight:g} / {keep}"] = ranked
            if evidence:
                cases[case["id"]] = {key: passage_ranks(evidence, chunks) for key, chunks in results.items()}
            hints[case["id"]] = {key: retrieval_confidence(chunks) for key, chunks in results.items()}
            print(case["id"], flush=True)
    return cases, hints


def summarize(cases):
    keys = next(iter(cases.values()))
    return {
        key: [sum(None not in row[key] for row in cases.values()), sum(1 in row[key] for row in cases.values())]
        for key in keys
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--held-out", action="store_true")
    args = parser.parse_args()
    training = DIRECTORY / "tuning_results.json"
    variants = VARIANTS
    if args.held_out:
        chosen = json.loads(training.read_text(encoding="utf-8"))["chosen"]
        variants = [tuple(chosen)] if chosen else []
    cases, hints = evaluate(variants, args.held_out)
    metrics = summarize(cases)
    if not args.held_out:
        best = max(metrics, key=metrics.get)
        chosen = next((v for v in VARIANTS if f"{v[0]} / {v[1]} / {v[2]:g} / {v[3]}" == best), None)
    output = {"chosen": chosen, "answerable": len(cases), "metrics": metrics, "cases": cases, "confidence": hints}
    path = DIRECTORY / ("held_out_results.json" if args.held_out else "tuning_results.json")
    path.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
