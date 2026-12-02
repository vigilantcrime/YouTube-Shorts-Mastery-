"""Reel 5 'The Bucket' sound, frame-locked to src/goat/reel/Reel5.tsx."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(800)
def metal_scrape(d=0.5): t = tt(d); return bp(noise(d), 1800, 6500) * (0.5 + 0.5 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * t / d) * 0.25
def clang():
    t = tt(2.2); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (1.4 + i * 0.6)) for i, f in enumerate((233, 371, 587, 811, 1240))) * 0.12
    im = impact(70, 0.4, 0.5) * 0.4; x[:len(im)] += im; return x
# inside: resonant steel room tone + crowd bed
mx.M(hum(18.0, 58, 0.03), 0.0, 1.0, 0, 0.3); mx.S(crowd(18.5, 0.22), 0.0, 1.0, 0.2, 0.4)
mx.M(drone(18.0, 41.2, 0.07), 0.0, 1.0)
# tense pulse while he climbs (each attempt faster)
for a, b, bpm in ((60, 150, 92), (235, 320, 104), (400, 520, 120)):
    B = 60 / bpm; t = fr(a); k = 0
    while t < fr(b):
        mx.M(kick(0.55), t, 1.0, 0, 0.1)
        if k % 2: mx.M(hat(), t, 0.08, 0.3, 0.1)
        t += B; k += 1
for a, b in ((60, 150), (235, 320), (400, 520)):
    for t in range(a, b, 9): mx.S(metal_scrape(0.25), fr(t), 0.4, -0.5, 0.3)
# grabs, drags, falls
for g, fall in ((150, 176), (320, 350)):
    mx.S(grab(), fr(g), 0.9, -0.4); mx.S(stab(), fr(g), 0.35, 0, 0.5); mx.S(whoosh(0.5, 200, 2500), fr(g + 8), 0.5, -0.3)
    mx.S(impact(48, 1.1, 0.8), fr(fall), 0.8, -0.2, 0.4); mx.S(clang(), fr(fall), 0.45, -0.3, 0.6)
    for i in range(3): mx.S(mutter(g + i, 0.8), fr(fall + 6 + i * 8), 0.5, 0.2 * i, 0.5)
mx.S(grab(), fr(470), 0.9, -0.4)
mx.S(impact(75, 0.5, 1.3), fr(480), 1.0, -0.4, 0.3); mx.S(whoosh(0.3, 400, 5000), fr(476), 0.6, -0.4)
mx.S(doppler(1.2), fr(482), 0.5, -0.2, 0.6); mx.S(impact(45, 0.8, 0.7), fr(500), 0.5, -0.2)
# over the rim: clang, silence, light
mx.S(clang(), fr(528), 0.7, -0.5, 0.7); mx.S(grab(), fr(520), 0.6, -0.5)
mx.M(choir([60, 64, 67, 72], 8.6, 0.05), fr(548), 1.0, 0, 0.8); mx.M(pad([48, 55, 64, 67, 72], 8.6, 0.045, 2200), fr(548), 1.0, 0, 0.7)
mx.S(shimmer(1.0), fr(548), 0.6, -0.4, 0.7)
mx.S(whoosh(0.8, 150, 2000), fr(600), 0.5, -0.4); mx.S(impact(40, 1.4, 0.6), fr(622), 0.8, -0.3, 0.4)
# hands reaching up, muttering fading away
for i in range(6): mx.S(mutter(70 + i, 1.0), fr(560 + i * 18), 0.4 * (1 - i / 7), 0.4, 0.6)
for k in range(10): mx.S(step(0.55), fr(640 + k * 12), 1.0, -0.2)
beat(mx, fr(640), fr(780), 120, 36, 0.85, [72, 76, 79, 84])
mx.S(impact(40, 1.8, 0.1), fr(780), 0.6, 0, 0.7); mx.S(shimmer(0.8), fr(780), 0.6, 0, 0.8)
mx.typing([(14, 146, 'HE TRIED TO CLIMB OUT.'), (160, 360, 'EVERY TIME, THEY PULLED HIM BACK.'), (384, 520, 'THE THIRD TIME, HE KICKED.'), (548, 680, 'CRABS IN A BUCKET HATE THE ONE WHO CLIMBS.'), (690, 780, 'CLIMB ANYWAY.')])
mx.write(sys.argv[1])
