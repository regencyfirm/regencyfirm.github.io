/* Offer today (owner 30 Dec): one line on Today, 'n parties due a core refill'; a tap opens the list, a party opens its order on 'For this party'.
   The same rule as sugFor in sug.js (core only), worked out for the whole zone from the copy on this phone, so it needs no signal.
   Beside it: parties within Rs 1 lakh of the next turnover slab, with their last order; on Mondays they have their own line on Today.
   Loaded after sug.js, before app.js. */
'use strict';
function ofrDue() {   // [{ p: party, n: kinds, need: pcs, days: since the last of them }], most pieces first; null = the stock or the party list is not on this phone yet
  const G = S.G, C = S.C; if (!G || !G.p || !C || !C.rows || !S.D || !S.D.sales) return null;
  const key = [S.zone, G.v, C.v, S.D.at, todayIso(), S.ob.length].join('|'); if (S.ofM && S.ofM.key === key) return S.ofM.L;
  const by = {}; C.rows.forEach(r => { const k = (C.ks || [])[r[12]]; if (k && catSet(r)) (by[k] = by[k] || new Set()).add(r[0]); });
  const L = P().map(p => { const b = G.p[p[0]]; if (!b) return null; const W = S.ob.filter(x => x.kind === 'order' && x.o.pc === p[0]);
    const c = b.c.map(x => { const days = Math.max(0, daysAgo(x[2])); return { k: x[0], rate: Math.round(x[1]), days: days, need: Math.round(x[1] - Math.max(0, x[3] - x[1] * days / 30)) }; })
      .filter(x => by[x.k] && x.need >= x.rate / 2 && !W.some(w => w.o.lines.some(l => by[x.k].has(l.d))));
    return c.length ? { p: p, n: c.length, need: sum(c.map(x => x.need)), days: Math.min(...c.map(x => x.days)) } : null; }).filter(Boolean).sort((a, b) => b.need - a.need);
  S.ofM = { key: key, L: L }; return L;
}
function ofrLast(c, bill) {   // the party's last order: the newer of its last Pratham bill and its last order in the app
  const o = ((S.D.sales || {}).orders || []).filter(x => x[2] === c).map(x => String(x[1]).slice(0, 10)).sort().pop() || ''; return o > String(bill || '') ? o : String(bill || '');
}
const ofrNear = () => { const N = (S.D.sales || {}).nudge || {}; return P().filter(p => N[p[0]]).map(p => ({ p: p, n: N[p[0]], at: ofrLast(p[0], N[p[0]][4]) })).sort((a, b) => a.n[0] - b.n[0]); };
function ofrLine() {
  const L = ofrDue(), N = new Date(todayIso() + 'T00:00:00').getDay() === 1 ? ofrNear() : [], one = (k, t, v) => '<button type="button" class="fold tvl" data-ofr="' + k + '"><h3>' + t + '</h3><span class="fv mut">' + v + '</span>' + ico('go') + '</button>';
  const n = x => x.length + (x.length === 1 ? ' party' : ' parties');
  return '<div id="ofl">' + (L && L.length ? one('c', 'Offer today: core refill', n(L)) : '') + (N.length ? one('s', 'Near the next slab', n(N)) : '') + '</div>';
}
function ofrWire() { document.querySelectorAll('#ofl [data-ofr]').forEach(b => b.onclick = () => { S.ofk = b.dataset.ofr; window.scrollTo(0, 0); ofrPage(); }); }
function ofrFresh() { const e = $('ofl'); if (!e || S.cur || S.tab !== 'today') return; const h = ofrLine(); if (e.outerHTML !== h) { e.outerHTML = h; ofrWire(); } }   // new stock came in while Today is open
function ofrPage() {
  S.cur = { k: 'ofr' }; const L = ofrDue() || [], N = ofrNear(), on = S.ofk === 's' && N.length ? 's' : 'c', back = '<button type="button" class="lnk" id="yb0" aria-label="Back">' + ico('back') + '</button>';
  const seg = (k, t, n) => '<button type="button" class="sgb" data-ofr="' + k + '" aria-pressed="' + (on === k) + '"><span class="sgn">' + n + '</span>' + t + '</button>';
  const ago = n => n === 0 ? 'last bought today' : n === 1 ? 'last bought yesterday' : 'last bought ' + n + ' days ago';
  page('Offer today', '', (N.length ? '<div class="seg" role="group" aria-label="What to offer">' + seg('c', 'Core refill', L.length) + seg('s', 'Near the next slab', N.length) + '</div>' : '') +
    '<div class="sh">' + (on === 'c' ? '<p class="lh">Tap a party: its order opens with what it is short of</p>' + (L.length ? L.map(x => prow(x.p, '<b>' + fmt(x.need) + ' pcs</b><span class="xs mut">' + x.n + (x.n === 1 ? ' kind' : ' kinds') + '</span>', esc(x.p[2] || '') + ' · ' + ago(x.days))).join('') : '<p class="sm mut">No party is due a core refill.</p>')
      : '<p class="lh">Within ₹1 lakh of the next turnover slab</p>' + N.map(x => prow(x.p, '<b>' + rs(x.n[0]) + '</b><span class="xs mut">more for ' + x.n[1] + '%</span>', esc(x.p[2] || '') + (x.at ? ' · last order ' + dm(x.at) : ''))).join('')) + '</div>', '', back);
  $('yb0').onclick = () => go(S.tab || tabs()[0]);
  app().querySelectorAll('.seg [data-ofr]').forEach(b => b.onclick = () => { S.ofk = b.dataset.ofr; ofrPage(); });
  app().querySelectorAll('[data-p]').forEach(b => b.onclick = () => on === 's' ? party(b.dataset.p) : (S.osv = '', S.sq = '', S.sf = '', startOrder(b.dataset.p)));
}
wAdd(`
Offer today | ఈరోజు ఆఫర్ చేయండి | आज ऑफर करें
Offer today: core refill | ఈరోజు ఆఫర్: కోర్ రీఫిల్ | आज का ऑफर: कोर रीफिल
Near the next slab | తర్వాతి స్లాబ్ దగ్గర | अगले स्लैब के पास
{n1} party | {n1} పార్టీ | {n1} पार्टी
Tap a party: its order opens with what it is short of | పార్టీని నొక్కండి: తగ్గిన సరుకుతో ఆర్డర్ తెరుచుకుంటుంది | पार्टी दबाएँ: जो माल कम है उसके साथ ऑर्डर खुलेगा
No party is due a core refill. | ఏ పార్టీకీ కోర్ రీఫిల్ అవసరం లేదు. | किसी पार्टी को कोर रीफिल नहीं चाहिए।
Within ₹1 lakh of the next turnover slab | తర్వాతి టర్నోవర్ స్లాబ్‌కు ₹1 లక్ష లోపు | अगले टर्नओवर स्लैब से ₹1 लाख के अंदर
last order {d1} | చివరి ఆర్డర్ {d1} | आखिरी ऑर्डर {d1}
last bought today | ఈరోజే కొన్నారు | आज ही खरीदा
last bought yesterday | నిన్న కొన్నారు | कल खरीदा
last bought {n1} days ago | {n1} రోజుల క్రితం కొన్నారు | {n1} दिन पहले खरीदा
{n1} kind | {n1} రకం | {n1} किस्म
{n1} kinds | {n1} రకాలు | {n1} किस्में
more for {n1}% | మరి {n1}% కోసం | और, {n1}% के लिए
`);
