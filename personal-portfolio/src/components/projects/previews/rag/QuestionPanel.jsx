import React, { useEffect, useRef } from 'react';
import { ArrowUp, FileText, Sparkles } from 'lucide-react';

export default function QuestionPanel({ demo, citationsRef }) {
  const { draft, setDraft, view, submit, navigate } = demo;
  const { answer, evidence, stage, page } = view;
  const input = useRef(null);
  const pages = [...new Set(evidence.map(p => p.page))];
  const complete = stage === 'done';
  const text = stage === 'searching' ? 'Searching document…'
    : stage === 'evidence' ? 'Evidence found' : answer;

  useEffect(() => {
    const viewport = window.visualViewport;
    function reveal() {
      const field = input.current;
      if (!viewport || field !== document.activeElement) return;
      const bounds = field.getBoundingClientRect();
      if (bounds.bottom > viewport.offsetTop + viewport.height - 16 || bounds.top < viewport.offsetTop) {
        field.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    }
    viewport?.addEventListener('resize', reveal);
    return () => viewport?.removeEventListener('resize', reveal);
  }, []);

  function ask(event) {
    event.preventDefault();
    if (draft.trim() && window.matchMedia('(pointer: coarse)').matches) input.current.blur();
    submit(draft);
  }

  return (
    <div className="qa-panel">
      <form className="rag-question" onSubmit={ask}>
        <textarea ref={input} rows={2} maxLength={220} aria-label="Ask a question about Policy.pdf"
          placeholder="Ask about the policy…" value={draft} onChange={e => setDraft(e.target.value)}
          onFocus={e => e.target.select()}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) ask(e);
          }} />
        <button type="submit" title="Ask question" aria-label="Ask question"><ArrowUp aria-hidden="true" /></button>
      </form>
      <div className="qa-answer">
        <span className="rag-answer-label"><Sparkles aria-hidden="true" /> Answer</span>
        <p tabIndex={0}>{text}</p>
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {complete ? answer + (pages.length ? ' Source pages: ' + pages.join(', ') : '') : 'Searching document…'}
        </span>
        <div className="rag-citations" ref={citationsRef}>
          {complete && pages.map(number => (
            <button type="button" key={number} aria-label={'Show evidence on page ' + number}
              aria-current={page === number ? 'page' : undefined}
              title={'Show evidence on page ' + number}
              onClick={() => navigate(number, true)}>
              {pages.length <= 2 ? <><FileText aria-hidden="true" />Page {number}</> : number}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
