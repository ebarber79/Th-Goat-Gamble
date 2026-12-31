/* The GOAT Gamble — one service worker for the whole site.
   Bump CACHE when shipped files change so the next visit replaces the old cache. */
var CACHE = "goat-gamble-v18";

var PRECACHE = [
  "/",
  "/index.html",
  "/chess.html",
  "/connect_four.html",
  "/blackjack.html",
  "/green-light-grand-prix.html",
  "/drift-runner.html",
  "/dr/monetize-config.js",
  "/dr/monetize.js",
  "/beat-the-market.html",
  "/privacy.html",
  "/privacy-drift-runner.html",
  "/privacy-green-light-grand-prix.html",
  "/manifest.webmanifest",
  "/drift-runner.webmanifest",
  "/green-light-grand-prix.webmanifest",
  "/pwa.js",
  "/og.png",
  "/qr.png",
  "/icons/chess.png",
  "/icons/connect_four.png",
  "/icons/blackjack.png",
  "/icons/neon_dash.png",
  "/icons/green_light_gp.png",
  "/icons/drift_runner.png",
  "/icons/beat_the_market.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-192.png",
  "/icons/icon-maskable-512.png",
  "/icons/drift-runner/icon-192.png",
  "/icons/drift-runner/icon-512.png",
  "/icons/drift-runner/icon-maskable-192.png",
  "/icons/drift-runner/icon-maskable-512.png",
  "/icons/green-light-grand-prix/icon-192.png",
  "/icons/green-light-grand-prix/icon-512.png",
  "/icons/green-light-grand-prix/icon-maskable-192.png",
  "/icons/green-light-grand-prix/icon-maskable-512.png",
  /* Green Light Grand Prix: art and short loops up front; the music and commentary voices are cached
     the first time they play (see the fetch handler), so a first visit doesn't download 3 MB of audio. */
  "/gp/title.jpg",
  "/gp/skyline.jpg",
  "/gp/crowd.jpg",
  "/gp/cheer_wide.jpg",
  "/gp/cheer_close.jpg",
  "/gp/car_7.png",
  "/gp/car_31.png",
  "/gp/car_56.png",
  "/gp/car.png",
  "/gp/ped.png",
  "/gp/cell.png",
  "/gp/engine.mp3",
  "/gp/crowd.mp3",
  "/gp/crowd.wav",
  "/gp/screech.mp3",
  "/gp/crash.mp3",
  "/gp/passby.mp3",
  "/gp/burnout.mp3",
  "/gp/bang.mp3"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(PRECACHE);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) {
        return key !== CACHE;
      }).map(function (key) {
        return caches.delete(key);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function cached(request) {
  return caches.match(request, { ignoreSearch: true }).then(function (hit) {
    if (hit) return hit;
    var path = new URL(request.url).pathname;
    if (path.endsWith("/")) {
      return caches.match(path + "index.html").then(function (indexHit) {
        return indexHit || caches.match("/index.html");
      });
    }
    return caches.match(path);
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  /* Let the browser fetch the worker script itself so updates are not stuck in cache. */
  if (url.pathname === "/sw.js") return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).then(function (response) {
        if (response && response.status === 200) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return cached(request).then(function (hit) {
          return hit || caches.match("/index.html");
        });
      })
    );
    return;
  }

  event.respondWith(
    cached(request).then(function (hit) {
      var network = fetch(request).then(function (response) {
        /* status 200 only: partial (206) media responses can't be cached */
        if (response && response.status === 200 && response.type === "basic") {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(request, copy); });
        }
        return response;
      }).catch(function () {
        return hit;
      });
      return hit || network;
    })
  );
});
