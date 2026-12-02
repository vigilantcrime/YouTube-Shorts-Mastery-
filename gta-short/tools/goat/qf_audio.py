"""GOAT reels 13–15 (The Pit / The Flood / The Lighthouse): SFX only, frame-locked to src/goat/reel/Reel13-15.tsx.
usage: qf_audio.py 13|14|15 OUT.wav"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *

R = int(sys.argv[1])
def M(*xs):
    n = max(len(x) for x in xs); out = np.zeros(n)
    for x in xs: out[:len(x)] += x
    return out
def env(d, r): t = tt(d); return np.minimum(1, t / 0.004) * np.exp(-t * r)
def thud(g=1.0): t = tt(0.45); return (lp(noise(0.45), 260) * np.exp(-t * 16) * 1.5 + np.sin(2 * np.pi * 62 * t) * np.exp(-t * 13)) * 0.6 * g
def dirt(g=1.0): t = tt(0.6); return M(thud(0.9), bp(noise(0.6), 300, 3500) * np.exp(-t * 9) * 0.5) * g
def scrape(): t = tt(0.3); return bp(noise(0.3), 900, 5000) * np.sin(np.pi * t / 0.3) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 40 * t))) * 0.35
def splash(d=0.7, g=1.0): t = tt(d); return M(bp(noise(d), 400, 6000) * np.exp(-t * 6) * 0.7, lp(noise(d), 300) * np.exp(-t * 10) * 0.6) * g
def pour(d=0.4): t = tt(d); return bp(noise(d), 250, 2200) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t)) * np.sin(np.pi * t / d) * 0.55
def plop(): t = tt(0.25); f = 300 * (1 + 2 * np.exp(-t * 30)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18) * 0.4
def clank(g=1.0): return plate() * 0.8 * g
def chime_up(n, gap, base=72):
    out = np.zeros(int((n * gap + 1.6) * SR))
    for i in range(n):
        x = chime(i % 10, 1.2); s = int(i * gap * SR); out[s:s + len(x)] += x * 0.35
    return out
def hum_on(d=3.0): t = tt(d); return (np.sin(2 * np.pi * 110 * t) + 0.5 * np.sin(2 * np.pi * 220.7 * t)) * 0.06 * np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.5)

if R == 13:
    from math import floor
    DUR, SHOVE, LAND, LOAD0, EVERY, N, GRAB, LIMEUP = 525, 46, 82, 110, 12, 22, 392, 404
    mx = Mix(DUR)
    mx.S(crowd(1.6, 0.5), 0.0, 0.8, -0.3, 0.3); mx.S(mutter(31, 1.2), 0.3, 0.5, -0.4, 0.3)
    mx.S(whoosh(0.3, 300, 3000), fr(SHOVE - 2), 0.6, 0.1); mx.S(thud(0.6), fr(SHOVE + 2), 0.7, 0.1)
    mx.S(whoosh(1.1, 120, 2000), fr(SHOVE + 6), 0.7, 0.2, 0.5); mx.S(impact(45, 1.0, 0.5), fr(LAND), 0.9, 0.2, 0.5); mx.S(debris(1.0), fr(LAND + 1), 0.5, 0.2, 0.4)
    mx.S(drone(fr(GRAB - LOAD0), 41.2, 0.05), fr(LOAD0 - 10), 1.0, 0, 0.3)
    for i in range(N):
        t = LOAD0 + i * EVERY; pan = -0.4 if i % 2 else -0.2
        mx.S(scrape(), fr(t - 13), 0.6, pan, 0.2); mx.S(whoosh(0.22, 400, 3000), fr(t - 7), 0.35, pan * 0.5, 0.2)
        mx.S(dirt(0.8 if i < 16 else 0.7), fr(t), 0.8, 0.15, 0.3); mx.S(step(0.5), fr(t + 5), 1.0, 0.15, 0.2)
    mx.S(power_up(1.0), fr(GRAB - 30), 0.4, 0.1, 0.5)
    mx.S(M(shimmer(1.2), kaching() * 0.6), fr(GRAB), 0.9, 0.1, 0.7); mx.S(impact(38, 2.0, 0.1), fr(GRAB), 0.7, 0, 0.7)
    mx.M(choir([60, 64, 67, 72], 4.0, 0.05), fr(GRAB + 2), 0.8, 0, 0.8)
    mx.S(chime_up(N, 2 / 30), fr(LIMEUP), 0.7, 0.1, 0.6)
    for k in range(5): mx.S(clank(0.7), fr(GRAB + 30 + k * 3), 0.6, -0.5 + k * 0.06, 0.3)
    mx.S(impact(36, 1.6, 0.1), fr(500), 0.6, 0, 0.7)
    caps = [(6, 58, 'THEY LAUGHED AT THE DREAM.'), (276, 382, 'THEY TRIED TO BURY HIM. EVERY WORD BECAME A STEP.'), (424, 500, 'THANKS FOR THE LIFT.')]
elif R == 14:
    DUR, POUR0, EVERY, NP, RAFT_ON = 520, 46, 17, 16, 92
    SPILL = POUR0 + NP * EVERY + 6; OUT = SPILL + 12
    CROWD = [250, 330, 410, 490]
    mx = Mix(DUR)
    mx.S(crowd(1.5, 0.45), 0.0, 0.8, -0.4, 0.3); mx.S(mutter(77, 1.0), 0.4, 0.5, -0.4, 0.3)
    fill_d = fr(SPILL - POUR0); t_ = tt(fill_d)
    mx.S(bp(noise(fill_d), 150, 900) * (0.3 + 0.7 * t_ / fill_d) * 0.25, fr(POUR0), 1.0, 0.1, 0.4)
    for i in range(NP):
        t = POUR0 + i * EVERY; pan = -0.5 + (i % 4) * 0.1
        mx.S(pour(0.42), fr(t - 2), 0.8, pan, 0.3); mx.S(splash(0.4, 0.5), fr(t + 3), 0.6, 0.15, 0.3); mx.S(plop(), fr(t + 8), 0.8, 0.15, 0.2)
    mx.S(splash(0.6, 0.6), fr(RAFT_ON - 2), 0.7, 0.15, 0.3)
    mx.S(M(splash(1.2, 1.2), whoosh(1.0, 200, 3000) * 0.6), fr(SPILL), 1.0, -0.2, 0.5)
    fall_d = 3.0; mx.S(bp(noise(fall_d), 200, 2500) * np.sin(np.pi * tt(fall_d) / fall_d) * 0.45, fr(SPILL + 6), 1.0, -0.5, 0.4)
    for k in range(4):
        slip = SPILL + 6 + k * 5; land = slip + max(4, (CROWD[k] - 150) / 14) + 26
        mx.S(whoosh(0.5, 300, 2500), fr(slip + 4), 0.5, -0.5, 0.3); mx.S(M(thud(1.0), splash(0.5, 0.5)), fr(land), 0.9, -0.6, 0.3)
    for s in range(6): mx.S(step(0.55), fr(OUT + 12 + s * 10), 1.0, 0.4, 0.2)
    mx.S(shimmer(1.0), fr(OUT + 4), 0.6, 0.4, 0.7); mx.M(choir([62, 66, 69, 74], 3.5, 0.045), fr(OUT + 10), 0.8, 0.3, 0.8)
    tail = fr(DUR - OUT); mx.S(lp(noise(tail), 300) * 0.06 * np.minimum(1, tt(tail) / 0.5), fr(OUT), 1.0, 0, 0.3); mx.S(hum_on(fr(488 - OUT + 10)) * 0.8, fr(OUT + 20), 1.0, 0.3, 0.4)
    for d_ in range(9): mx.S(plop() * 0.5, fr(SPILL + 60 + d_ * 11), 0.6, -0.5 + (d_ % 3) * 0.1, 0.4)
    mx.S(impact(36, 1.6, 0.1), fr(488), 0.6, 0, 0.7)
    caps = [(6, 64, 'THEY WANTED HIM UNDER.'), (168, 222, 'SO THEY POURED IT ON. EVERY WORD.'), (228, 318, 'HE FLOATED ON ALL OF IT.'), (400, 486, 'IT ALWAYS COMES BACK ON THEM.')]
else:
    DUR, T0, EVERY, NC = 540, 44, 22, 12
    FT, FCATCH, CRACK, SET, HOUSE, BEAM = 330, 342, 360, 378, 384, 400
    mx = Mix(DUR)
    mx.S(crowd(1.3, 0.45), 0.0, 0.8, -0.4, 0.3)
    for i in range(NC):
        t = T0 + i * EVERY
        mx.S(whoosh(0.45, 300, 2600), fr(t - 13), 0.5, -0.2, 0.3)
        mx.S(M(grab(), thud(0.4)), fr(t), 0.8, 0.25, 0.2)
        mx.S(M(thud(1.0), rumble(0.6) * 0.3, wood(0.5) * 0), fr(t + 9), 0.9, 0.25, 0.35)
        mx.S(step(0.5), fr(t + 15), 1.0, 0.25, 0.2)
    mx.S(drone(fr(FT - T0), 38.9, 0.045), fr(T0), 1.0, 0, 0.3)
    mx.S(whoosh(1.0, 100, 1800), fr(FT), 0.8, -0.1, 0.5); mx.S(M(thud(1.6), rumble(1.0) * 0.4), fr(FCATCH), 1.0, 0.2, 0.4)
    mx.S(bp(noise(0.6), 800, 6000) * (tt(0.6) / 0.6) ** 2 * 0.4, fr(CRACK - 18), 0.7, 0.2, 0.3)
    mx.S(M(crack(), impact(48, 1.2, 0.6)), fr(CRACK), 1.0, 0.2, 0.6); mx.S(shimmer(1.4), fr(CRACK), 0.8, 0.2, 0.8); mx.S(power_up(1.2), fr(CRACK + 2), 0.4, 0.2, 0.5)
    mx.S(thud(0.6), fr(SET), 0.7, 0.1, 0.3)
    for k in range(5): mx.S(clank(0.6), fr(HOUSE + k * 3), 0.6, 0.0, 0.3)
    mx.S(M(stab() * 0.5, impact(40, 1.6, 0.1)), fr(BEAM), 0.9, 0, 0.7); mx.S(hum_on(4.5), fr(BEAM), 1.0, 0, 0.4)
    mx.S(whoosh(1.4, 200, 2600), fr(BEAM + 6), 0.6, -0.4, 0.6)
    mx.M(choir([60, 64, 67, 71, 74], 4.0, 0.05), fr(BEAM + 4), 0.8, 0, 0.8)
    for k in range(5): mx.S(M(thud(0.4), plate() * 0.3), fr(BEAM + 46 + k * 4 + 12), 0.6, -0.6 + k * 0.08, 0.3)
    mx.S(impact(36, 1.6, 0.1), fr(508), 0.6, 0, 0.7)
    caps = [(8, 96, 'THEY THREW STONES.'), (110, 214, 'HE CAUGHT EVERY ONE.'), (228, 322, 'AND BUILT WITH THEM.'), (430, 506, 'NOW THEY HAVE TO LOOK UP.')]
mx.typing(caps)
mx.write(sys.argv[2], duck=0.0)
