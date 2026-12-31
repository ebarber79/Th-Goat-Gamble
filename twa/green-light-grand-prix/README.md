# Green Light Grand Prix — Android TWA build notes

Preparation only. The Play Console organization account for **Aeronomics-X LLC** does not exist yet. Do not upload an APK/AAB, do not create a Play listing, and do not invent a signing fingerprint.

The Android app is a Trusted Web Activity that opens the live PWA:

- Start URL: `https://thegoatgamble.com/green-light-grand-prix.html`
- Web manifest: `https://thegoatgamble.com/green-light-grand-prix.webmanifest`
- Suggested package id: `com.aeronomicsx.greenlightgrandprix`
- Version: 1.0.0 (version code 1)
- minSdk: 24
- Publisher: Aeronomics-X LLC

The hub site keeps its own manifest (`manifest.webmanifest`, start URL `/`). Green Light Grand Prix uses a separate manifest so the Play app launches the game, not the game list. Drift Runner keeps its own TWA files in `twa/`.

This package does not add ads or Play Billing.

## What is already in this repo

| Path | Purpose |
|------|---------|
| `green-light-grand-prix.webmanifest` | Standalone PWA manifest (portrait, fullscreen, 192/512 any + maskable icons) |
| `icons/green-light-grand-prix/` | PWA / TWA icons |
| `privacy-green-light-grand-prix.html` | Play privacy policy. Contact email: aeronomicsx@gmail.com |
| `.well-known/assetlinks.json` | Digital Asset Links. Drift Runner entry is kept; this package has TODO fingerprints |
| `store/green-light-grand-prix/` | Play listing copy and graphics |
| `twa/green-light-grand-prix/twa-manifest.json` | Bubblewrap project settings |

After this branch is on `main`, confirm:

```bash
curl -sI https://thegoatgamble.com/green-light-grand-prix.webmanifest
curl -sI https://thegoatgamble.com/.well-known/assetlinks.json
```

`assetlinks.json` must return HTTP 200, no redirect, and `Content-Type: application/json`.

## Digital Asset Links (do this after the signing key exists)

The Green Light Grand Prix entry currently contains TODO strings instead of SHA-256 fingerprints. TWA verification will fail until those are replaced. That is intentional: there is no upload key or Play App Signing key yet.

When the keys exist:

1. Create or obtain the upload keystore (Bubblewrap can create one during `init`).
2. After the first Play upload, open Play Console → the app → Setup → App integrity (or App signing).
3. Copy **App signing key certificate** SHA-256.
4. Also copy **Upload key certificate** SHA-256 if you want locally installed Bubblewrap builds to verify.
5. Put both fingerprints on the `com.aeronomicsx.greenlightgrandprix` entry in `.well-known/assetlinks.json`. Leave the Drift Runner entry in place.
6. Keep `package_name` exactly `com.aeronomicsx.greenlightgrandprix`.
7. Deploy `main` and re-check the live URL.

Until then, a sideloaded TWA will open as a Custom Tab with a browser bar. That is expected.

## Option A — PWABuilder (GUI)

Do this only after the dedicated manifest is live on thegoatgamble.com.

1. Open [https://www.pwabuilder.com](https://www.pwabuilder.com).
2. Enter `https://thegoatgamble.com/green-light-grand-prix.html` (not the hub URL).
3. Confirm the report sees `green-light-grand-prix.webmanifest`, a service worker, HTTPS, and 192 + 512 icons.
4. Package for stores → Android.
5. Set package ID `com.aeronomicsx.greenlightgrandprix`, app name Green Light Grand Prix, display fullscreen, orientation portrait.
6. Download the zip. Do **not** upload to Play yet.

## Option B — Bubblewrap (CLI)

```bash
npm i -g @bubblewrap/cli
mkdir -p ~/green-light-grand-prix-twa
cd ~/green-light-grand-prix-twa
```

Copy `twa/green-light-grand-prix/twa-manifest.json` from this repo into that folder, or generate a fresh one:

```bash
bubblewrap init --manifest https://thegoatgamble.com/green-light-grand-prix.webmanifest
```

Confirm package ID `com.aeronomicsx.greenlightgrandprix`, start URL `/green-light-grand-prix.html`, minSdk 24, version 1.0.0 / code 1.

```bash
bubblewrap build
```

Keep `android.keystore` and its passwords out of git.

## Play Console checklist (later)

1. Create the app as a **Game**, free, not a news app.
2. Use the copy and graphics in `store/green-light-grand-prix/`.
3. Privacy policy: `https://thegoatgamble.com/privacy-green-light-grand-prix.html` (contact: aeronomicsx@gmail.com).
4. Complete the IARC questionnaire using the notes in `store/green-light-grand-prix/listing.md`.
5. Data safety: no data collected, no data shared.
6. Upload the AAB to internal testing first.
7. After Play re-signs the app, update `assetlinks.json` with the **app signing** SHA-256.

Do not submit a production release from this preparation branch.
