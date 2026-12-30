# Drift Runner — Android TWA build notes

Preparation only. The Play Console organization account for **Aeronomics-X LLC** does not exist yet (state registration and D-U-N-S are still pending). Do not upload an APK/AAB, do not create a Play listing, and do not invent a signing fingerprint.

The Android app is a Trusted Web Activity that opens the live PWA:

- Start URL: `https://thegoatgamble.com/drift-runner.html`
- Web manifest: `https://thegoatgamble.com/drift-runner.webmanifest`
- Suggested package id: `com.aeronomicsx.driftrunner`
- Publisher: Aeronomics-X LLC

The hub site keeps its own manifest (`manifest.webmanifest`, start URL `/`). Drift Runner uses a separate manifest so the Play app launches the game, not the game list.

## What is already in this repo

| Path | Purpose |
|------|---------|
| `drift-runner.webmanifest` | Standalone Drift Runner PWA manifest (portrait, fullscreen, 192/512 any + maskable icons) |
| `icons/drift-runner/` | PWA / TWA icons |
| `privacy-drift-runner.html` | Play privacy policy. Contact email: aeronomicsx@gmail.com |
| `.well-known/assetlinks.json` | Digital Asset Links placeholder. Fingerprints are TODO until a key exists |
| `.nojekyll` | Lets GitHub Pages serve `.well-known/` (Jekyll would otherwise skip dot-directories) |
| `store/drift-runner/` | Play listing copy and graphics |
| `twa/twa-manifest.json` | Bubblewrap project settings |

GitHub Pages already serves `manifest.webmanifest` as `application/manifest+json`. After this branch is on `main`, confirm:

```bash
curl -sI https://thegoatgamble.com/drift-runner.webmanifest
curl -sI https://thegoatgamble.com/.well-known/assetlinks.json
```

`assetlinks.json` must return HTTP 200, no redirect, and `Content-Type: application/json`.

## Digital Asset Links (do this after the signing key exists)

`/.well-known/assetlinks.json` currently contains TODO strings instead of SHA-256 fingerprints. TWA verification will fail until those are replaced. That is intentional: there is no upload key or Play App Signing key yet.

When the keys exist:

1. Create or obtain the upload keystore (Bubblewrap can create one during `init`).
2. After the first Play upload, open Play Console → the app → Setup → App integrity (or App signing).
3. Copy **App signing key certificate** SHA-256. This is the fingerprint Play uses for installs from the Store.
4. Also copy **Upload key certificate** SHA-256 if you want locally installed Bubblewrap builds to verify.
5. Put both fingerprints in `.well-known/assetlinks.json` as colon-separated hex, for example `AB:CD:...`.
6. Keep `package_name` exactly `com.aeronomicsx.driftrunner` (or whatever id you actually register — it must match the AAB).
7. Deploy `main` and re-check the live URL.

Until then, a sideloaded TWA will open as a Custom Tab with a browser bar. That is expected.

## Option A — PWABuilder (GUI)

Do this only after the dedicated manifest is live on thegoatgamble.com.

1. Open [https://www.pwabuilder.com](https://www.pwabuilder.com).
2. Enter `https://thegoatgamble.com/drift-runner.html` (not the hub URL).
3. Confirm the report sees `drift-runner.webmanifest`, a service worker, HTTPS, and 192 + 512 icons.
4. Package for stores → Android.
5. Set:
   - Package ID: `com.aeronomicsx.driftrunner`
   - App name: Drift Runner
   - Display: fullscreen
   - Orientation: portrait
   - Signing: create a new upload key; download and store the keystore and passwords offline. Losing the upload key blocks updates.
6. Download the zip. It contains the signed AAB/APK and an `assetlinks.json`.
7. Do **not** upload to Play yet.
8. After Play App Signing is enabled, replace the live `assetlinks.json` fingerprints with the Play **app signing** SHA-256 (keep the upload fingerprint too).

## Option B — Bubblewrap (CLI)

Needs Node 18+, a JDK, and Android SDK command-line tools. Bubblewrap can install those on first run.

```bash
npm i -g @bubblewrap/cli
mkdir -p ~/drift-runner-twa
cd ~/drift-runner-twa
```

Copy `twa/twa-manifest.json` from this repo into that folder, or generate a fresh one from the live manifest:

```bash
bubblewrap init --manifest https://thegoatgamble.com/drift-runner.webmanifest
```

Confirm these answers if Bubblewrap asks:

- Domain: `thegoatgamble.com`
- URL path / start URL: `/drift-runner.html`
- Name: Drift Runner
- Short name: Drift Runner
- Package ID: `com.aeronomicsx.driftrunner`
- Display mode: fullscreen
- Orientation: portrait
- Theme / background: `#070812`
- Enable notifications: no

Then build:

```bash
bubblewrap build
```

Outputs:

- `app-release-bundle.aab` — the Play upload format
- `app-release-signed.apk` — local device testing

Keep `android.keystore` and its passwords out of git.

To regenerate Asset Links from the Bubblewrap project after fingerprints exist:

```bash
bubblewrap fingerprint generateAssetLinks
```

Copy the result to this repo’s `.well-known/assetlinks.json`, replacing the TODO placeholder, then deploy.

## Play Console checklist (later)

When the Aeronomics-X LLC organization account exists:

1. Create the app as a **Game**, free, not a news app.
2. Use the copy and graphics in `store/drift-runner/`.
3. Privacy policy: `https://thegoatgamble.com/privacy-drift-runner.html` (contact: aeronomicsx@gmail.com).
4. Complete the IARC questionnaire using the notes in `store/drift-runner/listing.md` (shooting at cars and police).
5. Data safety: no data collected, no data shared.
6. Upload the AAB to internal testing first.
7. After Play re-signs the app, update `assetlinks.json` with the **app signing** SHA-256 or the installed app will show a browser bar.

Do not submit a production release from this preparation branch.

## Monetization (undecided — not implemented)

This build has no ads and no in-app purchases. Two ideas were noted; neither is in the game.

### Free with ads + $2.99 unlock-all

Would need, before any store claim:

- An ads SDK that works inside a TWA (Chrome TWA can host AdMob via the Digital Goods / Play Billing path, or a Custom Tabs fallback — pick one stack and test it on device).
- Play Billing for a one-time $2.99 “unlock all cities and cars” product.
- A way for the web game to read purchase state (Digital Goods API in the TWA, with a web fallback).
- Privacy policy and Data safety updates: ads SDKs collect device/ad identifiers.
- IARC / ads declaration updates.
- Family / target-audience review if ads are shown.

City tier locks already exist in the game (`ALL_CITIES_UNLOCKED` is currently `true` for testing). Turning tiers on is a gameplay switch, not part of this Play-prep work.

### Rewarded ads to unlock cities

Would need:

- A rewarded-ad SDK and a server-less or Play-backed grant that sets the unlocked tier in local storage.
- Honest store listing text: cities can be unlocked by watching ads.
- The same privacy / Data safety / ads declarations as above.
- Failure handling when an ad does not fill, so a player is not stuck.

Until one of those ships, keep the listing free of ads and IAP language, and keep `privacy-drift-runner.html` matching the current no-ads, no-account game.
