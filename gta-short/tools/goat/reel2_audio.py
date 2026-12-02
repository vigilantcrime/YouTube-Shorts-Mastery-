"""GOAT OF UGC Reel 2 'Leeches wait for you to fall': original score + SFX, all synthesised.
usage: python3 -I reel2_audio.py out.wav"""
import sys
import numpy as np, soundfile as sf
from scipy import signal
SR = 48000; FPS = 30; DUR = 855 / FPS; N = int(SR * DUR); T = np.arange(N) / SR
rng = np.random.default_rng(22)
def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, min(0.98, f / (SR / 2)), 'low', output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a / (SR / 2), min(0.98, b / (SR / 2))], 'band', output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
def place(buf, x, at, g=1.0, pan=0.0):
    i = int(round(at * SR)); L = np.cos((pan + 1) * np.pi / 4) * g; R = np.sin((pan + 1) * np.pi / 4) * g
    if i >= N or i < 0: return
    j = min(N, i + len(x)); buf[0, i:j] += L * x[:j - i]; buf[1, i:j] += R * x[:j - i]
fr = lambda f: f / FPS
def piano(m, d=2.4, g=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = m2f(m); x = np.zeros(n)
    for k, a in ((1, 1), (2, 0.4), (3, 0.16), (4, 0.07)): x += a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (1.7 + k * 0.9))
    return lp(x * np.minimum(1, t / 0.006), 2400) * g
def sub(m, d, g=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = m2f(m) * (1 + 0.6 * np.exp(-t * 18)); x = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return np.tanh(x * 1.6) * np.exp(-t * 1.3) * g
def hat(): n = int(0.05 * SR); return hp(noise(0.05), 7000) * np.exp(-np.arange(n) / SR * 90)
def snare(): n = int(0.25 * SR); t = np.arange(n) / SR; return (bp(noise(0.25), 1500, 6000) * 0.8 + np.sin(2 * np.pi * 190 * t) * 0.5) * np.exp(-t * 16)
BPM = 140; B = 60 / BPM
# minor piano motif (E minor): whole piece
mot = [64, 67, 71, 74, 71, 67, 66, 62]
t = fr(0); i = 0
while t < fr(645):
    place(mus, piano(mot[i % 8] + (0 if (i // 16) % 2 == 0 else -2), 2.0, 0.3), t, 0.45, 0.4 * np.sin(i)); t += B; i += 1
# beat drops when he starts again (S2) through S4, drops out for S5/S6, returns huge in S7, silent in S8
def beat(a, b, g=1.0, half=False):
    t = a; k = 0
    while t < b:
        if k % 8 in (0, 3) or (k % 8 == 6 and k % 16 == 14): place(mus, sub(40, 0.9, 0.55 * g), t, 1.0)
        if k % 4 == 2: place(mus, snare(), t, 0.35 * g)
        for h in range(2 if not half else 1): place(mus, hat(), t + h * B / 2, 0.12 * g, 0.3)
        t += B; k += 1
beat(fr(105), fr(435), 0.9)
beat(fr(645), fr(750), 1.1)
# S5–S6 drone (unease)
n = int(7 * SR); tt = np.arange(n) / SR; dr = (np.sin(2 * np.pi * 55 * tt) + 0.5 * np.sin(2 * np.pi * 58.3 * tt)) * 0.12 * np.minimum(1, tt) * np.minimum(1, (7 - tt) / 1.5); place(mus, dr, fr(435), 1.0)
# S7 major lift pad, S8 single sustained chord
def pad(ms, d, g):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        for det in (-0.07, 0.06): x += 2 * ((m2f(m) * 2 ** (det / 12) * t + rng.uniform()) % 1) - 1
    return lp(x, 1500, 3) * g * np.minimum(1, t / 0.6) * np.minimum(1, (d - t) / 1.0)
place(mus, pad([52, 59, 64, 67, 71], 3.6, 0.05), fr(645), 1.0)
place(mus, pad([48, 55, 64, 67], 3.6, 0.045), fr(750), 1.0)
# ---------- SFX ----------
def whoosh(d=0.8, lo=200, hi=3500): n = int(d * SR); return bp(noise(d), lo, hi) * np.sin(np.linspace(0, np.pi, n)) ** 2
def thud(): n = int(0.7 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (40 * t + 30 * (1 - np.exp(-t * 20)) / 20)) * np.exp(-t * 7) + lp(noise(0.7), 900) * np.exp(-t * 30) * 0.7
def glass():
    x = np.zeros(int(1.4 * SR))
    for k in range(40):
        s = int(rng.uniform(0, 0.6) * SR); n = int(0.08 * SR); t = np.arange(n) / SR; f = rng.uniform(2500, 7000)
        g = np.sin(2 * np.pi * f * t) * np.exp(-t * 60) * rng.uniform(0.2, 0.6); x[s:s + n] += g
    return x + hp(noise(1.4), 2500) * np.exp(-np.arange(len(x)) / SR * 5) * 0.4
def crack(): n = int(0.3 * SR); t = np.arange(n) / SR; return bp(noise(0.3), 800, 6000) * np.exp(-t * 25) * 1.2
def tick(): n = int(0.03 * SR); return bp(noise(0.03), 2000, 8000) * np.exp(-np.arange(n) / SR * 160)
def pop(): n = int(0.18 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (300 + 900 * t) * t) * np.exp(-t * 22)
def step(): n = int(0.12 * SR); t = np.arange(n) / SR; return lp(noise(0.12), 600) * np.exp(-t * 40)
def block(i): n = int(0.4 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (70 + i * 10) * t) * np.exp(-t * 10) + np.sin(2 * np.pi * m2f(72 + i * 2) * t) * np.exp(-t * 6) * 0.25
def alarm(): n = int(1.0 * SR); t = np.arange(n) / SR; f = np.where((t * 4) % 1 < 0.5, 620, 520); return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.18 * np.exp(-t * 1.5)
def rustle(d): return bp(noise(d), 1500, 7000) * np.abs(np.sin(np.linspace(0, 9 * np.pi, int(d * SR)))) * 0.35
def kaching():
    n = int(1.6 * SR); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * m2f(m) * t) * np.exp(-t * 3) for m in (84, 88, 91, 96)) * 0.22 + bp(noise(1.6), 3000, 9000) * np.exp(-t * 20) * 0.3
def shh(): n = int(1.1 * SR); t = np.arange(n) / SR; return bp(noise(1.1), 2500, 9000) * np.sin(np.pi * t / 1.1) ** 1.5 * 0.35
def click(): n = int(0.018 * SR); return bp(noise(0.018), 1800, 7000) * np.exp(-np.arange(n) / SR * 260)
S = lambda x, at, g=1.0, pan=0.0: place(sfx, x, at, g, pan)
S(crack(), fr(36), 0.5); S(crack(), fr(44), 0.4, 0.3); S(thud(), fr(50), 0.5); S(glass(), fr(78), 0.6)
for k in range(1, 9): S(tick(), fr(105 + k * 11), 0.3)
for t0 in (10, 26, 42, 58): S(pop(), fr(210 + t0), 0.35, 0.4 * (1 if t0 % 2 else -1))
for k in range(0, 44, 9): S(step(), fr(210 + 76 + k), 0.2, -0.5); S(step(), fr(210 + 80 + k), 0.2, 0.5)
for i, t0 in enumerate((6, 26, 46, 64, 82)): S(block(i), fr(330 + t0), 0.5)
S(thud(), fr(435 + 9), 0.6); S(alarm(), fr(435 + 9), 0.35)
for k in range(0, 66, 10): S(step(), fr(435 + 30 + k), 0.16, 0.6 * np.sin(k))
S(whoosh(1.4, 120, 1500), fr(540 + 50), 0.35)
S(rustle(0.7), fr(645), 0.4); S(thud(), fr(645 + 30), 0.3); S(kaching(), fr(645 + 46), 0.55)
S(shh(), fr(750 + 8), 0.5); S(whoosh(0.9, 150, 1500), fr(750 + 66), 0.35); S(thud(), fr(750 + 94), 0.35)
for a, b, n in ((6, 105, 20), (112, 210, 31), (216, 330, 44), (336, 435, 37), (440, 540, 42), (545, 645, 45), (650, 750, 17), (756, 855, 27)):
    for c in range(0, n, 2): S(click(), fr(a) + c / 1.7 / FPS, 0.07, -0.2)
out = mus * 0.85 + sfx
out *= np.minimum(1, T / 0.05) * np.minimum(1, (DUR - T) / 0.6)
out /= np.abs(out).max() / 0.9
sf.write(sys.argv[1], out.T.astype(np.float32), SR, subtype='FLOAT'); print('ok')
