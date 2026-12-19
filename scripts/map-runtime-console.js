(async () => {
  const ALLOWED_HOST = "tryabis-git-feat-global-challenge-map-cme-asia.vercel.app";
  const rows = [];
  let baselineCounts = null;
  const report = () => {
    const payload = {
      authority: "TRYABIS-MAP-003",
      host: location.host,
      stopped: rows.some((r) => r.result === "STOP"),
      baseline: baselineCounts,
      tests: rows,
    };
    console.log("TRYABIS-MAP-002 RESULTS");
    console.log(JSON.stringify(payload, null, 2));
    return payload;
  };
  const record = (name, result, detail) => {
    const row = { name, result, detail: String(detail || "") };
    rows.push(row);
    console.log(result, name, row.detail);
  };
  if (/(?:^|\.)coaretail\.com$/i.test(location.host) || location.host !== ALLOWED_HOST || location.protocol !== "https:") {
    record("host_guard", "STOP", location.host);
    return report();
  }
  record("host_guard", "PASS", ALLOWED_HOST);

  const origin = "https://" + ALLOWED_HOST;
  const uuid = () => crypto.randomUUID();
  const n = (counts, code) => (counts && Number.isFinite(counts[code]) ? counts[code] : 0);
  const req = async (method, path, body, cacheMode) => {
    const headers = { Accept: "application/json" };
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(origin + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "include",
      cache: cacheMode || (method === "GET" ? "default" : "no-store"),
      mode: "same-origin",
    });
    let json = {};
    try {
      json = await res.json();
    } catch {
      json = {};
    }
    const counts =
      json && typeof json.counts === "object" && json.counts && !Array.isArray(json.counts) ? json.counts : null;
    return {
      status: res.status,
      error: typeof json.error === "string" ? json.error : "",
      counts,
      asOf: Number.isFinite(json.asOf) ? json.asOf : null,
      cacheControl: res.headers.get("cache-control") || "",
      vercelCache: res.headers.get("x-vercel-cache") || "",
    };
  };

  const g1 = await req("GET", "/api/participation");
  baselineCounts = g1.counts;
  const dbOk = g1.status === 200 && g1.counts !== null && !g1.error;
  record("preview_db_get", dbOk ? "PASS" : "FAIL", "status=" + g1.status);
  if (!dbOk) {
    record("post_tests", "STOP", "preview_db_not_confirmed");
    return report();
  }

  const g1b = await req("GET", "/api/participation");
  const cdnUsed = /HIT|STALE|MISS/.test(g1.vercelCache + " " + g1b.vercelCache);
  const sMaxAgeVisible = /s-maxage=30/.test(g1.cacheControl);
  record(
    "get_cache_control",
    cdnUsed || sMaxAgeVisible ? "PASS" : "FAIL",
    "cacheControl=" + g1.cacheControl + " x-vercel-cache=" + (g1.vercelCache || "none") + "/" + (g1b.vercelCache || "none") + " note=Vercel_strips_s-maxage_to_browser",
  );

  const before = {
    jp: n(g1.counts, "JP"),
    us: n(g1.counts, "US"),
    gb: n(g1.counts, "GB"),
    de: n(g1.counts, "DE"),
    total: Object.values(g1.counts).reduce((sum, v) => sum + (Number.isFinite(v) ? v : 0), 0),
    countries: Object.keys(g1.counts).length,
  };
  record(
    "live_baseline",
    "PASS",
    "jp=" + before.jp + " us=" + before.us + " gb=" + before.gb + " total=" + before.total + " countries=" + before.countries,
  );

  const id = uuid();
  const post = await req("POST", "/api/participation", { country: "JP", id });
  record(
    "post_immediate_jp",
    post.status === 200 && n(post.counts, "JP") === before.jp + 1 ? "PASS" : "FAIL",
    "before=" + before.jp + " after=" + n(post.counts, "JP") + " status=" + post.status,
  );
  record("post_no_store", /no-store/.test(post.cacheControl) ? "PASS" : "FAIL", post.cacheControl);

  const replay = await req("POST", "/api/participation", { country: "JP", id });
  record(
    "same_receipt_replay",
    replay.status === 200 && n(replay.counts, "JP") === n(post.counts, "JP") ? "PASS" : "FAIL",
    "jp=" + n(replay.counts, "JP"),
  );

  const conflict = await req("POST", "/api/participation", { country: "US", id });
  record("same_receipt_other_country", conflict.status === 409 ? "PASS" : "FAIL", "status=" + conflict.status);

  const dupId = uuid();
  const [a, b] = await Promise.all([
    req("POST", "/api/participation", { country: "DE", id: dupId }),
    req("POST", "/api/participation", { country: "DE", id: dupId }),
  ]);
  const deStatuses = [a.status, b.status].sort().join(",");
  const deNs = [n(a.counts, "DE"), n(b.counts, "DE")];
  record(
    "same_receipt_concurrent",
    a.status === 200 && b.status === 200 && deNs[0] === deNs[1] ? "PASS" : "FAIL",
    "status=" + deStatuses + " de=" + deNs.join("/"),
  );

  record("invalid_uuid", (await req("POST", "/api/participation", { country: "JP", id: "not-a-uuid" })).status === 400 ? "PASS" : "FAIL");
  record("invalid_country", (await req("POST", "/api/participation", { country: "ZZ", id: uuid() })).status === 400 ? "PASS" : "FAIL");

  const usBefore = n((await req("POST", "/api/participation", { country: "JP", id: uuid() })).counts, "US");
  const concurrent = await Promise.all(
    Array.from({ length: 4 }, () => req("POST", "/api/participation", { country: "US", id: uuid() })),
  );
  const usPosts = concurrent.map((r) => n(r.counts, "US"));
  const usMax = Math.max(...usPosts, 0);
  record(
    "concurrent_us_http",
    concurrent.every((r) => r.status === 200) ? "PASS" : "FAIL",
    concurrent.map((r) => r.status).join(","),
  );
  record(
    "concurrent_us_totals_delta",
    concurrent.every((r) => r.status === 200) && usMax === usBefore + 4 ? "PASS" : "FAIL",
    "usBefore=" + usBefore + " usMaxFromPost=" + usMax,
  );

  const staleGet = await req("GET", "/api/participation");
  const staleOlder = staleGet.asOf != null && post.asOf != null && staleGet.asOf < post.asOf;
  const staleMissingJp = n(staleGet.counts, "JP") < n(post.counts, "JP");
  record(
    "stale_get_may_lag_post",
    staleGet.status === 200 ? "PASS" : "FAIL",
    "vercelCache=" + (staleGet.vercelCache || "none") + " getJp=" + n(staleGet.counts, "JP") + " postJp=" + n(post.counts, "JP") + " postAsOf=" + post.asOf + " getAsOf=" + staleGet.asOf,
  );
  const mapState = (document.getElementById("map-state") || {}).textContent || "";
  const listed = (document.getElementById("entries") || {}).textContent || "";
  const shown = Number(String(listed).replace(/[^\d]/g, ""));
  record(
    "post_ui_holds_after_stale_get",
    /LIVE/i.test(mapState) && Number.isFinite(shown) && shown >= 1 ? "PASS" : "UNKNOWN",
    "mapState=" + mapState + " entriesText=" + listed + " staleOlder=" + staleOlder + " staleMissingJp=" + staleMissingJp,
  );

  record("cdn_wait_start", "PASS", "waiting_32s");
  await new Promise((r) => setTimeout(r, 32000));
  const freshGet = await req("GET", "/api/participation");
  record(
    "cdn_converged_after_30s",
    freshGet.status === 200 && n(freshGet.counts, "JP") >= n(post.counts, "JP") && n(freshGet.counts, "US") >= usMax ? "PASS" : "FAIL",
    "vercelCache=" + (freshGet.vercelCache || "none") + " jp=" + n(freshGet.counts, "JP") + " us=" + n(freshGet.counts, "US"),
  );

  const geo = await req("GET", "/api/geo", undefined, "no-store");
  record(
    "geo_no_store",
    geo.status === 200 && /no-store/i.test(geo.cacheControl) ? "PASS" : "FAIL",
    "status=" + geo.status + " cache-control=" + (geo.cacheControl || "MISSING"),
  );

  let limited = false;
  let limitedStatus = 0;
  for (let i = 0; i < 16; i++) {
    const r = await req("POST", "/api/participation", { country: "GB", id: uuid() });
    if (r.status === 429) {
      limited = true;
      limitedStatus = 429;
      break;
    }
  }
  record("rate_limit_429", limited ? "PASS" : "FAIL", "status=" + limitedStatus);
  record("rate_limit_shared_across_instances", "UNKNOWN", "single_browser_cannot_prove_multi_instance_map_rate");

  return report();
})();
