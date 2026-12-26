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

`send_page_view` is false. After consent, one explicit `page_view` is sent with sanitized `page_location` / `page_referrer` (UTM / gclid / gbraid / wbraid only). Custom events include the same location fields.

Do not patch `fetch`, `sendBeacon`, `XMLHttpRequest`, or `dataLayer.push`. Enhanced-measurement auto events may still attach the browser URL; keep Form interactions off.

Cookies use `cookie_domain = location.hostname` (host-only). Withdraw deletes `_ga*` on this host only — not `.coaretail.com`.

GA4 Admin: Form interactions **off**. Data redaction is a **denylist of parameter names**, not an allowlist, so it cannot replace the client filter. Optional defense: Admin → Data streams → Redact data → URL query parameters, add names you already know (do not list UTM/gclid). Email redaction may stay on.

`download_click` is the ABIS Starter CTA, not the share-image PNG download.

`challenge_complete` fires only after a successful world-map POST.
