import React, { useRef, useState } from 'react';
import { ChevronDown, Play, RotateCcw, X } from 'lucide-react';
import DocumentViewer from './rag/DocumentViewer';
import QuestionPanel from './rag/QuestionPanel';
import CitationConnector from './rag/CitationConnector';
import { exampleQuestion, suggestions } from './rag/sampleDocument';
import useRagDemo from './rag/useRagDemo';
import './rag/rag.css';

function Workspace({ demo, onExpand }) {
  const bodyRef = useRef(null);
  const citationsRef = useRef(null);

  return (
    <div className="preview-stage rag-stage">
      <div className="rag-toolbar">
        <span>Local demo</span>
        <label className="rag-suggestions">
          Questions <ChevronDown size={13} aria-hidden="true" />
          <select aria-label="Suggested questions" value="" onChange={e => demo.submit(e.target.value)}>
            <option value="" disabled>Choose a question</option>
            {suggestions.map(q => <option key={q} value={q}>{q}</option>)}
          </select>
        </label>
        <button type="button" className="rag-run" onClick={() => demo.submit(exampleQuestion)}>
          <Play size={12} aria-hidden="true" /> Run example
        </button>
        <button type="button" className="glass-icon-button rag-reset" aria-label="Reset document Q&A"
          title="Reset document Q&A" onClick={demo.reset}>
          <RotateCcw size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="rag-workspace">
        <DocumentViewer view={demo.view} navigate={demo.navigate} bodyRef={bodyRef} onExpand={onExpand} />
        <CitationConnector bodyRef={bodyRef} citationsRef={citationsRef} view={demo.view} />
        <QuestionPanel demo={demo} citationsRef={citationsRef} />
      </div>
    </div>
  );
}

export default function RagPreview() {
  const demo = useRagDemo();
  const reader = useRef(null);
  const [expanded, setExpanded] = useState(false);

  function expand() {
    reader.current.showModal();
    setExpanded(true);
  }

  return (
    <>
      <Workspace demo={demo} onExpand={expand} />
      <dialog className="rag-reader" ref={reader} aria-label="Expanded document Q&A"
        onClose={() => setExpanded(false)}
        onClick={e => { if (e.target === reader.current) reader.current.close(); }}>
        <div>
          <header>
            <h4>Document Q&amp;A</h4>
            <button type="button" aria-label="Close document reader" className="glass-icon-button"
              onClick={() => reader.current.close()}><X size={18} aria-hidden="true" /></button>
          </header>
          {expanded && <Workspace demo={demo} />}
        </div>
      </dialog>
    </>
  );
}
