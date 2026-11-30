"""GTA 6 Is Watching You — original score + SFX + VO mix (synthesised; game audio muted). usage: audio.py cues.json Film.tsx vo.wav out.wav dur"""
import sys, json, re
import numpy as np, soundfile as sf
from scipy import signal
SR = 48000
C = json.load(open(sys.argv[1])); src = open(sys.argv[2]).read(); vo_path, out_path, DUR = sys.argv[3], sys.argv[4], float(sys.argv[5])
c = lambda k: C[k]; N = int(SR * DUR); T = np.arange(N) / SR; rng = np.random.default_rng(1306)
def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, min(0.98, f / (SR / 2)), 'low', output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a / (SR / 2), min(0.98, b / (SR / 2))], 'band', output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def env(n, a, d): t = np.arange(n) / SR; e = np.exp(-t / d); na = max(1, int(a * SR)); e[:na] *= np.linspace(0, 1, na); return e
def place(buf, x, at, g=1.0, pan=0.0):
    i = int(round(at * SR)); L = np.cos((pan + 1) * np.pi / 4) * g; R = np.sin((pan + 1) * np.pi / 4) * g
    if i >= N or i + len(x) <= 0: return
    a = max(0, -i); j = min(N, i + len(x)); buf[0, max(i, 0):j] += L * x[a:a + j - max(i, 0)]; buf[1, max(i, 0):j] += R * x[a:a + j - max(i, 0)]
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
BPM = 92; B = 60 / BPM
CH = ['ch1', 'whoswatching', 'strange', 'together', 'fair']; bounds = [0] + [c(k) for k in CH] + [DUR]; roots = [40, 40, 43, 38, 41, 45]
for si in range(len(bounds) - 1):
    a, b = bounds[si], bounds[si + 1]; r = roots[si]; n = int((b - a + 2) * SR); tt = np.arange(n) / SR; pad = np.zeros(n)
    for m, g in ((r, 0.3), (r + 7, 0.16), (r + 12, 0.12), (r + 15, 0.08), (r + 19, 0.05)):
        for d in (-0.07, 0.06): pad += g * (2 * ((m2f(m) * 2 ** (d / 12) * tt + rng.uniform()) % 1) - 1)
    pad = lp(pad, 650, 4) * 0.22 * np.clip(tt / 2, 0, 1) * np.clip((b - a + 1.5 - tt) / 1.5, 0, 1); place(mus, pad, a)
    t = a + 0.6
    while t < b - 0.3:
        kn = int(0.35 * SR); kt = np.arange(kn) / SR; kick = np.sin(2 * np.pi * (45 * kt + 70 * (1 - np.exp(-kt * 26)) / 26)) * np.exp(-kt * 9); place(mus, kick, t, 0.45)
        hat = bp(noise(0.03), 5000, 12000) * env(int(0.03 * SR), 0.0005, 0.008); place(mus, hat, t + B / 2, 0.14, 0.3); place(mus, hat, t + B * 0.75, 0.07, -0.3)
        if int((t - a) / B) % 4 == 2: place(mus, bp(noise(0.18), 1500, 6000) * env(int(0.18 * SR), 0.002, 0.05), t, 0.18)
        t += B
    # arpeggio sting at chapter start
    for j, m in enumerate([0, 7, 12, 15, 19, 15]):
        n2 = int(0.25 * SR); tt2 = np.arange(n2) / SR; x = (2 * ((m2f(r + 24 + m) * tt2) % 1) - 1) * np.exp(-tt2 * 12); place(mus, lp(x, 3500), a + 0.1 + j * B / 4, 0.12, 0.4 * np.sin(j))
def whoosh(d=0.35): n = int(d * SR); return bp(noise(d), 300, 5000) * np.sin(np.linspace(0, np.pi, n)) ** 2
def thud(f=52, d=0.6): n = int(d * SR); tt = np.arange(n) / SR; return np.sin(2 * np.pi * (f * tt + 35 * (1 - np.exp(-tt * 22)) / 22)) * np.exp(-tt * 6) + lp(noise(d), 900) * np.exp(-tt * 28) * 0.5
def popx(): n = int(0.09 * SR); tt = np.arange(n) / SR; return np.sin(2 * np.pi * (900 - 2500 * tt) * tt) * np.exp(-tt * 45)
def typer(d=1.2):
    o = np.zeros(int(d * SR)); t = 0.0
    while t < d - 0.05: s = int(t * SR); x = bp(noise(0.02), 1500, 6000) * env(int(0.02 * SR), 0.0005, 0.004); o[s:s + len(x)] += x; t += rng.uniform(0.06, 0.12)
    return o
S = lambda x, at, g=1.0, pan=0.0: place(sfx, x, at, g, pan)
# shot changes from the film's SHOT list
for m in re.finditer(r"SHOT\((?:'([a-z0-9]+)'|c\('([a-z0-9]+)'\) \+ ([0-9.]+)|([0-9.]+))", src):
    k1, k2, off, num = m.groups(); t0 = c(k1) if k1 else (c(k2) + float(off) if k2 else float(num))
    if t0 > 0.1: S(whoosh(), t0 - 0.12, 0.35, rng.uniform(-0.5, 0.5))
for k in CH: S(thud(48, 1.0), c(k) - 0.2, 0.6)
for k in ['notinside', 'outfit', 'escape', 'question', 'stored', 'compete', 'decide', 'irony']: S(thud(60, 0.5), c(k), 0.35)
for k, d in [('emergency', 1.2), ('anonymous', 0.2), ('simulates', 0), ('notproof', 0.2), ('nosign', 0), ('nobody', 0.2)]: S(thud(70, 0.5), c(k) + d, 0.55); S(bp(noise(0.08), 800, 3000) * env(int(0.08 * SR), 0.001, 0.02), c(k) + d, 0.5)
for k in ['parent', 'privacy', 'p1', 'p2', 'p3', 'borderlands', 'guidelines', 'april', 'miners']: S(typer(1.0), c(k) + 0.1, 0.22)
for k in ['face', 'gps', 'scores', 'witness', 'alarm', 'hat', 'trunk', 'mask', 'neverface', 'outrun', 'ankle', 'page', 'told2', 'analysis', 'perfect', 'linked', 'ordinary', 's1', 's2', 's3', 's4', 'tonight', 'patented', 'theories', 'subpoena', 'court', 't1', 't2', 't3', 't4'] :
    if k in C: S(popx(), c(k), 0.25)
S(thud(40, 1.6), c('subscribe') - 0.6, 0.4)
vo, sr = sf.read(vo_path, always_2d=True); vo = vo.mean(axis=1); vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
ev = np.sqrt(lp(vo ** 2, 6, 1).clip(0)); ev /= ev.max() + 1e-9; duck = lp(1 - 0.5 * np.clip(ev * 3.5, 0, 1), 3, 1)
out = np.stack([vo, vo]) + mus * duck * 0.5 + sfx * 0.85; out /= np.abs(out).max() / 0.95; out *= np.clip((DUR - T) / 1.5, 0, 1)
sf.write(out_path, out.T.astype(np.float32), SR, subtype='FLOAT'); print('ok')
