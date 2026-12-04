export function buildQueryRequest(question, documentId, messages) {
  const scope = typeof documentId === "string" && documentId.length > 0 ? documentId : null;
  const history = messages
    .filter((message) => message.scope === scope && ["question", "answer"].includes(message.type) && message.text)
    .slice(-6)
    .map(({ type, text }) => ({
      role: type === "question" ? "user" : "assistant",
      content: Array.from(text).slice(0, 8000).join(""),
    }));
  return { question, document_id: scope, ...(history.length ? { history } : {}) };
}
