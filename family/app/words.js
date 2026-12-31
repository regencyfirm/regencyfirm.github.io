/* The app's fixed words in Telugu and Hindi (31 Dec; the same engine as sales-app/words.js, kept apart so the two apps do not share a choice).
   English stays in the code; this file finds a word on the screen and shows it in the language picked on the first page, the sign-in page or
   under the three dots (kept on this phone). Names of people, papers, shelves and folders, the steps, notes and phone numbers stay as they were typed:
   they carry class="ndt" (or data-raw). A line of 'a · b · c' is looked up piece by piece. A word that is not in the list stays English.
   Add words: one line 'English | Telugu | Hindi'. {n1} = a figure, {d1} = a day (29 Dec), {x1} = anything. No name, number or paper of the family
   may ever stand in this file: it is published with the app. Loaded first. */
'use strict';
const W_L = [['en', 'English'], ['te', 'తెలుగు'], ['hi', 'हिन्दी']], W_D = new Map(), W_T = new Map(), W_C = new Map();
let wL = 'en'; try { wL = localStorage.getItem('rg_fm_lang') || 'en'; } catch (e) { /* private mode: English */ }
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
  root.querySelectorAll('[data-wl]').forEach(b => b.onclick = () => { if (b.dataset.wl === wL) return; wL = b.dataset.wl; W_C.clear(); try { localStorage.setItem('rg_fm_lang', wL); } catch (e) { /* this visit only */ } wEye.disconnect(); redo(); wOn(); });
}
document.head.insertAdjacentHTML('beforeend', '<style>.wbr{margin:0 0 14px}textarea.in{font-family:inherit}' +
  'html:lang(te) body,html:lang(hi) body{line-height:1.45}html:lang(te) :is(h1,h2,h3,.top .t b),html:lang(hi) :is(h1,h2,h3,.top .t b){font-family:Newsreader,"Noto Sans Telugu","Noto Sans Devanagari","Nirmala UI",sans-serif;line-height:1.4;letter-spacing:0}' +   // room for the signs above and below the letters
  'html:lang(te) :is(.top .t b,.top .t .lg),html:lang(hi) :is(.top .t b,.top .t .lg){font-size:16px;line-height:1.25;white-space:normal}html:lang(te) :is(.btn,.tl,.du,.nav button,.seg button),html:lang(hi) :is(.btn,.tl,.du,.nav button,.seg button){line-height:1.35;overflow-wrap:anywhere}</style>');

wAdd(`
Home | హోమ్ | होम
Papers | పేపర్లు | काग़ज़
Renewals | రెన్యువల్స్ | रिन्यूअल
Guide | గైడ్ | गाइड
More | మరిన్ని | और
Back | వెనక్కి | वापस
Close | మూసేయండి | बंद करें
Text size | అక్షరాల సైజు | अक्षरों का साइज़
Normal text | మామూలు అక్షరాలు | सामान्य अक्षर
Larger text | పెద్ద అక్షరాలు | बड़े अक्षर
Language | భాష | भाषा
Family | కుటుంబం | परिवार
Owner | ఓనర్ | मालिक
Family papers | కుటుంబ పేపర్లు | परिवार के काग़ज़
Find a paper | పేపర్ వెతకండి | काग़ज़ ढूँढें
Add a paper | పేపర్ జోడించండి | काग़ज़ जोड़ें
If something happens | ఏదైనా జరిగితే | कुछ हो जाए तो
Needs attention | చూడాల్సినవి | ध्यान दें
All dates | అన్ని తేదీలు | सभी तारीखें
Pinned | పిన్ చేసినవి | पिन किए हुए
Opened lately | ఈమధ్య తెరిచినవి | हाल में खोले
{n1} papers | {n1} పేపర్లు | {n1} काग़ज़
{n1} paper | {n1} పేపర్ | {n1} काग़ज़
{x1}, {n1} papers | {x1}, {n1} పేపర్లు | {x1}, {n1} काग़ज़
{x1}, {n1} paper | {x1}, {n1} పేపర్ | {x1}, {n1} काग़ज़
{n1} shelves | {n1} షెల్ఫ్‌లు | {n1} शेल्फ़
{n1} found | {n1} దొరికాయి | {n1} मिले
Nothing by that name. | ఆ పేరుతో ఏదీ లేదు. | इस नाम से कुछ नहीं मिला।
Type more to narrow it down. | ఇంకొంచెం టైప్ చేయండి, తక్కువ వస్తాయి. | थोड़ा और लिखें, सूची छोटी होगी।
Name, person or folder | పేరు, మనిషి లేదా ఫోల్డర్ | नाम, व्यक्ति या फ़ोल्डर
No papers yet. | ఇంకా పేపర్లు లేవు. | अभी कोई काग़ज़ नहीं।
This shelf is empty. | ఈ షెల్ఫ్ ఖాళీగా ఉంది. | यह शेल्फ़ खाली है।
scan | స్కాన్ | स्कैन
Pin to Home | హోమ్‌లో పిన్ చేయండి | होम पर पिन करें
Unpin | పిన్ తీసేయండి | पिन हटाएँ
Pinned to Home | హోమ్‌లో పిన్ అయింది | होम पर पिन हो गया
Unpinned | పిన్ తీసేశాం | पिन हट गया
Could not pin | పిన్ కాలేదు | पिन नहीं हुआ
Pins change when the phone is online | నెట్ ఉన్నప్పుడే పిన్ మారుతుంది | पिन नेट होने पर ही बदलता है
Overdue | గడువు దాటింది | तारीख निकल गई
Overdue since {d1} | {d1} నుంచి గడువు దాటింది | {d1} से तारीख निकली हुई
Due today | ఈ రోజే గడువు | आज आख़िरी दिन
Due in {n1} day | {n1} రోజులో గడువు | {n1} दिन में
Due in {n1} days | {n1} రోజుల్లో గడువు | {n1} दिन में
Due {d1} | గడువు {d1} | तारीख {d1}
repeats yearly | ప్రతి సంవత్సరం | हर साल
repeats every {n1} years | {n1} సంవత్సరాలకోసారి | हर {n1} साल
repeats monthly | ప్రతి నెల | हर महीने
repeats quarterly | మూడు నెలలకోసారి | हर तीन महीने
repeats half-yearly | ఆరు నెలలకోసారి | हर छह महीने
Next {n1} days | రాబోయే {n1} రోజులు | अगले {n1} दिन
Later | తర్వాత | बाद में
No date yet | ఇంకా తేదీ లేదు | अभी तारीख नहीं
No renewal dates yet. | ఇంకా రెన్యువల్ తేదీలు లేవు. | अभी कोई रिन्यूअल तारीख नहीं।
Dates only: no numbers kept | తేదీలు మాత్రమే, నంబర్లు ఉండవు | सिर्फ़ तारीखें, कोई नंबर नहीं
List as of today, {x1} | లిస్ట్ ఈ రోజు {x1} నాటిది | सूची आज {x1} की है
List as of {d1}, {x1} | లిస్ట్ {d1}, {x1} నాటిది | सूची {d1}, {x1} की है
Refresh | రిఫ్రెష్ | रिफ़्रेश
Refreshing… | తెస్తోంది… | ला रहे हैं…
Offline | నెట్ లేదు | नेट नहीं
No list on this phone yet | ఈ ఫోన్‌లో ఇంకా లిస్ట్ లేదు | इस फ़ोन पर अभी सूची नहीं
Bringing the list onto this phone… | లిస్ట్ ఈ ఫోన్‌కు వస్తోంది… | सूची इस फ़ोन पर आ रही है…
No internet. The list comes the first time the phone is online. | నెట్ లేదు. ఫోన్‌లో నెట్ రాగానే లిస్ట్ వస్తుంది. | नेट नहीं है। फ़ोन पर नेट आते ही सूची आएगी।
No internet: showing the list kept on this phone | నెట్ లేదు: ఫోన్‌లో ఉన్న లిస్ట్ చూపిస్తోంది | नेट नहीं: फ़ोन पर रखी सूची दिख रही है
No internet just now. | ఇప్పుడు నెట్ లేదు. | अभी नेट नहीं है।
You keep the dates here; opening papers is for the family only. | మీరు ఇక్కడ తేదీలు చూసుకుంటారు; పేపర్లు కుటుంబం మాత్రమే తెరవగలరు. | आप यहाँ तारीखें सँभालते हैं; काग़ज़ सिर्फ़ परिवार खोल सकता है।
Opening papers is for the family only | పేపర్లు కుటుంబం మాత్రమే తెరవగలరు | काग़ज़ सिर्फ़ परिवार खोल सकता है
The guide opens when the signal is back. | సిగ్నల్ వచ్చాక గైడ్ తెరుచుకుంటుంది. | सिग्नल आने पर गाइड खुलेगी।
Checked. It opens from Drive with your own Google account. | సరిచూసింది. మీ సొంత Google అకౌంట్‌తో Drive నుంచి తెరుచుకుంటుంది. | जाँच हो गई। यह आपके अपने Google अकाउंट से Drive में खुलेगा।
Open from Drive | Drive నుంచి తెరవండి | Drive से खोलें
ID papers open after the phone's fingerprint / face check | ఫోన్ వేలిముద్ర / ముఖం సరిచూశాకే ID పేపర్లు తెరుచుకుంటాయి | ID काग़ज़ फ़ोन के फ़िंगरप्रिंट / चेहरे की जाँच के बाद खुलते हैं
Regency Family | Regency Family | Regency Family
The family's papers and dates | కుటుంబ పేపర్లు, తేదీలు | परिवार के काग़ज़ और तारीखें
Sign in | సైన్ ఇన్ | साइन इन
Signing in… | సైన్ ఇన్ అవుతోంది… | साइन इन हो रहा है…
Login ID | లాగిన్ ID | लॉगिन ID
Sign-in failed. | సైన్ ఇన్ కాలేదు. | साइन इन नहीं हुआ।
No internet. Signing in needs the internet once. | నెట్ లేదు. సైన్ ఇన్‌కు ఒక్కసారి నెట్ కావాలి. | नेट नहीं है। साइन इन के लिए एक बार नेट चाहिए।
No answer just now. Tap Sign in again. | ఇప్పుడు జవాబు రాలేదు. సైన్ ఇన్ మళ్లీ నొక్కండి. | अभी जवाब नहीं आया। साइन इन फिर दबाएँ।
Please sign in again. | మళ్లీ సైన్ ఇన్ చేయండి. | फिर से साइन इन करें।
Not used for 5 days: this phone forgot the list. Please sign in again. | 5 రోజులు వాడలేదు: ఈ ఫోన్ లిస్ట్‌ను తీసేసింది. మళ్లీ సైన్ ఇన్ చేయండి. | 5 दिन इस्तेमाल नहीं हुआ: इस फ़ोन से सूची हट गई। फिर से साइन इन करें।
Please sign in again. What was still waiting to be sent is deleted: add it again. | మళ్లీ సైన్ ఇన్ చేయండి. పంపాల్సినవి తొలగిపోయాయి: మళ్లీ జోడించండి. | फिर से साइन इन करें। जो भेजना बाकी था वह हट गया: फिर से जोड़ें।
Not used for 5 days: this phone forgot the list. Please sign in again. What was still waiting to be sent is deleted: add it again. | 5 రోజులు వాడలేదు: ఈ ఫోన్ లిస్ట్‌ను తీసేసింది. మళ్లీ సైన్ ఇన్ చేయండి. పంపాల్సినవి తొలగిపోయాయి: మళ్లీ జోడించండి. | 5 दिन इस्तेमाल नहीं हुआ: इस फ़ोन से सूची हट गई। फिर से साइन इन करें। जो भेजना बाकी था वह हट गया: फिर से जोड़ें।
Signed out. Nothing of the family's is left on this phone. | సైన్ అవుట్ అయింది. కుటుంబానికి చెందినది ఏదీ ఈ ఫోన్‌లో లేదు. | साइन आउट हो गया। परिवार का कुछ भी इस फ़ोन पर नहीं बचा।
Sign out | సైన్ అవుట్ | साइन आउट
Sign out now? | ఇప్పుడే సైన్ అవుట్ చేయాలా? | अभी साइन आउट करें?
Stay | ఉండండి | रुकें
{n1} still waiting to be sent. Signing out deletes it from this phone. | {n1} ఇంకా పంపాలి. సైన్ అవుట్ చేస్తే అది ఈ ఫోన్ నుంచి తొలగిపోతుంది. | {n1} भेजना बाकी है। साइन आउट करने पर वह इस फ़ोन से हट जाएगा।
{n1} still waiting to be sent. Signing out deletes them from this phone. | {n1} ఇంకా పంపాలి. సైన్ అవుట్ చేస్తే అవి ఈ ఫోన్ నుంచి తొలగిపోతాయి. | {n1} भेजने बाकी हैं। साइन आउट करने पर वे इस फ़ोन से हट जाएँगे।
app {x1} | యాప్ {x1} | ऐप {x1}
Refresh the list | లిస్ట్ రిఫ్రెష్ చేయండి | सूची रिफ़्रेश करें
Reads the BOSS Personal folders again | BOSS Personal ఫోల్డర్లు మళ్లీ చదువుతుంది | BOSS Personal फ़ोल्डर फिर से पढ़ता है
Open the full family page | పూర్తి కుటుంబ పేజీ తెరవండి | पूरा परिवार पेज खोलें
To sort, rename, the PDF | సర్దడం, పేరు మార్చడం, PDF | छाँटना, नाम बदलना, PDF
This phone keeps only names, dates and whom to call. It forgets everything on Sign out, or after 5 days without use. | ఈ ఫోన్‌లో పేర్లు, తేదీలు, ఎవరికి ఫోన్ చేయాలో మాత్రమే ఉంటాయి. సైన్ అవుట్ చేసినా, 5 రోజులు వాడకపోయినా అన్నీ తొలగిపోతాయి. | इस फ़ोन पर सिर्फ़ नाम, तारीखें और किसे फ़ोन करना है रहता है। साइन आउट करने पर या 5 दिन इस्तेमाल न होने पर सब हट जाता है।
Open the app once with internet, then papers can be added even without it. | ఒక్కసారి నెట్‌తో యాప్ తెరవండి, తర్వాత నెట్ లేకపోయినా పేపర్లు జోడించవచ్చు. | एक बार नेट के साथ ऐप खोलें, फिर बिना नेट के भी काग़ज़ जोड़ सकते हैं।
Photo of the paper, flat and in good light | పేపర్‌ను చదునుగా పెట్టి, మంచి వెలుతురులో ఫోటో | काग़ज़ सीधा रखें, अच्छी रोशनी में फ़ोटो
Take a photo | ఫోటో తీయండి | फ़ोटो लें
Choose a file | ఫైల్ ఎంచుకోండి | फ़ाइल चुनें
+ Next page | + తర్వాతి పేజీ | + अगला पेज
Take the file out | ఫైల్ తీసేయండి | फ़ाइल हटाएँ
Take page {n1} out | {n1}వ పేజీ తీసేయండి | पेज {n1} हटाएँ
{n1} page | {n1} పేజీ | {n1} पेज
{n1} pages | {n1} పేజీలు | {n1} पेज
What is it? | ఇది ఏమిటి? | यह क्या है?
Pick one | ఒకటి ఎంచుకోండి | एक चुनें
Whose is it? | ఇది ఎవరిది? | यह किसका है?
Name | పేరు | नाम
if you like | కావాలంటే | चाहें तो
e.g. Car insurance | ఉదా. కారు ఇన్సూరెన్స్ | जैसे कार बीमा
Add to the family papers | కుటుంబ పేపర్లలో చేర్చండి | परिवार के काग़ज़ों में जोड़ें
Adding… | చేరుస్తోంది… | जोड़ रहे हैं…
The picture leaves this phone once it is filed. | పేపర్ చేరాక ఫోటో ఈ ఫోన్ నుంచి తొలగిపోతుంది. | जुड़ जाने पर फ़ोटो इस फ़ोन से हट जाती है।
ID card / passport | ID కార్డ్ / పాస్‌పోర్ట్ | ID कार्ड / पासपोर्ट
Medical | వైద్యం | इलाज
Insurance | ఇన్సూరెన్స్ | बीमा
Property / land | ఆస్తి / భూమి | प्रॉपर्टी / ज़मीन
Bank / investments | బ్యాంక్ / పెట్టుబడులు | बैंक / निवेश
Tax / ITR | పన్ను / ITR | टैक्स / ITR
Receipt / bill | రసీదు / బిల్లు | रसीद / बिल
Education / certificates | చదువు / సర్టిఫికెట్లు | पढ़ाई / सर्टिफ़िकेट
Not sure | తెలియదు | पता नहीं
IDs | ID పేపర్లు | ID काग़ज़
Property tax | ఆస్తి పన్ను | प्रॉपर्टी टैक्स
Property | ఆస్తి | प्रॉपर्टी
Bank | బ్యాంక్ | बैंक
Investments | పెట్టుబడులు | निवेश
Tax | పన్ను | टैक्स
Travel | ప్రయాణం | यात्रा
Bills | బిల్లులు | बिल
Education | చదువు | पढ़ाई
Vehicle | వాహనం | गाड़ी
Credit card | క్రెడిట్ కార్డ్ | क्रेडिट कार्ड
Business | బిజినెస్ | बिज़नेस
Other | ఇతర | अन्य
This photo could not be opened. Take it again. | ఈ ఫోటో తెరుచుకోలేదు. మళ్లీ తీయండి. | यह फ़ोटो नहीं खुली। फिर से लें।
A PDF is added by itself, one at a time | PDF విడిగా, ఒక్కొక్కటే చేర్చండి | PDF अलग से, एक-एक करके जोड़ें
That file is too big: 15 MB at most | ఫైల్ చాలా పెద్దది: 15 MB వరకే | फ़ाइल बहुत बड़ी है: ज़्यादा से ज़्यादा 15 MB
{n1} pages at most | {n1} పేజీల వరకే | ज़्यादा से ज़्यादा {n1} पेज
Too many pages for one go: add them in two parts | ఒకేసారి చాలా పేజీలు: రెండు భాగాలుగా చేర్చండి | एक बार में बहुत पेज हैं: दो हिस्सों में जोड़ें
Getting the page ready… | పేజీ సిద్ధమవుతోంది… | पेज तैयार हो रहा है…
Pick what it is | అది ఏమిటో ఎంచుకోండి | यह क्या है, चुनें
Pick whose it is | అది ఎవరిదో ఎంచుకోండి | यह किसका है, चुनें
Leave the long number out of the name | పేరులో పెద్ద నంబర్ వద్దు | नाम में लंबा नंबर न लिखें
Leave the number out: say what the paper is | నంబర్ వద్దు: అది ఏ పేపరో రాయండి | नंबर न लिखें: कौन सा काग़ज़ है, यह लिखें
Could not add it | చేర్చలేకపోయాం | नहीं जुड़ा
Leave without adding? | చేర్చకుండా వెళ్లాలా? | बिना जोड़े जाएँ?
The photo is not kept. | ఫోటో ఉండదు. | फ़ोटो नहीं रखी जाएगी।
Leave | వెళ్లండి | जाएँ
Kept on this phone. It goes by itself when there is internet. | ఈ ఫోన్‌లో ఉంది. నెట్ వచ్చాక తానే వెళ్తుంది. | इस फ़ोन पर रखा है। नेट आते ही अपने आप जाएगा।
Sending… | పంపుతోంది… | भेज रहे हैं…
Sending {n1} papers… | {n1} పేపర్లు పంపుతోంది… | {n1} काग़ज़ भेज रहे हैं…
Sending {n1} paper… | {n1} పేపర్ పంపుతోంది… | {n1} काग़ज़ भेज रहे हैं…
Sending {n1} things… | {n1} పంపుతోంది… | {n1} चीज़ें भेज रहे हैं…
Sending {n1} thing… | {n1} పంపుతోంది… | {n1} चीज़ भेज रहे हैं…
{n1} papers waiting for internet | {n1} పేపర్లు నెట్ కోసం ఆగి ఉన్నాయి | {n1} काग़ज़ नेट के इंतज़ार में
{n1} paper waiting for internet | {n1} పేపర్ నెట్ కోసం ఆగి ఉంది | {n1} काग़ज़ नेट के इंतज़ार में
{n1} things waiting for internet | {n1} నెట్ కోసం ఆగి ఉన్నాయి | {n1} चीज़ें नेट के इंतज़ार में
{n1} thing waiting for internet | {n1} నెట్ కోసం ఆగి ఉంది | {n1} चीज़ नेट के इंतज़ार में
Waiting for internet | నెట్ కోసం ఆగి ఉంది | नेट का इंतज़ार
{n1} not added: tap to see why | {n1} చేరలేదు: ఎందుకో చూడటానికి నొక్కండి | {n1} नहीं जुड़े: कारण देखने के लिए दबाएँ
Waiting on this phone | ఈ ఫోన్‌లో ఆగి ఉన్నవి | इस फ़ोन पर रुके हुए
Each goes by itself when the app is open with internet. Then the picture is deleted here. | యాప్ తెరిచి నెట్ ఉంటే తానే వెళ్తుంది. తర్వాత ఫోటో ఇక్కడ తొలగిపోతుంది. | ऐप खुला हो और नेट हो तो अपने आप जाता है। फिर फ़ोटो यहाँ से हट जाती है।
Try again | మళ్లీ ప్రయత్నించండి | फिर कोशिश करें
Delete | తొలగించండి | हटाएँ
Sure? | ఖాయమా? | पक्का?
It is being sent just now | ఇప్పుడే వెళ్తోంది | अभी भेजा जा रहा है
Deleted from this phone | ఈ ఫోన్ నుంచి తొలగించాం | इस फ़ोन से हटा दिया
The picture is no longer on this phone. Add it again. | ఫోటో ఇప్పుడు ఈ ఫోన్‌లో లేదు. మళ్లీ జోడించండి. | फ़ोटो अब इस फ़ोन पर नहीं है। फिर से जोड़ें।
Filed. Avinash puts it on the right shelf. | చేరింది. అవినాష్ సరైన షెల్ఫ్‌లో పెడతారు. | जुड़ गया। अविनाश इसे सही शेल्फ़ में रखेंगे।
Filed in {x1} | {x1} లో చేరింది | {x1} में जुड़ गया
Works without internet | నెట్ లేకపోయినా పనిచేస్తుంది | बिना नेट के भी चलता है
Call first | ముందుగా ఫోన్ చేయండి | पहले फ़ोन करें
Call {x1} | {x1} కి ఫోన్ | {x1} पर फ़ोन
Then {x1} | తర్వాత {x1} | फिर {x1}
and {n1} more, in this order | ఇంకా {n1} మంది, ఈ వరుసలో | और {n1} लोग, इसी क्रम में
{n1} people, in this order | {n1} మంది, ఈ వరుసలో | {n1} लोग, इसी क्रम में
Nobody is on the list yet. | లిస్ట్‌లో ఇంకా ఎవరూ లేరు. | सूची में अभी कोई नहीं।
What to do | ఏం చేయాలి | क्या करना है
Step by step | ఒక్కొక్క అడుగు | एक-एक कदम
All {n1} steps | మొత్తం {n1} అడుగులు | सभी {n1} कदम
{n1} steps | {n1} అడుగులు | {n1} कदम
{n1} paper for this › | దీనికి {n1} పేపర్ › | इसके लिए {n1} काग़ज़ ›
{n1} papers for this › | దీనికి {n1} పేపర్లు › | इसके लिए {n1} काग़ज़ ›
Papers for this step | ఈ అడుగుకు పేపర్లు | इस कदम के काग़ज़
Where things are | ఏవి ఎక్కడ ఉన్నాయి | चीज़ें कहाँ हैं
Every paper | ప్రతి పేపర్ | हर काग़ज़
{n1} papers, by what they are | {n1} పేపర్లు, రకాల వారీగా | {n1} काग़ज़, किस्म के हिसाब से
{n1} papers, person by person | {n1} పేపర్లు, మనిషి వారీగా | {n1} काग़ज़, हर व्यक्ति के
{n1} paper, person by person | {n1} పేపర్, మనిషి వారీగా | {n1} काग़ज़, हर व्यक्ति के
Tap a kind | ఒక రకం నొక్కండి | एक किस्म दबाएँ
Banks and policies | బ్యాంకులు, పాలసీలు | बैंक और पॉलिसी
{n1}, with the nominee | {n1}, నామినీతో | {n1}, नॉमिनी के साथ
Numbers are never kept on the phone | నంబర్లు ఫోన్‌లో ఎప్పుడూ ఉండవు | नंबर फ़ोन पर कभी नहीं रहते
Nominee: {x1} | నామినీ: {x1} | नॉमिनी: {x1}
Will and nominations | వీలునామా, నామినేషన్లు | वसीयत और नॉमिनेशन
Phone, e-mail and other accounts | ఫోన్, ఇ-మెయిల్, ఇతర అకౌంట్లు | फ़ोन, ई-मेल और दूसरे अकाउंट
Phone, e-mail, accounts | ఫోన్, ఇ-మెయిల్, అకౌంట్లు | फ़ोन, ई-मेल, अकाउंट
No passwords anywhere | పాస్‌వర్డ్‌లు ఎక్కడా లేవు | पासवर्ड कहीं नहीं
Recovery details: {x1} | తిరిగి పొందే వివరాలు: {x1} | वापस पाने की जानकारी: {x1}
The first week | మొదటి వారం | पहला हफ़्ता
The family | కుటుంబం | परिवार
Nothing here yet. | ఇక్కడ ఇంకా ఏమీ లేదు. | यहाँ अभी कुछ नहीं।
The first 150. Find the others in Papers. | మొదటి 150. మిగతావి పేపర్లలో వెతకండి. | पहले 150। बाकी काग़ज़ में ढूँढें।
This page is not open for you. | ఈ పేజీ మీకు తెరవలేదు. | यह पेज आपके लिए नहीं खुला है।
It comes onto this phone the first time the app is open with internet. | నెట్‌తో మొదటిసారి యాప్ తెరిచినప్పుడు ఇది ఈ ఫోన్‌కు వస్తుంది. | नेट के साथ पहली बार ऐप खुलने पर यह इस फ़ोन पर आएगा।
Your draft: the family sees it once you approve it on the full page. | మీ డ్రాఫ్ట్: పూర్తి పేజీలో మీరు ఓకే చేశాకే కుటుంబానికి కనిపిస్తుంది. | आपका ड्राफ़्ट: पूरे पेज पर आपकी मंज़ूरी के बाद ही परिवार को दिखेगा।
Can’t find a paper? Ask Avinash | పేపర్ దొరకలేదా? అవినాష్‌ని అడగండి | काग़ज़ नहीं मिला? अविनाश से पूछें
{n1} waiting | {n1} ఆగి ఉన్నాయి | {n1} बाकी
Ask Avinash for a paper | అవినాష్‌ని పేపర్ అడగండి | अविनाश से काग़ज़ माँगें
He allows it with one tap. It then waits for you under Pinned. | ఆయన ఒక్క నొక్కుతో అనుమతిస్తారు. తర్వాత 'పిన్ చేసినవి'లో కనిపిస్తుంది. | वे एक टैप से अनुमति देते हैं। फिर वह 'पिन किए हुए' में मिलेगा।
Which paper? | ఏ పేపర్? | कौन सा काग़ज़?
Ask | అడగండి | पूछें
Asked before | ఇంతకు ముందు అడిగినవి | पहले पूछे हुए
Waiting | ఆగి ఉంది | इंतज़ार में
Allowed | అనుమతించారు | अनुमति मिली
Open it | తెరవండి | खोलें
Asked Avinash | అవినాష్‌ని అడిగాం | अविनाश से पूछ लिया
Write which paper you need | ఏ పేపర్ కావాలో రాయండి | कौन सा काग़ज़ चाहिए, लिखें
It goes to Avinash when there is internet | నెట్ వచ్చాక అవినాష్‌కి వెళ్తుంది | नेट आने पर अविनाश को जाएगा
Remind me | గుర్తు చేయండి | याद दिलाएँ
Remind me: {x1} | గుర్తు చేయండి: {x1} | याद दिलाएँ: {x1}
When | ఎప్పుడు | कब
1 month before | 1 నెల ముందు | 1 महीना पहले
1 week before | 1 వారం ముందు | 1 हफ़्ता पहले
On the day | ఆ రోజే | उसी दिन
Tomorrow | రేపు | कल
Put it in my calendar | నా క్యాలెండర్‌లో పెట్టండి | मेरे कैलेंडर में डालें
Use Google Calendar | Google Calendar వాడండి | Google Calendar में डालें
Only this title and the date go there. | ఈ పేరు, తేదీ మాత్రమే అక్కడికి వెళ్తాయి. | सिर्फ़ यह नाम और तारीख वहाँ जाते हैं।
Open the file: your calendar adds the date | ఫైల్ తెరవండి: క్యాలెండర్ తేదీని చేర్చుకుంటుంది | फ़ाइल खोलें: कैलेंडर तारीख जोड़ लेगा
`);
wOn();   // the page is there already (this file is read after it)
