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

`page_location` keeps UTM / gclid only.

GA4 Admin: turn **off Form interactions** in Enhanced measurement (the challenge form contains a business URL field). Keep page views, outbound clicks, and file downloads unless a later audit says otherwise.

`download_click` is the ABIS Starter CTA, not the share-image PNG download.

`challenge_complete` fires only after a successful world-map POST.
