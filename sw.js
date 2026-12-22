const CACHE_NAME = 'kurzil-v3';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './manrope.woff2', './manrope-ext.woff2'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME && (k === 'KurRadar' || k.startsWith('kurzil-'))).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

// Önce ağ, olmazsa önbellek. Kur API'lerine (başka origin) dokunmuyoruz.
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, copy));
          return res;
        }
        if (e.request.mode === 'navigate' && res.status === 404) {
          return caches.match('./index.html').then((c) => c || res);
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((c) => c || (e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())))
  );
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((w) => (w[0] ? w[0].focus() : self.clients.openWindow('./'))));
});
