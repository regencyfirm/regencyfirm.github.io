/* The first day in the family app (31 Dec): for a person who has never used it, one thing at a time; the same pattern as sales-app/first.js.
   1 the link from the WhatsApp message (…/family/app/?u=login): language, then 'put it on your phone' (Android and iPhone differ)
   2 the one-time PIN once, then the person's own PIN (4 digits)
   3 the first steps, one card at a time in place of Home: find a paper, 'If something happens', the next dates
   Kept on the phone (localStorage): rg_fm_lang = language, rg_fm_in = somebody has signed in here, rg_fm_u = the login ID from the link (never a
   PIN; gone on sign-out). How far the first steps are sits with the family's list (IndexedDB 'fs'), so sign-out and 5 idle days delete it too. */
'use strict';
const fsLs = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* private mode: this visit only */ } return null; };
const fsApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;   // opened from the home screen
const fsIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const fsPhone = () => fsIos() || /Android/.test(navigator.userAgent);
let fsAsk = null, fsPutSeen = false;   // fsAsk = Android's own 'install' question, asked when the person taps the button
{ const q = new URLSearchParams(location.search), u = q.get('u') || ''; if (/^[a-z0-9._-]{2,30}$/i.test(u)) fsLs('rg_fm_u', u.toLowerCase());
  if (q.has('u')) { q.delete('u'); const s = q.toString(); try { history.replaceState(history.state, '', location.pathname + (s ? '?' + s : '')); } catch (e) { /* stays */ } } }   // the address does not keep whose phone it is
addEventListener('beforeinstallprompt', e => { e.preventDefault(); fsAsk = e; if (document.getElementById('fsput')) fsPut(); });
addEventListener('appinstalled', () => { fsAsk = null; if (document.getElementById('fsput')) fsPut(true); });

document.head.insertAdjacentHTML('beforeend', '<style>' + [
  '.fsb{padding-top:26px}.fsb h1{margin:0 0 8px;font-size:30px;line-height:1.2}.fsb p{font-size:16px;line-height:1.45}.fsb .btn{margin-top:12px}.fsl{font-size:20px;min-height:60px}.fsq{display:block;width:100%;min-height:48px;margin-top:10px;color:var(--navy);font-weight:600;font-size:15px;text-align:center}',
  '.fso{list-style:none;counter-reset:f;margin:14px 0 6px;padding:4px 14px;background:#fff;border-radius:16px}.fso li{counter-increment:f;position:relative;padding:14px 0 14px 42px;font-size:16px;line-height:1.4;border-top:1px solid var(--line)}.fso li:first-child{border-top:0}.fso li::before{content:counter(f);position:absolute;left:0;top:11px;width:30px;height:30px;border-radius:50%;background:#ecebf8;color:var(--navy);font-weight:700;display:grid;place-items:center}',
  '.fsc{background:#fff;border-radius:18px;padding:18px 16px 8px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.fsc h2{font-size:25px;line-height:1.25;margin:10px 0 6px}.fsc p{margin:0;font-size:16px;line-height:1.5}.fsc .btn{margin-top:18px;padding:16px 10px;font-size:17px}.fsd{display:flex;gap:6px;align-items:center;font-size:13px;color:var(--mut)}.fsd i{width:26px;height:6px;border-radius:3px;background:#dfe1ea}.fsd i.on{background:var(--navy)}.fsd i.ok{background:var(--grn)}.fsd span{margin-left:auto}',
  '.fsh{margin:16px 0 0;background:#fff;border-radius:16px;box-shadow:0 1px 2px rgba(18,18,18,.05)}.fsh summary{display:flex;align-items:center;min-height:54px;padding:0 14px;cursor:pointer;list-style:none}.fsh summary::-webkit-details-marker{display:none}.fsh h3{flex:1;font-size:17px}.fsh summary .ic{transform:rotate(-90deg);width:18px;color:var(--mut)}.fsh[open] summary .ic{transform:rotate(90deg)}.fsh div{padding:0 14px 12px}.fsh p{margin:10px 0;font-size:15px;line-height:1.45}',
  '.fsw{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-height:48px;margin:0 0 10px;border-radius:14px;background:#ecebf8;color:var(--navy);font-weight:700;font-size:15px}.fsw .ic{width:18px;height:18px}',
].join('') + '</style>');

/* ---------------------------------------------------------------- the link: language, then the home screen */
function fsNew() {   // true = one of these pages is on the screen; false = the sign-in page
  if (fsLs('rg_fm_in') || !(fsLs('rg_fm_u') || fsApp())) return false;   // the plain link, or a phone that was signed in before
  if (!fsLs('rg_fm_lang')) { fsLang(); return true; }
  if (fsPhone() && !fsApp() && !fsPutSeen) { fsPut(); return true; }
  return false;
}
const fsTop = () => '<div class="top"><img class="logo" src="icons/icon-192.png" alt=""><div class="t"><b class="lg">Regency Family</b></div></div>';
function fsLang() {
  app().innerHTML = fsTop() + '<div class="wrap fsb" data-raw><h1>Your language<br>మీ భాష<br>आपकी भाषा</h1>' + W_L.map(x => '<button type="button" class="btn ghost fsl" lang="' + x[0] + '" data-fl="' + x[0] + '">' + x[1] + '</button>').join('') + '</div>';
  document.querySelectorAll('[data-fl]').forEach(b => b.onclick = () => { wL = b.dataset.fl; W_C.clear(); fsLs('rg_fm_lang', wL); wOn(); signIn(); });
}
function fsPut(done) {   // 'put it on your phone': Android asks by itself after one tap; iPhone has no such button, so three steps
  const ios = fsIos(), ask = !!fsAsk && !done;
  app().innerHTML = fsTop() + '<div class="wrap fsb" id="fsput">' + (done ? '<h1>It is on your phone</h1><p class="mut">Close this page. Open Regency Family from your home screen, like WhatsApp.</p>' :
    '<h1>Put the app on your phone</h1><p class="mut">Then it opens with one tap, also without internet.</p>' + (ask ? '<button type="button" class="btn" id="fsin">Put it on my phone</button>' :
      '<ol class="fso">' + (ios ? ['Tap the Share button (a square with an arrow up).', 'Go down and tap Add to Home Screen, then Add.', 'Close this page. Open Regency Family from your home screen and sign in there.'] :
        ['Tap the three dots or lines at the corner of the browser.', 'Tap Add to Home screen or Install app.', 'Open Regency Family from your home screen.']).map(x => '<li>' + x + '</li>').join('') + '</ol>')) +
    '<button type="button" class="fsq" id="fsno">' + (done ? 'Go on here' : 'Later, sign in here') + '</button></div>';
  $('fsno').onclick = () => { fsPutSeen = true; signIn(); };
  if ($('fsin')) $('fsin').onclick = async () => { const p = fsAsk; fsAsk = null; try { p.prompt(); const r = await p.userChoice; if (r && r.outcome === 'accepted') return fsPut(true); } catch (e) { /* the phone did not ask: the steps come instead */ } if ($('fsput')) fsPut(); };
}

/* ---------------------------------------------------------------- the sign-in page: help when it does not work, then the person's own PIN */
const fsFold = (id, t, L, more) => '<details class="fsh" id="' + id + '"><summary><h3>' + t + '</h3>' + ico('back') + '</summary><div>' + L.map(x => '<p>' + x + '</p>').join('') + (more || '') + '</div></details>';
const fsHelp = () => fsFold('fsh', 'Cannot sign in?', ['First time: type the PIN from the WhatsApp message. It works once.', 'You chose your own PIN already? Use that one.', 'PIN forgotten, or no message? Ask Avinash. He sends you a new PIN.']) +
  (fsPhone() && !fsApp() ? '<button type="button" class="fsq" id="fsp">Put the app on this phone</button>' : '');
function fsHelpWire() { if ($('fsp')) $('fsp').onclick = () => fsPut(); }
function newPin(id, old, token, pl) {
  const box = (i, l, m) => '<label class="sm mut" for="' + i + '">' + l + '</label><input class="in" id="' + i + '" type="password" inputmode="numeric" maxlength="' + pl + '" autocomplete="new-password" style="margin:4px 0 ' + m + 'px">';
  app().innerHTML = fsTop() + '<div class="wrap fsb"><h1>Choose your own PIN</h1><p class="mut">' + pl + ' digits. Only you know it. You sign in with it from now on.</p><div style="margin-top:14px">' + box('np1', 'New PIN', 12) + box('np2', 'Same PIN again', 4) + '</div>' +
    '<button type="button" class="lnk sm" id="npeye">Show the digits</button><p class="warn sm" id="nperr" role="status"></p><button type="button" class="btn" id="npgo">Save my PIN</button><button type="button" class="fsq" id="npback">Back to sign in</button></div>';
  const a = $('np1'), b = $('np2'), g = $('npgo'), er = t => { if (!$('nperr')) return; $('nperr').textContent = t; g.disabled = false; g.textContent = 'Save my PIN'; };
  $('npback').onclick = () => signIn(); $('npeye').onclick = () => { const on = a.type === 'password'; a.type = b.type = on ? 'text' : 'password'; $('npeye').textContent = on ? 'Hide the digits' : 'Show the digits'; };
  a.oninput = () => { if (a.value.length === pl) b.focus(); }; b.onkeydown = e => { if (e.key === 'Enter') g.click(); }; a.focus();
  g.onclick = async () => {
    const p = a.value.trim(); if (!new RegExp('^\\d{' + pl + '}$').test(p)) return er('The PIN needs ' + pl + ' digits.'); if (p !== b.value.trim()) return er('The two PINs are not the same.'); if (p === old) return er('Choose another PIN than the one in the message.');
    g.disabled = true; g.textContent = 'Saving…'; $('nperr').textContent = '';
    try {
      const r = await post('api_setPin', [token, old, p]);   // 'The current PIN is wrong' = it was saved the first time and only the answer got lost
      if (!r || (r.error && !/current PIN/i.test(r.error))) return er((r && r.error) || 'Not saved. Tap Save again.');
      const s = await post('api_fmpSignIn', [id, p, 1]); if (!s || s.error || s.must) return signIn('If you chose a PIN a moment ago, sign in with that one.');
      await signedIn(s, true);
    } catch (e) { if (e.srv && /sign in|session/i.test(e.message)) return signIn('If you chose a PIN a moment ago, sign in with that one.'); er(e.srv ? e.message : 'No internet just now. Tap Save my PIN again.'); }
  };
}

/* ---------------------------------------------------------------- the first steps: one card at a time in place of Home. S.fs = 'card:done', 'x…' = put away, 'done' */
const FS = [{ done: 'paper', g: 'papers', t: 'Find one paper', d: 'Type a name, for example insurance. Then tap the paper: it opens in Google Drive.', b: 'Find a paper', go: () => { go('papers'); $('fq').focus(); } },
  { done: 'sos', g: 'sos', t: 'If something happens', d: 'Whom to call first, what to do, where each thing is. This page opens without internet too.', b: 'See the page', go: () => go('sos') },
  { done: 'dates', g: 'dates', t: 'See the next dates', d: 'Insurance, passports, taxes: what is due, and when. Red means the date is over.', b: 'See the dates', go: () => go('dates') }];
const fsCan = () => !!S.sess && S.sess.user.role === 'Family';
const fsJobs = () => FS.filter(j => j.done !== 'sos' || !S.X || S.X.sos);
function fsAt() { const m = /^(\d):(\d*)$/.exec(S.fs || ''); return m && fsCan() ? { n: +m[1], ok: m[2] } : null; }   // n = which card, ok = the steps really done
const fsOn = () => !!fsAt() && S.tab === 'home';
const fsNow = () => { const a = fsAt(); return (a && fsJobs()[a.n]) || { g: 'home' }; };
function fsKeep(v) { S.fs = v; keep('fs', v); }
function fsDone(k) {   // the step on the card was really done
  const a = fsAt(); if (!a || (fsJobs()[a.n] || {}).done !== k) return; fsKeep((a.n + 1) + ':' + a.ok + a.n);
  if (k === 'paper') setTimeout(() => { if (S.sess && S.tab === 'papers') { S.q = ''; go('home'); } }, 600);   // Drive has the paper by now: back here waits the next card
}
const fsRow = () => fsAt() && S.tab !== 'home' && S.tab !== 'add' ? '<button type="button" class="fsw" id="fsrow">' + ico('back') + '<span>Back to the first steps</span></button>' : '';
function fsPage() {
  const J = fsJobs(), a = fsAt(), j = J[a.n], here = !!S.D, nm = String(S.sess.user.name || '').split(' ')[0];
  const dots = '<div class="fsd">' + J.map((x, i) => '<i class="' + (a.ok.includes(i) ? 'ok' : i === a.n ? 'on' : '') + '"></i>').join('') + '<span>' + (j ? 'Step ' + (a.n + 1) + ' of ' + J.length : '') + '</span></div>';
  page('Hello ' + nm, '', '<div class="fsc" id="fsc">' + dots + (!here ? '<h2>Your app is getting ready</h2><p class="mut">' + (S.net ? 'Bringing the list of papers onto this phone. This takes about half a minute.' : 'No internet. The list comes the first time the phone is online.') + '</p><button type="button" class="btn ghost" id="fsre">Try again</button><div style="height:10px"></div></div>' :
    j ? '<h2>' + j.t + '</h2><p class="mut">' + j.d + '</p><button type="button" class="btn" id="fsgo">' + j.b + '</button><button type="button" class="fsq" id="fshow">Show me how</button></div>' +
        (a.n && J[a.n - 1].done === 'paper' && a.ok.includes(a.n - 1) ? fsFold('fsdr', 'The paper did not open?', ['Google Drive opens it only for your own Google account. In Drive, tap your picture at the top right and pick that account.', 'It still asks for access? Tell Avinash which paper it was. He opens it for you.'], '<button type="button" class="btn ghost" id="fsag">Try a paper again</button>') : '') +
        '<button type="button" class="fsq" id="fsnot">Not now, next step</button>' :
      '<h2>That is all</h2><p class="mut">The list, the dates and this help open without internet. Only a paper itself needs it.</p><p class="mut" style="margin-top:10px">Giving the phone away? Tap the three dots, then Sign out: nothing of the family stays on it.</p><button type="button" class="btn" id="fsend">Open my app</button><div style="height:10px"></div></div>') + (j && here ? '<button type="button" class="fsq" id="fsall">Show the whole app</button>' : ''), null, true);
  const n = document.querySelector('.nav'); if (n) n.remove();
  const on = (id, f) => { if ($(id)) $(id).onclick = f; }, next = v => { fsKeep(v); window.scrollTo(0, 0); draw(); };
  on('fsre', () => { $('fsre').textContent = 'Trying again…'; refresh(true); }); on('fsgo', () => j.go()); on('fshow', () => $('tgd').click());
  on('fsag', () => { next((a.n - 1) + ':' + a.ok.replace(String(a.n - 1), '')); FS[0].go(); }); on('fsnot', () => next((a.n + 1) + ':' + a.ok)); on('fsend', () => next('done'));
  on('fsall', () => { next('x' + a.n + ':' + a.ok); toast('The first steps are in the menu, top right.'); });
}
function fsBack() { fsKeep(/^x\d:/.test(S.fs) ? S.fs.slice(1) : fsAt() ? S.fs : '0:'); go('home'); }   // from the menu: on where they stopped, or from the start

wAdd(`Put the app on your phone | యాప్‌ను మీ ఫోన్‌లో పెట్టుకోండి | ऐप अपने फ़ोन पर रखें
Put the app on this phone | యాప్‌ను ఈ ఫోన్‌లో పెట్టండి | ऐप इस फ़ोन पर रखें
Then it opens with one tap, also without internet. | తర్వాత ఒక్క నొక్కుతో తెరుచుకుంటుంది, నెట్ లేకపోయినా. | फिर एक बार दबाते ही खुलेगा, बिना नेट के भी।
Put it on my phone | నా ఫోన్‌లో పెట్టు | मेरे फ़ोन पर रखें
Tap the Share button (a square with an arrow up). | Share బటన్ నొక్కండి (పైకి బాణం ఉన్న చదరం). | Share बटन दबाएँ (ऊपर तीर वाला चौकोर)।
Go down and tap Add to Home Screen, then Add. | కిందకి వెళ్లి Add to Home Screen, తర్వాత Add నొక్కండి. | नीचे जाकर Add to Home Screen, फिर Add दबाएँ।
Tap the three dots or lines at the corner of the browser. | బ్రౌజర్ మూలలో ఉన్న మూడు చుక్కలు లేదా గీతలు నొక్కండి. | ब्राउज़र के कोने में तीन बिंदु या लकीरें दबाएँ।
Tap Add to Home screen or Install app. | Add to Home screen లేదా Install app నొక్కండి. | Add to Home screen या Install app दबाएँ।
Go on here | ఇక్కడే కొనసాగండి | यहीं आगे बढ़ें
Later, sign in here | తర్వాత, ఇక్కడే సైన్ ఇన్ | बाद में, यहीं साइन इन
It is on your phone | యాప్ మీ ఫోన్‌లో వచ్చింది | ऐप आपके फ़ोन पर आ गया
Type your login ID. | మీ లాగిన్ ID టైప్ చేయండి. | अपना लॉगिन ID लिखें।
Type your PIN. | మీ PIN టైప్ చేయండి. | अपना PIN लिखें।
Login ID or PIN is wrong. | లాగిన్ ID లేదా PIN తప్పు. | लॉगिन ID या PIN गलत है।
Too many tries. Wait 15 minutes, or ask the owner to reset your PIN. | చాలాసార్లు తప్పు అయింది. 15 నిమిషాలు ఆగండి, లేదా అవినాష్‌ని కొత్త PIN అడగండి. | कई बार गलत हुआ। 15 मिनट रुकें, या अविनाश से नया PIN माँगें।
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
Trying again… | మళ్లీ ప్రయత్నిస్తోంది… | फिर कोशिश हो रही है…
Show me how | ఎలాగో చూపించు | कैसे, दिखाएँ
Not now, next step | ఇప్పుడు కాదు, తర్వాతి అడుగు | अभी नहीं, अगला कदम
Show the whole app | మొత్తం యాప్ చూపించు | पूरा ऐप दिखाएँ
The first steps are in the menu, top right. | మొదటి అడుగులు పైన కుడివైపు మెనూలో ఉన్నాయి. | पहले कदम ऊपर दाईं ओर मेन्यू में हैं।
First steps | మొదటి అడుగులు | पहले कदम
Tap Guide on top of any screen when you are not sure. | ఎక్కడైనా సందేహం వస్తే పైన గైడ్ నొక్కండి. | समझ न आए तो किसी भी स्क्रीन पर ऊपर गाइड दबाएँ।
Open my app | నా యాప్ తెరవండి | मेरा ऐप खोलें
Close this page. Open Regency Family from your home screen, like WhatsApp. | ఈ పేజీ మూసేయండి. WhatsApp లాగే హోమ్ స్క్రీన్ నుంచి Regency Family తెరవండి. | यह पेज बंद करें। WhatsApp की तरह होम स्क्रीन से Regency Family खोलें।
Close this page. Open Regency Family from your home screen and sign in there. | ఈ పేజీ మూసేయండి. హోమ్ స్క్రీన్ నుంచి Regency Family తెరిచి అక్కడ సైన్ ఇన్ చేయండి. | यह पेज बंद करें। होम स्क्रीन से Regency Family खोलें और वहीं साइन इन करें।
Open Regency Family from your home screen. | హోమ్ స్క్రీన్ నుంచి Regency Family తెరవండి. | होम स्क्रीन से Regency Family खोलें।
Saving… | సేవ్ అవుతోంది… | सेव हो रहा है…
Step {n1} of {n2} | {n2}లో {n1}వ అడుగు | {n2} में से कदम {n1}
Your login ID and PIN are in the WhatsApp message from Avinash. | మీ లాగిన్ ID, PIN అవినాష్ పంపిన WhatsApp మెసేజ్‌లో ఉన్నాయి. | आपका लॉगिन ID और PIN अविनाश के WhatsApp मैसेज में हैं।
With your login ID and your own PIN. | మీ లాగిన్ ID, మీ సొంత PINతో. | अपने लॉगिन ID और अपने PIN से।
The family app is for the family only. | ఈ యాప్ కుటుంబం కోసం మాత్రమే. | यह ऐप सिर्फ़ परिवार के लिए है।
Your app is getting ready | మీ యాప్ సిద్ధమవుతోంది | आपका ऐप तैयार हो रहा है
Bringing the list of papers onto this phone. This takes about half a minute. | పేపర్ల లిస్ట్ ఈ ఫోన్‌కు వస్తోంది. అర నిమిషం పడుతుంది. | काग़ज़ों की सूची इस फ़ोन पर आ रही है। करीब आधा मिनट लगेगा।
Find one paper | ఒక పేపర్ వెతకండి | एक काग़ज़ ढूँढें
Type a name, for example insurance. Then tap the paper: it opens in Google Drive. | ఒక పేరు టైప్ చేయండి, ఉదాహరణకు insurance. తర్వాత పేపర్ నొక్కండి: Google Driveలో తెరుచుకుంటుంది. | एक नाम लिखें, जैसे insurance। फिर काग़ज़ दबाएँ: वह Google Drive में खुलेगा।
Whom to call first, what to do, where each thing is. This page opens without internet too. | ముందు ఎవరికి ఫోన్ చేయాలి, ఏం చేయాలి, ఏది ఎక్కడ ఉంది. నెట్ లేకపోయినా ఈ పేజీ తెరుచుకుంటుంది. | पहले किसे फ़ोन करें, क्या करें, क्या कहाँ है। यह पेज बिना नेट के भी खुलता है।
See the page | పేజీ చూడండి | पेज देखें
See the next dates | రాబోయే తేదీలు చూడండి | आने वाली तारीखें देखें
Insurance, passports, taxes: what is due, and when. Red means the date is over. | ఇన్సూరెన్స్, పాస్‌పోర్ట్, పన్ను: ఏది ఎప్పుడు చేయాలో. ఎరుపు అంటే తేదీ దాటింది. | बीमा, पासपोर्ट, टैक्स: क्या कब करना है। लाल मतलब तारीख निकल गई।
See the dates | తేదీలు చూడండి | तारीखें देखें
The paper did not open? | పేపర్ తెరుచుకోలేదా? | काग़ज़ नहीं खुला?
Google Drive opens it only for your own Google account. In Drive, tap your picture at the top right and pick that account. | Google Drive మీ సొంత Google అకౌంట్‌కే తెరుస్తుంది. Driveలో పైన కుడివైపు మీ ఫోటో నొక్కి ఆ అకౌంట్ ఎంచుకోండి. | Google Drive इसे सिर्फ़ आपके अपने Google अकाउंट से खोलता है। Drive में ऊपर दाईं ओर अपनी फ़ोटो दबाएँ और वह अकाउंट चुनें।
It still asks for access? Tell Avinash which paper it was. He opens it for you. | ఇంకా access అడుగుతోందా? ఏ పేపరో అవినాష్‌కి చెప్పండి. ఆయన మీ కోసం తెరుస్తారు. | अब भी access माँग रहा है? अविनाश को बताएँ कौन सा काग़ज़ था। वे आपके लिए खोल देंगे।
Try a paper again | పేపర్ మళ్లీ ప్రయత్నించండి | काग़ज़ फिर से खोलें
Back to the first steps | మొదటి అడుగులకు వెనక్కి | पहले कदमों पर वापस
Find a paper, whom to call, the dates | పేపర్ వెతకడం, ఎవరికి ఫోన్, తేదీలు | काग़ज़ ढूँढना, किसे फ़ोन, तारीखें
That is all | అంతే | बस इतना ही
The list, the dates and this help open without internet. Only a paper itself needs it. | లిస్ట్, తేదీలు, ఈ సహాయం నెట్ లేకపోయినా తెరుచుకుంటాయి. పేపర్ తెరవడానికే నెట్ కావాలి. | सूची, तारीखें और यह मदद बिना नेट के खुलते हैं। सिर्फ़ काग़ज़ खोलने के लिए नेट चाहिए।
Giving the phone away? Tap the three dots, then Sign out: nothing of the family stays on it. | ఫోన్ ఎవరికైనా ఇస్తున్నారా? మూడు చుక్కలు నొక్కి సైన్ అవుట్ చేయండి: కుటుంబానికి చెందినది ఏదీ అందులో ఉండదు. | फ़ोन किसी को दे रहे हैं? तीन बिंदु दबाकर साइन आउट करें: परिवार का कुछ भी उसमें नहीं रहता।`);
