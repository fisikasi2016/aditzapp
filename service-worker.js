
const CACHE_NAME = 'aditzapp-bateratua-v13';

const ASSETS = [
  './',
  './index.html',
  './app.js',
  './aditzak-data.js',
  './manifest.json',
  './icono-192.png',
  './icono-512.png',
  './logo.png'
];

// Instalar el nuevo service worker
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Eliminar versiones antiguas de la caché
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith('aditzapp-bateratua-') && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// Priorizar la red y usar caché cuando no haya conexión
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  // No interceptar solicitudes externas como GoatCounter
  if (new URL(request.url).origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(request).then(response => {
      if (response.ok && response.type === 'basic') {
        const copy = response.clone();

        event.waitUntil(
          caches.open(CACHE_NAME).then(cache => {
            return cache.put(request, copy);
          })
        );
      }

      return response;
    }).catch(async () => {
      const cached = await caches.match(request);

      if (cached) return cached;

      if (request.mode === 'navigate') {
        const fallback = await caches.match('./index.html');
        if (fallback) return fallback;
      }

      return Response.error();
    })
  );
});
