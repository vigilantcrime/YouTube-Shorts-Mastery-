"""GOAT OF UGC Reel 2 v2 'Leeches wait for you to fall': original score + sound design, all synthesised (no samples).
Events are frame-locked to src/goat/reel/Reel2.tsx. usage: python3 -I reel2_audio.py out.wav"""
import sys
import numpy as np, soundfile as sf
from scipy import signal
SR = 48000; FPS = 30; DUR = 930 / FPS; N = int(SR * DUR); T = np.arange(N) / SR
rng = np.random.default_rng(202)
def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, min(0.98, f / (SR / 2)), 'low', output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a / (SR / 2), min(0.98, b / (SR / 2))], 'band', output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def env(n, a, d): t = np.arange(n) / SR; e = np.exp(-t / d); na = max(1, int(a * SR)); e[:na] *= np.linspace(0, 1, na); return e
fr = lambda f: f / FPS
mus = np.zeros((2, N)); sfx = np.zeros((2, N)); wet = np.zeros((2, N))
def place(buf, x, at, g=1.0, pan=0.0):
    i = int(round(at * SR)); L = np.cos((pan + 1) * np.pi / 4) * g; R = np.sin((pan + 1) * np.pi / 4) * g
    if i >= N: return
    a = max(0, -i); j = min(N, i + len(x)); i0 = max(0, i)
    buf[0, i0:j] += L * x[a:a + j - i0]; buf[1, i0:j] += R * x[a:a + j - i0]
def S(x, at, g=1.0, pan=0.0, rev=0.25): place(sfx, x, at, g, pan); place(wet, x, at, g * rev, pan)
def M(x, at, g=1.0, pan=0.0, rev=0.5): place(mus, x, at, g, pan); place(wet, x, at, g * rev, pan)

# ---------------- instruments ----------------
def piano(m, d=3.0, g=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = m2f(m); x = np.zeros(n)
    for k, a in ((1, 1), (2, 0.42), (3, 0.2), (4, 0.09), (5, 0.04)): x += a * np.sin(2 * np.pi * f * k * t * (1 + 0.0003 * k * k)) * np.exp(-t * (1.1 + k * 0.8))
    x += 0.06 * bp(noise(d), 1500, 5000) * np.exp(-t * 60)  # hammer
    return lp(x * np.minimum(1, t / 0.004), 3200) * g
def pad(ms, d, g, cut=1400):
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        for det in (-0.09, 0.0, 0.08): x += 2 * ((m2f(m) * 2 ** (det / 12) * t + rng.uniform()) % 1) - 1
    return lp(x, cut, 3) * g * np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.2)
def choir(ms, d, g):  # formant-filtered saw stack ("aah")
    n = int(d * SR); t = np.arange(n) / SR; x = np.zeros(n)
    for m in ms:
        for det in (-0.12, 0.0, 0.11): x += (2 * ((m2f(m) * 2 ** (det / 12) * t * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * t)) + rng.uniform()) % 1) - 1)
    y = bp(x, 650, 1100) * 1.0 + bp(x, 1000, 1500) * 0.6 + bp(x, 2400, 3000) * 0.25
    return y * g * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 1.0)
def sub808(m, d, g=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = m2f(m) * (1 + 1.2 * np.exp(-t * 30)); return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * 2.2) * np.exp(-t * 1.6) * g
def kick(g=1.0): n = int(0.45 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (48 * t + 90 * (1 - np.exp(-t * 35)) / 35)) * np.exp(-t * 8) * g
def snare(): n = int(0.3 * SR); t = np.arange(n) / SR; return (bp(noise(0.3), 1200, 7000) * 0.9 * np.exp(-t * 14) + np.sin(2 * np.pi * 185 * t) * 0.6 * np.exp(-t * 22))
def hat(o=False): d = 0.25 if o else 0.05; n = int(d * SR); return hp(noise(d), 7500) * np.exp(-np.arange(n) / SR * (12 if o else 80))

# ---------------- score ----------------
# Part A (0–4 s): ominous low pedal + heartbeat under the tower
M(pad([28, 40, 47], 4.2, 0.05, 500), 0.0, 1.0, 0, 0.3)
for b in (0.5, 0.8, 1.6, 1.9):
    n = int(0.3 * SR); t = np.arange(n) / SR; M(np.sin(2 * np.pi * 50 * t) * np.exp(-t * 16), b, 0.5, 0, 0.1)
# Part B (4.1–12.5 s): lonely piano, E minor
mot = [(64, 0), (67, 1), (71, 2), (69, 3.5), (67, 4), (66, 5), (64, 6), (62, 7.5)]
bars = [(52, 4.1), (48, 6.1), (55, 8.1), (50, 10.1)]
for root, t0 in bars: M(piano(root - 12, 3.5, 0.55), t0, 0.5, -0.1); M(piano(root, 3, 0.25), t0 + 0.02, 0.4, 0.1)
for rep in range(2):
    for m, beat in mot: M(piano(m + 12 * (rep == 1), 2.4, 0.3), 4.1 + rep * 4.0 + beat * 0.5, 0.45, 0.3 * np.sin(beat))
# Part C (12.6–17.6 s): beat builds as he climbs (130 bpm)
BPM = 130; B = 60 / BPM; t = fr(372); k = 0
while t < fr(527):
    g = 0.6 + 0.4 * (t - fr(372)) / (fr(527) - fr(372))
    if k % 8 in (0, 3, 6): M(sub808(40, 0.8, 0.5 * g), t, 1.0, 0, 0.05)
    if k % 4 == 0: M(kick(0.7 * g), t, 1.0, 0, 0.05)
    if k % 4 == 2: M(snare(), t, 0.32 * g, 0, 0.3)
    M(hat(k % 8 == 7), t, 0.1 * g, 0.35, 0.1); M(hat(), t + B / 2, 0.07 * g, -0.35, 0.1)
    if k % 2 == 0: M(piano([64, 67, 71, 74][(k // 2) % 4] + 12, 1.2, 0.2), t, 0.35, 0.4, 0.5)
    t += B; k += 1
M(pad([52, 59, 64, 71], 5.3, 0.04, 1800), fr(372), 1.0, 0, 0.6)
# Part D (17.6–24.6 s): cut to silence, then dread drone under the hang
n = int(7.2 * SR); tt = np.arange(n) / SR
drone = (np.sin(2 * np.pi * 41.2 * tt) + 0.6 * np.sin(2 * np.pi * 43.65 * tt) + 0.3 * np.sin(2 * np.pi * 82.4 * tt * (1 + 0.002 * np.sin(tt)))) * 0.13
M(drone * np.minimum(1, tt / 1.0) * np.minimum(1, (7.2 - tt) / 1.5), fr(536), 1.0, 0, 0.2)
M(pad([40, 46, 51], 6, 0.035, 700), fr(552), 1.0, 0, 0.6)
# Part E (24.9–31 s): the door — choir + major lift (C major / G)
M(choir([60, 64, 67, 72], 6.2, 0.05), fr(748), 1.0, 0, 0.8)
M(pad([48, 55, 64, 67, 72], 6.0, 0.045, 2200), fr(748), 1.0, 0, 0.7)
for i, m in enumerate([72, 76, 79, 84, 79, 76, 72, 79]): M(piano(m, 2.2, 0.22), fr(760) + i * 0.32, 0.35, 0.4 * np.sin(i), 0.7)
M(piano(36, 5, 0.6), fr(748), 0.5, 0, 0.5)

# ---------------- sound design ----------------
def whoosh(d=0.8, lo=200, hi=3500): n = int(d * SR); return bp(noise(d), lo, hi) * np.sin(np.linspace(0, np.pi, n)) ** 2
def impact(f0=42, d=1.2, crunch=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * (f0 * t + 60 * (1 - np.exp(-t * 25)) / 25)) * np.exp(-t * 4.5)
    return np.tanh((body + lp(noise(d), 1200) * np.exp(-t * 18) * crunch + bp(noise(d), 2000, 8000) * np.exp(-t * 40) * 0.3) * 1.5)
def crack(): n = int(0.35 * SR); t = np.arange(n) / SR; x = bp(noise(0.35), 600, 7000) * np.exp(-t * 22); x[:int(0.004 * SR)] *= 3; return x
def creak(d=0.9): n = int(d * SR); t = np.arange(n) / SR; f = 90 + 40 * np.sin(2 * np.pi * 1.3 * t); return bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rng.random(n) > 0.6), 300, 2500) * 0.3 * np.sin(np.pi * t / d)
def rumble(d=2.0): n = int(d * SR); t = np.arange(n) / SR; return lp(noise(d), 160, 3) * 3 * np.minimum(1, t / 0.05) * np.exp(-t * 1.6)
def debris(d=1.6):
    x = np.zeros(int(d * SR))
    for _ in range(60):
        s = int(rng.uniform(0, d - 0.12) * SR); n = int(0.06 * SR); tt = np.arange(n) / SR
        x[s:s + n] += bp(noise(0.06), rng.uniform(300, 900), rng.uniform(2000, 5000)) * np.exp(-tt * 70) * rng.uniform(0.2, 0.8)
    return x
def wind(d): n = int(d * SR); t = np.arange(n) / SR; return bp(noise(d), 300, 3000) * (t / d) ** 1.5 * 0.9
def tinnitus(d): n = int(d * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * 6200 * t) * 0.05 * np.exp(-t * 0.9)
def step(g=1.0): n = int(0.14 * SR); t = np.arange(n) / SR; return (lp(noise(0.14), 700) * np.exp(-t * 45) + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 40) * 0.5) * g
def block_on(i): n = int(1.6 * SR); t = np.arange(n) / SR; ch = np.sin(2 * np.pi * m2f(64 + [0, 3, 7, 10, 12, 15, 19, 24][i]) * t) * np.exp(-t * 2.5) * 0.35; return ch + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 18) * 0.6
def shimmer(d=0.5): n = int(d * SR); t = np.arange(n) / SR; f = 1800 + 2400 * t / d; return np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.12 * np.sin(np.pi * t / d) + hp(noise(d), 6000) * 0.05 * np.sin(np.pi * t / d)
def taunt(seed, d=0.9):  # distorted crowd-mutter stab (formant noise, no words)
    n = int(d * SR); t = np.arange(n) / SR; r = np.random.default_rng(seed)
    x = np.zeros(n)
    for fm in (r.uniform(400, 700), r.uniform(900, 1500), r.uniform(2200, 2800)): x += bp(noise(d), fm * 0.9, fm * 1.1)
    am = (np.sin(2 * np.pi * r.uniform(5, 9) * t) > -0.2).astype(float)
    return np.tanh(x * 3 * am) * 0.25 * np.sin(np.pi * t / d)
def stab(): n = int(1.0 * SR); t = np.arange(n) / SR; return np.tanh((np.sin(2 * np.pi * 55 * t) + 0.5 * np.sign(np.sin(2 * np.pi * 110.5 * t))) * 2) * np.exp(-t * 3) * 0.5
def grab(): n = int(0.3 * SR); t = np.arange(n) / SR; return lp(noise(0.3), 500) * np.exp(-t * 20) * 1.2 + bp(noise(0.3), 900, 2500) * np.exp(-t * 35) * 0.5
def doppler(d=1.4): n = int(d * SR); t = np.arange(n) / SR; f = 700 * np.exp(-t * 1.6) + 120; return np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15 * np.exp(-t * 1.2) + bp(noise(d), 400, 2500) * 0.12 * np.exp(-t * 2)
def counter_tick(): n = int(0.025 * SR); return bp(noise(0.025), 3000, 9000) * np.exp(-np.arange(n) / SR * 200)
def kaching(): n = int(2.0 * SR); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * m2f(m) * t) * np.exp(-t * 2.4) for m in (84, 88, 91, 96, 100)) * 0.18 + bp(noise(2.0), 4000, 10000) * np.exp(-t * 14) * 0.25
def shh(): n = int(1.2 * SR); t = np.arange(n) / SR; return bp(noise(1.2), 2600, 8000) * np.sin(np.pi * np.minimum(1, t / 1.1)) ** 1.4 * 0.5 * (t < 1.1)
def click(): n = int(0.016 * SR); return bp(noise(0.016), 1800, 7000) * np.exp(-np.arange(n) / SR * 260)

# tower: creaks, cracks, collapse, the fall, the landing
S(creak(1.0), fr(20), 0.4, -0.2, 0.4); S(crack(), fr(26), 0.5, 0.2); S(crack(), fr(33), 0.45, -0.3); S(crack(), fr(40), 0.6, 0.1)
S(rumble(2.2), fr(44), 0.8, 0, 0.3); S(debris(1.8), fr(45), 0.45, 0, 0.4); S(stab(), fr(44), 0.5, 0, 0.5)
S(wind(1.55), fr(46), 0.55, 0, 0.2)
S(impact(38, 1.6, 0.9), fr(92), 1.0, 0, 0.35); S(debris(0.7), fr(93), 0.25, 0.2)
S(tinnitus(3.0), fr(94), 1.0, 0, 0.1)
# getting up, footsteps, blocks
S(lp(noise(0.5), 1200) * np.exp(-np.arange(int(0.5 * SR)) / SR * 8) * 0.15, fr(128), 1.0); S(step(0.5), fr(150), 1.0); S(step(0.6), fr(178), 1.0)
for st in ((212, 0.0), (224, 0.1), (236, 0.1)): S(step(0.7), fr(st[0]), 1.0, st[1])
ARRIVE = [214, 285, 322, 392, 419, 446, 473, 500]
for i, a in enumerate(ARRIVE):
    S(shimmer(0.4), fr(a - 14), 0.6, 0.2, 0.5); S(block_on(i), fr(a), 0.55, 0.1, 0.5); S(step(0.8), fr(a), 1.0); S(step(0.6), fr(a + 11), 1.0)
# taunts
for i, (a, pan) in enumerate(((214, -0.4), (236, 0.5), (258, -0.5), (280, 0.4))): S(taunt(i, 1.0), fr(a), 0.8, pan, 0.4)
for k in range(0, 90, 9): S(step(0.25), fr(300 + k), 1.0, -0.6); S(step(0.25), fr(304 + k), 1.0, 0.6)
# demonetised: everything cuts, a red stab, crack, the slip, the catch
S(stab(), fr(528), 0.9, 0, 0.6); S(crack(), fr(530), 0.8); S(crack(), fr(536), 0.7, -0.3); S(impact(60, 0.6, 1.2), fr(540), 0.6, -0.2)
S(whoosh(0.5, 300, 4000), fr(542), 0.6, -0.3); S(grab(), fr(556), 1.0, -0.2, 0.3)
# leeches: eyes, leaps, grabs, the strain
for i in range(6): S(shimmer(0.3) * 0.5, fr(552 + i * 3), 0.4, -0.5 + i * 0.2, 0.6)
for t0, pan in ((574, -0.4), (592, 0.4), (610, -0.2)): S(whoosh(0.5, 200, 2500), fr(t0 - 16), 0.5, pan); S(grab(), fr(t0), 0.9, pan, 0.3); S(taunt(int(t0), 0.7), fr(t0 + 2), 0.35, pan, 0.6)
S(creak(1.6), fr(600), 0.45, -0.2, 0.4)
# the kick, the drop, the screams falling away
S(whoosh(0.35, 300, 5000), fr(648), 0.7, 0.2); S(impact(70, 0.5, 1.4), fr(656), 0.9, 0.1, 0.3)
for i, pan in enumerate((-0.4, 0.4, 0.0)): S(doppler(1.6), fr(656 + i * 3), 0.6, pan, 0.6)
for t0 in (676, 680, 686): S(impact(45, 0.6, 0.6), fr(t0), 0.25, 0, 0.4)
S(lp(noise(0.6), 900) * np.exp(-np.arange(int(0.6 * SR)) / SR * 6) * 0.3, fr(672), 1.0); S(step(0.8), fr(704), 1.0)
S(stab() * 0.0, 0, 0)
for a in (728, 738, 802, 812): S(step(0.7), fr(a), 1.0)
# door, counter, ka-ching, the turn, shh, the mark
S(whoosh(1.4, 100, 1800), fr(746), 0.5, 0, 0.6); S(impact(35, 1.4, 0.2), fr(760), 0.4, 0, 0.6)
for k in range(46):
    tk = 772 + 46 * (1 - (1 - k / 46) ** 1.6)
    S(counter_tick(), fr(tk), 0.12, 0.3, 0.2)
S(kaching(), fr(818), 0.6, 0.1, 0.6)
S(whoosh(0.5, 200, 2500), fr(836), 0.35)
S(shh(), fr(856), 0.8, 0, 0.5)
S(impact(40, 1.8, 0.1), fr(902), 0.6, 0, 0.7); S(shimmer(0.8), fr(902), 0.6, 0, 0.8)
# caption typing ticks
for a, b, n in ((10, 118, 20), (128, 250, 31), (258, 372, 37), (380, 512, 38), (520, 640, 42), (646, 740, 29), (748, 840, 18), (848, 900, 21)):
    for c in range(0, n, 2): S(click(), fr(a) + c / 1.8 / FPS, 0.05, -0.15, 0.0)

# ---------------- reverb (synthetic plate, 2.4 s) + mix ----------------
irn = int(2.4 * SR); ti = np.arange(irn) / SR
ir = np.stack([rng.standard_normal(irn), rng.standard_normal(irn)]) * np.exp(-ti * 2.9)
ir[:, :int(0.012 * SR)] = 0; ir = np.stack([lp(ir[0], 6000), lp(ir[1], 6000)]); ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
rev = np.stack([signal.fftconvolve(wet[0], ir[0])[:N], signal.fftconvolve(wet[1], ir[1])[:N]]) * 0.55
# duck music under big hits
hit = np.abs(lp(np.abs(sfx).sum(axis=0), 8, 1)); duck = 1 - 0.45 * np.clip(hit / (hit.max() + 1e-9) * 3, 0, 1)
out = mus * duck * 0.9 + sfx + rev
# hard cut to silence at the crack (frame 528) for the music only already handled by arrangement
out *= np.minimum(1, T / 0.03) * np.minimum(1, (DUR - T) / 0.8)
out /= np.abs(out).max() / 0.92
sf.write(sys.argv[1], out.T.astype(np.float32), SR, subtype='FLOAT'); print('ok')
