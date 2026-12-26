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
import { gaEnabled, gaMeasurementId } from "./ga";
import { GA_UTM_ALLOWLIST } from "./ga-utm";

const template = readFileSync(join(process.cwd(), "content/lp.html"), "utf8");

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderLp(lang: Locale, origin: string, indexable: boolean): string {
  const copy = COPY[lang];
  const title = escapeHtml(copy.title);
  const description = escapeHtml(copy.description);
  const ogImageAlt = escapeHtml(copy.ogImageAlt);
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
    gaEnabled: gaEnabled(),
    gaMeasurementId: gaMeasurementId(),
    gaUtmAllowlist: GA_UTM_ALLOWLIST,
  });

  let html = template
    .replaceAll("%%ORIGIN%%", origin.replace(/\/$/, ""))
    .replaceAll("%%PLACES%%", JSON.stringify(places))
    .replaceAll("%%LANG%%", lang)
    .replaceAll("%%TITLE%%", title)
    .replaceAll("%%DESCRIPTION%%", description)
    .replaceAll("%%ROBOTS%%", robots)
    .replaceAll("%%OG_IMAGE%%", ogImage)
    .replaceAll("%%OG_IMAGE_ALT%%", ogImageAlt)
    .replaceAll("%%OG_LOCALE%%", copy.ogLocale)
    .replaceAll("%%OG_URL%%", canonical)
    .replaceAll("%%CANONICAL_BLOCK%%", hreflang)
    .replaceAll("%%JSONLD%%", jsonLd)
    .replaceAll("%%SITE_CONFIG%%", config)
    .replaceAll(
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
