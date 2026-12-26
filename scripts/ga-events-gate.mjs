import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "public/tryabis-ga.js"), "utf8");
const html = readFileSync(join(root, "content/lp.html"), "utf8");
const site = readFileSync(join(root, "public/site.js"), "utf8");
const world = readFileSync(join(root, "public/world.js"), "utf8");
const ga = readFileSync(join(root, "src/ga.ts"), "utf8");

const events = [
  "ai_agent_click",
  "demo_start",
  "challenge_start",
  "challenge_complete",
  "challenge_share",
  "download_click",
  "illustration_demo_open",
];

for (const name of events) {
  assert.match(src, new RegExp(`'${name}'`));
}
assert.doesNotMatch(src, /queue/);
assert.doesNotMatch(src, /video_click|pricing_click/);
assert.match(src, /if \(!loaded\) return/);
assert.match(src, /gaUtmAllowlist/);
assert.match(src, /allowedGaUtmValue/);
assert.match(readFileSync(join(root, "src/ga-utm-allowlist.json"), "utf8"), /utm_source/);
assert.doesNotMatch(src, /gclid|gbraid|wbraid/);
assert.match(src, /clearGaCookies/);
assert.match(src, /cookie_domain: 'none'/);
assert.match(src, /SameSite=Lax;Secure/);
assert.doesNotMatch(src, /cookie_domain: location\.hostname/);
assert.match(src, /send_page_view: false/);
assert.match(src, /'event', 'page_view'/);
assert.doesNotMatch(src, /window\.fetch\s*=/);
assert.doesNotMatch(src, /sendBeacon\s*=/);
assert.doesNotMatch(src, /XMLHttpRequest\.prototype/);
assert.doesNotMatch(src, /dataLayer\.push\s*=/);
assert.doesNotMatch(src, /parts\.slice\(-2\)/);
assert.match(html, /id="ga-consent"/);
assert.match(html, /id="ga-prefs"/);
assert.match(html, /tryabis-ga\.js/);
assert.equal((html.match(/gtag\/js/g) || []).length, 0);
assert.match(site, /challenge_share/);
assert.match(site, /illustration_demo_open/);
assert.doesNotMatch(site, /challenge_complete|video_click/);
assert.match(world, /challenge_complete/);
assert.match(ga, /VERCEL_ENV !== "production"/);
assert.doesNotMatch(src + site + world + ga, /G-E48Q2PGR8J/);

console.log("ga-events-gate PASS");
