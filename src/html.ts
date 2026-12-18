import { readFileSync } from "node:fs";
import { join } from "node:path";
import places from "./places.json";
import {
  CAMPAIGN_NAME,
  COPY,
  HASHTAG,
  SITE_NAME,
  challengeBusinessUrl,
  challengeEnabled,
  siteUrl,
  type Locale,
} from "./config";

const template = readFileSync(join(process.cwd(), "content/lp.html"), "utf8");

export function renderLp(lang: Locale, origin: string, indexable: boolean): string {
  const copy = COPY[lang];
  const canonical = `${siteUrl()}/${lang}`;
  const ogImage = `${siteUrl()}/og/tryabis.jpg`;
  const robots = indexable
    ? "index,follow"
    : "noindex,nofollow";
  const hreflang = [
    `<link rel="canonical" href="${canonical}">`,
    `<link rel="alternate" hreflang="ja" href="${siteUrl()}/ja">`,
    `<link rel="alternate" hreflang="en" href="${siteUrl()}/en">`,
    `<link rel="alternate" hreflang="x-default" href="${siteUrl()}/ja">`,
  ].join("");
  const jsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    alternateName: CAMPAIGN_NAME,
    url: siteUrl(),
    inLanguage: [lang],
    description: copy.description,
  });
  const config = JSON.stringify({
    lang,
    siteUrl: siteUrl(),
    hashtag: HASHTAG,
    challengeEnabled: challengeEnabled() && Boolean(challengeBusinessUrl()),
    challengeBusinessUrl: challengeBusinessUrl(),
  });

  let html = template
    .replaceAll("%%ORIGIN%%", origin.replace(/\/$/, ""))
    .replace("%%PLACES%%", JSON.stringify(places))
    .replaceAll("%%LANG%%", lang)
    .replace("%%TITLE%%", copy.title)
    .replace("%%DESCRIPTION%%", copy.description)
    .replace("%%ROBOTS%%", robots)
    .replaceAll("%%OG_IMAGE%%", ogImage)
    .replace("%%OG_URL%%", canonical)
    .replace("%%CANONICAL_BLOCK%%", hreflang)
    .replace("%%JSONLD%%", jsonLd)
    .replace("%%SITE_CONFIG%%", config)
    .replace(
      "%%CHALLENGE_ATTR%%",
      challengeEnabled() && challengeBusinessUrl() ? "on" : "off",
    );

  if (lang === "en") {
    html = html.replace(
      'aria-pressed="true">JA',
      'aria-pressed="false">JA',
    ).replace(
      'aria-pressed="false">EN',
      'aria-pressed="true">EN',
    );
  }
  return html;
}
