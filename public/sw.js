// RuralAttend Service Worker for Offline-First PWA caching
// Caches core routes during install and serves cached HTML when offline.
const CACHE_NAME = "rural-attend-v1";
const STATIC_ASSETS = [
  "/",
  "/favicon.ico",
  "/manifest.json",
  "/admin/attendance",
  "/admin/attendance/capture",
  "/admin/students",
  "/admin/classes",
  "/admin/reports",
];

// Event 1 (install): Pre-cache essential application routes when the Service Worker is first installed
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("[Service Worker] Caching core static assets for offline access");
      return cache.addAll(STATIC_ASSETS).catch((err) => {
        console.warn("[Service Worker] Some assets could not be pre-cached:", err);
      });
    })
  );
  self.skipWaiting();
});

// Event 2 (activate): Delete outdated caches from previous app versions and take control of open tabs
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            console.log("[Service Worker] Clearing old cache:", cache);
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// Event 3 (fetch): Intercept GET requests to provide offline resilience
self.addEventListener("fetch", (event) => {
  // Only cache/intercept GET requests; POST/DELETE mutations are handled by IndexedDB sync queue
  if (event.request.method !== "GET") return;

  // Paragraph A: For /api/* calls, try network first and return a clean 503 JSON response if offline
  if (event.request.url.includes("/api/")) {
    event.respondWith(
      fetch(event.request).catch(() => {
        return new Response(
          JSON.stringify({ offline: true, error: "Network unavailable. Saved in offline queue." }),
          { headers: { "Content-Type": "application/json" }, status: 503 }
        );
      })
    );
    return;
  }

  // Paragraph B: Network-first with cache fallback for HTML pages and static assets
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            return cachedResponse;
          }
          // Fallback to root if navigating
          if (event.request.mode === "navigate") {
            return caches.match("/");
          }
          return new Response("Offline resource unavailable", { status: 503 });
        });
      })
  );
});

