// Click Drum — cache exclusivo deste aplicativo.
const CACHE = 'clickdrum-pwa-20261222-v33-subdivisao-fixa';
const PREFIX = 'clickdrum-pwa-';
const SCOPE = new URL(self.registration.scope);
const INDEX = new URL('index.html', SCOPE).href;
const ASSETS = ['index.html','privacidade.html','termos.html','manifest.webmanifest','icon-192.png','icon-512.png','apple-touch-icon.png']
  .map(path => new URL(path, SCOPE).href);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(url => new Request(url,{cache:'reload'})));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  // A partitura de um QR está no fragmento da URL: nunca precisa de servidor.
  const isApp = request.mode === 'navigate' &&
    (url.pathname === SCOPE.pathname || url.pathname === new URL(INDEX).pathname);
  if (isApp) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request, {cache:'no-cache'});
        if (response.ok) {
          try { await cache.put(INDEX, response.clone()); } catch (_) {}
          return response;
        }
        return (await cache.match(INDEX)) || response;
      } catch (_) {
        return (await cache.match(INDEX)) || Response.error();
      }
    })());
  } else if (ASSETS.includes(url.href)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const response = await fetch(request, {cache:'no-cache'});
        if (response.ok) {
          try { await cache.put(request,response.clone()); } catch (_) {}
          return response;
        }
        return (await cache.match(request)) || response;
      } catch (_) {
        return (await cache.match(request)) || Response.error();
      }
    })());
  }
});
