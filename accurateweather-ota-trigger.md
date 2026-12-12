# Accurate Weather OTA trigger

Publish run: 8 (Dec 12 2026)
Source branch: native-app
Source commit: 534e039752355fb2a3022f61b741b35b3b4e2edf
Purpose: publish the Dec 12 Accurate Weather 10-day blend fixes (half-day lows, chance and rain totals, plus independent day and night summaries).

OTA run: trigger after fixing Cloudflare token parsing. The builder must read the credential from the explicit `- Token:` line, not the explanatory comment containing the `cfat_` prefix. The failure-log step now runs after Cloudflare deploy so future deploy failures are captured privately.
