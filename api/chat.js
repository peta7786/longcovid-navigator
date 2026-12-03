// Serverless function (runs in the cloud on Vercel at /api/chat).
// The web page sends the conversation here; this code adds the system prompt,
// calls the Gemini API with a secret key, and sends the reply back.
// The API key lives only on the server, so visitors never see it.

import { buildSystemPrompt } from "../lib/systemPrompt.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";
const MAX_TURNS = 12; // only send recent history, to limit cost and drift
const MAX_CHARS = 2000; // per message

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Use POST." });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server is missing GEMINI_API_KEY." });
  }

  // 1. Validate what the browser sent.
  const messages = Array.isArray(req.body?.messages) ? req.body.messages : null;
  if (!messages || messages.length === 0) {
    return res.status(400).json({ error: "No messages sent." });
  }
  const recent = messages
    .slice(-MAX_TURNS)
    .filter((m) => (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));
  // The conversation sent to the model must start with the user,
  // so drop the on-screen greeting (and any other leading bot turns).
  while (recent.length && recent[0].role === "assistant") recent.shift();
  if (recent.length === 0) {
    return res.status(400).json({ error: "No user message sent." });
  }

  // 2. Convert to the format the Gemini API expects.
  //    Gemini calls the assistant's turns "model".
  const body = {
    systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
    contents: recent.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    generationConfig: {
      temperature: 0.3, // low = more consistent, less creative
      maxOutputTokens: 600,
    },
  };

  // 3. Call the API.
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify(body),
      }
    );
    const data = await r.json();
    if (!r.ok) {
      console.error("Gemini error", r.status, JSON.stringify(data));
      return res.status(502).json({ error: "The AI service returned an error. Try again shortly." });
    }
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim() ||
      "Sorry, I couldn't come up with an answer. Try asking another way, or call 211 for help.";
    return res.status(200).json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Could not reach the AI service." });
  }
}
