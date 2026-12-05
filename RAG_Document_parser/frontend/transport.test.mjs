import assert from "node:assert/strict";
import test from "node:test";
import { queryStream } from "./app/transport.mjs";

test("reads fragmented SSE and returns final metadata after the stream closes", async (t) => {
  const encoder = new TextEncoder();
  const frames = [
    'event: token\ndata: {"text":"Tues',
    'day"}\n\nevent: final\ndata: {"answer":"Tuesday","confidence":"high","citations":[]}\n',
    '\n',
  ];
  const body = new ReadableStream({ start(controller) {
    for (const frame of frames) controller.enqueue(encoder.encode(frame));
    controller.close();
  } });
  t.mock.method(globalThis, "fetch", async () => new Response(body));
  const tokens = [];
  const result = await queryStream({ question: "When?", document_id: null }, (fragment) => tokens.push(fragment));
  assert.deepEqual(tokens, ["Tuesday"]);
  assert.deepEqual(result, { answer: "Tuesday", confidence: "high", citations: [] });
});

test("preserves retry guidance from a 429 response", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(JSON.stringify({ detail: "Query rate limit exceeded." }), {
    status: 429, headers: { "Retry-After": "26" },
  }));
  await assert.rejects(queryStream({ question: "When?" }, () => {}), /retry in 26 seconds/);
});
