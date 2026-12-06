"""THE DOWN ESCALATOR: original synthesised score + SFX, frame-locked to src/nr/PLAN.md (150 BPM, 1 beat = 12 frames).
usage: audio.py OUT.wav"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'goat'))
from sfx import *

N = 1440; mx = Mix(N); B = 0.4  # one beat
T = fr
def at(x, s): return np.pad(x, (int(s * SR), 0))
def sq(f, d): t = tt(d); return np.sign(np.sin(2 * np.pi * f * t))
def env(d, a=0.003, r=8.0): t = tt(d); return np.minimum(1, t / a) * np.exp(-t * r)
def glide(f0, f1, d, g=0.2): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR) * g

# ---------- instruments ----------
def M2(*xs):
    n = max(len(x) for x in xs); o = np.zeros(n)
    for x in xs: o[:len(x)] += x
    return o
def musicbox(m, g=1.0):
    t = tt(1.4); f = m2f(m); return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 6) + 0.12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 12)) * np.exp(-t * 3.2) * np.minimum(1, t / 0.002) * 0.22 * g
def cowbell(m, d=0.22, g=1.0):
    f = m2f(m); x = (sq(f, d) + sq(f * 1.48, d) * 0.8); return bp(x, 450, 3800) * env(d, 0.001, 11) * 0.22 * g
def slam(g=1.0):  # hydraulic press hitting plate steel
    t = tt(1.0); return M2(impact(38, 1.0, 0.5) * 0.7, plate() * 0.9, lp(noise(1.0), 1800) * np.exp(-t * 28) * 0.6, sq(52, 1.0) * np.exp(-t * 14) * 0.18) * g
def hiss(d=0.5): t = tt(d); return bp(noise(d), 2500, 9000) * np.exp(-t * 5) * 0.25
def paper(d, g=1.0):
    t = tt(d); x = bp(noise(d), 1500, 7000) * (rng.random(len(t)) > 0.55) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 13 * t)))
    return lp(x, 7000) * np.sin(np.pi * t / d) ** 0.5 * 0.35 * g
def scrape(d): t = tt(d); return bp(noise(d), 300, 2200) * (0.6 + 0.4 * np.sin(2 * np.pi * 23 * t)) * np.sin(np.pi * t / d) * 0.5
def heart(): return M2(lp(kick(0.8), 180), at(lp(kick(0.5), 180), 0.18))
def riser(d): t = tt(d); return M2(glide(180, 2400, d, 0.12) * (t / d) ** 2, bp(noise(d), 800, 9000) * (t / d) ** 2.5 * 0.4)
def tape_stop(d=0.7): t = tt(d); f = 147 * np.exp(-t * 4); return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * 3) * (1 - t / d) * 0.35
def neon(i): t = tt(0.5); return M2(click() * 3, at(np.sin(2 * np.pi * m2f(86 + [0, 2, 5, 7, 9, 12, 14, 17, 19, 24][i]) * t) * np.exp(-t * 7) * 0.12, 0.005), at(hum(0.4, 120, 0.03), 0.01))
def flare(): t = tt(1.6); return M2(shimmer(0.9) * 1.4, sum(np.sin(2 * np.pi * m2f(m) * t) * np.exp(-t * 2) for m in (86, 90, 93, 98)) * 0.07)
def blip(m=84, g=1.0): t = tt(0.09); return np.sin(2 * np.pi * m2f(m) * (1 + 0.5 * np.exp(-t * 60)) * t) * np.exp(-t * 35) * 0.25 * g
def thud(g=1.0): t = tt(0.35); return (lp(noise(0.35), 260) * np.exp(-t * 18) * 1.4 + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 16)) * 0.6 * g
def cloth(): t = tt(0.3); return M2(bp(noise(0.3), 900, 6000) * np.exp(-t * 14) * 0.5, snap() * 0.35)

# ---------- score ----------
CH_MIN = [(50, 53, 57), (46, 50, 53), (43, 46, 50), (45, 49, 52)]   # Dm Bb Gm A
ROOT = [38, 34, 31, 33]
MOTIF = [74, 77, 81, 77, 76, 77, 74, 69]                             # D minor music box, 8ths
LEAD = [74, 74, 77, 74, 72, 74, 69, 0, 74, 74, 77, 79, 77, 76, 74, 0]  # cowbell 16ths per half-bar

def bar(n): return T(48 * n)
# bars 0-7 (f0-383): factory intro
for n in range(8):
    c = n % 4; mx.M(pad(CH_MIN[c], 1.65, 0.05, 900), bar(n), 1.0, 0, 0.6)
    for k in range(8):
        m = MOTIF[(k + n * 3) % 8] + (12 if n >= 4 and k % 2 else 0)
        mx.M(musicbox(m, 0.8 if k else 1.0), bar(n) + k * B / 2, 0.9, 0.3 if k % 2 else -0.3, 0.6)
    if n >= 3:  # soft pulse kick on beats, builds
        for k in range(4): mx.M(lp(kick(0.45 + 0.05 * n), 400), bar(n) + k * B, 0.9, 0, 0.05)
    if n >= 5:
        for k in range(8): mx.M(hat(), bar(n) + k * B / 2, 0.05, 0.3, 0.05)
mx.M(drone(T(384), 36.7, 0.08), 0, 1.0, 0, 0.2)
mx.M(riser(T(48)), T(336), 0.9, 0, 0.4)

# bars 8-15 (f384-767) DROP, bars 18-21 (f864-1055) back in: trap/phonk
def trap(n, g=1.0, roll=False):
    c = n % 4; s = bar(n)
    for k in (0, 6, 10): mx.M(kick(0.9 * g), s + k * B / 4, 1.0, 0, 0.02)
    for k, dd in ((0, 0.6), (6, 0.35), (10, 0.5)): mx.M(sub808(ROOT[c], dd, 0.75 * g), s + k * B / 4, 1.0, 0, 0.02)
    for k in (1, 3): mx.M(clap(), s + k * B, 0.42 * g, 0, 0.35)
    for k in range(8): mx.M(hat(), s + k * B / 2, 0.09 * g, 0.35 if k % 2 else -0.2, 0.05)
    if roll:
        for k in range(6): mx.M(hat(), s + 3 * B + k * B / 6, 0.07 * g, -0.4, 0.05)
    else:
        for k in range(4): mx.M(hat(), s + 3.5 * B + k * B / 8, 0.06 * g, 0.4, 0.05)
    for k, m in enumerate(LEAD):
        if m: mx.M(cowbell(m + (0 if c < 2 else -2 if c == 2 else -1), 0.2), s + k * B / 4, 0.85 * g, 0.15, 0.25)
    mx.M(pad(CH_MIN[c], 1.65, 0.04, 1400), s, 1.0, 0, 0.6)
for n in range(8, 16): trap(n, 1.0, roll=n in (11, 14))
for n in range(18, 22): trap(n, 1.05 if n < 21 else 1.1, roll=n == 21)
mx.M(impact(30, 2.2, 0.4), T(384), 0.9, 0, 0.3)  # drop sub-hit

# bars 16-17 (f768-863): the turn, filtered heartbeat
for k in range(6): mx.M(heart(), T(768) + 0.2 + k * 0.8, 0.9, 0, 0.1)
mx.M(pad((50, 53, 57, 60), T(96), 0.06, 500), T(768), 1.0, 0, 0.8)
mx.M(tape_stop(), T(768), 1.0, 0, 0.2)
# snare roll + riser into the top (f1008-1055)
for k in range(32): mx.M(snare(), T(1008) + k * (T(47) / 32), 0.12 + 0.3 * k / 31, 0, 0.3)
mx.M(riser(T(48)), T(1008), 1.2, 0, 0.4)

# bars 22-29 (f1056-1439): dawn, major lift D Bb C D
LIFT = [(50, 54, 57, 62), (46, 50, 53, 58), (48, 52, 55, 60), (50, 54, 57, 62)]
LROOT = [38, 34, 36, 38]
for n in range(22, 30):
    c = (n - 22) // 2 % 4; s = bar(n); fade_g = 1.0 if n < 29 else 0.7
    mx.M(choir([m + 12 for m in LIFT[c]], 1.7, 0.035 * fade_g), s, 1.0, 0, 0.9)
    mx.M(pad(LIFT[c], 1.7, 0.05 * fade_g, 2200), s, 1.0, 0, 0.6)
    for k in range(8): mx.M(musicbox(LIFT[c][k % 4] + 24 - (12 if k % 3 == 2 else 0), 0.7 * fade_g), s + k * B / 2, 0.9, 0.35 if k % 2 else -0.35, 0.7)
    if 23 <= n <= 28:
        mx.M(kick(0.7), s, 1.0, 0, 0.05); mx.M(kick(0.5), s + 2.5 * B, 1.0, 0, 0.05); mx.M(sub808(LROOT[c], 1.4, 0.5), s, 1.0, 0, 0.05)
        for k in (1, 3): mx.M(clap(), s + k * B, 0.28, 0, 0.5)
        for k in range(8): mx.M(hat(), s + k * B / 2, 0.06, 0.3, 0.05)

# ---------- SFX ----------
mx.S(slam(1.3), T(12), 1.0, 0, 0.2); mx.S(hiss(0.8), T(14), 0.6, 0.3)
mx.S(whoosh(0.35, 400, 5000), T(0), 0.6, 0, 0.1)
for f in range(48, 144, 12): mx.S(slam(0.45), T(f), 1.0, ((f // 12) % 5 - 2) * 0.3, 0.4)
for f in range(156, 384, 48): mx.S(slam(0.5), T(f), 1.0, 0.2, 0.4)
mx.S(hum(T(384), 100, 0.03), 0, 1.0, 0, 0.1)
for f, m in ((156, 88), (168, 84)): mx.S(blip(m), T(f), 1.0)
mx.S(whoosh(0.5, 300, 3000), T(240), 0.4)
mx.S(M2(whoosh(0.25, 600, 4000), at(step(1.2), 0.2)), T(246), 0.7)  # f252 hop + land
mx.S(blip(79), T(292), 0.8); mx.S(whoosh(0.22, 500, 6000), T(300), 0.9)  # whip
mx.S(M2(whoosh(0.3, 500, 4000), at(step(1.4), 0.22)), T(342), 0.7)  # BRO jump f348
mx.S(slam(1.5), T(360), 1.0, 0, 0.5)  # empty belt
mx.S(cloth(), T(366), 0.8, -0.3); mx.S(cloth(), T(368), 0.8, 0.3); mx.S(whoosh(0.5, 800, 6000), T(372), 0.6)
mx.S(wind(T(384), False), T(384), 0.25, 0, 0.3)
mx.S(M2(step(1.0), at(step(0.9), 0.2)), T(444), 0.6); mx.S(blip(79), T(456), 0.8)
for k in range(9): mx.S(step(rng.uniform(0.6, 1.0)), T(468) + k * B / 2, 0.4, 0.25 if k % 2 else -0.25, 0.1)
mx.S(paper(T(84), 1.0), T(480), 1.0, 0, 0.3)
for f in (504, 528, 552): mx.S(M2(thud(0.8), paper(0.3, 1.2)), T(f), 0.8, 0.2)
mx.S(scrape(T(24)), T(600), 0.8); mx.S(impact(40, 1.4, 0.7), T(624), 1.0, 0, 0.3); mx.S(crack(), T(624), 0.8)
for f in (684, 708, 732): mx.S(impact(58, 0.5, 0.2), T(f), 0.55, 0.3)
mx.S(impact(36, 1.2, 0.6), T(720), 1.0, 0, 0.3)
mx.S(blip(72), T(792), 0.8)
mx.S(whoosh(0.4, 200, 2500), T(864), 0.8)
for k in range(16): mx.S(step(rng.uniform(0.6, 1.0)), T(864) + k * B / 2, 0.45, 0.3 if k % 2 else -0.3, 0.1)
mx.S(grab(), T(912), 1.0, 0, 0.2); mx.S(blip(84), T(924), 0.8)
for k in range(24): mx.S(step(rng.uniform(0.6, 1.0)), T(960) + k * B / 4, 0.35, 0.25 if k % 2 else -0.25, 0.1)
mx.S(M2(impact(30, 2.6, 0.5), whoosh(1.0, 1000, 9000) * 0.5), T(1056), 1.0, 0, 0.6)
for i in range(10): mx.S(neon(i), T(1104 + i * 6), 0.9, -0.5 + i * 0.11, 0.3)
mx.S(zap(0.3) * 0.5, T(1176), 1.0, 0, 0.3)
for f in range(1212, 1296, 48): mx.S(lp(slam(0.5), 500), T(f), 1.0, 0, 0.6)
mx.S(blip(76), T(1236), 0.8)
mx.S(M2(lp(kick(1.0), 300), snap() * 0.6, at(flare(), 0.02)), T(1320), 1.0, 0, 0.5)
mx.typing([(2, 22, 'EVERY MONTH, THE SAME STAMP.'), (22, 60, 'WOULD YOU STEP OFF?'), (292, 330, 'you coming?'), (456, 490, "it's going DOWN"), (792, 830, "I'm done bro."),
           (924, 958, 'we came together.'), (1236, 1270, "they're still down there."), (1356, 1400, "TAG THE BRO WHO'D COME BACK DOWN FOR YOU.")])

# the turn: low-pass the music bed f768-863 with 60 ms crossfades
i0, i1 = int(T(768) * SR), int(T(864) * SR); xf = int(0.06 * SR)
seg = np.stack([lp(mx.mus[c, i0 - xf:i1 + xf], 380, 4) for c in range(2)]) * 0.7
w = np.ones(i1 - i0 + 2 * xf); w[:xf] = np.linspace(0, 1, xf); w[-xf:] = np.linspace(1, 0, xf)
mx.mus[:, i0 - xf:i1 + xf] = mx.mus[:, i0 - xf:i1 + xf] * (1 - w) + seg * w
# end fade f1416-1439
j0 = int(T(1416) * SR); mx.mus[:, j0:] *= np.linspace(1, 0, mx.N - j0); mx.sfx[:, j0:] *= np.linspace(1, 0, mx.N - j0); mx.wet[:, j0:] *= np.linspace(1, 0.2, mx.N - j0)
mx.write(sys.argv[1], duck=0.3)
