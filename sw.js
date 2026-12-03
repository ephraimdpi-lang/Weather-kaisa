/* Weather Alert Now — Service Worker v2
   GitHub Pages compatible (including project-site subpaths).
   Caches only the app shell; live weather/API responses are never cached. */

const CACHE_NAME = "weather-alert-now-shell-v2";

function appUrl(path) {
  return new URL(path, self.registration.scope).toString();
}

const SHELL_PATHS = [
  "./",
  "index.html",
  "manifest.json",
  "icon.svg",
  "icon-192.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);

    for (const path of SHELL_PATHS) {
      try {
        const url = appUrl(path);
        const response = await fetch(url, { cache: "reload" });
        if (response && response.ok && response.type === "basic") {
          await cache.put(url, response);
        }
      } catch (error) {
        // A missing optional shell asset must not prevent installation.
      }
    }

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(
      names
        .filter((name) =>
          name.startsWith("weather-alert-now-shell-") &&
          name !== CACHE_NAME
        )
        .map((name) => caches.delete(name))
    );
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const requestUrl = new URL(request.url);

  // Only intercept same-origin GET requests.
  if (request.method !== "GET") return;
  if (requestUrl.origin !== self.location.origin) return;

  // Do not interfere with API/data requests. Only cache local app files.
  const scopeUrl = new URL(self.registration.scope);
  if (!requestUrl.pathname.startsWith(scopeUrl.pathname)) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const liveResponse = await fetch(request);
        if (liveResponse && liveResponse.ok && liveResponse.type === "basic") {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, liveResponse.clone());
        }
        return liveResponse;
      } catch (error) {
        const cache = await caches.open(CACHE_NAME);
        const cached =
          (await cache.match(request)) ||
          (await cache.match(appUrl("./"))) ||
          (await cache.match(appUrl("index.html")));

        if (cached) return cached;

        return new Response(
          "Weather Alert Now is offline. Connect to the internet to open the app and refresh weather data.",
          {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" }
          }
        );
      }
    })());
    return;
  }

  // Cache-first for local static files; fetch and cache if not already stored.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response && response.ok && response.type === "basic") {
      await cache.put(request, response.clone());
    }
    return response;
  })());
});
