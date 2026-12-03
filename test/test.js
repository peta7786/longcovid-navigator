// Automated checks for the server code, with the AI call faked.
// Run: node test/test.js

import assert from "node:assert/strict";
import handler from "../api/chat.js";
import { buildSystemPrompt } from "../lib/systemPrompt.js";
import { RESOURCES } from "../lib/resources.js";

function fakeRes() {
  const r = { code: 200, body: null };
  r.status = (c) => { r.code = c; return r; };
  r.json = (b) => { r.body = b; return r; };
  return r;
}

let sent = null;
globalThis.fetch = async (url, opts) => {
  sent = { url, body: JSON.parse(opts.body), headers: opts.headers };
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: "Test reply" }] } }] }) };
};

// 1. Missing key is reported clearly.
delete process.env.GEMINI_API_KEY;
let res = fakeRes();
await handler({ method: "POST", body: { messages: [{ role: "user", content: "hi" }] } }, res);
assert.equal(res.code, 500);

process.env.GEMINI_API_KEY = "test-key";

// 2. Only POST is allowed.
res = fakeRes();
await handler({ method: "GET" }, res);
assert.equal(res.code, 405);

// 3. Greeting is dropped, roles are converted, system prompt is attached.
res = fakeRes();
await handler({ method: "POST", body: { messages: [
  { role: "assistant", content: "Hi, I'm Pathfinder." },
  { role: "user", content: "I can't work" },
] } }, res);
assert.equal(res.code, 200);
assert.equal(res.body.reply, "Test reply");
assert.equal(sent.body.contents.length, 1);
assert.equal(sent.body.contents[0].role, "user");
assert.match(sent.body.systemInstruction.parts[0].text, /VERIFIED RESOURCES/);
assert.equal(sent.headers["x-goog-api-key"], "test-key");

// 4. Long messages are trimmed and history is capped.
const many = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", content: "x".repeat(5000) }));
res = fakeRes();
await handler({ method: "POST", body: { messages: many } }, res);
assert.ok(sent.body.contents.length <= 12);
assert.ok(sent.body.contents.every((c) => c.parts[0].text.length <= 2000));

// 5. Bad input is rejected.
res = fakeRes();
await handler({ method: "POST", body: { messages: "nope" } }, res);
assert.equal(res.code, 400);

// 6. Every resource has an https link that appears in the prompt.
const prompt = buildSystemPrompt();
for (const r of RESOURCES) {
  assert.ok(r.url.startsWith("https://"), r.id);
  assert.ok(prompt.includes(r.url), r.id);
}

console.log("All tests passed.");
