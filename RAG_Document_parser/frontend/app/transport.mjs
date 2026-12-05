export const api = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function errorText(detail, status) {
  if (status === 429) return "Too many questions in a short time. Please wait a moment and try again.";
  return (typeof detail === "string" ? detail : detail?.message) || "Something went wrong. Please try again.";
}

export async function queryStream(payload, onToken) {
  const response = await fetch(`${api}/query/stream`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const seconds = Number(response.headers.get("Retry-After"));
    throw new Error(response.status === 429 && seconds > 0
      ? `Too many questions. Please retry in ${seconds} seconds.` : errorText(body.detail, response.status));
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "";
  let result;
  let ended = false;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        ended = true;
        if (result) return result;
        throw new Error("The answer stream ended early. Please try again.");
      }
      pending += value;
      const frames = pending.split(/\r?\n\r?\n/);
      pending = frames.pop();
      for (const frame of frames) {
        const lines = frame.split(/\r?\n/);
        const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim();
        const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trimStart()).join("\n");
        if (!data) continue;
        const body = JSON.parse(data);
        if (event === "token") onToken(body.text);
        if (event === "final") result = body;
        if (event === "error") throw new Error(errorText(body.detail));
      }
    }
  } finally {
    if (!ended) await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
