# Phase 5 browser validation

Playwright drove Microsoft Edge against a production Next.js build and the local FastAPI backend. Chroma, extraction, embedding, reranking, uploads, jobs, feedback, and file serving ran normally on synthetic documents. A deterministic local provider supplied streamed text and follow-up rewrites. The mobile check used a 390px browser viewport.

| Viewport | Theme | Result | Empty workspace | Chat | Cited PDF |
| --- | --- | --- | --- | --- | --- |
| 1920 × 1080 | Light | Pass | [Empty](1920-light-empty.png) | [Chat](1920-light.png) | [PDF](1920-light-citation.png) |
| 1920 × 1080 | Dark | Pass | [Empty](1920-dark-empty.png) | [Chat](1920-dark.png) | [PDF](1920-dark-citation.png) |
| 1366 × 850 | Light | Pass | [Empty](1366-light-empty.png) | [Chat](1366-light.png) | [PDF](1366-light-citation.png) |
| 1366 × 850 | Dark | Pass | [Empty](1366-dark-empty.png) | [Chat](1366-dark.png) | [PDF](1366-dark-citation.png) |
| 390 × 844 | Light | Pass | [Empty](390-light-empty.png) | [Chat](390-light.png) | [PDF](390-light-citation.png) |
| 390 × 844 | Dark | Pass | [Empty](390-dark-empty.png) | [Chat](390-dark.png) | [PDF](390-dark-citation.png) |

Each row covers a valid PDF and job progress, duplicate detection, scanned/oversized/unsupported uploads, keep and replace on conflict, unscoped and scoped streaming queries, a follow-up rewrite, a no-answer response, a page-2 citation and text highlight, copy, feedback, history after reload, deletion, theme switching, and document-level overflow. Separate checks cover preserving scroll position during a stream, **Jump to latest**, and the visible retry message on a real backend `429`.

The contrast checks sampled computed colors and composited translucent surfaces in the browser. They also tested the empty-state gradient at its strongest color and checked sampled text sizes against the 14px minimum. The lowest sampled ratios were **5.34:1 in light mode** and **6.34:1 in dark mode**, above the 4.5:1 AA threshold for normal text. PDF highlighting depends on the source text layer.

[Six-second workspace recording](workspace-flow.webm) · [Machine-readable browser results](results.json)

The production build reported **144 kB** of first-load JavaScript for `/`. The PDF.js viewer and worker load when opening a citation. The full suite passed **50 pytest tests** and **4 frontend tests**. The offline reranker held-out result remained **15/16 complete@5** and **12/16 at rank one**.

## Reproduce locally

Use a new temporary fixture directory. In the project directory, run `python -m scripts.phase5_fixture <fixture-directory>`. It creates synthetic PDFs and starts the test API on port `18791`.

From `frontend`, install the locked dependencies with `npm ci` and run `npx playwright install ffmpeg`. Set `NEXT_PUBLIC_API_URL=http://127.0.0.1:18791` and `RAG_NEXT_DIST_DIR=.next-phase5` in that shell, then run `npm run build` and `npm run start -- --hostname 127.0.0.1 --port 18792`.

From the project directory, run `node frontend/phase5-browser.mjs <fixture-directory> docs/phase5`. The script defaults to installed Microsoft Edge. Set `PLAYWRIGHT_CHANNEL` to select another installed Chromium channel.
