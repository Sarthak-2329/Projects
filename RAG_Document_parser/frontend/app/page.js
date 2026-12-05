"use client";

import { useState, useEffect, useCallback } from "react";
import UploadForm from "./components/UploadForm";
import DocumentList from "./components/DocumentList";
import ChatView from "./components/ChatView";

/**
 * Main page — two-pane full-viewport app shell.
 *
 * Owns two pieces of shared state:
 *   1. `documents` — the list of ingested docs (refreshed after upload)
 *   2. `activeDocumentId` — which doc is scoped for queries (null = all)
 */
export default function Home() {
  const [documents, setDocuments] = useState([]);
  const [activeDocumentId, setActiveDocumentId] = useState(null);
  const activeDocumentName = documents.find((doc) => doc.document_id === activeDocumentId)?.filename || activeDocumentId;
  const [docsLoading, setDocsLoading] = useState(true);
  const [docsError, setDocsError] = useState(null);
  const [mobileDocsOpen, setMobileDocsOpen] = useState(false);

  // Fetch the document list from GET /documents.
  const fetchDocuments = useCallback(async () => {
    setDocsLoading(true);
    setDocsError(null);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/documents`);
      if (!res.ok) {
        throw new Error(`Server responded with ${res.status}`);
      }
      const data = await res.json();
      const nextDocuments = data.documents || [];
      setDocuments(nextDocuments);
      setActiveDocumentId((id) => nextDocuments.some((doc) => doc.document_id === id) ? id : null);
    } catch (err) {
      setDocsError(
        err.message.includes("fetch")
          ? "Could not reach the backend. Is the FastAPI server running?"
          : err.message
      );
    } finally {
      setDocsLoading(false);
    }
  }, []);

  // Load documents on mount.
  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // Called by UploadForm after a successful upload so the list refreshes.
  const handleUploadSuccess = () => {
    fetchDocuments();
  };

  // Toggle the active document scope for queries.
  const handleDocumentClick = (docId) => {
    setActiveDocumentId((prev) => (prev === docId ? null : docId));
  };

  return (
    <div className="app-shell">
      {/* Mobile backdrop for the slide-over Documents drawer */}
      {mobileDocsOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileDocsOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* --- Left Sidebar (desktop: fixed 340px, mobile: drawer) --- */}
      <aside className={`sidebar ${mobileDocsOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <div className="sidebar-brand-row">
            <h1>📄 RAG Document Parser</h1>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={() => setMobileDocsOpen(false)}
              aria-label="Close documents panel"
            >
              ✕
            </button>
          </div>
          <p className="subtitle">Upload · Query · Verify</p>
        </div>

        <div className="sidebar-scroll">
          <section className="section">
            <h2 className="section-title">📤 Upload a document</h2>
            <UploadForm onUploadSuccess={handleUploadSuccess} />
          </section>

          <section className="section">
            <h2 className="section-title">📚 Ingested Documents</h2>
            <DocumentList
              documents={documents}
              loading={docsLoading}
              error={docsError}
              activeDocumentId={activeDocumentId}
              onDocumentClick={handleDocumentClick}
            />
          </section>
        </div>
      </aside>

      {/* --- Right Main Pane --- */}
      <main className="main-pane">
        <header className="main-header">
          <div className="main-header-inner">
            <button
              type="button"
              className="mobile-docs-btn"
              onClick={() => setMobileDocsOpen(true)}
              aria-expanded={mobileDocsOpen}
            >
              <span>📚 Documents</span>
              {documents.length > 0 && (
                <span className="mobile-docs-count">{documents.length}</span>
              )}
            </button>

            <div className="scope-indicator">
              <span className="scope-dot" aria-hidden="true" />
              <span className="scope-text">
                {activeDocumentId
                  ? `Querying: ${activeDocumentName}`
                  : "All documents"}
              </span>
              {activeDocumentId && (
                <button
                  type="button"
                  className="scope-clear-btn"
                  onClick={() => setActiveDocumentId(null)}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </header>

        <ChatView activeDocumentId={activeDocumentId} activeDocumentName={activeDocumentName} />
      </main>
    </div>
  );
}
