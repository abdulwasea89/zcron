# Release the website and Android app

Use this runbook with [Releasing](../releasing.md) and the
[deployment guide](../../deploy/README.md). Release `v0.3.0` includes Android
`1.1.1`. The web-only patch `v0.3.1` adds the hero frame and includes the same
new APK: the mobile source is identical between the two tags. Verify that with
`git diff v0.3.0 v0.3.1 -- mobileapp` (no output). The APK build record retains
`v0.3.0` as its source commit. Publishing a GitHub release does not by itself
deploy the website or API.

## Prepare the source

1. Commit the intended release changes. Leave unrelated local work out of the
   release. If your checkout contains unrelated edits, use a clean checkout of
   the release commit for tagging and building.
2. Update the changelog and the mobile version in `app.json`, `package.json`, and
   the root entry in `package-lock.json`. Keep the Android package ID
   `com.abdulwaseayy.mobileapp` and existing EAS signing credentials unchanged.
3. Run frontend lint, type-checks, tests, and a production build:

   ```bash
   cd frontend
   npm run lint
   npm run typecheck
   npm test
   npm run build
   npm run start -- --port 3100
   ```

   In another terminal, run `node frontend/scripts/production-smoke.mjs`.
   The smoke check covers the homepage, login, policy pages, and the protected
   workspace redirect. For a running deployment, set `SMOKE_BASE_URL` to its URL.
4. In `mobileapp`, run `npx tsc --noEmit`, `npm run lint`, and
   `node --experimental-strip-types --no-warnings --test scripts/errors.test.mjs`.
5. Check the homepage at 320, 390, 768, and 1440 pixels. Check light and dark
   themes, navigation scrolling down and up, keyboard focus, reduced motion,
   FAQs, the pricing slider, signup links, and policy links. The nav stays visible
   near the top and while it contains keyboard focus. Its movement stops when
   reduced motion is enabled; its hide/show behavior remains available.

## Build the production APK

Use the existing authenticated Expo account and EAS project. The production
profile in `mobileapp/eas.json` selects APK output, the production update channel,
`https://api.zcron.online`, and `EXPO_PUBLIC_STRIPE_DEMO=false`. Do not substitute
`preview`: it enables payment simulations.

From `mobileapp`:

```bash
eas whoami
eas build --platform android --profile production --non-interactive --wait --json > /tmp/zcron-build.json
```

The CLI writes build progress to stderr and build records to the JSON file.
Check that the build has status `FINISHED`, profile `production`, app version
`1.1.1`, and the expected source commit. Record its build ID and Android version
code in the release notes. If the build fails, inspect that build’s logs and fix
it before publishing. Do not reuse an older release’s APK.

Download the `artifacts.applicationArchiveUrl` from the completed build record:

```bash
mkdir -p /tmp/zcron-release
curl --fail --location --output /tmp/zcron-release/zcron-1.1.1.apk \
  "$(jq -r '.[0].artifacts.applicationArchiveUrl' /tmp/zcron-build.json)"
cd /tmp/zcron-release
sha256sum zcron-1.1.1.apk > SHA256SUMS
sha256sum --check SHA256SUMS
```

Inspect the APK with Android SDK tools when available:

```bash
apksigner verify --verbose --print-certs zcron-1.1.1.apk
aapt dump badging zcron-1.1.1.apk
```

Confirm the package ID, version name, version code, and signing certificate. On
an Android test device, install over the previous signed app with
`adb install -r zcron-1.1.1.apk`. Verify launch, login, navigation, and connection
to the production API. Report device checks as pending if no device is available.

## Publish the release

Cut the tag from clean `main` using `scripts/release.sh 0.3.0`, then push `main`
and `v0.3.0`. The Release workflow creates a **draft** with changelog notes.
Wait for that workflow before attaching assets:

```bash
gh release upload v0.3.0 /tmp/zcron-release/zcron-1.1.1.apk /tmp/zcron-release/SHA256SUMS
gh release view v0.3.0 --json isDraft,assets,url
```

Confirm that both files are present, then publish:

```bash
gh release edit v0.3.0 --draft=false --latest
```

Include the Expo build ID, app version, version code, source commit, verification
results, and any untested device flows in the notes. A failed APK build leaves
the release in draft; never publish a release that claims an APK without it.

## Deploy and recover

Deploy the tagged source through the configured hosting workflow, or follow the
Docker deployment guide. Check production routes after deployment. This release
introduces no database migrations or backend configuration changes.

To roll back the website, redeploy the previous known-good tag. Android cannot
normally install an APK with a lower version code over a newer app: build the
previous source with a higher version code using the existing signing key.
Do not uninstall a user’s app to force a downgrade, because that can remove local
data. OTA updates must match both the installed runtime and the production channel.
