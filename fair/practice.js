/* Fair practice (owner 29 Dec 2026): ten days in the office before the fair. One phone shows a made-up Party card and its owner reads it
   out; the other phone books it on the real order screens; the app compares the two and says what was right and wrong. Then they swap.
   Works without internet: the day's list sits on the phone, the card is worked out from its number, finished rounds wait and go later.
   Nothing here touches a real order: own order (S.ord.prac, kept under 'pord'), own waiting list ('pout'), own server calls (Frp.js).
   Every word on these screens comes from words.js in the language the person picked; what goes to the office stays English.
   Loaded before app.js; everything is called after both are in. All names start with pr / PR. */
'use strict';
document.head.insertAdjacentHTML('beforeend', '<style>' + [
  '#prband{display:none}body.prac #prband{display:flex;position:fixed;top:0;left:0;right:0;z-index:95;height:calc(32px + env(safe-area-inset-top));padding-top:env(safe-area-inset-top);background:var(--amb);color:#fff;font-size:13px;font-weight:700;align-items:center;justify-content:center;letter-spacing:.02em}',
  'body.prac{padding-top:calc(32px + env(safe-area-inset-top));box-shadow:inset 6px 0 0 var(--amb),inset -6px 0 0 var(--amb);background:#fffaf1}body.prac .top{top:calc(32px + env(safe-area-inset-top));padding-top:8px}body.prac .wrap{padding-left:16px;padding-right:16px}',
  '.prno{font-size:44px;font-weight:700;letter-spacing:.08em;color:var(--navy);text-align:center;line-height:1.15}.prin{font-size:34px;text-align:center;letter-spacing:.14em;font-weight:700}',
  '.prl{display:block;width:100%;text-align:left;border:1px solid var(--line);border-radius:14px;padding:12px;margin-bottom:8px;background:#fff}.prl.on{border:2px solid var(--navy)}.prl.old{opacity:.6}.prl .dz{font-size:22px}',
  '.prsz{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.prsz span{border:1px solid var(--line);border-radius:10px;padding:6px 10px;font-size:14px;background:#fff}.prsz span b{font-size:18px;color:var(--navy)}.prsz .ch{border-color:var(--amb);background:var(--ambg)}.prsz .ch b{color:var(--amb)}',
  '.prtag{background:#fff;text-align:center;padding:12px 0 4px}.prtag svg{width:100%;max-width:330px;height:76px;display:block;margin:0 auto}',
  '.prbig{font-size:40px;font-weight:700;line-height:1.1}.prbig.ok{color:var(--grn)}.prbig.no{color:var(--amb)}.prr{border-top:1px solid var(--line);padding:10px 0;display:flex;gap:10px}.prr i{font-style:normal;font-weight:700;width:18px;flex:none;color:var(--grn)}.prr:first-child{border-top:0}.prr.x i{color:var(--deep)}',
  '.prlg{display:flex;gap:6px;margin:0 0 12px}.prlg .chip{flex:1;min-width:0;min-height:44px;padding:0 2px;font-size:14px}body.prac .top .t b{line-height:1.7;margin:-2px 0}body.prac h1,body.prac h2,body.prac h3{line-height:1.45}.prwho{display:flex;align-items:center;gap:10px;margin:0 0 12px;font-size:15px;font-weight:600}.prwho .prsl{flex:1;min-width:0;min-height:44px;border:1.5px solid var(--grey);border-radius:12px;padding:8px 10px;font-size:16px;background:#fff}',
  '.prst{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;text-align:center}.prst b{display:block;font-size:22px;color:var(--navy)}.prst span{font-size:12px;color:var(--mut)}'
].join('') + '</style>');
document.addEventListener('DOMContentLoaded', () => document.body.insertAdjacentHTML('beforeend', '<div id="prband" role="status"></div>'));

/* ---------------------------------------------------------------- the person's own language (words.js) */
let PLG = 0;
const prFill = (t, a) => String(t).replace(/\{(\d)\}/g, (m, i) => a[i]);
const pt = (k, ...a) => prFill((PW[k] && (PW[k][PLG] || PW[k][0])) || k, a), ptEn = (k, ...a) => prFill(PW[k][0], a);
const prLgKey = () => 'rg_prl_' + (S.sess ? S.sess.user.id : '');
function prLang(i) { if (i != null) { PLG = i; try { localStorage.setItem(prLgKey(), i); } catch (e) { /* this visit only */ } } else { let n = 0; try { n = Number(localStorage.getItem(prLgKey())) || 0; } catch (e) { /* English */ } PLG = PLANG[n] ? n : 0; } $('prband').textContent = pt('band'); }

/* ---------------------------------------------------------------- when, and in or out of practice */
const PR = { on: false, list: null, F: null, ord: null, real: null, out: [], hist: [], card: null, tag: 0, busy: false };
const prToday = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);   // India's date, whatever the phone's time zone
const prAdd = (day, n) => new Date(Date.parse(day + 'T12:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const prMe = () => !!(S.sess && S.sess.user && S.sess.user.prac), prFair = () => (S.F && S.F.fair && S.F.fair.from) || '';
const prFirst = () => prAdd(prFair(), -10);
const prDays = () => prMe() && !!prFair() && prToday() < prFair() && prToday() >= prFirst();   // the ten days: the app opens in practice
const prCan = () => prDays() || (prMe() && S.sess.user.role === 'Owner' && !!prFair() && prToday() < prFair());   // the owner may try it earlier
const fd = () => PR.on && PR.F ? PR.F : S.F;   // the fair data the order screens read: the practice list, or the real fair

function prEnter() {
  if (PR.on) return; prLang(); PR.on = true; PR.real = S.ord; S.ord = PR.ord; UNDO = []; document.body.classList.add('prac');
}
function prLeave() {   // back to real orders: the open real order comes back as it was
  if (!PR.on) return; PR.ord = S.ord; S.ord = PR.real; PR.real = null; PR.on = false; UNDO = []; document.body.classList.remove('prac');
}
function prTick() {   // the first fair day has come while practice was open: real orders from now on
  if (!PR.on || prCan()) return; prLeave(); PR.ord = null; DB.del('kv', 'pord'); document.querySelectorAll('.modal,.cam').forEach(m => m.remove()); home(); toast(pt('overT'));
}
const prLand = () => { if (prDays()) prHome(); else home(); };   // where the app opens
async function prStart() {   // the phone's own copy, read once when the app opens
  const g = k => DB.get('kv', k).catch(() => null), [l, o, w, h] = await Promise.all(['plist', 'pord', 'pout', 'phist'].map(g));
  PR.ord = o || null; PR.out = w || []; PR.hist = h || []; if (l) prSetList(l); setInterval(prTick, 20000);
}
function prSetList(l) {
  if (PR.list && PR.list.day !== l.day && S.view === 'phome') { PR.ord = null; if (PR.on) S.ord = null; DB.del('kv', 'pord').catch(() => {}); }   // yesterday's unfinished order goes with yesterday's list
  const F = S.F || {}, st = {}, left = {}, bt = {}, ph = {}, sets = {};
  l.items.forEach(x => { st[x[0]] = [x[1], x[2], x[3], 'PO', 0, '', x[4], -1]; left[x[0]] = x[4]; sets[x[2]] = x[5]; if (x[6]) ph[x[0]] = x[6]; if (x[7]) bt[x[0]] = 1; });
  PR.list = l; PR.F = { fair: { name: l.fair, from: l.from }, st: st, left: left, bt: bt, ph: ph, sets: sets, groups: F.groups || {}, parties: null, last: {}, fam: {}, pty: {}, mrpX: {} };
}
const prParties = () => { const L = (S.F && S.F.parties) || [], has = new Set(L.map(p => p[0])); return L.concat(((PR.list && PR.list.pty) || []).filter(p => !has.has(p[0])).map(p => [p[0], p[1], 0, '', 0, 0, 0, 0])); };
let prLoading = null;
function prLoad() {   // today's list, once a day; the same on every phone
  if (prLoading) return prLoading;
  return (prLoading = (async () => {
    if (!S.F) await loadFair(); if (!prCan()) return '';
    const l = await call('api_frpLoad', S.F.fair.name); if (l.over) return pt('over'); if (l.soon) return pt('soon', dmy(l.soon));
    if (!l.items || !l.items.length) return pt('noStock');
    prSetList(l); await DB.put('kv', 'plist', l); prPhotos(); return '';
  })().catch(e => S.net ? e.message : pt('noNet')).finally(() => { prLoading = null; }));
}
async function prPhotos() {
  try { const have = new Set(await DB.keys('thumbs')), ids = [...new Set(Object.values(PR.F.ph))].filter(i => !have.has(i));
    while (ids.length) { const r = await call('api_fapThumbs', ids.splice(0, 24)); for (const k of Object.keys(r || {})) await DB.put('thumbs', k, r[k]); } } catch (e) { /* photos are extra */ }
}

/* ---------------------------------------------------------------- the card: the same number gives the same card on every phone with the day's list */
function prRng(n) { let a = (n * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/* Who books is inside the number: the last 4 digits divided by (people + 1) leave his place in the day's list, 0 = somebody else. So both phones put
   his own hard designs on the card without internet, and nobody types a name. */
const prWho = () => (PR.list && PR.list.who) || [], prBase = () => prWho().length + 1;
function prNo(id) {   // day of the month + 4 digits
  const m = prBase(), k = prWho().findIndex(w => w[0] === id) + 1; let n = 1000 + Math.floor(Math.random() * 9000); n += (k - n % m + m) % m; if (n > 9999) n -= m;
  return PR.list.day.slice(8) + n;
}
const prShow = no => no.slice(0, 2) + ' ' + no.slice(2);
function prCard(no) {
  const r = prRng(Number(no)), int = n => Math.floor(r() * n), I = PR.list.items.slice(), n = Math.min(I.length, 4 + int(3)), odd = int(n), lines = [];
  const p = PR.list.pty[int(PR.list.pty.length)], w = prWho()[Number(no.slice(2)) % prBase() - 1], hard = [];
  if (w) { const W = w[2].filter(d => I.some(x => x[0] === d)); while (W.length && hard.length < 2) hard.push(W.splice(int(W.length), 1)[0]); }   // up to two designs he gets wrong, as 2nd and 4th
  for (let j = 0; j < n; j++) {
    const h = j % 2 && hard.length ? hard.shift() : '', x = I.splice(h ? I.findIndex(y => y[0] === h) : int(I.length), 1)[0], set = x[5], at = set.map((q, i) => q ? i : -1).filter(i => i >= 0);
    const most = Math.min(3, ...at.map(i => Math.floor(x[4][i] / set[i]))), k = 1 + int(most), q = set.map(v => v * k), ch = [];
    if (at.length > 1 && (j === odd || r() < .25)) {   // the party changes one or two sizes on the spot
      for (let t = 1 + int(Math.min(2, at.length - 1)); t > 0; t--) { const i = at.splice(int(at.length), 1)[0], up = x[4][i] > q[i] && r() < .6; q[i] = up ? q[i] + 1 : q[i] - 1; ch.push(i); }
    }
    lines.push({ d: x[0], q: q, k: k, ch: ch.sort((a, b) => a - b) });
  }
  return { no: no, party: p, lines: lines };
}
const prPcs = q => sum(q) + ' pc' + (sum(q) === 1 ? '' : 's');
const PR39 = { 0: '000110100', 1: '100100001', 2: '001100001', 3: '101100000', 4: '000110001', 5: '100110000', 6: '001110000', 7: '000100101', 8: '100100100', 9: '001100100',
  A: '100001001', B: '001001001', C: '101001000', D: '000011001', E: '100011000', F: '001011000', G: '000001101', H: '100001100', I: '001001100', J: '000011100',
  K: '100000011', L: '001000011', M: '101000010', N: '000010011', O: '100010010', P: '001010010', Q: '000000111', R: '100000110', S: '001000110', T: '000010110',
  U: '110000001', V: '011000001', W: '111000000', X: '010010001', Y: '110010000', Z: '011010000', '-': '010000101', '*': '010010100' };
function prTag(code) {   // the design as a tag the other phone scans (Code 39: wide = 1, narrow = 0, bars and gaps in turn)
  let x = 10, bars = ''; ('*' + code + '*').split('').forEach(c => { PR39[c].split('').forEach((w, i) => { const n = w === '1' ? 3 : 1; if (i % 2 === 0) bars += '<rect x="' + x + '" width="' + n + '" height="40"/>'; x += n; }); x += 1; });
  return '<svg viewBox="0 0 ' + (x + 9) + ' 40" preserveAspectRatio="none" shape-rendering="crispEdges" role="img" aria-label="Tag ' + esc(code) + '">' + bars + '</svg>';
}

/* ---------------------------------------------------------------- practice home */
const prMine = () => PR.hist.filter(h => h.by === S.sess.user.id);
function prHome() {
  if (!prCan()) return home(); prEnter(); S.view = 'phome'; clearTimeout(S.bT);
  const l = PR.list, old = !l || l.day !== prToday() || (S.F && l.fair !== S.F.fair.name), T = prMine().filter(h => h.day === prToday()), t = [T.length, 0, 0, 0, 0]; T.forEach(h => { t[1] += h.scans; t[2] += h.all - h.right; t[3] += h.secs; t[4] += h.n; });
  const o = S.ord, hard = ((prWho().find(w => w[0] === S.sess.user.id) || [])[2] || []).slice(0, 6), day = prDays() ? Math.round((Date.parse(prToday()) - Date.parse(prFirst())) / 86400000) + 1 : 0;
  app().innerHTML = topBar(pt('title'), day ? pt('dayOf', day, dmy(prFair())) : pt('trial', dmy(prFirst()))) + '<div class="wrap">' +
    '<div class="prlg" role="group" aria-label="Language">' + PLANG.map((x, i) => '<button type="button" class="chip" data-lg="' + i + '" aria-pressed="' + (i === PLG) + '">' + x + '</button>').join('') + '</div>' +
    (o && o.prac ? '<button type="button" class="btn" id="prgo" style="margin-bottom:12px">' + pt('carry', prShow(o.prac)) + '</button>' : '') +
    '<div class="card"><h2>' + pt('two') + '</h2><p class="sm mut" style="margin:4px 0 12px">' + pt('twoT') + '</p>' +
    '<button type="button" class="btn" id="prread" style="margin-bottom:10px"' + (l ? '' : ' disabled') + '>' + pt('iParty') + '</button><button type="button" class="btn ghost" id="prbook"' + (l ? '' : ' disabled') + '>' + pt('iBook') + '</button>' +
    '<p class="xs mut" id="prls" style="margin:10px 0 0">' + (l ? pt('list', dmy(l.day), l.items.length) + ' · ' + esc(l.src) : pt('getting')) + '</p></div>' +
    (hard.length ? '<div class="card"><h3>' + pt('again') + '</h3><p class="sm mut" style="margin:4px 0 0">' + pt('againT') + '</p><p style="margin:8px 0 0;font-weight:700;line-height:1.6">' + hard.map(esc).join(' · ') + '</p></div>' : '') +
    '<div class="card"><h3 style="margin-bottom:8px">' + pt('you') + '</h3><div class="prst"><div><b>' + t[0] + '</b><span>' + pt('orders') + '</span></div><div><b>' + t[1] + '</b><span>' + pt('scans') + '</span></div><div><b>' + t[2] + '</b><span>' + pt('mist') + '</span></div><div><b>' + (t[4] ? Math.round(t[3] / t[4]) : '–') + '</b><span>' + pt('secD') + '</span></div></div></div>' +
    '<button type="button" class="lnk sm" id="prreal">' + pt('leave') + '</button></div>';
  pill();
  if ($('prgo')) $('prgo').onclick = () => orderScreen(); $('prread').onclick = () => prRead(); $('prbook').onclick = prAskNo; $('prreal').onclick = home;
  document.querySelectorAll('[data-lg]').forEach(b => b.onclick = () => { prLang(+b.dataset.lg); prHome(); });
  if (old) prLoad().then(msg => { const el = $('prls'); if (S.view !== 'phome') return; if (msg) { if (el) el.textContent = (PR.list ? pt('listOf', dmy(PR.list.day)) + ' ' : '') + msg; } else if (PR.list && PR.list.day === prToday()) prHome(); });
}

/* ---------------------------------------------------------------- the party's phone: read this out */
const prLast = v => { try { if (v != null) localStorage.setItem('rg_prw', v); return localStorage.getItem('rg_prw') || ''; } catch (e) { return ''; } };   // who booked last, for the next card
function prRead(keep) {
  const who = prWho().filter(w => w[0] !== S.sess.user.id);
  if (!keep) { PR.card = prCard(prNo(who.some(w => w[0] === prLast()) ? prLast() : '')); PR.tag = 0; } S.view = 'pcard'; const c = PR.card, end = PR.tag >= c.lines.length;
  app().innerHTML = topBar(pt('pcard'), pt('pcardT'), '<button type="button" class="lnk" id="prback" aria-label="Back">' + ico('back') + '</button>') + '<div class="wrap">' +
    (who.length && !PR.tag ? '<label class="prwho"><span>' + pt('who') + '</span><select class="prsl" id="prw"><option value="">' + pt('anyone') + '</option>' + who.map(w => '<option value="' + esc(w[0]) + '"' + (w[0] === prLast() ? ' selected' : '') + '>' + esc(w[1]) + '</option>').join('') + '</select></label>' : '') +
    '<div class="card"><div class="xs mut" style="text-align:center">' + pt('say1') + '</div><div class="prno">' + prShow(c.no) + '</div><div class="xs mut" style="text-align:center;margin-top:6px">' + pt('say2') + '</div><h1 style="text-align:center">' + esc(c.party[1]) + '</h1></div>' +
    '<p class="xs mut" style="margin:0 0 8px">' + pt('say3', c.lines.length) + '</p>' +
    c.lines.map((l, j) => { const on = j === PR.tag, r = PR.F.st[l.d], bot = isBottom(l.d);
      return '<div class="prl' + (on ? ' on' : j < PR.tag ? ' old' : '') + '" data-j="' + j + '" role="button" tabindex="0"><div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline"><span class="dz">' + esc(l.d) + '</span><b>' + (j < PR.tag ? '✓ ' : '') + prPcs(l.q) + '</b></div><div class="sm mut">' + esc(r[0]) + ' · ' + esc(r[1]) + '</div>' +
        (on ? '<div class="prtag">' + prTag(l.d) + '</div><p style="margin:8px 0 0"><b>' + pt(l.k > 1 ? 'sets' : 'set', l.k) + (l.ch.length ? pt('change', l.ch.map(i => pt('to', (bot ? WZ : SZ)[i], l.q[i])).join(pt('and'))) : '') + '</b></p>' +
          '<div class="prsz">' + l.q.map((q, i) => q || l.ch.includes(i) ? '<span' + (l.ch.includes(i) ? ' class="ch"' : '') + '>' + (bot ? WZ : SZ)[i] + ' <b>' + q + '</b></span>' : '').join('') + '</div>' : '') + '</div>'; }).join('') +
    '<div class="pad"></div></div><div class="bar"><div class="in2">' + (end ? '<p class="sm" style="margin:0 0 8px;text-align:center">' + pt('readOut') + '</p><button type="button" class="btn" id="prswap">' + pt('swapB') + '</button><button type="button" class="lnk sm" id="pragain" style="display:block;margin:4px auto 0">' + pt('stay') + '</button>'
      : '<button type="button" class="btn" id="prnext">' + (PR.tag === c.lines.length - 1 ? pt('all') : pt('next')) + '</button>') + '</div></div>';
  pill(); $('prback').onclick = prHome; if ($('prw')) $('prw').onchange = e => { prLast(e.target.value); prRead(); };
  document.querySelectorAll('.prl').forEach(b => b.onclick = () => { PR.tag = +b.dataset.j; prRead(true); });
  if ($('prnext')) $('prnext').onclick = () => { PR.tag++; prRead(true); const n = document.querySelector('.prl.on'); if (n) n.scrollIntoView({ block: 'center' }); };
  if (end) { $('prswap').onclick = prAskNo; $('pragain').onclick = () => { prRead(); window.scrollTo(0, 0); }; }
}

/* ---------------------------------------------------------------- the booking phone */
function prAskNo() {
  const go0 = () => modal('<h2>' + pt('which') + '</h2><p class="mut sm">' + pt('whichT') + '</p><input class="in prin" id="prnoi" type="text" inputmode="numeric" maxlength="7" autocomplete="off" aria-label="' + pt('cardNo') + '"><p class="warn sm" id="prnoe" style="min-height:18px;margin:8px 0 0"></p><div class="acts"><button type="button" class="btn ghost" data-n>' + pt('back') + '</button><button type="button" class="btn" data-y>' + pt('start') + '</button></div>',
    (m, close) => { const i = m.querySelector('#prnoi'), e = m.querySelector('#prnoe'); i.focus();
      const go = () => { const no = i.value.replace(/\D/g, ''), l = PR.list;
        if (no.length !== 6) { e.textContent = pt('six'); return; }
        if (no.slice(0, 2) !== l.day.slice(8)) { e.textContent = pt('otherDay', dmy(l.day)); prLoad(); return; }
        close(); partyPick({ no: no, t: Date.now(), day: l.day, card: prCard(no) }); };
      m.querySelector('[data-y]').onclick = go; i.onkeydown = k => { if (k.key === 'Enter') go(); }; m.querySelector('[data-n]').onclick = close; });
  if (S.view !== 'phome') prHome();   // the box always sits over practice home
  if (S.ord && S.ord.prac) ask(pt('open'), pt('openT', prShow(S.ord.prac)), pt('startNew'), pt('keep')).then(y => { if (y) { S.ord = null; DB.del('kv', 'pord'); prHome(); go0(); } else orderScreen(); });
  else go0();
}
function prCompare(card, o) {   // one tick for the party and one per design; a wrong size makes that design wrong. Rows: [right, the line in English for the office, the line in his language]
  const nm = (d, q) => q.map((v, i) => v ? lbl(d, i) + ' × ' + v : '').filter(Boolean).join(', '), book = {}, rows = [];
  const row = (ok, k, ...a) => rows.push([ok, ptEn(k, ...a.map(x => x || PW.nothing[0])), pt(k, ...a.map(x => x || pt('nothing')))]);
  o.lines.forEach(l => { const q = l.q.map((v, i) => v + l.ex[i] + l.bo[i]); if (sum(q)) book[l.d] = q; });
  if (o.code === card.party[0]) row(1, 'rP', card.party[1]); else row(0, 'rPx', card.party[1], o.party);
  card.lines.forEach(l => { const b = book[l.d]; delete book[l.d];
    if (!b) row(0, 'rNot', l.d, nm(l.d, l.q)); else if (b.join() === l.q.join()) rows.push([1, l.d + ' · ' + prPcs(b), l.d + ' · ' + prPcs(b)]); else row(0, 'rDiff', l.d, nm(l.d, l.q), nm(l.d, b)); });
  Object.keys(book).forEach(d => row(0, 'rExtra', d, nm(d, book[d])));
  return rows;
}
async function prFinish() {
  const o = S.ord, L = o.lines.filter(l => linePcs(l)); if (!L.length) return; if (!prCan()) return prTick();
  const card = o.card, rows = prCompare(card, o), n = L.length, scans = L.filter(l => l.how === 'scan').length, secs = Math.min(900, Math.round((Date.now() - o.started) / 1000)), right = rows.filter(r => r[0]).length;
  const book = L.map(l => [l.d, l.q.map((v, i) => v + l.ex[i] + l.bo[i])]);
  const it = { pid: o.pid, fair: PR.list.fair, by: S.sess.user.id, o: { pid: o.pid, day: o.day, at: new Date(Date.now() + 330 * 60000).toISOString().slice(0, 16).replace('T', ' '), no: o.prac, party: o.party, scans: scans, typed: n - scans, secs: secs, right: right, all: rows.length,
    wrong: rows.filter(r => !r[0]).map(r => r[1]), card: card.lines.map(l => [l.d, l.q]), book: book } };
  PR.out.push(it); await DB.put('kv', 'pout', PR.out);   // on the phone first, then sent
  PR.hist.unshift({ by: it.by, day: o.day, scans: scans, n: n, secs: secs, right: right, all: rows.length }); PR.hist = PR.hist.slice(0, 600); await DB.put('kv', 'phist', PR.hist);
  S.ord = null; UNDO = []; await saveChain; await DB.del('kv', 'pord'); buzz([20, 40, 20]);
  S.view = 'pres'; const all = right === rows.length;
  app().innerHTML = topBar(pt('how'), pt('card', prShow(o.prac))) + '<div class="wrap"><div class="card" style="text-align:center"><div class="prbig ' + (all ? 'ok' : 'no') + '">' + (all ? pt('allRight') : pt('nRight', right, rows.length)) + '</div><p class="sm mut" style="margin:6px 0 0">' + pt('took', n, (secs >= 60 ? Math.floor(secs / 60) + ' min ' : '') + secs % 60 + ' s', Math.round(secs / n), scans) + '</p></div>' +
    '<div class="card" style="padding:2px 12px">' + rows.slice().sort((a, b) => a[0] - b[0]).map(r => '<div class="prr' + (r[0] ? '' : ' x') + '"><i>' + (r[0] ? '✓' : '✗') + '</i><span>' + esc(r[2]) + '</span></div>').join('') + '</div><p class="xs mut">' + pt('kept') + '</p><div class="pad" style="height:140px"></div></div>' +
    '<div class="bar"><div class="in2"><button type="button" class="btn" id="prsw">' + pt('swapP') + '</button><button type="button" class="lnk sm" id="prhm" style="display:block;margin:4px auto 0">' + pt('home') + '</button></div></div>';
  pill(); window.scrollTo(0, 0); $('prsw').onclick = () => { prRead(); window.scrollTo(0, 0); }; $('prhm').onclick = prHome; prFlush();
}
async function prFlush() {   // rounds waiting on this phone; each goes under the name of who booked it, once
  if (PR.busy || !S.sess || !PR.out.length) return; PR.busy = true;
  try { for (const it of PR.out.filter(x => x.by === S.sess.user.id && !x.bad)) {
    let r; try { r = await call('api_frpSave', it.fair, it.o); } catch (e) { if (!e.srv) break; r = { error: e.message }; }
    if (r && r.error) it.bad = r.error; else PR.out = PR.out.filter(x => x.pid !== it.pid);   // refused: stays on the phone, tried again when the app opens
    await DB.put('kv', 'pout', PR.out.map(x => Object.assign({}, x, { bad: '' }))); } } finally { PR.busy = false; if (PR.on) pill(); }
}
