# Reserve public preview (temporary demo origin)

Human Authority: TRYABIS-RESERVE-DEMO-003 (+ origin migration addendum).

The booking prompt URL, the “visit test site” link, and JA/EN prompt bodies all read the same server-injected value from `CHALLENGE_BUSINESS_URL` (`site-config.challengeBusinessUrl`). Do not hardcode a business URL in HTML or JS.

Current temporary origin (exact InstaWP exception only):

`https://abis-reserve-e2e-rc21-20261209.instawp.site/`

Other InstaWP hosts remain blocked. `.local` remains blocked.

## Planned production values (do not enable in this change)

Authority TRYABIS-RESERVE-PRODUCTION-002: LP copy and consumer prompt are production-demo ready. Production remains `CHALLENGE_ENABLED=false` until a separate Human publication approval covering demo safety, execution authorization, evidence isolation, and closed payment paths.

Intended values after that approval:

- `CHALLENGE_ENABLED=true`
- `CHALLENGE_BUSINESS_URL=https://reference-business.abis.coaretail.com/`

That host is not InstaWP, so no InstaWP allowlist change is required. Do not treat public participant bookings as official development evidence. Do not claim four-agent proof on the same Starter version until development-lead evidence is confirmed.

## URL switch procedure

1. In Vercel → Project `tryabis` → Settings → Environment Variables.
2. Set Preview (not Production) values:
   - `CHALLENGE_ENABLED=true`
   - `CHALLENGE_BUSINESS_URL=https://abis-reserve-e2e-rc21-20261209.instawp.site/`
3. Redeploy the Preview deployment. Do not merge to `main` until Human Preview review.
4. Later switch: update `CHALLENGE_BUSINESS_URL` only, then redeploy. If the new host is InstaWP, add a new Human-authorized exact-match exception in `src/config.ts` first. Do not allow all InstaWP sites.
5. Production stays `CHALLENGE_ENABLED=false` until Human confirms evidence isolation and execution authorization.

## Isolation

This LP must not write to the demo WordPress site, plugins, booking data, or official Reserve Adapter evidence. This repository does not POST bookings. Do not treat public participant bookings as official development evidence.
