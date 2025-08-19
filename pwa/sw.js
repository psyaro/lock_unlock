/* Service Worker for 施錠/解錠 PWA
 * - Network-first for HTML/JS to avoid stale code
 * - Cache-first for same-origin static assets (if any)
 * - Bypass caching for cross-origin API requests
 */

const CACHE_VERSION = '2025-01-28-6';
const CACHE_NAME = `lockpwa-${CACHE_VERSION}`;

self.addEventListener('install', (event) => {
  // 新バージョンを即座にアクティブ化
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // We keep precache minimal; JS is network-first below.
      return cache.addAll([
        './',
        './index.html',
        './manifest.webmanifest?v=' + encodeURIComponent(CACHE_VERSION),
      ]).catch(() => undefined);
    })
  );
});

self.addEventListener('activate', (event) => {
  // Claim control and clean old caches
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(k => (k !== CACHE_NAME ? caches.delete(k) : Promise.resolve())));
    await self.clients.claim();
  })());
});

function isSameOrigin(url) {
  try { return new URL(url, self.location.href).origin === self.location.origin; }
  catch { return false; }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Only handle GET
  if (req.method !== 'GET') return;

  // Always bypass caching for cross-origin (likely API calls)
  if (!isSameOrigin(url.href)) {
    event.respondWith(fetch(req, { cache: 'no-store' }).catch(() => new Response('オフライン (API)', { status: 503 })));
    return;
  }

  const isNavigate = req.mode === 'navigate' || (req.destination === 'document');
  const isAppJS = url.pathname.endsWith('/app.js');

  if (isNavigate || isAppJS) {
    // Network-first to avoid stale HTML/JS
    event.respondWith((async () => {
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        // Update cache for offline fallback
        const cache = await caches.open(CACHE_NAME);
        cache.put(req, fresh.clone());
        return fresh;
      } catch (e) {
        const cached = await caches.match(req);
        return cached || new Response('オフライン', { status: 503 });
      }
    })());
    return;
  }

  // Default: cache-first for same-origin static
  event.respondWith((async () => {
    const cached = await caches.match(req);
    if (cached) {
      // update in background
      fetch(req).then(res => {
        if (res && res.ok) {
          caches.open(CACHE_NAME).then(c => c.put(req, res));
        }
      }).catch(() => {});
      return cached;
    }
    try {
      const fresh = await fetch(req);
      if (fresh && fresh.ok) {
        const cache = await caches.open(CACHE_NAME);
        cache.put(req, fresh.clone());
      }
      return fresh;
    } catch (e) {
      return new Response('オフライン', { status: 503 });
    }
  })());
});

