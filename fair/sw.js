/* Regency Fair: keeps the app on the phone so it opens at once with or without internet.
   Change VER on every release: the phone picks up the new files the next time it opens the app. */
const VER = 'fair-2026-12-31a';
const FILES = ['./', 'index.html', 'words.js', 'practice.js', 'book.js', 'board.js', 'guide.js', 'zxing.js', 'app.js', 'manifest.json', 'fonts/montserrat.woff2', 'fonts/newsreader.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192-mask.png', 'icons/icon-512-mask.png', 'icons/apple-180.png'];
const LIB = 'https://cdn.jsdelivr.net/';   // the Excel library for the Office tab, kept after its first use

self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;   // orders and every other server call go straight to the network
  const u = new URL(r.url);
  if (r.mode === 'navigate' && u.origin === location.origin) {
    e.respondWith(caches.match('index.html', { ignoreSearch: true }).then(h => h || fetch(r)));
    return;
  }
  if (u.origin === location.origin || r.url.startsWith(LIB)) {
    e.respondWith(caches.match(r, { ignoreSearch: u.origin === location.origin }).then(h => h || fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(VER).then(c => c.put(r, copy)); }
      return res;
    })));
  }
});
