# Drift Runner — Google Play listing draft

Preparation only. Do not upload or submit until the Aeronomics-X LLC Play Console organization account exists.

Publisher: **Aeronomics-X LLC** (exact legal name, no comma)

Package id (suggested): `com.aeronomicsx.driftrunner`

Privacy policy URL (after this branch is live):  
https://thegoatgamble.com/privacy-drift-runner.html

Contact email: aeronomicsx@gmail.com

## Title (max 30)

Drift Runner

(12 characters)

## Short description (max 80)

Neon 5-car racing. Drift, shoot, and race through twelve cities.

(64 characters)

## Full description (max 4000)

Drift Runner is a neon arcade racer. You start 5th of 5 and fight four rivals to the finish.

Hold a drift to charge turbo, then release for a speed boost. Shoot rival cars to spin them out, or bump them and lose speed. Three obstacle crashes end the run. Pass a rival to wipe one strike.

Race through twelve cities, each with its own skyline, music, and welcome: Miami, Los Angeles, Atlanta, Washington DC, Chicago, Houston, Baltimore, New Orleans, Omaha, Des Moines, Seattle, and St. Louis. Seattle brings the rain.

Pick a car: Neon Streak, Muscle V8, JDM Drifter, Supercar, Lowrider, ’70s Cruiser, or E-Hyper. Score enough points to unlock stronger weapons. From the second upgrade, police chase you from behind. Dodge them or shoot them down.

Play with touch on a phone or keyboard on a computer. Pause, mute, and turn music, commentary, or rumble on or off. Best scores stay on your device.

No account. Works offline after the first load.

When monetization is turned on, the Play listing must declare **Contains ads** and **In-app purchases**. Ads can appear between runs. A locked city can be unlocked by watching a rewarded ad, by reaching the score milestone, or with the one-time Unlock everything + no ads purchase. Those features default off until the AdSense, AdMob, and Play Billing accounts exist.

Drift Runner is published by Aeronomics-X LLC.

## Category

Game → Racing

## Tags (suggested)

racing, arcade, drift, cars, neon, offline

## Content rating notes (IARC)

Answer the questionnaire from the shipped game, not from a milder store blurb.

- Violence: yes, arcade/cartoon. The player fires lasers at rival cars and, after the second car upgrade, at police cars. Hits spin cars out or destroy police cars. There is no blood, gore, injury, or realistic harm.
- Fear / horror: none.
- Sexual content: none.
- Language: mild racing commentary only; no slurs.
- Controlled substances: none.
- Gambling: none. The game is not a casino game. The website hub is named The GOAT Gamble; Drift Runner itself has no wagering.
- Users interact: no chat, no user-generated content, no sharing of location.
- Digital purchases: none while `paidUnlock` is off. When it is on, declare in-app purchases: one-time `unlock_all`.
- Ads: none while the ad flags are off. When they are on, declare Contains ads. Interstitials are between runs only; rewarded ads are optional.
- Personal info: the game itself still collects no name or email. If ads are on, Google’s ad SDK may process device/ad identifiers; complete Data safety for that SDK.

Expect a teen-leaning rating because of shooting at vehicles and police, even though the presentation is neon arcade rather than realistic violence. Confirm the final IARC result in Play Console; do not under-report the police shooting.

## Graphic assets in this folder

| File | Spec |
|------|------|
| `icon-512.png` | 512×512 32-bit PNG hi-res icon |
| `feature-graphic.png` | 1024×500 feature graphic |
| `screenshot-1-menu.png` | 1080×1920 menu |
| `screenshot-2-drift.png` | 1080×1920 drifting in Miami |
| `screenshot-3-police.png` | 1080×1920 police chase and shooting |
| `screenshot-4-seattle.png` | 1080×1920 Seattle rain drift |
| `screenshot-5-gameover.png` | 1080×1920 crash / game over |

Phone screenshots were captured from the real game in a headless browser at 1080×1920 (portrait), matching the game’s Play/TWA orientation.

## Store settings

Flags default off. For a first upload with flags still off:

- Ads: no
- In-app products: none
- Target audience: not designed for children; still complete the Target audience and content section honestly
- News app: no
- COVID-19 contact tracing: no
- Data safety: see `privacy-drift-runner.html`. No data collected, no data shared. Local storage only.

When monetization flags are turned on, change the listing to:

- Contains ads: yes
- In-app purchases: yes (`unlock_all`, planned price $2.99)
- Data safety: disclose Google ads SDK device/ad identifiers and Play Billing purchase history handled by Google Play

## Data safety form (draft, flags off)

- Collects data: No
- Shares data: No
- Encrypted in transit: the game is served over HTTPS; it does not send play data
- Users can request deletion: clearing site/app storage deletes local scores
- Account creation: none

## Data safety form (draft, flags on)

- Collects data: Yes, via Google ads SDK if ads are enabled (device or other IDs, ad interactions). Play Billing purchase records are handled by Google Play.
- Shares data: Yes, with Google for ads and billing when those features are on
- Encrypted in transit: yes
- Users can request deletion: clearing site/app storage deletes local scores and local unlock cache; Play purchase restore still comes from Google Play
- Account creation: none
