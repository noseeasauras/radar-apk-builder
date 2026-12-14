# Accurate Weather OTA trigger

Publish run: 8 (Dec 12 2026)
Source branch: native-app
Source commit: 534e039752355fb2a3022f61b741b35b3b4e2edf
Purpose: publish the Dec 12 Accurate Weather 10-day blend fixes (half-day lows, chance and rain totals, plus independent day and night summaries).

OTA run: trigger after fixing Cloudflare token parsing. The builder must read the credential from the explicit `- Token:` line, not the explanatory comment containing the `cfat_` prefix. The failure-log step now runs after Cloudflare deploy so future deploy failures are captured privately.

Publish run (Dec 12 2026 late): native app Day and Night numbers now average only NWS, NBM and RRFS (atmos.ts). Source branch: native-app, commit 6db543713e9c00d17740a2665271c37dc65cb515.
- Dec 12 2026: measurable-only precipitation wording, intensity by amount, richer dry days

Dec 14 2026: shared navy palette OTA (native-app).
2026-12-14 17:34:19
2026-12-14 17:40:35
2026-12-14 21:34:59
2026-12-14 21:42:48
2026-12-14 21:49:31
