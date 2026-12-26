import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "public/tryabis-ga.js"), "utf8");
const html = readFileSync(join(root, "content/lp.html"), "utf8");
const site = readFileSync(join(root, "public/site.js"), "utf8");
const world = readFileSync(join(root, "public/world.js"), "utf8");

const events = [
  "ai_agent_click",
  "demo_start",
  "challenge_start",
  "challenge_complete",
  "download_click",
  "video_click",
];

for (const name of events) {
  assert.match(src, new RegExp(`'${name}'`));
}
assert.match(src, /PARAMS = new Set\(\['agent_name', 'language', 'cta_location', 'demo_type'\]\)/);
assert.doesNotMatch(src, /page_location|user_id|email|prompt|url\.href/);
assert.match(html, /id="ga-consent"/);
assert.match(html, /tryabis-ga\.js/);
assert.equal((html.match(/gtag\/js/g) || []).length, 0);
assert.match(site, /tryabisGa\?\.event/);
assert.match(world, /challenge_complete/);
assert.doesNotMatch(site, /gtag\('config'/);
assert.doesNotMatch(world, /gtag\('config'/);

console.log("ga-events-gate PASS");
