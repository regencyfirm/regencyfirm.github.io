/* Regency Family: keeps the app's own files on the phone so it opens at once.
   Only this app's files are kept: Drive (the papers) and server calls are never cached.
   Change VER on every release: the phone picks up the new files the next time it opens the app. */
const VER = 'family-2026-12-31a';
const FILES = ['./', 'index.html', 'words.js', 'first.js', 'plus.js', 'app.js', 'guide.js', 'manifest.json', 'fonts/montserrat.woff2', 'fonts/newsreader.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192-mask.png', 'icons/icon-512-mask.png', 'icons/apple-180.png'];

self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET') return;   // every server call goes straight to the network
  const u = new URL(r.url); if (u.origin !== location.origin || !u.pathname.startsWith(new URL('./', self.registration.scope).pathname)) return;
  if (r.mode === 'navigate') { e.respondWith(caches.match('index.html', { ignoreSearch: true }).then(h => h || fetch(r))); return; }
  const name = u.pathname.slice(new URL('./', self.registration.scope).pathname.length) || './';
  if (FILES.indexOf(name) < 0) return;   // only the app's own files
  e.respondWith(caches.match(r, { ignoreSearch: true }).then(h => h || fetch(r)));
});
