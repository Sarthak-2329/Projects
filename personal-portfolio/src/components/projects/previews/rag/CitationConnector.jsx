import React, { useEffect, useRef, useState } from 'react';

export default function CitationConnector({ bodyRef, citationsRef, view }) {
  const svgRef = useRef(null);
  const [points, setPoints] = useState(null);

  // The answer panel follows the SVG in the grid. Wait for both sibling
  // refs to be attached before measuring the source and citation.
  useEffect(() => {
    const body = bodyRef.current;
    const marks = [...body.querySelectorAll('mark')];
    const citations = citationsRef.current;
    const svg = svgRef.current;

    function align() {
      const clip = body.getBoundingClientRect();
      const source = marks.map(mark => mark.getBoundingClientRect())
        .find(rect => rect.bottom > clip.top && rect.top < clip.bottom);
      if (!source) {
        setPoints(null);
        return;
      }
      const box = svg.getBoundingClientRect();
      const chip = citations.querySelector('[aria-current]') ?? citations;
      const target = chip.getBoundingClientRect();
      if (box.width > box.height) {
        // In the stacked reader connect the bottom of the page to the answer.
        const x = (source.left + source.right) / 2 - box.left;
        setPoints({ x1: x, y1: 0, x2: box.width / 2, y2: box.height });
      } else {
        const start = (Math.max(clip.top, source.top) + Math.min(clip.bottom, source.bottom)) / 2;
        setPoints({ x1: 0, x2: box.width, y1: start - box.top, y2: target.top + target.height / 2 - box.top });
      }
    }

    align();
    const observer = new ResizeObserver(align);
    [svg, body, citations, ...marks.map(mark => mark.parentElement)].forEach(el => observer.observe(el));
    body.addEventListener('scroll', align, { passive: true });
    return () => {
      observer.disconnect();
      body.removeEventListener('scroll', align);
    };
  }, [bodyRef, citationsRef, view.evidence, view.page, view.revision, view.stage]);

  const { x1, x2, y1, y2 } = points ?? {};
  const controls = points && (x1 === 0
    ? `${x2 * .65} ${y1} ${x2 * .35} ${y2}`
    : `${x1} ${y2 * .65} ${x2} ${y2 * .35}`);
  const d = points && `M${x1} ${y1} C${controls} ${x2} ${y2}`;
  return (
    <svg className="citation-path" ref={svgRef} aria-hidden="true">
      {points && <>
        <path d={d} strokeDasharray="3 3" />
        {view.revision > 0 && <path key={view.revision} d={d} pathLength="1" className="rag-trace" />}
        <circle cx={x1} cy={y1} r="2.6" />
        <circle cx={x2} cy={y2} r="2.6" />
      </>}
    </svg>
  );
}
