/* His own two pages on the phone (31 Dec):
   My report = the Monday figures (server api_rptMine: only his part of 'Master sale' and 'Turnover slabs'); a line on Today on Mondays, under ⋯ every
   day; kept on the phone, so it opens without signal. Leave = ask, see the answer, cancel (server Sap.js: api_sapLeave, the same list as Me > Leave);
   goes through the outbox like an order. On a day of approved leave Today shows no visits.
   Loaded before app.js finishes; uses its helpers when called. */
'use strict';
document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>.mrw{display:grid;grid-template-columns:auto 1fr;gap:2px 12px;align-items:baseline;border-top:1px solid var(--line);padding:11px 0}.mrw:first-of-type{border-top:0}.mrw>span{font-size:14px;color:var(--mut)}.mrw>b{font-size:19px;text-align:right;font-variant-numeric:tabular-nums}.mrw>small{grid-column:1/-1;font-size:13px;color:var(--mut);text-align:right}.mrm{grid-column:1/-1;margin:5px 0 1px}' +
  '.lvd{text-align:center;padding:26px 16px 24px}.lvd h2{margin:8px 0 6px}.lvd .ic{width:34px;height:34px;color:var(--navy);margin:0 auto}.lvf{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:12px 0 8px}.lvd1{min-width:0;padding-left:10px;padding-right:8px}.lvh{display:flex;align-items:center;gap:10px;min-height:44px;font-size:15px}.lvh input{width:22px;height:22px}.lvh[hidden]{display:none}</style>');
const miDay = d => 'Sun Mon Tue Wed Thu Fri Sat'.split(' ')[new Date(d + 'T12:00:00').getDay()] + ' ' + dm(d);
const miAdd = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const miOn = () => !!(S.sess && S.sess.user.zone && !S.sess.user.owner);   // a salesman's own pages
const miBack = '<button type="button" class="lnk" id="yb0" aria-label="Back">' + '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>';
const miLine = (id, t, v, att) => '<button type="button" class="fold tvl" id="' + id + '"><h3>' + t + '</h3><span class="fv' + (att ? ' att' : ' mut') + '">' + v + '</span>' + ico('go') + '</button>';

/* ---------------------------------------------------------------- leave */
const lvAll = () => (S.D && S.D.leave) || [];   // [row, from, to, days, kind, status, answer], newest first
const lvMine = () => waiting('leave').filter(x => x.uid === S.sess.user.id);
const lvOn = d => miOn() && lvAll().find(x => x[5] === 'Approved' && x[3] !== 0.5 && x[1] <= d && x[2] >= d) || null;   // a full day off
const lvSpan = (a, b, n) => miDay(a) + (b > a ? ' to ' + miDay(b) : n === 0.5 ? ' (half day)' : '');
function lvBack(x) {   // the first working day after it (Sunday off; leave asked in two parts counts as one)
  let d = miAdd(x[2], 1); for (let i = 0; i < 60 && (new Date(d + 'T12:00:00').getDay() === 0 || lvOn(d)); i++) d = miAdd(d, 1); return d;
}
const lvCard = x => '<div class="sh lvd">' + ico('today') + '<h2>You are on leave today</h2><p class="mut">No visits for you. Back on ' + miDay(lvBack(x)) + '.</p></div>';
function lvLine() {   // on Today only while one is coming, waiting or just answered with no
  if (!miOn()) return ''; const t = todayIso(), w = lvMine().find(x => x.err), L = lvAll().filter(x => x[2] >= t && !(lvOn(t) && x[1] <= t)).sort((a, b) => a[1] < b[1] ? -1 : 1), x = L[0];
  return w ? miLine('lvgo', 'Leave', 'Not taken', 1) : x ? miLine('lvgo', 'Leave', miDay(x[1]) + ' · ' + lvWord(x[5])[1], x[5] === 'Rejected') : lvMine().length ? miLine('lvgo', 'Leave', 'On this phone') : '';
}
const lvWord = s => s === 'Approved' ? ['grn', 'Approved'] : s === 'Rejected' ? ['red', 'Not approved'] : ['amb', 'Waiting'];
function lvPage() {
  S.cur = { k: 'leave' }; const row = (a, b, n, k, tag, why, act) => '<div class="row"><div class="m"><b>' + lvSpan(a, b, n) + '</b><span class="xs mut">' + (n ? n + (n === 1 || n === 0.5 ? ' day · ' : ' days · ') : '') + k + '</span>' + (why ? '<span class="xs ' + (tag[0] === 'red' ? 'att' : 'mut') + '" style="display:block">' + esc(why) + '</span>' : '') + '</div><div class="r"><span class="tag ' + tag[0] + '">' + tag[1] + '</span>' + act + '</div></div>';
  const btn = (a, l) => '<button type="button" class="lnk xs" ' + a + ' style="min-height:44px;display:block;margin-left:auto">' + l + '</button>', t = todayIso();
  const L = lvMine().map(q => row(q.x.from, q.x.to, q.x.half ? 0.5 : 0, q.x.kind, q.err ? ['red', 'Not taken'] : ['amb', 'On this phone'], q.err, btn('data-lq="' + esc(q.pid) + '"', 'Take back')))
    .concat(lvAll().map(x => row(x[1], x[2], x[3], x[4], lvWord(x[5]), x[6], x[5] === 'Waiting' ? btn('data-lx="' + x[0] + '"', 'Take back') : '')));
  page('Leave', S.sess.user.name, '<button type="button" class="btn" id="lva" style="margin:0 0 12px">' + ico('today') + 'Ask for leave</button><div class="sh">' + (L.join('') || '<p class="sm mut">You have not asked for leave in the last 60 days.</p>') + '</div>', '', miBack);
  $('yb0').onclick = () => go(S.tab || tabs()[0]); $('lva').onclick = lvBox;
  document.querySelectorAll('[data-lq]').forEach(b => b.onclick = async () => { const q = S.ob.find(x => x.pid === b.dataset.lq); if (!q || !(await ask('Take it back?', 'This leave has not gone to the office yet.', 'Take back', 'Keep'))) return;
    await DB.del('outbox', q.pid); S.ob = S.ob.filter(x => x.pid !== q.pid); lvPage(); });
  document.querySelectorAll('[data-lx]').forEach(b => b.onclick = async () => { if (!S.net) return toast('Taking it back needs the internet.'); if (!(await ask('Take it back?', 'Your request for leave is withdrawn.', 'Take back', 'Keep'))) return;
    try { const r = await call('api_sapLeaveOff', Number(b.dataset.lx)); if (r.error) throw new Error(r.error); S.D.leave = r.leave; bump(); toast('Taken back ✓'); } catch (e) { toast(e.message); refresh(true); } if (S.cur && S.cur.k === 'leave') lvPage(); });
}
function lvBox() {
  let kind = 'Casual'; const t = todayIso(), n = miAdd(t, new Date(t + 'T12:00:00').getDay() === 6 ? 2 : 1), D = (id, l) => '<label class="xs mut">' + l + '<input class="in lvd1" id="' + id + '" type="date" min="' + miAdd(t, -7) + '" value="' + n + '"></label>';
  modal('<h2>Ask for leave</h2><div class="lvf">' + D('lf', 'First day') + D('lt', 'Last day') + '</div><label class="lvh" id="lhb"><input type="checkbox" id="lh">Half day only</label><div class="chips" role="group" aria-label="Kind of leave">' + ['Casual', 'Sick', 'Other'].map((k, i) => '<button type="button" class="chip" data-k="' + k + '" aria-pressed="' + !i + '">' + k + '</button>').join('') + '</div>' +
    '<input class="in" id="lw" maxlength="200" placeholder="Reason, in a few words"><p class="warn sm" id="lerr" style="margin:8px 0 0"></p><div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Ask for leave</button></div>', (m, close) => {
    const q = s => m.querySelector(s), one = () => { q('#lhb').hidden = q('#lf').value !== q('#lt').value; };
    q('#lf').onchange = () => { if (!q('#lt').value || q('#lt').value < q('#lf').value) q('#lt').value = q('#lf').value; one(); }; q('#lt').onchange = one; one();
    m.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = b.dataset.k; m.querySelectorAll('[data-k]').forEach(x => x.setAttribute('aria-pressed', x === b)); }); q('[data-n]').onclick = close;
    q('[data-y]').onclick = async () => { const a = q('#lf').value, b = q('#lt').value, er = s => { q('#lerr').textContent = s; };   // the same rules as at the office, said at once
      if (!a || !b) return er('Pick the dates.'); if (b < a) return er('The last day is before the first day.'); if (a < miAdd(t, -7)) return er('Leave can be asked up to 7 days back only.'); if (a === b && new Date(a + 'T12:00:00').getDay() === 0) return er('That day is a Sunday.');
      if (lvAll().some(x => x[5] !== 'Rejected' && x[1] <= b && x[2] >= a) || lvMine().some(x => x.x.from <= b && x.x.to >= a)) return er('You already asked for leave on some of these days.');
      close(); await queue('leave', { pid: pid('L'), from: a, to: b, half: a === b && q('#lh').checked ? 1 : 0, kind: kind, why: q('#lw').value.trim() }, 'Leave · ' + lvSpan(a, b)); toast(S.net ? 'Sent for approval' : 'Goes for approval when the signal is back'); if (S.cur && S.cur.k === 'leave') lvPage(); }; });
}
function lvSent(r) { if (r && r.leave) { S.D.leave = r.leave; bump(); } toast('Leave sent for approval ✓'); if (S.cur && S.cur.k === 'leave' && !document.querySelector('.modal')) lvPage(); }

/* ---------------------------------------------------------------- my report */
const repL = () => miOn() && new Date(todayIso() + 'T12:00:00').getDay() === 1 ? miLine('mrgo', 'My report', 'last week and this year') : '';
function miWire() { if ($('lvgo')) $('lvgo').onclick = () => { window.scrollTo(0, 0); lvPage(); }; if ($('mrgo')) $('mrgo').onclick = () => { window.scrollTo(0, 0); repPage(); }; }
async function repPage(have) {
  S.cur = { k: 'rep' }; const u = S.sess.user.id; if (!have) { const o = await DB.get('kv', 'rep').catch(() => null); S.rep = o && o.uid === u ? o : null; if (!S.cur || S.cur.k !== 'rep' || !S.sess) return; }
  const R = S.rep; page('My report', S.sess.user.name, R ? repBody(R) : S.net ? '<div class="skel b"></div><div class="skel b"></div><p class="sm mut">Working out your report…</p>' : '<div class="sh"><p class="sm mut">Your report comes the first time the phone is online.</p></div>', '', miBack);
  $('yb0').onclick = () => go(S.tab || tabs()[0]); wireRows(); wireFold(); if (have) return;
  try { const d = await call('api_rptMine'); if (!S.sess || S.sess.user.id !== u) return; S.rep = { uid: u, at: Date.now(), R: (d.reports || []).map(x => ({ id: x.id, title: x.R.title, T: x.R.tables })) }; keep('rep', S.rep); if (S.cur && S.cur.k === 'rep' && !document.querySelector('.modal')) { const y = window.scrollY; repPage(1); window.scrollTo(0, y); } }
  catch (e) { if (S.cur && S.cur.k === 'rep') { if (R) toast(S.net ? e.message : 'No signal: this is the last report on the phone.'); else if (e.srv) toast(e.message); } }
}
function repBody(R) {
  const M = R.R.find(x => x.id === 'master'), T = R.R.find(x => x.id === 'td'), tb = (x, h) => x && x.T.find(t => t.head.indexOf(h) >= 0), zero = v => v === '' || v == null || v === '—' || v === 0;
  const E = tb(M, 'Week Rs'), PT = M && M.T.find(t => t.head[0] === 'Party'), G = tb(T, 'On a slab'), wk = M && /week to (\d{4}-\d\d-\d\d)/.exec(M.title); if (!E) return '<div class="sh"><p class="sm mut">Nothing in your report yet.</p></div>';
  const val = (t, r, h) => { const i = t.head.indexOf(h); return i < 0 ? '' : r[i]; }, many = E.rows.length > 1;
  const one = (r, l, p, h) => { const n = val(E, r, p + ' pcs'), tg = val(E, r, p + ' target'), ly = val(E, r, p + ' pcs LY'), v = val(E, r, p + ' Rs'), pc = tg > 0 ? Math.round(100 * n / tg) : null;
    return '<div class="mrw"><span>' + l + '</span><b>' + fmt(n) + ' pcs</b>' + (pc == null ? '' : '<div class="meter mrm" role="img" aria-label="' + pc + '% of the target"><i style="width:' + Math.min(100, pc) + '%"></i></div>') + '<small>' + [pc == null ? '' : pc + '% of ' + fmt(tg), zero(v) ? '' : rs(v), zero(ly) ? '' : 'last year ' + fmt(ly)].filter(Boolean).join(' · ') + '</small></div>'; };
  const rows = PT ? PT.rows.slice().sort((a, b) => val(PT, b, 'Week pcs') - val(PT, a, 'Week pcs') || val(PT, b, 'Year Rs') - val(PT, a, 'Year Rs')) : [], code = n => { const p = P().find(x => x[1] === n); return p && p[0]; };
  const line = r => { const c = code(r[0]), w1 = val(PT, r, 'Week pcs'), in1 = '<div class="m"><b>' + esc(String(r[0]).split(' - ')[0]) + '</b><span class="xs mut">' + (w1 ? 'this week ' + fmt(w1) + ' pcs · ' : '') + 'year ' + fmt(val(PT, r, 'Year pcs')) + ' pcs</span></div><div class="r"><b>' + rs(val(PT, r, 'Year Rs')) + '</b></div>';
    return c ? '<button type="button" class="row" data-p="' + esc(c) + '">' + in1 + '</button>' : '<div class="row">' + in1 + '</div>'; };
  return '<p class="xs mut" style="margin:0 0 8px">' + (wk ? 'Week to ' + dm(wk[1]) + ' · from Pratham bills' : 'From Pratham bills') + '</p>' + E.rows.map(r => '<div class="sh">' + (many ? '<p class="lh">Zone ' + esc(r[0]) + '</p>' : '') + one(r, 'This week', 'Week') + one(r, 'This month', 'Month') + one(r, 'This year', 'Year') + '</div>').join('') +
    (G ? '<div class="sh">' + G.rows.map(r => '<div class="mrw"><span>Parties on a discount slab</span><b>' + fmt(val(G, r, 'On a slab')) + ' of ' + fmt(val(G, r, 'Parties')) + '</b></div>').join('') + '</div>' : '') +
    (rows.length ? fold('mrp', 'My biggest parties', String(rows.length), rows.map(line).join('')) : '');
}
function miOut() { S.rep = null; DB.del('kv', 'rep').catch(() => {}); }
function miMenu(mr) { if (!miOn()) return ''; const x = lvAll().filter(y => y[2] >= todayIso() && y[5] !== 'Rejected').sort((a, b) => a[1] < b[1] ? -1 : 1)[0]; return mr('data-mr', 'up', 'My report') + mr('data-lv', 'today', 'Leave', x ? miDay(x[1]) + ' · ' + lvWord(x[5])[1] : ''); }
