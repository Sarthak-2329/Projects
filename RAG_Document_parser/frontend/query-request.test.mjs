import assert from "node:assert/strict";
import test from "node:test";
import { buildQueryRequest } from "./app/query-request.mjs";

test("All documents and empty IDs serialize as null", () => {
  for (const scope of [null, undefined, ""]) {
    const json = JSON.stringify(buildQueryRequest("What changed?", scope, []));
    assert.equal(JSON.parse(json).document_id, null);
  }
});

test("scoped requests preserve the ID and send only prior messages from that scope", () => {
  const messages = [
    { type: "answer", text: "Different scope", scope: null },
    { type: "question", text: "What opened?", scope: "a.pdf" },
    { type: "answer", text: "Gate 3", scope: "a.pdf" },
    { type: "error", text: "Network failure", scope: "a.pdf" },
  ];
  assert.deepEqual(buildQueryRequest("When?", "a.pdf", messages), {
    question: "When?",
    document_id: "a.pdf",
    history: [{ role: "user", content: "What opened?" }, { role: "assistant", content: "Gate 3" }],
  });
});
