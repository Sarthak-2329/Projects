"""Compare cold and warm local query performance with a mocked provider."""

import argparse
import json
import math
import os
import platform
import statistics
import subprocess
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from time import perf_counter


def peak_rss_mib():
    if sys.platform == "win32":
        import ctypes
        from ctypes import wintypes

        class Counters(ctypes.Structure):
            _fields_ = [("size", wintypes.DWORD), ("faults", wintypes.DWORD)] + [
                (field, ctypes.c_size_t) for field in (
                    "peak_rss", "rss", "peak_paged", "paged", "peak_nonpaged", "nonpaged", "pagefile", "peak_pagefile",
                )
            ]

        kernel = ctypes.WinDLL("kernel32", use_last_error=True)
        kernel.GetCurrentProcess.restype = wintypes.HANDLE
        counters = Counters()
        counters.size = ctypes.sizeof(counters)
        get_memory = ctypes.WinDLL("psapi", use_last_error=True).GetProcessMemoryInfo
        get_memory.argtypes = [wintypes.HANDLE, ctypes.POINTER(Counters), wintypes.DWORD]
        if not get_memory(kernel.GetCurrentProcess(), ctypes.byref(counters), counters.size):
            raise ctypes.WinError(ctypes.get_last_error())
        return counters.peak_rss / 2**20
    import resource

    value = resource.getrusage(resource.RUSAGE_SELF).ru_maxrss
    return value / (2**20 if sys.platform == "darwin" else 1024)


def measure(data_path, mode):
    os.environ["RAG_CHROMA_DIR"] = data_path
    os.environ["RAG_RERANK_ENABLED"] = "true" if mode == "rerank" else "false"
    os.environ["RAG_RERANK_CANDIDATES"] = "30"
    os.environ["RAG_RERANK_RRF_WEIGHT"] = "0"
    os.environ["RAG_RERANK_KEEP_HYBRID"] = "0"
    os.environ["RAG_RERANK_MODEL"] = "cross-encoder/ms-marco-MiniLM-L6-v2"

    imported = perf_counter()
    from app.services.llm import set_generate_override
    from app.services.query import run_query
    from eval.run_eval import DIRECTORY

    set_generate_override(lambda _: "Example answer [1].")
    questions = json.loads((DIRECTORY / "held_out_questions.json").read_text(encoding="utf-8"))
    startup_ms = (perf_counter() - imported) * 1000
    latency = []
    for case in [questions[0], *questions, *questions, *questions]:
        started = perf_counter()
        run_query(case["question"])
        latency.append((perf_counter() - started) * 1000)
    cold, warm = latency[0], latency[1:]
    return {
        "startup_ms": round(startup_ms, 1), "cold_first_ms": round(cold, 1),
        "p50_ms": round(statistics.median(warm), 1),
        "p95_ms": round(sorted(warm)[math.ceil(len(warm) * .95) - 1], 1),
        "peak_rss_mib": round(peak_rss_mib(), 1), "warm_queries": len(warm),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("eval/latency_results.json"))
    parser.add_argument("--child", choices=["prepare", "hybrid", "rerank"])
    parser.add_argument("--index")
    args = parser.parse_args()
    if args.child == "prepare":
        from eval.run_eval import benchmark_corpus

        with benchmark_corpus(held_out=True, data_path=args.index):
            pass
        return
    if args.child:
        print(json.dumps(measure(args.index, args.child)))
        return
    env = {**os.environ, "OMP_NUM_THREADS": "1", "MKL_NUM_THREADS": "1", "HF_HUB_OFFLINE": "1"}
    output = {"platform": platform.platform(), "torch_threads": 1, "results": {}}
    with TemporaryDirectory(prefix="rag-latency-", ignore_cleanup_errors=True) as directory:
        base = [sys.executable, "-m", "eval.benchmark_latency", "--index", directory, "--child"]
        subprocess.run([*base, "prepare"], env=env, check=True)
        for mode in ("hybrid", "rerank"):
            stdout = subprocess.check_output([*base, mode], env=env, text=True)
            output["results"][mode] = json.loads(stdout)
    args.output.write_text(json.dumps(output, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(output, indent=2))


if __name__ == "__main__":
    main()
