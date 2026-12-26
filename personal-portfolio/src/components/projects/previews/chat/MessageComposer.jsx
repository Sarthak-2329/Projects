import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { characterLimit, limitText } from './chatSimulation';

export default function MessageComposer({ act, full }) {
  const [draft, setDraft] = useState('');
  const input = useRef(null);
  const remaining = characterLimit - Array.from(draft).length;

  useEffect(() => {
    const viewport = window.visualViewport;
    function keepVisible() {
      const field = input.current;
      if (document.activeElement !== field) return;
      const bounds = field.getBoundingClientRect();
      if (bounds.bottom > viewport.offsetTop + viewport.height - 12 || bounds.top < viewport.offsetTop) {
        field.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    }
    viewport?.addEventListener('resize', keepVisible);
    return () => viewport?.removeEventListener('resize', keepVisible);
  }, []);

  function submit(event) {
    event.preventDefault();
    if (!draft.trim() || full) return;
    act('send', draft);
    setDraft('');
    input.current.focus({ preventScroll: true });
  }

  return (
    <form className="chat-draft" onSubmit={submit} autoComplete="off">
      <input ref={input} aria-label="Type a message, up to 300 characters"
        placeholder="Type a message…" enterKeyHint="send" autoComplete="off" spellCheck={false}
        value={draft} onChange={event => setDraft(limitText(event.target.value))} />
      {remaining <= 30 && <small role="status">{remaining}<span className="sr-only"> characters left</span></small>}
      <button type="submit" disabled={!draft.trim() || full} aria-label="Send message"
        onMouseDown={event => event.preventDefault()}>
        <Send size={16} aria-hidden="true" />
      </button>
    </form>
  );
}
