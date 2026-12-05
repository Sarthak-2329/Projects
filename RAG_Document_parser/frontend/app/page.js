"use client";

import dynamic from "next/dynamic";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { buildQueryRequest } from "./query-request.mjs";
import { api, errorText, queryStream } from "./transport.mjs";

const PdfViewer = dynamic(() => import("./pdf-viewer"), { ssr: false, loading: () => <p role="status">Loading viewer…</p> });
const historyKey = "rag-workspace-history-v1";
const all = "all";
const notFound = (message) => message.type === "answer" && /^i (?:don't|do not) know\b/i.test(message.text);

function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

function Dialog({ title, children, onClose, className = "" }) {
  const ref = useRef(null);
  useEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} className={`dialog ${className}`} aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }}>
    <header className="dialog-header"><h2>{title}</h2><button type="button" className="button" onClick={onClose} aria-label="Close dialog">×</button></header>
    {children}
  </dialog>;
}

function Markdown({ text }) {
  const decorate = (children) => (Array.isArray(children) ? children : [children]).map((child, index) =>
    typeof child === "string" ? child.split(/(\[\d+\])/g).map((part, slot) => /^\[\d+\]$/.test(part)
      ? <span className="inline-citation" key={`${index}-${slot}`}>{part}</span> : part) : child);
  return <ReactMarkdown components={{ p: ({children}) => <p>{decorate(children)}</p>, li: ({children}) => <li>{decorate(children)}</li>, img: () => null,
    a: ({href, children}) => <a href={href} target="_blank" rel="noopener noreferrer">{children}</a> }}>{text}</ReactMarkdown>;
}

export default function Workspace() {
  const [theme, setTheme] = useState("system");
  const [dark, setDark] = useState(false);
  const [documents, setDocuments] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [scope, setScope] = useState(null);
  const [library, setLibrary] = useState(false);
  const [libraryPage, setLibraryPage] = useState(0);
  const [history, setHistory] = useState(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);
  const [upload, setUpload] = useState(null);
  const [action, setAction] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [jump, setJump] = useState(false);
  const list = useRef(null);
  const fileInput = useRef(null);
  const stick = useRef(true);
  const scopeKey = scope || all;
  const messages = history?.[scopeKey] || [];
  const selected = documents.find((doc) => doc.document_id === scope);
  const pageCount = Math.max(1, Math.ceil(documents.length / 4));
  const currentLibraryPage = Math.min(libraryPage, pageCount - 1);

  async function refresh() {
    const response = await fetch(`${api}/documents`, { cache: "no-store" });
    if (!response.ok) throw new Error("Could not load the document library.");
    const result = (await response.json()).documents;
    setDocuments(result);
    setScope((id) => result.some((doc) => doc.document_id === id) ? id : null);
    setLoaded(true);
  }

  useEffect(() => {
    setTheme(readStorage("rag-theme", "system"));
    setHistory(readStorage(historyKey, {}));
    refresh().catch((error) => setStatus({ text: error.message, error: true }));
  }, []);

  useEffect(() => {
    const system = matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setDark(theme === "dark" || (theme === "system" && system.matches));
    sync();
    system.addEventListener("change", sync);
    return () => system.removeEventListener("change", sync);
  }, [theme]);

  useEffect(() => {
    if (history) try {
      localStorage.setItem(historyKey, JSON.stringify(Object.fromEntries(Object.entries(history).map(([key, entries]) => [key, entries.filter((entry) => !entry.pending).slice(-100)]))));
    } catch {}
  }, [history]);

  useLayoutEffect(() => {
    if (stick.current && list.current) list.current.scrollTop = list.current.scrollHeight;
  }, [messages]);

  function choose(id) {
    stick.current = true;
    setJump(false);
    setScope(id);
    setLibrary(false);
  }

  function update(key, transform) {
    setHistory((previous) => ({ ...previous, [key]: transform(previous?.[key] || []) }));
  }

  async function ask(event) {
    event.preventDefault();
    const question = input.trim();
    if (!question || busy || !history) return;
    const id = crypto.randomUUID();
    const payload = buildQueryRequest(question, scope, messages);
    setInput("");
    setBusy(true);
    stick.current = true;
    setJump(false);
    update(scopeKey, (entries) => [...entries, { id: `${id}-q`, type: "question", text: question, scope }, { id, type: "answer", text: "", scope, pending: true }]);
    const edit = (patch) => update(scopeKey, (entries) => entries.map((entry) => entry.id === id ? { ...entry, ...patch(entry) } : entry));
    try {
      const final = await queryStream(payload, (token) => edit((entry) => ({ text: entry.text + token })));
      edit(() => ({ text: final.answer, citations: final.citations, confidence: final.confidence, pending: false, question }));
    } catch (error) {
      edit(() => ({ type: "error", text: error.message, pending: false }));
      setInput((value) => value || question);
    } finally { setBusy(false); }
  }

  async function uploadFile(file, replace = false) {
    if (!file || upload) return;
    setStatus(null);
    setUpload({ progress: 0, label: "Uploading" });
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(`${api}/upload?background=true${replace ? "&replace=true" : ""}`, { method: "POST", body: form });
      let result = await response.json();
      const conflict = (detail) => setAction({ type: "replace", file, id: detail?.document_id });
      if (response.status === 409) { conflict(result.detail); return; }
      if (!response.ok) throw new Error(errorText(result.detail, response.status));
      if (result.job_id) {
        const jobId = result.job_id;
        const until = Date.now() + 600000;
        while (Date.now() < until) {
          const jobResponse = await fetch(`${api}/jobs/${encodeURIComponent(jobId)}`, { cache: "no-store" });
          const job = await jobResponse.json();
          if (!jobResponse.ok) throw new Error(errorText(job.detail, jobResponse.status));
          if (job.status === "completed") { result = job.result; break; }
          if (job.status === "failed") {
            if (job.error_status === 409) { conflict(job.error); return; }
            throw new Error(errorText(job.error, job.error_status));
          }
          setUpload({ progress: job.progress, label: job.status });
          await new Promise((resolve) => setTimeout(resolve, 250));
        }
        if (result.job_id) throw new Error("Indexing is still running. Refresh the library to check again.");
      }
      await refresh();
      setStatus({ text: result.duplicate ? `${result.filename} is already indexed.` : `${result.filename} is ready.` });
    } catch (error) { setStatus({ text: error.message, error: true }); }
    finally { setUpload(null); }
  }

  async function confirmAction() {
    const current = action;
    setAction(null);
    if (current.type === "replace") { await uploadFile(current.file, true); return; }
    try {
      const response = await fetch(`${api}/documents/${encodeURIComponent(current.id)}`, { method: "DELETE" });
      if (!response.ok) throw new Error(errorText((await response.json()).detail, response.status));
      setHistory((previous) => { const next = { ...previous }; delete next[current.id]; return next; });
      await refresh();
      setStatus({ text: `${current.name} was deleted.` });
    } catch (error) { setStatus({ text: error.message, error: true }); }
  }

  async function giveFeedback(message, rating) {
    try {
      const response = await fetch(`${api}/feedback`, { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer_id: message.id, document_id: message.scope, question: message.question.slice(0, 8000), answer: message.text.slice(0, 32000), rating }) });
      if (!response.ok) throw new Error("Could not save feedback. Please try again.");
      update(scopeKey, (entries) => entries.map((entry) => entry.id === message.id ? { ...entry, rating } : entry));
    } catch (error) { setStatus({ text: error.message, error: true }); }
  }

  function toggleTheme() {
    const next = dark ? "light" : "dark";
    setTheme(next);
    try { localStorage.setItem("rag-theme", JSON.stringify(next)); } catch {}
  }

  const libraryContent = <>
    <div className="sidebar-heading"><h2>Library</h2>
      {documents.length > 0 && <button className="button accent" onClick={() => fileInput.current.click()} disabled={!!upload}>Upload</button>}
    </div>
    <button className="scope-button glass" aria-pressed={!scope} onClick={() => choose(null)}>All documents</button>
    {documents.length === 0 && <p className="muted">Uploaded files will appear here.</p>}
    <div className="document-grid">
      {documents.slice(currentLibraryPage * 4, currentLibraryPage * 4 + 4).map((doc) => <div className="document-card glass" key={doc.document_id}>
        <button className="document-select" onClick={() => choose(doc.document_id)} aria-pressed={scope === doc.document_id}>
          <span>{doc.filename}</span><small>{doc.chunk_count} {doc.chunk_count === 1 ? "chunk" : "chunks"}</small>
        </button>
        <button className="icon-button" aria-label={`Delete ${doc.filename}`} onClick={() => { setLibrary(false); setAction({ type: "delete", id: doc.document_id, name: doc.filename }); }}>×</button>
      </div>)}
    </div>
    {pageCount > 1 && <div className="library-pages"><button className="button" disabled={!currentLibraryPage} onClick={() => setLibraryPage(currentLibraryPage - 1)}>Previous</button>
      <span>{currentLibraryPage + 1} / {pageCount}</span><button className="button" disabled={currentLibraryPage + 1 === pageCount} onClick={() => setLibraryPage(currentLibraryPage + 1)}>Next</button></div>}
  </>;

  return <div className="viewport" data-theme={theme === "system" ? undefined : theme}>
    <div className="frame">
      <header className="app-header glass">
        <div className="brand"><span className="brand-mark" aria-hidden="true">◈</span><span>Document Workspace</span></div>
        <div className="header-controls"><button className="button mobile-library" onClick={() => setLibrary(true)}>Library</button>
          <button className="button" onClick={toggleTheme} aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>{dark ? "Light mode" : "Dark mode"}</button>
        </div>
      </header>
      <div className="workspace">
        <aside className="sidebar" aria-label="Document library">{libraryContent}</aside>
        <main className="chat">
          <header className="chat-heading"><div><h1>Ask your documents</h1><p>{selected?.filename || "All documents"}</p></div></header>
          <div className="message-area">
            <div className="message-list" ref={list} aria-label="Chat messages" onScroll={(event) => {
              const element = event.currentTarget;
              stick.current = element.scrollHeight - element.scrollTop - element.clientHeight < 70;
              setJump(!stick.current);
            }}>
              {!messages.length && <div className={`empty-state ${loaded && !documents.length ? "hero" : ""}`}>
                <h2>{loaded && !documents.length ? "Start with a document." : "Ask a question."}</h2>
                <p>{loaded && !documents.length ? "Upload a PDF, DOCX, TXT, or Markdown file." : "Answers include citations so you can check the source."}</p>
                {loaded && !documents.length && <button className="button accent" onClick={() => fileInput.current.click()} disabled={!!upload}>Upload a document</button>}
              </div>}
              {messages.map((message) => <article key={message.id} className={`message ${message.type} ${notFound(message) ? "no-answer" : ""}`}>
                <div className="message-label">{message.type === "question" ? "You" : message.type === "error" ? "Request error" : notFound(message) ? "Not found" : "Answer"}
                  {message.confidence && <span className="hint">Confidence: {message.confidence}</span>}
                </div>
                {message.type === "answer" ? <div className="markdown"><Markdown text={message.text || "Finding relevant passages…"} /></div> : <p>{message.text}</p>}
                {!!message.citations?.length && <div className="citations">{message.citations.map((citation, i) => <button className="citation" key={`${citation.document_id}-${citation.page}-${i}`}
                  onClick={() => setViewer(citation)}>{citation.filename} · Page {citation.page}</button>)}</div>}
                {message.type === "answer" && !message.pending && <div className="message-actions">
                  <button className="button" onClick={() => navigator.clipboard.writeText(message.text).then(() => setStatus({ text: "Answer copied." })).catch(() => setStatus({ text: "Copy was unavailable.", error: true }))}>Copy</button>
                  <button className="button" aria-label="Helpful" aria-pressed={message.rating === "up"} onClick={() => giveFeedback(message, "up")}>👍</button>
                  <button className="button" aria-label="Not helpful" aria-pressed={message.rating === "down"} onClick={() => giveFeedback(message, "down")}>👎</button>
                </div>}
              </article>)}
            </div>
            {jump && <button className="button jump" onClick={() => { stick.current = true; list.current.scrollTop = list.current.scrollHeight; setJump(false); }}>Jump to latest</button>}
          </div>
          {(upload || status) && <div className={`notice ${status?.error ? "notice-error" : ""}`} role="status">
            {upload ? <><span className="stage">{upload.label} · {upload.progress}%</span><progress aria-label="Indexing progress" max="100" value={upload.progress} /></> : <><span>{status.text}</span><button className="icon-button" aria-label="Dismiss status" onClick={() => setStatus(null)}>×</button></>}
          </div>}
          <form className="composer" onSubmit={ask}>
            <textarea aria-label="Question" placeholder="Ask a question…" value={input} onChange={(event) => setInput(event.target.value)} rows={1}
              onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form.requestSubmit(); } }} />
            <button className="button accent" type="submit" disabled={busy || !input.trim()}>{busy ? "Answering…" : "Ask"}</button>
          </form>
        </main>
      </div>
    </div>
    <input className="sr-only" ref={fileInput} type="file" aria-label="Upload file" accept=".pdf,.docx,.txt,.md,.markdown" tabIndex={-1}
      onChange={(event) => { const file = event.target.files[0]; event.target.value = ""; setLibrary(false); uploadFile(file); }} />
    {library && <Dialog title="Document library" onClose={() => setLibrary(false)} className="drawer">{libraryContent}</Dialog>}
    {action && <Dialog title={action.type === "replace" ? "Replace or keep?" : "Delete document?"} onClose={() => setAction(null)}>
      <p>{action.type === "replace" ? `${action.file.name} has changed. Replace the indexed version or keep it.` : `Delete ${action.name} and its indexed passages?`}</p>
      <footer><button className="button" onClick={() => setAction(null)}>{action.type === "replace" ? "Keep existing" : "Cancel"}</button>
        <button className="button accent" onClick={confirmAction}>{action.type === "replace" ? "Replace document" : "Delete document"}</button></footer>
    </Dialog>}
    {viewer && <Dialog title={viewer.filename} onClose={() => setViewer(null)} className="viewer"><PdfViewer citation={viewer} /></Dialog>}
  </div>;
}
