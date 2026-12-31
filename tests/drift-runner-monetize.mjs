/* Drift Runner monetization checks.
   Serve the repo root, then:
     node tests/drift-runner-monetize.mjs
   Optional: BASE_URL=http://127.0.0.1:8765
*/
import { createRequire } from "module";
import { pathToFileURL } from "url";

async function loadChromium() {
  try {
    return (await import("playwright")).chromium;
  } catch (e) {
    const require = createRequire(import.meta.url);
    const candidates = [
      process.env.PLAYWRIGHT_MODULE,
      "/tmp/dr-preview/node_modules/playwright/index.mjs",
      "/home/ubuntu/.npm/_npx/e41f203b7505f1fb/node_modules/playwright/index.mjs"
    ].filter(Boolean);
    for (const candidate of candidates) {
      try {
        return (await import(pathToFileURL(candidate).href)).chromium;
      } catch (_) {}
    }
    throw e;
  }
}

const chromium = await loadChromium();

const BASE = process.env.BASE_URL || "http://127.0.0.1:8765";
const failures = [];

function assert(name, cond, detail) {
  if (cond) console.log("PASS", name);
  else {
    console.log("FAIL", name, detail || "");
    failures.push(name);
  }
}

async function crashOnce(page) {
  const mock = page.locator("#monetizeMockAd");
  if (!(await mock.evaluate((el) => el.hidden).catch(() => true))) {
    await page.click("[data-mock-complete]");
    await page.waitForFunction(() => document.getElementById("monetizeMockAd").hidden);
  }
  if (!(await page.locator("#proactiveOffer").evaluate((el) => el.hidden).catch(() => true))) {
    await page.click("#proactiveCloseBtn");
  }
  await page.click("#ovBtn");
  if (!(await mock.evaluate((el) => el.hidden).catch(() => true))) {
    await page.click("[data-mock-complete]");
    await page.waitForFunction(() => document.getElementById("monetizeMockAd").hidden);
  }
  const tut = page.locator("#tutOk");
  if (await tut.isVisible().catch(() => false)) await tut.click();
  await page.waitForFunction(() => document.getElementById("overlay").classList.contains("hidden"), null, { timeout: 8000 });
  await page.evaluate(() => { window.__drift.mode = "crash"; window.__drift.crashT = 0; });
  await page.waitForFunction(() => window.__drift.mode === "over", null, { timeout: 5000 });
}

async function withPage(browser, fn, opts) {
  const context = await browser.newContext(opts || {});
  const page = await context.newPage();
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  try { await fn(page, context); }
  finally { await context.close(); }
}

const browser = await chromium.launch({ headless: true });

await withPage(browser, async (page) => {
  await page.goto(BASE + "/drift-runner.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(300);
  const state = await page.evaluate(() => ({
    flags: window.DRIFT_MONETIZE,
    chicago: document.querySelector('#cityPick button[data-city="4"]').textContent,
    adsense: !!document.getElementById("drift-adsense"),
    locksOn: window.DriftMonetize.cityLocksOn()
  }));
  assert("flags default off", !state.flags.interstitialAds && !state.flags.rewardedAds && !state.flags.paidUnlock && !state.flags.testMode);
  assert("normal game keeps cities open", state.chicago === "Chicago" && !state.locksOn);
  assert("normal game does not load ads", !state.adsense);
});

await withPage(browser, async (page) => {
  await page.route("**/dr/monetize-config.js", async (route) => {
    const res = await route.fetch();
    let body = await res.text();
    body = body.replace("interstitialAds: false", "interstitialAds: true");
    body = body.replace("TODO_ADSENSE_CA_PUB_ID", "ca-pub-1234567890123456");
    await route.fulfill({ response: res, body, contentType: "application/javascript" });
  });
  await page.route("https://pagead2.googlesyndication.com/**", (route) => route.abort());
  await page.goto(BASE + "/drift-runner.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(300);
  for (let i = 0; i < 3; i++) await crashOnce(page);
  await page.click("#ovBtn");
  await page.waitForFunction(() => window.__drift.mode === "play", null, { timeout: 6000 });
  const mode = await page.evaluate(() => window.__drift.mode);
  assert("blocked ad script continues once", mode === "play");
  await page.click("#ovBtn").catch(() => {});
  const stillPlay = await page.evaluate(() => window.__drift.mode);
  assert("blocked ad does not restart twice", stillPlay === "play");
});

await withPage(browser, async (page) => {
  await page.route("**/dr/monetize-config.js", async (route) => {
    const res = await route.fetch();
    let body = await res.text();
    body = body.replace("interstitialAds: false", "interstitialAds: true");
    body = body.replace("TODO_ADSENSE_CA_PUB_ID", "ca-pub-1234567890123456");
    await route.fulfill({ response: res, body, contentType: "application/javascript" });
  });
  await page.route("https://pagead2.googlesyndication.com/**", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: "window.adBreak=function(){}; window.adConfig=function(){};"
    });
  });
  await page.goto(BASE + "/drift-runner.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(400);
  for (let i = 0; i < 3; i++) await crashOnce(page);
  await page.click("#ovBtn");
  await page.waitForFunction(() => window.__drift.mode === "play", null, { timeout: 8000 });
  assert("ad that never shows continues once", (await page.evaluate(() => window.__drift.mode)) === "play");
});

await withPage(browser, async (page) => {
  await page.goto(BASE + "/drift-runner.html?monetize=test", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForTimeout(300);
  for (let i = 0; i < 3; i++) await crashOnce(page);
  if (!(await page.locator("#proactiveOffer").evaluate((el) => el.hidden))) await page.click("#proactiveCloseBtn");
  await page.click("#ovBtn");
  await page.waitForFunction(() => !document.getElementById("monetizeMockAd").hidden);
  await page.keyboard.press("Enter");
  await page.keyboard.press("r");
  await page.click("#ovBtn", { force: true }).catch(() => {});
  await page.waitForTimeout(200);
  const during = await page.evaluate(() => ({
    mode: window.__drift.mode,
    mockHidden: document.getElementById("monetizeMockAd").hidden
  }));
  assert("repeat input stays behind interstitial", during.mode === "over" && !during.mockHidden, JSON.stringify(during));
  await page.click("[data-mock-complete]");
  await page.waitForFunction(() => window.__drift.mode === "play", null, { timeout: 4000 });
  assert("race starts once after interstitial", (await page.evaluate(() => window.__drift.mode)) === "play");
});

await withPage(browser, async (page) => {
  page.on("dialog", (d) => d.accept());
  await page.goto(BASE + "/drift-runner.html", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("driftRunner.unlockAll", "1");
    localStorage.setItem("driftRunner.adCities", JSON.stringify({ "4": 1 }));
    localStorage.setItem("driftRunner.best", "2400");
  });
  await page.goto(BASE + "/drift-runner.html?monetize=test", { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(400);
  const previewStart = await page.evaluate(() => ({
    ownsAll: window.DriftMonetize.ownsAll(),
    chicagoLocked: !window.__drift.cityUnlocked(4),
    realUnlock: localStorage.getItem("driftRunner.unlockAll"),
    realBest: localStorage.getItem("driftRunner.best")
  }));
  assert("preview does not inherit real purchase", previewStart.ownsAll === false && previewStart.chicagoLocked === true);
  assert("real purchase and progress stay stored", previewStart.realUnlock === "1" && previewStart.realBest === "2400");

  await page.click('#cityPick button[data-city="5"]');
  await page.waitForFunction(() => !document.getElementById("monetizeSheet").hidden);
  await page.click("#watchUnlockBtn");
  await page.waitForFunction(() => !document.getElementById("monetizeMockAd").hidden);
  await page.click("[data-mock-complete]");
  await page.waitForFunction(() => document.getElementById("monetizeMockAd").hidden);
  await page.click("#buyUnlockBtn");
  await page.waitForTimeout(300);

  const afterPreview = await page.evaluate(() => ({
    realUnlock: localStorage.getItem("driftRunner.unlockAll"),
    realCities: localStorage.getItem("driftRunner.adCities"),
    testUnlock: localStorage.getItem("driftRunner.test.unlockAll"),
    testCities: localStorage.getItem("driftRunner.test.adCities"),
    previewOwns: window.DriftMonetize.ownsAll()
  }));
  assert("preview purchase stays in test storage", afterPreview.testUnlock === "1" && afterPreview.previewOwns === true);
  assert("preview unlocks do not rewrite real storage", afterPreview.realUnlock === "1" && afterPreview.realCities === JSON.stringify({ "4": 1 }));
  assert("preview ad unlock is stored separately", /"5"\s*:/.test(afterPreview.testCities || ""));

  await page.goto(BASE + "/drift-runner.html", { waitUntil: "domcontentloaded" });
  const normal = await page.evaluate(() => ({
    unlockAll: localStorage.getItem("driftRunner.unlockAll"),
    cities: localStorage.getItem("driftRunner.adCities"),
    best: localStorage.getItem("driftRunner.best"),
    chicago: document.querySelector('#cityPick button[data-city="4"]').textContent
  }));
  assert("normal game keeps real purchase and progress", normal.unlockAll === "1" && normal.best === "2400" && normal.cities === JSON.stringify({ "4": 1 }));
  assert("normal game unchanged with flags off", normal.chicago === "Chicago");
});

await browser.close();
if (failures.length) {
  console.log("FAILED", failures.join(", "));
  process.exit(1);
}
console.log("ALL PASSED");
