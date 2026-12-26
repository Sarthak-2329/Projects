import React, { useLayoutEffect, useRef, useState } from 'react';
import { CornerDownRight, Minus, Plus } from 'lucide-react';
import { limits, nodes, validationError } from './configSimulation';

export default function ConfigEditor({ node, onCommit, onDismiss }) {
  const dialog = useRef(null);
  const input = useRef(null);
  const [inputText, setDraft] = useState(null);
  const draft = inputText ?? String(node?.current.value ?? '');
  const error = validationError(draft);
  const id = node?.id;

  useLayoutEffect(() => {
    if (!id) return;
    const panel = dialog.current;
    const preview = panel.closest('.config-stage');
    function align() {
      const rect = preview.getBoundingClientRect();
      panel.style.setProperty('--config-x', rect.left + rect.width / 2 + 'px');
      panel.style.setProperty('--config-y', rect.top + rect.height / 2 + 'px');
    }
    align();
    panel.showModal();
    input.current.focus({ preventScroll: true });
    input.current.select();
    window.addEventListener('resize', align);
    return () => window.removeEventListener('resize', align);
  }, [id]);

  function save(value) {
    dialog.current.close();
    onCommit(node.id, value);
  }

  function submit(event) {
    event.preventDefault();
    if (error) input.current.focus();
    else save(Number(draft));
  }

  return (
    <dialog className="config-editor" ref={dialog} aria-labelledby="config-editor-title"
      aria-describedby="config-source" onClose={() => { setDraft(null); onDismiss(); }}
      onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}>
      {node && (
        <form onSubmit={submit} noValidate>
          <h4 id="config-editor-title">Edit {nodes[node.id].name}</h4>
          <p id="config-source">
            {node.current.value} min · {node.current.status === 'Inherited'
              ? 'Inherited from ' + nodes[node.current.source].name
              : node.id === 'global' ? 'Global default' : 'Local override'}
          </p>
          <label htmlFor="cutoff-minutes">Cutoff in minutes</label>
          <div className="config-stepper">
            <button type="button" aria-label="Decrease by 5 minutes"
              disabled={!!error || +draft - limits.step < limits.min}
              onClick={() => setDraft(String(+draft - limits.step))}>
              <Minus size={17} aria-hidden="true" />
            </button>
            <input id="cutoff-minutes" inputMode="numeric" autoComplete="off" required
              ref={input} value={draft} onChange={e => setDraft(e.target.value)}
              onFocus={e => e.target.select()} aria-invalid={!!error} aria-describedby="config-hint" />
            <button type="button" aria-label="Increase by 5 minutes"
              disabled={!!error || +draft + limits.step > limits.max}
              onClick={() => setDraft(String(+draft + limits.step))}>
              <Plus size={17} aria-hidden="true" />
            </button>
          </div>
          <p id="config-hint" aria-live="polite" className={error ? 'config-error' : undefined}>
            {error || `Demo range · ${limits.min}–${limits.max} whole minutes`}
          </p>
          {node.current.status === 'Override' && (
            <button className="config-unset" type="button" onClick={() => save(null)}>
              <CornerDownRight size={16} aria-hidden="true" /> Use inherited value
            </button>
          )}
          <div className="config-actions">
            <button className="glass-button" type="button" onClick={() => dialog.current.close()}>Cancel</button>
            <button className="glass-button glass-button-primary" type="submit" disabled={!!error}>Apply</button>
          </div>
        </form>
      )}
    </dialog>
  );
}
