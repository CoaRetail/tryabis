import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const APPROVED = "https://abis-reserve-e2e-rc21-20261209.instawp.site";

function originKey(href) {
  return href.replace(/\/$/, "").toLowerCase();
}

function challengeBusinessUrl(enabled, url) {
  if (enabled !== "true") return "";
  if (!url) return "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return "";
    const key = originKey(parsed.origin + (parsed.pathname || "/"));
    if (key === originKey(APPROVED)) return `${APPROVED}/`;
    const host = parsed.hostname.toLowerCase();
    if (host.includes("instawp") || host.endsWith(".local")) return "";
    return parsed.href;
  } catch {
    return "";
  }
}

const cases = [
  ["true", "https://abis-reserve-e2e-rc21-20261209.instawp.site/", `${APPROVED}/`],
  ["true", "https://abis-reserve-e2e-rc21-20261209.instawp.site", `${APPROVED}/`],
  ["true", "https://other-site.instawp.site/", ""],
  ["false", "https://abis-reserve-e2e-rc21-20261209.instawp.site/", ""],
  ["true", "https://example.com/shop", "https://example.com/shop"],
  ["true", "http://abis-reserve-e2e-rc21-20261209.instawp.site/", ""],
  ["true", "https://reference-business.abis.coaretail.com/", "https://reference-business.abis.coaretail.com/"],
];

let failed = 0;
for (const [enabled, url, expect] of cases) {
  const got = challengeBusinessUrl(enabled, url);
  if (got !== expect) {
    console.error("FAIL", { enabled, url, expect, got });
    failed += 1;
  } else {
    console.log("PASS", enabled, url);
  }
}
const siteJs = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../public/site.js"), "utf8");
const promptChecks = [
  ["JA consumer open", "この事業者で予約をお願いします。"],
  ["EN consumer open", "I'd like to make a reservation with this business."],
  ["root interpolation", "${root}"],
  ["demoID name", "ABIS Demo ${demoID}"],
  ["no gate in prompt", () => !siteJs.includes("認可ゲート")],
];
for (const [name, check] of promptChecks) {
  const ok = typeof check === "function" ? check() : siteJs.includes(check);
  if (!ok) {
    console.error("FAIL prompt", name);
    failed += 1;
  } else {
    console.log("PASS prompt", name);
  }
}

if (failed) process.exit(1);
console.log("challenge-url-gate PASS");
