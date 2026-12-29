/* Regency Drop here (owner 29 Dec: 'share a photo or PDF straight from WhatsApp or the gallery'): the phone's Share button > Regency.
   Android: sw.js catches what is shared and keeps it in this phone's own store until it is filed or taken away, then nothing is left here.
   iPhone (no share from other apps into a web page): the same page, pick the photo or file inside.
   Same steps as Drop here in the main app (P_drp.html) and the same server calls (Drp.js: api_drpRead / File / Cancel), plain-text POSTs to doPost.
   Kept on the phone: the sign-in key only. */
'use strict';
const VER = '2026-12-29a';
const Q = new URLSearchParams(location.search);
const API = 'https://script.google.com/macros/s/AKfycbwoCvLVjMpwo2BGd6uI_JyBPwTSpCSXsK3ePJZ4EWqN51uE-QhdabSFTRNRWLPjGd0Jbw/exec';
const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const OLD = 2 * 864e5, MAX = 20e6;   // a shared paper nobody finished is dropped from the phone after 2 days
const $ = id => document.getElementById(id), app = () => $('app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dmy = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(s || ''); return m ? +m[3] + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m[2] - 1] : ''; };
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);

/* ---------------------------------------------------------------- the phone's own store: kv (sign-in key), files (shared, not filed yet) */
const DB = (() => {
  let p; const open = () => p || (p = new Promise((ok, no) => { const q = indexedDB.open('regency-drop', 1);
    q.onupgradeneeded = () => { q.result.createObjectStore('kv'); q.result.createObjectStore('files', { autoIncrement: true }); };
    q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); }));
  const tx = (s, mode, f) => open().then(d => new Promise((ok, no) => { const t = d.transaction(s, mode), r = f(t.objectStore(s)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
  return { get: k => tx('kv', 'readonly', o => o.get(k)), put: (k, v) => tx('kv', 'readwrite', o => o.put(v, k)), del: k => tx('files', 'readwrite', o => o.delete(k)),
    clear: () => tx('kv', 'readwrite', o => o.clear()).then(() => tx('files', 'readwrite', o => o.clear())),
    files: async () => { const K = await tx('files', 'readonly', o => o.getAllKeys()), V = await tx('files', 'readonly', o => o.getAll()); return K.map((k, i) => Object.assign({ k: k }, V[i])); } };
})();
const S = { sess: null, pages: [], queue: [], ks: [] };   // pages = photos of one paper; queue = files still to do; ks = keys of the shared files of the paper on screen

/* ---------------------------------------------------------------- server */
async function post(fn, args, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 60000); let j;
  try { const r = await fetch(API, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args }), signal: c.signal }); j = await r.json(); }
  catch (e) { const x = new Error(navigator.onLine === false ? 'No internet. Try again when the phone is online.' : 'The app did not answer. Try again.'); x.net = 1; throw x; } finally { clearTimeout(t); }
  if (j.err) throw new Error(j.err); if (j.ok && j.ok.error) throw new Error(j.ok.error); return j.ok;
}
async function call(fn, ms, ...a) {   // the 6-hour session renews itself from the phone's key
  try { return await post(fn, [S.sess.token, ...a], ms); } catch (e) {
    if (!/sign in|session has ended/i.test(e.message)) throw e;
    try { const r = await post('api_drpResume', [S.sess.dev]); S.sess.token = r.token; S.sess.user = r.user; await DB.put('sess', S.sess).catch(() => {}); }
    catch (x) { if (!x.net) { S.sess = null; S.back = () => (S.pages.length ? start() : S.queue.length ? next() : begin()); await DB.put('sess', null).catch(() => {}); signIn('Please sign in again. Your paper is still here.'); x.quiet = 1; } throw x; }
    return post(fn, [S.sess.token, ...a], ms);
  }
}
async function saveCall(fn, ...a) { try { return await call(fn, 60000, ...a); } catch (e) { if (!e.net) throw e; await new Promise(z => setTimeout(z, 3000)); return call(fn, 60000, ...a); } }   // a lost answer is asked again once; the server never files twice

/* ---------------------------------------------------------------- pictures and files */
const isPic = f => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name);
const mimeOf = f => f.type || ({ pdf: 'application/pdf', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', csv: 'text/csv' })[(/\.(\w+)$/.exec(f.name) || [])[1]] || '';
const load = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('This photo could not be opened')); im.src = src; });
async function small(f) {   // 1,800 px: sharp enough to read, light enough to send
  const u = URL.createObjectURL(f), im = await load(u).finally(() => URL.revokeObjectURL(u)), k = Math.min(1, 1800 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.82);
}
const b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('This file could not be opened')); r.readAsDataURL(f); });
async function print(files) {   // same fingerprint as the main app: a paper dropped there and shared here is the same paper
  const sha = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  try { const H = []; for (const f of files) H.push(await sha(await f.arrayBuffer())); const all = new Uint8Array(H.length * 32); H.forEach((h, i) => all.set(h, i * 32)); return [...(H.length === 1 ? H[0] : await sha(all))].map(b => b.toString(16).padStart(2, '0')).join(''); } catch (e) { return ''; }
}
async function onePdf(urls) {
  if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = PDFJS; s.onload = ok; s.onerror = () => no(new Error('The pages could not be put together. Check the internet and try again.')); document.head.appendChild(s); });
  let doc = null; for (const p of urls) { const im = await load(p), land = im.width > im.height, W = land ? 297 : 210, H = land ? 210 : 297, k = Math.min(W / im.width, H / im.height), w = im.width * k, h = im.height * k;
    if (!doc) doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: land ? 'l' : 'p' }); else doc.addPage('a4', land ? 'l' : 'p'); doc.addImage(p, 'JPEG', (W - w) / 2, (H - h) / 2, w, h); }
  return doc.output('datauristring').split(',').pop();
}

/* ---------------------------------------------------------------- screens */
function page(html) { app().innerHTML = '<div class="top"><img class="logo" src="icons/icon-192.png" alt=""><div class="t"><b>Drop here</b><small>' + esc(S.sess ? S.sess.user.name : 'Regency') + '</small></div>' + (S.sess ? '<button type="button" class="lnk sm" id="out" style="min-height:44px">Sign out</button>' : '') + '</div><main class="wrap" id="v">' + html + '</main>'; if ($('out')) $('out').onclick = signOut; window.scrollTo(0, 0); }
const wait = t => page('<p class="big" role="status">' + esc(t) + '</p>');
function start(said, bad) {
  const P = S.pages, inp = (t, cls, a) => '<label class="pick ' + cls + '">' + t + '<input type="file" ' + a + ' hidden></label>';
  page((said ? '<p class="okm" role="status">' + esc(said) + '</p>' : '') + (bad ? '<p class="bad" role="alert">' + esc(bad) + '</p>' : '') +
    '<p style="margin:0">' + (P.length > 1 ? 'Pages of one paper? Read them together.' : P.length ? 'Add its other pages, or read it now.' : 'A bill, letter, statement or any paper. The app reads it and says where it goes.') + '</p>' +
    (P.length ? '<div class="pgs">' + P.map((p, i) => '<div class="pg"><img class="pgi" alt="Page ' + (i + 1) + '" src="' + p.url + '"><button type="button" class="px" data-px="' + i + '" aria-label="Take out page ' + (i + 1) + '">✕</button></div>').join('') + '</div>' +
      '<button type="button" class="btn" id="read">Read it' + (P.length > 1 ? ' · ' + P.length + ' pages, one paper' : '') + '</button>' + (P.length > 1 ? '<button type="button" class="btn ghost go" id="apart">These are ' + P.length + ' separate papers</button>' : '') : '') +
    '<div class="ins">' + inp(P.length ? 'Next page' : 'Take a photo', P.length ? '' : 'main', 'accept="image/*" capture="environment" data-cam') + inp(P.length ? 'More photos' : 'Pick photos', '', 'accept="image/*" multiple data-cam') + (P.length ? '' : inp('Pick a file', 'wide', 'accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,application/pdf" multiple data-file')) + '</div>' +
    (P.length ? '' : '<p class="mut sm note">' + (IOS ? 'On an iPhone: save the paper from WhatsApp to Photos or Files first, then pick it here.' : 'From WhatsApp or the gallery: open the paper, tap Share, then Regency. Regency shows there once this page is installed (Chrome menu ⋮ › Install app).') + '</p>'));
  document.querySelectorAll('[data-cam]').forEach(b => b.onchange = () => addPics([...b.files].map(f => ({ f: f }))));
  const fi = document.querySelector('[data-file]'); if (fi) fi.onchange = () => { S.queue = [...fi.files].map(f => ({ f: f })); next(); };
  document.querySelectorAll('[data-px]').forEach(b => b.onclick = async () => { const p = P.splice(+b.dataset.px, 1)[0]; if (p.k != null) await DB.del(p.k).catch(() => {}); start(); });
  if ($('read')) $('read').onclick = async () => { const L = P.slice(); S.ks = L.map(p => p.k); wait('Reading the paper… about 10 seconds');
    try { const one = L.length === 1, x = { name: L[0].f.name, mime: one ? 'image/jpeg' : 'application/pdf', pages: L.length, key: await print(L.map(p => p.f)), b64: one ? L[0].url.split(',')[1] : await onePdf(L.map(p => p.url)) }; await send(x); }
    catch (e) { if (!e.quiet) start('', e.message); } };
  if ($('apart')) $('apart').onclick = () => { S.queue = P.concat(S.queue); S.pages = []; next(); };
}
async function addPics(L) {
  const bad = []; for (const x of L) { if (S.pages.length >= 20) { bad.push('20 pages at most in one paper'); break; } try { S.pages.push({ url: await small(x.f), f: x.f, k: x.k }); } catch (e) { bad.push((x.f.name || 'A photo') + ': ' + e.message); if (x.k != null) await DB.del(x.k).catch(() => {}); } }
  start('', bad[0]);
}
async function next(said) {   // separate papers, one after another
  const x = S.queue.shift(); if (!x) { S.pages = []; S.ks = []; return start(said); } const f = x.f; S.ks = [x.k];
  if (f.size > MAX) { await gone(); return next((f.name || 'The file') + ' is over 20 MB: send it in two parts.'); }
  wait('Reading the paper… about 10 seconds');
  try { const pic = isPic(f); await send({ name: f.name, mime: pic ? 'image/jpeg' : mimeOf(f), pages: 1, key: await print([f]), b64: pic ? (x.url || await small(f)).split(',')[1] : await b64(f) }); }
  catch (e) { S.queue.unshift(x); if (!e.quiet) oops(e.message); }
}
function oops(t) {   // the paper stays here until it is sent or taken away
  page('<p class="bad" role="alert">Not saved: ' + esc(t) + '</p><button type="button" class="btn" id="again">Try again</button><button type="button" class="btn ghost go" id="drop">Not this paper</button>');
  $('again').onclick = () => next(); $('drop').onclick = async () => { const x = S.queue.shift(); S.ks = [x && x.k]; await gone(); next('Taken away. Nothing was filed.'); };
}
async function gone() { for (const k of S.ks) if (k != null) await DB.del(k).catch(() => {}); S.ks = []; }   // filed or taken away: off this phone
async function send(x) {
  const r = await call('api_drpRead', 180000, x); S.pages = [];
  if (r.twice) { await gone(); return next('This paper is already ' + (r.st === 'sort' ? 'in To sort' : 'filed') + (r.at ? ' (' + dmy(r.at) + ')' : '') + '. It was not filed twice.'); }
  ask(r);
}
const parts = k => String(k || '').split('|');
function ask(r) {   // the same choices as P_drp.html drpAsk
  let key = r.key, typed = '', open = !r.sure, err = ''; const L = r.places, K = p => p[0] === 'pd' && r.pick ? r.pick.kinds[p[1]] : null, head = k => { const p = parts(k); return p[0] === 'pd' || p[0] === 'fam' ? p[0] + '|' + p[1] : k; };
  const lab = () => { const x = L.find(z => z.k === key) || L.find(z => head(z.k) === head(key)), p = parts(key), D = K(p); return !D || (x && x.k === key) ? (x ? x.l : 'To sort') : [D.l, D.g.length > 1 ? p[4] : '', p[3] === 'Year' ? '' : p[3].replace(/^\d\d /, ''), p[2]].filter(Boolean).join(' · '); };
  const sel = (n, l, o, v) => '<label class="fl">' + l + '<select class="sel" data-s="' + n + '">' + (o.indexOf(v) < 0 ? [v].concat(o) : o).map(z => '<option value="' + esc(z) + '"' + (z === v ? ' selected' : '') + '>' + esc(z.replace(/^\d\d /, '')) + '</option>').join('') + '</select></label>';
  const draw = () => {
    const y = window.scrollY, sort = key === 'sort', p = parts(key), D = K(p), std = (L.find(z => z.k === key) || {}).n || '';
    page('<div class="to' + (sort ? ' un' : '') + '"><small>' + (sort ? (r.personal ? 'This looks like a personal paper' : 'The app is not sure what this is') : r.sure && key === r.key ? 'This looks like' : 'Goes to') + '</small><b>' + esc(sort ? 'Mahesh or the owner will place it' : lab()) + '</b></div>' +
      (sort ? '' : '<label class="fl">Name<input class="in" id="nm" maxlength="100" value="' + esc(typed || std) + '" placeholder="The app gives it a clear name"></label>') +
      (p[0] === 'fam' && r.people.length ? '<label class="fl">Whose<select class="sel" id="wh"><option value="">Everyone / not sure</option>' + r.people.map(n => '<option' + (p[2] === n ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select></label>' : '') +
      (err ? '<p class="bad" role="alert">' + esc(err) + '</p>' : '') + '<button type="button" class="btn go" id="file">' + (sort ? 'Send to To sort' : 'File it here') + '</button>' +
      (L.length ? '<details id="ot"' + (open ? ' open' : '') + '><summary class="sum">' + (sort ? 'Know the place? Tap it' : 'Another place, month or type') + '</summary><div class="chs">' + L.map(x => '<button type="button" class="ch" data-k="' + esc(x.k) + '" aria-pressed="' + (head(x.k) === head(key)) + '">' + esc(K(parts(x.k)) ? K(parts(x.k)).l : x.l) + '</button>').join('') + '</div>' +
        (D ? '<div class="sels">' + (D.per.length > 1 ? sel(3, 'Month', D.per, p[3]) : '') + sel(2, 'Year', r.pick.fys, p[2]) + (D.g.length > 1 ? sel(4, 'Type', D.g, p[4]) : '') + '</div>' : '') + '</details>' : '') +
      '<div class="two">' + (sort || !L.length ? '' : '<button type="button" class="btn ghost" id="sort">Not sure: To sort</button>') + '<button type="button" class="btn ghost" id="no">Not this paper</button></div>');
    window.scrollTo(0, y); err = '';
    if ($('nm')) $('nm').oninput = e => { typed = e.target.value; }; if ($('wh')) $('wh').onchange = e => { key = p[0] + '|' + p[1] + '|' + e.target.value; };
    if ($('ot')) $('ot').ontoggle = e => { open = e.target.open; };
    document.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { key = b.dataset.k; open = true; draw(); });
    document.querySelectorAll('[data-s]').forEach(e => e.onchange = () => { const q = parts(key); q[+e.dataset.s] = e.value; key = q.join('|'); draw(); });
    const go = async (k, no) => { document.querySelectorAll('#v button').forEach(b => { b.disabled = true; }); $(no ? 'no' : 'file').textContent = no ? 'Taking it away…' : 'Filing…';
      try { const z = no ? await saveCall('api_drpCancel', r.id) : await saveCall('api_drpFile', r.id, k, k === 'sort' ? '' : typed.trim()); await gone(); next(no ? 'Taken away. Nothing was filed.' : '✓ ' + (z.sort ? 'Sent to To sort' : 'Filed: ' + z.where) + (z.note || '')); }
      catch (e) { if (e.quiet) { S.back = () => { err = ''; draw(); }; return; } err = (no ? 'Not taken away: ' : 'Not filed: ') + e.message; draw(); } };
    $('file').onclick = () => go(key); if ($('sort')) $('sort').onclick = () => go('sort'); $('no').onclick = () => go('', true);
  };
  window.scrollTo(0, 0); draw();
}

/* ---------------------------------------------------------------- sign in / out, start */
function signIn(msg) {
  page('<h1 style="margin:8px 0 4px">Sign in</h1><p class="mut sm" style="margin:0">Same login ID and PIN as the Regency app.</p><label class="fl">Login ID<input class="in" id="sid" autocomplete="username" autocapitalize="none"></label><label class="fl">PIN<input class="in" id="spin" type="password" inputmode="numeric" autocomplete="current-password"></label><p class="bad" id="serr" role="alert">' + esc(msg || '') + '</p><button type="button" class="btn" id="sgo">Sign in</button>');
  const run = async () => { const b = $('sgo'); b.disabled = true; b.textContent = 'Signing in…'; $('serr').textContent = '';
    try { const r = await post('api_drpSignIn', [$('sid').value.trim(), $('spin').value.trim()]); S.sess = { token: r.token, dev: r.dev, user: r.user }; await DB.put('sess', S.sess).catch(() => {}); const back = S.back; S.back = null; back ? back() : begin(); }
    catch (e) { $('serr').textContent = e.message; b.disabled = false; b.textContent = 'Sign in'; } };
  $('sgo').onclick = run; $('spin').onkeydown = e => { if (e.key === 'Enter') run(); };
}
async function signOut() { const s = S.sess; S.sess = null; S.pages = []; S.queue = []; S.ks = []; S.back = null; if (s) post('api_drpSignOut', [s.token, s.dev]).catch(() => {}); await DB.clear().catch(() => {}); signIn('Signed out. Nothing is left on this phone.'); }
async function begin() {   // what was shared and not finished: photos together as pages, other files one by one after them
  let L = []; try { L = await DB.files(); } catch (e) { /* private mode */ }
  for (const x of L.filter(x => Date.now() - x.at > OLD)) await DB.del(x.k).catch(() => {});
  L = L.filter(x => Date.now() - x.at <= OLD).map(x => ({ k: x.k, f: new File([x.buf], x.name, { type: x.type }) }));
  const pics = L.filter(x => isPic(x.f)); S.queue = L.filter(x => !isPic(x.f)); S.pages = [];
  if (pics.length === 1 && !S.queue.length) { S.queue = pics; return next(); }   // one photo: read at once
  if (pics.length) { wait('Opening…'); return addPics(pics); }
  if (S.queue.length) return next();
  start('', /^(0|-1)$/.test(Q.get('shared') || '') ? 'The shared paper did not come through. Share it again, or pick it here.' : '');
}
(async function () {
  try { S.sess = (await DB.get('sess')) || null; } catch (e) { /* private mode: signs in each time */ }
  if (Q.has('shared')) history.replaceState(null, '', location.pathname);
  if (S.sess) begin(); else signIn();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
