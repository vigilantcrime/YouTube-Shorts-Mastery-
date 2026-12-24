"""Sound of film 1.  Electro Souls (supplied by the channel owner) + our own effects.
python audio/film1_mix.py  -> out/film1/mix.wav, out/film1/sfx_only.wav   (48 kHz, true peak <= -1 dBTP)
The quiet part of the song carries the years; the drop lands on her first bite and runs out of frame 810 into frame 1."""
import os, sys, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
from film1_story import TAKE, EAT, HER_EAT, OPEN, SEE
SR, FPS, NF = 48000, 30, 810; N = NF * SR // FPS; OUT = os.path.join(HERE, "..", "out", "film1"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(21); t = np.arange(N) / SR; f = t * FPS + 1; BEAT = 60 / 128; F0 = 1600
at = lambda fr: (fr - 1) / FPS
bp = lambda x, a, b: sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)
lp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "low", output="sos"), x, axis=0)
auto = lambda *p: np.interp(f, [q[0] for q in p], [q[1] for q in p])[:, None]


def put(bus, s, fr, g=1.0, pan=0.0):
    i = int(round(at(fr) * SR)); s = np.stack([s * math.cos((pan + 1) * math.pi / 4), s * math.sin((pan + 1) * math.pi / 4)], -1) * 1.41 * g; s = s[:max(0, N - i)]; bus[i:i + len(s)] += s


# ---------------------------------------------------------------- the song (beats of the loop: 168-180.5 ending, 180.5-212 opening)
FILE = os.path.join(HERE, "..", "audio_src", "song.wav"); info = sf.info(FILE); src, sr = sf.read(FILE, start=int(10.45 * info.samplerate), frames=int(111.566 * info.samplerate), always_2d=True); src = resample_poly(src, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr), axis=0)
song = lambda beat, n: src[int(round((.258 + beat * BEAT) * SR)):][:n]
db = lambda x: 10 ** (x / 20); DROP = 168.0; END = DROP + (at(811) - at(HER_EAT)) / BEAT
mus = np.zeros((N, 2)); a, c, d = int(at(SEE) * SR), int(at(HER_EAT) * SR), int(at(HER_EAT) * SR) - int(2 * BEAT * SR)
mus[:a] = song(END, a); mus[a - 96:a] *= np.linspace(1, 0, 96)[:, None]                       # cuts dead when he sees the plate
lead = lp(song(94.0, c - d), 420); mus[d:c] = lead * np.linspace(0, 1, c - d)[:, None] ** 1.5 * .8      # two beats, far away
mus[c:] = song(DROP, N - c)
mus *= auto((1, db(-2.5)), (60, db(-3.0)), (151, db(-2.5)), (300, db(2.0)), (360, db(2.0)), (400, db(0)), (SEE, db(1)), (SEE + 1, 1), (HER_EAT, db(1.0)), (700, db(1)), (770, db(1)), (810, db(0)))
low = lp(mus, 900); w = auto((1, 0), (HER_EAT - 1, 0), (HER_EAT, .45), (HER_EAT + 28, 0), (810, 0)); mus = mus * (1 - w) + low * 1.25 * w

# ---------------------------------------------------------------- our own sounds
sfx = np.zeros((N, 2)); wet = np.zeros((N, 2))


def china(p=1.0, dur=.6, bright=1.0, seed=0):
    """plate on plate: short, dull-bright, inharmonic"""
    r = np.random.default_rng(seed); n = int(dur * SR); u = np.arange(n) / SR; s = np.zeros(n)
    for m, a_, d_ in ((1, 1, 16), (1.83, .7, 20), (2.71, .55 * bright, 28), (4.12, .35 * bright, 40), (5.9, .18 * bright, 60)):
        s += a_ * np.sin(2 * math.pi * 930 * p * m * (1 + r.normal(0, .004)) * u + r.uniform(0, 6)) * np.exp(-d_ * u)
    return s * np.minimum(u / .0004, 1) * .20 + bp(r.normal(0, 1, n), 2500, 9000) * np.exp(-u * 300) * .35 + lp(r.normal(0, 1, n), 500) * np.exp(-u * 60) * .25


def ring(p=1.0, dur=1.6):
    """a spoon on her clean plate: one clear note"""
    n = int(dur * SR); u = np.arange(n) / SR; return sum(a_ * np.sin(2 * math.pi * 1174.7 * p * m * u) * np.exp(-d_ * u) for m, a_, d_ in ((1, 1, 4), (2.32, .5, 7), (3.9, .25, 12), (5.7, .1, 20))) * np.minimum(u / .0004, 1) * .24


def slide(frames, v=1.0):
    """glazed foot on a wooden table"""
    n = int(frames / FPS * SR); u = np.linspace(0, 1, n); e = np.sin(np.pi * np.clip(u * 1.02, 0, 1)) ** .6 * (1 - .6 * u); return (bp(rng.normal(0, 1, n), 350, 1500) * .55 + bp(rng.normal(0, 1, n), 2200, 5200) * .22) * e * (1 + .25 * np.sin(2 * math.pi * 38 * u * frames / FPS)) * v


def thud(v=1.0, fc=70, d_=16):
    n = int(.45 * SR); u = np.arange(n) / SR; return (np.sin(2 * math.pi * fc * u * (1 - .4 * u)) * np.exp(-d_ * u) + lp(rng.normal(0, 1, n), 900) * np.exp(-u * 45) * .8) * v


def step(v=1.0):
    n = int(.25 * SR); u = np.arange(n) / SR; return (lp(rng.normal(0, 1, n), 380) * np.exp(-u * 34) + np.sin(2 * math.pi * 88 * u) * np.exp(-u * 30) * .5 + bp(rng.normal(0, 1, n), 1500, 5000) * np.exp(-u * 60) * .15) * v


def cloth_(v=1.0, dur=.28):
    n = int(dur * SR); u = np.linspace(0, 1, n); return bp(rng.normal(0, 1, n), 700, 4200) * np.sin(np.pi * u) ** 1.5 * .12 * v


def creak(dur=.62, v=1.0):
    n = int(dur * SR); u = np.arange(n) / SR; fr = 210 + 120 * np.sin(np.pi * u / dur) ; ph = np.cumsum(fr) / SR; saw = (ph % 1) - .5; return bp(saw * (1 + .5 * rng.normal(0, 1, n)), 500, 2600) * np.sin(np.pi * u / dur) ** .8 * .35 * v


def heartbeat(v=1.0):
    n = int(.7 * SR); u = np.arange(n) / SR; q = lambda d_: np.where(u > d_, np.sin(2 * math.pi * 54 * (u - d_)) * np.exp(-(u - d_) * 15), 0); return lp(q(0) + .7 * q(.2), 190) * v


S = lambda s, fr, g=1.0, pan=0.0, w=.30: (put(sfx, s, fr, g, pan), put(wet, s, fr, g * w, pan))
for f0, n_, (w0, w1), sc, mo in ((1, 13, (20, 42), 36, EAT[0]), (61, 9, (74, 95), 83, EAT[1]), (106, 9, (119, 140), 128, EAT[2])):
    S(slide(n_, .9), f0, 1, 0); [S(cloth_(.8), w0 + 5.5 * k, 1, -.25) for k in range(int((w1 - w0) / 5.5))]; S(china(1.5, .3, .8, sc), sc + 1, .30, .3); S(ring(1.0 * 2 ** ({EAT[0]: 0, EAT[1]: 2, EAT[2]: 4}[mo] / 12), .9), mo, .34, .3, .5)      # the count
for k, fr in enumerate(TAKE):
    q = k / (len(TAKE) - 1); S(china(.92 * 2 ** ((q * 10 + (k % 3) * .7) / 12), .45, .8, k), fr + 2, .30 + .26 * q, .35 * math.sin(k * 2.4), .22)
    if k < 24 and k % 2 == 0: S(slide(6, .5), fr - 6, 1, 0)
S(thud(.30, 120, 26), 356, 1, 0)
[S(cloth_(.6, .32), 374 + 6 * k, 1, -.3) for k in range(4)]; [S(step(.55 + .1 * (k > 1)), fr, 1, .35 + .12 * k) for k, fr in enumerate((395, 402, 411, 419))]
S(thud(.22, 210, 40), OPEN, 1, .2); S(creak(.66, .9), OPEN + 1, 1, .3, .4)
S(china(1.25, .5, .7, 5), 473, .22, .2, .5); S(cloth_(.5, .5), 480, 1, .1); S(ring(.75, 1.8), 501, .10, .1, .8)
S(slide(19, .85), 546, 1, 0, .4); [S(cloth_(.75), 577 + 5.5 * k, 1, .25) for k in range(4)]; S(china(1.5, .3, .8, 9), 623, .30, -.3); S(ring(2 ** (7 / 12), 2.4), HER_EAT, .95, -.15, .9); S(ring(2 ** (12 / 12), 2.0), HER_EAT + 3, .40, .1, .9)
for fr, v in ((HER_EAT + 8, .85), (HER_EAT + 36, .7), (HER_EAT + 64, .5), (HER_EAT + 95, .4)): S(heartbeat(v), fr, 1, 0, 0)
S(cloth_(.7, .4), 660, 1, 0)
for fr in (691, 703, 715): S(ring(2 ** (12 / 12), 1.0), fr, .30, -.25, .8)
[S(cloth_(.8), 740 + 5.5 * k, 1, -.25) for k in range(4)]; S(slide(26, .9), 785, 1, 0)
wn = np.stack([rng.normal(0, 1, N) for _ in range(2)], -1); gust = 1 + .45 * np.sin(2 * math.pi * .21 * t + 1)[:, None] + .25 * np.sin(2 * math.pi * .53 * t)[:, None]
wind = (bp(wn[::-1], 180, 700) * .055 + bp(wn, 1000, 2200) * .006) * gust * auto((1, .22), (SEE - 1, .30), (SEE, .62), (HER_EAT - 30, .50), (HER_EAT, .15), (810, .22)); sfx += wind
ir = np.stack([rng.normal(0, 1, int(.9 * SR)) * np.exp(-np.arange(int(.9 * SR)) / SR * 7.5) for _ in range(2)], -1); ir = bp(ir, 300, 6000); ir /= np.sqrt((ir ** 2).sum(0)).max()
from scipy.signal import fftconvolve
rev = np.stack([fftconvolve(wet[:, q], ir[:, q])[:N] for q in range(2)], -1); sfx += rev


def limit(x, ceil=db(-1.35)):
    for _ in range(3):
        pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:4 * N].reshape(-1, 4).max(1); la = 240; g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); g = minimum_filter1d(g, 2 * la + 1); g = uniform_filter1d(g, la); x = x * g[:, None]
    return x


M = pyln.Meter(SR); LU = lambda x: M.integrated_loudness(x)
def report(x, nm):
    seg = lambda p, q: x[int(at(p) * SR):int(at(q + 1) * SR)]; r = {k: round(LU(seg(p, q)), 1) for k, (p, q) in dict(zip(range(1, 9), ((1, 60), (61, 105), (106, 150), (151, 360), (361, 445), (541, 690), (691, 726), (727, 810)))).items()}
    tp = 20 * math.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max()); rms = lambda y: round(20 * math.log10(np.sqrt((y ** 2).mean()) + 1e-9), 1); print(nm, "LUFS", round(LU(x), 2), "TP", round(tp, 2), "shots", r, "| first three", round(LU(seg(1, 150)), 1), "last three", round(LU(seg(HER_EAT, 810)), 1), "(shots 7,8-10,11 from the bite)", "| last 0.5 s rms", rms(x[-SR // 2:]), "| silence rms", rms(seg(450, 470)))


for nm, x, tg in (("mix", mus * .8 + sfx * .9, -12.5), ("sfx_only", sfx, -19.0)):
    x = x * db(tg - LU(x)); x = limit(x); report(x, nm); sf.write(f"{OUT}/{nm}.wav", x, SR, subtype="PCM_24")
