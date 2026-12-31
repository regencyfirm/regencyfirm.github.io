/* RS Brothers stores on the phone (owner 29 Dec), part of the one Regency Sales app: the sign-in decides what shows.
   Store staff: their own store only: today's sale, the Monday count (by category), asking for stock, own pay (asked fresh, never kept on the phone).
   Praveen, Niraj, owner: who has typed, reminders, requirements, refill, base stock, sale report. Rahul, Rama: read only.
   Every screen: one big thing on top, one button, the rest one tap away. Server: Rsp.js. Saves go through the app's outbox (app.js). */
'use strict';
const RSF = { rssale: 'api_rspSale', rscount: 'api_rspCount', rsreq: 'api_rspReq', rsedit: 'api_rspEdit', rsbase: 'api_rspBase' };
const RSBOT = ['Formal trousers', 'Casual trousers', 'Denims'];   // these show 28 30 32, the rest S M L
const rsz = (cat, i) => { const p = String(((S.D.rs || {}).sizes || [])[i] || '').split('/'); return p[RSBOT.includes(cat) ? 1 : 0] || p[0]; };
const rsm = () => ['mgr', 'owner'].includes((S.D.rs || {}).who);
const rsAdd = (d, n) => { const x = new Date(d + 'T12:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const rsDay = d => d === todayIso() ? 'Today' : d === rsAdd(todayIso(), -1) ? 'Yesterday' : dm(d);
const rsL = v => { v = Number(v) || 0; return v >= 1e7 ? '₹' + (v / 1e7).toFixed(2) + ' cr' : v >= 1e5 ? '₹' + (v / 1e5).toFixed(1) + ' L' : rs(v); };
const rsNum = v => { const n = Math.floor(Number(String(v == null ? '' : v).replace(/[^\d.]/g, '')) || 0); return n > 0 ? n : 0; };
const rsMine = it => /^rs/.test(it.kind) && (!it.x.u || !S.sess || it.x.u === S.sess.user.id);
const rsMonth = m => 'January February March April May June July August September October November December'.split(' ')[Number(m.slice(5)) - 1] + ' ' + m.slice(0, 4);
const rsM3 = m => MON[Number(m.slice(5)) - 1];

document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>' + [
  '.rsh{background:#fff;border-radius:18px;padding:16px 16px 14px;margin:0 0 12px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.rsl{font-size:14px;color:var(--mut);display:flex;align-items:center;gap:8px}.rsv{display:block;font-size:34px;font-weight:700;letter-spacing:-.02em;line-height:1.15;margin:4px 0 2px;font-variant-numeric:tabular-nums}.rsv.att{font-size:26px}.rsh .btn{margin-top:12px}',
  '.rst{display:inline-block;border-radius:6px;padding:1px 7px;font-size:12px;font-weight:700;background:var(--ambg);color:var(--amb)}.rst.g{background:var(--grng);color:var(--grn)}.rst.r{background:#fdecec;color:var(--deep)}',
  '.rsd{display:grid;grid-template-columns:48px 1fr 48px;align-items:center;text-align:center;margin:-6px -8px 4px}.rsd button{min-height:48px;display:grid;place-items:center;color:var(--navy)}.rsd button[disabled]{opacity:.25}.rsd .ic{width:20px;height:20px}.rsd b{font-size:15px}.rsp .ic{transform:rotate(180deg)}',
  '.rsr{display:flex;align-items:center;gap:10px;width:100%;min-height:56px;text-align:left;border-bottom:1px solid var(--line);padding:8px 0}.rsr:last-child{border-bottom:0}.rsr .rsm{flex:1;min-width:0}.rsr .rsn{display:block;font-size:15px;font-weight:600}.rsr .rsx{text-align:right;flex:none;font-size:14px;font-weight:700;font-variant-numeric:tabular-nums}.rsr .ic{width:18px;height:18px;color:var(--mut)}.rss{display:block;font-size:13px;font-weight:500;color:var(--mut)}.rss.att,.rsx.att{color:var(--deep)}.rsr:active{background:#f1f0fb}',
  '.rsb{min-height:44px;padding:0 16px;border:1.5px solid var(--navy);border-radius:12px;color:var(--navy);background:#fff;font-weight:700;font-size:14px;flex:none}',
  '.rsi{width:96px;min-height:48px;border:1.5px solid var(--grey);border-radius:12px;text-align:center;font-size:22px;font-weight:700;padding:0 6px;background:#fff;flex:none}.rsi:focus{outline:none;border-color:var(--navy);box-shadow:0 0 0 3px #ecebf8}.rsi.w{width:150px}',
  '.rsf{position:fixed;left:0;right:0;bottom:0;z-index:31;background:#fff;border-top:1px solid var(--line);padding:10px 14px calc(10px + env(safe-area-inset-bottom));box-shadow:0 -4px 14px rgba(18,18,18,.06)}.rsf>div{max-width:532px;margin:0 auto;display:flex;align-items:center;gap:14px}.rsf .rst0{flex:none;min-width:84px;font-size:13px;color:var(--mut);line-height:1.25}.rst0 b{display:block;font-size:20px;color:var(--ink);font-variant-numeric:tabular-nums}.rsf .btn{flex:1;padding:14px 8px;font-size:16px}',
  '.rsg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;padding:2px 0 12px}.rsg label{font-size:13px;font-weight:700;color:var(--navy);text-align:center}.rsg .rsi{display:block;width:100%;margin-top:3px;font-size:18px;padding:0}.rsc{border-bottom:1px solid var(--line)}.rsc:last-child{border-bottom:0}.rsc .rsr{border-bottom:0}.rsc.on .rsr .ic{transform:rotate(90deg)}',
  '.rsw{display:block;width:100%;text-align:left;background:#fff;border-left:4px solid var(--red);border-radius:12px;padding:11px 14px;margin:0 0 12px;font-size:14px;font-weight:600;min-height:48px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.rsw.a{border-left-color:var(--amb)}',
  'button.rsm{padding:0}textarea.in{font:inherit;font-size:16px}.toast{width:max-content}',
  '.rsk{flex:none;width:26px;font-size:15px;font-weight:700;color:var(--mut);font-variant-numeric:tabular-nums}.rsup{color:var(--grn)}.rsdn{color:var(--deep)}.rsq{width:100%;border-radius:12px;border:1px solid var(--line);display:block;margin:10px 0}',
  '.rsbar{height:8px;border-radius:4px;background:#e3e6ee;overflow:hidden;margin-top:5px}.rsbar i{display:block;height:100%;background:var(--navy);border-radius:4px}',
].join('') + '</style>');

/* ---------------------------------------------------------------- figures on the screen = the phone's copy + what is typed and still on its way */
function rsApply(R, it, no) {
  const x = it.x, st = x.store, day = x.day;
  if (it.kind === 'rssale' || it.kind === 'rscount') { const L = it.kind === 'rssale' ? R.sale : R.count, p = x.pcs, r = it.kind === 'rssale' ? [day, st, sum(p), x.val, p] : [day, st, sum(p), p], k = L.findIndex(y => y[0] === day && y[1] === st); if (k >= 0) L[k] = r; else L.push(r); }
  if (it.kind === 'rsreq') { if (no && R.reqs.some(y => y[0] === no)) return;
    x.lines.forEach(l => { const n = sum(l.sz); if (!n) return; R.reqs.push([no || 'New', it.x.d, st, l.cat, n, x.fwd ? 'With Regency' : 'Raised', l.note || '', l.sz, '', '', '']); const e = R.est && R.est[st], c = e && e.c[R.cats.indexOf(l.cat)]; if (c) { c[5] += n; if (c[6] != null) c[6] = Math.max(0, c[6] - n); } }); }
  if (it.kind === 'rsedit') R.reqs.forEach(y => { if (y[0] !== x.no || !/Raised|Checked/.test(y[5])) return; const l = (x.lines || []).find(z => z.cat === y[3]); if (l) { y[7] = l.sz; y[4] = sum(l.sz); y[6] = l.note || ''; } if (x.fwd) y[5] = 'With Regency'; });
  if (it.kind === 'rsbase') { const b = R.base[st] = R.base[st] || {}; x.lines.forEach(l => { b[l.cat] = l.sz; }); }
}
function rsD() {
  const R = JSON.parse(JSON.stringify(S.D.rs)); ['sale', 'count', 'reqs', 'stores'].forEach(k => { R[k] = R[k] || []; }); R.base = R.base || {};
  (S.rsent || []).filter(y => y.t > (S.D.got || 0) - 45000).forEach(y => rsApply(R, y.it, y.no));   // sent while a fresh copy was on its way
  S.ob.filter(it => rsMine(it) && !it.err).forEach(it => rsApply(R, it)); return R;
}
const rsRow = (L, st, day) => L.find(x => x[1] === st && x[0] === day);
const rsLast = (R, st) => R.count.filter(x => x[1] === st).sort((a, b) => a[0] < b[0] ? 1 : -1)[0];
const rsDue = (R, st) => { const c = rsLast(R, st); return !c || c[0] < (R.cycle || ''); };

/* ---------------------------------------------------------------- saves (called from the outbox in app.js) */
async function rsSave(kind, x, label) {
  x.pid = pid('R'); x.u = S.sess.user.id; x.t = Date.now(); x.d = todayIso();
  if (kind !== 'rsreq') for (const o of S.ob.filter(o => o.kind === kind && rsMine(o) && o.x.store === x.store && o.x.day === x.day && o.x.no === x.no && (kind !== 'rsbase' || o.err))) { S.ob = S.ob.filter(y => y !== o); await DB.del('outbox', o.pid); }   // typed again before it went: only the last one goes
  rsDraft(null); await queue(kind, x, label); buzz(20);
}
async function rspSend(it) {   // true = go on with the next item, false = no signal
  if (!S.ob.includes(it) || !rsMine(it) || (it.err && Date.now() - (it.tried || 0) < 120000)) return true;   // another person's: waits for their sign-in
  let r; try { r = await call(RSF[it.kind], it.x); } catch (e) { if (!e.srv) return false; r = { error: e.message }; }
  if (r && r.error) { it.err = r.error; it.tried = Date.now(); if (S.ob.includes(it)) await DB.put('outbox', it.pid, it); rsLook(); return true; }
  await DB.del('outbox', it.pid); S.ob = S.ob.filter(x => x.pid !== it.pid); S.rsent = (S.rsent || []).slice(-20).concat({ it: it, no: r && r.no, t: Date.now() });
  toast(it.label + ' · sent ✓'); clearTimeout(S.rsre); S.rsre = setTimeout(() => refresh(true), 1500); rsLook(); return true;
}
function rsLook() { pill(); if (S.sess && S.tab === 'rs' && !document.querySelector('.modal')) redraw(); }
function rspForget() {   // sign-out: pay, drafts and the stores' copy (mobiles) leave the phone; unsent items wait for the same person
  S.rpay = null; S.rv = null; S.rdr = null; S.rrep = null; S.rsent = null; DB.del('kv', 'rsd').catch(() => {});
  DB.keys('kv').then(ks => ks.filter(k => /^D/.test(k)).forEach(async k => { const d = await DB.get('kv', k); if (d && d.rs) DB.del('kv', k); })).catch(() => {});
}
function rsDraft(d) { S.rdr = d; if (d) { d.u = S.sess.user.id; keep('rsd', JSON.parse(JSON.stringify(d))); } else DB.del('kv', 'rsd').catch(() => {}); }

/* ---------------------------------------------------------------- the tab */
function rsGo(v) { S.rv = v; if (v) fsDone('rs_' + v.k); if (!v || v.k !== 'pay') S.rpay = null; window.scrollTo(0, 0); rsTab(); }
function rsTab() {
  const R0 = S.D && S.D.rs; if (!R0 && !fsOn()) return page('RS stores', '', loading());
  if (R0 && R0.err) return page('RS stores', '', '<div class="rsh"><p class="att" style="margin:0">' + esc(R0.err) + '</p><button type="button" class="btn" data-again>Try again</button></div>');
  if (fsOn()) return fsPage();
  if (S.rdr === undefined || S.rdr === null && !S.rdl) { S.rdl = 1; DB.get('kv', 'rsd').then(d => { if (d && S.sess && d.u === S.sess.user.id && !S.rdr) S.rdr = d; }).catch(() => {}); }
  if (rsm() && !(R0.est && R0.rep) && /^(stock|store|base|rep)$/.test((S.rv || {}).k)) { S.rv = null; toast('Getting the latest figures. Try again in a moment.'); }   // a copy kept from before this version
  const v = S.rv || { k: 'home' }, f = $('rsform'); if (f && f.dataset.k === JSON.stringify(v)) { asOf(); pill(); return; }   // being typed: a refresh never wipes it
  const R = rsD(); ({ home: rsm() || R.who === 'ord' ? rsAll : rsHome, sale: rsType, count: rsType, req: rsAsk, pay: rsPay, days: rsDays, store: rsStore, stock: rsStock, reqs: rsReqs, base: rsAsk, rep: rsRep })[v.k](R, v);
}
function rsPage(title, sub, body, foot, back) {
  page(title, sub, body, foot ? '<div class="rsf"><div>' + foot + '</div></div>' : '', back === undefined ? '' : '<button type="button" class="lnk" id="rbk" aria-label="Back">' + ico('back') + '</button>');
  if (back !== undefined) { $('rbk').onclick = () => rsGo(back); if ($('asof')) $('asof').remove(); }
  if (foot) { const n = document.querySelector('.nav'); if (n) n.remove(); app().firstElementChild.nextElementSibling.style.paddingBottom = '40px'; }   // while typing: only Save at the bottom
  document.querySelectorAll('[data-rv]').forEach(b => b.onclick = () => rsGo(JSON.parse(b.dataset.rv))); wireFold();
  const tb = document.querySelector('.nav [data-tab=rs]'); if (tb) tb.onclick = () => rsGo(null);   // the tab again = back to its first page
}
const rsBtn = (v, name, sub, right, att) => '<button type="button" class="rsr" data-rv="' + esc(JSON.stringify(v)) + '"><span class="rsm"><span class="rsn">' + esc(name) + '</span>' + (sub ? '<span class="rss">' + sub + '</span>' : '') + '</span>' + (right ? '<span class="rsx' + (att ? ' att' : '') + '">' + right + '</span>' : '') + ico('go') + '</button>';
function rsErrs() { const E = S.ob.filter(it => rsMine(it) && it.err); return E.map(it => '<button type="button" class="rsw" data-er="' + esc(it.pid) + '">Not saved: ' + esc(it.label) + '<span class="rss">' + esc(it.err) + '</span></button>').join(''); }
function rsWireErrs() { document.querySelectorAll('[data-er]').forEach(b => b.onclick = async () => { const it = S.ob.find(x => x.pid === b.dataset.er); if (!it) return;
  if (await ask('Not saved', it.err, 'Try again', 'Remove it')) { delete it.err; it.tried = 0; flush(); } else { await DB.del('outbox', it.pid); S.ob = S.ob.filter(x => x !== it); } rsLook(); }); }

/* ---------------------------------------------------------------- store staff: home */
function rsHome(R) {
  const st = R.me.store, t = todayIso(), y = rsAdd(t, -1), a = rsRow(R.sale, st, t), b = rsRow(R.sale, st, y), c = rsLast(R, st), open = R.reqs.filter(x => x[5] !== 'Dispatched'), nos = new Set(open.map(x => x[0]));
  rsPage(st, R.me.name, rsErrs() +
    '<div class="rsh"><span class="rsl">Today, ' + dm(t) + (a ? ' <span class="rst g">Typed</span>' : '') + '</span>' + (a ? '<b class="rsv">' + fmt(a[2]) + ' pcs</b><span class="mut">' + rs(a[3]) + '</span>' : '<b class="rsv">Sale not typed</b>') +
      '<button type="button" class="btn' + (a ? ' ghost' : '') + '" data-rv="' + esc(JSON.stringify({ k: 'sale', st: st, day: t })) + '">' + (a ? 'Change' : 'Type today\'s sale') + '</button></div>' +
    (b ? '' : '<button type="button" class="rsw" data-rv="' + esc(JSON.stringify({ k: 'sale', st: st, day: y })) + '">Yesterday\'s sale is missing<span class="rss">Tap to type ' + dm(y) + '</span></button>') +
    '<div class="sh">' + rsBtn({ k: 'count', st: st, day: t }, 'Stock count', c ? 'Last: ' + dm(c[0]) + ' · ' + fmt(c[2]) + ' pcs' : 'Not counted yet', rsDue(R, st) ? 'Due' : '', 1) + rsBtn({ k: 'req', st: st }, 'Ask for stock', '', nos.size ? nos.size + ' open' : '') + rsBtn({ k: 'days', st: st }, 'My entries', '') + rsBtn({ k: 'pay' }, 'My pay', '') + '</div>');
  rsWireErrs();
}
function rsDays(R, v) {   // what was typed: the last 14 days, counts and requirements
  const st = v.st, t = todayIso(), L = Array.from({ length: 30 }, (_, i) => rsAdd(t, -i)), own = !rsm(), nos = [...new Set(R.reqs.filter(x => x[2] === st).map(x => x[0]))].reverse();
  const one = d => { const x = rsRow(R.sale, st, d), can = rsm() || d >= rsAdd(t, -1), r = x ? fmt(x[2]) + ' pcs<span class="rss">' + rs(x[3]) + '</span>' : 'Not typed';
      return can ? rsBtn({ k: 'sale', st: st, day: d, b: v }, rsDay(d), '', r, !x) : '<div class="rsr"><span class="rsm"><span class="rsn">' + dm(d) + '</span></span><span class="rsx' + (x ? '' : ' att') + '">' + r + '</span></div>'; };
  rsPage(own ? 'My entries' : 'Sale by day', st, '<div class="sh">' + L.slice(0, 7).map(one).join('') + '</div>' + fold('od', 'Older days', '', L.slice(7).map(one).join(''), 0) +
    (own && nos.length ? fold('rq', 'Stock I asked for', nos.length, rsReqRows(R, nos), 0) : ''), '', own ? null : { k: 'store', st: st });
}
function rsReqRows(R, nos, go) {
  return nos.map(n => { const L = R.reqs.filter(x => x[0] === n), x = L[0], q = sum(L.map(y => y[4])), dp = sum(L.map(y => y[8])), s = x[5] === 'With Regency' ? 'With Rahul' : x[5] === 'Raised' ? (rsm() ? 'To check' : 'With Praveen') : x[5];
    const a = '<span class="rsn">' + (R.who === 'store' ? L.map(y => esc(y[3]) + ' ' + y[4]).join(', ') : esc(x[2])) + '</span><span class="rss">' + (R.who === 'store' ? '' : L.map(y => esc(y[3]) + ' ' + y[4]).join(', ') + ' · ') + dm(x[1]) + (n === 'New' ? '' : ' · ' + esc(n)) + (dp && dp < q ? ' · ' + dp + ' sent' : '') + '</span>', b = '<span class="rsx">' + fmt(q) + ' pcs' + (rsm() ? '' : '<span class="rss">' + esc(s) + '</span>') + '</span>';
    return go && n !== 'New' ? '<button type="button" class="rsr" data-rv="' + esc(JSON.stringify({ k: 'req', no: n, st: x[2] })) + '"><span class="rsm">' + a + '</span>' + b + ico('go') + '</button>' : '<div class="rsr"><span class="rsm">' + a + '</span>' + b + '</div>'; }).join('');
}

/* ---------------------------------------------------------------- typing the sale or the count: 7 categories, big number boxes */
function rsType(R, v) {
  const isS = v.k === 'sale', key = v.k + '|' + v.st + '|' + v.day, old = rsRow(isS ? R.sale : R.count, v.st, v.day), t = todayIso(), y = rsAdd(t, -1);
  const d = S.rdr && S.rdr.key === key ? S.rdr : { key: key, p: old ? old[isS ? 4 : 3].map(q => q || '') : Array(7).fill(''), val: old && isS ? old[3] || '' : '' }, back = v.b || (rsm() ? { k: 'store', st: v.st } : null);
  const seg = isS && !v.b ? '<div class="seg" role="group" aria-label="Day">' + [y, t].map(q => '<button type="button" class="sgb" data-dy="' + q + '" aria-pressed="' + (q === v.day) + '"><span class="sgn">' + rsDay(q) + '</span>' + dm(q) + '</button>').join('') + '</div>' : '';
  rsPage(isS ? 'Sale' + (v.b ? ' · ' + dm(v.day) : '') : 'Stock count', v.st, seg + '<div id="rsform" data-k="' + esc(JSON.stringify(v)) + '">' + (isS ? '' : '<p class="sm mut" style="margin:0 2px 10px">Pieces in the shop now, by category.</p>') +
    '<div class="sh">' + R.cats.map((c, i) => '<label class="rsr"><span class="rsm rsn">' + esc(c) + '</span><input class="rsi" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="5" data-i="' + i + '" value="' + esc(d.p[i]) + '" placeholder="0"></label>').join('') + '</div>' +
    (isS ? '<div class="sh"><label class="rsr"><span class="rsm rsn">Sale value ₹</span><input class="rsi w" id="rsval" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="9" value="' + esc(d.val) + '" placeholder="0"></label></div>' : '') + '</div>',
    '<span class="rst0"><b id="rstt"></b>pieces</span><button type="button" class="btn" id="rssv">Save</button>', back);
  const read = () => { d.p = [...document.querySelectorAll('.rsi[data-i]')].map(b => b.value.trim()); if (isS) d.val = $('rsval').value.trim(); $('rstt').textContent = fmt(sum(d.p.map(rsNum))); }; read();
  const B = [...document.querySelectorAll('#rsform .rsi')]; B.forEach((b, i) => { b.oninput = () => { read(); rsDraft(d); }; b.onfocus = () => b.select(); b.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); (B[i + 1] || b).focus(); if (!B[i + 1]) b.blur(); } }; });
  document.querySelectorAll('[data-dy]').forEach(b => b.onclick = () => { if (b.dataset.dy !== v.day) rsGo(Object.assign({}, v, { day: b.dataset.dy })); });
  $('rssv').onclick = async () => {
    read(); const p = d.p.map(rsNum), n = sum(p), val = rsNum(d.val);
    if (isS && !n && !val && !(await ask('No sale?', 'Save ' + dm(v.day) + ' as a day without a sale.', 'Yes, no sale', 'Back'))) return;
    if (!isS && !n) return toast('Type the pieces first.');
    if (isS && n && !val && !(await ask('No sale value', n + ' pieces, but no ₹ value typed.', 'Save anyway', 'Type it'))) return $('rsval').focus();
    if (isS && !n && val && !(await ask('No pieces', rs(val) + ' typed, but no pieces.', 'Save anyway', 'Type them'))) return;
    await rsSave('rs' + v.k, isS ? { store: v.st, day: v.day, pcs: p, val: val } : { store: v.st, day: v.day, pcs: p }, (isS ? 'Sale' : 'Count') + ' · ' + (rsm() ? v.st + ' · ' : '') + dm(v.day)); toast(S.net ? 'Saved on the phone, sending…' : 'Saved on the phone. Goes when the signal is back.'); rsGo(back);
  };
}

/* ---------------------------------------------------------------- pieces by category and size: ask for stock, refill, check a requirement, base stock */
function rsSplit(n, w) {   // n pieces over the sizes in the same shares as w (largest remainders)
  const t = sum(w); if (!t || !n) return Array(10).fill(0); const x = w.map(q => n * (Number(q) || 0) / t), o = x.map(Math.floor); let left = n - sum(o);
  x.map((q, i) => [q - o[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(q => { if (left > 0) { o[q[1]]++; left--; } }); return o;
}
function rsWeights(R, st, cat) { const b = R.base[st] && R.base[st][cat]; if (b && sum(b)) return b; const o = Array(10).fill(0); Object.keys(R.base).forEach(k => (R.base[k][cat] || []).forEach((q, i) => { o[i] += Number(q) || 0; })); return o; }   // the store's own base, else the size mix of all stores' bases
function rsAsk(R, v) {
  const st = v.st, base = v.k === 'base', edit = !!v.no, key = [v.k, st, v.no || ''].join('|'), e = R.est && R.est[st], old = edit ? R.reqs.filter(x => x[0] === v.no) : [], B = R.base[st] || {}, canF = rsm() && !base;
  const zero = () => Array(10).fill(0), had = c => edit ? ((old.find(x => x[3] === c) || [])[7] || zero()).map(Number) : base ? (B[c] || zero()).map(Number) : e && e.c[R.cats.indexOf(c)][6] ? rsSplit(e.c[R.cats.indexOf(c)][6], rsWeights(R, st, c)) : zero();
  const back = edit ? { k: 'reqs' } : rsm() ? { k: 'store', st: st } : null, cats = edit ? R.cats.filter(c => old.some(x => x[3] === c)) : R.cats;
  if (edit && !(old.length && /Raised|Checked/.test(old[0][5]))) { S.rv = { k: 'reqs' }; return rsReqs(R); }
  const d = S.rdr && S.rdr.key === key ? S.rdr : { key: key, z: cats.map(had), n: cats.map(c => (old.find(x => x[3] === c) || [])[6] || '') }; let on = -1;
  const sub = (c, i) => { const q = e && e.c[R.cats.indexOf(c)]; if (base) return 'Now ' + sum(B[c]) + (q && q[7] != null ? ' · sold in 4 weeks ' + q[7] : ''); if (edit || !q || q[4] == null) return ''; return 'Base ' + q[0] + ' · about ' + Math.max(0, q[4]) + ' in the shop' + (q[5] ? ' · ' + q[5] + ' on the way' : ''); };
  const title = base ? 'Base stock' : edit ? 'Check and send' : rsm() ? 'Refill' : 'Ask for stock', sg = base && e && e.c.some((q, i) => q[7] != null && q[7] !== sum(B[R.cats[i]])), started = !edit && !base && d.z.some(z => sum(z));
  rsPage(title, st, '<div id="rsform" data-k="' + esc(JSON.stringify(v)) + '">' +
    (base ? '<p class="sm mut" style="margin:0 2px 10px">' + (e && e.sd >= 14 ? 'Suggested: what the shop sold in the last 4 weeks' + (e.sd < 28 ? ' (' + e.sd + ' days typed)' : '') + '. Nothing changes until you save.' : 'A suggestion comes after 14 days of sale (' + (e ? e.sd : 0) + ' so far).') + '</p>' + (sg ? '<button type="button" class="btn ghost" id="rsug" style="margin-bottom:12px">Use the suggestion</button>' : '') :
      '<p class="sm mut" style="margin:0 2px 10px">' + (edit ? 'Asked by ' + esc(old[0][9] || st) + ', ' + dm(old[0][1]) + '. Tap a category to change it.' : started ? 'Filled in to bring the shop back to its base. Tap to change.' : e && !e.on ? 'Tap a category and type the pieces. After the first count this fills itself in.' : 'Tap a category and type the pieces.') + '</p>') +
    '<div class="sh" id="rsl"></div></div>', '<span class="rst0"><b id="rstt"></b>pieces</span><button type="button" class="btn" id="rssv">' + (base ? 'Save base' : canF ? 'Send to Rahul' : 'Send') + '</button>', back);
  const tot = () => { $('rstt').textContent = fmt(sum(d.z.map(z => sum(z)))); cats.forEach((c, i) => { const q = $('rsq' + i); if (q) q.textContent = sum(d.z[i]) || '–'; }); };
  const draw = () => {
    $('rsl').innerHTML = cats.map((c, i) => '<div class="rsc' + (on === i ? ' on' : '') + '"><button type="button" class="rsr" data-c="' + i + '" aria-expanded="' + (on === i) + '"><span class="rsm"><span class="rsn">' + esc(c) + '</span>' + (sub(c, i) ? '<span class="rss">' + sub(c, i) + '</span>' : '') + '</span><span class="rsx" id="rsq' + i + '" style="font-size:20px"></span>' + ico('go') + '</button>' +
      (on === i ? '<div class="rsg">' + d.z[i].map((q, j) => '<label>' + esc(rsz(c, j)) + '<input class="rsi" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="4" data-j="' + j + '" value="' + (q || '') + '" placeholder="0"></label>').join('') + '</div>' + (base ? '' : '<input class="in" id="rsnt" maxlength="120" placeholder="Note (optional)" aria-label="Note" value="' + esc(d.n[i]) + '" style="margin-bottom:12px">') : '') + '</div>').join('');
    app().querySelectorAll('[data-c]').forEach(b => b.onclick = () => { on = on === +b.dataset.c ? -1 : +b.dataset.c; draw(); });
    document.querySelectorAll('[data-j]').forEach(b => { b.oninput = () => { d.z[on][+b.dataset.j] = rsNum(b.value); tot(); rsDraft(d); }; b.onfocus = () => b.select(); });
    const nt = $('rsnt'); if (nt) nt.oninput = () => { d.n[on] = nt.value; rsDraft(d); }; tot();
  }; draw();
  if ($('rsug')) $('rsug').onclick = () => { cats.forEach((c, i) => { const q = e.c[i][7]; if (q == null) return; const w = rsWeights(R, st, c); if (sum(w) || !q) d.z[i] = rsSplit(q, w); }); rsDraft(d); draw(); toast('Suggestion filled in. Check, then save.'); };
  $('rssv').onclick = async () => {
    const L = cats.map((c, i) => ({ cat: c, sz: d.z[i].map(rsNum), note: String(d.n[i] || '').trim() })), n = sum(L.map(l => sum(l.sz)));
    if (base) { const C = L.filter(l => l.sz.join() !== (B[l.cat] || zero()).map(Number).join()); if (!C.length) return toast('Nothing was changed.');
      await rsSave('rsbase', { store: st, lines: C.map(l => ({ cat: l.cat, sz: l.sz })) }, 'Base · ' + st); toast(S.net ? 'Saved on the phone, sending…' : 'Saved on the phone. Goes when the signal is back.'); return rsGo(back); }
    if (!n) return toast('Type the pieces first.');
    if (!(await ask(canF ? 'Send ' + n + ' pieces to Rahul?' : 'Send ' + n + ' pieces?', (rsm() ? st + ': ' : '') + L.filter(l => sum(l.sz)).map(l => l.cat + ' ' + sum(l.sz)).join(', ') + (canF ? '' : '. Praveen checks it first.'), 'Send', 'Back'))) return;
    if (edit) await rsSave('rsedit', { no: v.no, store: st, lines: L, fwd: 1 }, 'To Rahul · ' + st);
    else await rsSave('rsreq', { store: st, lines: L.filter(l => sum(l.sz)), fwd: canF ? 1 : 0 }, (canF ? 'Refill · ' + st : 'Asked for ' + n + ' pcs'));
    toast(S.net ? 'Saved on the phone, sending…' : 'Saved on the phone. Goes when the signal is back.'); rsGo(back);
  };
}

/* ---------------------------------------------------------------- own pay: asked fresh each time, in memory only while this page is open */
async function rsPay() {
  const draw = body => rsPage('My pay', '', body, '', null);
  if (!S.rpay) { draw('<div class="skel b"></div><div class="skel" style="width:60%"></div>'); let L; try { L = await call('api_rsPay'); } catch (e) { L = e.srv ? e.message : 'My pay needs the internet. Try again when the signal is back.'; }
    if (!S.sess || S.tab !== 'rs' || (S.rv || {}).k !== 'pay') return; if (typeof L === 'string') return draw('<div class="rsh"><p class="sm mut" style="margin:0">' + esc(L) + '</p></div>'); S.rpay = L.slice().sort((a, b) => a.month < b.month ? 1 : -1); }
  const L = S.rpay, mn = m => /^\d{4}-\d\d/.test(m) ? rsMonth(m.slice(0, 7)) : m, x = L[0], line = (a, b) => b === '' || b == null ? '' : '<div class="rsr"><span class="rsm rsn">' + a + '</span><span class="rsx">' + b + '</span></div>', am = q => q === '' || q == null ? '' : rs(q);
  const part = r => line('Salary', am(r.sal)) + line('Advance taken off', Number(r.adv) ? '– ' + rs(r.adv) : '') + line('Salary paid', am(r.paid)) + line('Incentive', am(r.inc)) + line('Incentive paid', am(r.incPaid)) + (r.note ? '<p class="sm mut" style="margin:10px 0">' + esc(r.note) + '</p>' : '');
  if (!x) return draw('<div class="rsh"><p class="mut" style="margin:0">No pay slip for you in the app yet. Ask Praveen.</p></div>');
  draw('<div class="rsh"><span class="rsl">' + esc(mn(x.month)) + '</span><b class="rsv">' + rs((Number(x.paid) || 0) + (Number(x.incPaid) || 0)) + '</b><span class="mut">paid, salary and incentive</span></div><div class="sh">' + part(x) + '</div>' + L.slice(1, 13).map((r, i) => fold('py' + i, mn(r.month), rs((Number(r.paid) || 0) + (Number(r.incPaid) || 0)), part(r), 0)).join(''));
}

/* ---------------------------------------------------------------- Praveen, Niraj, owner (and Rahul, Rama: read only): every store for the day */
function rsAll(R) {
  const t = todayIso(), day = S.rday && S.rday <= t ? S.rday : t, N = R.stores, has = N.filter(s => rsRow(R.sale, s[0], day)), no = N.filter(s => !rsRow(R.sale, s[0], day)), m = rsm();
  const T = has.map(s => rsRow(R.sale, s[0], day)), chk = [...new Set(R.reqs.filter(x => /Raised|Checked/.test(x[5])).map(x => x[0]))], wr = [...new Set(R.reqs.filter(x => x[5] === 'With Regency').map(x => x[0]))], due = N.filter(s => rsDue(R, s[0])), need = m ? N.map(s => R.est && R.est[s[0]] ? sum(R.est[s[0]].c.map(q => q[6])) : 0) : [];
  const row = s => { const x = rsRow(R.sale, s[0], day), a = '<span class="rsn">' + esc(s[0]) + '</span><span class="rss">' + esc(s[1] || 'No one there yet') + '</span>';
    return '<div class="rsr">' + (m ? '<button type="button" class="rsm" style="text-align:left;min-height:44px" data-rv="' + esc(JSON.stringify({ k: 'store', st: s[0] })) + '">' + a + '</button>' : '<span class="rsm">' + a + '</span>') + (x ? '<span class="rsx">' + fmt(x[2]) + ' pcs<span class="rss">' + rs(x[3]) + '</span></span>' : m ? '<button type="button" class="rsb" data-wa="' + esc(s[0]) + '">Remind</button>' : '') + '</div>'; };
  rsPage('RS stores', '', rsErrs() +
    '<div class="rsh"><div class="rsd"><button type="button" class="rsp" id="rdp" aria-label="Day before"' + (day <= rsAdd(t, -39) ? ' disabled' : '') + '>' + ico('go') + '</button><b>' + (day === t ? 'Today, ' : day === rsAdd(t, -1) ? 'Yesterday, ' : '') + dm(day) + '</b><button type="button" id="rdn" aria-label="Day after"' + (day >= t ? ' disabled' : '') + '>' + ico('go') + '</button></div>' +
      '<b class="rsv">' + has.length + ' of ' + N.length + ' updated</b><span class="mut">' + (T.length ? fmt(sum(T.map(x => x[2]))) + ' pcs · ' + rs(sum(T.map(x => x[3]))) : 'No store has typed its sale yet') + '</span></div>' +
    (m && chk.length ? '<button type="button" class="rsw a" data-rv=\'{"k":"reqs"}\'>' + chk.length + (chk.length === 1 ? ' requirement' : ' requirements') + ' to check</button>' : '') +
    (!m ? fold('nt', 'Not typed yet', no.length, no.map(row).join(''), 0) : no.length ? '<div class="sh"><p class="lh">Not typed yet</p>' + (no.length > 5 && !S.rall ? no.slice(0, 4) : no).map(row).join('') + (no.length > 5 && !S.rall ? '<button type="button" class="more" id="rall">' + (no.length - 4) + ' more ›</button>' : '') + '</div>' : '') +
    (has.length ? fold('rt', 'Updated', has.length + (has.length === 1 ? ' store' : ' stores'), has.map(row).join(''), 0) : '') +
    ((R.open || []).length ? fold('op', 'No person yet', R.open.length + (R.open.length === 1 ? ' store' : ' stores'), '<p class="sm mut">' + R.open.map(esc).join(', ') + '</p>', 0) : '') +
    '<div class="sh">' + (m ? rsBtn({ k: 'stock' }, 'Stock and refill', '', due.length ? due.length + ' to count' : sum(need) ? fmt(sum(need)) + ' pcs' : '') : '') + rsBtn({ k: 'reqs' }, 'Requirements', '', wr.length ? wr.length + ' with Rahul' : '') + (m ? rsBtn({ k: 'rep' }, 'Sale report', '', rsM3(t.slice(0, 7))) : '') + '</div>');
  $('rdp').onclick = () => { S.rday = rsAdd(day, -1); S.rall = 0; rsTab(); }; $('rdn').onclick = () => { S.rday = rsAdd(day, 1); S.rall = 0; rsTab(); }; if ($('rall')) $('rall').onclick = () => { S.rall = 1; rsTab(); };
  document.querySelectorAll('[data-wa]').forEach(b => b.onclick = () => rsRemind(R, b.dataset.wa, day)); rsWireErrs();
}
function rsRemind(R, st, day) {   // the message first, then WhatsApp opens with it; nothing goes by itself
  const s = R.stores.find(x => x[0] === st) || [st, '', ''], mob = String(s[2] || '').replace(/\D/g, ''), to = mob.length === 10 ? '91' + mob : mob, who = String(s[1] || '').split(',')[0].split(' ')[0];
  modal('<h2>Remind ' + esc(st) + '</h2><p class="sm mut" style="margin:6px 0 10px">' + (to ? 'To ' + esc(s[1] || st) : '<span class="att">No mobile saved: pick the chat in WhatsApp.</span>') + '</p><textarea class="in" id="rwt" rows="5" aria-label="Message">' + esc('Namaste' + (who ? ' ' + who + ' garu' : '') + ',\n' + st + ': the sale of ' + dm(day) + ' is not in the app yet. Please type the pieces and the value.\n- ' + String(S.sess.user.name || '').split(' ')[0]) + '</textarea>' +
    '<div class="acts"><button type="button" class="btn ghost" data-n>Close</button><button type="button" class="btn" data-y>WhatsApp</button></div>', (m, close) => { m.querySelector('[data-n]').onclick = close; m.querySelector('[data-y]').onclick = () => { window.open('https://wa.me/' + to + '?text=' + encodeURIComponent(m.querySelector('#rwt').value), '_blank'); close(); }; });
}
function rsReqs(R) {
  const by = f => [...new Set(R.reqs.filter(f).map(x => x[0]))].reverse(), a = by(x => /Raised|Checked/.test(x[5])), b = by(x => x[5] === 'With Regency'), c = by(x => x[5] === 'Dispatched'), m = rsm();
  rsPage('Requirements', '', (m || a.length ? '<div class="sh"><p class="lh">' + (m ? 'To check' : 'With Praveen') + '</p>' + (a.length ? rsReqRows(R, a, m) : '<p class="mut" style="margin:10px 0 14px">Nothing waiting.</p>') + '</div>' : '') +
    (m ? fold('rwr', 'With Rahul', b.length || 'none', b.length ? rsReqRows(R, b) : '', 0) : '<div class="sh"><p class="lh">With Regency</p>' + (b.length ? rsReqRows(R, b) : '<p class="mut" style="margin:10px 0 14px">Nothing waiting.</p>') + '</div>') + (c.length ? fold('rds', 'Dispatched', c.length, rsReqRows(R, c), 0) : ''), '', null);
}
const rsNow = e => e && e.on ? sum(e.c.map(q => Math.max(0, q[4]))) : null, rsNeed = e => e ? sum(e.c.map(q => q[6])) : 0;
function rsStock(R) {
  const L = R.stores.map(s => [s[0], R.est[s[0]]]).sort((a, b) => rsNeed(b[1]) - rsNeed(a[1]) || (rsDue(R, b[0]) - rsDue(R, a[0]))), n = sum(L.map(x => rsNeed(x[1])));
  rsPage('Stock and refill', '', '<div class="rsh"><span class="rsl">To refill, all stores <span class="rst">Estimate</span></span><b class="rsv">' + fmt(n) + ' pcs</b><span class="mut">base less what should be in the shops</span></div><div class="sh">' +
    L.map(x => { const e = x[1], c = rsLast(R, x[0]), nb = !Object.keys(R.base[x[0]] || {}).length; return rsBtn({ k: 'store', st: x[0], b: 'stock' }, x[0], e.on ? 'about ' + fmt(rsNow(e)) + ' pcs' + (rsDue(R, x[0]) ? ' · <span class="att">count due</span>' : '') : '<span class="att">Not counted yet</span>', !e.on ? '' : nb ? 'No base' : rsNeed(e) ? 'Refill ' + fmt(rsNeed(e)) : 'Enough'); }).join('') + '</div>', '', null);
}
function rsStore(R, v) {
  const st = v.st, s = R.stores.find(x => x[0] === st) || [st, '', ''], e = R.est[st], n = rsNeed(e), now = rsNow(e), t = todayIso(), a = rsRow(R.sale, st, t), nb = !Object.keys(R.base[st] || {}).length, S3 = i => e ? sum(e.c.map(q => q[i])) : 0;
  const th = '<table class="t"><thead><tr><th>Category</th><th class="n">Base</th><th class="n">In shop</th><th class="n">Coming</th><th class="n">Refill</th></tr></thead><tbody>' + R.cats.map((c, i) => { const q = e.c[i]; return '<tr><td>' + esc(c) + '</td><td class="n">' + (q[0] || '–') + '</td><td class="n">' + (q[4] == null ? '–' : Math.max(0, q[4])) + '</td><td class="n">' + (q[5] || '–') + '</td><td class="n"><b>' + (q[6] || '–') + '</b></td></tr>'; }).join('') + '</tbody></table>';
  rsPage(st, s[1], (now == null ? '<div class="rsh"><span class="rsl">Stock in the shop</span><b class="rsv att">Not counted yet</b><span class="mut">The estimate and the refill start after the first count.</span><button type="button" class="btn" data-rv="' + esc(JSON.stringify({ k: 'count', st: st, day: t })) + '">Type a count</button></div>' :
      '<div class="rsh"><span class="rsl">In the shop now <span class="rst">Estimate</span></span><b class="rsv">about ' + fmt(now) + ' pcs</b><span class="mut">' + fmt(S3(1)) + ' counted ' + dm(e.on) + (S3(2) ? ', ' + fmt(S3(2)) + ' sent' : '') + ', ' + fmt(S3(3)) + ' sold since</span>' + (e.gap ? '<span class="rss att" style="margin-top:4px">' + e.gap + (e.gap === 1 ? ' day' : ' days') + ' of sale not typed since, so it may be less.</span>' : '') +
      (nb ? '<button type="button" class="btn" data-rv="' + esc(JSON.stringify({ k: 'base', st: st })) + '">Set the base stock</button>' : n ? '<button type="button" class="btn" data-rv="' + esc(JSON.stringify({ k: 'req', st: st })) + '">Refill ' + fmt(n) + ' pcs</button>' : '') + '</div>') +
    (e && e.on ? fold('ct', 'By category', '', '<div style="padding:10px 0">' + th + '</div>', 0) : '') + '<div class="sh">' + rsBtn({ k: 'days', st: st }, 'Sale by day', '', a ? fmt(a[2]) + ' pcs today' : 'Today missing', !a) + rsBtn({ k: 'base', st: st }, 'Base stock', '', S3(0) ? fmt(S3(0)) + ' pcs' : 'Not set') +
    (now == null ? '' : rsBtn({ k: 'count', st: st, day: t }, 'Type a count', '', rsDue(R, st) ? 'Due' : '', 1)) + (n && now != null ? '' : rsBtn({ k: 'req', st: st }, 'Send stock', '')) + '</div>', '', v.b || S.rfrom === 'stock' ? { k: 'stock' } : null);
  S.rfrom = v.b || S.rfrom;
}

/* ---------------------------------------------------------------- sale report: this month v last month, stores ranked, best and slow categories */
const rsPct = (a, b) => b ? Math.round(100 * (a - b) / b) : null;
const rsSg = p => (p > 0 ? '+' : p < 0 ? '−' : '') + Math.abs(p) + '%';
const rsChg = (a, b) => { const p = rsPct(a, b); return p == null ? '' : '<span class="' + (p > 0 ? 'rsup' : p < 0 ? 'rsdn' : '') + '">' + rsSg(p) + '</span>'; };
function rsCats(o) { return o.cats.map((c, i) => [c, o.now.c[i], o.prev.c[i]]).sort((a, b) => b[1] - a[1]); }
const rsSpan = o => o.to ? '1–' + o.to + ' ' + rsM3(o.m) : rsMonth(o.m), rsPrev = o => o.to ? '1–' + o.to + ' ' + rsM3(o.pm) : rsM3(o.pm);
async function rsRep(R, v) {
  const cur = R.rep, m = v.m || cur.m; S.rrep = S.rrep || {}; let o = m === cur.m ? cur : S.rrep[m]; const i = cur.months.indexOf(m);
  const top = b => '<div class="rsh"><div class="rsd"><button type="button" class="rsp" data-mo="1" aria-label="Month before"' + (i >= cur.months.length - 1 ? ' disabled' : '') + '>' + ico('go') + '</button><b>' + rsMonth(m) + '</b><button type="button" data-mo="-1" aria-label="Month after"' + (i <= 0 ? ' disabled' : '') + '>' + ico('go') + '</button></div>' + b + '</div>';
  const wire = () => document.querySelectorAll('[data-mo]').forEach(b => b.onclick = () => rsGo({ k: 'rep', m: cur.months[i + Number(b.dataset.mo)] }));
  if (!o) { rsPage('Sale report', '', top('<div class="skel b"></div>'), '', null); wire(); try { o = S.rrep[m] = await call('api_rspRep', m); } catch (e) { o = null; if ((S.rv || {}).m === m && S.tab === 'rs') { rsPage('Sale report', '', top('<p class="sm mut">' + (e.srv ? esc(e.message) : 'Older months need the internet.') + '</p>'), '', null); wire(); } return; } if ((S.rv || {}).m !== m || S.tab !== 'rs' || !S.sess) return; }
  const C = rsCats(o), live = o.rows.filter(r => r[2] || r[5]), days = r => r[4] + (r[4] === 1 ? ' day' : ' days') + ' typed', mx = Math.max(1, C[0][1]);
  rsPage('Sale report', '', top('<b class="rsv">' + rsL(o.now.val) + '</b><span class="mut">' + fmt(o.now.pcs) + ' pcs' + (o.prev.val ? ' · ' + rsChg(o.now.val, o.prev.val) + ' on ' + rsPrev(o) : '') + '</span>' + (o.ly ? '<span class="rss">Same days last year ' + rsL(o.ly.val) + ' ' + rsChg(o.now.val, o.ly.val) + '</span>' : '') + (o.now.pcs ? '<button type="button" class="btn" id="rshr">Send picture</button>' : '')) +
    (o.now.pcs ? '<div class="sh"><p class="lh">Stores by sale</p>' + live.map((r, k) => '<div class="rsr"><span class="rsk">' + (k + 1) + '</span><span class="rsm"><span class="rsn">' + esc(r[0]) + '</span><span class="rss">' + fmt(r[2]) + ' pcs · ' + days(r) + '</span></span><span class="rsx">' + rsL(r[3]) + '<span class="rss">' + (rsChg(r[3], r[6]) || '–') + '</span></span></div>').join('') + '</div>' +
      fold('rc', 'Categories', 'best: ' + C[0][0].toLowerCase(), C.map(c => '<div class="rsr"><span class="rsm"><span class="rsn">' + esc(c[0]) + '</span><span class="rsbar" style="display:block"><i style="width:' + Math.round(100 * c[1] / mx) + '%"></i></span></span><span class="rsx">' + fmt(c[1]) + ' pcs<span class="rss">' + (rsChg(c[1], c[2]) || '–') + '</span></span></div>').join(''), 0) : '<p class="mut">No sale typed in ' + rsMonth(m) + '.</p>'), '', null);
  wire(); if ($('rshr')) $('rshr').onclick = () => rsShare(o);
}
async function rsShare(o) {   // the picture first, then the phone's own share sheet
  await Promise.all(['600 60px Newsreader', '700 32px Montserrat', '500 26px Montserrat'].map(f => document.fonts.load(f).catch(() => {}))); let logo = null; try { logo = await catImg('icons/pan-america.png'); } catch (e) { /* without the logo */ }
  const c = rsPic(o, logo), b = await new Promise(z => c.toBlob(z, 'image/png')), f = new File([b], 'RS stores sale ' + rsSpan(o).replace('–', '-') + '.png', { type: 'image/png' }), u = URL.createObjectURL(b);
  modal('<h2>Check, then send</h2><img class="rsq" src="' + u + '" alt="Sale report picture"><div class="acts" style="position:sticky;bottom:-16px;background:#fff;padding:8px 0;margin:0"><button type="button" class="btn ghost" data-n>Close</button><button type="button" class="btn" data-y>Send picture</button></div>', (m, close) => { const end = () => { close(); URL.revokeObjectURL(u); }; m.querySelector('[data-n]').onclick = end; m.querySelector('[data-y]').onclick = async () => { if (await catSend([f], 'RS stores sale · ' + rsSpan(o))) end(); }; });
}
function rsPic(o, logo) {
  const W = 1080, L = o.rows.filter(r => r[2] || r[5]), C = rsCats(o), H = 470 + L.length * 82 + 110 + C.length * 66 + 70, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const F = (w, s, f) => { x.font = w + ' ' + s + 'px ' + (f || 'Montserrat') + ', sans-serif'; }, T = (s, a, b, col, al) => { x.fillStyle = col || '#121212'; x.textAlign = al || 'left'; x.fillText(s, a, b); }, G = '#454a5a', pc = (a, b, X, y) => { const p = rsPct(a, b); T(p == null ? '–' : rsSg(p), X, y, p == null ? G : p > 0 ? '#13795b' : p < 0 ? '#A80202' : G, 'right'); };
  const line = (y, col, h) => { x.fillStyle = col || '#dfe2ea'; x.fillRect(56, y, W - 112, h || 2); };
  x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); if (logo) { const h = 58, w = h * logo.width / logo.height; x.drawImage(logo, W - 56 - w, 48, w, h); }
  F(600, 54, 'Newsreader'); T('RS stores sale', 56, 96); F(500, 28); T(rsSpan(o) + (o.to ? ' ' + o.m.slice(0, 4) : ''), 56, 142, G);
  F(700, 84); T(rsL(o.now.val), 56, 258, '#393185'); F(500, 30); const p = rsPct(o.now.val, o.prev.val); T(fmt(o.now.pcs) + ' pcs' + (p == null ? '' : '   ' + rsSg(p) + ' on ' + rsPrev(o)), 56, 310, G); if (o.ly) T('Same days last year ' + rsL(o.ly.val), 56, 350, G);
  let y = 392; F(600, 24); x.fillStyle = '#f2f4f8'; x.fillRect(56, y, W - 112, 52); T('Store', 118, y + 35); T('Pieces', 660, y + 35, '', 'right'); T('Sale', 850, y + 35, '', 'right'); T('v ' + rsM3(o.pm), W - 72, y + 35, '', 'right'); line(y + 52, '#393185', 3); y += 55;
  L.forEach((r, i) => { F(700, 28); T(String(i + 1), 72, y + 51, G); F(600, 30); T(r[0], 118, y + 42); F(500, 20); T(r[4] + (r[4] === 1 ? ' day typed' : ' days typed'), 118, y + 68, G); F(500, 30); T(fmt(r[2]), 660, y + 51, '', 'right'); F(700, 30); T(rsL(r[3]), 850, y + 51, '', 'right'); F(600, 28); pc(r[3], r[6], W - 72, y + 51); y += 82; line(y - 1); });
  y += 62; F(600, 36, 'Newsreader'); T('Best and slow categories', 56, y); y += 24; const mx = Math.max(1, C[0][1]);
  C.forEach(q => { F(600, 26); T(q[0], 56, y + 42); x.fillStyle = '#e9ebf2'; x.fillRect(340, y + 22, 420, 22); x.fillStyle = '#393185'; x.fillRect(340, y + 22, Math.round(420 * q[1] / mx), 22); F(700, 26); T(fmt(q[1]), 880, y + 42, '', 'right'); F(600, 26); pc(q[1], q[2], W - 72, y + 42); y += 66; });
  F(500, 20); T('Regency · from the sale typed by the stores', 56, H - 26, G); return c;
}
