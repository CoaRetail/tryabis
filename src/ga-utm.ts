import allowlist from "./ga-utm-allowlist.json";

export const GA_UTM_ALLOWLIST: Record<string, readonly string[]> = allowlist;

export function allowedGaUtmValue(key: string, raw: string): boolean {
  const allowed = GA_UTM_ALLOWLIST[key];
  if (!allowed || typeof raw !== "string" || raw === "") return false;
  return allowed.includes(raw);
}

export function sanitizeGaUrl(href: string, base: string): string {
  if (!href || typeof href !== "string") return "";
  try {
    const u = new URL(href, base);
    const q = new URLSearchParams();
    for (const key of Object.keys(GA_UTM_ALLOWLIST)) {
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
