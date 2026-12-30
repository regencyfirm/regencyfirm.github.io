/* Made by tools/sales/share_screen_copy.py from apps-script/regency-app/P_shp.html and Frm.html: change it there, never here. Read when 'Share photos' is opened. */
'use strict';
// A family's photos in one frame (golden rule g44, owner 30 Dec): every colour side by side on white, each with its design no. under it.
// The one frame of the app: the main app, the salesmen's page and Share photos (P_shp.html) all draw it here; the sales app gets the same
// through tools/sales/share_screen_copy.py. Nothing here asks the server for anything: a photo is a small picture from Drive, read when it comes into view.
//   Frm.cells(R, o)  the colours only, for a card of your own (Share photos)
//   Frm.box(R, o)    the whole frame; a tap opens Frm.look (big photo, next and previous colour)
//   R = [[design, photo id, a few words under it], ...]; o = { s: 1 small strip, b: 1 no line round it (the card has one), n: most shown before '+ n more', t: name for the big look, tap: 0 only shown, mark: [designs to outline], w: 1 the tap shows the whole family (Frm.fam), also colours not in this frame,
//   g: 1 a customer may see it: garment photos only (the caller never hands over a cloth photo), 'Photo to come' where there is none, no cloth button }
window.Frm = (() => {
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const F = { url: (id, w) => "https://drive.google.com/thumbnail?id=" + encodeURIComponent(id) + "&sz=w" + w, zoom: null, more: null, fam: null };   // the main app sets url, zoom (pinch zoom) and more (cloth beside the piece)
  const cols = F.cols = n => n <= 4 ? n : n <= 6 || n === 9 ? 3 : 4;   // side by side up to 4, then rows
  F.css = () => { if (document.getElementById("fmxcss")) return; const s = document.createElement("style"); s.id = "fmxcss"; s.textContent = [
    ".qff{display:grid;grid-template-columns:repeat(var(--c,1),minmax(0,1fr));gap:8px 6px}.qfd{min-width:0}.qfim{display:block;position:relative;aspect-ratio:4/5;overflow:hidden}.qfim img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;object-position:50% 100%;opacity:0}.qfim img.ok{opacity:1}.fmx .qfim img{width:100%;height:100%;aspect-ratio:auto;object-fit:contain;background:none;border-radius:0;display:block}.qfdn{display:block;font-weight:700;font-size:var(--f,14px);padding:5px 0 0;white-space:nowrap;font-variant-numeric:tabular-nums}",
    ".fmx{display:block;background:#fff;border:1px solid var(--line,#dfe2ea);border-radius:12px;padding:8px;min-width:0;text-align:center;color:#121212;cursor:pointer;box-sizing:border-box}.fmx.no{cursor:inherit}.fmx:focus-visible{outline:3px solid #a9a4e0;outline-offset:2px}.fmx .qfdn{overflow:hidden;text-overflow:ellipsis;line-height:1.3}.fmx.b{border:0;border-radius:0;padding:8px 6px 0}.fmx:not(.s){container-type:inline-size}.fmx:not(.s) .qff{gap:8px 4px}.fmx:not(.s) .qfdn{font-size:clamp(11px,calc((100cqw - 12px) / var(--c) / 5.9),var(--f));letter-spacing:-.01em}@container (min-width:250px){.fmx .qff[data-w='3']{--c:3}}@container (min-width:320px){.fmx .qff[data-w='4']{--c:4}}.fmxq{display:block;font-size:12px;line-height:1.3;color:#5a6072;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fmxq:empty{display:none}",
    ".fmxr{border:1px solid var(--line,#dfe2ea);border-radius:12px;padding:8px 10px 10px;margin:8px 0;background:#fff}.fmxrh{display:block;font-size:13px;font-weight:700;margin:0 0 6px}.fmxrs{font-weight:500;color:#5a6072}.fmxr .cpc,.fmxr .b11gt{border-color:transparent;padding-left:0;padding-top:0}.b14bt .fmxbt td{border-top:0;padding-top:0}.fmxf{grid-column:1/-1;min-width:0}",
    ".fmx.s{display:inline-block;padding:6px;max-width:100%}.fmx.s .qff{display:flex;flex-wrap:wrap;gap:6px 4px}.fmx.s .qfd{width:70px}.fmx.s.b{padding:8px 0 0}.fmx.s .qfdn,.fmxs .qfdn{letter-spacing:-.02em}.fmxe{display:grid;place-items:center;position:absolute;inset:0;border:1px dashed #c9cede;border-radius:8px;font-size:12px;line-height:1.25;color:#5a6072}.fmxe.w{border:0;background:#f3f4f8}.fmxp{color:#393185;font-weight:700;font-size:14px;border-style:solid}.fmxk .qfim{outline:2px solid #393185;outline-offset:2px;border-radius:6px}",
    ".fmxl{position:fixed;inset:0;z-index:97;background:#fff;color:#121212;display:flex;flex-direction:column;font-size:15px;touch-action:pan-y}.fmxl button{font:inherit;color:inherit;cursor:pointer;margin:0}.fmxh{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 8px 8px 16px;border-bottom:1px solid #dfe2ea}.fmxt{font-family:Newsreader,Georgia,serif;font-size:20px;font-weight:600;line-height:1.2;min-width:0}.fmxc{font-family:Montserrat,Arial,sans-serif;font-size:13px;font-weight:500;color:#5a6072;margin-left:8px;white-space:nowrap}.fmxx{flex:none;width:44px;height:44px;border:0;background:none;font-size:26px!important;line-height:1}",
    ".fmxb{position:relative;flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:12px 60px}.fmxi{max-width:100%;max-height:100%;object-fit:contain;display:block}.fmxg{position:absolute;top:50%;transform:translateY(-50%);width:48px;height:48px;border-radius:50%;border:1px solid #dfe2ea!important;background:#fff;color:#393185!important;font-size:26px!important;line-height:1;display:grid;place-items:center}.fmxg.a{left:8px}.fmxg.z{right:8px}.fmxo{color:#5a6072}",
    ".fmxn{display:flex;align-items:center;justify-content:center;gap:16px;flex-wrap:wrap;padding:2px 12px 8px;font-size:22px;font-weight:700;font-variant-numeric:tabular-nums}.fmxa{border:1px solid #393185!important;border-radius:10px;background:#fff;color:#393185!important;font-weight:700!important;font-size:14px!important;min-height:44px;padding:0 14px}.fmxs{display:flex;gap:6px;overflow-x:auto;padding:8px 12px calc(10px + env(safe-area-inset-bottom));border-top:1px solid #dfe2ea;scrollbar-width:thin}.fmxs .fmxd{flex:none;width:80px;border:0;background:none;padding:3px;border-radius:8px;text-align:center;--f:12px}.fmxs .fmxd:first-child{margin-left:auto}.fmxs .fmxd:last-child{margin-right:auto}.fmxd[aria-current=true]{box-shadow:0 0 0 2px #393185}.fmxd .qfdn{overflow:hidden;text-overflow:ellipsis;padding-top:3px}",
    "@media (max-width:699px){.fmxb{padding:8px}.fmxg{top:auto;bottom:10px;transform:none}}"].join(""); document.head.appendChild(s); };
  const none = '<span class="fmxe">no photo<br>yet</span>', wait = '<span class="fmxe w"></span>', soon = '<span class="fmxe">Photo<br>to come</span>';
  const cell = (r, im, o) => '<span class="qfd' + (o && o.mark && o.mark.includes(r[0]) ? " fmxk" : "") + '"><span class="qfim">' + im + '</span><span class="qfdn" title="' + esc(r[0]) + '">' + esc(r[0]) + "</span>" + (r[2] ? '<span class="fmxq">' + esc(r[2]) + "</span>" : "") + "</span>";
  F.cells = (R, o) => { F.css(); o = o || {}; return '<span class="qff">' + R.map(r => cell(r, o.src === 0 ? '<img alt="" data-p="' + esc(r[1]) + '">' : pic(r, 240, o.g), o)).join("") + "</span>"; };   // src: 0 = the place that draws it brings the pictures (Share photos)
  const pic = (r, w, g) => r[1] ? '<img class="ok" loading="lazy" decoding="async" alt="' + esc(r[0]) + '" src="' + esc(F.url(r[1], w)) + '">' : r[1] === null ? wait : g ? soon : none;   // null = the photo list is still on its way
  const pack = R => R.map(r => r[0] + "|" + (r[1] === null ? "?" : r[1] || "") + (r[2] ? "|" + String(r[2]).replace(/[|;]/g, " ") : "")).join(";"), open = s => s.split(";").map(x => { const p = x.split("|"); return [p[0], p[1] === "?" ? null : p[1], p[2] || ""]; });
  function box(R, o) {
    F.css(); o = o || {}; const n = R.length, mx = o.n || (o.s ? 6 : 8), cut = n > mx, L = cut ? R.slice(0, mx - 1) : R, c = Math.min(cols(L.length + (cut ? 1 : 0)), o.c || 4), w = o.s ? 140 : n === 1 ? 400 : 240;
    return '<span class="fmx' + (o.s ? " s" : "") + (o.b ? " b" : "") + (o.tap === 0 ? " no" : "") + '" data-fm="' + esc(pack(R)) + '" data-fo="' + esc(JSON.stringify(o)) + '"' + (o.tap === 0 ? "" : ' role="button" tabindex="0" aria-label="' + esc((o.t ? o.t + ", " : "") + (n > 1 ? n + " colours: " : "") + "see the photos big") + '"') + ' style="--c:' + c + ";--f:" + (o.s || c > 3 ? 12 : c > 2 ? 13 : 14) + 'px"><span class="qff"' + (o.s || !o.c ? "" : ' data-w="' + Math.min(L.length + (cut ? 1 : 0), 4) + '"') + ">" +
      L.map(r => cell(r, pic(r, w, o.g), o)).join("") + (cut ? '<span class="qfd fmxm"><span class="qfim"><span class="fmxe fmxp">+ ' + (n - L.length) + '<br>more</span></span><span class="qfdn">&nbsp;</span></span>' : "") + "</span></span>";
  }
  F.box = box;
  F.rows = el => open(el.dataset.fm);
  F.fill = (el, get) => { const R = F.rows(el); if (R.some(r => r[1] === null)) el.outerHTML = box(R.map(r => [r[0], r[1] === null ? get(r[0]) || "" : r[1], r[2]]), JSON.parse(el.dataset.fo)); };   // the photo list has come: only frames still waiting are drawn again
  // One colour big, the others of its family under it; arrows, swipe or the small photos go to the next one
  F.look = (R, at, t, g) => { F.css(); let i = Math.max(0, Math.min(R.length - 1, at || 0)), sx = null; const from = document.activeElement, m = document.createElement("div"); m.className = "fmxl"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", t || "Photos of the family");
    const many = R.length > 1, go = k => { i = (k + R.length) % R.length; draw(); };
    m.innerHTML = '<div class="fmxh"><span class="fmxt">' + esc(t || "") + '<span class="fmxc"></span></span><button type="button" class="fmxx" data-x aria-label="Close">×</button></div><div class="fmxb"></div><div class="fmxn"></div>' + (many ? '<div class="fmxs">' + R.map((r, j) => '<button type="button" class="fmxd" data-j="' + j + '" aria-label="' + esc(r[0]) + '"><span class="qfim">' + pic(r, 140, g) + '</span><span class="qfdn">' + esc(r[0]) + "</span></button>").join("") + "</div>" : "");
    const draw = () => { const r = R[i]; m.querySelector(".fmxc").textContent = many ? i + 1 + " of " + R.length + " colours" : "";
      m.querySelector(".fmxb").innerHTML = (r[1] ? '<img class="fmxi" alt="' + esc(r[0]) + '" draggable="false" src="' + esc(F.url(r[1], 1200)) + '">' : '<span class="fmxo">' + (g ? "Photo to come" : "No photo yet") + '</span>') + (many ? '<button type="button" class="fmxg a" data-n="-1" aria-label="Colour before">‹</button><button type="button" class="fmxg z" data-n="1" aria-label="Next colour">›</button>' : "");
      m.querySelector(".fmxn").innerHTML = "<span>" + esc(r[0]) + "</span>" + (r[1] && F.zoom ? '<button type="button" class="fmxa" data-zm>Zoom</button>' : "") + (F.more && !g ? '<button type="button" class="fmxa" data-mr>Cloth photo</button>' : "");
      m.querySelectorAll(".fmxd").forEach((b, j) => { b.setAttribute("aria-current", j === i); if (j === i && b.scrollIntoView) b.scrollIntoView({ block: "nearest", inline: "nearest" }); });
      const nx = R[(i + 1) % R.length]; if (many && nx[1]) new Image().src = F.url(nx[1], 1200); };
    const top = () => [...document.querySelectorAll(".fmxl,.modal")].pop() === m, close = () => { m.remove(); document.removeEventListener("keydown", key, true); if (from && from.isConnected && from.focus) from.focus({ preventScroll: true }); };
    const key = e => { if (!top()) return; if (e.key === "Escape") { e.stopPropagation(); close(); } else if (many && e.key === "ArrowRight") go(i + 1); else if (many && e.key === "ArrowLeft") go(i - 1); };
    m.onclick = e => { const b = e.target.closest("button"); e.stopPropagation(); if (!b) return e.target.classList.contains("fmxi") && F.zoom ? F.zoom(R[i][1]) : null; if (b.hasAttribute("data-x")) close(); else if (b.dataset.n) go(i + +b.dataset.n); else if (b.dataset.j) go(+b.dataset.j); else if (b.hasAttribute("data-zm")) F.zoom(R[i][1]); else if (b.hasAttribute("data-mr")) { const d = R[i][0]; close(); F.more(d); } };
    const B = m.querySelector(".fmxb"); B.addEventListener("touchstart", e => { sx = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true }); B.addEventListener("touchend", e => { if (sx === null || !many) return; const d = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(d) > 45) go(d < 0 ? i + 1 : i - 1); });
    document.body.appendChild(m); document.addEventListener("keydown", key, true); draw(); m.querySelector("[data-x]").focus({ preventScroll: true }); return m; };
  const hit = (el, t) => { const o = JSON.parse(el.dataset.fo), R = F.rows(el), c = t && t.closest(".qfd"), j = c ? [...c.parentNode.children].indexOf(c) : 0;
    if (c && c.classList.contains("fmxm")) { el.outerHTML = box(R, Object.assign(o, { n: 999 })); return; } if (o.w && F.fam) return F.fam(R[j][0], R[j][1]); F.look(R.map(r => [r[0], r[1] || ""]), j, o.t, o.g); };
  const mine = e => { const el = e.target.closest && e.target.closest(".fmx"); return el && !el.classList.contains("no") ? el : null; };
  document.addEventListener("click", e => { const el = mine(e); if (!el) return; e.preventDefault(); e.stopPropagation(); hit(el, e.target); }, true);   // first in line: the card the frame stands on keeps its own tap for the rest of it
  document.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList && e.target.classList.contains("fmx")) { const el = mine(e); if (el) { e.preventDefault(); e.stopPropagation(); hit(el, null); } } }, true);
  document.addEventListener("error", e => { const t = e.target; if (t && t.tagName === "IMG" && t.closest && t.closest(".fmx,.fmxd")) t.outerHTML = none; }, true);   // a photo that is gone from Drive
  return F;
})();
// Share photos for sale (owner 30 Dec, golden rule g44): photos always go as a family. One picture = one family, every colour in the
// stock you send, only the design no. under each. A family with a colour still without a photo waits, with the missing nos.
// One screen for three places: the main app (Stock > Share photos), the salesmen's page (Sales.html) and the sales app on the phone
// (sales-app/share.js is this file, copied by tools/sales/share_screen_copy.py). shpModel = which family shows where (no screen in it),
// shpPicture = the one picture maker, shpMake(H) = the screen; H is what the place gives it (list, photos, parties, share).
// List: Sap.js api_sapCat + api_sapFash (Regency's stock), Shp.js api_shpBig (what came in for the other parties, SHP_BIG_; office only).
function shpModel() {
    const AGES = [[0, "Any"], [1, "1 day"], [3, "3 days"], [7, "1 week"], [30, "30 days"], [60, "60 days"], [-1, "Older than 60"]];
    const none = () => ({ as: 0, pty: "REG", cat: [], fit: [], pat: [], mrp: [], lo: "", hi: "", age: 0 });
    const tc = s => String(s || "").toLowerCase().replace(/(^|[\s-])([a-z])/g, (m, a, b) => a + b.toUpperCase());
    const has = a => !!a && a.some(v => v > 0);
    const code = r => r[7] || r[0];   // the supplier's design, whichever fit (the same rule as New PO, owner 18 Dec; Shp.js shpFam_); a design in no list stands alone, never guessed
    function fams(D, as, pty) {   // the families in fresh stock (as = 0) or in assorted (1), Regency's or what came in for one big party: only the colours that are there now
      const big = pty && pty !== "REG", mine = big ? new Set(((D[2] || {}).by || {})[pty] || []) : null;
      const by = {}, L = []; (big ? D : D.slice(0, 2)).forEach((o, core) => ((o && o.rows) || []).forEach(r => { if (big && !mine.has(r[0])) return; const q = as ? r[9] : r[8]; if (!has(q)) return; const k = code(r);
        (by[k] || (L.push(by[k] = [k, []]), by[k]))[1].push(r); }));
      return order(L.map(f => fam(f[0], f[1], as)));
    }
    const order = L => L.sort((a, b) => a.age - b.age || b.R.length - a.R.length || (a.k < b.k ? -1 : 1));
    function fam(k, R, as) {   // one family from its colours; it waits while one of them has no photo
      const A = R.map(r => r[as ? 15 : 14]).filter(a => a >= 0), miss = R.filter(r => !r[6] || r[16]).map(r => r[0]).sort();
      return { k, as, R: R.sort((a, b) => a[4] < b[4] ? -1 : a[4] > b[4] ? 1 : a[0] < b[0] ? -1 : 1), miss, ok: !miss.length, age: Math.min(9999, ...A) };
    }
    // a fit is picked: of each family only the colours in that fit (owner 30 Dec), so a colour of another fit without a photo holds nothing back
    const cut = (L, fit) => !fit.length ? L : order(L.map(f => f.R.every(r => fit.includes(r[4])) ? f : fam(f.k, f.R.filter(r => fit.includes(r[4])), f.as)).filter(f => f.R.length));
    function bands(L) {   // MRP steps out of the stock itself: about six, each ending on ...95
      const M = [].concat(...L.map(f => f.R.map(r => r[5]))).filter(v => v > 0).sort((a, b) => a - b); if (!M.length) return [];
      const up = v => { const s = v < 1500 ? 100 : 500; return Math.ceil((v + 5) / s) * s - 5; }, E = [...new Set([1, 2, 3, 4, 5].map(i => up(M[Math.floor(M.length * i / 6)])))].filter(e => e < M[M.length - 1]);
      return E.map((e, i) => [i ? E[i - 1] + 1 : 0, e]).concat([[E.length ? E[E.length - 1] + 1 : 0, 1e9]]);
    }
    const n0 = v => Number(v).toLocaleString("en-IN"), bandT = b => b[1] >= 1e9 ? (b[0] ? n0(b[0]) + " and up" : "All") : b[0] ? n0(b[0]) + " to " + n0(b[1]) : "Up to " + n0(b[1]);
    const inCat = (P, r) => { const mine = P.filter(p => p.split("|")[0] === r[1]); if (!mine.length) return false; const kinds = mine.filter(p => p.includes("|")); return !kinds.length || kinds.includes(r[1] + "|" + r[2]); };
    const inAge = (v, a) => !v || (v < 0 ? a > 60 : a <= v), inMrp = (F, m) => (!F.mrp.length || F.mrp.some(b => { const p = b.split("-"); return m >= +p[0] && m <= +p[1]; })) && (!F.lo || m >= +F.lo) && (!F.hi || m <= +F.hi);
    const one = (F, r, skip) => (skip === "cat" || !F.cat.length || inCat(F.cat, r)) && (skip === "fit" || !F.fit.length || F.fit.includes(r[4])) && (skip === "pat" || !F.pat.length || F.pat.includes(r[3])) && (skip === "mrp" || inMrp(F, r[5]));
    // one rule for the list and for the counts: a family shows whole when one of its colours fits every pick
    const hit = (F, f, skip) => (skip === "age" || inAge(F.age, f.age)) && f.R.some(r => one(F, r, skip));
    function counts(L, F, k, val) {   // choice -> families ready with it, the other picks kept
      const N = {}; L.forEach(f => { if (!f.ok || !hit(F, f, k)) return; const S = new Set(); f.R.forEach(r => { if (one(F, r, k)) [].concat(val(r, f)).forEach(v => S.add(v)); }); S.forEach(v => { N[v] = (N[v] || 0) + 1; }); }); return N;
    }
    const whole = (L, D) => { const S = new Set(D); return L.filter(f => f.R.some(r => S.has(r[0]))); };   // designs picked elsewhere -> their whole families
    const cols = n => n <= 1 ? 1 : n === 2 || n === 4 ? 2 : n <= 6 || n === 9 ? 3 : n <= 16 ? 4 : n <= 30 ? 5 : 6;   // the picture: 2 side by side, 2 x 2, 3 x 2, 4 + 3, 4 x 2, 3 x 3, 4 x 3; a cloth in 3 fits can have 35 designs
    const fits = f => [...new Set(f.R.map(r => r[4]))];
    const title = f => { const r = f.R[0], P = [...new Set(f.R.map(x => x[3]))]; return tc(r[2]) + (P.length === 1 && P[0] ? " " + tc(P[0]) : "") + " " + fits(f).join(", "); };
    return { AGES, none, tc, fams, cut, fits, bands, bandT, hit, one, counts, whole, cols, title, code };
}

// Where the piece stands in its photo, as parts of it [left, top, right, bottom]: a cut photo is pure white around the piece; any other photo counts whole.
function shpBox(im) {
    const w = 240, h = Math.max(1, Math.round(240 * im.height / im.width)), c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = w; c.height = h; g.fillStyle = "#fff"; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
    const P = g.getImageData(0, 0, w, h).data, v = (x, y) => { const i = (y * w + x) * 4; return Math.min(P[i], P[i + 1], P[i + 2]); }, X = new Array(w).fill(0), Y = new Array(h).fill(0); let edge = 0, dark = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = v(x, y) < 250; if (d) { X[x]++; Y[y]++; } if (!y || !x || x === w - 1 || y === h - 1) { edge++; if (d) dark++; } }
    c.width = 0; if (dark > edge * .03) return [0, 0, 1, 1];
    const on = n => n > 1, l = X.findIndex(on), t = Y.findIndex(on), r = X.length - [...X].reverse().findIndex(on), u = Y.length - [...Y].reverse().findIndex(on);
    return l < 0 || t < 0 || r - l < w * .15 || u - t < h * .1 ? [0, 0, 1, 1] : [l / w, t / h, r / w, u / h];
}
// One family as one picture (owner 30 Dec: 'cleaner, white background, neater'): the pieces on pure white, no frames, all the same width, each row standing
// on one line, the design no. small under each, the last row in the middle, a small logo. Nothing else goes on it.
async function shpPicture(f, img, logo, z) {   // z: 1.6 = larger, for fabric swatches
    const n = f.R.length, k = shpModel().cols(n), W = Math.round([0, 1080, 1440, 1620, 1840, 2200, 2600][k] * (z || 1)), M = Math.round(W * .035), cw = (W - 2 * M) / k, B = f.R.map(r => shpBox(img[r[6]]));
    const tall = f.R.map((r, i) => (B[i][3] - B[i][1]) * img[r[6]].height / ((B[i][2] - B[i][0]) * img[r[6]].width)), pw = cw * (k === 1 ? .8 : .86) * Math.min(1, 1.9 / Math.max(...tall));   // one width for the whole family
    const rows = Math.ceil(n / k), hs = Array.from({ length: rows }, (_, y) => pw * Math.max(...tall.slice(y * k, y * k + k))), fs = Math.round(Math.min(48 * (z || 1), cw * .092)), lh = Math.round(fs * 2.6), gap = Math.round(cw * .07), foot = logo ? 84 : 0;
    const H = Math.round(M * 1.6 + hs.reduce((a, v) => a + v + lh, 0) + (rows - 1) * gap + foot); if (W * H > 15e6) return shpPicture(f, img, logo, (z || 1) * Math.sqrt(14e6 / W / H));   // a phone cannot draw more than about 16 million points
    const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = W; c.height = H; g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.imageSmoothingQuality = "high";
    const font = s => "600 " + s + "px Montserrat,Arial,sans-serif"; g.font = font(fs); const fz = Math.max(20, Math.min(fs, Math.floor(fs * cw * .94 / Math.max(...f.R.map(r => g.measureText(r[0]).width)))));   // a long sort code: every label of the picture a little smaller
    g.fillStyle = "#2b2f3a"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = font(fz); let line = M;
    hs.forEach((h, y) => { const L = f.R.slice(y * k, y * k + k); line += h;
      L.forEach((r, x) => { const i = y * k + x, im = img[r[6]], b = B[i], mid = (W - L.length * cw) / 2 + (x + .5) * cw, ph = pw * tall[i];
        g.drawImage(im, b[0] * im.width, b[1] * im.height, (b[2] - b[0]) * im.width, (b[3] - b[1]) * im.height, mid - pw / 2, line - ph, pw, ph); g.fillText(r[0], mid, line + lh * .46, cw); });
      line += lh + gap; });
    if (logo) { const h = 34, w = h * logo.width / logo.height; g.globalAlpha = .9; g.drawImage(logo, (W - w) / 2, H - 62, w, h); g.globalAlpha = 1; }
    return new Promise(ok => c.toBlob(b => { ok([b, W, H]); c.width = c.height = 0; }, "image/jpeg", .92));
}
async function shpPdf(P) {   // the same pictures in one PDF, one family a page; made here, so it works without signal
    const te = new TextEncoder(), out = [], at = []; let n = 0; const add = x => { const b = typeof x === "string" ? te.encode(x) : x; out.push(b); n += b.length; }, obj = (i, s, b) => { at[i] = n; add(i + " 0 obj\n" + s); if (b) { add("\nstream\n"); add(b); add("\nendstream"); } add("\nendobj\n"); };
    add("%PDF-1.4\n"); obj(1, "<</Type/Catalog/Pages 2 0 R>>"); obj(2, "<</Type/Pages/Count " + P.length + "/Kids[" + P.map((p, i) => (3 + i * 3) + " 0 R").join(" ") + "]>>");
    for (let i = 0; i < P.length; i++) { const [b, w, h] = P[i], k = 3 + i * 3, ph = Math.round(595 * h / w), s = "q 595 0 0 " + ph + " 0 0 cm /I Do Q", d = new Uint8Array(await b.arrayBuffer());
      obj(k, "<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 " + ph + "]/Resources<</XObject<</I " + (k + 1) + " 0 R>>>>/Contents " + (k + 2) + " 0 R>>");
      obj(k + 1, "<</Type/XObject/Subtype/Image/Width " + w + "/Height " + h + "/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length " + d.length + ">>", d); obj(k + 2, "<</Length " + s.length + ">>", te.encode(s)); }
    const x = n, c = 3 + P.length * 3; add("xref\n0 " + c + "\n0000000000 65535 f \n" + at.slice(1).map(v => String(v).padStart(10, "0") + " 00000 n \n").join("") + "trailer<</Size " + c + "/Root 1 0 R>>\nstartxref\n" + x + "\n%%EOF");
    return new Blob(out, { type: "application/pdf" });
}

/* H: load(draw) -> draw(core, fashion, the big parties' or null) from the kept copy, again when a newer list came · pics(ids, big, each) -> { id: picture } for the canvas · src(ids, each) small photos for the screen
     parties() -> [[code, name, town]] · save({ c, n, ds, st }) notes the share · mem(k, v?) this person's own picks · toast · logo() · shoot(design, done)? · bottom = px of the app's own bar */
function shpMake(H) {
    const M = shpModel(), T = { F: Object.assign(M.none(), H.mem("shpF") || {}), pick: new Set(), P: null, n: 24, hn: 0, L: [], D: [null, null, null] }, SEND = 30;
    const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])), num = v => Number(v || 0).toLocaleString("en-IN"), fam = n => num(n) + (n === 1 ? " family" : " families");
    const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], day = s => +s.slice(8, 10) + " " + MON[+s.slice(5, 7) - 1];
    const KEYS = [["cat", "Category"], ["fit", "Fit"], ["pat", "Pattern"], ["mrp", "MRP"], ["age", "Came in"], ["pty", "Party"]];
    const head = (i, bot) => { const p = String((((T.D[0] || T.D[1]) || {}).sizes || [])[i] || "").split("/"); return p.length > 1 ? p[bot ? 1 : 0] : p[0]; };   // tops S M L, bottoms 28 30 32 (g36)
    const I = { x: "M6 6l12 12M18 6L6 18", ok: "M5 12.5l4.5 4.5L19 7.5", dn: "M7 10l5 5 5-5" }, ic = k => '<svg class="qfi" viewBox="0 0 24 24" aria-hidden="true"><path d="' + I[k] + '"/></svg>';
    let el = null, io = null, more = null, wait = new Set(), wt = 0;
    css();
    function css() {
      Frm.css(); if (document.getElementById("qfcss")) return; const s = document.createElement("style"); s.id = "qfcss"; s.textContent = [
        ".qf{--qn:#393185;--ql:#dfe2ea;--qm:#5a6072;--qk:#121212;color:var(--qk);font-size:15px;line-height:1.4}.qf button,.qfm button{font:inherit;color:inherit;cursor:pointer;margin:0;letter-spacing:normal;text-transform:none}.qfi{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}",
        ".qft{display:flex;gap:10px;align-items:center;justify-content:space-between;margin:0 0 10px}.qfs{display:inline-grid;grid-template-columns:1fr 1fr;background:#eef0f5;border-radius:12px;padding:3px}.qfsb{border:0;background:none;border-radius:10px;min-height:44px;padding:0 18px;font-weight:600;font-size:14px;color:var(--qm)!important}.qfsb[aria-pressed=true]{background:#fff;color:var(--qn)!important;box-shadow:0 1px 3px rgba(18,18,18,.12)}",
        ".qfp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1px;background:var(--ql);border:1px solid var(--ql);border-radius:14px;overflow:hidden}.qfp.five{grid-template-columns:repeat(6,minmax(0,1fr))}.qfp.five .qfk{grid-column:span 2}.qfp.five .qfk:nth-child(n+4){grid-column:span 3}.qfk{border:0;background:#fff;text-align:left;padding:8px 10px;min-height:54px;min-width:0;border-radius:0}.qfkl{display:block;font-size:12px;color:var(--qm)}.qfkv{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.qfk.on{background:#f3f2fb}.qfk.on .qfkv{color:var(--qn);font-weight:700}",
        ".qfh{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin:18px 0 12px}.qfn{font-family:Newsreader,Georgia,serif;font-size:20px;font-weight:600;line-height:1.1;margin:0}.qfb{font-size:40px;letter-spacing:-.02em;margin-right:8px;font-variant-numeric:tabular-nums}.qfl{border:0;background:none;padding:0 2px;min-height:44px;font-weight:700;font-size:14px;color:var(--qn)!important;white-space:nowrap}",
        ".qfg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;grid-auto-flow:dense;align-items:start}.qfc{position:relative;background:#fff;border:1px solid var(--ql);border-radius:16px;overflow:hidden;min-width:0}.qfc.w2{grid-column:1/-1}.qfc.on{border-color:var(--qn);box-shadow:0 0 0 1px var(--qn)}.qfcb{display:block;width:100%;border:0;background:none;padding:8px 8px 0;text-align:center}",
        ".qfcf{display:flex;align-items:center;justify-content:space-between;width:100%;gap:6px;border:0;border-top:1px solid #eef0f4;background:none;padding:0 10px;min-height:44px;margin-top:8px!important;text-align:left;font-size:12px;color:var(--qm)!important}.qfcf span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
        ".qftk{position:absolute;top:14px;right:14px;width:30px;height:30px;border-radius:50%;background:rgba(255,255,255,.94);border:2px solid #c3c7d3;display:grid;place-items:center;color:transparent;pointer-events:none;z-index:1}.qfc.on .qftk{background:var(--qn);border-color:var(--qn);color:#fff}.qftk .qfi{width:18px;height:18px;stroke-width:3}",
        ".qfbar{position:sticky;bottom:var(--qfb,0px);z-index:6;display:flex;gap:10px;align-items:center;margin:16px -4px 0;padding:10px 4px calc(10px + var(--qfs,0px));background:linear-gradient(transparent,var(--qbg,#fff) 22%)}.qfgo{flex:1;border:0;min-height:54px;border-radius:14px;background:var(--qn);color:#fff!important;font-weight:700;font-size:17px;padding:0 18px}.qfgo:disabled{opacity:.45;cursor:default}.qfgh{flex:none;min-height:54px;border-radius:14px;border:1.5px solid var(--qn);background:#fff;color:var(--qn)!important;font-weight:700;font-size:15px;padding:0 16px}.qfgh:disabled{opacity:.45}",
        ".qfe{background:#fff;border:1px solid var(--ql);border-radius:16px;padding:22px 16px;text-align:center;color:var(--qm)}.qfe b{display:block;color:var(--qk);font-size:16px;margin-bottom:4px}.qfsk{aspect-ratio:3/5;border-radius:16px;background:#eef0f5}",
        ".qfw{margin:22px 0 0;border-top:1px solid var(--ql)}.qfw>summary{list-style:none;display:flex;align-items:center;justify-content:space-between;min-height:52px;cursor:pointer;font-weight:600;color:var(--qm)}.qfw>summary::-webkit-details-marker{display:none}.qfw[open]>summary .qfi{transform:rotate(180deg)}.qfwr{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:10px 0;border-top:1px solid #eef0f4}.qfwm{min-width:0}.qfwm b{display:block;font-size:14px}.qfwm span{display:block;font-size:13px;color:var(--qm);overflow-wrap:anywhere}.qfsh{flex:none;border:1.5px solid var(--qn);background:#fff;color:var(--qn)!important;border-radius:12px;min-height:44px;padding:0 14px;font-weight:700;font-size:14px}",
        ".qfx{font-size:12px;color:var(--qm);margin:10px 0 0}",
        ".qfm.qfm{position:fixed;inset:0;z-index:90;background:rgba(18,18,18,.42);display:flex;align-items:flex-end;justify-content:center;padding:0;margin:0;overflow:visible;--qn:#393185;--ql:#dfe2ea;--qm:#5a6072;--qk:#121212;color:var(--qk);font-size:15px;line-height:1.4}.qfq{background:#fff;width:100%;max-width:560px;max-height:88vh;border-radius:20px 20px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 -8px 40px rgba(18,18,18,.18)}",
        ".qfqh{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 8px 6px 18px}.qfqt{font-family:Newsreader,Georgia,serif;font-size:22px;font-weight:600;margin:0;line-height:1.2}.qfqx{border:0;background:none;width:44px;height:44px;display:grid;place-items:center;padding:0}.qfqb{overflow:auto;padding:4px 18px 14px;overscroll-behavior:contain;flex:1 1 auto;min-height:0}.qfqf{display:flex;gap:10px;padding:10px 18px calc(14px + env(safe-area-inset-bottom));border-top:1px solid var(--ql)}.qfqf .qfgo,.qfqf .qfgh{min-height:50px;font-size:15px;padding:0 14px}",
        ".qfo{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 12px}.qfob{border:1.5px solid var(--ql);background:#fff;border-radius:999px;min-height:46px;padding:0 16px;font-weight:600;font-size:15px;display:inline-flex;align-items:center;gap:8px}.qfob[aria-pressed=true]{background:var(--qn);border-color:var(--qn);color:#fff!important}.qfoc{font-size:13px;font-weight:500;color:var(--qm)}.qfob[aria-pressed=true] .qfoc{color:#d9d7f2}.qfol{font-size:13px;color:var(--qm);margin:6px 0 6px}.qfo.sm .qfob{min-height:44px;padding:0 14px;font-size:14px}",
        ".qfin{width:100%;min-height:48px;border:1.5px solid var(--ql);border-radius:12px;padding:8px 14px;font:inherit;font-size:16px;background:#fff;color:var(--qk);box-sizing:border-box}.qf2{display:grid;grid-template-columns:1fr 1fr;gap:10px}.qf2 label{font-size:13px;color:var(--qm)}.qfpr{display:flex;width:100%;align-items:center;justify-content:space-between;gap:10px;border:0;border-bottom:1px solid #eef0f4;background:none;min-height:52px;text-align:left;padding:6px 2px}.qfpr b{display:block;font-size:15px;font-weight:600}.qfpr span{font-size:13px;color:var(--qm)}",
        ".qfv{columns:2;column-gap:20px}.qfv:has(.one){columns:1}.qfvi{display:block;width:100%;height:auto;margin:0 0 24px;break-inside:avoid}.qfst{font-size:14px;color:var(--qm);margin:0 0 10px}.qfst b{color:var(--qk)}.qfto{display:flex;align-items:center;justify-content:space-between;width:100%;border:0;border-top:1px solid var(--ql);background:none;min-height:48px;padding:4px 2px;margin:4px 0 0!important;text-align:left;font-size:14px;color:var(--qm)!important}.qfto b{color:var(--qk)}.qfwarn{color:#a80202}",
        ".qfr{display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #eef0f4;align-items:center}.qfr .qfim{width:64px;flex:none}.qfrm{min-width:0;flex:1}.qfz{display:flex;flex-wrap:wrap;gap:2px 12px;font-size:13px;color:var(--qm)}.qfz b{color:var(--qk)}",
        ".qf button:focus-visible,.qfm button:focus-visible,.qfw>summary:focus-visible,.qfin:focus-visible{outline:3px solid #a9a4e0;outline-offset:2px}",
        "@media (min-width:760px){.qfp{grid-template-columns:repeat(6,minmax(0,1fr))}.qfg{grid-template-columns:repeat(6,minmax(0,1fr));gap:14px}.qfc.w2{grid-column:span min(var(--c),6)}.qfc.r2{grid-row:span 2}.qfc.r3{grid-row:span 3}.qfgo{flex:0 1 320px;margin-left:auto!important}.qfqf .qfgo{flex:1;margin-left:0!important}.qfm.qfm{align-items:center}.qfq{border-radius:20px;max-height:86vh}.qfq.big{max-width:860px}.big .qfv{columns:3}.big .qfv:has(.one){columns:1;max-width:460px;margin:0 auto}.qfp.five{grid-template-columns:repeat(5,minmax(0,1fr))}.qfp.five .qfk.qfk{grid-column:auto}.qfm.pop{background:none}.qfm.pop .qfq{position:absolute;max-width:400px;max-height:min(62vh,520px);border-radius:16px;border:1px solid var(--ql);box-shadow:0 14px 44px rgba(18,18,18,.18)}}",
        "@media (prefers-reduced-motion:no-preference){.qfim img{transition:opacity .2s}.qfm:not(.pop) .qfq{animation:qfu .22s cubic-bezier(.16,1,.3,1)}@keyframes qfu{from{transform:translateY(26px)}}}"].join(""); document.head.appendChild(s);
    }

    /* ---- list and picks */
    const list = () => { T.A = M.fams(T.D, T.F.as, T.D[2] ? T.F.pty : "REG"); return trim(); }, trim = () => { T.L = M.cut(T.A, T.F.fit); T.pick.forEach(k => { const x = T.L.find(z => z.k === k); if (!x || !x.ok) T.pick.delete(k); }); return T.L; }, shown = () => T.L.filter(f => f.ok && M.hit(T.F, f, "")), held = () => T.L.filter(f => !f.ok && M.hit(T.F, f, "")).sort((a, b) => a.miss.length - b.miss.length || b.R.length - a.R.length);
    const remember = () => H.mem("shpF", T.F), any = () => ["cat", "fit", "pat", "mrp"].some(k => T.F[k].length) || (T.D[2] && T.F.pty !== "REG") || T.F.age || T.F.lo || T.F.hi;
    const says = k => { const F = T.F, a = F[k]; if (k === "pty") return F.pty === "REG" ? "Regency" : F.pty; if (k === "age") return M.AGES.find(x => x[0] === F.age)[1]; if (k === "mrp") return F.lo || F.hi ? (F.lo && F.hi ? num(F.lo) + " to " + num(F.hi) : F.lo ? "From " + num(F.lo) : "Up to " + num(F.hi)) : !a.length ? "Any" : a.length > 1 ? a.length + " bands" : M.bandT(a[0].split("-").map(Number));
      if (!a.length) return "Any"; if (k !== "cat") return a.map(M.tc).map(x => k === "fit" ? x.toUpperCase() : x).join(", "); const kinds = a.filter(x => x.includes("|")); return a.filter(x => !x.includes("|") && !kinds.some(y => y.startsWith(x + "|"))).concat(kinds.map(x => x.split("|")[1])).map(M.tc).join(", "); };
    function view(v) {
      el = v; el.classList.add("qf"); el.style.setProperty("--qfb", (H.bottom || 0) + "px"); { let p = el, c = ""; while (p && !/^rgb\(/.test(c)) { c = getComputedStyle(p).backgroundColor; p = p.parentElement; } if (/^rgb\(/.test(c)) el.style.setProperty("--qbg", c); } if (T.D[0] || T.D[1]) draw(); else el.innerHTML = '<div class="qfg">' + '<div class="qfsk"></div>'.repeat(4) + '</div><p class="qfx">Bringing the list…</p>';
      H.load((c, f, b) => { const same = T.D[0] === c && T.D[1] === f && T.D[2] === (b || null); T.D = [c, f, b || null]; if (same && T.L.length) return; list(); if (el && el.isConnected && !document.querySelector(".qfm")) draw(); }, e => { if (el && el.isConnected && !(T.D[0] || T.D[1])) el.innerHTML = '<div class="qfe"><b>The list did not come</b>' + esc((e && e.message) || "Check the internet and open this again.") + "</div>"; });
    }
    function card(f) {
      const n = f.R.length, c = Frm.cols(n), on = T.pick.has(f.k), rows = Math.ceil(n / c), q = f.R.reduce((a, r) => a + (T.F.as ? r[9] : r[8]).reduce((x, v) => x + v, 0), 0);
      return '<div class="qfc' + (n > 1 ? " w2" : "") + (rows > 1 ? " r" + Math.min(3, rows) : "") + (on ? " on" : "") + '" style="--c:' + c + ";--f:" + (c > 3 ? 12 : c > 2 ? 14 : 15) + 'px" data-f="' + esc(f.k) + '"><button type="button" class="qfcb" data-t aria-pressed="' + on + '" aria-label="' + esc(M.title(f) + ", " + n + (n === 1 ? " design" : " colours")) + '"><span class="qftk">' + ic("ok") + '</span>' +
        Frm.cells(f.R.map(r => [r[0], r[6]]), { src: 0 }) + '</button><button type="button" class="qfcf" data-i aria-label="Sizes and MRP of ' + esc(M.title(f)) + '"><span>' + (n > 1 ? n + " colours · " : "") + num(q) + ' pcs</span>' + "<span>Details</span></button></div>";
    }
    function draw() {
      const F = T.F, L = shown(), W = held(), as = F.as, o = T.D[0] || T.D[1] || {};
      el.innerHTML = '<div class="qft"><div class="qfs" role="group" aria-label="Stock">' + ["Fresh", "Assorted"].map((t, i) => '<button type="button" class="qfsb" data-as="' + i + '" aria-pressed="' + (as === i) + '">' + t + "</button>").join("") + "</div>" + (any() ? '<button type="button" class="qfl" data-clear>Clear</button>' : "") + "</div>" +
        '<div class="qfp' + (T.D[2] ? "" : " five") + '">' + KEYS.filter(k => k[0] !== "pty" || T.D[2]).map(k => { const v = says(k[0]), on = k[0] === "pty" ? F.pty !== "REG" : k[0] === "age" ? !!F.age : k[0] === "mrp" ? F.mrp.length || F.lo || F.hi : F[k[0]].length; return '<button type="button" class="qfk' + (on ? " on" : "") + '" data-k="' + k[0] + '" aria-haspopup="dialog"><span class="qfkl">' + k[1] + '</span><span class="qfkv">' + esc(v) + "</span></button>"; }).join("") + "</div>" +
        '<div class="qfh"><p class="qfn"><span class="qfb">' + num(L.length) + "</span>" + (L.length === 1 ? "family" : "families") + ' ready</p>' + (L.length ? '<button type="button" class="qfl" data-all></button>' : "") + "</div>" +
        (L.length ? '<div class="qfg" data-g></div><div data-s></div>' : '<div class="qfe"><b>' + (any() ? "Nothing ready with these picks" : "No " + (as ? "assorted" : "fresh") + " family has all its photos yet") + "</b>" + (any() ? "Take a pick off, or tap Clear." : "A family can go out once every colour has its photo.") + "</div>") +
        '<div class="qfbar"><button type="button" class="qfgo" data-go></button></div>' +
        (W.length ? '<details class="qfw"' + (T.hn ? " open" : "") + "><summary>" + fam(W.length) + (W.length === 1 ? " waits" : " wait") + " for photos" + ic("dn") + "</summary><div data-w></div></details>" : "") + (o.asOn ? '<p class="qfx">Stock as on ' + day(o.asOn) + "</p>" : "");
      if (io) io.disconnect(); if (more) more.disconnect();
      io = new IntersectionObserver(E => { E.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); wait.add(e.target); } }); if (wait.size) { clearTimeout(wt); wt = setTimeout(load, 50); } }, { rootMargin: "600px" });
      T.n = Math.min(T.n, 72); const g = el.querySelector("[data-g]"), add = (a, b) => { g.insertAdjacentHTML("beforeend", L.slice(a, b).map(card).join("")); watch(g); };
      if (g) { add(0, T.n); const s = el.querySelector("[data-s]"); more = new IntersectionObserver(E => { if (E.some(e => e.isIntersecting) && T.n < L.length) { const a = T.n; T.n += 24; add(a, T.n); if (T.n < L.length) { more.unobserve(s); more.observe(s); } } }, { rootMargin: "900px" }); more.observe(s); }
      const w = el.querySelector(".qfw"); if (w) { const fill = () => { waiting(w.querySelector("[data-w]"), W); }; if (w.open) fill(); w.ontoggle = () => { T.hn = w.open ? T.hn || 30 : 0; if (w.open) fill(); }; }
      bar(L);
      el.onclick = e => { const b = e.target.closest("button"); if (!b || !el.contains(b)) return; const c = b.closest("[data-f]"), d = b.dataset;
        if (d.t != null && c) { const k = c.dataset.f; T.pick.has(k) ? T.pick.delete(k) : T.pick.add(k); c.classList.toggle("on", T.pick.has(k)); b.setAttribute("aria-pressed", T.pick.has(k)); return bar(L); }
        if (d.i != null && c) return detail(T.L.find(f => f.k === c.dataset.f)); if (d.k) return picker(d.k, b);
        if (d.as != null) { if (+d.as === F.as) return; T.F.as = +d.as; T.pick.clear(); T.n = 24; remember(); list(); return draw(); }
        if (d.clear != null) { T.F = Object.assign(M.none(), { as: F.as }); T.n = 24; remember(); list(); return draw(); }
        if (d.all != null) { const all = T.pick.size > 0; if (all) T.pick.clear(); else L.forEach(f => T.pick.add(f.k)); el.querySelectorAll("[data-f]").forEach(x => { x.classList.toggle("on", !all); x.querySelector("[data-t]").setAttribute("aria-pressed", !all); }); return bar(L); }
        if (d.go != null) { const P = picked(L); return P.length && send(P, []); }
        if (d.more != null) { T.hn += 60; return waiting(el.querySelector("[data-w]"), W); }
        if (d.sh) return H.shoot(d.sh, id => gotPhoto(d.sh, id), busy => { b.disabled = busy; b.textContent = busy ? "Sending" : "Photo"; }); };
    }
    const picked = L => T.pick.size ? T.L.filter(f => T.pick.has(f.k)) : L;   // nothing ticked = all that show
    function bar(L) {
      const n = picked(L).length, g = el.querySelector("[data-go]"), a = el.querySelector("[data-all]"); g.disabled = !n; g.textContent = n ? "Share " + (T.pick.size || n < 2 ? "" : "all ") + fam(n) : "Nothing to share"; if (a) a.textContent = T.pick.size ? "Untick all" : "Pick all";
    }
    function waiting(v, W) {
      if (!v) return; v.innerHTML = W.slice(0, T.hn).map(f => '<div class="qfwr"><div class="qfwm"><b>' + esc(M.title(f)) + (f.R.length > 1 ? " · " + f.R.length + " colours" : "") + "</b><span>To shoot: " + esc(f.miss.slice(0, 6).join(", ")) + (f.miss.length > 6 ? " and " + (f.miss.length - 6) + " more" : "") + "</span></div>" + (H.shoot ? '<button type="button" class="qfsh" data-sh="' + esc(f.miss[0]) + '" aria-label="Take the photo of ' + esc(f.miss[0]) + '">Photo</button>' : "") + "</div>").join("") + (W.length > T.hn ? '<button type="button" class="qfl" data-more>Show more · ' + num(W.length - T.hn) + " left</button>" : "");
    }
    function gotPhoto(d, id) {   // shot from here: the colour has its photo now, the family may be ready
      T.D.forEach(o => ((o && o.rows) || []).forEach(r => { if (r[0] === d) { r[6] = id; r[16] = 0; } })); list(); if (el && el.isConnected && !document.querySelector(".qfm")) { const y = window.scrollY; draw(); window.scrollTo(0, y); } }

    /* ---- photos on the screen */
    function show(im, s) { im.onload = () => im.classList.add("ok"); im.src = s; }
    function watch(r) { r.querySelectorAll("img[data-p]:not(.qw)").forEach(im => { im.classList.add("qw"); io.observe(im); }); }
    function load() { const L = [...wait].filter(im => im.isConnected); wait.clear(); const by = {}; L.forEach(im => (by[im.dataset.p] = by[im.dataset.p] || []).push(im)); H.src(Object.keys(by), (id, s) => (by[id] || []).forEach(im => show(im, s))); }
    function photosIn(r) { const by = {}; r.querySelectorAll("img[data-p]").forEach(im => { if (im.dataset.p) (by[im.dataset.p] = by[im.dataset.p] || []).push(im); }); H.src(Object.keys(by), (id, s) => (by[id] || []).forEach(im => show(im, s))); }

    /* ---- boxes: from below on the phone, under the button on the computer */
    function sheet(title, body, foot, o) {
      o = o || {}; const from = document.activeElement, m = document.createElement("div"); m.className = "qfm modal"; m.setAttribute("data-prev", "1"); m.innerHTML = '<div class="qfq' + (o.big ? " big" : "") + '" role="dialog" aria-modal="true" aria-label="' + esc(title) + '"><div class="qfqh"><h2 class="qfqt">' + esc(title) + '</h2><button type="button" class="qfqx" data-x aria-label="Close">' + ic("x") + '</button></div><div class="qfqb">' + body + "</div>" + (foot ? '<div class="qfqf">' + foot + "</div>" : "") + "</div>";
      const close = () => { if (!m.isConnected) return; m.remove(); document.removeEventListener("keydown", key, true); if (o.done) o.done(); if (from && from.isConnected) from.focus({ preventScroll: true }); }, key = e => { if (e.key === "Escape" && ![...document.querySelectorAll(".qfm")].slice(-1).some(x => x !== m)) { e.stopPropagation(); close(); } };
      document.body.appendChild(m); document.addEventListener("keydown", key, true); m.addEventListener("click", e => { if (e.target === m || e.target.closest("[data-x]")) close(); });
      if (o.at && matchMedia("(min-width:760px)").matches) { const r = o.at.getBoundingClientRect(), q = m.firstChild; m.classList.add("pop"); q.style.left = Math.max(12, Math.min(r.left, innerWidth - 412)) + "px"; q.style.top = Math.max(12, Math.min(r.bottom + 6, innerHeight - Math.min(innerHeight * .62, 520) - 12)) + "px"; q.style.width = "400px"; }
      m.querySelector("[data-x]").focus({ preventScroll: true }); return { m, b: m.querySelector(".qfqb"), f: m.querySelector(".qfqf"), close };
    }
    function picker(k, at) {
      const F = T.F, name = KEYS.find(x => x[0] === k)[1];
      const S = sheet(name, "", '<button type="button" class="qfgh" data-c>Clear</button><button type="button" class="qfgo" data-ok></button>', { at, done: () => { T.n = 24; remember(); if (k === "pty") T.pick.clear(); draw(); } });
      const btn = (v, l, n, on) => '<button type="button" class="qfob" data-v="' + esc(v) + '" aria-pressed="' + !!on + '">' + esc(l) + '<span class="qfoc">' + num(n) + "</span></button>";
      const foot = () => { const n = shown().length; S.m.querySelector("[data-ok]").textContent = "Show " + fam(n); S.m.querySelector("[data-c]").disabled = k === "age" ? !F.age : k === "pty" ? F.pty === "REG" : k === "mrp" ? !(F.mrp.length || F.lo || F.hi) : !F[k].length; };
      const body = () => { let h = "";
        const opts = (N, K, lab) => K.filter(v => N[v] || (Array.isArray(F[k]) && F[k].includes(v))).map(v => btn(v, lab(v), N[v] || 0, F[k].includes(v))).join("");
        if (k === "cat") { const N = M.counts(T.L, F, k, r => [r[1], r[1] + "|" + r[2]]), C = Object.keys(N).concat(F.cat).filter((v, i, a) => a.indexOf(v) === i), top = C.filter(v => !v.includes("|")).sort((a, b) => (N[b] || 0) - (N[a] || 0));
          h = '<div class="qfo">' + top.map(v => btn(v, M.tc(v), N[v] || 0, F.cat.some(x => x.split("|")[0] === v))).join("") + "</div>" + top.filter(v => F.cat.some(x => x.split("|")[0] === v)).map(v => { const P = C.filter(x => x.startsWith(v + "|")).sort((a, b) => (N[b] || 0) - (N[a] || 0)); return P.length < 2 ? "" : '<p class="qfol">Which ' + esc(M.tc(v).toLowerCase()) + '</p><div class="qfo sm">' + P.map(x => btn(x, M.tc(x.split("|")[1]), N[x] || 0, F.cat.includes(x))).join("") + "</div>"; }).join(""); }
        else if (k === "pty") h = '<p class="qfol">Whose stock</p><div class="qfo">' + ["REG"].concat(Object.keys(T.D[2].by).sort()).map(p => [p, M.cut(M.fams(T.D, F.as, p), F.fit).filter(f => f.ok && M.hit(F, f, "")).length]).filter(x => x[1] || x[0] === "REG" || x[0] === F.pty).map(x => btn(x[0], x[0] === "REG" ? "Regency" : x[0], x[1], F.pty === x[0])).join("") + "</div>";
        else if (k === "age") { const N = {}; M.AGES.forEach(a => { N[a[0]] = T.L.filter(f => f.ok && M.hit(Object.assign({}, F, { age: a[0] }), f, "")).length; }); h = '<div class="qfo">' + M.AGES.filter(a => !a[0] || N[a[0]] || F.age === a[0]).map(a => btn(a[0], a[1], N[a[0]], F.age === a[0])).join("") + '</div><p class="qfol">Counted from the newest lot in the family.</p>'; }
        else if (k === "mrp") { const B = M.bands(T.L), key = b => b[0] + "-" + b[1], N = M.counts(T.L, F, k, r => B.filter(b => r[5] >= b[0] && r[5] <= b[1]).map(key)); h = '<div class="qfo">' + B.filter(b => N[key(b)] || F.mrp.includes(key(b))).map(b => btn(key(b), M.bandT(b), N[key(b)] || 0, F.mrp.includes(key(b)))).join("") + '</div><div class="qf2"><label>From<input class="qfin" inputmode="numeric" maxlength="6" data-lo value="' + esc(F.lo) + '"></label><label>To<input class="qfin" inputmode="numeric" maxlength="6" data-hi value="' + esc(F.hi) + '"></label></div>'; }
        else { const N = k === "fit" ? {} : M.counts(T.L, F, k, r => r[3]); if (k === "fit") new Set([].concat(...T.A.map(M.fits))).forEach(v => { const n = M.cut(T.A, [v]).filter(f => f.ok && M.hit(F, f, "fit")).length; if (n) N[v] = n; }); const K = Object.keys(N).concat(F[k]).filter((v, i, a) => v && a.indexOf(v) === i).sort((a, b) => (N[b] || 0) - (N[a] || 0)); h = '<div class="qfo">' + opts(N, K, v => k === "fit" ? v : M.tc(v)) + "</div>"; }
        S.b.innerHTML = /qfob/.test(h) || k === "mrp" ? h : '<p class="qfst">Nothing ready with the other picks.</p>'; foot(); };
      body();
      S.b.addEventListener("click", e => { const b = e.target.closest("[data-v]"); if (!b) return; const v = b.dataset.v;
        if (k === "age") F.age = +v; else if (k === "pty") { F.pty = v; list(); } else if (k === "cat" && !v.includes("|")) F.cat = F.cat.some(x => x.split("|")[0] === v) ? F.cat.filter(x => x.split("|")[0] !== v) : F.cat.concat(v); else { if (k === "mrp") F.lo = F.hi = ""; F[k] = F[k].includes(v) ? F[k].filter(x => x !== v) : F[k].concat(v); if (k === "fit") trim(); }
        const y = S.b.scrollTop; body(); S.b.scrollTop = y; const again = [...S.b.querySelectorAll("[data-v]")].find(x => x.dataset.v === v); if (again) again.focus({ preventScroll: true }); });
      S.b.addEventListener("input", e => { const d = e.target.dataset, v = e.target.value.replace(/\D/g, ""); if (d.lo == null && d.hi == null) return; F[d.lo != null ? "lo" : "hi"] = v; F.mrp = []; S.b.querySelectorAll("[data-v]").forEach(x => x.setAttribute("aria-pressed", "false")); foot(); });
      S.f.onclick = e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.ok != null) return S.close(); if (k === "age") F.age = 0; else if (k === "pty") { F.pty = "REG"; list(); } else F[k] = []; if (k === "fit") trim(); if (k === "mrp") F.lo = F.hi = ""; body(); };
    }
    function partyBox(at, done) {
      const S = sheet("Who it goes to", '<input class="qfin" type="search" placeholder="Find a party or town" aria-label="Find a party or town" autocomplete="off"><div data-l><p class="qfst" style="margin-top:12px">Bringing the parties…</p></div>', "", { at }), q = S.b.querySelector("input"), l = S.b.querySelector("[data-l]"); let P = null;
      const show = () => { const s = q.value.trim().toUpperCase(), L = P.filter(p => !s || (p[0] + " " + p[1] + " " + p[2]).toUpperCase().includes(s)).slice(0, 40); l.innerHTML = (T.P && !s ? '<button type="button" class="qfpr" data-c=""><b>Nobody in particular</b></button>' : "") + (L.map(p => '<button type="button" class="qfpr" data-c="' + esc(p[0]) + '"><b>' + esc(p[1]) + "</b><span>" + esc(p[2]) + "</span></button>").join("") || '<p class="qfst" style="margin-top:12px">No party matches.</p>'); };
      H.parties().then(r => { P = r; show(); }).catch(e => { l.innerHTML = '<p class="qfst qfwarn" style="margin-top:12px">' + esc((e && e.message) || "The parties did not come. Check the internet.") + "</p>"; }); q.oninput = () => P && show(); if (at && matchMedia("(pointer:fine)").matches) q.focus();
      l.onclick = e => { const b = e.target.closest("[data-c]"); if (!b) return; T.P = P.find(p => p[0] === b.dataset.c) || null; S.close(); done(); };
    }
    function detail(f) {   // the sender's own look: MRP, sizes, pieces, fresh and assorted; none of it goes on the picture
      const z = (a, r) => a && a.some(v => v > 0) ? a.map((v, i) => v > 0 ? "<span>" + head(i, r[10]) + " <b>" + num(v) + "</b></span>" : "").join("") : "";
      const S = sheet(M.title(f), '<p class="qfst">Only for you. The picture shows just the photos and design nos.</p>' + f.R.map(r => '<div class="qfr"><span class="qfim">' + (r[6] ? '<img alt="" data-p="' + esc(r[6]) + '">' : "") + '</span><div class="qfrm"><b>' + esc(r[0]) + "</b>" + (M.fits(f).length > 1 ? " · " + esc(r[4]) : "") + " · MRP " + (r[5] ? num(r[5]) : "–") + '<div class="qfz">' + (z(r[8], r) || "None in fresh") + "</div>" + (z(r[9], r) ? '<div class="qfz">Assorted: ' + z(r[9], r) + "</div>" : "") + "</div></div>").join(""), f.ok ? '<button type="button" class="qfgo" data-one>Share this family</button>' : "");
      photosIn(S.b); if (S.f) S.f.onclick = e => { if (e.target.closest("[data-one]")) { S.close(); send([f], []); } };
    }

    /* ---- look first, then share: 30 pictures at a time (WhatsApp takes no more in one go) */
    const pic = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = s; });
    function send(FS, left, o) {
      o = o || {}; let at = 0, run = 0, made = null, urls = [], logo = null; const st = o.as != null ? o.as : T.F.as, touch = !!(navigator.canShare && navigator.canShare({ files: [new File([new Blob(["x"], { type: "image/jpeg" })], "x.jpg", { type: "image/jpeg" })] })), hand = touch && matchMedia("(pointer:coarse)").matches;
      const S = sheet("Check, then share", '<p class="qfst" role="status"></p><div class="qfv"></div><button type="button" class="qfto" data-to></button>', '<button type="button" class="qfgh" data-pdf disabled>PDF</button><button type="button" class="qfgo" data-ok disabled></button>', { big: 1, done: () => { run++; free(); T.P = T.P0 || null; if (o.done) o.done(); } });
      const q = s => S.m.querySelector(s), free = () => { urls.forEach(u => URL.revokeObjectURL(u)); urls = []; }, part = () => FS.slice(at, at + SEND), stt = h => { q("[role=status]").innerHTML = h; }, to = () => { q("[data-to]").innerHTML = "<div>" + (T.P ? "Noted for <b>" + esc(T.P[1]) + "</b>" : "Note who it goes to (optional)") + "</div>" + ic("dn"); };
      const wait30 = () => (FS.length > SEND ? "Families " + (at + 1) + " to " + Math.min(FS.length, at + SEND) + " of " + num(FS.length) : fam(FS.length)) + (left.length ? ' · <span class="qfwarn">' + fam(left.length) + " held back: " + esc([].concat(...left.map(f => f.miss)).slice(0, 4).join(", ")) + " still to shoot</span>" : "");
      const make = async () => {
        const my = ++run, L = part(), out = [], bad = []; made = null; free(); q("[data-ok]").disabled = q("[data-pdf]").disabled = true; q("[data-ok]").textContent = "Making the pictures…"; q(".qfv").innerHTML = ""; stt(wait30());
        await Promise.all(["700 60px Montserrat"].map(f => document.fonts.load(f).catch(() => {}))); logo = logo || await H.logo().catch(() => null);
        const big = L.filter(f => M.cols(f.R.length) < 3), small = L.filter(f => M.cols(f.R.length) > 2), IM = {}, ids = (A, b) => { const I = [...new Set([].concat(...A.map(f => f.R.map(r => r[6]))))]; return I.length ? H.pics(I, b).then(async r => { await Promise.all(Object.keys(r || {}).map(async i => { IM[i + (b ? "b" : "")] = await pic(r[i]); })); }) : null; };
        for (let i = 0; i < L.length; i += 6) {   // six families' photos at a time: the first pictures show while the rest come
          const A = L.slice(i, i + 6); await Promise.all([ids(A.filter(f => big.includes(f)), true), ids(A.filter(f => small.includes(f)), false)].filter(Boolean)).catch(() => {}); if (my !== run) return;
          for (const f of A) { const b = big.includes(f) ? "b" : "", im = {}; f.R.forEach(r => { im[r[6]] = IM[r[6] + b]; }); if (f.R.some(r => !im[r[6]])) { bad.push(f); continue; }
            const p = await shpPicture(f, im, logo); if (my !== run) return; out.push([f, p]); const u = URL.createObjectURL(p[0]); urls.push(u); q(".qfv").insertAdjacentHTML("beforeend", '<img class="qfvi' + (L.length === 1 ? " one" : "") + '" src="' + u + '" width="' + p[1] + '" height="' + p[2] + '" alt="' + esc(f.R.map(r => r[0]).join(", ")) + '">'); q("[data-ok]").textContent = "Made " + out.length + " of " + L.length; }
          Object.keys(IM).forEach(k => delete IM[k]);
        }
        made = out; if (bad.length) stt(wait30() + ' · <span class="qfwarn">' + fam(bad.length) + " left out, a photo did not come: " + esc(bad.map(f => f.R[0][0]).slice(0, 4).join(", ")) + "</span>");
        const n = out.length; q("[data-ok]").disabled = q("[data-pdf]").disabled = !n; q("[data-ok]").textContent = n ? (hand ? "Share " : "Download ") + (n === 1 ? "picture" : n + " pictures") : "Nothing to share"; if (!hand && touch && n && !q("[data-sys]")) S.f.insertAdjacentHTML("afterbegin", '<button type="button" class="qfgh" data-sys>Share</button>');
      };
      const give = async (files, sys) => { if (sys) { try { await navigator.share({ files }); return true; } catch (e) { return false; } }
        for (const f of files) { const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); await new Promise(z => setTimeout(z, 250)); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } H.toast(files.length === 1 ? "Saved in Downloads" : files.length + " pictures saved in Downloads"); return true; };
      S.f.onclick = async e => { const b = e.target.closest("button"); if (!b || b.disabled) return; if (b.dataset.next != null) { at += SEND; S.f.querySelector("[data-next]").remove(); return make(); } if (!made || !made.length) return; b.disabled = true;
        const nm = f => f.R[0][0] + (f.R.length > 1 ? " and " + (f.R.length - 1) + " more" : ""), D = made.slice(); let files;
        if (b.dataset.pdf != null) { const p = await shpPdf(D.map(x => x[1])); files = [new File([p], (D.length === 1 ? nm(D[0][0]) : "Regency " + D.length + " families") + ".pdf", { type: "application/pdf" })]; } else files = D.map(x => new File([x[1][0]], nm(x[0]) + ".jpg", { type: "image/jpeg" }));
        const went = await give(files, hand || b.dataset.sys != null); b.disabled = false; if (!went) return H.toast("Closed without sending.");
        const ds = [].concat(...D.map(x => x[0].R.map(r => r[0]))); if (T.P) { H.save({ c: T.P[0], n: T.P[1], ds, st }); if (hand || b.dataset.sys != null) H.toast("Shared. Noted for " + T.P[1]); } else if (hand) H.toast("Shared");
        if (at + SEND < FS.length && !S.f.querySelector("[data-next]")) S.f.insertAdjacentHTML("beforeend", '<button type="button" class="qfgo" data-next>Next ' + Math.min(SEND, FS.length - at - SEND) + "</button>"); };
      q("[data-to]").onclick = () => partyBox(null, to); to(); make();
    }
    // designs ticked on another screen (catalogue, push list, a party's page): their whole families, those that are complete
    function sendDesigns(D, party, o) {
      o = o || {}; const go = () => { const st = o.as || 0, W = M.whole(M.fams(T.D, st), D), ok = W.filter(f => f.ok), no = W.filter(f => !f.ok); if (party) T.P = party;
        if (!ok.length) return H.toast(!W.length ? "None of them is in fresh stock now." : "Held back: " + [].concat(...no.map(f => f.miss)).slice(0, 5).join(", ") + (no.length ? " still to shoot." : "")); send(ok, no, { as: st, done: o.done }); };
      if (T.D[0] || T.D[1]) return go(); let once = 0; H.load((c, f, b) => { T.D = [c, f, b || null]; if (!once++) go(); }, e => H.toast((e && e.message) || "The list did not come. Check the internet."));
    }
    const listIs = (c, f, b) => { T.D = [c, f, b || null]; list(); };
    return { view, sendDesigns, listIs, T, M };
}
