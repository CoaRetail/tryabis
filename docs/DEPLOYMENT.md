# Deployment

GitHub repository: `CoaRetail/tryabis`
Vercel project name: `tryabis`
Production domain: `https://tryabis.coaretail.com`
Production branch: `main`

## Build

- Framework: Next.js
- Install: `npm ci`
- Build: `npm run build`
- Root directory: `./`

## Environment variables

Production:

- `SITE_URL=https://tryabis.coaretail.com`
- `CHALLENGE_ENABLED=false` until HD-RES-207 Demo Terms are live on abis.coaretail.com
- `CHALLENGE_BUSINESS_URL=` until then; then `https://reference-business.abis.coaretail.com/`
- `PUBLIC_INDEXING=true`
- `DATABASE_URL` production-only connection string
- `NEXT_PUBLIC_GA_MEASUREMENT_ID` production-only (`G-…`). Omit on Preview.

Preview:

- `CHALLENGE_ENABLED=true` only after Human Preview env approval (see `docs/RESERVE-PUBLIC-PREVIEW.md`)
- `CHALLENGE_BUSINESS_URL` from env (do not hardcode). Preview and Production-intended origin: `https://reference-business.abis.coaretail.com/`. InstaWP hosts are blocked.
- `PUBLIC_INDEXING=false`
- `DATABASE_URL` preview-only connection string (optional)

Production challenge remains off until a separate Human enablement.

Preview hosts (`*.vercel.app`) stay `noindex` even if `PUBLIC_INDEXING=true`.

## DNS

Do not copy CNAME values from this document. Use the records Vercel shows for this project after the domain is added. Do not change records for other `coaretail.com` hosts.

## States

- SITE_DEPLOYED: site is on the production domain
- CHALLENGE_ENABLED: live booking challenge (separate approval)
- PUBLIC_INDEXING_ENABLED: search indexing (separate approval)
