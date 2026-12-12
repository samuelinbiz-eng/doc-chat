/* Iridium — service worker : cache runtime pour le mode hors ligne + installation app */
const CACHE = "iridium-cache-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) cache.put(req, fresh.clone());
        return fresh;
      } catch {
        const cached = await cache.match(req, { ignoreSearch: false });
        if (cached) return cached;
        const cachedLoose = await cache.match(req, { ignoreSearch: true });
        if (cachedLoose) return cachedLoose;
        if (req.mode === "navigate") {
          const index = await cache.match("index.html", { ignoreSearch: true });
          if (index) return index;
        }
        throw new Error("hors ligne et non caché");
      }
    })(),
  );
});
