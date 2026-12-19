# TRYABIS-MAP-003 Human evidence

Do not copy Preview rows into Production. Before public launch, Production map DB must be 0 entries.

## Visual snapshot — 2026-12-18 16:46 JST

Source: Human Preview of GLOBAL CHALLENGE MAP  
Host: `tryabis-git-feat-global-challenge-map-cme-asia.vercel.app`

| Observation | Value | Result |
| --- | --- | --- |
| Map state | LIVE | PASS |
| Participation reports | 8 | PASS (Preview only) |
| Countries / regions | 3 | PASS |
| US | 4 | PASS |
| GB | 3 | PASS |
| JP | 1 | PASS |
| Country beacons | normal | PASS |
| Tooltips | normal | PASS |
| Ranking | normal | PASS |
| JA 30-second copy | visually confirmed | PASS |

Totals 8 = 4 + 3 + 1. These are Preview test reports, not unique users and not booking successes.

Retests must read the live GET at start and assert deltas from that baseline. Do not hard-code 8 / 4 / 3 / 1.

Display remaining at 8 LIVE after earlier POST+GET HIT (empty body) is evidence the visible map did not roll back to zero. A dedicated UI rollback check still belongs in the console script (`post_ui_holds_after_stale_get`).

## Production

Production `DATABASE_URL` was Preview-only at setup. Production GET must stay empty until a dedicated Production DB is attached at 0 rows. Preview data is not a seed.

## Rate limit

Single-browser HTTP 429 is not a PASS for cross-instance shared `map_rate`.

## MAP-004 Human retest

TOTAL 18 · PASS 17 · FAIL 0 · UNKNOWN 1

Do not treat the 16:46 snapshot (8 / US4 / GB3 / JP1) as a hardcoded baseline for later runs.

## MAP-004 Neon SQL (read-only) — 2026-12-18 17:04–17:05 JST

Project: Try ABIS · branch: `preview` · database: `neondb`  
Tool: Neon SQL Editor, read-only.

| Check | Value | Result |
| --- | --- | --- |
| entry_count | 27 | — |
| total_count | 27 | — |
| unique_receipts | 27 | — |
| DE entries / totals | 1 / 1 | PASS |
| GB | 15 / 15 | PASS |
| JP | 3 / 3 | PASS |
| US | 8 / 8 | PASS |
| TOTAL_COUNT_INTEGRITY | 27 = 27 | PASS |
| COUNTRY_COUNT_INTEGRITY | all countries match | PASS |
| RECEIPT_UNIQUENESS | 27 unique | PASS |
| DATABASE_INTEGRITY | Preview | PASS |

These 27 Preview rows must not be copied to Production.

Still UNKNOWN: shared `map_rate` across instances; Preview live DB outage 503; EN; mobile.

## MAP-005 Human visual — 2026-12-18 17:12–17:13 JST

Device: Chrome DevTools / iPhone SE · 375 × 667  
HEAD expected: `451fbc5`

| Check | Result | Scope |
| --- | --- | --- |
| JA_HERO | PASS | Screenshot |
| EN_HERO | PASS | Screenshot |
| JA_MOBILE_MAP | PASS | Screenshot |
| EN_MOBILE_MAP | PASS | Screenshot |
| JA_CTA_DISPLAY | PASS | Screenshot |
| EN_CTA_DISPLAY | PASS | Screenshot |
| LIVE_DISPLAY | PASS | Screenshot |
| COUNTRY_ILLUMINATION | PASS | Screenshot |
| VISIBLE_RANKING_DISPLAY | PASS | Screenshot |
| JA_EN_COUNT_CONSISTENCY | PASS | Screenshot · 27 reports / 4 regions, matches Neon |

Not confirmed (do not treat as PASS): EN 30-second footer copy; map-tail CTA on full scroll; page-wide horizontal overflow; physical device interaction.

English tooltip truncation: minor UI limit, not a release blocker.
