import assert from "node:assert/strict";
import handler from "../api/chat.js";
import { buildSystemPrompt } from "../lib/systemPrompt.js";
import { RESOURCES } from "../lib/resources.js";
const fr=()=>{const r={};r.status=c=>(r.code=c,r);r.json=b=>(r.body=b,r);return r};
const go=async(msgs)=>{const r=fr();await handler({method:"POST",body:{messages:msgs}},r);return r};
// missing key
delete process.env.GEMINI_API_KEY; let r=await go([{role:"user",content:"hi"}]); assert.equal(r.code,500); assert.match(r.body.error,/GEMINI_API_KEY/);
process.env.GEMINI_API_KEY="k";
// normal + format
let sent; globalThis.fetch=async(u,o)=>{sent={u,b:JSON.parse(o.body),h:o.headers};return{ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:"thinking...",thought:true},{text:"Answer"}]},finishReason:"STOP"}]})}};
r=await go([{role:"assistant",content:"Hi"},{role:"user",content:"I can't work"}]);
assert.equal(r.body.reply,"Answer"); assert.equal(sent.b.contents.length,1); assert.equal(sent.b.contents[0].role,"user");
assert.equal(sent.h["x-goog-api-key"],"k"); assert.match(sent.b.systemInstruction.parts[0].text,/VERIFIED RESOURCES/);
// cut off
globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:"EI can"}]},finishReason:"MAX_TOKENS"}]})});
r=await go([{role:"user",content:"hi"}]); assert.match(r.body.reply,/cut short/);
// 503 -> fallback
let models=[]; globalThis.fetch=async(u)=>{const m=u.split("/models/")[1].split(":")[0];models.push(m);const ok=m.includes("lite");return{ok,status:ok?200:503,json:async()=>ok?{candidates:[{content:{parts:[{text:"lite"}]}}]}:{}}};
r=await go([{role:"user",content:"hi"}]); assert.equal(r.body.reply,"lite"); assert.equal(models.length,3);
// 400 no retry
models=[]; globalThis.fetch=async(u)=>{models.push(1);return{ok:false,status:400,json:async()=>({})}};
r=await go([{role:"user",content:"hi"}]); assert.equal(models.length,2); assert.equal(r.code,502);
// timeout/network -> treated busy
models=[]; globalThis.fetch=async()=>{models.push(1);throw new Error("aborted")};
r=await go([{role:"user",content:"hi"}]); assert.equal(models.length,3); assert.match(r.body.error,/busy/);
console.log("All Gemini tests passed.");
// thinking level sent; 400 retried without it
let bodies=[]; globalThis.fetch=async(u,o)=>{const b=JSON.parse(o.body);bodies.push(b);const has=!!b.generationConfig.thinkingConfig;return has?{ok:false,status:400,json:async()=>({error:"bad field"})}:{ok:true,status:200,json:async()=>({candidates:[{content:{parts:[{text:"ok"}]}}]})}};
r=await go([{role:"user",content:"hi"}]);
assert.equal(bodies[0].generationConfig.thinkingConfig.thinkingLevel,"low"); assert.equal(bodies.length,2); assert.equal(r.body.reply,"ok");
// real bad key 400 (both fail) -> one model only, two sends
bodies=[]; globalThis.fetch=async(u,o)=>{bodies.push(1);return{ok:false,status:400,json:async()=>({})}};
r=await go([{role:"user",content:"hi"}]); assert.equal(bodies.length,2); assert.equal(r.code,502);
console.log("Thinking tests passed.");
const prompt = buildSystemPrompt();
for (const x of RESOURCES) { assert.ok(x.url.startsWith("https://")); assert.ok(prompt.includes(x.url)); }
console.log("All tests passed.");

// ---- caregiver mode, resources and feedback endpoints ----
import resourcesApi from "../api/resources.js";
import feedbackApi from "../api/feedback.js";
let captured;
globalThis.fetch = async (u, o) => { captured = JSON.parse(o.body); return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }) }; };
let rr = fr(); await handler({ method: "POST", body: { audience: "caregiver", messages: [{ role: "user", content: "hi" }] } }, rr);
assert.match(captured.systemInstruction.parts[0].text, /CAREGIVER/);
rr = fr(); await handler({ method: "POST", body: { audience: "hacker", messages: [{ role: "user", content: "hi" }] } }, rr);
assert.match(captured.systemInstruction.parts[0].text, /THEMSELVES/);
rr = fr(); resourcesApi({}, Object.assign(rr, { setHeader() {} }));
assert.equal(rr.code, 200); assert.ok(rr.body.resources.length >= 11); assert.ok(rr.body.lastChecked);
const logs = []; const orig = console.log; console.log = (x) => logs.push(x);
rr = fr(); feedbackApi({ method: "POST", body: { rating: "up", resources: ["ei-sickness", "<script>"], turn: 2, audience: "self", text: "SECRET" } }, rr);
console.log = orig;
assert.equal(rr.code, 200);
const entry = JSON.parse(logs[0]);
assert.deepEqual(entry.resources, ["ei-sickness"]);
assert.ok(!JSON.stringify(entry).includes("SECRET"));
rr = fr(); feedbackApi({ method: "POST", body: { rating: "meh" } }, rr); assert.equal(rr.code, 400);
console.log("Feature tests passed.");
