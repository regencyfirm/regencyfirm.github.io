/* Catalogue (owner 29 Dec: 'only what is in stock, with MRP'): fresh stock, big photos, a family's colours together. Two lists on one screen:
   Core = core designs with a set a shop can sell. Fashion = every other fresh design, broken sets too, newest first, with the pieces left in each size.
   Pick type / fit / size / MRP, tick designs, then share clean pages on WhatsApp (seen first, as pictures or PDF) or put them in an order.
   Assorted stock shows only for core, in the box behind a photo (the salesman's own look). What is shared never has pieces or assorted in it.
   Loaded before app.js; uses its helpers when called. Server: api_sapCat, api_sapFash, api_sapCatPics (Sap.js). Suggestions: sug.js. */
'use strict';
document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>' + [
  '.cft{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 10px}.cfb{min-width:0;min-height:54px;background:#fff;border:1.5px solid transparent;border-radius:12px;padding:6px 8px;text-align:left;box-shadow:0 1px 2px rgba(18,18,18,.05)}.cfl{display:block;font-size:12px;color:var(--mut)}.cfv{display:block;font-size:14px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cfb.on{border-color:var(--navy);background:#f1f0fb}.cfb.on .cfv{color:var(--navy)}',
  '.cln{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;font-size:13px;color:var(--mut)}.cln .lnk{flex:none;font-size:13px}',
  '.cgh{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px}.cgt{font-family:Newsreader,Georgia,serif;font-size:18px;font-weight:600;min-width:0}.cgn{font-family:Montserrat,sans-serif;font-size:12px;color:var(--mut);font-weight:600;margin-left:6px}.cga{flex:none;min-height:44px;color:var(--navy);font-weight:700;font-size:13px;padding:0 4px}',
  '.cgs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 14px}',
  '.ccd{position:relative;min-width:0;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 1px 2px rgba(18,18,18,.06);outline:2px solid transparent;outline-offset:0}.ccd.on{outline-color:var(--navy)}',
  '.ccp{display:block;width:100%;text-align:left;padding:0}.cci{position:relative;display:grid;place-items:center;aspect-ratio:3/4;background:#eceef4;color:#9aa0b0;overflow:hidden}.cci.no{aspect-ratio:16/9;font-size:12px;font-weight:600;color:var(--mut);align-content:center;gap:2px}.cim{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0}.cim.cok{opacity:1}.cim.fit{object-fit:contain;background:#fff}',
  '.cct{display:block;padding:8px 10px 10px}.cc1{display:flex;align-items:baseline;justify-content:space-between;gap:6px;font-weight:700;font-size:14px;font-variant-numeric:tabular-nums}.cc2{display:block;margin-top:3px;font-size:12px;line-height:1.35;color:var(--mut);word-spacing:.3em}',
  '.ctk{position:absolute;top:2px;right:2px;width:48px;height:48px;display:grid;place-items:center;padding:0}.ctc{width:28px;height:28px;border-radius:50%;background:rgba(255,255,255,.92);border:2px solid var(--navy);color:transparent;display:grid;place-items:center}.ctc .ic{width:18px;height:18px;stroke-width:3}.ctk[aria-pressed=true] .ctc{background:var(--navy);color:#fff}',
  '.cbar{display:flex;gap:8px;align-items:center;max-width:736px;margin:0 auto}.cbn{flex:1;min-width:0;text-align:left;min-height:48px;font-size:13px;color:var(--mut)}.cbn b{display:block;color:var(--ink);font-size:15px}.cbb{flex:none;min-height:48px;padding:0 16px;border-radius:12px;font-weight:700;font-size:15px;background:var(--navy);color:#fff;border:2px solid var(--navy)}.cbb.gh{background:#fff;color:var(--navy)}.cbb:disabled{opacity:.5}',
  '.cbh{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:-6px 0 4px}.cpt{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px;margin:6px 0 14px}.cpo{min-height:52px;border:1.5px solid var(--grey);border-radius:12px;font-weight:700;font-size:15px;background:#fff;padding:4px 6px}.cpc{display:block;font-size:12px;font-weight:600;color:var(--mut)}.cpo[aria-pressed=true]{border-color:var(--navy);background:var(--navy);color:#fff}.cpo[aria-pressed=true] .cpc{color:#dcdaf3}.cpo:disabled{opacity:.4}',
  '.cfoot{position:sticky;bottom:calc(-16px - env(safe-area-inset-bottom));display:flex;gap:8px;background:#fff;padding:10px 0 calc(16px + env(safe-area-inset-bottom));margin-bottom:calc(-16px - env(safe-area-inset-bottom));border-top:1px solid var(--line)}.cfoot .cbb{flex:1;padding:0 8px}',
  '.cpg{display:block;width:100%;height:auto;border:1px solid var(--line);border-radius:12px;margin:0 0 4px}.cpk{font-size:12px;color:var(--mut);text-align:center;margin:0 0 12px}.cbig{position:relative;height:min(42vh,460px);background:#eceef4;border-radius:14px;overflow:hidden;color:#9aa0b0;display:grid;place-items:center;margin:0 0 10px}.cbig .cim{object-fit:contain;background:#fff}',
  '.cfl1{display:flex;gap:8px;margin:0 0 8px}.cfl1 .in{flex:1;min-width:0;min-height:48px;padding:10px 14px}.cfx{flex:none;min-height:48px;padding:0 16px;border-radius:12px;border:1.5px solid var(--grey);background:#fff;color:var(--navy);font-weight:700}.cfx.on{border-color:var(--navy);background:#f1f0fb}.cch{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 4px}.czs{display:flex;flex-wrap:wrap;gap:2px 10px;margin-top:4px;font-size:12px;color:var(--mut);font-variant-numeric:tabular-nums}.czq{color:var(--ink);font-weight:700;margin-left:3px}',
  '@media (min-width:700px){.cgs{grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.modal.cmd .box{max-width:680px;border-radius:18px;margin-bottom:4vh}.cpgs{display:grid;grid-template-columns:1fr 1fr;gap:12px}}',
  '@media (min-width:1100px){#app.wide{max-width:1180px}.wide .cgs{grid-template-columns:repeat(6,minmax(0,1fr))}.wide .cft,.wide .seg{max-width:720px}}',
  '@media (prefers-reduced-motion:no-preference){.cim{transition:opacity .2s}}'
].join('') + '</style>');

const CI = { share: '<path d="M12 15V4M8 7.5L12 3.5l4 4M5 12v8h14v-8"/>', shirt: '<path d="M8.5 4L4 6.5 5.5 11l2-.8V20h9v-9.8l2 .8L20 6.5 15.5 4c-.6 1.6-1.8 2.4-3.5 2.4S9.1 5.6 8.5 4z"/>', pant: '<path d="M7 4h10l1.5 16H14L12 10l-2 10H5.5z"/>' };
const cic = k => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + CI[k] + '</svg>';
/* row: [0 design, 1 category, 2 product, 3 pattern, 4 fit, 5 MRP, 6 photo, 7 family, 8 fresh by size, 9 assorted by size or 0, 10 bottoms, 11 day it first came in, 12 item (place in ks), 13 was core]
   S.C = core list, S.F = fashion list; S.stv = 'f' while the fashion list is open */
const CB_ = [['Up to ₹700', 0, 700], ['₹701 to 1,000', 700, 1000], ['₹1,001 to 1,500', 1000, 1500], ['Above ₹1,500', 1500, 1e9]];
const canCat = u => !!u && !!(u.zone || u.owner || u.rs === 'mgr');
const catTc = s => String(s || '').toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
const catFa = () => S.stv === 'f';
const catO = () => catFa() ? S.F : S.C;
const catR = () => (catO() && catO().rows) || [];
const catIn = (o, d) => o && o.rows ? o.rows.find(r => r[0] === d) : undefined;
const catBy = d => catIn(S.C, d) || catIn(S.F, d);
const catCore = d => !!catIn(S.C, d);
const catHead = (i, bot) => { const p = String(((S.C && S.C.sizes) || (S.F && S.F.sizes) || [])[i] || '').split('/'); return p.length > 1 ? p[bot ? 1 : 0] : p[0]; };   // tops S M L, bottoms 28 30 32 (golden rule g36)
const catSz = r => r[8].map((v, i) => v > 0 ? catHead(i, r[10]) : '').filter(Boolean);
const catF0 = () => ({ t: '', f: [], z: [], m: [], q: '', n: 0, p: 0 });
const catF = () => catFa() ? S.ff || (S.ff = catF0()) : S.cf || (S.cf = catF0());
const catCut = () => { const d = new Date(todayIso() + 'T12:00:00'); d.setMonth(d.getMonth() - 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };   // 'since last month' = in the last month
const catNew = r => !!r[11] && r[11] >= catCut();
const catSet = r => [[1, 2, 3], [2, 3, 4], [3, 4, 5]].some(t => t.every(i => r[8][i] > 0));   // a set a shop can sell: M L XL, L XL 2XL, XL 2XL 3XL (bottoms 30 32 34 ...), as Fresh v assorted
const catFresh = r => r[8].some(v => v > 0);
/* one rule for the list and for the counts in the pick boxes; skip = the filter being picked now */
function catHit(r, F, skip) {
  if (!catFresh(r)) return false;
  if (F.q && !(r[0] + ' ' + r[1] + ' ' + r[2] + ' ' + r[3] + ' ' + r[4] + ' ' + r[7]).toUpperCase().includes(F.q.toUpperCase().trim())) return false;
  if (skip !== 'n' && F.n && !catNew(r)) return false;
  if (skip !== 'p' && F.p && !r[6]) return false;
  if (skip !== 't' && F.t) { const p = F.t.split('|'); if (r[1] !== p[0] || (p[1] && r[2] !== p[1])) return false; }
  if (skip !== 'f' && F.f.length && !F.f.includes(r[4])) return false;
  if (skip !== 'm' && F.m.length && !F.m.some(i => r[5] > CB_[i][1] && r[5] <= CB_[i][2])) return false;
  if (skip === 'z') return true;
  const set = () => catFa() || catSet(r);   // fashion: a broken set is shown too
  if (!F.z.length) return set();
  const want = F.z.filter(k => k[0] === (r[10] ? 'B' : 'T')); if (skip === 't' && !want.length) return set();   // changing from shirts to trousers: the shirt sizes come off
  return want.length > 0 && want.every(k => r[8][Number(k.slice(1))] > 0);
}
const catOrd = (a, b) => String(a[1]).localeCompare(b[1]) || String(a[2]).localeCompare(b[2]) || String(a[4]).localeCompare(b[4]) || String(a[7] || a[0]).localeCompare(b[7] || b[0]) || String(a[0]).localeCompare(b[0]);
const catPick = () => S.cp || (S.cp = []);
const catKeep = () => keep('cpick', catPick().slice());

/* ---------------------------------------------------------------- the list on this phone, then the newest quietly */
async function catFetch() {   // asks only 'is mine still the newest'; the full list comes only when it changed. Core first, then fashion, then the suggestions
  if (!S.sess || !canCat(S.sess.user) || S.catB) return false; S.catB = true; let ch = false;
  try {
    for (const [k, fn] of [['C', 'api_sapCat'], ['F', 'api_sapFash']]) {
      const had = S[k], o = await call(fn, had && had.rows ? had.v : ''); if (!o || !o.v || !S.sess) return ch;
      if (o.same) S[k].got = Date.now(); else { S[k] = Object.assign(o, { got: Date.now() }); ch = true; if (!had && S.tab === 'stock' && S.stv !== 'all' && !S.cur && !document.querySelector('.modal')) catalogue(); }
      S.cerr = ''; keep(k, S[k]);
    }
    if (ch) { S.cp = catPick().filter(d => { const r = catBy(d); return r && catFresh(r); }); catKeep(); }
    setTimeout(catQuiet, TEST ? 200 : 4000); await sugFetch(); return ch;
  } catch (e) { S.cerr = e.srv ? e.message : ''; return ch; } finally { S.catB = false; }
}
async function catQuiet() {   // small photos of the core list and of the newest fashion, so they can be shown without signal; a phone saving data waits until a photo is looked at
  const v = (S.C && S.C.v) + '|' + (S.F && S.F.v); if (S.catQ === v || !S.net || (navigator.connection && navigator.connection.saveData)) return; S.catQ = v;
  const pics = o => ((o && o.rows) || []).filter(r => r[6]), has = new Set(await DB.keys('thumbs').catch(() => [])), L = pics(S.C).concat(pics(S.F).sort((a, b) => a[11] < b[11] ? 1 : -1).slice(0, 400)).map(r => r[6]).filter(i => !has.has(i));
  for (let i = 0; i < L.length && S.sess && S.net; i += 24) { const r = await call('api_sapThumbs', L.slice(i, i + 24)).catch(() => null); if (!r) { S.catQ = ''; return; } for (const k of Object.keys(r)) await DB.put('thumbs', k, r[k]).catch(() => {}); }
}
/* big photos: phone's copy first; asked again after a week, in case a better one was taken into the same file */
async function catBig(ids, tick) {
  const out = {}, miss = [], old = [], now = Date.now(); let n = 0;
  for (const id of ids) { const h = await DB.get('thumbs', 'b:' + id).catch(() => null); if (h && h.s) { out[id] = h.s; if (now - h.t > 6048e5) old.push(id); if (tick) tick(++n, id, h.s); } else miss.push(id); }
  const get = async L => { for (let i = 0; i < L.length && S.net && S.sess; i += 8) { const r = await call('api_sapCatPics', L.slice(i, i + 8)).catch(() => null) || {};
    for (const k of Object.keys(r)) { out[k] = r[k]; DB.put('thumbs', 'b:' + k, { s: r[k], t: Date.now() }).catch(() => {}); if (tick) tick(++n, k, r[k]); } } };
  await get(miss); if (old.length) get(old);
  for (const id of miss) if (!out[id]) { const s = await DB.get('thumbs', id).catch(() => null); if (s) { out[id] = s; if (tick) tick(++n, id, s); } }   // no signal: the small copy
  return out;
}
let catObs, catT; const catWait = new Set();
function catPhotos(root) {   // a photo is fetched when its card comes near the screen
  const load = async () => { const ids = [...catWait]; catWait.clear(); await catBig(ids, (n, id, src) => document.querySelectorAll('img[data-big="' + id + '"]').forEach(im => catShow(im, src))); };
  if (catObs) catObs.disconnect();
  catObs = new IntersectionObserver(E => { E.forEach(e => { if (e.isIntersecting) { catObs.unobserve(e.target); catWait.add(e.target.dataset.big); } }); if (catWait.size) { clearTimeout(catT); catT = setTimeout(load, 60); } }, { rootMargin: '500px' });
  root.querySelectorAll('img[data-big]').forEach(im => { if (!im.classList.contains('cok')) catObs.observe(im); });
}
function catShow(im, src) { im.onload = () => { const k = im.naturalWidth / im.naturalHeight; if (k > .9 || k < .62) im.classList.add('fit'); im.classList.add('cok'); }; im.src = src; }   // a wide photo is shown whole, not cut

/* ---------------------------------------------------------------- the screen */
function catGroups(L) {   // [title, family key, rows]: a family's colours are one group, single designs of the same kind share one
  const G = [], by = {}, fam = {}; L.forEach(r => { if (r[7]) fam[r[7]] = (fam[r[7]] || 0) + 1; });
  L.slice().sort(catOrd).forEach(r => { const one = !(r[7] && fam[r[7]] > 1), k = one ? '1|' + r[1] + r[2] + r[4] : r[7]; if (!by[k]) { by[k] = [catTc(r[2]) + ' ' + r[4], !one, []]; G.push(by[k]); } by[k][2].push(r); });
  return G;
}
function catGroupsNew(L) {   // fashion, newest first: a family by its newest colour, single designs by kind and the month they came in
  const G = [], by = {}, fam = {}; L.forEach(r => { if (r[7]) fam[r[7]] = (fam[r[7]] || 0) + 1; });
  L.slice().sort((a, b) => a[11] < b[11] ? 1 : a[11] > b[11] ? -1 : catOrd(a, b)).forEach(r => { const one = !(r[7] && fam[r[7]] > 1), k = one ? '1|' + r[1] + r[2] + r[4] + String(r[11]).slice(0, 7) : r[7];
    if (!by[k]) { by[k] = [catTc(r[2]) + ' ' + r[4], !one, [], r[11]]; G.push(by[k]); } by[k][2].push(r); });
  return G;
}
const catMy = s => { const m = /^(\d{4})-(\d\d)/.exec(s || ''); return m ? MON[m[2] - 1] + ' ' + m[1] : ''; };
const catSizes = r => '<span class="czs">' + r[8].map((v, i) => v > 0 ? '<span>' + catHead(i, r[10]) + '<span class="czq">' + v + '</span></span>' : '').join('') + '</span>';   // the sizes left, with pieces
const catPic = r => r[6] ? '<span class="cci">' + cic(r[10] ? 'pant' : 'shirt') + '<img class="cim" data-big="' + esc(r[6]) + '" alt="' + esc(r[0]) + '"></span>' : '<span class="cci no">' + cic(r[10] ? 'pant' : 'shirt') + 'Photo to come</span>';
function catCard(r) {
  const on = catPick().includes(r[0]);
  return '<div class="ccd' + (on ? ' on' : '') + '" data-cd="' + esc(r[0]) + '"><button type="button" class="ccp" data-look="' + esc(r[0]) + '">' +
    catPic(r) +
    '<span class="cct"><span class="cc1"><span>' + esc(r[0]) + '</span><span>' + (r[5] ? rs(r[5]) : 'MRP –') + '</span></span>' + (catFa() ? catSizes(r) : '<span class="cc2">' + esc(catSz(r).join(' ')) + '</span>') + '</span></button>' +
    '<button type="button" class="ctk" data-tick="' + esc(r[0]) + '" aria-pressed="' + on + '" aria-label="Pick ' + esc(r[0]) + '"><span class="ctc">' + ico('ok') + '</span></button></div>';
}
function catGrid(L, n) {   // the first n cards, never cutting a family in two
  let k = 0, h = ''; for (const g of catFa() ? catGroupsNew(L) : catGroups(L)) { if (k >= n) break; k += g[2].length;
    h += '<div class="cgs"><div class="cgh"><span class="cgt">' + esc(g[0]) + '<span class="cgn">' + g[2].length + (g[1] ? ' colours' : g[2].length === 1 ? ' design' : ' designs') + (g[3] ? ' · ' + (g[1] ? dm(g[3]) + ' ' + g[3].slice(0, 4) : catMy(g[3])) : '') + '</span></span>' + (g[2].length > 1 ? '<button type="button" class="cga" data-all="' + esc(g[2].map(r => r[0]).join(',')) + '"></button>' : '') + '</div>' + g[2].map(catCard).join('') + '</div>'; }
  return [h, k];
}
function catSeg(on) {   // Core | Fashion | All stock (also on the All stock screen, app.js)
  const u = S.sess.user, b = (k, l) => '<button type="button" class="sgb" data-sg="' + k + '" aria-pressed="' + (on === k) + '">' + l + '</button>';
  return '<div class="seg" role="group" aria-label="Stock">' + b('', 'Core') + b('f', 'Fashion') + (u.zone || u.owner ? b('all', 'All stock') : '') + '</div>';
}
function catSegWire() { app().querySelectorAll('[data-sg]').forEach(b => b.onclick = () => { if (b.getAttribute('aria-pressed') === 'true') return; S.stv = b.dataset.sg; S.cn = 0; const c = S.cfor; go('stock'); if (c) S.cfor = c; }); }
function catalogue() {
  const F = catF(), fa = catFa(), O = catO(), all = catR(), L = all.filter(r => catHit(r, F)), A = fa ? L : L.filter(r => r[6]), B = fa ? [] : L.filter(r => !r[6]);
  const broken = fa || F.z.length ? 0 : all.filter(r => catFresh(r) && !catSet(r) && catHit(r, F, 'z')).length, ass = fa ? [] : all.filter(r => r[9]), any = F.t || F.f.length || F.z.length || F.m.length || F.q || F.n || F.p;
  const fb = (k, l, v) => '<button type="button" class="cfb' + (v ? ' on' : '') + '" data-cf="' + k + '"><span class="cfl">' + l + '</span><span class="cfv">' + esc(v || 'All') + '</span></button>';
  const tg = (k, l) => { const n = all.filter(r => (k === 'n' ? catNew(r) : r[6]) && catHit(r, F, k)).length; return !n && !F[k] ? '<span></span>' : '<button type="button" class="chip" data-tg="' + k + '" aria-pressed="' + !!F[k] + '">' + l + ' · ' + fmt(n) + '</button>'; };
  const zv = F.z.map(k => catHead(Number(k.slice(1)), k[0] === 'B')).join(' '), p = S.cfor && pty(S.cfor), nf = !!F.t + !!F.f.length + !!F.z.length + !!F.m.length + (F.p ? 1 : 0), open = !!S.cfo;
  const [ga, na] = catGrid(A, S.cn || 30), [gb, nb] = na >= A.length ? catGrid(B, Math.max(0, (S.cn || 30) - na)) : ['', 0], y = window.scrollY;
  page('Catalogue', p ? 'For ' + shortN(p) : fa ? 'Fashion, newest first' : 'Core designs in fresh stock', catSeg(fa ? 'f' : '') + (!O ? (S.cerr ? '<p class="sm att">' + esc(S.cerr) + '</p>' : S.net ? '<div class="cgs"><div class="skel" style="height:240px"></div><div class="skel" style="height:240px"></div></div><p class="sm mut">Bringing the catalogue onto this phone…</p>' : '<p class="sm mut">The catalogue comes the first time the phone is online.</p>') :
    '<div class="cfl1"><input class="in" id="cfq" type="search" placeholder="Find a design" aria-label="Find a design no., product or pattern" autocomplete="off" value="' + esc(F.q) + '"><button type="button" class="cfx' + (nf ? ' on' : '') + '" id="cfo" aria-expanded="' + open + '">Filter' + (nf ? ' · ' + nf : '') + '</button></div>' +
    (open ? '<div class="cft">' + fb('t', 'Type', F.t && catTc(F.t.split('|')[1] || F.t)) + fb('f', 'Fit', F.f.join(' ')) + fb('z', 'Size', zv) + fb('m', 'MRP', F.m.length > 1 ? F.m.length + ' bands' : F.m.length ? CB_[F.m[0]][0] : '') + '</div>' + (fa ? '<div class="cch">' + tg('p', 'With a photo') + '</div>' : '') : '') +
    '<div class="cch">' + tg('n', 'New since last month') + (any ? '<button type="button" class="lnk sm" id="cclr">Show all</button>' : '<span class="sm mut">' + fmt(L.length) + (L.length === 1 ? ' design' : ' designs') + '</span>') + '</div>' +
    ga + (gb ? '<div class="sec"><h3>Photo to come<small>' + B.length + ' · left out when you share</small></h3></div>' + gb : '') +
    (L.length ? '' : '<div class="sh"><p class="sm mut">No ' + (fa ? 'fashion' : 'core') + ' design in fresh stock matches. Take off a size, or tap Show all.</p></div>') +
    (na + nb < L.length ? '<button type="button" class="more" id="cmo">Show more · ' + fmt(L.length - na - nb) + ' left</button>' : '') +
    (O.asOn ? '<p class="xs mut">Fresh stock as on ' + dm(O.asOn) + '.</p>' : '') + (broken ? '<p class="xs mut">' + fmt(broken) + ' more have only a broken size set. Pick a size to see the ones that have it.</p>' : '') +
    (ass.length ? fold('cas', 'In assorted', ass.length + (ass.length === 1 ? ' design' : ' designs'), '<p class="xs mut">For you only: another price, so never in the catalogue or in what you share.</p>' + ass.slice().sort(catOrd).slice(0, 80).map(r => '<div class="row"><div class="m"><b>' + esc(r[0]) + '</b><span class="xs mut">' + esc(catTc(r[2]) + ' ' + r[4]) + ' · ' + esc(catPcs(r, 9)) + '</span></div><div class="r"><b>' + fmt(sum(r[9])) + ' pcs</b></div></div>').join(''), 0) : '')),
    '<div class="obar" id="cbar" hidden></div><div style="height:76px"></div>');
  app().classList.add('wide'); window.scrollTo(0, y); wireFold(); catPhotos(app()); catBar(); catSegWire();
  if ($('cfo')) $('cfo').onclick = () => { S.cfo = !S.cfo; catalogue(); };
  if ($('cmo')) $('cmo').onclick = () => { S.cn = (S.cn || 30) + 40; catalogue(); };
  if ($('cclr')) $('cclr').onclick = () => { S[fa ? 'ff' : 'cf'] = null; S.cn = 0; catalogue(); };
  if ($('cfq')) $('cfq').oninput = e => { F.q = e.target.value; S.cn = 0; const pos = e.target.selectionStart; catalogue(); const i = $('cfq'); i.focus(); try { i.setSelectionRange(pos, pos); } catch (x) { /* some phones refuse it */ } };
  app().querySelectorAll('[data-tg]').forEach(b => b.onclick = () => { F[b.dataset.tg] = F[b.dataset.tg] ? 0 : 1; S.cn = 0; catalogue(); });
  app().querySelectorAll('[data-cf]').forEach(b => b.onclick = () => catPickBox(b.dataset.cf));
  app().querySelectorAll('[data-look]').forEach(b => b.onclick = () => catLook(b.dataset.look));
  app().querySelectorAll('[data-tick]').forEach(b => b.onclick = () => catTick([b.dataset.tick], !catPick().includes(b.dataset.tick)));
  app().querySelectorAll('[data-all]').forEach(b => b.onclick = () => { const D = b.dataset.all.split(','); catTick(D, !D.every(d => catPick().includes(d))); });
  if (!O || Date.now() - (O.got || 0) > 600000) if (S.net && !S.catB && !S.cerr) catFetch().then(ch => { if ((ch || S.cerr) && S.tab === 'stock' && S.stv !== 'all' && !S.cur && !document.querySelector('.modal')) catalogue(); });
}
const catPcs = (r, k) => (r[k] || []).map((v, i) => v > 0 ? catHead(i, r[10]) + ' ' + v : '').filter(Boolean).join(' · ');
const CAT_MAX_ = 120;
function catTick(D, on) {   // only the cards touched change; the page stays where it is
  let P = catPick().filter(d => !D.includes(d)); if (on) { if (P.length + D.length > CAT_MAX_) return toast('At most ' + CAT_MAX_ + ' designs at a time.'); P = P.concat(D); }
  S.cp = P; catKeep(); buzz(8); catBar();
}
function catBar() {
  const P = catPick(), n = P.length, bar = $('cbar'); if (!bar) return; const R = P.map(catBy).filter(Boolean), np = R.filter(r => !r[6]).length, u = S.sess.user;
  document.querySelectorAll('[data-cd]').forEach(c => { const on = P.includes(c.dataset.cd); c.classList.toggle('on', on); c.querySelector('.ctk').setAttribute('aria-pressed', on); });
  document.querySelectorAll('[data-all]').forEach(b => { b.textContent = b.dataset.all.split(',').every(d => P.includes(d)) ? 'Take off' : 'Pick all'; });
  bar.hidden = !n; if (!n) return;
  bar.innerHTML = '<div class="cbar"><button type="button" class="cbn" id="cbx"><b>' + n + ' picked</b>' + (np ? np + ' without a photo' : 'Clear') + '</button>' + (u.zone || u.owner ? '<button type="button" class="cbb gh" id="cbo">Order</button>' : '') + '<button type="button" class="cbb" id="cbs">Share</button></div>';
  $('cbx').onclick = async () => { if (await ask('Clear the ' + n + ' picked?', 'The ticks come off. Nothing else changes.', 'Clear', 'Keep')) { S.cp = []; catKeep(); catBar(); } };
  $('cbs').onclick = catShare; if ($('cbo')) $('cbo').onclick = catOrder;
}
function catModal(html, wire) { const m = modal(html, wire); m.classList.add('cmd'); return m; }
const catTop = t => '<div class="cbh"><h2>' + t + '</h2><button type="button" class="lnk" data-x aria-label="Close">' + ico('x') + '</button></div>';

/* pick boxes: big buttons with how many designs each one gives */
function catPickBox(k) {
  const F = catF(), T = { t: 'Type', f: 'Fit', z: 'Size', m: 'MRP' }, R = catR();
  const body = () => {
    const base = R.filter(r => catHit(r, F, k)), n = R.filter(r => catHit(r, F)).length;
    const o = (v, l, c, on) => '<button type="button" class="cpo" data-v="' + esc(v) + '" aria-pressed="' + on + '"' + (c || on ? '' : ' disabled') + '>' + esc(l) + '<span class="cpc">' + fmt(c) + '</span></button>', grid = h => '<div class="cpt">' + h + '</div>';
    const uniq = i => [...new Set(R.filter(catFresh).map(r => r[i]))].filter(Boolean).sort(); let h = '';
    if (k === 't') h = grid(o('', 'All', base.length, !F.t)) + uniq(1).map(c => { const C = base.filter(r => r[1] === c), P = [...new Set(R.filter(r => r[1] === c && catFresh(r)).map(r => r[2]))].sort(); return '<p class="sm mut">' + esc(catTc(c)) + '</p>' + grid(o(c, 'All ' + catTc(c).toLowerCase(), C.length, F.t === c) + (P.length > 1 ? P.map(p => o(c + '|' + p, catTc(p), C.filter(r => r[2] === p).length, F.t === c + '|' + p)).join('') : '')); }).join('');
    if (k === 'f') h = grid(uniq(4).map(f => o(f, f, base.filter(r => r[4] === f).length, F.f.includes(f))).join(''));
    if (k === 'm') h = grid(CB_.map((b, i) => o(i, b[0], base.filter(r => r[5] > b[1] && r[5] <= b[2]).length, F.m.includes(i))).join(''));
    if (k === 'z') h = '<p class="sm mut">Shows designs that have every size you pick.</p>' + [['T', 'Tops', 0], ['B', 'Bottoms', 1]].map(q => { const Q = base.filter(r => (r[10] ? 1 : 0) === q[2]); if (!Q.length) return '';
      return '<p class="sm mut">' + q[1] + '</p>' + grid((catO().sizes || []).map((x, i) => [i, Q.filter(r => r[8][i] > 0).length]).filter(x => x[1] || F.z.includes(q[0] + x[0])).map(x => o(q[0] + x[0], catHead(x[0], q[2]), x[1], F.z.includes(q[0] + x[0]))).join('')); }).join('');
    return catTop(T[k]) + h + '<div class="cfoot"><button type="button" class="cbb gh" data-clr>Clear</button><button type="button" class="cbb" data-ok>Show ' + fmt(n) + (n === 1 ? ' design' : ' designs') + '</button></div>';
  };
  catModal(body(), function wire(m, close) {
    const re = () => { const b = m.querySelector('.box'), y = b.scrollTop; b.innerHTML = body(); b.scrollTop = y; wire(m, close); }, done = () => { close(); S.cn = 0; window.scrollTo(0, 0); catalogue(); };
    m.onclick = e => { if (e.target === m) done(); }; m.querySelector('[data-x]').onclick = done; m.querySelector('[data-ok]').onclick = done;
    m.querySelector('[data-clr]').onclick = () => { F[k] = k === 't' ? '' : []; re(); };
    m.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { const v = k === 'm' ? Number(b.dataset.v) : b.dataset.v; if (k === 't') { F.t = v; const x = v && R.find(r => r[1] === v.split('|')[0]); if (x) F.z = F.z.filter(z => z[0] === (x[10] ? 'B' : 'T')); } else F[k] = F[k].includes(v) ? F[k].filter(x => x !== v) : F[k].concat([v]); if (k === 'z') F.z.sort((a, b) => a[0] === b[0] ? a.slice(1) - b.slice(1) : a < b ? 1 : -1); re(); });
  });
}
/* one design, big: the salesman's own look (pieces and assorted) */
function catLook(d) {
  const r = catBy(d); if (!r) return; const Fm = r[7] ? (catCore(d) ? S.C : S.F).rows.filter(x => x[7] === r[7] && catFresh(x)) : [r], on = () => catPick().includes(d);
  catModal(catTop(esc(d)) + '<div class="cbig">' + cic(r[10] ? 'pant' : 'shirt') + (r[6] ? '<img class="cim" data-big="' + esc(r[6]) + '" alt="' + esc(d) + '">' : '') + '</div>' +
    (Fm.length > 1 ? '<div class="fam">' + Fm.map(x => '<button type="button" data-fd="' + esc(x[0]) + '" aria-current="' + (x[0] === d) + '">' + (x[6] ? '<img data-ph="' + esc(x[6]) + '" alt="">' : '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">') + esc(x[0]) + '</button>').join('') + '</div>' : '') +
    '<div class="due" style="padding:4px 0"><b>' + (r[5] ? rs(r[5]) : '–') + '</b><span>MRP · ' + esc(catTc(r[2]) + ' ' + r[4]) + (r[3] ? ' · ' + esc(catTc(r[3])) : '') + '</span></div>' + (catCore(d) ? '<span class="tag core">Core</span>' : r[11] ? '<p class="sm mut" style="margin:0">First came in ' + dm(r[11]) + ' ' + r[11].slice(0, 4) + '</p>' : '') +
    '<p class="xs mut" style="margin:6px 0 4px">' + (catCore(d) ? 'Only on your screen, never shared' : 'Pieces left; what you share shows only the sizes') + '</p><table class="t"><tbody><tr><td>Fresh</td><td>' + esc(catPcs(r, 8) || 'none') + '</td><td class="n"><b>' + fmt(sum(r[8])) + ' pcs</b></td></tr>' + (r[9] ? '<tr><td>Assorted</td><td>' + esc(catPcs(r, 9)) + '</td><td class="n">' + fmt(sum(r[9])) + ' pcs</td></tr>' : '') + '</tbody></table>' +
    '<div class="cfoot"><button type="button" class="cbb gh" data-one>' + (on() ? 'Take off' : 'Pick this one') + '</button>' + (Fm.length > 1 ? '<button type="button" class="cbb" data-fam>Pick all ' + Fm.length + ' colours</button>' : '') + '</div>',
  (m, close) => {
    m.querySelector('[data-x]').onclick = close; photos(m); const im = m.querySelector('.cbig img'); if (im) catBig([r[6]], (n, i, s) => catShow(im, s));
    m.querySelectorAll('[data-fd]').forEach(b => b.onclick = () => { close(); catLook(b.dataset.fd); });
    m.querySelector('[data-one]').onclick = () => { catTick([d], !on()); close(); };
    const f = m.querySelector('[data-fam]'); if (f) f.onclick = () => { catTick(Fm.map(x => x[0]), true); close(); };
  });
}

/* ---------------------------------------------------------------- share: look first, then WhatsApp (pictures or PDF) */
const catTitle = R => { const c = R.filter(r => catCore(r[0])).length; return c === R.length ? 'Core collection' : c ? 'Collection' : 'Fashion collection'; };
function catPages(R) {   // 4 to 6 designs a page, a family on one page where it fits, no page left with one or two
  const G = []; R.slice().sort(catOrd).forEach(r => { const g = G[G.length - 1]; if (g && r[7] && g[0][7] === r[7]) g.push(r); else G.push([r]); });
  const P = [[]]; G.forEach(g => { let c = P[P.length - 1]; if (c.length >= 4 && c.length + g.length > 6) P.push(c = []); g.forEach(r => { if (c.length === 6) P.push(c = []); c.push(r); }); });
  for (let i = P.length - 1; i > 0; i--) while (P[i].length < 4 && P[i - 1].length > 4) P[i].unshift(P[i - 1].pop());
  if (P.length > 1 && P[P.length - 1].length < 4) { const n = P.length, all = [].concat(...P); P.length = 0; for (let i = 0, k = 0; i < n; i++) { const t = Math.ceil((all.length - k) / (n - i)); P.push(all.slice(k, k + t)); k += t; } }
  return P.filter(p => p.length);
}
const catImg = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
/* one page as a picture, 1080 wide: logo, party, photo + design no. + MRP + sizes. Nothing else goes on it. */
function catDraw(R, img, o) {
  const W = 1080, M = 48, GP = 28, NV = '#393185', INK = '#121212', one = R.length === 1, cw = one ? W - 2 * M : (W - 2 * M - GP) / 2, ph = one ? 1120 : R.length > 4 ? 560 : 637, chip = 54;
  const c = document.createElement('canvas'), g = c.getContext('2d'), sans = (w, s) => { g.font = w + ' ' + s + 'px Montserrat,Arial,sans-serif'; }, zw = z => Math.max(chip, g.measureText(z).width + 20);
  sans(700, 24); const rowsZ = Math.max(...R.map(r => { let n = 1, x = 0; catSz(r).forEach(z => { const w = zw(z); if (x + w > cw + 1) { x = 0; n++; } x += w + 6; }); return n; })), th = 100 + rowsZ * 54, nr = Math.ceil(R.length / (one ? 1 : 2)), H = 200 + nr * (ph + th + 26) + 74;
  c.width = W; c.height = H; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic';
  const serif = s => { g.font = '600 ' + s + 'px Newsreader,Georgia,serif'; }, rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
  if (o.logo) g.drawImage(o.logo, M, 38, 226, 226 * o.logo.height / o.logo.width);
  g.textAlign = 'right'; g.fillStyle = NV; serif(52); g.fillText(o.title, W - M, o.party ? 82 : 104); if (o.party) { let s = 28; do sans(600, s--); while (g.measureText('For ' + o.party).width > 660 && s > 16); g.fillStyle = INK; g.fillText('For ' + o.party, W - M, 128); }
  g.fillStyle = NV; g.fillRect(M, 160, W - 2 * M, 4); g.textAlign = 'left';
  R.forEach((r, k) => {
    const last = !one && R.length % 2 && k === R.length - 1, x = last ? (W - cw) / 2 : M + (one ? 0 : k % 2) * (cw + GP), y = 200 + Math.floor(k / (one ? 1 : 2)) * (ph + th + 26), im = img[r[6]];
    g.save(); rr(x, y, cw, ph, 20); g.clip(); if (im) { const a = cw / im.width, b = ph / im.height, s = Math.max(a, b) / Math.min(a, b) < 1.3 ? Math.max(a, b) : Math.min(a, b); g.drawImage(im, x + (cw - im.width * s) / 2, y + (ph - im.height * s) / 2, im.width * s, im.height * s); }   // nearly the frame's shape: fills it; else shown whole
    g.restore(); g.strokeStyle = '#e6e9f0'; g.lineWidth = 2; rr(x + 1, y + 1, cw - 2, ph - 2, 20); g.stroke();
    g.fillStyle = INK; sans(700, 32); g.fillText(r[0], x, y + ph + 44); if (r[5]) { g.textAlign = 'right'; g.fillStyle = NV; sans(700, 32); g.fillText(rs(r[5]), x + cw, y + ph + 44); g.fillStyle = '#454a5a'; sans(500, 24); g.fillText('MRP', x + cw, y + ph + 78); g.textAlign = 'left'; }
    g.fillStyle = '#454a5a'; sans(500, 24); g.fillText(catTc(r[2]) + ' ' + r[4], x, y + ph + 78);
    let zx = x, zy = y + ph + 98; g.textAlign = 'center'; sans(700, 24); catSz(r).forEach(z => { const w = zw(z); if (zx + w > x + cw + 1) { zx = x; zy += 54; } g.strokeStyle = '#c9ccd4'; g.lineWidth = 2; rr(zx + 1, zy, w - 2, 46, 10); g.stroke(); g.fillStyle = INK; g.fillText(z, zx + w / 2, zy + 32); zx += w + 6; }); g.textAlign = 'left';
  });
  g.fillStyle = '#dfe2ea'; g.fillRect(M, H - 70, W - 2 * M, 2); g.fillStyle = '#454a5a'; sans(500, 22); g.fillText('Regency' + (o.asOn ? ' · sizes in stock on ' + o.asOn : ''), M, H - 28); if (o.n > 1) { g.textAlign = 'right'; g.fillText(o.i + ' / ' + o.n, W - M, H - 28); }
  return new Promise(ok => c.toBlob(b => { ok([b, W, H]); c.width = c.height = 0; }, 'image/jpeg', .88));
}
async function catPdf(P) {   // the same pages in one PDF, made on the phone (works without signal)
  const te = new TextEncoder(), out = [], at = []; let n = 0; const add = x => { const b = typeof x === 'string' ? te.encode(x) : x; out.push(b); n += b.length; }, obj = (i, s, b) => { at[i] = n; add(i + ' 0 obj\n' + s); if (b) { add('\nstream\n'); add(b); add('\nendstream'); } add('\nendobj\n'); };
  add('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Count ' + P.length + '/Kids[' + P.map((p, i) => (3 + i * 3) + ' 0 R').join(' ') + ']>>');
  for (let i = 0; i < P.length; i++) { const [b, w, h] = P[i], k = 3 + i * 3, pw = 595, ph = Math.round(595 * h / w), s = 'q ' + pw + ' 0 0 ' + ph + ' 0 0 cm /I Do Q', d = new Uint8Array(await b.arrayBuffer());
    obj(k, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + pw + ' ' + ph + ']/Resources<</XObject<</I ' + (k + 1) + ' 0 R>>>>/Contents ' + (k + 2) + ' 0 R>>');
    obj(k + 1, '<</Type/XObject/Subtype/Image/Width ' + w + '/Height ' + h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + d.length + '>>', d); obj(k + 2, '<</Length ' + s.length + '>>', te.encode(s)); }
  const x = n, c = 3 + P.length * 3; add('xref\n0 ' + c + '\n0000000000 65535 f \n' + at.slice(1).map(v => String(v).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer<</Size ' + c + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF');
  return new Blob(out, { type: 'application/pdf' });
}
async function catSend(files, text) {   // true = handed over, false = closed without sending
  if (navigator.canShare && navigator.canShare({ files: files })) { try { await navigator.share({ files: files, text: text }); return true; } catch (e) { return false; } }
  for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); await new Promise(z => setTimeout(z, 250)); URL.revokeObjectURL(a.href); }
  toast(files.length > 1 ? files.length + ' pictures saved in Downloads' : 'Saved in Downloads'); return true;
}
async function catShare() {
  const R0 = catPick().map(catBy).filter(r => r && catFresh(r)), W = R0.filter(r => r[6]), no = R0.length - W.length; if (!W.length) return toast(R0.length ? 'None of the picked designs has a photo yet.' : 'Pick designs first.');
  const u = S.sess.user, p0 = (S.cfor && pty(S.cfor)) || (S.ord && pty(S.ord.pc)); let made = null, run = 0, img = null, left = no, t, urls = [];
  catModal(catTop('Check, then share') + '<label class="xs mut" for="cpn">Party (its name goes on the page, and the app remembers what you shared)</label><input class="in" id="cpn" list="cpl" maxlength="60" autocomplete="off" value="' + esc(p0 ? shortN(p0) : '') + '" style="margin:4px 0 8px"><datalist id="cpl">' + (u.zone || u.owner ? P().map(p => '<option value="' + esc(shortN(p)) + '">').join('') : '') + '</datalist>' +
    '<p class="sm" id="cst" role="status">Bringing the photos…</p><div class="cpgs" id="cpv"></div><div class="cfoot"><button type="button" class="cbb gh" id="cpd" disabled>Send as PDF</button><button type="button" class="cbb" id="cpi" disabled>Send pictures</button></div>', (m, close0) => {
    const q = s => m.querySelector(s), free = () => { urls.forEach(x => URL.revokeObjectURL(x)); urls = []; }, close = () => { run++; free(); close0(); }, party = () => q('#cpn').value.trim();
    m.addEventListener('click', e => { if (e.target === m) { run++; free(); } }); q('[data-x]').onclick = close;
    const make = async () => {
      const my = ++run; q('#cpi').disabled = q('#cpd').disabled = true;
      if (!img) { const src = await catBig([...new Set(W.map(r => r[6]))], n => { if (my === run) q('#cst').textContent = 'Photo ' + n + ' of ' + W.length + '…'; }), im = {}; await Promise.all(Object.keys(src).map(async k => { im[k] = await catImg(src[k]); })); if (!img) img = im; }
      if (my !== run) return; const L = W.filter(r => img[r[6]]); left = R0.length - L.length; if (!L.length) { q('#cst').innerHTML = '<span class="att">The photos are not on this phone yet. Try again with internet.</span>'; img = null; return; }
      await Promise.all(['600 52px Newsreader', '700 32px Montserrat', '500 24px Montserrat'].map(f => document.fonts.load(f).catch(() => {}))); const logo = await catImg('icons/pan-america.png'), pg = catPages(L), out = [], O = S.C || S.F, asOn = O.asOn ? dm(O.asOn) : '', title = catTitle(L);
      for (let i = 0; i < pg.length; i++) { q('#cst').textContent = 'Making page ' + (i + 1) + ' of ' + pg.length + '…'; out.push(await catDraw(pg[i], img, { logo: logo, title: title, party: party(), asOn: asOn, i: i + 1, n: pg.length })); if (my !== run) return; }
      const pdf = await catPdf(out); if (my !== run) return; free(); const nm = (title + (party() ? ' - ' + party() : '')).replace(/[\\/:*?"<>|]+/g, ' ');
      made = { pics: out.map((b, i) => new File([b[0]], nm + (out.length > 1 ? ' ' + (i + 1) : '') + '.jpg', { type: 'image/jpeg' })), pdf: [new File([pdf], nm + '.pdf', { type: 'application/pdf' })], n: L.length, title: title, ds: L.map(r => r[0]) };
      urls = made.pics.map(f => URL.createObjectURL(f)); q('#cpv').innerHTML = urls.map((s, i) => '<div><img class="cpg" src="' + s + '" width="' + out[i][1] + '" height="' + out[i][2] + '" alt="Page ' + (i + 1) + '"><p class="cpk">Page ' + (i + 1) + ' of ' + urls.length + '</p></div>').join('');
      q('#cst').innerHTML = '<b>' + L.length + (L.length === 1 ? ' design' : ' designs') + '</b> on ' + out.length + (out.length === 1 ? ' page' : ' pages') + (left ? ' · <span class="att">' + left + ' left out, no photo yet</span>' : ''); q('#cpi').disabled = q('#cpd').disabled = false;
    };
    const send = k => async () => { if (!made) return; const b = q(k === 'pdf' ? '#cpd' : '#cpi'); b.disabled = true; const ok = await catSend(made[k], 'Pan America ' + made.title.toLowerCase() + (party() ? ' for ' + party() : '') + ' · ' + made.n + (made.n === 1 ? ' design' : ' designs')); b.disabled = false; const who = ok ? sugShared(party(), p0, made.ds) : ''; toast(ok ? 'Shared ✓' + (who ? ' · kept on ' + who + '\'s page' : '') : 'Closed without sending.'); };
    q('#cpi').onclick = send('pics'); q('#cpd').onclick = send('pdf'); q('#cpn').oninput = () => { q('#cpi').disabled = q('#cpd').disabled = true; run++; clearTimeout(t); t = setTimeout(make, 500); }; make();
  });
}

/* ---------------------------------------------------------------- the ticked list into an order */
function catK(d) { const r = catBy(d); return r && catFresh(r) ? [r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], catCore(d) ? 1 : 0, 0, r[8]] : null; }   // as a Stock row, for a design the stock list does not hold (no photo yet)
function catOrder(from, note) {   // from = designs shared with this party earlier (sug.js); else the ticked ones
  if (!S.D || !S.D.sales) return toast('Your parties come the first time the phone is online.');
  const D = Array.isArray(from) ? from : null, R = (D || catPick()).map(catBy).filter(r => r && catFresh(r)), F = D ? catF0() : catF(); if (!R.length) return toast(D ? 'None of them is in fresh stock any more.' : 'Pick designs first.');
  const want = r => { const z = F.z.filter(k => k[0] === (r[10] ? 'B' : 'T')).map(k => Number(k.slice(1))); return z.length ? z : r[8].map((v, i) => i); }, line = (r, n) => { const w = want(r); return r[8].map((v, i) => w.includes(i) ? Math.min(n, v) : 0); }, tot = n => sum(R.map(r => sum(line(r, n))));
  const have = D ? pty(S.cfor) : S.ord ? pty(S.ord.pc) : S.cfor ? pty(S.cfor) : null;
  const step2 = p => catModal(catTop('Order for ' + esc(shortN(p))) + '<p class="sm mut">' + (note ? esc(note) + ' ' : R.length + (R.length === 1 ? ' design. ' : ' designs. ')) + 'How many of each size in stock? You can change any of them after.</p><div class="cpt">' +
    [1, 2, 3].map(n => '<button type="button" class="cpo" data-q="' + n + '">' + n + ' each<span class="cpc">' + fmt(tot(n)) + ' pcs</span></button>').join('') + '</div><button type="button" class="btn ghost" data-q="0">I will type the pieces</button><div class="acts"><button type="button" class="btn ghost" data-p2>Another party</button></div>', (m, close) => {
    m.querySelector('[data-x]').onclick = close; m.querySelector('[data-p2]').onclick = () => { close(); step1(); };
    m.querySelectorAll('[data-q]').forEach(b => b.onclick = async () => { close(); const n = Number(b.dataset.q);
      if (S.ord && S.ord.pc !== p[0]) { if (S.ord.lines.length && !(await ask('An order is open', 'The order for ' + S.ord.party + ' has ' + S.ord.lines.length + ' design(s) and is not sent yet. Drop it and start this one?', 'Drop it, start new', 'Go to that order'))) return go('order'); S.ord = null; }
      if (!S.ord) S.ord = { pid: pid('P'), pc: p[0], party: p[1], di: p[9] || 0, note: '', lines: [], z: myZones().length > 1 ? curZone() : 0 };
      if (n) R.forEach(r => { if (S.ord.lines.some(l => l.d === r[0])) return; const k = des(r[0]); S.ord.lines.push({ d: r[0], a: 0, m: r[5], f: r[4], dp: (k && k[9]) || 0, sz: line(r, n), ph: r[6] }); });   // a design already in the order keeps its pieces
      S.ord.pk = R.map(r => r[0]); keepOrd(); if (!D) { S.cp = []; catKeep(); } S.osv = ''; S.sq = ''; S.sf = '✓'; if (n) { S.tab = 'order'; window.scrollTo(0, 0); review(); } else go('order'); });
  });
  const step1 = () => catModal(catTop('Order for which party?') + '<input class="in" id="cq" placeholder="Find a party or town" autocomplete="off" style="margin:4px 0"><div id="cql"></div>', (m, close) => {
    const show = () => { const q = m.querySelector('#cq').value.trim().toUpperCase(); m.querySelector('#cql').innerHTML = P().filter(p => !q || (p[0] + ' ' + p[1] + ' ' + p[2]).toUpperCase().includes(q)).slice(0, 40).map(p => '<button type="button" class="row" data-o="' + esc(p[0]) + '"><div class="m"><b>' + esc(shortN(p)) + '</b><span class="xs mut">' + esc(p[2] || '') + '</span></div>' + ico('go') + '</button>').join('') || '<p class="sm mut">No party matches.</p>';
      m.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { close(); step2(pty(b.dataset.o)); }); };
    m.querySelector('[data-x]').onclick = close; m.querySelector('#cq').oninput = show; show(); });
  if (have) step2(have); else step1();
}
