# Private JDX Labs APK Builder (radar, My Sports Scores, GameDay Sports, Chat Smartly, Accurate Weather, Harley's PWS)

This repository contains only the build workflow. It does not contain the radar app source code.

## What the workflow does

1. Checks out the selected branch or commit from the private `noseeasauras/radar` repository.
2. Installs dependencies and runs TypeScript, unit-test, and Expo export validation.
3. Generates the Android project and builds the standalone ARM64 release-variant preview APK with the JavaScript bundle embedded.
4. Uploads the APK directly to a prerelease in the private radar repository.

The workflow does not upload source code or APK files to this public repository. Build command output is kept on the temporary runner and is not printed to public Actions logs; the public log reports only step-level success or failure.

## My HD Radar Capacitor preview APK

Use **Build private My HD Radar Capacitor preview APK** (`.github/workflows/build-private-my-hd-radar-capacitor-preview.yml`) for the isolated Capacitor experiment. It checks out `capacitor-preview` from the private `noseeasauras/radar` repo, locks the pinned Capacitor dependencies, runs TypeScript and unit tests, exports the shared website app, creates a Capacitor Android shell, and builds a signed ARM64 debug APK containing the static web app and MapLibre worker. It publishes only a private prerelease asset. Package ID `us.jdxlabs.myhdradar.capacitorpreview` keeps it separate from the installed app. This workflow is manual-only and does not publish OTA, deploy a Worker or Pages site, or alter production.

Use Node 24 and Java 21 as required by Capacitor 9. Do not use private source-repository Actions. The public builder route is mandatory because private Actions billing is exhausted.

## My HD Radar MapLibre V2 preview APKs

Use **Build private My HD Radar startup preview APK** (`.github/workflows/build-private-my-hd-radar-startup-preview.yml`) for the isolated startup experiment. It builds `native-v2/` from the private `noseeasauras/radar` repository, defaults to `radar-startup-fast-first-frame`, runs tests/typecheck/APK preflight, creates a signed-by-debug-keystore ARM64 preview APK, and publishes it only as a private prerelease. Its package ID is `dev.pages.myradarsuite.preview`, so it installs separately and does not replace production. It does not publish OTA updates or deploy a Worker.

The existing `build-private-radar-apk.yml` workflow is reserved for **HD Radar Lab** and must not be used for My HD Radar. The old `maplibre-v2-preview.yml` workflow in the private radar repo uses private Actions and is not the APK build route. Use this public builder repository to avoid private Actions billing.

## Required repository secret

Create a fine-grained personal access token restricted to the private `noseeasauras/radar` repository. Grant repository **Contents: Read and write** permission. Add the token to this repository's Actions secrets with the exact name:

`RADAR_REPO_TOKEN`

Never commit or paste the token into workflow files, issues, or chat.

## Run

Open the Actions tab, select **Build private radar preview APK**, choose **Run workflow**, and leave the source ref as `maplibre-v2` unless a different ref is intentionally being built.

The resulting APK is published only as a prerelease asset in the private `noseeasauras/radar` repository. It is not uploaded as a public workflow artifact or public release.

## My Sports Scores native APK (added Dec 6 2026)

Workflow **Build private My Sports Scores native APK** builds the native Expo app from the private `noseeasauras/scores` repo (default ref `native-app`, folder `native/`). It signs with the app's existing keystore from the private repo, checks that the certificate matches the installed app's key, and publishes `MySportsScoresNative.apk` plus `BUILD.txt` to the private repo's `android-apk-native` branch. Nothing is uploaded here and every command's output is withheld from the public log.

Token: it uses `SCORES_REPO_TOKEN` if that secret exists, otherwise `RADAR_REPO_TOKEN`. Either one needs **Contents: Read and write** on `noseeasauras/scores`. The simplest setup is to edit the existing fine-grained token and add `noseeasauras/scores` to its repository access.

## GameDay Sports native APK (added Dec 6 2026)

Workflow **Build private GameDay Sports native APK**: same recipe as My Sports Scores, from the private `noseeasauras/realtimesportsnews` repo (default ref `native-app`, folder `native/`), published to that repo's `android-apk-native` branch. Token: `GAMEDAY_REPO_TOKEN` if set, otherwise `RADAR_REPO_TOKEN`.

## Chat Smartly native APK (added Dec 6 2026)

Workflow **Build private Chat Smartly native APK**: builds `mobile/` from the private `noseeasauras/chat-smartly` repo (default ref `main`), signs with `android/signing/chatsmartly.keystore`, requires the location permission and no microphone, and publishes `ChatSmartlyNative.apk` to that repo's `android-apk-native` branch. Version code is 1000 plus this workflow's run number, because the installed app came from the private repo's run 9 and Android refuses a lower version code. Token: `CHATSMARTLY_REPO_TOKEN` if set, otherwise `RADAR_REPO_TOKEN`.

## Accurate Weather and Harley's PWS native APKs (added Dec 6 2026)

Both build from the private `noseeasauras/blendedforecast` repo: **Build private Accurate Weather native APK** from branch `native-app`, folder `native/` (publishes `AccurateWeatherNative.apk` to `android-apk-native`), and **Build private Harley's PWS native APK** from branch `native-app-pws`, folder `native-pws/` (publishes `HarleysPWSNative.apk` to `android-apk-native-pws`). Both keep their location permission. Tokens: `ACCURATEWEATHER_REPO_TOKEN` / `HARLEYSPWS_REPO_TOKEN` if set, otherwise `RADAR_REPO_TOKEN`.

## My Mobile Radar production APK (added Dec 6 2026)

Workflow **Build private My Mobile Radar production APK** builds the REAL app (package `dev.pages.myradarsuite.twa`) from the private `noseeasauras/radar` repo, branch `native-app`, folder `native/`, frees disk space and adds swap first (the radar's native C code needs it), and publishes `MyRadarSuiteNative.apk` to the radar repo's `android-apk-native` branch. The older preview workflow only builds the separate MapLibre preview package.

## Version codes

Every template-app build here (My Sports Scores, GameDay, Accurate Weather, Harley's PWS) uses versionCodeBase + 1000 + this workflow's run number, and Chat Smartly uses 1000 + run number, so a builder APK always installs over APKs that were built earlier in the private repos. Build APKs here from now on: an APK built again in a private repo would have a lower version code and Android would refuse it.

The one fine-grained token behind `RADAR_REPO_TOKEN` should list `radar`, `scores`, `realtimesportsnews`, `chat-smartly` and `blendedforecast`, each with Contents: Read and write.

## Harley's PWS over-the-air update (added Dec 7 2026)

Workflow **Publish private Harley's PWS over-the-air update** sends JavaScript-only updates for the native Harley's PWS app from the private `noseeasauras/blendedforecast` repo (default ref `native-app-pws`, folder `native-pws/`): typecheck, preflight (stops if a native change needs a new APK), expo export, then deploys the `harleyspws-updates` Cloudflare Worker with the key from the private repo's `private/CLOUDFLARE-KEYS.md` and checks the new update is live. Output is withheld from the public log. On the phone: Menu, Update. Token: `HARLEYSPWS_REPO_TOKEN` if set, otherwise `RADAR_REPO_TOKEN`.

## AI Studio Cloudflare deployments (updated Dec 13 2026)

Cloudflare Workers Builds is now the authoritative automatic deployment system for both AI Studio Workers, connected directly to private `noseeasauras/ai-studio` on `main`:

- `ai-studio` API Worker: root directory `/`; watches `src/**`, `public/**`, `wrangler.jsonc` and root package manifests; deploys with Wrangler.
- `ai-studio-updates` OTA Worker: root directory `/mobile`; watches `mobile/**` and `services/ai-studio-updates/**`; runs install, typecheck, native compatibility preflight, Expo Android export and manifest generation, then deploys the separate OTA Worker.
- The two Workers have independent path filters and build triggers. OTA-only changes do not redeploy the API Worker.
- The existing **Deploy private AI Studio server** Actions workflow is retained only as an emergency fallback. Do not use it for routine deployment.

AI Studio's Android APK is a separate artifact. This repository does not currently have an AI Studio APK build workflow; do not substitute Chat Smartly's APK workflow or trigger an APK build without Jonathan's explicit approval.

## Chat Smartly server and app updates (added Dec 8 2026)

**Deploy private Chat Smartly server** deploys the live `chatsmartly` Worker after all tests pass. **Update private Chat Smartly app (over the air)** publishes the app's `mobile/` changes to `chatsmartly-updates`. Both are manual and use `CHATSMARTLY_REPO_TOKEN` if set, otherwise `RADAR_REPO_TOKEN`.

## Smart Messages native APK and in-app updates (added Dec 14 2026; rebuilt from Partisan-SMS the same day)

Workflow **Build private JDX Messages APK** builds the private `noseeasauras/jdx-messages` repo (a fork of Partisan-SMS, which is a QKSMS fork, native Kotlin, default ref `main`; the app is named Smart Messages), signs it with `android/signing/smartmessages.keystore`, checks the package (`us.jdxlabs.smartmessages`), signature and SMS/network permissions, publishes `JDXMessages.apk` to that repo's `android-apk-native` branch, and, unless **publish_update** is turned off, publishes the over-the-air update to the `jdx-messages-updates` Cloudflare Worker. The app checks that Worker (`latest.json`), downloads the APK, verifies its SHA-256 and installs it through Android's installer. Version code is 1000 + this workflow's run number. Token: `JDXMESSAGES_REPO_TOKEN` if set, otherwise `RADAR_REPO_TOKEN` (needs Contents: Read and write on `jdx-messages`). The Cloudflare deploy key is read on the runner from the AI Studio private repo, so no new secret is needed.
