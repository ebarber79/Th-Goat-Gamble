/* Drift Runner monetization runtime.
   Ads: Google H5 Games Ads / Ad Placement API (adBreak/adConfig).
   Why this API: it is Google's HTML5 game placement API, works in a browser,
   and inside a TWA can fill from AdMob when the AdMob slot attributes are set.
   Purchases: Digital Goods API + Payment Request, Play Billing method only.
   No other payment processor. */
(function () {
  var CFG = window.DRIFT_MONETIZE || {};
  var UNLOCK_ALL_KEY = "driftRunner.unlockAll";
  var AD_CITIES_KEY = "driftRunner.adCities";
  var RUNS_KEY = "driftRunner.runsSinceAd";
  var DAILY_KEY = "driftRunner.dailyRewardDay";
  var SESSION_RUNS_KEY = "driftRunner.sessionRuns";
  var SESSION_REWARDS_KEY = "driftRunner.sessionRewards";
  var SESSION_PROACTIVE_KEY = "driftRunner.proactiveOffer";
  var billingService = null;
  var billingChecked = false;

  function sessionGet(key) {
    try { return sessionStorage.getItem(key); } catch (e) { return null; }
  }
  function sessionSet(key, value) {
    try { sessionStorage.setItem(key, value); } catch (e) {}
  }
  function sessionNum(key) {
    return parseInt(sessionGet(key), 10) || 0;
  }

  function cfgOn(name) { return !!CFG[name]; }
  function cityLocksOn() { return cfgOn("rewardedAds") || cfgOn("paidUnlock"); }

  function readJSON(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || "null");
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  function ownsAll() {
    try { return localStorage.getItem(UNLOCK_ALL_KEY) === "1"; } catch (e) { return false; }
  }
  function setOwnsAll(on) {
    try { localStorage.setItem(UNLOCK_ALL_KEY, on ? "1" : "0"); } catch (e) {}
  }
  function adCities() {
    var o = readJSON(AD_CITIES_KEY, {});
    return o && typeof o === "object" ? o : {};
  }
  function cityAdUnlocked(i) { return !!adCities()[String(i)]; }
  function grantCity(i) {
    var o = adCities();
    o[String(i)] = 1;
    writeJSON(AD_CITIES_KEY, o);
  }

  function placeholder(id) {
    return !id || /TODO|XXXX/.test(id);
  }

  function ensureAdStub() {
    window.adsbygoogle = window.adsbygoogle || [];
    if (typeof window.adBreak !== "function") {
      window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    }
  }

  function loadAdsScript() {
    if (CFG.testMode || !cfgOn("interstitialAds") && !cfgOn("rewardedAds")) return;
    if (placeholder(CFG.adsenseClient)) return;
    if (document.getElementById("drift-adsense")) return;
    ensureAdStub();
    var s = document.createElement("script");
    s.id = "drift-adsense";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(CFG.adsenseClient);
    s.setAttribute("data-ad-client", CFG.adsenseClient);
    if (!placeholder(CFG.admobInterstitialSlot)) s.setAttribute("data-admob-interstitial-slot", CFG.admobInterstitialSlot);
    if (!placeholder(CFG.admobRewardedSlot)) s.setAttribute("data-admob-rewarded-slot", CFG.admobRewardedSlot);
    document.head.appendChild(s);
    window.adConfig({ preloadAdBreaks: "on", sound: "on" });
  }

  function mockAd(kind) {
    return new Promise(function (resolve) {
      var el = document.getElementById("monetizeMockAd");
      if (!el) { resolve(kind === "reward"); return; }
      el.hidden = false;
      el.querySelector("[data-mock-title]").textContent = kind === "reward" ? "Mock rewarded ad" : "Mock interstitial ad";
      var done = false;
      function finish(ok) {
        if (done) return;
        done = true;
        el.hidden = true;
        resolve(ok);
      }
      el.querySelector("[data-mock-complete]").onclick = function () { finish(true); };
      el.querySelector("[data-mock-skip]").onclick = function () { finish(kind !== "reward"); };
    });
  }

  function showInterstitial() {
    if (!cfgOn("interstitialAds") || ownsAll()) return Promise.resolve(false);
    if (CFG.testMode) return mockAd("interstitial");
    if (placeholder(CFG.adsenseClient) || typeof window.adBreak !== "function") return Promise.resolve(false);
    return new Promise(function (resolve) {
      var settled = false;
      function done() { if (!settled) { settled = true; resolve(true); } }
      try {
        window.adBreak({
          type: "next",
          name: "game-over",
          beforeAd: function () {},
          afterAd: done,
          adBreakDone: done
        });
      } catch (e) { done(); }
    });
  }

  function showRewarded() {
    if (!cfgOn("rewardedAds") || ownsAll()) return Promise.resolve(false);
    if (CFG.testMode) return mockAd("reward");
    if (placeholder(CFG.adsenseClient) || typeof window.adBreak !== "function") return Promise.resolve(false);
    return new Promise(function (resolve) {
      var granted = false;
      try {
        window.adBreak({
          type: "reward",
          name: "unlock-city",
          beforeReward: function (showAdFn) { showAdFn(); },
          adViewed: function () { granted = true; },
          adDismissed: function () { granted = false; },
          adBreakDone: function () { resolve(granted); }
        });
      } catch (e) { resolve(false); }
    });
  }

  function runsSinceAd() {
    try { return parseInt(localStorage.getItem(RUNS_KEY), 10) || 0; } catch (e) { return 0; }
  }
  function setRunsSinceAd(n) {
    try { localStorage.setItem(RUNS_KEY, String(n)); } catch (e) {}
  }

  function noteRunFinished() {
    if (cityLocksOn() || cfgOn("paidUnlock") || cfgOn("interstitialAds")) {
      sessionSet(SESSION_RUNS_KEY, String(sessionNum(SESSION_RUNS_KEY) + 1));
    }
    if (!cfgOn("interstitialAds") || ownsAll()) return;
    setRunsSinceAd(runsSinceAd() + 1);
  }

  function noteRewardedComplete() {
    sessionSet(SESSION_REWARDS_KEY, String(sessionNum(SESSION_REWARDS_KEY) + 1));
    markDailyRewardSeen();
  }

  function localDay() {
    var d = new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function dailyRewardAvailable() {
    if (!cfgOn("rewardedAds") || ownsAll()) return false;
    try { return localStorage.getItem(DAILY_KEY) !== localDay(); } catch (e) { return false; }
  }
  function markDailyRewardSeen() {
    try { localStorage.setItem(DAILY_KEY, localDay()); } catch (e) {}
  }

  function proactiveEligible() {
    if (!cfgOn("paidUnlock") || ownsAll() || sessionGet(SESSION_PROACTIVE_KEY) === "1") return false;
    return sessionNum(SESSION_RUNS_KEY) >= 3 || sessionNum(SESSION_REWARDS_KEY) >= 2;
  }
  function markProactiveShown() { sessionSet(SESSION_PROACTIVE_KEY, "1"); }

  function maybeInterstitialThen(next) {
    if (!cfgOn("interstitialAds") || ownsAll() || runsSinceAd() < (CFG.interstitialEveryRuns || 3)) {
      next();
      return;
    }
    setRunsSinceAd(0);
    showInterstitial().then(next, next);
  }

  async function getBilling() {
    if (billingChecked) return billingService;
    billingChecked = true;
    if (!cfgOn("paidUnlock") || CFG.testMode) return null;
    if (!("getDigitalGoodsService" in window)) return null;
    try {
      billingService = await window.getDigitalGoodsService("https://play.google.com/billing");
    } catch (e) {
      billingService = null;
    }
    return billingService;
  }

  async function restorePurchases() {
    if (!cfgOn("paidUnlock")) return ownsAll();
    if (CFG.testMode) return ownsAll();
    var service = await getBilling();
    if (!service) return ownsAll();
    try {
      var purchases = await service.listPurchases();
      for (var i = 0; i < purchases.length; i++) {
        if (purchases[i].itemId === CFG.playProductId) {
          setOwnsAll(true);
          return true;
        }
      }
    } catch (e) {}
    return ownsAll();
  }

  async function buyUnlockAll() {
    if (!cfgOn("paidUnlock")) return false;
    if (ownsAll()) return true;
    if (CFG.testMode) {
      var ok = window.confirm("Mock purchase: Unlock everything + no ads for " + (CFG.playProductPriceLabel || "$2.99") + "?");
      if (ok) setOwnsAll(true);
      return ok;
    }
    var service = await getBilling();
    if (!service) return false;
    try {
      var request = new PaymentRequest([{
        supportedMethods: "https://play.google.com/billing",
        data: { sku: CFG.playProductId }
      }], {
        total: { label: "Total", amount: { currency: "USD", value: "0" } }
      });
      var response = await request.show();
      /* Static hosting has no purchase-verification backend yet. Persist locally and
         restore from Play via listPurchases(). Acknowledge on a backend before production. */
      setOwnsAll(true);
      await response.complete("success");
      return true;
    } catch (e) {
      return false;
    }
  }

  async function billingAvailable() {
    if (!cfgOn("paidUnlock")) return false;
    if (CFG.testMode) return true;
    return !!(await getBilling());
  }

  window.DriftMonetize = {
    cityLocksOn: cityLocksOn,
    ownsAll: ownsAll,
    cityAdUnlocked: cityAdUnlocked,
    grantCity: grantCity,
    showRewarded: showRewarded,
    noteRunFinished: noteRunFinished,
    noteRewardedComplete: noteRewardedComplete,
    dailyRewardAvailable: dailyRewardAvailable,
    markDailyRewardSeen: markDailyRewardSeen,
    proactiveEligible: proactiveEligible,
    markProactiveShown: markProactiveShown,
    maybeInterstitialThen: maybeInterstitialThen,
    restorePurchases: restorePurchases,
    buyUnlockAll: buyUnlockAll,
    billingAvailable: billingAvailable,
    loadAdsScript: loadAdsScript,
    config: CFG
  };

  loadAdsScript();
})();
