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
