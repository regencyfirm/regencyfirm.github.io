/* What to offer a party (owner 29 Dec: 'Core refill + new fashion') and which designs were shared with it.
   Order opens on 'For this party': core it is likely short of, then fashion it has never had. One tap adds the usual size set, a photo opens the sizes.
   The server (Sug.js) sends what each party buys; the designs come from the catalogue on this phone, so all of it works without signal.
   Fashion is never repeated: a design is offered only when it first came in during the last 45 days AND after the party's last bill of the same
   product, pattern and fit (Pratham's bills carry no design no.), and never when its number is in one of the party's orders.
   Less busy (owner 29 Dec): one kind open at a time, the rest is a line with its figure.
   Loaded after cat.js, before app.js; uses their helpers when called. */
'use strict';
const SUG_NEW_ = 45, SUG_FIRST_ = 4;
document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>' + [
  '.sgg{display:flow-root;background:#fff;border-radius:16px;margin:0 0 8px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.sgt{display:flex;align-items:center;gap:8px;width:100%;min-height:60px;padding:8px 14px;text-align:left}.sgl{flex:1;min-width:0}.sgq{display:block;font-family:Newsreader,Georgia,serif;font-size:18px;font-weight:600}.sgy{display:block;font-size:13px;line-height:1.4;color:var(--mut)}.sgt .ic{width:18px;height:18px;color:var(--mut)}.sgt[aria-expanded=true] .ic{transform:rotate(90deg)}.sgi{padding:0 14px 14px}',
  '.sgf{display:block;width:calc(100% - 28px);min-height:48px;margin:2px 14px 14px;border-radius:12px;background:var(--navy);color:#fff;font-weight:700;font-size:15px}.sgf:disabled{background:var(--grng);color:var(--grn);opacity:1}',
  '.sgs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.sgd{min-width:0;border:1px solid var(--line);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}.sgd.on{border-color:var(--navy);box-shadow:0 0 0 1px var(--navy)}.sgd .ccp{flex:1}.sgd .cci{aspect-ratio:1}.sgd .cci.no{aspect-ratio:16/9}',
  '.sgk{display:flex;min-height:46px;background:#f1f0fb;color:var(--navy);font-weight:700}.sgb1{flex:1;min-height:46px;font-size:14px}.sgm{width:46px;min-height:46px;flex:none;font-size:22px;line-height:1}.sgn1{flex:1;display:grid;place-items:center;font-size:14px;font-variant-numeric:tabular-nums}',
  '.sgh{display:flex;align-items:center;gap:8px;margin:18px 2px 8px}.sgh h3{font-size:20px}.sgp{margin:-4px 2px 10px;font-size:13px;color:var(--mut)}',
  '@media (min-width:700px){.sgs{grid-template-columns:repeat(4,minmax(0,1fr))}}'
].join('') + '</style>');

/* ---------------------------------------------------------------- the zone's copy on this phone */
const sugKey = () => 'G' + (S.zone || 0);
async function sugLoad() {   // at the start and when the zone is switched
  try { const [F, G, L] = await Promise.all([S.F ? S.F : DB.get('kv', 'F'), DB.get('kv', sugKey()), DB.get('kv', 'shl')]); S.F = F || null; S.G = G || null; S.shl = L || []; } catch (e) { S.G = null; }
}
function sugOut() { S.F = S.G = S.ff = S.sgm = null; S.shl = []; DB.keys('kv').then(K => K.filter(k => k === 'F' || k === 'shl' || /^G\d/.test(k)).forEach(k => DB.del('kv', k))).catch(() => {}); }
async function sugFetch() {
  const u = S.sess && S.sess.user; if (!u || !(u.zone || u.owner)) return; const z = S.zone, k = sugKey();
  try { const o = await call('api_sapSug', z || '', S.G ? S.G.v : ''); if (!o || !o.v || !S.sess || S.zone !== z) return;
    if (!o.same) { S.G = o; keep(k, o); }
    const has = {}; Object.values((S.G && S.G.sh) || {}).forEach(L => L.forEach(x => { has[x[3]] = 1; })); S.shl = (S.shl || []).filter(x => !has[x[1][3]] && daysAgo(x[1][0]) < 60); keep('shl', S.shl);
  } catch (e) { /* the copy on the phone stays */ }
}

/* ---------------------------------------------------------------- what to offer */
const sugFit = f => String(f || '').toUpperCase().replace(/[^A-Z]/g, '');
const sugName = k => k.split('|').map((w, i, a) => a.length === 3 && i === 1 && w === 'PLAIN' ? '' : /\//.test(w) || w.length < 3 ? w : catTc(w)).filter(Boolean).join(' ');
function sugFor(code) {   // { core: [{ k, rate, days, need, rows }], fash: [{ k, q, lo, hi, rows }], n: new fashion designs }
  const G = S.G, b = G && G.p && G.p[code]; if (!b || !S.C) return { core: [], fash: [], n: 0 };
  const wait = S.ob.filter(x => x.kind === 'order' && x.o.pc === code), key = [code, G.v, S.C.v, S.F && S.F.v, todayIso(), wait.length].join('|'); if (S.sgm && S.sgm.key === key) return S.sgm.o;
  const pcs = r => sum(r[8]), item = (o, r) => (o.ks || [])[r[12]] || '', had = new Set(b.h); wait.forEach(x => x.o.lines.forEach(l => had.add(l.d)));
  const core = b.c.map(x => { const days = Math.max(0, daysAgo(x[2])), left = Math.max(0, x[3] - x[1] * days / 30);
    return { k: x[0], rate: Math.round(x[1]), days: days, need: Math.round(x[1] - left), rows: S.C.rows.filter(r => item(S.C, r) === x[0] && catSet(r)).sort((p, q) => !!q[6] - !!p[6] || pcs(q) - pcs(p)) }; })
    .filter(x => x.need >= x.rate / 2 && x.rows.length && !wait.some(w => w.o.lines.some(l => x.rows.some(r => r[0] === l.d)))).sort((p, q) => q.need - p.need);   // an order of it still waiting to go = refilled
  const NEW = S.F ? S.F.rows.filter(r => r[11] && !r[13] && daysAgo(r[11]) <= SUG_NEW_ && catFresh(r) && !had.has(r[0]) && !((b.l || {})[item(S.F, r)] >= r[11])) : [];
  const fash = b.f.map(x => ({ k: x[0], q: x[1], lo: x[2], hi: x[3], rows: NEW.filter(r => { const w = item(S.F, r).split('|'); return w[0] + '|' + w[2] === x[0] && r[5] >= x[2] && r[5] <= x[3]; })
    .sort((p, q) => !!q[6] - !!p[6] || (p[11] < q[11] ? 1 : p[11] > q[11] ? -1 : String(p[7] || p[0]).localeCompare(q[7] || q[0]) || String(p[0]).localeCompare(q[0]))) })).filter(x => x.rows.length);
  const o = { core: core, fash: fash, n: sum(fash.map(x => x.rows.length)) }; S.sgm = { key: key, o: o }; return o;
}
/* the usual size set of a fit (REG · Trade > Fair size sets), cut to what is left; sizes broken = one of each size left */
function sugSet(r, got) {
  const T = (S.G && S.G.sets) || {}, k = Object.keys(T).find(f => sugFit(f) === sugFit(r[4])), left = r[8].map((v, i) => Math.max(0, v - ((got || [])[i] || 0)));
  const a = k ? left.map((v, i) => Math.min(v, T[k][i] || 0)) : []; return sum(a) > 1 ? a : left.map(v => v > 0 ? 1 : 0);
}
const sugLine = d => S.ord && S.ord.lines.find(l => l.d === d);
function sugAdd(d, sign) {   // one set on (or off) the order; true = something changed
  const r = catBy(d), o = S.ord; if (!r || !o) return false; let l = sugLine(d);
  if (sign < 0) { if (!l) return false; const s = sugSet(r, null); l.sz = l.sz.map((v, i) => Math.max(0, v - (s[i] || 0))); if (!sum(l.sz)) o.lines.splice(o.lines.indexOf(l), 1); return true; }
  const s = sugSet(r, l && l.sz); if (!sum(s)) return false;
  if (!l) { l = { d: r[0], a: 0, m: r[5], f: r[4], dp: (des(d) || [])[9] || 0, sz: z12(), ph: r[6] }; o.lines.push(l); }
  l.sz = l.sz.map((v, i) => v + (s[i] || 0)); return true;
}

/* ---------------------------------------------------------------- the order screen */
const sugHas = o => { const g = sugFor(o.pc); return g.core.length + g.fash.length > 0; };
const sugOn = o => sugHas(o) && (S.osv === 's' || (S.osv !== 'a' && S.sf !== '✓'));   // ticked in the catalogue: that list opens first
function sugSeg(o) {
  if (!sugHas(o)) return ''; const on = sugOn(o);
  return '<div class="seg" role="group" aria-label="What to order"><button type="button" class="sgb" data-ov="s" aria-pressed="' + on + '">For this party</button><button type="button" class="sgb" data-ov="a" aria-pressed="' + !on + '">All stock</button></div>';
}
function sugSegWire() { app().querySelectorAll('[data-ov]').forEach(b => b.onclick = () => { S.osv = b.dataset.ov; window.scrollTo(0, 0); order(); }); }
function sugFoot(r) {
  const l = sugLine(r[0]), n = l ? sum(l.sz) : 0; if (!n) return '<button type="button" class="sgb1" data-sa="' + esc(r[0]) + '">Add set · ' + sum(sugSet(r)) + ' pcs</button>';
  return '<button type="button" class="sgm" data-sm="' + esc(r[0]) + '" aria-label="One set less">−</button><span class="sgn1">' + n + ' pcs</span><button type="button" class="sgm" data-sa="' + esc(r[0]) + '" aria-label="One set more">+</button>';
}
function sugCard(r) {
  return '<div class="sgd' + (sugLine(r[0]) ? ' on' : '') + '" data-sd="' + esc(r[0]) + '"><button type="button" class="ccp" data-so="' + esc(r[0]) + '">' + catPic(r) +
    '<span class="cct"><span class="cc1"><span>' + esc(r[0]) + '</span><span>' + (r[5] ? rs(r[5]) : 'MRP –') + '</span></span><span class="cc2">' + esc(catSz(r).join(' ')) + '</span></span></button><div class="sgk">' + sugFoot(r) + '</div></div>';
}
const sugTo = x => x.need - sum(x.rows.map(r => { const l = sugLine(r[0]); return l ? sum(l.sz) : 0; }));   // still short after what is in this order
const sugFill = x => sugTo(x) > 1 ? 'Add about ' + fmt(sugTo(x)) + ' pcs' : '✓ ' + fmt(x.need - sugTo(x)) + ' pcs in this order';
function sugKind(x, i, core, why) {   // one kind: a line that opens; its designs under it
  const id = (core ? 'c' : 'f') + x.k, on = S.sgv === id, n = (S.sgo || {})[id] || SUG_FIRST_, more = x.rows.length - n;
  return '<section class="sgg"><button type="button" class="sgt" data-sv="' + esc(id) + '" aria-expanded="' + on + '"><span class="sgl"><span class="sgq">' + esc(sugName(x.k)) + '</span><span class="sgy">' + why + '</span></span>' + (core ? '' : '<b>' + x.rows.length + '</b>') + ico('go') + '</button>' +
    (core ? '<button type="button" class="sgf" data-sf="' + i + '"' + (sugTo(x) > 1 ? '' : ' disabled') + '>' + sugFill(x) + '</button>' : '') +
    (on ? '<div class="sgi"><div class="sgs">' + x.rows.slice(0, n).map(sugCard).join('') + '</div>' + (more > 0 ? '<button type="button" class="more" data-sh="' + esc(id) + '">Show ' + more + ' more</button>' : '') + '</div>' : '') + '</section>';
}
function sugBody(o) {
  const g = sugFor(o.pc), ago = n => n === 0 ? 'today' : n === 1 ? 'yesterday' : n + ' days ago'; if (S.sgp !== o.pc) { S.sgp = o.pc; S.sgo = {}; S.sgv = !g.core.length && g.fash.length ? 'f' + g.fash[0].k : ''; }
  return (g.core.length ? '<div class="sgh"><h3>Core refill</h3></div>' + g.core.map((x, i) => sugKind(x, i, 1, 'Buys about ' + fmt(x.rate) + ' pcs a month, last bought ' + ago(x.days))).join('') : '') +
    (g.fash.length ? '<div class="sgh"><h3>New fashion for this party</h3></div><p class="sgp">New in the last ' + SUG_NEW_ + ' days, never sold to it.</p>' +
      g.fash.map((x, i) => sugKind(x, i, 0, 'Bought ' + fmt(x.q) + ' pcs in 12 months, MRP ' + rs(Math.round((x.lo + 50) / 10) * 10) + ' to ' + fmt(Math.round((x.hi - 50) / 10) * 10))).join('') : '');
}
function sugWire(o) {
  const g = sugFor(o.pc), root = app(), again = () => { const y = window.scrollY; order(); window.scrollTo(0, y); };
  const paint = D => { keepOrd(); buzz(8); const t = $('obt'); if (t) t.innerHTML = obarT(o); if ($('orv')) $('orv').disabled = !o.lines.length;
    D.forEach(d => root.querySelectorAll('[data-sd="' + d + '"]').forEach(c => { c.classList.toggle('on', !!sugLine(d)); c.querySelector('.sgk').innerHTML = sugFoot(catBy(d)); wire(c); }));
    root.querySelectorAll('[data-sf]').forEach(b => { const x = g.core[+b.dataset.sf]; b.textContent = sugFill(x); b.disabled = sugTo(x) <= 1; }); };
  const wire = el => {
    el.querySelectorAll('[data-sa]').forEach(b => b.onclick = () => { if (sugAdd(b.dataset.sa, 1)) paint([b.dataset.sa]); else toast('No more of it in fresh stock.'); });
    el.querySelectorAll('[data-sm]').forEach(b => b.onclick = () => { if (sugAdd(b.dataset.sm, -1)) paint([b.dataset.sm]); });
  };
  wire(root); catPhotos(root);
  root.querySelectorAll('[data-so]').forEach(b => b.onclick = () => designBox(b.dataset.so, true));
  root.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => { S.sgv = S.sgv === b.dataset.sv ? '' : b.dataset.sv; again(); });
  root.querySelectorAll('[data-sh]').forEach(b => b.onclick = () => { S.sgo[b.dataset.sh] = (S.sgo[b.dataset.sh] || SUG_FIRST_) + 40; again(); });
  root.querySelectorAll('[data-sf]').forEach(b => b.onclick = () => {   // a set of each colour in turn until the shortage is covered
    const x = g.core[+b.dataset.sf], D = []; let on = true;
    while (on && sugTo(x) > 1) { on = false; for (const r of x.rows) { const l = sugLine(r[0]); if (sugTo(x) <= 1) break; if (!catSet([0, 0, 0, 0, 0, 0, 0, 0, r[8].map((v, i) => v - (l ? l.sz[i] || 0 : 0))])) continue; if (sugAdd(r[0], 1)) { on = true; D.push(r[0]); } } }
    paint(D); toast(new Set(D).size + ' designs added. Change any in Review.'); });
}

/* ---------------------------------------------------------------- the party page: what to offer, and what was shared */
const sugLeft = L => L.filter(d => { const r = catBy(d); return r && catFresh(r); }).length;
function sugShares(code) {   // newest first: [day, designs, by, phone id]; those not yet in the server's copy come from this phone
  const L = ((S.G && S.G.sh && S.G.sh[code]) || []).slice(), has = new Set(L.map(x => x[3]));
  return (S.shl || []).filter(x => x[0] === code && !has.has(x[1][3])).map(x => x[1]).reverse().concat(L).sort((a, b) => a[0] < b[0] ? 1 : a[0] > b[0] ? -1 : 0);
}
function sugParty(p) {   // two lines at most: what to offer, the last share; earlier shares one tap away
  const g = sugFor(p[0]), A = sugShares(p[0]), L = S.ysa === p[0] ? A : A.slice(0, 1), n = g.core.length; if (!A.length && !n && !g.n) return '';
  const row = (at, t, sub) => '<button type="button" class="row" ' + at + '><div class="m"><b>' + t + '</b><span class="xs mut">' + sub + '</span></div>' + ico('go') + '</button>';
  return '<div class="sh">' + (n || g.n ? row('id="ysg"', 'What to offer', [n ? n + ' core to refill' : '', g.n ? g.n + ' new fashion' : ''].filter(Boolean).join(' · ')) : '') +
    L.map((x, i) => row('data-ys="' + i + '"', 'Shared ' + x[1].length + (x[1].length === 1 ? ' design' : ' designs') + ' on ' + dm(x[0]), sugLeft(x[1]) + ' still in stock · tap to order')).join('') +
    (A.length > L.length ? '<button type="button" class="more" id="ysm">' + (A.length - 1) + ' earlier</button>' : '') + '</div>';
}
function sugPartyWire(p) {
  if ($('ysg')) $('ysg').onclick = () => { S.osv = ''; S.sq = ''; S.sf = ''; startOrder(p[0]); };
  if ($('ysm')) $('ysm').onclick = () => { S.ysa = p[0]; party(p[0], true); };
  const L = sugShares(p[0]); app().querySelectorAll('[data-ys]').forEach(b => b.onclick = () => { const x = L[+b.dataset.ys], n = sugLeft(x[1]); S.cfor = p[0]; catOrder(x[1], n + ' of the ' + x[1].length + ' shared on ' + dm(x[0]) + (n === 1 ? ' is' : ' are') + ' in stock.'); });
}
function sugShared(name, p0, ds) {   // after WhatsApp took the pages: noted against the party (through the outbox); gives back the party's name
  const q = String(name || '').trim().toUpperCase(), M = P().filter(p => shortN(p).toUpperCase() === q), p = p0 && shortN(p0).toUpperCase() === q ? p0 : M.length === 1 ? M[0] : null; if (!q || !p) return '';
  const id = pid('S'), t = todayIso(), same = sugShares(p[0]).some(x => x[0] === t && String(x[1]) === String(ds));   // the PDF after the pictures = one share
  if (!same) { S.shl = (S.shl || []).concat([[p[0], [t, ds, S.sess.user.id, id]]]); keep('shl', S.shl); queue('share', { pid: id, c: p[0], d: ds, at: t }, 'Shared ' + ds.length + ' designs · ' + shortN(p)); }
  return shortN(p);
}
