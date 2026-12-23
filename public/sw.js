/* Service worker — offline shell + cached public pages.
   Cache version: bump when the strategy or precache list changes. */
const VERSION = "v1";
const STATIC_CACHE = `static-${VERSION}`;
const PAGE_CACHE = `pages-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png", "/images/hero.jpg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC_CACHE);
      await cache.addAll(PRECACHE);
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== STATIC_CACHE && k !== PAGE_CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

// Public pages only. Never cache accounts, portals, API responses or referral redirects.
function isCacheablePath(pathname) {
  if (pathname.startsWith("/api/") || pathname.startsWith("/r/") || pathname.startsWith("/go/")) return false;
  if (pathname.startsWith("/admin") || pathname.startsWith("/organizer")) return false;
  if (pathname.startsWith("/account") || pathname.startsWith("/login") || pathname.startsWith("/signup")) return false;
  return true;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/r/")) return;

  // Page navigations: network first, cached page fallback, then offline page.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          if (fresh.ok && fresh.type === "basic" && isCacheablePath(url.pathname)) {
            const cache = await caches.open(PAGE_CACHE);
            cache.put(req, fresh.clone());
          }
          return fresh;
        } catch {
          const cached = await caches.match(req);
          if (cached) return cached;
          // Ignore query strings when looking for a cached page (e.g. filtered event list)
          const cache = await caches.open(PAGE_CACHE);
          const keys = await cache.keys();
          const match = keys.find((k) => {
            try {
              return new URL(k.url).pathname === url.pathname;
            } catch {
              return false;
            }
          });
          if (match) {
            const res = await cache.match(match);
            if (res) return res;
          }
          const offline = await caches.match(OFFLINE_URL);
          return offline || new Response("You are offline.", { status: 503, headers: { "Content-Type": "text/plain" } });
        }
      })(),
    );
    return;
  }

  // Immutable static assets: cache first, refresh in background.
  if (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname.startsWith("/images/")
  ) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(req);
        const network = fetch(req)
          .then((res) => {
            if (res.ok) {
              caches.open(STATIC_CACHE).then((cache) => cache.put(req, res.clone()));
            }
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })(),
    );
    return;
  }

  // Other same-origin GETs (e.g. Next.js data requests for public pages): network first with cache fallback.
  if (isCacheablePath(url.pathname)) {
    event.respondWith(
      (async () => {
        try {
          const fresh = await fetch(req);
          if (fresh.ok) {
            const cache = await caches.open(PAGE_CACHE);
            cache.put(req, fresh.clone());
          }
          return fresh;
        } catch {
          const cached = await caches.match(req);
          return cached || new Response("", { status: 504 });
        }
      })(),
    );
  }
});
