/* Regency Sales: keeps the app on the phone so it opens at once with or without internet.
   Change VER on every release: the phone picks up the new files the next time it opens the app. */
const VER = 'sales-2026-12-31p';
const FILES = ['./', 'index.html', 'first.js', 'app.js', 'cat.js', 'share.js', 'drop.js', 'sug.js', 'offer.js', 'rs.js', 'trv.js', 'mine.js', 'words.js', 'stmt.js', 'guide.js', 'manifest.json', 'fonts/montserrat.woff2', 'fonts/newsreader.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192-mask.png', 'icons/icon-512-mask.png', 'icons/apple-180.png', 'icons/pan-america.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;   // every server call goes straight to the network
  const u = new URL(r.url); if (u.origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(caches.match('index.html', { ignoreSearch: true }).then(h => h || fetch(r))); return; }
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(h => h || fetch(r).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VER).then(c => c.put(r, copy)); }
    return res;
  })));
});
