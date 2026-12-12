# Accurate Weather OTA trigger

Fires .github/workflows/update-private-accurateweather-ota.yml on push to this file.

- Source: noseeasauras/blendedforecast branch native-app (HEAD 534e039, Dec 12 2026).
- Publishing: the two Dec 12 commits (2845299 half-day blend over its own hours,
  534e039 app-written day and night summaries) never published because the private
  repo's Actions are blocked. This run publishes them from the public builder.
- Trigger: Jonathan's request, Dec 12 2026.
