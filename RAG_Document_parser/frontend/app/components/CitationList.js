"use client";

import { useState } from "react";

/**
 * CitationList — renders compact citation chips under an answer.
 *
 * Clicking a chip expands its verbatim chunk text inline beneath the
 * chip row so multiple sources don't stack vertically and bloat the chat.
 *
 * Props:
 *   citations — array of { chunk_text, filename, page, chunk_index }
 *               as returned by POST /query
 */
export default function CitationList({ citations }) {
  const [selectedIdx, setSelectedIdx] = useState(null);

  const toggleCitation = (index) => {
    setSelectedIdx((prev) => (prev === index ? null : index));
  };

  if (!citations || citations.length === 0) return null;

  const activeCitation =
    selectedIdx !== null ? citations[selectedIdx] : null;

  return (
    <div className="citations-container">
      <p className="citations-label">📎 Sources ({citations.length})</p>

      <div className="citation-chips">
        {citations.map((citation, i) => {
          const isOpen = selectedIdx === i;
          return (
            <button
              key={i}
              type="button"
              className={`citation-chip ${isOpen ? "active" : ""}`}
              onClick={() => toggleCitation(i)}
              aria-expanded={isOpen}
            >
              <span className="citation-chip-ref">[{i + 1}]</span>
              <span className="citation-chip-source">
                {citation.filename} · p.{citation.page}
              </span>
            </button>
          );
        })}
      </div>

      {activeCitation && (
        <div className="citation-expanded-card">
          <div className="citation-expanded-header">
            <span className="citation-ref">[{selectedIdx + 1}]</span>
            <span className="citation-source">
              {activeCitation.filename} — Page {activeCitation.page}
            </span>
          </div>
          <div className="citation-body">{activeCitation.chunk_text}</div>
        </div>
      )}
    </div>
  );
}
