# Private Radar APK Builder

This repository contains only the build workflow. It does not contain the radar app source code.

## What the workflow does

1. Checks out the selected branch or commit from the private `noseeasauras/radar` repository.
2. Installs dependencies and runs TypeScript, unit-test, and Expo export validation.
3. Generates the Android project and builds the ARM64 debug preview APK.
4. Uploads the APK directly to a prerelease in the private radar repository.

The workflow does not upload source code or APK files to this public repository. Build command output is kept on the temporary runner and is not printed to public Actions logs; the public log reports only step-level success or failure.

## Required repository secret

Create a fine-grained personal access token restricted to the private `noseeasauras/radar` repository. Grant repository **Contents: Read and write** permission. Add the token to this repository's Actions secrets with the exact name:

`RADAR_REPO_TOKEN`

Never commit or paste the token into workflow files, issues, or chat.

## Run

Open the Actions tab, select **Build private radar preview APK**, choose **Run workflow**, and leave the source ref as `maplibre-v2` unless a different ref is intentionally being built.

The resulting APK is published only as a prerelease asset in the private `noseeasauras/radar` repository. It is not uploaded as a public workflow artifact or public release.
