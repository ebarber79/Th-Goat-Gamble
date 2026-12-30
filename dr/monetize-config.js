/* Drift Runner monetization config.
   All feature flags default OFF so the live game stays unchanged until accounts exist.
   Preview with mock ads and a mock purchase: drift-runner.html?monetize=test
   Replace the TODO placeholders in this file only. Do not scatter IDs elsewhere. */
(function () {
  var params = new URLSearchParams(location.search);
  var testMode = params.get("monetize") === "test";

  window.DRIFT_MONETIZE = {
    /* Flip these to true only after the matching account and IDs exist. */
    interstitialAds: false,
    rewardedAds: false,
    paidUnlock: false,

    /* ?monetize=test turns every flag on and uses mock ads / a mock purchase. */
    testMode: testMode,

    /* TODO: replace with the real AdSense publisher id, format ca-pub-XXXXXXXXXXXXXXXX */
    adsenseClient: "TODO_ADSENSE_CA_PUB_ID",

    /* TODO: AdMob unit ids, required for ads inside the Android TWA */
    admobInterstitialSlot: "TODO_ADMOB_INTERSTITIAL_SLOT",
    admobRewardedSlot: "TODO_ADMOB_REWARDED_SLOT",

    /* Play Console one-time product. Price is set in Play Console; $2.99 is the planned price. */
    playProductId: "unlock_all",
    playProductPriceLabel: "$2.99",

    /* Interstitial at most once every N finished runs, and only on the game-over / finish screen. */
    interstitialEveryRuns: 3
  };

  if (testMode) {
    window.DRIFT_MONETIZE.interstitialAds = true;
    window.DRIFT_MONETIZE.rewardedAds = true;
    window.DRIFT_MONETIZE.paidUnlock = true;
  }
})();
