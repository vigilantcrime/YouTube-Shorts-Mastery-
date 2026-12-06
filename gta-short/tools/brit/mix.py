"""Brit film audio: VO (3 parts, breaths inserted at CUTS) + sombre piano/pad bed ducked under the voice
+ soft whoosh on each flat-section cut and a card drop on each bumper. usage: mix.py VO_DIR OUT.wav"""
import sys, re, json, wave, numpy as np
SR = 48000
CUTS = [(92.0, 0.6), (162.8, 0.5), (236.0424, 0.8), (297.3, 0.5), (357.2, 0.5), (408.3, 0.4), (467.35, 0.8), (532.0, 0.5), (597.9, 2.4), (672.6, 1.0)]
warp = lambda s: s + sum(a for c, a in CUTS if s >= c)
def rd(p):
    w = wave.open(p); n = w.getnframes(); ch = w.getnchannels(); sr = w.getframerate(); x = np.frombuffer(w.readframes(n), '<i2').astype(np.float32) / 32768
    x = x.reshape(-1, ch).mean(1)
    if sr != SR: x = np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x)
    return x
d = sys.argv[1]; vo = np.concatenate([rd(f'{d}/a_0345.wav'), rd(f'{d}/b_0347.wav'), rd(f'{d}/c_0351.wav')])
TOT = warp(709.2245) + 4; N = int(TOT * SR); V = np.zeros(N)
# lay the VO with inserted silences
prev = 0.0
for c, a in CUTS + [(len(vo) / SR, 0)]:
    s0, s1 = int(prev * SR), int(c * SR); o = int(warp(prev) * SR) if prev else 0
    seg_ = vo[s0:s1]; V[o:o + len(seg_)] += seg_[:N - o]; prev = c
t = np.arange(N) / SR
rng = np.random.default_rng(7)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
M = np.zeros(N)
# entry boundaries (video s) → key/progression per section, quieter for 4, 2, 1
bounds = [0, warp(92), warp(162.8), warp(236.05), warp(297.3), warp(357.2), warp(408.3), warp(467.35), warp(532), warp(597.9), warp(672.6), TOT]
roots = [45, 43, 41, 45, 43, 48, 40, 45, 41, 40, 48]; level = [1, 1, 1, 1, 1, 1, .6, 1, .6, .55, 1]
prog = [[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-2, 2, 5]]
beat = 60 / 56 * 4
def note(f0, st, dur, amp):
    i0 = int(st * SR); m = min(N - i0, int((dur + 3) * SR)); tt = np.arange(m) / SR
    if m <= 0: return
    M[i0:i0 + m] += amp * sum(np.sin(2 * np.pi * f0 * k * tt) / k ** 1.8 for k in range(1, 5)) * np.exp(-tt * 0.9) * np.minimum(1, tt * 200)
def pad(fs, st, dur, amp):
    i0 = int(st * SR); m = min(N - i0, int(dur * SR)); tt = np.arange(m) / SR
    if m <= 0: return
    e = np.minimum(1, tt / 2) * np.minimum(1, (dur - tt) / 2)
    M[i0:i0 + m] += amp * e * sum(np.sin(2 * np.pi * f * tt * (1 + dd)) for f in fs for dd in (-.002, .002)) / len(fs)
for si in range(len(bounds) - 1):
    a, b = bounds[si], bounds[si + 1]; r = roots[si]; L = level[si]; k = 0; st = a + 0.3
    while st < b - 1:
        c = [r + x for x in prog[k % 4]]
        if si == 10 and st > bounds[10] + 14: c = [r + x + (4 if j == 1 else 0) for j, x in enumerate(prog[k % 4])]  # outro lifts to major
        pad([hz(x + 12) for x in c], st, min(beat + 1, b - st), 0.05 * L)
        for j, x in enumerate([c[0], c[2], c[1] + 12, c[2]]): note(hz(x + 24), st + j * beat / 4, beat, 0.03 * L)
        note(hz(c[0]), st, beat, 0.05 * L); k += 1; st += beat
# SFX on the flat-section cuts
W = json.load(open('src/brit/words.json')); nrm = lambda s: re.sub(r"[^a-z0-9']", '', s.lower())
def at(ph, after):
    p = [nrm(x) for x in ph.split()]
    for i in range(len(W) - len(p) + 1):
        if W[i]['t'] >= after and all(nrm(W[i + j]['w']) == p[j] for j in range(len(p))): return W[i]['t']
src = open('src/brit/s_flat.tsx').read(); S = np.zeros(N)
def put(x, s, g):
    i = int(s * SR); m = min(len(x), N - i); S[i:i + m] += x[:m] * g
from scipy import signal
def bp(x, lo, hi): return signal.sosfilt(signal.butter(2, [lo / (SR / 2), hi / (SR / 2)], 'band', output='sos'), x)
def whoosh(d=0.5): n = int(d * SR); return bp(rng.standard_normal(n), 300, 3000) * np.sin(np.linspace(0, np.pi, n)) ** 2 * 0.25
def drop(): n = int(0.3 * SR); tt = np.arange(n) / SR; return (bp(rng.standard_normal(n), 200, 2500) * np.exp(-tt * 30) * 0.6 + np.sin(2 * np.pi * 90 * tt) * np.exp(-tt * 25) * 0.4)
for m in re.finditer(r"""B\('\w+', (?:'([^']*)'|"([^"]*)"), (\d+)""", src): put(whoosh(), warp(at(m.group(1) or m.group(2), int(m.group(3)))) - 0.28, 0.5)
for m in re.finditer(r"""bumper\(\d, A\('([^']*)', (\d+)\)""", src): put(drop(), warp(at(m.group(1), int(m.group(2)))) - 0.2 + 0.36, 0.8)
# duck music under the voice
def mavg(x, n):
    c = np.cumsum(np.concatenate([np.zeros(n // 2 + 1), x, np.zeros(n // 2)])); return (c[n:] - c[:-n])[:len(x)] / n
env = np.sqrt(np.maximum(0, mavg(V ** 2, int(0.25 * SR)))); duck = 1 - 0.6 * np.clip(env / 0.05, 0, 1)
duck = mavg(duck, int(0.3 * SR))
fade = np.minimum(1, t / 2) * np.minimum(1, (TOT - t) / 3)
out = V + (M * duck * 0.9 + S) * fade; out /= np.abs(out).max() * 1.05
w = wave.open(sys.argv[2], 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.stack([out, out], 1) * 32767).astype('<i2').tobytes())
print('ok', TOT)
