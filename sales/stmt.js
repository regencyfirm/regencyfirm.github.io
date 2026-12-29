/* Copy of apps-script/regency-app/Stmt.html (party statement PDF + turnover slab sheet). Copy again when that file changes. */
// Party statement on WhatsApp (owner 18 Dec, board P1-P5): one PDF of the party's unpaid bills, made in the page and handed to WhatsApp.
// Shared by the app (Payments follow-up) and the salesmen page. call(name, ...args) = that page's server call; note() after a send.
(function () {
  const inr = v => (v < 0 ? "-" : "") + Math.round(Math.abs(v)).toLocaleString("en-IN");
  const dmy = d => { if (!d) return ""; const x = new Date(d + "T00:00:00"); return isNaN(x) ? d : x.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
  const esc = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const tx = s => String(s == null ? "" : s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[^\x20-\x7E]/g, "-");
  async function lib() { if (!window.jspdf) await new Promise((ok, bad) => { const sc = document.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"; sc.onload = ok; sc.onerror = () => bad(new Error("Could not load the PDF maker. Check the internet and try again.")); document.head.appendChild(sc); }); return window.jspdf.jsPDF; }
  async function pdf(o) {
    const J = await lib(), doc = new J({ unit: "mm", format: "a4" }), W = 210, H = 297, M = 14, NV = [57, 49, 133]; let y = M, pg = 1;
    const lg = document.querySelector("#logoTpl"), im = lg && (lg.content || lg).querySelector("img"), src = im && im.getAttribute("src");
    const head = () => { if (src) try { doc.addImage(src, "PNG", M, y, 30, 13.2); } catch (e) { /* no logo */ }
      doc.setFont("times", "bold"); doc.setFontSize(16); doc.setTextColor(...NV); doc.text("Regency", W - M, y + 6, { align: "right" });
      doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(90); doc.text("Statement of account", W - M, y + 11, { align: "right" });
      doc.setDrawColor(...NV); doc.setLineWidth(0.5); doc.line(M, y + 16, W - M, y + 16); y += 22; };
    const foot = () => { doc.setFontSize(7.5); doc.setTextColor(120); doc.text("Regency · " + tx(o.party) + " · page " + pg, W / 2, H - 7, { align: "center" }); };
    const C = [M + 2, M + 52, W - M - 52, W - M - 2];   // bill no. | date | days (right) | amount due (right)
    const XB = [M, M + 50, W - M - 82, W - M - 50, W - M];   // house style (owner 19 Dec golden rule): bordered grid, navy heading, light zebra
    const grid = (y0, h) => { doc.setDrawColor(201, 206, 221); doc.setLineWidth(0.15); doc.rect(M, y0, W - 2 * M, h); XB.slice(1, -1).forEach(x => doc.line(x, y0, x, y0 + h)); };
    const hrow = () => { doc.setFillColor(...NV); doc.rect(M, y - 5, W - 2 * M, 7.5, "F"); grid(y - 5, 7.5); doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.setTextColor(255);
      doc.text("Bill no.", C[0], y); doc.text("Bill date", C[1], y); doc.text("Days", C[2], y, { align: "right" }); doc.text("Amount due (Rs)", C[3], y, { align: "right" }); y += 7.1; doc.setFont("helvetica", "normal"); };
    head();
    doc.setFont("times", "bold"); doc.setFontSize(14); doc.setTextColor(18); doc.splitTextToSize(tx(o.party), W - 2 * M).forEach(l => { doc.text(l, M, y); y += 6.5; });
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(70); doc.text("Party code " + tx(o.code) + (o.asOf ? "   ·   As on " + dmy(o.asOf) : ""), M, y); y += 10;
    hrow(); let sum = 0;
    o.bills.forEach((b, k) => { if (y > H - 30) { foot(); doc.addPage(); pg++; y = M; head(); hrow(); } sum += b[3];
      if (k % 2) { doc.setFillColor(245, 246, 250); doc.rect(M, y - 4.6, W - 2 * M, 7, "F"); } grid(y - 4.6, 7);
      doc.setFontSize(9.5); doc.setTextColor(18); doc.text(tx(b[0]), C[0], y); doc.text(dmy(b[1]), C[1], y); doc.text(String(b[2]), C[2], y, { align: "right" }); doc.text(inr(b[3]), C[3], y, { align: "right" });
      y += 7; });
    if (y > H - 45) { foot(); doc.addPage(); pg++; y = M; head(); }
    y += 3; const line = (t, v, b) => { doc.setFont("helvetica", b ? "bold" : "normal"); doc.setFontSize(b ? 11.5 : 9.5); doc.setTextColor(18); doc.text(t, C[2] - 30, y, { align: "right" }); doc.text(v, C[3], y, { align: "right" }); y += b ? 8 : 6.5; };
    line("Bills (" + o.bills.length + ")", inr(sum));
    if (Math.round(o.onAcc)) line("Paid on account, not yet set against bills", inr(o.onAcc));
    if (Math.round(o.total - sum - o.onAcc)) line("Other items", inr(o.total - sum - o.onAcc));
    y += 1; doc.setFillColor(230, 233, 242); doc.rect(C[2] - 64, y - 6, W - M - (C[2] - 64), 9.5, "F"); doc.setDrawColor(...NV); doc.setLineWidth(0.5); doc.line(C[2] - 64, y - 6, W - M, y - 6); y += 0.5; line("Total due", "Rs " + inr(o.total), true);
    if ((o.paid || []).length) { y += 4; doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.setTextColor(...NV); doc.text("Last payments received", M, y); y += 6;   // lane pay2 (choice pay.stmtPaid)
      o.paid.forEach(p => { doc.setFont("helvetica", "normal"); doc.setTextColor(18); doc.text(dmy(p[0]) + (p[2] ? "  ·  " + tx(p[2]) : ""), M + 2, y); doc.text("Rs " + inr(p[1]), M + 90, y, { align: "right" }); y += 5.5; }); }
    foot(); return new File([doc.output("blob")], ("Statement - " + o.party + " - " + (o.asOf || "")).replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, " ").trim() + ".pdf", { type: "application/pdf" });
  }
  // opt (lane pay2, statements in one go): { i, n, sent, next(), sentFn(how) }: 'Party i of n · x sent' and a Next party button; the send is stamped in Statements sent
  window.stmtSend = async function (k, call, toastFn, opt) {
    const m = document.createElement("div"); m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Send statement");
    m.style.cssText = "position:fixed;inset:0;background:rgba(18,18,18,.45);display:flex;align-items:flex-end;justify-content:center;z-index:9999";
    m.innerHTML = '<div class="stmbox" style="background:#fff;width:100%;max-width:520px;border-radius:14px 14px 0 0;padding:16px 16px 22px;max-height:88vh;overflow:auto;font-size:15px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-family:Newsreader,Georgia,serif;font-size:19px">Send statement</b><button type="button" class="stmx" style="min-height:44px;min-width:44px;border:0;background:none;font-size:22px" aria-label="Close">×</button></div><div class="stmbody">Getting the bills…</div>' +
      (opt ? '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-top:12px;border-top:1px solid #e3e5ec;padding-top:10px"><span class="py2-pg" style="color:#555;font-size:14px">Party ' + opt.i + ' of ' + opt.n + ' · ' + opt.sent + ' sent</span>' +
        '<button type="button" class="stmnx" style="min-height:48px;border-radius:10px;font-size:15px;font-weight:600;padding:0 18px;background:#fff;color:#393185;border:1.5px solid #393185">' + (opt.i < opt.n ? 'Next party ›' : 'Finish') + '</button></div>' : '') + '</div>';
    document.body.appendChild(m); const close = () => m.remove(); m.addEventListener("click", e => { if (e.target === m || e.target.closest(".stmx")) { close(); if (opt && opt.stop) opt.stop(); } });
    if (opt) m.querySelector(".stmnx").onclick = () => { close(); opt.next(); };
    const body = m.querySelector(".stmbody"); let o;
    try { o = await call("api_stmt", k); } catch (e) { body.innerHTML = '<p style="color:#A80202">' + esc(e.message) + '</p>'; return; }
    if (!o.bills.length && !Math.round(o.total)) { body.innerHTML = '<p>' + esc(o.party) + ' owes nothing as on ' + esc(dmy(o.asOf)) + '.</p>'; return; }
    const txt = "Dear " + o.party + ", your statement with Regency as on " + dmy(o.asOf) + ": " + o.bills.length + " bill" + (o.bills.length === 1 ? "" : "s") + " unpaid, total due Rs " + inr(o.total) + "." + ((o.paid || []).length ? " Last payments received: " + o.paid.map(p => "Rs " + inr(p[1]) + " on " + dmy(p[0]) + (p[2] ? " (" + p[2] + ")" : "")).join(", ") + "." : "");
    const B = "min-height:48px;border-radius:10px;font-size:15px;font-weight:600;padding:0 16px;cursor:pointer;width:100%;margin-top:8px";
    body.innerHTML = '<p style="margin:8px 0 4px"><b>' + esc(o.party) + '</b> · ' + esc(o.code) + '</p><p style="margin:0 0 8px;color:#555">As on ' + esc(dmy(o.asOf)) + ' · ' + o.bills.length + ' bills · total due <b>Rs ' + inr(o.total) + '</b></p>' +
      '<div style="max-height:34vh;overflow:auto;border:1px solid #e3e5ec;border-radius:8px"><table style="width:100%;border-collapse:collapse;font-size:14px">' +
      o.bills.map(b => '<tr style="border-bottom:1px solid #eef0f4"><td style="padding:6px 8px">' + esc(b[0]) + '</td><td style="padding:6px 8px;color:#555">' + esc(dmy(b[1])) + '</td><td style="padding:6px 8px;text-align:right;color:#555">' + b[2] + ' d</td><td style="padding:6px 8px;text-align:right">' + inr(b[3]) + '</td></tr>').join("") + '</table></div>' +
      (Math.round(o.onAcc) ? '<p style="margin:6px 0 0;color:#555">On account: Rs ' + inr(o.onAcc) + '</p>' : '') +
      ((o.paid || []).length ? '<p style="margin:6px 0 0;color:#555">Last payments: ' + o.paid.map(p => 'Rs ' + inr(p[1]) + ' on ' + esc(dmy(p[0])) + (p[2] ? ' (' + esc(p[2]) + ')' : '')).join(" · ") + '</p>' : '') +
      '<button type="button" class="stmpdf" style="' + B + ';background:#393185;color:#fff;border:0">Send PDF on WhatsApp</button>' +
      '<button type="button" class="stmtxt" style="' + B + ';background:#fff;color:#393185;border:1.5px solid #393185">' + (o.mobile ? 'WhatsApp text to ' + esc(o.mobile) : 'WhatsApp text (no mobile in Pratham: pick the chat)') + '</button>' +
      '<p class="stmmsg" style="margin:10px 0 0;color:#555;font-size:13px">The PDF opens WhatsApp: pick ' + esc(o.party) + '’s chat. No PAN, GST or address on it.</p>';
    const msg = body.querySelector(".stmmsg"), note = async how => { try { await call(opt ? "api_py2Sent" : "api_stmtSent", o.k, o.party, how); if (opt) opt.sentFn(how); (toastFn || (() => {}))("Noted in follow-up: statement sent"); } catch (e) { msg.textContent = e.message; } };
    body.querySelector(".stmpdf").onclick = async e => { const b = e.currentTarget; b.disabled = true; b.textContent = "Making the PDF…";
      try { const f = await pdf(o);
        if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: txt }); await note("pdf"); b.textContent = "✓ Sent · send again"; } catch (er) { b.textContent = "Send PDF on WhatsApp"; msg.textContent = "Closed without sending."; } }
        else { const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
          msg.textContent = "PDF saved in Downloads (" + f.name + "). Attach it in WhatsApp as a Document."; b.textContent = "Download again"; await note("pdf"); }
      } catch (er) { msg.textContent = er.message; b.textContent = "Send PDF on WhatsApp"; } b.disabled = false; };
    body.querySelector(".stmtxt").onclick = async () => { window.open("https://wa.me/" + (o.mobile ? "91" + o.mobile : "") + "?text=" + encodeURIComponent(txt), "_blank"); await note("text"); };
  };
  // Turnover slab sheet (owner 27 Dec, Clarity pass 2): the executive sends a retailer a picture of his turnover so far, his slab now and what is
  // still needed for the next step. Made on the phone (canvas, 1080 px), shown first (preview), then the share sheet / WhatsApp.
  window.slabSend = async function (k, call, toastFn) {
    const m = document.createElement("div"); m.className = "modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Turnover slab sheet");
    m.style.cssText = "position:fixed;inset:0;background:rgba(18,18,18,.45);display:flex;align-items:flex-end;justify-content:center;z-index:9999";
    m.innerHTML = '<div class="stmbox" data-prev="1" style="background:#fff;width:100%;max-width:520px;border-radius:14px 14px 0 0;padding:16px 16px 22px;max-height:90vh;overflow:auto;font-size:15px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-family:Newsreader,Georgia,serif;font-size:19px">Turnover slab sheet</b><button type="button" class="stmx" style="min-height:44px;min-width:44px;border:0;background:none;font-size:22px" aria-label="Close">×</button></div><div class="stmbody">Working out the turnover…</div></div>';
    document.body.appendChild(m); m.addEventListener("click", e => { if (e.target === m || e.target.closest(".stmx")) m.remove(); });
    const body = m.querySelector(".stmbody"); let o;
    try { o = await call("api_cp2Slab", k); if (o && o.error) throw new Error(o.error); } catch (e) { body.innerHTML = '<p style="color:#A80202">' + esc(e.message) + '</p>'; return; }
    const L = v => { const l = v / 100000; return "Rs " + (l >= 1 ? (Math.round(l * 100) / 100) + " lakh" : inr(v)); };
    if (!o.slabs.length) { body.innerHTML = '<p>No turnover slabs are set for ' + esc(o.fy) + ' yet.</p>'; return; }
    if (!o.ok) { body.innerHTML = '<p><b>' + esc(o.party) + '</b> takes ' + o.disc + '% discount in the bill, so the slabs do not apply (' + o.cut + '% or more). Nothing to send.</p>'; return; }
    const tv = o.turnover, nowI = o.slabs.reduce((a, s, i) => tv >= s[0] ? i : a, -1);
    const txt = "Dear " + o.party + ", your turnover with Regency in " + o.fy + " is " + L(tv) + " as on " + dmy(o.asOf) + "." +
      (o.pct ? " Turnover discount slab now: " + o.pct + "%." : " Not on a slab yet.") + (o.need ? " " + L(o.need) + " more takes you to the next slab (" + o.slabs[nowI + 1][1] + "%)." : o.pct ? " You are on the top slab." : "");
    const draw = () => {   // 1080 px wide picture in the house style: navy band, serif party name, the slab ladder with this party's step lit
      const W = 1080, rows = o.slabs.length, H = 760 + rows * 96 + (o.grp ? 56 : 0), c = document.createElement("canvas"); c.width = W; c.height = H;
      const g = c.getContext("2d"), NAVY = "#393185", INK = "#121212", MUTED = "#5b5f6b", LINE = "#e3e5ec", P = 64;
      const t = (s, x, y, f, col, al) => { g.font = f; g.fillStyle = col || INK; g.textAlign = al || "left"; g.fillText(String(s), x, y); };
      g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = NAVY; g.fillRect(0, 0, W, 150);
      t("REGENCY", P, 92, "700 44px Montserrat, Arial, sans-serif", "#fff"); t("Turnover discount · " + o.fy, W - P, 92, "500 30px Montserrat, Arial, sans-serif", "#fff", "right");
      let y = 236; t(o.party, P, y, "600 52px Newsreader, Georgia, serif");
      y += 48; t("As on " + dmy(o.asOf) + (o.grp ? "" : ""), P, y, "400 28px Montserrat, Arial, sans-serif", MUTED);
      if (o.grp) { y += 46; t("Counted with your group " + o.grp.name + " (" + o.grp.n + " parties)", P, y, "400 28px Montserrat, Arial, sans-serif", MUTED); }
      y += 90; t("Turnover so far", P, y, "500 30px Montserrat, Arial, sans-serif", MUTED); t("Slab now", W - P, y, "500 30px Montserrat, Arial, sans-serif", MUTED, "right");
      y += 76; t(L(tv), P, y, "700 64px Montserrat, Arial, sans-serif", NAVY); t(o.pct ? o.pct + "%" : "None yet", W - P, y, "700 64px Montserrat, Arial, sans-serif", o.pct ? NAVY : MUTED, "right");
      y += 70; g.fillStyle = "#f1f2f6"; g.fillRect(P, y - 44, W - 2 * P, 72);
      t(o.need ? L(o.need) + " more for " + o.slabs[nowI + 1][1] + "%" : "You are on the top slab", W / 2, y + 4, "600 34px Montserrat, Arial, sans-serif", o.need ? "#A80202" : NAVY, "center");
      y += 92; t("Slabs", P, y, "600 30px Montserrat, Arial, sans-serif");
      o.slabs.forEach((s, i) => { y += 96; const on = i === nowI, top = y - 66;
        g.fillStyle = on ? NAVY : "#fff"; g.strokeStyle = on ? NAVY : LINE; g.lineWidth = 2; g.fillRect(P, top, W - 2 * P, 80); g.strokeRect(P, top, W - 2 * P, 80);
        t("From " + L(s[0]), P + 28, y - 14, "500 32px Montserrat, Arial, sans-serif", on ? "#fff" : INK); t(s[1] + "%", W - P - 28, y - 14, "700 34px Montserrat, Arial, sans-serif", on ? "#fff" : NAVY, "right");
        if (on) t("you are here", W / 2, y - 16, "500 26px Montserrat, Arial, sans-serif", "#fff", "center"); });
      t("Turnover = bills less returns from 1 April. The discount comes as a credit note after the year ends.", W / 2, H - 44, "400 24px Montserrat, Arial, sans-serif", MUTED, "center");
      return c; };
    const cv = draw(), url = cv.toDataURL("image/png"), name = "Turnover slab " + tx(o.party).replace(/[^\w -]/g, "").trim() + ".png";
    const B = "min-height:48px;border-radius:10px;font-size:15px;font-weight:600;padding:0 16px;cursor:pointer;width:100%;margin-top:8px";
    body.innerHTML = '<p style="margin:8px 0;color:#555">This is what ' + esc(o.party) + ' gets. Check it, then send.</p>' +
      '<img src="' + url + '" alt="Turnover slab sheet for ' + esc(o.party) + '" style="width:100%;border:1px solid #e3e5ec;border-radius:8px;display:block">' +
      '<button type="button" class="slbpic" style="' + B + ';background:#393185;color:#fff;border:0">Send picture on WhatsApp</button>' +
      '<button type="button" class="slbtxt" style="' + B + ';background:#fff;color:#393185;border:1.5px solid #393185">' + (o.mobile ? 'WhatsApp text to ' + esc(o.mobile) : 'WhatsApp text (no mobile in Pratham: pick the chat)') + '</button>' +
      '<p class="slbmsg" style="margin:10px 0 0;color:#555;font-size:13px">No PAN, GST or address on it.</p>';
    const msg = body.querySelector(".slbmsg");
    body.querySelector(".slbpic").onclick = async e => { const b = e.currentTarget; b.disabled = true;
      try { const blob = await new Promise(ok => cv.toBlob(ok, "image/png")), f = new File([blob], name, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], text: txt }); b.textContent = "✓ Sent · send again"; (toastFn || (() => {}))("Slab sheet sent"); } catch (er) { msg.textContent = "Closed without sending."; } }
        else { const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
          msg.textContent = "Picture saved in Downloads (" + name + "). Attach it in WhatsApp."; b.textContent = "Download again"; }
      } catch (er) { msg.textContent = er.message; } b.disabled = false; };
    body.querySelector(".slbtxt").onclick = () => window.open("https://wa.me/" + (o.mobile ? "91" + o.mobile : "") + "?text=" + encodeURIComponent(txt), "_blank");
  };
  // Statements in one go (lane pay2, owner 21 Dec, board t231): parties with a bill over 60 days, ticked (those sent today unticked), then one
  // WhatsApp send per party through stmtSend, one after another. zone = the salesman page's zone (his parties only), else ''.
  window.stmtBulk = async function (call, toastFn, zone) {
    const m = document.createElement("div"); m.className = "modal py2-m"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Statements in one go");
    m.style.cssText = "position:fixed;inset:0;background:rgba(18,18,18,.45);display:flex;align-items:flex-end;justify-content:center;z-index:9998";
    m.innerHTML = '<div style="background:#fff;width:100%;max-width:560px;border-radius:14px 14px 0 0;padding:16px 16px 22px;max-height:90vh;display:flex;flex-direction:column;font-size:15px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-family:Newsreader,Georgia,serif;font-size:19px">Statements in one go</b><button type="button" class="py2-x" style="min-height:44px;min-width:44px;border:0;background:none;font-size:22px" aria-label="Close">×</button></div><div class="py2-body">Getting the parties…</div></div>';
    document.body.appendChild(m); m.addEventListener("click", e => { if (e.target === m || e.target.closest(".py2-x")) m.remove(); });
    const body = m.querySelector(".py2-body"); let D;
    try { D = await call("api_py2Bulk", zone || ""); if (D.error) throw new Error(D.error); } catch (e) { body.innerHTML = '<p style="color:#A80202">' + esc(e.message) + '</p>'; return; }
    if (!D.rows.length) { body.innerHTML = '<p>No party has a bill over ' + D.days + ' days.</p>'; return; }
    const on = D.rows.map(r => !(r.last && r.last[0] === D.today)), B = "min-height:48px;border-radius:10px;font-size:15px;font-weight:600;padding:0 16px;cursor:pointer";
    const draw = () => { const n = on.filter(Boolean).length;
      body.style.cssText = "display:flex;flex-direction:column;min-height:0";
      body.innerHTML = '<p style="margin:6px 0;color:#555;font-size:14px">' + D.rows.length + ' parties with a bill over ' + D.days + ' days' + (D.mine ? ' (yours)' : '') + ', oldest first. Untick any you do not want; those sent today start unticked.</p>' +
        '<div style="display:flex;gap:8px;margin:0 0 8px"><button type="button" class="py2-all" style="' + B + ';min-height:40px;background:#fff;color:#393185;border:1.5px solid #393185">Tick all</button><button type="button" class="py2-none" style="' + B + ';min-height:40px;background:#fff;color:#393185;border:1.5px solid #393185">Untick all</button></div>' +
        '<div style="overflow:auto;border:1px solid #e3e5ec;border-radius:8px;flex:1;min-height:120px">' + D.rows.map((r, i) =>
          '<label style="display:flex;gap:10px;align-items:center;padding:8px 10px;border-bottom:1px solid #eef0f4;min-height:48px;cursor:pointer"><input type="checkbox" data-py2i="' + i + '"' + (on[i] ? ' checked' : '') + ' style="width:22px;height:22px;flex:none">' +
          '<span style="flex:1;min-width:0"><b>' + esc(r.party) + '</b><span style="display:block;color:#555;font-size:13px">' + esc(r.ex) + ' · oldest ' + r.old + ' days' + (r.last ? ' · sent ' + esc(dmy(r.last[0])) + ' by ' + esc(r.last[1]) : '') + '</span></span>' +
          '<span style="text-align:right;flex:none"><b>Rs ' + inr(r.over) + '</b><span style="display:block;color:#555;font-size:12px">over ' + D.days + ' d</span></span></label>').join("") + '</div>' +
        '<button type="button" class="py2-go" style="' + B + ';width:100%;margin-top:10px;background:#393185;color:#fff;border:0"' + (n ? '' : ' disabled') + '>Send ' + n + ' statement' + (n === 1 ? '' : 's') + ', one after another</button>';
      body.querySelectorAll("[data-py2i]").forEach(c => c.onchange = () => { on[+c.dataset.py2i] = c.checked; draw(); });
      body.querySelector(".py2-all").onclick = () => { on.fill(true); draw(); }; body.querySelector(".py2-none").onclick = () => { on.fill(false); draw(); };
      body.querySelector(".py2-go").onclick = () => { const L = D.rows.filter((r, i) => on[i]); m.remove(); let i = 0, sent = 0, done = {};
        const end = () => (toastFn || (() => {}))(sent + " of " + L.length + " statements sent");
        const next = () => { if (i >= L.length) return end(); const r = L[i++];
          stmtSend(r.k, call, toastFn, { i: i, n: L.length, sent: sent, next: next, stop: end, sentFn: () => { if (!done[r.k]) { done[r.k] = 1; sent++; const g = document.querySelector(".py2-pg"); if (g) g.textContent = "Party " + i + " of " + L.length + " · " + sent + " sent"; } } }); };
        next(); };
    };
    draw();
  };
})();
