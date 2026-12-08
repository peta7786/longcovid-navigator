// Sends the verified resource list to the web page, so the page can show
// resource cards and refuse to make any other link clickable.
// One list, used by both the bot's instructions and the page.

import { RESOURCES, LAST_CHECKED } from "../lib/resources.js";

export default function handler(req, res) {
  res.setHeader("Cache-Control", "public, max-age=3600");
  return res.status(200).json({ lastChecked: LAST_CHECKED, resources: RESOURCES });
}
