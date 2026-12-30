/* Drop here on the road (owner 29 Dec: 'yes, salesmen too'): a cheque, a shop agreement, a return paper or any paper, from the Sales app.
   The photo is kept on this phone first and goes through the same outbox as the orders, so it works without internet and is never filed twice
   (phone id + fingerprint of the photo). The server (Sdr.js) reads it and files it; here only a plain word comes back: 'Cheque photo', or
   'With the office'. A cheque or a return paper then asks whose it is (one tap); a return paper offers the return request that is here already. */
'use strict';
document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>.drl{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:44px;padding:0 4px;font-size:12px;font-weight:600;line-height:1.2}.drl span{max-width:72px}.drp{display:flex;gap:10px;overflow-x:auto;padding:10px 0 4px}.drg{position:relative;flex:none}.drg img{width:104px;height:138px;object-fit:cover;border-radius:12px;background:var(--band);display:block}.drg .lnk{position:absolute;top:2px;right:2px;background:rgba(255,255,255,.9);border-radius:999px;color:var(--ink)}.drk{flex-wrap:wrap}</style>');
const DR_K = [['chq', 'Cheque'], ['ret', 'Return paper'], ['shop', 'Shop agreement']], DR_MAX = 15e6;
const drBtn = () => '<button type="button" class="lnk drl" id="tdr">' + ico('drop') + '<span>Drop here</span></button>';
const drKeep = () => keep('dr', S.dr);
/* ---- the photo: 1,800 px, sharp enough to read, light enough to send */
const drLoad = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('This photo could not be opened.')); im.src = src; });
async function drSmall(f) {
  const u = URL.createObjectURL(f), im = await drLoad(u).finally(() => URL.revokeObjectURL(u)), k = Math.min(1, 1800 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.82).split(',')[1];
}
const drFile = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => no(new Error('This file could not be opened.')); r.readAsDataURL(f); });
const drSha = async b => new Uint8Array(await crypto.subtle.digest('SHA-256', b));
async function drPrint(H) {   // the fingerprint of the original photos, the same way as the main app's Drop here
  try { if (H.length === 1) return drHex(H[0]); const all = new Uint8Array(H.length * 32); H.forEach((h, i) => all.set(h, i * 32)); return drHex(await drSha(all)); } catch (e) { return ''; } }
const drHex = h => [...h].map(b => b.toString(16).padStart(2, '0')).join('');
/* ---- what goes to the server; two pages or more become one PDF at the moment of sending */
async function dropArgs(x) {
  const o = { pid: x.pid, kind: x.kind || '', name: x.name, mime: x.mime, key: x.key, pages: x.pg.length, b64: x.pg[0] }; if (x.pg.length < 2) return o;
  if (!window.jspdf) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('no internet')); }; document.head.appendChild(s); });
  let doc = null; for (const b of x.pg) { const p = 'data:image/jpeg;base64,' + b, im = await drLoad(p), land = im.width > im.height, W = land ? 297 : 210, H = land ? 210 : 297, k = Math.min(W / im.width, H / im.height), w = im.width * k, h = im.height * k;
    if (!doc) doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', orientation: land ? 'l' : 'p' }); else doc.addPage('a4', land ? 'l' : 'p'); doc.addImage(p, 'JPEG', (W - w) / 2, (H - h) / 2, w, h); }
  o.mime = 'application/pdf'; o.b64 = doc.output('datauristring').split(',').pop(); return o;
}
/* ---- the box: photo, next page, send */
function dropBox() {
  const pg = [], H = []; let kind = '', name = '', mime = 'image/jpeg', busy = 0;
  modal('', (m, close) => {
    const box = m.querySelector('.box'), pick = (t, i, a, cls) => '<label class="btn ' + (cls || 'ghost') + '">' + ico(i) + t + '<input type="file" ' + a + ' hidden></label>';
    const draw = () => {
      const pdf = mime !== 'image/jpeg';
      box.innerHTML = '<h2>Drop here</h2><p class="mut sm">' + (pg.length ? (pdf ? esc(name) : pg.length > 1 ? 'Pages of one paper.' : 'More pages of the same paper? Add them, or send it.') : 'A cheque, agreement, return paper or any other. It is filed for the office; without internet it waits here and goes by itself.') + '</p>' +
        (pg.length && !pdf ? '<div class="drp">' + pg.map((b, i) => '<div class="drg"><img alt="Page ' + (i + 1) + '" src="data:image/jpeg;base64,' + b + '"><button type="button" class="lnk" data-x="' + i + '" aria-label="Take out page ' + (i + 1) + '">' + ico('x') + '</button></div>').join('') + '</div>' : '') +
        (pg.length ? '<p class="sm" style="margin:10px 0 6px"><b>What is it?</b> <span class="mut">optional, the app reads it</span></p><div class="chips drk">' + DR_K.map(k => '<button type="button" class="chip" data-k="' + k[0] + '" aria-pressed="' + (kind === k[0]) + '">' + k[1] + '</button>').join('') + '</div><button type="button" class="btn" data-y>Send</button>' : '') +
        (busy ? '<p class="sm mut" role="status">Reading the photo…</p>' : '') +
        (pdf ? '' : '<div class="big2" style="margin:10px 0 0">' + pick(pg.length ? 'Next page' : 'Take a photo', 'cam', 'accept="image/*" capture="environment" data-f', pg.length ? 'ghost' : ' ') + pick(pg.length ? 'More photos' : 'Photo or PDF', 'file', (pg.length ? 'accept="image/*"' : 'accept="image/*,application/pdf"') + ' multiple data-f') + '</div>') +
        '<button type="button" class="more" data-n>' + (pg.length ? 'Not this paper' : 'Close') + '</button>';
      box.querySelector('[data-n]').onclick = close; box.querySelectorAll('[data-f]').forEach(i => i.onchange = () => add([...i.files]));
      box.querySelectorAll('[data-x]').forEach(b => b.onclick = () => { pg.splice(+b.dataset.x, 1); H.splice(+b.dataset.x, 1); draw(); });
      box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { kind = kind === b.dataset.k ? '' : b.dataset.k; draw(); });
      const y = box.querySelector('[data-y]'); if (y) y.onclick = async () => { y.disabled = true; const x = { pid: pid('D'), kind: kind, name: name, mime: mime, key: await drPrint(H), pg: pg.slice() };
        try { await queue('drop', x, (DR_K.find(k => k[0] === kind) || ['', 'Paper'])[1] + ' · ' + new Date().toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })); } catch (e) { y.disabled = false; return toast('This phone has no room to keep the photo. Free some space, then tap Send again.'); }
        close(); buzz(20); toast(S.net ? 'Saved on this phone · sending' : 'Saved on this phone · goes when the signal is back'); if (S.tab === 'today' && !S.cur) today(); };
    };
    const add = async L => {
      for (const f of L) {
        if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) { if (pg.length) { toast('Send the PDF on its own.'); continue; } if (f.size > DR_MAX) { toast('This PDF is over 15 MB.'); continue; } try { pg.push(await drFile(f)); H.push(await drSha(await f.arrayBuffer()).catch(() => new Uint8Array(0))); name = f.name; mime = 'application/pdf'; } catch (e) { toast(e.message); } break; }
        if (pg.length >= 10) { toast('10 pages at most in one paper.'); break; } busy++; draw();
        try { const b = await drSmall(f); let h; try { h = await drSha(await f.arrayBuffer()); } catch (e) { h = new Uint8Array(0); } pg.push(b); H.push(h); name = name || f.name || 'photo.jpg'; } catch (e) { toast(e.message); } finally { busy--; }
      }
      draw();
    };
    draw();
  });
}
/* ---- the answer: kept 7 days on this phone (Papers sent, on Today) */
function dropGot(it, r) {
  const x = { pid: it.x.pid, d: todayIso(), at: it.at, sort: r.sort ? 1 : 0, w: r.where || '', k: r.k || '', sug: r.sug || [], tw: r.twice ? r.at || '1' : '', q: r.k && !r.c && !r.twice ? 1 : 0 };
  S.dr = [x].concat((S.dr || []).filter(y => y.pid !== x.pid)).slice(0, 30); drKeep();
  const askNow = x.q && Date.now() - it.t < 180000 && !document.hidden && !document.querySelector('.modal');   // else the question waits in Papers sent
  if (!askNow) toast(x.tw ? 'This paper is in already. Not filed twice.' : x.sort ? 'Sent ✓ The office will place it' : 'Filed ✓ ' + x.w);
  if (S.tab === 'today' && !S.cur && !document.querySelector('.modal')) today();
  if (askNow) { const o = document.querySelector('.toast'); if (o) o.remove(); dropAsk(x); }
}
function dropAsk(x) {   // whose is it? His own parties; the ones read off the paper first
  modal('<h2>' + esc(x.w) + ' filed</h2><p class="mut sm">' + (x.sug.length ? 'Is it from this party?' : 'Whose is it?') + (x.k === 'chq' ? ' Alisha and Mahesh are told.' : '') + '</p>' +
    x.sug.map((s, i) => '<button type="button" class="btn' + (i ? ' ghost' : '') + '" data-c="' + esc(s[0]) + '" style="margin-top:8px">' + (i ? '' : 'Yes: ') + esc(s[1]) + '</button>').join('') +
    '<input class="in" id="drq" placeholder="' + (x.sug.length ? 'Another party' : 'Find a party or town') + '" autocomplete="off" style="margin:12px 0 4px"><div id="drl"></div><button type="button" class="more" data-n>Not now</button>', (m, close) => {
    const done = async c => { close(); x.q = 0; const p = pty(c); x.p = p ? shortN(p) : (x.sug.find(s => s[0] === c) || [])[1] || ''; if (x.k === 'ret' && rtOn() && p) x.rt = c; drKeep(); await queue('dparty', { pid: x.pid, c: c }, x.w + ' · ' + x.p); buzz(20);
      if (S.tab === 'today' && !S.cur) today(); if (x.rt) dropRet(x); else toast(x.p + ' ✓'); };
    const wire = () => m.querySelectorAll('[data-c]').forEach(b => b.onclick = () => done(b.dataset.c));
    const show = () => { const q = m.querySelector('#drq').value.trim().toUpperCase(), R = q ? P().filter(p => (p[0] + ' ' + p[1] + ' ' + p[2]).toUpperCase().includes(q)).slice(0, 20) : [];
      m.querySelector('#drl').innerHTML = R.map(p => '<button type="button" class="row" data-c="' + esc(p[0]) + '"><div class="m"><b>' + esc(shortN(p)) + '</b><span class="xs mut">' + esc(p[2] || '') + '</span></div>' + ico('go') + '</button>').join('') || (q ? '<p class="sm mut">No party matches.</p>' : ''); wire(); };
    m.querySelector('#drq').oninput = show; m.querySelector('[data-n]').onclick = close; wire(); });
}
async function dropRet(x) {   // the paper is filed; the return itself still needs Niraj's yes
  const p = pty(x.rt); if (!p) return toast('Switch to the zone of ' + (x.p || 'this party') + ' first.');
  if (await ask('Ask for this return?', 'The paper of ' + shortN(p) + ' is filed. The goods can come back only after Niraj says yes.', 'Ask for the return', 'Later')) { x.rt = ''; drKeep(); if (S.tab === 'today' && !S.cur) today(); returnBox(p); }
}
function dropToday() {   // Papers sent: those on this phone first, then the last 7 days
  const lo = new Date(Date.now() + 198e5 - 7 * 864e5).toISOString().slice(0, 10), W = waiting('drop'), R = (S.dr || []).filter(x => x.d >= lo), open = R.filter(x => x.q || x.rt).length;
  if (!W.length && !R.length) return '';
  const row = (a, b, r) => '<div class="row"><div class="m"><b>' + esc(a) + '</b><span class="xs mut">' + esc(b) + '</span></div><div class="r">' + r + '</div></div>';
  return fold('dr', 'Papers sent', open ? open + ' to answer' : W.length + R.length, W.map(x => row(x.label, x.err || x.at, '<span class="tag ' + (x.err ? 'red' : 'amb') + '">' + (x.err ? 'Not sent' : 'On this phone') + '</span>')).join('') +
    R.map((x, i) => row(x.w || 'Paper', [x.p, x.at].filter(Boolean).join(' · '), x.q ? '<button type="button" class="vpk" data-dq="' + i + '">Whose?</button>' : x.rt ? '<button type="button" class="vpk" data-dr="' + i + '">Ask return</button>' : '<span class="tag ' + (x.tw || x.sort ? 'core' : 'grn') + '">' + (x.tw ? 'In already' : x.sort ? 'With the office' : 'Filed') + '</span>')).join(''), open);
}
function wireDrop() {
  const lo = new Date(Date.now() + 198e5 - 7 * 864e5).toISOString().slice(0, 10), R = (S.dr || []).filter(x => x.d >= lo); if ($('tdr')) $('tdr').onclick = dropBox;
  document.querySelectorAll('[data-dq]').forEach(b => b.onclick = () => dropAsk(R[+b.dataset.dq])); document.querySelectorAll('[data-dr]').forEach(b => b.onclick = () => dropRet(R[+b.dataset.dr]));
}
