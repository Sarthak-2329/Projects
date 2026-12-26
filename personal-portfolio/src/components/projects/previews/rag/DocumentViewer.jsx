import React, { useLayoutEffect } from 'react';
import { ChevronLeft, ChevronRight, Expand, FileText } from 'lucide-react';
import { documentPages, filename } from './sampleDocument';

export default function DocumentViewer({ view, navigate, bodyRef, onExpand }) {
  const { page, evidence, revision } = view;
  const documentPage = documentPages[page - 1];

  useLayoutEffect(() => {
    const body = bodyRef.current;
    const target = body.querySelector('mark');
    body.scrollTop = target ? Math.max(0, target.parentElement.offsetTop - 5) : 0;
  }, [bodyRef, page, evidence, revision]);

  return (
    <div className="pdf-sheet">
      {onExpand ? (
        <button type="button" className="pdf-heading" aria-label="Expand Policy.pdf and Q&A"
          aria-haspopup="dialog" title="Expand document and Q&A" onClick={onExpand}>
          <FileText aria-hidden="true" />{filename}<Expand aria-hidden="true" />
        </button>
      ) : <div className="pdf-heading"><FileText aria-hidden="true" />{filename}</div>}
      <strong>{documentPage.heading}</strong>
      <div className="pdf-body" role="region" aria-label={documentPage.heading + ' passages'}
        tabIndex={0} ref={bodyRef}>
        {documentPage.passages.map(passage => (
          <p key={passage.id}>
            {evidence.includes(passage)
              ? <mark key={revision} className={revision ? 'rag-emphasis' : undefined}>{passage.text}</mark>
              : passage.text}
          </p>
        ))}
      </div>
      <div className="pdf-nav">
        <button type="button" disabled={page === 1} onClick={() => navigate(page - 1)} aria-label="Previous page">
          <ChevronLeft aria-hidden="true" />
        </button>
        <span aria-live="polite">Page {page} of {documentPages.length}</span>
        <button type="button" disabled={page === documentPages.length} onClick={() => navigate(page + 1)} aria-label="Next page">
          <ChevronRight aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
