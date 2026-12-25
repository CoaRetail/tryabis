export const LOCALES = ["ja", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "ja";
export const SITE_NAME = "Try ABIS";
export const CAMPAIGN_NAME = "Try ABIS — AI Reservation Challenge";
export const HASHTAG = "#TryABIS";

export function siteUrl(): string {
  const raw = process.env.SITE_URL?.trim() || "https://tryabis.coaretail.com";
  return raw.replace(/\/$/, "");
}

export function challengeEnabled(): boolean {
  return process.env.CHALLENGE_ENABLED === "true";
}

export function challengeBusinessUrl(): string {
  if (!challengeEnabled()) return "";
  const url = process.env.CHALLENGE_BUSINESS_URL?.trim() || "";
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

export function publicIndexing(): boolean {
  return process.env.PUBLIC_INDEXING === "true";
}

export function isPreviewHost(host: string | null): boolean {
  if (!host) return false;
  return host.includes("vercel.app");
}

export function shouldIndex(host: string | null): boolean {
  if (isPreviewHost(host)) return false;
  return publicIndexing();
}

export const COPY = {
  ja: {
    title: "Try ABIS — AIは予約できる？ | AI Reservation Challenge",
    description:
      "いつものAIにサイトURLを渡して、予約操作がどこまで進むかを試す参加型チャレンジ。#TryABIS",
    ogImageAlt: "Try ABIS — AIは予約できる？ | AI Reservation Challenge",
    ogLocale: "ja_JP",
  },
  en: {
    title: "Try ABIS — Can AI book your business? | AI Reservation Challenge",
    description:
      "Give your usual AI a website URL and see how far it gets toward a reservation. #TryABIS",
    ogImageAlt: "Try ABIS — Can AI book your business? | AI Reservation Challenge",
    ogLocale: "en_US",
  },
} as const;
