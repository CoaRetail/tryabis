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
const lpHtml = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../content/lp.html"), "utf8");
const promptChecks = [
  ["JA v8 open", "このサイトで1名分のテスト予約をお願いします。"],
  ["EN v8 open", "Please make a test booking for one at:"],
  ["root interpolation", "${root}"],
  ["demoID name", "ABIS Demo "],
  ["no RC21 in HTML", () => !lpHtml.includes("instawp.site")],
  ["no RC21 in JS", () => !siteJs.includes("instawp.site")],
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
