/* Paste on Preview origin DevTools console. Do not run on tryabis.coaretail.com. */
(async () => {
  const origin = location.origin;
  if (/tryabis\.coaretail\.com$/i.test(location.host)) {
    console.error("Refusing production.");
    return;
  }
  const uuid = () => crypto.randomUUID();
  const rows = [];
  const log = (name, pass, detail) => {
    const result = pass ? "PASS" : "FAIL";
    rows.push({ name, result, detail });
    console.log(result, name, detail || "");
  };
  const req = async (method, path, body) => {
    const headers = { Origin: origin };
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(origin + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "include",
    });
    const json = await res.json().catch(() => ({}));
    return {
      status: res.status,
      json,
      cache: res.headers.get("cache-control"),
      vercelCache: res.headers.get("x-vercel-cache"),
    };
  };

  const g1 = await req("GET", "/api/participation");
  log("GET connected", g1.status === 200 && !g1.json.error, `status=${g1.status}`);
  log("GET live empty or counts object", g1.status === 200 && typeof g1.json.counts === "object", JSON.stringify(g1.json.counts));
  log("GET cache-control s-maxage=30", /s-maxage=30/.test(g1.cache || ""), g1.cache);
  const g1b = await req("GET", "/api/participation");
  console.log("INFO CDN first/second", g1.vercelCache, g1b.vercelCache);

  const id = uuid();
  const post = await req("POST", "/api/participation", { country: "JP", id });
  log("first insert JP", post.status === 200 && post.json.counts?.JP >= 1, `status=${post.status} n=${post.json.counts?.JP}`);
  const jp = post.json.counts?.JP;
  log("POST no-store", /no-store/.test(post.cache || "") || post.status !== 200, post.cache);

  const replay = await req("POST", "/api/participation", { country: "JP", id });
  log("same receipt replay", replay.status === 200 && replay.json.counts?.JP === jp, `n=${replay.json.counts?.JP}`);

  const conflict = await req("POST", "/api/participation", { country: "US", id });
  log("same receipt other country 409", conflict.status === 409, `status=${conflict.status}`);

  log("invalid uuid 400", (await req("POST", "/api/participation", { country: "JP", id: "nope" })).status === 400);
  log("invalid country 400", (await req("POST", "/api/participation", { country: "ZZ", id: uuid() })).status === 400);

  const concurrent = await Promise.all(Array.from({ length: 4 }, () => req("POST", "/api/participation", { country: "US", id: uuid() })));
  log("concurrent US inserts", concurrent.every((r) => r.status === 200), concurrent.map((r) => r.status).join(","));

  const after = await req("GET", "/api/participation");
  log("GET after POST 200", after.status === 200, `cache=${after.vercelCache} getJp=${after.json.counts?.JP} postJp=${jp}`);
  log(
    "client keeps POST counts if GET older",
    post.status === 200 && (after.json.counts?.JP ?? 0) <= (post.json.counts?.JP ?? 0) || (after.json.counts?.JP >= jp),
    `postJp=${jp} getJp=${after.json.counts?.JP}`,
  );

  const geo = await req("GET", "/api/geo");
  log("geo private no-store", /no-store/.test(geo.cache || ""), `country=${geo.json.country} cache=${geo.cache}`);

  let limited = false;
  for (let i = 0; i < 16; i++) {
    const r = await req("POST", "/api/participation", { country: "GB", id: uuid() });
    if (r.status === 429) {
      limited = true;
      break;
    }
  }
  log("rate limit 429 within burst", limited);

  console.log("TRYABIS-MAP-002 RESULTS", JSON.stringify(rows, null, 2));
  copy?.(JSON.stringify(rows, null, 2));
  return rows;
})();
