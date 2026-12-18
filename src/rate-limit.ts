import { createHash } from "node:crypto";
import { getSql } from "./db";

const WINDOW_MS = 60_000;
const MAX = 12;
const local = new Map<string, { n: number; start: number }>();

export function clientBucket(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return createHash("sha256").update(forwarded).digest("hex").slice(0, 16);
}

function memoryLimit(key: string): boolean {
  const now = Date.now();
  const row = local.get(key);
  if (!row || now - row.start > WINDOW_MS) {
    local.set(key, { n: 1, start: now });
    if (local.size > 5000) {
      for (const [k, v] of local) {
        if (now - v.start > WINDOW_MS) local.delete(k);
      }
    }
    return true;
  }
  if (row.n >= MAX) return false;
  row.n += 1;
  return true;
}

export async function rateLimit(key: string): Promise<boolean> {
  const sql = getSql();
  if (!sql) return memoryLimit(key);
  try {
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
    return (rows[0]?.n ?? MAX) <= MAX;
  } catch {
    return memoryLimit(key);
  }
}
