/* The app's fixed words in Telugu and Hindi (29 Dec). English stays in the code; this file finds a word on the screen and shows it in the
   language picked on the sign-in page or under ⋯ (kept on this phone). Names, figures, dates, notes and what is sent to a party stay as they are.
   How it works: every bit of text that appears is looked up here, also from files added later (rs.js, drop.js ...): nothing to wrap.
   A line of 'a · b · c' is looked up piece by piece. A word that is not in the list stays English, never blank.
   Add words: one line 'English | Telugu | Hindi' in the list below, or in a later file wAdd('...'). In a line {n1} = a figure, {d1} = a day
   (29 Dec), {x1} = anything (a name). Text that must never change: put it inside class="ndt" or data-raw. w('text') = the same look-up by hand.
   Loaded first. */
'use strict';
const W_L = [['en', 'English'], ['te', 'తెలుగు'], ['hi', 'हिन्दी']], W_D = new Map(), W_T = new Map(), W_C = new Map();
let wL = 'en'; try { wL = localStorage.getItem('rg_lang') || 'en'; } catch (e) { /* private mode: English */ }
if (!W_L.some(x => x[0] === wL)) wL = 'en';
const W_RE = { n: '([−-]?₹?\\d[\\d,.]*)', d: '(\\d{1,2} [A-Z][a-z]{2}(?: \\d{4}| \\d\\d:\\d\\d)?)', x: '((?:(?! · ).)+?)' };
let wQ = [];   // the lists wait here, unread, until Telugu or Hindi is on: English opens quicker
function wAdd(text) { wQ.push(text); W_C.clear(); }
function wRead() {
  const L = wQ; wQ = []; L.join('\n').split('\n').forEach(l => {
    const p = l.split(' | ').map(x => x.trim()); if (p.length !== 3 || !p[0]) return; const e = { te: p[1], hi: p[2] };
    if (!/\{[ndx]\d\}/.test(p[0])) return W_D.set(p[0], e);
    const names = [], re = p[0].split(/(\{[ndx]\d\})/).map(s => { const m = /^\{([ndx])\d\}$/.exec(s); if (m) { names.push(s); return W_RE[m[1]]; } return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
    const key = (p[0].replace(/\{[ndx]\d\}/g, ' ').match(/[A-Za-z]+/g) || ['']).sort((a, b) => b.length - a.length)[0];   // only the lines that hold this word are tried
    if (!W_T.has(key)) W_T.set(key, []); W_T.get(key).push({ re: new RegExp('^' + re + '$'), names: names, e: e, x: names.filter(n => n[1] === 'x').length }); W_T.get(key).sort((a, b) => a.x - b.x);
  });
}
function wOne(s) {   // one piece, or null when the list does not have it
  if (wQ.length) wRead();
  const h = W_D.get(s); if (h) return h[wL] || null;
  for (const k of new Set(s.match(/[A-Za-z]+/g) || [])) for (const t of W_T.get(k) || []) { const m = t.re.exec(s); if (m && t.e[wL]) return t.e[wL].replace(/\{[ndx]\d\}/g, g => m[t.names.indexOf(g) + 1]); }
  return null;
}
const wMiss = new Set();   // for the test: what was shown in English
function w(s) {
  if (wL === 'en' || !/[A-Za-z]/.test(s)) return s; const c = W_C.get(s); if (c != null) return c;
  const m = /^([\s·]*)([\s\S]*?)([\s·]*)$/.exec(s), one = p => { const t = p.trim(), r = t && /[A-Za-z]/.test(t) ? wOne(t) : t; if (r == null) wMiss.add(t); return r == null ? p : p.replace(t, () => r); };
  const o = m[1] + (wOne(m[2]) || m[2].split(' · ').map(one).join(' · ')) + m[3]; if (W_C.size > 4000) W_C.clear(); W_C.set(s, o); W_C.set(o, o); return o;
}
const W_NO = '.ndt,[data-raw],textarea,script,style';
function wNode(n) {
  if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest(W_NO)) return; const t = w(n.data); if (t !== n.data) n.data = t; return; }
  if (n.nodeType !== 1 || n.closest('.ndt,[data-raw]')) return;
  const at = e => ['placeholder', 'aria-label', 'title'].forEach(a => { const v = e.getAttribute(a); if (v) { const t = w(v); if (t !== v) e.setAttribute(a, t); } });
  at(n); n.querySelectorAll('[placeholder],[aria-label],[title]').forEach(e => { if (!e.closest('.ndt,[data-raw]')) at(e); });
  const k = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; while ((t = k.nextNode())) wNode(t);
}
const wEye = new MutationObserver(L => { L.forEach(m => { if (m.type === 'childList') m.addedNodes.forEach(wNode); else wNode(m.target); }); wEye.takeRecords(); });   // before the screen is painted, so no English flash
function wOn() { document.documentElement.lang = wL; wEye.disconnect(); if (wL !== 'en') { wNode(document.body); wEye.observe(document.body, { childList: true, subtree: true, characterData: true }); } }
const wBar = () => '<div class="seg wbr" role="group" aria-label="Language">' + W_L.map(x => '<button type="button" class="sgb" lang="' + x[0] + '" data-wl="' + x[0] + '" data-raw aria-pressed="' + (x[0] === wL) + '">' + x[1] + '</button>').join('') + '</div>';
function wWire(root, redo) {   // redo = draw the screen again (from its English)
  root.querySelectorAll('[data-wl]').forEach(b => b.onclick = () => { if (b.dataset.wl === wL) return; wL = b.dataset.wl; W_C.clear(); try { localStorage.setItem('rg_lang', wL); localStorage.setItem('rg_gl', wL); } catch (e) { /* this visit only */ } wEye.disconnect(); redo(); wOn(); });   // the guides open in it too
}
document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>.wbr{margin:0 0 14px}.wbr .sgb{min-height:44px;font-size:15px}textarea.in{font-family:inherit}' +
  'html:lang(te) body,html:lang(hi) body{line-height:1.45}html:lang(te) :is(h1,h2,h3,.top .t b,.cgt,.sgq),html:lang(hi) :is(h1,h2,h3,.top .t b,.cgt,.sgq){font-family:Newsreader,"Noto Sans Telugu","Noto Sans Devanagari","Nirmala UI",sans-serif;line-height:1.4;letter-spacing:0}' +   // room for the signs above and below the letters
  'html:lang(te) .top .t b,html:lang(hi) .top .t b{padding-top:5px;margin-top:-5px}' +
  'html:lang(te) :is(.sgb,.ab,.vpn,.row .m b,.cfv,.nav button),html:lang(hi) :is(.sgb,.ab,.vpn,.row .m b,.cfv,.nav button){line-height:1.4}html:lang(te) :is(.btn,.acts .btn,.big2 .btn),html:lang(hi) :is(.btn,.acts .btn,.big2 .btn){line-height:1.3;overflow-wrap:anywhere}</style>');

wAdd(`
Today | ఈరోజు | आज
Parties | పార్టీలు | पार्टियाँ
Order | ఆర్డర్ | ऑर्डर
Stock | స్టాక్ | स्टॉक
RS stores | RS స్టోర్లు | RS स्टोर
Catalogue | క్యాటలాగ్ | कैटलॉग
More | మరిన్ని | और
Back | వెనక్కి | वापस
Close | మూసేయండి | बंद करें
Cancel | వద్దు | रहने दें
Save | సేవ్ చేయండి | सेव करें
Send | పంపండి | भेजें
Yes | అవును | हाँ
No | కాదు | नहीं
OK | సరే | ठीक है
Set | పెట్టండి | लगाएँ
Add | కలపండి | जोड़ें
Open | తెరవండి | खोलें
Remove | తీసేయండి | हटाएँ
Keep | ఉంచండి | रखें
Drop | వదిలేయండి | छोड़ दें
Clear | ఖాళీ చేయండి | साफ़ करें
Share | షేర్ | शेयर
Change | మార్చండి | बदलें
Refresh | రిఫ్రెష్ | रिफ़्रेश
Refreshing… | తెస్తోంది… | ला रहे हैं…
Saving… | సేవ్ అవుతోంది… | सेव हो रहा है…
Offline | నెట్ లేదు | नेट नहीं
Guide | గైడ్ | गाइड
{n1} waiting | {n1} పంపాలి | {n1} बाकी
The guide opens when the signal is back. | సిగ్నల్ వచ్చాక గైడ్ తెరుచుకుంటుంది. | सिग्नल आने पर गाइड खुलेगी।
Collected + {x1} not yet in Pratham | వసూలు + {x1} ఇంకా Prathamలో లేదు | वसूली + {x1} अभी Pratham में नहीं
Collection target suggested by the app | వసూలు టార్గెట్ యాప్ సూచించింది | वसूली का लक्ष्य ऐप का सुझाव है
offline | నెట్ లేదు | नेट नहीं
none | లేవు | कोई नहीं
All | అన్నీ | सभी
Language | భాష | भाषा
All sent ✓ | అన్నీ పంపాం ✓ | सब भेज दिया ✓
All sent | అన్నీ పంపాం | सब भेज दिया
{n1} waiting to send | {n1} పంపాలి | {n1} भेजना बाकी
Data as of {d1} | {d1} వరకు సమాచారం | {d1} तक की जानकारी
Data as of {x1} | {x1} వరకు సమాచారం | {x1} तक की जानकारी
dues as on {d1} | బాకీలు {d1} వరకు | बकाया {d1} तक
No data on this phone yet | ఈ ఫోన్‌లో ఇంకా సమాచారం లేదు | इस फ़ोन में अभी जानकारी नहीं
Bringing your data onto this phone… | మీ సమాచారం ఫోన్‌లోకి వస్తోంది… | आपकी जानकारी फ़ोन में आ रही है…
No internet. Your data comes the first time the phone is online. | నెట్ లేదు. నెట్ రాగానే మీ సమాచారం వస్తుంది. | नेट नहीं है। नेट आते ही आपकी जानकारी आएगी।
Comes when the phone is online. | నెట్ రాగానే వస్తుంది. | नेट आने पर आएगा।
Opening… | తెరుస్తోంది… | खुल रहा है…

Sign in | సైన్ ఇన్ | साइन इन
Signing in… | సైన్ ఇన్ అవుతోంది… | साइन इन हो रहा है…
Your parties, orders and stock | మీ పార్టీలు, ఆర్డర్లు, స్టాక్ | आपकी पार्टियाँ, ऑर्डर और स्टॉक
Same login ID and PIN as the Regency app. The phone stays signed in for 5 days. | Regency యాప్ ID, PIN ఇక్కడ కూడా అవే. ఫోన్ 5 రోజులు సైన్ ఇన్‌లో ఉంటుంది. | Regency ऐप वाला ID और PIN। फ़ोन 5 दिन साइन इन रहता है।
Login ID | లాగిన్ ID | लॉगिन ID
Please sign in again. | మళ్లీ సైన్ ఇన్ చేయండి. | फिर से साइन इन करें।
No internet. Sign in needs the internet once. | నెట్ లేదు. సైన్ ఇన్‌కు ఒకసారి నెట్ కావాలి. | नेट नहीं है। साइन इन के लिए एक बार नेट चाहिए।
Sign-in failed. | సైన్ ఇన్ కాలేదు. | साइन इन नहीं हुआ।
Sign out | సైన్ అవుట్ | साइन आउट
Stay | ఉండండి | रुकें
Still waiting to send | ఇంకా పంపాల్సినవి ఉన్నాయి | अभी भेजना बाकी है
{n1} item(s) have not gone yet. Sign out anyway? They stay on this phone and go after the next sign-in. | {n1} ఇంకా వెళ్లలేదు. అయినా సైన్ అవుట్ చేయాలా? అవి ఫోన్‌లోనే ఉండి, మళ్లీ సైన్ ఇన్ చేశాక వెళ్తాయి. | {n1} अभी नहीं गए। फिर भी साइन आउट करें? ये फ़ोन में रहेंगे और अगले साइन इन के बाद जाएँगे।
How to use the app (guides) | యాప్ ఎలా వాడాలి (గైడ్‌లు) | ऐप कैसे चलाएँ (गाइड)
How to use the app | యాప్ ఎలా వాడాలి | ऐप कैसे चलाएँ
Show zone | జోన్ చూపండి | ज़ोन दिखाएँ
Zone | జోన్ | ज़ोन
Zone {n1} | జోన్ {n1} | ज़ोन {n1}
zone {n1} | జోన్ {n1} | ज़ोन {n1}
app {x1} | యాప్ {x1} | ऐप {x1}
Waiting to send | పంపాల్సినవి | भेजना बाकी
Goes when the signal is back | సిగ్నల్ రాగానే వెళ్తుంది | सिग्नल आते ही जाएगा
Remove it? | తీసేయాలా? | हटा दें?
It was refused by the server and will not be sent. | ఆఫీస్ యాప్ దీన్ని తీసుకోలేదు, ఇది వెళ్లదు. | ऑफ़िस ऐप ने इसे नहीं लिया, यह नहीं जाएगा।
Guides need the internet. | గైడ్‌లకు నెట్ కావాలి. | गाइड के लिए नेट चाहिए।
No guides for you yet. | మీకు ఇంకా గైడ్‌లు లేవు. | आपके लिए अभी कोई गाइड नहीं।
{n1} min | {n1} నిమి. | {n1} मिनट
{n1} of {n2} steps | {n2}లో {n1} స్టెప్‌లు | {n2} में से {n1} स्टेप
done ✓ | అయింది ✓ | हो गया ✓
Step {n1} of {n2} | {n2}లో {n1}వ స్టెప్ | {n2} में से स्टेप {n1}
Next | తర్వాత | आगे
Questions | ప్రశ్నలు | सवाल
Question {n1} of {n2} | {n2}లో {n1}వ ప్రశ్న | {n2} में से सवाल {n1}
{n1} of {n2} right ✓ Well done. | {n2}లో {n1} సరైనవి ✓ బాగా చేశారు. | {n2} में से {n1} सही ✓ बहुत अच्छे।
{n1} of {n2} right. Read the steps once more and try again. | {n2}లో {n1} సరైనవి. స్టెప్‌లు మళ్లీ చదివి ప్రయత్నించండి. | {n2} में से {n1} सही। स्टेप फिर पढ़ें और कोशिश करें।
Right ✓ | సరైనది ✓ | सही ✓
Not quite | కాదు | सही नहीं

Sale | సేల్ | सेल
Collected | వసూలు | वसूली
of {n1} pcs | / {n1} పీసులు | / {n1} पीस
of {n1} | / {n1} | / {n1}
{n1} pcs | {n1} పీసులు | {n1} पीस
pcs | పీసులు | पीस
pcs this month | పీసులు ఈ నెల | पीस इस महीने
this month | ఈ నెల | इस महीने
Ordered this month {n1} pcs | ఈ నెల ఆర్డర్లు {n1} పీసులు | इस महीने के ऑर्डर {n1} पीस
Target suggested by the app | టార్గెట్ యాప్ సూచించింది | टारगेट ऐप ने सुझाया
+ {n1} not yet in Pratham | + {n1} ఇంకా Pratham లో లేదు | + {n1} अभी Pratham में नहीं
New order | కొత్త ఆర్డర్ | नया ऑर्डर
Visit | విజిట్ | विज़िट
Visits today | ఈరోజు విజిట్లు | आज की विज़िट
Visits to make | చేయాల్సిన విజిట్లు | करनी हैं विज़िट
Due this week | ఈ వారం బాకీ | इस हफ़्ते बकाया
Promised today | ఈరోజు ఇస్తామన్నవి | आज के वादे
Promised | ఇస్తామన్నవి | वादे
{n1} broken | {n1} తప్పాయి | {n1} टूटे
Promised for today | ఈరోజు ఇస్తామన్నారు | आज देने का वादा
promised | ఇస్తామన్నారు | वादा
None today. | ఈరోజు ఏమీ లేవు. | आज कोई नहीं।
Broken this week | ఈ వారం మాట తప్పినవి | इस हफ़्ते टूटे वादे
Parties with dues, no visit in 30 days | బాకీ ఉంది, 30 రోజులుగా విజిట్ లేదు | बकाया है, 30 दिन से विज़िट नहीं
last visit {d1} | చివరి విజిట్ {d1} | पिछली विज़िट {d1}
no visit yet | ఇంకా విజిట్ లేదు | अभी विज़िट नहीं
All parties with dues were visited this month. | బాకీ ఉన్న పార్టీలన్నింటినీ ఈ నెల కలిశారు. | बकाया वाली सब पार्टियों से इस महीने मिल लिए।
{n1} visit note(s) on this phone waiting to send. | {n1} విజిట్ నోట్‌లు ఈ ఫోన్‌లో ఉన్నాయి, పంపాలి. | {n1} विज़िट नोट इस फ़ोन में हैं, भेजने बाकी।
Bills over 90 days | 90 రోజులు దాటిన బిల్లులు | 90 दिन से पुराने बिल
{n1} party | {n1} పార్టీ | {n1} पार्टी
{n1} parties | {n1} పార్టీలు | {n1} पार्टियाँ
All {n1} in Parties › | మొత్తం {n1} పార్టీల్లో › | सभी {n1} पार्टियों में ›
My orders | నా ఆర్డర్లు | मेरे ऑर्डर
No orders yet. | ఇంకా ఆర్డర్లు లేవు. | अभी कोई ऑर्डर नहीं।
Collected, not yet in Pratham | వసూలైంది, Pratham లో ఇంకా లేదు | वसूल हुआ, Pratham में अभी नहीं
{n1} days | {n1} రోజులు | {n1} दिन
{n1} day | {n1} రోజు | {n1} दिन
bills falling due {d1} to {d2} | {d1} నుంచి {d2} వరకు కట్టాల్సిన బిల్లులు | {d1} से {d2} तक देय बिल
{n1} bill due {d1} | {n1} బిల్లు, గడువు {d1} | {n1} बिल, देय {d1}
{n1} bills due {d1} | {n1} బిల్లులు, గడువు {d1} | {n1} बिल, देय {d1}
Statement | స్టేట్‌మెంట్ | स्टेटमेंट
No bills fall due this week ({x1}). | ఈ వారం కట్టాల్సిన బిల్లులు లేవు ({x1}). | इस हफ़्ते कोई बिल देय नहीं ({x1})।
Statements need the internet. | స్టేట్‌మెంట్‌కు నెట్ కావాలి. | स्टेटमेंट के लिए नेट चाहिए।
Open the app again to get statements. | స్టేట్‌మెంట్ కోసం యాప్ మళ్లీ తెరవండి. | स्टेटमेंट के लिए ऐप फिर से खोलें।
Waiting | పంపాలి | भेजना बाकी
Refused | తీసుకోలేదు | नहीं लिया
On hold | ఆపారు | रोका हुआ
Accepted | ఒప్పుకున్నారు | मंज़ूर
Billed | బిల్లు అయింది | बिल हो गया
Sent | పంపాం | भेज दिया

{n1} of {n2} done | {n2}లో {n1} అయ్యాయి | {n2} में से {n1} हो गए
plan by {x1} | ప్లాన్: {x1} | प्लान: {x1}
suggested by the app | యాప్ సూచన | ऐप का सुझाव
Visited | కలిశాను | मिल लिया
✓ Visited | ✓ కలిశాను | ✓ मिल लिया
Show all {n1} | అన్నీ {n1} చూపండి | सभी {n1} दिखाएँ
Show less | తక్కువ చూపండి | कम दिखाएँ
Show all | అన్నీ చూపండి | सब दिखाएँ
+ Ask to add a party | + పార్టీ కలపమని అడగండి | + पार्टी जोड़ने को कहें
Ask to add: which shop? | ఏ షాప్ కలపాలి? | कौन सी दुकान जोड़नी है?
Asked Niraj to add it | కలపమని Niraj ని అడిగారు | Niraj से जोड़ने को कहा है
Niraj: not today | Niraj: ఈరోజు వద్దు | Niraj: आज नहीं
Sent to Niraj | Niraj కి పంపాం | Niraj को भेज दिया
Goes to Niraj when the signal is back | సిగ్నల్ రాగానే Niraj కి వెళ్తుంది | सिग्नल आते ही Niraj को जाएगा
That day is over: not added | ఆ రోజు అయిపోయింది: కలపలేదు | वह दिन बीत गया: नहीं जोड़ा
broke promise {d1} | {d1} మాట తప్పారు | {d1} का वादा टूटा
{x1} due, {n1} days | {x1} బాకీ, {n1} రోజులు | {x1} बकाया, {n1} दिन
Rs {x1} due | Rs {x1} బాకీ | Rs {x1} बकाया
no order {n1} days | {n1} రోజులుగా ఆర్డర్ లేదు | {n1} दिन से ऑर्डर नहीं
{x1} to the next slab | తర్వాతి స్లాబ్‌కు {x1} | अगले स्लैब तक {x1}
{x1} from the shop | షాప్ నుంచి {x1} | दुकान से {x1}
{n1} more visit today in zone {n2} › | జోన్ {n2}లో ఈరోజు ఇంకా {n1} విజిట్ › | ज़ोन {n2} में आज {n1} विज़िट और ›
{n1} more visits today in zone {n2} › | జోన్ {n2}లో ఈరోజు ఇంకా {n1} విజిట్లు › | ज़ोन {n2} में आज {n1} विज़िट और ›
Today's visit plan comes when the phone is online. | నెట్ రాగానే ఈరోజు విజిట్ ప్లాన్ వస్తుంది. | नेट आने पर आज का विज़िट प्लान आएगा।
The place is not saved on this phone: turn it on | ఈ ఫోన్‌లో లొకేషన్ సేవ్ కావడం లేదు: ఆన్ చేయండి | इस फ़ोन में जगह सेव नहीं होती: चालू करें
Visit saved with the place | లొకేషన్‌తో విజిట్ సేవ్ అయింది | जगह के साथ विज़िट सेव हुई
Visit saved (no place) | విజిట్ సేవ్ అయింది (లొకేషన్ లేదు) | विज़िट सेव हुई (जगह नहीं)
sending | పంపుతోంది | भेज रहे हैं
Visit saved on this phone | విజిట్ ఫోన్‌లో సేవ్ అయింది | विज़िट फ़ोन में सेव हुई
Shop's place saved for next time | షాప్ లొకేషన్ సేవ్ అయింది | दुकान की जगह सेव हो गई
Visit sent ✓ | విజిట్ వెళ్లింది ✓ | विज़िट भेज दी ✓
Visit: which shop? | విజిట్: ఏ షాప్? | विज़िट: कौन सी दुकान?
Find a party or town | పార్టీ లేదా ఊరు వెతకండి | पार्टी या शहर खोजें
in today's plan | ఈరోజు ప్లాన్‌లో | आज के प्लान में
No party matches. | ఆ పేరుతో పార్టీ లేదు. | ऐसी पार्टी नहीं मिली।

My parties | నా పార్టీలు | मेरी पार्टियाँ
{n1} due | {n1} బాకీ | {n1} बकाया
Find a party, code or town | పార్టీ, కోడ్ లేదా ఊరు | पार्टी, कोड या शहर
Find a party | పార్టీ వెతకండి | पार्टी खोजें
Due | బాకీ | बकाया
Over 90 days | 90 రోజులు దాటినవి | 90 दिन से ऊपर
No visit 30 days | 30 రోజులుగా విజిట్ లేదు | 30 दिन से विज़िट नहीं
{n1} shown | {n1} కనిపిస్తున్నాయి | {n1} दिख रही हैं
paid {d1} | కట్టారు {d1} | भुगतान {d1}
kept {n1}% | మాట నిలిపారు {n1}% | वादा निभाया {n1}%
Show {n1} more | ఇంకా {n1} చూపండి | {n1} और दिखाएँ
due | బాకీ | बकाया
nothing due | బాకీ లేదు | कुछ बकाया नहीं
oldest bill {n1} days | పాత బిల్లు {n1} రోజులు | सबसे पुराना बिल {n1} दिन
{n1} on account | {n1} ఖాతాలో జమ | {n1} खाते में जमा
Last paid | చివరి పేమెంట్ | पिछला भुगतान
no receipt yet | ఇంకా రసీదు లేదు | अभी रसीद नहीं
Promises kept | మాట నిలిపారు | वादे निभाए
next {n1} on {d1} | తర్వాత {n1}, {d1} | अगला {n1}, {d1}
Pays in | కట్టే సమయం | कितने दिन में
on average | సగటున | औसतन
{n1}% in bill | బిల్లులో {n1}% | बिल में {n1}%
{n1} collected, not yet in Pratham | {n1} వసూలైంది, Pratham లో ఇంకా లేదు | {n1} वसूल हुए, Pratham में अभी नहीं
on this phone | ఈ ఫోన్‌లో | इस फ़ोन में
Take order | ఆర్డర్ తీసుకోండి | ऑर्डर लें
Record visit | విజిట్ రాయండి | विज़िट लिखें
{n1} more this year = {n2}% turnover discount | ఈ ఏడాది ఇంకా {n1} = {n2}% టర్నోవర్ డిస్కౌంట్ | इस साल {n1} और = {n2}% टर्नओवर डिस्काउंट
group {x1} | గ్రూప్ {x1} | ग्रुप {x1}
Collect payment | పేమెంట్ తీసుకోండి | पेमेंट लें
Send statement | స్టేట్‌మెంట్ పంపండి | स्टेटमेंट भेजें
Send nudge | స్లాబ్ మెసేజ్ పంపండి | स्लैब मैसेज भेजें
Share designs | డిజైన్లు పంపండి | डिज़ाइन भेजें
Ask for a return | రిటర్న్ అడగండి | रिटर्न माँगें
Note / promise | నోట్ / మాట | नोट / वादा
Returns asked | అడిగిన రిటర్న్‌లు | माँगे गए रिटर्न
Last visit {d1} | చివరి విజిట్ {d1} | पिछली विज़िट {d1}
Unpaid bills | కట్టని బిల్లులు | बकाया बिल
Bill | బిల్లు | बिल
Date | తేదీ | तारीख
Balance | బాకీ | बाकी
Days | రోజులు | दिन
Nothing unpaid. | కట్టాల్సినవి లేవు. | कुछ बाकी नहीं।
Sale this year | ఈ ఏడాది సేల్ | इस साल की सेल
v last year | పోయిన ఏడాదితో | पिछले साल से
Bringing the full party sheet… | పార్టీ పూర్తి వివరాలు వస్తున్నాయి… | पार्टी की पूरी जानकारी आ रही है…
Full party sheet when online. | నెట్ ఉన్నప్పుడు పూర్తి వివరాలు. | नेट आने पर पूरी जानकारी।

Check the message, then send. | మెసేజ్ చూసి, పంపండి. | मैसेज देखें, फिर भेजें।
{x1}: {n1} more = {n2}% slab. Check the message, then send. | {x1}: ఇంకా {n1} = {n2}% స్లాబ్. మెసేజ్ చూసి, పంపండి. | {x1}: {n1} और = {n2}% स्लैब। मैसेज देखें, फिर भेजें।
Send on WhatsApp | WhatsApp లో పంపండి | WhatsApp पर भेजें
Not sent | పంపలేదు | नहीं भेजा
Noted in follow-up: nudge sent | మెసేజ్ పంపినట్టు రాశాం | मैसेज भेजना लिख लिया
Visit · {x1} | విజిట్ · {x1} | विज़िट · {x1}
What happened at the shop. A photo is optional. | షాప్‌లో ఏం జరిగిందో రాయండి. ఫోటో కావాలంటే పెట్టండి. | दुकान पर क्या हुआ लिखें। फ़ोटो ज़रूरी नहीं।
e.g. Met the owner, will pay Friday, wants more Legend | ఉదా: ఓనర్‌ని కలిశాను, శుక్రవారం కడతారు, Legend ఇంకా కావాలి | जैसे: मालिक से मिला, शुक्रवार को पैसे देंगे, Legend और चाहिए
Add a photo | ఫోటో పెట్టండి | फ़ोटो जोड़ें
Save visit | విజిట్ సేవ్ | विज़िट सेव करें
Reading the photo… | ఫోటో చదువుతోంది… | फ़ोटो पढ़ रहे हैं…
Photo added ✓ | ఫోటో పెట్టారు ✓ | फ़ोटो जुड़ गई ✓
Could not read the photo. | ఫోటో చదవలేకపోయాం. | फ़ोटो नहीं पढ़ सके।
Write a note or add a photo. | నోట్ రాయండి లేదా ఫోటో పెట్టండి. | नोट लिखें या फ़ोटो जोड़ें।
Payment | పేమెంట్ | पेमेंट
A note, or a promise when you give a date. Goes to the same follow-up list as Payments. | నోట్ రాయండి; తేదీ ఇస్తే అది మాట అవుతుంది. | नोट लिखें; तारीख देंगे तो वादा माना जाएगा।
What the party said | పార్టీ ఏమన్నారు | पार्टी ने क्या कहा
Note a promise | మాట రాయండి | वादा लिखें
Promise · {x1} | మాట · {x1} | वादा · {x1}
The day and the amount the shop promised. Alisha sees it at once. | షాపు ఇస్తామన్న రోజు, మొత్తం. Alisha కి వెంటనే కనిపిస్తుంది. | दुकान ने जो दिन और रकम बताई। Alisha को तुरंत दिखता है।
For which bills? None ticked = the whole account. | ఏ బిల్లులకు? ఏదీ నొక్కకపోతే మొత్తం ఖాతా. | किन बिलों के लिए? कोई न चुनें = पूरा खाता।
Note (optional) | నోట్ (కావాలంటే) | नोट (चाहें तो)
Already promised: {n1} on {d1} | ముందే మాట ఇచ్చారు: {d1}కి {n1} | पहले से वादा: {d1} को {n1}
noted by you | మీరు రాశారు | आपने लिखा
noted by {x1}. A new one counts instead. | {x1} రాశారు. కొత్తది రాస్తే అదే లెక్క. | {x1} ने लिखा। नया लिखें तो वही गिना जाएगा।
Give the promised date. | ఇస్తామన్న తేదీ ఇవ్వండి. | वादे की तारीख दें।
Give the amount promised. | ఇస్తామన్న మొత్తం ఇవ్వండి. | वादे की रकम दें।
Promised date | ఇస్తామన్న తేదీ | वादे की तारीख
Amount ₹ | మొత్తం ₹ | रकम ₹
Write the note, or give a promised date. | నోట్ రాయండి లేదా తేదీ ఇవ్వండి. | नोट लिखें या तारीख दें।
Saved on this phone | ఫోన్‌లో సేవ్ అయింది | फ़ोन में सेव हुआ
Cash | క్యాష్ | कैश
Cheque | చెక్కు | चेक
Cheque no. | చెక్కు నం. | चेक नं.
Bank | బ్యాంకు | बैंक
Cheque date | చెక్కు తేదీ | चेक की तारीख
Photo of the receipt | రసీదు ఫోటో | रसीद की फ़ोटो
Photo of the cheque | చెక్కు ఫోటో | चेक की फ़ोटो
Photo of the UPI screen | UPI స్క్రీన్ ఫోటో | UPI स्क्रीन की फ़ोटो
The photo is needed. | ఫోటో తప్పనిసరి. | फ़ोटो ज़रूरी है।
Shows on the party as collected until Pratham has the receipt. | Pratham లో రసీదు వచ్చే వరకు పార్టీ దగ్గర 'వసూలు'గా కనిపిస్తుంది. | Pratham में रसीद आने तक पार्टी पर 'वसूल' दिखेगा।
Give the amount. | మొత్తం రాయండి. | रकम लिखें।
Take the photo first. | ముందు ఫోటో తీయండి. | पहले फ़ोटो लें।
Give the cheque no., bank and date. | చెక్కు నం., బ్యాంకు, తేదీ రాయండి. | चेक नं., बैंक और तारीख लिखें।
Cheque saved on this phone | చెక్కు ఫోన్‌లో సేవ్ అయింది | चेक फ़ोन में सेव हुआ
hand it in at the office | ఆఫీసులో ఇవ్వండి | ऑफ़िस में जमा करें
Cheque {n1} sent ✓ | చెక్కు {n1} వెళ్లింది ✓ | चेक {n1} भेज दिया ✓
Cash {n1} sent ✓ | క్యాష్ {n1} వెళ్లింది ✓ | कैश {n1} भेज दिया ✓
UPI {n1} sent ✓ | UPI {n1} వెళ్లింది ✓ | UPI {n1} भेज दिया ✓

Return | రిటర్న్ | रिटर्न
Waiting for Niraj | Niraj చూడాలి | Niraj देखेंगे
Waiting for the owner | ఓనర్ చూడాలి | मालिक देखेंगे
Approved: send it back | ఓకే: వెనక్కి పంపండి | मंज़ूर: वापस भेजें
Received | వచ్చింది | मिल गया
Not approved | ఓకే కాలేదు | मंज़ूर नहीं
Taken back | వెనక్కి తీసుకున్నారు | वापस ले लिया
On this phone | ఈ ఫోన్‌లో | इस फ़ोन में
Refused: {x1} | తీసుకోలేదు: {x1} | नहीं लिया: {x1}
{n1} came | {n1} వచ్చాయి | {n1} आए
My return requests | నా రిటర్న్‌లు | मेरे रिटर्न
Niraj approves it (over 5% of the party's sale this year the owner too). Tell the party to send it only once it shows Approved. | Niraj ఓకే చెప్పాలి (ఈ ఏడాది సేల్‌లో 5% దాటితే ఓనర్ కూడా). ఓకే అయ్యాకే పంపమని పార్టీకి చెప్పండి. | Niraj मंज़ूर करेंगे (इस साल की सेल के 5% से ज़्यादा हो तो मालिक भी)। मंज़ूर होने पर ही पार्टी को भेजने को कहें।
Pieces coming back | వెనక్కి వచ్చే పీసులు | वापस आने वाले पीस
Pieces | పీసులు | पीस
Designs | డిజైన్లు | डिज़ाइन
optional | కావాలంటే | ज़रूरी नहीं
Design no. | డిజైన్ నం. | डिज़ाइन नं.
Pcs | పీసులు | पीस
Add design | డిజైన్ కలపండి | डिज़ाइन जोड़ें
From this year's bills | ఈ ఏడాది బిల్లుల నుంచి | इस साल के बिलों से
Why it is coming back | ఎందుకు వెనక్కి వస్తోంది | वापस क्यों आ रहा है
Why | ఎందుకు | क्यों
Note | నోట్ | नोट
Needed for Other | ఇతర అయితే రాయాలి | अन्य के लिए ज़रूरी
A photo is optional. | ఫోటో కావాలంటే పెట్టండి. | फ़ोटो ज़रूरी नहीं।
Send for approval | ఓకే కోసం పంపండి | मंज़ूरी के लिए भेजें
Type the design no. and its pieces. | డిజైన్ నం., పీసులు రాయండి. | डिज़ाइन नं. और पीस लिखें।
The bills need the internet. Type the designs or just the pieces. | బిల్లులకు నెట్ కావాలి. డిజైన్లు లేదా పీసులు రాయండి. | बिलों के लिए नेट चाहिए। डिज़ाइन या सिर्फ़ पीस लिखें।
Reading this year's bills… | ఈ ఏడాది బిల్లులు చదువుతోంది… | इस साल के बिल पढ़ रहे हैं…
{x1}: tap a line to take it back; change its pieces above. | {x1}: వెనక్కి తీసుకునే లైన్ నొక్కండి; పీసులు పైన మార్చండి. | {x1}: वापस लेने वाली लाइन दबाएँ; पीस ऊपर बदलें।
{n1} pcs billed | {n1} పీసులు బిల్లు | {n1} पीस का बिल
No bills for this party this year. | ఈ ఏడాది ఈ పార్టీకి బిల్లులు లేవు. | इस साल इस पार्टी का बिल नहीं।
Give the pieces. | పీసులు రాయండి. | पीस लिखें।
Every design needs its pieces. | ప్రతి డిజైన్‌కు పీసులు రాయండి. | हर डिज़ाइन के पीस लिखें।
Say why it is coming back. | ఎందుకు వెనక్కి వస్తోందో రాయండి. | वापस आने का कारण लिखें।
Defect: fabric | లోపం: బట్ట | खराबी: कपड़ा
Defect: stitching | లోపం: కుట్టు | खराबी: सिलाई
Defect: colour | లోపం: రంగు | खराबी: रंग
Defect: size | లోపం: సైజు | खराबी: साइज़
Wrong item sent | వేరే ఐటమ్ వచ్చింది | ग़लत माल आया
Slow-moving | అమ్ముడుపోవడం లేదు | बिक नहीं रहा
Party refused | పార్టీ వద్దన్నారు | पार्टी ने मना किया
Pick why. | కారణం ఎంచుకోండి. | कारण चुनें।
Other: say why in the note. | ఇతర: కారణం నోట్‌లో రాయండి. | अन्य: कारण नोट में लिखें।
sending to Niraj | Niraj కి పంపుతోంది | Niraj को भेज रहे हैं
{x1} sent to Niraj ✓ | {x1} Niraj కి వెళ్లింది ✓ | {x1} Niraj को भेज दिया ✓

Core | కోర్ | कोर
Fashion | ఫ్యాషన్ | फ़ैशन
All stock | మొత్తం స్టాక్ | पूरा स्टॉक
{n1} colours | {n1} రంగులు | {n1} रंग
In order {n1} | ఆర్డర్‌లో {n1} | ऑर्डर में {n1}
{n1} in stock | {n1} ఉన్నాయి | {n1} स्टॉक में
Design no., product, fit, pattern | డిజైన్ నం., ప్రొడక్ట్, ఫిట్, ప్యాటర్న్ | डिज़ाइन नं., प्रोडक्ट, फ़िट, पैटर्न
From the catalogue | క్యాటలాగ్ నుంచి | कैटलॉग से
{n1} design | {n1} డిజైన్ | {n1} डिज़ाइन
{n1} designs | {n1} డిజైన్లు | {n1} डिज़ाइन
design | డిజైన్ | डिज़ाइन
designs | డిజైన్లు | डिज़ाइन
{n1} pcs fresh stock | {n1} పీసులు ఫ్రెష్ స్టాక్ | {n1} पीस फ़्रेश स्टॉक
stock as on {d1} | స్టాక్ {d1} వరకు | स्टॉक {d1} तक
No design matches. | ఆ డిజైన్ లేదు. | ऐसा डिज़ाइन नहीं मिला।
Stock comes the first time the phone is online. | నెట్ రాగానే స్టాక్ వస్తుంది. | नेट आते ही स्टॉक आएगा।
Fresh stock with photos | ఫోటోలతో ఫ్రెష్ స్టాక్ | फ़ोटो के साथ फ़्रेश स्टॉक
{n1} left | {n1} ఉన్నాయి | {n1} बचे
{n1} dealer | {n1} డీలర్ | {n1} डीलर
Same family | ఒకే డిజైన్ | एक ही डिज़ाइन
For | పార్టీ: | पार्टी:
tap a size = +1 | సైజు నొక్కితే +1 | साइज़ दबाएँ = +1
hold to type a number | నొక్కి పట్టుకుంటే నంబర్ రాయవచ్చు | दबाकर रखें = नंबर लिखें
Done | అయింది | हो गया
To order it, open a party and tap Take order. | ఆర్డర్ కోసం పార్టీ తెరిచి, ఆర్డర్ తీసుకోండి నొక్కండి. | ऑर्डर के लिए पार्टी खोलें और 'ऑर्डर लें' दबाएँ।
Only {n1} in stock in {x1} | {x1} సైజు {n1} మాత్రమే ఉన్నాయి | {x1} में सिर्फ़ {n1} हैं
pieces | పీసులు | पीस
An order is open | ఒక ఆర్డర్ తెరిచి ఉంది | एक ऑर्डर खुला है
The order for {x1} has {n1} design(s). Keep it and start this one later? | {x1} ఆర్డర్‌లో {n1} డిజైన్లు ఉన్నాయి. దాన్ని ఉంచి, ఇది తర్వాత మొదలుపెట్టాలా? | {x1} के ऑर्डर में {n1} डिज़ाइन हैं। उसे रखें और यह बाद में शुरू करें?
The order for {x1} has {n1} design(s) and is not sent yet. Drop it and start this one? | {x1} ఆర్డర్‌లో {n1} డిజైన్లు ఉన్నాయి, ఇంకా పంపలేదు. దాన్ని వదిలి ఇది మొదలుపెట్టాలా? | {x1} के ऑर्डर में {n1} डिज़ाइन हैं, अभी भेजा नहीं। उसे छोड़कर यह शुरू करें?
Go to that order | ఆ ఆర్డర్‌కు వెళ్లండి | उस ऑर्डर पर जाएँ
Drop it, start new | వదిలి కొత్తది మొదలు | उसे छोड़ें, नया शुरू
at MRP | MRP ప్రకారం | MRP पर
{n1} at MRP | MRP ప్రకారం {n1} | MRP पर {n1}
Take an order | ఆర్డర్ తీసుకోండి | ऑर्डर लें
Which party? | ఏ పార్టీ? | कौन सी पार्टी?
tap a design | డిజైన్ నొక్కండి | डिज़ाइन दबाएँ
{n1} days. The order is still taken. | {n1} రోజులు. అయినా ఆర్డర్ తీసుకుంటాం. | {n1} दिन। ऑर्डर फिर भी लिया जाएगा।
oldest bill {n1} days. The order is still taken. | పాత బిల్లు {n1} రోజులు. అయినా ఆర్డర్ తీసుకుంటాం. | सबसे पुराना बिल {n1} दिन। ऑर्डर फिर भी लिया जाएगा।
Review › | చూడండి › | देखें ›
Close order | ఆర్డర్ మూసేయండి | ऑर्डर बंद करें
Drop this order? | ఈ ఆర్డర్ వదిలేయాలా? | यह ऑर्डर छोड़ दें?
{n1} design(s) for {x1} will be dropped. | {x1} కోసం {n1} డిజైన్లు పోతాయి. | {x1} के {n1} डिज़ाइन हट जाएँगे।
Review order | ఆర్డర్ చూడండి | ऑर्डर देखें
MRP value | MRP విలువ | MRP रकम
Bill value | బిల్లు విలువ | बिल रकम
Bill value (less {n1}%) | బిల్లు విలువ ({n1}% తగ్గించి) | बिल रकम ({n1}% कम)
when dealer prices are in | డీలర్ రేట్లు వచ్చాక | डीलर रेट आने पर
Note for Rahul (optional) | Rahul కి నోట్ (కావాలంటే) | Rahul के लिए नोट (ज़रूरी नहीं)
Send order | ఆర్డర్ పంపండి | ऑर्डर भेजें
Saved on this phone first; goes to Rahul the moment there is signal. Never sent twice. | ముందు ఫోన్‌లో సేవ్ అవుతుంది; సిగ్నల్ రాగానే Rahul కి వెళ్తుంది. రెండుసార్లు వెళ్లదు. | पहले फ़ोन में सेव होता है; सिग्नल आते ही Rahul को जाता है। दो बार नहीं जाता।
This design is no longer in fresh stock. | ఈ డిజైన్ ఇప్పుడు ఫ్రెష్ స్టాక్‌లో లేదు. | यह डिज़ाइन अब फ़्रेश स्टॉक में नहीं।
Order saved on this phone | ఆర్డర్ ఫోన్‌లో సేవ్ అయింది | ऑर्डर फ़ोन में सेव हुआ
Order {x1} sent ✓ | ఆర్డర్ {x1} వెళ్లింది ✓ | ऑर्डर {x1} भेज दिया ✓
Order {x1} is on hold | ఆర్డర్ {x1} ఆపారు | ऑर्डर {x1} रोका गया है

Core designs in fresh stock | ఫ్రెష్ స్టాక్‌లో కోర్ డిజైన్లు | फ़्रेश स्टॉक में कोर डिज़ाइन
Fashion, newest first | ఫ్యాషన్, కొత్తవి ముందు | फ़ैशन, नए पहले
For {x1} | {x1} కోసం | {x1} के लिए
{n1}% of the target | టార్గెట్‌లో {n1}% | टारगेट का {n1}%
Find a design no., product or pattern | డిజైన్ నం., ప్రొడక్ట్ లేదా ప్యాటర్న్ | डिज़ाइन नं., प्रोडक्ट या पैटर्न
Find a design | డిజైన్ వెతకండి | डिज़ाइन खोजें
Filter | ఫిల్టర్ | फ़िल्टर
Type | రకం | किस्म
Fit | ఫిట్ | फ़िट
Size | సైజు | साइज़
{n1} bands | {n1} రేట్లు | {n1} रेंज
Up to {n1} | {n1} వరకు | {n1} तक
Above {n1} | {n1} పైన | {n1} से ऊपर
{n1} to {n2} | {n1} నుంచి {n2} | {n1} से {n2}
With a photo | ఫోటో ఉన్నవి | फ़ोटो वाले
New since last month | నెలలో కొత్తవి | महीने भर में नए
Photo to come | ఫోటో రావాలి | फ़ोटो आनी है
No core design in fresh stock matches. Take off a size, or tap Show all. | అలాంటి కోర్ డిజైన్ లేదు. ఒక సైజు తీసేయండి లేదా అన్నీ చూపండి. | ऐसा कोर डिज़ाइन नहीं। एक साइज़ हटाएँ या सब दिखाएँ।
No fashion design in fresh stock matches. Take off a size, or tap Show all. | అలాంటి ఫ్యాషన్ డిజైన్ లేదు. ఒక సైజు తీసేయండి లేదా అన్నీ చూపండి. | ऐसा फ़ैशन डिज़ाइन नहीं। एक साइज़ हटाएँ या सब दिखाएँ।
Show more | ఇంకా చూపండి | और दिखाएँ
Fresh stock as on {d1}. | ఫ్రెష్ స్టాక్ {d1} వరకు. | फ़्रेश स्टॉक {d1} तक।
{n1} more have only a broken size set. Pick a size to see the ones that have it. | ఇంకా {n1} డిజైన్లకు సైజులు పూర్తిగా లేవు. సైజు ఎంచుకుంటే కనిపిస్తాయి. | {n1} और में साइज़ पूरे नहीं। साइज़ चुनें तो दिखेंगे।
In assorted | అసార్టెడ్‌లో | असॉर्टेड में
Bringing the catalogue onto this phone… | క్యాటలాగ్ ఫోన్‌లోకి వస్తోంది… | कैटलॉग फ़ोन में आ रहा है…
The catalogue comes the first time the phone is online. | నెట్ రాగానే క్యాటలాగ్ వస్తుంది. | नेट आते ही कैटलॉग आएगा।
Pick all | అన్నీ ఎంచుకోండి | सब चुनें
Take off | తీసేయండి | हटाएँ
Pick {x1} | {x1} ఎంచుకోండి | {x1} चुनें
{n1} picked | {n1} ఎంచుకున్నారు | {n1} चुने
{n1} without a photo | {n1}కి ఫోటో లేదు | {n1} की फ़ोटो नहीं
Clear the {n1} picked? | ఎంచుకున్న {n1} తీసేయాలా? | चुने हुए {n1} हटा दें?
The ticks come off. Nothing else changes. | టిక్‌లు పోతాయి. ఇంకేమీ మారదు. | टिक हट जाएँगे। और कुछ नहीं बदलेगा।
At most {n1} designs at a time. | ఒకసారికి {n1} డిజైన్లు మాత్రమే. | एक बार में {n1} डिज़ाइन तक।
Shows designs that have every size you pick. | మీరు ఎంచుకున్న సైజులన్నీ ఉన్న డిజైన్లు వస్తాయి. | चुने हुए सब साइज़ वाले डिज़ाइन दिखेंगे।
Tops | టాప్స్ | टॉप
Bottoms | బాటమ్స్ | बॉटम
Show {n1} design | {n1} డిజైన్ చూపండి | {n1} डिज़ाइन दिखाएँ
Show {n1} designs | {n1} డిజైన్లు చూపండి | {n1} डिज़ाइन दिखाएँ
First came in {d1} | మొదట వచ్చింది {d1} | पहली बार आया {d1}
Only on your screen, never shared | మీకు మాత్రమే, షేర్‌లో రాదు | सिर्फ़ आपकी स्क्रीन पर, शेयर में नहीं
Fresh | ఫ్రెష్ | फ़्रेश
Assorted | అసార్టెడ్ | असॉर्टेड
Pick this one | ఇది ఎంచుకోండి | यह चुनें
Pick all {n1} colours | {n1} రంగులూ ఎంచుకోండి | सभी {n1} रंग चुनें
Pick designs first. | ముందు డిజైన్లు ఎంచుకోండి. | पहले डिज़ाइन चुनें।
None of them is in fresh stock any more. | అవేవీ ఇప్పుడు ఫ్రెష్ స్టాక్‌లో లేవు. | इनमें से कोई अब फ़्रेश स्टॉक में नहीं।
Check, then share | చూసి, షేర్ చేయండి | देखें, फिर शेयर करें
Share photos | ఫోటోలు పంపండి | फ़ोटो भेजें
Families in stock now | స్టాక్‌లో ఉన్న ఫ్యామిలీలు | स्टॉक की फ़ैमिली
families in stock | స్టాక్‌లో ఉన్న ఫ్యామిలీలు | स्टॉक की फ़ैमिली
Bringing the list… | లిస్ట్ వస్తోంది… | सूची आ रही है…
The list did not come | లిస్ట్ రాలేదు | सूची नहीं आई
Check the internet and open this again. | నెట్ చూసి మళ్ళీ తెరవండి. | नेट देखकर फिर खोलें।
The list comes the first time the phone is online. | నెట్ రాగానే లిస్ట్ వస్తుంది. | नेट आते ही सूची आएगी।
Share photos opens when the signal is back. | సిగ్నల్ రాగానే ఇది తెరుచుకుంటుంది. | सिग्नल आते ही यह खुलेगा।
Category | రకం | किस्म
Pattern | ప్యాటర్న్ | पैटर्न
Came in | వచ్చింది | कब आया
Any | అన్నీ | सभी
1 day | 1 రోజు | 1 दिन
3 days | 3 రోజులు | 3 दिन
1 week | 1 వారం | 1 हफ़्ता
30 days | 30 రోజులు | 30 दिन
60 days | 60 రోజులు | 60 दिन
Older than 60 | 60 రోజుల కంటే పాతవి | 60 दिन से पुराना
Counted from the newest lot in the family. | ఫ్యామిలీలో కొత్తగా వచ్చిన లాట్ నుంచి లెక్క. | फ़ैमिली के सबसे नए लॉट से गिनती।
{n1} and up | {n1}, పైన | {n1} और ऊपर
From | నుంచి | से
To | వరకు | तक
Nothing ready with the other picks. | మిగతా ఎంపికలతో ఏదీ సిద్ధంగా లేదు. | बाकी चुनाव के साथ कुछ तैयार नहीं।
family ready | ఫ్యామిలీ సిద్ధం | फ़ैमिली तैयार
families ready | ఫ్యామిలీలు సిద్ధం | फ़ैमिली तैयार
Untick all | టిక్‌లు తీసేయండి | सब टिक हटाएँ
Details | వివరాలు | विवरण
Share {n1} family | {n1} ఫ్యామిలీ పంపండి | {n1} फ़ैमिली भेजें
Share {n1} families | {n1} ఫ్యామిలీలు పంపండి | {n1} फ़ैमिली भेजें
Share all {n1} families | {n1} ఫ్యామిలీలు అన్నీ పంపండి | सभी {n1} फ़ैमिली भेजें
Nothing to share | పంపడానికి ఏదీ లేదు | भेजने को कुछ नहीं
Show {n1} family | {n1} ఫ్యామిలీ చూపండి | {n1} फ़ैमिली दिखाएँ
Show {n1} families | {n1} ఫ్యామిలీలు చూపండి | {n1} फ़ैमिली दिखाएँ
{n1} family waits for photos | {n1} ఫ్యామిలీకి ఫోటో రావాలి | {n1} फ़ैमिली की फ़ोटो आनी है
{n1} families wait for photos | {n1} ఫ్యామిలీలకు ఫోటోలు రావాలి | {n1} फ़ैमिली की फ़ोटो आनी है
To shoot: {x1} | ఫోటో తీయాలి: {x1} | फ़ोटो खींचनी है: {x1}
Stock as on {d1} | {d1} నాటి స్టాక్ | {d1} का स्टॉक
Nothing ready with these picks | ఈ ఎంపికలతో ఏదీ సిద్ధంగా లేదు | इस चुनाव में कुछ तैयार नहीं
Take a pick off, or tap Clear. | ఒక ఎంపిక తీయండి, లేదా పైన ఉన్న బటన్ నొక్కండి. | एक चुनाव हटाएँ, या ऊपर का बटन दबाएँ।
No fresh family has all its photos yet | ఫ్రెష్‌లో ఏ ఫ్యామిలీకీ అన్ని ఫోటోలు లేవు | फ़्रेश की किसी फ़ैमिली की सब फ़ोटो नहीं हैं
No assorted family has all its photos yet | అసార్టెడ్‌లో ఏ ఫ్యామిలీకీ అన్ని ఫోటోలు లేవు | असॉर्टेड की किसी फ़ैमिली की सब फ़ोटो नहीं हैं
A family can go out once every colour has its photo. | ప్రతి రంగుకూ ఫోటో వచ్చాకే ఫ్యామిలీ పంపవచ్చు. | हर रंग की फ़ोटो आने पर ही फ़ैमिली जाती है।
Only for you. The picture shows just the photos and design nos. | ఇది మీకు మాత్రమే. పిక్చర్‌లో ఫోటోలు, డిజైన్ నంబర్లు మాత్రమే. | यह सिर्फ़ आपके लिए। तस्वीर में फ़ोटो और डिज़ाइन नं. ही जाते हैं।
Share this family | ఈ ఫ్యామిలీ పంపండి | यह फ़ैमिली भेजें
Making the pictures… | పిక్చర్లు తయారవుతున్నాయి… | तस्वीरें बन रही हैं…
Made {n1} of {n2} | {n2}లో {n1} తయారు | {n2} में से {n1} तैयार
{n1} family | {n1} ఫ్యామిలీ | {n1} फ़ैमिली
{n1} families | {n1} ఫ్యామిలీలు | {n1} फ़ैमिली
Families {n1} to {n2} of {n3} | {n3}లో {n1} నుంచి {n2} వరకు | {n3} में से {n1} से {n2}
Share picture | పిక్చర్ పంపండి | तस्वीर भेजें
Share {n1} pictures | {n1} పిక్చర్లు పంపండి | {n1} तस्वीरें भेजें
Download picture | పిక్చర్ డౌన్‌లోడ్ | तस्वीर डाउनलोड
Download {n1} pictures | {n1} పిక్చర్లు డౌన్‌లోడ్ | {n1} तस्वीरें डाउनलोड
Next {n1} | తర్వాతి {n1} | अगले {n1}
Note who it goes to (optional) | ఎవరికి పంపారో రాసుకోండి (అవసరమైతే) | किसे भेजा, लिख लें (ज़रूरी नहीं)
Noted for | రాసుకున్నది: | लिखा:
Who it goes to | ఎవరికి | किसे
Nobody in particular | ఎవరికీ ప్రత్యేకంగా కాదు | किसी ख़ास को नहीं
Shared | పంపారు | भेज दिया
Shared. Noted for {x1} | పంపారు. {x1} పేరు మీద రాసుకుంది | भेज दिया। {x1} के नाम लिखा
None of them is in fresh stock now. | అవేవీ ఇప్పుడు ఫ్రెష్ స్టాక్‌లో లేవు. | इनमें से कोई फ़्रेश स्टॉक में नहीं।
Held back: {x1} still to shoot. | ఆగింది: {x1} ఫోటో తీయాలి. | रुका है: {x1} की फ़ोटो खींचनी है.
For you only: another price, so not in the catalogue. | మీకు మాత్రమే: రేటు వేరు, అందుకే క్యాటలాగ్‌లో రాదు. | सिर्फ़ आपके लिए: रेट अलग है, इसलिए कैटलॉग में नहीं।
Pieces left. The picture you share shows only the design no. | మిగిలిన పీసులు. పంపే పిక్చర్‌లో డిజైన్ నంబర్ మాత్రమే వస్తుంది. | बचे पीस। भेजी तस्वीर में सिर्फ़ डिज़ाइन नं. जाता है।
Bringing the photos… | ఫోటోలు వస్తున్నాయి… | फ़ोटो आ रही हैं…
Shared ✓ | పంపాం ✓ | भेज दिया ✓
kept on {x1}'s page | {x1} పేజీలో ఉంచాం | {x1} के पेज पर रखा
Closed without sending. | పంపకుండా మూసేశారు. | बिना भेजे बंद किया।
Saved in Downloads | Downloads లో సేవ్ అయింది | Downloads में सेव हुआ
{n1} pictures saved in Downloads | {n1} ఫోటోలు Downloads లో సేవ్ అయ్యాయి | {n1} फ़ोटो Downloads में सेव हुईं
Your parties come the first time the phone is online. | నెట్ రాగానే మీ పార్టీలు వస్తాయి. | नेट आते ही आपकी पार्टियाँ आएँगी।
Order for {x1} | ఆర్డర్: {x1} | ऑर्डर: {x1}
Order for which party? | ఏ పార్టీకి ఆర్డర్? | किस पार्टी का ऑर्डर?
{n1} design. How many of each size in stock? You can change any of them after. | {n1} డిజైన్. ఉన్న ప్రతి సైజు ఎన్ని? తర్వాత మార్చవచ్చు. | {n1} डिज़ाइन। हर साइज़ के कितने? बाद में बदल सकते हैं।
{n1} designs. How many of each size in stock? You can change any of them after. | {n1} డిజైన్లు. ఉన్న ప్రతి సైజు ఎన్ని? తర్వాత మార్చవచ్చు. | {n1} डिज़ाइन। हर साइज़ के कितने? बाद में बदल सकते हैं।
{n1} of the {n2} shared on {d1} are in stock. How many of each size in stock? You can change any of them after. | {d1} పంపిన {n2}లో {n1} స్టాక్‌లో ఉన్నాయి. ప్రతి సైజు ఎన్ని? తర్వాత మార్చవచ్చు. | {d1} को भेजे {n2} में से {n1} स्टॉक में हैं। हर साइज़ के कितने? बाद में बदल सकते हैं।
{n1} of the {n2} shared on {d1} is in stock. How many of each size in stock? You can change any of them after. | {d1} పంపిన {n2}లో {n1} స్టాక్‌లో ఉంది. ప్రతి సైజు ఎన్ని? తర్వాత మార్చవచ్చు. | {d1} को भेजे {n2} में से {n1} स्टॉक में है। हर साइज़ के कितने? बाद में बदल सकते हैं।
{n1} each | {n1} చొప్పున | {n1}-{n1}
I will type the pieces | పీసులు నేనే రాస్తాను | पीस मैं लिखूँगा
Another party | వేరే పార్టీ | दूसरी पार्टी

What to order | ఏం ఆర్డర్ చేయాలి | क्या ऑर्डर करें
For this party | ఈ పార్టీకి | इस पार्टी के लिए
Core refill | కోర్ నింపాలి | कोर भरना है
New fashion for this party | ఈ పార్టీకి కొత్త ఫ్యాషన్ | इस पार्टी के लिए नया फ़ैशन
New in the last {n1} days, never sold to it. | {n1} రోజుల్లో వచ్చినవి, వీళ్లకు ఇంకా అమ్మలేదు. | पिछले {n1} दिन में आए, इन्हें अभी नहीं बेचे।
Buys about {n1} pcs a month, last bought today | నెలకు సుమారు {n1} పీసులు కొంటారు, చివరిగా ఈరోజు | महीने में करीब {n1} पीस लेते हैं, पिछली बार आज
Buys about {n1} pcs a month, last bought yesterday | నెలకు సుమారు {n1} పీసులు కొంటారు, చివరిగా నిన్న | महीने में करीब {n1} पीस लेते हैं, पिछली बार कल
Buys about {n1} pcs a month, last bought {n2} days ago | నెలకు సుమారు {n1} పీసులు కొంటారు, చివరిగా {n2} రోజుల క్రితం | महीने में करीब {n1} पीस लेते हैं, पिछली बार {n2} दिन पहले
Bought {n1} pcs in 12 months, MRP {n2} to {n3} | 12 నెలల్లో {n1} పీసులు కొన్నారు, MRP {n2} నుంచి {n3} | 12 महीने में {n1} पीस लिए, MRP {n2} से {n3}
Add set | సెట్ కలపండి | सेट जोड़ें
One set less | ఒక సెట్ తగ్గించండి | एक सेट कम
One set more | ఇంకో సెట్ | एक सेट और
Add about {n1} pcs | సుమారు {n1} పీసులు కలపండి | करीब {n1} पीस जोड़ें
✓ {n1} pcs in this order | ✓ ఈ ఆర్డర్‌లో {n1} పీసులు | ✓ इस ऑर्डर में {n1} पीस
No more of it in fresh stock. | ఫ్రెష్ స్టాక్‌లో ఇంకా లేవు. | फ़्रेश स्टॉक में और नहीं।
{n1} designs added. Change any in Review. | {n1} డిజైన్లు కలిపాం. చూసి మార్చవచ్చు. | {n1} डिज़ाइन जुड़े। देखकर बदल सकते हैं।
What to offer | ఏం చూపించాలి | क्या दिखाएँ
{n1} core to refill | {n1} కోర్ నింపాలి | {n1} कोर भरने हैं
{n1} new fashion | {n1} కొత్త ఫ్యాషన్ | {n1} नए फ़ैशन
Shared {n1} design on {d1} | {d1} {n1} డిజైన్ పంపారు | {d1} को {n1} डिज़ाइन भेजा
Shared {n1} designs on {d1} | {d1} {n1} డిజైన్లు పంపారు | {d1} को {n1} डिज़ाइन भेजे
{n1} still in stock | {n1} ఇంకా స్టాక్‌లో | {n1} अभी स्टॉक में
tap to order | ఆర్డర్‌కు నొక్కండి | ऑर्डर के लिए दबाएँ
{n1} earlier | ముందువి {n1} | {n1} पहले के

Travel claim | ట్రావెల్ ఖర్చు | सफ़र खर्च
{n1} sent back | {n1} వెనక్కి వచ్చింది | {n1} वापस आया
{n1} day to type | {n1} రోజు రాయాలి | {n1} दिन लिखना है
{n1} days to type | {n1} రోజులు రాయాలి | {n1} दिन लिखने हैं
Today typed | ఈరోజుది రాశారు | आज का लिख दिया
Bringing your travel claims onto this phone… | మీ ట్రావెల్ ఖర్చులు వస్తున్నాయి… | आपके सफ़र खर्च आ रहे हैं…
Your travel claims come the first time the phone is online. | నెట్ రాగానే మీ ట్రావెల్ ఖర్చులు వస్తాయి. | नेट आते ही आपके सफ़र खर्च आएँगे।
Regency owes you | Regency మీకు ఇవ్వాలి | Regency को आपको देना है
travel money with you | ట్రావెల్ డబ్బు మీ దగ్గర ఉంది | सफ़र के पैसे आपके पास
{n1} waiting for Mahesh's OK | {n1} Mahesh ఓకే చేయాలి | {n1} Mahesh की मंज़ूरी बाकी
{n1} on this phone | {n1} ఈ ఫోన్‌లో | {n1} इस फ़ोन में
Today is approved | ఈరోజుది ఓకే అయింది | आज का मंज़ूर है
Change today's claim | ఈరోజు ఖర్చు మార్చండి | आज का खर्च बदलें
Today's expenses | ఈరోజు ఖర్చు రాయండి | आज का खर्च लिखें
To do | చేయాల్సినవి | करना बाकी
Last 7 days | గత 7 రోజులు | पिछले 7 दिन
Another day › | వేరే రోజు › | दूसरा दिन ›
Which day? | ఏ రోజు? | कौन सा दिन?
Pick a day in the last 5 weeks. | గత 5 వారాల్లో ఒక రోజు ఎంచుకోండి. | पिछले 5 हफ़्तों का दिन चुनें।
My month | నా నెల | मेरा महीना
Month before | ముందు నెల | पिछला महीना
Month after | తర్వాత నెల | अगला महीना
Other months need the internet. | వేరే నెలలకు నెట్ కావాలి. | दूसरे महीनों के लिए नेट चाहिए।
Nothing typed for this month. | ఈ నెల ఏమీ రాయలేదు. | इस महीने कुछ नहीं लिखा।
Money received | వచ్చిన డబ్బు | मिले पैसे
No expense | ఖర్చు లేదు | खर्च नहीं
Approved | ఓకే అయింది | मंज़ूर
Sent back | వెనక్కి వచ్చింది | वापस आया
With Mahesh | Mahesh దగ్గర | Mahesh के पास
Not taken | తీసుకోలేదు | नहीं लिया
Not typed | రాయలేదు | नहीं लिखा
Food | భోజనం | खाना
Auto | ఆటో | ऑटो
Tickets | టికెట్లు | टिकट
Lodge | లాడ్జి | लॉज
Other | ఇతర | अन्य
Food {n1} | భోజనం {n1} | खाना {n1}
Auto {n1} | ఆటో {n1} | ऑटो {n1}
Tickets {n1} | టికెట్లు {n1} | टिकट {n1}
Lodge {n1} | లాడ్జి {n1} | लॉज {n1}
Other {n1} | ఇతర {n1} | अन्य {n1}
Travel | ట్రావెల్ | सफ़र
Approved and locked. | ఓకే అయింది, ఇక మారదు. | मंज़ूर है, अब नहीं बदलेगा।
Photo {n1} | ఫోటో {n1} | फ़ोटो {n1}
Photo of the lodge bill | లాడ్జి బిల్లు ఫోటో | लॉज बिल की फ़ोटो
Photo of the ticket | టికెట్ ఫోటో | टिकट की फ़ोटो
+ Place | + ఊరు | + जगह
Add a place | ఊరు కలపండి | जगह जोड़ें
Town | ఊరు | शहर
Over {n1} a day: Mahesh will see it | రోజుకు {n1} దాటింది: Mahesh చూస్తారు | दिन के {n1} से ज़्यादा: Mahesh देखेंगे
Over {n1} a night: Mahesh will see it | రాత్రికి {n1} దాటింది: Mahesh చూస్తారు | रात के {n1} से ज़्यादा: Mahesh देखेंगे
Note (needed for Other) | నోట్ (ఇతర అయితే రాయాలి) | नोट (अन्य के लिए ज़रूरी)
No expense this day | ఈ రోజు ఖర్చు లేదు | इस दिन खर्च नहीं
Send {n1} | {n1} పంపండి | {n1} भेजें
Check the amount: {x1} | మొత్తం సరిచూడండి: {x1} | रकम देखें: {x1}
Type at least one amount, or tap No expense. | ఒక మొత్తమైనా రాయండి, లేదా 'ఖర్చు లేదు' నొక్కండి. | कम से कम एक रकम लिखें, या 'खर्च नहीं' दबाएँ।
Write in the note what Other was for. | ఇతర ఖర్చు ఎందుకో నోట్‌లో రాయండి. | अन्य खर्च किसका था, नोट में लिखें।
sending to Mahesh | Mahesh కి పంపుతోంది | Mahesh को भेज रहे हैं
goes when the signal is back | సిగ్నల్ రాగానే వెళ్తుంది | सिग्नल आते ही जाएगा
Travel claim sent to Mahesh ✓ | ట్రావెల్ ఖర్చు Mahesh కి వెళ్లింది ✓ | सफ़र खर्च Mahesh को भेज दिया ✓
Marked: no expense on {d1} | {d1} ఖర్చు లేదు అని రాశాం | {d1} को खर्च नहीं, लिख लिया
This phone has no room for the photos. Try again with internet. | ఫోటోలకు ఫోన్‌లో చోటు లేదు. నెట్ ఉన్నప్పుడు మళ్లీ చేయండి. | फ़ोन में फ़ोटो की जगह नहीं। नेट आने पर फिर करें।
The photo needs the internet. | ఫోటోకు నెట్ కావాలి. | फ़ोटो के लिए नेट चाहिए।
{x1} is approved and locked. Ask the owner to open it again. | {x1} ఓకే అయింది, మారదు. మళ్లీ తెరవాలంటే ఓనర్‌ని అడగండి. | {x1} मंज़ूर है, बंद है। खोलने के लिए मालिक से कहें।

Getting the bills… | బిల్లులు తెస్తోంది… | बिल ला रहे हैं…
As on {d1} | {d1} వరకు | {d1} तक
{n1} bills | {n1} బిల్లులు | {n1} बिल
{n1} bill | {n1} బిల్లు | {n1} बिल
total due | మొత్తం బాకీ | कुल बकाया
total due Rs {n1} | మొత్తం బాకీ Rs {n1} | कुल बकाया Rs {n1}
On account: Rs {n1} | ఖాతాలో జమ: Rs {n1} | खाते में जमा: Rs {n1}
Last payments: {x1} | చివరి పేమెంట్లు: {x1} | पिछले भुगतान: {x1}
Send PDF on WhatsApp | PDF WhatsApp లో పంపండి | PDF WhatsApp पर भेजें
WhatsApp text to {n1} | {n1} కి WhatsApp మెసేజ్ | {n1} को WhatsApp मैसेज
WhatsApp text (no mobile in Pratham: pick the chat) | WhatsApp మెసేజ్ (నంబర్ లేదు: చాట్ ఎంచుకోండి) | WhatsApp मैसेज (नंबर नहीं: चैट चुनें)
The PDF opens WhatsApp: pick {x1}’s chat. No PAN, GST or address on it. | PDF తో WhatsApp తెరుచుకుంటుంది: {x1} చాట్ ఎంచుకోండి. PAN, GST, అడ్రస్ ఉండవు. | PDF के साथ WhatsApp खुलेगा: {x1} की चैट चुनें। PAN, GST, पता नहीं होता।
{x1} owes nothing as on {d1}. | {d1} వరకు {x1} బాకీ ఏమీ లేదు. | {d1} तक {x1} का कुछ बकाया नहीं।
Noted in follow-up: statement sent | స్టేట్‌మెంట్ పంపినట్టు రాశాం | स्टेटमेंट भेजना लिख लिया
Making the PDF… | PDF తయారవుతోంది… | PDF बन रहा है…
✓ Sent | ✓ పంపాం | ✓ भेज दिया
send again | మళ్లీ పంపండి | फिर भेजें
Download again | మళ్లీ డౌన్‌లోడ్ | फिर डाउनलोड करें
PDF saved in Downloads ({x1}). Attach it in WhatsApp as a Document. | PDF Downloads లో ఉంది ({x1}). WhatsApp లో Document గా పెట్టండి. | PDF Downloads में है ({x1})। WhatsApp में Document की तरह लगाएँ।
Drop here · any paper | ఏ పేపర్ అయినా ఇక్కడ పెట్టండి | कोई भी कागज़ यहाँ डालें
Drop here | పేపర్ ఇక్కడ పెట్టండి | कागज़ यहाँ डालें
Paper | పేపర్ | कागज़
Return paper | రిటర్న్ పేపర్ | रिटर्न पेपर
Shop agreement | షాప్ అగ్రిమెంట్ | दुकान का एग्रीमेंट
Pages of one paper. | ఒకే పేపర్ పేజీలు. | एक ही कागज़ के पेज।
More pages of the same paper? Add them, or send it. | ఇదే పేపర్‌కు ఇంకా పేజీలున్నాయా? కలపండి, లేదా పంపండి. | इसी कागज़ के और पेज हैं? जोड़ें, या भेज दें।
A cheque, agreement, return paper or any other. It is filed for the office; without internet it waits here and goes by itself. | చెక్కు, అగ్రిమెంట్, రిటర్న్ పేపర్, ఏదైనా. ఆఫీసులో ఫైల్ అవుతుంది; నెట్ లేకపోతే ఫోన్‌లో ఉండి తర్వాత వెళ్తుంది. | चेक, एग्रीमेंट, रिटर्न पेपर या कोई और। ऑफ़िस में फ़ाइल होगा; नेट न हो तो फ़ोन में रुककर बाद में जाएगा।
What is it? | ఇది ఏమిటి? | यह क्या है?
optional, the app reads it | కావాలంటే చెప్పండి, యాప్ చదువుతుంది | ज़रूरी नहीं, ऐप पढ़ लेता है
Next page | తర్వాతి పేజీ | अगला पेज
Take a photo | ఫోటో తీయండి | फ़ोटो लें
More photos | ఇంకా ఫోటోలు | और फ़ोटो
Photo or PDF | ఫోటో లేదా PDF | फ़ोटो या PDF
Not this paper | ఈ పేపర్ కాదు | यह कागज़ नहीं
Page {n1} | పేజీ {n1} | पेज {n1}
Take out page {n1} | పేజీ {n1} తీసేయండి | पेज {n1} हटाएँ
Send the PDF on its own. | PDF ఒక్కటే పంపండి. | PDF अलग से भेजें।
This PDF is over 15 MB. | ఈ PDF 15 MB దాటింది. | यह PDF 15 MB से बड़ी है।
10 pages at most in one paper. | ఒక పేపర్‌కు 10 పేజీలు మాత్రమే. | एक कागज़ में 10 पेज तक।
This phone has no room to keep the photo. Free some space, then tap Send again. | ఫోన్‌లో చోటు లేదు. కొంచెం ఖాళీ చేసి మళ్లీ పంపండి. | फ़ोन में जगह नहीं। थोड़ी जगह बनाकर फिर भेजें।
This photo could not be opened. | ఈ ఫోటో తెరవలేకపోయాం. | यह फ़ोटो नहीं खुली।
This file could not be opened. | ఈ ఫైల్ తెరవలేకపోయాం. | यह फ़ाइल नहीं खुली।
This paper is in already. Not filed twice. | ఈ పేపర్ ముందే వచ్చింది. మళ్లీ పెట్టలేదు. | यह कागज़ पहले से है। दोबारा नहीं रखा।
Sent ✓ The office will place it | వెళ్లింది ✓ ఆఫీసు సరైన చోట పెడుతుంది | भेज दिया ✓ ऑफ़िस सही जगह रखेगा
Filed ✓ {x1} | ఫైల్ అయింది ✓ {x1} | फ़ाइल हो गया ✓ {x1}
Cheque photo filed | చెక్కు ఫోటో ఫైల్ అయింది | चेक की फ़ोटो फ़ाइल हो गई
Return paper filed | రిటర్న్ పేపర్ ఫైల్ అయింది | रिटर्न पेपर फ़ाइल हो गया
Cheque photo | చెక్కు ఫోటో | चेक की फ़ोटो
Is it from this party? | ఇది ఈ పార్టీదేనా? | क्या यह इस पार्टी का है?
Whose is it? | ఇది ఎవరిది? | यह किसका है?
Is it from this party? Alisha and Mahesh are told. | ఇది ఈ పార్టీదేనా? Alisha, Mahesh కి తెలుస్తుంది. | क्या यह इस पार्टी का है? Alisha और Mahesh को पता चलेगा।
Whose is it? Alisha and Mahesh are told. | ఇది ఎవరిది? Alisha, Mahesh కి తెలుస్తుంది. | यह किसका है? Alisha और Mahesh को पता चलेगा।
Yes: {x1} | అవును: {x1} | हाँ: {x1}
Not now | ఇప్పుడు వద్దు | अभी नहीं
Later | తర్వాత | बाद में
Ask for this return? | ఈ రిటర్న్ అడగాలా? | यह रिटर्न माँगें?
The paper of {x1} is filed. The goods can come back only after Niraj says yes. | {x1} పేపర్ ఫైల్ అయింది. Niraj ఓకే అన్నాకే సరుకు వెనక్కి రావాలి. | {x1} का कागज़ फ़ाइल हो गया। Niraj के हाँ कहने पर ही माल वापस आएगा।
Ask for the return | రిటర్న్ అడగండి | रिटर्न माँगें
Papers sent | పంపిన పేపర్లు | भेजे कागज़
{n1} to answer | {n1} చెప్పాలి | {n1} का जवाब बाकी
Whose? | ఎవరిది? | किसका?
Ask return | రిటర్న్ అడగండి | रिटर्न माँगें
In already | ముందే ఉంది | पहले से है
With the office | ఆఫీసు దగ్గర | ऑफ़िस के पास
Filed | ఫైల్ అయింది | फ़ाइल हो गया

Switch to the zone of {x1} first. | ముందు {x1} జోన్‌కు మారండి. | पहले {x1} के ज़ोन में जाएँ।
Sent. Not noted: {x1} | పంపాం. రాయలేదు: {x1} | भेज दिया। लिखा नहीं गया: {x1}
Travel {d1} | ట్రావెల్ {d1} | सफ़र {d1}
Plan | ప్లాన్ | प्लान
Promise | మాట | वादा
Yesterday | నిన్న | कल
Not saved | సేవ్ కాలేదు | सेव नहीं हुआ
Not saved: {x1} | సేవ్ కాలేదు: {x1} | सेव नहीं हुआ: {x1}
Try again | మళ్లీ చేయండి | फिर करें
Remove it | తీసేయండి | हटाएँ
Getting the latest figures. Try again in a moment. | తాజా వివరాలు వస్తున్నాయి. కాసేపట్లో మళ్లీ చేయండి. | ताज़ा जानकारी आ रही है। थोड़ी देर में फिर करें।
New | కొత్తది | नया
Raised | అడిగారు | माँगा
With Regency | Regency దగ్గర | Regency के पास
Dispatched | పంపించారు | भेज दिया
Typed | రాశారు | लिख दिया
Sale not typed | సేల్ రాయలేదు | सेल नहीं लिखी
Type today's sale | ఈరోజు సేల్ రాయండి | आज की सेल लिखें
Yesterday's sale is missing | నిన్నటి సేల్ రాయలేదు | कल की सेल नहीं लिखी
Tap to type | రాయడానికి నొక్కండి | लिखने के लिए दबाएँ
Stock count | స్టాక్ లెక్క | स्टॉक गिनती
Not counted yet | ఇంకా లెక్కించలేదు | अभी गिना नहीं
Ask for stock | స్టాక్ అడగండి | स्टॉक माँगें
My entries | నేను రాసినవి | मेरी एंट्री
My pay | నా జీతం | मेरी सैलरी
Sale by day | రోజువారీ సేల్ | दिन की सेल
Older days | పాత రోజులు | पुराने दिन
Stock I asked for | నేను అడిగిన స్టాక్ | मेरा माँगा स्टॉक
With Rahul | Rahul దగ్గర | Rahul के पास
With Praveen | Praveen దగ్గర | Praveen के पास
To check | చూడాలి | देखना बाकी
Pieces in the shop now, by category. | షాప్‌లో ఇప్పుడు ఉన్న పీసులు, రకం వారీగా. | दुकान में अभी के पीस, किस्म से।
Sale value ₹ | సేల్ మొత్తం ₹ | सेल की रकम ₹
No sale? | సేల్ లేదా? | सेल नहीं हुई?
Yes, no sale | అవును, సేల్ లేదు | हाँ, सेल नहीं
Type the pieces first. | ముందు పీసులు రాయండి. | पहले पीस लिखें।
No sale value | సేల్ మొత్తం లేదు | सेल की रकम नहीं
Save anyway | అయినా సేవ్ చేయండి | फिर भी सेव करें
Type it | రాయండి | लिखें
Type them | రాయండి | लिखें
No pieces | పీసులు లేవు | पीस नहीं
Saved on the phone, sending… | ఫోన్‌లో సేవ్ అయింది, పంపుతోంది… | फ़ोन में सेव हुआ, भेज रहे हैं…
Saved on the phone. Goes when the signal is back. | ఫోన్‌లో సేవ్ అయింది. సిగ్నల్ రాగానే వెళ్తుంది. | फ़ोन में सेव हुआ। सिग्नल आते ही जाएगा।
Base stock | బేస్ స్టాక్ | बेस स्टॉक
Check and send | చూసి పంపండి | देखकर भेजें
Use the suggestion | సూచన వాడండి | सुझाव लें
Filled in to bring the shop back to its base. Tap to change. | బేస్ స్టాక్ వరకు నింపాం. మార్చడానికి నొక్కండి. | बेस स्टॉक तक भर दिया। बदलने के लिए दबाएँ।
Tap a category and type the pieces. After the first count this fills itself in. | రకం నొక్కి పీసులు రాయండి. మొదటి లెక్క తర్వాత అదే నిండుతుంది. | किस्म दबाकर पीस लिखें। पहली गिनती के बाद अपने आप भरेगा।
Tap a category and type the pieces. | రకం నొక్కి పీసులు రాయండి. | किस्म दबाकर पीस लिखें।
Send to Rahul | Rahul కి పంపండి | Rahul को भेजें
Suggestion filled in. Check, then save. | సూచన నింపాం. చూసి సేవ్ చేయండి. | सुझाव भर दिया। देखकर सेव करें।
Nothing was changed. | ఏమీ మారలేదు. | कुछ नहीं बदला।
My pay needs the internet. Try again when the signal is back. | జీతం చూడటానికి నెట్ కావాలి. సిగ్నల్ వచ్చాక చేయండి. | सैलरी देखने के लिए नेट चाहिए। सिग्नल आने पर करें।
Salary | జీతం | सैलरी
Advance taken off | అడ్వాన్స్ కోత | एडवांस कटा
Salary paid | ఇచ్చిన జీతం | दी गई सैलरी
Incentive | ఇన్సెంటివ్ | इंसेंटिव
Incentive paid | ఇచ్చిన ఇన్సెంటివ్ | दिया गया इंसेंटिव
No pay slip for you in the app yet. Ask Praveen. | మీ పే స్లిప్ ఇంకా యాప్‌లో లేదు. Praveen ని అడగండి. | आपकी पे स्लिप अभी ऐप में नहीं। Praveen से पूछें।

Party statement | పార్టీ స్టేట్‌మెంట్ | पार्टी स्टेटमेंट
{n1} stores | {n1} స్టోర్లు | {n1} स्टोर
read only | చూడటానికే | सिर्फ़ देखने के लिए
Sold last 7 days | గత 7 రోజుల సేల్ | पिछले 7 दिन की सेल
Open requirements | కావాల్సినవి | बाकी ज़रूरतें
By store | స్టోర్ వారీగా | स्टोर के हिसाब से
no stock count yet | ఇంకా స్టాక్ లెక్క లేదు | अभी स्टॉक गिनती नहीं
None open. | ఏమీ లేవు. | कोई बाकी नहीं।

Leave | సెలవు | छुट्टी
My report | నా రిపోర్ట్ | मेरी रिपोर्ट
last week and this year | గత వారం, ఈ సంవత్సరం | पिछला हफ़्ता और यह साल
Ask for leave | సెలవు అడగండి | छुट्टी माँगें
First day | మొదటి రోజు | पहला दिन
Last day | చివరి రోజు | आखिरी दिन
Half day only | సగం రోజు మాత్రమే | सिर्फ़ आधा दिन
Kind of leave | సెలవు రకం | छुट्टी किस तरह की
Casual | సాధారణ | सामान्य
Sick | అనారోగ్యం | बीमारी
Reason, in a few words | కారణం, కొన్ని మాటల్లో | वजह, कुछ शब्दों में
Take back | వెనక్కి తీసుకోండి | वापस लें
Take it back? | వెనక్కి తీసుకోవాలా? | वापस लें?
This leave has not gone to the office yet. | ఈ సెలవు ఇంకా ఆఫీసుకు వెళ్ళలేదు. | यह छुट्टी अभी ऑफिस नहीं पहुँची।
Your request for leave is withdrawn. | మీ సెలవు అభ్యర్థన రద్దవుతుంది. | आपकी छुट्टी की अर्ज़ी वापस हो जाएगी।
Taking it back needs the internet. | వెనక్కి తీసుకోవడానికి ఇంటర్నెట్ కావాలి. | वापस लेने के लिए इंटरनेट चाहिए।
Taken back ✓ | వెనక్కి తీసుకున్నారు ✓ | वापस ले ली ✓
You have not asked for leave in the last 60 days. | గత 60 రోజుల్లో మీరు సెలవు అడగలేదు. | पिछले 60 दिन में आपने छुट्टी नहीं माँगी।
You are on leave today | ఈరోజు మీరు సెలవులో ఉన్నారు | आज आप छुट्टी पर हैं
No visits for you. Back on {x1}. | మీకు విజిట్లు లేవు. తిరిగి {x1}న. | आज कोई विज़िट नहीं। वापसी {x1} को।
Pick the dates. | తేదీలు ఎంచుకోండి. | तारीखें चुनें।
The last day is before the first day. | చివరి రోజు మొదటి రోజు కంటే ముందు ఉంది. | आखिरी दिन पहले दिन से पहले है।
Leave can be asked up to 7 days back only. | 7 రోజుల వెనక్కి వరకే సెలవు అడగవచ్చు. | छुट्टी सिर्फ़ 7 दिन पीछे तक की माँग सकते हैं।
That day is a Sunday. | ఆ రోజు ఆదివారం. | वह दिन रविवार है।
You already asked for leave on some of these days. | వీటిలో కొన్ని రోజులకు మీరు ఇప్పటికే సెలవు అడిగారు. | इनमें से कुछ दिनों की छुट्टी आप पहले ही माँग चुके हैं।
Sent for approval | ఆమోదం కోసం పంపాము | मंज़ूरी के लिए भेजा
Goes for approval when the signal is back | సిగ్నల్ వచ్చాక ఆమోదానికి వెళ్తుంది | सिग्नल आने पर मंज़ूरी के लिए जाएगा
Leave sent for approval ✓ | సెలవు ఆమోదం కోసం వెళ్ళింది ✓ | छुट्टी मंज़ूरी के लिए गई ✓
Working out your report… | మీ రిపోర్ట్ తయారవుతోంది… | आपकी रिपोर्ट बन रही है…
Your report comes the first time the phone is online. | ఫోన్ ఆన్‌లైన్‌కి వచ్చినప్పుడు మీ రిపోర్ట్ వస్తుంది. | फोन पहली बार ऑनलाइन होने पर रिपोर्ट आएगी।
No signal: this is the last report on the phone. | సిగ్నల్ లేదు: ఇది ఫోన్‌లో ఉన్న చివరి రిపోర్ట్. | सिग्नल नहीं: यह फोन की पिछली रिपोर्ट है।
Nothing in your report yet. | మీ రిపోర్ట్‌లో ఇంకా ఏమీ లేదు. | आपकी रिपोर्ट में अभी कुछ नहीं।
Week to {d1} | {d1} వరకు వారం | {d1} तक का हफ़्ता
from Pratham bills | Pratham బిల్లుల నుండి | Pratham के बिलों से
From Pratham bills | Pratham బిల్లుల నుండి | Pratham के बिलों से
This week | ఈ వారం | इस हफ़्ते
This month | ఈ నెల | इस महीने
This year | ఈ సంవత్సరం | इस साल
{n1}% of {n2} | {n2}లో {n1}% | {n2} का {n1}%
last year {n1} | గత సంవత్సరం {n1} | पिछले साल {n1}
Parties on a discount slab | డిస్కౌంట్ స్లాబ్‌లో ఉన్న పార్టీలు | छूट स्लैब वाली पार्टियाँ
My biggest parties | నా పెద్ద పార్టీలు | मेरी बड़ी पार्टियाँ
this week {n1} pcs | ఈ వారం {n1} పీసులు | इस हफ़्ते {n1} पीस
year {n1} pcs | సంవత్సరం {n1} పీసులు | साल में {n1} पीस
Promised earlier, no receipt in Pratham yet | ముందే మాట ఇచ్చారు, Prathamలో రసీదు ఇంకా లేదు | पहले वादा किया, Pratham में रसीद अभी नहीं
{n1} open | {n1} బాకీ | {n1} बाकी
for {d1} | {d1}కి | {d1} के लिए
{n1} was for {d1} | {n1}, {d1}కి మాట | {n1}, {d1} का वादा
`);
wOn();   // the page is there already (this file is read after it)
