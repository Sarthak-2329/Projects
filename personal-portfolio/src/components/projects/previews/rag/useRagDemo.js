import { useEffect, useRef, useState } from 'react';
import { documentPages, initialQuestion } from './sampleDocument';
import { retrieve } from './retrievalEngine';

const initialResult = retrieve(initialQuestion);
const initial = {
  ...initialResult, page: initialResult.evidence[0].page, stage: 'done', revision: 0,
};

export default function useRagDemo() {
  const [draft, setDraft] = useState(initialQuestion);
  const [view, setView] = useState(initial);
  const timers = useRef([]);

  function cancel() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }
  useEffect(() => cancel, []);

  function submit(question) {
    cancel();
    setDraft(question);
    const instant = !question.trim() || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
    setView(prev => ({
      page: prev.page, stage: 'searching', answer: '', evidence: [], revision: prev.revision + 1,
    }));

    function search() {
      const result = retrieve(question);
      const page = result.evidence[0]?.page;
      if (instant || !page) {
        setView(prev => ({ ...prev, ...result, page: page ?? prev.page, stage: 'done' }));
        return;
      }

      setView(prev => ({ ...prev, page, evidence: result.evidence, stage: 'evidence' }));
      // Only the reveal is simulated. Keep the retrieved passages fixed while
      // the visitor browses other pages or reads the incoming answer.
      const words = result.answer.split(' ');
      const duration = Math.min(860, Math.max(450, words.length * 65));
      words.forEach((_, index) => {
        later(() => setView(prev => ({
          ...prev, stage: 'streaming', answer: words.slice(0, index + 1).join(' '),
        })), 240 + index * duration / words.length);
      });
      later(() => setView(prev => ({ ...prev, stage: 'done' })), 240 + duration);
    }

    if (instant) search();
    else later(search, 250);
  }

  function navigate(page, cite = false) {
    if (page < 1 || page > documentPages.length) return;
    setView(prev => ({ ...prev, page, revision: prev.revision + (cite ? 1 : 0) }));
  }

  function reset() {
    cancel();
    setDraft(initialQuestion);
    // Refresh the passage even when resetting a manually scrolled first view.
    setView({ ...initial, evidence: [...initial.evidence] });
  }

  return { draft, setDraft, view, submit, navigate, reset };
}
