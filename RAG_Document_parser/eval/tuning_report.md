# Reranker tuning

Settings were selected by complete evidence at five and then rank one on the original 48 questions. The eight no-answer cases have no passage ranks. Ties use the simpler configuration without a protected slot.

| Model | Pool | RRF weight | Protected | Complete@5 | Rank 1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hybrid | — | — | — | 40/40 | 28/40 |
| MiniLM | 20 | 0 | 0 | 37/40 | 37/40 |
| MiniLM | 20 | 0 | 2 | 39/40 | 39/40 |
| MiniLM | 20 | 0.5 | 0 | 37/40 | 37/40 |
| MiniLM | 20 | 0.5 | 2 | 39/40 | 37/40 |
| MiniLM | 30 | 0 | 0 | 40/40 | 40/40 |
| MiniLM | 30 | 0 | 2 | 40/40 | 40/40 |
| MiniLM | 30 | 0.5 | 0 | 40/40 | 38/40 |
| MiniLM | 30 | 0.5 | 2 | 40/40 | 38/40 |
| BGE | 20 | 0 | 0 | 37/40 | 36/40 |
| BGE | 20 | 0 | 2 | 39/40 | 38/40 |
| BGE | 20 | 0.5 | 0 | 37/40 | 37/40 |
| BGE | 20 | 0.5 | 2 | 39/40 | 37/40 |
| BGE | 30 | 0 | 0 | 40/40 | 39/40 |
| BGE | 30 | 0 | 2 | 40/40 | 39/40 |
| BGE | 30 | 0.5 | 0 | 40/40 | 39/40 |
| BGE | 30 | 0.5 | 2 | 40/40 | 39/40 |

## Held-out set

The 20 cases include two new documents with distinct structures. The selected configuration was evaluated after selection, alongside plain hybrid.

| Method | Complete@5 | Rank 1 |
| --- | ---: | ---: |
| Hybrid | 12/16 | 11/16 |
| MiniLM, 30 candidates | 15/16 | 12/16 |

Four held-out no-answer cases have no passage ranks. Confidence recorded for these cases is a UI hint.

Run `python -m eval.tune_reranker` for the sweep, then `python -m eval.tune_reranker --held-out` to evaluate the frozen choice.
