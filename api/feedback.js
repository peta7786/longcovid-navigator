// Records "Helpful / Not helpful" ratings so answers can be reviewed and the
// prompt improved. Privacy: it never receives or stores what the person typed,
// only the rating, which verified resources the answer mentioned, the turn
// number and who they were asking for. Ratings show up in Vercel's Logs.

import { RESOURCES } from "../lib/resources.js";

const IDS = new Set(RESOURCES.map((r) => r.id));

export default function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST." });
  const { rating, resources, turn, audience } = req.body || {};
  if (rating !== "up" && rating !== "down") {
    return res.status(400).json({ error: "rating must be 'up' or 'down'." });
  }
  const entry = {
    type: "feedback",
    rating,
    resources: Array.isArray(resources) ? resources.filter((id) => IDS.has(id)).slice(0, 10) : [],
    turn: Number.isInteger(turn) ? turn : null,
    audience: audience === "caregiver" ? "caregiver" : "self",
    at: new Date().toISOString(),
  };
  console.log(JSON.stringify(entry));
  return res.status(200).json({ ok: true });
}
