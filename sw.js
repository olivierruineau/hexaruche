// Réseau d'abord pour rester à jour, cache en secours hors ligne.
const CACHE = 'hexaruche-v2';
const FILES = [
  './',
  'index.html',
  'src/achievements.js',
  'style.css',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'src/board.js',
  'src/clock.js',
  'src/daily.js',
  'src/game.js',
  'src/hex.js',
  'src/history.js',
  'src/keys.js',
  'src/levels.js',
  'src/pieces.js',
  'src/random.js',
  'src/scores.js',
  'src/solutions.js',
  'src/solver.js',
  'src/stars.js',
  'src/storage.js',
  'src/ui.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)).then(() => self.skipWaiting()));
});

// L'origine github.io est partagée : ne supprimer que nos propres caches.
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((k) => k.startsWith('hexaruche-') && k !== CACHE).map((k) => caches.delete(k)),
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok) await cache.put(request, response.clone());
      return response;
    } catch (error) {
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      throw error;
    }
  })());
});
