/* Travel claim on the phone (29 Dec): the same claim as in the Regency app (server Trv.js: api_trvMe, api_trvSave, api_trvPic), same fields and checks:
   food, auto, tickets, lodge, other, a note, places from the day's visits, a photo of ticket and lodge bills. One claim per day; Mahesh approves it
   in Finance > Travel claims. It goes through the outbox like an order: kept on the phone without signal, sent by itself, one id = never twice.
   Less busy: his balance, one button for today, what is still to type; the rest folded.
   Loaded before app.js; uses its helpers when called. */
'use strict';
document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>' + [
  '.tvl{width:100%;text-align:left;display:flex;align-items:center;gap:8px;min-height:54px;padding:0 14px}.tvl h3{flex:1;min-width:0}.tvl .ic{color:var(--mut);width:18px;height:18px}.tvl .fv{font-size:14px;font-weight:700}',
  '.tva{display:grid;grid-template-columns:minmax(64px,auto) 1fr;gap:6px 10px;align-items:center;border-top:1px solid var(--line);padding:7px 0}.tva label{font-weight:700;font-size:15px}.tvi{display:flex;gap:6px}.tvi .in{flex:1;min-width:0;padding:9px 12px;font-size:18px;font-weight:700}.tvq{flex:none;min-width:58px;min-height:44px;border-radius:12px;background:var(--band);color:var(--navy);font-weight:700}',
  '.tvp{grid-column:2;display:flex;flex-wrap:wrap;gap:8px;align-items:center}.tvp[hidden],.tvw[hidden]{display:none}.tvb{min-height:44px;border:1.5px dashed var(--navy);border-radius:12px;color:var(--navy);font-weight:600;font-size:14px;padding:6px 12px;display:inline-flex;align-items:center;gap:6px;cursor:pointer;background:#fff}.tvt{display:inline-flex;align-items:center;border:1px solid var(--line);border-radius:12px;overflow:hidden}.tvt img{width:44px;height:44px;object-fit:cover;display:block}.tvt .tvn{min-height:44px;padding:0 0 0 12px;font-weight:600;font-size:14px;display:inline-flex;align-items:center}.tvw{grid-column:2;margin:0;font-size:12px;font-weight:600;color:var(--amb)}',
  '.tvc{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 10px}.tvc .tvt{border-radius:999px}.tvh{display:flex;align-items:center;justify-content:space-between;gap:8px}.tvs{min-width:0}.tvbg{width:100%;border-radius:12px;display:block;margin:8px 0}'
].join('') + '</style>');
const TV_K = [['f', 'Food'], ['a', 'Auto'], ['tk', 'Tickets'], ['l', 'Lodge'], ['o', 'Other']];
const TV_IC = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16"/></svg>';
const tvOn = () => !!(S.D && S.D.trv);                         // the server says who types travel claims (an executive's own login)
const tvD = () => S.trv && S.sess && S.trv.uid === S.sess.user.id ? S.trv : null;
const tvNum = v => Number(String(v == null ? '' : v).replace(/[,\s]/g, '')) || 0;
const tvTot = x => TV_K.reduce((a, k) => a + tvNum(x[k[0]]), 0);
const tvBack = n => { const d = new Date(todayIso() + 'T12:00:00'); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const tvDay = d => d === todayIso() ? 'Today' : 'Sun Mon Tue Wed Thu Fri Sat'.split(' ')[new Date(d + 'T12:00:00').getDay()] + ' ' + dm(d);
const tvW = () => waiting('trv').filter(x => x.uid === S.sess.user.id);
const tvQ = d => tvW().filter(x => x.x.d === d).pop();   // that day's claim still on this phone
async function trvLoad() { S.trv = await DB.get('kv', 'trv').catch(() => null) || null; }
function trvOut() { S.trv = S.tvD = S.tvM = null; DB.del('kv', 'trv').catch(() => {}); }
async function trvFetch() {
  if (!tvOn() || !S.sess) return; const u = S.sess.user.id;
  try { const d = await call('api_trvMe', ''); if (!d || d.error || !S.sess || S.sess.user.id !== u) return; d.uid = u; S.trv = d; keep('trv', d); if (S.cur && S.cur.k === 'trv' && !document.querySelector('.modal')) trvPage(); } catch (e) { /* the copy on the phone stays */ }
}
/* what still waits for him: days he visited shops and typed nothing, and claims sent back; one already typed on this phone is not asked again */
function tvTodo() {
  const D = tvD(), t = S.D.trv, back = D ? Object.values(D.win).filter(x => x.st === 'Sent back' && !tvQ(x.d)).map(x => x.d) : [], miss = (D ? D.days.filter(x => x[1]).map(x => x[0]) : t.miss || []).filter(d => !tvQ(d) && d < todayIso());
  return { back: back.sort().reverse(), miss: miss.sort().reverse(), n: (D ? back.length : t.back || 0) + miss.length };
}
function trvLine() {   // one line on Today
  if (!tvOn()) return ''; const o = tvTodo(), b = tvD() ? o.back.length : S.D.trv.back;
  return '<button type="button" class="fold tvl" id="tvgo"><h3>Travel claim</h3>' + (b ? '<span class="fv att">' + b + ' sent back</span>' : o.miss.length ? '<span class="fv att">' + o.miss.length + (o.miss.length === 1 ? ' day' : ' days') + ' to type</span>' : tvQ(todayIso()) || (tvD() && tvD().win[todayIso()]) ? '<span class="fv ok">Today typed</span>' : '') + ico('go') + '</button>';
}
function trvWire() { if ($('tvgo')) $('tvgo').onclick = () => { window.scrollTo(0, 0); trvPage(); }; }

/* ---------------------------------------------------------------- his page */
const tvSt = x => x.none ? ['', 'No expense'] : x.st === 'Approved' ? ['grn', 'Approved'] : x.st === 'Sent back' ? ['red', 'Sent back'] : ['core', 'With Mahesh'];
function tvRow(d, x) {   // a day: the claim on this phone first, else the one Mahesh has, else still to type
  const q = tvQ(d), s = q ? (q.err ? ['red', 'Not taken'] : ['amb', 'On this phone']) : x ? tvSt(x) : ['red', 'Not typed'], c = q ? q.x : x, sum1 = c ? TV_K.filter(k => tvNum(c[k[0]]) > 0).map(k => k[1] + ' ' + fmt(tvNum(c[k[0]]))).join(' · ') : '';
  const pl = q ? q.x.places.join(', ') : x ? x.pl : ((tvD().visits || {})[d] || []).join(', '), why = q && q.err ? q.err : x && x.st === 'Sent back' && !q ? x.back : '';
  return '<button type="button" class="row" data-td="' + d + '"><div class="m"><b>' + tvDay(d) + '</b><span class="xs mut">' + esc(pl) + (pl && sum1 ? ' · ' : '') + sum1 + '</span>' + (why ? '<span class="xs att" style="display:block">' + esc(why) + '</span>' : '') + '</div><div class="r">' + (c && tvTot(c) ? '<b>' + rs(tvTot(c)) + '</b>' : '') + (s[1] ? '<span class="tag ' + s[0] + '">' + s[1] + '</span>' : '') + '</div></button>';
}
function trvPage() {
  S.cur = { k: 'trv' }; const D = tvD(), back = '<button type="button" class="lnk" id="yb0" aria-label="Back">' + ico('back') + '</button>', out = () => go(S.tab || tabs()[0]);
  if (!D) { page('Travel claim', '', S.net ? '<div class="skel b"></div><div class="skel b"></div><p class="sm mut">Bringing your travel claims onto this phone…</p>' : '<div class="sh"><p class="sm mut">Your travel claims come the first time the phone is online.</p></div>', '', back); $('yb0').onclick = out; if (S.net && !S.tvB) { S.tvB = true; trvFetch().finally(() => { S.tvB = false; }); } return; }
  const t = todayIso(), o = tvTodo(), M = S.tvM && S.tvM.uid === D.uid ? S.tvM : D, x = D.win[t], q = tvQ(t), lock = x && x.st === 'Approved' && !x.none, w = sum(tvW().map(y => tvTot(y.x)));
  const seen = new Set(o.back.concat(o.miss, [t])), last = [...new Set([0, 1, 2, 3, 4, 5, 6].map(tvBack).concat(tvW().map(y => y.x.d)))].filter(d => (!seen.has(d) || (d === t && (x || q))) && (D.win[d] || tvQ(d))).sort().reverse();
  const mi = D.months.indexOf(M.ym), my = MON[M.ym.slice(5, 7) - 1] + ' ' + M.ym.slice(0, 4), mt = sum(M.rows.map(r => r.t));
  page('Travel claim', D.me.name, '<div class="sh"><div class="due"><b class="' + (D.bal < 0 ? 'att' : '') + '">' + rs(Math.abs(D.bal)) + '</b><span>' + (D.bal < 0 ? 'Regency owes you' : 'travel money with you') + '</span></div>' + (D.wait || w ? '<p class="sm mut" style="margin:-4px 0 10px">' + [D.wait ? rs(D.wait) + ' waiting for Mahesh\'s OK' : '', w ? rs(w) + ' on this phone' : ''].filter(Boolean).join(' · ') + '</p>' : '') + '</div>' +
    '<button type="button" class="btn" id="tvt" style="margin:0 0 12px">' + TV_IC + (lock ? 'Today is approved' : x || q ? 'Change today\'s claim' : 'Today\'s expenses') + '</button>' +
    (o.back.length + o.miss.length ? '<div class="sh"><p class="lh att">To do</p>' + o.back.concat(o.miss).map(d => tvRow(d, D.win[d])).join('') + '</div>' : '') +
    (last.length ? '<div class="sh"><p class="lh">Last 7 days</p>' + last.map(d => tvRow(d, D.win[d])).join('') + '</div>' : '') +
    '<button type="button" class="more" id="tvo">Another day ›</button>' +
    fold('tvm', 'My month', rs(mt), '<div class="tvh"><button type="button" class="lnk" data-tm="-1" aria-label="Month before"' + (mi > 0 ? '' : ' disabled style="opacity:.3"') + '>' + ico('back') + '</button><b class="sm">' + my + '</b><button type="button" class="lnk" data-tm="1" aria-label="Month after"' + (mi < D.months.length - 1 ? '' : ' disabled style="opacity:.3"') + '>' + ico('go') + '</button></div>' +
      (M.rows.length ? M.rows.map(r => '<div class="row"><div class="m"><b>' + tvDay(r.d) + '</b><span class="xs mut">' + esc([r.pl, TV_K.filter(k => r[k[0]] > 0).map(k => k[1] + ' ' + fmt(r[k[0]])).join(' · ')].filter(Boolean).join(' · ')) + '</span></div><div class="r"><b>' + (r.t ? rs(r.t) : '') + '</b><span class="tag ' + tvSt(r)[0] + '">' + tvSt(r)[1] + '</span></div></div>').join('') : '<p class="sm mut">Nothing typed for this month.</p>') +
      (M.money.length ? '<p class="lh">Money received</p>' + M.money.map(m => '<div class="row"><div class="m"><b>' + dm(m[0]) + '</b><span class="xs mut">' + esc(m[2]) + '</span></div><div class="r"><b>' + rs(m[1]) + '</b></div></div>').join('') : ''), 0), '', back);
  $('yb0').onclick = out; $('tvt').onclick = () => trvBox(t); wireFold();
  app().querySelectorAll('[data-td]').forEach(b => b.onclick = () => trvBox(b.dataset.td));
  $('tvo').onclick = () => modal('<h2>Which day?</h2><input class="in" type="date" id="tvd" min="' + tvBack(35) + '" max="' + t + '" value="' + tvBack(1) + '" style="margin:12px 0"><div class="acts"><button type="button" class="btn ghost" data-n>Close</button><button type="button" class="btn" data-y>Open</button></div>', (m, close) => {
    m.querySelector('[data-n]').onclick = close; m.querySelector('[data-y]').onclick = () => { const v = m.querySelector('#tvd').value; if (!v || v < tvBack(35) || v > t) return toast('Pick a day in the last 5 weeks.'); close(); trvBox(v); }; });
  app().querySelectorAll('[data-tm]').forEach(b => b.onclick = async () => { const y = D.months[mi + Number(b.dataset.tm)]; if (!y) return; if (y === D.ym) { S.tvM = null; return trvPage(); } if (!S.net) return toast('Other months need the internet.'); b.disabled = true;
    try { const r = await call('api_trvMe', y); if (r.error) throw new Error(r.error); r.uid = D.uid; S.tvM = r; if (S.cur && S.cur.k === 'trv') { const p = window.scrollY; trvPage(); window.scrollTo(0, p); } } catch (e) { b.disabled = false; toast(e.message); } });
}

/* ---------------------------------------------------------------- one day's claim */
function trvStart(d) {   // what the boxes open with: typed just now, on this phone, with Mahesh, or empty with the day's places
  const D = tvD(), q = tvQ(d), x = D.win[d]; S.tvD = S.tvD || {}; if (S.tvD[d]) return S.tvD[d];
  const ph = (ids, b) => (ids || []).map(i => ({ id: i })).concat((b || []).map(s => ({ b: s })));
  if (q && !q.x.none) return { f: q.x.f, a: q.x.a, tk: q.x.tk, l: q.x.l, o: q.x.o, pl: q.x.places.slice(), note: q.x.note, ph: { tk: ph(q.x.keepT, q.x.newT), l: ph(q.x.keepL, q.x.newL) } };
  if (x && !x.none) return { f: x.f || '', a: x.a || '', tk: x.tk || '', l: x.l || '', o: x.o || '', pl: x.pl ? x.pl.split(', ') : [], note: x.note, ph: { tk: ph(x.tp), l: ph(x.lp) } };
  return { f: '', a: '', tk: '', l: '', o: '', pl: ((D.visits || {})[d] || []).slice(), note: '', ph: { tk: [], l: [] } };
}
function trvBox(d) {
  const D = tvD(), x = D.win[d], q = tvQ(d);
  if (x && x.st === 'Approved' && !x.none) return modal('<h2>' + tvDay(d) + '</h2><p class="sm mut">Approved and locked.</p>' + TV_K.filter(k => x[k[0]] > 0).map(k => '<div class="row"><div class="m"><b>' + k[1] + '</b></div><div class="r"><b>' + rs(x[k[0]]) + '</b></div></div>').join('') + (x.note ? '<p class="sm">' + esc(x.note) + '</p>' : '') + '<div class="acts"><button type="button" class="btn" data-n>Close</button></div>', (m, close) => { m.querySelector('[data-n]').onclick = close; });
  const F = trvStart(d), lim = { f: D.lim.food, l: D.lim.lodge };
  const pics = k => F.ph[k].map((p, i) => '<span class="tvt">' + (p.b ? '<img alt="" src="data:image/jpeg;base64,' + p.b + '">' : '<button type="button" class="tvn" data-see="' + k + i + '">Photo ' + (i + 1) + '</button>') + '<button type="button" class="lnk" data-px="' + k + i + '" aria-label="Remove">' + ico('x') + '</button></span>').join('') +
    (F.ph[k].length < 3 ? '<label class="tvb">' + ico('cam') + '<span>' + (k === 'l' ? 'Photo of the lodge bill' : 'Photo of the ticket') + '</span><input type="file" accept="image/*" data-cam="' + k + '" hidden></label>' : '');
  const places = () => F.pl.map((p, i) => '<span class="tvt"><span class="tvn">' + esc(p) + '</span><button type="button" class="lnk" data-pd="' + i + '" aria-label="Remove">' + ico('x') + '</button></span>').join('') + '<button type="button" class="chip" data-pa>+ Place</button>';
  const m = modal('<h2>Travel · <span>' + tvDay(d) + '</span></h2>' + (x && x.st === 'Sent back' && !q ? '<p class="sm att">Mahesh: ' + esc(x.back) + '</p>' : '') + (q && q.err ? '<p class="sm att">' + esc(q.err) + '</p>' : '') + '<div class="tvc" id="tvpl"></div>' +
    TV_K.map(k => '<div class="tva"><label for="tv_' + k[0] + '">' + k[1] + '</label><div class="tvi"><input class="in" id="tv_' + k[0] + '" data-tk="' + k[0] + '" inputmode="numeric" autocomplete="off" placeholder="₹" value="' + esc(F[k[0]] || '') + '">' + ((D.usual || {})[k[0]] || []).map(n => '<button type="button" class="tvq" data-uq="' + k[0] + '|' + n + '">' + fmt(n) + '</button>').join('') + '</div>' +
      (lim[k[0]] ? '<p class="tvw" data-w="' + k[0] + '" hidden>' + (k[0] === 'f' ? 'Over ' + rs(lim.f) + ' a day: Mahesh will see it' : 'Over ' + rs(lim.l) + ' a night: Mahesh will see it') + '</p>' : '') + (F.ph[k[0]] ? '<div class="tvp" data-ph1="' + k[0] + '" hidden></div>' : '') + '</div>').join('') +
    '<input class="in" id="tvnote" maxlength="300" placeholder="Note (needed for Other)" value="' + esc(F.note) + '" style="margin-top:8px"><div class="acts"><button type="button" class="btn ghost" data-n>Close</button><button type="button" class="btn" data-y></button></div>' +
    (!q && (!x || x.none) ? '<button type="button" class="more" data-none style="padding:8px;min-height:44px">No expense this day</button>' : ''), () => {});
  const s = a => m.querySelector(a), hold = () => { S.tvD[d] = F; }, close = () => m.remove();
  const paint = () => { s('#tvpl').innerHTML = places(); ['tk', 'l'].forEach(k => { const b = s('[data-ph1="' + k + '"]'); b.hidden = !(tvNum(F[k]) > 0); b.innerHTML = pics(k); });
    m.querySelectorAll('[data-pd]').forEach(b => b.onclick = () => { F.pl.splice(+b.dataset.pd, 1); hold(); paint(); });
    m.querySelectorAll('[data-px]').forEach(b => b.onclick = () => { const k = b.dataset.px.slice(0, -1); F.ph[k].splice(+b.dataset.px.slice(-1), 1); hold(); paint(); });
    m.querySelectorAll('[data-see]').forEach(b => b.onclick = () => { const k = b.dataset.see.slice(0, -1); trvPic(x, F.ph[k][+b.dataset.see.slice(-1)].id); });
    m.querySelectorAll('[data-cam]').forEach(i => i.onchange = async () => { const f = i.files[0]; if (!f) return; try { F.ph[i.dataset.cam].push({ b: await shrink(f) }); hold(); paint(); } catch (e) { toast(e.message); } });
    s('[data-pa]').onclick = () => modal('<h2>Add a place</h2><input class="in" id="tvpn" maxlength="40" placeholder="Town" autocomplete="off" style="margin:12px 0"><div class="acts"><button type="button" class="btn ghost" data-n>Close</button><button type="button" class="btn" data-y>Add</button></div>', (m2, c2) => { const i = m2.querySelector('#tvpn'), add = () => { const v = i.value.replace(/[,\s]+/g, ' ').trim().toUpperCase(); if (!v) return; if (!F.pl.includes(v)) F.pl.push(v); c2(); hold(); paint(); }; i.focus(); m2.querySelector('[data-n]').onclick = c2; m2.querySelector('[data-y]').onclick = add; i.onkeydown = e => { if (e.key === 'Enter') add(); }; });
    total(); };
  const total = () => { const t = tvTot(F); s('[data-y]').textContent = (t ? 'Send ' + rs(t) : 'Send'); ['f', 'l'].forEach(k => { s('[data-w="' + k + '"]').hidden = !(tvNum(F[k]) > lim[k]); }); ['tk', 'l'].forEach(k => { s('[data-ph1="' + k + '"]').hidden = !(tvNum(F[k]) > 0); }); };
  m.querySelectorAll('[data-tk]').forEach(i => i.oninput = () => { F[i.dataset.tk] = i.value.replace(/[^\d]/g, ''); if (i.value !== F[i.dataset.tk]) i.value = F[i.dataset.tk]; hold(); total(); });
  m.querySelectorAll('[data-uq]').forEach(b => b.onclick = () => { const [k, n] = b.dataset.uq.split('|'); F[k] = n; s('#tv_' + k).value = n; hold(); total(); });
  s('#tvnote').oninput = e => { F.note = e.target.value; hold(); }; s('[data-n]').onclick = close; let busy = false;
  const send = async none => {
    if (busy) return; const t = tvTot(F);
    if (!none) { const bad = TV_K.find(k => tvNum(F[k[0]]) > 100000); if (bad) return toast('Check the amount: ' + bad[1]); if (!(t > 0)) return toast('Type at least one amount, or tap No expense.'); if (tvNum(F.o) > 0 && !String(F.note).trim()) { toast('Write in the note what Other was for.'); return s('#tvnote').focus(); } }
    busy = true; const ph = (k, b) => none || !(tvNum(F[k]) > 0) ? [] : F.ph[k].filter(p => b ? p.b : p.id).map(p => b ? p.b : p.id), n = k => none ? '' : String(tvNum(F[k]) || '');
    const y = { d: d, places: F.pl.slice(), f: n('f'), a: n('a'), tk: n('tk'), l: n('l'), o: n('o'), note: String(F.note || '').trim(), none: none ? 1 : 0, pid: pid('T'), keepT: ph('tk'), keepL: ph('l'), newT: ph('tk', 1), newL: ph('l', 1) };
    const old = tvW().filter(z => z.x.d === d); S.ob = S.ob.filter(z => !old.includes(z));   // the newest one of a day counts
    try { await queue('trv', y, 'Travel ' + dm(d) + ' · ' + (none ? 'No expense' : rs(t))); } catch (e) { S.ob = S.ob.filter(z => z.pid !== y.pid).concat(old); busy = false; return toast('This phone has no room for the photos. Try again with internet.'); }
    for (const z of old) await DB.del('outbox', z.pid).catch(() => {});
    delete S.tvD[d]; buzz(20); close(); toast(S.net ? 'Saved on this phone · sending to Mahesh' : 'Saved on this phone · goes when the signal is back'); trvPage();
  };
  s('[data-y]').onclick = () => send(false); if (s('[data-none]')) s('[data-none]').onclick = () => send(true);
  paint();
}
async function trvPic(x, id) {
  if (!S.net) return toast('The photo needs the internet.'); let src; try { src = await call('api_trvPic', x.id, id); } catch (e) { return toast(e.message); }
  modal('<img class="tvbg" alt="" src="' + esc(src) + '"><div class="acts"><button type="button" class="btn" data-n>Close</button></div>', (m, close) => { m.querySelector('[data-n]').onclick = close; });
}
function trvNo(it) { toast(it.err); if (S.cur && S.cur.k === 'trv' && !document.querySelector('.modal')) trvPage(); }   // refused: he sees why at once
/* the outbox got its answer (flush in app.js): what the page shows until the fresh copy is here */
function trvSent(it, r) {
  const D = tvD(), x = it.x; if (r.locked) toast(r.error); else if (!r.again) toast(x.none ? 'Marked: no expense on ' + dm(x.d) : 'Travel claim sent to Mahesh ✓');
  if (D && !r.locked) { const n = k => tvNum(x[k]), o = D.win[x.d]; if (o && o.st === 'Waiting') D.wait -= o.t; if (!x.none) D.wait += tvTot(x);
    D.win[x.d] = { d: x.d, pl: x.places.join(', '), t: tvTot(x), f: n('f'), a: n('a'), tk: n('tk'), l: n('l'), o: n('o'), note: x.note, st: x.none ? 'Approved' : 'Waiting', none: x.none, tp: x.keepT, lp: x.keepL, back: '' }; D.days = D.days.map(y => y[0] === x.d ? [y[0], 0] : y); keep('trv', D); }
  if (S.cur && S.cur.k === 'trv' && !document.querySelector('.modal')) trvPage(); trvFetch();
}
