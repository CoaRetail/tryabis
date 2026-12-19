# Architecture

Try ABIS is a Next.js App Router site that serves the v8 campaign HTML from the server so the original layout, CSS, and client scripts remain intact.

## Request flow

- `/` redirects to `/ja` or `/en` from `Accept-Language` (query `lang` still honored).
- `/ja` and `/en` are Node.js route handlers that inject origin, map places, robots, hreflang, JSON-LD, and public config.
- Static files live in `public/` (`site.css`, `site.js`, `world.js`, fonts, images).
- `GET`/`POST /api/participation` store country-level map entries.
- `GET /api/geo` returns a suggested ISO country from `x-vercel-ip-country`. It is `private, no-store` so cached HTML cannot leak another visitor’s country.

## Data stored

Participation rows store only:

- SHA-256 of a client-generated UUID v4 (`receipt`)
- ISO country code

No names, emails, phone numbers, IP addresses, booking details, or AI transcripts are written.

Rate-limit buckets are SHA-256 prefixes with a one-minute window. GET totals may be cached at the CDN for 30 seconds. POST responses are never cached.

## Challenge gate

`CHALLENGE_ENABLED` defaults to false. Booking prompts and business URLs are omitted until that flag is true and `CHALLENGE_BUSINESS_URL` is a public `https` URL. InstaWP hosts are blocked except one Human-authorized exact origin documented in `docs/RESERVE-PUBLIC-PREVIEW.md`. `.local` hosts remain blocked.

## External AI links

Links in `public/site.js` open vendor sites in a new tab. They are not partnership claims.

Muse in v8 pointed at `muse.ai` (unrelated video hosting). The shipped link is `https://cursor.com/` pending a confirmed public Muse chat URL.
