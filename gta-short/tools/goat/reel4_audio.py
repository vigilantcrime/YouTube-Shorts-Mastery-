"""Reel 4 'The Knife' sound, frame-locked to src/goat/reel/Reel4.tsx."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(800)
# warm trust theme (C major piano) 0–5 s, cut at the glint
for i, m in enumerate([60, 64, 67, 72, 71, 67, 64, 65, 69, 72]): mx.M(piano(m, 2.2, 0.26), 0.3 + i * 0.48, 0.42, 0.3 * np.sin(i), 0.6)
for r, t0 in ((48, 0.2), (53, 2.2), (55, 4.0)): mx.M(piano(r, 3, 0.45), t0, 0.45, -0.1, 0.5)
mx.M(pad([48, 55, 64], 5.2, 0.035, 1500), 0.0, 1.0, 0, 0.5)
# footsteps of two
for k in range(10): mx.S(step(0.4), fr(14 + k * 14), 1.0, -0.2); mx.S(step(0.35), fr(18 + k * 14), 1.0, 0.1)
mx.S(shimmer(0.6), fr(124), 0.4, 0.3, 0.5)  # he lifts the orb
mx.M(hum(4.0, 110, 0.03), fr(0), 1.0)
# the betrayal: glint, silence, heartbeat slow-mo, stab
mx.S(blade(), fr(152), 0.7, -0.2, 0.5); mx.S(stab(), fr(150), 0.45, 0, 0.6)
for b in (162, 172, 180): t = tt(0.3); mx.S(np.sin(2 * np.pi * 50 * t) * np.exp(-t * 16), fr(b), 0.7, 0, 0.1)
mx.S(whoosh(0.35, 400, 5000), fr(180), 0.6, -0.1)
mx.S(stabwound(), fr(188), 1.0, 0, 0.3); mx.S(impact(50, 1.4, 0.8), fr(188), 0.7, 0, 0.5); mx.S(tinnitus(3.5), fr(190), 1.0, 0, 0.1)
mx.M(drone(5.0, 36.7, 0.12), fr(190), 1.0)
# he drops; the orb falls and rolls
mx.S(impact(60, 0.6, 0.6), fr(232), 0.45); mx.S(glass_ring(1.5), fr(214), 0.6, 0.1, 0.6); mx.S(plate() * 0.5, fr(224), 0.5, -0.1)
# thief grabs and runs
mx.S(grab(), fr(250), 0.6, -0.2)
for k in range(9): mx.S(step(0.45), fr(262 + k * 8), 1.0, -0.4 - k * 0.04)
mx.S(mutter(7, 0.8), fr(270), 0.35, -0.5, 0.5)
# the orb dies
for k in range(6): mx.S(zap(0.15) * 0.5, fr(302 + k * 7), 0.4, -0.5)
mx.S(power_down(1.4), fr(318), 0.5, -0.5, 0.4)
# he rises
mx.S(lp(noise(0.8), 900) * np.exp(-tt(0.8) * 5) * 0.25, fr(336), 1.0)
mx.M(piano(36, 5, 0.5), fr(380), 0.45); mx.M(piano(43, 4, 0.35), fr(380), 0.35)
# palms together → ignition → new orb grows and rises
mx.S(hum(3.0, 220, 0.04) * np.linspace(0.2, 1, int(3.0 * SR)), fr(420), 1.0, 0, 0.4)
mx.S(impact(45, 1.2, 0.2), fr(452), 0.6, 0, 0.6); mx.S(power_up(2.6), fr(452), 0.5, 0, 0.5); mx.S(shimmer(0.8), fr(452), 0.6, 0, 0.7)
mx.M(choir([60, 64, 67, 72], 9.5, 0.05), fr(470), 1.0, 0, 0.8); mx.M(pad([48, 55, 64, 67, 72], 10, 0.045, 2400), fr(470), 1.0, 0, 0.7)
beat(mx, fr(540), fr(770), 120, 36, 0.8, [72, 76, 79, 84])
mx.S(whoosh(2.0, 100, 1800), fr(580), 0.45, 0, 0.6)
mx.S(impact(40, 1.8, 0.1), fr(776), 0.6, 0, 0.7); mx.S(shimmer(0.8), fr(776), 0.6, 0, 0.8)
mx.typing([(12, 122, 'HE TRUSTED HIM LIKE FAMILY.'), (150, 250, 'TRAITORS ARE NEVER STRANGERS.'), (262, 352, 'HE STOLE THE IDEA.'), (372, 520, 'BUT NOT THE MIND THAT MADE IT.'), (610, 770, 'THEY TOOK ONE. HE MADE ANOTHER.')])
mx.write(sys.argv[1])
