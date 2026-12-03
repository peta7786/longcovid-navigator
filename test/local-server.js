// Runs the app on your own computer: http://localhost:3000
// Usage:  GEMINI_API_KEY=your_key node test/local-server.js
// Add MOCK=1 to test the page without an API key (replies are fake).

import http from "node:http";
import { readFile } from "node:fs/promises";
import handler from "../api/chat.js";

if (process.env.MOCK) {
  process.env.GEMINI_API_KEY ||= "mock";
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({
      candidates: [{ content: { parts: [{ text:
        "That sounds really hard. Two places to start:\n- **EI sickness benefits** can replace part of your income for up to 26 weeks: https://www.canada.ca/en/services/benefits/ei/ei-sickness.html\n- **Ontario long-term illness leave** protects your job for up to 27 weeks: https://www.ontario.ca/document/your-guide-employment-standards-act-0/long-term-illness-leave\n\nAre you working right now, or already off work?" }] } }],
    }),
  });
}

http.createServer(async (req, res) => {
  if (req.url === "/api/chat") {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    req.body = raw ? JSON.parse(raw) : {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (obj) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    return handler(req, res);
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(await readFile(new URL("../index.html", import.meta.url)));
}).listen(3000, () => console.log("Open http://localhost:3000"));
