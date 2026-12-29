/* Regency Drop here: keeps the app's own files on the phone, and catches what the phone's Share button sends (Android).
   A shared photo or paper waits in this phone's own store (IndexedDB 'regency-drop') only until it is filed or taken away; app.js empties it.
   Server calls are never kept. Change VER on every release, with VER in app.js. */
const VER = 'drop-2026-12-29a';
const FILES = ['./', 'index.html', 'app.js', 'manifest.json', 'fonts/montserrat.woff2', 'fonts/newsreader.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-192-mask.png', 'icons/icon-512-mask.png', 'icons/apple-180.png'];
const HOME = new URL('./', self.registration.scope);

self.addEventListener('install', e => { e.waitUntil(caches.open(VER).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VER && k.startsWith('drop-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (u.origin !== location.origin || !u.pathname.startsWith(HOME.pathname)) return;
  const name = u.pathname.slice(HOME.pathname.length) || './';
  if (r.method === 'POST' && name === 'share') { e.respondWith(shared(r)); return; }
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') { e.respondWith(caches.match('index.html', { ignoreSearch: true }).then(h => h || fetch(r))); return; }
  if (FILES.indexOf(name) >= 0) e.respondWith(caches.match(r, { ignoreSearch: true }).then(h => h || fetch(r)));
});
async function shared(r) {
  let n = 0;
  try {
    const L = (await r.formData()).getAll('files').filter(f => f && f.size), rows = [];
    for (const f of L) rows.push({ name: f.name || 'paper', type: f.type || '', buf: await f.arrayBuffer(), at: Date.now() });
    if (rows.length) { await put(rows); n = rows.length; }
  } catch (x) { n = -1; }
  return Response.redirect(HOME.href + '?shared=' + n, 303);
}
function put(rows) {   // same store as DB in app.js
  return new Promise((ok, no) => { const q = indexedDB.open('regency-drop', 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('kv'); q.result.createObjectStore('files', { autoIncrement: true }); };
    q.onerror = () => no(q.error);
    q.onsuccess = () => { const t = q.result.transaction('files', 'readwrite'); rows.forEach(x => t.objectStore('files').add(x)); t.oncomplete = () => { q.result.close(); ok(); }; t.onerror = t.onabort = () => no(t.error); }; });
}
