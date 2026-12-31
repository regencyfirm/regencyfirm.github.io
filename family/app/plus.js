/* Regency Family, second part (30 Dec 2026): add a paper, 'If something happens' without internet, ask for a paper, remind me, larger text.
   A picture waits on this phone only until it is sent (the server files it once, by the phone's own id), then it is deleted; signing out deletes it
   too. 'If something happens' is words only: whom to call, what to do, where each paper is. Server: Fmp2.js. app.js draws the other screens. */
'use strict';
document.head.insertAdjacentHTML('beforeend', '<style>' + [
  '.two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 4px}.two.one{grid-template-columns:1fr}.tl{display:flex;align-items:center;gap:10px;min-height:64px;border-radius:16px;padding:10px 14px;text-align:left;font-weight:700;font-size:15px;line-height:1.25;background:var(--navy);color:#fff}.tl.w{background:#fff;color:var(--navy);box-shadow:inset 0 0 0 1.5px var(--navy)}.tl:active{opacity:.85}',
  '.obx{display:flex;align-items:center;gap:10px;width:100%;min-height:48px;margin:8px 0 0;padding:8px 14px;border-radius:14px;background:var(--ambg);color:#7c3a05;font-size:14px;font-weight:600;text-align:left}.obx.bad{background:#fdecec;color:var(--deep)}.obx .m{flex:1;min-width:0}',
  '.pgs{display:flex;gap:10px;overflow-x:auto;padding:4px 0 12px}.pg{position:relative;flex:none}.pg img{display:block;width:104px;height:138px;object-fit:cover;border-radius:12px;background:var(--line)}.pg .x{position:absolute;top:0;right:0;width:44px;height:44px;display:grid;place-items:center}.pg .x i{width:28px;height:28px;border-radius:50%;background:#fff;color:var(--ink);display:grid;place-items:center;font:700 18px/1 Montserrat,sans-serif;box-shadow:0 1px 4px rgba(18,18,18,.3)}',
  '.cam{position:relative;overflow:hidden;cursor:pointer}.cam input{position:absolute;inset:0;opacity:0;width:100%;height:100%;font-size:0;cursor:pointer}.cam:focus-within{outline:2px solid var(--navy);outline-offset:2px}.pgn{flex:none;width:104px;height:138px;border-radius:12px;border:2px dashed var(--navy);color:var(--navy);font-weight:700;font-size:14px;display:grid;place-items:center;text-align:center}',
  '.big1{background:#fff;border-radius:16px;padding:20px 16px;display:grid;gap:12px;text-align:center}.big1 .ic{width:44px;height:44px;margin:0 auto;color:var(--navy)}.lbl{display:block;font-weight:700;font-size:15px;margin:16px 0 6px}.lbl small{font-weight:500;color:var(--mut);font-size:13px}',
  '.pk{display:flex;flex-wrap:wrap;gap:8px}.pk button{min-height:46px;padding:0 16px;border-radius:12px;background:#fff;border:1.5px solid var(--grey);font-weight:600;font-size:15px}.pk button[aria-pressed=true]{background:var(--navy);border-color:var(--navy);color:#fff}select.in{font-family:inherit;appearance:none;-webkit-appearance:none;min-height:50px;padding-right:40px;font-weight:600;color:var(--ink);background:#fff url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23393185%27 stroke-width=%272.2%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E") no-repeat right 12px center/20px}',
  '.sos{font-size:17px;line-height:1.45}.sos h3{font-size:21px;margin:20px 0 8px}.cl{background:#fff;border-radius:16px;padding:14px;margin:0 0 10px}.cl b{display:block;font-size:19px;line-height:1.2}.cl .mut{font-size:15px}.cl .btn{margin-top:10px;display:flex;align-items:center;justify-content:center;gap:10px;min-height:54px;padding:10px}.cl p{margin:8px 0 0;font-size:15px}',
  '.st{list-style:none;margin:0;padding:0;counter-reset:n}.st li{counter-increment:n;position:relative;padding:12px 0 12px 44px;border-bottom:1px solid var(--line)}.st li:last-child{border:0}.st li:before{content:counter(n);position:absolute;left:0;top:11px;width:30px;height:30px;border-radius:50%;background:#ecebf8;color:var(--navy);font:700 15px/30px Montserrat,sans-serif;text-align:center}.st .lnk{font-size:15px;padding:0;text-align:left}',
  '.sr{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 0;text-align:left;border-bottom:1px solid var(--line);font-weight:600}.sr:last-child{border:0}.sr .ic{color:var(--navy)}.sr .m{flex:1;min-width:0}.sr .m small{display:block;font-size:14px;font-weight:500;color:var(--mut)}.sr .go{color:var(--mut);transform:rotate(180deg);width:18px}.in2{padding:12px 0;border-bottom:1px solid var(--line)}.in2:last-child{border:0}.in2 b{display:block}.in2 span{display:block;font-size:15px;color:var(--mut)}',
  '.bell{flex:none;width:44px;height:44px;display:grid;place-items:center;color:var(--navy);border-radius:50%}.bell:active{background:#f1f0fb}.seg{display:flex;background:var(--band);border-radius:12px;padding:3px;gap:3px;margin:6px 0 12px}.seg button{flex:1;min-height:46px;border-radius:10px;font-weight:600;font-size:15px}.seg button[aria-pressed=true]{background:#fff;color:var(--navy);box-shadow:0 1px 3px rgba(18,18,18,.16)}',
  '.big body{zoom:1.2;min-height:calc(100vh / 1.2)}.big .modal .box{max-height:calc(92vh / 1.2)}.big .row .m b,.big .dr a .m b{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.big .top .t small,.big .m>span{white-space:normal!important}'
].join('') + '</style>');
const GI2 = {   // more drawn icons, the same line weight as app.js
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', help: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v5M12 16v.01"/>', call: '<path d="M6 4h4l1.5 4.5-2 1.5a11 11 0 0 0 4.5 4.5l1.5-2L20 14v4c0 1.5-1 2-2 2C10.5 19.5 4.5 13.5 4 6c0-1 .5-2 2-2z"/>',
  bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z"/><path d="M10 21h4"/>', wait: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l3 3"/>', people: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16 6.5a3 3 0 0 1 0 5.5M17.5 14.5c2 .7 3 2.3 3 4.5"/>', will: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11h7M9 15h5"/>', ask: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M9 10.5h6"/>'
};
const backBtn = '<button type="button" class="lnk" id="tback" aria-label="Back">' + '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>';
const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

/* ---------------------------------------------------------------- larger text: everything a fifth bigger, names on two lines. Kept on this phone. */
const isBig = () => document.documentElement.classList.contains('big');
function setBig(on) { document.documentElement.classList.toggle('big', on); try { localStorage.setItem('rg_fmpbig', on ? '1' : ''); } catch (e) { /* for this visit */ } }
try { if (localStorage.getItem('rg_fmpbig')) document.documentElement.classList.add('big'); } catch (e) { /* normal */ }
const sizeSeg = () => '<div class="seg" role="group" aria-label="Text size">' + [['', 'Normal text'], ['1', 'Larger text']].map(x => '<button type="button" data-big="' + x[0] + '" aria-pressed="' + (isBig() === !!x[0]) + '">' + x[1] + '</button>').join('') + '</div>';
function sizeWire(root) { root.querySelectorAll('[data-big]').forEach(b => b.onclick = () => { setBig(!!b.dataset.big); root.querySelectorAll('[data-big]').forEach(o => o.setAttribute('aria-pressed', String(o === b))); }); }

/* ---------------------------------------------------------------- the pictures: true colours, light evened a little, sharp enough to read, light enough to send */
const loadImg = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('This photo could not be opened. Take it again.')); im.src = src; });
async function pageOf(file) {   // one photo -> { b: jpeg blob, w, h, u: picture for the screen }
  const u = URL.createObjectURL(file), im = await loadImg(u).finally(() => URL.revokeObjectURL(u)), k = Math.min(1, 2000 / Math.max(im.width, im.height)), c = document.createElement('canvas');
  c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
  try { crisp(g, c.width, c.height); } catch (e) { /* as taken */ }
  const b = await new Promise(z => c.toBlob(z, 'image/jpeg', .84)), out = { b: b, w: c.width, h: c.height }; c.width = c.height = 0; if (!b) throw new Error('This photo could not be opened. Take it again.');
  out.u = URL.createObjectURL(b); return out;
}
function crisp(g, W, H) {   // the same gain on red, green and blue, so colours stay as they are; then a light sharpening
  const I = g.getImageData(0, 0, W, H), d = I.data, h = new Uint32Array(256), Y = new Float32Array(W * H); let n = 0;
  for (let i = 0, p = 0; p < Y.length; i += 4, p++) { Y[p] = .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; if (p % 7 === 0) { h[Y[p] | 0]++; n++; } }
  let hi = 255, t = 0; while (hi > 0 && (t += h[hi]) < n * .02) hi--;
  const gain = Math.min(1.3, Math.max(1, 246 / Math.max(1, hi)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x, i = p * 4;
    const e = x && y && x < W - 1 && y < H - 1 ? Math.max(-24, Math.min(24, (Y[p] * 4 - Y[p - 1] - Y[p + 1] - Y[p - W] - Y[p + W]) * .22)) : 0;
    d[i] = d[i] * gain + e; d[i + 1] = d[i + 1] * gain + e; d[i + 2] = d[i + 2] * gain + e; }
  g.putImageData(I, 0, 0);
}
async function pdfOf(P) {   // several pages -> one PDF, A4, made on the phone (works without internet)
  const E = new TextEncoder(), parts = [], at = []; let len = 0;
  const put = x => { const b = typeof x === 'string' ? E.encode(x) : x; parts.push(b); len += b.length; }, obj = (n, head, body) => { at[n] = len; put(n + ' 0 obj\n' + head); if (body) { put('stream\n'); put(body); put('\nendstream'); } put('\nendobj\n'); };
  put('%PDF-1.4\n'); obj(1, '<</Type/Catalog/Pages 2 0 R>>'); obj(2, '<</Type/Pages/Count ' + P.length + '/Kids[' + P.map((p, i) => (3 + i * 3) + ' 0 R').join(' ') + ']>>');
  for (let i = 0; i < P.length; i++) { const p = P[i], n = 3 + i * 3, land = p.w > p.h, W = land ? 842 : 595, H = land ? 595 : 842, k = Math.min(W / p.w, H / p.h), w = p.w * k, h = p.h * k, jpg = new Uint8Array(await p.b.arrayBuffer());
    const draw = 'q ' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' + ((W - w) / 2).toFixed(2) + ' ' + ((H - h) / 2).toFixed(2) + ' cm /P Do Q';
    obj(n, '<</Type/Page/Parent 2 0 R/MediaBox[0 0 ' + W + ' ' + H + ']/Contents ' + (n + 1) + ' 0 R/Resources<</XObject<</P ' + (n + 2) + ' 0 R>>>>>>');
    obj(n + 1, '<</Length ' + draw.length + '>>\n', E.encode(draw)); obj(n + 2, '<</Type/XObject/Subtype/Image/Width ' + p.w + '/Height ' + p.h + '/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ' + jpg.length + '>>\n', jpg); }
  const x = len, N = 3 + P.length * 3; put('xref\n0 ' + N + '\n0000000000 65535 f \n'); for (let i = 1; i < N; i++) put(String(at[i]).padStart(10, '0') + ' 00000 n \n');
  put('trailer\n<</Size ' + N + '/Root 1 0 R>>\nstartxref\n' + x + '\n%%EOF'); return new Blob(parts, { type: 'application/pdf' });
}

/* ---------------------------------------------------------------- add a paper: photo first, then what it is and whose */
const MAX = 15e6, NP = 20;   // 15 MB (20 MB on the way), 20 pages
let ND = null;
function newDraft() { dropDraft(); const X = S.X || {}, me = S.sess.user.name; ND = { pg: [], pdf: null, kind: '', who: !S.sess.user.mgr && (X.ppl || []).indexOf(me) >= 0 ? me : '', name: '' }; }
function dropDraft() { if (ND) ND.pg.forEach(p => URL.revokeObjectURL(p.u)); ND = null; }
const camIn = (attr, body, cls) => '<label class="cam ' + cls + '">' + body + '<input type="file" ' + attr + ' aria-label="' + (/capture/.test(attr) ? 'Take a photo' : 'Choose a file') + '"></label>';
function addScreen() {
  if (!ND) newDraft(); const X = S.X, N = ND, has = N.pg.length || N.pdf; let b;
  if (!X) b = '<p class="empty">Open the app once with internet, then papers can be added even without it.</p>';
  else if (!has) b = '<div class="big1">' + ico('cam') + '<b>Photo of the paper, flat and in good light</b>' + camIn('accept="image/*" capture="environment" data-cam', 'Take a photo', 'btn') + camIn('accept="image/*,application/pdf" multiple data-cam', 'Choose a file', 'btn ghost') + '</div>';
  else b = '<div class="pgs">' + (N.pdf ? '<div class="pg"><span class="pgn" style="border-style:solid">PDF<br>' + mb(N.pdf.size) + '</span><button type="button" class="x" data-rm="0" aria-label="Take the file out"><i>×</i></button></div>' :
      N.pg.map((p, i) => '<div class="pg"><img src="' + p.u + '" alt="Page ' + (i + 1) + '"><button type="button" class="x" data-rm="' + i + '" aria-label="Take page ' + (i + 1) + ' out"><i>×</i></button></div>').join('') + (N.pg.length < NP ? camIn('accept="image/*" capture="environment" data-cam', '+ Next page', 'pgn') : '')) + '</div>' +
    '<label class="lbl" for="akind" style="margin-top:0">What is it?</label><select class="in" id="akind"><option value="">Pick one</option>' + X.kinds.map(k => '<option value="' + esc(k) + '"' + (k === N.kind ? ' selected' : '') + '>' + esc(k) + '</option>').join('') + '</select>' +
    '<span class="lbl">Whose is it?</span><div class="pk" role="group" aria-label="Whose is it?">' + X.ppl.map(p => '<button type="button" data-who="' + esc(p) + '" aria-pressed="' + (p === N.who) + '"' + (p === 'Family' ? '' : ' class="ndt"') + '>' + esc(p) + '</button>').join('') + '</div>' +
    '<label class="lbl" for="aname">Name <small>if you like</small></label><input class="in" id="aname" maxlength="60" autocomplete="off" placeholder="e.g. Car insurance" value="' + esc(N.name) + '">' +
    '<button type="button" class="btn" id="ago" style="margin-top:18px">Add to the family papers</button><p class="xs mut" style="text-align:center;margin:10px 0 0">The picture leaves this phone once it is filed.</p>';
  page('Add a paper', has && !N.pdf ? N.pg.length + ' page' + (N.pg.length > 1 ? 's' : '') : '', b, backBtn, true); $('tback').onclick = leaveAdd; const ps = document.querySelector('.pgs'); if (ps) ps.scrollLeft = 9999;   // the last page and 'Next page' in view
  document.querySelectorAll('[data-cam]').forEach(i => i.onchange = () => take([...i.files]));
  document.querySelectorAll('[data-rm]').forEach(x => x.onclick = () => { if (N.pdf) N.pdf = null; else URL.revokeObjectURL(N.pg.splice(+x.dataset.rm, 1)[0].u); addScreen(); });
  document.querySelectorAll('[data-who]').forEach(x => x.onclick = () => { N.who = x.dataset.who; document.querySelectorAll('[data-who]').forEach(o => o.setAttribute('aria-pressed', String(o === x))); });
  if ($('akind')) $('akind').onchange = () => { N.kind = $('akind').value; }; if ($('aname')) $('aname').oninput = () => { N.name = $('aname').value; }; if ($('ago')) $('ago').onclick = addGo;
}
const mb = n => (n / 1048576 < .1 ? '0.1' : (n / 1048576).toFixed(1)) + ' MB';
function leaveAdd() { const has = ND && (ND.pg.length || ND.pdf), out = () => { dropDraft(); go('home'); }; if (!has) return out();
  modal('<h2>Leave without adding?</h2><p class="mut">The photo is not kept.</p><div class="acts"><button type="button" class="btn ghost" data-y>Leave</button><button type="button" class="btn" data-n>Stay</button></div>', (m, close) => { m.querySelector('[data-n]').onclick = close; m.querySelector('[data-y]').onclick = () => { close(); out(); }; }); }
async function take(F) {
  const N = ND; if (!F.length || !N) return; const pdf = F.find(f => f.type === 'application/pdf');
  if (pdf) { if (N.pg.length || F.length > 1) return toast('A PDF is added by itself, one at a time'); if (pdf.size > MAX) return toast('That file is too big: 15 MB at most'); N.pdf = pdf; return addScreen(); }
  const tw = toast('Getting the page ready…');
  for (const f of F) { if (N.pg.length >= NP) { toast(NP + ' pages at most'); break; } try { const p = await pageOf(f); if (ND !== N) return URL.revokeObjectURL(p.u); N.pg.push(p); } catch (e) { toast(e.message); } }
  addScreen(); tw.remove();
}
async function addGo() {
  const N = ND, say = t => toast(t); if (!N.kind) { say('Pick what it is'); return $('akind').focus(); } if (!N.who) return say('Pick whose it is');
  if (/\d{9,}/.test(N.name.replace(/[\s-]/g, ''))) { say('Leave the long number out of the name'); return $('aname').focus(); }
  const b = $('ago'), ep = S.ep; b.disabled = true; b.textContent = 'Adding…';
  try {
    const f = N.pdf || (N.pg.length > 1 ? await pdfOf(N.pg) : N.pg[0].b); if (f.size > MAX) throw new Error('Too many pages for one go: add them in two parts');
    const d = new Date(), day = String(d.getDate()).padStart(2, '0') + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + d.getFullYear(), buf = await f.arrayBuffer(); if (S.ep !== ep) return;
    const x = { pid: uid(), t: 'paper', kind: N.kind, who: N.who, name: [N.who, N.name.trim() || N.kind.replace(/ ?\/ ?/g, ' or '), day].join(' · '), mime: f.type || 'image/jpeg', at: Date.now() };
    S.out.push(x); try { await DB.putPic(S.out, x.pid, buf); } catch (e) { S.mem[x.pid] = buf; }   // a phone that keeps nothing: sent while the app is open
    dropDraft(); go('home'); toast(navigator.onLine === false ? 'Kept on this phone. It goes by itself when there is internet.' : 'Sending…'); sendOut();
  } catch (e) { say(e.message || 'Could not add it'); b.disabled = false; b.textContent = 'Add to the family papers'; }
}
const uid = () => crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');

/* ---------------------------------------------------------------- waiting to go: one at a time, again until the server says it is in */
let sending = false;
const b64Of = buf => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = no; r.readAsDataURL(new Blob([buf])); });
async function sendOut() {
  if (sending || !S.sess || navigator.onLine === false || !S.out.some(x => !x.err)) return outDraw(); sending = true; const ep = S.ep; let filed = 0;
  try {
    for (const x of S.out.filter(y => !y.err)) {
      S.now = x.pid; outDraw(); let r;
      try {
        if (x.t === 'ask') r = await call('api_fmpAsk', x.name, x.at);
        else { const buf = S.mem[x.pid] || await DB.get('pic:' + x.pid); if (S.ep !== ep) return; r = buf ? await call('api_fmpAdd', x.pid, x.kind, x.who, x.name, x.mime, await b64Of(buf)) : { error: 'The picture is no longer on this phone. Add it again.' }; }
      } catch (e) { if (S.ep !== ep) return; if (!e.srv) break; x.n = (x.n || 0) + 1; if (x.n >= 5) x.err = e.message; keep('out', S.out); continue; }   // Google busy: tried again, five times
      if (S.ep !== ep) return; if (!r || r.busy) continue;
      if (r.error) { x.err = r.error; keep('out', S.out); continue; }
      S.out = S.out.filter(y => y !== x); delete S.mem[x.pid]; await DB.dropPic(S.out, x.pid).catch(() => {}); if (S.ep !== ep) return;
      if (x.t === 'ask') { if (S.X) { S.X.asks = r.asks; keep('X', S.X); } toast('Asked Avinash'); } else { filed++; toast(r.sort ? 'Filed. Avinash puts it on the right shelf.' : 'Filed in ' + r.where); }
    }
  } finally { sending = false; S.now = ''; if (S.ep === ep) outDraw(); }
  if (filed) refresh();
}
function outLine() {
  const L = S.out, bad = L.filter(x => x.err).length, p = L.filter(x => x.t !== 'ask').length, what = p === L.length ? p + ' paper' + (p > 1 ? 's' : '') : L.length + ' thing' + (L.length > 1 ? 's' : ''); if (!L.length) return '';
  return '<button type="button" class="obx' + (bad ? ' bad' : '') + '" id="obx">' + ico('wait') + '<span class="m">' + (bad ? bad + ' not added: tap to see why' : S.now ? 'Sending ' + what + '…' : cap(what) + ' waiting for internet') + '</span></button>';
}
function outDraw() { const el = $('obox'); if (!el) return; el.innerHTML = outLine(); if ($('obx')) $('obx').onclick = outBox; }
function outBox() {
  modal('<h2>Waiting on this phone</h2><p class="mut sm">Each goes by itself when the app is open with internet. Then the picture is deleted here.</p>' + S.out.map(x => '<div class="row"><div class="m"><b class="ndt">' + esc(x.t === 'ask' ? w('Ask') + ': ' + x.name : x.name) + '</b><span class="xs ' + (x.err ? 'warn' : 'mut') + '" style="white-space:normal">' + esc(x.err || (S.now === x.pid ? 'Sending…' : 'Waiting for internet')) + '</span></div>' +
    (S.now === x.pid ? '' : (x.err ? '<button type="button" class="lnk sm" data-ag="' + x.pid + '">Try again</button>' : '') + '<button type="button" class="lnk sm" data-dl="' + x.pid + '" style="color:var(--deep)">Delete</button>') + '</div>').join('') + '<div class="acts"><button type="button" class="btn" data-c>Close</button></div>', (m, close) => {
    m.querySelector('[data-c]').onclick = close;
    m.querySelectorAll('[data-ag]').forEach(b => b.onclick = () => { const x = S.out.find(y => y.pid === b.dataset.ag); close(); if (x) { x.err = ''; x.n = 0; keep('out', S.out); sendOut(); } });
    m.querySelectorAll('[data-dl]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Sure?'; return; } const id = b.dataset.dl; close(); if (S.now === id) return toast('It is being sent just now'); S.out = S.out.filter(y => y.pid !== id); delete S.mem[id]; await DB.dropPic(S.out, id).catch(() => {}); outDraw(); toast('Deleted from this phone'); });
  });
}

/* ---------------------------------------------------------------- 'If something happens': big and calm, readable without internet, words only */
const callNo = p => String(p).split(/[,\/]/).map(x => x.trim()).filter(Boolean);
const goRow = (k, icon, t, sub) => '<button type="button" class="sr" data-sos="' + k + '">' + ico(icon) + '<span class="m">' + esc(t) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span><svg class="ic go" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>';
const wordRx = w => String(w).split(',').map(x => x.trim()).filter(Boolean).map(x => new RegExp('(^|[^a-z0-9])' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)', 'i'));
const stepDocs = w => { const R = wordRx(w); return R.length ? D().docs.filter(d => { const t = d[1] + ' / ' + ((shelfOf(d[3]) || [])[1] || '') + ' / ' + d[4]; return R.some(r => r.test(t)); }) : []; };
const con1 = (c, first) => '<div class="cl"><b class="ndt">' + esc(c[0]) + '</b>' + (c[1] ? '<span class="mut ndt">' + esc(c[1]) + '</span>' : '') + callNo(c[2]).map(p => '<a class="btn' + (first ? '' : ' ghost') + '" href="tel:' + esc(p.replace(/[^0-9+]/g, '')) + '">' + ico('call') + 'Call ' + esc(p) + '</a>').join('') + (c[3] ? '<p class="ndt">' + esc(c[3]) + '</p>' : '') + '</div>';
function sosScreen() {
  const X = S.X && S.X.sos, v = S.sub; if (v && X) return sosPart(X, v);
  let b = '';
  if (!X) b = '<p class="empty">' + (S.X ? 'This page is not open for you.' : 'It comes onto this phone the first time the app is open with internet.') + '</p>';
  else {
    const L = X.plan ? X.plan.list : X.steps.map(t => [t, '']);
    b = '<h3 style="margin-top:4px">Call first</h3>' + (X.con.length ? con1(X.con[0], 1) + (X.con.length > 1 ? '<div class="sh">' + goRow('con', 'people', 'Then ' + X.con[1][0], X.con.length > 2 ? 'and ' + (X.con.length - 2) + ' more, in this order' : X.con[1][1]) + '</div>' : '') : '<p class="empty">Nobody is on the list yet.</p>') +
      '<h3>What to do</h3>' + (X.plan && !X.plan.ok ? '<p class="sm mut" style="margin:0 0 6px">Your draft: the family sees it once you approve it on the full page.</p>' : '') + '<div class="sh">' + steps(L.slice(0, 3)) + '</div>' + (L.length > 3 ? '<div class="sh">' + goRow('todo', 'dates', 'All ' + L.length + ' steps', '') + '</div>' : '') +
      '<h3>Where things are</h3><div class="sh">' + (D().K && D().K.length ? goRow('papers', 'papers', 'Every paper', D().docs.length + ' papers, by what they are') : '') + (X.acc.length ? goRow('acc', 'bank', 'Banks and policies', X.acc.length + ', with the nominee') : '') +
      (X.will && (X.will.t || X.will.ids.length) ? goRow('will', 'will', 'Will and nominations', '') : '') + (X.dig.length ? goRow('dig', 'key', 'Phone, e-mail and other accounts', '') : '') + (X.plan && X.steps.length ? goRow('steps', 'dates', 'The first week', X.steps.length + ' steps') : '') + (X.mem.length ? goRow('mem', 'people', 'The family', '') : '') + '</div>';
  }
  sosPage('If something happens', 'Works without internet', b, () => go('home'));
}
const steps = L => '<ol class="st">' + L.map((x, i) => { const n = x[1] ? stepDocs(x[1]).length : 0; return '<li><span class="ndt">' + esc(x[0]) + '</span>' + (n ? '<br><button type="button" class="lnk" data-w="' + esc(x[1]) + '">' + n + ' paper' + (n > 1 ? 's' : '') + ' for this ›</button>' : '') + '</li>'; }).join('') + '</ol>';
function sosPage(t, sub, b, back) { page(t, sub, '<div class="sos">' + b + '</div>', backBtn, true); $('tback').onclick = back;
  document.querySelectorAll('[data-sos]').forEach(x => x.onclick = () => sosGo(x.dataset.sos)); document.querySelectorAll('[data-w]').forEach(x => x.onclick = () => sosGo('w:' + x.dataset.w)); }
function sosGo(v) { const from = S.sub; S.subs = v ? (S.subs || []).concat([from]) : []; S.sub = v; window.scrollTo(0, 0); draw(); }
const sosBack = () => { S.sub = (S.subs || []).pop() || null; window.scrollTo(0, 0); draw(); };
function sosPart(X, v) {
  const two = (a, L) => '<div class="in2"><b class="ndt">' + esc(a) + '</b>' + L.filter(Boolean).map(t => '<span>' + esc(t) + '</span>').join('') + '</div>', box = h => '<div class="sh">' + (h || '<p class="empty">Nothing here yet.</p>') + '</div>', K = D().K || [], P = D().P || [];
  const docs = L => box(L.slice(0, 150).map(d => docRow(d, { plain: 1 })).join('')) + (L.length > 150 ? '<p class="empty">The first 150. Find the others in Papers.</p>' : ''), by = L => L.slice().sort((a, b) => a[7] - b[7] || a[1].localeCompare(b[1]));
  if (v === 'con') return sosPage('Call first', X.con.length + ' people, in this order', X.con.map((c, i) => con1(c, !i)).join(''), sosBack);
  if (v === 'todo') return sosPage('What to do', 'Step by step', box(steps(X.plan ? X.plan.list : X.steps.map(t => [t, '']))), sosBack);
  if (v === 'steps') return sosPage('The first week', '', box(steps(X.steps.map(t => [t, '']))), sosBack);
  if (v === 'acc') return sosPage('Banks and policies', 'Numbers are never kept on the phone', box(X.acc.map(a => two(a[1], [[a[0], a[2]].filter(Boolean).join(' · '), a[3] ? 'Nominee: ' + a[3] : '', a[4]]) + (docById(a[5]) ? docRow(docById(a[5]), { plain: 1 }) : '')).join('')), sosBack);
  if (v === 'will') return sosPage('Will and nominations', '', box(X.will.t ? '<p class="ndt" style="margin:12px 0">' + esc(X.will.t) + '</p>' : '') + (X.will.ids.length ? docs(X.will.ids.map(docById).filter(Boolean)) : ''), sosBack);
  if (v === 'dig') return sosPage('Phone, e-mail, accounts', 'No passwords anywhere', box(X.dig.map(a => two(a[0] + (a[1] ? ' · ' + a[1] : ''), [a[2] ? 'Recovery details: ' + a[2] : '', a[3]])).join('')), sosBack);
  if (v === 'mem') return sosPage('The family', '', box(X.mem.map(a => two(a[0], [a[1]])).join('')), sosBack);
  if (v === 'papers') return sosPage('Every paper', 'Tap a kind', box(K.map((k, i) => [k, i, D().docs.filter(d => d[8] === i).length]).filter(x => x[2]).map(x => goRow('k:' + x[1], /^ID/.test(x[0]) ? 'id' : shelfIcon(x[0]), x[0], x[2] + ' paper' + (x[2] > 1 ? 's' : ''))).join('')), sosBack);
  if (v.slice(0, 2) === 'k:') { const i = +v.slice(2), L = by(D().docs.filter(d => d[8] === i)); let h = ''; P.forEach((p, n) => { const Q = L.filter(d => d[7] === n); if (Q.length) h += '<h3' + (p === 'Family' ? '' : ' class="ndt"') + '>' + esc(p) + '</h3>' + docs(Q); }); return sosPage(K[i], L.length + ' paper' + (L.length === 1 ? '' : 's') + ', person by person', h, sosBack); }
  if (v.slice(0, 2) === 'w:') { const L = by(stepDocs(v.slice(2))); return sosPage('Papers for this step', L.length + ' paper' + (L.length === 1 ? '' : 's'), docs(L), sosBack); }
  S.sub = null; sosScreen();
}

/* ---------------------------------------------------------------- 'Ask Avinash' */
const canAsk = () => S.sess && S.sess.user.role === 'Family';
const askRow = () => { if (!canAsk()) return ''; const n = ((S.X && S.X.asks) || []).filter(a => a[2] === 'Asked').length + S.out.filter(x => x.t === 'ask').length; return '<button type="button" class="obx" data-ask style="background:#fff;color:var(--navy)">' + ico('ask') + '<span class="m">Can’t find a paper? Ask Avinash</span>' + (n ? '<span class="tag nv">' + n + ' waiting</span>' : '') + '</button>'; };
function askBox(q) {
  const A = ((S.X && S.X.asks) || []).slice(0, 6), w = S.out.filter(x => x.t === 'ask');
  modal('<h2>Ask Avinash for a paper</h2><p class="mut sm">He allows it with one tap. It then waits for you under Pinned.</p><input class="in" id="atx" maxlength="120" autocomplete="off" placeholder="e.g. Car insurance" aria-label="Which paper?" value="' + esc(q || '') + '"><div class="acts"><button type="button" class="btn ghost" data-c>Close</button><button type="button" class="btn" data-s>Ask</button></div>' +
    (A.length || w.length ? '<div class="sec"><h3>Asked before</h3></div>' + w.map(x => '<div class="row"><div class="m"><b class="ndt">' + esc(x.name) + '</b></div><span class="tag amb">Waiting for internet</span></div>').join('') + A.map(a => { const d = a[3] && docById(a[3]), t = '<div class="m"><b class="ndt">' + esc(a[1]) + '</b><span class="xs mut">' + esc(dmy(a[0])) + '</span></div>';
      return d ? '<a class="row" href="' + link(d) + '" target="_blank" rel="noopener noreferrer" data-open="' + esc(d[0]) + '">' + t + '<span class="tag grn">Open it</span></a>' : '<div class="row">' + t + '<span class="tag ' + (a[2] === 'Asked' ? 'nv">Waiting' : a[2] === 'Allowed' ? 'grn">Allowed' : 'amb">' + esc(a[2])) + '</span></div>'; }).join('') : ''), (m, close) => {
    wire(m); m.querySelector('[data-c]').onclick = close; m.querySelector('[data-s]').onclick = () => { const t = $('atx').value.trim(); if (t.length < 3) { toast('Write which paper you need'); return $('atx').focus(); } if (/\d{9,}/.test(t.replace(/[\s-]/g, ''))) return toast('Leave the number out: say what the paper is');
      S.out.push({ pid: uid(), t: 'ask', name: t, at: Date.now() }); keep('out', S.out); close(); if (navigator.onLine === false) toast('It goes to Avinash when there is internet'); sendOut(); }; });
}

/* ---------------------------------------------------------------- 'Remind me': the date goes into the phone's own calendar; only a title and a date */
const bell = (t, d) => d ? '<button type="button" class="bell" data-rem="' + esc(d) + '" data-t="' + esc(t) + '" aria-label="Remind me: ' + esc(t) + '">' + ico('bell') + '</button>' : '';
const plain = t => String(t).replace(/\d{4,}/g, x => /^(19|20)\d\d$/.test(x) ? x : '•••').replace(/\S+@\S+/g, '').trim();
const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return iso(x); };
function remBox(title, due) {
  const opts = [['1 month before', addDays(due, -30)], ['1 week before', addDays(due, -7)], ['On the day', due]].filter(x => x[1] > today()); if (!opts.length) opts.push(['Tomorrow', addDays(today(), 1)]);
  let pick = opts.length > 2 ? 1 : 0; const t = plain(title) + ': due ' + dmy(due);
  modal('<h2>Remind me</h2><p style="margin:6px 0 10px"><b class="ndt">' + esc(plain(title)) + '</b><br><span class="mut">Due ' + esc(dmy(due)) + '</span></p><div class="seg" role="group" aria-label="When">' + opts.map((o, i) => '<button type="button" data-o="' + i + '" aria-pressed="' + (i === pick) + '">' + o[0] + '</button>').join('') + '</div>' +
    '<button type="button" class="btn" data-ics>Put it in my calendar</button><a class="btn ghost" data-g target="_blank" rel="noopener noreferrer" style="margin-top:10px">Use Google Calendar</a><p class="xs mut" style="margin:10px 0 0;text-align:center">Only this title and the date go there.</p>', (m, close) => {
    const g = () => { m.querySelector('[data-g]').href = gcal(t, opts[pick][1]); }; g();
    m.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { pick = +b.dataset.o; m.querySelectorAll('[data-o]').forEach(o => o.setAttribute('aria-pressed', String(o === b))); g(); });
    m.querySelector('[data-g]').onclick = () => setTimeout(close, 50);
    m.querySelector('[data-ics]').onclick = async () => { const f = new File([icsOf(t, opts[pick][1])], 'reminder.ics', { type: 'text/calendar' }); close();
      if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
      const u = URL.createObjectURL(f), a = document.createElement('a'); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000); toast('Open the file: your calendar adds the date'); }; });
}
const ymd = d => d.replace(/-/g, '');
const gcal = (t, d) => 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t) + '&dates=' + ymd(d) + '/' + ymd(addDays(d, 1));
function icsOf(t, d) { const e = t.replace(/[\\;,]/g, '\\$&').replace(/\s+/g, ' ');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Family dates//EN', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:' + uid(), 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''), 'DTSTART;VALUE=DATE:' + ymd(d), 'DTEND;VALUE=DATE:' + ymd(addDays(d, 1)), 'SUMMARY:' + e, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e, 'TRIGGER;RELATED=START:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n'); }
