/* The first day in the app (31 Dec): for a person who has never used it, one thing at a time.
   1 the link from the WhatsApp message (…/sales/?u=login): language, then 'put it on your phone' (Android and iPhone differ)
   2 the one-time PIN once, then the person's own PIN
   3 the first jobs, one card at a time in place of the full first page (Today, or RS stores), until they are done or 'Show the whole app'
   What is kept on the phone (localStorage): rg_in = somebody has signed in here, rg_u = the login ID (never a PIN), rg_fs_<login> = how far the first jobs are. */
'use strict';
const fsLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode: this visit only */ } return null; };
const fsApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;   // opened from the home screen
const fsIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const fsPhone = () => fsIos() || /Android/.test(navigator.userAgent);
let fsAsk = null, fsPutSeen = false;   // fsAsk = Android's own 'install' question, asked when the person taps the button
{ const u = new URLSearchParams(location.search).get('u') || ''; if (/^[a-z0-9._-]{2,30}$/i.test(u)) fsLs('rg_u', u.toLowerCase()); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); fsAsk = e; if (document.getElementById('fsput')) fsPut(); });
addEventListener('appinstalled', () => { fsAsk = null; if (document.getElementById('fsput')) fsPut(true); });

document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>' + [
  '.fsb{padding-top:26px}.fsb h1{margin:0 0 8px;font-size:30px;line-height:1.2}.fsb .btn{margin-top:12px}.fsl{font-size:20px;min-height:60px}.fsq{display:block;width:100%;min-height:48px;margin-top:10px;color:var(--navy);font-weight:600;text-align:center}',
  '.fso{list-style:none;counter-reset:f;margin:14px 0 6px;padding:4px 14px;background:#fff;border-radius:16px}.fso li{counter-increment:f;position:relative;padding:14px 0 14px 42px;font-size:16px;line-height:1.4;border-top:1px solid var(--line)}.fso li:first-child{border-top:0}.fso li::before{content:counter(f);position:absolute;left:0;top:11px;width:30px;height:30px;border-radius:50%;background:#ecebf8;color:var(--navy);font-weight:700;display:grid;place-items:center}',
  '.fsc{background:#fff;border-radius:18px;padding:18px 16px 8px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.fsc h2{font-size:25px;line-height:1.25;margin:10px 0 6px}.fsc p{margin:0;font-size:16px;line-height:1.5}.fsc .btn{margin-top:18px;padding:16px 10px;font-size:17px}.fsd{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--mut)}.fsd i{width:26px;height:6px;border-radius:3px;background:#dfe1ea}.fsd i.on{background:var(--navy)}.fsd i.ok{background:var(--grn)}.fsd span{margin-left:auto}',
  '.fold.fsh{margin:16px 0 0}.fsh p{margin:10px 0;font-size:15px;line-height:1.45}.fspw{display:flex;justify-content:space-between;align-items:flex-end}.fspw .lnk{font-size:14px}',
].join('') + '</style>');

/* ---------------------------------------------------------------- the link: language, then the home screen */
function fsNew() {   // true = one of these pages is on the screen; false = the sign-in page
  if (fsLs('rg_in') || !(fsLs('rg_u') || fsApp())) return false;   // the plain link, or a phone that was signed in before
  if (!fsLs('rg_lang')) { fsLang(); return true; }
  if (fsPhone() && !fsApp() && !fsPutSeen) { fsPut(); return true; }
  return false;
}
const fsTop = () => '<div class="top"><img class="logo" src="icons/icon-192.png" alt=""><div class="t"><b class="lg">Regency Sales</b></div></div>';
function fsLang() {
  app().innerHTML = fsTop() + '<div class="wrap fsb" data-raw><h1>Your language<br>మీ భాష<br>आपकी भाषा</h1>' + W_L.map(x => '<button type="button" class="btn ghost fsl" lang="' + x[0] + '" data-fl="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  document.querySelectorAll('[data-fl]').forEach(b => b.onclick = () => { wL = b.dataset.fl; W_C.clear(); fsLs('rg_lang', wL); fsLs('rg_gl', wL); wOn(); signIn(); });
}
function fsPut(done) {   // 'put it on your phone': Android asks by itself after one tap; iPhone has no such button, so three steps
  const ios = fsIos(), li = L => '<ol class="fso">' + L.map(x => '<li>' + x + '</li>').join('') + '</ol>', ask = !!fsAsk && !done;
  app().innerHTML = fsTop() + '<div class="wrap fsb" id="fsput">' + (done ? '<h1>It is on your phone</h1><p class="mut">Close this page. Open Regency Sales from your home screen, like WhatsApp.</p>' :
    '<h1>Put the app on your phone</h1><p class="mut">Then it opens with one tap, also without internet.</p>' + (ask ? '<button type="button" class="btn" id="fsin">Put it on my phone</button>' :
      li(ios ? ['Tap the Share button (a square with an arrow up).', 'Go down and tap Add to Home Screen, then Add.', 'Close this page. Open Regency Sales from your home screen and sign in there.'] :
        ['Tap the three dots or lines at the corner of the browser.', 'Tap Add to Home screen or Install app.', 'Open Regency Sales from your home screen.']))) +
    '<button type="button" class="fsq" id="fsno">' + (done ? 'Go on here' : 'Later, sign in here') + '</button></div>';
  $('fsno').onclick = () => { fsPutSeen = true; signIn(); };
  if ($('fsin')) $('fsin').onclick = async () => { const p = fsAsk; fsAsk = null; try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === 'accepted') return fsPut(true); } catch (e) { /* the phone did not ask: the steps come instead */ } if ($('fsput')) fsPut(); };
}

/* ---------------------------------------------------------------- the sign-in page: help when it does not work, then the person's own PIN */
const fsHelp = () => '<details class="fold fsh" id="fsh"><summary><h3>Cannot sign in?</h3>' + ico('go') + '</summary><div class="fb"><p>First time: type the PIN from the WhatsApp message. It works once.</p><p>You chose your own PIN already? Use that one.</p><p>PIN forgotten, or no message? Ask Avinash. He sends you a new PIN.</p></div></details>' +
  (fsPhone() && !fsApp() ? '<button type="button" class="fsq" id="fsp">Put the app on this phone</button>' : '');
function fsHelpWire() { if ($('fsp')) $('fsp').onclick = () => fsPut(); }
function newPin(id, old, token, pl, msg) {
  const box = (i, l, m) => '<label class="sm mut" for="' + i + '">' + l + '</label><input class="in" id="' + i + '" type="password" inputmode="numeric" maxlength="' + pl + '" autocomplete="new-password" style="margin:4px 0 ' + m + 'px">';
  app().innerHTML = fsTop() + '<div class="wrap fsb"><h1>Choose your own PIN</h1><p class="mut">' + pl + ' digits. Only you know it. You sign in with it from now on.</p><div style="margin-top:14px">' + box('np1', 'New PIN', 12) + box('np2', 'Same PIN again', 4) + '</div>' +
    '<button type="button" class="lnk sm" id="npeye">Show the digits</button><p class="warn sm" id="nperr">' + esc(msg || '') + '</p><button type="button" class="btn" id="npgo">Save my PIN</button><button type="button" class="fsq" id="npback">Back to sign in</button></div>';
  const a = $('np1'), b = $('np2'), g = $('npgo'), er = t => { $('nperr').textContent = t; g.disabled = false; g.textContent = 'Save my PIN'; };
  $('npback').onclick = () => signIn(); $('npeye').onclick = () => { const on = a.type === 'password'; a.type = b.type = on ? 'text' : 'password'; $('npeye').textContent = on ? 'Hide the digits' : 'Show the digits'; };
  a.oninput = () => { if (a.value.length === pl) b.focus(); }; b.onkeydown = e => { if (e.key === 'Enter') g.click(); }; a.focus();
  g.onclick = async () => {
    const p = a.value.trim(); if (!new RegExp('^\\d{' + pl + '}$').test(p)) return er('The PIN needs ' + pl + ' digits.'); if (p !== b.value.trim()) return er('The two PINs are not the same.'); if (p === old) return er('Choose another PIN than the one in the message.');
    g.disabled = true; g.textContent = 'Saving…'; $('nperr').textContent = '';
    try {
      const r = await post('api_setPin', [token, old, p]);   // 'The current PIN is wrong' = it was saved the first time and only the answer got lost
      if (!r || (r.error && !/current PIN/i.test(r.error))) return er((r && r.error) || 'Not saved. Tap Save again.');
      const s = await post('api_sapSignIn', [id, p, 1]); if (!s || s.error || s.must) return signIn('If you chose a PIN a moment ago, sign in with that one.');
      const k = 'rg_fs_' + s.user.id; if (fsLs(k) == null) fsLs(k, '0:'); await signedIn(s);
    } catch (e) { er(e.srv ? e.message : 'No internet just now. Tap Save my PIN again.'); }
  };
}

/* ---------------------------------------------------------------- the first jobs: one card at a time */
const FS_JOBS = {   // done = what ends the step: a save (kind in the outbox) or a page that was opened; g = its lines in guide.js
  sales: [{ done: 'party', g: 'parties', t: 'Open one of your shops', d: 'You see what it owes and when it last paid.', b: 'See my shops', go: () => go('parties') },
    { done: 'visit', g: 'visit', t: 'Write down a visit', d: 'One line after the shop. He promised to pay? Write that too, with the day.', b: 'I was at a shop', go: () => visitPick() },
    { done: 'order', g: 'pick', t: 'Take an order', d: 'Only when a shop really orders. It goes to Rahul, also later when there is no signal.', b: 'New order', go: () => go('order') }],
  store: [{ done: 'rssale', g: 'rs_sale', t: 'Type today\'s sale', d: 'Pieces of each kind, then the rupees. Every evening.', b: 'Type the sale', go: st => rsGo({ k: 'sale', st: st, day: todayIso() }) },
    { done: 'rscount', g: 'rs_count', t: 'Count the shop', d: 'How many pieces of each kind are in the shop now.', b: 'Type the count', go: st => rsGo({ k: 'count', st: st, day: todayIso() }) },
    { done: 'rsreq', g: 'rs_req', t: 'Ask for stock', d: 'Something is short? Type the pieces. Praveen checks it.', b: 'Ask for stock', go: st => rsGo({ k: 'req', st: st }) }],
  mgr: [{ done: 'rs_store', g: 'rs_all', t: 'Open one store', d: 'You see its sale, its stock and what it needs.', b: 'See the stores', go: () => rsGo({ k: 'home' }) },
    { done: 'rs_reqs', g: 'rs_reqs', t: 'See what the stores ask for', d: 'You check it, then it goes to Rahul.', b: 'See the requests', go: () => rsGo({ k: 'reqs' }) },
    { done: 'rs_rep', g: 'rs_rep', t: 'See the sale report', d: 'This month beside last month, store by store.', b: 'Open the report', go: () => rsGo({ k: 'rep' }) }],
};
const fsKind = () => { const u = S.sess.user; return u.rs === 'store' ? 'store' : u.rs === 'mgr' ? 'mgr' : u.zone && !u.owner ? 'sales' : ''; };
const fsKey = () => 'rg_fs_' + S.sess.user.id;
function fsAt() { if (!S.sess) return null; const m = /^(\d):(\d*)$/.exec(fsLs(fsKey()) || ''); return m && fsKind() ? { n: +m[1], ok: m[2] } : null; }   // n = which card, ok = the steps really done
const fsNow = () => { const a = fsAt(); return (a && FS_JOBS[fsKind()][a.n]) || { g: S.tab === 'rs' ? 'rs_home' : 'today' }; };
const fsTab = () => fsAt() ? (fsKind() === 'sales' ? 'today' : 'rs') : '';
const fsOn = () => !!fsAt() && S.tab === fsTab() && !S.cur && !S.rv;
function fsDone(k) { const a = fsAt(); if (!a || (FS_JOBS[fsKind()][a.n] || {}).done !== k) return; fsLs(fsKey(), (a.n + 1) + ':' + a.ok + a.n); if (k === 'party') S.tab = 'today'; }   // Back then leads to the next card
function fsPage() {
  const J = FS_JOBS[fsKind()], a = fsAt(), j = J[a.n], u = S.sess.user, R = S.D && S.D.rs, here = S.D && (fsKind() === 'sales' ? S.D.sales : R), nm = String(u.name || '').split(' ')[0];
  const dots = '<div class="fsd">' + J.map((x, i) => '<i class="' + (a.ok.includes(i) ? 'ok' : i === a.n ? 'on' : '') + '"></i>').join('') + '<span>' + (j ? 'Step ' + (a.n + 1) + ' of ' + J.length : '') + '</span></div>';
  page('Hello ' + nm, R && R.me ? R.me.store : '', '<div class="fsc" id="fsc">' + dots + (!here ? '<h2>Your app is getting ready</h2><div style="margin-top:10px">' + (S.net ? '<p class="mut">Bringing your data onto this phone. This takes about half a minute.</p>' : '<p class="mut">No internet. Your data comes the first time the phone is online.</p>') + '</div><button type="button" class="btn ghost" data-again>Try again</button><div style="height:10px"></div></div>' :
    j ? '<h2>' + j.t + '</h2><p class="mut">' + j.d + '</p><button type="button" class="btn" id="fsgo">' + j.b + '</button><button type="button" class="fsq" id="fshow">Show me how</button></div><button type="button" class="fsq" id="fsnot">Not now, next step</button>' :
      '<h2>That is all for today</h2><p class="mut">Tap Guide on top of any screen when you are not sure.</p><button type="button" class="btn" id="fsend">Open my app</button><div style="height:10px"></div></div>') + (j && here ? '<button type="button" class="fsq" id="fsall">Show the whole app</button>' : ''));
  const n = document.querySelector('.nav'); if (n) n.remove(); if ($('asof')) $('asof').remove();
  if ($('fsgo')) $('fsgo').onclick = () => j.go(R && R.me && R.me.store); if ($('fshow')) $('fshow').onclick = () => $('tgd').click();
  if ($('fsnot')) $('fsnot').onclick = () => { fsLs(fsKey(), (a.n + 1) + ':' + a.ok); window.scrollTo(0, 0); fsPage(); };
  if ($('fsend')) $('fsend').onclick = () => { fsLs(fsKey(), 'done'); redraw(); }; if ($('fsall')) $('fsall').onclick = () => { fsLs(fsKey(), 'x' + a.n + ':' + a.ok); redraw(); toast('The first steps are in the menu, top right.'); };
}
const fsHid = () => /^x\d:/.test(fsLs(fsKey()) || '');   // put away before the end: the ⋯ menu brings them back
function fsBack() { fsLs(fsKey(), fsLs(fsKey()).slice(1)); S.rv = null; go(fsTab()); }

wAdd(`It is on your phone | యాప్ మీ ఫోన్‌లో వచ్చింది | ऐप आपके फ़ोन पर आ गया
Close this page. Open Regency Sales from your home screen, like WhatsApp. | ఈ పేజీ మూసేయండి. WhatsApp లాగే హోమ్ స్క్రీన్ నుంచి Regency Sales తెరవండి. | यह पेज बंद करें। WhatsApp की तरह होम स्क्रीन से Regency Sales खोलें।
Put the app on your phone | యాప్‌ను మీ ఫోన్‌లో పెట్టుకోండి | ऐप अपने फ़ोन पर रखें
Put the app on this phone | యాప్‌ను ఈ ఫోన్‌లో పెట్టండి | ऐप इस फ़ोन पर रखें
Then it opens with one tap, also without internet. | తర్వాత ఒక్క నొక్కుతో తెరుచుకుంటుంది, నెట్ లేకపోయినా. | फिर एक बार दबाते ही खुलेगा, बिना नेट के भी।
Put it on my phone | నా ఫోన్‌లో పెట్టు | मेरे फ़ोन पर रखें
Tap the Share button (a square with an arrow up). | Share బటన్ నొక్కండి (పైకి బాణం ఉన్న చదరం). | Share बटन दबाएँ (ऊपर तीर वाला चौकोर)।
Go down and tap Add to Home Screen, then Add. | కిందకి వెళ్లి Add to Home Screen, తర్వాత Add నొక్కండి. | नीचे जाकर Add to Home Screen, फिर Add दबाएँ।
Close this page. Open Regency Sales from your home screen and sign in there. | ఈ పేజీ మూసేయండి. హోమ్ స్క్రీన్ నుంచి Regency Sales తెరిచి అక్కడ సైన్ ఇన్ చేయండి. | यह पेज बंद करें। होम स्क्रीन से Regency Sales खोलें और वहीं साइन इन करें।
Tap the three dots or lines at the corner of the browser. | బ్రౌజర్ మూలలో ఉన్న మూడు చుక్కలు లేదా గీతలు నొక్కండి. | ब्राउज़र के कोने में तीन बिंदु या लकीरें दबाएँ।
Tap Add to Home screen or Install app. | Add to Home screen లేదా Install app నొక్కండి. | Add to Home screen या Install app दबाएँ।
Open Regency Sales from your home screen. | హోమ్ స్క్రీన్ నుంచి Regency Sales తెరవండి. | होम स्क्रीन से Regency Sales खोलें।
Go on here | ఇక్కడే కొనసాగండి | यहीं आगे बढ़ें
Later, sign in here | తర్వాత, ఇక్కడే సైన్ ఇన్ | बाद में, यहीं साइन इन
Your login ID and PIN are in the WhatsApp message from Regency. | మీ లాగిన్ ID, PIN Regency పంపిన WhatsApp మెసేజ్‌లో ఉన్నాయి. | आपका लॉगिन ID और PIN Regency के WhatsApp मैसेज में हैं।
Type your login ID. | మీ లాగిన్ ID టైప్ చేయండి. | अपना लॉगिन ID लिखें।
Type your PIN. | మీ PIN టైప్ చేయండి. | अपना PIN लिखें।
The office did not answer. Tap Sign in again. | ఆఫీస్ నుంచి జవాబు రాలేదు. సైన్ ఇన్ మళ్లీ నొక్కండి. | ऑफ़िस से जवाब नहीं आया। साइन इन फिर दबाएँ।
Login ID or PIN is wrong. | లాగిన్ ID లేదా PIN తప్పు. | लॉगिन ID या PIN गलत है।
Too many tries. Wait 15 minutes, or ask the owner to reset your PIN. | చాలాసార్లు తప్పు అయింది. 15 నిమిషాలు ఆగండి, లేదా అవినాష్‌ని కొత్త PIN అడగండి. | कई बार गलत हुआ। 15 मिनट रुकें, या अविनाश से नया PIN माँगें।
The sales app is for the salesmen, RS stores and the owner. | ఈ యాప్ సేల్స్‌మెన్, RS స్టోర్లు, ఓనర్ కోసం. | यह ऐप सेल्समैन, RS स्टोर और मालिक के लिए है।
Cannot sign in? | సైన్ ఇన్ కావడం లేదా? | साइन इन नहीं हो रहा?
First time: type the PIN from the WhatsApp message. It works once. | మొదటిసారి: WhatsApp మెసేజ్‌లోని PIN టైప్ చేయండి. అది ఒక్కసారే పనిచేస్తుంది. | पहली बार: WhatsApp मैसेज वाला PIN लिखें। वह एक ही बार चलता है।
You chose your own PIN already? Use that one. | మీ సొంత PIN ఇప్పటికే పెట్టుకున్నారా? అదే వాడండి. | अपना PIN पहले ही चुन लिया? वही लिखें।
PIN forgotten, or no message? Ask Avinash. He sends you a new PIN. | PIN మర్చిపోయారా, మెసేజ్ రాలేదా? అవినాష్‌ని అడగండి. కొత్త PIN పంపిస్తారు. | PIN भूल गए, या मैसेज नहीं आया? अविनाश से कहें। वे नया PIN भेजेंगे।
Choose your own PIN | మీ సొంత PIN పెట్టుకోండి | अपना PIN चुनें
{n1} digits. Only you know it. You sign in with it from now on. | {n1} అంకెలు. మీకు మాత్రమే తెలియాలి. ఇకపై దీనితోనే సైన్ ఇన్. | {n1} अंक। सिर्फ़ आपको पता हो। अब से इसी से साइन इन करें।
New PIN | కొత్త PIN | नया PIN
Same PIN again | అదే PIN మళ్లీ | वही PIN फिर से
Show the digits | అంకెలు చూపించు | अंक दिखाएँ
Hide the digits | అంకెలు దాచు | अंक छिपाएँ
Save my PIN | నా PIN సేవ్ చేయి | मेरा PIN सेव करें
Back to sign in | సైన్ ఇన్‌కు వెనక్కి | साइन इन पर वापस
The PIN needs {n1} digits. | PINలో {n1} అంకెలు ఉండాలి. | PIN में {n1} अंक चाहिए।
The new PIN must be {n1} digits. | కొత్త PINలో {n1} అంకెలు ఉండాలి. | नए PIN में {n1} अंक चाहिए।
The two PINs are not the same. | రెండు PINలు ఒకేలా లేవు. | दोनों PIN एक जैसे नहीं हैं।
Choose another PIN than the one in the message. | మెసేజ్‌లో ఉన్నది కాకుండా వేరే PIN పెట్టుకోండి. | मैसेज वाले से अलग PIN चुनें।
Choose a PIN that is harder to guess. | ఊహించడం కష్టమైన PIN పెట్టుకోండి. | ऐसा PIN चुनें जो आसानी से पता न चले।
Not saved. Tap Save again. | సేవ్ కాలేదు. సేవ్ మళ్లీ నొక్కండి. | सेव नहीं हुआ। सेव फिर दबाएँ।
No internet just now. Tap Save my PIN again. | ఇప్పుడు నెట్ లేదు. నా PIN సేవ్ చేయి మళ్లీ నొక్కండి. | अभी नेट नहीं है। मेरा PIN सेव करें फिर दबाएँ।
If you chose a PIN a moment ago, sign in with that one. | ఇప్పుడే PIN పెట్టుకుని ఉంటే, దానితోనే సైన్ ఇన్ చేయండి. | अभी-अभी PIN चुना था तो उसी से साइन इन करें।
Hello {x1} | నమస్తే {x1} | नमस्ते {x1}
Your app is getting ready | మీ యాప్ సిద్ధమవుతోంది | आपका ऐप तैयार हो रहा है
Bringing your data onto this phone. This takes about half a minute. | మీ వివరాలు ఈ ఫోన్‌కు వస్తున్నాయి. అర నిమిషం పడుతుంది. | आपका डेटा इस फ़ोन पर आ रहा है। करीब आधा मिनट लगेगा।
Trying again… | మళ్లీ ప్రయత్నిస్తోంది… | फिर कोशिश हो रही है…
Open one of your shops | మీ షాపుల్లో ఒకటి తెరవండి | अपनी एक दुकान खोलें
You see what it owes and when it last paid. | దాని బాకీ, చివరిగా ఎప్పుడు కట్టిందో కనిపిస్తుంది. | उसका बकाया और पिछला भुगतान दिखेगा।
See my shops | నా షాపులు చూపించు | मेरी दुकानें देखें
Write down a visit | ఒక విజిట్ రాయండి | एक विज़िट लिखें
One line after the shop. He promised to pay? Write that too, with the day. | షాపు తర్వాత ఒక్క లైన్. కడతానని చెప్పారా? ఏ రోజో కూడా రాయండి. | दुकान के बाद एक लाइन। पैसे देने का वादा किया? वह भी दिन के साथ लिखें।
I was at a shop | షాపుకు వెళ్లాను | मैं दुकान गया था
Only when a shop really orders. It goes to Rahul, also later when there is no signal. | షాపు నిజంగా ఆర్డర్ ఇచ్చినప్పుడే. రాహుల్‌కి వెళ్తుంది; సిగ్నల్ లేకపోతే తర్వాత వెళ్తుంది. | जब दुकान सच में ऑर्डर दे तभी। राहुल को जाता है, सिग्नल न हो तो बाद में।
Type the sale | సేల్ టైప్ చేయండి | सेल लिखें
Pieces of each kind, then the rupees. Every evening. | ఒక్కో రకం పీసులు, తర్వాత రూపాయలు. ప్రతి సాయంత్రం. | हर किस्म के पीस, फिर रुपये। हर शाम।
Count the shop | షాపు లెక్కించండి | दुकान की गिनती करें
How many pieces of each kind are in the shop now. | ఇప్పుడు షాపులో ఒక్కో రకం ఎన్ని పీసులు ఉన్నాయి. | अभी दुकान में हर किस्म के कितने पीस हैं।
Type the count | లెక్క టైప్ చేయండి | गिनती लिखें
Something is short? Type the pieces. Praveen checks it. | ఏదైనా తక్కువగా ఉందా? పీసులు టైప్ చేయండి. ప్రవీణ్ చూస్తారు. | कुछ कम है? पीस लिखें। प्रवीण देखेंगे।
Open one store | ఒక స్టోర్ తెరవండి | एक स्टोर खोलें
You see its sale, its stock and what it needs. | దాని సేల్, స్టాక్, ఏం కావాలో కనిపిస్తుంది. | उसकी सेल, स्टॉक और ज़रूरत दिखेगी।
See the stores | స్టోర్లు చూపించు | स्टोर देखें
See what the stores ask for | స్టోర్లు ఏం అడుగుతున్నాయో చూడండి | स्टोर क्या माँग रहे हैं, देखें
You check it, then it goes to Rahul. | మీరు చూశాక రాహుల్‌కి వెళ్తుంది. | आप देखते हैं, फिर राहुल को जाता है।
See the requests | అడిగినవి చూపించు | माँगें देखें
See the sale report | సేల్ రిపోర్ట్ చూడండి | सेल रिपोर्ट देखें
This month beside last month, store by store. | ఈ నెల, పోయిన నెల పక్కపక్కన, ఒక్కో స్టోర్. | यह महीना और पिछला महीना साथ-साथ, हर स्टोर।
Open the report | రిపోర్ట్ తెరవండి | रिपोर्ट खोलें
Show me how | ఎలాగో చూపించు | कैसे, दिखाएँ
Not now, next step | ఇప్పుడు కాదు, తర్వాతి అడుగు | अभी नहीं, अगला कदम
Show the whole app | మొత్తం యాప్ చూపించు | पूरा ऐप दिखाएँ
The first steps are in the menu, top right. | మొదటి అడుగులు పైన కుడివైపు మెనూలో ఉన్నాయి. | पहले कदम ऊपर दाईं ओर मेन्यू में हैं।
First steps | మొదటి అడుగులు | पहले कदम
That is all for today | ఈ రోజుకు ఇంతే | आज के लिए इतना ही
Tap Guide on top of any screen when you are not sure. | ఎక్కడైనా సందేహం వస్తే పైన గైడ్ నొక్కండి. | समझ न आए तो किसी भी स्क्रीन पर ऊपर गाइड दबाएँ।
Open my app | నా యాప్ తెరవండి | मेरा ऐप खोलें
Formal shirts | ఫార్మల్ షర్ట్స్ | फॉर्मल शर्ट
Casual shirts | క్యాజువల్ షర్ట్స్ | कैज़ुअल शर्ट
Formal trousers | ఫార్మల్ ప్యాంట్స్ | फॉर्मल पैंट
Casual trousers | క్యాజువల్ ప్యాంట్స్ | कैज़ुअल पैंट
Denims | డెనిమ్స్ | डेनिम
Jackets | జాకెట్స్ | जैकेट
Kurta | కుర్తా | कुर्ता
Count | లెక్క | गिनती
sent ✓ | వెళ్లింది ✓ | चला गया ✓
Today, {d1} | ఈ రోజు, {d1} | आज, {d1}
Last: {d1} | చివరిది: {d1} | पिछली: {d1}
No person yet | ఇంకా మనిషి లేరు | अभी कोई नहीं
Your store is not set yet. Ask Praveen. | మీ స్టోర్ ఇంకా పెట్టలేదు. ప్రవీణ్‌ని అడగండి. | आपका स्टोर अभी सेट नहीं है। प्रवीण से कहें।`);
