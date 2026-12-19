import { isPreviewHost, siteUrl } from "@/src/config";
import { databaseConfigured } from "@/src/db";
import { loadCounts, parseParticipationBody, registerEntry } from "@/src/participation";
import { clientBucket, rateLimit } from "@/src/rate-limit";

export const runtime = "nodejs";
export const revalidate = 30;

function json(
  payload: object,
  status = 200,
  cache: "public" | "private" = "private",
) {
  const cacheControl =
    cache === "public"
      ? "public, s-maxage=30, stale-while-revalidate=30"
      : "no-store, max-age=0";
  return Response.json(payload, {
    status,
    headers: {
      "Cache-Control": cacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

function unavailable() {
  return json({ error: "unavailable" }, 503, "private");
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

export async function GET() {
  if (!databaseConfigured()) return unavailable();
  try {
    return json(await loadCounts(), 200, "public");
  } catch {
    return unavailable();
  }
}

export async function POST(request: Request) {
  if (!allowedOrigin(request)) return json({ error: "origin" }, 403);
  const decision = await rateLimit(clientBucket(request));
  if (decision === "unavailable") return unavailable();
  if (decision === "limited") return json({ error: "rate" }, 429);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return json({ error: "json" }, 415);
  }
  if (Number(request.headers.get("content-length")) > 256) {
    return json({ error: "size" }, 413);
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return json({ error: "invalid" }, 400);
  }
  const data = parseParticipationBody(raw);
  if (!data) return json({ error: "invalid" }, 400);
  if (!databaseConfigured()) return unavailable();

  try {
    const result = await registerEntry(data.country, data.id);
    if (!result.ok) return json({ error: "conflict" }, 409);
    return json(result.payload, 200, "private");
  } catch {
    return unavailable();
  }
}
