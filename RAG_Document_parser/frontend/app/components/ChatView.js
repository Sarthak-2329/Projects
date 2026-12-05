"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import CitationList from "./CitationList";
import { buildQueryRequest } from "../query-request.mjs";

const EXAMPLE_QUESTIONS = [
  "Summarize the key takeaways from this document.",
  "What are the main topics or sections covered?",
  "List any specific numbers, dates, or metrics mentioned.",
];

/**
 * Detect "I don't know" responses from the LLM.
 *
 * The backend prompt instructs the LLM to say
 * "I don't know based on the provided context." when context is
 * insufficient. We check for this (case-insensitive) to render
 * the answer with a distinct visual treatment.
 */
function isIDontKnowAnswer(answer) {
  const lower = answer.toLowerCase();
  return (
    lower.includes("i don't know") ||
    lower.includes("i do not know") ||
    lower.includes("cannot answer") ||
    lower.includes("not enough context") ||
    lower.includes("no relevant information")
  );
}

/**
 * Replace inline citation markers like [1], [2] in text nodes with
 * styled forest badge spans while leaving other content untouched.
 */
function renderWithCitationBadges(children) {
  return React.Children.map(children, (child, idx) => {
    if (typeof child !== "string") return child;
    const parts = child.split(/(\[\d+\])/g);
    if (parts.length === 1) return child;
    return parts.map((part, partIdx) => {
      if (/^\[\d+\]$/.test(part)) {
        return (
          <span key={`${idx}-${partIdx}`} className="citation-badge">
            {part}
          </span>
        );
      }
      return part;
    });
  });
}

const markdownComponents = {
  p: ({ children }) => <p>{renderWithCitationBadges(children)}</p>,
  li: ({ children }) => <li>{renderWithCitationBadges(children)}</li>,
  strong: ({ children }) => (
    <strong>{renderWithCitationBadges(children)}</strong>
  ),
  em: ({ children }) => <em>{renderWithCitationBadges(children)}</em>,
  blockquote: ({ children }) => (
    <blockquote>{renderWithCitationBadges(children)}</blockquote>
  ),
  h1: ({ children }) => <h1>{renderWithCitationBadges(children)}</h1>,
  h2: ({ children }) => <h2>{renderWithCitationBadges(children)}</h2>,
  h3: ({ children }) => <h3>{renderWithCitationBadges(children)}</h3>,
  h4: ({ children }) => <h4>{renderWithCitationBadges(children)}</h4>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {renderWithCitationBadges(children)}
    </a>
  ),
};

/**
 * ChatView — scrollable Q&A message list + bottom-pinned input bar.
 *
 * Props:
 *   activeDocumentId — which doc to scope the query to (null = all)
 */
export default function ChatView({ activeDocumentId, activeDocumentName = activeDocumentId }) {
  // Each message: { type: "question"|"answer"|"error", text, citations?, isIDK? }
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showJumpToLatest, setShowJumpToLatest] = useState(false);

  const scrollContainerRef = useRef(null);
  const messageRefs = useRef([]);
  const inputRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevMsgCountRef = useRef(0);

  // Track whether the user is near the bottom of the message list.
  const handleScroll = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    isNearBottomRef.current = nearBottom;
    setShowJumpToLatest(!nearBottom && messages.length > 0);
  }, [messages.length]);

  // Auto-resize the textarea when input changes (e.g. Shift+Enter or example click).
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [input]);

  // Smart auto-scroll when new messages arrive.
  useEffect(() => {
    const prevCount = prevMsgCountRef.current;
    prevMsgCountRef.current = messages.length;

    if (messages.length <= prevCount) return;

    const container = scrollContainerRef.current;
    if (!container) return;

    const latestMsg = messages[messages.length - 1];
    const latestEl = messageRefs.current[messages.length - 1];

    // Always scroll immediately when the user sends a question.
    if (latestMsg.type === "question") {
      isNearBottomRef.current = true;
      setShowJumpToLatest(false);
      requestAnimationFrame(() => {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: "smooth",
        });
      });
      return;
    }

    // For answers/errors: only auto-scroll if the user is still near the bottom.
    if (!isNearBottomRef.current) {
      setShowJumpToLatest(true);
      return;
    }

    requestAnimationFrame(() => {
      if (latestEl && latestEl.offsetHeight > container.clientHeight - 48) {
        // Answer is taller than the viewport: scroll to the TOP of the answer.
        container.scrollTo({
          top: Math.max(0, latestEl.offsetTop - 16),
          behavior: "smooth",
        });
      } else {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: "smooth",
        });
      }
    });
  }, [messages]);

  // Also keep the thinking indicator visible if the user is near the bottom.
  useEffect(() => {
    if (!loading || !isNearBottomRef.current) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    requestAnimationFrame(() => {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    });
  }, [loading]);

  const jumpToLatest = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    isNearBottomRef.current = true;
    setShowJumpToLatest(false);
    container.scrollTo({
      top: container.scrollHeight,
      behavior: "smooth",
    });
  };

  const handleExampleClick = (questionText) => {
    setInput(questionText);
    inputRef.current?.focus();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;
    const body = buildQueryRequest(question, activeDocumentId, messages);
    const scope = body.document_id;

    // Add the user's question to the message list immediately.
    setMessages((prev) => [...prev, { type: "question", text: question, scope }]);
    setInput("");
    setLoading(true);
    inputRef.current?.focus();

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || `Query failed (HTTP ${res.status})`);
      }

      const data = await res.json();
      const idk = isIDontKnowAnswer(data.answer);

      setMessages((prev) => [
        ...prev,
        {
          type: "answer",
          text: data.answer,
          scope,
          citations: data.citations || [],
          isIDK: idk,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          type: "error",
          text: err.message.includes("fetch")
            ? "Could not reach the backend. Is the FastAPI server running?"
            : err.message,
        },
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="chat-pane">
      {/* Scrollable message list — the ONLY scrolling region on the right */}
      <div
        className="chat-messages"
        ref={scrollContainerRef}
        onScroll={handleScroll}
      >
        <div className="chat-messages-inner">
          {messages.length === 0 && !loading && (
            <div className="chat-empty-state">
              <p className="chat-empty-title">
                Upload a PDF and ask a question
              </p>
              <p className="chat-empty-subtitle">
                Answers are grounded in your documents with clickable page
                citations. Try one of these to get started:
              </p>
              <div className="example-questions">
                {EXAMPLE_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    className="example-question-btn"
                    onClick={() => handleExampleClick(q)}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => {
            if (msg.type === "question") {
              return (
                <div
                  key={idx}
                  ref={(el) => {
                    messageRefs.current[idx] = el;
                  }}
                  className="chat-pair"
                >
                  <div className="chat-question">{msg.text}</div>
                </div>
              );
            }

            if (msg.type === "error") {
              return (
                <div
                  key={idx}
                  ref={(el) => {
                    messageRefs.current[idx] = el;
                  }}
                  className="chat-answer chat-error"
                >
                  ⚠️ {msg.text}
                </div>
              );
            }

            // msg.type === "answer"
            return (
              <div
                key={idx}
                ref={(el) => {
                  messageRefs.current[idx] = el;
                }}
                className={`chat-answer ${msg.isIDK ? "idk" : ""}`}
              >
                <div className="markdown-body">
                  {msg.isIDK && <span className="idk-icon">🤷</span>}
                  <ReactMarkdown components={markdownComponents}>
                    {msg.text}
                  </ReactMarkdown>
                </div>

                {/* Citations are only shown for real answers, not IDK responses */}
                {!msg.isIDK && msg.citations && msg.citations.length > 0 && (
                  <CitationList citations={msg.citations} />
                )}
              </div>
            );
          })}

          {/* Thinking indicator while waiting for the backend */}
          {loading && (
            <div className="thinking-indicator">🧠 Thinking…</div>
          )}
        </div>
      </div>

      {/* Jump to latest floating button when user has scrolled up */}
      {showJumpToLatest && (
        <button
          type="button"
          className="jump-to-latest-btn"
          onClick={jumpToLatest}
        >
          ↓ Jump to latest
        </button>
      )}

      {/* Input bar pinned to the bottom */}
      <div className="chat-input-bar">
        <form className="chat-input-row" onSubmit={handleSubmit}>
          <textarea
            ref={inputRef}
            className="chat-input"
            rows={1}
            placeholder={
              activeDocumentId
                ? `Ask about ${activeDocumentName}…`
                : "Ask about your documents…"
            }
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button
            className="chat-send-btn"
            type="submit"
            disabled={loading || !input.trim()}
          >
            Ask
          </button>
        </form>
      </div>
    </div>
  );
}
