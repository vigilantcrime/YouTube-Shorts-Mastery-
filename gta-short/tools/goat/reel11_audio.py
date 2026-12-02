"""Reel 11 'Masks' sound, frame-locked to src/goat/reel/Reel11.tsx."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(780)
# saccharine music-box waltz (too sweet), with a sour undertone every time the masks slip
for i in range(18):
    m = [72, 76, 79, 76, 72, 74, 77, 74, 71][i % 9]; mx.M(piano(m + 12, 1.0, 0.16), 0.2 + i * 0.42, 0.35, 0.4, 0.5)
for i in range(6): mx.M(piano([48, 53, 55][i % 3], 2.0, 0.3), 0.2 + i * 1.26, 0.35, -0.2, 0.4)
mx.S(applause(6.0, 0.35), 0.4, 1.0, -0.2, 0.4)
for k in range(14): mx.S(step(0.4), fr(k * 13), 1.0, 0.0)
for t0 in (150, 240): mx.S(drone(2.4, 46.2, 0.12), fr(t0), 1.0); mx.S(mutter(300 + t0, 1.0), fr(t0 + 6), 0.4, -0.4, 0.5)
mx.S(whoosh(0.3, 400, 3000), fr(206), 0.5); mx.S(click() * 6, fr(207), 0.5, -0.3)  # masks snap back
mx.S(whoosh(0.3, 400, 3000), fr(232), 0.4)
# the mirror: glass ring, the truth sting
for k in range(6): mx.S(step(0.4), fr(262 + k * 13), 1.0, 0.2)
mx.S(glass_ring(2.5), fr(330), 0.7, 0.2, 0.6); mx.S(stab(), fr(336), 0.5, 0, 0.6); mx.S(blade(), fr(340), 0.5, 0.2, 0.5)
mx.M(drone(4.0, 36.7, 0.12), fr(336), 1.0)
mx.S(whoosh(0.4, 300, 3000), fr(402), 0.5)
# into the light: hum of the light wall, footsteps, the masks melting and dropping
mx.S(hum(12.0, 220, 0.03), fr(420), 1.0, 0.4, 0.5)
for k in range(10): mx.S(step(0.5), fr(432 + k * 12), 1.0, 0.3)
for i in range(3): mx.S(melt(1.4), fr(560 + i * 10), 0.6, 0.1 * i, 0.4); mx.S(impact(130, 0.3, 0.3) * 0.5, fr(590 + i * 10), 0.6, 0.1 * i)
for i in range(3): mx.S(mutter(400 + i, 0.8), fr(575 + i * 10), 0.45, 0.1 * i, 0.5)
mx.M(choir([60, 64, 67, 72], 7.5, 0.05), fr(540), 1.0, 0, 0.8); mx.M(pad([48, 55, 64, 67, 72], 7.5, 0.045, 2400), fr(540), 1.0, 0, 0.7)
beat(mx, fr(620), fr(760), 116, 36, 0.85, [72, 76, 79, 84])
mx.S(impact(40, 1.8, 0.1), fr(760), 0.6, 0, 0.7)
mx.typing([(14, 150, 'EVERYONE SMILED.'), (160, 310, 'NOT EVERY SMILE IS HAPPY FOR YOU.'), (326, 450, 'THEN HE SAW THE REFLECTION.'), (480, 620, 'IN THE LIGHT, MASKS FALL OFF.'), (636, 760, "WALK WHERE FAKES CAN'T FOLLOW.")])
mx.write(sys.argv[1])
