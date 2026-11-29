"""GTA 6 vs British police — original score + SFX + VO mix (all synthesised here; no samples, no licensed music).
usage: python3 -I audio.py cues.json vo.wav out.wav dur
Concept: every round opens with a bright 'game' synth arpeggio, then drops into a dark control-room pulse ('Britain')."""
import sys, json
import numpy as np, soundfile as sf
from scipy import signal

SR = 48000
C = json.load(open(sys.argv[1])); vo_path, out_path, DUR = sys.argv[2], sys.argv[3], float(sys.argv[4])
c = lambda k: C[k]; N = int(SR * DUR); T = np.arange(N) / SR; rng = np.random.default_rng(606)

def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, min(0.98, f / (SR / 2)), 'low', output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a / (SR / 2), min(0.98, b / (SR / 2))], 'band', output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def env(n, a, d):
    t = np.arange(n) / SR; e = np.exp(-t / d); na = max(1, int(a * SR)); e[:na] *= np.linspace(0, 1, na); return e
def place(buf, x, at, g=1.0, pan=0.0):
    i = int(round(at * SR)); L = np.cos((pan + 1) * np.pi / 4) * g; Rr = np.sin((pan + 1) * np.pi / 4) * g
    if i >= N or i + len(x) <= 0: return
    a = max(0, -i); j = min(N, i + len(x)); buf[0, max(i, 0):j] += L * x[a:a + j - max(i, 0)]; buf[1, max(i, 0):j] += Rr * x[a:a + j - max(i, 0)]
def seg(a, b, fi=1.0, fo=1.0): return np.clip((T - a) / fi, 0, 1) * np.clip((b - T) / fo, 0, 1)

R_KEYS = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7']
V_KEYS = ['v1', 'tworounds', 'v3', 'v4', 'v5', 'v6', 'v7']

# ---------- room tone: HVAC hum + faint radio hiss ----------
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
hum = (np.sin(2 * np.pi * 50 * T) * 0.02 + np.sin(2 * np.pi * 100 * T) * 0.01) + lp(rng.standard_normal(N), 300) * 0.05
air = bp(rng.standard_normal(N), 1500, 6000) * 0.01 * (0.6 + 0.4 * np.sin(2 * np.pi * T / 17))
mus += np.stack([hum + air, hum + np.roll(air, 900)])

# ---------- Britain: dark pulse (sub + filtered saw pad) ----------
BPM = 96; B = 60 / BPM
roots = [38, 38, 41, 36, 38, 34, 41, 38]  # D, D, F, C, D, Bb, F, D per section (intro + 7 rounds)
bounds = [0] + [c(k) for k in R_KEYS] + [c('addup'), DUR]
for si in range(len(bounds) - 1):
    a, b = bounds[si], bounds[si + 1]; r = roots[min(si, len(roots) - 1)]; n = int((b - a + 2) * SR); tt = np.arange(n) / SR
    pad = np.zeros(n)
    for m, g in ((r, 0.35), (r + 7, 0.18), (r + 12, 0.14), (r + 15, 0.08)):
        for d in (-0.06, 0.05): pad += g * (2 * ((m2f(m) * 2 ** (d / 12) * tt + rng.uniform()) % 1) - 1)
    pad = lp(pad, 520, 4) * 0.22; e = np.clip(tt / 2.5, 0, 1) * np.clip((b - a + 1.5 - tt) / 1.5, 0, 1); place(mus, pad * e, a, 1.0, 0)
    # pulse starts 3 s after the round opens (after the game arp)
    start = a + (3.2 if si > 0 else 9.5); t = start
    while t < b - 0.3:
        kn = int(0.4 * SR); kt = np.arange(kn) / SR; kick = np.sin(2 * np.pi * (42 * kt + 70 * (1 - np.exp(-kt * 28)) / 28)) * np.exp(-kt * 9)
        place(mus, kick, t, 0.5 * min(1, (t - start) / 4 + 0.3))
        tick = bp(noise(0.025), 3000, 9000) * env(int(0.025 * SR), 0.0005, 0.006)
        place(mus, tick, t + B / 2, 0.12, 0.35); place(mus, tick, t + B * 0.75, 0.07, -0.35)
        t += B

# ---------- the game: bright synth arpeggio at every round start + intro ----------
def arp(at, root, dur=3.0, g=0.16):
    pat = [0, 7, 12, 16, 19, 16, 12, 7]; step = B / 4; k = 0; t = at
    while t < at + dur:
        m = root + 24 + pat[k % len(pat)]; n = int(0.22 * SR); tt = np.arange(n) / SR
        x = (2 * ((m2f(m) * tt) % 1) - 1) * 0.5 + np.sign(np.sin(2 * np.pi * m2f(m) * 1.005 * tt)) * 0.3
        x = lp(x, 3200) * np.exp(-tt * 14); place(mus, x, t, g * (1 - (t - at) / dur * 0.5), 0.5 * np.sin(k)); t += step; k += 1
arp(0.3, 38, 9.0, 0.11)
for k, r in zip(R_KEYS, roots[1:]): arp(c(k) - 0.35, r, 3.2)
arp(c('addup') - 0.2, 38, 3.0, 0.1)

# ---------- SFX ----------
def whoosh(d=0.8, lo=200, hi=3500): n = int(d * SR); x = bp(noise(d), lo, hi); return x * np.sin(np.linspace(0, np.pi, n)) ** 2
def thud(f=55, d=0.6): n = int(d * SR); tt = np.arange(n) / SR; return np.sin(2 * np.pi * (f * tt + 35 * (1 - np.exp(-tt * 22)) / 22)) * np.exp(-tt * 6) + lp(noise(d), 800) * np.exp(-tt * 25) * 0.5
def crt_on():
    n = int(0.5 * SR); tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * 15600 * tt) * 0.15 * np.exp(-tt * 3) + bp(noise(0.5), 200, 2000) * np.exp(-tt * 18) * 0.8 + np.sin(2 * np.pi * 60 * tt) * np.exp(-tt * 8) * 0.5)
def squelch():
    n = int(0.28 * SR); tt = np.arange(n) / SR; return bp(noise(0.28), 800, 3500) * np.exp(-tt * 9) * 0.9 + np.sin(2 * np.pi * 1200 * tt) * (tt < 0.05) * 0.3
def flap(k=10):
    o = np.zeros(int((0.06 + k * 0.05) * SR))
    for i in range(k):
        s = int(i * 0.05 * SR); x = bp(noise(0.02), 1500, 7000) * env(int(0.02 * SR), 0.0005, 0.004); o[s:s + len(x)] += x * (0.5 + 0.5 * rng.random())
    return o
def beep(f=1800, d=0.07): n = int(d * SR); tt = np.arange(n) / SR; return np.sin(2 * np.pi * f * tt) * np.exp(-tt * 30)
def alarm(d=1.6): n = int(d * SR); tt = np.arange(n) / SR; f = np.where((tt * 4) % 1 < 0.5, 960, 760); return np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 * np.clip((d - tt) * 3, 0, 1)
def hiss(d=1.5): n = int(d * SR); tt = np.arange(n) / SR; return hp(noise(d), 2500) * np.exp(-tt * 1.6) * 0.6
def engine(d=6): n = int(d * SR); tt = np.arange(n) / SR; x = 2 * ((np.cumsum(55 + 8 * np.sin(tt * 2)) / SR) % 1) - 1; return lp(x, 300, 3) * 0.6 * np.clip(tt * 2, 0, 1) * np.clip((d - tt), 0, 1)
def riser(d, f0=120, f1=1400): n = int(d * SR); tt = np.arange(n) / SR; f = f0 * (f1 / f0) ** (tt / d); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + bp(noise(d), 600, 7000) * 0.3) * (tt / d) ** 2

S = lambda x, at, g=1.0, pan=0.0: place(sfx, x, at, g, pan)
ON = [c('informant') - 0.2, c('doorbell'), c('bus'), c('shop'), c('britain'), 0.4, c('dpia'), c('motorway'), c('anpr'), c('tpac'), c('famously') - 0.4, c('software')]
for i, t0 in enumerate(ON): S(crt_on(), t0, 0.35, (i % 4 - 1.5) / 2)
for k in R_KEYS: S(squelch(), c(k) - 0.4, 0.5)
for k in V_KEYS: S(thud(50, 0.8), c(k) - 0.1, 0.6); S(squelch(), c(k) + 0.9, 0.3); S(flap(12), c(k) + 1.6, 0.55)
S(flap(16), c('score0') - 0.5, 0.45)
# ANPR reads: quiet beep cadence; hits louder
t = c('anpr'); i = 0
while t < c('tworounds'):
    hit = t > c('flags') and i % 3 == 0; S(beep(2400 if hit else 1700, 0.06), t, 0.18 if hit else 0.05, 0.3); t += 0.55; i += 1
S(alarm(1.8), c('alert'), 0.25)
# counters
for k in ('fixed', 'mobile', 'reads'):
    for j in range(16): S(beep(3000, 0.02), c(k) + j * 0.1, 0.05)
# tactics
S(engine(9), c('stinger'), 0.3); S(hiss(2.5), c('stinger') + 3.5, 0.35); S(engine(12), c('box'), 0.32); S(hiss(1.2), c('static') + 3.5, 0.25)
for j in range(4): S(whoosh(0.5, 300, 2500), c('box') + 0.6 + j * 0.7, 0.18, -0.6 + j * 0.4)
# motorway chase pass
S(whoosh(2.4, 120, 1800), c('motorway') + 0.5, 0.3)
# escalation: helicopter flutter
n = int(4 * SR); tt = np.arange(n) / SR; heli = lp(noise(4), 400) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 11 * tt))) * np.clip(tt, 0, 1) * np.clip(4 - tt, 0, 1); S(heli, c('heli') - 0.4, 0.4)
# palantir: data tones as the link chart draws
for j in range(7): S(beep(880 * 2 ** (j / 7), 0.12), c('palantir') + 1 + j * 0.45, 0.12, -0.6 + j * 0.2)
for j in range(10): S(beep(660 * 2 ** (j / 12), 0.1), c('sits') + j * 0.25, 0.07)
# camera move whooshes on long moves (one per round start + wide pulls)
for k in ('question', 'different1', 'quieter', 'crashed', 'mean', 'addup', 'realistic'): S(whoosh(1.2, 150, 2200), c(k) - 0.2, 0.22)
# alley dive
S(riser(2.0, 90, 900), c('alley') - 1.6, 0.25); S(thud(40, 1.4), c('alley') + 0.4, 0.4)
for j in range(6): S(beep(1500, 0.04), c('final') + j * 0.08, 0.06)
S(thud(45, 1.6), c('final'), 0.5)

# ---------- mix with ducking ----------
vo, sr = sf.read(vo_path, always_2d=True); assert sr == SR; vo = vo.mean(axis=1); vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
ev = np.sqrt(lp(vo ** 2, 6, 1).clip(0)); ev /= ev.max() + 1e-9; duck = lp(1 - 0.5 * np.clip(ev * 3.5, 0, 1), 3, 1)
out = np.stack([vo, vo]) + mus * duck * 0.5 + sfx * 0.85
out /= np.abs(out).max() / 0.95; out *= np.clip((DUR - T) / 2.0, 0, 1)
sf.write(out_path, out.T.astype(np.float32), SR, subtype='FLOAT'); print('ok', round(float(np.abs(out).max()), 3))
