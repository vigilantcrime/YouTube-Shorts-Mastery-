"""STEP OFF: original synthesised score + SFX, frame-locked to src/nr/StepOff.tsx / PLAN2.md (150 BPM, beat = 12 frames).
usage: step_audio.py OUT.wav"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'goat'))
from sfx import *

N = 1344; mx = Mix(N); B = 0.4; T = fr
def M2(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def at(x, s): return np.pad(x, (int(s * SR), 0))
def sq(f, d): t = tt(d); return np.sign(np.sin(2 * np.pi * f * t))
def env(d, a=0.003, r=8.0): t = tt(d); return np.minimum(1, t / a) * np.exp(-t * r)
def glide(f0, f1, d, g=0.2): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * g
def musicbox(m, g=1.0):
    t = tt(1.4); f = m2f(m); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 6)) * np.exp(-t * 3.2) * np.minimum(1, t / 0.002) * 0.22 * g
def bell(m, d=0.22, g=1.0): f = m2f(m); return bp(M2(sq(f, d), sq(f * 1.48, d) * 0.8), 450, 3800) * env(d, 0.001, 11) * 0.22 * g
def riser(d): t = tt(d); return M2(glide(180, 2400, d, 0.12) * (t / d) ** 2, bp(noise(d), 800, 9000) * (t / d) ** 2.5 * 0.4)
def blip(m=84, g=1.0): t = tt(0.09); return np.sin(2 * np.pi * m2f(m) * (1 + 0.5 * np.exp(-t * 60)) * t) * np.exp(-t * 35) * 0.25 * g
def thud(g=1.0): t = tt(0.35); return (lp(noise(0.35), 260) * np.exp(-t * 18) * 1.4 + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 16)) * 0.6 * g
def cloth(): t = tt(0.3); return M2(bp(noise(0.3), 900, 6000) * np.exp(-t * 14) * 0.5, snap() * 0.35)
def roll(d): t = tt(d); return lp(noise(d), 220, 3) * 2.2 * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 3.2 * t))) * np.minimum(1, t / 0.3)
def clatter(): return M2(*[at(wood(rng.uniform(0.3, 0.7)), k * rng.uniform(0.07, 0.14)) for k in range(4)])
def rain_bed(d): t = tt(d); return (hp(noise(d), 2500) * 0.18 + bp(noise(d), 400, 1500) * 0.08) * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 0.6)
def wet_step(g=1.0): t = tt(0.16); return M2(step(g), bp(noise(0.16), 1500, 6000) * np.exp(-t * 30) * 0.25 * g)
def applause_b(d): return applause(d, 0.8)
def bar(n): return T(48 * n)

DM = [(50, 53, 57), (46, 50, 53), (43, 46, 50), (45, 49, 52)]; ROOT = [38, 34, 31, 33]
MOTIF = [74, 77, 81, 77, 76, 77, 74, 69]
LEAD = [74, 74, 77, 74, 72, 74, 69, 0, 74, 74, 77, 79, 77, 76, 74, 0]
# --- bars 0-11 (f0-575): the rat race. thin, high, clock-like (the reference's −28 dB intro, but with a pulse)
for n in range(12):
    c = n % 4; mx.M(pad(DM[c], 1.65, 0.045, 900), bar(n), 1.0, 0, 0.6)
    for k in range(8): mx.M(musicbox(MOTIF[(k + n * 3) % 8] + (12 if n >= 6 and k % 2 else 0), 0.75), bar(n) + k * B / 2, 0.85, 0.3 if k % 2 else -0.3, 0.6)
    for k in range(4): mx.M(tick(), bar(n) + k * B, 0.5, 0.2, 0.05)
    if n >= 4:
        for k in range(4): mx.M(lp(kick(0.45 + 0.04 * n), 400), bar(n) + k * B, 0.9, 0, 0.05)
mx.M(drone(T(576), 36.7, 0.07), 0, 1.0, 0, 0.2)
# white-out (f556-591) → outside: thin rain intro until the drop
mx.M(pad((50, 53, 57, 62), T(48), 0.05, 1200), T(576), 1.0, 0, 0.8)
mx.M(riser(T(36)), T(588), 1.0, 0, 0.4)
# --- DROP f624 (bar 13) → f1091: trap/phonk in D minor
def trap(n, g=1.0, roll_=False):
    c = n % 4; s = bar(n)
    for k in (0, 6, 10): mx.M(kick(0.9 * g), s + k * B / 4, 1.0, 0, 0.02)
    for k, dd in ((0, 0.6), (6, 0.35), (10, 0.5)): mx.M(sub808(ROOT[c], dd, 0.75 * g), s + k * B / 4, 1.0, 0, 0.02)
    for k in (1, 3): mx.M(clap(), s + k * B, 0.42 * g, 0, 0.35)
    for k in range(8): mx.M(hat(), s + k * B / 2, 0.09 * g, 0.35 if k % 2 else -0.2, 0.05)
    if roll_:
        for k in range(6): mx.M(hat(), s + 3 * B + k * B / 6, 0.07 * g, -0.4, 0.05)
    for k, m in enumerate(LEAD):
        if m: mx.M(bell(m + (0 if c < 2 else -2 if c == 2 else -1), 0.2), s + k * B / 4, 0.85 * g, 0.15, 0.25)
    mx.M(pad(DM[c], 1.65, 0.04, 1400), s, 1.0, 0, 0.6)
for n in range(13, 23): trap(n, 1.0, roll_=n in (15, 19, 21))
mx.M(impact(30, 2.2, 0.4), T(624), 0.9, 0, 0.3)
# f1092 GIVE UP smash: music cuts; 1092-1151 a filtered pad + heartbeat, riser into the top
i0 = int(T(1092) * SR); mx.mus[:, i0:] = 0
for k in range(3): mx.M(M2(lp(kick(0.8), 180), at(lp(kick(0.5), 180), 0.18)), T(1104) + k * 0.8, 0.9, 0, 0.1)
mx.M(pad((50, 53, 57), T(60), 0.05, 500), T(1092), 1.0, 0, 0.8)
mx.M(riser(T(40)), T(1112), 1.1, 0, 0.4)
# --- f1152 (bar 24) THE TOP: major lift D Bb C D
LIFT = [(50, 54, 57, 62), (46, 50, 53, 58), (48, 52, 55, 60), (50, 54, 57, 62)]; LR = [38, 34, 36, 38]
for n in range(24, 28):
    c = n - 24; s = bar(n); g = 1.0 if n < 27 else 0.8
    mx.M(choir([m + 12 for m in LIFT[c]], 1.7, 0.035 * g), s, 1.0, 0, 0.9)
    mx.M(pad(LIFT[c], 1.7, 0.05 * g, 2200), s, 1.0, 0, 0.6)
    for k in range(8): mx.M(musicbox(LIFT[c][k % 4] + 24 - (12 if k % 3 == 2 else 0), 0.7 * g), s + k * B / 2, 0.9, 0.35 if k % 2 else -0.35, 0.7)
    mx.M(kick(0.7 * g), s, 1.0, 0, 0.05); mx.M(kick(0.5 * g), s + 2.5 * B, 1.0, 0, 0.05); mx.M(sub808(LR[c], 1.4, 0.5 * g), s, 1.0, 0, 0.05)
    for k in (1, 3): mx.M(clap(), s + k * B, 0.28 * g, 0, 0.5)
    for k in range(8): mx.M(hat(), s + k * B / 2, 0.06 * g, 0.3, 0.05)

# ---------------- SFX ----------------
S = mx.S
S(M2(whoosh(0.3, 500, 5000), at(thud(0.8), 0.0)), 0, 0.7); S(blip(88), T(12), 0.9)
for f in (150, 168): S(M2(blip(96, 0.7), tick() * 2), T(f), 0.9)                 # salary +1 cent
S(blip(84), T(78), 0.5); S(blip(88), T(84), 0.5)                                 # tags
S(whoosh(0.4, 400, 7000), T(226), 1.0); S(M2(drone(1.6, 55, 0.12), hum(1.6, 100, 0.05)), T(240), 0.8)  # whip → door
S(M2(whoosh(0.25, 600, 4000), at(step(1.2), 0.38)), T(300), 0.7)                 # YOU hops out
S(blip(79), T(340), 0.9)                                                         # "you coming?"
S(M2(whoosh(0.25, 600, 4000), at(step(1.2), 0.38)), T(396), 0.7)                 # BRO hops out
S(grab(), T(436), 0.8)                                                           # handshake
S(cloth(), T(480), 0.9, -0.3); S(cloth(), T(481), 0.9, 0.3); S(whoosh(0.5, 800, 6000), T(482), 0.6)
S(wood(0.3), T(500), 0.5, -0.2); S(wood(0.3), T(502), 0.5, 0.2)                  # ties hit the floor
for k in range(6): S(step(0.8), T(528) + k * 0.27, 0.45, 0.2 if k % 2 else -0.2)
S(creak(0.6), T(538), 0.6); S(riser(T(20)), T(556), 0.9); S(M2(impact(32, 1.6, 0.2), whoosh(1.0, 1000, 9000) * 0.5), T(576), 0.8, 0, 0.6)
S(rain_bed(T(1092 - 576)), T(576), 1.0, 0, 0.1); S(wind(T(516), False), T(576), 0.15, 0, 0.2)
for k in range(int((719 - 584) / 8)): S(wet_step(0.7), T(584 + k * 8), 0.45, 0.2 if k % 2 else -0.2, 0.05)
S(whoosh(0.9, 300, 3000), T(728), 0.6)                                           # tilt up the stairs
def climb_steps(a, b, rate=7):
    for f in range(a, b, rate): S(step(rng.uniform(0.5, 0.9)), T(f), 0.35, 0.2 if (f // rate) % 2 else -0.2, 0.05)
climb_steps(768, 814); climb_steps(862, 910); climb_steps(956, 960); climb_steps(960, 1056, 9); climb_steps(1056, 1070); climb_steps(1140, 1182)
S(roll(T(32)), T(784), 0.9); S(M2(impact(40, 1.2, 0.6), thud(1.2)), T(816), 1.0, 0, 0.3); S(grab(), T(848), 0.8)      # DEBT
S(roll(T(32)), T(880), 0.9); S(M2(impact(40, 1.2, 0.6), thud(1.2)), T(912), 1.0, 0, 0.3); S(grab(), T(944), 0.8)      # SETBACKS
for i in range(9): S(clatter(), T(966 + i * 7), 0.55, (rnd := ((i * 37) % 9) / 4 - 1) * 0.5)                          # HATERS
S(thud(0.7), T(1000), 0.8)
S(roll(T(32)) * 1.4, T(1060), 1.0); S(M2(impact(28, 2.4, 0.9), debris(1.6) * 0.7, crack()), T(1092), 1.0, 0, 0.5)   # GIVE UP
for f in (1182, 1188): S(step(0.9), T(f), 0.4)
S(applause_b(T(120)), T(1200), 0.9, 0, 0.4); [S(blip(100 + (k % 5), 0.25), T(1206) + k * 0.06, 0.5, (k % 7) / 3.5 - 1, 0.3) for k in range(18)]  # confetti pops
S(blip(79), T(1204), 0.8); S(M2(lp(kick(0.9), 300), snap() * 0.5, shimmer(0.8)), T(1274), 0.9, 0, 0.4)  # fist bump
S(blip(88), T(1240), 0.8); S(blip(91), T(1252), 0.8)
j0 = int(T(1316) * SR); mx.mus[:, j0:] *= np.linspace(1, 0, mx.N - j0); mx.sfx[:, j0:] *= np.linspace(1, 0, mx.N - j0); mx.wet[:, j0:] *= np.linspace(1, 0.2, mx.N - j0)
mx.write(sys.argv[1], duck=0.3)
