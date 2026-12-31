# The GOAT Gamble

Source for **[thegoatgamble.com](https://thegoatgamble.com)** — a small collection of free
browser games, playable with no sign-up and no downloads. Static site, deployed via GitHub Pages.
After one visit the games open offline.

## Games

| Game | File | About |
|------|------|-------|
| ♟️ Chess | `chess.html` | Full standard rules vs. a 3-level computer or 2-player hotseat. Clock, sound, captured-pieces tray; move generation is perft-verified. |
| 🔴 Connect Four | `connect_four.html` | Drop discs vs. an alpha-beta AI with three difficulties and a match scoreboard. |
| 🃏 Blackjack | `blackjack.html` | 6-deck shoe, 3:2 payouts, split & double, with a built-in basic-strategy coach. Play money only. |
| 🏁 Green Light Grand Prix | `green-light-grand-prix.html` + `gp/` | 3D night street race (3 laps vs two AI cars) where the road rules count: red lights, a school zone, a zebra crossing, a stalled car, then park in the bay. Live two-voice commentary, music and engine audio. Art, music, effects and voices generated with Higgsfield; drivers and sponsors are fictional. Keyboard on desktop, touch controls on phones. |
| 🏎️ Drift Runner | `drift-runner.html` | Neon 5-car racer. Brought over from [ebarber79/drift-runner](https://github.com/ebarber79/drift-runner) and hosted here. The page uses `drift-runner.webmanifest` so a future Android TWA can launch the game; offline play still uses the site service worker. |
| 📈 Beat the Market | `beat-the-market.html` | Forex Practice Desk from [ebarber79/forex-practice-desk](https://github.com/ebarber79/forex-practice-desk). Simulated prices and $10,000 of fake money. Not a broker and not financial advice. |
| ⚡ Neon Dash | [external](https://neondash.gridlas.com/) | Neon endless runner — jump & dash, bank your gems. |

Chess, Connect Four and Blackjack are single self-contained HTML files. Green Light Grand Prix is one HTML file plus its art and audio in `gp/`. Drift Runner is one HTML file plus its music, voices, engine loop and city stickers in `dr/` (without them it falls back to built-in synth sound). Beat the Market is self-contained too, apart from the shared `pwa.js` that registers the site service worker. No build step and no CDN.

## Offline and install

`manifest.webmanifest` is the hub install manifest. Drift Runner has its own `drift-runner.webmanifest`, and Green Light Grand Prix has `green-light-grand-prix.webmanifest`, for Play / TWA installability. `sw.js` is the only service worker, scoped to `/`, with a versioned cache (`goat-gamble-v15`). Bump that name when shipped files change so the next visit drops the old cache. The hub has an Install button; phones can also use Add to Home Screen.

## Structure

```
index.html            Landing page / hub (SEO, Open Graph, JSON-LD, install button)
*.html                House games, one file each, plus privacy.html
pwa.js                Registers sw.js and wires the install button
sw.js                 Precaches the hub and every on-site game
icons/                Card icons, plus 192 and 512 app icons (any and maskable)
og.png                1200×630 social-share preview image
qr.png                QR code to thegoatgamble.com
manifest.webmanifest  PWA manifest (installable hub)
drift-runner.webmanifest  Drift Runner PWA manifest (Play / TWA)
green-light-grand-prix.webmanifest  Green Light Grand Prix PWA manifest (Play / TWA)
privacy-drift-runner.html Drift Runner privacy policy for Google Play
privacy-green-light-grand-prix.html Green Light Grand Prix privacy policy for Google Play
icons/drift-runner/   Drift Runner 192/512 icons, including maskable
icons/green-light-grand-prix/  Green Light Grand Prix 192/512 icons, including maskable
store/drift-runner/   Play listing copy, icon, feature graphic, screenshots
store/green-light-grand-prix/  Play listing copy, icon, feature graphic, screenshots
twa/                  Bubblewrap manifests and Android TWA build notes
.well-known/assetlinks.json  Digital Asset Links placeholder (fingerprints TODO)
sitemap.xml, robots.txt
CNAME                 Custom domain for GitHub Pages
.nojekyll             Serve files as-is (skip Jekyll processing), including `.well-known/`
```

## Local preview

Drift Runner monetization checks live in `tests/drift-runner-monetize.mjs` and need Playwright plus a local server.

No tooling required. Serve the folder (a service worker needs http, not a file URL):

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deployment

Hosted on **GitHub Pages** from the `main` branch (root), with the custom domain
`thegoatgamble.com` set via the `CNAME` file. Pushing to `main` publishes the site.

## License

© The GOAT Gamble. Drift Runner and the Forex Practice Desk (Beat the Market) are included from their public source repositories linked above.
