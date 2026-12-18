# Reserve public preview (temporary demo origin)

Human Authority: TRYABIS-RESERVE-DEMO-003 (+ origin migration addendum).

The booking prompt URL, the “visit test site” link, and JA/EN prompt bodies all read the same server-injected value from `CHALLENGE_BUSINESS_URL` (`site-config.challengeBusinessUrl`). Do not hardcode a business URL in HTML or JS.

Current temporary origin (exact InstaWP exception only):

`https://abis-reserve-e2e-rc21-20261209.instawp.site/`

Other InstaWP hosts remain blocked. `.local` remains blocked.

## Planned migration (do not execute now)

After Starter ZIP completion and a separate Human Authority:

- Target: `https://reference-business.abis.coaretail.com/`
- Method: change `CHALLENGE_BUSINESS_URL` on Vercel and redeploy
- No new WordPress, hosting, or domain
- Do not install Starter or edit Reference Business until that Authority
- That host is not InstaWP, so no allowlist code change is required for the switch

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
