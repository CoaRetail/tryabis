(async () => {
  const ALLOWED_HOST = "tryabis-git-feat-global-challenge-map-cme-asia.vercel.app";
  const PRODUCTION_HOSTS = ["tryabis.coaretail.com", "www.tryabis.coaretail.com"];
  const rows = [];
  const report = () => {
    const payload = {
      authority: "TRYABIS-MAP-002",
      host: location.host,
      stopped: rows.some((r) => r.result === "STOP"),
      tests: rows,
    };
    console.log("TRYABIS-MAP-002 RESULTS");
    console.log(JSON.stringify(payload, null, 2));
    return payload;
  };
  const record = (name, result, detail) => {
    const row = { name, result, detail: detail == null ? "" : String(detail) };
    rows.push(row);
    console.log(result, name, row.detail);
  };

  if (PRODUCTION_HOSTS.includes(location.host) || /(?:^|\.)coaretail\.com$/i.test(location.host)) {
    record("host_guard", "STOP", "production_or_coaretail_domain");
    return report();
  }
  if (location.host !== ALLOWED_HOST) {
    record("host_guard", "STOP", "not_allowed_preview_host");
    return report();
  }
  if (location.protocol !== "https:") {
    record("host_guard", "STOP", "https_required");
    return report();
  }
  record("host_guard", "PASS", ALLOWED_HOST);

  const origin = "https://" + ALLOWED_HOST;
  const uuid = () => crypto.randomUUID();
  const req = async (method, path, body) => {
    const headers = { Accept: "application/json" };
    if (body) headers["Content-Type"] = "application/json";
    const res = await fetch(origin + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      credentials: "include",
      cache: "no-store",
      mode: "same-origin",
    });
    let json = {};
    try {
      json = await res.json();
    } catch {
      json = {};
    }
    const counts =
      json && typeof json.counts === "object" && json.counts && !Array.isArray(json.counts)
        ? json.counts
        : null;
    return {
      status: res.status,
      error: typeof json.error === "string" ? json.error : "",
      counts,
      asOf: Number.isFinite(json.asOf) ? json.asOf : null,
      country: Object.prototype.hasOwnProperty.call(json, "country") ? json.country : undefined,
      cacheControl: res.headers.get("cache-control") || "",
      vercelCache: res.headers.get("x-vercel-cache") || "",
    };
  };

  const g1 = await req("GET", "/api/participation");
  const dbOk = g1.status === 200 && g1.counts !== null && !g1.error;
  record("preview_db_get", dbOk ? "PASS" : "FAIL", "status=" + g1.status + " error=" + (g1.error || "none"));
  if (!dbOk) {
    record("post_tests", "STOP", "preview_db_not_confirmed");
    return report();
  }
  record("get_cache_control", /s-maxage=30/.test(g1.cacheControl) ? "PASS" : "FAIL", g1.cacheControl);
  const g1b = await req("GET", "/api/participation");
  record(
    "cdn_headers_observed",
    "PASS",
    "first=" + (g1.vercelCache || "none") + " second=" + (g1b.vercelCache || "none"),
  );

  const id = uuid();
  const post = await req("POST", "/api/participation", { country: "JP", id });
  const jp = post.counts && post.counts.JP;
  record("first_insert_jp", post.status === 200 && jp >= 1 ? "PASS" : "FAIL", "status=" + post.status + " jp=" + jp);
  record("post_no_store", /no-store/.test(post.cacheControl) ? "PASS" : "FAIL", post.cacheControl);

  const replay = await req("POST", "/api/participation", { country: "JP", id });
  record(
    "same_receipt_replay",
    replay.status === 200 && replay.counts && replay.counts.JP === jp ? "PASS" : "FAIL",
    "status=" + replay.status + " jp=" + (replay.counts && replay.counts.JP),
  );

  const conflict = await req("POST", "/api/participation", { country: "US", id });
  record("same_receipt_other_country", conflict.status === 409 ? "PASS" : "FAIL", "status=" + conflict.status);

  const badId = await req("POST", "/api/participation", { country: "JP", id: "not-a-uuid" });
  record("invalid_uuid", badId.status === 400 ? "PASS" : "FAIL", "status=" + badId.status);

  const badCountry = await req("POST", "/api/participation", { country: "ZZ", id: uuid() });
  record("invalid_country", badCountry.status === 400 ? "PASS" : "FAIL", "status=" + badCountry.status);

  const concurrent = await Promise.all(
    Array.from({ length: 4 }, () => req("POST", "/api/participation", { country: "US", id: uuid() })),
  );
  record(
    "concurrent_us_inserts",
    concurrent.every((r) => r.status === 200) ? "PASS" : "FAIL",
    concurrent.map((r) => r.status).join(","),
  );

  const after = await req("GET", "/api/participation");
  record(
    "get_after_post",
    after.status === 200 && after.counts !== null ? "PASS" : "FAIL",
    "status=" + after.status + " vercelCache=" + (after.vercelCache || "none") + " getJp=" + (after.counts && after.counts.JP) + " postJp=" + jp,
  );

  const geo = await req("GET", "/api/geo");
  record(
    "geo_no_store",
    geo.status === 200 && /no-store/.test(geo.cacheControl) ? "PASS" : "FAIL",
    "status=" + geo.status,
  );

  let limited = false;
  for (let i = 0; i < 16; i++) {
    const r = await req("POST", "/api/participation", { country: "GB", id: uuid() });
    if (r.status === 429) {
      limited = true;
      break;
    }
  }
  record("rate_limit_429", limited ? "PASS" : "FAIL", limited ? "429" : "no_429_in_16");

  return report();
})();
