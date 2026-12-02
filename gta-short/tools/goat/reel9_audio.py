"""Reel 9 'The Table' sound, frame-locked to src/goat/reel/Reel9.tsx."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(800)
SERVE = [52, 92, 132, 172]
# dinner-party warmth (jazzy piano + room chatter)
for i, (m, d) in enumerate([(62, 0.0), (65, 0.4), (69, 0.8), (72, 1.2), (71, 2.0), (67, 2.4), (64, 2.8), (65, 3.6), (69, 4.0), (72, 4.4), (74, 5.2), (72, 5.6), (69, 6.0)]): mx.M(piano(m, 1.8, 0.2), 0.2 + d, 0.4, 0.3 * np.sin(i), 0.6)
for r, t0 in ((50, 0.2), (55, 1.8), (53, 3.4), (48, 5.0)): mx.M(piano(r, 2.5, 0.4), t0, 0.4, -0.1, 0.5)
mx.S(crowd(8.6, 0.28), 0.0, 1.0, 0.1, 0.4)
for k in range(24): mx.S(step(0.4), fr(14 + k * 8), 1.0, -0.2 + k * 0.02)
for t in SERVE: mx.S(plate(), fr(t), 0.6, 0.0, 0.4)
for t in SERVE:
    for e in range(3): mx.S(bp(noise(0.12), 400, 2500) * np.exp(-tt(0.12) * 30) * 0.3, fr(t + 20 + e * 18), 1.0, 0.2)
# the yank and the fall, laughter
mx.S(wood(1.0), fr(250), 0.6, 0.4); mx.S(whoosh(0.4, 300, 3000), fr(258), 0.6, 0.5); mx.S(bp(noise(0.5), 200, 1500) * np.exp(-tt(0.5) * 6) * 0.6, fr(258), 0.8, 0.5)
mx.S(impact(55, 1.0, 0.9), fr(272), 0.9, 0.3, 0.4); mx.S(tinnitus(2.0) * 0.5, fr(274), 1.0)
for i in range(4): mx.S(mutter(200 + i, 1.0), fr(276 + i * 10), 0.7, -0.3 + 0.2 * i, 0.5)
mx.M(drone(4.0, 38.9, 0.09), fr(280), 1.0)
# the loyal one
for k in range(6): mx.S(step(0.3), fr(324 + k * 10), 1.0, 0.4)
mx.S(plate(), fr(368), 0.5, 0.3, 0.5); mx.S(shimmer(0.6), fr(368), 0.4, 0.3, 0.6)
for i, m in enumerate([64, 67, 71, 72]): mx.M(piano(m, 2.4, 0.24), fr(360) + i * 0.5, 0.4, 0.2, 0.6)
for k in range(12): mx.S(step(0.45), fr(404 + k * 10), 1.0, 0.2); mx.S(step(0.35), fr(412 + k * 10), 1.0, 0.3)
# the new table builds: planks snapping in
for i in range(8): mx.S(wood(1.0), fr(466 + i * 9), 0.55, -0.5 + i * 0.14, 0.4); mx.S(chime(i), fr(466 + i * 9), 0.3, -0.5 + i * 0.14, 0.5)
for i in range(3): mx.S(wood(0.8), fr(548 + i * 4), 0.5)
mx.S(impact(40, 1.6, 0.2), fr(556), 0.6, 0, 0.6)
mx.M(choir([60, 64, 67, 72], 9.0, 0.05), fr(540), 1.0, 0, 0.8); mx.M(pad([48, 55, 64, 67, 72], 9.0, 0.045, 2400), fr(540), 1.0, 0, 0.7)
for i in range(5): mx.S(plate() * 0.6, fr(578 + i * 6), 0.4, 0.2)
beat(mx, fr(600), fr(780), 112, 36, 0.8, [72, 76, 79, 84])
# old guests knock on the glass
for i in range(10): mx.S(glass_ring(0.6) * 2 + bp(noise(0.05), 800, 4000)[:int(0.6 * SR)].tolist().__len__() * 0, fr(664 + i * 9), 0.5, -0.6)
for i in range(10): mx.S(impact(140, 0.15, 0.2) * 0.4, fr(664 + i * 9), 0.6, -0.6)
mx.S(glass_ring(2.0), fr(705), 0.6, 0.2, 0.6)  # the toast
mx.S(impact(40, 1.8, 0.1), fr(780), 0.6, 0, 0.7)
mx.typing([(14, 226, 'HE FED EVERYONE.'), (236, 340, 'WHEN HE WAS HUNGRY, THERE WAS NO SEAT.'), (350, 430, 'ONLY ONE BROUGHT HIM A PLATE.'), (440, 590, 'SO HE BUILT HIS OWN TABLE.'), (606, 776, 'REMEMBER WHO FED YOU.')])
mx.write(sys.argv[1])
