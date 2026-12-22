# Reserve public preview (demo origin)

Human Authority: TRYABIS-RESERVE-PRODUCTION-002A.

The booking prompt URL, the “visit demo business” link, clipboard copy, and JA/EN prompt bodies all read the same server-injected value from `CHALLENGE_BUSINESS_URL` (`site-config.challengeBusinessUrl`). Do not hardcode a business URL in HTML or JS.

Public demo origin:

`https://reference-business.abis.coaretail.com/`

InstaWP hosts (including former RC21) and `.local` are blocked. Do not re-enable them as a public Challenge URL.

## Production values (do not enable in this change)

Authority TRYABIS-RESERVE-PRODUCTION-002 / 002A: LP copy and consumer prompt are production-demo ready. Production remains `CHALLENGE_ENABLED=false` until a separate Human publication approval covering demo safety, execution authorization, evidence isolation, and closed payment paths.

Intended Production values after that approval:

- `CHALLENGE_ENABLED=true`
- `CHALLENGE_BUSINESS_URL=https://reference-business.abis.coaretail.com/`

Do not treat public participant bookings as official development evidence. Do not claim five-agent booking success.

## Preview URL switch (Human)

If Preview still shows the former RC21 InstaWP host, update environment variables and redeploy:

1. Vercel → Project `tryabis` → Settings → Environment Variables.
2. Preview (not Production):
   - `CHALLENGE_ENABLED=true`
   - `CHALLENGE_BUSINESS_URL=https://reference-business.abis.coaretail.com/`
3. Remove or overwrite any Preview value still set to `https://abis-reserve-e2e-rc21-20261209.instawp.site/`.
4. Redeploy the Preview deployment for this branch. Do not merge to `main` until Human publication approval.
5. Production stays `CHALLENGE_ENABLED=false` until HD-RES-207: JA/EN Demo Terms are published with full legal body (HTTP 200 is not enough) and Human confirmation of evidence isolation and execution authorization.

## Isolation

This LP must not write to the demo WordPress site, plugins, booking data, or official Reserve Adapter evidence. This repository does not POST bookings. Do not treat public participant bookings as official development evidence.
