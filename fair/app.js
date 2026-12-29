/* Regency Fair (owner 26 Dec 2026, 'jet speed'): fair order taking on the phone, works without internet.
   Everything the phone needs is kept in its own store (IndexedDB): the fair stock, parties, last fair orders, targets, photos,
   the order being taken (saved on every tap) and the orders waiting to send (outbox). The server is the Regency app (Fap.js). */
'use strict';
const VER = '2026-12-29d';
const Q = new URLSearchParams(location.search);
const API = Q.get('api') || 'https://script.google.com/macros/s/AKfycbwoCvLVjMpwo2BGd6uI_JyBPwTSpCSXsK3ePJZ4EWqN51uE-QhdabSFTRNRWLPjGd0Jbw/exec';
const TEST = Q.has('test');   // short timers for the checks before go-live
const T = TEST ? { bal: 1500, draft: 1500, out: 900 } : { bal: 15000, draft: 30000, out: 8000 };
const SZ = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'], WZ = ['28', '30', '32', '34', '36', '38', '40', '42', '44'];
const MARK = { '': 'Stock', EXTRA: 'Extra booking', 'EXTRA CORE': 'Extra booking (core)', BO: 'Back-order', 'AS ORDER': 'As order' };
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(Number(n) || 0).toLocaleString('en-IN');
const rs = n => '₹' + fmt(n);
const sum = a => (a || []).reduce((x, y) => x + (Number(y) || 0), 0);
const z9 = () => [0, 0, 0, 0, 0, 0, 0, 0, 0];
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no buzz */ } };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const ratioOf = q => { const nz = q.filter(x => x > 0); if (!nz.length) return ''; const g = nz.reduce(gcd); return nz.map(x => x / g).join(':'); };
const pid = () => 'P' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------------------------------------------------------------- the phone's own store */
const DB = (() => {
  let p; const open = () => p || (p = new Promise((ok, no) => { const r = indexedDB.open('regency-fair', 1);
    r.onupgradeneeded = () => ['kv', 'outbox', 'thumbs'].forEach(n => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); });
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const tx = (st, mode, f) => open().then(d => new Promise((ok, no) => { const t = d.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
  return { get: (s, k) => tx(s, 'readonly', o => o.get(k)), put: (s, k, v) => tx(s, 'readwrite', o => o.put(v, k)), del: (s, k) => tx(s, 'readwrite', o => o.delete(k)),
    all: s => tx(s, 'readonly', o => o.getAll()), keys: s => tx(s, 'readonly', o => o.getAllKeys()), clear: s => tx(s, 'readwrite', o => o.clear()) };
})();
const S = { sess: null, F: null, bal: null, ord: null, ob: [], recent: [], hist: [], net: true, ph: '', view: '' };
let saveChain = Promise.resolve();
const keepOrd = () => { S.ord.changed = Date.now(); const o = JSON.parse(JSON.stringify(S.ord)); saveChain = saveChain.then(() => DB.put('kv', o.prac ? 'pord' : 'ord', o)).catch(() => {}); };

/* ---------------------------------------------------------------- server calls (plain text POST: no preflight) */
async function post(fn, args, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 30000);
  try {
    const r = await fetch(API, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: fn, args: args }), signal: c.signal });
    const j = await r.json(); setNet(true);
    if (j.err) { const e = new Error(j.err); e.srv = 1; throw e; }
    return j.ok;
  } catch (e) { if (!e.srv) setNet(false); throw e; } finally { clearTimeout(t); }
}
async function call(fn, ...a) {
  try { return await post(fn, [S.sess.token, ...a]); } catch (e) {
    if (!(e.srv && /sign in|session has ended/i.test(e.message) && S.sess.dev)) throw e;
    const r = await post('api_fapResume', [S.sess.dev]);
    if (!r || r.error) { signOut(true); throw new Error('Please sign in again.'); }
    S.sess.token = r.token; S.sess.user = r.user; await DB.put('kv', 'sess', S.sess);
    return post(fn, [S.sess.token, ...a]);
  }
}
const realOrd = () => PR.on ? PR.real : S.ord;   // the open real order, also while practising
const status = () => ({ ph: S.ph, q: S.ob.length, open: realOrd() ? ordPcs(realOrd()) : 0, v: VER, net: S.net });
function setNet(on) { if (S.net !== on) { S.net = on; pill(); } }

/* ---------------------------------------------------------------- look */
document.head.insertAdjacentHTML('beforeend', '<style>' + [
  '.chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px}.chip{border:1px solid var(--line);border-radius:999px;padding:7px 12px;font-size:13px;font-weight:600;white-space:nowrap;background:#fff}.chip[aria-pressed=true]{background:var(--navy);color:#fff;border-color:var(--navy)}',
  '.in{width:100%;border:1.5px solid var(--grey);border-radius:12px;padding:13px 14px;font-size:17px}.in:focus{outline:none;border-color:var(--navy)}',
  '.pk{display:block;width:100%;text-align:left;border-bottom:1px solid var(--line);padding:12px 4px}.pk b{font-size:16px}',
  '.meter{height:8px;border-radius:4px;background:var(--band);overflow:hidden;margin-top:6px}.meter i{display:block;height:100%;background:var(--navy)}.meter.amb i{background:var(--amb)}.meter.grn i{background:var(--grn)}',
  '.hd{display:flex;gap:12px;align-items:center}.ph{width:84px;height:84px;border-radius:12px;object-fit:cover;background:var(--band);flex:none}.ph.s{width:44px;height:44px;border-radius:8px}',
  '.dz{font-size:26px;font-weight:700;letter-spacing:.02em}.tag{display:inline-block;border-radius:6px;padding:2px 7px;font-size:12px;font-weight:700;margin:4px 4px 0 0}',
  '.tag.rdy{background:var(--grng);color:var(--grn)}.tag.core{background:#ecebf8;color:var(--navy)}.tag.ao{background:var(--grng);color:var(--grn)}.tag.amb{background:var(--ambg);color:var(--amb)}.tag.red{background:#fdecec;color:var(--deep)}',
  '.set{margin:12px 0 10px}.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}',
  '.tile{position:relative;border:2px solid var(--navy);border-radius:16px;min-height:96px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none;touch-action:manipulation;background:#fff}',
  '.tile .s{font-size:20px;font-weight:700;color:var(--navy)}.tile .s small{font-size:12px;color:var(--mut);font-weight:600;margin-left:4px}.tile .q{font-size:30px;font-weight:700;line-height:1.1;min-height:33px}.tile .l{font-size:12px;color:var(--mut)}',
  '.tile.has{background:#f1f0fb}.tile.has .l{padding-left:30px}.tile.out{border-color:var(--grey);background:#f3f4f6}.tile.out .s{color:#8b8f99}.tile.out .l{color:#8b8f99;font-weight:600}',
  '.tile.ex{border-color:var(--amb)}.tile.ex .l{color:var(--amb);font-weight:700}.tile .bo{position:absolute;top:6px;right:6px;font-size:11px;font-weight:700;background:var(--ambg);color:var(--amb);border-radius:6px;padding:1px 5px}',
  '.tile:active{transform:scale(.97)}.tile .mn{position:absolute;bottom:4px;left:4px;width:32px;height:32px;border-radius:10px;background:#fff;border:1.5px solid var(--navy);color:var(--navy);font-size:22px;font-weight:700;line-height:28px;text-align:center}',
  '.tg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}.tg button{border:1px solid var(--line);border-radius:12px;padding:6px;text-align:center;background:#fff}.tg img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;background:var(--band)}.tg b{display:block;font-size:13px}',
  '.bt{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px}.bt div{border:1px solid var(--line);border-radius:12px;padding:8px 10px}.bt b{display:block;font-size:22px;color:var(--navy)}.bt span{font-size:12px;color:var(--mut)}',
  '.bar{position:fixed;left:0;right:0;bottom:0;z-index:30;background:#fff;border-top:1px solid var(--line);padding:8px 12px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -4px 16px rgba(18,18,18,.06)}',
  '.bar .in2{max-width:536px;margin:0 auto}.bar .tot{display:flex;justify-content:space-between;font-size:13px;color:var(--mut);margin-bottom:8px}.bar .tot b{color:var(--ink)}',
  '.bar .row{display:flex;gap:10px;align-items:center}.bar .btn{flex:1;padding:17px}.pad{height:150px}',
  '.banner{background:var(--ambg);color:var(--amb);border-radius:12px;padding:10px 12px;font-weight:600;margin-bottom:10px;display:flex;gap:8px;align-items:center}',
  '.rv{position:relative;overflow:hidden;border-bottom:1px solid var(--line)}.rv .in3{position:relative;z-index:1;display:flex;gap:10px;align-items:center;padding:10px 2px;background:#fff;touch-action:pan-y;transition:transform .15s}',
  '.rv.amb .in3{background:var(--ambg)}.rv .gone{position:absolute;inset:0;background:var(--deep);color:#fff;display:flex;align-items:center;justify-content:flex-end;padding-right:16px;font-weight:700}',
  'table.t{width:100%;border-collapse:collapse;font-size:13px}table.t th{text-align:left;color:var(--mut);font-weight:600;border-bottom:1px solid var(--line);padding:6px 4px}table.t td{border-bottom:1px solid var(--line);padding:6px 4px}table.t .n{text-align:right}',
  '.modal{position:fixed;inset:0;z-index:50;background:rgba(18,18,18,.45);display:flex;align-items:flex-end;justify-content:center}.modal .box{background:#fff;width:100%;max-width:560px;border-radius:18px 18px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom))}',
  '.modal .acts{display:flex;gap:10px;margin-top:14px}.modal .acts .btn{flex:1}',
  '.cam{position:fixed;inset:0;z-index:60;background:#000;display:flex;flex-direction:column}.cam video{flex:1;width:100%;object-fit:cover}.cam .frame{position:absolute;left:12%;right:12%;top:32%;height:22%;border:3px solid #fff;border-radius:14px}',
  '.cam .acts{display:flex;gap:10px;padding:14px}.toast{position:fixed;left:50%;bottom:170px;transform:translateX(-50%);background:var(--ink);color:#fff;border-radius:12px;padding:10px 14px;z-index:70;font-size:14px;display:flex;gap:12px;align-items:center;max-width:92vw}',
  '.toast button{color:#c8c4ff;font-weight:700}.lf{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.lf label{font-size:12px;color:var(--mut)}.lf input{width:100%;border:1px solid var(--grey);border-radius:8px;padding:8px;font-size:15px}',
  '.tabs{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;border-bottom:1px solid var(--line)}',
  '@media (min-width:700px){#app{max-width:900px}.bar .in2{max-width:876px}}'
].join('') + '</style>');

const app = () => $('app');
function topBar(title, sub, left, right) {
  return '<div class="top">' + (left || '<img class="logo" src="icons/icon-192.png" alt="">') + '<div class="t"><b>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div><span id="pill"></span>' + (right || '') + '</div>';
}
function pill() {
  const el = $('pill'); if (!el) return; const n = PR.on ? PR.out.filter(x => x.by === S.sess.user.id).length : S.ob.length;
  el.className = 'pill ' + (n ? 'wait' : 'ok');
  el.textContent = n ? (PR.on ? n : n + ' order' + (n > 1 ? 's' : '')) + ' waiting to send' + (S.net ? '' : ' · offline') : 'All sent ✓' + (S.net ? '' : ' · offline');
}
let toastT;
function toast(msg, undo) {
  const old = document.querySelector('.toast'); if (old) old.remove(); clearTimeout(toastT);
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button">Undo</button>' : '');
  if (undo) d.querySelector('button').onclick = () => { d.remove(); undo(); };
  document.body.appendChild(d); toastT = setTimeout(() => d.remove(), undo ? 6000 : 2800);
}
function modal(html, wire) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="box" role="dialog" aria-modal="true">' + html + '</div>';
  const close = () => m.remove(); m.addEventListener('click', e => { if (e.target === m) close(); });
  document.body.appendChild(m); wire(m, close); return m;
}
function ask(title, text, yes, no) {
  return new Promise(ok => modal('<h2>' + esc(title) + '</h2><p class="mut">' + esc(text) + '</p><div class="acts"><button type="button" class="btn ghost" data-n>' + esc(no || 'No') + '</button><button type="button" class="btn" data-y>' + esc(yes || 'Yes') + '</button></div>',
    (m, close) => { m.querySelector('[data-y]').onclick = () => { close(); ok(true); }; m.querySelector('[data-n]').onclick = () => { close(); ok(false); }; m.querySelector('[data-y]').focus(); }));
}
function askNum(title, val) {
  return new Promise(ok => modal('<h2>' + esc(title) + '</h2><input class="in" id="mnum" type="number" inputmode="numeric" min="0" style="margin-top:12px;font-size:28px;text-align:center" value="' + (val || '') + '"><div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Set</button></div>',
    (m, close) => { const i = m.querySelector('#mnum'); i.focus(); i.select();
      const go = () => { close(); ok(Math.max(0, Math.floor(Number(i.value) || 0))); };
      m.querySelector('[data-y]').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); }; m.querySelector('[data-n]').onclick = () => { close(); ok(null); }; }));
}

/* ---------------------------------------------------------------- fair data helpers */
const stOf = d => fd() && fd().st[d];   // [group, fit, MRP, source, flags (1 core, 2 extra allowed, 4 as order), size ratio, sizes loaded]
const kind = d => { const r = stOf(d); if (!r) return 'nf'; return r[4] & 4 ? 'ao' : r[4] & 1 ? 'core' : r[4] & 2 ? 'extra' : 'std'; };
const grpOf = d => { const r = stOf(d); if (r && r[0]) return r[0]; const g = fd().groups || {}; return ((g[d.slice(0, 4)] || g[d.slice(0, 2)] || [''])[0]) || 'Other'; };
const BOTTOM = () => { if (S.F._bt) return S.F._bt; const b = {}; Object.values(S.F.groups || {}).forEach(g => { if (/trouser|denim/i.test(g[1] || '')) b[String(g[0]).toUpperCase()] = 1; }); return (S.F._bt = b); };
const isBottom = d => !!(fd().bt && fd().bt[d]) || !!BOTTOM()[String(grpOf(d)).toUpperCase()] || /TROUSER|DENIM|JEAN/i.test(grpOf(d));
const mrpOf = d => { const r = stOf(d); return r ? r[2] : (fd().mrpX || {})[d] || 0; };
const party = code => (S.F.parties || []).find(p => p[0] === code);   // [code, name, zone, exec, target, ordered, last fair pcs, old bills [n, ₹] or 0]
function setOf(d, fit) {   // the fit's usual size set; an uploaded size ratio wins for its design
  const r = stOf(d), sets = fd().sets || {}, base = sets[String(fit || (r && r[1]) || '').toUpperCase()];
  if (r && r[5]) { const parts = String(r[5]).split(/[:\s,]+/).map(Number).filter(x => x >= 0 && isFinite(x)); if (parts.length) return spread(parts, base); }
  return base ? base.slice() : null;
}
function spread(parts, base) { const out = z9(), pos = base && base.filter(x => x > 0).length === parts.length ? base.map((x, i) => x > 0 ? i : -1).filter(i => i >= 0) : parts.map((x, i) => i); pos.forEach((p, j) => { if (p < 9) out[p] = parts[j] || 0; }); return out; }
function scaleTo(r, total) {   // size ratio x total pieces, largest share first
  const t = sum(r); if (!t || total <= 0) return z9(); const raw = r.map(q => q * total / t), out = raw.map(Math.floor); let left = total - sum(out);
  raw.map((q, i) => [q - Math.floor(q), i]).sort((a, b) => b[0] - a[0]).forEach(x => { if (left > 0 && r[x[1]] > 0) { out[x[1]]++; left--; } }); return out;
}
// stock left for a design on this phone: the server's balance less this phone's orders not yet in it, less this order's stock pieces
function leftOf(d) {
  if (PR.on) { const L = fd().left[d] ? fd().left[d].slice() : null, c = S.ord && S.ord.lines.find(l => l.d === d); if (L && c) c.q.forEach((q, i) => { L[i] -= q; }); return L; }   // practice: every order starts from the day's full stock
  const b = (S.bal && S.bal.left && S.bal.left[d]) || (S.F.left && S.F.left[d]); if (!b) return null; const L = b.slice(), t = S.bal ? S.bal.t : 0;
  const take = lines => lines.forEach(l => { if (l[0] === d && !l[4]) l[2].forEach((q, i) => { L[i] -= q; }); });
  S.ob.forEach(x => take(x.o.lines)); S.recent.forEach(x => { if (x.t > t) take(x.lines); });
  const cur = S.ord && S.ord.lines.find(l => l.d === d); if (cur) cur.q.forEach((q, i) => { L[i] -= q; });
  return L;
}
function bookedOf(code) {   // pieces booked by the party at this fair: server + this phone's waiting orders + this order
  let n = ((S.bal && S.bal.pty) || S.F.pty || {})[code] || 0; const t = S.bal ? S.bal.t : 0;
  S.ob.forEach(x => { if (x.o.code === code && !x.o.test) n += sum(x.o.lines.map(l => sum(l[2]))); });
  S.recent.forEach(x => { if (x.code === code && x.t > t) n += x.pcs; });
  if (S.ord && S.ord.code === code && !S.ord.test) n += ordPcs(S.ord);
  return n;
}
function extraUsed(d) {   // extra pieces booked for a design so far: the server's stock gone below zero, this phone's waiting orders, this order
  const b = (S.bal && S.bal.left && S.bal.left[d]) || (S.F.left && S.F.left[d]) || []; let n = sum(b.map(q => Math.max(0, -q)));
  const t = S.bal ? S.bal.t : 0; S.ob.forEach(x => x.o.lines.forEach(l => { if (l[0] === d && /EXTRA/.test(l[4])) n += sum(l[2]); }));
  S.recent.forEach(x => { if (x.t > t) x.lines.forEach(l => { if (l[0] === d && /EXTRA/.test(l[4])) n += sum(l[2]); }); });
  const c = S.ord && S.ord.lines.find(l => l.d === d); return n + (c ? sum(c.ex) : 0);
}
const linePcs = l => sum(l.q) + sum(l.ex) + sum(l.bo);
const ordPcs = o => sum(o.lines.map(linePcs));
const ordRs = o => sum(o.lines.map(l => linePcs(l) * mrpOf(l.d)));
function lastFor(code, d) {   // last fair pieces of this design, else of its family
  const L = (fd().last || {})[code]; if (!L) return null; const fam = S.F.fam || {}, f = fam[d];
  let hit = L.lines.filter(l => l[0] === d), via = '';
  if (!hit.length && f) { hit = L.lines.filter(l => fam[l[0]] === f); via = hit.length ? hit.map(l => l[0]).filter((x, i, a) => a.indexOf(x) === i).join(', ') : ''; }
  if (!hit.length) return null; const q = z9(); hit.forEach(l => l[2].forEach((x, i) => { q[i] += x; })); return { q: q, via: via };
}
async function thumb(img, d) {
  const id = (fd().ph || {})[d]; if (!id || !img) return; S.th = S.th || {};
  const src = S.th[id] || (S.th[id] = await DB.get('thumbs', id).catch(() => null)); if (src) { img.src = src; img.alt = d; }
}

/* ---------------------------------------------------------------- start */
(async function start() {
  try {
    const [sess, F, ord, bal, ob, hist, ph, recent] = await Promise.all(['sess', 'F', 'ord', 'bal'].map(k => DB.get('kv', k)).concat([DB.all('outbox'), DB.get('kv', 'hist'), DB.get('kv', 'ph'), DB.get('kv', 'recent')]));
    Object.assign(S, { sess: sess || null, F: F || null, ord: ord || null, bal: bal || null, ob: ob || [], hist: hist || [], recent: (recent || []).filter(x => Date.now() - x.t < 3600000) });
    S.ph = ph || ('ph' + Math.random().toString(36).slice(2, 8)); if (!ph) DB.put('kv', 'ph', S.ph);
  } catch (e) { /* private mode: works for this visit only */ }
  await prStart();
  if (!S.sess) signIn(); else if (S.ord && S.F && S.ord.fair === S.F.fair.name && (S.ord.code || S.ord.lines.length)) orderScreen(true); else prLand();
  setInterval(() => { if (S.ob.length) flush(); prFlush(); }, T.out); setInterval(balance, T.bal); setInterval(draft, T.draft);
  window.addEventListener('online', () => { flush(); prFlush(); if (S.view === 'phome') prHome(); balance(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { prTick(); if (S.view === 'phome') prHome(); flush(); prFlush(); balance(); } });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  flush(); prFlush(); balance();
})();

/* ---------------------------------------------------------------- sign in */
function signIn(msg) {
  S.view = 'signin';
  app().innerHTML = topBar('Regency Fair', 'Fair orders') + '<div class="wrap"><h1 style="margin:12px 0 4px">Sign in</h1><p class="mut sm">Same login ID and PIN as the Regency app.</p>' +
    '<label class="sm mut" for="sid">Login ID</label><input class="in" id="sid" autocomplete="username" autocapitalize="none" style="margin:4px 0 12px">' +
    '<label class="sm mut" for="spin">PIN</label><input class="in" id="spin" type="password" inputmode="numeric" autocomplete="current-password" style="margin:4px 0 16px">' +
    '<p class="warn sm" id="serr">' + esc(msg || '') + '</p><button type="button" class="btn" id="sgo">Sign in</button></div>';
  pill();
  const go = async () => {
    const b = $('sgo'); b.disabled = true; b.textContent = 'Signing in…'; $('serr').textContent = '';
    try {
      const r = await post('api_fapSignIn', [$('sid').value.trim(), $('spin').value.trim()]);
      if (!r || r.error) throw new Error((r && r.error) || 'Sign-in failed.');
      if (r.must) return newPin($('sid').value.trim(), $('spin').value.trim(), r.token, r.pl || 6);
      S.sess = { token: r.token, dev: r.dev, user: r.user }; await DB.put('kv', 'sess', S.sess); prLand(); if (!S.F) loadFair();
    } catch (e) { $('serr').textContent = S.net ? e.message : 'No internet. Sign in needs the internet once.'; b.disabled = false; b.textContent = 'Sign in'; }
  };
  $('sgo').onclick = go; $('spin').onkeydown = e => { if (e.key === 'Enter') go(); };
}
function newPin(id, old, token, pl) {   // owner 29 Dec: the PIN Mahesh gave works once; the person chooses their own here
  app().innerHTML = topBar('Regency Fair', 'Choose your own PIN') + '<div class="wrap"><h1 style="margin:12px 0 4px">Choose your own PIN</h1><p class="mut sm">' + pl + ' digits only you know. You sign in with it from now on.</p>' +
    '<label class="sm mut" for="np1">New PIN</label><input class="in" id="np1" type="password" inputmode="numeric" maxlength="' + pl + '" autocomplete="new-password" style="margin:4px 0 12px">' +
    '<label class="sm mut" for="np2">Same PIN again</label><input class="in" id="np2" type="password" inputmode="numeric" maxlength="' + pl + '" autocomplete="new-password" style="margin:4px 0 16px">' +
    '<p class="warn sm" id="nperr"></p><button type="button" class="btn" id="npgo">Save my PIN and sign in</button></div>';
  pill(); $('np1').focus();
  $('npgo').onclick = async () => { const a = $('np1').value.trim(), b2 = $('np2').value.trim(), e = $('nperr'), b = $('npgo');
    if (!new RegExp('^\\d{' + pl + '}$').test(a)) { e.textContent = 'The PIN must be ' + pl + ' digits.'; return; } if (a !== b2) { e.textContent = 'The two PINs are not the same.'; return; }
    b.disabled = true; b.textContent = 'Saving…'; e.textContent = '';
    try { const r = await post('api_setPin', [token, old, a]); if (!r || r.error) throw new Error((r && r.error) || 'Not saved.');
      const s = await post('api_fapSignIn', [id, a]); if (!s || s.error || s.must) throw new Error((s && s.error) || 'Sign in again.');
      S.sess = { token: s.token, dev: s.dev, user: s.user }; await DB.put('kv', 'sess', S.sess); prLand(); if (!S.F) loadFair(); toast('Your PIN is saved');
    } catch (er) { e.textContent = er.message; b.disabled = false; b.textContent = 'Save my PIN and sign in'; } };
}
async function signOut(expired) {
  if (!expired) { if (S.ob.length && !(await ask('Orders still waiting', S.ob.length + ' order(s) have not gone yet. Sign out anyway? They stay on this phone and go after the next sign-in.', 'Sign out', 'Stay'))) return;
    post('api_fapSignOut', [S.sess.token, S.sess.dev]).catch(() => {}); }
  prLeave(); if (!expired) { PR.ord = null; DB.del('kv', 'pord').catch(() => {}); } S.sess = null; await DB.del('kv', 'sess'); signIn(expired ? 'Please sign in again.' : '');
}

/* ---------------------------------------------------------------- home */
function home() {
  prLeave(); S.view = 'home'; const F = S.F, u = S.sess.user;
  let mine = '';
  if (F && F.me) {   // the salesman's own fair target: his parties' targets, booked so far and today
    const P = F.parties.filter(p => p[3] === F.me.name), tg = sum(P.map(p => p[4])), ex = ((S.bal && S.bal.ex) || F.ex || {})[F.me.name] || [0, 0];
    let loc = 0; S.ob.forEach(x => { if (!x.o.test && P.some(p => p[0] === x.o.code)) loc += sum(x.o.lines.map(l => sum(l[2]))); });
    const bk = ex[0] + loc, pc = tg ? Math.round(100 * bk / tg) : 0;
    mine = '<div class="card"><h3>Your parties at this fair</h3><p class="sm" style="margin:6px 0 0">' + (tg ? 'Target <b>' + fmt(tg) + '</b> pcs · booked <b>' + fmt(bk) + '</b> (' + pc + '%) · today <b>' + fmt(ex[1] + loc) + '</b>' : 'Booked <b>' + fmt(bk) + '</b> pcs · today <b>' + fmt(ex[1] + loc) + '</b> · no fair targets yet') + '</p>' +
      (tg ? '<div class="meter ' + (pc >= 100 ? 'grn' : pc < 50 ? 'amb' : '') + '"><i style="width:' + Math.min(100, pc) + '%"></i></div>' : '') + '</div>';
  }
  const H = S.hist.slice(0, 30);
  app().innerHTML = topBar(F ? F.fair.name : 'Regency Fair', F ? 'Loaded ' + F.at + ' · ' + Object.keys(F.st).length + ' designs' : 'No fair on this phone yet', '', '<button type="button" class="lnk" id="hmore" aria-label="More">⋯</button>') +
    '<div class="wrap">' + (F ? (prCan() ? '<div class="card"><h3>Fair practice</h3><p class="sm mut" style="margin:4px 0 10px">' + (prDays() ? 'Until the fair starts on ' + esc(dmy(prFair())) + ', book practice orders here.' : 'Opens for staff on ' + esc(dmy(prFirst())) + '. You can try it now.') + '</p><button type="button" class="btn' + (prDays() ? '' : ' ghost') + '" id="hprac">Open practice</button></div>' : '') +
      (S.ord && S.ord.fair === F.fair.name && S.ord.lines.length ? '<button type="button" class="btn ghost" id="hcarry" style="margin-bottom:12px">Carry on: ' + esc(S.ord.party) + ' · ' + fmt(ordPcs(S.ord)) + ' pcs</button>' : '') +
      '<button type="button" class="btn' + (prDays() ? ' ghost' : '') + '" id="hnew" style="padding:22px;font-size:19px;margin-bottom:12px">New ' + (prDays() ? 'real ' : '') + 'order</button>' : '<div class="band sm">Load the fair the evening before, on Wi-Fi. Orders then work without internet.</div>') +
    mine + '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><h3>Load fair</h3><span class="xs mut" id="lfst">' + (F ? 'Last loaded ' + esc(F.at) : '') + '</span></div>' +
    '<p class="sm mut" style="margin:6px 0 10px">Stock, parties, last fair orders, targets and photos onto this phone.</p>' +
    (F && F.fairs && F.fairs.length > 1 ? '<select class="in" id="hfair" style="margin-bottom:10px">' + F.fairs.map(n => '<option' + (n === F.fair.name ? ' selected' : '') + '>' + esc(n) + '</option>').join('') + '</select>' : '') +
    '<button type="button" class="btn ghost" id="hload">' + (F ? 'Load again' : 'Load fair') + '</button></div>' +
    (F && u.board ? '<button type="button" class="btn ghost" id="hbrd" style="margin-bottom:12px">Live board' + (u.see || u.ofc ? '' : ': your parties') + '</button>' : '') +
    (u.ofc || u.see ? '<button type="button" class="btn ghost" id="hofc" style="margin-bottom:12px">Office: fair stock, phones, Pratham Excel</button>' : '') +
    '<div class="card"><h3>Orders on this phone</h3>' + (H.length ? '<table class="t" style="margin-top:6px"><tbody>' + H.map(h => '<tr><td><b>' + esc(h.party) + '</b>' + (h.test ? ' <span class="tag amb">Test</span>' : '') + '<div class="xs mut">' + esc(h.at) + '</div></td><td class="n">' + fmt(h.pcs) + ' pcs</td><td class="n">' +
      (h.no ? '<span class="tag ao">No. ' + h.no + '</span>' + (h.hold ? '<div class="xs" style="color:var(--deep);font-weight:700">On hold: waits for Niraj</div>' : '') : h.err ? '<span class="tag red">' + esc(h.err) + '</span>' : '<span class="tag amb">Waiting</span>') + '</td></tr>').join('') + '</tbody></table>' : '<p class="sm mut">None yet.</p>') + '</div></div>';
  pill();
  if ($('hprac')) $('hprac').onclick = prHome; if ($('hcarry')) $('hcarry').onclick = () => orderScreen();
  if ($('hnew')) $('hnew').onclick = async () => { if (prDays() && !(await ask('A real order?', 'The fair has not started. A real order takes stock and goes to the office. For practice, use Open practice.', 'Real order', 'Back'))) return; partyPick(); };
  $('hload').onclick = () => loadFair($('hfair') ? $('hfair').value : (F ? F.fair.name : ''));
  if ($('hofc')) $('hofc').onclick = () => office('stock');
  if ($('hbrd')) $('hbrd').onclick = board;
  $('hmore').onclick = () => modal('<h2>' + esc(u.name) + '</h2><p class="mut sm">' + esc(u.role) + ' · app ' + VER + ' · phone ' + esc(S.ph) + '</p><div class="acts"><button type="button" class="btn ghost" data-o>Sign out</button><button type="button" class="btn" data-c>Close</button></div>',
    (m, close) => { m.querySelector('[data-c]').onclick = close; m.querySelector('[data-o]').onclick = () => { close(); signOut(); }; });
}
async function loadFair(name) {
  const st = t => { const el = $('lfst'); if (el) el.textContent = t; }, b = $('hload'); if (b) b.disabled = true;
  try {
    st('Loading the fair…'); const F = await call('api_fapLoad', name || '');
    if (!F || F.none) { st('No fair set up yet in the Regency app.'); if (b) b.disabled = false; return; }
    if (F.user) { S.sess.user = F.user; DB.put('kv', 'sess', S.sess); }
    const first = !S.F; F.bal = null; S.F = F; S.bal = { t: Date.now(), left: F.left, pty: F.pty, ex: F.ex, at: F.at };
    await DB.put('kv', 'F', F); await DB.put('kv', 'bal', S.bal);
    const have = new Set(await DB.keys('thumbs')), ids = [...new Set(Object.values(F.ph || {}))].filter(i => !have.has(i));
    let done = 0; const total = ids.length;
    const batch = async () => { while (ids.length) { const part = ids.splice(0, 24); const r = await call('api_fapThumbs', part).catch(() => ({}));
      for (const k of Object.keys(r || {})) await DB.put('thumbs', k, r[k]); done += part.length; st('Photos ' + done + ' / ' + total); } };
    await Promise.all([batch(), batch()]);
    if (S.view === 'home') { if (first) prLand(); else home(); } if (!PR.on) toast('Fair loaded: ' + plural(Object.keys(F.st).length, 'design') + ', ' + F.parties.length + ' parties');
  } catch (e) { st(S.net ? e.message : 'No internet: load the fair on Wi-Fi.'); if (b) b.disabled = false; }
}

/* ---------------------------------------------------------------- party */
function partyPick(card) {   // card: a practice round { no, t } (practice.js)
  S.view = 'party'; const F = PR.on ? { fair: { name: pt('cardOf', prShow(card.no)) }, parties: prParties() } : S.F, me = F.me ? F.me.name : '';
  app().innerHTML = topBar(PR.on ? pt('whichP') : 'Which party?', F.fair.name, '<button type="button" class="lnk" id="pback" aria-label="Back">‹</button>') +
    '<div class="wrap"><input class="in" id="pq" placeholder="' + (PR.on ? pt('findP') : 'Type part of the name or code') + '" autocomplete="off"><label class="sm" style="display:' + (PR.on ? 'none' : 'flex') + ';gap:8px;align-items:center;margin:10px 0"><input type="checkbox" id="ptest"> Test order (counts nowhere)</label><div id="pl"></div></div>';
  pill();
  const show = () => {
    const q = $('pq').value.trim().toUpperCase();
    const L = F.parties.filter(p => !q || String(p[1]).toUpperCase().includes(q) || String(p[0]).toUpperCase().includes(q))
      .sort((a, b) => ((b[3] === me) - (a[3] === me)) || (b[4] - a[4]) || String(a[1]).localeCompare(String(b[1]))).slice(0, 50);
    $('pl').innerHTML = L.length ? L.map(p => '<button type="button" class="pk" data-c="' + esc(p[0]) + '"><b>' + esc(p[1]) + '</b><div class="xs mut">' + esc(PR.on ? p[0] : p[3] || '') + (p[4] && !PR.on ? ' · target ' + fmt(p[4]) : '') + (PR.on ? '' : ' · last fair ' + fmt(p[6]) + ' pcs') + (!PR.on && bookedOf(p[0]) ? ' · booked ' + fmt(bookedOf(p[0])) : '') + '</div>' +
'</button>').join('') : '<p class="mut sm">' + (PR.on ? pt('noP') : 'No party matches.') + '</p>';
    $('pl').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const p = F.parties.find(x => x[0] === b.dataset.c);
      if (PR.on) { S.ord = { pid: 'PRAC' + pid(), prac: card.no, card: card.card, day: card.day, code: p[0], party: p[1], test: true, lines: [], cur: null, started: card.t, boOk: {} }; UNDO = []; keepOrd(); return orderScreen(); }
      S.ord = { pid: pid(), fair: F.fair.name, code: p[0], party: p[1], exec: p[3], test: $('ptest').checked, lines: [], cur: null, started: Date.now(), lastOpen: true, boOk: {} }; keepOrd(); orderScreen(); });
  };
  $('pq').oninput = show; $('pback').onclick = PR.on ? prHome : home; show(); $('pq').focus();
}

/* ---------------------------------------------------------------- order screen */
function meterHtml(o, review) {
  if (PR.on) return '<div id="omet" hidden></div>';
  const p = party(o.code) || [o.code, o.party, 0, o.exec, 0, 0, 0, 0], bk = bookedOf(o.code), tg = p[4], pc = tg ? Math.round(100 * bk / tg) : 0;
  const cls = tg ? (pc >= 100 ? 'grn' : review && pc < 50 ? 'amb' : '') : '';
  return '<div class="band" id="omet"><div class="sm">' + (tg ? 'Target <b>' + fmt(tg) + '</b> pcs · booked <b>' + fmt(bk) + '</b> (' + pc + '%)' : 'No fair target · booked <b>' + fmt(bk) + '</b> pcs') + ' · last fair <b>' + fmt(p[6]) + '</b></div>' +
    (tg ? '<div class="meter ' + cls + '"><i style="width:' + Math.min(100, pc) + '%"></i></div>' : '') +
'</div>';   // owner 29 Dec: no dues shown at the fair
}
function lastHtml(o) {
  if (PR.on) return '<div class="band sm">' + pt('cardOf', '<b>' + prShow(o.prac) + '</b>') + ' · ' + pt('listen') + '</div>';
  const L = (S.F.last || {})[o.code];
  if (!L) return '<div class="band xs mut">No order at an earlier fair in the app.</div>';
  const rsv = sum(L.lines.map(l => sum(l[2]) * mrpOf(l[0]))), G = {};
  L.lines.forEach(l => { const k = grpOf(l[0]) + ' · ' + (l[1] || '–'); G[k] = (G[k] || 0) + sum(l[2]); });
  const head = 'Last fair order · ' + esc(L.fair || S.F.prev) + ' · ' + esc(dmy(L.date)) + ' · <b>' + fmt(L.pcs) + '</b> pcs' + (rsv ? ' · ' + rs(rsv) : '');
  if (!o.lastOpen) return '<button type="button" class="band sm" id="olast" style="display:block;width:100%;text-align:left">' + head + ' <span class="lnk">▸</span></button>';
  return '<div class="band sm" id="olastbox"><button type="button" id="olast" style="display:block;width:100%;text-align:left;padding:0">' + head + ' <span class="lnk">▾</span></button>' +
    '<table class="t" style="margin-top:6px"><tbody>' + Object.keys(G).sort().map(k => '<tr><td>' + esc(k) + '</td><td class="n">' + fmt(G[k]) + '</td></tr>').join('') + '</tbody></table>' +
    '<div class="xs" style="margin-top:6px;max-height:180px;overflow:auto">' + L.lines.map(l => '<div><b>' + esc(l[0]) + '</b> ' + esc(l[1]) + ' · ' + szTxt(l[0], l[2]) + ' = ' + sum(l[2]) + '</div>').join('') + '</div></div>';
}
const lbl = (d, i) => isBottom(d) ? WZ[i] : SZ[i];
const szTxt = (d, q) => q.map((v, i) => v ? lbl(d, i) + (isBottom(d) ? '×' : '') + v : '').filter(Boolean).join(' ');   // waist sizes: 28×2, never '282'
const dmy = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? Number(m[3]) + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m[2] - 1] + ' ' + m[1] : String(s || ''); };
const plural = (n, w) => fmt(n) + ' ' + w + (n === 1 ? '' : 's');
function orderScreen(carry) {
  S.view = 'order'; const o = S.ord;
  app().innerHTML = topBar(o.party, (PR.on ? pt('prac') : (o.test ? 'TEST · ' : '') + S.F.fair.name), '<button type="button" class="lnk" id="oback" aria-label="Orders">‹</button>', '<button type="button" class="lnk" id="orev">Review ›</button>') +
    '<div class="wrap">' + (carry ? '<div class="banner" id="ocarry"><span style="flex:1">Carry on: this order was open' + (o.cur ? ' at ' + esc(o.cur) : '') + '. Nothing was lost.</span><button type="button" class="lnk" id="ocx" aria-label="Close">✕</button></div>' : '') +
    meterHtml(o) + '<div id="olw">' + lastHtml(o) + '</div><div id="odes"></div><div class="pad"></div></div>' +
    '<div class="bar"><div class="in2"><div class="tot" id="otot"></div><div class="row"><button type="button" class="lnk sm" id="otype">type</button><button type="button" class="btn" id="oscan">Scan next tag</button><button type="button" class="lnk sm" id="oundo">undo</button></div></div></div>';
  pill();
  $('oback').onclick = PR.on ? prHome : home; $('orev').onclick = review; $('oscan').onclick = scan; $('otype').onclick = typeBox; $('oundo').onclick = undo;
  if ($('ocx')) $('ocx').onclick = () => $('ocarry').remove();
  wireLast(); design(); totals();
}
function wireLast() { const b = $('olast'); if (b) b.onclick = () => { S.ord.lastOpen = !S.ord.lastOpen; keepOrd(); $('olw').innerHTML = lastHtml(S.ord); wireLast(); }; }
function totals() {
  const o = S.ord, el = $('otot'); if (!el) return; const L = o.lines.filter(l => linePcs(l));
  el.innerHTML = '<span><b>' + L.length + '</b> design' + (L.length === 1 ? '' : 's') + ' · <b>' + fmt(ordPcs(o)) + '</b> pcs</span><b>' + rs(ordRs(o)) + '</b>';
  const m = $('omet'); if (m) m.outerHTML = meterHtml(o);
}
function design() {
  const o = S.ord, box = $('odes'); if (!box) return;
  if (!o.cur) { box.innerHTML = '<div class="card" style="text-align:center;padding:28px 12px"><h2>Scan the first tag</h2><p class="mut sm">Tap Scan next tag below, or type the design code.</p></div>'; return; }
  const d = o.cur, l = o.lines.find(x => x.d === d), r = stOf(d), k = kind(d), fit = l.fit, set = setOf(d, fit), L = leftOf(d), orig = r ? r[6] : z9();
  const last = lastFor(o.code, d), show = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => orig[i] > 0 || (set && set[i] > 0) || linePcs({ q: [l.q[i]], ex: [l.ex[i]], bo: [l.bo[i]] }));
  const idx = show.length ? show : [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const tag = { core: '<span class="tag core">Core · extra booking allowed</span>', extra: '<span class="tag core">Extra order allowed</span>', ao: '<span class="tag ao">As order · no limit</span>', nf: '<span class="tag red">Not in this fair</span>', std: '' }[k];
  const rdy = !PR.on && S.F && S.F.rdy && S.F.rdy[d] ? '<span class="tag rdy">Ready ' + fmt(S.F.rdy[d]) + ' pcs</span>' : '';   // owner 27 Dec: packed at Royalex, sell it first
  const tile = i => {
    const n = l.q[i] + l.ex[i] + l.bo[i], lf = L ? L[i] : null, out = k === 'std' || k === 'nf' ? (lf != null && lf <= 0) : false, exS = (k === 'core' || k === 'extra') && lf != null && lf <= 0, sub = isBottom(d) ? SZ[i] : '';
    return { cls: 'tile' + (n ? ' has' : '') + (out ? ' out' : '') + (exS || l.ex[i] ? ' ex' : ''), aria: lbl(d, i) + ', ' + n + ' booked', html: (n ? '<span class="mn" data-m="1" role="button" aria-label="One less ' + lbl(d, i) + '">−</span>' : '') + (l.bo[i] ? '<span class="bo">BO ' + l.bo[i] + '</span>' : '') +
      '<span class="s">' + lbl(d, i) + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="q">' + (n || '') + '</span><span class="l">' +
      (k === 'ao' ? 'as order' : lf == null ? '' : out ? 'out · 0 left' : exS ? 'extra' + (l.ex[i] ? ' ' + l.ex[i] : '') : lf + ' left') + '</span>' };
  };
  const info = 'This design: <b>' + linePcs(l) + '</b> pcs' + (rcOf(l) ? ' <span class="tag amb">ratio changed</span>' : '') + (mrpOf(d) ? ' · ' + rs(linePcs(l) * mrpOf(d)) : '') + (sum(l.bo) ? ' · <span class="tag amb">back-order ' + sum(l.bo) + '</span>' : '') + (sum(l.ex) ? ' · <span class="tag amb">extra ' + sum(l.ex) + '</span>' : '') +
    ' <span class="xs mut">· tap = +1, − = one less, long-press = type a number</span>';
  const g = $('otiles'), key = d + '|' + fit + '|' + idx.join();
  if (g && g.dataset.key === key) {   // same design on screen: change the tiles in place, so a tap under way is never lost to a redraw
    idx.forEach(i => { const b = g.querySelector('[data-i="' + i + '"]'), t = tile(i); if (b.className !== t.cls) b.className = t.cls; b.setAttribute('aria-label', t.aria); if (b.innerHTML !== t.html) b.innerHTML = t.html; });
    $('oinf').innerHTML = info; return;
  }
  box.innerHTML = '<div class="card"><div class="hd"><img class="ph" id="oph" alt=""><div style="min-width:0"><div class="dz">' + esc(d) + '</div><div class="sm mut">' + esc(grpOf(d)) + ' · ' + esc(fit || '–') + (mrpOf(d) ? ' · ' + rs(mrpOf(d)) : '') + '</div>' +
    '<div class="sm">' + (last ? 'Last fair: <b>' + sum(last.q) + '</b> pcs (' + ratioOf(last.q) + ')' + (last.via ? ' <span class="xs mut">same family: ' + esc(last.via) + '</span>' : '') : PR.on ? '' : '<span class="mut">Last fair: none</span>') + '</div>' + rdy + tag + '</div></div>' +
    '<button type="button" class="btn ghost set" id="oset"' + (set ? '' : ' disabled') + '>+1 SET' + (set ? ' <span class="sm">(' + szTxt(d, set) + ')</span>' : '') + '</button>' +
    '<div class="tiles" id="otiles" data-key="' + esc(key) + '">' + idx.map(i => { const t = tile(i); return '<button type="button" class="' + t.cls + '" data-i="' + i + '" aria-label="' + t.aria + '">' + t.html + '</button>'; }).join('') +
    '</div><p class="sm" style="margin:10px 0 0" id="oinf">' + info + '</p></div>';
  thumb($('oph'), d);
  $('oset').onclick = () => { if (set) addMany(set); };
  wireTiles($('otiles'));
}
function wireTiles(g) {
  let tm = null, long = false, startY = 0;
  g.addEventListener('pointerdown', e => { const b = e.target.closest('.tile'); if (!b) return; long = false; startY = e.clientY;
    tm = setTimeout(async () => { long = true; buzz(30); const i = +b.dataset.i, l = S.ord.lines.find(x => x.d === S.ord.cur), n = await askNum(lbl(S.ord.cur, i) + ': how many pieces?', l.q[i] + l.ex[i] + l.bo[i]); if (n != null) setSize(i, n); }, 480); });
  const stop = () => { clearTimeout(tm); tm = null; };
  g.addEventListener('pointermove', e => { if (Math.abs(e.clientY - startY) > 12) stop(); });
  g.addEventListener('pointerup', stop); g.addEventListener('pointercancel', stop); g.addEventListener('contextmenu', e => e.preventDefault());
  g.addEventListener('click', e => { const b = e.target.closest('.tile'); if (!b) return; if (long) { long = false; return; } if (e.target.closest('[data-m]')) return less(+b.dataset.i); addMany(z9().map((x, i) => i === +b.dataset.i ? 1 : 0)); });
}
// 'ratio changed' (owner 29 Dec): a line whose sizes are no longer whole sets of the fit's usual set, for that line only
function rcOf(l) { const s = setOf(l.d, l.fit), q = l.q.map((v, i) => v + l.ex[i] + l.bo[i]); if (!s || !sum(s) || !sum(q)) return false; const k = sum(q) / sum(s); return !Number.isInteger(k) || q.some((v, i) => v !== s[i] * k); }
function less(i) {   // one piece off a size: back-order first, then extra, then stock
  const l = S.ord.lines.find(x => x.d === S.ord.cur); if (!l || !(l.q[i] + l.ex[i] + l.bo[i])) return; snap();
  if (l.bo[i]) l.bo[i]--; else if (l.ex[i]) l.ex[i]--; else l.q[i]--; buzz(15); keepOrd(); design(); totals();
}
let UNDO = [];
const snap = () => { UNDO.push(JSON.stringify(S.ord.lines)); if (UNDO.length > 40) UNDO.shift(); };
function undo() { if (!UNDO.length) return toast('Nothing to undo'); S.ord.lines = JSON.parse(UNDO.pop()); if (!S.ord.lines.some(l => l.d === S.ord.cur)) S.ord.cur = S.ord.lines.length ? S.ord.lines[S.ord.lines.length - 1].d : null; keepOrd(); design(); totals(); buzz(15); }
// add pieces per size: stock first; past the balance core / marked designs book 'extra', as-order designs have no limit, others ask for a back-order
async function addMany(add) {
  const o = S.ord, d = o.cur, l = o.lines.find(x => x.d === d), k = kind(d), L = leftOf(d), plan = z9(), over = z9();
  add.forEach((n, i) => { if (!n) return; if (k === 'ao' || k === 'nf' || !L) { plan[i] = n; return; } const t = Math.max(0, Math.min(n, L[i])); plan[i] = t; over[i] = n - t; });
  snap();
  plan.forEach((n, i) => { l.q[i] += n; });
  if (sum(over) && (k === 'core' || k === 'extra')) {   // owner 29 Dec: core / marked designs book extra up to the pieces set for the design; past that, a back-order
    const cap = stOf(d) && stOf(d)[7] > 0 ? stOf(d)[7] : -1;
    if (cap > 0) { let room = Math.max(0, cap - extraUsed(d)); over.forEach((n, i) => { const t = Math.min(n, room); l.ex[i] += t; room -= t; over[i] = n - t; }); if (sum(over)) toast('Extra for ' + d + ' is used up (' + cap + ' pcs): the rest asks for a back-order'); }
    else { over.forEach((n, i) => { l.ex[i] += n; }); over.fill(0); }
  }
  if (sum(over)) {
    {
      const need = over.map((n, i) => n && !o.boOk[d + '|' + i] ? lbl(d, i) : '').filter(Boolean); buzz([40, 60, 40]);
      let yes = true; if (need.length) { keepOrd(); design(); totals(); yes = await ask('Out · 0 left in ' + need.join(', '), 'Book as back-order? It goes to the office marked back-order.', 'Book as back-order', 'No'); }
      if (yes) over.forEach((n, i) => { if (n) { l.bo[i] += n; o.boOk[d + '|' + i] = 1; } });
    }
  }
  if (!sum(over)) buzz(15);
  keepOrd(); design(); totals();
}
async function setSize(i, n) {
  const l = S.ord.lines.find(x => x.d === S.ord.cur); snap(); const keep = UNDO.length; l.q[i] = 0; l.ex[i] = 0; l.bo[i] = 0;
  await addMany(z9().map((x, j) => j === i ? n : 0)); if (UNDO.length > keep) UNDO.splice(keep, 1);   // one undo step for the whole change
}
function openDesign(raw, how) {   // how: 'scan' = read off a tag (counted in practice)
  const o = S.ord, code = String(raw || '').trim().toUpperCase().replace(/\s+/g, ''); if (!code) return;
  const d = stOf(code) ? code : stOf(code.slice(0, 8)) ? code.slice(0, 8) : '';
  if (!d) {
    buzz([40, 60, 40]); const dd = code.slice(0, 8);
    modal('<h2>Not in this fair</h2><p class="mut">' + esc(code) + ' is not in the fair stock. Check the code, or order it anyway (marked for the office).</p><div class="acts"><button type="button" class="btn ghost" data-n>Scan again</button><button type="button" class="btn" data-y>Order anyway</button></div>',
      (m, close) => { m.querySelector('[data-n]').onclick = () => { close(); scan(); }; m.querySelector('[data-y]').onclick = () => { close(); pick(dd, code, how); }; });
    return;
  }
  pick(d, code, how);
}
function pick(d, scanTxt, how) {
  const o = S.ord; let l = o.lines.find(x => x.d === d); const r = stOf(d);
  if (!l) { l = { d: d, fit: r ? String(r[1] || '').toUpperCase() : '', q: z9(), ex: z9(), bo: z9(), scan: String(scanTxt || d).slice(0, 30), how: how || '', at: Date.now() }; o.lines.push(l); }
  o.cur = d; o.lastOpen = false; keepOrd(); buzz(15);
  if (S.view !== 'order') orderScreen(); else { $('olw').innerHTML = lastHtml(o); wireLast(); design(); totals(); window.scrollTo(0, 0); }
}
function typeBox() {   // owner 29 Dec: the tag will not scan -> the last 3 digits, then pick by photo
  modal('<h2>Last 3 digits of the design</h2><input class="in" id="tq" autocomplete="off" inputmode="numeric" style="margin-top:10px;font-size:26px;text-align:center;letter-spacing:.15em"><button type="button" class="lnk xs" id="tabc" style="margin-top:6px">Type letters too</button><div id="tl" class="tg"></div><div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Open</button></div>',
    (m, close) => { const i = m.querySelector('#tq'), tl = m.querySelector('#tl'); i.focus();
      m.querySelector('#tabc').onclick = () => { i.setAttribute('inputmode', 'text'); i.style.textTransform = 'uppercase'; i.blur(); i.focus(); };
      i.oninput = () => { const q = i.value.trim().toUpperCase(); const K = Object.keys(fd().st);
        const L = q.length < 2 ? [] : K.filter(d => d.endsWith(q)).concat(K.filter(d => !d.endsWith(q) && d.includes(q))).slice(0, 12);
        tl.innerHTML = L.map(d => '<button type="button" data-d="' + esc(d) + '"><img data-th="' + esc(d) + '" alt=""><b>' + esc(d) + '</b><span class="xs mut">' + esc(grpOf(d)) + ' · ' + esc(stOf(d)[1]) + '</span>' + (!PR.on && S.F.rdy && S.F.rdy[d] ? '<span class="tag rdy">Ready ' + fmt(S.F.rdy[d]) + '</span>' : '') + '</button>').join('') || (q.length >= 2 ? '<p class="mut sm">No design ends with ' + esc(q) + '.</p>' : '');
        tl.querySelectorAll('img[data-th]').forEach(im => thumb(im, im.dataset.th));
        tl.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { close(); openDesign(b.dataset.d); }); };
      const go = () => { const v = i.value.trim().toUpperCase(), K = Object.keys(fd().st), hit = /^\d+$/.test(v) ? K.filter(d => d.endsWith(v)) : []; if (hit.length === 1) { close(); return openDesign(hit[0]); } if (hit.length > 1) return toast('More than one design: tap its photo'); close(); openDesign(v); };
      m.querySelector('[data-y]').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); }; m.querySelector('[data-n]').onclick = close; });
}
async function scan() {
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices) return typeBox();
  let stream, alive = true; const c = document.createElement('div'); c.className = 'cam';
  c.innerHTML = '<video playsinline muted autoplay></video><div class="frame"></div><div class="acts"><button type="button" class="btn ghost" data-t>Type instead</button><button type="button" class="btn" data-x>Close</button></div>';
  document.body.appendChild(c);
  const end = () => { alive = false; if (stream) stream.getTracks().forEach(t => t.stop()); c.remove(); };
  c.querySelector('[data-x]').onclick = end; c.querySelector('[data-t]').onclick = () => { end(); typeBox(); };
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); const v = c.querySelector('video'); v.srcObject = stream; await v.play();
    const fm = await BarcodeDetector.getSupportedFormats(), det = new BarcodeDetector({ formats: ['code_128', 'code_39', 'ean_13', 'qr_code', 'code_93', 'itf', 'upc_a', 'data_matrix'].filter(f => fm.includes(f)) });
    const loop = async () => { if (!alive) return; try { const r = await det.detect(v); if (r.length && r[0].rawValue) { end(); openDesign(r[0].rawValue, 'scan'); return; } } catch (e) { /* next frame */ } setTimeout(loop, 120); };
    loop();
  } catch (e) { end(); typeBox(); }
}

/* ---------------------------------------------------------------- review */
function review() {
  S.view = 'review'; const o = S.ord, L = o.lines.filter(l => linePcs(l)), sets = fd().sets || {};
  const byFit = {}; L.forEach(l => { const f = l.fit || '–', x = byFit[f] || (byFit[f] = z9()); l.q.forEach((q, i) => { x[i] += q + l.ex[i] + l.bo[i]; }); });
  const share = q => { const t = sum(q); return q.map(x => t ? x / t : 0); };
  const off = l => { const s = setOf(l.d, l.fit); if (!s || !sum(s)) return false; const a = share(l.q.map((q, i) => q + l.ex[i] + l.bo[i])), b = share(s); return sum(a.map((x, i) => Math.abs(x - b[i]))) / 2 > 0.25; };
  const last = (fd().last || {})[o.code], G = {}; L.forEach(l => { const k = grpOf(l.d) + ' · ' + (l.fit || '–'); (G[k] = G[k] || [0, 0])[1] += linePcs(l); });
  if (last) last.lines.forEach(l => { const k = grpOf(l[0]) + ' · ' + (l[1] || '–'); (G[k] = G[k] || [0, 0])[0] += sum(l[2]); });
  const fitRows = Object.keys(byFit).sort().map(f => { const q = byFit[f], s = sets[f]; return '<tr><td><b>' + esc(f) + '</b></td><td>' + q.map((v, i) => v ? SZ[i] + v : '').filter(Boolean).join(' ') + '</td><td class="n"><b>' + (ratioOf(q) || '–') + '</b></td><td class="n mut">' + (s ? ratioOf(s) : '–') + '</td></tr>'; }).join('');
  app().innerHTML = topBar('Review · ' + o.party, (PR.on ? pt('prac') + ' · ' : o.test ? 'TEST · ' : '') + L.length + ' designs · ' + fmt(ordPcs(o)) + ' pcs · ' + rs(ordRs(o)), '<button type="button" class="lnk" id="rback" aria-label="Back to order">‹</button>') +
    '<div class="wrap">' + meterHtml(o, true) +
    (PR.on ? '' : '<div class="card"><h3>Against last fair</h3><table class="t" style="margin-top:6px"><thead><tr><th>Group · fit</th><th class="n">Last fair</th><th class="n">Now</th></tr></thead><tbody>' +
      (Object.keys(G).sort().map(k => '<tr><td>' + esc(k) + '</td><td class="n">' + fmt(G[k][0]) + '</td><td class="n"><b>' + fmt(G[k][1]) + '</b></td></tr>').join('') || '<tr><td colspan="3" class="mut">Nothing yet.</td></tr>') +
      '<tr><td><b>Total</b></td><td class="n"><b>' + fmt(last ? last.pcs : 0) + '</b></td><td class="n"><b>' + fmt(ordPcs(o)) + '</b></td></tr></tbody></table></div>') +
    '<div class="card"><h3>Size ratio by fit</h3><table class="t" style="margin-top:6px"><thead><tr><th>Fit</th><th>Pieces</th><th class="n">Ratio</th><th class="n">Usual</th></tr></thead><tbody>' + (fitRows || '<tr><td colspan="4" class="mut">Nothing yet.</td></tr>') + '</tbody></table>' +
      '<p class="xs mut" style="margin:6px 0 0">Amber rows: sizes far from the fit\'s usual set. Swipe a row left to remove it; tap to change sizes.</p></div>' +
    '<div class="card" id="rlist" style="padding:4px 10px">' + (L.length ? L.map(l => {
      const q = l.q.map((v, i) => v + l.ex[i] + l.bo[i]);
      return '<div class="rv' + (off(l) ? ' amb' : '') + '" data-d="' + esc(l.d) + '"><div class="gone">Remove</div><div class="in3"><img class="ph s" data-th="' + esc(l.d) + '" alt=""><div style="flex:1;min-width:0"><b>' + esc(l.d) + '</b> <span class="xs mut">' + esc(grpOf(l.d)) + ' · ' + esc(l.fit || '–') + '</span>' +
        '<div class="xs">' + szTxt(l.d, q) + (ratioOf(q) ? ' = <b>' + ratioOf(q) + '</b>' : '') + '</div>' +
        (sum(l.ex) ? '<span class="tag amb">extra ' + sum(l.ex) + '</span>' : '') + (sum(l.bo) ? '<span class="tag amb">back-order ' + sum(l.bo) + '</span>' : '') + (kind(l.d) === 'ao' ? '<span class="tag ao">as order</span>' : '') + (kind(l.d) === 'nf' ? '<span class="tag red">not in fair list</span>' : '') +
        '</div><div style="text-align:right"><b>' + linePcs(l) + '</b><div class="xs mut">' + rs(linePcs(l) * mrpOf(l.d)) + '</div></div></div></div>';
    }).join('') : '<p class="mut sm" style="padding:10px 0">No designs yet.</p>') + '</div>' +
    '<p class="xs mut">' + (PR.on ? pt('nextSee') : 'Nothing goes to the party. The order goes to the office.') + '</p><div class="pad"></div></div>' +
    '<div class="bar"><div class="in2"><div class="tot"><span><b>' + L.length + '</b> design' + (L.length === 1 ? '' : 's') + ' · <b>' + fmt(ordPcs(o)) + '</b> pcs</span><b>' + rs(ordRs(o)) + '</b></div><div class="row"><button type="button" class="btn" id="rsave"' + (L.length ? '' : ' disabled') + '>' + (PR.on ? pt('finish') : 'Save order') + '</button></div></div></div>';
  pill();
  document.querySelectorAll('img[data-th]').forEach(i => thumb(i, i.dataset.th));
  $('rback').onclick = () => orderScreen(); $('rsave').onclick = saveOrder;
  document.querySelectorAll('.rv').forEach(swipe);
}
function swipe(row) {
  const inner = row.querySelector('.in3'); let x0 = null, dx = 0, moved = false;
  inner.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; moved = false; inner.style.transition = 'none'; try { inner.setPointerCapture(e.pointerId); } catch (er) { /* old phone */ } });
  inner.addEventListener('pointermove', e => { if (x0 == null) return; dx = Math.min(0, e.clientX - x0); if (dx < -8) { moved = true; inner.style.transform = 'translateX(' + dx + 'px)'; } });
  const up = () => { if (x0 == null) return; x0 = null; inner.style.transition = '';
    if (dx < -90) { inner.style.transform = 'translateX(-100%)'; const d = row.dataset.d, o = S.ord, i = o.lines.findIndex(l => l.d === d), gone = o.lines[i];
      setTimeout(() => { o.lines.splice(i, 1); if (o.cur === d) o.cur = null; keepOrd(); buzz(15); review();
        toast('Removed ' + d, () => { o.lines.splice(i, 0, gone); keepOrd(); review(); }); }, 160); }
    else inner.style.transform = ''; };
  inner.addEventListener('pointerup', up); inner.addEventListener('pointercancel', up);
  inner.addEventListener('click', () => { if (moved) return; S.ord.cur = row.dataset.d; keepOrd(); orderScreen(); });
}
let saving = false;
async function saveOrder() { if (saving || !S.ord) return; saving = true; try { await saveOrder1(); } finally { saving = false; } }   // two quick taps = one order
async function saveOrder1() {
  if (PR.on || S.ord.prac) return prFinish();   // a practice order never goes near the real ones
  const o = S.ord, lines = [];
  o.lines.forEach(l => { const r = stOf(l.d), src = r ? r[3] : 'Not in list', k = kind(l.d); if (rcOf(l)) l.scan = String(l.scan || l.d).slice(0, 26) + '|RC';
    if (sum(l.q)) lines.push([l.d, l.fit, l.q.slice(), l.scan, k === 'ao' ? 'AS ORDER' : '', src]);
    if (sum(l.ex)) lines.push([l.d, l.fit, l.ex.slice(), l.scan, k === 'core' ? 'EXTRA CORE' : 'EXTRA', src]);
    if (sum(l.bo)) lines.push([l.d, l.fit, l.bo.slice(), l.scan, 'BO', src]); });
  if (!lines.length) return;
  const item = { pid: o.pid, fair: o.fair, o: { pid: o.pid, code: o.code, test: !!o.test, lines: lines }, party: o.party, at: new Date().toISOString() };
  const pcs = sum(lines.map(l => sum(l[2])));
  let kept = true; await DB.put('outbox', o.pid, item).catch(() => { kept = false; }); S.ob.push(item);
  S.hist.unshift({ pid: o.pid, party: o.party, pcs: pcs, test: !!o.test, at: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }); S.hist = S.hist.slice(0, 60); await DB.put('kv', 'hist', S.hist);
  S.ord = null; UNDO = []; await saveChain; await DB.del('kv', 'ord'); buzz([20, 40, 20]);
  home(); toast(kept ? 'Saved on this phone · ' + fmt(pcs) + ' pcs · sending' : 'This phone is full: keep the app open until the order is sent'); flush();
}

/* ---------------------------------------------------------------- background: outbox, draft copy, live balance */
let flushing = false;
async function flush() {
  if (flushing || !S.sess || !S.ob.length) return; flushing = true;
  try {
    for (const it of S.ob.slice()) {
      let r; try { r = await call('api_fapSave', it.fair, it.o, status()); } catch (e) { if (!e.srv) break; r = { error: e.message }; }
      const h = S.hist.find(x => x.pid === it.pid);
      if (r && r.error) { if (h) h.err = r.error; it.err = r.error; await DB.put('outbox', it.pid, it); continue; }
      await DB.del('outbox', it.pid); S.ob = S.ob.filter(x => x.pid !== it.pid);
      S.recent.push({ t: Date.now(), code: it.o.code, pcs: it.o.test ? 0 : sum(it.o.lines.map(l => sum(l[2]))), lines: it.o.test ? [] : it.o.lines }); DB.put('kv', 'recent', S.recent);
      if (h) { h.no = r.no; h.hold = r.hold || ''; delete h.err; }
      if (r.hold) toast('Order ' + r.no + ' saved · on hold: waits for Niraj or the owner');   // Hold supply v2 (owner 27 Dec): the party is on hold
    }
    await DB.put('kv', 'hist', S.hist);
  } finally { flushing = false; pill(); if (S.view === 'home') home(); }
}
async function draft() {
  const o = realOrd(); if (!o || o.prac || !S.sess || !o.lines.length || (o.drafted && o.drafted >= o.changed)) return;
  const at = Date.now(), lines = [];
  o.lines.forEach(l => { if (sum(l.q)) lines.push([l.d, l.fit, l.q, l.scan, '', '']); if (sum(l.ex)) lines.push([l.d, l.fit, l.ex, l.scan, 'EXTRA', '']); if (sum(l.bo)) lines.push([l.d, l.fit, l.bo, l.scan, 'BO', '']); });
  try { await call('api_fapDraft', o.fair, { pid: o.pid, code: o.code, party: o.party, lines: lines }, status()); if (realOrd() === o) { o.drafted = at; DB.put('kv', 'ord', JSON.parse(JSON.stringify(o))).catch(() => {}); } } catch (e) { /* next time */ }
}
async function balance() {
  if (!S.sess || !S.F || document.hidden) return; const t = Date.now();
  try {
    const b = await call('api_fapBalance', S.F.fair.name, status()); if (!b || !b.left) return;
    S.bal = { t: t, left: b.left, pty: b.pty, ex: b.ex, at: b.at }; S.recent = S.recent.filter(x => x.t > t - 60000); DB.put('kv', 'bal', S.bal).catch(() => {});
    if (S.view === 'order') { design(); totals(); } else if (S.view === 'home') home();
  } catch (e) { /* the last copy stays in use */ }
}

/* ---------------------------------------------------------------- Live board (owner 29 Dec): owner + Niraj everything with MRP value; a salesman his parties, pieces only */
async function board() {
  S.view = 'board'; const draw = async () => { if (S.view !== 'board') return; const box = $('bbox'); if (!box) return;
    try { const d = await call('api_fr3Board', S.F.fair.name), T = d.tot, pc = T.target ? Math.round(100 * T.pcs / T.target) : 0, F = d.full;
      const tb = (h, rows) => '<table class="t"><thead><tr>' + h.map((x, i) => '<th' + (i ? ' class="n"' : '') + '>' + x + '</th>').join('') + '</tr></thead><tbody>' + (rows.join('') || '<tr><td class="mut" colspan="' + h.length + '">Nothing yet.</td></tr>') + '</tbody></table>';
      box.innerHTML = '<p class="xs mut">Updated ' + esc(d.at) + ' · every minute</p><div class="bt"><div><span>Booked</span><b>' + fmt(T.pcs) + '</b><span>' + (T.target ? 'of ' + fmt(T.target) + ' · ' + pc + '%' : 'pcs') + '</span></div>' + (F ? '<div><span>MRP value</span><b>' + rs(T.rs) + '</b><span>' + fmt(T.orders) + ' orders</span></div>' : '') + '<div><span>Parties</span><b>' + fmt(T.parties) + '</b><span>ordered</span></div><div><span>Today</span><b>' + fmt(T.today) + '</b><span>pcs</span></div></div>' +
        (T.target ? '<div class="meter ' + (pc >= 100 ? 'grn' : '') + '"><i style="width:' + Math.min(100, pc) + '%"></i></div>' : '') +
        (F || d.ex.length > 1 ? '<div class="card"><h3>By salesman</h3>' + tb(['Salesman', 'Target', 'Booked'].concat(F ? ['₹'] : []), d.ex.map(e => '<tr><td>' + esc(e[0]) + '</td><td class="n">' + fmt(e[1]) + '</td><td class="n"><b>' + fmt(e[2]) + '</b></td>' + (F ? '<td class="n">' + fmt(e[3]) + '</td>' : '') + '</tr>')) + '</div>' : '') +
        '<div class="card"><h3>Parties</h3>' + tb(['Party', 'Target', 'Booked', 'Today'], d.parties.slice(0, 200).map(p => '<tr><td>' + esc(p[1]) + '</td><td class="n">' + (p[3] ? fmt(p[3]) : '–') + '</td><td class="n"><b>' + fmt(p[4]) + '</b></td><td class="n">' + (p[6] ? fmt(p[6]) : '') + '</td></tr>')) + '</div>' +
        '<div class="card"><h3>By category</h3>' + tb(['Category', 'Pcs'].concat(F ? ['₹'] : []), d.cats.map(c => '<tr><td>' + esc(c[0]) + '</td><td class="n">' + fmt(c[1]) + '</td>' + (F ? '<td class="n">' + fmt(c[2]) + '</td>' : '') + '</tr>')) + '</div>' +
        '<div class="card"><h3>Top designs</h3>' + tb(['Design', 'Parties', 'Pcs'], d.top.map(x => '<tr><td><b>' + esc(x[0]) + '</b> <span class="xs mut">' + esc(x[1]) + '</span></td><td class="n">' + x[3] + '</td><td class="n">' + fmt(x[2]) + '</td></tr>')) + '</div>' +
        (d.low.length ? '<div class="card"><h3>Sizes running out</h3>' + tb(['Design', 'Out', '2 or less'], d.low.map(x => { const b = /TROUSER|DENIM|JEAN/i.test(x[1]), nm = i => b ? WZ[i] : SZ[i]; return '<tr><td><b>' + esc(x[0]) + '</b> <span class="xs mut">' + esc(x[1]) + '</span></td><td class="n warn">' + x[2].map(nm).join(' ') + '</td><td class="n">' + x[3].map(nm).join(' ') + '</td></tr>'; })) + '</div>' : '');
    } catch (e) { box.innerHTML = '<p class="warn">' + esc(S.net ? e.message : 'The live board needs the internet.') + '</p>'; }
    clearTimeout(S.bT); S.bT = setTimeout(draw, TEST ? 3000 : 60000); };
  app().innerHTML = topBar('Live board', S.F.fair.name, '<button type="button" class="lnk" id="bback" aria-label="Back">‹</button>') + '<div class="wrap" id="bbox"><div class="skel b"></div></div>';
  pill(); $('bback').onclick = () => { clearTimeout(S.bT); home(); }; draw();
}

/* ---------------------------------------------------------------- Office (owner, Rahul, Alisha): fair stock, warehouse picks, phones, Pratham Excel */
const XLSX_URL = 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';
let xlsxP; const xlsx = () => xlsxP || (xlsxP = new Promise((ok, no) => { if (window.XLSX) return ok(window.XLSX); const s = document.createElement('script'); s.src = XLSX_URL; s.onload = () => ok(window.XLSX); s.onerror = () => { xlsxP = null; no(new Error('Excel tool did not load: check the internet.')); }; document.head.appendChild(s); }));
const XS = { h: { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '393185' } }, border: { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } }, alignment: { vertical: 'center', wrapText: true } },
  c: { border: { top: { style: 'thin', color: { rgb: 'DFE2EA' } }, bottom: { style: 'thin', color: { rgb: 'DFE2EA' } }, left: { style: 'thin', color: { rgb: 'DFE2EA' } }, right: { style: 'thin', color: { rgb: 'DFE2EA' } } } } };
function sheetOf(X, rows, widths) {   // house style: navy bold header, thin borders, frozen header
  const ws = X.utils.aoa_to_sheet(rows); const R = X.utils.decode_range(ws['!ref']);
  for (let r = R.s.r; r <= R.e.r; r++) for (let c = R.s.c; c <= R.e.c; c++) { const a = X.utils.encode_cell({ r: r, c: c }); if (ws[a]) ws[a].s = r === 0 ? XS.h : XS.c; }
  ws['!cols'] = (widths || rows[0].map(() => 12)).map(w => ({ wch: w })); ws['!freeze'] = { xSplit: 0, ySplit: 1 }; ws['!views'] = [{ state: 'frozen', ySplit: 1 }]; return ws;
}
const TPL_HEAD = ['Design', 'Source', 'Group', 'Fit', 'MRP', 'Total pcs', 'Size ratio', 'S 28', 'M 30', 'L 32', 'XL 34', '2XL 36', '3XL 38', '4XL 40', '5XL 42', '6XL 44', 'Extra pcs (number, or Yes = no limit)'];
async function office(tab) {
  S.view = 'office'; const u = S.sess.user;
  const tabs = (u.ofc ? [['stock', 'Fair stock'], ['up', 'Upload'], ['wh', 'From warehouse']] : []).concat([['ph', 'Phones'], ['px', 'Pratham Excel']]);
  if (!u.ofc && ['stock', 'up', 'wh'].includes(tab)) tab = 'ph';
  app().innerHTML = topBar('Office', S.F ? S.F.fair.name : '', '<button type="button" class="lnk" id="fback" aria-label="Back">‹</button>') +
    '<div class="tabs">' + tabs.map(t => '<button type="button" class="chip" data-t="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>').join('') + '</div><div class="wrap" id="obox"><div class="skel b"></div></div>';
  pill(); $('fback').onclick = home; document.querySelectorAll('[data-t]').forEach(b => b.onclick = () => office(b.dataset.t));
  const box = $('obox');
  try {
    if (tab === 'ph') return phones(box);
    if (tab === 'px') return pratham(box);
    if (!S.W) await ofcLoad();
    ({ stock: ofcStock, up: ofcUpload, wh: ofcWh })[tab](box);
  } catch (e) { box.innerHTML = '<p class="warn">' + esc(S.net ? e.message : 'The Office tab needs the internet.') + '</p>'; }
}
async function ofcLoad() {   // working copy of the fair stock list: design -> { d, g, fit, mrp, po, wh, ao, extra, ratio, core }
  const r = await call('api_fapOfc'); S.ofc = r; S.W = {};
  r.rows.forEach(x => { S.W[x[0]] = { d: x[0], g: x[1], fit: x[2], mrp: x[3], po: x[4], wh: x[5], ao: !!x[6], extra: !!x[7], xn: Number(x[7]) > 0 ? Number(x[7]) : 0, ratio: x[8], core: !!x[9] }; });
  S.Wdirty = false;
}
const srcOf = w => [sum(w.po) ? 'PO' : '', sum(w.wh) ? 'WH' : '', w.ao ? 'As order' : ''].filter(Boolean).join(' + ') || '–';
function ofcStock(box) {
  const W = S.W, f = S.ofcF || 'All', q = (S.ofcQ || '').toUpperCase();
  const L = Object.values(W).filter(w => (f === 'All' || (f === 'Extra' ? (w.extra || w.core) : srcOf(w).includes(f))) && (!q || w.d.includes(q) || String(w.g).toUpperCase().includes(q))).sort((a, b) => a.d < b.d ? -1 : 1);
  const tot = Object.values(W), pcs = sum(tot.map(w => sum(w.po) + sum(w.wh)));
  box.innerHTML = '<div class="band sm"><b>' + tot.length + '</b> designs · <b>' + fmt(pcs) + '</b> pcs · PO ' + tot.filter(w => sum(w.po)).length + ' · WH ' + tot.filter(w => sum(w.wh)).length + ' · as order ' + tot.filter(w => w.ao).length + (S.Wdirty ? ' · <span class="warn">changes not saved</span>' : '') + '</div>' +
    '<input class="in" id="oq" placeholder="Find a design or group" value="' + esc(S.ofcQ || '') + '"><div class="chips" style="margin:8px 0">' + ['All', 'PO', 'WH', 'As order', 'Extra'].map(c => '<button type="button" class="chip" data-f="' + c + '" aria-pressed="' + (c === f) + '">' + c + '</button>').join('') + '</div>' +
    '<button type="button" class="btn" id="osave" style="margin-bottom:10px">Save fair stock…</button>' +
    '<div class="card" style="padding:4px 10px">' + (L.slice(0, 300).map(w => '<div class="rv" style="padding:8px 0;display:flex;gap:8px;align-items:center"><div style="flex:1;min-width:0"><b>' + esc(w.d) + '</b> <span class="xs mut">' + esc(w.g) + ' · ' + esc(w.fit) + ' · ' + rs(w.mrp) + '</span>' +
      '<div class="xs">' + esc(srcOf(w)) + ' · ' + (w.ao && !sum(w.po) && !sum(w.wh) ? 'no limit' + (w.ratio ? ' · ratio ' + esc(w.ratio) : '') : fmt(sum(w.po) + sum(w.wh)) + ' pcs · ' + w.po.map((v, i) => v + w.wh[i] ? SZ[i] + (v + w.wh[i]) : '').filter(Boolean).join(' ')) + '</div></div>' +
      (S.ofc.ex ? '<label class="xs" style="display:grid;gap:2px;text-align:center">' + (w.core ? 'Core: extra pcs' : 'Extra pcs') + '<input type="number" inputmode="numeric" min="0" data-xn="' + esc(w.d) + '" value="' + (w.xn || '') + '" placeholder="' + (w.core || w.extra ? 'no limit' : '0') + '" style="width:76px;border:1px solid var(--grey);border-radius:8px;padding:6px;font-size:15px;text-align:right"></label>'
        : '<span class="xs mut">' + (w.xn ? 'extra ' + w.xn + ' pcs' : w.core || w.extra ? 'extra: no limit' : '') + '</span>') +
      '<button type="button" class="lnk xs" data-rm="' + esc(w.d) + '" aria-label="Remove ' + esc(w.d) + '">✕</button></div>').join('') || '<p class="mut sm">No designs.</p>') + (L.length > 300 ? '<p class="xs mut">First 300 shown: type to find.</p>' : '') + '</div>';
  $('oq').oninput = e => { S.ofcQ = e.target.value; clearTimeout(S.oqT); S.oqT = setTimeout(() => { ofcStock(box); const i = $('oq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  box.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.ofcF = b.dataset.f; ofcStock(box); });
  box.querySelectorAll('[data-xn]').forEach(i => i.onchange = () => {   // each colour has its own extra pieces (owner 29 Dec); no redraw, so the next box keeps the cursor
    const w = W[i.dataset.xn]; w.xn = Math.max(0, Math.floor(Number(i.value) || 0)); w.extra = w.xn > 0 || w.core; i.value = w.xn || ''; i.placeholder = w.extra ? 'no limit' : '0';
    if (!S.Wdirty) { S.Wdirty = true; const bd = box.querySelector('.band'); if (bd) bd.insertAdjacentHTML('beforeend', ' · <span class="warn">changes not saved</span>'); } });
  box.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Remove?'; return; } delete W[b.dataset.rm]; S.Wdirty = true; ofcStock(box); });
  $('osave').onclick = () => ofcSave(box);
}
const ofcRows = () => Object.values(S.W).map(w => [w.d, w.g, w.fit, w.mrp, w.po, w.wh, w.ao ? 1 : 0, w.xn > 0 ? String(w.xn) : w.extra ? 'Yes' : '', w.ratio || '']);
async function ofcSave(box) {
  const b = $('osave'); b.disabled = true; b.textContent = 'Checking…';
  try {
    const p = await call('api_fapStockSave', ofcRows(), true); if (p.error) throw new Error(p.error);
    b.disabled = false; b.textContent = 'Save fair stock…';
    modal('<h2>Save fair stock?</h2><p class="sm"><b>' + p.n + '</b> designs · <b>' + fmt(p.pcs) + '</b> pcs · ' + Object.keys(p.by).map(k => esc(k) + ' ' + p.by[k]).join(' · ') + '</p>' +
      '<p class="sm">New: <b>' + p.add.length + '</b>' + (p.add.length ? ' <span class="xs mut">' + esc(p.add.slice(0, 20).join(', ')) + '</span>' : '') + '<br>Changed: <b>' + p.chg + '</b><br>Leaving the list: <b>' + p.dropN + '</b>' + (p.dropN ? ' <span class="xs warn">' + esc(p.drop.slice(0, 20).join(', ')) + '</span>' : '') + '</p>' +
      '<p class="xs mut">The old list is copied to a hidden tab first. Orders already taken stay.</p><div class="acts"><button type="button" class="btn ghost" data-n>Back</button><button type="button" class="btn" data-y>Save now</button></div>',
      (m, close) => { m.querySelector('[data-n]').onclick = close; m.querySelector('[data-y]').onclick = async e => { e.target.disabled = true; e.target.textContent = 'Saving…';
        try { const r = await call('api_fapStockSave', ofcRows(), false); if (r.error) throw new Error(r.error); close(); S.Wdirty = false; toast('Fair stock saved: ' + r.n + ' designs. Phones get it at Load fair.'); ofcStock(box); }
        catch (er) { e.target.disabled = false; e.target.textContent = 'Save now'; toast(er.message); } }; });
  } catch (e) { b.disabled = false; b.textContent = 'Save fair stock…'; toast(e.message); }
}
function ofcUpload(box) {
  box.innerHTML = '<div class="card"><h3>1 · Template</h3><p class="sm mut">Design, Source (PO / As order), Group, Fit, MRP, Total pcs and Size ratio (1:2:2:1:1), or the pieces per size. Extra order: Yes to allow booking past the balance.</p><button type="button" class="btn ghost" id="utpl">Download the template</button></div>' +
    '<div class="card"><h3>2 · Upload the filled Excel</h3><input type="file" id="ufile" accept=".xlsx,.xls,.csv" style="margin:8px 0"><label class="sm" style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="urep" checked> Replace the uploaded part of the list (PO and as order); warehouse picks stay</label><div id="uprev"></div></div>';
  $('utpl').onclick = async () => { try { const X = await xlsx(), wb = X.utils.book_new();
    X.utils.book_append_sheet(wb, sheetOf(X, [TPL_HEAD, ['CQ792688', 'PO', 'LEGEND', 'SLIM', 1495, 72, '1:2:2:1', '', '', '', '', '', '', '', '', '', ''], ['RS510233', 'As order', 'CORPORATE', 'REGULAR', 1295, '', '1:2:2:1:1', '', '', '', '', '', '', '', '', '', 'Yes']], [12, 10, 14, 10, 8, 10, 12, 6, 6, 6, 6, 6, 6, 6, 6, 6, 16]), 'Fair stock');
    X.writeFile(wb, 'Fair stock template.xlsx'); } catch (e) { toast(e.message); } };
  $('ufile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return; const out = $('uprev'); out.innerHTML = '<p class="mut sm">Reading…</p>';
    try {
      const X = await xlsx(), wb = X.read(await f.arrayBuffer()), A = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, defval: '' });
      const H = A[0].map(h => String(h).trim().toUpperCase()), col = n => H.findIndex(h => n.some(x => h === x || h.startsWith(x)));
      const ci = { d: col(['DESIGN']), src: col(['SOURCE']), g: col(['GROUP']), fit: col(['FIT', 'TYPE']), mrp: col(['MRP']), tot: col(['TOTAL']), ratio: col(['SIZE RATIO', 'RATIO']), ex: col(['EXTRA']) };
      const szc = SZ.map((s, i) => H.findIndex(h => h === s + ' ' + WZ[i] || h === s || h === WZ[i] || h === s + '/' + WZ[i]));
      const rows = [], bad = [];
      A.slice(1).forEach((r, j) => {
        const d = String(r[ci.d] || '').trim().toUpperCase(); if (!d) return;
        const src = /as\s*order|royalex|extra/i.test(String(r[ci.src] || '')) ? 'ao' : /^wh|warehouse/i.test(String(r[ci.src] || '')) ? 'wh' : 'po';
        const fit = String(r[ci.fit] || '').trim().toUpperCase(), ratio = String(ci.ratio >= 0 ? r[ci.ratio] : '').trim(), tot = Math.round(Number(r[ci.tot]) || 0);
        let sz = szc.map(c => c >= 0 ? Math.max(0, Math.round(Number(r[c]) || 0)) : 0);
        if (!sum(sz) && ratio && tot) { const parts = ratio.split(/[:\s,]+/).map(Number).filter(x => x >= 0 && isFinite(x)); sz = scaleTo(spread(parts, (S.ofc.sets || {})[fit]), tot); }
        const why = !sum(sz) && src !== 'ao' ? 'no pieces (give Total pcs + Size ratio, or the sizes)' : tot && sum(sz) && sum(sz) !== tot && !ratio ? 'sizes add to ' + sum(sz) + ', total says ' + tot : '';
        if (why) bad.push('Row ' + (j + 2) + ' ' + d + ': ' + why); else rows.push({ d: d, src: src, g: String(r[ci.g] || '').trim().toUpperCase(), fit: fit, mrp: Number(r[ci.mrp]) || 0, sz: sz, ratio: ratio, ex: /^y|^\d/i.test(String(ci.ex >= 0 ? r[ci.ex] : '')), xn: Math.max(0, Math.floor(Number(ci.ex >= 0 ? r[ci.ex] : 0) || 0)) });
      });
      S.upRows = rows;
      out.innerHTML = '<p class="sm"><b>' + rows.length + '</b> rows read · ' + fmt(sum(rows.map(r => sum(r.sz)))) + ' pcs · as order ' + rows.filter(r => r.src === 'ao').length + '</p>' + (bad.length ? '<div class="band xs warn">' + bad.slice(0, 30).map(esc).join('<br>') + '</div>' : '') +
        '<table class="t"><thead><tr><th>Design</th><th>Source</th><th>Fit</th><th class="n">Pcs</th><th>Sizes</th></tr></thead><tbody>' + rows.slice(0, 40).map(r => '<tr><td>' + esc(r.d) + (r.ex ? ' <span class="tag core">extra</span>' : '') + '</td><td>' + ({ po: 'PO', ao: 'As order', wh: 'WH' })[r.src] + '</td><td>' + esc(r.fit) + '</td><td class="n">' + fmt(sum(r.sz)) + '</td><td class="xs">' + r.sz.map((v, i) => v ? SZ[i] + v : '').filter(Boolean).join(' ') + '</td></tr>').join('') + '</tbody></table>' +
        (rows.length > 40 ? '<p class="xs mut">First 40 shown.</p>' : '') + '<button type="button" class="btn" id="uput" style="margin-top:10px"' + (rows.length ? '' : ' disabled') + '>Put ' + rows.length + ' rows in the list</button>';
      $('uput').onclick = () => {
        const W = S.W; if ($('urep').checked) Object.values(W).forEach(w => { w.po = z9(); w.ao = false; if (!sum(w.wh)) delete W[w.d]; });
        S.upRows.forEach(r => { const w = W[r.d] || (W[r.d] = { d: r.d, g: r.g, fit: r.fit, mrp: r.mrp, po: z9(), wh: z9(), ao: false, extra: false, ratio: '', core: (S.ofc.core || []).includes(r.d) });
          if (r.g) w.g = r.g; if (r.fit) w.fit = r.fit; if (r.mrp) w.mrp = r.mrp; if (r.ratio) w.ratio = r.ratio; if (r.ex && S.ofc.ex) { w.extra = true; if (r.xn) w.xn = r.xn; }
          if (r.src === 'ao') w.ao = true; else if (r.src === 'wh') w.wh = r.sz; else w.po = r.sz; });
        S.Wdirty = true; toast(S.upRows.length + ' rows in the list: check and Save'); office('stock'); };
    } catch (er) { out.innerHTML = '<p class="warn">' + esc(er.message) + '</p>'; }
  };
}
function ofcWh(box) {
  const O = S.ofc, W = S.W, q = (S.whQ || '').toUpperCase(), L = O.wh.filter(x => !q || x[0].includes(q) || String(x[1]).toUpperCase().includes(q));
  box.innerHTML = '<div class="band sm">Our warehouse, fresh stock only' + (O.asOn ? ' · Pratham stock as on ' + esc(O.asOn) : '') + (O.gd ? '' : ' · <span class="warn">this stock file has no godown: assorted cannot be left out</span>') + '. Tick a design and set the pieces to take to the fair.</div>' +
    '<input class="in" id="wq" placeholder="Find a design or group" value="' + esc(S.whQ || '') + '"><p class="xs mut" style="margin:8px 0">' + L.length + ' designs · taking ' + Object.values(W).filter(w => sum(w.wh)).length + '</p>' +
    '<div class="card" style="padding:4px 10px">' + L.slice(0, 200).map(x => { const w = W[x[0]], on = !!(w && sum(w.wh));
      return '<div style="border-bottom:1px solid var(--line);padding:8px 0"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" data-w="' + esc(x[0]) + '"' + (on ? ' checked' : '') + '><span style="flex:1"><b>' + esc(x[0]) + '</b> <span class="xs mut">' + esc(x[1]) + ' · ' + esc(x[2]) + ' · ' + rs(x[3]) + (x[5] ? ' · core' : '') + '</span><br><span class="xs">fresh ' + fmt(sum(x[4])) + ': ' + x[4].map((v, i) => v ? SZ[i] + v : '').filter(Boolean).join(' ') + '</span></span></label>' +
        (on ? '<div class="lf" style="margin-top:6px">' + x[4].map((v, i) => v ? '<label>' + SZ[i] + ' (max ' + v + ')<input type="number" inputmode="numeric" min="0" max="' + v + '" data-wz="' + esc(x[0]) + '" data-i="' + i + '" value="' + (w.wh[i] || 0) + '"></label>' : '').join('') + '</div>' : '') + '</div>'; }).join('') +
    (L.length > 200 ? '<p class="xs mut">First 200 shown: type to find.</p>' : '') + '</div><button type="button" class="btn" id="wdone">Done: back to the fair stock list</button>';
  $('wq').oninput = e => { S.whQ = e.target.value; clearTimeout(S.wqT); S.wqT = setTimeout(() => { ofcWh(box); const i = $('wq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  box.querySelectorAll('[data-w]').forEach(c => c.onchange = () => { const x = O.wh.find(y => y[0] === c.dataset.w);
    let w = W[x[0]]; if (c.checked) { if (!w) w = W[x[0]] = { d: x[0], g: x[1], fit: x[2], mrp: x[3], po: z9(), wh: z9(), ao: false, extra: false, ratio: '', core: !!x[5] }; w.wh = x[4].slice(); }
    else if (w) { w.wh = z9(); if (!sum(w.po) && !w.ao) delete W[x[0]]; }
    S.Wdirty = true; ofcWh(box); });
  box.querySelectorAll('[data-wz]').forEach(i => i.onchange = () => { const w = W[i.dataset.wz]; w.wh[+i.dataset.i] = Math.max(0, Math.min(Number(i.max), Math.floor(Number(i.value) || 0))); i.value = w.wh[+i.dataset.i]; S.Wdirty = true; });
  $('wdone').onclick = () => office('stock');
}
async function phones(box) {
  const draw = async () => { if (S.view !== 'office' || !$('phl')) return;
    try { const L = await call('api_fapPhones');
      $('phl').innerHTML = L.length ? '<table class="t"><thead><tr><th>Who</th><th>Last seen</th><th>Last send</th><th class="n">Waiting</th></tr></thead><tbody>' + L.map(p => '<tr><td><b>' + esc(p.name) + '</b><div class="xs mut">' + esc(p.ph) + ' · app ' + esc(p.v) + (p.open ? ' · order open ' + p.open + ' pcs' : '') + '</div></td><td class="xs">' + esc(p.seen) + '</td><td class="xs">' + esc(p.sent || '–') + '</td><td class="n">' +
        (p.q ? '<span class="tag amb">' + p.q + ' waiting</span>' : '<span class="tag ao">0</span>') + '</td></tr>').join('') + '</tbody></table>' : '<p class="mut sm">No phone has checked in yet today.</p>';
    } catch (e) { $('phl').innerHTML = '<p class="warn sm">' + esc(e.message) + '</p>'; } };
  box.innerHTML = '<p class="sm mut">Each fair phone checks in every 20 seconds while it has internet. Waiting = orders kept on that phone, not yet sent.</p><div id="phl"><div class="skel b"></div></div>';
  await draw(); clearInterval(S.phT); S.phT = setInterval(() => { if (S.view === 'office' && $('phl')) draw(); else clearInterval(S.phT); }, T.bal);
}
async function pratham(box) {
  const fair = S.F ? S.F.fair.name : '';
  box.innerHTML = '<div class="card"><h3>Pratham Excel</h3><p class="sm mut">Every saved order line with its mark: stock, extra booking, extra booking (core), back-order, as order. One sheet with all lines and one sheet per mark.</p><button type="button" class="btn" id="pxgo"' + (fair ? '' : ' disabled') + '>Download for ' + esc(fair || 'the fair') + '</button></div>';
  $('pxgo').onclick = async () => { const b = $('pxgo'); b.disabled = true; b.textContent = 'Preparing…';
    try {
      const [X, r] = await Promise.all([xlsx(), call('api_fapPratham', fair)]), head = ['Order', 'Date', 'Party code', 'Party', 'Salesman', 'Design', 'Group', 'Fit', 'MRP'].concat(SZ.map((s, i) => s + ' ' + WZ[i]), ['Pcs', 'Mark', 'Source', 'Ratio']);
      const all = [head], by = {};
      r.orders.forEach(o => o.lines.forEach(l => { const row = [o.no, o.date, o.code, o.party, o.exec, l[0], l[1], l[2], l[3]].concat(l[4], [sum(l[4]), MARK[l[5]] || l[5], l[6], l[7] ? 'Ratio changed' : '']); all.push(row); (by[MARK[l[5]] || l[5]] = by[MARK[l[5]] || l[5]] || [head]).push(row); }));
      const wb = X.utils.book_new(), w = [7, 10, 10, 26, 16, 12, 14, 8, 8].concat(SZ.map(() => 7), [7, 18, 12, 14]);
      X.utils.book_append_sheet(wb, sheetOf(X, all, w), 'All lines'); Object.keys(by).forEach(k => X.utils.book_append_sheet(wb, sheetOf(X, by[k], w), k.slice(0, 31)));
      X.writeFile(wb, 'Fair orders for Pratham - ' + fair + '.xlsx'); toast((all.length - 1) + ' lines');
    } catch (e) { toast(e.message); } b.disabled = false; b.textContent = 'Download for ' + fair; };
}
