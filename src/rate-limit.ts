import { createHash } from "node:crypto";
import { databaseConfigured, ensureSchema, getSql } from "./db";

const WINDOW_MS = 60_000;
export const RATE_MAX = 12;
const local = new Map<string, { n: number; start: number }>();

export type RateDecision = "allow" | "limited" | "unavailable";

/**
 * Prefer Vercel-owned IP headers. Vercel overwrites `x-forwarded-for` to
 * prevent client spoofing. `x-vercel-forwarded-for` remains the platform
 * value if another proxy sits in front. Do not use the first hop of a
 * client-supplied forwarded list.
 */
export function clientBucket(request: Request): string {
  const vercel = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  const real = request.headers.get("x-real-ip")?.trim();
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = vercel || real || forwarded || "unknown";
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

function memoryLimit(key: string): RateDecision {
  const now = Date.now();
  const row = local.get(key);
  if (!row || now - row.start > WINDOW_MS) {
    local.set(key, { n: 1, start: now });
    if (local.size > 5000) {
      for (const [k, v] of local) {
        if (now - v.start > WINDOW_MS) local.delete(k);
      }
    }
    return "allow";
  }
  if (row.n >= RATE_MAX) return "limited";
  row.n += 1;
  return "allow";
}

export async function rateLimit(key: string): Promise<RateDecision> {
  if (!databaseConfigured()) return memoryLimit(key);
  try {
    await ensureSchema();
    const sql = getSql();
    if (!sql) return "unavailable";
    const rows = await sql<{ n: number }[]>`
      INSERT INTO map_rate (bucket, n, window_start)
      VALUES (${key}, 1, NOW())
      ON CONFLICT (bucket) DO UPDATE SET
        n = CASE
          WHEN map_rate.window_start < NOW() - INTERVAL '1 minute' THEN 1
          ELSE map_rate.n + 1
        END,
        window_start = CASE
          WHEN map_rate.window_start < NOW() - INTERVAL '1 minute' THEN NOW()
          ELSE map_rate.window_start
        END
      RETURNING n
    `;
    if (Math.random() < 0.05) {
      await sql`DELETE FROM map_rate WHERE window_start < NOW() - INTERVAL '2 minutes'`;
    }
    return (rows[0]?.n ?? RATE_MAX) > RATE_MAX ? "limited" : "allow";
  } catch {
    return "unavailable";
  }
}
