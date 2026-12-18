const WINDOW_MS = 60_000;
const MAX = 20;
const hits = new Map<string, { n: number; start: number }>();

export function rateLimit(key: string): boolean {
  const now = Date.now();
  const row = hits.get(key);
  if (!row || now - row.start > WINDOW_MS) {
    hits.set(key, { n: 1, start: now });
    if (hits.size > 5000) {
      for (const [k, v] of hits) {
        if (now - v.start > WINDOW_MS) hits.delete(k);
      }
    }
    return true;
  }
  if (row.n >= MAX) return false;
  row.n += 1;
  return true;
}
