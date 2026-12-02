"""Reel 12 'The Spotlight' sound, frame-locked to src/goat/reel/Reel12.tsx."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(780)
SHOVES = [70, 104, 150, 196]
# spotlight hum + a lone piano under the beam
mx.S(hum(26.0, 120, 0.03), 0.0, 1.0, 0, 0.3)
mx.S(impact(60, 0.6, 0.3), 0.05, 0.5, 0, 0.6)  # the light clunks on
for i, m in enumerate([67, 71, 74, 79]): mx.M(piano(m, 2.6, 0.22), 0.4 + i * 0.6, 0.4, 0.2, 0.6)
# crowd arrives, shoves
for i in range(4):
    for k in range(5): mx.S(step(0.35), fr(-10 + i * 8 + k * 9), 1.0, -0.6 if i < 2 else 0.6)
for t in SHOVES: mx.S(impact(70, 0.4, 0.8), fr(t + 4), 0.6, 0.2, 0.3); mx.S(whoosh(0.3, 300, 3000), fr(t), 0.35, 0.2); mx.S(mutter(500 + t, 0.6), fr(t + 6), 0.4, -0.1, 0.5)
mx.S(crowd(3.0, 0.4), fr(200), 1.0, -0.2, 0.4); mx.S(applause(3.2, 0.35), fr(200), 1.0, -0.2, 0.4)
mx.M(drone(3.4, 38.9, 0.09), fr(200), 1.0)
# he leaves; the light swings off them (servo + whoosh), they go quiet
for k in range(9): mx.S(step(0.45), fr(262 + k * 12), 1.0, 0.3)
mx.S(bp(noise(1.2), 300, 1800) * np.sin(np.pi * tt(1.2) / 1.2) * 0.4, fr(300), 0.6, 0.3, 0.4); mx.S(whoosh(1.4, 150, 2200), fr(300), 0.5, 0.4, 0.5)
mx.S(mutter(777, 1.4), fr(320), 0.35, -0.4, 0.6)
for i, m in enumerate([67, 71, 74, 76, 79, 83]): mx.M(piano(m, 2.4, 0.22), fr(330) + i * 0.45, 0.4, 0.3, 0.6)
# the light becomes his stage
mx.S(power_up(1.8), fr(420), 0.5, 0.3, 0.5); mx.S(impact(36, 2.2, 0.2), fr(470), 0.8, 0.2, 0.6); mx.S(shimmer(1.2), fr(470), 0.6, 0.2, 0.8)
mx.M(choir([60, 64, 67, 72], 9.6, 0.055), fr(450), 1.0, 0, 0.8); mx.M(pad([48, 55, 64, 67, 72], 9.6, 0.045, 2400), fr(450), 1.0, 0, 0.7)
beat(mx, fr(480), fr(760), 120, 36, 0.95, [72, 76, 79, 84])
mx.S(impact(40, 1.8, 0.1), fr(760), 0.6, 0, 0.7)
mx.typing([(14, 160, 'THEY CROWDED INTO HIS LIGHT.'), (170, 300, 'THEN PUSHED HIM OUT OF IT.'), (310, 450, 'BUT THE LIGHT WAS NEVER THEIRS.'), (470, 626, 'IT FOLLOWS THE ONE WHO MADE IT.'), (640, 760, 'BE THE SOURCE.')])
mx.write(sys.argv[1])
