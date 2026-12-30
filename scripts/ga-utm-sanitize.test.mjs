import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const allowlist = require("../src/ga-utm-allowlist.json");

function allowedGaUtmValue(key, raw) {
  const allowed = allowlist[key];
  if (!allowed || typeof raw !== "string" || raw === "") return false;
  return allowed.includes(raw);
}

function sanitizeGaUrl(href, base) {
  if (!href || typeof href !== "string") return "";
  try {
    const u = new URL(href, base);
    const q = new URLSearchParams();
    for (const key of Object.keys(allowlist)) {
      const values = u.searchParams.getAll(key);
      if (values.length === 0) continue;
      const unique = [...new Set(values)];
      if (unique.length !== 1) continue;
      if (!allowedGaUtmValue(key, unique[0])) continue;
      q.set(key, unique[0]);
    }
    u.search = q.toString();
    u.hash = "";
    u.username = "";
    u.password = "";
    return u.toString();
  } catch {
    return "";
  }
}

const base = "http://lvh.me:3021";

const keep = sanitizeGaUrl(
  `${base}/ja?utm_source=youtube&utm_medium=social&utm_campaign=tryabis_launch&secret=x#frag`,
  base,
);
assert.equal(
  keep,
  `${base}/ja?utm_source=youtube&utm_medium=social&utm_campaign=tryabis_launch`,
);

const b06 = sanitizeGaUrl(
  `${base}/ja?utm_source=youtube&utm_medium=paid_video&utm_campaign=abis_global_b06_vrc_202612&utm_content=b06_en_v12&utm_id=24671844840`,
  base,
);
assert.equal(
  b06,
  `${base}/ja?utm_source=youtube&utm_medium=paid_video&utm_campaign=abis_global_b06_vrc_202612&utm_content=b06_en_v12&utm_id=24671844840`,
);

const denyCampaign = sanitizeGaUrl(
  `${base}/ja?utm_source=youtube&utm_campaign=unknown_campaign`,
  base,
);
assert.equal(denyCampaign, `${base}/ja?utm_source=youtube`);

const denyContent = sanitizeGaUrl(`${base}/ja?utm_source=youtube&utm_content=other_creative`, base);
assert.equal(denyContent, `${base}/ja?utm_source=youtube`);

const denyId = sanitizeGaUrl(`${base}/ja?utm_source=youtube&utm_id=99999999999`, base);
assert.equal(denyId, `${base}/ja?utm_source=youtube`);

const denyTemplateId = sanitizeGaUrl(`${base}/ja?utm_id={campaignid}`, base);
assert.equal(denyTemplateId, `${base}/ja`);

const keepGclidDrop = sanitizeGaUrl(
  `${base}/en?utm_source=youtube&utm_medium=paid_video&utm_campaign=abis_global_b06_vrc_202612&utm_content=b06_en_v12&utm_id=24671844840&gclid=abc&gbraid=x&wbraid=y`,
  base,
);
assert.equal(
  keepGclidDrop,
  `${base}/en?utm_source=youtube&utm_medium=paid_video&utm_campaign=abis_global_b06_vrc_202612&utm_content=b06_en_v12&utm_id=24671844840`,
);

const denyEmail = sanitizeGaUrl(
  `${base}/ja?utm_source=youtube&utm_campaign=synth.user%40example.com`,
  base,
);
assert.equal(denyEmail, `${base}/ja?utm_source=youtube`);

const denyGclid = sanitizeGaUrl(`${base}/ja?gclid=abc&utm_term=foo&utm_content=bar`, base);
assert.equal(denyGclid, `${base}/ja`);

const doubleEnc = sanitizeGaUrl(`${base}/ja?utm_source=%2579outube`, base);
assert.equal(doubleEnc, `${base}/ja`);

const encOnce = sanitizeGaUrl(`${base}/ja?utm_source=%79outube`, base);
assert.equal(encOnce, `${base}/ja?utm_source=youtube`);

const dup = sanitizeGaUrl(`${base}/ja?utm_source=youtube&utm_source=x`, base);
assert.equal(dup, `${base}/ja`);

const phone = sanitizeGaUrl(`${base}/ja?utm_medium=090-1234-5678`, base);
assert.equal(phone, `${base}/ja`);

const hashPii = sanitizeGaUrl(
  `${base}/ja?utm_campaign=5e884898da28047151d0e56f8dc6292773603d0d6aabbdd62a11ef721d1542d8`,
  base,
);
assert.equal(hashPii, `${base}/ja`);

const src = readFileSync(join(root, "public/tryabis-ga.js"), "utf8");
assert.match(src, /gaUtmAllowlist/);
assert.match(src, /allowedGaUtmValue/);
assert.doesNotMatch(src, /gclid|gbraid|wbraid|utm_term/);
assert.doesNotMatch(JSON.stringify(allowlist), /\{campaignid\}/);
assert.ok(Array.isArray(allowlist.utm_id) && allowlist.utm_id.every((v) => typeof v === "string"));
const siteJs = readFileSync(join(root, "public/site.js"), "utf8");
assert.match(siteJs, /location\.search/);

console.log("ga-utm-sanitize.test PASS");
