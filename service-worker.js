const CACHE_NAME = "mcsian-ict10-portal-shell-v40-compact-student";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./admin.html",
  "./styles.css?v=39-grade-visibility",
  "./firebase-config.js",
  "./demo-data.js?v=39-grade-visibility",
  "./data-service.js?v=39-grade-visibility",
  "./grade-trend.js?v=39-grade-visibility",
  "./grade-visibility.js?v=39-grade-visibility",
  "./music-playlist.js?v=39-grade-visibility",
  "./app.js?v=40-compact-student",
  "./styles.css?v=40-compact-student",
  "./demo-data.js?v=40-compact-student",
  "./data-service.js?v=40-compact-student",
  "./grade-trend.js?v=40-compact-student",
  "./grade-visibility.js?v=40-compact-student",
  "./music-playlist.js?v=40-compact-student",
  "./pwa.js?v=40-compact-student",
  "./performance-analytics.js?v=39-grade-visibility",
  "./admin.js?v=39-grade-visibility",
  "./pwa.js?v=39-grade-visibility",
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png"
];

self.addEventListener("install", event => {
  self.skipWaiting();

  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(CORE_ASSETS))
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    Promise.all([
      caches.keys().then(keys =>
        Promise.all(
          keys
            .filter(key => key !== CACHE_NAME)
            .map(key => caches.delete(key))
        )
      ),
      self.clients.claim()
    ])
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;

  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Do not intercept Firebase, Google, CDN, Apps Script, or Drive requests.
  // Those remain live network requests.
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(async () => {
        const cached = await caches.match(request);
        if (cached) return cached;

        if (request.mode === "navigate") {
          return caches.match("./index.html");
        }

        throw new Error("Network unavailable and no cached response exists.");
      })
  );
});
