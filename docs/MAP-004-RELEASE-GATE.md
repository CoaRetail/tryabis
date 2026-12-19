# TRYABIS-MAP-004 release gate

PR #2 · `feat/global-challenge-map` · no merge to `main` in this document.

## History (do not drop)

| When | Result |
| --- | --- |
| MAP-002 first console run | 13 PASS / 1 FAIL (`get_cache_control` on browser `public`) |
| Independent review | FAIL was invalid: Vercel strips `s-maxage` from the browser |
| MAP-003 visual 16:46 JST | LIVE, 8 reports, 3 regions (US 4, GB 3, JP 1) |
| MAP-003 remaining | Concurrent SQL delta UNKNOWN; CDN 30s wait UNKNOWN; shared rate limit UNKNOWN |
| MAP-004 Human retest | **18 tests: 17 PASS, 0 FAIL, 1 UNKNOWN** |

The remaining UNKNOWN is treated as `rate_limit_shared_across_instances` unless Human names another test.

Prior `DATABASE_INTEGRITY` UNKNOWN (API-only, no SQL session) is superseded for Preview by the 17:04 JST Neon read, but the UNKNOWN history stays in the table below.

## Remaining items

| Item | Result | Notes |
| --- | --- | --- |
| `map_entries` vs `map_totals` SQL | PASS (Preview 17:04 JST) | Was UNKNOWN until Neon SQL Editor read-only audit. |
| Shared `map_rate` across instances | UNKNOWN | Free/Preview: one browser, one client. 429 is not multi-instance evidence. |
| DB fail-closed 503 | PASS isolated / UNKNOWN on Preview | Local `DATABASE_URL` unset: GET/POST 503. Preview live disconnect not injected. |
| UI rollback vs stale GET | PASS (display) | After GET HIT with empty body, UI stayed LIVE at 8, not 0. |
| JA | PASS | 30-second copy + MAP-005 screenshots. |
| EN | PASS (screenshots) | Hero/map/CTA. EN footer 30s copy unconfirmed (history: UNKNOWN). |
| Mobile | PASS (375×667 screenshots) | Physical device and overflow unconfirmed (history: UNKNOWN). |
| Preview vs Production | PASS (config + GET) | Preview Neon 27 rows. Production GET still `{"counts":{}}`. Do not copy Preview data. |
| Production GET unchanged | PASS | Read-only 2026-12-18: empty counts, `no-store`. |

## Release preparation (do not apply yet)

1. Neon **production** branch, pooled connection string. Never reuse the Preview string.
2. Vercel Production `DATABASE_URL` only (Secret). Leave Preview env pointing at the Preview Neon branch.
3. First Production connect runs `CREATE TABLE IF NOT EXISTS` from `sql/schema.sql`.
4. Confirm Production GET `{ counts: {} }` (0 reports, 0 countries) before announcing LIVE.
5. Do not dump/restore Preview `map_entries` / `map_totals`.
6. After merge+deploy: GET `/api/participation`, `/ja`, `/en`, OGP, `CHALLENGE_ENABLED=false`. No Production POST in the audit.
7. Rollback: Vercel Production deploy rollback to previous successful deployment; unset or restore Production `DATABASE_URL` only if that deploy must not talk to Postgres. Do not point Production at Preview.
8. Watch Neon free-tier storage/compute in the Neon console (Try ABIS project). No paid plan.

## MAP-005

JA/EN hero, mobile map, CTA, LIVE, beacons, ranking, 27/4 matching Neon: PASS within screenshots.  
Still UNKNOWN and awaiting explicit Human risk acceptance: `SHARED_RATE_LIMIT`, `PREVIEW_DB_FAILURE_503`.

## Go-live sequence (do not run until Human approval)

1. Human accepts residual UNKNOWN and approves release.
2. Confirm Neon production branch is empty (0 `map_entries`, 0 `map_totals`).
3. Set Vercel Production `DATABASE_URL` to that branch only (Secret).
4. Confirm Preview still uses the Preview branch (27 test rows stay there).
5. Merge PR #2 to `main`.
6. Confirm Vercel Production deploy of that SHA.
7. Check JA/EN on `https://tryabis.coaretail.com`.
8. Confirm map LIVE with 0 reports and 0 regions.
9. Watch Neon usage and reject anomalous POSTs; no Production POST during the audit.

Do not restore Preview’s 27 rows into Production.

## Residual risk if UNKNOWN is accepted

A single Vercel region/instance can rate-limit one hashed IP. Another instance without a shared `map_rate` row yet could accept extra POSTs until both hit Postgres. Burst abuse is bounded by origin checks, UUID rules, and 256-byte bodies. Not a booking/payment path.
