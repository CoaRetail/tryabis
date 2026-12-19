import { createHash } from "node:crypto";
import { ensureSchema, getSql } from "./db";
import { UUID_V4, isPlaceCode } from "./places";

export type CountsPayload = {
  counts: Record<string, number>;
  asOf: number;
};

export function parseParticipationBody(raw: string): { country: string; id: string } | null {
  if (raw.length > 256) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) return null;
  const keys = Object.keys(data);
  if (keys.length !== 2) return null;
  const country = (data as { country?: unknown }).country;
  const id = (data as { id?: unknown }).id;
  if (typeof country !== "string" || !isPlaceCode(country)) return null;
  if (typeof id !== "string" || !UUID_V4.test(id)) return null;
  return { country, id };
}

export function receiptHash(id: string): string {
  return createHash("sha256").update(id).digest("hex");
}

export async function loadCounts(): Promise<CountsPayload> {
  const sql = getSql();
  if (!sql) throw new Error("disconnected");
  await ensureSchema();
  const rows = await sql<{ country: string; n: number }[]>`
    SELECT country, n FROM map_totals ORDER BY n DESC, country ASC
  `;
  return {
    counts: Object.fromEntries(rows.map((r) => [r.country, r.n])),
    asOf: Date.now(),
  };
}

export async function registerEntry(country: string, id: string): Promise<
  { ok: true; payload: CountsPayload } | { ok: false; error: "conflict" }
> {
  const sql = getSql();
  if (!sql) throw new Error("disconnected");
  await ensureSchema();
  const token = receiptHash(id);

  const result = await sql.begin(async (tx) => {
    const inserted = await tx<{ country: string }[]>`
      INSERT INTO map_entries (receipt, country)
      VALUES (${token}, ${country})
      ON CONFLICT (receipt) DO NOTHING
      RETURNING country
    `;
    if (inserted[0]) {
      await tx`
        INSERT INTO map_totals (country, n)
        VALUES (${country}, 1)
        ON CONFLICT (country) DO UPDATE SET n = map_totals.n + 1
      `;
      return "ok" as const;
    }
    const existing = await tx<{ country: string }[]>`
      SELECT country FROM map_entries WHERE receipt = ${token}
    `;
    if (existing[0]?.country !== country) return "conflict" as const;
    return "replay" as const;
  });

  if (result === "conflict") return { ok: false, error: "conflict" };
  return { ok: true, payload: await loadCounts() };
}
