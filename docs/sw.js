/* Spesa service worker: keeps the app usable with no signal and finishes
   queued syncs in the background (Chrome Background Sync). */
importScripts('config.js', 'store.js');

const CACHE = 'spesa-shell-v10';
const SHELL = [
  './', 'index.html', 'styles.css', 'theme.js', 'i18n.js', 'app.js', 'store.js', 'config.js', 'manifest.webmanifest', 'privacy.html',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-192.png', 'icons/maskable-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// App files: answer from the cache at once (fast in a shop with one bar of
// signal), then refresh the cache in the background so updates arrive on the
// next open. Data calls to Apps Script and Google sign-in are never cached.
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const key = req.mode === 'navigate' ? 'index.html' : req;
      const cached = await cache.match(key, { ignoreSearch: true });
      const network = fetch(req).then((res) => {
        if (res.ok) cache.put(key, res.clone());
        return res;
      }).catch(() => cached || Response.error());
      if (cached) {
        e.waitUntil(network);
        return cached;
      }
      return network;
    })
  );
});

self.addEventListener('sync', (e) => {
  if (e.tag === 'spesa-sync') e.waitUntil(self.SpesaStore.syncNow());
});
