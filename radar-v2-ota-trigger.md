# Radar V2 OTA trigger

**Dec 12 2026 (night) - MRMS multi-domain: Puerto Rico and Hawaii.** The MRMS feed is no longer CONUS-only: the app now serves the CARIB grid (Puerto Rico, USVI) and the HAWAII grid alongside CONUS, using the same domain-aware pipeline in the automatic data selector. Zoomed out over San Juan or Honolulu the map now draws MRMS mosaics instead of falling back to the site radar; up close (under 40 miles) the sharper site radar still wins, same rule as CONUS. Hawaii's grid runs at 0.005 degrees, twice the resolution of CONUS. Winter precipitation typing stays CONUS-only (the HRRR type map has no island coverage), so rain keeps the selected palette in the islands. Alaska and Guam are unchanged: site radar within 250 miles, honest empty map beyond. All 28 staged tests pass. Commit aee17d9.

**Dec 13 2026 (4:50 PM ET) - fallback publish of maplibre-v2 commit 183b094** (Jonathan chose the GitHub fallback after Cloudflare did not publish it). Fixes the Mesoscale panel typecheck error from 8ab255a, so the 3:45 PM changes ship. No native files changed.

Dec 13 2026 (4:58 PM ET): first fallback run stopped at Install dependencies (ERESOLVE peer conflict on the runner). Workflow now installs with --legacy-peer-deps, the same flag the Cloudflare build uses; re-running for 183b094.

Dec 13 2026 (5:05 PM ET): publishing maplibre-v2 with county and state lines restored to 3.3 and 3.8 (Jonathan found the thicker lines too much).
