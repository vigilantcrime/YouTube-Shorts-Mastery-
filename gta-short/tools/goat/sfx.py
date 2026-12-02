"""GOAT reels sound library (all synthesised, no samples). A Mix holds dry music, dry SFX and a reverb send.
Usage in a reel script:  from sfx import *;  mx = Mix(dur_frames);  mx.S(impact(), fr(92));  mx.write(path)"""
import numpy as np, soundfile as sf
from scipy import signal
SR = 48000; FPS = 30
rng = np.random.default_rng(7)
def fr(f): return f / FPS
def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): return signal.sosfilt(signal.butter(o, min(0.98, f / (SR / 2)), 'low', output='sos'), x)
def hp(x, f, o=2): return signal.sosfilt(signal.butter(o, f / (SR / 2), 'high', output='sos'), x)
def bp(x, a, b, o=2): return signal.sosfilt(signal.butter(o, [a / (SR / 2), min(0.98, b / (SR / 2))], 'band', output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def tt(d): return np.arange(int(d * SR)) / SR

class Mix:
    def __init__(self, frames):
        self.N = int(SR * frames / FPS); self.T = np.arange(self.N) / SR
        self.mus = np.zeros((2, self.N)); self.sfx = np.zeros((2, self.N)); self.wet = np.zeros((2, self.N))
    def _place(self, buf, x, at, g, pan):
        i = int(round(at * SR)); L = np.cos((pan + 1) * np.pi / 4) * g; R = np.sin((pan + 1) * np.pi / 4) * g
        if i >= self.N or i + len(x) <= 0: return
        a = max(0, -i); j = min(self.N, i + len(x)); i0 = max(0, i)
        buf[0, i0:j] += L * x[a:a + j - i0]; buf[1, i0:j] += R * x[a:a + j - i0]
    def S(self, x, at, g=1.0, pan=0.0, rev=0.25): self._place(self.sfx, x, at, g, pan); self._place(self.wet, x, at, g * rev, pan)
    def M(self, x, at, g=1.0, pan=0.0, rev=0.5): self._place(self.mus, x, at, g, pan); self._place(self.wet, x, at, g * rev, pan)
    def typing(self, caps, speed=1.8):
        for a, b, txt in caps:
            for c in range(0, len(txt), 2): self.S(click(), fr(a) + c / speed / FPS, 0.05, -0.15, 0.0)
    def write(self, path, duck=0.45):
        irn = int(2.4 * SR); ti = np.arange(irn) / SR
        ir = np.stack([rng.standard_normal(irn), rng.standard_normal(irn)]) * np.exp(-ti * 2.9)
        ir[:, :int(0.012 * SR)] = 0; ir = np.stack([lp(ir[0], 6000), lp(ir[1], 6000)]); ir /= np.sqrt((ir ** 2).sum(axis=1, keepdims=True))
        rev = np.stack([signal.fftconvolve(self.wet[0], ir[0])[:self.N], signal.fftconvolve(self.wet[1], ir[1])[:self.N]]) * 0.55
        hit = np.abs(lp(np.abs(self.sfx).sum(axis=0), 8, 1)); dk = 1 - duck * np.clip(hit / (hit.max() + 1e-9) * 3, 0, 1)
        out = self.mus * dk * 0.9 + self.sfx + rev
        D = self.N / SR; out *= np.minimum(1, self.T / 0.03) * np.minimum(1, (D - self.T) / 0.8)
        out /= np.abs(out).max() / 0.92
        sf.write(path, out.T.astype(np.float32), SR, subtype='FLOAT'); print('ok', path)

# ---------------- instruments ----------------
def piano(m, d=3.0, g=1.0):
    t = tt(d); f = m2f(m); x = np.zeros(len(t))
    for k, a in ((1, 1), (2, 0.42), (3, 0.2), (4, 0.09), (5, 0.04)): x += a * np.sin(2 * np.pi * f * k * t * (1 + 0.0003 * k * k)) * np.exp(-t * (1.1 + k * 0.8))
    x += 0.06 * bp(noise(d), 1500, 5000) * np.exp(-t * 60)
    return lp(x * np.minimum(1, t / 0.004), 3200) * g
def pad(ms, d, g, cut=1400):
    t = tt(d); x = np.zeros(len(t))
    for m in ms:
        for det in (-0.09, 0.0, 0.08): x += 2 * ((m2f(m) * 2 ** (det / 12) * t + rng.uniform()) % 1) - 1
    return lp(x, cut, 3) * g * np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.2)
def choir(ms, d, g):
    t = tt(d); x = np.zeros(len(t))
    for m in ms:
        for det in (-0.12, 0.0, 0.11): x += (2 * ((m2f(m) * 2 ** (det / 12) * t * (1 + 0.004 * np.sin(2 * np.pi * 5.2 * t)) + rng.uniform()) % 1) - 1)
    y = bp(x, 650, 1100) + bp(x, 1000, 1500) * 0.6 + bp(x, 2400, 3000) * 0.25
    return y * g * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 1.0)
def sub808(m, d, g=1.0): t = tt(d); f = m2f(m) * (1 + 1.2 * np.exp(-t * 30)); return np.tanh(np.sin(2 * np.pi * np.cumsum(f) / SR) * 2.2) * np.exp(-t * 1.6) * g
def kick(g=1.0): t = tt(0.45); return np.sin(2 * np.pi * (48 * t + 90 * (1 - np.exp(-t * 35)) / 35)) * np.exp(-t * 8) * g
def snare(): t = tt(0.3); return (bp(noise(0.3), 1200, 7000) * 0.9 * np.exp(-t * 14) + np.sin(2 * np.pi * 185 * t) * 0.6 * np.exp(-t * 22))
def clap(): t = tt(0.25); x = bp(noise(0.25), 900, 5000); e = np.exp(-t * 30) + 0.6 * np.exp(-np.maximum(0, t - 0.012) * 30) * (t > 0.012) + 0.4 * np.exp(-np.maximum(0, t - 0.025) * 18) * (t > 0.025); return x * e
def hat(o=False): d = 0.25 if o else 0.05; t = tt(d); return hp(noise(d), 7500) * np.exp(-t * (12 if o else 80))
def drone(d, base=41.2, g=0.13): t = tt(d); x = (np.sin(2 * np.pi * base * t) + 0.6 * np.sin(2 * np.pi * base * 1.06 * t) + 0.3 * np.sin(2 * np.pi * base * 2 * t * (1 + 0.002 * np.sin(t)))) * g; return x * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 1.5)
def beat(mx, a, b, bpm=130, root=40, g=1.0, piano_line=None):
    B = 60 / bpm; t = a; k = 0
    while t < b:
        gg = g * (0.6 + 0.4 * (t - a) / max(1e-6, b - a))
        if k % 8 in (0, 3, 6): mx.M(sub808(root, 0.8, 0.5 * gg), t, 1.0, 0, 0.05)
        if k % 4 == 0: mx.M(kick(0.7 * gg), t, 1.0, 0, 0.05)
        if k % 4 == 2: mx.M(snare(), t, 0.32 * gg, 0, 0.3)
        mx.M(hat(k % 8 == 7), t, 0.1 * gg, 0.35, 0.1); mx.M(hat(), t + B / 2, 0.07 * gg, -0.35, 0.1)
        if piano_line and k % 2 == 0: mx.M(piano(piano_line[(k // 2) % len(piano_line)] + 12, 1.2, 0.2), t, 0.35, 0.4, 0.5)
        t += B; k += 1

# ---------------- sound design ----------------
def whoosh(d=0.8, lo=200, hi=3500): n = int(d * SR); return bp(noise(d), lo, hi) * np.sin(np.linspace(0, np.pi, n)) ** 2
def impact(f0=42, d=1.2, crunch=0.6):
    t = tt(d); body = np.sin(2 * np.pi * (f0 * t + 60 * (1 - np.exp(-t * 25)) / 25)) * np.exp(-t * 4.5)
    return np.tanh((body + lp(noise(d), 1200) * np.exp(-t * 18) * crunch + bp(noise(d), 2000, 8000) * np.exp(-t * 40) * 0.3) * 1.5)
def crack(): t = tt(0.35); x = bp(noise(0.35), 600, 7000) * np.exp(-t * 22); x[:int(0.004 * SR)] *= 3; return x
def creak(d=0.9): n = int(d * SR); t = np.arange(n) / SR; f = 90 + 40 * np.sin(2 * np.pi * 1.3 * t); return bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rng.random(n) > 0.6), 300, 2500) * 0.3 * np.sin(np.pi * t / d)
def rumble(d=2.0): t = tt(d); return lp(noise(d), 160, 3) * 3 * np.minimum(1, t / 0.05) * np.exp(-t * 1.6)
def debris(d=1.6):
    x = np.zeros(int(d * SR))
    for _ in range(int(40 * d)):
        s = int(rng.uniform(0, d - 0.12) * SR); n = int(0.06 * SR); t = np.arange(n) / SR
        x[s:s + n] += bp(noise(0.06), rng.uniform(300, 900), rng.uniform(2000, 5000)) * np.exp(-t * 70) * rng.uniform(0.2, 0.8)
    return x
def wind(d, up=True): t = tt(d); return bp(noise(d), 300, 3000) * ((t / d) ** 1.5 if up else np.sin(np.pi * t / d)) * 0.9
def tinnitus(d): t = tt(d); return np.sin(2 * np.pi * 6200 * t) * 0.05 * np.exp(-t * 0.9)
def step(g=1.0): t = tt(0.14); return (lp(noise(0.14), 700) * np.exp(-t * 45) + np.sin(2 * np.pi * 90 * t) * np.exp(-t * 40) * 0.5) * g
def chime(i=0, d=1.6): t = tt(d); return np.sin(2 * np.pi * m2f(64 + [0, 3, 7, 10, 12, 15, 19, 24, 27, 31][i % 10]) * t) * np.exp(-t * 2.5) * 0.35 + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 18) * 0.6
def shimmer(d=0.5): t = tt(d); f = 1800 + 2400 * t / d; return np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.12 * np.sin(np.pi * t / d) + hp(noise(d), 6000) * 0.05 * np.sin(np.pi * t / d)
def mutter(seed, d=0.9):
    t = tt(d); r = np.random.default_rng(seed); x = np.zeros(len(t))
    for fm in (r.uniform(400, 700), r.uniform(900, 1500), r.uniform(2200, 2800)): x += bp(noise(d), fm * 0.9, fm * 1.1)
    am = (np.sin(2 * np.pi * r.uniform(5, 9) * t) > -0.2).astype(float); return np.tanh(x * 3 * am) * 0.25 * np.sin(np.pi * t / d)
def crowd(d, g=1.0):  # cheering crowd bed
    t = tt(d); x = np.zeros(len(t))
    for k in range(8): x += mutter(100 + k, d) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.3 + k * 0.07) * t + k))
    return lp(x, 3500) * g * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.6)
def applause(d, g=1.0):
    x = np.zeros(int(d * SR))
    for _ in range(int(90 * d)):
        s = int(rng.uniform(0, d - 0.05) * SR); c = clap()[:int(0.05 * SR)] * rng.uniform(0.1, 0.5); x[s:s + len(c)] += c[:len(x) - s]
    t = np.arange(len(x)) / SR; return lp(x, 6000) * g * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.5)
def stab(): t = tt(1.0); return np.tanh((np.sin(2 * np.pi * 55 * t) + 0.5 * np.sign(np.sin(2 * np.pi * 110.5 * t))) * 2) * np.exp(-t * 3) * 0.5
def grab(): t = tt(0.3); return lp(noise(0.3), 500) * np.exp(-t * 20) * 1.2 + bp(noise(0.3), 900, 2500) * np.exp(-t * 35) * 0.5
def doppler(d=1.4): t = tt(d); f = 700 * np.exp(-t * 1.6) + 120; return np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.15 * np.exp(-t * 1.2) + bp(noise(d), 400, 2500) * 0.12 * np.exp(-t * 2)
def tick(): t = tt(0.025); return bp(noise(0.025), 3000, 9000) * np.exp(-t * 200)
def kaching(): t = tt(2.0); return sum(np.sin(2 * np.pi * m2f(m) * t) * np.exp(-t * 2.4) for m in (84, 88, 91, 96, 100)) * 0.18 + bp(noise(2.0), 4000, 10000) * np.exp(-t * 14) * 0.25
def shh(): t = tt(1.2); return bp(noise(1.2), 2600, 8000) * np.sin(np.pi * np.minimum(1, t / 1.1)) ** 1.4 * 0.5 * (t < 1.1)
def click(): t = tt(0.016); return bp(noise(0.016), 1800, 7000) * np.exp(-t * 260)
def blade(): t = tt(0.7); f = 3000 + 3000 * t; return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.12 + hp(noise(0.7), 5000) * 0.2) * np.exp(-t * 4)
def stabwound(): t = tt(0.5); return lp(noise(0.5), 800) * np.exp(-t * 14) * 1.2 + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 12) * 0.7
def zap(d=0.4): t = tt(d); return (np.sign(np.sin(2 * np.pi * (120 + 40 * np.sin(2 * np.pi * 30 * t)) * t)) * 0.3 + hp(noise(d), 3000) * 0.4) * np.exp(-t * 7)
def hum(d, f0=60, g=0.08): t = tt(d); return (np.sin(2 * np.pi * f0 * t) + 0.4 * np.sin(2 * np.pi * f0 * 2 * t)) * g * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.3)
def power_down(d=1.2): t = tt(d); f = 400 * np.exp(-t * 2.5) + 30; return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.2 * np.exp(-t * 1.5)
def power_up(d=1.5): t = tt(d); f = 60 * np.exp(t * 2.2); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25 + hp(noise(d), 5000) * 0.05) * (t / d) ** 1.3
def rain(d, g=1.0): t = tt(d); x = hp(noise(d), 1500) * 0.4 + bp(noise(d), 300, 1200) * 0.2; return x * g * np.minimum(1, t / 1.0) * np.minimum(1, (d - t) / 1.0)
def thunder():
    t = tt(3.0); x = lp(noise(3.0), 300, 3) * 3 * np.exp(-t * 1.2) * (0.6 + 0.4 * np.sin(2 * np.pi * 3 * t)); c = crack(); x[:len(c)] += c * 2; return x
def rope_creak(d=1.0): return creak(d) * 0.8
def snap(): t = tt(0.4); x = bp(noise(0.4), 1000, 8000) * np.exp(-t * 30) * 1.5; x[:int(0.003 * SR)] *= 4; return x + np.sin(2 * np.pi * 180 * t) * np.exp(-t * 25) * 0.5
def plate(): t = tt(0.8); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * (6 + i * 3)) for i, f in enumerate((1320, 2210, 3480))) * 0.15 + bp(noise(0.8), 2000, 6000) * np.exp(-t * 40) * 0.3
def wood(g=1.0): t = tt(0.25); return (bp(noise(0.25), 200, 1800) * np.exp(-t * 30) + np.sin(2 * np.pi * 160 * t) * np.exp(-t * 25) * 0.6) * g
def glass_ring(d=2.0): t = tt(d); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 1.2) for f in (1567, 2349, 3135)) * 0.08
def melt(d=1.5): t = tt(d); return lp(noise(d), 900) * 0.4 * np.sin(np.pi * t / d) * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * t))
