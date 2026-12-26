# Checks, 26 December 2026

| Check | Result |
|---|---|
| Server tests (`npm test`) | 17 of 17 pass |
| Whole purchase with stand-ins for Stripe and email: closed, open, pressed twice, cancelled, offline, paid, unpaid, refunded, unknown order, lost link, refund request, every download byte for byte | Pass |
| Every button, sum, tab, slider and link on the page, on the phone and the desktop layout | 32 of 32 pass |
| 14 screen sizes from 320×568 to 1920×1080, upright and sideways: nothing off the side, cut off or overlapping | Pass |
| Buttons on touch screens | 44 px or taller, apart from the 97 pictures, links inside sentences and a phone on its side |
| Keyboard only: every stop named, visible and ringed; the screenshot viewer keeps focus and Escape gives it back | Pass |
| Reduced motion: nothing moves by itself | Pass |
| No WebGL: still pictures take the 3D's place, and every choice still works | Pass |
| Layout movement while loading | 0.000 |
| The picture before the 3D arrives, against the live phone that replaces it, at 12 sizes | Within 1 pixel |
| Script time per frame while scrolling the whole page | 99 in 100 frames under 3 ms, slowest 17 ms |
| Graphics memory | 106 MB, from 242 MB on phones and 417 MB on large screens |
| Everything loaded before you scroll | 2.0 MB |

Every number on the page comes from the owner's screenshots or the public channel pages, checked on 25 and 26 December 2026.

Not tested here: a real graphics chip, Safari, a physical phone, a real Stripe charge and a real email.
