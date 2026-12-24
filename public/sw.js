const CACHE = 'threat-terminal-v5';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  // Never ask existing clients to reload. They may be timing a live round.
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys
      .filter(key => /^threat-terminal-v\d+$/.test(key) && key !== CACHE)
      .map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // Leave navigations, account data, RSC responses and API traffic to the browser.
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || event.request.mode === 'navigate' ||
      !['/_next/static/', '/office/assets/'].some(prefix => url.pathname.startsWith(prefix))) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE).catch(() => null);
    const hit = await cache?.match(event.request).catch(() => null);
    if (hit) return hit;
    const response = await fetch(event.request);
    if (cache && response.status === 200 && !response.redirected &&
        /\bimmutable\b/i.test(response.headers.get('cache-control') || '')) {
      const copy = response.clone();
      event.waitUntil(cache.put(event.request, copy).catch(() => {}));
    }
    return response;
  })());
});
