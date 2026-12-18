# Database

Optional PostgreSQL for the world participation map.

Use a database dedicated to Try ABIS. Do not reuse other ABIS production databases.

## Schema

See `sql/schema.sql`.

- `map_entries(receipt PRIMARY KEY, country)`
- `map_totals(country PRIMARY KEY, n)`

Inserts run in a transaction. A repeated receipt is idempotent. The same receipt with a different country returns HTTP 409.

## Local / hosting

Set `DATABASE_URL` in the host environment only. Never commit it.

If `DATABASE_URL` is empty:

- the landing page still renders
- `GET /api/participation` returns empty counts
- `POST /api/participation` returns 503

Schema is created on first successful connection.
