"""Reel 6 'The Battery' sound, frame-locked to src/goat/reel/Reel6.tsx."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *
mx = Mix(780)
PLUG = [100, 140, 180, 214]; RIP = [402, 422, 442, 460]
# his energy hum: pitch and level follow the battery
def batt(f):
    if f < 230: return 100 - 8 * min(1, max(0, (f - 100) / 130))
    if f < 390: return 92 - 80 * min(1, (f - 230) / 150)
    if f < 500: return 12
    return 12 + 88 * min(1, (f - 500) / 110)
N = mx.N; t = np.arange(N) / SR; fidx = np.minimum(779, (t * 30).astype(int)); lv = np.array([batt(i) for i in range(780)])[fidx] / 100
lv = lp(lv, 4, 1); f0 = 55 + 55 * lv; ph = 2 * np.pi * np.cumsum(f0) / SR
hum_sig = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3.01 * ph)) * 0.05 * (0.25 + lv)
mx.M(hum_sig, 0.0, 1.0, 0, 0.2)
# music: bright opening, drains to a detuned drone, silence, then the recharge lift
for i, m in enumerate([64, 67, 71, 76, 74, 71, 67, 69]): mx.M(piano(m, 2.4, 0.24), 0.3 + i * 0.45, 0.4, 0.3 * np.sin(i), 0.6)
mx.M(pad([52, 59, 64, 71], 7.5, 0.035, 1600), 0.0, 1.0, 0, 0.5)
mx.M(drone(6.0, 38.9, 0.1), fr(240), 1.0)
for i, m in enumerate([64, 62, 60, 59, 57]): mx.M(piano(m, 2.6, 0.22), fr(250) + i * 1.0, 0.35, -0.2, 0.7)
# walk-ins, plugs, drain pulses
for k, p in enumerate(PLUG):
    pan = -0.5 if k < 2 else 0.5
    for s in range(5): mx.S(step(0.35), fr(p - 62 + s * 12), 1.0, pan)
    mx.S(click() * 4, fr(p), 0.8, pan * 0.4); mx.S(zap(0.3), fr(p), 0.45, pan * 0.4, 0.3)
for fr_ in range(110, 392, 6): mx.S(np.sin(2 * np.pi * (900 - fr_) * tt(0.05)) * np.exp(-tt(0.05) * 60) * 0.12, fr(fr_), 1.0, 0.5 * np.sin(fr_))
mx.S(power_down(2.2), fr(330), 0.5, 0, 0.4); mx.S(impact(60, 0.6, 0.5), fr(378), 0.5)
# rips
for k, r in enumerate(RIP):
    pan = -0.5 if k < 2 else 0.5
    mx.S(snap(), fr(r), 0.9, pan * 0.4, 0.3); mx.S(zap(0.5), fr(r), 0.6, pan * 0.4, 0.4); mx.S(whoosh(0.4, 300, 4000), fr(r + 2), 0.5, pan)
    mx.S(impact(50, 0.7, 0.7), fr(r + 30), 0.5, pan)
# recharge and flare
mx.S(power_up(3.6), fr(500), 0.55, 0, 0.5)
for i in range(16): mx.S(shimmer(0.4) * 0.5, fr(500 + i * 7), 0.5, 0.6 * np.sin(i), 0.6)
mx.S(impact(36, 2.2, 0.2), fr(620), 0.9, 0, 0.6); mx.S(shimmer(1.2), fr(620), 0.7, 0, 0.8)
mx.M(choir([60, 64, 67, 72], 5.4, 0.055), fr(610), 1.0, 0, 0.8); mx.M(pad([48, 55, 64, 67, 72], 5.4, 0.045, 2400), fr(610), 1.0, 0, 0.7)
beat(mx, fr(620), fr(760), 120, 36, 0.9, [72, 76, 79, 84])
mx.S(impact(40, 1.8, 0.1), fr(760), 0.6, 0, 0.7)
mx.typing([(20, 160, 'EVERYONE NEEDED SOMETHING.'), (236, 384, 'NOBODY ASKED HOW HE WAS.'), (394, 490, 'SO HE UNPLUGGED.'), (508, 640, 'ALONE, HE RECHARGED.'), (650, 760, 'PROTECT YOUR ENERGY.')])
mx.write(sys.argv[1])
