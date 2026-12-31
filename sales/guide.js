/* The Guide of each screen (owner 30 Dec): 3 to 5 plain lines on how to use the screen that is open, in the language of the app.
   Read only when somebody taps Guide on the top bar (app.js), so it costs nothing at the start; kept with the app for days without signal.
   A new screen: one entry below, and its name in gdKey(). One line = 'English | Telugu | Hindi'; [Save] = the name on a button, shown as the button shows it. */
'use strict';
const GD = {
  signin: `Pick your language on top. | పైన మీ భాష ఎంచుకోండి. | ऊपर अपनी भाषा चुनें।
Type your login ID and PIN. The first time they are in the WhatsApp message. | మీ లాగిన్ ID, PIN టైప్ చేయండి. మొదటిసారి అవి WhatsApp మెసేజ్‌లో ఉంటాయి. | अपना लॉगिन ID और PIN लिखें। पहली बार वे WhatsApp मैसेज में हैं।
Tap Sign in. You need the internet only this once. | సైన్ ఇన్ నొక్కండి. ఇంటర్నెట్ ఈ ఒక్కసారే కావాలి. | साइन इन दबाएँ। इंटरनेट सिर्फ़ इसी बार चाहिए।
PIN forgotten? Ask Avinash for a new one. | PIN మర్చిపోయారా? అవినాష్‌ని కొత్తది అడగండి. | PIN भूल गए? अविनाश से नया माँगें।`,
  newpin: `Think of 6 digits you will remember. Not 123456. | మీకు గుర్తుండే 6 అంకెలు అనుకోండి. 123456 వద్దు. | 6 अंक सोचें जो आपको याद रहें। 123456 नहीं।
Type them twice, the same both times. | రెండుసార్లు అదే టైప్ చేయండి. | दोनों बार वही लिखें।
Tap [Save my PIN]. The PIN from the message stops working. | [Save my PIN] నొక్కండి. మెసేజ్‌లోని PIN ఇక పనిచేయదు. | [Save my PIN] दबाएँ। मैसेज वाला PIN अब नहीं चलेगा।`,
  visit: `Tap [I was at a shop] and pick the shop. | [I was at a shop] నొక్కి షాపు ఎంచుకోండి. | [I was at a shop] दबाकर दुकान चुनें।
Write one line: whom you met, what he wants, which day he will pay. | ఒక లైన్ రాయండి: ఎవరిని కలిశారు, ఏం కావాలి, ఏ రోజు కడతారు. | एक लाइन लिखें: किससे मिले, क्या चाहिए, किस दिन पैसे देंगे।
A photo is not a must. Tap [Save visit]. | ఫోటో తప్పనిసరి కాదు. [Save visit] నొక్కండి. | फोटो ज़रूरी नहीं। [Save visit] दबाएँ।`,
  today: `The two bars show this month: pieces sold and money collected. Tap them for more. | రెండు గీతలు ఈ నెలవి: అమ్మిన పీసులు, వసూలైన డబ్బు. వివరాలకు నొక్కండి. | दो पट्टियाँ इस महीने की हैं: बिके पीस और वसूली। ज़्यादा जानने के लिए दबाएँ।
At the shop, tap [Visited] beside its name. | షాపులో ఉన్నప్పుడు పేరు పక్కన [Visited] నొక్కండి. | दुकान पर पहुँचकर उसके नाम के पास [Visited] दबाएँ।
Tap a party's name for its dues, bills and last visit. | పార్టీ పేరు నొక్కితే బాకీ, బిల్లులు, చివరి విజిట్ కనిపిస్తాయి. | पार्टी के नाम पर दबाएँ: बकाया, बिल और पिछली विज़िट दिखेगी।
Use [Drop here] to send a photo of any paper to the office. | ఏ కాగితం ఫోటో అయినా ఆఫీసుకు పంపడానికి [Drop here] వాడండి. | किसी भी कागज़ की फोटो ऑफिस भेजने के लिए [Drop here] दबाएँ।
The lines at the bottom open with a tap: old bills, travel claim, my orders. | కింద ఉన్న లైన్లు నొక్కితే తెరుచుకుంటాయి: పాత బిల్లులు, ట్రావెల్ క్లెయిమ్, నా ఆర్డర్లు. | नीचे की लाइनें दबाने पर खुलती हैं: पुराने बिल, यात्रा खर्च, मेरे ऑर्डर।`,
  parties: `Type a few letters of the name, code or town. | పేరు, కోడ్ లేదా ఊరు కొన్ని అక్షరాలు టైప్ చేయండి. | नाम, कोड या शहर के कुछ अक्षर लिखें।
The buttons under it show only some parties, for example bills over 90 days. | కింద ఉన్న బటన్లు కొన్ని పార్టీలనే చూపిస్తాయి, ఉదాహరణకు 90 రోజులు దాటిన బిల్లులు. | नीचे के बटन कुछ ही पार्टियाँ दिखाते हैं, जैसे 90 दिन से पुराने बिल।
On the right: what the party owes and how old its oldest bill is. | కుడివైపు: పార్టీ బాకీ, అన్నిటికంటే పాత బిల్లు ఎన్ని రోజులదో. | दाईं ओर: पार्टी का बकाया और सबसे पुराना बिल कितने दिन का है।
Tap a party to open it. | తెరవడానికి పార్టీని నొక్కండి. | खोलने के लिए पार्टी पर दबाएँ।`,
  party: `On top: what the party owes, its last payment and how well it keeps promises. | పైన: పార్టీ బాకీ, చివరి చెల్లింపు, మాట ఎంత నిలబెట్టుకుంటుందో. | ऊपर: पार्टी का बकाया, आखिरी भुगतान और वादे कितने निभाती है।
[Take order] opens the designs. [Record visit] writes what happened at the shop. | [Take order] డిజైన్లు తెరుస్తుంది. [Record visit] షాపులో జరిగింది రాస్తుంది. | [Take order] से डिज़ाइन खुलते हैं। [Record visit] में दुकान की बात लिखें।
Money or a cheque received: tap [Collect payment] before you leave the shop. | డబ్బు లేదా చెక్ వస్తే, షాపు వదిలే ముందే [Collect payment] నొక్కండి. | पैसा या चेक मिला: दुकान छोड़ने से पहले [Collect payment] दबाएँ।
[Send statement] shows the bills first, then sends them on WhatsApp. | [Send statement] ముందు బిల్లులు చూపించి, తర్వాత WhatsAppలో పంపుతుంది. | [Send statement] पहले बिल दिखाता है, फिर WhatsApp पर भेजता है।`,
  pick: `Find the party and tap it. The order starts. | పార్టీని వెతికి నొక్కండి. ఆర్డర్ మొదలవుతుంది. | पार्टी ढूँढकर दबाएँ। ऑर्डर शुरू हो जाता है।
Red days = its oldest bill is over 90 days old. You can still take the order. | ఎరుపు రోజులు = పాత బిల్లు 90 రోజులు దాటింది. అయినా ఆర్డర్ తీసుకోవచ్చు. | लाल दिन = सबसे पुराना बिल 90 दिन से ऊपर है। ऑर्डर फिर भी ले सकते हैं।
Orders without signal wait here and go by themselves later. | సిగ్నల్ లేని ఆర్డర్లు ఇక్కడ ఆగి, తర్వాత వాటంతట అవే వెళ్తాయి. | बिना सिग्नल के ऑर्डर यहीं रुकते हैं और बाद में अपने आप जाते हैं।`,
  order: `[For this party] shows what the shop is short of. Tap [Add] to take it. | [For this party] షాపులో ఏది తక్కువగా ఉందో చూపిస్తుంది. తీసుకోవడానికి [Add] నొక్కండి. | [For this party] दिखाता है कि दुकान में क्या कम है। लेने के लिए [Add] दबाएँ।
[All stock] shows every design. Tap one, then tap its sizes. | [All stock] అన్ని డిజైన్లు చూపిస్తుంది. ఒకటి నొక్కి, సైజులు నొక్కండి. | [All stock] में हर डिज़ाइन है। एक दबाएँ, फिर उसके साइज़ दबाएँ।
The bar at the bottom adds up designs, pieces and value. | కింద ఉన్న బార్ డిజైన్లు, పీసులు, విలువ కూడి చూపిస్తుంది. | नीचे की पट्टी डिज़ाइन, पीस और कीमत जोड़ती है।
Tap [Review ›] when the party is done. | పార్టీ పూర్తయ్యాక [Review ›] నొక్కండి. | पार्टी का हो जाए तो [Review ›] दबाएँ।`,
  review: `Read the list out to the party. [Change] opens a design again. | లిస్ట్ పార్టీకి చదివి వినిపించండి. [Change] డిజైన్‌ను మళ్ళీ తెరుస్తుంది. | सूची पार्टी को पढ़कर सुनाएँ। [Change] से डिज़ाइन फिर खुलता है।
Write a note for Rahul only if he must know something. | రాహుల్‌కి తెలియాల్సింది ఉంటేనే నోట్ రాయండి. | राहुल के लिए नोट तभी लिखें जब कुछ बताना ज़रूरी हो।
Tap [Send order]. It is kept on this phone first, then goes to Rahul. | [Send order] నొక్కండి. ముందు ఈ ఫోన్‌లో ఉంటుంది, తర్వాత రాహుల్‌కి వెళ్తుంది. | [Send order] दबाएँ। पहले इसी फोन में रहता है, फिर राहुल को जाता है।
No signal? It goes later by itself, never twice. | సిగ్నల్ లేదా? తర్వాత దానంతట అదే వెళ్తుంది, రెండుసార్లు వెళ్ళదు. | सिग्नल नहीं? बाद में अपने आप जाता है, दो बार कभी नहीं।`,
  cat: `These are the core designs in fresh stock, with photos. | ఇవి ఫ్రెష్ స్టాక్‌లో ఉన్న కోర్ డిజైన్లు, ఫోటోలతో. | ये ताज़ा स्टॉक के कोर डिज़ाइन हैं, फोटो के साथ।
Tap the circle to pick a design. [Pick all] takes every colour. | డిజైన్ ఎంచుకోవడానికి గుండ్రం నొక్కండి. [Pick all] అన్ని రంగులు తీసుకుంటుంది. | डिज़ाइन चुनने के लिए गोले पर दबाएँ। [Pick all] सारे रंग चुनता है।
At the bottom, [Share] sends their whole families as pictures, [Order] books them. | కింద [Share] వాటి ఫ్యామిలీ ఫోటోలు పంపుతుంది, [Order] బుక్ చేస్తుంది. | नीचे [Share] से पूरी फ़ैमिली की फोटो जाती है, [Order] से बुक होता है।
[Filter] shows only one kind, fit, size or price. | [Filter] ఒకే రకం, ఫిట్, సైజు లేదా ధర చూపిస్తుంది. | [Filter] से एक ही किस्म, फिट, साइज़ या दाम दिखता है।`,
  fash: `Fashion designs, the newest first. They do not come again. | ఫ్యాషన్ డిజైన్లు, కొత్తవి ముందు. ఇవి మళ్ళీ రావు. | फैशन डिज़ाइन, नए सबसे पहले। ये दोबारा नहीं आते।
The small figures are the pieces left in each size. | చిన్న అంకెలు ఒక్కో సైజులో మిగిలిన పీసులు. | छोटे अंक हर साइज़ में बचे पीस हैं।
Tap the circle to pick, then [Share] or [Order]. | ఎంచుకోవడానికి గుండ్రం నొక్కి, తర్వాత [Share] లేదా [Order]. | चुनने के लिए गोले पर दबाएँ, फिर [Share] या [Order]।`,
  share: `Each card is one family: all its colours in stock, in one picture. | ఒక్కో కార్డ్ ఒక ఫ్యామిలీ: స్టాక్‌లో ఉన్న అన్ని రంగులు ఒకే పిక్చర్‌లో. | हर कार्ड एक फ़ैमिली है: स्टॉक के सारे रंग एक तस्वीर में।
The boxes on top pick the category, fit, pattern, MRP and how new it is. | పైన ఉన్న బాక్సుల్లో రకం, ఫిట్, ప్యాటర్న్, MRP, ఎంత కొత్తదో ఎంచుకోండి. | ऊपर के खानों में किस्म, फिट, पैटर्न, MRP और कितना नया, चुनें।
Tap a family to pick it. With nothing picked, all of them go. | ఎంచుకోవడానికి ఫ్యామిలీని నొక్కండి. ఏదీ ఎంచుకోకపోతే అన్నీ వెళ్తాయి. | चुनने के लिए फ़ैमिली दबाएँ। कुछ न चुनें तो सब जाती हैं।
Tap the blue button, look at the pictures, then send them on WhatsApp. | నీలం బటన్ నొక్కి, పిక్చర్లు చూసి, WhatsAppలో పంపండి. | नीला बटन दबाएँ, तस्वीरें देखें, फिर WhatsApp पर भेजें।
A family still short of a photo waits at the bottom of the page. | ఒక్క ఫోటో తక్కువున్నా ఫ్యామిలీ పేజీ కింద ఆగుతుంది. | जिस फ़ैमिली की एक भी फोटो बाकी है, वह पेज के नीचे रुकी रहती है।`,
  stock: `Every design in fresh stock, core and fashion. | ఫ్రెష్ స్టాక్‌లో ఉన్న ప్రతి డిజైన్, కోర్ మరియు ఫ్యాషన్. | ताज़ा स्टॉक का हर डिज़ाइन, कोर और फैशन।
Type the design no., product or fit to find one. | వెతకడానికి డిజైన్ నం., ప్రొడక్ట్ లేదా ఫిట్ టైప్ చేయండి. | ढूँढने के लिए डिज़ाइन नं., प्रोडक्ट या फिट लिखें।
Tap a design for its big photo, sizes left and other colours. | పెద్ద ఫోటో, మిగిలిన సైజులు, ఇతర రంగుల కోసం డిజైన్ నొక్కండి. | बड़ी फोटो, बचे साइज़ और दूसरे रंग देखने के लिए डिज़ाइन दबाएँ।`,
  trv: `Tap [Today's expenses] and type food, auto, ticket and lodge. | [Today's expenses] నొక్కి భోజనం, ఆటో, టికెట్, లాడ్జ్ టైప్ చేయండి. | [Today's expenses] दबाकर खाना, ऑटो, टिकट और लॉज लिखें।
Add a photo of the ticket and the lodge bill. | టికెట్, లాడ్జ్ బిల్లు ఫోటో పెట్టండి. | टिकट और लॉज के बिल की फोटो लगाएँ।
No spending that day? Open the day and tap [No expense]. | ఆ రోజు ఖర్చు లేదా? ఆ రోజు తెరిచి [No expense] నొక్కండి. | उस दिन खर्च नहीं? दिन खोलकर [No expense] दबाएँ।
[Sent back] = Mahesh needs a change. The reason is under the day. | [Sent back] = మహేష్‌కి మార్పు కావాలి. కారణం ఆ రోజు కింద ఉంటుంది. | [Sent back] = महेश को बदलाव चाहिए। वजह उसी दिन के नीचे है।`,
  leave: `Tap [Ask for leave] and pick the first and the last day. | [Ask for leave] నొక్కి మొదటి, చివరి రోజు ఎంచుకోండి. | [Ask for leave] दबाकर पहला और आखिरी दिन चुनें।
Only half a day? Tick [Half day only]. Write the reason in a few words. | సగం రోజేనా? [Half day only] టిక్ చేయండి. కారణం కొన్ని మాటల్లో రాయండి. | सिर्फ़ आधा दिन? [Half day only] पर टिक करें। वजह कुछ शब्दों में लिखें।
Niraj, Mahesh or the owner say yes or no. The answer stands beside your leave. | నీరజ్, మహేష్ లేదా ఓనర్ అవును లేదా కాదు చెబుతారు. సమాధానం మీ సెలవు పక్కన ఉంటుంది. | नीरज, महेश या मालिक हाँ या ना कहते हैं। जवाब आपकी छुट्टी के पास दिखता है।
On your day off, Today shows no visits. | మీ సెలవు రోజున Todayలో విజిట్లు కనిపించవు. | छुट्टी के दिन Today में कोई विज़िट नहीं दिखती।`,
  rep: `Your own sale: this week, this month and this year, beside your target. | మీ సొంత అమ్మకం: ఈ వారం, ఈ నెల, ఈ సంవత్సరం, టార్గెట్‌తో పాటు. | आपकी अपनी बिक्री: इस हफ़्ते, इस महीने और इस साल, टारगेट के साथ।
[My biggest parties] opens your parties by sale. Tap one to open it. | [My biggest parties] అమ్మకం ప్రకారం మీ పార్టీలను తెరుస్తుంది. ఒకటి నొక్కితే తెరుచుకుంటుంది. | [My biggest parties] में आपकी पार्टियाँ बिक्री के हिसाब से हैं। खोलने के लिए एक दबाएँ।
It is on Today every Monday, and under ⋯ on every other day. | ప్రతి సోమవారం Todayలో ఉంటుంది, మిగతా రోజుల్లో ⋯ కింద. | हर सोमवार Today पर होती है, बाकी दिन ⋯ के अंदर।`,
  ofr: `These parties are running short of core designs. | ఈ పార్టీల దగ్గర కోర్ డిజైన్లు అయిపోతున్నాయి. | इन पार्टियों के पास कोर डिज़ाइन कम हो रहे हैं।
The figure is how many pieces to offer. | ఆ అంకె ఎన్ని పీసులు చెప్పాలో చూపిస్తుంది. | अंक बताता है कि कितने पीस देने हैं।
Tap a party: its order opens with what it needs. | పార్టీని నొక్కండి: కావాల్సిన వాటితో ఆర్డర్ తెరుచుకుంటుంది. | पार्टी दबाएँ: ज़रूरत के साथ उसका ऑर्डर खुलता है।
[Near the next slab] = a little more buying gives it a bigger discount. | [Near the next slab] = ఇంకొంచెం కొంటే పెద్ద డిస్కౌంట్ వస్తుంది. | [Near the next slab] = थोड़ी और खरीद पर ज़्यादा छूट मिलती है।`,
  rs_home: `Type today's sale every evening: pieces and value. | ప్రతి సాయంత్రం ఈ రోజు అమ్మకం టైప్ చేయండి: పీసులు, విలువ. | हर शाम आज की बिक्री लिखें: पीस और रकम।
Yesterday missing? Tap the orange line and type it. | నిన్నటిది లేదా? ఆరెంజ్ లైన్ నొక్కి టైప్ చేయండి. | कल की नहीं लिखी? नारंगी लाइन दबाकर लिखें।
[Stock count] and [Ask for stock] are just below. | [Stock count], [Ask for stock] కిందే ఉన్నాయి. | [Stock count] और [Ask for stock] ठीक नीचे हैं।
[My pay] shows your salary and incentive, only to you. | [My pay] మీ జీతం, ఇన్సెంటివ్ మీకు మాత్రమే చూపిస్తుంది. | [My pay] में आपका वेतन और इंसेंटिव है, सिर्फ़ आपको दिखता है।`,
  rs_sale: `Pick the day on top: yesterday or today. | పైన రోజు ఎంచుకోండి: నిన్న లేదా ఈ రోజు. | ऊपर दिन चुनें: कल या आज।
Type the pieces sold in each category. | ఒక్కో కేటగిరీలో అమ్మిన పీసులు టైప్ చేయండి. | हर कैटेगरी में बिके पीस लिखें।
Type the sale value in rupees, then tap [Save]. | అమ్మకం విలువ రూపాయల్లో టైప్ చేసి [Save] నొక్కండి. | बिक्री की रकम रुपये में लिखें, फिर [Save] दबाएँ।
No sale? Tap [Save] with everything empty. | అమ్మకం లేదా? అన్నీ ఖాళీగా ఉంచి [Save] నొక్కండి. | बिक्री नहीं हुई? सब खाली छोड़कर [Save] दबाएँ।`,
  rs_count: `Count the pieces in the shop now, category by category. | ఇప్పుడు షాపులో ఉన్న పీసులు కేటగిరీ వారీగా లెక్కపెట్టండి. | दुकान में अभी के पीस गिनें, एक-एक कैटेगरी।
Type each figure. The total adds up at the bottom. | ఒక్కో అంకె టైప్ చేయండి. మొత్తం కింద కూడుతుంది. | हर अंक लिखें। कुल नीचे जुड़ता है।
Tap [Save]. The refill is worked out from this count. | [Save] నొక్కండి. రీఫిల్ ఈ లెక్క నుంచే వస్తుంది. | [Save] दबाएँ। रीफिल इसी गिनती से निकलता है।`,
  rs_req: `The pieces are filled in already: what the shop is short of. | పీసులు ముందే నింపి ఉన్నాయి: షాపులో తక్కువగా ఉన్నవి. | पीस पहले से भरे हैं: दुकान में जितने कम हैं।
Tap a category to change its sizes. | సైజులు మార్చడానికి కేటగిరీ నొక్కండి. | साइज़ बदलने के लिए कैटेगरी दबाएँ।
Add a note if you want something special. | ప్రత్యేకంగా ఏదైనా కావాలంటే నోట్ రాయండి. | कुछ खास चाहिए तो नोट लिखें।
Tap [Send], check once, and it goes. | [Send] నొక్కి, ఒకసారి చూసుకోండి, వెళ్తుంది. | [Send] दबाएँ, एक बार देखें, और यह चला जाता है।`,
  rs_days: `Each line is one day: pieces and sale value. | ఒక్కో లైన్ ఒక రోజు: పీసులు, అమ్మకం విలువ. | हर लाइन एक दिन है: पीस और रकम।
Tap a day with an arrow to change it. | మార్చడానికి బాణం ఉన్న రోజు నొక్కండి. | बदलने के लिए तीर वाले दिन पर दबाएँ।
Red = that day is not typed yet. | ఎరుపు = ఆ రోజు ఇంకా టైప్ చేయలేదు. | लाल = वह दिन अभी लिखा नहीं गया।`,
  rs_pay: `The big figure is what you were paid for the month. | పెద్ద అంకె ఆ నెల మీకు చెల్లించిన డబ్బు. | बड़ा अंक उस महीने आपको मिला पैसा है।
Below it: salary, advance taken off and incentive. | దాని కింద: జీతం, కోసిన అడ్వాన్స్, ఇన్సెంటివ్. | उसके नीचे: वेतन, काटा गया एडवांस और इंसेंटिव।
Tap an older month to open it. Only you see this page. | పాత నెల నొక్కి తెరవండి. ఈ పేజీ మీకు మాత్రమే కనిపిస్తుంది. | पुराना महीना दबाकर खोलें। यह पेज सिर्फ़ आपको दिखता है।`,
  rs_all: `On top: how many stores have typed today's sale. | పైన: ఎన్ని స్టోర్లు ఈ రోజు అమ్మకం టైప్ చేశాయో. | ऊपर: कितनी दुकानों ने आज की बिक्री लिखी है।
Tap [Remind] beside a store to send it a WhatsApp message. | స్టోర్‌కి WhatsApp మెసేజ్ పంపడానికి పక్కన [Remind] నొక్కండి. | दुकान को WhatsApp भेजने के लिए उसके पास [Remind] दबाएँ।
The orange line is stock the stores asked for. Tap it to check. | ఆరెంజ్ లైన్ స్టోర్లు అడిగిన స్టాక్. చూడటానికి నొక్కండి. | नारंगी लाइन दुकानों का माँगा स्टॉक है। देखने के लिए दबाएँ।
[Stock and refill], [Requirements] and [Sale report] are at the bottom. | [Stock and refill], [Requirements], [Sale report] కింద ఉన్నాయి. | [Stock and refill], [Requirements] और [Sale report] नीचे हैं।`,
  rs_stock: `[Refill] = pieces each store needs to come back to its base. | [Refill] = స్టోర్ బేస్‌కి తిరిగి రావడానికి కావాల్సిన పీసులు. | [Refill] = दुकान को बेस तक लाने के लिए चाहिए पीस।
Red = the store must count its stock first. | ఎరుపు = స్టోర్ ముందు స్టాక్ లెక్కపెట్టాలి. | लाल = दुकान को पहले स्टॉक गिनना है।
Tap a store to send its refill or change its base. | రీఫిల్ పంపడానికి లేదా బేస్ మార్చడానికి స్టోర్ నొక్కండి. | रीफिल भेजने या बेस बदलने के लिए दुकान दबाएँ।`,
  rs_store: `The big figure is the stock the shop should have now. | పెద్ద అంకె షాపులో ఇప్పుడు ఉండాల్సిన స్టాక్. | बड़ा अंक वह स्टॉक है जो दुकान में अभी होना चाहिए।
Tap [Refill], check the sizes and send it to Rahul. | [Refill] నొక్కి, సైజులు చూసి రాహుల్‌కి పంపండి. | [Refill] दबाएँ, साइज़ देखें और राहुल को भेजें।
[By category] shows where it is short. | ఎక్కడ తక్కువగా ఉందో [By category] చూపిస్తుంది. | [By category] बताता है कि कहाँ कम है।`,
  rs_reqs: `[To check] = what a store asked for. Tap it to see the sizes. | [To check] = స్టోర్ అడిగింది. సైజులు చూడటానికి నొక్కండి. | [To check] = दुकान ने जो माँगा। साइज़ देखने के लिए दबाएँ।
Change the sizes if needed, then send it to Rahul. | అవసరమైతే సైజులు మార్చి రాహుల్‌కి పంపండి. | ज़रूरत हो तो साइज़ बदलें, फिर राहुल को भेजें।
[With Rahul] and [Dispatched] open with a tap. | [With Rahul], [Dispatched] నొక్కితే తెరుచుకుంటాయి. | [With Rahul] और [Dispatched] दबाने पर खुलते हैं।`,
  rs_base: `Base = the pieces a store should always have. | Base = స్టోర్‌లో ఎప్పుడూ ఉండాల్సిన పీసులు. | Base = दुकान में हमेशा रहने वाले पीस।
[Use the suggestion] fills it from the last 4 weeks' sale. | [Use the suggestion] గత 4 వారాల అమ్మకంతో నింపుతుంది. | [Use the suggestion] पिछले 4 हफ्ते की बिक्री से भरता है।
Tap a category to change its sizes. | సైజులు మార్చడానికి కేటగిరీ నొక్కండి. | साइज़ बदलने के लिए कैटेगरी दबाएँ।
Nothing changes until you tap [Save base]. | [Save base] నొక్కే వరకు ఏదీ మారదు. | [Save base] दबाने तक कुछ नहीं बदलता।`,
  rs_rep: `The arrows on top change the month. | పైన బాణాలు నెలను మారుస్తాయి. | ऊपर के तीर महीना बदलते हैं।
Stores are listed by sale, against the same days last month. | స్టోర్లు అమ్మకం వారీగా ఉన్నాయి, గత నెల అవే రోజులతో పోల్చి. | दुकानें बिक्री के हिसाब से हैं, पिछले महीने के उन्हीं दिनों से तुलना में।
[Send picture] shows the report first, then shares it on WhatsApp. | [Send picture] ముందు రిపోర్ట్ చూపించి, తర్వాత WhatsAppలో పంపుతుంది. | [Send picture] पहले रिपोर्ट दिखाता है, फिर WhatsApp पर भेजता है।`
};
function gdKey() {
  if (!S.sess) return document.getElementById('np1') ? 'newpin' : 'signin'; if (document.getElementById('fsc')) return fsNow().g; const c = S.cur && S.cur.k; if (c && GD[c]) return c;
  if (S.tab === 'order') return S.ord ? 'order' : 'pick'; if (S.tab === 'stock') return S.stv === 's' ? 'share' : S.stv === 'f' ? 'fash' : S.stv === 'all' ? 'stock' : 'cat';
  if (S.tab === 'rs') { const k = (S.rv && S.rv.k) || 'home', R = S.D && S.D.rs; return 'rs_' + (k === 'home' && (rsm() || (R && R.who === 'ord')) ? 'all' : k); }
  return S.tab;
}
document.getElementById('css').insertAdjacentHTML('beforebegin', '<style>.gdl{list-style:none;counter-reset:g;margin:12px 0 4px;padding:0}.gdl li{counter-increment:g;position:relative;padding:10px 0 10px 40px;border-top:1px solid var(--line);font-size:15px;line-height:1.45}.gdl li:first-child{border-top:0}.gdl li::before{content:counter(g);position:absolute;left:0;top:8px;width:28px;height:28px;border-radius:50%;background:#ecebf8;color:var(--navy);font-weight:700;font-size:14px;display:grid;place-items:center}</style>');
function gdOpen() {
  const i = Math.max(0, W_L.findIndex(x => x[0] === wL)), t = s => s.split(' | ')[i] || s.split(' | ')[0];
  modal('<div data-raw><h2>' + t('How to use this screen | ఈ స్క్రీన్ ఎలా వాడాలి | यह स्क्रीन कैसे चलाएँ') + '</h2><ol class="gdl">' + (GD[gdKey()] || GD.today).split('\n').map(l => '<li>' + esc(t(l)).replace(/\[([^\]]+)\]/g, (_, n) => '<b>' + esc(w(n).replace(' ›', '')) + '</b>') + '</li>').join('') + '</ol>' +
    (S.sess ? '<button type="button" class="lnk sm" data-g>' + t('All guides, step by step | అన్ని గైడ్లు, ఒక్కో అడుగు | सभी गाइड, एक-एक कदम') + ' ›</button>' : '') + '<div class="acts"><button type="button" class="btn" data-c>' + t('Close | మూసివేయి | बंद करें') + '</button></div></div>',
    (m, close) => { m.querySelector('[data-c]').onclick = close; const g = m.querySelector('[data-g]'); if (g) g.onclick = () => { close(); guides(); }; });
}
