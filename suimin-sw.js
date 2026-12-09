const CACHE_NAME = 'sleeptune-pwa-v2';
const ASSETS = [
  './index.html',
  './suimin-style.css',
  './suimin-app.js',
  './suimin-manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});