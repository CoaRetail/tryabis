# GA4 (Try ABIS)

LP HTML is served by `app/[lang]/route.ts`, not a React page tree. `@next/third-parties/google` therefore cannot attach to JA/EN. Measurement is injected via `public/tryabis-ga.js`.

## Runtime rules

- Load gtag only when `VERCEL_ENV=production` and `NEXT_PUBLIC_GA_MEASUREMENT_ID` matches `G-…`
- Load gtag only after the visitor agrees (`localStorage tryabis_ga_consent=granted`)
- Decline stores `denied` and never loads gtag
- Preview must not set the production measurement ID

There is no Content-Security-Policy header today. Do not add a CSP that blocks `www.googletagmanager.com` / `www.google-analytics.com` without updating this doc.

## Events

Allowed names: `ai_agent_click`, `demo_start`, `challenge_start`, `challenge_complete`, `challenge_share`, `download_click`, `illustration_demo_open`.

Allowed params: `agent_name`, `language`, `cta_location`, `demo_type`.

Never send site URL, prompts, booking fields, emails, or map receipt IDs.

Events before consent are dropped. Decline or withdraw unloads gtag and clears `_ga` cookies.

`send_page_view` is false. After consent, one explicit `page_view` is sent with sanitized `page_location` / `page_referrer`. Custom events include the same location fields.

GA location query is **default deny**. Only keys in `src/ga-utm-allowlist.json` may appear, and only when the value is an exact member of that key's allowlist (one decode; double-encoded values are dropped). `gclid`, `gbraid`, `wbraid`, `utm_term`, and unknown query keys are never sent. `utm_content` and `utm_id` are sent only for exact allowlisted values. Fragments and userinfo are stripped. This filter applies only to GA4 `page_location` / `page_referrer`; the browser URL and on-page links are unchanged. Language toggle keeps `location.search`.

`challenge_complete` fires once per map ticket, and only after a successful POST whose body passes `snapshot()`. HTTP 503 does not emit the event.

Local isolation only: `HD_ISOLATED_MAP_MOCK=ok|fail` may stub `/api/participation` **when `VERCEL` and `VERCEL_URL` are unset**. Never set this on Vercel. Preview and Production always set those variables.

Do not patch `fetch`, `sendBeacon`, `XMLHttpRequest`, or `dataLayer.push`. Enhanced-measurement auto events may still attach the browser URL; keep Form interactions off.

Cookies use `cookie_domain: 'none'` (host-only; no Domain attribute; [GA4 config](https://developers.google.com/analytics/devguides/collection/ga4/reference/config)). HTTPS adds `Secure` on `cookie_flags`. Withdraw expires `_ga*` with `path=/` on this host only — not `.coaretail.com`. Do not set GTM destination `cookie_domain` to `auto`.

GA4 Admin: Form interactions **off**. Data redaction is a **denylist of parameter names**, not an allowlist, so it cannot replace the client filter. Optional defense: Admin → Data streams → Redact data → URL query parameters, add names you already know (do not list UTM/gclid). Email redaction may stay on.

`download_click` is the ABIS Starter CTA, not the share-image PNG download.

`challenge_complete` fires only after a successful world-map POST.
