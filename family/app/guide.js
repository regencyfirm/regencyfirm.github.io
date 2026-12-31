/* The Guide of each screen (owner 30 Dec): 3 to 5 plain lines on how to use the screen that is open.
   Read only when somebody taps Guide on the top bar (app.js), so it costs nothing at the start; kept with the app for days without signal.
   A new screen: one entry below, and its name in gdKey(). *Word* = the name on a button. Its Telugu and Hindi stand at the end of this file. */
'use strict';
const GD = {
  signin: ['First time: the login ID and PIN are in the WhatsApp message from Avinash. After that, use your own PIN.', 'Tap *Sign in*. You need the internet only this once.', 'Letters too small? Tap *Larger text* below.', 'PIN forgotten? Ask Avinash for a new one.'],
  home: ['Tap *Find a paper* and type a name, for example passport or car.', 'Tap a paper to open it. It opens in Google Drive, with your own Google account.', 'A red or orange date needs doing: a renewal that is over or near.', 'Tap the star beside a paper to keep it here on Home.', '*If something happens* shows whom to call and what to do.'],
  papers: ['Type a name, a person or a folder on top.', 'Or tap a shelf to see what is in it. The figure is how many papers it holds.', 'Tap a paper to open it in Google Drive. It asks for access? Pick your own Google account there, top right.', 'Can\'t find it? *Ask Avinash* at the bottom.'],
  shelf: ['Every paper on this shelf, folder by folder.', 'Tap a paper to open it in Google Drive.', 'Tap the star to keep it on Home.', 'ID papers ask for your fingerprint first.'],
  dates: ['Every renewal and expiry date, the soonest first.', 'Red = the date is over. Orange = it is near.', 'Tap a paper to open it. Tap the bell to put the date in your own calendar.', 'Dates are changed in the Regency app (Expiry reminders), by Avinash or Mahesh.'],
  add: ['Lay the paper flat in good light and tap *Take a photo*.', 'More pages? Tap *+ Next page*.', 'Pick what it is and whose it is.', 'Tap *Add to the family papers*. Without internet it waits and goes by itself.'],
  sos: ['Call the first person on top. The others come after, in order.', 'Then do the steps one by one.', '*Where things are* leads to every paper, bank and policy.', 'This page works without internet. Only the papers need it.'],
  sub: ['Read from the top: the most important comes first.', 'Tap a line with an arrow to go further.', 'Tap a paper to open it in Google Drive.', 'The arrow at the top left takes you back.']
};
const gdKey = () => !S.sess ? 'signin' : S.tab === 'papers' && S.shelf != null ? 'shelf' : S.tab === 'sos' && S.sub ? 'sub' : fsOn() ? fsNow().g : S.tab;
document.head.insertAdjacentHTML('beforeend', '<style>.gdl{list-style:none;counter-reset:g;margin:12px 0 4px;padding:0}.gdl li{counter-increment:g;position:relative;padding:10px 0 10px 40px;border-top:1px solid var(--line);font-size:15px;line-height:1.45}.gdl li:first-child{border-top:0}.gdl li::before{content:counter(g);position:absolute;left:0;top:8px;width:28px;height:28px;border-radius:50%;background:#ecebf8;color:var(--navy);font-weight:700;font-size:14px;display:grid;place-items:center}</style>');
function gdOpen() {
  const u = S.sess && S.sess.user, no = u && D().noOpen; let L = GD[gdKey()] || GD.home;   // Mahesh and Alisha keep the dates: no star, and papers do not open for them
  if (u && u.mgr) L = L.filter(l => !/star/.test(l)); if (no) L = L.filter(l => !/fingerprint/.test(l)).map(l => /^Tap a paper to open it( in|\. It)/.test(l) ? 'You keep the dates here. Opening papers is for the family only.' : l);
  modal('<h2>How to use this screen</h2><ol class="gdl" data-raw>' + L.map(l => '<li>' + esc(w(l)).replace(/\*([^*]+)\*/g, '<b>$1</b>') + '</li>').join('') + '</ol><div class="acts"><button type="button" class="btn" data-c>Close</button></div>', (m, close) => { m.querySelector('[data-c]').onclick = close; });
}
wAdd(`
How to use this screen | ఈ స్క్రీన్ ఎలా వాడాలి | इस स्क्रीन का इस्तेमाल
First time: the login ID and PIN are in the WhatsApp message from Avinash. After that, use your own PIN. | మొదటిసారి: లాగిన్ ID, PIN అవినాష్ పంపిన WhatsApp మెసేజ్‌లో ఉన్నాయి. తర్వాత మీ సొంత PIN వాడండి. | पहली बार: लॉगिन ID और PIN अविनाश के WhatsApp मैसेज में हैं। उसके बाद अपना PIN लिखें।
Tap *Sign in*. You need the internet only this once. | *సైన్ ఇన్* నొక్కండి. నెట్ ఈ ఒక్కసారే కావాలి. | *साइन इन* दबाएँ। नेट सिर्फ़ इसी बार चाहिए।
Letters too small? Tap *Larger text* below. | అక్షరాలు చిన్నగా ఉన్నాయా? కింద *పెద్ద అక్షరాలు* నొక్కండి. | अक्षर छोटे हैं? नीचे *बड़े अक्षर* दबाएँ।
PIN forgotten? Ask Avinash for a new one. | PIN మర్చిపోయారా? అవినాష్‌ని కొత్తది అడగండి. | PIN भूल गए? अविनाश से नया माँगें।
Tap *Find a paper* and type a name, for example passport or car. | *పేపర్ వెతకండి* నొక్కి ఒక పేరు టైప్ చేయండి, ఉదాహరణకు passport లేదా car. | *काग़ज़ ढूँढें* दबाएँ और नाम लिखें, जैसे passport या car।
Tap a paper to open it. It opens in Google Drive, with your own Google account. | పేపర్ నొక్కితే తెరుచుకుంటుంది, Google Driveలో, మీ సొంత Google అకౌంట్‌తో. | काग़ज़ दबाएँ, वह खुल जाएगा: Google Drive में, आपके अपने Google अकाउंट से।
A red or orange date needs doing: a renewal that is over or near. | ఎరుపు లేదా ఆరెంజ్ తేదీ చూడాల్సినది: గడువు దాటింది లేదా దగ్గరలో ఉంది. | लाल या नारंगी तारीख पर काम बाकी है: तारीख निकल गई या पास है।
Tap the star beside a paper to keep it here on Home. | పేపర్ పక్కన నక్షత్రం నొక్కితే అది ఇక్కడ హోమ్‌లో ఉంటుంది. | काग़ज़ के पास का तारा दबाएँ, वह यहीं होम पर रहेगा।
*If something happens* shows whom to call and what to do. | *ఏదైనా జరిగితే* లో ఎవరికి ఫోన్ చేయాలో, ఏం చేయాలో ఉంటుంది. | *कुछ हो जाए तो* में किसे फ़ोन करें और क्या करें, लिखा है।
Type a name, a person or a folder on top. | పైన పేరు, మనిషి లేదా ఫోల్డర్ టైప్ చేయండి. | ऊपर नाम, व्यक्ति या फ़ोल्डर लिखें।
Or tap a shelf to see what is in it. The figure is how many papers it holds. | లేదా ఒక షెల్ఫ్ నొక్కి అందులో ఏముందో చూడండి. అంకె అంటే ఎన్ని పేపర్లో. | या कोई शेल्फ़ दबाकर देखें उसमें क्या है। अंक मतलब कितने काग़ज़।
Tap a paper to open it in Google Drive. It asks for access? Pick your own Google account there, top right. | పేపర్ నొక్కితే Google Driveలో తెరుచుకుంటుంది. access అడిగితే అక్కడ పైన కుడివైపు మీ సొంత Google అకౌంట్ ఎంచుకోండి. | काग़ज़ दबाएँ, वह Google Drive में खुलेगा। access माँगे तो वहाँ ऊपर दाईं ओर अपना Google अकाउंट चुनें।
Can't find it? *Ask Avinash* at the bottom. | దొరకలేదా? కింద *అవినాష్‌ని అడగండి*. | नहीं मिला? नीचे *अविनाश से पूछें*।
Every paper on this shelf, folder by folder. | ఈ షెల్ఫ్‌లో ప్రతి పేపర్, ఫోల్డర్ వారీగా. | इस शेल्फ़ का हर काग़ज़, फ़ोल्डर के हिसाब से।
Tap a paper to open it in Google Drive. | పేపర్ నొక్కితే Google Driveలో తెరుచుకుంటుంది. | काग़ज़ दबाएँ, वह Google Drive में खुलेगा।
Tap the star to keep it on Home. | నక్షత్రం నొక్కితే హోమ్‌లో ఉంటుంది. | तारा दबाएँ, वह होम पर रहेगा।
ID papers ask for your fingerprint first. | ID పేపర్లు ముందుగా మీ వేలిముద్ర అడుగుతాయి. | ID काग़ज़ पहले आपका फ़िंगरप्रिंट माँगते हैं।
Every renewal and expiry date, the soonest first. | ప్రతి రెన్యువల్, గడువు తేదీ; దగ్గరిది ముందు. | हर रिन्यूअल और आख़िरी तारीख, सबसे पास वाली पहले।
Red = the date is over. Orange = it is near. | ఎరుపు = తేదీ దాటింది. ఆరెంజ్ = దగ్గరలో ఉంది. | लाल = तारीख निकल गई। नारंगी = पास है।
Tap a paper to open it. Tap the bell to put the date in your own calendar. | పేపర్ నొక్కితే తెరుచుకుంటుంది. గంట నొక్కితే తేదీ మీ క్యాలెండర్‌లో పడుతుంది. | काग़ज़ दबाएँ, वह खुलेगा। घंटी दबाएँ, तारीख आपके कैलेंडर में जाएगी।
Dates are changed in the Regency app (Expiry reminders), by Avinash or Mahesh. | తేదీలు Regency యాప్‌లో (Expiry reminders) అవినాష్ లేదా మహేష్ మారుస్తారు. | तारीखें Regency ऐप (Expiry reminders) में अविनाश या महेश बदलते हैं।
Lay the paper flat in good light and tap *Take a photo*. | పేపర్‌ను చదునుగా, మంచి వెలుతురులో పెట్టి *ఫోటో తీయండి* నొక్కండి. | काग़ज़ को अच्छी रोशनी में सीधा रखें और *फ़ोटो लें* दबाएँ।
More pages? Tap *+ Next page*. | ఇంకా పేజీలు ఉన్నాయా? *+ తర్వాతి పేజీ* నొక్కండి. | और पेज हैं? *+ अगला पेज* दबाएँ।
Pick what it is and whose it is. | అది ఏమిటో, ఎవరిదో ఎంచుకోండి. | यह क्या है और किसका है, चुनें।
Tap *Add to the family papers*. Without internet it waits and goes by itself. | *కుటుంబ పేపర్లలో చేర్చండి* నొక్కండి. నెట్ లేకపోతే ఆగి, తర్వాత తానే వెళ్తుంది. | *परिवार के काग़ज़ों में जोड़ें* दबाएँ। नेट न हो तो रुकता है और बाद में अपने आप जाता है।
Call the first person on top. The others come after, in order. | పైన ఉన్న మొదటి వ్యక్తికి ఫోన్ చేయండి. మిగతావారు వరుసగా తర్వాత. | सबसे ऊपर वाले व्यक्ति को फ़ोन करें। बाकी उसके बाद, क्रम से।
Then do the steps one by one. | తర్వాత అడుగులు ఒక్కొక్కటిగా చేయండి. | फिर एक-एक कदम करें।
*Where things are* leads to every paper, bank and policy. | *ఏవి ఎక్కడ ఉన్నాయి* లో ప్రతి పేపర్, బ్యాంక్, పాలసీ ఉంటాయి. | *चीज़ें कहाँ हैं* में हर काग़ज़, बैंक और पॉलिसी है।
This page works without internet. Only the papers need it. | ఈ పేజీ నెట్ లేకపోయినా పనిచేస్తుంది. పేపర్లకే నెట్ కావాలి. | यह पेज बिना नेट के चलता है। सिर्फ़ काग़ज़ों के लिए नेट चाहिए।
Read from the top: the most important comes first. | పై నుంచి చదవండి: ముఖ్యమైనది ముందు. | ऊपर से पढ़ें: सबसे ज़रूरी पहले है।
Tap a line with an arrow to go further. | బాణం ఉన్న లైన్ నొక్కితే ముందుకు వెళ్తారు. | तीर वाली लाइन दबाएँ, आगे खुलेगा।
The arrow at the top left takes you back. | పైన ఎడమవైపు బాణం వెనక్కి తీసుకెళ్తుంది. | ऊपर बाईं ओर का तीर वापस ले जाता है।
`);
