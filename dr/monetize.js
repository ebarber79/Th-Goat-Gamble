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
  var ADS_LOAD_MS = 4000;
  var AD_SHOW_MS = 5000;
  var billingService = null;
  var billingChecked = false;
  var adsState = "off";
  var adsWaiters = [];
  var breakPending = false;

  function storeKey(key) {
    return CFG.testMode ? key.replace("driftRunner.", "driftRunner.test.") : key;
  }

  function sessionGet(key) {
    try { return sessionStorage.getItem(storeKey(key)); } catch (e) { return null; }
  }
  function sessionSet(key, value) {
    try { sessionStorage.setItem(storeKey(key), value); } catch (e) {}
  }
  function sessionNum(key) {
    return parseInt(sessionGet(key), 10) || 0;
  }

  function cfgOn(name) { return !!CFG[name]; }
  function cityLocksOn() { return cfgOn("rewardedAds") || cfgOn("paidUnlock"); }

  function readJSON(key, fallback) {
    try {
      var v = JSON.parse(localStorage.getItem(storeKey(key)) || "null");
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function writeJSON(key, value) {
    try { localStorage.setItem(storeKey(key), JSON.stringify(value)); } catch (e) {}
  }

  function ownsAll() {
    try { return localStorage.getItem(storeKey(UNLOCK_ALL_KEY)) === "1"; } catch (e) { return false; }
  }
  function setOwnsAll(on) {
    try { localStorage.setItem(storeKey(UNLOCK_ALL_KEY), on ? "1" : "0"); } catch (e) {}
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

  function flushAdsWaiters() {
    var q = adsWaiters;
    adsWaiters = [];
    for (var i = 0; i < q.length; i++) q[i](adsState);
  }

  function setAdsState(state) {
    if (adsState === "ready" && state !== "ready") return;
    adsState = state;
    if (state === "ready" || state === "failed") flushAdsWaiters();
  }

  function loadAdsScript() {
    if (CFG.testMode || !cfgOn("interstitialAds") && !cfgOn("rewardedAds")) return;
    if (placeholder(CFG.adsenseClient)) return;
    if (document.getElementById("drift-adsense")) return;
    ensureAdStub();
    adsState = "loading";
    var s = document.createElement("script");
    s.id = "drift-adsense";
    s.async = true;
    s.crossOrigin = "anonymous";
    s.src = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" + encodeURIComponent(CFG.adsenseClient);
    s.setAttribute("data-ad-client", CFG.adsenseClient);
    if (!placeholder(CFG.admobInterstitialSlot)) s.setAttribute("data-admob-interstitial-slot", CFG.admobInterstitialSlot);
    if (!placeholder(CFG.admobRewardedSlot)) s.setAttribute("data-admob-rewarded-slot", CFG.admobRewardedSlot);
    s.onload = function () { setAdsState("ready"); };
    s.onerror = function () { setAdsState("failed"); };
    document.head.appendChild(s);
    setTimeout(function () {
      if (adsState === "loading") setAdsState("failed");
    }, ADS_LOAD_MS);
    window.adConfig({ preloadAdBreaks: "on", sound: "on" });
  }

  function whenAdsSettled() {
    if (CFG.testMode) return Promise.resolve("ready");
    if (placeholder(CFG.adsenseClient)) return Promise.resolve("failed");
    if (adsState === "ready" || adsState === "failed" || adsState === "off") return Promise.resolve(adsState);
    return new Promise(function (resolve) { adsWaiters.push(resolve); });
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
    return whenAdsSettled().then(function (state) {
      if (state !== "ready" || typeof window.adBreak !== "function") return false;
      return new Promise(function (resolve) {
        var settled = false;
        var shown = false;
        var timer = 0;
        function done(ok) {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          resolve(!!ok);
        }
        timer = setTimeout(function () {
          if (!shown) done(false);
        }, AD_SHOW_MS);
        try {
          window.adBreak({
            type: "next",
            name: "game-over",
            beforeAd: function () { shown = true; if (timer) { clearTimeout(timer); timer = 0; } },
            afterAd: function () { done(true); },
            adBreakDone: function () { done(shown); }
          });
        } catch (e) { done(false); }
      });
    });
  }

  function showRewarded() {
    if (!cfgOn("rewardedAds") || ownsAll()) return Promise.resolve(false);
    if (CFG.testMode) return mockAd("reward");
    return whenAdsSettled().then(function (state) {
      if (state !== "ready" || typeof window.adBreak !== "function") return false;
      return new Promise(function (resolve) {
        var settled = false;
        var granted = false;
        var offered = false;
        var timer = 0;
        function done(ok) {
          if (settled) return;
          settled = true;
          if (timer) clearTimeout(timer);
          resolve(!!ok);
        }
        timer = setTimeout(function () {
          if (!offered) done(false);
        }, AD_SHOW_MS);
        try {
          window.adBreak({
            type: "reward",
            name: "unlock-city",
            beforeReward: function (showAdFn) {
              offered = true;
              if (timer) { clearTimeout(timer); timer = 0; }
              showAdFn();
            },
            adViewed: function () { granted = true; },
            adDismissed: function () { granted = false; },
            adBreakDone: function () { done(granted); }
          });
        } catch (e) { done(false); }
      });
    });
  }

  function runsSinceAd() {
    try { return parseInt(localStorage.getItem(storeKey(RUNS_KEY)), 10) || 0; } catch (e) { return 0; }
  }
  function setRunsSinceAd(n) {
    try { localStorage.setItem(storeKey(RUNS_KEY), String(n)); } catch (e) {}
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
    try { return localStorage.getItem(storeKey(DAILY_KEY)) !== localDay(); } catch (e) { return false; }
  }
  function markDailyRewardSeen() {
    try { localStorage.setItem(storeKey(DAILY_KEY), localDay()); } catch (e) {}
  }

  function proactiveEligible() {
    if (!cfgOn("paidUnlock") || ownsAll() || sessionGet(SESSION_PROACTIVE_KEY) === "1") return false;
    return sessionNum(SESSION_RUNS_KEY) >= 3 || sessionNum(SESSION_REWARDS_KEY) >= 2;
  }
  function markProactiveShown() { sessionSet(SESSION_PROACTIVE_KEY, "1"); }

  function maybeInterstitialThen(next) {
    if (breakPending) return;
    if (!cfgOn("interstitialAds") || ownsAll() || runsSinceAd() < (CFG.interstitialEveryRuns || 3)) {
      next();
      return;
    }
    breakPending = true;
    setRunsSinceAd(0);
    var continued = false;
    function finish() {
      if (continued) return;
      continued = true;
      breakPending = false;
      next();
    }
    showInterstitial().then(finish, finish);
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
