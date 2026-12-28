import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

function challengeBusinessUrl(enabled, url) {
  if (enabled !== "true") return "";
  if (!url) return "";
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return "";
    const host = parsed.hostname.toLowerCase();
    if (host.includes("instawp") || host.endsWith(".local")) return "";
    return parsed.href;
  } catch {
    return "";
  }
}

const cases = [
  ["true", "https://abis-reserve-e2e-rc21-20261209.instawp.site/", ""],
  ["true", "https://abis-reserve-e2e-rc21-20261209.instawp.site", ""],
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
  ["JA consumer open", "この事業者で予約をお願いします。"],
  ["EN consumer open", "I'd like to make a reservation with this business."],
  ["root interpolation", "${root}"],
  ["demoID name", "ABIS Demo ${demoID}"],
  ["demo phone", "090-0000-0000"],
  ["hold JA", () => lpHtml.includes("AI予約デモは一時的に利用できません。")],
  ["hold EN", () => lpHtml.includes("The AI booking demo is temporarily unavailable.")],
  ["no coming-soon leftover", () => !lpHtml.includes("公開準備中") && !lpHtml.includes("coming soon") && !lpHtml.includes("新規受付は現在準備中")],
  ["download CTA", () => lpHtml.includes("AI予約を10日間無料で試す") && lpHtml.includes('data-en="Try AI booking free for 10 days"') && lpHtml.includes('data-abis="/download#starter"') && lpHtml.includes("https://abis.coaretail.com/ja/download#starter")],
  ["no developer hold", () => !lpHtml.includes("このデプロイでは予約")],
  ["five public agents", () => {
    const block = /const agents=\[[\s\S]*?\];/.exec(siteJs)?.[0] || "";
    return (
      block.includes("['ChatGPT','openai','https://chatgpt.com/']") &&
      block.includes("['Claude','claude','https://claude.ai/new']") &&
      block.includes("['Gemini','gemini','https://gemini.google.com/app']") &&
      block.includes("['Grok','grok','https://grok.com/']") &&
      block.includes("['Muse','muse','https://muse.ai/']") &&
      !siteJs.includes("https://cursor.com/") &&
      block.indexOf("ChatGPT") < block.indexOf("Claude") &&
      block.indexOf("Claude") < block.indexOf("Gemini") &&
      block.indexOf("Gemini") < block.indexOf("Grok") &&
      block.indexOf("Grok") < block.indexOf("Muse") &&
      !siteJs.includes("const reserveAgents")
    );
  }],
  ["no API teach", () => !/discovery endpoint|\/\.well-known\/abis|wp-json\/abis/i.test(siteJs)],
  ["no RC21 in HTML", () => !lpHtml.includes("instawp.site")],
  ["no RC21 in JS", () => !siteJs.includes("instawp.site")],
  ["demo terms link", () => lpHtml.includes("https://abis.coaretail.com/ja/demo-terms") && lpHtml.includes('data-abis="/demo-terms"')],
];
const htmlTs = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/html.ts"), "utf8");
const configTs = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../src/config.ts"), "utf8");
const ogChecks = [
  ["title replaceAll", () => htmlTs.includes('replaceAll("%%TITLE%%"')],
  ["description replaceAll", () => htmlTs.includes('replaceAll("%%DESCRIPTION%%"')],
  ["no first-only TITLE replace", () => !htmlTs.includes('.replace("%%TITLE%%"')],
  ["og width 1731", () => lpHtml.includes('og:image:width" content="1731"')],
  ["og height 909", () => lpHtml.includes('og:image:height" content="909"')],
  ["og locale placeholder", () => lpHtml.includes("%%OG_LOCALE%%")],
  ["og alt placeholder", () => lpHtml.includes("%%OG_IMAGE_ALT%%")],
  ["preview host guard", () => configTs.includes("vercel.app") && configTs.includes("shouldIndex")],
];
for (const [name, check] of ogChecks) {
  if (!check()) {
    console.error("FAIL og", name);
    failed += 1;
  } else {
    console.log("PASS og", name);
  }
}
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
