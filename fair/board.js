/* My parties / Live board and Running out (owner 30 Dec; server Fr6.js).
   My parties: a salesman's own parties, ordered and not yet come, with a Call button. The office sees every salesman on one line; a tap opens him.
   The last answer stays on the phone: without internet it is shown with its time, and orders still waiting on this phone are counted in.
   Running out: made on the phone from the balance it already holds (every 20 s), so it asks the server nothing and works offline. */
document.head.insertAdjacentHTML('beforeend', '<style>.fb-r{display:flex;align-items:center;gap:10px;width:100%;min-height:58px;padding:9px 0;border-bottom:1px solid var(--line);text-align:left}.fb-r:last-child{border-bottom:0}.fb-n{flex:1;min-width:0}.fb-n>b{display:block;font-size:15px;overflow-wrap:anywhere}.fb-s{display:block;font-size:13px;color:var(--mut)}.fb-q{text-align:right;flex:none;font-variant-numeric:tabular-nums}.fb-q>b{display:block;font-size:17px}.fb-c{flex:none;min-height:44px;min-width:68px;border:2px solid var(--navy);border-radius:12px;color:var(--navy);font-weight:700;display:grid;place-items:center;text-decoration:none}.fb-r .meter{margin:5px 0}.fb-r>.ic{width:18px;height:18px;color:var(--mut)}.fb-k{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 2px 10px}.fb-f{background:#fff;border-radius:16px;padding:12px 14px 14px;margin:0 0 12px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.fb-t{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0 0 8px}.fb-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 10px}.fb-d>b{display:block;font-size:13px;margin:5px 0 4px}.fb-d>img,.fb-p{width:100%;aspect-ratio:4/5;object-fit:cover;border-radius:10px;background:var(--band);display:block}.fb-z{display:inline-block;border-radius:6px;padding:2px 7px;margin:0 4px 4px 0;font-size:13px;font-weight:700}.fb-o{background:#fdeaea;color:var(--deep)}.fb-w{background:var(--ambg);color:#8a3d06}@media(min-width:700px){.fb-g{grid-template-columns:repeat(5,minmax(0,1fr))}}</style>');
const fbAt = t => { const m = /^(\d+ \w+) (\d\d:\d\d)$/.exec(String(t || '')), n = new Date(Date.now() + 198e5); return m && m[1] === n.getUTCDate() + ' ' + 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[n.getUTCMonth()] ? m[2] : String(t || ''); };   // today = only the time
const fbBar = (q, t) => t ? '<div class="meter ' + (q >= t ? 'grn' : '') + '"><i style="width:' + Math.min(100, Math.round(100 * q / t)) + '%"></i></div>' : '';
function fbHere() {   // the last answer with this phone's waiting orders counted in: party code -> pieces
  const w = {}; S.ob.forEach(x => { if (x.fair === S.F.fair.name) w[x.o.code] = (w[x.o.code] || 0) + pcsOf(newOf(x)) - pcsOf(x.was); });
  const d = JSON.parse(JSON.stringify(S.brd)); d.parties.forEach(p => { const n = w[p[0]]; if (!n) return; const e = d.ex.find(y => y[0] === (p[2] || 'No executive')); if (!p[4]) { d.tot.parties++; if (e) e[8]--; } p[4] += n; p[6] += n; p[7] = 'on this phone'; p[8] = ''; d.tot.pcs += n; d.tot.today += n; if (e) e[2] += n; });
  return d;
}
async function board(who) {
  S.view = 'board'; S.bWho = typeof who === 'string' ? who : ''; const back = () => { clearTimeout(S.bT); if (S.bWho) board(''); else home(); }, ttl = S.bWho || (S.F.me ? 'My parties' : 'Live board');
  if (!S.brd || S.brd.fair !== S.F.fair.name) { const k = await DB.get('kv', 'brd').catch(() => null); S.brd = k && k.fair === S.F.fair.name && k.uid === S.sess.user.id ? k : null; }
  if (S.view !== 'board') return;
  app().innerHTML = topBar(ttl, S.F.fair.name, '<button type="button" class="lnk" id="bback" aria-label="Back">' + ico('back') + '</button>') + '<div class="wrap" id="bbox"><div class="skel b"></div><div class="skel b"></div></div>'; pill(); $('bback').onclick = back; window.scrollTo(0, 0);
  if (S.brd) boardDraw(); if (S.brd && Date.now() - S.brd.t < 30000) { clearTimeout(S.bT); S.bT = setTimeout(boardRead, TEST ? 3000 : 60000); } else boardRead();
}
async function boardRead() {
  if (S.view !== 'board') return; clearTimeout(S.bT); if (document.hidden) { S.bT = setTimeout(boardRead, 5000); return; }
  try { const d = await call('api_fr3Board', S.F.fair.name); d.t = Date.now(); d.uid = S.sess.user.id; S.brd = d; S.bErr = ''; DB.put('kv', 'brd', d).catch(() => {}); } catch (e) { S.bErr = S.net ? e.message : 'No internet'; }
  if (S.view === 'board') { boardDraw(); clearTimeout(S.bT); S.bT = setTimeout(boardRead, TEST ? 3000 : 60000); }
}
function boardDraw() {
  const box = $('bbox'); if (!box) return; if (!S.brd) { box.innerHTML = '<div class="sh"><p class="warn">' + esc(S.net ? S.bErr : 'The first time, this page needs the internet.') + '</p></div>'; return; }
  const d = fbHere(), F = d.full, V = d.val, one = S.bWho, P = one ? d.parties.filter(p => (p[2] || 'No executive') === one) : d.parties, come = P.filter(p => p[4]), wait = P.filter(p => !p[4]);
  const T = one ? { pcs: sum(P.map(p => p[4])), rs: sum(P.map(p => p[5])), target: sum(P.map(p => p[3])), today: sum(P.map(p => p[6])), parties: come.length } : d.tot, pc = T.target ? Math.round(100 * T.pcs / T.target) : 0, N = S.bAll = S.bAll || {};
  const tb = (h, rows) => '<table class="t"><thead><tr>' + h.map((x, i) => '<th' + (i ? ' class="n"' : '') + '>' + x + '</th>').join('') + '</tr></thead><tbody>' + (rows.join('') || '<tr><td class="mut" colspan="' + h.length + '">Nothing yet.</td></tr>') + '</tbody></table>';
  const some = (L, k, f) => L.slice(0, N[k] ? 9999 : 20).map(f).join('') + (L.length > 20 && !N[k] ? '<button type="button" class="more1" data-all="' + k + '">Show all ' + L.length + '</button>' : ''), name = p => F && !one ? ' · ' + esc(p[2]) : '';
  const cRow = p => '<div class="fb-r"><span class="fb-n"><b>' + esc(p[1]) + '</b><span class="fb-s">' + (p[3] ? Math.round(100 * p[4] / p[3]) + '% of ' + fmt(p[3]) + ' · ' : '') + (p[7] === 'on this phone' ? 'waiting on this phone' : 'last order ' + esc(fbAt(p[7]))) + name(p) + '</span></span><span class="fb-q"><b>' + fmt(p[4]) + '</b><span class="fb-s">' + (V ? rs(p[5]) : 'pcs') + '</span></span></div>';
  const wRow = p => '<div class="fb-r"><span class="fb-n"><b>' + esc(p[1]) + '</b><span class="fb-s">' + (p[3] ? 'target ' + fmt(p[3]) + ' pcs' : 'invited') + name(p) + (p[8] ? '' : ' · no mobile in Pratham') + '</span></span>' + (p[8] ? '<a class="fb-c" href="tel:+91' + esc(p[8]) + '" aria-label="Call ' + esc(p[1]) + '">Call</a>' : '') + '</div>';
  const lists = '<div class="sh"><h3>Not yet come · ' + wait.length + '</h3>' + (some(wait, 'w', wRow) || '<p class="sm mut" style="margin:0 0 12px">Every party has ordered.</p>') + '</div><div class="sh"><h3>Ordered · ' + come.length + '</h3>' + (some(come, 'c', cRow) || '<p class="sm mut" style="margin:0 0 12px">No orders yet.</p>') + '</div>';
  const html = (S.bErr ? '<p class="banner">' + esc(S.bErr) + '. This is the list of ' + esc(d.at) + '.</p>' : '') +
    '<div class="sh" style="padding:10px 14px 14px"><div class="due"><span class="big2n">' + fmt(T.pcs) + '</span><span class="sm mut">' + (T.target ? 'of ' + fmt(T.target) + ' pcs · ' + pc + '%' : 'pieces booked') + '</span></div>' + fbBar(T.pcs, T.target) + '<p class="sm mut" style="margin:8px 0 0">Today <b style="color:var(--ink)">' + fmt(T.today) + '</b> · ' + plural(T.parties, 'part').replace(/parts?$/, T.parties === 1 ? 'party' : 'parties') + ' ordered' + (V ? ' · <b style="color:var(--ink)">' + rs(T.rs) + '</b> MRP' : '') + ' · ' + esc(d.at) + '</p></div>' +
    (F && !one ? '<div class="sh"><h3>Salesmen</h3>' + (d.ex.map(e => '<button type="button" class="fb-r" data-who="' + esc(e[0]) + '"><span class="fb-n"><b>' + esc(e[0]) + '</b>' + fbBar(e[2], e[1]) + '<span class="fb-s">' + (e[8] ? e[8] + ' not yet come' : 'every party has come') + (e[7] ? ' · last ' + esc(fbAt(e[7])) : '') + '</span></span><span class="fb-q"><b>' + fmt(e[2]) + '</b><span class="fb-s">' + (e[1] ? Math.round(100 * e[2] / e[1]) + '% of ' + fmt(e[1]) : 'pcs') + '</span>' + (V ? '<span class="fb-s">' + rs(e[3]) + '</span>' : '') + '</span>' + ico('go') + '</button>').join('') || '<p class="sm mut">No targets and no orders yet.</p>') + '</div>' : lists) +
    (one ? '' : fold('b3', 'By category', fmt(d.cats.length), tb(['Category', 'Pcs'].concat(V ? ['₹'] : []), d.cats.map(c => '<tr><td>' + esc(c[0]) + '</td><td class="n">' + fmt(c[1]) + '</td>' + (V ? '<td class="n">' + fmt(c[2]) + '</td>' : '') + '</tr>'))) + fold('b4', 'Top designs', fmt(d.top.length), tb(['Design', 'Parties', 'Pcs'], d.top.map(x => '<tr><td><b>' + esc(x[0]) + '</b> <span class="xs mut">' + esc(x[1]) + '</span></td><td class="n">' + x[3] + '</td><td class="n">' + fmt(x[2]) + '</td></tr>'))));
  if (S.bHtml === html && box.firstElementChild && !box.querySelector('.skel')) return; S.bHtml = html; box.innerHTML = html;
  box.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { S.bAll = {}; board(b.dataset.who); }); box.querySelectorAll('[data-all]').forEach(b => b.onclick = () => { N[b.dataset.all] = 1; boardDraw(); });
}

/* Running out: a family always together (golden g44), finished sizes red, 2 pieces or less amber */
function lowFams() {
  const F = S.F, O = {}; Object.keys(F.st).forEach(d => {
    const r = F.st[d], L = r[4] & 4 ? null : leftOf(d), out = [], few = []; let bk = 0;
    if (L) { bk = (r[6] || []).reduce((a, n, i) => a + Math.max(0, n - L[i]), 0); if (bk) r[6].forEach((n, i) => { if (n > 0) { if (L[i] <= 0) out.push(i); else if (L[i] <= 2) few.push(i); } }); }
    const k = (F.fam || {})[d] || d, x = O[k] || (O[k] = { g: grpOf(d), b: 0, s: 0, L: [] }); x.b += bk; x.s += out.length * 100 + few.length; x.L.push([d, out, few, r[4] & 7]);
  });
  return Object.values(O).filter(x => x.s).sort((a, b) => b.s - a.s || b.b - a.b).map(x => { x.L.sort((a, b) => b[1].length - a[1].length || b[2].length - a[2].length || (a[0] < b[0] ? -1 : 1)); return x; });
}
function lowDraw() {
  const box = $('lbox'); if (!box) return; const q = String(S.lq || '').trim().toUpperCase(), A = lowFams(), L = A.filter(x => !q || String(x.g).toUpperCase().includes(q) || x.L.some(y => y[0].includes(q))), ph = Object.assign({}, S.F.fit, S.F.ph), n = S.lAll ? 9999 : 30;
  $('lat').textContent = plural(A.length, 'famil').replace(/famils?$/, A.length === 1 ? 'family' : 'families') + ' · ' + (S.net ? '' : 'no internet, as on ') + (S.bal && S.bal.at || S.F.at);
  const html = L.slice(0, n).map(x => '<section class="fb-f"><div class="fb-t"><h3>' + esc(x.g || 'Other') + '</h3><span class="fb-s">' + fmt(x.b) + ' booked</span></div><div class="fb-g">' + x.L.map(y => '<div class="fb-d">' + (ph[y[0]] ? '<img data-th="' + esc(y[0]) + '" alt="">' : '<span class="fb-p"></span>') + '<b>' + esc(y[0]) + '</b>' + y[1].map(i => '<span class="fb-z fb-o">' + lbl(y[0], i) + '</span>').join('') + y[2].map(i => '<span class="fb-z fb-w">' + lbl(y[0], i) + '</span>').join('') + (y[1].length || y[2].length ? '' : '<span class="fb-s">all sizes left</span>') + (y[1].length && y[3] ? '<span class="fb-s">extra can be booked</span>' : '') + '</div>').join('') + '</div></section>').join('') +
    (L.length > n ? '<button type="button" class="more1" id="lall">Show all ' + L.length + '</button>' : L.length ? '' : '<div class="sh"><p class="sm mut">' + (q ? 'Nothing running out by that name.' : 'No size is running out.') + '</p></div>');
  if (box.dataset.k === html) return; box.dataset.k = html; box.innerHTML = html; box.querySelectorAll('img[data-th]').forEach(i => thumb(i, i.dataset.th));
  if ($('lall')) $('lall').onclick = () => { S.lAll = 1; lowDraw(); };
}
function lowScreen() {
  S.view = 'low'; S.lAll = 0; app().innerHTML = topBar('Running out', S.F.fair.name, '<button type="button" class="lnk" id="lback" aria-label="Back">' + ico('back') + '</button>') + '<div class="wrap"><p class="sm fb-k"><span class="fb-z fb-o" style="margin:0">M</span>finished <span class="fb-z fb-w" style="margin:0 0 0 8px">L</span>2 pieces or less</p><input class="in" id="lq" placeholder="Find a design or group" autocomplete="off" aria-label="Find a design or group"><p class="sm mut" id="lat" style="margin:8px 2px 10px"></p><div id="lbox"></div></div>';
  pill(); window.scrollTo(0, 0); $('lback').onclick = home; $('lq').value = S.lq = ''; $('lq').oninput = e => { S.lq = e.target.value; lowDraw(); }; lowDraw(); balance();
}
