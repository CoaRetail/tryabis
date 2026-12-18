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

If `DATABASE_URL` is empty or the query fails:

- `GET /api/participation` returns HTTP 503
- `POST /api/participation` returns HTTP 503
- the landing page still renders
- the map shows OFFLINE, not a fake zero total
