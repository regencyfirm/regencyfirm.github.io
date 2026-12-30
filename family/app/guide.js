/* The Guide of each screen (owner 30 Dec): 3 to 5 plain lines on how to use the screen that is open.
   Read only when somebody taps Guide on the top bar (app.js), so it costs nothing at the start; kept with the app for days without signal.
   A new screen: one entry below, and its name in gdKey(). *Word* = the name on a button. */
'use strict';
const GD = {
  signin: ['Type the same login ID and PIN as in the Regency app.', 'Tap *Sign in*. You need the internet only this once.', 'Letters too small? Tap *Larger text* below.', 'PIN forgotten? Ask Avinash for a new one.'],
  home: ['Tap *Find a paper* and type a name, for example passport or car.', 'Tap a paper to open it. It opens in Google Drive.', 'A red or orange date needs doing: a renewal that is over or near.', 'Tap the star beside a paper to keep it here on Home.', '*If something happens* shows whom to call and what to do.'],
  papers: ['Type a name, a person or a folder on top.', 'Or tap a shelf to see what is in it. The figure is how many papers it holds.', 'Tap a paper to open it in Google Drive.', 'Can\'t find it? *Ask Avinash* at the bottom.'],
  shelf: ['Every paper on this shelf, folder by folder.', 'Tap a paper to open it in Google Drive.', 'Tap the star to keep it on Home.', 'ID papers ask for your fingerprint first.'],
  dates: ['Every renewal and expiry date, the soonest first.', 'Red = the date is over. Orange = it is near.', 'Tap a paper to open it. Tap the bell to be reminded on this phone or on WhatsApp.', 'Dates are changed in the Regency app (Expiry reminders), by Avinash or Mahesh.'],
  add: ['Lay the paper flat in good light and tap *Take a photo*.', 'More pages? Tap *+ Next page*.', 'Pick what it is and whose it is.', 'Tap *Add to the family papers*. Without internet it waits and goes by itself.'],
  sos: ['Call the first person on top. The others come after, in order.', 'Then do the steps one by one.', '*Where things are* leads to every paper, bank and policy.', 'This page works without internet. Only the papers need it.'],
  sub: ['Read from the top: the most important comes first.', 'Tap a line with an arrow to go further.', 'Tap a paper to open it in Google Drive.', 'The arrow at the top left takes you back.']
};
const gdKey = () => !S.sess ? 'signin' : S.tab === 'papers' && S.shelf != null ? 'shelf' : S.tab === 'sos' && S.sub ? 'sub' : S.tab;
document.head.insertAdjacentHTML('beforeend', '<style>.gdl{list-style:none;counter-reset:g;margin:12px 0 4px;padding:0}.gdl li{counter-increment:g;position:relative;padding:10px 0 10px 40px;border-top:1px solid var(--line);font-size:15px;line-height:1.45}.gdl li:first-child{border-top:0}.gdl li::before{content:counter(g);position:absolute;left:0;top:8px;width:28px;height:28px;border-radius:50%;background:#ecebf8;color:var(--navy);font-weight:700;font-size:14px;display:grid;place-items:center}</style>');
function gdOpen() {
  const u = S.sess && S.sess.user, no = u && D().noOpen; let L = GD[gdKey()] || GD.home;   // Mahesh and Alisha keep the dates: no star, and papers do not open for them
  if (u && u.mgr) L = L.filter(l => !/star/.test(l)); if (no) L = L.filter(l => !/fingerprint/.test(l)).map(l => /^Tap a paper to open it( in|\. It)/.test(l) ? 'You keep the dates here. Opening papers is for the family only.' : l);
  modal('<h2>How to use this screen</h2><ol class="gdl">' + L.map(l => '<li>' + esc(l).replace(/\*([^*]+)\*/g, '<b>$1</b>') + '</li>').join('') + '</ol><div class="acts"><button type="button" class="btn" data-c>Close</button></div>', (m, close) => { m.querySelector('[data-c]').onclick = close; });
}
