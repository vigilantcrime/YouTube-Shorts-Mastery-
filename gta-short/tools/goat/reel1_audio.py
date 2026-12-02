"""GOAT OF UGC Reel 1 'Environment': original score + SFX, all synthesised (no samples).
usage: python3 -I reel1_audio.py out.wav"""
import sys
import numpy as np, soundfile as sf
from scipy import signal
SR = 48000; FPS = 30; DUR = 735 / FPS; N = int(SR * DUR); T = np.arange(N) / SR
rng = np.random.default_rng(11)
def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, min(0.98, f / (SR / 2)), 'low', output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a / (SR / 2), min(0.98, b / (SR / 2))], 'band', output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
mus = np.zeros((2, N)); sfx = np.zeros((2, N))
def place(buf, x, at, g=1.0, pan=0.0):
    i = int(round(at * SR)); L = np.cos((pan + 1) * np.pi / 4) * g; R = np.sin((pan + 1) * np.pi / 4) * g
    if i >= N: return
    j = min(N, i + len(x)); buf[0, i:j] += L * x[:j - i]; buf[1, i:j] += R * x[:j - i]
fr = lambda f: f / FPS
# ---------- music: felt-piano plucks in A minor (S1–S4), lifts to C/F major (S5–S6) ----------
def piano(m, d=2.6, g=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = m2f(m); x = np.zeros(n)
    for k, a in ((1, 1), (2, 0.45), (3, 0.18), (4, 0.08)): x += a * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k)) * np.exp(-t * (1.6 + k * 0.9))
    x *= np.minimum(1, t / 0.006); return lp(x, 2600) * g
B = 60 / 72
prog1 = [(57, [69, 72, 76]), (53, [69, 72, 77]), (60, [67, 72, 76]), (55, [67, 71, 74])]  # Am F C G
t = 0.0; k = 0
while t < fr(435):
    root, ch = prog1[(k // 4) % 4]
    if k % 4 == 0: place(mus, piano(root - 12, 4.0, 0.5), t, 0.5)
    place(mus, piano(ch[k % 3] if k % 4 != 3 else ch[1] + 12, 2.2, 0.32), t, 0.4, (k % 3 - 1) * 0.3); t += B / 2 * (1.0 if k % 2 == 0 else 1.0); k += 1
# S4: strip down to a single low note + air
place(mus, piano(45, 5, 0.6), fr(330), 0.5)
# pad for S5–S6 (warm, major)
def pad(ms, d, g):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        for det in (-0.07, 0.06): x += 2 * ((m2f(m) * 2 ** (det / 12) * t + rng.uniform()) % 1) - 1
    x = lp(x, 1400, 3) * g; e = np.minimum(1, t / 1.5) * np.minimum(1, (d - t) / 1.2); return x * e
place(mus, pad([48, 55, 64, 67], 4.2, 0.05), fr(435), 1.0)
place(mus, pad([53, 60, 69, 72], 6.4, 0.06), fr(555), 1.0)
# S6 arpeggio + soft kick
arp = [72, 76, 79, 84, 79, 76]
for i in range(int(5.6 / (B / 4))):
    tt = fr(565) + i * B / 4
    if tt > DUR - 0.6: break
    place(mus, piano(arp[i % 6] + (5 if (i // 12) % 2 else 0), 1.2, 0.22), tt, 0.35, 0.5 * np.sin(i))
def kick():
    n = int(0.4 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (45 * t + 60 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 9)
for i in range(8):
    tt = fr(575) + i * B
    if tt < DUR - 0.5: place(mus, kick(), tt, 0.55)
# ---------- SFX ----------
def click(): n = int(0.018 * SR); return bp(noise(0.018), 1800, 7000) * np.exp(-np.arange(n) / SR * 260)
def coin(): n = int(0.5 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * 1975 * t) + 0.6 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t * 9) * 0.5
def whoosh(d=0.8, lo=200, hi=3500): n = int(d * SR); return bp(noise(d), lo, hi) * np.sin(np.linspace(0, np.pi, n)) ** 2
def ignite(): n = int(0.6 * SR); t = np.arange(n) / SR; f = 300 + 900 * t; return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 + hp(noise(0.6), 3000) * 0.25) * np.exp(-t * 6)
def heart(): n = int(0.3 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 52 * t) * np.exp(-t * 18) + lp(noise(0.3), 180) * np.exp(-t * 25) * 0.6
def thud(): n = int(0.7 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (40 * t + 30 * (1 - np.exp(-t * 20)) / 20)) * np.exp(-t * 7) + lp(noise(0.7), 900) * np.exp(-t * 30) * 0.7
def buzz(): n = int(0.45 * SR); t = np.arange(n) / SR; return np.sign(np.sin(2 * np.pi * 110 * t)) * 0.25 * np.exp(-t * 3) * (t < 0.42)
def step(): n = int(0.12 * SR); t = np.arange(n) / SR; return lp(noise(0.12), 600) * np.exp(-t * 40)
def chime(): x = np.zeros(int(2.5 * SR))
for _ in []: pass
def riser(d): n = int(d * SR); t = np.arange(n) / SR; f = 150 * (8 ** (t / d)); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + bp(noise(d), 800, 8000) * 0.2) * (t / d) ** 2
S = lambda x, at, g=1.0, pan=0.0: place(sfx, x, at, g, pan)
# S1 typing + money
for i in range(0, 100, 2):
    if rng.random() < 0.75: S(click(), fr(i) + rng.uniform(0, 0.03), 0.25, 0.2)
for i in range(6): S(coin(), fr(30 + i * 14), 0.22, 0.4)
# S2 evil eyes ignite as the iris passes
for x in (560, 690, 800, 900, 990): S(ignite(), fr(105 + (1180 - x) / 710 * 70), 0.35, (x - 540) / 600)
# S3 heartbeat + NOT ELIGIBLE
for b in (14, 24, 52, 62, 88, 98): S(heart(), fr(225 + b), 0.9)
S(thud(), fr(225 + 31), 0.7); S(buzz(), fr(225 + 31), 0.25)
# S4 friends walk away + air
for i in range(0, 105, 10): S(step(), fr(330 + i), 0.18 * (1 - i / 120), 0.5)
n = int(3.5 * SR); air = bp(noise(3.5), 300, 1600) * np.sin(np.linspace(0, np.pi, n)) * 0.05; place(sfx, air, fr(330), 1.0)
# S5 riser into the grab, lift whoosh
S(riser(1.8), fr(435 + 60) - 1.8, 0.4); S(thud(), fr(435 + 62), 0.35); S(whoosh(1.0, 150, 2500), fr(435 + 74), 0.35)
# S6 doors, coins, MONETISED
S(whoosh(1.2, 120, 2000), fr(555 + 4), 0.4, -0.5); S(whoosh(1.2, 120, 2000), fr(555 + 6), 0.4, 0.5)
for i in range(8): S(coin(), fr(555 + 50 + i * 11), 0.2, 0.3 * np.sin(i))
n = int(2.0 * SR); tt = np.arange(n) / SR; ch = sum(np.sin(2 * np.pi * m2f(m) * tt) * np.exp(-tt * 2.2) for m in (84, 88, 91, 96)) * 0.25; S(ch, fr(555 + 72), 0.5)
# caption typing: soft ticks
for a, b, txt in ((8, 105, 31), (114, 225, 45), (232, 330, 31), (338, 435, 15), (442, 555, 33), (570, 735, 41)):
    for c in range(0, txt, 2):
        S(click(), fr(a) + c / 1.6 / FPS, 0.07, -0.2)
# ---------- mix ----------
out = mus * 0.9 + sfx
out = np.stack([lp(out[0], 15000), lp(out[1], 15000)])
out *= np.minimum(1, T / 0.05) * np.minimum(1, (DUR - T) / 0.8)
out /= np.abs(out).max() / 0.9
sf.write(sys.argv[1], out.T.astype(np.float32), SR, subtype='FLOAT'); print('ok')
