# Database

Optional PostgreSQL for the world participation map.

Use a database dedicated to Try ABIS. Do not reuse other ABIS production databases.

## Schema

See `sql/schema.sql`.

- `map_entries(receipt PRIMARY KEY, country)`
- `map_totals(country PRIMARY KEY, n)`
- `map_rate(bucket PRIMARY KEY, n, window_start)` — hashed request buckets only, short TTL. Raw IP is not stored.

Inserts run in a transaction. A new receipt increments `map_totals.n` by 1 in the same transaction. A repeated receipt is idempotent. The same receipt with a different country returns HTTP 409.

## Hosting (¥0 additional)

First choice: Neon free tier, one project named `tryabis`.

1. Create a Neon account and a **free** project. Do not enable paid compute.
2. Use the default branch connection string as **Production** `DATABASE_URL`.
3. Create a second Neon branch named `preview` and use that connection string as **Preview** `DATABASE_URL`.
4. In Vercel project `tryabis`, set:
   - Production: `DATABASE_URL` (production branch only)
   - Preview: `DATABASE_URL` (preview branch only)
5. Do not store `DATABASE_URL` in GitHub.

If a Try ABIS Neon project already exists, reuse it. Do not create a second paid project.

Schema is created on first successful connection (`CREATE TABLE IF NOT EXISTS`). Do not truncate or reset production tables.

## Runtime

If `DATABASE_URL` is empty:

- `GET /api/participation` returns HTTP 503
- `POST /api/participation` returns HTTP 503 after local in-memory rate limiting
- the landing page still renders
- the map shows OFFLINE, not a fake zero total

If `DATABASE_URL` is set and PostgreSQL fails:

- `GET` and `POST` return HTTP 503
- shared `map_rate` is used only after `ensureSchema()` succeeds
- there is no in-memory rate-limit fallback (Preview/Production)

Local without `DATABASE_URL` is the only case that uses process memory for rate limiting. That path is not equivalent to production.

GET totals send `Cache-Control: public, s-maxage=30, stale-while-revalidate=30`. Vercel CDN strips `s-maxage` and `stale-while-revalidate` before the browser (see Vercel caching docs). Judge CDN behavior with `x-vercel-cache` (`HIT` / `STALE` / `MISS`), not with `s-maxage` in DevTools.

## Rate-limit identity

On Vercel, `x-forwarded-for` is overwritten by the platform to block client spoofing. This app hashes, in order: `x-vercel-forwarded-for`, `x-real-ip`, then `x-forwarded-for`. Raw IPs are not stored.
