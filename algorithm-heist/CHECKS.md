# Checks, 26 December 2026

| Check | Result |
|---|---|
| Server tests (`npm test`) | 17 of 17 pass |
| Whole purchase with stand-ins for Stripe and email: closed, open, pressed twice, cancelled, offline, paid, unpaid, refunded, unknown order, lost link, refund request, every download byte for byte | Pass |
| Every button, sum, tab, slider and link on the page, on the phone and the desktop layout, including turning the phone by hand, the name on its back and the Shorts player (with a stand-in for YouTube) | 46 of 46 pass |
| Words: none are masked, faded or moved by script at any point of the scroll; the browser scrolls them | Pass |
| The 97 pictures: with no scrolling, with every first request dropped, and inside another page's frame | 97 of 97 each time |
| Safari's engine (WebKitGTK) at 447×862: 3D, scrolling, the 97, the name on the back | Pass, no errors |
| 14 screen sizes from 320×568 to 1920×1080, upright and sideways, and on phones with every folded part opened: nothing off the side, cut off, overlapping or outside its box, in any section | Pass |
| Buttons on touch screens | 44 px or taller, apart from the 97 pictures, links inside sentences and a phone on its side |
| Keyboard only: every stop named, visible and ringed; the screenshot viewer keeps focus and Escape gives it back | Pass |
| Reduced motion: nothing moves by itself | Pass |
| No WebGL: still pictures take the 3D's place, and every choice still works | Pass |
| Layout movement while loading | 0.000 |
| The picture before the 3D arrives, against the live phone that replaces it, at 12 sizes | Within 1 pixel |
| Script time per frame while scrolling the whole page | 99 in 100 frames under 2 ms, slowest 7 ms |
| Graphics memory | 106 MB, from 242 MB on phones and 417 MB on large screens |
| Everything loaded before you scroll | 2.0 MB, then 0.7 MB of pictures for the 97 |
| Length of the page against the last version | 31% shorter at 1440×900 (13,870 px), 20% shorter at 390×844 (14,094 px) |

Every number on the page comes from the owner's screenshots or the public channel pages, checked on 25 and 26 December 2026.

Not tested here: a real graphics chip, Safari on an iPhone, any physical phone, a Short playing from YouTube, a real Stripe charge and a real email.
