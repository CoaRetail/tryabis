#!/usr/bin/env node
/**
 * Isolated Preview tests. Never point BASE_URL at production.
 * Usage: BASE_URL=https://<preview>.vercel.app node scripts/map-api-tests.mjs
 */
const base = process.env.BASE_URL?.replace(/\/$/, "");
if (!base) {
  console.error("Set BASE_URL to an isolated Preview origin.");
  process.exit(2);
}
if (/tryabis\.coaretail\.com$/i.test(new URL(base).host)) {
  console.error("Refusing to run against production.");
  process.exit(2);
}

const origin = base;
const uuid = () => crypto.randomUUID();
const results = [];

async function req(method, path, body) {
  const headers = { Origin: origin };
  if (body) headers["Content-Type"] = "application/json";
  const res = await fetch(base + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text.slice(0, 200) };
  }
  return { status: res.status, headers: res.headers, json };
}

function record(name, pass, detail) {
  results.push({ name, result: pass ? "PASS" : "FAIL", detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}

async function main() {
  const firstGet = await req("GET", "/api/participation");
  if (firstGet.status === 401 || firstGet.status === 302) {
    console.log("UNKNOWN  Preview is SSO-protected; cannot run API tests from this environment.");
    process.exit(0);
  }
  if (firstGet.status === 503) {
    console.log("UNKNOWN  Preview DATABASE_URL is not connected (GET 503).");
    process.exit(0);
  }
  record("GET connected", firstGet.status === 200, `status=${firstGet.status}`);
  const cache1 = firstGet.headers.get("cache-control") || "";
  record("GET cache-control s-maxage", /s-maxage=30/.test(cache1), cache1);
  const vercelCache = firstGet.headers.get("x-vercel-cache") || "none";
  console.log(`INFO   x-vercel-cache first GET=${vercelCache}`);

  const id = uuid();
  const post = await req("POST", "/api/participation", { country: "JP", id });
  record("first insert JP", post.status === 200 && post.json.counts?.JP >= 1, `status=${post.status}`);
  const jp = post.json.counts?.JP;

  const replay = await req("POST", "/api/participation", { country: "JP", id });
  record("same receipt replay", replay.status === 200 && replay.json.counts?.JP === jp, `status=${replay.status} n=${replay.json.counts?.JP}`);

  const conflict = await req("POST", "/api/participation", { country: "US", id });
  record("same receipt other country", conflict.status === 409, `status=${conflict.status}`);

  const invalid = await req("POST", "/api/participation", { country: "JP", id: "not-uuid" });
  record("invalid uuid", invalid.status === 400, `status=${invalid.status}`);

  const badCountry = await req("POST", "/api/participation", { country: "ZZ", id: uuid() });
  record("invalid country", badCountry.status === 400, `status=${badCountry.status}`);

  const concurrent = await Promise.all(
    Array.from({ length: 4 }, () => req("POST", "/api/participation", { country: "US", id: uuid() })),
  );
  const ok = concurrent.filter((r) => r.status === 200).length;
  record("concurrent inserts", ok === 4, `ok=${ok}/4`);

  const after = await req("GET", "/api/participation");
  const getTotal = Object.values(after.json.counts || {}).reduce((a, b) => a + b, 0);
  const postJp = post.json.counts?.JP ?? 0;
  const getJp = after.json.counts?.JP ?? 0;
  console.log(
    `INFO   CDN GET after POST x-vercel-cache=${after.headers.get("x-vercel-cache")} getJp=${getJp} postJp=${postJp} getTotal=${getTotal}`,
  );
  record("GET after POST still 200", after.status === 200, `status=${after.status}`);

  const g2 = await req("GET", "/api/participation");
  console.log(
    `INFO   CDN second GET cache-control=${g2.headers.get("cache-control")} x-vercel-cache=${g2.headers.get("x-vercel-cache")}`,
  );

  let limited = false;
  for (let i = 0; i < 16; i++) {
    const r = await req("POST", "/api/participation", { country: "GB", id: uuid() });
    if (r.status === 429) {
      limited = true;
      break;
    }
  }
  record("rate limit 429", limited, limited ? "got 429" : "no 429 in 16 posts");

  const failed = results.filter((r) => r.result === "FAIL");
  process.exit(failed.length ? 1 : 0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
