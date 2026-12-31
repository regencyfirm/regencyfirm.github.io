/* Regency Fair, booking (owner 29 Dec 2026: 'Scan, set, next'): scan the tag, one tap books its usual size set, the camera opens for the next.
   On the screen: the party's running total, the design, its set, one big button. Everything else is one tap away.
   Also here: check and save, the order copy for WhatsApp, and changing or cancelling an order already taken on this phone.
   Loaded before app.js (which holds the store, the helpers and the sending); everything here is called after both are in. */
'use strict';
document.head.insertAdjacentHTML('beforeend', '<style>' + [
  '.run{position:sticky;top:calc(61px + env(safe-area-inset-top));z-index:15;display:block;width:100%;background:#fff;border-bottom:1px solid var(--line);padding:7px 14px 10px;text-align:left}body.prac .run{top:calc(87px + env(safe-area-inset-top))}',
  '.rung{display:grid;grid-template-columns:1fr 1.35fr .8fr}.runf{font-size:12px;color:var(--mut)}.runf b{display:block;font-size:20px;line-height:1.2;color:var(--ink);font-variant-numeric:tabular-nums}.runf+.runf{border-left:1px solid var(--line);padding-left:12px}',
  '.runt{display:flex;align-items:center;gap:8px;margin-top:7px;font-size:12px;color:var(--mut)}.runt .meter{flex:1;margin:0;height:6px}',
  '.dhd{display:flex;gap:14px;align-items:center;padding:12px 0 10px}.dph{width:112px;height:140px;border-radius:14px;object-fit:cover;background:var(--band);flex:none}.dno{font-size:27px;font-weight:700;letter-spacing:.01em;line-height:1.1;font-variant-numeric:tabular-nums}.dmr{font-size:19px;font-weight:700;margin-top:6px}',
  '.szs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px}.szc{background:var(--band);border-radius:12px;text-align:center;padding:7px 0 6px;font-size:12px;color:var(--mut)}.szc b{display:block;font-size:14px;color:var(--navy)}.szc i{display:block;font-style:normal;font-size:24px;font-weight:700;line-height:1.15;color:var(--ink);font-variant-numeric:tabular-nums}.szc.low{background:var(--ambg);color:var(--amb)}',
  '.stp{display:flex;align-items:center;gap:8px;min-height:60px}.stp .m{flex:1;min-width:0;font-size:14px;color:var(--mut)}.stp .m b{display:block;font-size:16px;color:var(--ink)}.stb{width:48px;height:48px;border-radius:14px;border:1.5px solid var(--navy);color:var(--navy);background:#fff;font-size:26px;font-weight:600;line-height:1;flex:none}.stb:active{background:#ecebf8}.stb[disabled]{border-color:var(--line);color:var(--grey)}.stn{width:44px;text-align:center;font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;flex:none}.stn small{display:block;font-size:12px;font-weight:600;color:var(--mut);line-height:1}',
  '.clr{display:flex;align-items:center;gap:8px;border-top:1px solid var(--line);padding:7px 0}.clr:first-child{border-top:0}.clp{display:flex;align-items:center;gap:10px;flex:1;min-width:0;text-align:left;min-height:52px;padding:0}.clp b{display:block;font-size:15px}.cli{width:42px;height:52px;border-radius:9px;object-fit:cover;background:var(--band);flex:none}',
  '.shh{font-size:14px;font-weight:700;margin:0;padding:12px 0 4px}.dlk{display:flex;justify-content:space-between;border-top:1px solid var(--line)}.dlk .lnk{font-size:14px}',
  '.big1{flex:1;min-height:64px;border-radius:18px;background:var(--navy);color:#fff;font-size:19px;font-weight:700;line-height:1.15;padding:8px}.big1 small{display:block;font-size:13px;font-weight:500;opacity:.85;margin-top:2px}.big1:active{background:var(--navy2)}.big1[disabled]{opacity:.5}.sid{width:64px;min-height:64px;border-radius:18px;border:1.5px solid var(--line);background:#fff;color:var(--navy);font-size:12px;font-weight:600;flex:none;padding:0}.sid .ic{margin:0 auto 3px}',
  '.cam{background:#111}.cam video{position:absolute;inset:0;height:100%}.cmt{position:relative;z-index:1;background:#fff;padding:calc(10px + env(safe-area-inset-top)) 14px 10px;border-radius:0 0 18px 18px}.cmb{display:flex;align-items:center;gap:8px;border-top:1px solid var(--line);margin-top:8px;padding-top:6px;font-size:14px;font-weight:600;color:var(--grn)}.cmb span{flex:1}',
  '.cam .frame{left:7%;right:7%;top:42%;height:20%;box-shadow:0 0 0 999px rgba(18,18,18,.28)}.cmh{position:absolute;left:0;right:0;top:64%;text-align:center;color:#fff;font-size:15px;font-weight:600}.cam .acts{position:absolute;left:0;right:0;bottom:env(safe-area-inset-bottom);margin:0}.cam .acts .btn{margin:0;background:#fff;color:var(--navy);border:0}.cam[hidden]{display:none}',
  '.sh.don{text-align:center;padding:18px 14px 16px}.don .tick{width:56px;height:56px;border-radius:50%;background:var(--grng);color:var(--grn);display:grid;place-items:center;margin:0 auto 10px}.don .tick .ic{width:30px;height:30px;stroke-width:2.4}.cpy{display:block;width:100%;border-radius:12px;border:1px solid var(--line);margin:0 0 10px;background:#fff}.sh.cpw{min-height:180px;padding:12px 14px 2px}'
].join('') + '</style>');

/* ---------------------------------------------------------------- change only what differs: a tap under way is never lost to a redraw */
function morph(el, html) { const t = document.createElement('div'); t.innerHTML = html; morphIn(el, t); el.querySelectorAll('img[data-th]').forEach(i => { if (!i.dataset.ok) { i.dataset.ok = 1; thumb(i, i.dataset.th); } }); }
function morphIn(a, b) {
  const B = [...b.childNodes]; B.forEach((n, i) => { const o = a.childNodes[i];
    if (!o) return a.appendChild(n); if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.dataset && (o.dataset.th !== n.dataset.th || o.dataset.k !== n.dataset.k))) return a.replaceChild(n, o);
    if (n.nodeType === 3) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; } if (o.nodeName === 'IMG') return;
    [...n.attributes].forEach(x => { if (o.getAttribute(x.name) !== x.value) o.setAttribute(x.name, x.value); }); [...o.attributes].forEach(x => { if (!n.hasAttribute(x.name)) o.removeAttribute(x.name); }); morphIn(o, n); });
  while (a.childNodes.length > B.length) a.removeChild(a.lastChild);
}

/* ---------------------------------------------------------------- the order screen */
const lineOf = d => S.ord && S.ord.lines.find(l => l.d === d);
const qAll = l => l ? l.q.map((v, i) => v + l.ex[i] + l.bo[i]) : z9();
const setsIn = l => { const s = l && setOf(l.d, l.fit), q = qAll(l), t = sum(q); return !t ? 0 : s && sum(s) && !rcOf(l) ? t / sum(s) : -1; };   // whole sets booked; -1 = sizes changed by hand
const isFresh = () => !!(S.ord && S.ord.cur && S.fresh === S.ord.cur && !linePcs(lineOf(S.ord.cur)));   // just scanned, nothing booked yet: the set is offered
let FAMX = null, FAMO = null;
function colours(d) {   // the other colours of the same Royalex design that are in this fair
  if (PR.on || !S.F.fam || !S.F.fam[d]) return []; if (FAMO !== S.F.fam) { FAMO = S.F.fam; FAMX = {}; Object.keys(FAMO).forEach(x => (FAMX[FAMO[x]] = FAMX[FAMO[x]] || []).push(x)); }
  return (FAMX[S.F.fam[d]] || []).filter(x => x !== d && stOf(x)).sort();
}
function runHtml(o) {   // the party's running total
  const L = o.lines.filter(l => linePcs(l)).length, p = PR.on || !o.code ? null : party(o.code), tg = p ? p[4] : 0, bk = p ? bookedOf(o.code) : 0, pc = tg ? Math.round(100 * bk / tg) : 0;
  return '<div class="rung"><div class="runf"><b id="rpcs">' + fmt(ordPcs(o)) + '</b>pieces</div><div class="runf"><b id="rrs">' + rs(ordRs(o)) + '</b>MRP value</div><div class="runf"><b id="rdes">' + L + '</b>design' + (L === 1 ? '' : 's') + '</div></div>' +
    (tg ? '<div class="runt"><div class="meter ' + (pc >= 100 ? 'grn' : '') + '"><i style="width:' + Math.min(100, pc) + '%"></i></div><span>' + pc + '% of target ' + fmt(tg) + '</span></div>' : '');
}
function orderScreen(carry) {
  S.view = 'order'; const o = S.ord;
  app().innerHTML = topBar(o.party, PR.on ? pt('prac') + ' · ' + pt('card', prShow(o.prac)) : (o.test ? 'TEST, counts nowhere' : o.edit ? 'Changing order ' + (o.edit.no || '') : o.code + (o.exec ? ' · ' + o.exec : '')), '<button type="button" class="lnk" id="oback" aria-label="Back">' + ico('back') + '</button>', '<button type="button" class="lnk" id="orev">Review</button>') +
    '<button type="button" class="run" id="omet" aria-label="This party: target and last fair"></button><div class="wrap">' + (carry ? '<div class="banner" id="ocarry"><span style="flex:1">This order was open' + (o.cur ? ' at ' + esc(o.cur) : '') + '. Nothing was lost.</span><button type="button" class="lnk" id="ocx" aria-label="Close">' + ico('x') + '</button></div>' : '') +
    '<div id="odes"></div><div class="pad"></div></div><div class="bar"><div class="in2"><div class="row" id="obar"></div></div></div>';
  pill(); $('oback').onclick = () => { camOff(); (PR.on ? prHome : home)(); }; $('orev').onclick = () => { camOff(); review(); }; $('omet').onclick = partySheet;
  if ($('ocx')) $('ocx').onclick = () => $('ocarry').remove();
  const D = $('odes'); D.addEventListener('click', bookTap); wireTiles(D); $('obar').addEventListener('click', bookTap);
  design(); totals();
}
function totals() { const o = S.ord, m = $('omet'); if (!o || !m) return; morph(m, runHtml(o)); const c = $('crun'); if (c) morph(c, runHtml(o)); }
function partySheet() {   // one tap on the total: target, booked, last fair
  if (PR.on) return; const o = S.ord, p = party(o.code) || [o.code, o.party, 0, o.exec, 0, 0, 0], bk = bookedOf(o.code), tg = p[4];
  modal('<h2>' + esc(o.party) + '</h2><div class="tri3"><div class="runf"><b>' + (tg ? fmt(tg) : '–') + '</b>target</div><div class="runf"><b>' + fmt(bk) + '</b>booked at this fair</div><div class="runf"><b>' + fmt(p[6]) + '</b>last fair</div></div>' + lastHtml(o) + '<div class="acts"><button type="button" class="btn" data-c>Back to the order</button></div>', (m, close) => { m.querySelector('[data-c]').onclick = close; });
}
function lastHtml(o) {   // what this party took at the last fair
  if (PR.on) return ''; const L = (S.F.last || {})[o.code]; if (!L) return '<p class="sm mut">No order at an earlier fair in the app.</p>';
  const G = {}; L.lines.forEach(l => { const k = grpOf(l[0]) + ' · ' + (l[1] || '–'); G[k] = (G[k] || 0) + sum(l[2]); });
  return '<p class="shh">Last fair, ' + esc(dmy(L.date)) + '</p><table class="t"><tbody>' + Object.keys(G).sort((a, b) => G[b] - G[a]).map(k => '<tr><td>' + esc(k) + '</td><td class="n">' + fmt(G[k]) + '</td></tr>').join('') + '</tbody></table>' +
    '<details class="fold2"><summary>Design by design</summary><div class="sm" style="max-height:32vh;overflow:auto">' + L.lines.map(l => '<div style="padding:5px 0;border-top:1px solid var(--line)"><b>' + esc(l[0]) + '</b> ' + esc(l[1]) + ' · ' + szTxt(l[0], l[2]) + ' = ' + sum(l[2]) + '</div>').join('') + '</div></details>';
}
const leftTxt = (d, L) => { const k = kind(d); if (k === 'nf') return 'not in the fair list'; if (k === 'ao') return 'as order, no limit'; if (!L) return ''; const n = sum(L.map(x => Math.max(0, x))); return n ? fmt(n) + ' left' : k === 'std' ? 'sold out' : 'extra booking'; };
function stepHtml(d, big) {   // − sets +
  const l = lineOf(d), fresh = big && isFresh(), n = fresh ? 1 : setsIn(l), set = setOf(d, l ? l.fit : (stOf(d) || [])[1]), has = fresh || n;
  return '<button type="button" class="stb" data-st="-1" data-d="' + esc(d) + '" aria-label="One set less of ' + esc(d) + '"' + (has && set ? '' : ' disabled') + '>−</button><span class="stn">' + (n < 0 ? linePcs(l) + '<small>pcs</small>' : n) + '</span><button type="button" class="stb" data-st="1" data-d="' + esc(d) + '" aria-label="One set more of ' + esc(d) + '"' + (set ? '' : ' disabled') + '>+</button>';
}
function tilesHtml(d, l, idx, L) {
  const k = kind(d); return '<div class="tiles" id="otiles"' + (idx.length === 4 || idx.length === 2 ? ' style="grid-template-columns:1fr 1fr"' : '') + '>' + idx.map(i => {
    const n = l.q[i] + l.ex[i] + l.bo[i], lf = L ? L[i] : null, out = (k === 'std' || k === 'nf') && lf != null && lf <= 0, exS = (k === 'core' || k === 'extra') && lf != null && lf <= 0;
    return '<button type="button" class="tile' + (n ? ' has' : '') + (out ? ' out' : '') + (exS || l.ex[i] ? ' ex' : '') + '" data-i="' + i + '" aria-label="' + lbl(d, i) + ', ' + n + ' booked"><span class="s">' + lbl(d, i) + '</span><span class="q">' + (n || '') + '</span><span class="l">' + (k === 'ao' ? 'as order' : lf == null ? '' : out ? 'none left' : exS ? 'extra' : lf + ' left') + '</span>' +
      (n ? '<span class="mn" data-m="1" role="button" aria-label="One less ' + lbl(d, i) + '">−</span>' : '') + (l.bo[i] ? '<span class="bo">BO ' + l.bo[i] + '</span>' : '') + '</button>'; }).join('') + '</div>';
}
function design() {
  const o = S.ord, box = $('odes'), bar = $('obar'); if (!box || !o) return;
  if (!o.cur || !lineOf(o.cur)) {
    morph(box, '<div class="sh" data-k="first" style="text-align:center;padding:34px 16px"><h2>' + (o.lines.some(l => linePcs(l)) ? 'Scan the next tag' : 'Scan the first tag') + '</h2><p class="mut sm" style="margin:6px 0 0">' + (PR.on ? pt('listen') : 'One tap books its usual size set.') + '</p></div>');
    morph(bar, '<button type="button" class="sid" data-a="type">' + ico('key') + 'Type</button><button type="button" class="big1" data-a="scan">Scan a tag</button>'); return;
  }
  const d = o.cur, l = lineOf(d), r = stOf(d), k = kind(d), set = setOf(d, l.fit), L = leftOf(d), orig = r ? r[6] : z9(), fresh = isFresh(), q = fresh ? (set || z9()) : qAll(l), C = colours(d), n = setsIn(l), last = PR.on ? null : lastFor(o.code, d);
  let idx = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(i => orig[i] > 0 || (set && set[i] > 0) || q[i]); if (!idx.length) idx = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  const strip = '<div class="szs">' + idx.map(i => { const lf = L ? Math.max(0, L[i]) : null, low = lf != null && k !== 'ao' && (fresh ? q[i] > lf : l.bo[i] || l.ex[i]); return '<div class="szc' + (low ? ' low' : '') + '"><b>' + lbl(d, i) + '</b><i>' + (q[i] || '·') + '</i>' + (k === 'ao' || lf == null ? '' : lf || k === 'std' || k === 'nf' ? lf + ' left' : 'extra') + '</div>'; }).join('') + '</div>';
  const chips = (k === 'nf' ? '<span class="tag red">Not in this fair</span>' : '') + (!PR.on && S.F.rdy && S.F.rdy[d] ? '<span class="tag rdy">Ready ' + fmt(S.F.rdy[d]) + ' pcs</span>' : '') + (sum(l.bo) ? '<span class="tag amb">Back-order ' + sum(l.bo) + '</span>' : '') + (sum(l.ex) ? '<span class="tag amb">Extra ' + sum(l.ex) + '</span>' : '');
  morph(box, '<div class="sh" data-k="' + esc(d) + '"><div class="dhd"><img class="dph" data-th="' + esc(d) + '" alt=""><div style="min-width:0"><div class="dno">' + esc(d) + '</div><div class="sm mut" style="margin-top:4px">' + esc(cap(grpOf(d))) + ' ' + esc(l.fit || '') + '</div>' + (mrpOf(d) ? '<div class="dmr">' + rs(mrpOf(d)) + '</div>' : '') + '<div>' + chips + '</div></div></div>' +
    (S.szOpen || !set ? tilesHtml(d, l, idx, L) + '<p class="xs mut" style="margin:8px 0 0">Tap = one more. Hold = type the number.</p>' : strip) +
    '<div class="stp"><div class="m"><b>' + (n < 0 && !fresh ? 'Own sizes' : 'Sets') + '</b>' + (fresh ? sum(set) : linePcs(l)) + ' pcs' + (fresh ? '' : ' booked') + '</div>' + stepHtml(d, true) + '</div>' +
    '<div class="dlk"><button type="button" class="lnk" data-a="sizes" aria-expanded="' + !!S.szOpen + '">' + (S.szOpen ? 'Sizes done' : 'Change sizes') + '</button><button type="button" class="lnk" data-a="more">More</button></div></div>' +
    (C.length ? '<div class="sh" data-k="c' + esc(S.F.fam[d]) + '"><p class="shh">Other colours</p>' + C.map(x => '<div class="clr" data-k="' + esc(x) + '"><button type="button" class="clp" data-a="colour" data-d="' + esc(x) + '"><img class="cli" data-th="' + esc(x) + '" alt=""><span><b>' + esc(x) + '</b><span class="xs mut">' + esc(leftTxt(x, leftOf(x))) + '</span></span></button>' + stepHtml(x) + '</div>').join('') + '</div>' : ''));
  if (last) S.lastTx = 'Last fair: ' + sum(last.q) + ' pcs, ' + szTxt(d, last.q) + (last.via ? ' (another colour: ' + last.via + ')' : ''); else S.lastTx = PR.on ? '' : 'Last fair: this party did not take it.';
  morph(bar, fresh ? '<button type="button" class="sid" data-a="skip">' + ico('go') + 'Skip</button>' + (set ? '<button type="button" class="big1" data-a="book">Book 1 set<small>' + sum(set) + ' pcs, then the next tag</small></button>' : '<button type="button" class="big1" disabled>Tap the sizes</button>')
    : '<button type="button" class="sid" data-a="type">' + ico('key') + 'Type</button><button type="button" class="big1" data-a="scan">Scan next tag</button>');
}
const cap = s => String(s || '').toLowerCase().replace(/(^|[\s/·-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
let tapping = Promise.resolve();
function bookTap(e) {
  const b = e.target.closest('[data-a],[data-st]'); if (!b || b.disabled || !S.ord) return; const a = b.dataset.a;
  if (b.dataset.st) { const d = b.dataset.d, n = +b.dataset.st; tapping = tapping.then(() => step(d, n)).catch(() => {}); return; }
  if (a === 'book') { if (S.booking) return; S.booking = 1; tapping = tapping.then(bookNext).catch(() => {}).then(() => { S.booking = 0; }); return; }
  if (a === 'scan') return scan(); if (a === 'type') return typeBox(); if (a === 'skip') { S.fresh = null; dropEmpty(); return scan(); }
  if (a === 'colour') return pick(b.dataset.d, b.dataset.d, '');
  if (a === 'sizes') { S.szOpen = !S.szOpen; if (S.szOpen) tapping = tapping.then(commit).catch(() => {}); return design(); }
  if (a === 'more') return moreSheet();
}
function moreSheet() {
  const o = S.ord, d = o.cur, l = lineOf(d), k = kind(d), u = UNDO.length;
  modal('<h2>' + esc(d) + '</h2>' + (S.lastTx ? '<p class="sm">' + esc(S.lastTx) + '</p>' : '') + (k === 'core' || k === 'extra' ? '<p class="sm mut">Extra booking is allowed when the stock is finished' + (stOf(d)[7] > 0 ? ', up to ' + stOf(d)[7] + ' pcs' : '') + '.</p>' : k === 'ao' ? '<p class="sm mut">Made as ordered: no limit.</p>' : '') +
    '<button type="button" class="more1" data-x="type">' + ico('key') + 'Type a tag number</button><button type="button" class="more1" data-x="undo"' + (u ? '' : ' disabled') + '>' + ico('ret') + 'Undo the last change</button><button type="button" class="more1" data-x="rm"' + (linePcs(l) ? '' : ' disabled') + '>' + ico('x') + 'Take this design off the order</button><div class="acts"><button type="button" class="btn" data-c>Close</button></div>',
    (m, close) => { m.querySelector('[data-c]').onclick = close; m.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { close(); const x = b.dataset.x; if (x === 'type') typeBox(); else if (x === 'undo') undo(); else { snap(); l.q = z9(); l.ex = z9(); l.bo = z9(); keepOrd(); design(); totals(); toast(d + ' taken off', undo); } }); });
}
async function commit() {   // the set on offer becomes booked the moment anything is touched
  if (!isFresh()) return true; const s = setOf(S.ord.cur, lineOf(S.ord.cur).fit); S.fresh = null; if (s && sum(s)) await addMany(s); return linePcs(lineOf(S.ord.cur)) > 0;
}
async function step(d, n) {
  const o = S.ord, fresh = isFresh(); if (d === o.cur && fresh && n < 0) { S.fresh = null; return design(); }   // 'not this colour'
  if (fresh) await commit(); let l = lineOf(d); const r = stOf(d), s = setOf(d, l ? l.fit : r && r[1]); if (!s) return;
  if (!l) { l = newLine(d, d, ''); o.lines.push(l); }
  if (n > 0) return addMany(s, d);
  snap(); s.forEach((k, i) => { for (let t = k; t > 0 && l.q[i] + l.ex[i] + l.bo[i]; t--) { if (l.bo[i]) l.bo[i]--; else if (l.ex[i]) l.ex[i]--; else l.q[i]--; } }); buzz(15); keepOrd(); design(); totals();
}
async function bookNext() {
  const d = S.ord.cur; if (!(await commit())) { design(); return; } const l = lineOf(d);
  S.booked = { d: d, tx: d + ' booked, ' + linePcs(l) + ' pcs' }; scan();
}
const newLine = (d, scanTxt, how) => { const r = stOf(d); return { d: d, fit: r ? String(r[1] || '').toUpperCase() : '', q: z9(), ex: z9(), bo: z9(), scan: String(scanTxt || d).slice(0, 30), how: how || '', at: Date.now() }; };
function dropEmpty() { const o = S.ord; if (!o) return; o.lines = o.lines.filter(l => linePcs(l)); if (!lineOf(o.cur)) o.cur = null; keepOrd(); design(); }
function wireTiles(g) {
  let tm = null, long = false, y0 = 0;
  g.addEventListener('pointerdown', e => { const b = e.target.closest('.tile'); if (!b) return; long = false; y0 = e.clientY;
    tm = setTimeout(async () => { long = true; buzz(30); const i = +b.dataset.i, d = S.ord.cur, n = await askNum(lbl(d, i) + ': how many pieces?', qAll(lineOf(d))[i]); if (n != null) setSize(i, n); }, 480); });
  const stop = () => { clearTimeout(tm); tm = null; };
  g.addEventListener('pointermove', e => { if (Math.abs(e.clientY - y0) > 12) stop(); });
  g.addEventListener('pointerup', stop); g.addEventListener('pointercancel', stop); g.addEventListener('contextmenu', e => { if (e.target.closest('.tile')) e.preventDefault(); });
  g.addEventListener('click', e => { const b = e.target.closest('.tile'); if (!b) return; if (long) { long = false; return; } const i = +b.dataset.i, m = e.target.closest('[data-m]'); S.fresh = null; tapping = tapping.then(() => m ? less(i) : addMany(z9().map((x, j) => j === i ? 1 : 0))).catch(() => {}); });
}
// 'ratio changed' (owner 29 Dec): a line whose sizes are no longer whole sets of the fit's usual set, for that line only
function rcOf(l) { const s = setOf(l.d, l.fit), q = qAll(l); if (!s || !sum(s) || !sum(q)) return false; const k = sum(q) / sum(s); return !Number.isInteger(k) || q.some((v, i) => v !== s[i] * k); }
function less(i) {   // one piece off a size: back-order first, then extra, then stock
  const l = lineOf(S.ord.cur); if (!l || !qAll(l)[i]) return; snap();
  if (l.bo[i]) l.bo[i]--; else if (l.ex[i]) l.ex[i]--; else l.q[i]--; buzz(15); keepOrd(); design(); totals();
}
let UNDO = [];
const snap = () => { UNDO.push(JSON.stringify(S.ord.lines)); if (UNDO.length > 40) UNDO.shift(); };
function undo() { if (!UNDO.length) return toast('Nothing to undo'); const o = S.ord; o.lines = JSON.parse(UNDO.pop()); S.fresh = null; if (!lineOf(o.cur)) o.cur = null; keepOrd(); design(); totals(); buzz(15); }
// add pieces per size: stock first; past the balance core / marked designs book 'extra', as-order designs have no limit, others ask for a back-order
async function addMany(add, dd) {
  const o = S.ord, d = dd || o.cur, l = lineOf(d), k = kind(d), L = leftOf(d), plan = z9(), over = z9();
  add.forEach((n, i) => { if (!n) return; if (k === 'ao' || k === 'nf' || !L) { plan[i] = n; return; } const t = Math.max(0, Math.min(n, L[i])); plan[i] = t; over[i] = n - t; });
  snap(); plan.forEach((n, i) => { l.q[i] += n; });
  if (sum(over) && (k === 'core' || k === 'extra')) {   // owner 29 Dec: core / marked designs book extra up to the pieces set for the design; past that, a back-order
    const lim = stOf(d) && stOf(d)[7] > 0 ? stOf(d)[7] : -1;
    if (lim > 0) { let room = Math.max(0, lim - extraUsed(d)); over.forEach((n, i) => { const t = Math.min(n, room); l.ex[i] += t; room -= t; over[i] = n - t; }); }
    else { over.forEach((n, i) => { l.ex[i] += n; }); over.fill(0); }
  }
  if (sum(over)) {
    const need = over.map((n, i) => n && !o.boOk[d + '|' + i] ? lbl(d, i) : '').filter(Boolean), some = sum(add) > sum(over); buzz([40, 60, 40]); let yes = true;
    if (need.length) { keepOrd(); design(); totals(); yes = await ask(need.join(', ') + (need.length > 1 ? ' are finished' : ' is finished'), d + ': take the missing ' + plural(sum(over), 'piece') + ' as back-order?', 'Back-order', some ? 'Only what is left' : 'No'); }
    if (S.ord !== o) return; if (yes) over.forEach((n, i) => { if (n) { l.bo[i] += n; o.boOk[d + '|' + i] = 1; } });
  } else buzz(15);
  keepOrd(); design(); totals();
}
async function setSize(i, n) {
  const l = lineOf(S.ord.cur); S.fresh = null; snap(); const keep = UNDO.length; l.q[i] = 0; l.ex[i] = 0; l.bo[i] = 0;
  await addMany(z9().map((x, j) => j === i ? n : 0)); if (UNDO.length > keep) UNDO.splice(keep, 1);   // one undo step for the whole change
}
function openDesign(raw, how) {   // how: 'scan' = read off a tag (counted in practice)
  const code = String(raw || '').trim().toUpperCase().replace(/\s+/g, ''); if (!code || !S.ord) return;
  const d = stOf(code) ? code : stOf(code.slice(0, 8)) ? code.slice(0, 8) : ''; if (d) return pick(d, code, how);
  buzz([40, 60, 40]); if (CAM) CAM.last = '';
  modal('<h2>Not in this fair</h2><p class="mut">' + esc(code.slice(0, 30)) + ' is not in the fair stock. Check the tag, or order it anyway: the office sees it marked.</p><div class="acts"><button type="button" class="btn ghost" data-n>Scan again</button><button type="button" class="btn" data-y>Order anyway</button></div>',
    (m, close) => { m.querySelector('[data-n]').onclick = () => { close(); scan(); }; m.querySelector('[data-y]').onclick = () => { close(); pick(code.slice(0, 8), code, how); }; });
}
function pick(d, scanTxt, how) {
  const o = S.ord; o.lines = o.lines.filter(x => linePcs(x) || x.d === d); let l = lineOf(d);   // a tag looked at and not booked leaves nothing behind
  if (!l) { l = newLine(d, scanTxt, how); o.lines.push(l); }
  o.cur = d; S.szOpen = false; S.fresh = linePcs(l) ? null : d; keepOrd(); buzz(15);
  if (S.view !== 'order') orderScreen(); else { design(); totals(); window.scrollTo(0, 0); }
}
function typeBox() {   // owner 29 Dec: the tag will not scan -> the last 3 digits, then pick by photo
  modal('<h2>Last 3 digits of the design</h2><input class="in" id="tq" autocomplete="off" inputmode="numeric" style="margin-top:10px;font-size:26px;text-align:center;letter-spacing:.15em"><button type="button" class="lnk sm" id="tabc">Type letters too</button><div id="tl" class="tg"></div><div class="acts"><button type="button" class="btn ghost" data-n>Cancel</button><button type="button" class="btn" data-y>Open</button></div>',
    (m, close) => { const i = m.querySelector('#tq'), tl = m.querySelector('#tl'); i.focus();
      m.querySelector('#tabc').onclick = () => { i.setAttribute('inputmode', 'text'); i.style.textTransform = 'uppercase'; i.blur(); i.focus(); };
      i.oninput = () => { const q = i.value.trim().toUpperCase(), K = Object.keys(fd().st), L = q.length < 2 ? [] : K.filter(d => d.endsWith(q)).concat(K.filter(d => !d.endsWith(q) && d.includes(q))).slice(0, 12);
        tl.innerHTML = L.map(d => '<button type="button" data-d="' + esc(d) + '"><img data-th="' + esc(d) + '" alt=""><b>' + esc(d) + '</b><span class="xs mut">' + esc(cap(grpOf(d))) + ' ' + esc(stOf(d)[1]) + '</span>' + (!PR.on && S.F.rdy && S.F.rdy[d] ? '<span class="tag rdy">Ready ' + fmt(S.F.rdy[d]) + '</span>' : '') + '</button>').join('') || (q.length >= 2 ? '<p class="mut sm">No design ends with ' + esc(q) + '.</p>' : '');
        tl.querySelectorAll('img[data-th]').forEach(im => thumb(im, im.dataset.th)); tl.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { close(); openDesign(b.dataset.d); }); };
      const go = () => { const v = i.value.trim().toUpperCase(), K = Object.keys(fd().st), hit = /^\d+$/.test(v) ? K.filter(d => d.endsWith(v)) : []; if (hit.length === 1) { close(); return openDesign(hit[0]); } if (hit.length > 1) return toast('More than one design: tap its photo'); if (!v) return i.focus(); close(); openDesign(v); };
      m.querySelector('[data-y]').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); }; m.querySelector('[data-n]').onclick = close; });
}

/* ---------------------------------------------------------------- the camera stays awake between tags, so the next scan starts at once */
let CAM = null;   // { el, stream, read, on, last, seen, idle }
async function camReader() {   // the phone's own barcode reader, else the one packed in this app (iPhone)
  if ('BarcodeDetector' in window) { const fm = await BarcodeDetector.getSupportedFormats(), f = ['code_128', 'code_39', 'ean_13', 'qr_code', 'code_93', 'itf', 'upc_a', 'data_matrix'].filter(x => fm.includes(x)); if (f.includes('code_128')) { const det = new BarcodeDetector({ formats: f }); return async v => { const r = await det.detect(v); return r.length ? r[0].rawValue : ''; }; } }
  if (!window.ZXing) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'zxing.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  const Z = window.ZXing, R = new Z.MultiFormatReader(), B = Z.BarcodeFormat, c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  R.setHints(new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [B.CODE_128, B.CODE_39, B.CODE_93, B.EAN_13, B.ITF, B.QR_CODE]], [Z.DecodeHintType.TRY_HARDER, true]]));
  return async v => { const W = v.videoWidth, H = v.videoHeight; if (!W) return ''; const w = Math.min(1000, W), h = Math.round(w * H * .5 / W); c.width = w; c.height = h; g.drawImage(v, 0, H * .25, W, H * .5, 0, 0, w, h);
    try { return R.decodeWithState(new Z.BinaryBitmap(new Z.HybridBinarizer(new Z.HTMLCanvasElementLuminanceSource(c)))).getText(); } catch (e) { return ''; } finally { R.reset(); } };
}
async function scan() {
  if (!S.ord) return; if (S.noCam || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return typeBox();
  if (CAM) return camShow();
  const el = document.createElement('div'); el.className = 'cam';
  el.innerHTML = '<video playsinline muted autoplay></video><div class="frame"></div><div class="cmt"><div id="crun"></div><div class="cmb" id="cmb" role="status" hidden></div></div><div class="cmh" id="cmh">Hold the tag inside the box</div><div class="acts"><button type="button" class="btn" data-t>Type it</button><button type="button" class="btn" data-x>Close</button></div>';
  document.body.appendChild(el); const me = CAM = { el: el, on: true, last: '', seen: 0 };
  el.querySelector('[data-x]').onclick = () => { camHide(); dropEmpty(); }; el.querySelector('[data-t]').onclick = () => { camHide(); typeBox(); }; camShow();
  try {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } }); if (CAM !== me) return st.getTracks().forEach(t => t.stop()); me.stream = st;
    const v = el.querySelector('video'); v.srcObject = st; await v.play(); me.read = await camReader(); camLoop(me);
  } catch (e) { if (CAM !== me) return; camOff(); S.noCam = true; setTimeout(() => { S.noCam = false; }, 120000); toast('The camera did not open: type the number'); typeBox(); }
}
function camShow() {
  const c = CAM, b = S.booked; clearTimeout(c.idle); c.on = true; c.el.hidden = false; c.seen = Date.now(); totals(); const m = c.el.querySelector('#cmb'); m.hidden = !b;
  if (b) { m.innerHTML = '<span>' + esc(b.tx) + '</span><button type="button" class="lnk">Undo</button>'; m.querySelector('button').onclick = () => { S.booked = null; m.hidden = true; undo(); }; } S.booked = null;
}
function camHide() { const c = CAM; if (!c) return; c.on = false; c.el.hidden = true; clearTimeout(c.idle); c.idle = setTimeout(camOff, 45000); }   // asleep after 45 s without a scan: saves the battery
function camOff() { const c = CAM; if (!c) return; CAM = null; clearTimeout(c.idle); if (c.stream) c.stream.getTracks().forEach(t => t.stop()); c.el.remove(); }
async function camLoop(c) {
  if (CAM !== c) return;
  if (c.on) { const r = String(await c.read(c.el.querySelector('video')).catch(() => '') || ''), now = Date.now();
    if (CAM === c && c.on) {
      if (c.last && now - c.seen > 1200) c.last = '';   // the old tag has left the box
      const same = r && r === c.last; if (same) c.seen = now; const h = c.el.querySelector('#cmh'), tx = same ? 'Done with this one: next tag' : 'Hold the tag inside the box'; if (h.textContent !== tx) h.textContent = tx;
      if (r && !same) { c.last = r; c.seen = now; camHide(); openDesign(r, 'scan'); }
    } }
  setTimeout(() => camLoop(c), c.on ? 90 : 300);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) camOff(); });

/* ---------------------------------------------------------------- check, then save */
function review() {
  S.view = 'review'; const o = S.ord, L = o.lines.filter(l => linePcs(l)), sets = fd().sets || {}, byFit = {}, G = {}, last = PR.on ? null : (S.F.last || {})[o.code];
  L.forEach(l => { const f = l.fit || '–', x = byFit[f] || (byFit[f] = z9()), k = cap(grpOf(l.d)) + ' ' + (l.fit || '–'); qAll(l).forEach((q, i) => { x[i] += q; }); (G[k] = G[k] || [0, 0])[1] += linePcs(l); });
  if (last) last.lines.forEach(l => { const k = cap(grpOf(l[0])) + ' ' + (l[1] || '–'); (G[k] = G[k] || [0, 0])[0] += sum(l[2]); });
  const share = q => { const t = sum(q); return q.map(x => t ? x / t : 0); }, bot = f => L.some(l => l.fit === f && isBottom(l.d));
  const off = l => { const s = setOf(l.d, l.fit); if (!s || !sum(s)) return false; const a = share(qAll(l)), b = share(s); return sum(a.map((x, i) => Math.abs(x - b[i]))) / 2 > 0.25; };
  const bo = sum(L.map(l => sum(l.bo))), ex = sum(L.map(l => sum(l.ex)));
  app().innerHTML = topBar(o.party, PR.on ? pt('prac') : o.test ? 'TEST, counts nowhere' : o.edit ? 'Changing order ' + (o.edit.no || '') : 'Check, then save', '<button type="button" class="lnk" id="rback" aria-label="Back to order">' + ico('back') + '</button>') +
    '<div class="run" id="omet"></div><div class="wrap">' + (bo || ex ? '<div class="banner">' + [bo ? plural(bo, 'piece') + ' on back-order' : '', ex ? plural(ex, 'extra piece') : ''].filter(Boolean).join(' · ') + '</div>' : '') +
    '<div class="sh" id="rlist">' + (L.length ? L.map(l => '<div class="rv" data-d="' + esc(l.d) + '"><div class="gone">Remove</div><div class="in3" role="button" tabindex="0"><img class="cli" data-th="' + esc(l.d) + '" alt=""><div style="flex:1;min-width:0"><b>' + esc(l.d) + '</b> <span class="xs mut">' + esc(cap(grpOf(l.d))) + ' ' + esc(l.fit || '') + '</span><div class="sm">' + szTxt(l.d, qAll(l)) + '</div>' +
        (off(l) ? '<span class="tag amb">sizes far from the usual set</span>' : '') + (sum(l.ex) ? '<span class="tag amb">extra ' + sum(l.ex) + '</span>' : '') + (sum(l.bo) ? '<span class="tag amb">back-order ' + sum(l.bo) + '</span>' : '') + (kind(l.d) === 'nf' ? '<span class="tag red">not in the fair list</span>' : '') +
        '</div><div style="text-align:right"><b>' + linePcs(l) + '</b><div class="xs mut">' + rs(linePcs(l) * mrpOf(l.d)) + '</div></div></div></div>').join('') : '<p class="mut sm" style="padding:10px 0">No designs yet.</p>') + '</div>' +
    (PR.on ? '' : fold('rl', 'Against last fair', last ? fmt(last.pcs) + ' pcs' : 'none', '<table class="t"><thead><tr><th>Group and fit</th><th class="n">Last fair</th><th class="n">Now</th></tr></thead><tbody>' + Object.keys(G).sort().map(k => '<tr><td>' + esc(k) + '</td><td class="n">' + (G[k][0] ? fmt(G[k][0]) : '–') + '</td><td class="n"><b>' + (G[k][1] ? fmt(G[k][1]) : '–') + '</b></td></tr>').join('') + '</tbody></table>')) +
    fold('rf', 'Size ratio', Object.keys(byFit).length + (Object.keys(byFit).length === 1 ? ' fit' : ' fits'), '<table class="t"><thead><tr><th>Fit</th><th>Pieces</th><th class="n">Ratio</th><th class="n">Usual</th></tr></thead><tbody>' + Object.keys(byFit).sort().map(f => { const q = byFit[f], b = bot(f); return '<tr><td><b>' + esc(f) + '</b></td><td>' + q.map((v, i) => v ? (b ? WZ : SZ)[i] + '×' + v : '').filter(Boolean).join(' ') + '</td><td class="n"><b>' + (ratioOf(q) || '–') + '</b></td><td class="n mut">' + (sets[f] ? ratioOf(sets[f]) : '–') + '</td></tr>'; }).join('') + '</tbody></table>') +
    '<div class="pad"></div></div><div class="bar"><div class="in2"><div class="row"><button type="button" class="big1" id="rsave"' + (L.length ? '' : ' disabled') + '>' + (PR.on ? pt('finish') : o.edit ? 'Save the change' : 'Save order') + '</button></div></div></div>';
  pill(); totals(); window.scrollTo(0, 0); document.querySelectorAll('img[data-th]').forEach(i => thumb(i, i.dataset.th));
  $('rback').onclick = () => orderScreen(); $('rsave').onclick = saveOrder; document.querySelectorAll('.rv').forEach(swipe);
}
function swipe(row) {
  const inner = row.querySelector('.in3'); let x0 = null, dx = 0, moved = false;
  inner.addEventListener('pointerdown', e => { x0 = e.clientX; dx = 0; moved = false; inner.style.transition = 'none'; });
  inner.addEventListener('pointermove', e => { if (x0 == null) return; dx = Math.min(0, e.clientX - x0); if (dx < -8) { if (!moved) { try { inner.setPointerCapture(e.pointerId); } catch (er) { /* old phone */ } } moved = true; inner.style.transform = 'translateX(' + dx + 'px)'; } });
  const up = () => { if (x0 == null) return; x0 = null; inner.style.transition = '';
    if (dx < -90) { inner.style.transform = 'translateX(-100%)'; const d = row.dataset.d, o = S.ord, i = o.lines.findIndex(l => l.d === d), gone = o.lines[i];
      setTimeout(() => { if (i < 0 || S.ord !== o) return; o.lines.splice(i, 1); if (o.cur === d) o.cur = null; keepOrd(); buzz(15); review(); toast('Removed ' + d, () => { o.lines.splice(i, 0, gone); keepOrd(); review(); }); }, 160); }
    else inner.style.transform = ''; };
  inner.addEventListener('pointerup', up); inner.addEventListener('pointercancel', up);
  inner.addEventListener('click', () => { if (moved) return; S.ord.cur = row.dataset.d; S.szOpen = true; keepOrd(); orderScreen(); });
}
function linesOut(o) {
  const out = []; o.lines.forEach(l => { const r = stOf(l.d), src = r ? r[3] : 'Not in list', k = kind(l.d); let sc = String(l.scan || l.d).replace(/\|RC$/, ''); if (rcOf(l)) sc = sc.slice(0, 26) + '|RC';
    if (sum(l.q)) out.push([l.d, l.fit, l.q.slice(), sc, k === 'ao' ? 'AS ORDER' : '', src]); if (sum(l.ex)) out.push([l.d, l.fit, l.ex.slice(), sc, k === 'core' ? 'EXTRA CORE' : 'EXTRA', src]); if (sum(l.bo)) out.push([l.d, l.fit, l.bo.slice(), sc, 'BO', src]); });
  return out;
}
function linesIn(L) {   // saved lines back into an order that can be changed
  const M = {}, out = []; (L || []).forEach(l => { const x = M[l[0]] || (M[l[0]] = { d: l[0], fit: l[1], q: z9(), ex: z9(), bo: z9(), scan: l[3] || l[0], how: '', at: Date.now() }); if (!out.includes(x)) out.push(x); const t = /^EXTRA/.test(l[4]) ? x.ex : l[4] === 'BO' ? x.bo : x.q; l[2].forEach((q, i) => { t[i] += Number(q) || 0; }); }); return out;
}
const pcsOf = L => sum((L || []).map(l => sum(l[2])));
let saving = false;
async function saveOrder() { if (saving || !S.ord) return; saving = true; try { await saveOrder1(); } finally { saving = false; } }   // two quick taps = one order
async function putOut(h, item) {   // onto the phone first, then sent; a newer version of the same order takes the older one's place in the waiting list
  const old = S.ob.find(x => x.pid === item.pid); if (old) item.was = old.was; const o1 = old && old.uid ? old : { uid: S.sess.user.id, mk: S.sess.user.mk || '' }; item.uid = o1.uid; item.mk = o1.mk;   // whoever took it, also when somebody else changes it before it went
  item.at = new Date().toISOString(); let kept = true;
  S.ob = S.ob.filter(x => x.pid !== item.pid).concat([item]); await DB.put('outbox', item.pid, item).catch(() => { kept = false; }); await DB.put('kv', 'hist', S.hist).catch(() => {}); return kept;
}
const nowTx = () => new Date().toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
async function saveOrder1() {
  if (PR.on || S.ord.prac) return prFinish();   // a practice order never goes near the real ones
  const o = S.ord, lines = linesOut(o), e = o.edit; if (!lines.length) return; let h = S.hist.find(x => x.pid === o.pid);
  if (!h) { h = { pid: o.pid, kn: ['first'] }; S.hist.unshift(h); S.hist = S.hist.slice(0, 80); }
  const item = { pid: o.pid, fair: o.fair, party: o.party, o: { pid: o.pid, code: o.code, test: !!o.test, lines: lines } };
  if (e) { item.o.chg = 'c' + pid(); item.o.kn = h.kn.slice(); h.kn.push(item.o.chg); item.was = e.was; h.back = e.back; }
  Object.assign(h, { party: o.party, code: o.code, fair: o.fair, pcs: pcsOf(lines), rs: ordRs(o), test: !!o.test, at: nowTx(), lines: lines, cx: 0, wait: 1 }); delete h.err; delete h.conf; delete h.note; delete h.miss;
  const kept = await putOut(h, item); S.ord = null; UNDO = []; camOff(); await saveChain; await DB.del('kv', 'ord').catch(() => {}); buzz([20, 40, 20]);
  doneScreen(h, true); if (!kept) toast('This phone is full: keep the app open until the order is sent'); flush();
}

/* ---------------------------------------------------------------- an order taken on this phone: its copy, change, cancel */
const ordState = h => h.conf ? '<span class="tag red">Changed by somebody else</span>' : h.err ? '<span class="tag red">' + esc(h.err) + '</span>' : S.ob.some(x => x.pid === h.pid) ? '<span class="tag amb">Waiting to send</span>' : h.cx ? '<span class="tag red">Cancelled</span>' : h.no ? '<span class="tag ao">Order ' + h.no + '</span>' : '<span class="tag amb">Waiting to send</span>';
function doneScreen(h, now) {
  S.view = 'done'; S.doneH = h; const can = h.lines && !h.cx;
  app().innerHTML = topBar(h.party, h.at, '<button type="button" class="lnk" id="dback" aria-label="Back">' + ico('back') + '</button>') + '<div class="wrap"><div class="sh don"><div id="dst"></div></div>' + (can ? '<div class="sh cpw" id="dpv"><p class="sm mut">Making the order copy…</p></div>' : '') +
    (h.lines && !now ? '<div class="gr3"><button type="button" class="ab" id="dchg">' + ico('order') + (h.cx ? 'Open again' : 'Change') + '</button>' + (h.cx ? '' : '<button type="button" class="ab" id="dcan">' + ico('x') + 'Cancel order</button>') + '</div>' : '') + '<div class="pad"></div></div>' + (!can && !now ? '' :
    '<div class="bar"><div class="in2"><div class="row">' + (can ? '<button type="button" class="' + (now ? 'sid' : 'big1') + '" id="dwa" disabled' + (now ? ' style="width:112px"' : '') + '>' + (now ? ico('share') + 'WhatsApp copy' : 'Send copy on WhatsApp') + '</button>' : '') + (now ? '<button type="button" class="big1" id="dnew">Next party</button>' : '') + '</div></div></div>');
  pill(); window.scrollTo(0, 0); $('dback').onclick = home; if ($('dnew')) $('dnew').onclick = () => partyPick();
  if ($('dchg')) $('dchg').onclick = () => changeOrder(h);
  if ($('dcan')) $('dcan').onclick = () => modal('<h2>Cancel this order?</h2><p class="mut sm">' + esc(h.party) + ' · ' + fmt(h.pcs) + ' pcs. It can be opened again.</p><input class="in" id="cwhy" maxlength="120" placeholder="Why? e.g. the shop called it off" autocomplete="off" aria-label="Why is it cancelled?"><div class="acts"><button type="button" class="btn ghost" data-n>Back</button><button type="button" class="btn" data-y>Cancel order</button></div>', (m, close) => {
    const i = m.querySelector('#cwhy'); i.focus(); m.querySelector('[data-n]').onclick = close; m.querySelector('[data-y]').onclick = () => { const w = i.value.trim(); if (!w) return toast('Write in a few words why'); close(); cancelOrder(h, w); }; });
  doneState(); if (can) copyShow(h);
}
function doneState() {   // sent or still waiting: told in place, the copy gets its order number
  const h = S.doneH, el = $('dst'); if (!h || !el) return; const w = S.ob.some(x => x.pid === h.pid);
  el.innerHTML = (h.conf || h.err || h.cx ? '' : '<div class="tick">' + ico('ok') + '</div>') + '<h2>' + (h.conf ? 'Somebody else changed this order' : h.cx ? 'Cancelled' : h.no ? 'Order ' + h.no : 'Saved on this phone') + '</h2><p class="sm mut" style="margin:4px 0 0">' + fmt(h.pcs) + ' pcs · ' + (w ? 'goes to the office as soon as there is signal' : h.cx ? 'counts nowhere' : 'with the office') + (h.by ? ' · taken by ' + esc(h.by) : '') + '</p>' + (h.ch && !h.conf ? '<p class="sm mut chl" style="margin:4px 0 0">' + String(h.ch).split('\n').map(esc).join('<br>') + '</p>' : '') +
    (h.err ? '<p class="warn sm">' + esc(h.err) + '</p>' : '') + (h.hold ? '<p class="warn sm">On hold: waits for Niraj or the owner</p>' : '') + (h.miss && h.miss.length && !h.cx ? '<div class="miss"><b>Not enough left: somebody booked first</b>' + h.miss.map(m => '<span>' + esc(m[0] + '  ' + szTxt(m[0], m[1])) + (m[2] === 'BO' ? ' · on back-order' : ' · extra, still to be made') + '</span>').join('') + '<span>Tell the party.</span></div>' : h.note && !String(h.ch || '').endsWith(h.note) ? '<p class="sm" style="color:var(--amb);font-weight:600">' + esc(h.note) + '</p>' : '') +
    (h.conf ? '<p class="sm">' + (h.conf.cancelled ? 'It was cancelled there' : 'It now has ' + fmt(h.conf.pcs) + ' pcs') + '. Your version has ' + fmt(h.pcs) + '.' + (h.conf.ch ? '<br>' + esc(h.conf.ch.split('\n').pop()) : '') + '</p><div class="acts2"><button type="button" class="btn ghost" id="cof">Keep that one</button><button type="button" class="btn" id="cmi">Put mine</button></div>' : '');
  if ($('cof')) { $('cof').onclick = async () => { const c = h.conf; h.lines = c.lines; h.pcs = c.pcs; h.rs = 0; h.cx = c.cancelled ? 1 : 0; h.ch = c.ch || h.ch; h.kn.push(c.cur); delete h.conf; await DB.put('kv', 'hist', S.hist); doneScreen(h); };
    $('cmi').onclick = async () => { const c = h.conf; h.kn.push(c.cur); delete h.conf; const it = { pid: h.pid, fair: h.fair, party: h.party, was: c.cancelled ? [] : c.lines, o: { pid: h.pid, code: h.code, test: !!h.test, lines: h.lines, chg: 'c' + pid(), kn: h.kn.slice(), cancel: h.cx ? 1 : undefined } }; h.kn.push(it.o.chg); h.back = { lines: c.lines, pcs: c.pcs, cx: c.cancelled ? 1 : 0 }; await putOut(h, it); doneScreen(h); flush(); }; }
}
async function changeOrder(h) {
  if (S.ord && S.ord.lines.some(l => linePcs(l))) { if (!(await ask('Another order is open', S.ord.party + ' has ' + fmt(ordPcs(S.ord)) + ' pcs not saved yet. Finish that one first.', 'Go to it', 'Back'))) return; return orderScreen(); }
  const p = party(h.code) || []; S.fresh = null; S.szOpen = false; UNDO = [];
  S.ord = { pid: h.pid, fair: h.fair, code: h.code, party: h.party, exec: p[3], test: h.test, lines: linesIn(h.lines), cur: null, started: Date.now(), boOk: {}, edit: { no: h.no, was: h.test || h.cx ? [] : h.lines, back: { lines: h.lines, pcs: h.pcs, cx: h.cx } } }; keepOrd(); orderScreen();
}
/* Everybody's orders (owner 31 Dec, t305): the office and Rahul open any order, change or cancel it like their own; the phone that took it is told */
async function allOrders() {
  S.view = 'all'; app().innerHTML = topBar('All orders', S.F.fair.name, '<button type="button" class="lnk" id="aback" aria-label="Back">' + ico('back') + '</button>') + '<div class="wrap"><input class="in" id="aq" placeholder="Party, order no. or salesman" autocomplete="off" aria-label="Find an order"><div class="sh" id="abox" style="margin-top:12px"><div class="skel b"></div></div></div>'; pill(); window.scrollTo(0, 0); $('aback').onclick = home;
  let L; try { L = await call('api_fr5Orders', S.F.fair.name); } catch (e) { if ($('abox')) $('abox').innerHTML = '<p class="warn sm">' + esc(S.net ? e.message : 'This needs the internet.') + '</p>'; return; }
  const draw = () => { const box = $('abox'); if (!box) return; const q = $('aq').value.trim().toUpperCase(), M = L.filter(x => !q || String(x[0]) === q || (x[1] + ' ' + x[3]).toUpperCase().includes(q)).slice(0, 60);
    box.innerHTML = M.map(x => '<button type="button" class="row" data-no="' + x[0] + '"><span class="m"><b>' + esc(x[1]) + '</b><span class="xs mut">' + esc(x[3] + ' · ' + x[4]) + '</span>' + (x[7] ? '<span class="xs mut">' + esc(x[7]) + '</span>' : '') + '</span><span class="r"><b' + (x[5] ? ' style="text-decoration:line-through"' : '') + '>' + fmt(x[2]) + ' pcs</b><span class="tag ' + (x[5] ? 'red' : 'ao') + '">' + (x[5] ? 'Cancelled' : 'Order ' + x[0]) + '</span></span></button>').join('') || '<p class="sm mut">No order by that name.</p>';
    box.querySelectorAll('[data-no]').forEach(b => b.onclick = () => openOrder(+b.dataset.no).then(h => { if (h) doneScreen(h); }).catch(e => toast(S.net ? e.message : 'This needs the internet.'))); };
  $('aq').oninput = draw; draw();
}
async function openOrder(no) {   // the order as it is on the sheet now, put with this phone's orders; one that still waits to go stays as it is here
  const x = await call('api_fairOrder', S.F.fair.name, no); if (!x.pid) { await ask('Order ' + no, 'This one was taken on the computer in the old way. Change it there: Sales, Fairs, Take orders.', 'OK', 'Close'); return null; }
  let h = S.hist.find(y => y.pid === x.pid); if (h && (h.conf || S.ob.some(y => y.pid === x.pid))) return h;
  if (!h) { h = { pid: x.pid, kn: [], by: x.by === S.sess.user.id ? '' : cap(x.by) }; S.hist.unshift(h); S.hist = S.hist.slice(0, 80); }
  const cx = x.status === 'Cancelled'; Object.assign(h, { no: x.no, party: x.party, code: x.code, fair: S.F.fair.name, pcs: x.pcs, rs: 0, test: !!x.test && !cx, at: x.at, lines: x.lines, cx: cx ? 1 : 0, wait: 0, ch: x.ch }); h.kn.push(x.chg || 'first'); delete h.err; delete h.note; delete h.miss; delete h.back;
  await DB.put('kv', 'hist', S.hist).catch(() => {}); return h;
}
let chBusy = false;
async function chIn() {   // an order of this phone that somebody else changed: the new one comes here by itself, with who and when
  const C = (S.bal && S.bal.ch) || {}; if (chBusy) return; chBusy = true;
  try { for (const h of S.hist.slice()) { const c = C[h.pid]; if (!c || h.fair !== S.F.fair.name || h.kn.includes(c[0]) || h.conf || S.ob.some(x => x.pid === h.pid) || (S.ord && S.ord.pid === h.pid)) continue;
    if (!(await openOrder(c[1]))) continue; h.note = String(h.ch || '').split('\n').pop(); DB.put('kv', 'hist', S.hist).catch(() => {}); toast(h.party + ' · ' + h.note); buzz([40, 60, 40]); if (S.view === 'home') home(); else if (S.view === 'done' && S.doneH === h) doneScreen(h); }
  } catch (e) { /* with the next balance */ } finally { chBusy = false; }
}
async function cancelOrder(h, why) {
  const it = { pid: h.pid, fair: h.fair, party: h.party, was: h.test ? [] : h.lines, o: { pid: h.pid, code: h.code, test: !!h.test, lines: h.lines, chg: 'c' + pid(), kn: h.kn.slice(), cancel: 1, why: why } };
  h.back = { lines: h.lines, pcs: h.pcs, cx: 0 }; h.kn.push(it.o.chg); h.cx = 1; delete h.err; delete h.note; delete h.miss; await putOut(h, it); buzz([20, 40, 20]); if (S.view === 'done' && S.doneH === h) doneScreen(h); flush();
}
async function takeOver() {   // a phone died: its open order, copied every 30 seconds, carries on here
  const m = modal('<h2>Take over an order</h2><p class="sm mut">Orders left open on another phone. Pick one to carry on here.</p><div id="tko"><div class="skel b"></div></div><div class="acts"><button type="button" class="btn ghost" data-c>Close</button></div>', (x, close) => { x.querySelector('[data-c]').onclick = close; });
  try { const L = (await call('api_fr5Drafts', S.F.fair.name)).filter(x => !(S.ord && S.ord.pid === x.pid) && !S.hist.some(h => h.pid === x.pid)), b = m.querySelector('#tko');
    b.innerHTML = L.length ? L.map((x, i) => '<button type="button" class="row" data-i="' + i + '"><span class="m"><b>' + esc(x.party) + '</b><span class="xs mut">' + esc(x.by) + ' · ' + esc(x.at) + '</span></span><span class="r"><b>' + fmt(x.pcs) + '</b><span class="xs mut">pcs</span></span></button>').join('') : '<p class="sm">No open orders on other phones.</p>';
    b.querySelectorAll('[data-i]').forEach(e => e.onclick = async () => { const x = L[+e.dataset.i]; if (S.ord && S.ord.lines.some(l => linePcs(l))) return toast('Save the open order of ' + S.ord.party + ' first'); const p = party(x.code) || []; m.remove(); UNDO = [];
      S.ord = { pid: x.pid, fair: S.F.fair.name, code: x.code, party: x.party, exec: p[3], test: false, lines: linesIn(x.lines), cur: null, started: Date.now(), boOk: {} }; keepOrd(); orderScreen(); });
  } catch (e) { m.querySelector('#tko').innerHTML = '<p class="warn sm">' + esc(S.net ? e.message : 'This needs the internet.') + '</p>'; }
}

/* ---------------------------------------------------------------- the order copy for the party: look first, then WhatsApp */
const COPY = { h: null, no: 0, files: null, run: 0 };
const copyImg = src => new Promise(ok => { if (!src) return ok(null); const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
async function copyRows(h) {   // one row per design with its photo from this phone
  const M = {}, R = []; h.lines.forEach(l => { const x = M[l[0]] || (M[l[0]] = { d: l[0], fit: l[1], q: z9(), bo: 0 }); if (!R.includes(x)) R.push(x); l[2].forEach((v, i) => { x.q[i] += Number(v) || 0; }); if (l[4] === 'BO') x.bo += sum(l[2]); });
  await Promise.all(R.map(async x => { const id = (S.F.ph || {})[x.d]; x.im = await copyImg(id ? await DB.get('thumbs', id).catch(() => null) : null); })); return R;
}
function copyDraw(h, R, i, n, all) {   // one page, 1080 wide: party, order no., design with photo, sizes, pieces. No dues, no office marks.
  const W = 1080, M = 48, RH = 132, top = i ? 150 : 306, H = top + R.length * RH + (i === n - 1 ? 190 : 80), c = document.createElement('canvas'), g = c.getContext('2d'), f = (w, s) => { g.font = w + ' ' + s + 'px Montserrat,Arial,sans-serif'; }, fit = (t, w, s, m, x, y) => { do f(w, s--); while (g.measureText(t).width > m && s > 18); g.fillText(t, x, y); };
  c.width = W; c.height = H; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.fillStyle = '#393185'; g.font = '600 50px Newsreader,Georgia,serif'; g.fillText('Regency', M, 82); g.textAlign = 'right'; f(700, 30); g.fillText(h.no ? 'Order ' + h.no : 'Order', W - M, 66); g.fillStyle = '#454a5a'; f(500, 24); g.fillText(h.at.split(',')[0] + (n > 1 ? ' · page ' + (i + 1) + ' of ' + n : ''), W - M, 100); g.textAlign = 'left'; g.fillStyle = '#393185'; g.fillRect(M, 120, W - 2 * M, 4);
  if (!i) { g.fillStyle = '#121212'; fit(h.party, 700, 40, W - 2 * M, M, 186); g.fillStyle = '#454a5a'; f(500, 26); g.fillText(h.fair, M, 226); g.fillStyle = '#f2f4f8'; g.fillRect(M, 250, W - 2 * M, 44); g.fillStyle = '#121212'; f(700, 22); g.fillText('Design', M + 116, 280); g.fillText('Sizes', M + 420, 280); g.textAlign = 'right'; g.fillText('Pieces', W - M - 12, 280); g.textAlign = 'left'; }
  R.forEach((x, k) => { const y = top + k * RH; if (x.im) { const s = Math.max(88 / x.im.width, 112 / x.im.height); g.save(); g.beginPath(); g.rect(M, y + 10, 88, 112); g.clip(); g.drawImage(x.im, M + (88 - x.im.width * s) / 2, y + 10 + (112 - x.im.height * s) / 2, x.im.width * s, x.im.height * s); g.restore(); } else { g.fillStyle = '#f2f4f8'; g.fillRect(M, y + 10, 88, 112); }
    g.fillStyle = '#121212'; f(700, 30); g.fillText(x.d, M + 116, y + 50); g.fillStyle = '#454a5a'; fit(cap(grpOf(x.d)) + ' ' + x.fit, 500, 23, 290, M + 116, y + 82); if (mrpOf(x.d)) { f(600, 23); g.fillText('MRP ' + rs(mrpOf(x.d)), M + 116, y + 112); }
    g.fillStyle = '#121212'; f(600, 27); let X = M + 420, Y = y + 52; x.q.map((v, j) => v ? lbl(x.d, j) + ' × ' + v : '').filter(Boolean).forEach(t => { const w = g.measureText(t).width + 24; if (X + w > W - M - 110) { X = M + 420; Y += 36; } g.fillText(t, X, Y); X += w; }); if (x.bo) { g.fillStyle = '#b45309'; f(600, 22); g.fillText(x.bo + ' pcs to follow', M + 420, Math.min(y + 118, Y + 32)); }
    g.fillStyle = '#121212'; g.textAlign = 'right'; f(700, 34); g.fillText(fmt(sum(x.q)), W - M - 12, y + 76); g.textAlign = 'left'; g.fillStyle = '#dfe2ea'; g.fillRect(M, y + RH - 2, W - 2 * M, 2); });
  if (i === n - 1) { const y = top + R.length * RH + 24, pcs = sum(all.map(x => sum(x.q))), v = sum(all.map(x => sum(x.q) * mrpOf(x.d))); g.fillStyle = '#ecebf8'; g.fillRect(M, y, W - 2 * M, 84); g.fillStyle = '#393185'; f(700, 32); g.fillText(plural(all.length, 'design') + (v ? ' · MRP value ' + rs(v) : ''), M + 20, y + 54); g.textAlign = 'right'; g.fillText(fmt(pcs) + ' pcs', W - M - 12, y + 54); g.textAlign = 'left'; g.fillStyle = '#454a5a'; f(500, 22); g.fillText('Thank you for your order.', M, y + 128); }
  const s = atob(c.toDataURL('image/jpeg', .86).split(',')[1]), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k); c.width = c.height = 0;   // at once: the browser's own way waits up to a second a page
  return new Blob([a], { type: 'image/jpeg' });
}
async function copyShow(h) {
  const my = ++COPY.run, box = $('dpv'); COPY.h = h; COPY.no = h.no || 0; COPY.files = null;
  await Promise.all(['600 50px Newsreader', '700 30px Montserrat'].map(f => document.fonts.load(f).catch(() => {}))); const R = await copyRows(h), P = []; for (let i = 0; i < R.length; i += 12) P.push(R.slice(i, i + 12));
  const out = []; for (let i = 0; i < P.length; i++) { await new Promise(z => setTimeout(z)); out.push(copyDraw(h, P[i], i, P.length, R)); if (my !== COPY.run) return; }
  const nm = ('Fair order ' + (h.no ? h.no + ' ' : '') + h.party).replace(/[\\/:*?"<>|]+/g, ' '); COPY.files = out.map((b, i) => new File([b], nm + (out.length > 1 ? ' ' + (i + 1) : '') + '.jpg', { type: 'image/jpeg' })); if (!box.isConnected) return;
  (COPY.urls || []).forEach(u => URL.revokeObjectURL(u)); COPY.urls = COPY.files.map(f => URL.createObjectURL(f)); box.innerHTML = COPY.urls.map((u, i) => '<img class="cpy" src="' + u + '" alt="Order copy, page ' + (i + 1) + '">').join('');
  const b = $('dwa'); if (b) { b.disabled = false; b.onclick = async () => { b.disabled = true; await sendFiles(COPY.files, 'Regency, ' + h.fair + ': order copy for ' + h.party); b.disabled = false; }; }
}
async function sendFiles(files, text) {
  if (navigator.canShare && navigator.canShare({ files: files })) { try { await navigator.share({ files: files, text: text }); } catch (e) { /* closed without sending */ } return; }
  for (const f of files) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); await new Promise(z => setTimeout(z, 250)); URL.revokeObjectURL(a.href); }
  toast(files.length > 1 ? files.length + ' pictures saved in Downloads' : 'Saved in Downloads');
}
