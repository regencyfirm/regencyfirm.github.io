/* Regency Sales (owner 26-27 Dec: 'as fast as possible', one app, the sign-in decides what shows): the salesman's phone app.
   Everything it shows is kept in the phone's own store (IndexedDB) and drawn from there first; the server (Sap.js in the Regency app)
   is asked in the background. Orders, visits, payment notes, papers (drop.js) and money collected at the shop go into an outbox and are sent when the signal is back. */
'use strict';
const VER = '2026-12-31p';
const Q = new URLSearchParams(location.search);
const API = Q.get('api') || 'https://script.google.com/macros/s/AKfycbwoCvLVjMpwo2BGd6uI_JyBPwTSpCSXsK3ePJZ4EWqN51uE-QhdabSFTRNRWLPjGd0Jbw/exec';
const TEST = Q.has('test');
const T = TEST ? { out: 900, ref: 3000, again: 900 } : { out: 8000, ref: 600000, again: 60000 };   // outbox try; data refresh every 10 min while open
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => { n = Math.round(Number(n) || 0); const s = String(Math.abs(n)); return (n < 0 ? '-' : '') + (s.length > 3 ? s.slice(0, -3).replace(/\B(?=(\d\d)+$)/g, ',') + ',' + s.slice(-3) : s); };   // 12,34,567 by hand: the phone's own maker takes a third of a second to wake up
const rs = n => '₹' + fmt(n);
const sum = a => (a || []).reduce((x, y) => x + (Number(y) || 0), 0);
const z12 = () => [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const dm = s => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? Number(m[3]) + ' ' + MON[m[2] - 1] : String(s || ''); };
const todayIso = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const daysAgo = s => s ? Math.round((new Date(todayIso() + 'T00:00:00') - new Date(String(s).slice(0, 10) + 'T00:00:00')) / 864e5) : null;
const pid = k => k + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const buzz = p => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* no buzz */ } };

/* ---------------------------------------------------------------- the phone's own store */
const DB = (() => {
  /* the photos got a new look (white, 30 Dec): the small copies kept on this phone are thrown away once; change LOOK when it happens again */
  const LOOK = 'white-2', fresh = d => new Promise((ok, no) => { const t = d.transaction(['kv', 'thumbs'], 'readwrite'), kv = t.objectStore('kv'), g = kv.get('look');
    g.onsuccess = () => { if (g.result !== LOOK) { t.objectStore('thumbs').clear(); kv.put(LOOK, 'look'); } }; t.oncomplete = () => ok(d); t.onerror = () => no(t.error); });
  let p; const open = () => p || (p = new Promise((ok, no) => { const r = indexedDB.open('regency-sales', 1);
    r.onupgradeneeded = () => ['kv', 'outbox', 'thumbs'].forEach(n => { if (!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); });
    r.onsuccess = () => fresh(r.result).then(ok, () => ok(r.result)); r.onerror = () => no(r.error); }));
  const tx = (st, mode, f) => open().then(d => new Promise((ok, no) => { const t = d.transaction(st, mode), r = f(t.objectStore(st)); t.oncomplete = () => ok(r && r.result); t.onerror = () => no(t.error); }));
  return { get: (s, k) => tx(s, 'readonly', o => o.get(k)), put: (s, k, v) => tx(s, 'readwrite', o => o.put(v, k)), del: (s, k) => tx(s, 'readwrite', o => o.delete(k)),
    all: s => tx(s, 'readonly', o => o.getAll()), keys: s => tx(s, 'readonly', o => o.getAllKeys()), clear: s => tx(s, 'readwrite', o => o.clear()) };
})();
const S = { sess: null, D: null, K: null, ob: [], hist: [], ord: null, tab: '', net: true, zone: 0, th: {}, busy: false, pf: 'all', sf: '', back: null };
const keep = (k, v) => DB.put('kv', k, v).catch(() => {});
const keepOrd = () => { if (S.ord) keep('ord', JSON.parse(JSON.stringify(S.ord))); else DB.del('kv', 'ord').catch(() => {}); };

/* ---------------------------------------------------------------- server calls (plain text POST: no preflight) */
async function post(fn, args, ms) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms || (fn === 'api_sapDrop' ? 150000 : 45000));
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
    const r = await post('api_sapResume', [S.sess.dev]);
    if (!r || r.error) { signOut(true); throw new Error('Please sign in again.'); }
    S.sess.token = r.token; S.sess.user = r.user; await keep('sess', S.sess);
    return post(fn, [S.sess.token, ...a]);
  }
}
const going = () => S.net ? 'sending' : 'Goes when the signal is back';   // after a save: no 'sending' without signal
function setNet(on) { if (S.net !== on) { S.net = on; pill(); } }

/* ---------------------------------------------------------------- look (white, navy for taps, red only for attention) */
$('css').insertAdjacentHTML('afterend', '<style>' + [
  '#app{padding-bottom:calc(72px + env(safe-area-inset-bottom))}',
  '.nav{position:fixed;left:0;right:0;bottom:0;z-index:30;background:#fff;border-top:1px solid var(--line);display:flex;justify-content:center;padding:4px 4px calc(4px + env(safe-area-inset-bottom))}',
  '.nav button{flex:1;max-width:120px;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px 2px;font-size:12px;font-weight:600;color:var(--mut);border-radius:10px}',
  '.nav button svg{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.8}.nav button[aria-current=page]{color:var(--navy)}.nav button[aria-current=page] svg{stroke-width:2.3}',
  '.nav .dot{position:absolute;margin:-2px 0 0 18px;background:var(--navy);color:#fff;border-radius:999px;font-size:12px;padding:0 5px}',
  '.chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.chip{border:1px solid var(--line);border-radius:999px;padding:7px 12px;font-size:13px;font-weight:600;white-space:nowrap;background:#fff}.chip[aria-pressed=true]{background:var(--navy);color:#fff;border-color:var(--navy)}',
  '.chip{min-height:44px}.asof .lnk{min-height:44px;padding:0 4px}.top .lnk{min-height:44px;min-width:44px}.zsw{min-width:96px;font-size:15px}',
  '.in{width:100%;border:1.5px solid var(--grey);border-radius:12px;padding:12px 14px;font-size:16px}.in:focus{outline:none;border-color:var(--navy)}textarea.in{min-height:84px;resize:vertical}',
  '.row{display:flex;gap:10px;align-items:center;width:100%;text-align:left;border-bottom:1px solid var(--line);padding:11px 2px}.row .m{flex:1;min-width:0}.row .m b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
  '.row .r{text-align:right;flex:none}.row .r b{display:block}.att{color:var(--deep);font-weight:700}.ok{color:var(--grn);font-weight:600}',
  '.asof{display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:12px;color:var(--mut);margin:-2px 0 10px}',
  '.kp{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}.kp>div{background:var(--band);border-radius:12px;padding:10px}.kp small{display:block;color:var(--mut);font-size:12px}.kp b{font-size:17px}.kp .kpw{grid-column:1/-1}',
  '.meter{height:6px;border-radius:3px;background:#e3e6ee;overflow:hidden;margin-top:6px}.meter i{display:block;height:100%;background:var(--navy)}',
  '.sec{display:flex;justify-content:space-between;align-items:baseline;margin:16px 0 4px}.sec h3 small{font-family:Montserrat,sans-serif;font-size:12px;color:var(--mut);font-weight:600;margin-left:6px}',
  '.ph{width:64px;height:64px;border-radius:10px;object-fit:cover;background:var(--band);flex:none}.ph.big{width:100%;height:auto;aspect-ratio:3/4;max-height:52vh;border-radius:14px}',
  '.tag{display:inline-block;border-radius:6px;padding:1px 6px;font-size:12px;font-weight:700;margin-right:4px}.tag.core{background:#ecebf8;color:var(--navy)}.tag.amb{background:var(--ambg);color:var(--amb)}.tag.red{background:#fdecec;color:var(--deep)}.tag.grn{background:var(--grng);color:var(--grn)}',
  '.acts{display:flex;gap:8px;margin:12px 0}.acts .btn{flex:1;padding:13px 8px;font-size:15px}',
  '.tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.tile{border:2px solid var(--navy);border-radius:14px;min-height:78px;padding:6px 4px;display:flex;flex-direction:column;align-items:center;justify-content:center;user-select:none;-webkit-user-select:none;touch-action:manipulation;background:#fff}',
  '.tile .s{font-size:16px;font-weight:700;color:var(--navy)}.tile .q{font-size:24px;font-weight:700;min-height:28px;line-height:1.15}.tile .l{font-size:12px;color:var(--mut)}.tile.has{background:#f1f0fb}.tile.out{border-color:var(--grey);background:#f3f4f6}.tile.out .s{color:#8b8f99}.tile:active{transform:scale(.96)}',
  '.fam{display:flex;gap:8px;overflow-x:auto;padding:4px 0 8px}.fam button{flex:none;width:72px;text-align:center;font-size:12px;font-weight:600}.fam button img{width:72px;height:72px;border-radius:10px;object-fit:cover;background:var(--band);display:block;margin-bottom:2px;border:2px solid transparent}.fam button[aria-current=true] img{border-color:var(--navy)}',
  '.obar{position:fixed;left:0;right:0;bottom:calc(58px + env(safe-area-inset-bottom));z-index:29;background:#fff;border-top:1px solid var(--line);padding:8px 12px;box-shadow:0 -4px 14px rgba(18,18,18,.06)}.obar .in2{max-width:536px;margin:0 auto;display:flex;gap:10px;align-items:center}.obar .btn{flex:none;width:auto;padding:12px 16px;font-size:15px}',
  '.modal{position:fixed;inset:0;z-index:50;background:rgba(18,18,18,.45);display:flex;align-items:flex-end;justify-content:center}.modal .box{background:#fff;width:100%;max-width:560px;max-height:92vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px 14px calc(16px + env(safe-area-inset-bottom))}',
  '.toast{position:fixed;left:50%;bottom:140px;transform:translateX(-50%);background:var(--ink);color:#fff;border-radius:12px;padding:10px 14px;z-index:70;font-size:14px;max-width:92vw}',
  'table.t{width:100%;border-collapse:collapse;font-size:13px}table.t th{text-align:left;color:var(--mut);font-weight:600;border-bottom:1px solid var(--line);padding:5px 4px}table.t td{border-bottom:1px solid var(--line);padding:6px 4px}table.t .n{text-align:right}',
  '.more{display:block;width:100%;padding:12px;color:var(--navy);font-weight:700}',
  '.dwk{border-bottom:1px solid var(--line);padding-bottom:8px}.dwk .row{border-bottom:0;padding-bottom:4px}.dwks{min-height:44px;padding:8px 14px;border:1.5px solid var(--navy);border-radius:10px;color:var(--navy);background:#fff;font-weight:700;font-size:14px}',   /* owner 29 Dec: Due this week */
  '.ndg{display:flex;gap:6px;margin:8px 0}.ndl{flex:1;min-height:44px;border:1.5px solid var(--navy);border-radius:10px;color:var(--navy);background:#fff;font-weight:700}.ndl[aria-pressed=true]{background:var(--navy);color:#fff}.ndt{white-space:pre-wrap;border:1px solid var(--line);border-radius:12px;padding:12px;background:var(--band);font-size:15px;line-height:1.5}',
  '.vpc{border:1px solid var(--line);border-left:5px solid var(--navy);border-radius:14px;padding:4px 12px 6px;margin:0 0 12px;background:#fff}.vpr{display:flex;gap:10px;align-items:center;border-top:1px solid var(--line);padding:10px 0}.vpr:first-of-type{border-top:0}',
  '.vpm{flex:1;min-width:0;text-align:left}.vpn{display:block;font-size:15px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vpk{flex:none;min-width:98px;min-height:44px;border:1.5px solid var(--navy);color:var(--navy);border-radius:12px;font-weight:700;font-size:14px;background:#fff}.vpk.on{border-color:var(--grn);color:var(--grn);background:var(--grng)}',
  '.rtl{display:flex;gap:8px;align-items:center;border-bottom:1px solid var(--line);padding:8px 0}.rtl .m{flex:1;min-width:0;font-size:14px}.rtn{width:78px;border:1.5px solid var(--grey);border-radius:10px;padding:10px 6px;text-align:center;font-size:16px}',
  '.rtb{display:block;width:100%;text-align:left;border:1px solid var(--line);border-radius:12px;padding:10px 12px;margin:0 0 6px;font-size:13px;background:#fff}.rtb[aria-pressed=true]{border-color:var(--navy);background:#f1f0fb}',
  '@media (min-width:700px){#app{max-width:760px}.tiles{grid-template-columns:repeat(6,1fr)}}',
  /* readability (owner 28 Dec, as the main app's v377 layer + golden g38): text a touch darker, nothing under 12px, smart columns: thin dividers, a light band every other row, header on the grey band with a navy line, tight padding */
  'html,body{font-weight:500}',
  'table.t{font-variant-numeric:tabular-nums}table.t th{color:var(--ink);font-weight:700;font-size:12px;background:var(--band);border-bottom:2px solid var(--navy);padding:5px 6px}table.t td{padding:5px 6px}table.t th+th,table.t td+td{border-left:1px solid #e3e6ee}table.t tbody tr:nth-child(even){background:#fafbfd}',
  /* new look (owner 27 Dec, g33 + g13; built 29 Dec): white sheets on the light grey page as in the main app, one list at a time on Today, the rest folded with its figure; drawn icons, 44 px taps */
  'html,body{background:var(--band)}::selection{background:#dcdaf3}button:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid var(--navy);outline-offset:2px}',
  '.ic{width:22px;height:22px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none;display:block}.lnk{min-height:44px;min-width:44px}.lnk .ic{margin:auto}.btn .ic{display:inline-block;vertical-align:-5px;margin-right:8px}',
  '.top .t b{font-size:21px;line-height:1.15}.pill.mini{padding:0;width:28px;height:28px;display:grid;place-items:center}.asof{margin:-8px 0 2px}',
  '.sh{background:#fff;border-radius:16px;padding:4px 14px;margin:0 0 12px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.sh>.row:last-child,.sh>div>.row:last-child{border-bottom:0}.sh>.sec{margin-top:12px}.sh>.sm.mut{margin:12px 0}.row{min-height:56px}.sh>.more{border-top:1px solid var(--line)}',
  '.in{background:#fff}.kp>div,.wrap .band{background:#fff}.chips{padding-bottom:10px}.sec h3,.fold h3{font-size:18px}',
  '.tgt{padding:12px 14px}.tg+.tg{margin-top:10px}.tgl{display:flex;align-items:baseline;gap:6px;font-size:13px;color:var(--mut)}.tgl b{color:var(--ink);font-size:17px;font-variant-numeric:tabular-nums}.tgl .tgp{margin-left:auto;color:var(--navy)}.tgt .meter{height:8px;border-radius:4px;margin:5px 0 4px}.tgt .meter i{border-radius:4px}',
  '.zones{display:grid;grid-auto-flow:column;grid-auto-columns:1fr}.big2{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 0 14px}.big2:has(.drl){grid-template-columns:1fr 1fr auto}.big2 .btn{padding:14px 8px;font-size:16px;border-radius:14px}',
  '.seg{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;background:#e4e6ef;border-radius:14px;padding:3px;margin:0 0 10px}.sgb{min-height:52px;border-radius:11px;font-size:13px;font-weight:600;color:var(--mut);line-height:1.2;padding:4px 2px}.sgn{display:block;font-size:17px;font-weight:700;color:var(--ink);font-variant-numeric:tabular-nums}.sgb[aria-pressed=true]{background:#fff;color:var(--navy);box-shadow:0 1px 3px rgba(18,18,18,.12)}.sgb[aria-pressed=true] .sgn{color:var(--navy)}.sgb .sgn.att{color:var(--deep)}',
  '.lh{font-size:12px;color:var(--mut);margin:10px 0 0}',
  '.vpo{flex:none;width:16px;text-align:right;font-size:13px;font-weight:700;color:var(--mut);font-variant-numeric:tabular-nums}.vpf{display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--line)}.vpr{min-height:64px;padding:8px 0}.vpm{min-height:44px}.vpk{min-width:84px;border-width:1px;border-color:var(--line);font-size:13px}',
  '.fold{background:#fff;border-radius:16px;margin:0 0 8px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.fold summary{display:flex;align-items:center;gap:8px;min-height:54px;padding:0 14px;cursor:pointer;list-style:none;border-radius:16px}.fold summary::-webkit-details-marker{display:none}.fold h3{flex:1;min-width:0}.fold .fv{font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}.fold .ic{width:18px;height:18px;color:var(--mut)}.fold[open] summary .ic{transform:rotate(90deg)}.fb{padding:0 14px 6px;border-top:1px solid var(--line)}.fb .row:last-child{border-bottom:0}',
  '.due{display:flex;align-items:baseline;justify-content:space-between;gap:10px;padding:10px 0 8px}.due b{font-size:28px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.due span{font-size:13px;color:var(--mut)}.due span.att{color:var(--deep)}.tri{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--line);padding:9px 0 8px}.tri>div+div{border-left:1px solid var(--line);padding-left:10px}.tri small{display:block;font-size:12px;color:var(--mut)}.tri b{font-size:16px;font-variant-numeric:tabular-nums}',
  '.gr3{display:grid;grid-template-columns:repeat(auto-fit,minmax(96px,1fr));gap:8px;margin:0 0 12px}.ab{background:#fff;border-radius:14px;min-height:68px;padding:9px 4px;font-size:13px;font-weight:600;color:var(--navy);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.ab:active,.row:active,.vpm:active{background:#f1f0fb}',
  '.nav button svg{padding:3px 14px;width:50px;height:28px;border-radius:999px}.nav button[aria-current=page] svg{background:#ecebf8;stroke-width:2}.nav button{gap:1px;padding:5px 2px;min-height:50px}',
  '.row .ph{width:62px;height:78px}.row .r b{font-variant-numeric:tabular-nums}.obar .btn{min-height:48px}',
  /* calmer (owner 30 Dec, g13): Guide on the bar, one line for how fresh the data is, folds and actions in one sheet */
  '.gdb{flex:none;font-size:13px;padding:8px 2px}.top{gap:6px}.top .t .lg{font-size:17px;line-height:1.1;white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.asof{display:block;margin:-10px 0 0}.asof .lnk{display:flex;align-items:center;gap:6px;width:100%;color:var(--mut);font-weight:500;text-align:left;padding:0 2px}.asof .ic{width:15px;height:15px;margin:0;color:var(--navy)}',
  '.tgt{padding:0}.tgt>summary{position:relative;list-style:none;cursor:pointer;padding:12px 38px 12px 14px;border-radius:16px}.tgt>summary::-webkit-details-marker{display:none}.tgt>summary>.ic{position:absolute;right:12px;top:calc(50% - 9px);width:18px;height:18px;color:var(--mut)}.tgt[open]>summary>.ic{transform:rotate(90deg)}.tgm{border-top:1px solid var(--line);padding:4px 14px 8px}.tgm p{margin:6px 0}@media (max-width:379px){.tgt>summary{padding:12px 30px 12px 12px}.tgt>summary>.ic{right:8px}.tgl{font-size:12px;gap:5px;white-space:nowrap}.tgl b{font-size:15px}}',
  '.fg{background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 1px 2px rgba(18,18,18,.05);margin:0 0 12px}.fg .fold{margin:0;border-radius:0;box-shadow:none;border-top:1px solid var(--line)}.fg>.fold:first-child,.fg>div:first-child>.fold:first-child{border-top:0}.fg>div:empty+.fold{border-top:0}.fg summary{border-radius:0}.fg h3{font-size:16px}',
  '.gr3{background:#fff;border-radius:16px;gap:0;padding:4px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.gr3 .ab{background:none;box-shadow:none}.tri.two{grid-template-columns:1fr 1fr}.lv{border-top:1px solid var(--line);padding:8px 0;margin:0}.mnr>.ic{color:var(--navy)}.mnr>.ic:last-child{width:16px;height:16px;color:var(--mut)}',
  '@media (prefers-reduced-motion:no-preference){.modal .box{animation:up .22s cubic-bezier(.16,1,.3,1)}@keyframes up{from{transform:translateY(28px)}}}',
].join('') + '</style>');

const IC = {
  today: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', parties: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.2 6-5.2s5.4 1.8 6 5.2"/><path d="M16 5.5a3 3 0 0 1 0 5.6M18 14.8c1.7.7 2.7 2.4 3 5.2"/>',
  order: '<path d="M6 7h12l-1 13H7z"/><path d="M9 7a3 3 0 0 1 6 0"/>', stock: '<path d="M4 8l8-4 8 4v8l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v8"/>', rs: '<path d="M4 10l1.5-5h13L20 10M4 10v10h16V10M4 10h16M10 20v-5h4v5"/>'
};
const GI = {   // drawn icons, one line weight
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>', back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', go: '<path d="M9 5l7 7-7 7"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  shop: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>', cam: '<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.3"/>',
  money: '<path d="M7 5h10M7 9h10M8 5c6 0 6 8 0 8l7 6"/>', stmt: '<path d="M6 3h9l3 3v15H6zM9 10h6M9 14h6M9 18h3"/>', up: '<path d="M4 17l6-6 4 4 6-8M15 7h5v5"/>', ret: '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H9"/>', note: '<path d="M4 5h16v11H10l-5 4v-4H4z"/>',
  ref: '<path d="M19 8a8 8 0 1 0 1 6M20 4v5h-5"/>', out: '<path d="M10 4H5v16h5M14 8l4 4-4 4M18 12H9"/>', book: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 8h6M9 12h6"/>',
  drop: '<path d="M12 3v11M7.5 9.5L12 14l4.5-4.5"/><path d="M4 14v6h16v-6"/>', file: '<path d="M7 3h7l4 4v14H7zM14 3v4h4"/>'
};
const ico = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (GI[k] || IC[k]) + '</svg>';
const NAMES = { today: 'Today', parties: 'Parties', order: 'Order', stock: 'Stock', rs: 'RS stores' };
const app = () => $('app');
function tabs() { const u = S.sess.user, t = []; if (u.zone || u.owner) t.push('today', 'parties', 'order', 'stock'); if (u.rs) t.push('rs'); if (canCat(u) && !t.includes('stock')) t.push('stock'); return t; }   // an RS manager gets the catalogue too
function topBar(title, sub, left, right) {
  return '<div class="top">' + (left || '<img class="logo" src="icons/icon-192.png" alt="">') + '<div class="t"><b' + (String(title).length > 13 ? ' class="lg"' : '') + '>' + esc(title) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div><span id="pill"></span><button type="button" class="lnk gdb" id="tgd">Guide</button>' + (right || '<button type="button" class="lnk" id="tmore" aria-label="More">' + ico('dots') + '</button>') + '</div>';
}
function nav() {
  const T = tabs(); if (T.length < 2) return '';
  return '<nav class="nav">' + T.map(k => '<button type="button" data-tab="' + k + '"' + (S.tab === k ? ' aria-current="page"' : '') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[k] + '</svg>' + (k === 'stock' && !T.includes('order') ? 'Catalogue' : NAMES[k]) +
    (k === 'order' && S.ord && S.ord.lines.length ? '<span class="dot">' + S.ord.lines.length + '</span>' : '') + '</button>').join('') + '</nav>';
}
function wireShell() {
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => go(b.dataset.tab));
  const m = $('tmore'); if (m) m.onclick = moreMenu; pill();
}
function pill() {
  const el = $('pill'); if (!el) return; const n = S.ob.length;
  el.className = 'pill ' + (n ? 'wait' : 'ok');
  if (!n && S.net) {   // nothing to say: a small tick, and on a party or an order not even that (the name gets the room)
    if (document.querySelector('.top .lnk[id]:not(#tmore):not(#tgd)')) { el.className = ''; el.textContent = ''; return; }
    el.className = 'pill ok mini'; el.title = 'All sent'; el.setAttribute('aria-label', 'All sent'); el.innerHTML = ico('ok'); return;
  }
  el.textContent = n ? n + ' waiting' + (S.net ? '' : ' · offline') : 'Offline';
}
/* Guide on the top bar of every screen (owner 30 Dec): its words sit in guide.js, read on the first tap only */
document.addEventListener('click', e => {
  if (!e.target.closest || !e.target.closest('#tgd') || document.querySelector('.modal')) return; if (window.gdOpen) return window.gdOpen();
  const s = document.createElement('script'); s.src = 'guide.js'; s.onload = () => window.gdOpen(); s.onerror = () => { s.remove(); toast('The guide opens when the signal is back.'); }; document.head.appendChild(s);
});
let toastT;
function toast(msg) { const old = document.querySelector('.toast'); if (old) old.remove(); clearTimeout(toastT);
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg; document.body.appendChild(d); toastT = setTimeout(() => d.remove(), 2800); }
function modal(html, wire) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = '<div class="box" role="dialog" aria-modal="true">' + html + '</div>';
  const close = () => m.remove(); m.addEventListener('click', e => { if (e.target === m) close(); });
  document.body.appendChild(m); wire(m, close); return m;
}
function ask(title, text, yes, no) {
  return new Promise(ok => modal('<h2>' + esc(title) + '</h2><p class="mut">' + esc(text) + '</p><div class="acts"><button type="button" class="btn ghost" data-n>' + esc(no || 'No') + '</button><button type="button" class="btn" data-y>' + esc(yes || 'Yes') + '</button></div>',
    (m, close) => { m.querySelector('[data-y]').onclick = () => { close(); ok(true); }; m.querySelector('[data-n]').onclick = () => { close(); ok(false); }; }));
}
function askNum(title, val) {
  return new Promise(ok => modal('<h2>' + esc(title) + '</h2><input class="in" id="mnum" type="number" inputmode="numeric" min="0" style="margin-top:12px;font-size:28px;text-align:center" value="' + (val || '') + '"><div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Set</button></div>',
    (m, close) => { const i = m.querySelector('#mnum'); i.focus(); i.select(); const done = () => { close(); ok(Math.max(0, Math.floor(Number(i.value) || 0))); };
      m.querySelector('[data-y]').onclick = done; i.onkeydown = e => { if (e.key === 'Enter') done(); }; m.querySelector('[data-n]').onclick = () => { close(); ok(null); }; }));
}

/* ---------------------------------------------------------------- data helpers */
const P = () => (S.D && S.D.sales && S.D.sales.parties) || [];   // [code, name, town, due, oldest days, bills, promise, kept %, last visit, disc %, last receipt, collected not yet in Pratham [[date, mode, Rs]]]
// collected at the shop and not yet in Pratham: the server's list + what is still on this phone waiting to send (owner 27 Dec)
const fcOf = p => ((p && p[11]) || []).concat(S.ob.filter(x => (x.kind === 'cheque' || x.kind === 'collect') && x.x.c === p[0]).map(x => [x.x.d || todayIso(), x.x.mode, x.x.amount, 1]));
const pty = c => P().find(p => p[0] === c);
const K = () => (S.K && S.K.rows) || [];   // [design, category, product, pattern, fit, MRP, photo, family, core, dealer price, sizes]
const des = d => K().find(r => r[0] === d) || catK(d);   // catK: a core design without a photo, picked in the catalogue (cat.js)
const isBottom = r => /TROUSER|DENIM|JEAN|BOTTOM/i.test(String(r[1]) + ' ' + String(r[2]));
const szName = (r, i) => { const h = String(((S.K && S.K.sizes) || (S.C && S.C.sizes) || [])[i] || ''), p = h.split('/'); return p.length > 1 ? (isBottom(r) ? p[1] : p[0]) : h; };
const famOf = r => r && r[7] ? K().filter(x => x[7] === r[7]) : (r ? [r] : []);
const ordPcs = o => sum(o.lines.map(l => sum(l.sz)));
const ordMrp = o => sum(o.lines.map(l => l.m * sum(l.sz)));
const waiting = kind => S.ob.filter(x => x.kind === kind);
function bump() { S.D && keep('D' + S.zone, S.D); }
/* An executive with two zones (owner 29 Dec: Prakash, 2 and 3) switches between them; the phone remembers the last one. */
const myZones = () => (S.sess && S.sess.user.zones) || [];   // [[zone, name]], only when there are two or more
const curZone = () => S.zone || (S.D && S.D.sales && S.D.sales.zone) || (S.sess && S.sess.user.zone) || 0;
const zoneBar = () => myZones().length > 1 ? '<div class="chips zones" role="group" aria-label="Zone">' + myZones().map(z => '<button type="button" class="chip zsw" data-zz="' + z[0] + '" aria-pressed="' + (curZone() === z[0]) + '">Zone ' + z[0] + '</button>').join('') + '</div>' : '';
const zoneWord = () => S.sess.user.owner || myZones().length > 1 ? 'zone ' + curZone() : '';
function wireZones() { document.querySelectorAll('[data-zz]').forEach(b => b.onclick = () => { const z = Number(b.dataset.zz); if (z !== curZone()) setZone(z); }); }
async function setZone(z) { S.zone = z; keep('zone', z); S.D = await DB.get('kv', 'D' + z).catch(() => null) || null; if (S.zone !== z) return; await sugLoad(); go(S.tab); refresh(true); }

/* ---------------------------------------------------------------- start: draw from the phone's copy first, then ask the server */
const LOADED = window.REST || (document.readyState === 'complete' ? Promise.resolve() : new Promise(ok => document.addEventListener('DOMContentLoaded', ok, { once: true })));   // the other files (cat.js, rs.js ...) come after this one (index.html): signing in does not wait for them
(async function start() {
  const first = !window.ONPHONE, rest = () => { if (window.restGo) window.restGo(); };   // the very first opening: the sign-in page at once, then the other files (index.html)
  if (first) {   // finding the phone's Telugu and Hindi letters took half of the drawing: those two words come a moment after the page (their buttons keep their size)
    signIn(); const L = [...document.querySelectorAll('.wbr [data-wl]')].filter(b => b.dataset.wl !== 'en' && b.dataset.wl !== wL).map(b => [b, b.textContent]); L.forEach(x => { x[0].textContent = ''; });
    requestAnimationFrame(() => setTimeout(() => { rest(); setTimeout(() => L.forEach(x => { x[0].textContent = x[1]; }), 30); }, 0));
  }
  try {
    const [sess, zone, ob, hist, ord, dr] = await Promise.all([DB.get('kv', 'sess'), DB.get('kv', 'zone'), DB.all('outbox'), DB.get('kv', 'hist'), DB.get('kv', 'ord'), DB.get('kv', 'dr')]);
    Object.assign(S, { sess: sess || null, zone: zone || 0, ob: (ob || []).sort((a, b) => a.t - b.t), hist: hist || [], ord: ord || null, dr: dr || [] });
    if (S.sess) { rest(); const [D, Kk, C, cp] = await Promise.all([DB.get('kv', 'D' + S.zone), DB.get('kv', 'K'), DB.get('kv', 'C'), DB.get('kv', 'cpick')]); S.D = D || null; S.K = Kk || null; S.C = C || null; S.cp = cp || []; await LOADED; await Promise.all([sugLoad(), trvLoad()]); }
  } catch (e) { /* private mode: works for this visit only */ }
  if (!S.sess) { if (!first) signIn(); } else { await LOADED; fsLs('rg_in', '1'); go(fsTab() || tabs()[0]); }
  setInterval(() => { if (S.ob.length) flush(); }, T.out); setInterval(() => refresh(), T.ref);
  window.addEventListener('online', () => { flush(); refresh(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { flush(); if (!S.D || Date.now() - (S.D.got || 0) > 120000) refresh(); } });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (S.sess) { flush(); refresh(); }
})();

async function refresh(force) {
  if (!S.sess || S.busy || (document.hidden && !force)) return; S.busy = true; asOf();
  const u = S.sess.user, z = S.zone; let more = false;
  try {
    const D = await call('api_sapLoad', z || ''); D.got = Date.now();
    if (S.zone !== z) { keep('D' + z, D); more = true; return; }   // he switched while it was loading: this copy is kept for that zone, the new one is asked for
    planKeep(S.D, D); S.D = D; S.sess.user = D.user; keep('sess', S.sess); bump();
    if (D.user.zone || D.user.owner) { const k = await call('api_sapStock').catch(() => null); if (k && k.rows) { S.K = k; keep('K', k); } }
    trvFetch(); S.cerr = ''; await catFetch(); ofrFresh();
    if (!S.modalOpen && !document.querySelector('.cmd')) redraw();
  } catch (e) { if (e.srv && S.zone && /not one of yours/i.test(e.message)) { S.zone = 0; keep('zone', 0); more = true; } else if (e.srv) toast(e.message); if (!S.D && S.sess && !document.querySelector('.modal')) redraw(); } finally { S.busy = false; asOf(); if (more && S.sess) refresh(true); }
  return u;
}
const asTxt = () => { const D = S.D; return D ? 'Data as of ' + esc(D.at) + (D.sales && D.sales.asOf ? ' · dues as on ' + esc(dm(D.sales.asOf)) : '') : 'No data on this phone yet'; };
function asOf() {
  const el = $('asof'); if (!el) return;
  el.innerHTML = '<button type="button" class="lnk xs" id="aref" title="Refresh"><span>' + (S.busy ? 'Refreshing…' : asTxt()) + '</span>' + ico('ref') + '</button>';
  $('aref').onclick = () => refresh(true);
}
function go(tab) { S.tab = tab; if (tab !== 'stock') S.cfor = ''; S.cur = null; window.scrollTo(0, 0); redraw(); }
function redraw() {
  if (!S.sess) return; const t = S.tab || tabs()[0];
  if (S.cur && S.cur.k === 'party') return party(S.cur.c, true);
  if (S.cur && S.cur.k === 'review' && S.ord) return review();
  if (S.cur && S.cur.k === 'trv') return trvPage();
  if (S.cur && S.cur.k === 'leave') return lvPage();
  if (S.cur && S.cur.k === 'rep') return repPage(S.rep ? 1 : 0);
  if (S.cur && S.cur.k === 'ofr') return ofrPage();   // owner 30 Dec (offer.js)
  ({ today: today, parties: parties, order: order, stock: stock, rs: rsTab })[t]();
}
function page(title, sub, body, extra, left) {
  const fresh = S.cur ? S.cur.k === 'party' : !(S.tab === 'order' && S.ord);   // how fresh the figures are: on the tab pages and a party; elsewhere it is in the ⋯ menu
  app().classList.remove('wide'); app().innerHTML = topBar(title, sub, left) + '<div class="wrap">' + (fresh ? '<div class="asof" id="asof"></div>' : '') + body + '</div>' + (extra || '') + nav();
  wireShell(); asOf();
}
function loading() { return S.D ? '' : '<div class="skel b"></div><div class="skel" style="width:70%"></div><div class="skel b"></div><p class="mut sm">' + (S.net ? 'Bringing your data onto this phone…' : 'No internet. Your data comes the first time the phone is online.') + '</p><button type="button" class="btn ghost" data-again>Try again</button>'; }
document.addEventListener('click', e => { if (S.sess && e.target.closest && e.target.closest('[data-again]')) { toast('Trying again…'); refresh(true); } });

/* ---------------------------------------------------------------- sign in */
function signIn(msg) {
  S.tab = 'signin'; if (!msg && fsNew()) return;   // a new person: language, then the home screen (first.js)
  app().innerHTML = topBar('Regency Sales', 'Your parties, orders and stock', '', ' ') + '<div class="wrap">' + wBar() + '<h1 style="margin:12px 0 4px">Sign in</h1><p class="mut sm">' + (fsLs('rg_in') ? 'Same login ID and PIN as the Regency app. The phone stays signed in for 5 days.' : 'Your login ID and PIN are in the WhatsApp message from Regency.') + '</p>' +
    '<label class="sm mut" for="sid">Login ID</label><input class="in" id="sid" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" value="' + esc(fsLs('rg_u') || '') + '" style="margin:4px 0 12px">' +
    '<label class="sm mut" for="spin">PIN</label><input class="in" id="spin" type="password" inputmode="numeric" autocomplete="current-password" style="margin:4px 0 16px">' +
    '<p class="warn sm" id="serr">' + esc(msg || '') + '</p><button type="button" class="btn" id="sgo">Sign in</button>' + fsHelp() + '</div>';
  pill(); fsHelpWire(); wWire(document, () => signIn(msg));
  const run = async () => {
    const b = $('sgo'); b.disabled = true; b.textContent = 'Signing in…'; $('serr').textContent = '';
    try {
      const id = $('sid').value.trim(), old = $('spin').value.trim(); if (!id || !old) { const e = new Error(id ? 'Type your PIN.' : 'Type your login ID.'); e.srv = e.own = 1; throw e; }
      const r = await post('api_sapSignIn', [id, old, 1]);
      if (!r || r.error) { const e = new Error((r && r.error) || 'Sign-in failed.'); e.srv = 1; throw e; }
      if (r.must) return newPin(id, old, r.token, r.pl || 6);
      await signedIn(r);
    } catch (e) { $('serr').textContent = e.srv ? e.message : S.net ? 'The office did not answer. Tap Sign in again.' : 'No internet. Sign in needs the internet once.'; b.disabled = false; b.textContent = 'Sign in'; if (e.srv && !e.own && $('fsh')) $('fsh').open = true; }
  };
  $('sgo').onclick = run; $('spin').onkeydown = e => { if (e.key === 'Enter') run(); };
}
async function signedIn(r) {
  S.sess = { token: r.token, dev: r.dev, user: r.user }; await keep('sess', S.sess); fsLs('rg_in', '1'); fsLs('rg_u', r.user.id);
  if (S.zone && !r.user.owner && !(r.user.zones || []).some(z => z[0] === S.zone)) { S.zone = 0; keep('zone', 0); }
  await LOADED; const D = await DB.get('kv', 'D' + S.zone).catch(() => null); S.D = D && D.user && D.user.id === r.user.id ? D : null; go(fsTab() || tabs()[0]); refresh(true); flush();
}
async function signOut(expired) {
  if (!expired) { if (S.ob.length && !(await ask('Still waiting to send', S.ob.length + ' item(s) have not gone yet. Sign out anyway? They stay on this phone and go after the next sign-in.', 'Sign out', 'Stay'))) return;
    post('api_sapSignOut', [S.sess.token, S.sess.dev]).catch(() => {}); }
  rspForget();   // RS stores (rs.js): pay, drafts, mobiles
  S.sess = null; S.D = null; S.K = null; S.C = null; S.cp = []; S.cf = null; S.cfor = ''; S.dr = []; DB.del('kv', 'dr').catch(() => {}); await DB.del('kv', 'sess'); DB.del('kv', 'C').catch(() => {}); DB.del('kv', 'cpick').catch(() => {}); sugOut(); trvOut(); miOut(); signIn(expired ? 'Please sign in again.' : '');
}
function moreMenu() {
  const u = S.sess.user, Z = (S.D && S.D.zones) || [], mr = (a, i, t, s) => '<button type="button" class="row mnr" ' + a + '>' + ico(i) + '<div class="m"><b>' + t + '</b>' + (s ? '<span class="xs mut">' + s + '</span>' : '') + '</div>' + ico('go') + '</button>';
  modal('<h2>' + esc(u.name) + '</h2><p class="mut sm">' + esc(u.role) + (zoneWord() ? ' · ' + zoneWord() : u.zone ? ' · zone ' + u.zone : '') + ' · app ' + VER + '</p>' + wBar() + mr('data-r', 'ref', 'Refresh', asTxt()) + (tvOn() ? mr('data-tv', 'money', 'Travel claim') : '') + miMenu(mr) + mr('data-g', 'book', 'How to use the app (guides)') + (fsHid() ? mr('data-fs', 'ok', 'First steps') : '') + mr('data-o', 'out', 'Sign out') +
    (u.owner && Z.length ? '<p class="sm" style="margin:12px 0 6px"><b>Show zone</b></p><div class="chips">' + Z.map(z => '<button type="button" class="chip" data-z="' + z[0] + '" aria-pressed="' + ((S.zone || S.D.sales && S.D.sales.zone) === z[0]) + '">' + z[0] + ' · ' + esc(z[1]) + '</button>').join('') + '</div>' : '') +
    (S.ob.length ? '<p class="sm" style="margin:12px 0 4px"><b>Waiting to send</b></p>' + S.ob.map(x => '<div class="row"><div class="m"><b>' + esc(x.label) + '</b><span class="xs ' + (x.err ? 'att' : 'mut') + '">' + esc(x.err || 'Goes when the signal is back') + '</span></div>' + (x.err ? '<button type="button" class="lnk sm" data-drop="' + esc(x.pid) + '">Remove</button>' : '') + '</div>').join('') : '') +
    '<div class="acts"><button type="button" class="btn" data-c>Close</button></div>',
  (m, close) => {
    m.querySelector('[data-c]').onclick = close; m.querySelector('[data-r]').onclick = () => { close(); refresh(true); }; m.querySelector('[data-o]').onclick = () => { close(); signOut(); }; m.querySelector('[data-g]').onclick = () => { close(); guides(); }; if (m.querySelector('[data-fs]')) m.querySelector('[data-fs]').onclick = () => { close(); fsBack(); }; wWire(m, () => { close(); redraw(); moreMenu(); }); [['[data-mr]', repPage], ['[data-lv]', lvPage]].forEach(x => { const e = m.querySelector(x[0]); if (e) e.onclick = () => { close(); window.scrollTo(0, 0); x[1](); }; }); if (m.querySelector('[data-tv]')) m.querySelector('[data-tv]').onclick = () => { close(); window.scrollTo(0, 0); trvPage(); };
    m.querySelectorAll('[data-z]').forEach(b => b.onclick = () => { close(); setZone(Number(b.dataset.z)); });
    m.querySelectorAll('[data-drop]').forEach(b => b.onclick = async () => { if (!(await ask('Remove it?', 'It was refused by the server and will not be sent.', 'Remove', 'Keep'))) return; await DB.del('outbox', b.dataset.drop); S.ob = S.ob.filter(x => x.pid !== b.dataset.drop); close(); pill(); redraw(); });
  });
}

/* ---------------------------------------------------------------- Today */
const shortN = p => { const n = String(p[1]), t = String(p[2] || ''), k = n.lastIndexOf(' - '); return k > 0 && t && n.slice(k + 3).trim().toUpperCase() === t.trim().toUpperCase() ? n.slice(0, k) : n; };   // the town stands under the name
function prow(p, right, sub) {
  return '<button type="button" class="row" data-p="' + esc(p[0]) + '"><div class="m"><b>' + esc(shortN(p)) + '</b><span class="xs mut">' + (sub || esc(p[2] || '')) + '</span></div><div class="r">' + right + '</div></button>';
}
const dueR = p => '<b>' + (p[3] ? rs(p[3]) : '–') + '</b>' + (p[4] ? '<span class="xs ' + (p[4] > 90 ? 'att' : 'mut') + '">' + p[4] + ' days</span>' : '');
function today() {
  if (fsOn()) return fsPage();   // the first days: one thing at a time (first.js)
  const D = S.D, s = D && D.sales, u = S.sess.user;
  if (!s) { page('Today', u.name, zoneBar() + loading()); return wireZones(); }
  const t = D.today || todayIso(), L = P(), m = s.month || {};
  const pr = L.filter(p => p[6] && p[6][0] === t), brk = s.brk || [], late = L.filter(p => p[6] && p[6][0] < t), off = lvOn(t), o90 = L.filter(p => p[4] > 90).sort((a, b) => b[3] - a[3]);
  const sug = L.filter(p => p[3] > 0 && (!p[8] || daysAgo(p[8][0]) > 30)).sort((a, b) => b[3] - a[3]).slice(0, 8);
  const tg = (l, v, of, pct) => '<div class="tg"><div class="tgl">' + l + ' <b>' + v + '</b>' + of + (pct == null ? '' : '<b class="tgp">' + pct + '%</b>') + '</div>' + (pct == null ? '' : '<div class="meter" role="img" aria-label="' + pct + '% of the target"><i style="width:' + Math.min(100, pct) + '%"></i></div>') + '</div>';
  const pct = (x, y) => y ? Math.round(100 * (x || 0) / y) : null, myV = waiting('visit').length, plan = t === todayIso() && s.plan && s.plan.list && s.plan.list.length ? s.plan.list : null, W = s.dueWk && s.dueWk.rows ? s.dueWk.rows.filter(x => pty(x[0])) : null;
  const vDone = plan ? plan.filter(x => x[4]).length : 0;
  if (!S.tt) S.tt = !plan || vDone < plan.length ? 'v' : pr.length || late.length || brk.length ? 'p' : 'd';
  const seg = (k, l, n, att) => '<button type="button" class="sgb" data-tt="' + k + '" aria-pressed="' + (S.tt === k) + '"><span class="sgn' + (att ? ' att' : '') + '">' + n + '</span>' + l + '</button>';
  const list = S.tt === 'd' ? dueWk(s) : S.tt === 'p' ?
      '<div class="sh"><p class="lh">Promised for today</p>' + (pr.length ? pr.map(p => prow(p, '<b>' + rs(p[6][1]) + '</b><span class="xs mut">promised</span>')).join('') : '<p class="sm mut">None today.</p>') +
      (late.length ? '<p class="lh">Promised earlier, no receipt in Pratham yet · ' + late.length + '</p>' + late.map(p => prow(p, '<b>' + rs(p[6][1]) + '</b><span class="xs mut">for ' + dm(p[6][0]) + '</span>')).join('') : '') +
      (brk.length ? '<p class="lh att">Broken this week · ' + brk.length + '</p>' + brk.map(b => { const p = pty(b[0]) || [b[0], b[1], '', 0, 0]; return prow(p, '<b class="att">' + rs(b[3]) + '</b><span class="xs mut">' + dm(b[2]) + '</span>'); }).join('') : '') + '</div>' :
      planBox(s, t) + (plan ? '' : '<div class="sh"><p class="lh">Parties with dues, no visit in 30 days</p>' + (sug.length ? sug.map(p => prow(p, dueR(p), esc(p[2] || '') + (p[8] ? ' · last visit ' + dm(p[8][0]) : ' · no visit yet'))).join('') : '<p class="sm mut">All parties with dues were visited this month.</p>') + '</div>') +   // today's plan takes this list's place (Vp.js)
      (myV ? '<p class="xs mut">' + myV + ' visit note(s) on this phone waiting to send.</p>' : '');
  const ordN = waiting('order').length + ((s.orders || []).length > 10 ? 10 : (s.orders || []).length);
  const seg3 = '<div class="seg" role="group" aria-label="Today">' + seg('v', plan ? 'Visits today' : 'Visits to make', plan ? vDone + ' / ' + plan.length : sug.length) + seg('d', 'Due this week', W ? W.length : '–') + seg('p', brk.length || late.length ? 'Promised · ' + pr.length : 'Promised today', brk.length ? brk.length + ' broken' : late.length ? late.length + ' open' : pr.length, brk.length) + '</div>';
  const body = zoneBar() +
    '<details class="sh tgt" data-fo="tgt"' + (S.fo && S.fo.tgt ? ' open' : '') + '><summary>' + tg('Sale', fmt(m.b), m.t ? 'of ' + fmt(m.t) + ' pcs' : 'pcs this month', pct(m.b, m.t)) +
      tg('Collected', rs(m.c), m.ct ? 'of ' + rs(m.ct) : 'this month', pct(m.c, m.ct)) + ico('go') + '</summary><div class="tgm">' + ['Ordered this month ' + fmt(m.o) + ' pcs' + (m.t ? ' · ' + pct(m.o, m.t) + '%' : ''), m.cf ? 'Collected + ' + rs(m.cf) + ' not yet in Pratham' : '', m.ct && m.cs ? 'Collection target suggested by the app' : ''].filter(Boolean).map(x => '<p class="sm mut">' + x + '</p>').join('') + '</div></details>' +   // owner 27 Dec: slim target strip first (month target v sale); collection target (Ctg.js)
    '<div class="big2"><button type="button" class="btn" id="tno">' + ico('order') + 'New order</button><button type="button" class="btn ghost" id="tnv">' + ico('shop') + 'Visit</button>' + drBtn() + '</div>' +   // owner 29 Dec: any paper from the road (drop.js)
    (off ? lvCard(off) : seg3 + list) + '<div class="fg">' + repL() + lvLine() + shLine() + ofrLine() +
    fold('o90', 'Bills over 90 days', o90.length + (o90.length === 1 ? ' party' : ' parties'), o90.length ? o90.slice(0, 15).map(p => prow(p, dueR(p))).join('') + (o90.length > 15 ? '<button type="button" class="more" id="t90">All ' + o90.length + ' in Parties ›</button>' : '') : '', o90.length) +
    trvLine() + dropToday() + fcToday(L) + rtToday(t) + fold('ord', 'My orders', ordN || 'none', ordersList(), 0) + '</div>';
  page('Today', (s.name || u.name) + (zoneWord() ? ' · ' + zoneWord() : ''), body);
  wireZones(); wireRows(); wirePlan(); wireDue(); wireFold(); wireDrop(); trvWire(); miWire(); ofrWire(); shWire(); if ($('t90')) $('t90').onclick = () => { S.pf = 'o90'; go('parties'); };
  document.querySelectorAll('[data-tt]').forEach(b => b.onclick = () => { S.tt = b.dataset.tt; const y = window.scrollY; today(); window.scrollTo(0, y); });
  $('tno').onclick = () => go('order'); $('tnv').onclick = visitPick;
}
/* A folded list on Today: its name and figure stay in sight, a tap opens it; it stays open while the app is open */
function fold(k, title, v, body, att) {
  if (!body) return ''; S.fo = S.fo || {};
  return '<details class="fold" data-fo="' + k + '"' + (S.fo[k] ? ' open' : '') + '><summary><h3>' + esc(title) + '</h3><span class="fv' + (att ? ' att' : ' mut') + '">' + esc(v) + '</span>' + ico('go') + '</summary><div class="fb">' + body + '</div></details>';
}
function wireFold() { document.querySelectorAll('[data-fo]').forEach(d => d.ontoggle = () => { (S.fo = S.fo || {})[d.dataset.fo] = d.open; }); }
function visitPick() {   // Visit on Today: pick the shop, then the same visit box as on the party; today's planned shops come first
  const on = ((S.D.sales.plan || {}).list || []).filter(x => !x[4]).map(x => x[0]); pickParty('Visit: which shop?', on, [], visitBox);
}
function pickParty(title, on, off, then) {   // on = shown first, marked as in today's plan; off = left out
  const L = P().filter(p => !off.includes(p[0])).sort((a, b) => (on.indexOf(b[0]) >= 0) - (on.indexOf(a[0]) >= 0) || String(a[1]).localeCompare(String(b[1])));
  modal('<h2>' + title + '</h2><input class="in" id="vq" placeholder="Find a party or town" autocomplete="off" style="margin:10px 0 4px"><div id="vl"></div><div class="acts"><button type="button" class="btn ghost" data-n>Close</button></div>', (m, close) => {
    const show = () => { const q = m.querySelector('#vq').value.trim().toUpperCase(), R = L.filter(p => !q || (p[0] + ' ' + p[1] + ' ' + p[2]).toUpperCase().includes(q)).slice(0, 40);
      m.querySelector('#vl').innerHTML = R.map(p => '<button type="button" class="row" data-v="' + esc(p[0]) + '"><div class="m"><b>' + esc(shortN(p)) + '</b><span class="xs mut">' + [esc(p[2] || ''), on.indexOf(p[0]) >= 0 ? 'in today\'s plan' : ''].filter(Boolean).join(' · ') + '</span></div>' + ico('go') + '</button>').join('') || '<p class="sm mut">No party matches.</p>';
      m.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { close(); then(pty(b.dataset.v)); }); };
    m.querySelector('#vq').oninput = show; m.querySelector('[data-n]').onclick = close; show(); });
}
/* Due this week (owner 29 Dec): bills falling due Monday-Sunday (bill date + the party's credit days), oldest first; Send statement on each */
function dueWk(s) {
  const W = s.dueWk; if (!W || !W.rows) return '<div class="sh"><p class="sm mut">Comes when the phone is online.</p></div>';
  const L = W.rows.filter(x => pty(x[0]));
  return '<div class="sh">' + (L.length ? '<p class="lh">' + L.length + (L.length === 1 ? ' party · ' : ' parties · ') + rs(sum(L.map(x => x[1]))) + ' · bills falling due ' + dm(W.from) + ' to ' + dm(W.to) + '</p>' + L.map(x => { const p = pty(x[0]);
    return '<div class="vpr"><button type="button" class="vpm" data-p="' + esc(x[0]) + '"><span class="vpn">' + esc(shortN(p)) + '</span><span class="xs mut"><b>' + rs(x[1]) + '</b> · ' + x[2] + ' bill' + (x[2] > 1 ? 's' : '') + ' due ' + dm(x[4]) + ' · <span class="' + (x[3] > 90 ? 'att' : '') + '">' + x[3] + ' days</span>' + (p[2] ? ' · ' + esc(p[2]) : '') + '</span></button>' +
      '<button type="button" class="vpk dwks" data-st="' + esc(x[0]) + '">Statement</button></div>'; }).join('') : '<p class="sm mut">No bills fall due this week (' + dm(W.from) + ' to ' + dm(W.to) + ').</p>') + '</div>';
}
function wireDue() { document.querySelectorAll('.dwks').forEach(b => b.onclick = () => sendStmt(b.dataset.st)); }
function sendStmt(code) {
  if (!S.net) return toast('Statements need the internet.');
  if (typeof stmtSend !== 'function') return toast('Open the app again to get statements.');
  stmtSend(code, call, toast);   // preview first (g15): the bills, then PDF on WhatsApp or text; noted in Follow-up
}
/* Turnover slab nudge (owner 29 Dec): parties within Rs 1 lakh of the next slab; text in Telugu or English, preview first, noted in Follow-up */
function nudgeText(p, n, lang) {
  const amt = rs(n[0]).replace('₹', 'Rs '), who = (S.sess.user.name || '').split(' ')[0];
  if (lang === 'te') return p[1] + ' గారికి నమస్కారం.\nఈ సంవత్సరం (31 మార్చి లోపు) ఇంకా ' + amt + ' కొనుగోలు చేస్తే మీకు ' + n[1] + '% టర్నోవర్ డిస్కౌంట్ వస్తుంది' + (n[2] ? ' (ఇప్పుడు ' + n[2] + '%)' : '') + '.' + (n[3] ? '\n(మీ గ్రూప్ ' + n[3] + ' తో కలిపి)' : '') + '\n- ' + who + ', Regency';
  return 'Dear ' + p[1] + ',\n' + amt + ' more this year (by 31 March) = ' + n[1] + '% turnover discount' + (n[2] ? ' (now ' + n[2] + '%)' : '') + '.' + (n[3] ? '\n(Counted with your group ' + n[3] + ')' : '') + '\n- ' + who + ', Regency';
}
function nudgeBox(p) {
  const n = ((S.D.sales || {}).nudge || {})[p[0]]; if (!n) return;
  let lang = localStorage.getItem('rg_ndl') || 'te';
  const draw = () => '<h2>Send nudge</h2><p class="sm mut">' + esc(p[1]) + ': ' + rs(n[0]) + ' more = ' + n[1] + '% slab. Check the message, then send.</p>' +
    '<div class="ndg" role="group" aria-label="Language"><button type="button" class="ndl" data-l="te" aria-pressed="' + (lang === 'te') + '">తెలుగు</button><button type="button" class="ndl" data-l="en" aria-pressed="' + (lang === 'en') + '">English</button></div>' +
    '<div class="ndt" id="ndt">' + esc(nudgeText(p, n, lang)) + '</div>' +
    '<div class="acts"><button type="button" class="btn" id="nds">Send on WhatsApp</button><button type="button" class="btn ghost" id="ndx">Close</button></div>';
  modal(draw(), function wire(m) {
    m.querySelectorAll('.ndl').forEach(b => b.onclick = () => { lang = b.dataset.l; localStorage.setItem('rg_ndl', lang); m.querySelector('.box').innerHTML = draw(); wire(m); });
    m.querySelector('#ndx').onclick = () => m.remove();
    m.querySelector('#nds').onclick = async () => { const txt = nudgeText(p, n, lang);
      if (navigator.share) { try { await navigator.share({ text: txt }); } catch (e) { return toast('Not sent'); } } else window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank');
      m.remove(); try { const r = await call('api_sapNudgeSent', p[0], p[1], lang); toast(r && r.error ? r.error : 'Noted in follow-up: nudge sent'); } catch (e) { toast('Sent. Not noted: ' + e.message); } };
  });
}
/* Guides on the phone (owner 27 + 29 Dec): the walkthroughs made for this login (REG · Masters > Walkthroughs), step by step, then 3 questions;
   ticks go to Walkthrough progress as in the main app. Executives start in Telugu (script); the choice stays on this phone. */
const GL = [['te', 'తెలుగు'], ['tel', 'Telugu (ABC)'], ['hi', 'हिन्दी'], ['hil', 'Hindi (ABC)'], ['en', 'English']];
const gT = (o, l) => !o ? '' : typeof o === 'string' ? o : (o[l] || o.en || '');
async function guides() {
  if (!S.net) return toast('Guides need the internet.');
  let d; try { d = await call('api_wtMine'); } catch (e) { return toast(e.message); }
  const L = (d.guides || []).filter(g => g.forMe), l = localStorage.getItem('rg_gl') || 'te';
  modal('<h2>How to use the app</h2>' + (L.length ? L.map(g => '<button type="button" class="row" data-gid="' + esc(g.id) + '"><div class="m"><b>' + esc(gT(g.title, l)) + '</b><span class="xs mut">' + g.min + ' min · ' + g.sum.ticked + ' of ' + g.sum.total + ' steps' + (g.sum.done ? ' · done ✓' : '') + '</span></div><div class="r">›</div></button>').join('') : '<p class="sm mut">No guides for you yet.</p>') +
    '<div class="acts"><button type="button" class="btn" data-c>Close</button></div>', (m, close) => {
    m.querySelector('[data-c]').onclick = close; m.querySelectorAll('[data-gid]').forEach(b => b.onclick = () => { close(); guide(b.dataset.gid); }); });
}
async function guide(id) {
  let g; try { g = await call('api_wtGuide', id); if (g.error) throw new Error(g.error); } catch (e) { return toast(e.message); }
  let l = localStorage.getItem('rg_gl') || 'te', i = 0, qi = -1, right = 0;
  const chips = () => '<div class="chips" role="group" aria-label="Language">' + GL.map(x => '<button type="button" class="chip" data-l="' + x[0] + '" aria-pressed="' + (x[0] === l) + '">' + x[1] + '</button>').join('') + '</div>';
  const body = () => { const n = g.steps.length;
    if (qi < 0) return '<h2>' + esc(gT(g.title, l)) + '</h2>' + chips() + '<p class="xs mut">Step ' + (i + 1) + ' of ' + n + '</p><div class="meter"><i style="width:' + Math.round(100 * (i + 1) / n) + '%"></i></div>' +
      '<div class="ndt">' + esc(gT(g.steps[i].t, l)) + '</div><div class="acts">' + (i ? '<button type="button" class="btn ghost" data-b>Back</button>' : '<button type="button" class="btn ghost" data-c>Close</button>') + '<button type="button" class="btn" data-n>' + (i < n - 1 ? 'Next' : 'Questions') + '</button></div>';
    const Q = (g.quiz || [])[qi]; if (!Q) return '<h2>' + esc(gT(g.title, l)) + '</h2><p>' + right + ' of ' + g.quiz.length + ' right' + (right === g.quiz.length ? ' ✓ Well done.' : '. Read the steps once more and try again.') + '</p><div class="acts"><button type="button" class="btn" data-c>Close</button></div>';
    const L = ['te', 'tel', 'hi', 'hil', 'en'].indexOf(l), pick = a => Array.isArray(a) ? a[L === 4 ? 0 : L + 1] || a[0] : gT(a, l);
    return '<h2>Question ' + (qi + 1) + ' of ' + g.quiz.length + '</h2>' + chips() + '<p><b>' + esc(pick(Q.q)) + '</b></p>' + Q.o.map((o, k) => '<button type="button" class="btn ghost" style="margin:8px 0" data-o="' + k + '">' + esc(pick(o)) + '</button>').join(''); };
  modal(body(), function wire(m, close) {
    const re = () => { m.querySelector('.box').innerHTML = body(); wire(m, close); };
    m.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { l = b.dataset.l; localStorage.setItem('rg_gl', l); re(); });
    const c = m.querySelector('[data-c]'); if (c) c.onclick = () => m.remove();
    const bk = m.querySelector('[data-b]'); if (bk) bk.onclick = () => { i--; re(); };
    const nx = m.querySelector('[data-n]'); if (nx) nx.onclick = () => { call('api_wtTick', id, g.steps[i].n).catch(() => {}); if (i < g.steps.length - 1) i++; else qi = 0; re(); };
    m.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const Q = g.quiz[qi], ok = +b.dataset.o === Q.ok; if (ok) right++; toast(ok ? 'Right ✓' : 'Not quite'); qi++;
      if (qi >= g.quiz.length) call('api_wtQuiz', id, right, g.quiz.length).catch(() => {}); re(); });
  });
}
/* ---------------------------------------------------------------- today's visit plan (owner 27 Dec; Vp.js): set by Niraj, or suggested by the app.
   'Visited' = a visit in the outbox with the phone's place (asked once by the phone; refused = saved without it). */
const planOn = () => localStorage.getItem('rg_geo') !== 'no';
function planKeep(a, b) {   // a tick made on this phone stays ticked when fresh data comes before the visit reached the server
  const o = a && a.sales && a.sales.plan, n = b && b.sales && b.sales.plan; if (!o || !n || o.day !== n.day) return;
  const t = {}; o.list.forEach(x => { if (x[4]) t[x[0]] = x; }); n.list.forEach(x => { if (!x[4] && t[x[0]]) { x[4] = 1; if (x[6] == null) x[6] = t[x[0]][6]; } });
}
function planBox(s, t) {
  const P = s.plan, oth = t === todayIso() && myZones().length > 1 && P && P.oth || [], more = oth.map(o => '<button type="button" class="more" data-zz="' + o[0] + '">' + o[1] + ' more visit' + (o[1] > 1 ? 's' : '') + ' today in zone ' + o[0] + ' ›</button>').join('');
  if (!P || !P.list || !P.list.length) return more;
  if (t !== todayIso()) return '<div class="sh"><p class="sm mut">Today\'s visit plan comes when the phone is online.</p></div>';
  const L = P.list, done = L.filter(x => x[4]).length, dist = m => m == null ? '' : ' · ' + (m >= 1000 ? (m / 1000).toFixed(1) + ' km' : m + ' m') + ' from the shop';
  const ask = waiting('ask').filter(x => x.x.d === t && !(P.ask || []).some(a => a[0] === x.x.c)).map(x => [x.x.c, x.x.n, 'Asked']).concat(P.ask || []), next = L.filter(x => !x[4]), show = S.pvA || L.length <= PLAN_N_ ? L : next.slice(0, PLAN_N_);
  return '<div class="sh"><p class="lh">' + done + ' of ' + L.length + ' done' + (P.by ? ' · plan by ' + esc(P.by) : ' · suggested by the app') + '</p>' + show.map(x => '<div class="vpr"><span class="vpo">' + (L.indexOf(x) + 1) + '</span><button type="button" class="vpm" data-p="' + esc(x[0]) + '"><span class="vpn">' + esc(String(x[1]).split(' - ')[0]) + (x[3] ? ' <span class="tag red">On hold</span>' : '') + '</span><span class="xs mut">' + esc(x[2] || '') + dist(x[6]) + '</span></button>' +
      '<button type="button" class="vpk' + (x[4] ? ' on' : '') + '" data-vk="' + esc(x[0]) + '"' + (x[4] ? ' disabled' : '') + '>' + (x[4] ? '✓ Visited' : 'Visited') + '</button></div>').join('') +
    ask.map(a => '<div class="vpr"><div class="vpm"><span class="vpn">' + esc(String(a[1]).split(' - ')[0]) + '</span><span class="xs mut">' + (a[2] === 'Asked' ? 'Asked Niraj to add it' : 'Niraj: not today') + '</span></div></div>').join('') +
    '<div class="vpf">' + (L.length > PLAN_N_ ? '<button type="button" class="lnk sm" id="vpa">' + (S.pvA ? 'Show less' : 'Show all ' + L.length) + '</button>' : '<span></span>') + '<button type="button" class="lnk sm" id="vpq">+ Ask to add a party</button></div>' +
    (planOn() ? '' : '<button type="button" class="lnk xs" id="vgeo" style="min-height:44px">The place is not saved on this phone: turn it on</button>') + more + '</div>';
}
const PLAN_N_ = 5, planRow = c => ((S.D && S.D.sales && S.D.sales.plan || {}).list || []).find(x => x[0] === c);
function planAsk() {   // one more shop for today: Niraj adds it on Sales > Visit plans
  const P1 = S.D.sales.plan, off = P1.list.map(x => x[0]).concat((P1.ask || []).map(x => x[0]), waiting('ask').map(x => x.x.c));
  pickParty('Ask to add: which shop?', [], off, async p => { await queue('ask', { pid: pid('A'), c: p[0], n: p[1], d: todayIso() }, 'Plan · ' + shortN(p)); toast(S.net ? 'Sent to Niraj' : 'Goes to Niraj when the signal is back'); if (S.tab === 'today' && !S.cur) today(); });
}
function geoNow() {
  return new Promise(ok => { if (!navigator.geolocation || !planOn()) return ok(null);
    navigator.geolocation.getCurrentPosition(p => ok([p.coords.latitude, p.coords.longitude]), e => { if (e && e.code === 1) try { localStorage.setItem('rg_geo', 'no'); } catch (x) { /* private mode */ } ok(null); },
      { enableHighAccuracy: true, timeout: TEST ? 1500 : 10000, maximumAge: 60000 }); });
}
function planTick(c, note) {   // looked up afresh: new data may have come while the phone looked for the place
  const x = planRow(c), p = pty(c); if (x) x[4] = 1; if (p) p[8] = [todayIso(), 'N', note]; bump();
}
function wirePlan() {
  if ($('vpa')) $('vpa').onclick = () => { S.pvA = !S.pvA; today(); }; if ($('vpq')) $('vpq').onclick = planAsk;
  const g = $('vgeo'); if (g) g.onclick = () => { try { localStorage.removeItem('rg_geo'); } catch (x) { /* private mode */ } today(); };
  document.querySelectorAll('[data-vk]').forEach(b => b.onclick = async () => {
    const L = (S.D.sales.plan || {}).list || [], x = L.find(y => y[0] === b.dataset.vk); if (!x || x[4]) return;
    b.disabled = true; b.textContent = 'Saving…'; const at = await geoNow();
    await queue('visit', { pid: pid('V'), c: x[0], note: '', plan: 1, lat: at ? at[0] : '', lng: at ? at[1] : '', d: todayIso() }, 'Visit · ' + String(x[1]).split(' - ')[0]);
    planTick(x[0], 'Visited (plan)'); buzz(20);
    toast((at ? 'Visit saved with the place · ' : 'Visit saved (no place) · ') + going()); if (S.tab === 'today' && !S.cur) today();
  });
}
function fcToday(L) {   // money he collected that Pratham does not show yet (Mahesh ticks it off against the receipt)
  const R = L.map(p => [p, fcOf(p)]).filter(x => x[1].length); if (!R.length) return '';
  const tot = sum([].concat(...R.map(x => x[1].map(y => y[2]))));
  return fold('fc', 'Collected, not yet in Pratham', rs(tot), R.map(x => prow(x[0], '<b>' + rs(sum(x[1].map(y => y[2]))) + '</b><span class="xs ' + (x[1].some(y => daysAgo(y[0]) > 2) ? 'att' : 'mut') + '">' + x[1].map(y => y[1]).join(', ') + '</span>', x[1].map(y => dm(y[0]) + (y[3] ? ' · on this phone' : '')).join(' · '))).join(''), R.some(x => x[1].some(y => daysAgo(y[0]) > 2)));
}
function ordersList() {
  const w = waiting('order').map(x => '<div class="row"><div class="m"><b>' + esc(x.o.party) + '</b><span class="xs mut">' + esc(x.at) + '</span></div><div class="r"><b>' + fmt(ordPcs(x.o)) + ' pcs</b><span class="tag ' + (x.err ? 'red' : 'amb') + '">' + (x.err ? 'Refused' : 'Waiting') + '</span></div></div>');
  const O = ((S.D.sales || {}).orders || []).slice(0, 10).map(o => '<div class="row"><div class="m"><b>' + esc(o[3]) + '</b><span class="xs mut">' + esc(o[0]) + ' · ' + dm(o[1]) + '</span></div><div class="r"><b>' + fmt(o[5]) + ' pcs</b>' + (o[7] ? '<span class="tag red">On hold</span>' : '<span class="tag ' + (/accept|billed/i.test(o[4]) ? 'grn' : 'core') + '">' + esc(o[4]) + '</span>') + '</div></div>');
  return w.concat(O).join('') || '<p class="sm mut">No orders yet.</p>';
}
function wireRows(root) { (root || document).querySelectorAll('[data-p]').forEach(b => b.onclick = () => party(b.dataset.p)); }

/* ---------------------------------------------------------------- Parties */
const PF = { all: ['All', () => true], due: ['Due', p => p[3] > 0], o90: ['Over 90 days', p => p[4] > 90], pr: ['Promised', p => !!p[6]], nv: ['No visit 30 days', p => !p[8] || daysAgo(p[8][0]) > 30] };
function parties() {
  if (!S.D || !S.D.sales) { page('Parties', '', zoneBar() + loading()); return wireZones(); }
  const L = P(), q = (S.pq || '').toUpperCase(), f = PF[S.pf] || PF.all;
  const R = L.filter(p => f[1](p) && (!q || String(p[1]).toUpperCase().includes(q) || String(p[0]).toUpperCase().includes(q) || String(p[2]).toUpperCase().includes(q)))
    .sort((a, b) => S.pf === 'all' ? String(a[1]).localeCompare(String(b[1])) : b[3] - a[3]);
  const due = sum(R.map(p => p[3]));
  page('My parties', (zoneWord() ? 'Zone ' + S.D.sales.zone + ' · ' : '') + L.length + ' parties · ' + rs(sum(L.map(p => p[3]))) + ' due',
    zoneBar() + '<input class="in" id="pq" placeholder="Find a party, code or town" autocomplete="off" value="' + esc(S.pq || '') + '" style="margin-bottom:8px">' +
    '<div class="chips">' + Object.keys(PF).map(k => '<button type="button" class="chip" data-f="' + k + '" aria-pressed="' + (S.pf === k) + '">' + PF[k][0] + '</button>').join('') + '</div>' +
    (q || S.pf !== 'all' ? '<p class="xs mut" style="margin:0 0 4px">' + R.length + ' shown · ' + rs(due) + ' due</p>' : '') + '<div class="sh" id="pl"></div>');
  const draw = n => { $('pl').innerHTML = R.slice(0, n).map(p => prow(p, dueR(p), esc(p[2] || '') + (p[10] ? ' · paid ' + dm(p[10][0]) : '') + (p[7] != null ? ' · <span class="' + (p[7] < 50 ? 'att' : '') + '">kept ' + p[7] + '%</span>' : ''))).join('') +
    (R.length > n ? '<button type="button" class="more" id="pmore">Show ' + Math.min(80, R.length - n) + ' more</button>' : '') + (R.length ? '' : '<p class="sm mut">No party matches.</p>');
    wireRows($('pl')); if ($('pmore')) $('pmore').onclick = () => draw(n + 80); };
  draw(80); wireZones();
  $('pq').oninput = e => { S.pq = e.target.value; const pos = e.target.selectionStart; parties(); const i = $('pq'); i.focus(); i.setSelectionRange(pos, pos); };
  document.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { S.pf = b.dataset.f; parties(); });
}
async function party(code, noFetch) {
  const p = pty(code); if (!p) return go(S.tab); fsDone('party'); const u = S.sess.user, from = S.tab; S.cur = { k: 'party', c: code };
  const draw = x => {
    const nd = ((S.D.sales || {}).nudge || {})[p[0]], ab = (id, i, l) => '<button type="button" class="ab" id="' + id + '">' + ico(i) + l + '</button>';
    const kp = (t, v, s, att) => '<div><small>' + t + '</small><b class="' + (att ? 'att' : '') + '">' + v + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</div>';
    const bills = x ? x.open.map(b => [b[0], b[1], b[3], b[4]]) : p[5];
    page(shortN(p), (p[2] || '') + ' · ' + p[0],
      '<div class="sh"><div class="due"><b class="' + (p[4] > 90 ? 'att' : '') + '">' + rs(x ? x.total : p[3]) + '</b><span class="' + (p[4] > 90 ? 'att' : '') + '">' + ((x ? x.total : p[3]) ? 'due' + (p[4] ? ' · oldest bill ' + p[4] + ' days' : '') : 'nothing due') + '</span></div>' + (x && x.onAcc ? '<p class="sm mut" style="margin:-4px 0 8px">' + rs(x.onAcc) + ' on account</p>' : '') + '<div class="tri">' +
      kp('Last paid', p[10] ? rs(p[10][1]) : x && x.last ? rs(x.last.amt) : '–', p[10] ? dm(p[10][0]) : x && x.last ? dm(x.last.date) : 'no receipt yet') +
      kp('Promises kept', p[7] != null ? p[7] + '%' : '–', p[6] ? (p[6][0] < todayIso() ? rs(p[6][1]) + ' was for ' + dm(p[6][0]) : 'next ' + rs(p[6][1]) + ' on ' + dm(p[6][0])) : '', p[7] != null && p[7] < 50) +
      kp('Pays in', x && x.avgPd != null ? x.avgPd + ' days' : '–', 'on average' + (p[9] ? ' · ' + p[9] + '% in bill' : ''), x && x.avgPd > 90) + '</div>' + (p[8] ? '<p class="sm mut lv">Last visit ' + dm(p[8][0]) + (p[8][2] ? ' · ' + esc(p[8][2]) : '') + '</p>' : '') + '</div>' +
      (fcOf(p).length ? '<div class="band sm"><b>' + rs(sum(fcOf(p).map(y => y[2]))) + ' collected, not yet in Pratham</b> · ' + fcOf(p).map(y => esc(y[1]) + ' ' + rs(y[2]) + ' ' + dm(y[0]) + (y[3] ? ' (on this phone)' : '')).join(' · ') + '</div>' : '') +
      '<div class="big2"><button type="button" class="btn" id="yo">' + ico('order') + 'Take order</button><button type="button" class="btn ghost" id="yv">' + ico('shop') + 'Record visit</button></div>' +
      (nd ? '<div class="band sm"><b>' + rs(nd[0]) + ' more this year = ' + nd[1] + '% turnover discount</b>' + (nd[3] ? ' · group ' + esc(nd[3]) : '') + '</div>' : '') +
      '<div class="gr3">' + ab('yc', 'money', 'Collect payment') + ab('ys', 'stmt', 'Send statement') + (nd ? ab('yt', 'up', 'Send nudge') : '') + ab('yk', 'stock', 'Share designs') + (rtOn() ? ab('yr', 'ret', 'Ask for a return') : '') + (u.follow || u.zone > 0 ? ab('yn', 'note', u.follow ? 'Note / promise' : 'Note a promise') : '') + '</div>' +
      sugParty(p) +
      (rtOn() ? (h => h ? '<div class="sh">' + h + '</div>' : '')(rtRows(rtMine().filter(q => q[2] === p[0]), 'Returns asked', p[0])) : '') +
      '<div class="sh"><div class="sec"><h3>Unpaid bills<small>' + (x ? x.open.length : bills.length) + '</small></h3></div>' + (bills.length ? '<table class="t"><thead><tr><th>Bill</th><th>Date</th><th class="n">Balance</th><th class="n">Days</th></tr></thead><tbody>' +
        bills.map(b => '<tr><td>' + esc(b[0]) + '</td><td>' + dm(b[1]) + '</td><td class="n">' + fmt(b[2]) + '</td><td class="n ' + (b[3] > 90 ? 'att' : '') + '">' + fmt(b[3]) + '</td></tr>').join('') + '</tbody></table>' : '<p class="sm mut">Nothing unpaid.</p>') + '</div>' +
      (x && x.months && x.months.length ? fold('ptm', 'Sale this year', 'v last year', '<table class="t"><tbody>' + x.months.map(m => '<tr><td>' + esc(m[0]) + '</td><td class="n">' + rs(m[1]) + '</td><td class="n mut">' + rs(m[2]) + '</td></tr>').join('') + '</tbody></table>', 0) : '') +
      (x ? '' : '<p class="xs mut" style="margin-top:10px">' + (S.net ? 'Bringing the full party sheet…' : 'Full party sheet when online.') + '</p>'),
      '', '<button type="button" class="lnk" id="yb" aria-label="Back">' + ico('back') + '</button>');
    wireFold(); sugPartyWire(p); $('yk').onclick = () => { S.cfor = p[0]; S.stv = ''; go('stock'); }; $('yb').onclick = () => go(from); $('yo').onclick = () => startOrder(p[0]); $('yv').onclick = () => visitBox(p); $('yc').onclick = () => collectBox(p); if ($('yr')) $('yr').onclick = () => returnBox(p); if ($('yn')) $('yn').onclick = () => noteBox(p); $('ys').onclick = () => sendStmt(p[0]); if ($('yt')) $('yt').onclick = () => nudgeBox(p);
  };
  const kx = 'pty' + code, have = await DB.get('kv', kx).catch(() => null); if (!S.cur || S.cur.c !== code) return;   // left the page meanwhile: never draw over the next one
  draw(have); if (noFetch) return; window.scrollTo(0, 0);
  try { const x = await call('api_sapParty', code); keep(kx, x); if ($('yb') && S.cur && S.cur.c === code) draw(x); } catch (e) { if (e.srv && $('yb')) toast(e.message); }
}

/* ---------------------------------------------------------------- visit and payment note (outbox) */
function shrink(file) {   // phone photo -> 1280 px JPEG, base64 without the prefix
  return new Promise((ok, no) => { const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 1280 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); ok(c.toDataURL('image/jpeg', 0.72).split(',')[1]); };
    img.onerror = () => no(new Error('Could not read the photo.')); img.src = url; });
}
async function queue(kind, x, label) {
  fsDone(kind);
  const it = { pid: x.pid, uid: S.sess.user.id, kind: kind, x: x, label: label, t: Date.now(), at: new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), zone: x.z || (myZones().length > 1 ? curZone() : S.zone) || '' };   // the zone it was made in, also when it goes later
  if (kind === 'order') it.o = x;
  await DB.put('outbox', it.pid, it); S.ob.push(it); pill(); flush();
}
function visitBox(p) {
  let b64 = ''; const pl = planRow(p[0]), at = pl && !pl[4] ? geoNow() : null;   // a planned shop: the place goes with the note too, as with Visited
  modal('<h2>Visit · ' + esc(p[1]) + '</h2><p class="mut sm">What happened at the shop. A photo is optional.</p><textarea class="in" id="vn" placeholder="e.g. Met the owner, will pay Friday, wants more Legend"></textarea>' +
    '<label class="btn ghost" style="margin-top:10px">' + ico('cam') + 'Add a photo<input type="file" id="vf" accept="image/*" capture="environment" hidden></label><p class="xs mut" id="vfs"></p>' +
    '<div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Save visit</button></div>',
  (m, close) => {
    m.querySelector('#vf').onchange = async e => { const f = e.target.files[0]; if (!f) return; m.querySelector('#vfs').textContent = 'Reading the photo…';
      try { b64 = await shrink(f); m.querySelector('#vfs').textContent = 'Photo added ✓'; } catch (er) { m.querySelector('#vfs').textContent = er.message; } };
    m.querySelector('[data-n]').onclick = close;
    m.querySelector('[data-y]').onclick = async () => { const note = m.querySelector('#vn').value.trim(); if (!note && !b64) { toast('Write a note or add a photo.'); return; }
      close(); const g = at ? await Promise.race([at, new Promise(z => setTimeout(z, 1500))]) : null; await queue('visit', { pid: pid('V'), c: p[0], note: note, b64: b64, d: todayIso(), lat: g ? g[0] : '', lng: g ? g[1] : '' }, 'Visit · ' + p[1]);
      planTick(p[0], note.slice(0, 80)); buzz(20); toast('Visit saved on this phone · ' + going()); redrawParty(p[0]); if (S.tab === 'today' && !S.cur) today(); };
    m.querySelector('#vn').focus();
  });
}
function noteBox(p) {   // owner 31 Dec (t303): a salesman notes a promise too (date + amount), Alisha sees it under his name; the newest promise counts
  const all = S.sess.user.follow, q = p[6] && p[6][0] >= todayIso() ? p[6] : null, me = S.sess.user.id;
  modal('<h2>' + (all ? 'Payment' : 'Promise') + ' · ' + esc(p[1]) + '</h2><p class="mut sm">' + (all ? 'A note, or a promise when you give a date. Goes to the same follow-up list as Payments.' : 'The day and the amount the shop promised. Alisha sees it at once.') + '</p>' +
    (q ? '<div class="band sm" id="nq"><b>Already promised: ' + rs(q[1]) + ' on ' + dm(q[0]) + '</b>' + (q[2] ? ' · noted by ' + (q[2] === me ? 'you' : esc(q[2].replace(/^./, c => c.toUpperCase()))) : '') + (q[3] ? ' · bill ' + esc(q[3]) : '') + (q[2] && q[2] !== me ? '. A new one counts instead.' : '') + '</div>' : '') +
    (!all && (p[5] || []).length ? '<div class="xs mut">For which bills? None ticked = the whole account.</div><div class="chips" style="margin:6px 0 8px">' + p[5].map(b => '<button type="button" class="chip" data-b="' + esc(b[0]) + '" aria-pressed="false">' + esc(b[0]) + ' · ' + rs(b[2]) + '</button>').join('') + '</div>' : '') + '<textarea class="in" id="nn" placeholder="' + (all ? 'What the party said' : 'Note (optional)') + '"></textarea>' +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px"><label class="xs mut">Promised date<input class="in" id="nd" type="date" min="' + todayIso() + '"></label><label class="xs mut">Amount ₹<input class="in" id="na" type="number" inputmode="numeric" min="0"></label></div>' +
    '<div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Save</button></div>',
  (m, close) => {
    m.querySelector('[data-n]').onclick = close; m.querySelectorAll('[data-b]').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
    m.querySelector('[data-y]').onclick = async () => { const note = m.querySelector('#nn').value.trim(), date = m.querySelector('#nd').value, amount = Number(m.querySelector('#na').value) || 0;
      if (!note && !date) { toast(all ? 'Write the note, or give a promised date.' : 'Give the promised date.'); return; } if (!all && !(date && amount > 0)) { toast(date ? 'Give the amount promised.' : 'Give the promised date.'); return; }
      const bills = [...m.querySelectorAll('[data-b][aria-pressed=true]')].map(b => b.dataset.b); close(); await queue('note', { pid: pid('N'), c: p[0], note: note, date: date, amount: amount, bills: bills }, (date ? 'Promise · ' : 'Note · ') + p[1]);
      if (date) { p[6] = [date, amount, me, bills.join(', ')]; bump(); } buzz(20); toast('Saved on this phone · sending'); redrawParty(p[0]); };
  });
}
function collectBox(p) {   // owner 27 Dec: cash / UPI with a photo of the receipt or UPI screen, or a cheque with its photo (Alisha confirms it at the office)
  let kind = 'Cash', b64 = ''; const t = todayIso();
  modal('<h2>Collect payment · ' + esc(String(p[1]).split(' - ')[0]) + '</h2><div class="chips" style="margin-top:8px">' + ['Cash', 'UPI', 'Cheque'].map((k, i) => '<button type="button" class="chip" data-k="' + k + '" aria-pressed="' + !i + '">' + k + '</button>').join('') + '</div>' +
    '<label class="xs mut">Amount ₹<input class="in" id="ca" type="number" inputmode="decimal" min="1"></label>' +
    '<div id="cq" hidden><label class="xs mut">Cheque no.<input class="in" id="cn" inputmode="numeric"></label><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><label class="xs mut">Bank<input class="in" id="cb"></label><label class="xs mut">Cheque date<input class="in" id="cd" type="date" value="' + t + '"></label></div></div>' +
    '<label class="btn ghost" style="margin-top:10px">' + ico('cam') + '<span id="cpl">Photo of the receipt</span><input type="file" id="cf" accept="image/*" capture="environment" hidden></label><p class="xs mut" id="cps">The photo is needed.</p>' +
    '<p class="xs mut">Shows on the party as collected until Pratham has the receipt.</p><div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Save</button></div>',
  (m, close) => {
    m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; m.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); m.querySelector('#cq').hidden = kind !== 'Cheque';
      m.querySelector('#cpl').textContent = kind === 'Cheque' ? 'Photo of the cheque' : kind === 'UPI' ? 'Photo of the UPI screen' : 'Photo of the receipt'; });
    m.querySelector('#cf').onchange = async e => { const f = e.target.files[0]; if (!f) return; m.querySelector('#cps').textContent = 'Reading the photo…';
      try { b64 = await shrink(f); m.querySelector('#cps').textContent = 'Photo added ✓'; } catch (er) { m.querySelector('#cps').textContent = er.message; } };
    m.querySelector('[data-n]').onclick = close;
    m.querySelector('[data-y]').onclick = async () => {
      const amount = Number(m.querySelector('#ca').value) || 0, no = m.querySelector('#cn').value.trim(), bank = m.querySelector('#cb').value.trim(), date = m.querySelector('#cd').value;
      if (!(amount > 0)) return toast('Give the amount.'); if (!b64) return toast('Take the photo first.'); if (kind === 'Cheque' && (!no || !bank || !date)) return toast('Give the cheque no., bank and date.');
      close(); const short = String(p[1]).split(' - ')[0];
      if (kind === 'Cheque') await queue('cheque', { pid: pid('C'), c: p[0], mode: 'Cheque', amount: amount, no: no, bank: bank, date: date, d: t, b64: b64 }, 'Cheque ' + rs(amount) + ' · ' + short);
      else await queue('collect', { pid: pid('K'), c: p[0], mode: kind, amount: amount, date: t, d: t, b64: b64 }, kind + ' ' + rs(amount) + ' · ' + short);
      buzz(20); toast(kind === 'Cheque' ? 'Cheque saved on this phone · hand it in at the office' : 'Saved on this phone · sending'); redrawParty(p[0]);
    };
    m.querySelector('#ca').focus();
  });
}
/* ---------------------------------------------------------------- party returns (owner 27 Dec): he asks, Niraj approves (over 5% of the party's sale this year the owner
   too), the warehouse takes in only what is approved. Sent through the outbox like orders; his requests show where each one is. */
const RT_ST = { Asked: ['Waiting for Niraj', 'amb'], 'Niraj OK': ['Waiting for the owner', 'amb'], Approved: ['Approved: send it back', 'grn'], Arrived: ['Received', 'core'], Rejected: ['Not approved', 'red'], Withdrawn: ['Taken back', 'core'] };
const rtOn = () => !!(S.D && S.D.sales && S.D.sales.rtn);
const rtMine = () => (rtOn() && S.D.sales.rtn.req) || [];
function rtRows(Q, title, code) {   // [id, asked at, code, party, pcs, status, reject note, why, arrived pcs] + requests still on this phone
  const w = waiting('ret').filter(x => !code || x.x.code === code).map(x => '<div class="row"><div class="m"><b>' + esc(x.x.party) + '</b><span class="xs mut">' + fmt(x.x.pcs) + ' pcs · ' + esc(x.x.why) + '</span></div><div class="r"><span class="tag ' + (x.err ? 'red' : 'amb') + '">' + (x.err ? 'Refused: ' + esc(x.err) : 'On this phone') + '</span></div></div>');
  const R = Q.map(q => { const st = RT_ST[q[5]] || [q[5], 'core'], d = q[5] === 'Arrived' && q[8] !== q[4] ? ' · ' + fmt(q[8]) + ' came' : '';
    return '<div class="row"><div class="m"><b>' + esc(String(q[3]).split(' - ')[0]) + '</b><span class="xs mut">' + fmt(q[4]) + ' pcs · ' + esc(q[7]) + ' · ' + esc(q[0]) + ' · ' + dm(q[1]) + d + '</span>' + (q[5] === 'Rejected' && q[6] ? '<span class="xs att">' + esc(q[6]) + '</span>' : '') + '</div><div class="r"><span class="tag ' + st[1] + '">' + esc(st[0]) + '</span></div></div>'; });
  if (!w.length && !R.length) return '';
  return (title ? '<div class="sec"><h3>' + esc(title) + '<small>' + (w.length + R.length) + '</small></h3></div>' : '') + w.concat(R).join('');
}
function rtToday(t) {   // open ones, and those decided in the last 7 days
  if (!rtOn()) return ''; const lo = new Date(Date.now() + 198e5 - 7 * 864e5).toISOString().slice(0, 10);
  const h = rtRows(rtMine().filter(q => /^(Asked|Niraj OK|Approved)$/.test(q[5]) || String(q[1]).slice(0, 10) >= lo).slice(0, 12), ''); return fold('rt', 'My return requests', (h.match(/class="row"/g) || []).length, h, 0);
}
function returnBox(p) {
  const R = S.D.sales.rtn, L = [], B = { rows: null }; let why = '', b64 = '';
  const pcsOf = () => L.reduce((a, x) => a + (+x.n || 0), 0);
  modal('<h2>Return · ' + esc(String(p[1]).split(' - ')[0]) + '</h2><p class="mut sm">Niraj approves it (over 5% of the party\'s sale this year the owner too). Tell the party to send it only once it shows Approved.</p>' +
    '<label class="xs mut">Pieces coming back<input class="in" id="rp" type="number" inputmode="numeric" min="1"></label>' +
    '<div class="sec"><h3>Designs<small>optional</small></h3></div><div id="rl"></div>' +
    '<div style="display:grid;grid-template-columns:1fr 90px;gap:8px"><input class="in" id="rd" placeholder="Design no." autocomplete="off"><input class="in" id="rn" type="number" inputmode="numeric" min="1" placeholder="Pcs"></div>' +
    '<div class="acts" style="margin:8px 0"><button type="button" class="btn ghost sm" id="ra">Add design</button><button type="button" class="btn ghost sm" id="rb">From this year\'s bills</button></div><div id="rbl"></div>' +
    (R.free ? '<label class="xs mut">Why it is coming back<input class="in" id="rw"></label>' : '<div class="sec"><h3>Why</h3></div><div class="chips" style="flex-wrap:wrap">' + (R.why || []).map(w => '<button type="button" class="chip" data-w="' + esc(w) + '" aria-pressed="false">' + esc(w) + '</button>').join('') + '</div>') +
    '<label class="xs mut">Note<input class="in" id="ro" placeholder="Needed for Other"></label>' +
    '<label class="btn ghost" style="margin-top:10px">' + ico('cam') + 'Add a photo<input type="file" id="rf" accept="image/*" capture="environment" hidden></label><p class="xs mut" id="rfs">A photo is optional.</p>' +
    '<div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Send for approval</button></div>',
  (m, close) => {
    const q = s => m.querySelector(s), key = g => g[0] + '|' + g[2] + '|' + g[3];
    const draw = () => { q('#rl').innerHTML = L.map((x, i) => '<div class="rtl"><span class="m"><b>' + esc(x.d || (x.p + ' ' + x.f)) + '</b>' + (x.b ? ' <span class="xs mut">' + esc(x.b) + '</span>' : '') + '</span><input class="rtn" type="number" inputmode="numeric" min="1" data-i="' + i + '" value="' + x.n + '" aria-label="Pieces"><button type="button" class="lnk" data-x="' + i + '" aria-label="Remove">' + ico('x') + '</button></div>').join('');
      if (L.length) { q('#rp').value = pcsOf(); q('#rp').readOnly = true; } else q('#rp').readOnly = false;
      m.querySelectorAll('[data-g]').forEach(b => b.setAttribute('aria-pressed', L.some(x => x.k === b.dataset.g))); };
    m.addEventListener('input', e => { const i = e.target.dataset.i; if (i != null) { L[+i].n = Math.max(0, Math.round(+e.target.value || 0)); q('#rp').value = pcsOf(); } });
    m.addEventListener('click', e => { const x = e.target.closest('[data-x]'); if (x) { L.splice(+x.dataset.x, 1); draw(); }
      const g = e.target.closest('[data-g]'); if (g && B.rows) { const r = B.rows.find(y => key(y) === g.dataset.g), k = L.findIndex(y => y.k === g.dataset.g); if (k >= 0) L.splice(k, 1); else L.push({ k: key(r), b: r[0], p: r[2], f: r[3], n: r[4], r: r[5] }); draw(); }
      const w = e.target.closest('[data-w]'); if (w) { why = w.dataset.w; m.querySelectorAll('[data-w]').forEach(y => y.setAttribute('aria-pressed', y === w)); } });
    q('#ra').onclick = () => { const d = q('#rd').value.trim().toUpperCase(), n = Math.round(+q('#rn').value || 0); if (!d || n <= 0) return toast('Type the design no. and its pieces.'); L.push({ d: d, n: n }); q('#rd').value = ''; q('#rn').value = ''; draw(); };
    q('#rb').onclick = async () => { if (!S.net) return toast('The bills need the internet. Type the designs or just the pieces.'); q('#rbl').innerHTML = '<p class="xs mut">Reading this year\'s bills…</p>';
      try { const r = await call('api_sapRtnBills', p[0]); if (r && r.error) throw new Error(r.error); B.rows = r.rows || [];
        q('#rbl').innerHTML = B.rows.length ? '<p class="xs mut">' + esc(r.fy) + ': tap a line to take it back; change its pieces above.</p>' + B.rows.map(g => '<button type="button" class="rtb" data-g="' + esc(key(g)) + '" aria-pressed="false"><b>' + esc(g[2] + ' ' + g[3]) + '</b> · ' + fmt(g[4]) + ' pcs billed · ' + esc(g[0]) + ' ' + dm(g[1]) + '</button>').join('') : '<p class="xs mut">No bills for this party this year.</p>'; draw(); }
      catch (er) { q('#rbl').innerHTML = ''; toast(er.message); } };
    q('#rf').onchange = async e => { const f = e.target.files[0]; if (!f) return; q('#rfs').textContent = 'Reading the photo…'; try { b64 = await shrink(f); q('#rfs').textContent = 'Photo added ✓'; } catch (er) { q('#rfs').textContent = er.message; } };
    m.querySelector('[data-n]').onclick = close;
    m.querySelector('[data-y]').onclick = async () => {
      const pcs = L.length ? pcsOf() : Math.round(+q('#rp').value || 0), note = q('#ro').value.trim(); if (R.free) why = q('#rw').value.trim();
      if (!(pcs > 0)) return toast('Give the pieces.'); if (L.some(x => !(x.n > 0))) return toast('Every design needs its pieces.');
      if (!why) return toast(R.free ? 'Say why it is coming back.' : 'Pick why.'); if (why === 'Other' && !note) return toast('Other: say why in the note.');
      close(); await queue('ret', { pid: pid('R'), code: p[0], party: p[1], pcs: pcs, lines: L.map(x => ({ b: x.b, p: x.p, f: x.f, d: x.d, n: x.n, r: x.r })), why: why, note: note, b64: b64, d: todayIso() }, 'Return ' + fmt(pcs) + ' pcs · ' + String(p[1]).split(' - ')[0]);
      buzz(20); toast('Saved on this phone · sending to Niraj'); redrawParty(p[0]);
    };
    q('#rp').focus();
  });
}
function notice(title, text) { return ask(title, text, 'OK', 'Close'); }
function redrawParty(c) { if ($('yb') && S.cur && S.cur.c === c) party(c, true); }

let flushing = false;
async function flush() {
  if (flushing || !S.sess || !S.ob.length) return; flushing = true;
  const FN = { order: 'api_sapOrder', visit: 'api_sapVisit', note: 'api_sapNote', cheque: 'api_sapCheque', collect: 'api_sapCollect', ret: 'api_sapReturn', drop: 'api_sapDrop', dparty: 'api_sapDropParty', share: 'api_sapShare', trv: 'api_trvSave', ask: 'api_sapPlanAsk', leave: 'api_sapLeave' };
  try {
    for (const it of S.ob.slice()) {
      if (!S.ob.includes(it) || (it.kind === 'trv' && (it.no || it.uid !== S.sess.user.id))) continue;   // replaced by a newer one; refused (he corrects it, its photos do not go again and again); or typed by another login on this phone: a claim is only its own man's
      if (!/^rs/.test(it.kind) && ((it.uid && it.uid !== S.sess.user.id) || (it.err && Date.now() - (it.tried || 0) < T.again))) continue;   // another login's: it goes in its own man's name when he signs in; refused a moment ago: not again every 8 seconds, photo and all
      if (/^rs/.test(it.kind)) { if (await rspSend(it)) continue; break; }   // RS stores (rs.js)
      const here = () => !it.zone || it.zone === curZone();   // the copy on screen is that zone's
      let args = it.kind === 'note' || it.kind === 'ret' || it.kind === 'dparty' || it.kind === 'trv' || it.kind === 'leave' ? [it.x] : [it.x, it.zone];
      if (it.kind === 'drop') try { args = [await dropArgs(it.x)]; } catch (e) { continue; }   // two pages become one PDF: that needs the internet once
      let r; try { r = await call(FN[it.kind], ...args); } catch (e) { if (!e.srv) break; r = { error: e.message, thrown: 1 }; }
      if (r && r.retry) continue;   // the first try is still being saved: asked again in a moment
      if (r && r.error && !(it.kind === 'trv' && r.locked)) { if (!S.ob.includes(it)) continue; it.no = r.thrown ? 0 : 1; it.err = r.error; it.tried = Date.now(); await DB.put('outbox', it.pid, it); if (it.no && it.kind === 'trv') trvNo(it); continue; }
      await DB.del('outbox', it.pid); S.ob = S.ob.filter(x => x.pid !== it.pid);
      if (it.kind === 'drop') dropGot(it, r);
      if (it.kind === 'trv') trvSent(it, r || {});
      if (it.kind === 'leave') lvSent(r);
      if (it.kind === 'ask' && r) { const P1 = S.D && S.D.sales && S.D.sales.plan; if (r.late) toast('That day is over: not added'); else if (P1 && here() && !r.on) { P1.ask = (P1.ask || []).filter(x => x[0] !== it.x.c).concat([[it.x.c, it.x.n, 'Asked']]); bump(); } }
      if (it.kind === 'order' && S.D && S.D.sales) { const o = it.o; S.D.sales.orders = S.D.sales.orders || []; if (here() && !S.D.sales.orders.some(x => x[0] === r.no)) S.D.sales.orders.unshift([r.no, todayIso(), o.pc, o.party, 'Sent', r.pcs, ordMrp(o), r.hold ? 1 : 0]); bump();
        if (r.hold) notice('Order ' + r.no + ' is on hold', r.hold + ' Niraj or the owner will tell you.'); else toast('Order ' + r.no + ' sent ✓'); }
      if (it.kind === 'visit' && it.x.plan && r && !r.again) { const L = ((S.D && S.D.sales && S.D.sales.plan) || {}).list || [], x = L.find(y => y[0] === it.x.c); if (x && r.m !== '' && r.m != null) { x[6] = r.m; bump(); }
        if (r.set) toast('Shop\'s place saved for next time'); else if (r.m !== '' && r.m != null) toast('Visit sent ✓ · ' + r.m + ' m from the shop'); }
      if (it.kind === 'ret' && !r.again) { const R = S.D && S.D.sales && S.D.sales.rtn; if (R && r.id) { R.req = R.req || []; R.req.unshift([r.id, it.x.d || todayIso(), it.x.code, it.x.party, it.x.pcs, 'Asked', '', it.x.why, 0]); bump(); } toast((r.id || 'Return') + ' sent to Niraj ✓'); }
      if ((it.kind === 'cheque' || it.kind === 'collect') && !r.again) { const q = pty(it.x.c); if (q) { q[11] = (q[11] || []).concat([[it.x.d || todayIso(), it.x.mode, it.x.amount]]); bump(); } toast((it.kind === 'cheque' ? 'Cheque ' : it.x.mode + ' ') + rs(it.x.amount) + ' sent ✓'); }
    }
  } finally { flushing = false; pill(); if (S.tab === 'today' && !S.cur && !document.querySelector('.modal')) today(); }
}

/* ---------------------------------------------------------------- photos (kept on the phone after the first look) */
const thNo = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 75 100'%3E%3Crect width='75' height='100' fill='%23eef0f6'/%3E%3Ctext x='37.5' y='47' text-anchor='middle' font-family='Montserrat,Arial,sans-serif' font-size='13' font-weight='600' fill='%235a6072'%3EPhoto%3Ctspan x='37.5' dy='16'%3Eto come%3C/tspan%3E%3C/text%3E%3C/svg%3E";   // no photo of the garment a customer may see
const ftMark = src => new Promise(ok => {   // the photo of another fit (server: Rph.js phFit_) with 'Other fit' written on it: only for the screen, the kept copy stays clean
  const im = new Image(); im.onerror = () => ok(src); im.onload = () => { const w = im.naturalWidth, h = im.naturalHeight, c = document.createElement('canvas'), g = c.getContext('2d'), b = Math.round(h * .14), y = Math.round(h * .7); c.width = w; c.height = h; g.drawImage(im, 0, 0);
    g.fillStyle = '#393185'; g.fillRect(0, y, w, b); g.fillStyle = '#fff'; g.font = '700 ' + Math.round(Math.min(b * .74, w * .17)) + 'px Montserrat, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Other fit', w / 2, y + b / 2); ok(c.toDataURL('image/jpeg', .86)); }; im.src = src; });
const phId = r => { if (r[6]) return r[6]; const o = [S.K, S.C, S.F].find(x => x && x.fit && x.fit[r[0]]); return o ? 'f:' + o.fit[r[0]] : ''; };   // what the screen shows; r[6] stays the design's own photo (orders, shares, 'with photo' filters)
const thFit = async id => S.th['f:' + id] || (S.th['f:' + id] = await ftMark(S.th[id]));
const thQ = new Set(); let thBusy = false;
async function photos(root) {
  const imgs = [...(root || document).querySelectorAll('img[data-ph]')]; if (!imgs.length) return;
  for (const im of imgs) { const key = im.dataset.ph, ft = key.slice(0, 2) === 'f:', id = ft ? key.slice(2) : key; if (!id) { im.src = thNo; im.alt = 'Photo to come'; continue; } const src = S.th[id] || (S.th[id] = await DB.get('thumbs', id).catch(() => null)); if (src) im.src = ft ? await thFit(id) : src; else thQ.add(id); }
  if (!thQ.size || thBusy || !S.net) return; thBusy = true;
  try { while (thQ.size) { const part = [...thQ].slice(0, 24); part.forEach(i => thQ.delete(i)); const r = await call('api_sapThumbs', part).catch(() => ({}));
    for (const k of Object.keys(r || {})) { S.th[k] = r[k]; DB.put('thumbs', k, r[k]).catch(() => {}); document.querySelectorAll('img[data-ph="' + k + '"]').forEach(im => { im.src = r[k]; }); const X = document.querySelectorAll('img[data-ph="f:' + k + '"]'); if (X.length) { const s = await thFit(k); X.forEach(im => { im.src = s; }); } } } } finally { thBusy = false; }
}

/* ---------------------------------------------------------------- Stock (fresh only: assorted never counts) */
function stockList(R, n, inOrder) {
  return R.slice(0, n).map(r => { const f = r[7] ? famOf(r).length : 1, got = inOrder && S.ord ? S.ord.lines.find(l => l.d === r[0]) : null;
    return '<button type="button" class="row" data-d="' + esc(r[0]) + '"><img class="ph" data-ph="' + esc(phId(r)) + '" alt=""><div class="m"><b>' + esc(r[0]) + '</b><span class="xs mut">' + esc(r[2]) + ' · ' + esc(r[4]) + (r[3] ? ' · ' + esc(r[3]) : '') + '</span><div>' +
      (r[8] ? '<span class="tag core">Core</span>' : '') + (f > 1 ? '<span class="tag grn">' + f + ' colours</span>' : '') + (got ? '<span class="tag amb">In order ' + sum(got.sz) + '</span>' : '') + '</div></div>' +
      '<div class="r"><b>' + rs(r[5]) + '</b><span class="xs mut">' + fmt(sum(r[10])) + ' in stock</span></div></button>'; }).join('');
}
function stockFilter() {
  const q = (S.sq || '').toUpperCase(), c = S.sf, pk = c === '✓' && S.ord && S.ord.pk;   // ✓ = picked in the catalogue for this order
  return (pk ? pk.map(des).filter(Boolean) : K()).filter(r => (!c || pk || (c === '★' ? r[8] : r[1] === c)) && (!q || (r[0] + ' ' + r[2] + ' ' + r[3] + ' ' + r[4] + ' ' + r[7]).toUpperCase().includes(q)))
    .sort((a, b) => String(a[1]).localeCompare(String(b[1])) || String(a[7] || a[0]).localeCompare(String(b[7] || b[0])) || String(a[0]).localeCompare(String(b[0])));   // a family's colours sit together
}
function stockBody(inOrder) {
  if (S.sf === '✓' && !(inOrder && S.ord && S.ord.pk)) S.sf = '';
  const cats = [...new Set(K().map(r => r[1]))].filter(Boolean).sort();
  return '<input class="in" id="sq" placeholder="Design no., product, fit, pattern" autocomplete="off" value="' + esc(S.sq || '') + '" style="margin-bottom:8px">' +
    '<div class="chips">' + (inOrder && S.ord && S.ord.pk ? '<button type="button" class="chip" data-c="✓" aria-pressed="' + (S.sf === '✓') + '">From the catalogue · ' + S.ord.pk.length + '</button>' : '') + '<button type="button" class="chip" data-c="" aria-pressed="' + !S.sf + '">All</button><button type="button" class="chip" data-c="★" aria-pressed="' + (S.sf === '★') + '">Core</button>' +
    cats.map(c => '<button type="button" class="chip" data-c="' + esc(c) + '" aria-pressed="' + (S.sf === c) + '">' + esc(c) + '</button>').join('') + '</div><div class="sh" id="sl"></div>';
}
function wireStock(inOrder, redo) {
  const R = stockFilter();
  const draw = n => { $('sl').innerHTML = '<p class="lh">' + R.length + (R.length === 1 ? ' design · ' : ' designs · ') + fmt(sum(R.map(r => sum(r[10])))) + ' pcs fresh, designs with a photo' + (S.K && S.K.asOn ? ' · stock as on ' + dm(S.K.asOn) : '') + '</p>' +
    stockList(R, n, inOrder) + (R.length > n ? '<button type="button" class="more" id="smore">Show ' + Math.min(60, R.length - n) + ' more</button>' : '') + (R.length ? '' : '<p class="sm mut">' + (K().length ? 'No design matches.' : S.K && S.K.err ? esc(S.K.err) : 'Stock comes the first time the phone is online.') + '</p>');
    $('sl').querySelectorAll('[data-d]').forEach(b => b.onclick = () => designBox(b.dataset.d, inOrder));
    if ($('smore')) $('smore').onclick = () => draw(n + 60); photos($('sl')); };
  draw(40);
  $('sq').oninput = e => { S.sq = e.target.value; const pos = e.target.selectionStart; redo(); const i = $('sq'); i.focus(); i.setSelectionRange(pos, pos); };
  app().querySelectorAll('[data-c]').forEach(b => b.onclick = () => { S.sf = b.dataset.c; redo(); });
}
function stock() {   // opens on the catalogue (cat.js); the full fresh list is one tap away
  if (S.stv === 's') return sharePhotos();
  if (S.stv !== 'all' || !(S.sess.user.zone || S.sess.user.owner)) return catalogue();
  page('Stock', 'Fresh stock with photos', catSeg('all') + stockBody(false));
  catSegWire(); wireStock(false, stock);
}
function designBox(d, inOrder) {
  const r = des(d); if (!r) return; S.modalOpen = true;
  const F = famOf(r), canOrder = !!S.ord, l = canOrder ? S.ord.lines.find(x => x.d === d) : null, q = l ? l.sz.slice() : z12();
  const idx = r[10].map((v, i) => v > 0 || q[i] > 0 ? i : -1).filter(i => i >= 0);
  const tiles = () => idx.map(i => '<button type="button" class="tile' + (q[i] ? ' has' : '') + (r[10][i] - q[i] <= 0 && !q[i] ? ' out' : '') + '" data-i="' + i + '" aria-label="' + esc(szName(r, i)) + ', ' + q[i] + '"><span class="s">' + esc(szName(r, i)) + '</span><span class="q">' + (q[i] || '') + '</span><span class="l">' + Math.max(0, r[10][i] - q[i]) + ' left</span></button>').join('');
  modal('<div style="display:flex;gap:12px;align-items:flex-start"><img class="ph" style="width:96px;height:128px" data-ph="' + esc(phId(r)) + '" alt=""><div style="min-width:0;flex:1"><h2>' + esc(d) + '</h2><p class="sm mut" style="margin:2px 0">' + esc(r[2]) + ' · ' + esc(r[4]) + (r[3] ? ' · ' + esc(r[3]) : '') + '</p>' +
    '<p class="sm" style="margin:2px 0"><b>' + rs(r[5]) + '</b> MRP' + (r[9] ? ' · ' + rs(r[9]) + ' dealer' : '') + '</p>' + (r[8] ? '<span class="tag core">Core</span>' : '') + '</div><button type="button" class="lnk" data-x aria-label="Close">' + ico('x') + '</button></div>' +
    (F.length > 1 ? '<p class="xs mut" style="margin:10px 0 2px">Same family · ' + F.length + ' colours</p><div class="fam">' + F.map(x => '<button type="button" data-fd="' + esc(x[0]) + '" aria-current="' + (x[0] === d) + '"><img data-ph="' + esc(phId(x)) + '" alt="">' + esc(x[0]) + '<br><span class="mut">' + fmt(sum(x[10])) + ' pcs</span></button>').join('') + '</div>' : '') +
    (canOrder ? '<p class="xs mut" style="margin:8px 0 0">For <b>' + esc(S.ord.party) + '</b> · tap a size = +1 · hold to type a number</p><div class="tiles" id="dt">' + tiles() + '</div>' +
      '<div class="acts"><button type="button" class="btn ghost" data-clr>Clear</button><button type="button" class="btn" data-ok>Done · <span id="dtot">' + sum(q) + '</span> pcs</button></div>' :
      '<table class="t" style="margin-top:10px"><tbody><tr>' + idx.map(i => '<th>' + esc(szName(r, i)) + '</th>').join('') + '</tr><tr>' + idx.map(i => '<td>' + r[10][i] + '</td>').join('') + '</tr></tbody></table>' +
      '<p class="xs mut" style="margin-top:10px">To order it, open a party and tap Take order.</p>'),
  (m, close0) => {
    const close = () => { S.modalOpen = false; close0(); }; let save = () => {};
    m.addEventListener('click', e => { if (e.target === m) S.modalOpen = false; });
    m.querySelector('[data-x]').onclick = close; photos(m);
    m.querySelectorAll('[data-fd]').forEach(b => b.onclick = () => { if (b.dataset.fd === d) return; save(); close(); designBox(b.dataset.fd, inOrder); });
    if (!canOrder) return;
    const paint = () => { m.querySelector('#dt').innerHTML = tiles(); m.querySelector('#dtot').textContent = sum(q); wire(); };
    const setQ = (i, n) => { if (n > r[10][i]) { toast('Only ' + r[10][i] + ' in stock in ' + szName(r, i)); n = r[10][i]; } q[i] = Math.max(0, n); buzz(8); paint(); };
    const wire = () => m.querySelectorAll('#dt .tile').forEach(t => { const i = Number(t.dataset.i); let hold, long = false;
      t.onpointerdown = () => { long = false; hold = setTimeout(async () => { long = true; const n = await askNum(szName(r, i) + ' · pieces', q[i]); if (n != null) setQ(i, n); }, 500); };
      t.onpointerup = t.onpointerleave = () => clearTimeout(hold); t.onclick = () => { if (!long) setQ(i, q[i] + 1); }; });
    save = () => { const o = S.ord, k = o.lines.findIndex(x => x.d === d);
      if (sum(q)) { const line = { d: d, a: 0, m: r[5], f: r[4], dp: r[9] || 0, sz: q.slice(), ph: r[6] }; if (k >= 0) o.lines[k] = line; else o.lines.push(line); } else if (k >= 0) o.lines.splice(k, 1);
      keepOrd(); };
    m.querySelector('[data-clr]').onclick = () => { q.fill(0); paint(); };
    m.querySelector('[data-ok]').onclick = () => { save(); close(); redraw(); };
    wire();
  });
}

/* ---------------------------------------------------------------- Take an order */
function startOrder(code) {
  const p = pty(code); if (!p) return;
  if (S.ord && S.ord.lines.length && S.ord.pc !== code) {
    ask('An order is open', 'The order for ' + S.ord.party + ' has ' + S.ord.lines.length + ' design(s). Keep it and start this one later?', 'Go to that order', 'Drop it, start new').then(k => {
      if (!k) { S.ord = { pid: pid('P'), pc: p[0], party: p[1], di: p[9] || 0, note: '', lines: [], z: myZones().length > 1 ? curZone() : 0 }; keepOrd(); } go('order'); });
    return;
  }
  if (!S.ord || S.ord.pc !== code) { S.ord = { pid: pid('P'), pc: p[0], party: p[1], di: p[9] || 0, note: '', lines: [], z: myZones().length > 1 ? curZone() : 0 }; keepOrd(); }
  go('order');
}
const obarT = o => '<b>' + o.lines.length + '</b> ' + (o.lines.length === 1 ? 'design' : 'designs') + ' · <b>' + fmt(ordPcs(o)) + '</b> pcs<br><span class="mut">' + rs(ordMrp(o)) + ' at MRP</span>';
function order() {
  if (!S.D || !S.D.sales) return page('Order', '', loading());
  if (!S.ord) {   // pick the party first
    page('Take an order', 'Which party?', '<input class="in" id="oq" placeholder="Find a party" autocomplete="off" style="margin-bottom:10px"><div class="sh" id="ol"></div>' +
      (waiting('order').length ? '<div class="sh"><div class="sec"><h3>Waiting to send</h3></div>' + ordersList() + '</div>' : ''));
    const show = () => { const q = $('oq').value.trim().toUpperCase(); $('ol').innerHTML = P().filter(p => !q || String(p[1]).toUpperCase().includes(q) || String(p[0]).toUpperCase().includes(q)).slice(0, 60)
      .map(p => '<button type="button" class="row" data-o="' + esc(p[0]) + '"><div class="m"><b>' + esc(shortN(p)) + '</b><span class="xs mut">' + esc(p[2] || '') + '</span></div><div class="r">' + dueR(p) + '</div></button>').join('');
      $('ol').querySelectorAll('[data-o]').forEach(b => b.onclick = () => startOrder(b.dataset.o)); };
    $('oq').oninput = show; show(); return;
  }
  const o = S.ord, p = pty(o.pc), hw = ((S.D.sales || {}).hold || {})[o.pc], warn = (hw ? '<div class="band sm att"><b>On hold: Niraj has to release.</b> ' + esc(hw) + '</div>' : '') + (p && p[4] > 90 ? '<div class="band sm att">' + rs(p[3]) + ' due · oldest bill ' + p[4] + ' days. The order is still taken.</div>' : '');
  page(p ? shortN(p) : o.party, 'Order · tap a design', warn + sugSeg(o) + (sugOn(o) ? sugBody(o) : stockBody(true)),
    '<div class="obar"><div class="in2"><div style="flex:1" class="sm" id="obt">' + obarT(o) + '</div><button type="button" class="btn" id="orv"' + (o.lines.length ? '' : ' disabled') + '>Review ›</button></div></div><div style="height:70px"></div>',
    '<button type="button" class="lnk" id="ox" aria-label="Close order">' + ico('x') + '</button>');
  sugSegWire(); if (sugOn(o)) sugWire(o); else wireStock(true, order);
  $('orv').onclick = review;
  $('ox').onclick = async () => { if (o.lines.length && !(await ask('Drop this order?', o.lines.length + ' design(s) for ' + o.party + ' will be dropped.', 'Drop', 'Keep'))) return; S.ord = null; keepOrd(); order(); };
}
function review() {
  const o = S.ord, hasDp = o.lines.every(l => l.dp > 0), bill = hasDp ? sum(o.lines.map(l => l.dp * sum(l.sz))) * (1 - (o.di || 0) / 100) : 0;
  const szT = l => { const r = des(l.d) || [l.d, '', '', '', l.f]; return l.sz.map((v, i) => v ? szName(r, i) + '×' + v : '').filter(Boolean).join('  '); };
  S.cur = { k: 'review' };
  page('Review order', o.party, '<div class="sh">' + o.lines.map((l, k) => '<div class="row"><img class="ph" data-ph="' + esc((des(l.d) || [])[6] || '') + '" alt=""><div class="m"><b>' + esc(l.d) + '</b><span class="xs mut">' + esc(l.f) + ' · ' + szT(l) + '</span></div><div class="r"><b>' + sum(l.sz) + ' pcs</b><button type="button" class="lnk xs" data-e="' + k + '" style="min-height:44px">Change</button></div></div>').join('') + '</div>' +
    '<div class="sh"><div class="due"><b>' + fmt(ordPcs(o)) + ' pcs</b><span>' + o.lines.length + (o.lines.length === 1 ? ' design' : ' designs') + '</span></div><div class="tri two"><div><small>MRP value</small><b>' + rs(ordMrp(o)) + '</b></div><div><small>Bill value' + (o.di ? ' (less ' + o.di + '%)' : '') + '</small><b>' + (hasDp ? rs(bill) : '–') + '</b>' + (hasDp ? '' : '<small>when dealer prices are in</small>') + '</div></div></div>' +
    '<label class="sm mut" for="onote">Note for Rahul (optional)</label><textarea class="in" id="onote" style="margin-top:4px;min-height:52px">' + esc(o.note || '') + '</textarea>' +
    '<button type="button" class="btn" id="osave" style="margin-top:12px">Send order</button>',
    '', '<button type="button" class="lnk" id="rb" aria-label="Back">' + ico('back') + '</button>');
  photos(); $('rb').onclick = () => go('order');
  $('onote').oninput = e => { o.note = e.target.value; keepOrd(); };
  document.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { const l = o.lines[Number(b.dataset.e)]; if (des(l.d)) designBox(l.d, true); else toast('This design is no longer in fresh stock.'); });
  $('osave').onclick = async () => {
    if (!o.lines.length) return; $('osave').disabled = true;
    const x = { pid: o.pid, pc: o.pc, party: o.party, note: o.note || '', bill: Math.round(bill), lines: o.lines.map(l => ({ d: l.d, a: 0, m: l.m, f: l.f, sz: l.sz })) };
    await queue('order', x, 'Order · ' + o.party + ' · ' + ordPcs(o) + ' pcs'); S.ord = null; keepOrd(); buzz([20, 40, 20]); toast('Order saved on this phone · ' + going()); go('today');
  };
}
