// KarmaTask offline support. Online: always loads the latest files. Offline: uses the saved copy.
const CACHE = 'karmatask-v1';
const APP_FILES = ['./', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const LIBRARY_HOSTS = ['cdn.tailwindcss.com', 'unpkg.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  const ownFile = url.origin === self.location.origin;
  // Google sign-in and Google Tasks data are never saved
  if (!ownFile && !LIBRARY_HOSTS.includes(url.hostname)) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(request);
      if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
      return response;
    } catch (error) {
      const saved = await cache.match(request, { ignoreSearch: ownFile });
      if (saved) return saved;
      if (request.mode === 'navigate') return cache.match('./');
      throw error;
    }
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then(windows =>
    windows.length ? windows[0].focus() : self.clients.openWindow('./')));
});
