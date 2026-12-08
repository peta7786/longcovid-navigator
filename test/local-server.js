// Runs the app on your own computer: http://localhost:3000
// Usage:  GEMINI_API_KEY=your_key node test/local-server.js
// Add MOCK=1 to try the page without an API key (replies are fake).

import http from "node:http";
import { readFile } from "node:fs/promises";
import chat from "../api/chat.js";
import resources from "../api/resources.js";
import feedback from "../api/feedback.js";

const routes = { "/api/chat": chat, "/api/resources": resources, "/api/feedback": feedback };

if (process.env.MOCK) {
  process.env.GEMINI_API_KEY ||= "mock";
  globalThis.fetch = async (url, opts) => {
    const body = JSON.parse(opts.body);
    const last = body.contents.at(-1).parts[0].text.toLowerCase();
    const caregiver = /CAREGIVER asking/.test(body.systemInstruction.parts[0].text);
    let text;
    if (last.includes("simply")) text = "You may get money from EI while you're sick. Your job may also be protected. The links above have the details.";
    else if (last.includes("first")) text = "**Today:** ask your doctor for a medical certificate. Both [EI sickness benefits](https://www.canada.ca/en/services/benefits/ei/ei-sickness.html) and [long-term illness leave](https://www.ontario.ca/document/your-guide-employment-standards-act-0/long-term-illness-leave) usually need one.";
    else if (caregiver) text = "Caring for someone with Long COVID is tiring too. For **you**:\n- [Ontario family caregiver leave](https://www.ontario.ca/document/your-guide-employment-standards-act-0/family-caregiver-leave) protects your job for up to 8 weeks a year.\n- [EI caregiving benefits](https://www.canada.ca/en/services/benefits/ei/caregiving.html) may pay you while you care for them.\n\nIs the person you care for working right now?";
    else text = "That sounds really hard. Two places to start:\n- [EI sickness benefits](https://www.canada.ca/en/services/benefits/ei/ei-sickness.html) can replace part of your income for up to 26 weeks.\n- [Ontario long-term illness leave](https://www.ontario.ca/document/your-guide-employment-standards-act-0/long-term-illness-leave) protects your job for up to 27 weeks.\n\nSee also https://example.com/made-up-page (this one isn't verified).\n\nAre you working right now, or already off work?";
    await new Promise((r) => setTimeout(r, 400));
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }] }) };
  };
}

http.createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (routes[path]) {
    let raw = "";
    for await (const chunk of req) raw += chunk;
    req.body = raw ? JSON.parse(raw) : {};
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (obj) => { res.setHeader("Content-Type", "application/json"); res.end(JSON.stringify(obj)); };
    return routes[path](req, res);
  }
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.end(await readFile(new URL("../index.html", import.meta.url)));
}).listen(3000, () => console.log("Open http://localhost:3000"));
