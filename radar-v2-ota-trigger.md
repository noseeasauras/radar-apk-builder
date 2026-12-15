# Radar V2 OTA trigger

**Dec 12 2026 (night) - MRMS multi-domain: Puerto Rico and Hawaii.** The MRMS feed is no longer CONUS-only: the app now serves the CARIB grid (Puerto Rico, USVI) and the HAWAII grid alongside CONUS, using the same domain-aware pipeline in the automatic data selector. Zoomed out over San Juan or Honolulu the map now draws MRMS mosaics instead of falling back to the site radar; up close (under 40 miles) the sharper site radar still wins, same rule as CONUS. Hawaii's grid runs at 0.005 degrees, twice the resolution of CONUS. Winter precipitation typing stays CONUS-only (the HRRR type map has no island coverage), so rain keeps the selected palette in the islands. Alaska and Guam are unchanged: site radar within 250 miles, honest empty map beyond. All 28 staged tests pass. Commit aee17d9.

**Dec 13 2026 (4:50 PM ET) - fallback publish of maplibre-v2 commit 183b094** (Jonathan chose the GitHub fallback after Cloudflare did not publish it). Fixes the Mesoscale panel typecheck error from 8ab255a, so the 3:45 PM changes ship. No native files changed.

Dec 13 2026 (4:58 PM ET): first fallback run stopped at Install dependencies (ERESOLVE peer conflict on the runner). Workflow now installs with --legacy-peer-deps, the same flag the Cloudflare build uses; re-running for 183b094.

Dec 13 2026 (5:05 PM ET): publishing maplibre-v2 with county and state lines restored to 3.3 and 3.8 (Jonathan found the thicker lines too much).

Dec 15 2026 (~3:50 AM ET): emergency fallback publish of maplibre-v2 (head 3a135514). Cloudflare Workers Builds has not published since the Dec 14 3:40 PM ET manifest (last good build 0399cc69); every push after that went out but nothing deployed, and the stale TV Doppler test imports that broke builds from c062b030 on were fixed in c6666d2f (full local suite green: level3Data 9/9 with the real KATX fixture, radar-raster/Smoothing/TvDoppler/Loop/mrmsOverview 37/37, radar-mode + settings 19/19). This run publishes the whole queued batch (Raw data rename, 70-mile search radius, Lanczos smoothing) or saves its failing log to the private repo for diagnosis.

Dec 15 2026 (~4:20 AM ET): republish trigger. The typecheck blocker (missing paren in nativeSettings.ts, a5cbde1a) is now fixed at maplibre-v2 head 7f3ab94b (also: hybrid TV Doppler default smoothing, TV Seafoam table, 226 tests green per that round). Previous trigger from ~3:52 AM ET produced no run, no log, no publish; if Actions runs are not firing on this repo, Jonathan needs to run this workflow manually from the Actions page.
