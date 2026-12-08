// Serverless function (runs in the cloud on Vercel at /api/chat).
// The web page sends the conversation here; this code adds the system prompt,
// calls an AI model through its API with a secret key, and sends the reply back.
// The API key lives only on the server, so visitors never see it.
//
// It uses the "OpenAI-compatible" chat format, which Groq, OpenAI, OpenRouter
// and many others support. To switch provider, change the settings in Vercel
// (AI_BASE_URL, AI_API_KEY, AI_MODEL), not the code. Default: Groq (free tier).

import { buildSystemPrompt } from "../lib/systemPrompt.js";

const BASE_URL = process.env.AI_BASE_URL || "https://api.groq.com/openai/v1";
const MODEL = process.env.AI_MODEL || "llama-3.3-70b-versatile";
const FALLBACK_MODEL = process.env.AI_FALLBACK_MODEL || "llama-3.1-8b-instant";
const TIMEOUT_MS = 15000; // give up on a single attempt after 15 seconds
const MAX_TURNS = 12; // only send recent history, to limit cost and drift
const MAX_CHARS = 2000; // per message
const BUSY = [408, 429, 500, 502, 503, 504]; // "overloaded / try again" errors

async function callModel(model, apiKey, messages) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(`${BASE_URL}/chat/completions`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3, // low = more consistent, less creative
        max_tokens: 1500, // room for a full answer; the prompt asks for ~120 words
      }),
      signal: controller.signal,
    });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  } catch (err) {
    // Timeout or network failure: treat as "busy" so we try the fallback.
    return { ok: false, status: 504, data: { error: String(err) } };
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST." });
  }

  const apiKey = process.env.AI_API_KEY || process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server is missing AI_API_KEY." });
  }

  // 1. Validate what the browser sent.
  const incoming = Array.isArray(req.body?.messages) ? req.body.messages : null;
  if (!incoming || incoming.length === 0) {
    return res.status(400).json({ error: "No messages sent." });
  }
  const recent = incoming
    .slice(-MAX_TURNS)
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  // The conversation sent to the model should start with the user,
  // so drop the on-screen greeting (and any other leading bot turns).
  while (recent.length && recent[0].role === "assistant") recent.shift();
  if (recent.length === 0) {
    return res.status(400).json({ error: "No user message sent." });
  }

  // 2. Put the system prompt first, then the conversation.
  const messages = [{ role: "system", content: buildSystemPrompt() }, ...recent];

  // 3. Try the main model; if it's busy or slow, try the lighter fallback.
  let last;
  for (const model of [MODEL, FALLBACK_MODEL]) {
    last = await callModel(model, apiKey, messages);
    if (last.ok) break;
    console.error("AI error", model, last.status, JSON.stringify(last.data));
    if (!BUSY.includes(last.status)) break; // e.g. bad key: retrying won't help
  }

  if (!last.ok) {
    return res.status(502).json({
      error: BUSY.includes(last.status)
        ? "The AI service is busy right now. Please try again in a minute."
        : `The AI service returned an error (${last.status}). Check the Vercel logs.`,
    });
  }
  const choice = last.data?.choices?.[0];
  let reply =
    choice?.message?.content?.trim() ||
    "Sorry, I couldn't come up with an answer. Try asking another way, or call 211 for help.";
  // "length" means the model hit the max_tokens cap and was cut off mid-answer.
  if (choice?.finish_reason === "length") {
    console.error("Reply cut off at max_tokens", last.data?.model);
    reply += "\n\n(My answer was cut short. Ask me to continue, or ask a narrower question.)";
  }
  return res.status(200).json({ reply });
}
