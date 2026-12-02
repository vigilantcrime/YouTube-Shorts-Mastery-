"""Reel 8 'Fair Weather' sound, frame-locked to src/goat/reel/Reel8.tsx."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(800)
# sunny party: bright groove + crowd
t = 0.0; B = 0.5; k = 0
while t < fr(160):
    if k % 2 == 0: mx.M(kick(0.7), t, 1.0, 0, 0.05)
    if k % 4 == 2: mx.M(clap(), t, 0.35, 0, 0.3)
    mx.M(hat(), t + B / 2, 0.07, 0.3, 0.1); mx.M(piano([72, 76, 79, 76][k % 4], 0.6, 0.14), t, 0.35, 0.4, 0.4)
    t += B; k += 1
mx.S(crowd(5.6, 0.45), 0.0, 1.0, 0, 0.4); mx.S(applause(5.4, 0.4), 0.1, 1.0, 0.2, 0.4)
# storm: wind, rain bed, thunder on each flash, crowd scattering
mx.S(wind(3.0, True), fr(140), 0.6, 0.5, 0.3)
mx.S(rain(13.5, 0.55), fr(170), 1.0, 0, 0.3); mx.S(wind(13.0, False) * 0.5, fr(180), 1.0, -0.3, 0.3)
for t0 in (232, 292, 384, 452): mx.S(thunder(), fr(t0), 0.75, 0.2 * np.sin(t0), 0.5)
for i in range(6): mx.S(mutter(120 + i, 0.8), fr(196 + i * 5), 0.35, -0.6, 0.4)
for k in range(14): mx.S(step(0.3), fr(200 + k * 5), 1.0, -0.6)
mx.M(drone(12.0, 36.7, 0.11), fr(180), 1.0)
for i, m in enumerate([57, 60, 64, 62, 60, 59, 57, 55]): mx.M(piano(m, 3.0, 0.22), fr(320) + i * 0.9, 0.4, 0.2, 0.7)
# his footsteps uphill
for k in range(22): mx.S(step(0.55), fr(318 + k * 10), 1.0, 0.1)
# the break: clouds part, sun rises
mx.S(whoosh(2.4, 100, 1500), fr(520), 0.5, 0, 0.6)
mx.M(choir([60, 64, 67, 72], 9.0, 0.055), fr(540), 1.0, 0, 0.8); mx.M(pad([48, 55, 64, 67, 72], 9.0, 0.045, 2400), fr(540), 1.0, 0, 0.7)
mx.S(impact(36, 2.0, 0.2), fr(590), 0.6, 0, 0.6); mx.S(shimmer(1.2), fr(590), 0.6, 0, 0.8)
beat(mx, fr(600), fr(780), 120, 36, 0.85, [72, 76, 79, 84])
# crowd scrambles back and slides down
for i in range(6): mx.S(mutter(140 + i, 0.7), fr(640 + i * 10), 0.3, -0.4, 0.5)
for i in range(6): mx.S(whoosh(0.6, 150, 1500), fr(670 + i * 10), 0.35, -0.3); mx.S(impact(50, 0.5, 0.6), fr(694 + i * 10), 0.35, -0.3)
mx.S(impact(40, 1.8, 0.1), fr(780), 0.6, 0, 0.7)
mx.typing([(14, 150, 'WHEN IT WAS SUNNY, EVERYONE WAS THERE.'), (176, 316, 'THE STORM CAME. THEY RAN.'), (330, 508, 'HE WALKED THROUGH IT ALONE.'), (530, 646, 'THE SUN CAME BACK BIGGER.'), (656, 776, 'NOW THEY WANT THE VIEW.')])
mx.write(sys.argv[1])
