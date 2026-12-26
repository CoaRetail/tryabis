import { createHash } from "node:crypto";
import places from "@/src/places.json";
import { isPreviewHost, siteUrl } from "@/src/config";
import { ensureSchema, getSql } from "@/src/db";
import { rateLimit } from "@/src/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const iso = new Set(Object.keys(places));
const UUID_V4 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function reply(payload: object, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function unavailable() {
  return reply({ error: "unavailable" }, 503);
}

function isolatedMapMock(): "ok" | "fail" | null {
  if (process.env.VERCEL || process.env.VERCEL_URL) return null;
  const mode = process.env.HD_ISOLATED_MAP_MOCK?.trim();
  if (mode === "ok" || mode === "fail") return mode;
  return null;
}

function mockTotals() {
  return reply({ counts: { JP: 1 }, asOf: Date.now() });
}

async function aggregate() {
  const sql = getSql();
  if (!sql) return reply({ counts: {}, asOf: Date.now() });
  await ensureSchema();
  const rows = await sql<{ country: string; n: number }[]>`
    SELECT country, n FROM map_totals ORDER BY n DESC, country ASC
  `;
  return reply({
    counts: Object.fromEntries(rows.map((r) => [r.country, r.n])),
    asOf: Date.now(),
  });
}

function allowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) {
    const site = request.headers.get("sec-fetch-site");
    return !site || site === "same-origin";
  }
  const host = request.headers.get("host");
  try {
    const url = new URL(origin);
    if (url.origin === siteUrl()) return true;
    if (host && url.host === host) return true;
    if (isPreviewHost(url.host)) return true;
  } catch {
    return false;
  }
  return false;
}

function clientKey(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return createHash("sha256").update(forwarded).digest("hex").slice(0, 16);
}

export async function GET() {
  const mock = isolatedMapMock();
  if (mock === "fail") return unavailable();
  if (mock === "ok") return mockTotals();
  try {
    return await aggregate();
  } catch {
    return unavailable();
  }
}

export async function POST(request: Request) {
  const mock = isolatedMapMock();
  if (mock === "fail") return unavailable();
  if (mock === "ok") return mockTotals();
  if (!allowedOrigin(request)) return reply({ error: "origin" }, 403);
  if (!rateLimit(clientKey(request))) return reply({ error: "rate" }, 429);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return reply({ error: "json" }, 415);
  }
  if (Number(request.headers.get("content-length")) > 256) {
    return reply({ error: "size" }, 413);
  }

  let data: { country?: unknown; id?: unknown };
  try {
    const body = await request.text();
    if (body.length > 256) return reply({ error: "size" }, 413);
    data = JSON.parse(body) as { country?: unknown; id?: unknown };
  } catch {
    return reply({ error: "invalid" }, 400);
  }

  if (
    !data ||
    typeof data !== "object" ||
    Object.keys(data).length !== 2 ||
    typeof data.country !== "string" ||
    !iso.has(data.country) ||
    typeof data.id !== "string" ||
    !UUID_V4.test(data.id)
  ) {
    return reply({ error: "invalid" }, 400);
  }

  const sql = getSql();
  if (!sql) return unavailable();

  try {
    await ensureSchema();
    const token = createHash("sha256").update(data.id).digest("hex");
    const country = data.country;

    const conflict = await sql.begin(async (tx) => {
      await tx`
        INSERT INTO map_entries (receipt, country)
        VALUES (${token}, ${country})
        ON CONFLICT (receipt) DO NOTHING
      `;
      const existing = await tx<{ country: string }[]>`
        SELECT country FROM map_entries WHERE receipt = ${token}
      `;
      const stored = existing[0]?.country;
      if (stored !== country) return true;
      await tx`
        INSERT INTO map_totals (country, n)
        SELECT country, COUNT(*)::int FROM map_entries WHERE country = ${country} GROUP BY country
        ON CONFLICT (country) DO UPDATE SET n = EXCLUDED.n
      `;
      return false;
    });

    if (conflict) return reply({ error: "conflict" }, 409);
    return await aggregate();
  } catch {
    return unavailable();
  }
}
