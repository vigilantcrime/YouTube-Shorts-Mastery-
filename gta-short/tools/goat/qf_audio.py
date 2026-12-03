"""GOAT reels 13–15 (The Pit / The Flood / The Lighthouse): SFX only, frame-locked to src/goat/reel/Reel13-15.tsx.
usage: qf_audio.py 13..18 OUT.wav"""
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
elif R == 16:
    DUR, TOSS, CATCH, BLOW, OPEN0, OPEN1, LIFT, LAND, FOLD, SPUTTER = 530, 40, 56, 62, 100, 132, 152, 356, 376, 392
    mx = Mix(DUR)
    mx.S(crowd(1.3, 0.5), 0.0, 0.8, -0.4, 0.3)
    mx.S(whoosh(0.5, 300, 3000), fr(TOSS), 0.6, 0.0, 0.3); mx.S(grab(), fr(CATCH), 0.8, 0.1, 0.2)
    for k in range(4):
        d = fr(SPUTTER + k * 6 - BLOW); t_ = tt(d)
        motor = (np.sign(np.sin(2 * np.pi * (118 + k * 7) * t_)) * 0.25 + bp(noise(d), 700, 3500) * 0.6) * np.minimum(1, t_ / 0.3)
        mx.S(lp(motor, 2400) * 0.12, fr(BLOW + k * 2), 1.0, -0.6 + k * 0.08, 0.2)
        mx.S(power_down(0.9) * 0.5, fr(SPUTTER + k * 6), 0.7, -0.6 + k * 0.08, 0.3)
    wd = fr(LAND - BLOW); tw = tt(wd); mx.S(bp(noise(wd), 250, 4000) * (0.25 + 0.75 * np.minimum(1, tw / fr(LIFT - BLOW))) * np.minimum(1, (wd - tw) / 0.6) * 0.35, fr(BLOW), 1.0, 0.1, 0.4)
    mx.S(bp(noise(0.9), 600, 5000) * np.sin(np.pi * tt(0.9) / 0.9) * 0.4, fr(OPEN0 + 2), 0.8, 0.1, 0.3)
    mx.S(bp(noise(0.25), 900, 7000) * np.exp(-tt(0.25) * 30) * 1.2, fr(OPEN1), 0.9, 0.1, 0.4)
    mx.S(whoosh(1.4, 150, 2500), fr(LIFT), 0.7, 0.2, 0.5); mx.S(power_up(1.5) * 0.5, fr(LIFT - 6), 0.5, 0.2, 0.5)
    mx.S(M(thud(1.0), bp(noise(0.5), 500, 4000) * np.exp(-tt(0.5) * 8) * 0.4), fr(LAND), 0.9, 0.4, 0.4)
    mx.S(bp(noise(0.8), 500, 4000) * np.sin(np.pi * tt(0.8) / 0.8) * 0.3, fr(FOLD), 0.7, 0.4, 0.3)
    mx.M(choir([62, 66, 69, 74], 4.0, 0.05), fr(LAND + 4), 0.8, 0.3, 0.8); mx.S(shimmer(1.0), fr(LAND), 0.6, 0.4, 0.8)
    td = fr(DUR - SPUTTER); mx.S(bp(noise(td), 200, 1500) * 0.12 * np.minimum(1, tt(td) / 0.6), fr(SPUTTER), 1.0, 0.2, 0.4); mx.S(drone(td, 41.2, 0.04), fr(SPUTTER), 1.0, 0, 0.3)
    mx.S(impact(36, 1.6, 0.1), fr(504), 0.6, 0, 0.7)
    caps = [(6, 58, "THEY SAID HE'D NEVER FLY."), (110, 200, 'SO THEY TRIED TO BLOW HIM AWAY.'), (220, 330, 'THE HARDER THEY BLEW, THE HIGHER HE FLEW.'), (420, 504, 'KEEP BLOWING.')]
elif R == 17:
    DUR, NA, C0, STEP = 520, 12, 110, 22
    climbEnd = C0 + 10 * STEP; TOPT = climbEnd + 30; LOB = TOPT + 12; LOBLAND = LOB + 20; PULL = LOBLAND + 8; PLANT = PULL + 30
    def twang(g=1.0): t = tt(0.5); return (np.sin(2 * np.pi * 140 * t * (1 + 0.1 * np.exp(-t * 20))) * np.exp(-t * 9) * 0.5 + bp(noise(0.5), 1500, 6000) * np.exp(-t * 40) * 0.4) * g
    def thunk(g=1.0): t = tt(0.4); return M(thud(0.8), np.sin(2 * np.pi * 220 * t) * np.exp(-t * 12) * np.sin(2 * np.pi * 18 * t) * 0.3) * g
    mx = Mix(DUR)
    mx.S(crowd(1.0, 0.45), 0.0, 0.8, -0.5, 0.3)
    for i in range(NA):
        t = 30 + i * 20; pan = -0.6 + (i % 4) * 0.08
        mx.S(creak(0.4) * 0.5, fr(t - 22), 0.5, pan, 0.2); mx.S(twang(), fr(t - 10), 0.7, pan, 0.3); mx.S(whoosh(0.33, 800, 5000), fr(t - 10), 0.45, 0.0, 0.2); mx.S(thunk(), fr(t), 0.9, 0.3, 0.3)
    mx.S(M(step(0.6), whoosh(0.3, 300, 2000) * 0.5), fr(C0 - 8), 0.8, 0.2, 0.2)
    for k in range(10):
        t0 = C0 + k * STEP; mx.S(grab() * 0.8, fr(t0 + 9), 0.7, 0.25, 0.2); mx.S(step(0.4), fr(t0 + 20), 1.0, 0.25, 0.2)
    mx.S(bp(noise(0.9), 400, 3000) * np.sin(np.pi * tt(0.9) / 0.9) * 0.4, fr(climbEnd), 0.7, 0.2, 0.3)
    mx.S(twang(1.4), fr(LOB), 0.8, -0.5, 0.4); mx.S(whoosh(0.8, 300, 3000), fr(LOB), 0.6, 0.0, 0.4); mx.S(M(thunk(1.5), rumble(0.6) * 0.3), fr(LOBLAND), 1.0, 0.4, 0.4)
    mx.S(creak(0.6) * 0.6, fr(PULL + 2), 0.7, 0.4, 0.3); mx.S(M(thud(1.2), impact(50, 0.8, 0.3) * 0.6), fr(PLANT), 0.9, 0.3, 0.5)
    mx.S(bp(noise(1.0), 600, 5000) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * tt(1.0))) * np.sin(np.pi * tt(1.0) / 1.0) * 0.35, fr(PLANT + 2), 0.8, 0.3, 0.4)
    mx.S(shimmer(1.0), fr(PLANT + 4), 0.6, 0.3, 0.8); mx.M(choir([60, 64, 67, 72], 4.0, 0.05), fr(PLANT + 6), 0.8, 0.2, 0.8)
    mx.S(impact(36, 1.6, 0.1), fr(500), 0.6, 0, 0.7)
    caps = [(6, 58, 'THEY TOOK AIM AT HIM.'), (120, 210, 'EVERY SHOT MISSED AND STUCK.'), (226, 320, 'HE CLIMBED EVERY ONE.'), (438, 500, 'NOW IT FLIES HIS FLAG.')]
elif R == 18:
    DUR, HEAVE0, EVERY, NH = 520, 60, 22, 12
    STEPOFF = HEAVE0 + NH * EVERY + 8; UNCLIP = STEPOFF + 22; SLACK = UNCLIP + 4
    def squeak(): t = tt(0.35); f = 900 + 500 * np.sin(np.pi * t / 0.35); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.35) * 0.06
    def ropezip(d=0.35): t = tt(d); return bp(noise(d), 1200, 6000) * np.sin(np.pi * t / d) * 0.4
    mx = Mix(DUR)
    mx.S(crowd(1.4, 0.5), 0.0, 0.8, -0.4, 0.3)
    mx.S(M(plate() * 0.4, click() * 3), fr(44), 0.8, 0.3, 0.2)
    for i in range(NH):
        t = HEAVE0 + i * EVERY
        mx.S(ropezip(), fr(t), 0.8, -0.1, 0.2); mx.S(squeak(), fr(t + 1), 0.9, 0.2, 0.3); mx.S(creak(0.45) * 0.5, fr(t + 2), 0.6, 0.2, 0.2)
        mx.S(M(step(0.5), step(0.4)), fr(t + 3), 1.0, -0.5, 0.2)
    mx.S(drone(fr(STEPOFF - HEAVE0), 41.2, 0.04), fr(HEAVE0), 1.0, 0, 0.3)
    mx.S(step(0.7), fr(STEPOFF + 10), 1.0, 0.4, 0.2); mx.S(shimmer(0.9), fr(STEPOFF + 6), 0.6, 0.4, 0.8)
    mx.S(M(plate() * 0.5, click() * 3), fr(UNCLIP), 0.9, 0.4, 0.3)
    mx.S(M(whoosh(0.7, 400, 4000), ropezip(0.6)), fr(SLACK), 0.9, 0.0, 0.4)
    for k in range(4): mx.S(M(thud(1.0), bp(noise(0.3), 300, 2000) * np.exp(-tt(0.3) * 12) * 0.4), fr(SLACK + k * 2 + 16), 0.8, -0.6 + k * 0.06, 0.3)
    mx.S(thud(0.5), fr(SLACK + 30), 0.6, -0.3, 0.3)
    mx.M(choir([62, 65, 69, 74], 4.0, 0.05), fr(STEPOFF + 12), 0.8, 0.3, 0.8)
    td = fr(DUR - STEPOFF + 10); mx.S(lp(noise(td), 400) * 0.08 * np.minimum(1, tt(td) / 0.6), fr(STEPOFF - 10), 1.0, 0, 0.4); mx.S(drone(td, 38.9, 0.045), fr(STEPOFF - 10), 1.0, 0, 0.3)
    mx.S(impact(36, 1.6, 0.1), fr(498), 0.6, 0, 0.7)
    caps = [(6, 56, 'THEY WANTED TO DRAG HIM DOWN.'), (100, 196, 'SO THEY PULLED. HARDER.'), (212, 318, 'EVERY PULL RAISED HIM.'), (412, 496, 'LET THEM PULL.')]
elif R == 19:
    DUR, P0, EVERY, NP = 520, 56, 24, 8
    LAUNCH = P0 + NP * EVERY + 34; LANDT = LAUNCH + 60
    def boing(): t = tt(1.4); f = 90 * (1 + 2.5 * np.exp(-t * 3)) * (1 + 0.08 * np.sin(2 * np.pi * 9 * t) * np.exp(-t * 2)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) * 0.6
    def groan(d=0.5, f0=60): t = tt(d); return lp(np.sign(np.sin(2 * np.pi * f0 * t * (1 + 0.2 * np.sin(2 * np.pi * 3 * t)))) * 0.3 + noise(d) * 0.2, 500) * np.sin(np.pi * t / d) * 0.5
    mx = Mix(DUR)
    mx.S(crowd(1.6, 0.5), 0.0, 0.8, 0, 0.3); mx.S(mutter(19, 1.0), 0.6, 0.4, -0.4, 0.3)
    for i in range(NP):
        t = P0 + i * EVERY; pan = -0.5 if i % 2 == 0 else 0.5
        mx.S(M(plate() * 0.9, thud(0.6)), fr(t), 0.9, pan, 0.3); mx.S(groan(0.5, 70 - i * 4), fr(t + 1), 0.7, 0.0, 0.3); mx.S(creak(0.5) * 0.4, fr(t + 2), 0.6, 0, 0.2)
    td = fr(LAUNCH - P0); mx.S(drone(td, 41.2 - 2, 0.05) , fr(P0), 1.0, 0, 0.3)
    mx.S(bp(noise(0.8), 600, 6000) * (tt(0.8) / 0.8) ** 2 * 0.45, fr(LAUNCH - 24), 0.8, 0, 0.3); mx.S(power_up(0.8) * 0.5, fr(LAUNCH - 24), 0.5, 0, 0.4)
    mx.S(M(boing(), impact(44, 1.4, 0.4)), fr(LAUNCH), 1.0, 0, 0.5); mx.S(whoosh(1.4, 150, 3000), fr(LAUNCH + 1), 0.8, 0.2, 0.5)
    for i in range(NP):
        n = i // 2; land = LAUNCH + 18 + n * 4 + i
        mx.S(M(plate() * 0.7, thud(0.7)), fr(land), 0.8, (-0.6 if i % 2 == 0 else 0.6), 0.3)
    mx.S(M(plate() * 0.6, thud(0.5)), fr(LAUNCH + 16), 0.7, 0, 0.3)
    mx.S(M(thud(1.1), impact(50, 0.8, 0.2) * 0.5), fr(LANDT), 0.9, 0.4, 0.4); mx.S(shimmer(1.0), fr(LANDT), 0.6, 0.4, 0.8)
    mx.M(choir([60, 64, 67, 72], 4.0, 0.05), fr(LANDT + 4), 0.8, 0.3, 0.8)
    tl = fr(DUR - LANDT); mx.S(lp(noise(tl), 400) * 0.07 * np.minimum(1, tt(tl) / 0.6), fr(LANDT), 1.0, 0, 0.4); mx.S(drone(tl, 38.9, 0.045), fr(LANDT), 1.0, 0, 0.3)
    mx.S(impact(36, 1.6, 0.1), fr(496), 0.6, 0, 0.7)
    caps = [(6, 58, 'THEY PILED IT ON.'), (110, 200, 'EVERY WEIGHT PUSHED HIM DOWN.'), (212, 268, 'OR SO THEY THOUGHT.'), (404, 494, 'PRESSURE IS WHAT LAUNCHED HIM.')]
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
