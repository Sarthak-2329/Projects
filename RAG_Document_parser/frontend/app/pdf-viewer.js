"use client";

import { useEffect, useRef, useState } from "react";
import { getDocument, GlobalWorkerOptions, Util } from "pdfjs-dist";
import { api } from "./transport.mjs";

GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
const normalize = (value) => value.toLowerCase().replace(/\s+/g, " ").trim();

export default function PdfViewer({ citation }) {
  const [document, setDocument] = useState(null);
  const [pageNumber, setPageNumber] = useState(citation.page || 1);
  const [error, setError] = useState("");
  const [size, setSize] = useState(null);
  const [highlighted, setHighlighted] = useState(false);
  const stage = useRef(null);
  const canvas = useRef(null);
  const pdf = /\.pdf$/i.test(citation.filename) && citation.document_id;

  useEffect(() => {
    if (!pdf) return;
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect));
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, [pdf]);

  useEffect(() => {
    if (!pdf) return;
    const task = getDocument({ url: `${api}/documents/${encodeURIComponent(citation.document_id)}/file`, isEvalSupported: false });
    let active = true;
    task.promise.then((result) => {
      if (!active) return;
      setPageNumber(Math.min(Math.max(1, citation.page || 1), result.numPages));
      setDocument(result);
    }).catch(() => { if (active) setError("Could not open the original PDF. It may have been deleted or replaced."); });
    return () => { active = false; task.destroy().catch(() => {}); };
  }, [pdf, citation.page, citation.document_id]);

  useEffect(() => {
    if (!document || !size?.width || !size?.height) return;
    let stopped = false;
    let render;
    setHighlighted(false);
    async function draw() {
      const page = await document.getPage(pageNumber);
      if (stopped) return;
      const natural = page.getViewport({ scale: 1 });
      const scale = Math.min(size.width / natural.width, size.height / natural.height);
      const viewport = page.getViewport({ scale });
      const target = canvas.current;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      target.width = Math.floor(viewport.width * ratio);
      target.height = Math.floor(viewport.height * ratio);
      target.style.width = `${Math.floor(viewport.width)}px`;
      target.style.height = `${Math.floor(viewport.height)}px`;
      const context = target.getContext("2d");
      render = page.render({ canvas: target, canvasContext: context, viewport, transform: [ratio, 0, 0, ratio, 0, 0] });
      await render.promise;
      if (stopped || pageNumber !== citation.page) return;
      const text = await page.getTextContent();
      if (stopped) return;
      const passage = normalize(citation.chunk_text || "");
      let matched = false;
      context.save();
      context.scale(ratio, ratio);
      context.fillStyle = getComputedStyle(target).getPropertyValue("--color-pdf-highlight").trim();
      context.globalCompositeOperation = "multiply";
      context.globalAlpha = 0.38;
      for (const item of text.items) {
        if (!item.str || normalize(item.str).length < 8 || !passage.includes(normalize(item.str))) continue;
        const transform = Util.transform(viewport.transform, item.transform);
        const height = Math.hypot(transform[2], transform[3]);
        context.fillRect(transform[4], transform[5] - height, item.width * scale, height * 1.15);
        matched = true;
      }
      context.restore();
      setHighlighted(matched);
    }
    draw().catch(() => { if (!stopped) setError("Could not render this PDF page."); });
    return () => { stopped = true; render?.cancel(); };
  }, [document, pageNumber, citation.page, citation.chunk_text, size]);

  if (!pdf) return <div><p>Original PDF viewing is unavailable for this citation.</p><blockquote>{citation.chunk_text}</blockquote></div>;
  return <div className="pdf-shell">
    <p role="status">{error || (!document ? "Loading PDF…" : highlighted ? "Cited text highlighted" : `Page ${pageNumber} of ${document.numPages}`)}</p>
    <div className="pdf-stage" ref={stage}><canvas ref={canvas} aria-label={`PDF page ${pageNumber}`} /></div>
    {document && <div className="pdf-controls"><button className="button" disabled={pageNumber <= 1} onClick={() => setPageNumber((n) => n - 1)}>Previous</button>
      <span>Page {pageNumber} of {document.numPages}</span><button className="button" disabled={pageNumber >= document.numPages} onClick={() => setPageNumber((n) => n + 1)}>Next</button></div>}
  </div>;
}
