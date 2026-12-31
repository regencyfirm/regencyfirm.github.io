/* Regency Family (owner 26 Dec: 'Yes, but papers open from Drive'): the family's phone app.
   Kept on the phone (IndexedDB) and drawn from there first: the shelf list (names, kinds, folders, dates), pins, renewal dates and the words
   of 'If something happens'. A paper being added waits here only until it is filed, then its picture is deleted (plus.js).
   NEVER kept on the phone: the family's papers or any preview of them, or a number of an ID or an account. A tap opens the file from Drive with the person's own Google
   account, so a lost phone carries no IDs. The phone's copy is wiped on sign-out and after 5 days without use.
   Server: Fmp.js in the Regency app (api_fmp* through the main app's doPost, plain-text POSTs). */
'use strict';
const VER = '2026-12-31a';
const Q = new URLSearchParams(location.search);
const API = Q.get('api') || 'https://script.google.com/macros/s/AKfycbwoCvLVjMpwo2BGd6uI_JyBPwTSpCSXsK3ePJZ4EWqN51uE-QhdabSFTRNRWLPjGd0Jbw/exec';
const IDLE = 5 * 864e5;                  // 5 days without use = the phone forgets everything
const REF = Q.has('test') ? 3000 : 600000;   // list refresh every 10 min while open
const FULL = 'https://regencyfirm.github.io/family/';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const dmy = s => { const m = /^(\d{4})-(\d\d)(?:-(\d\d))?/.exec(String(s || '')); return m ? (m[3] ? Number(m[3]) + ' ' : '') + MON[m[2] - 1] + ' ' + m[1] : String(s || ''); };
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const today = () => iso(new Date());
const dayDiff = (a, b) => Math.round((new Date(a + 'T00:00:00') - new Date(b + 'T00:00:00')) / 864e5);
const base = n => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '');
const shelfName = n => String(n || '').replace(/^\d+\)\s*/, '');

/* ---------------------------------------------------------------- the phone's own store (names and dates only) */
const DB = (() => {
  let p; const open = () => p || (p = new Promise((ok, no) => { const r = indexedDB.open('regency-family', 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains('kv')) r.result.createObjectStore('kv'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }));
  const tx = (mode, f) => open().then(d => new Promise((ok, no) => { const t = d.transaction('kv', mode), r = f(t.objectStore('kv')); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
  return { get: k => tx('readonly', o => o.get(k)), put: (k, v) => tx('readwrite', o => o.put(v, k)),
    putPic: (out, id, buf) => tx('readwrite', o => { o.put(buf, 'pic:' + id); return o.put(out, 'out'); }), dropPic: (out, id) => tx('readwrite', o => { o.delete('pic:' + id); return o.put(out, 'out'); }),   // the list and the picture change together
    clear: () => tx('readwrite', o => o.clear()) };
})();
const S = { sess: null, D: null, tab: 'home', shelf: null, q: '', rec: [], net: true, busy: false, X: null, out: [], mem: {}, now: '', sub: null, subs: [], ep: 0, fs: '' };   // fs = how far the first steps are (first.js); X = the second call (pick lists, 'If something happens', asks); out = waiting to go; ep = goes up at every wipe
const keep = (k, v) => DB.put(k, v).catch(() => {});

/* ---------------------------------------------------------------- server calls (plain text POST: no preflight) */
async function post(fn, args, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || (fn === 'api_fmpAdd' ? 240000 : 45000));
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
    const r = await post('api_fmpResume', [S.sess.dev]);
    if (!r || r.error) { await wipe('Please sign in again.'); throw new Error('Please sign in again.'); }
    S.sess.token = r.token; S.sess.user = r.user; await keep('sess', S.sess);
    return post(fn, [S.sess.token, ...a]);
  }
}
function setNet(on) { if (S.net !== on) { S.net = on; asOf(); } }

/* ---------------------------------------------------------------- look (white, navy for taps, red only for attention) */
document.head.insertAdjacentHTML('beforeend', '<style>' + [
  '#app{padding-bottom:calc(72px + env(safe-area-inset-bottom))}',
  '.nav{position:fixed;left:0;right:0;bottom:0;z-index:30;background:#fff;border-top:1px solid var(--line);display:flex;justify-content:center;padding:4px 4px calc(4px + env(safe-area-inset-bottom))}',
  '.nav button{flex:1;max-width:130px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;font-size:12px;font-weight:600;color:var(--mut);border-radius:10px;position:relative}',
  '.nav button svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.8}.nav button[aria-current=page]{color:var(--navy)}.nav button[aria-current=page] svg{stroke-width:2.3}',
  '.nav .dot{position:absolute;top:2px;left:calc(50% + 8px);background:var(--deep);color:#fff;border-radius:999px;font-size:12px;padding:0 5px;line-height:16px}',
  '.in{width:100%;border:1.5px solid var(--grey);border-radius:12px;padding:12px 14px;font-size:16px}.in:focus{outline:none;border-color:var(--navy)}',
  '.row{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border-bottom:1px solid var(--line);padding:11px 2px;min-height:56px}.row .m{flex:1;min-width:0}',
  '.row .m b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.row .m>span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.row .r{text-align:right;flex:none;font-size:13px}.row .r b{display:block;font-size:17px;color:var(--navy)}',
  '.dr{display:flex;align-items:center;border-bottom:1px solid var(--line)}.dr a{flex:1;min-width:0;display:flex;gap:10px;align-items:center;padding:11px 2px;min-height:58px}.dr a .m{flex:1;min-width:0}',
  '.dr a .m b{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dr a .m>span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.star{flex:none;width:44px;height:44px;font-size:22px;color:var(--grey)}.star[aria-pressed=true]{color:var(--navy)}',
  '.k{flex:none;width:44px;height:44px;border-radius:10px;background:var(--band);color:var(--navy);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;letter-spacing:.02em}',
  '.k.pdf{background:#ecebf8}.k.photo{background:#e8f1fb;color:#1d4f91}.k.scan{background:#eef6f1;color:var(--grn)}',
  '.tag{display:inline-block;border-radius:6px;padding:1px 6px;font-size:12px;font-weight:700;white-space:nowrap}.tag.red{background:#fdecec;color:var(--deep)}.tag.amb{background:var(--ambg);color:var(--amb)}.tag.grn{background:var(--grng);color:var(--grn)}.tag.nv{background:#ecebf8;color:var(--navy)}',
  '.asof{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--mut);margin:-2px 0 10px}',
  '.sec{display:flex;justify-content:space-between;align-items:baseline;margin:18px 0 2px}.sec h3 small{font-family:Montserrat,sans-serif;font-size:12px;color:var(--mut);font-weight:600;margin-left:6px}',
  '.att{border:1.5px solid #f3c7c7;background:#fff8f8;border-radius:14px;padding:4px 12px;margin-bottom:6px}.att .row:last-child,.att .dr:last-child{border-bottom:0}',
  '.path{font-size:12px;font-weight:700;color:var(--mut);text-transform:none;margin:14px 0 0;padding:6px 0 2px;border-bottom:1px solid var(--line)}',
  '.modal{position:fixed;inset:0;z-index:50;background:rgba(18,18,18,.45);display:flex;align-items:flex-end;justify-content:center}.modal .box{background:#fff;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px 14px calc(16px + env(safe-area-inset-bottom))}',
  '.acts{display:flex;gap:8px;margin:14px 0 4px}.acts .btn{flex:1;padding:13px 8px;font-size:15px}',
  '.toast{position:fixed;left:50%;top:calc(66px + env(safe-area-inset-top));width:max-content;pointer-events:none;transform:translateX(-50%);background:var(--ink);color:#fff;border-radius:12px;padding:10px 14px;z-index:70;font-size:14px;max-width:min(520px,92%)}',
  '.off{border-radius:999px;padding:5px 10px;font-size:12px;font-weight:600;background:var(--ambg);color:var(--amb)}',
  '.empty{padding:18px 4px;color:var(--mut);font-size:14px}',
  '@media (min-width:700px){#app{max-width:720px}}',
  /* readability (owner 28 Dec, as the main app's v377 layer + golden g38): text a touch darker, nothing under 12px, smart columns: thin dividers, a light band every other row, header on the grey band with a navy line, tight padding */
  'html,body{font-weight:500}',
  'table.t{font-variant-numeric:tabular-nums}table.t th{color:var(--ink);font-weight:700;font-size:12px;background:var(--band);border-bottom:2px solid var(--navy);padding:5px 6px}table.t td{padding:5px 6px}table.t th+th,table.t td+td{border-left:1px solid #e3e6ee}table.t tbody tr:nth-child(even){background:#fafbfd}',
  /* new look (owner 27 Dec, g33; built 29 Dec): white sheets on the light grey page as in the main app, the date itself on every renewal, shelves as tiles, drawn icons, 44 px taps */
  'html,body{background:var(--band)}::selection{background:#dcdaf3}button:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid var(--navy);outline-offset:2px}',
  '.ic{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none;display:block}.lnk{min-height:44px;min-width:44px}.lnk .ic{margin:auto}',
  '.top{min-height:60px}.top .t b{font-size:21px;line-height:1.15}.asof{margin:-10px 0 0}.asof .lnk{padding:0 4px}.sec{align-items:center;min-height:44px;margin:8px 0 2px}.sec h3{font-size:19px}',
  '.sh{background:#fff;border-radius:16px;padding:2px 14px;margin:0 0 10px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.sh>.dr:last-child,.sh>.row:last-child{border-bottom:0}.in{background:#fff}.row:active,.dr a:active,.shf:active{background:#f1f0fb}',
  '.fnd{display:flex;align-items:center;gap:10px;width:100%;min-height:50px;background:#fff;border:1.5px solid var(--grey);border-radius:14px;padding:0 14px;color:var(--mut);font-size:16px;text-align:left}.fnd .ic{color:var(--navy)}',
  '.dt{flex:none;width:48px;min-height:48px;border-radius:12px;background:var(--band);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;font-size:12px;font-weight:700}.dt b{font-size:19px!important;font-weight:700!important;font-variant-numeric:tabular-nums}.dt.red{background:#fdecec;color:var(--deep)}.dt.amb{background:var(--ambg);color:var(--amb)}',
  '.g2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 12px}.shf{background:#fff;border-radius:16px;min-height:104px;padding:13px 14px;text-align:left;display:flex;flex-direction:column;justify-content:space-between;gap:10px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.shf .tp{display:flex;justify-content:space-between;align-items:center;color:var(--navy)}.shf .n{font-size:15px;font-weight:700;font-variant-numeric:tabular-nums}.shf .nm{font-size:15px;font-weight:600;line-height:1.25;overflow-wrap:anywhere}',
  '.star{display:grid;place-items:center}.star[aria-pressed=true] .ic{fill:currentColor}.k{height:48px;border-radius:12px}.path{border:0;margin:12px 0 4px;padding:0 2px;font-size:13px;color:var(--ink)}',
  '.nav button svg{padding:3px 14px;width:50px;height:28px;border-radius:999px}.nav button[aria-current=page] svg{background:#ecebf8;stroke-width:2}.nav button{gap:1px;padding:5px 2px;min-height:50px}',
  /* calmer (owner 30 Dec, g13): Guide on the bar, one line for how fresh the list is, one line under each name, lower tiles */
  '.gdb{flex:none;font-size:13px;padding:8px 2px}.top{gap:6px}.top .t .lg{font-size:18px}.asof{display:block;margin:-10px 0 0}.asof .lnk{display:flex;align-items:center;gap:6px;width:100%;color:var(--mut);font-weight:500;text-align:left;padding:0 2px}.asof .ic{width:15px;height:15px;margin:0;color:var(--navy)}.asof b{color:var(--amb)}',
  '.du{font-weight:700}.du.red{color:var(--deep)}.du.amb{color:var(--amb)}.row .m .du,.dr a .m .du{display:inline;font-size:12px;font-weight:700}.shf{min-height:78px;padding:10px 12px;gap:6px}.tl{min-height:56px}',
  '@media (min-width:700px){.g2{grid-template-columns:repeat(3,1fr)}}@media (prefers-reduced-motion:no-preference){.modal .box{animation:up .22s cubic-bezier(.16,1,.3,1)}@keyframes up{from{transform:translateY(28px)}}}',
].join('') + '</style>');

const IC = {
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>',
  papers: '<path d="M4 6h6l2 2h8v11H4z"/>',
  dates: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/><path d="M9 15l2 2 4-4"/>'
};
const GI = {   // drawn icons, one line weight
  ref: '<path d="M19 8a8 8 0 1 0 1 6M20 4v5h-5"/>', dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', back: '<path d="M15 5l-7 7 7 7"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', star: '<path d="M12 3.800l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z"/>',
  house: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/>', car: '<path d="M4 16v-4l2-5h12l2 5v4zM4 12h16"/><circle cx="7.5" cy="17" r="1.8"/><circle cx="16.5" cy="17" r="1.8"/>', shield: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
  heart: '<path d="M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z"/>', cap: '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>', bank: '<path d="M4 9l8-5 8 5zM5 20h14M7 9v8M12 9v8M17 9v8"/>', id: '<path d="M4 6h16v12H4z"/><circle cx="9" cy="11" r="2"/><path d="M6.5 16c.5-1.5 4.5-1.5 5 0M14 10h4M14 13h4"/>', land: '<path d="M4 19l5-11 4 7 2-3 5 7z"/>'
};
const ico = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (GI[k] || IC[k] || GI2[k]) + '</svg>';
const shelfIcon = n => /vehicle|car\b|bike/i.test(n) ? 'car' : /insur|polic|mediclaim/i.test(n) ? 'shield' : /health|medic|hospital/i.test(n) ? 'heart' : /educat|school|college|certificate/i.test(n) ? 'cap' : /bank|loan|credit|invest|tax|itr/i.test(n) ? 'bank' : /\bids?\b|passport|aadha|identity|\bpan\b/i.test(n) ? 'id' : /land|propert|plot/i.test(n) ? 'land' : /house|home|flat/i.test(n) ? 'house' : 'papers';
const NAMES = { home: 'Home', papers: 'Papers', dates: 'Renewals' };
const app = () => $('app');
function topBar(title, sub, left) {
  const own = S.tab === 'papers' && S.shelf != null;   // a shelf's name stays as Avinash wrote it
  return '<div class="top">' + (left || '<img class="logo" src="icons/icon-192.png" alt="">') + '<div class="t"><b class="' + (String(title).length > 13 ? 'lg' : '') + (own ? ' ndt' : '') + '">' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>' +
    (S.net || S.tab !== 'add' ? '' : '<span class="off">Offline</span>') + '<button type="button" class="lnk gdb" id="tgd">Guide</button><button type="button" class="lnk" id="tmore" aria-label="More">' + ico('dots') + '</button></div>';
}
function nav() {
  const n = attention().length;
  return '<nav class="nav">' + ['home', 'papers', 'dates'].map(k => '<button type="button" data-tab="' + k + '"' + (S.tab === k ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>' + NAMES[k] +
    (k === 'dates' && n ? '<span class="dot">' + n + '</span>' : '') + '</button>').join('') + '</nav>';
}
/* Guide on the top bar of every screen (owner 30 Dec): its words sit in guide.js, read on the first tap only */
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('#tgd') || document.querySelector('.modal')) return; if (window.gdOpen) return window.gdOpen();
  const s = document.createElement('script'); s.src = 'guide.js'; s.onload = () => window.gdOpen(); s.onerror = () => { s.remove(); toast('The guide opens when the signal is back.'); }; document.head.appendChild(s);
});
let toastT;
function toast(msg) { const old = document.querySelector('.toast'); if (old) old.remove(); clearTimeout(toastT);
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg; document.body.appendChild(d); toastT = setTimeout(() => d.remove(), 2800); return d; }
function modal(html, wire) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="box" role="dialog" aria-modal="true">' + html + '</div>';
  const close = () => m.remove(); m.addEventListener('click', e => { if (e.target === m) close(); });
  document.body.appendChild(m); wire(m, close); return m;
}

/* ---------------------------------------------------------------- data helpers */
const D = () => S.D || { shelves: [], docs: [], pins: [], exp: {}, ren: [] };
const docById = id => D().docs.find(d => d[0] === id);
const shelfOf = i => D().shelves.find(s => s[0] === i);
const soonDays = () => { const x = D(); return x.soon && x.today ? Math.max(1, dayDiff(x.soon, x.today)) : 30; };
function dueTag(d) {   // in words, in the line under the name (the date box beside it has the colour too)
  if (!d) return ''; const n = dayDiff(d, today());
  if (n < 0) return '<b class="du red">Overdue' + (String(d).slice(0, 4) === today().slice(0, 4) ? '' : ' since ' + esc(dmy(d))) + '</b> · ';
  if (n <= soonDays()) return '<b class="du amb">' + (n === 0 ? 'Due today' : 'Due in ' + n + ' day' + (n === 1 ? '' : 's')) + '</b> · ';
  return esc(dmy(d)) + ' · ';
}
function dateBox(d) {   // the day and month, red once it has passed, amber when it is near
  const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(d || '')); if (!m) return '<span class="dt">' + ico('dates') + '</span>'; const n = dayDiff(m[0], today());
  return '<span class="dt' + (n < 0 ? ' red' : n <= soonDays() ? ' amb' : '') + '"><b>' + Number(m[3]) + '</b>' + MON[m[2] - 1] + '</span>';
}
function allDates() {   // renewals and papers with an expiry date, soonest first; a renewal whose paper is here is one line, the paper's (it opens)
  const E = D().exp || {}, L = Object.keys(E).map(id => ({ d: E[id].d, e: E[id], doc: docById(id) })).filter(x => x.doc && x.d);
  D().ren.forEach(r => { const x = L.find(y => y.d === r.d && !y.ren && y.e.item === r.item); if (x) { x.ren = r; } else L.push({ d: r.d, ren: r }); });
  return L.sort((a, b) => String(a.d || '9') < String(b.d || '9') ? -1 : String(a.d || '9') > String(b.d || '9') ? 1 : 0);
}
function attention() {   // renewals and paper expiries overdue or due soon, soonest first
  const lim = iso(new Date(Date.now() + soonDays() * 864e5)), out = [];
  allDates().forEach(x => { if (x.d && x.d <= lim) out.push(x); }); return out;
}
const ID_RX = /passport|aadha?r|\bpan\b|pan card|voter|driving|licen[cs]e|\bid\b|identity|birth cert/i;   // same as the Family tab's FP2 check
const isIdDoc = d => ID_RX.test(d[1] + ' ' + d[4] + ' ' + ((shelfOf(d[3]) || [])[1] || ''));
const link = d => d[2] === 'Scan' ? 'https://drive.google.com/drive/folders/' + encodeURIComponent(d[0]) : 'https://drive.google.com/file/d/' + encodeURIComponent(d[0]) + '/view';
const kindCls = k => /^PDF$/.test(k) ? 'pdf' : /^Photo$/.test(k) ? 'photo' : /^Scan$/.test(k) ? 'scan' : '';
const remName = (d, e) => { const t = (e && e.item) || base(d[1]), p = (D().P || [])[d[7]]; return t + (p && p !== 'Family' && t.indexOf(p) < 0 ? ' · ' + p : ''); };
const rep = r => r && r.rep && r.rep !== 'Once' ? w('repeats ' + r.rep.toLowerCase()) : '';
function docRow(d, opt) {   // names, folders and shelves stay as they were typed (ndt), the app's own words follow the language
  opt = opt || {}; const e = (D().exp || {})[d[0]], sh = shelfOf(d[3]), pinned = D().pins.indexOf(d[0]) >= 0;
  const sub = opt.item ? [base(d[1]), rep(opt.ren)].filter(Boolean).join(' · ') : [opt.noShelf ? '' : shelfName(sh && sh[1]), opt.noPath ? '' : d[4], d[2] === 'Scan' ? w('scan') : '', d[5] ? dmy(d[5]) : ''].filter(Boolean).join(' · ');
  return '<div class="dr"><a href="' + link(d) + '" target="_blank" rel="noopener noreferrer" data-open="' + esc(d[0]) + '">' +
    (opt.date ? dateBox(opt.date) : '<span class="k ' + kindCls(d[2]) + '">' + esc(String(d[2] || 'FILE').slice(0, 5)) + '</span>') + '<span class="m"><b class="ndt">' + esc(opt.item || base(d[1])) + '</b><span class="xs mut">' + (e && e.d ? dueTag(e.d) : '') + '<span class="ndt">' + esc(sub) + '</span></span></span></a>' +
    (opt.bell ? bell(remName(d, e), e && e.d) : S.sess.user.mgr || opt.plain ? '' : '<button type="button" class="star" data-pin="' + esc(d[0]) + '" aria-pressed="' + pinned + '" aria-label="' + (pinned ? 'Unpin' : 'Pin to Home') + '">' + ico('star') + '</button>') + '</div>';
}

/* ---------------------------------------------------------------- start: draw from the phone's copy first, then ask the server */
(async function start() {
  const first = !window.ONPHONE;   // the very first opening: nothing is kept yet, so the sign-in page shows before the phone's store is asked; the lettering follows
  if (first) { signIn(); requestAnimationFrame(() => setTimeout(() => { if (window.letters) window.letters(); }, 250)); }
  try {
    const [sess, last] = await Promise.all([DB.get('sess'), DB.get('last')]);
    if (sess && last && Date.now() - last > IDLE) { await wipe('Not used for 5 days: this phone forgot the list. Please sign in again.'); return boot(); }
    if (sess) { const [d, rec, x, out, fs] = await Promise.all(['D', 'rec', 'X', 'out', 'fs'].map(DB.get)); S.sess = sess; S.fs = fs || ''; fsLs('rg_fm_in', '1'); S.D = d || null; S.rec = rec || []; S.X = x || null; S.out = out || []; }
  } catch (e) { /* private mode: works for this visit only */ }
  if (!S.sess) { if (!first) signIn(); } else { touch(); draw(); refresh(); }
  boot();
})();
function boot() {
  if (boot.done) return; boot.done = 1;
  setInterval(() => refresh(), REF); setInterval(() => { if (S.out.some(x => !x.err)) sendOut(); }, Q.has('test') ? 1500 : 30000);
  window.addEventListener('online', () => { setNet(true); refresh(); });
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || !S.sess) return;
    const last = await DB.get('last').catch(() => 0); if (last && Date.now() - last > IDLE) return wipe('Not used for 5 days: this phone forgot the list. Please sign in again.');
    touch(); if (!S.D || Date.now() - (S.D.got || 0) > 120000) refresh();
  });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
function touch() { keep('last', Date.now()); }
async function wipe(msg) {   // sign-out, a refused key or 5 idle days: nothing of the family's stays on this phone, papers still waiting to go too
  const lost = S.out.length || ((await DB.get('out').catch(() => 0)) || []).length; if (msg && lost && !/^Signed out/.test(msg)) msg += ' What was still waiting to be sent is deleted: add it again.';
  S.ep++; dropDraft(); S.X = null; S.out = []; S.mem = {}; S.now = ''; S.sub = null; S.subs = []; S.fs = ''; fsLs('rg_fm_u', null); document.querySelectorAll('.modal').forEach(m => m.remove());
  S.sess = null; S.D = null; S.rec = []; S.q = ''; S.shelf = null;
  try { await DB.clear(); } catch (e) { /* nothing kept */ }
  try { sessionStorage.removeItem('rg_b5ok'); } catch (e) { /* none */ }
  signIn(msg || ''); backSync();
}
async function refresh(force) {
  if (!S.sess || S.busy || (document.hidden && !force)) return; S.busy = true; asOf(); const ep = S.ep;
  try {
    const d = await call('api_fmpLoad', !!force); if (S.ep !== ep) return; d.got = Date.now(); S.D = d; S.sess.user = d.user; keep('sess', S.sess); keep('D', d);
    calmDraw(); sendOut();
    if (!S.X || force || Date.now() - (S.X.got || 0) > 18e5) { const x = await call('api_fmpMore'); if (S.ep !== ep) return; x.got = Date.now(); S.X = x; keep('X', x); calmDraw(); }
  } catch (e) { if (S.ep !== ep) return; if (e.srv) toast(e.message); else if (force) toast(S.D ? 'No internet: showing the list kept on this phone' : 'No internet just now.'); if (fsOn() && !S.D && !document.querySelector('.modal')) { S.busy = false; draw(); } } finally { S.busy = false; asOf(); }
}
const calmDraw = () => { if (S.tab !== 'add' && !(fsOn() && $('fsgo')) && !document.querySelector('.modal') && !(document.activeElement && document.activeElement.id === 'fq')) draw(); };   // never under somebody's fingers
const when = t => { const m = /^(\d{4}-\d\d-\d\d)\D+(\d\d):(\d\d)/.exec(String(t || '')); return m ? (m[1] === today() ? 'today' : dmy(m[1])) + ', ' + ((+m[2] % 12) || 12) + ':' + m[3] + (+m[2] < 12 ? ' am' : ' pm') : String(t || ''); };
function asOf() {
  const el = $('asof'); if (!el) return; const d = S.D;
  el.innerHTML = '<button type="button" class="lnk xs" id="aref" title="Refresh"><span>' + (S.busy ? 'Refreshing…' : (S.net ? '' : '<b>Offline</b> · ') + (d ? 'List as of ' + esc(when(d.at)) : 'No list on this phone yet')) + '</span>' + ico('ref') + '</button>';
  $('aref').onclick = () => refresh(true);
}

/* ---------------------------------------------------------------- the phone's back button: one step back inside the app; from Home it closes the app
   The phone's history always holds one entry for each step away from Home (a tab, a shelf, a page of 'If something happens', an open window). */
const deep = () => !S.sess ? 0 : document.querySelectorAll('.modal').length + (S.tab === 'home' ? 0 : 1) + (S.tab === 'papers' && S.shelf != null ? 1 : 0) + (S.tab === 'sos' ? S.subs.length : 0);
const held = () => (history.state && history.state.step) || 0;
let backing = 0;   // the app itself is taking entries off
function backSync() {
  if (backing) return; const want = deep(), have = held();
  for (let i = have + 1; i <= want; i++) history.pushState({ step: i }, '');
  if (want < have) { backing = setTimeout(() => { backing = 0; backSync(); }, 600); history.go(want - have); }
}
function stepBack() {
  const m = document.querySelectorAll('.modal'); if (m.length) return m[m.length - 1].remove();
  if (S.tab === 'add') return leaveAdd(); if (S.tab === 'sos' && S.subs.length) return sosBack();
  if (S.tab === 'papers' && S.shelf != null) { S.shelf = null; return draw(); }
  go('home');
}
window.addEventListener('popstate', () => {
  if (backing) { clearTimeout(backing); backing = 0; } else for (let n = deep() - held(); n > 0; n--) stepBack();
  backSync();
});
new MutationObserver(backSync).observe(document.body, { childList: true });   // windows are put straight on the page

/* ---------------------------------------------------------------- screens */
function go(tab) { S.tab = tab; S.shelf = null; S.sub = null; S.subs = []; window.scrollTo(0, 0); draw(); if (tab === 'sos' ? S.X && S.X.sos : tab === 'dates' && S.D) fsDone(tab); }
function draw() {
  if (!S.sess) return;
  if (S.tab === 'papers' && S.shelf != null) { shelf(S.shelf); return backSync(); }
  ({ home: home, papers: papers, dates: dates, add: addScreen, sos: sosScreen })[S.tab](); backSync();
}
function page(title, sub, body, left, bare) {   // bare = without the 'List as of' line
  app().innerHTML = topBar(title, sub, left) + '<div class="wrap">' + (bare ? '' : '<div class="asof" id="asof"></div>') + fsRow() + body + '</div>' + nav();
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
  $('tmore').onclick = moreMenu; if ($('fsrow')) $('fsrow').onclick = () => go('home'); asOf(); wire();
}
function loading() { return S.D ? '' : '<div class="skel b"></div><div class="skel" style="width:70%"></div><div class="skel b"></div><p class="mut sm">' + (S.net ? 'Bringing the list onto this phone…' : 'No internet. The list comes the first time the phone is online.') + '</p>'; }
function noOpenNote() { return D().noOpen ? '<p class="sm mut" style="margin:0 0 10px">You keep the dates here; opening papers is for the family only.</p>' : ''; }

function home() {
  if (fsOn()) return fsPage();
  const u = S.sess.user, N = attention(), A = N.slice(0, 3), P = D().pins.map(docById).filter(Boolean), R = S.rec.map(docById).filter(Boolean).filter(d => D().pins.indexOf(d[0]) < 0).slice(0, 3);
  let b = loading() + noOpenNote();
  if (S.D) {
    b += '<button type="button" class="fnd" id="hfind">' + ico('find') + 'Find a paper</button><div class="two' + (S.X && !S.X.sos ? ' one' : '') + '"><button type="button" class="tl" data-tab2="add">' + ico('cam') + 'Add a paper</button>' + (S.X && !S.X.sos ? '' : '<button type="button" class="tl w" data-tab2="sos">' + ico('help') + 'If something happens</button>') + '</div><div id="obox">' + outLine() + '</div>';
    if (N.length) b += '<div class="sec"><h3>Needs attention<small>' + N.length + '</small></h3><button type="button" class="lnk sm" data-tab2="dates">All dates</button></div><div class="sh">' + A.map(x => dateRow(x, 1)).join('') + '</div>';
    b += P.length ? '<div class="sec"><h3>Pinned<small>' + P.length + '</small></h3></div><div class="sh">' + P.map(d => docRow(d)).join('') + '</div>' : '';
    if (R.length) b += '<div class="sec"><h3>Opened lately</h3></div><div class="sh">' + R.map(d => docRow(d)).join('') + '</div>';
  }
  page('Family papers', (u.name || '') + (S.D ? ' · ' + D().docs.length + ' papers' : ''), b);
  if ($('obx')) $('obx').onclick = outBox; if ($('hfind')) $('hfind').onclick = () => { go('papers'); $('fq').focus(); };
}
function dateRow(x, tap) {   // one renewal or one paper with an expiry date: the date first, then what it is
  if (x.doc) return docRow(x.doc, { date: x.d, item: x.e.item, ren: x.ren, bell: !tap });
  const r = x.ren, el = tap ? 'button' : 'div'; return '<' + el + (tap ? ' type="button" data-tab2="dates"' : '') + ' class="row">' + dateBox(r.d) + '<div class="m"><b class="ndt">' + esc(r.item) + '</b><span class="xs mut">' + dueTag(r.d) + '<span class="ndt">' + esc([r.type, r.who, rep(r)].filter(Boolean).join(' · ')) + '</span></span></div>' + (tap ? '' : bell(r.item + (r.who && r.item.indexOf(r.who.split(/\s+/)[0]) < 0 ? ' · ' + r.who.split(/\s+/)[0] : ''), r.d)) + '</' + el + '>';
}
function shelfTiles() {
  const L = D().shelves.filter(s => s[2] > 0);
  return L.length ? '<div class="g2">' + L.map(s => '<button type="button" class="shf" data-shelf="' + s[0] + '" aria-label="' + esc(shelfName(s[1])) + ', ' + s[2] + ' paper' + (s[2] === 1 ? '' : 's') + '"><span class="tp">' + ico(shelfIcon(shelfName(s[1]))) + '<span class="n">' + s[2] + '</span></span><span class="nm ndt">' + esc(shelfName(s[1])) + '</span></button>').join('') + '</div>' : '<p class="empty">No papers yet.</p>';
}
function papers() {
  const q = S.q.trim().toLowerCase();
  let b = loading() + noOpenNote() + '<input class="in" id="fq" type="search" placeholder="Name, person or folder" aria-label="Find a paper" autocomplete="off" value="' + esc(S.q) + '" style="margin-bottom:10px"><div id="fres">' + results(q) + '</div>';
  page('Papers', S.D ? D().shelves.length + ' shelves · ' + D().docs.length + ' papers' : '', b);
  const i = $('fq'); i.oninput = () => { S.q = i.value; $('fres').innerHTML = results(i.value.trim().toLowerCase()); wire($('fres')); };
}
function results(q) {
  if (!q) return shelfTiles() + askRow();
  const words = q.split(/\s+/), hits = D().docs.filter(d => { const t = (d[1] + ' ' + d[4] + ' ' + ((shelfOf(d[3]) || [])[1] || '')).toLowerCase(); return words.every(w => t.indexOf(w) >= 0); });
  return '<p class="xs mut" style="margin:6px 0 0">' + hits.length + ' found</p>' + (hits.length ? '<div class="sh">' + hits.slice(0, 80).map(d => docRow(d)).join('') + '</div>' + (hits.length > 80 ? '<p class="empty">Type more to narrow it down.</p>' : '') : '<p class="empty">Nothing by that name.</p>') + askRow();
}
function shelf(i) {
  const s = shelfOf(i); if (!s) { S.shelf = null; return papers(); }
  const docs = D().docs.filter(d => d[3] === i).sort((a, b) => a[4].localeCompare(b[4]) || base(a[1]).localeCompare(base(b[1])));
  let b = noOpenNote(), path = null;
  docs.forEach(d => { if (d[4] !== path) { if (path !== null) b += '</div>'; path = d[4]; b += (path ? '<div class="path ndt">' + esc(path) + '</div>' : '') + '<div class="sh">'; } b += docRow(d, { noShelf: true, noPath: true }); }); if (path !== null) b += '</div>';
  page(shelfName(s[1]), docs.length + ' paper' + (docs.length === 1 ? '' : 's'), b || '<p class="empty">This shelf is empty.</p>', '<button type="button" class="lnk" id="tback" aria-label="Back">' + ico('back') + '</button>');
  $('tback').onclick = () => { S.shelf = null; draw(); };
}
function dates() {   // every date on one line of time: passed, next 30 days, later
  const near = soonDays(), L = allDates();
  const G = [['Overdue', x => x.d && dayDiff(x.d, today()) < 0], ['Next ' + near + ' days', x => { const n = x.d ? dayDiff(x.d, today()) : -1; return n >= 0 && n <= near; }], ['Later', x => x.d && dayDiff(x.d, today()) > near], ['No date yet', x => !x.d]];
  const b = loading() + (S.D ? G.map(g => { const R = L.filter(g[1]); return R.length ? '<div class="sec"><h3>' + g[0] + '<small>' + R.length + '</small></h3></div><div class="sh">' + R.map(x => dateRow(x)).join('') + '</div>' : ''; }).join('') || '<p class="empty">No renewal dates yet.</p>' : '');
  page('Renewals', 'Dates only: no numbers kept', b);
}
function wire(root) {
  root = root || document;
  root.querySelectorAll('[data-shelf]').forEach(b => b.onclick = () => { S.tab = 'papers'; S.shelf = Number(b.dataset.shelf); window.scrollTo(0, 0); draw(); });
  root.querySelectorAll('[data-ask]').forEach(b => b.onclick = () => askBox(S.tab === 'papers' ? S.q.trim() : ''));
  root.querySelectorAll('[data-rem]').forEach(b => b.onclick = () => remBox(b.dataset.t, b.dataset.rem));
  root.querySelectorAll('[data-tab2]').forEach(b => b.onclick = () => go(b.dataset.tab2));
  root.querySelectorAll('[data-open]').forEach(a => a.onclick = e => openDoc(e, a));
  root.querySelectorAll('[data-pin]').forEach(b => b.onclick = () => pin(b));
}

/* ---------------------------------------------------------------- open a paper: always from Drive, never a copy on the phone */
function openDoc(e, a) {
  touch(); const d = docById(a.dataset.open); if (!d) return;
  if (D().noOpen) { e.preventDefault(); return toast('Opening papers is for the family only'); }
  S.rec = [d[0]].concat(S.rec.filter(x => x !== d[0])).slice(0, 6); keep('rec', S.rec);
  if (!isIdDoc(d) || lockFresh()) { fsDone('paper'); return; }   // the link opens Drive at once
  e.preventDefault();
  lock().then(ok => { if (!ok) return;
    modal('<h2 class="ndt">' + esc(base(d[1])) + '</h2><p class="mut sm">Checked. It opens from Drive with your own Google account.</p><div class="acts"><button type="button" class="btn ghost" data-n>Close</button><a class="btn" data-y target="_blank" rel="noopener noreferrer" href="' + link(d) + '">Open from Drive</a></div>',
      (m, close) => { m.querySelector('[data-n]').onclick = close; m.querySelector('[data-y]').onclick = () => { setTimeout(close, 50); fsDone('paper'); }; }); });
}
const lockFresh = () => { try { return +(sessionStorage.getItem('rg_b5ok') || 0) > Date.now(); } catch (e) { return false; } };
async function lock() {   // ID papers: the phone's own fingerprint / face check first (as on the Family tab); phones without one open as before
  if (!window.PublicKeyCredential || !navigator.credentials) return true;
  try { if (!(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())) return true; } catch (e) { return true; }
  const rnd = n => crypto.getRandomValues(new Uint8Array(n)), b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))), unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  let id = ''; try { id = localStorage.getItem('rg_fmpcred') || ''; } catch (e) { /* none */ }
  try {
    if (!id) { const c = await navigator.credentials.create({ publicKey: { challenge: rnd(32), rp: { name: 'Regency Family' }, user: { id: rnd(16), name: S.sess.user.id || 'family', displayName: S.sess.user.name || 'Family' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' }, timeout: 60000 } });
      localStorage.setItem('rg_fmpcred', b64(c.rawId)); }
    else await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: unb(id) }], userVerification: 'required', timeout: 60000 } });
    sessionStorage.setItem('rg_b5ok', String(Date.now() + 5 * 60000)); return true;
  } catch (e) { toast("ID papers open after the phone's fingerprint / face check"); return false; }
}
async function pin(b) {
  const id = b.dataset.pin, on = b.getAttribute('aria-pressed') !== 'true';
  if (!S.net) return toast('Pins change when the phone is online');
  b.disabled = true;
  try { const r = await call('api_famPin', id, on); if (!r || r.error) throw new Error((r && r.error) || 'Could not pin'); S.D.pins = r.pins; keep('D', S.D); toast(on ? 'Pinned to Home' : 'Unpinned'); draw(); }
  catch (e) { toast(e.message); b.disabled = false; }
}

/* ---------------------------------------------------------------- sign in / out */
function signIn(msg) {
  S.tab = 'home'; if (!msg && fsNew()) return;   // a new phone: language, then the home screen (first.js)
  app().innerHTML = '<div class="top"><img class="logo" src="icons/icon-192.png" alt=""><div class="t"><b>Regency Family</b><small>The family\'s papers and dates</small></div><button type="button" class="lnk gdb" id="tgd">Guide</button></div>' +
    '<div class="wrap">' + wBar() + '<h1 style="margin:12px 0 4px">Sign in</h1><p class="mut sm">' + (fsLs('rg_fm_in') ? 'With your login ID and your own PIN.' : 'Your login ID and PIN are in the WhatsApp message from Avinash.') + '</p>' +
    '<label class="sm mut" for="sid">Login ID</label><input class="in" id="sid" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="' + esc(fsLs('rg_fm_u') || '') + '" style="margin:4px 0 12px">' +
    '<label class="sm mut" for="spin">PIN</label><input class="in" id="spin" type="password" inputmode="numeric" autocomplete="current-password" style="margin:4px 0 16px">' +
    '<p class="' + (/^Signed out/.test(msg || '') ? 'mut' : 'warn') + ' sm" id="serr" role="status">' + esc(msg || '') + '</p><button type="button" class="btn" id="sgo">Sign in</button>' + fsHelp() + '<div style="margin-top:22px">' + sizeSeg() + '</div></div>'; sizeWire(app()); fsHelpWire(); wWire(app(), () => signIn(msg));
  const no = (t, help) => { const b = $('sgo'); $('serr').className = 'warn sm'; $('serr').textContent = t; b.disabled = false; b.textContent = 'Sign in'; if (help) $('fsh').open = true; };
  const run = async () => {
    const id = $('sid').value.trim().toLowerCase(), pin = $('spin').value.trim(); if (!id) return no('Type your login ID.'); if (!pin) return no('Type your PIN.');
    const b = $('sgo'); b.disabled = true; b.textContent = 'Signing in…'; $('serr').textContent = '';
    try {
      const r = await post('api_fmpSignIn', [id, pin, 1]); if (!$('sgo')) return;
      if (r && r.must) return newPin(id, pin, r.token, r.pl);
      if (!r || r.error) return no((r && r.error) || 'Sign-in failed.', 1);
      await signedIn(r);
    } catch (e) { if ($('sgo')) no(e.srv ? e.message : navigator.onLine === false || !S.net ? 'No internet. Signing in needs the internet once.' : 'No answer just now. Tap Sign in again.'); }
  };
  $('sgo').onclick = run; $('spin').onkeydown = e => { if (e.key === 'Enter') run(); };
}
async function signedIn(r, own) {   // own = a PIN of their own was chosen a moment ago
  const fresh = own || (!fsLs('rg_fm_in') && (fsLs('rg_fm_u') || fsApp())); fsLs('rg_fm_in', '1');
  S.sess = { token: r.token, dev: r.dev, user: r.user }; await keep('sess', S.sess); touch();
  if (fresh && fsCan()) fsKeep('0:'); go('home'); refresh(true);
}
async function signOut(sure) {
  if (S.out.length && !sure) return modal('<h2>Sign out now?</h2><p>' + S.out.length + ' still waiting to be sent. Signing out deletes ' + (S.out.length > 1 ? 'them' : 'it') + ' from this phone.</p><div class="acts"><button type="button" class="btn ghost" data-y>Sign out</button><button type="button" class="btn" data-n>Stay</button></div>', (m, close) => { m.querySelector('[data-n]').onclick = close; m.querySelector('[data-y]').onclick = () => { close(); signOut(true); }; });
  const s = S.sess; if (s) post('api_fmpSignOut', [s.token, s.dev]).catch(() => {});
  await wipe('Signed out. Nothing of the family\'s is left on this phone.');
}
function moreMenu() {
  const u = S.sess.user;
  modal('<h2 class="ndt">' + esc(u.name) + '</h2><p class="mut sm">' + esc(u.role) + ' · app ' + VER + '</p>' + wBar() + sizeSeg() + (fsCan() ? '<button type="button" class="row" data-fs><div class="m"><b>First steps</b><span class="xs mut">Find a paper, whom to call, the dates</span></div></button>' : '') +
    '<button type="button" class="row" data-r><div class="m"><b>Refresh the list</b><span class="xs mut">Reads the BOSS Personal folders again</span></div></button>' +
    '<a class="row" href="' + FULL + '" target="_blank" rel="noopener"><div class="m"><b>Open the full family page</b><span class="xs mut">To sort, rename, the PDF</span></div></a>' +
    '<p class="xs mut" style="margin:12px 0 0">This phone keeps only names, dates and whom to call. It forgets everything on Sign out, or after 5 days without use.</p>' +
    '<div class="acts"><button type="button" class="btn ghost" data-o>Sign out</button><button type="button" class="btn" data-c>Close</button></div>',
  (m, close) => {
    sizeWire(m); wWire(m, () => { close(); draw(); moreMenu(); }); if (m.querySelector('[data-fs]')) m.querySelector('[data-fs]').onclick = () => { close(); fsBack(); }; m.querySelector('[data-c]').onclick = close; m.querySelector('[data-o]').onclick = () => { close(); signOut(); };
    m.querySelector('[data-r]').onclick = () => { close(); refresh(true); };
  });
}
