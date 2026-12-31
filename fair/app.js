/* Regency Fair (owner 26 Dec 2026, 'jet speed'): fair order taking on the phone, works without internet.
   Everything the phone needs is kept in its own store (IndexedDB): the fair stock, parties, last fair orders, targets, photos,
   the order being taken (saved on every tap) and the orders waiting to send (outbox). Booking itself is in book.js. The server is the
   Regency app (Fap.js, Fr5.js). */
'use strict';
const VER = '2026-12-31p';
const Q = new URLSearchParams(location.search);
const API = Q.get('api') || 'https://script.google.com/macros/s/AKfycbwoCvLVjMpwo2BGd6uI_JyBPwTSpCSXsK3ePJZ4EWqN51uE-QhdabSFTRNRWLPjGd0Jbw/exec';
const TEST = Q.has('test');   // short timers for the checks before go-live
const T = TEST ? { bal: 1500, draft: 1500, out: 900, again: 900 } : { bal: 15000, draft: 30000, out: 8000, again: 60000 };
const SZ = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'], WZ = ['28', '30', '32', '34', '36', '38', '40', '42', '44'];
const MARK = { '': 'Stock', EXTRA: 'Extra booking', 'EXTRA CORE': 'Extra booking (core)', BO: 'Back-order', 'AS ORDER': 'As order' };
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => { n = Math.round(Number(n) || 0); const s = String(Math.abs(n)); return (n < 0 ? '-' : '') + (s.length > 3 ? s.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',') + ',' + s.slice(-3) : s); };   // 12,34,567 by hand: the phone's own maker takes a third of a second to wake up
const rs = n => '₹' + fmt(n);
const sum = a => (a || []).reduce((x, y) => x + (Number(y) || 0), 0);
const z9 = () => [0, 0, 0, 0, 0, 0, 0, 0, 0];
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no buzz */ } };
const gcd = (a, b) => b ? gcd(b, a % b) : a;
const ratioOf = q => { const nz = q.filter(x => x > 0); if (!nz.length) return ''; const g = nz.reduce(gcd); return nz.map(x => x / g).join(':'); };
const pid = () => 'P' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

/* ---------------------------------------------------------------- the phone's own store */
const DB = (() => {
  /* the photos got a new look (white, 30 Dec): the small copies kept on this phone are thrown away once; change LOOK when it happens again */
  const LOOK = 'white-2', fresh = d => new Promise((ok, no) => { const t = d.transaction(['kv', 'thumbs'], 'readwrite'), kv = t.objectStore('kv'), g = kv.get('look');
    g.onsuccess = () => { if (g.result !== LOOK) { t.objectStore('thumbs').clear(); kv.put(LOOK, 'look'); } }; t.oncomplete = () => ok(d); t.onerror = () => no(t.error); });
  let p; const open = () => p || (p = new Promise((ok, no) => { const r = indexedDB.open('regency-fair', 1);
    r.onupgradeneeded = () => ['kv', 'outbox', 'thumbs'].forEach(n => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); });
    r.onsuccess = () => fresh(r.result).then(ok, () => ok(r.result)); r.onerror = () => no(r.error); }));
  const tx = (st, mode, f) => open().then(d => new Promise((ok, no) => { const t = d.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
  return { get: (s, k) => tx(s, 'readonly', o => o.get(k)), put: (s, k, v) => tx(s, 'readwrite', o => o.put(v, k)), del: (s, k) => tx(s, 'readwrite', o => o.delete(k)),
    all: s => tx(s, 'readonly', o => o.getAll()), keys: s => tx(s, 'readonly', o => o.getAllKeys()), clear: s => tx(s, 'readwrite', o => o.clear()) };
})();
const S = { sess: null, F: null, bal: null, ord: null, ob: [], recent: [], hist: [], net: true, ph: '', view: '' };
let saveChain = Promise.resolve();
const keepOrd = () => { S.ord.changed = Date.now(); const o = JSON.parse(JSON.stringify(S.ord)); saveChain = saveChain.then(() => DB.put('kv', o.prac ? 'pord' : 'ord', o)).catch(() => {}); };

/* ---------------------------------------------------------------- server calls (plain text POST: no preflight) */
const WAIT = { api_fapLoad: 150000, api_fapSave: 45000, api_fapStockSave: 120000, api_fapOfc: 60000 };   // the others 30 s; Load waits longest: the evening before, every phone loads at once
const BUSY = /someone else is saving|too many|timed? ?out|try again|unavailable|internal error|server error/i;   // Google has no room this moment: the order waits a few seconds, nobody has to do anything
async function post(fn, args, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || WAIT[fn] || 30000);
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
  'html,body{background:var(--band);font-weight:500}::selection{background:#dcdaf3}button:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid var(--navy);outline-offset:2px}',
  '.ic{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none;display:block}.lnk{min-height:44px;min-width:44px}.lnk .ic{margin:auto}.btn .ic{display:inline-block;vertical-align:-5px;margin-right:8px}',
  '.top{min-height:60px}.top .t b{font-size:21px;line-height:1.15}.pill.mini{padding:0;width:28px;height:28px;display:grid;place-items:center}.pill.mini .ic{width:18px;height:18px}',
  '.sh{background:#fff;border-radius:16px;padding:4px 14px;margin:0 0 12px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.sh>.row:last-child{border-bottom:0}.sh h3{padding:12px 0 2px;font-size:18px}',
  '.row{display:flex;gap:10px;align-items:center;width:100%;min-height:58px;text-align:left;border-bottom:1px solid var(--line);padding:9px 0}.row .m{flex:1;min-width:0}.row .m b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.row .m>span{display:block}.row .r{text-align:right;flex:none}.row .r b{font-variant-numeric:tabular-nums}.row .r>span{display:block}.row:active,.ab:active{background:#f1f0fb}',
  '.chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;scrollbar-width:none}.chip{min-height:44px;border:1px solid var(--line);border-radius:999px;padding:7px 14px;font-size:14px;font-weight:600;white-space:nowrap;background:#fff}.chip[aria-pressed=true]{background:var(--navy);color:#fff;border-color:var(--navy)}',
  '.in{width:100%;border:1.5px solid var(--grey);border-radius:12px;padding:13px 14px;font-size:17px;background:#fff}.in:focus{outline:none;border-color:var(--navy)}',
  '.meter{height:8px;border-radius:4px;background:#e3e6ee;overflow:hidden;margin-top:6px}.meter i{display:block;height:100%;border-radius:4px;background:var(--navy)}.meter.grn i{background:var(--grn)}',
  '.big2n{font-size:30px;font-weight:700;letter-spacing:-.02em;line-height:1.1;font-variant-numeric:tabular-nums}.due{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:8px 0 2px}',
  '.tag{display:inline-block;border-radius:6px;padding:2px 7px;font-size:12px;font-weight:700;margin:4px 4px 0 0}.tag.rdy,.tag.ao{background:var(--grng);color:var(--grn)}.tag.core{background:#ecebf8;color:var(--navy)}.tag.amb{background:var(--ambg);color:var(--amb)}.tag.red{background:#fdecec;color:var(--deep)}',
  '.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}',
  '.tile{position:relative;border:2px solid var(--navy);border-radius:16px;min-height:96px;padding:8px 6px;display:flex;flex-direction:column;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none;touch-action:manipulation;background:#fff}',
  '.tile .s{font-size:19px;font-weight:700;color:var(--navy)}.tile .q{font-size:30px;font-weight:700;line-height:1.1;min-height:33px}.tile .l{font-size:12px;color:var(--mut)}',
  '.tile.has{background:#f1f0fb}.tile.has .l{padding-left:38px}.tile.out{border-color:var(--grey);background:#f3f4f6}.tile.out .s,.tile.out .l{color:#5b5f6b}',
  '.tile.ex{border-color:var(--amb)}.tile.ex .l{color:var(--amb);font-weight:700}.tile .bo{position:absolute;top:5px;right:5px;font-size:12px;font-weight:700;background:var(--ambg);color:var(--amb);border-radius:6px;padding:1px 5px}',
  '.tile:active{transform:scale(.97)}.tile .mn{position:absolute;bottom:0;left:0;width:44px;height:44px;color:var(--navy);font-size:26px;font-weight:700;line-height:42px;text-align:center}',
  '.tg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px;max-height:52vh;overflow:auto}.tg button{border:1px solid var(--line);border-radius:12px;padding:6px;text-align:center;background:#fff}.tg img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;background:var(--band)}.tg b{display:block;font-size:13px}',
  '.bt{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px}.bt div{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.bt b{display:block;font-size:22px}.bt span{font-size:12px;color:var(--mut)}',
  '.bar{position:fixed;left:0;right:0;bottom:0;z-index:30;background:#fff;border-top:1px solid var(--line);padding:10px 12px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -4px 16px rgba(18,18,18,.06)}',
  '.bar .in2{max-width:536px;margin:0 auto}.bar .row{display:flex;gap:10px;align-items:center;border:0;padding:0;min-height:0}.bar .btn{flex:1;padding:17px}.pad{height:96px}',
  '.banner{background:var(--ambg);color:var(--amb);border-radius:12px;padding:8px 12px;font-weight:600;margin-bottom:12px;display:flex;gap:8px;align-items:center}',
  '.rv{position:relative;overflow:hidden;border-bottom:1px solid var(--line)}.rv:last-child{border-bottom:0}.rv .in3{position:relative;z-index:1;display:flex;gap:10px;align-items:center;padding:10px 0;background:#fff;touch-action:pan-y;transition:transform .15s}',
  '.rv .gone{position:absolute;inset:0;background:var(--deep);color:#fff;display:flex;align-items:center;justify-content:flex-end;padding-right:16px;font-weight:700}',
  'table.t{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}table.t th{text-align:left;font-weight:700;font-size:12px;background:var(--band);border-bottom:2px solid var(--navy);padding:5px 6px}table.t td{border-bottom:1px solid var(--line);padding:6px}table.t .n{text-align:right}table.t th+th,table.t td+td{border-left:1px solid #e3e6ee}table.t tbody tr:nth-child(even){background:#fafbfd}',
  '.modal{position:fixed;inset:0;z-index:70;background:rgba(18,18,18,.45);display:flex;align-items:flex-end;justify-content:center}.modal .box{background:#fff;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:18px 16px calc(18px + env(safe-area-inset-bottom))}',
  '.modal .acts,.acts2{display:flex;gap:10px;margin-top:14px}.modal .acts .btn,.acts2 .btn{flex:1;padding:16px 8px}.more1{display:flex;align-items:center;gap:12px;width:100%;min-height:52px;border-top:1px solid var(--line);font-weight:600;color:var(--navy);text-align:left}.more1[disabled]{color:var(--mut);opacity:.6}.tri3{display:grid;grid-template-columns:repeat(3,1fr);margin:10px 0 4px}',
  '.cam{position:fixed;inset:0;z-index:60;background:#111;display:flex;flex-direction:column}.cam video{flex:1;width:100%;object-fit:cover}.cam .frame{position:absolute;border:3px solid #fff;border-radius:14px}',
  '.cam .acts{display:flex;gap:10px;padding:14px}.toast{position:fixed;left:50%;bottom:112px;transform:translateX(-50%);background:var(--ink);color:#fff;border-radius:12px;padding:12px 16px;z-index:80;font-size:14px;display:flex;gap:12px;align-items:center;width:max-content;max-width:92vw}',
  '.toast button{color:#c8c4ff;font-weight:700;min-height:32px}.lf{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.lf label{font-size:12px;color:var(--mut)}.lf input{width:100%;border:1px solid var(--grey);border-radius:8px;padding:8px;font-size:16px}',
  '.tabs{display:flex;gap:6px;overflow-x:auto;padding:8px 12px;border-bottom:1px solid var(--line);background:#fff;scrollbar-width:none}',
  '.fold{background:#fff;border-radius:16px;margin:0 0 8px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.fold summary{display:flex;align-items:center;gap:8px;min-height:54px;padding:0 14px;cursor:pointer;list-style:none}.fold summary::-webkit-details-marker{display:none}.fold h3{flex:1;min-width:0;font-size:18px}.fold .fv{font-size:14px;font-weight:700}.fold .ic{width:18px;height:18px;color:var(--mut)}.fold[open] summary .ic{transform:rotate(90deg)}.fb{padding:0 14px 10px;border-top:1px solid var(--line)}.fold2 summary{min-height:44px;line-height:44px;color:var(--navy);font-weight:600;cursor:pointer}',
  '.gr3{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;margin:0 0 12px}.ab{background:#fff;border-radius:14px;min-height:68px;padding:9px 4px;font-size:13px;font-weight:600;color:var(--navy);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;box-shadow:0 1px 2px rgba(18,18,18,.05)}',
  '.sh.hmy{display:block;width:100%;text-align:left;padding:10px 14px 14px}.miss{background:var(--ambg);color:#8a3d06;border-radius:12px;padding:10px 14px;margin:12px 0 0;text-align:left;font-size:14px}.miss b,.miss span{display:block;margin:2px 0}',
  /* calmer (owner 30 Dec, g13): Guide on the bar, long party names on two lines, one sheet for the live figures, all office tabs in sight */
  '.gdb{flex:none;font-size:13px;padding:8px 2px}.top{gap:6px}.top .t .lg{font-size:16px;line-height:1.1;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.fq{display:flex;gap:8px;margin-bottom:12px}.fq .in{flex:1;min-width:0}.fq .chip{flex:none;font-size:13px;padding:7px 12px;color:var(--navy)}.fq .chip[aria-pressed=true]{color:#fff}',
  '.sh>.bt{gap:0;margin:0}.sh>.bt div{border-radius:0;box-shadow:none;padding:10px 0}.sh>.bt div:nth-child(even){border-left:1px solid var(--line);padding-left:14px}.sh>.bt div:nth-child(n+3){border-top:1px solid var(--line)}.t5{display:grid;grid-auto-flow:column;grid-auto-columns:auto;gap:4px;padding:8px}.t5 .chip{padding:7px 4px;font-size:13px}input[type=checkbox]{width:22px;height:22px;flex:none;margin:0;accent-color:var(--navy)}.xh{margin:6px 44px 0 0;text-align:right}.fil{position:relative;overflow:hidden;cursor:pointer}.fil input{position:absolute;inset:0;opacity:0;font-size:0;cursor:pointer}',
  '@media (prefers-reduced-motion:no-preference){.modal .box{animation:up .2s cubic-bezier(.16,1,.3,1)}@keyframes up{from{transform:translateY(24px)}}}',
  '@media (min-width:700px){#app{max-width:760px}.bar .in2{max-width:736px}}'
].join('') + '</style>');

const GI = {   // drawn icons, one line weight, as in the Sales app
  low: '<path d="M4 6h16M4 12h10M4 18h5"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', go: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  key: '<path d="M4 6h16v12H4zM8 10h.01M12 10h.01M16 10h.01M8 14h8"/>', order: '<path d="M7 4h10v16H7zM10 8h4M10 12h4M10 16h2"/>', up: '<path d="M4 17l6-6 4 4 6-8M15 7h5v5"/>', ret: '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H9"/>', load: '<path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14"/>', ofc: '<path d="M4 20V9l8-5 8 5v11zM9 20v-6h6v6"/>', prac: '<path d="M4 7h10v13H4zM10 4h10v13M7 11h4M7 15h4"/>', share: '<path d="M12 15V4M8 8l4-4 4 4M5 13v7h14v-7"/>', plus: '<path d="M12 5v14M5 12h14"/>'
};
const FO = {};   // what is folded open stays so when the page is drawn again (the live board, every minute)
document.addEventListener('toggle', e => { const k = e.target.dataset && e.target.dataset.fo; if (k && e.target.isConnected) FO[k] = e.target.open; }, true);
const ico = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + GI[k] + '</svg>';
const fold = (k, title, v, body, open) => '<details class="fold" data-fo="' + k + '"' + ((FO[k] == null ? open : FO[k]) ? ' open' : '') + '><summary><h3>' + esc(title) + '</h3><span class="fv mut">' + esc(v) + '</span>' + ico('go') + '</summary><div class="fb">' + body + '</div></details>';
const app = () => $('app');
function topBar(title, sub, left, right) {
  return '<div class="top">' + (left || '<img class="logo" src="icons/icon-192.png" alt="">') + '<div class="t"><b' + (String(title).length > 13 ? ' class="lg"' : '') + '>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div><span id="pill"></span><button type="button" class="lnk gdb" id="tgd">Guide</button>' + (right || '') + '</div>';
}
function pill() {
  const el = $('pill'); if (!el) return; const n = PR.on ? PR.out.filter(x => x.by === S.sess.user.id).length : S.ob.length;
  const w = n ? 'to send' : S.net ? 'All sent' : 'offline'; el.className = 'pill ' + (n || !S.net ? 'wait' : 'ok mini'); el.setAttribute('aria-label', n ? n + ' waiting to send' + (S.net ? '' : ', offline') : w);
  if (!n && S.net && (S.view === 'order' || S.view === 'review')) { el.className = ''; el.textContent = ''; return; }   // the party's name gets the room; only trouble is told
  if (!n && S.net) el.innerHTML = ico('ok'); else el.textContent = n ? n + ' ' + w + (S.net ? '' : ' · offline') : w;
}
/* Guide on the top bar of every screen (owner 30 Dec): its words sit in guide.js, read on the first tap only */
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('#tgd') || document.querySelector('.modal')) return; if (window.gdOpen) return window.gdOpen();
  const s = document.createElement('script'); s.src = 'guide.js'; s.onload = () => window.gdOpen(); s.onerror = () => { s.remove(); toast('The guide opens when the signal is back.'); }; document.head.appendChild(s);
});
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
  const take = (lines, k) => (lines || []).forEach(l => { if (l[0] === d && !l[4]) l[2].forEach((q, i) => { L[i] -= q * k; }); });
  S.ob.forEach(x => { take(newOf(x), 1); take(x.was, -1); }); S.recent.forEach(x => { if (after(x, t)) { take(x.lines, 1); take(x.was, -1); } });
  if (S.ord && S.ord.edit) take(S.ord.edit.was, -1);   // an order being changed: its own pieces are free to use again
  const cur = S.ord && S.ord.lines.find(l => l.d === d); if (cur && !S.ord.test) cur.q.forEach((q, i) => { L[i] -= q; });
  return L;
}
const after = (x, t) => x.s && S.bal && S.bal.s != null ? x.s > S.bal.s + 50 : x.t > t;   // an order of this phone the server's balance does not count yet (31 Dec: by the server's own time; for up to 45 s it was taken off twice)
const newOf = x => x.o.cancel || x.o.test ? [] : x.o.lines;   // the pieces a waiting order will hold on the server (was: what it holds there now)
function bookedOf(code) {   // pieces booked by the party at this fair: server + this phone's waiting orders + this order
  let n = ((S.bal && S.bal.pty) || S.F.pty || {})[code] || 0; const t = S.bal ? S.bal.t : 0;
  S.ob.forEach(x => { if (x.o.code === code) n += pcsOf(newOf(x)) - pcsOf(x.was); });
  S.recent.forEach(x => { if (x.code === code && after(x, t)) n += pcsOf(x.lines) - pcsOf(x.was); });
  if (S.ord && S.ord.code === code && !S.ord.test) n += ordPcs(S.ord) - (S.ord.edit ? pcsOf(S.ord.edit.was) : 0);
  return n;
}
function extraUsed(d) {   // extra pieces booked for a design so far: the server's stock gone below zero, this phone's waiting orders, this order
  const b = (S.bal && S.bal.left && S.bal.left[d]) || (S.F.left && S.F.left[d]) || [], ex = L => sum((L || []).filter(l => l[0] === d && /EXTRA/.test(l[4])).map(l => sum(l[2]))); let n = sum(b.map(q => Math.max(0, -q)));
  const t = S.bal ? S.bal.t : 0; S.ob.forEach(x => { n += ex(newOf(x)) - ex(x.was); }); S.recent.forEach(x => { if (after(x, t)) n += ex(x.lines) - ex(x.was); }); if (S.ord && S.ord.edit) n -= ex(S.ord.edit.was);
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
const ftMark = src => new Promise(ok => {   // the photo of another fit (server: Rph.js phFit_) with 'Other fit' written on it: only for the screen, the kept copy stays clean
  const im = new Image(); im.onerror = () => ok(src); im.onload = () => { const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'), g = c.getContext('2d'), b = Math.round(h * .14), y = Math.round(h * .7); c.width = w; c.height = h; g.drawImage(im, 0, 0);
    g.fillStyle = '#393185'; g.fillRect(0, y, w, b); g.fillStyle = '#fff'; g.font = '700 ' + Math.round(Math.min(b * .74, w * .17)) + 'px Montserrat, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Other fit', w / 2, y + b / 2); ok(c.toDataURL('image/jpeg', .86)); }; im.src = src; });
async function thumb(img, d) {   // the photo of another fit stands in only on the screen; the order copy for the party (book.js) takes only ph
  const own = (fd().ph || {})[d], id = own || (fd().fit || {})[d]; if (!id || !img) return; S.th = S.th || {};
  let src = S.th[id] || (S.th[id] = await DB.get('thumbs', id).catch(() => null));
  if (!src && S.net && !(S.thNo = S.thNo || {})[id]) { S.thNo[id] = 1; src = S.th[id] = await thumbGet(id) || (S.sess && (await call('api_fapThumbs', [id]).catch(() => ({})) || {})[id]) || null; if (src) DB.put('thumbs', id, src).catch(() => {}); }   // not on the phone yet: fetched when it is looked at
  if (src) { img.src = own ? src : S.th['f:' + id] || (S.th['f:' + id] = await ftMark(src)); img.alt = own ? d : d + ', photo of another fit'; }
}
async function thumbGet(id) {   // the small picture straight from Google's picture address, as text for the phone's own store; '' = not there
  const c = new AbortController(), t = setTimeout(() => c.abort(), 20000);
  try { const r = await fetch('https://lh3.googleusercontent.com/d/' + encodeURIComponent(id) + '=w240', { credentials: 'omit', referrerPolicy: 'no-referrer', signal: c.signal }); if (r.status === 429 || r.status >= 500) return null; if (!r.ok) return ''; const b = await r.blob();
    return /^image\//.test(b.type) && b.size < 150000 ? await new Promise(ok => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => ok(''); f.readAsDataURL(b); }) : ''; } catch (e) { return null; } finally { clearTimeout(t); }
}
async function thumbAll(ids, say) {   // six at a time; when Google asks for a pause, all six wait; what is still missing comes with the next Load or when the design is opened
  const have = new Set(await DB.keys('thumbs')), L = [...new Set(ids)].filter(i => !have.has(i)), n = L.length; let done = 0, bad = 0;
  const one = async () => { while (L.length && bad < 12) { const i = L.shift(), p = await thumbGet(i); if (p == null) { bad++; L.push(i); await new Promise(z => setTimeout(z, 1000 * bad)); continue; } bad = 0; if (p) await DB.put('thumbs', i, p); done++; if (say && (done % 24 === 0 || done === n)) say(done, n); } };
  await Promise.all([1, 2, 3, 4, 5, 6].map(one)); return L.length;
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
      S.sess = { token: r.token, dev: r.dev, user: r.user }; await DB.put('kv', 'sess', S.sess); await ordMine(); prLand(); if (!S.F) loadFair();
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
      S.sess = { token: s.token, dev: s.dev, user: s.user }; await DB.put('kv', 'sess', S.sess); await ordMine(); prLand(); if (!S.F) loadFair(); toast('Your PIN is saved');
    } catch (er) { e.textContent = er.message; b.disabled = false; b.textContent = 'Save my PIN and sign in'; } };
}
async function ordMine() {   // shared phone (owner 30 Dec): an order left half taken waits for the person who was taking it
  const me = S.sess.user.id, o = S.ord; if (o && o.uid && o.uid !== me) { await DB.put('kv', 'ord_' + o.uid, o).catch(() => {}); S.ord = null; await DB.del('kv', 'ord').catch(() => {}); }
  if (S.ord) return; const k = await DB.get('kv', 'ord_' + me).catch(() => null); if (!k) return; S.ord = k; await DB.put('kv', 'ord', k).catch(() => {}); await DB.del('kv', 'ord_' + me).catch(() => {});
}
async function signOut(expired) {
  if (!expired) { if (S.ob.length && !(await ask('Orders still waiting', S.ob.length + ' order(s) have not gone yet. Sign out anyway? They stay on this phone in your name and go when anyone signs in here.', 'Sign out', 'Stay'))) return;
    post('api_fapSignOut', [S.sess.token, S.sess.dev]).catch(() => {}); }
  prLeave(); if (!expired) { PR.ord = null; DB.del('kv', 'pord').catch(() => {}); } if (S.ord && S.sess && !S.ord.uid) { S.ord.uid = S.sess.user.id; await DB.put('kv', 'ord', S.ord).catch(() => {}); }
  S.sess = null; await DB.del('kv', 'sess'); signIn(expired ? 'Please sign in again.' : '');
}

/* ---------------------------------------------------------------- home */
function home() {
  prLeave(); camOff(); S.view = 'home'; const F = S.F, u = S.sess.user, pd = prDays(); let mine = '';
  if (F && F.me) {   // the salesman's own fair target: his parties' targets, booked so far and today
    const P = F.parties.filter(p => p[3] === F.me.name), tg = sum(P.map(p => p[4])), ex = ((S.bal && S.bal.ex) || F.ex || {})[F.me.name] || [0, 0], own = c => P.some(p => p[0] === c);
    const loc = sum(S.ob.map(x => own(x.o.code) ? pcsOf(newOf(x)) - pcsOf(x.was) : 0)), bk = ex[0] + loc, pc = tg ? Math.round(100 * bk / tg) : 0;
    mine = '<button type="button" class="sh hmy" id="hmine"' + (u.board ? '' : ' disabled') + '><div class="due"><span class="big2n">' + fmt(bk) + '</span><span class="sm mut">' + (tg ? 'of ' + fmt(tg) + ' pcs · ' + pc + '%' : 'pieces booked') + '</span></div>' + (tg ? '<div class="meter ' + (pc >= 100 ? 'grn' : '') + '"><i style="width:' + Math.min(100, pc) + '%"></i></div>' : '') + '<p class="sm mut" style="margin:8px 0 0">Your parties at this fair · today <b style="color:var(--ink)">' + fmt(ex[1] + loc) + '</b></p></button>';
  }
  const H = S.hist, ab = (id, ic, t) => '<button type="button" class="ab" id="' + id + '">' + ico(ic) + t + '</button>', open = F && S.ord && S.ord.fair === F.fair.name && S.ord.lines.length;
  const row = (h, i) => '<button type="button" class="row" data-h="' + i + '"><span class="m"><b>' + esc(h.party) + '</b><span class="xs mut">' + esc(h.at) + (h.test ? ' · test' : '') + '</span>' + (h.note ? '<span class="xs" style="color:var(--amb);font-weight:600">' + esc(h.note) + '</span>' : '') + '</span><span class="r"><b' + (h.cx ? ' style="text-decoration:line-through"' : '') + '>' + fmt(h.pcs) + ' pcs</b><span>' + ordState(h) + (h.hold ? '<span class="tag red">On hold</span>' : '') + '</span></span></button>';
  app().innerHTML = topBar(F ? F.fair.name : 'Regency Fair', F ? 'Loaded ' + F.at + ' · ' + fmt(Object.keys(F.st).length) + ' designs' : 'No fair on this phone yet', '', '<button type="button" class="lnk" id="hmore" aria-label="More">' + ico('dots') + '</button>') +
    '<div class="wrap">' + (oldList() ? '<div class="banner">' + ico('load') + '<span>The stock list changed after this phone loaded it. Tap Load again.</span></div>' : '') + (F ? '' : '<div class="sh" style="padding:14px"><p style="margin:0">Load the fair the evening before, on Wi-Fi. Orders then work without internet.</p></div>') +
    (F ? (pd ? '<button type="button" class="btn" id="hprac" style="margin-bottom:12px;padding:22px;font-size:19px">Open practice</button>' : '') + (open ? '<button type="button" class="btn" id="hcarry" style="margin-bottom:12px">Carry on: ' + esc(S.ord.party) + ', ' + fmt(ordPcs(S.ord)) + ' pcs</button>' : '') +
      '<button type="button" class="btn' + (pd || open ? ' ghost' : '') + '" id="hnew" style="margin-bottom:12px;padding:' + (pd || open ? '16px' : '22px;font-size:19px') + '">' + (pd ? 'New real order' : 'New order') + '</button>' : '<button type="button" class="btn" id="hload" style="margin-bottom:12px;padding:22px;font-size:19px">Load fair</button>') + mine +
    '<p class="sm mut" id="lfst" role="status" style="margin:0 2px 12px" hidden></p>' + (F ? '<div class="gr3">' + ab('hload', 'load', 'Load again') + (u.board ? ab('hbrd', 'up', F.me ? 'My parties' : 'Live board') : '') + ab('hlow', 'low', 'Running out') + (u.ofc || u.see ? ab('hofc', 'ofc', 'Office') : '') + (prCan() && !pd ? ab('hprac', 'prac', 'Practice') : '') + (u.all ? ab('hallo', 'order', 'All orders') : '') + '</div>' : '') +
    (H.length ? '<div class="sh"><h3>Orders on this phone</h3>' + H.slice(0, S.hAll ? 80 : 6).map(row).join('') + (H.length > 6 && !S.hAll ? '<button type="button" class="more1" id="hall">All ' + H.length + ' orders</button>' : '') + '</div>' : '') + '</div>';
  pill(); if (S.lfst) lfSay(S.lfst);
  if ($('hprac')) $('hprac').onclick = prHome; if ($('hcarry')) $('hcarry').onclick = () => orderScreen();
  if ($('hnew')) $('hnew').onclick = async () => { if (prDays() && !(await ask('A real order?', 'The fair has not started. A real order takes stock and goes to the office. For practice, use Open practice.', 'Real order', 'Back'))) return;
    if (open && !(await ask('An order is open', S.ord.party + ' has ' + fmt(ordPcs(S.ord)) + ' pcs not saved. A new order clears it.', 'Clear it', 'Keep it'))) return; partyPick(); };
  $('hload').onclick = () => { const f = F && F.fairs; if (f && f.length > 1) return modal('<h2>Load which fair?</h2>' + f.map((n, i) => '<button type="button" class="more1" data-f="' + i + '">' + ico(n === F.fair.name ? 'ok' : 'load') + esc(n) + '</button>').join(''), (m, close) => m.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { close(); loadFair(f[+b.dataset.f]); })); loadFair(F ? F.fair.name : ''); };
  if ($('hofc')) $('hofc').onclick = () => office(u.ofc ? 'stock' : 'ph'); if ($('hbrd')) $('hbrd').onclick = () => board(); if ($('hmine')) $('hmine').onclick = () => board(); if ($('hlow')) $('hlow').onclick = lowScreen; if ($('hallo')) $('hallo').onclick = allOrders; if ($('hall')) $('hall').onclick = () => { S.hAll = true; home(); };
  document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => doneScreen(H[+b.dataset.h]));
  $('hmore').onclick = () => modal('<h2>' + esc(u.name) + '</h2><p class="mut sm">' + esc(u.role) + ' · app ' + VER + ' · phone ' + esc(S.ph) + '</p>' + (F && !pd ? '<button type="button" class="more1" data-t>' + ico('ret') + 'Take over an order (a phone died)</button>' : '') + (F && F.iffy ? '<button type="button" class="more1" data-w>' + ico('order') + 'What if something goes wrong?</button>' : '') + '<button type="button" class="more1" data-o>' + ico('x') + 'Sign out</button><div class="acts"><button type="button" class="btn" data-c>Close</button></div>',
    (m, close) => { const on = (k, f) => { const b = m.querySelector('[data-' + k + ']'); if (b) b.onclick = () => { close(); f(); }; }; on('c', () => {}); on('o', () => signOut()); on('t', takeOver); on('w', whatIf); });
}
const whatIf = () => modal('<h2>What if…</h2>' + S.F.iffy.map(x => '<p class="shh">' + esc(x[0]) + '</p><p class="sm" style="margin:0">' + esc(x[1]) + '</p>').join('') + '<div class="acts"><button type="button" class="btn" data-c>Close</button></div>', (m, close) => { m.querySelector('[data-c]').onclick = close; });
function lfSay(t) { S.lfst = t; const el = $('lfst'); if (el) { el.textContent = t; el.hidden = !t; } }
async function loadFair(name) {
  const st = lfSay, b = $('hload'); if (b) b.disabled = true;
  try {
    st('Loading the fair…'); const F = await call('api_fapLoad', name || '');
    if (!F || F.none) { st('No fair set up yet in the Regency app.'); if (b) b.disabled = false; return; }
    if (F.user) { S.sess.user = F.user; DB.put('kv', 'sess', S.sess); }
    const first = !S.F; F.bal = null; S.F = F; S.bal = { t: Date.now(), s: F.s, left: F.left, pty: F.pty, ex: F.ex, at: F.at, ls: F.ls };
    await DB.put('kv', 'F', F); await DB.put('kv', 'bal', S.bal);
    const miss = await thumbAll(Object.values(F.ph || {}).concat(Object.values(F.fit || {})), (a, n) => st('Photos ' + fmt(a) + ' of ' + fmt(n)));
    st(miss ? plural(miss, 'photo') + ' did not come. Orders work without them; tap Load again later.' : ''); if (S.view === 'home') { if (first) prLand(); else home(); } if (!PR.on) toast('Fair loaded: ' + plural(Object.keys(F.st).length, 'design') + ', ' + F.parties.length + ' parties');
  } catch (e) { st(e.name === 'AbortError' ? 'Google is slow just now. Wait a minute, then tap Load fair again.' : S.net ? e.message : 'No internet: load the fair on Wi-Fi.'); if (b) b.disabled = false; }
}

/* ---------------------------------------------------------------- party */
function partyPick(card) {   // card: a practice round { no, t } (practice.js)
  S.view = 'party'; const F = PR.on ? { fair: { name: pt('cardOf', prShow(card.no)) }, parties: prParties() } : S.F, me = F.me ? F.me.name : '';
  let test = false;
  app().innerHTML = topBar(PR.on ? pt('whichP') : 'Which party?', F.fair.name, '<button type="button" class="lnk" id="pback" aria-label="Back">' + ico('back') + '</button>') +
    '<div class="wrap"><div class="fq"><input class="in" id="pq" placeholder="' + (PR.on ? pt('findP') : 'Part of the name or code') + '" autocomplete="off">' + (PR.on ? '' : '<button type="button" class="chip" id="ptest" aria-pressed="false">Test order</button>') + '</div><div class="sh" id="pl"></div></div>';
  pill(); if ($('ptest')) $('ptest').onclick = e => { test = !test; e.target.setAttribute('aria-pressed', test); if (test) toast('Test order: it counts nowhere'); };
  const show = () => {
    const q = $('pq').value.trim().toUpperCase();
    const L = F.parties.filter(p => !q || String(p[1]).toUpperCase().includes(q) || String(p[0]).toUpperCase().includes(q))
      .sort((a, b) => ((b[3] === me) - (a[3] === me)) || (b[4] - a[4]) || String(a[1]).localeCompare(String(b[1]))).slice(0, 50);
    $('pl').innerHTML = L.length ? L.map(p => { const bk = PR.on ? 0 : bookedOf(p[0]); return '<button type="button" class="row" data-c="' + esc(p[0]) + '"><span class="m"><b>' + esc(p[1]) + '</b><span class="xs mut">' + esc(p[0]) + (PR.on || p[3] === me ? '' : ' · ' + esc(p[3] || '')) + '</span></span>' + (PR.on ? '' : '<span class="r sm mut">' + (bk ? '<b>' + fmt(bk) + '</b>' : p[4] ? '0' : '') + (p[4] ? ' of ' + fmt(p[4]) : bk ? ' pcs' : '') + '</span>') + '</button>'; }).join('') : '<p class="mut sm">' + (PR.on ? pt('noP') : 'No party matches.') + '</p>';
    $('pl').querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const p = F.parties.find(x => x[0] === b.dataset.c);
      if (PR.on) { S.ord = { pid: 'PRAC' + pid(), prac: card.no, card: card.card, day: card.day, code: p[0], party: p[1], test: true, lines: [], cur: null, started: card.t, boOk: {} }; UNDO = []; keepOrd(); return orderScreen(); }
      S.ord = { pid: pid(), fair: F.fair.name, code: p[0], party: p[1], exec: p[3], test: test, lines: [], cur: null, started: Date.now(), boOk: {} }; UNDO = []; keepOrd(); orderScreen(); });
  };
  $('pq').oninput = show; $('pback').onclick = PR.on ? prHome : home; show(); if (!PR.on) $('pq').focus();
}

const lbl = (d, i) => isBottom(d) ? WZ[i] : SZ[i];
const szTxt = (d, q) => q.map((v, i) => v ? lbl(d, i) + '×' + v : '').filter(Boolean).join(' ');   // 28×2, 2XL×1: never '282' or '2XL1'
const dmy = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? Number(m[3]) + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[m[2] - 1] + ' ' + m[1] : String(s || ''); };
const plural = (n, w) => fmt(n) + ' ' + w + (n === 1 ? '' : 's');

/* ---------------------------------------------------------------- background: outbox, draft copy, live balance */
let flushing = false, soonT = null;
const soon = () => { clearTimeout(soonT); soonT = setTimeout(flush, (TEST ? 300 : 2500) * (1 + Math.random())); };   // its turn again in 3 to 5 seconds, not all phones at the same moment
async function flush() {
  if (flushing || !S.sess || !S.ob.length) return; flushing = true;
  try {
    for (const it of S.ob.slice()) {
      if (!S.ob.includes(it)) continue;   // a newer version took its place meanwhile
      if (it.err && Date.now() - (it.tried || 0) < T.again) continue;   // refused a moment ago: once a minute, not every 8 seconds
      const his = it.uid && it.uid !== S.sess.user.id; if (his && !it.mk) continue;   // another person's, without his mark: it waits for him
      let r; try { r = await call('api_fapSave', it.fair, his ? Object.assign({ mk: it.mk }, it.o) : it.o, status()); } catch (e) { if (!e.srv) break; r = BUSY.test(e.message) ? { busy: 1 } : { error: e.message }; }
      if (r && r.busy) { soon(); break; }   // others are saving: it stays 'Waiting to send'
      const h = S.hist.find(x => x.pid === it.pid), cur = S.ob.find(x => x.pid === it.pid);
      if (r && r.error && !r.locked) { if (h) h.err = r.error; it.err = r.error; it.tried = Date.now(); if (cur === it) await DB.put('outbox', it.pid, it); continue; }
      if (cur !== it) { if (cur) { cur.was = r.locked || r.conflict ? cur.was : newOf(it); await DB.put('outbox', cur.pid, cur); } if (h && r.no) h.no = r.no; continue; }   // changed or cancelled while it was being sent: the newer one goes next
      S.ob = S.ob.filter(x => x !== it);   // all of this in one go, no waiting in between: a change made this very moment must not be mixed with the older answer
      if (h) { h.no = r.no || h.no; h.wait = 0; delete h.err; }
      if (r.locked) { if (h) { if (h.back) Object.assign(h, h.back); h.note = r.error; } toast(r.error); }   // already in Pratham: the order stays as it was
      else if (r.conflict) { if (h) h.conf = r; toast((h ? h.party : 'An order') + ': somebody else changed it. Open it to choose.'); buzz([40, 60, 40]); }
      else {
        S.recent.push({ t: Date.now(), s: r.s || 0, code: it.o.code, lines: newOf(it), was: it.was || [] }); DB.put('kv', 'recent', S.recent);
        if (h) { if (r.ch) h.ch = r.ch; h.hold = r.hold || h.hold || ''; delete h.back; if (r.lines) h.lines = r.lines; delete h.note; delete h.miss; if (r.moved && r.moved.length) { h.miss = r.moved; h.note = r.moved.map(m => m[0] + ': ' + szTxt(m[0], m[1]) + (m[2] === 'BO' ? ' on back-order' : ' as extra')).slice(0, 3).join(' · ') + ', booked by somebody else first'; toast('Order ' + r.no + ', ' + h.note); buzz([40, 60, 40]); }
          else if (r.freed && r.freed.length) { h.note = r.freed.map(m => m[0] + ': ' + szTxt(m[0], m[1])).slice(0, 3).join(' · ') + ' came from stock after all'; toast('Order ' + r.no + ', ' + h.note); } }
        if (r.hold) toast('Order ' + r.no + ' saved · on hold: waits for Niraj or the owner');   // Hold supply v2 (owner 27 Dec): the party is on hold
      }
      await Promise.all([DB.put('kv', 'hist', S.hist), DB.del('outbox', it.pid)]).catch(() => {});
    }
    await DB.put('kv', 'hist', S.hist);
  } finally { flushing = false; pill(); if (S.view === 'home') home(); else if (S.view === 'low') lowDraw(); else if (S.view === 'board' && S.brd) boardDraw(); else if (S.view === 'done') { doneState(); const h = S.doneH; if (h && h.lines && !h.cx && $('dpv') && (h.no || 0) !== COPY.no) copyShow(h); } }
}
let drafting = false, asking = false;   // one at a time: a slow answer never runs into the next
async function draft() {
  const o = realOrd(); if (drafting || !o || o.prac || o.edit || o.test || !S.sess || !o.lines.length || (o.drafted && o.drafted >= o.changed)) return;
  const at = Date.now(), lines = [];
  o.lines.forEach(l => { if (sum(l.q)) lines.push([l.d, l.fit, l.q, l.scan, '', '']); if (sum(l.ex)) lines.push([l.d, l.fit, l.ex, l.scan, 'EXTRA', '']); if (sum(l.bo)) lines.push([l.d, l.fit, l.bo, l.scan, 'BO', '']); });
  drafting = true;
  try { await call('api_fapDraft', o.fair, { pid: o.pid, code: o.code, party: o.party, lines: lines }, status()); if (realOrd() === o) { o.drafted = at; DB.put('kv', 'ord', JSON.parse(JSON.stringify(o))).catch(() => {}); } } catch (e) { /* next time */ } finally { drafting = false; }
}
const oldList = () => !!(S.F && S.F.ls && S.bal && S.bal.ls && S.bal.ls !== S.F.ls);   // the office changed the fair stock list after this phone loaded it
function newList(ls) { if (!S.F || !S.F.ls || !ls || ls === S.F.ls || S.lsSaid === ls) return; S.lsSaid = ls; S.bal.ls = ls; toast('The stock list is new: tap Load again on the first page'); if (S.view === 'home') home(); }
async function balance() {
  if (asking || !S.sess || !S.F || document.hidden) return; const t = Date.now(); asking = true;
  try {
    const b = await call('api_fapBalance', S.F.fair.name, Object.assign(status(), { tag: S.bal && S.bal.tag })); if (b && b.same) { S.bal.t = t; S.bal.at = b.at; S.bal.s = b.s; newList(b.ls); chIn(); return; } if (!b || !b.left) return;
    S.bal = { t: t, s: b.s, left: b.left, pty: b.pty, ex: b.ex, at: b.at, tag: b.tag, ls: b.ls, ch: b.ch || {} }; newList(b.ls); chIn(); S.recent = S.recent.filter(x => x.t > t - 60000); DB.put('kv', 'bal', S.bal).catch(() => {});
    if (S.view === 'order') { design(); totals(); } else if (S.view === 'home') home(); else if (S.view === 'low') lowDraw();
  } catch (e) { /* the last copy stays in use */ } finally { asking = false; }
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
  const tabs = (u.ofc ? [['stock', 'Stock'], ['up', 'Upload'], ['wh', 'Warehouse']] : []).concat([['ph', 'Phones'], ['px', 'Excel']]);
  if (!u.ofc && ['stock', 'up', 'wh'].includes(tab)) tab = 'ph';
  app().innerHTML = topBar('Office', S.F ? S.F.fair.name : '', '<button type="button" class="lnk" id="fback" aria-label="Back">' + ico('back') + '</button>') +
    '<div class="tabs t5">' + tabs.map(t => '<button type="button" class="chip" data-t="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>').join('') + '</div><div class="wrap" id="obox"><div class="skel b"></div></div>';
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
    '<div class="card" style="padding:4px 10px">' + (S.ofc.ex && L.length ? '<p class="xs mut xh">Extra pcs</p>' : '') + (L.slice(0, 300).map(w => '<div class="rv" style="padding:8px 0;display:flex;gap:8px;align-items:center"><div style="flex:1;min-width:0"><b>' + esc(w.d) + '</b> <span class="xs mut">' + esc(w.g) + ' · ' + esc(w.fit) + ' · ' + rs(w.mrp) + (w.core ? ' · core' : '') + '</span>' +
      '<div class="xs">' + esc(srcOf(w)) + ' · ' + (w.ao && !sum(w.po) && !sum(w.wh) ? 'no limit' + (w.ratio ? ' · ratio ' + esc(w.ratio) : '') : fmt(sum(w.po) + sum(w.wh)) + ' pcs · ' + w.po.map((v, i) => v + w.wh[i] ? SZ[i] + (v + w.wh[i]) : '').filter(Boolean).join(' ')) + '</div></div>' +
      (S.ofc.ex ? '<input type="number" inputmode="numeric" min="0" data-xn="' + esc(w.d) + '" value="' + (w.xn || '') + '" placeholder="' + (w.core || w.extra ? 'no limit' : '0') + '" aria-label="Extra pcs of ' + esc(w.d) + '" style="flex:none;width:76px;min-height:44px;border:1px solid var(--grey);border-radius:10px;padding:6px;font-size:15px;text-align:right">'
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
  box.innerHTML = '<div class="sh" style="padding-bottom:12px"><h3>1 · Template</h3><button type="button" class="btn ghost" id="utpl" style="margin-top:8px">Download the template</button><details class="fold2"><summary>What goes in each column</summary><p class="sm mut" style="margin:0 0 4px">Design, Source (PO / As order), Group, Fit, MRP, Total pcs and Size ratio (1:2:2:1:1), or the pieces per size. Extra order: Yes to allow booking past the balance.</p></details></div>' +
    '<div class="sh" style="padding-bottom:12px"><h3>2 · Filled Excel</h3><label class="btn fil" style="margin:8px 0">Choose the file<input type="file" id="ufile" accept=".xlsx,.xls,.csv"></label><label class="sm" style="display:flex;gap:10px;align-items:center;min-height:44px"><input type="checkbox" id="urep" checked><span>Replace what was uploaded before<br><span class="xs mut">Warehouse picks stay</span></span></label><div id="uprev"></div></div>';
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
  box.innerHTML = '<div class="band sm">Fresh stock' + (O.asOn ? ' as on ' + esc(O.asOn) : '') + ' · <b>' + L.length + '</b> designs · taking <b>' + Object.values(W).filter(w => sum(w.wh)).length + '</b>' + (O.gd ? '' : ' · <span class="warn">this stock file has no godown: assorted cannot be left out</span>') + '</div>' +
    '<input class="in" id="wq" placeholder="Find a design or group" value="' + esc(S.whQ || '') + '" style="margin-bottom:10px">' +
    '<div class="card" style="padding:4px 10px">' + L.slice(0, 200).map(x => { const w = W[x[0]], on = !!(w && sum(w.wh));
      return '<div style="border-bottom:1px solid var(--line);padding:6px 0"><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="checkbox" data-w="' + esc(x[0]) + '"' + (on ? ' checked' : '') + '><span style="flex:1"><b>' + esc(x[0]) + '</b> <span class="xs mut">' + esc(x[1]) + ' · ' + esc(x[2]) + ' · ' + rs(x[3]) + (x[5] ? ' · core' : '') + '</span><br><span class="xs">fresh ' + fmt(sum(x[4])) + ': ' + x[4].map((v, i) => v ? SZ[i] + v : '').filter(Boolean).join(' ') + '</span></span></label>' +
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
  box.innerHTML = '<div id="phl"><div class="skel b"></div></div>';
  await draw(); clearInterval(S.phT); S.phT = setInterval(() => { if (S.view === 'office' && $('phl')) draw(); else clearInterval(S.phT); }, T.bal);
}
async function pratham(box) {
  const fair = S.F ? S.F.fair.name : '';
  box.innerHTML = '<div class="sh" style="padding-bottom:12px"><h3>Orders for Pratham</h3><button type="button" class="btn" id="pxgo" style="margin-top:8px"' + (fair ? '' : ' disabled') + '>Download for ' + esc(fair || 'the fair') + '</button><details class="fold2"><summary>What is in the Excel</summary><p class="sm mut" style="margin:0 0 4px">Every saved order line with its mark: stock, extra booking, extra booking (core), back-order, as order. Tops (S M L) and bottoms (28 30 32) are on their own sheets, then one sheet per mark.</p></details></div>';
  $('pxgo').onclick = async () => { const b = $('pxgo'); b.disabled = true; b.textContent = 'Preparing…';
    try {
      const [X, r] = await Promise.all([xlsx(), call('api_fapPratham', fair)]), head = b => ['Order', 'Date', 'Party code', 'Party', 'Salesman', 'Design', 'Group', 'Fit', 'MRP'].concat(b ? WZ : SZ, ['Pcs', 'Mark', 'Source', 'Ratio', 'Rest of this order']);
      const bot = l => +(isBottom(l[0]) || /TROUSER|DENIM|JEAN|BOTTOM/i.test(l[1]) || /^[FAP]\/F$/i.test(l[2])), by = {}; let n = 0;   // tops S M L, bottoms 28 30 32: a sheet each
      const put = (k, b, row) => (by[k] = by[k] || [head(b)]).push(row);
      r.orders.forEach(o => { const tot = [0, 0]; o.lines.forEach(l => { tot[bot(l)] += sum(l[4]); }); o.lines.forEach(l => { const b = bot(l), m = MARK[l[5]] || l[5], rest = tot[1 - b]; n++;
        const row = [o.no, o.date, o.code, o.party, o.exec, l[0], l[1], l[2], l[3]].concat(l[4], [sum(l[4]), m, l[6], l[7] ? 'Ratio changed' : '', rest ? rest + ' pcs on sheet ' + (b ? 'Tops' : 'Bottoms') : '']); put(b ? 'Bottoms' : 'Tops', b, row); put(m + (b ? ' · bottoms' : ' · tops'), b, row); }); });
      const wb = X.utils.book_new(), w = [7, 10, 10, 26, 16, 12, 14, 8, 8].concat(SZ.map(() => 7), [7, 18, 12, 14, 24]);
      Object.keys(by).sort((a, b) => /^(Tops|Bottoms)$/.test(b) - /^(Tops|Bottoms)$/.test(a) || b.localeCompare(a)).forEach(k => X.utils.book_append_sheet(wb, sheetOf(X, by[k], w), k.slice(0, 31)));
      X.writeFile(wb, 'Fair orders for Pratham - ' + fair + '.xlsx'); toast(n + ' lines');
    } catch (e) { toast(e.message); } b.disabled = false; b.textContent = 'Download for ' + fair; };
}
