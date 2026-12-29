const CACHE = 'executing-web-v5';
const SHELL = [
  '/executing/',
  '/executing/manifest.webmanifest',
  '/executing/icons/icon.svg',
  '/executing/icons/icon-192.png',
  '/executing/icons/icon-512.png',
  '/executing/icons/icon-maskable-512.png',
  '/executing/icons/executing-logo.webp',
  '/executing/privacy/',
  '/executing/terms/',
  '/executing/site.css',
  '/executing/legal.js',
];

async function precacheOverview() {
  const cache = await caches.open(CACHE);
  await cache.addAll(SHELL);

  // Vite hashes production bundles. Read the built HTML during installation so
  // the first offline reload does not depend on the browser HTTP cache.
  const response = await fetch('/executing/', { cache: 'no-store' });
  if (!response.ok) throw new Error(`Could not precache overview: ${response.status}`);
  const html = await response.text();
  const assets = [...html.matchAll(/(?:src|href)="(\/executing\/assets\/[^"]+)"/g)].map((match) => match[1]);
  await cache.addAll([...new Set([...assets, '/assets/projects/executing.webp'])]);
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheOverview().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('/executing/'))),
  );
});
