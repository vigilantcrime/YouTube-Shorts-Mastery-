"""Reel 3 'The Step' sound: frame-locked to src/goat/reel/Reel3.tsx. usage: python3 reel3_audio.py out.wav"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(840)
# --- score ---
mx.M(pad([40, 47, 52], 9.5, 0.04, 700), 0.0, 1.0, 0, 0.4)
mot = [64, 67, 71, 67, 66, 62, 64, 59]
for i, m in enumerate(mot): mx.M(piano(m, 2.6, 0.26), 0.6 + i * 1.1, 0.42, 0.3 * np.sin(i), 0.6)
for r, t0 in ((40, 0.5), (36, 4.9), (43, 9.3), (38, 13.0)): mx.M(piano(r, 4, 0.5), t0, 0.45, -0.1, 0.5)
mx.M(drone(3.5, 41.2, 0.09), fr(272), 1.0)
beat(mx, fr(412), fr(604), 128, 40, 1.0, [64, 67, 71, 74])
mx.M(pad([52, 59, 64, 71], 6.5, 0.035, 1800), fr(412), 1.0, 0, 0.6)
mx.M(drone(2.8, 36.7, 0.12), fr(600), 1.0)
mx.M(choir([60, 64, 67, 72], 5.2, 0.05), fr(690), 1.0, 0, 0.8); mx.M(pad([48, 55, 64, 67, 72], 5.0, 0.04, 2200), fr(690), 1.0, 0, 0.7)
for i, m in enumerate([72, 76, 79, 84, 79, 76]): mx.M(piano(m, 2.2, 0.2), fr(700) + i * 0.36, 0.35, 0.4 * np.sin(i), 0.7)
# --- walk in ---
for k in range(5):
    for p, off in ((-0.4, 0), (-0.2, 3), (0.0, 6), (0.3, 1)): mx.S(step(0.35), fr(4 + k * 12 + off), 1.0, p)
mx.S(lp(noise(0.5), 1000) * np.exp(-tt(0.5) * 8) * 0.2, fr(64), 1.0)
mx.S(step(0.6), fr(84), 1.0)
# --- each climber: two weighted steps on his back (creak of strain), jump, grab, pull-up, land ---
for i, t0 in enumerate((100, 160, 220)):
    pan = 0.1 * i - 0.1
    mx.S(impact(55, 0.5, 0.5), fr(t0 + 12), 0.45, pan); mx.S(creak(0.6), fr(t0 + 10), 0.45, pan, 0.3)
    mx.S(impact(60, 0.4, 0.4), fr(t0 + 22), 0.4, pan)
    mx.S(whoosh(0.4, 300, 3000), fr(t0 + 30), 0.45, pan); mx.S(grab(), fr(t0 + 42), 0.8, pan)
    mx.S(lp(noise(0.5), 900) * np.exp(-tt(0.5) * 7) * 0.25, fr(t0 + 50), 1.0, pan); mx.S(step(0.8), fr(t0 + 72), 1.0, pan)
    mx.S(mutter(30 + i, 0.6), fr(t0 + 80), 0.2, 0.4, 0.5)
# --- they laugh, never reach down ---
mx.S(step(0.5), fr(298), 1.0)
for i, t in enumerate((306, 322, 338)): mx.S(mutter(50 + i, 0.9), fr(t), 0.75, 0.5 - 0.2 * i, 0.5)
mx.S(crowd(8.0, 0.25), fr(370), 1.0, 0.5, 0.4)
mx.S(tinnitus(2.0) * 0.6, fr(350), 1.0)
# --- his own blocks ---
ARR = [430, 454, 478, 502, 526, 550, 574, 600]
for i, a in enumerate(ARR):
    mx.S(shimmer(0.4), fr(a - 16), 0.55, 0.2, 0.5); mx.S(chime(i), fr(a), 0.55, 0.1, 0.5); mx.S(step(0.8), fr(a), 1.0); mx.S(step(0.6), fr(a + 11), 1.0)
mx.S(step(0.6), fr(412), 1.0); mx.S(step(0.6), fr(630), 1.0); mx.S(step(0.6), fr(640), 1.0)
# --- drain, collapse, the fall ---
for k in range(12): mx.S(shimmer(0.5) * 0.6, fr(556 + k * 7), 0.5, 0.4 - k * 0.06, 0.6)
mx.S(power_down(1.6), fr(604), 0.5, 0.4, 0.4)
mx.S(crack(), fr(616), 0.7, 0.4); mx.S(crack(), fr(626), 0.65, 0.5); mx.S(creak(1.2), fr(630), 0.5, 0.5, 0.4)
mx.S(rumble(2.0), fr(640), 0.7, 0.4, 0.3); mx.S(debris(1.6), fr(662), 0.45, 0.4, 0.4); mx.S(stab(), fr(640), 0.4, 0, 0.5)
for i, t in enumerate((652, 662, 672)): mx.S(doppler(1.4), fr(t), 0.55, 0.3 + 0.1 * i, 0.6)
for t in (676, 686, 696): mx.S(impact(45, 0.8, 0.8), fr(t), 0.55, 0.4, 0.3)
mx.S(whoosh(0.6, 200, 2500), fr(742), 0.35)
mx.S(impact(40, 1.8, 0.1), fr(806), 0.6, 0, 0.7); mx.S(shimmer(0.8), fr(806), 0.6, 0, 0.8)
mx.typing([(14, 142, 'THEY NEEDED A WAY UP.'), (150, 268, 'HE LET THEM STAND ON HIM.'), (278, 384, 'THEY NEVER REACHED BACK DOWN.'), (430, 566, 'SO HE BUILT HIS OWN WAY UP.'), (600, 702, 'SOME PEOPLE ONLY SEE YOU AS A STEP.'), (712, 800, 'UNTIL YOU STOP BEING ONE.')])
mx.write(sys.argv[1])
