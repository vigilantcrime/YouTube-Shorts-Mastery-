"""Sound of video 12.  Electro Souls (supplied by the channel owner) + our own effects.
python audio/mix_v12.py  -> out/v12/mix.wav, out/v12/sfx_only.wav   (48 kHz, true peak <= -1 dBTP)
The song is cut so that frame 810 runs straight into frame 1: the ending is the drop, the opening is what follows it."""
import os, sys, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
from v12_fake_friends import TAKE
SR, FPS, NF = 48000, 30, 810; N = NF * SR // FPS; OUT = os.path.join(HERE, "..", "out", "v12"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(12); t = np.arange(N) / SR; f = t * FPS + 1; BEAT = 60 / 128; F0 = 1600
at = lambda fr: (fr - 1) / FPS
bp = lambda x, a, b: sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)
lp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "low", output="sos"), x, axis=0)
auto = lambda *p: np.interp(f, [q[0] for q in p], [q[1] for q in p])[:, None]


def put(bus, s, fr, g=1.0, pan=0.0):
    i = int(round(at(fr) * SR)); s = np.stack([s * math.cos((pan + 1) * math.pi / 4), s * math.sin((pan + 1) * math.pi / 4)], -1) * 1.41 * g; s = s[:max(0, N - i)]; bus[i:i + len(s)] += s


# ---------------------------------------------------------------- the song
src, sr = sf.read(os.path.join(HERE, "loop1.wav"), always_2d=True); src = resample_poly(src, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr), axis=0)
song = lambda beat, n: src[int(round((.258 + beat * BEAT) * SR)):][:n]
DROP = 152.0; END = DROP + (at(811) - at(665)) / BEAT                      # song beat reached at the last sample
mus = np.zeros((N, 2)); a, b = int(at(511) * SR), int(at(657) * SR)
mus[:a] = song(END, a); mus[a - 96:a] *= np.linspace(1, 0, 96)[:, None]        # cuts dead at 511
mus[b:] = song(DROP - (at(665) - at(657)) / BEAT, N - b); mus[b:b + 2400] *= np.linspace(0, 1, 2400)[:, None]
db = lambda x: 10 ** (x / 20)
mus *= auto((1, db(-4.0)), (40, db(-6.5)), (210, db(-6.5)), (300, db(-3.0)), (420, db(-1.5)), (510, db(-3.0)), (511, 1), (657, db(0.5)), (706, db(.5)), (810, db(0)))
low = lp(mus, 700); w = auto((1, 0), (656, 0), (657, .75), (693, 0), (810, 0)); mus = mus * (1 - w) + low * 1.5 * w        # comes back warm, then opens

# ---------------------------------------------------------------- our own sounds
sfx = np.zeros((N, 2)); wet = np.zeros((N, 2))


def clink(p=1.0, dur=1.1, bright=1.0, seed=0):
    """a coin on glass: a hard tick and a few ringing, slightly detuned modes"""
    r = np.random.default_rng(seed); n = int(dur * SR); u = np.arange(n) / SR; s = np.zeros(n)
    for k, (m, a_, d) in enumerate(((1, 1, 5.5), (1.504, .55, 7), (2.42, .62 * bright, 9), (3.88, .40 * bright, 14), (5.63, .24 * bright, 22), (7.9, .12 * bright, 34))):
        s += a_ * np.sin(2 * math.pi * F0 * p * m * (1 + r.normal(0, .0012)) * u + r.uniform(0, 6)) * np.exp(-d * u) * (1 + .12 * np.sin(2 * math.pi * (5 + k) * u))
    return s * np.minimum(u / .0004, 1) * .22 + bp(r.normal(0, 1, n), 4000, 12000) * np.exp(-u * 420) * .5


def shimmer(p=1.0):
    n = int(.8 * SR); u = np.arange(n) / SR; return sum(np.sin(2 * math.pi * F0 * p * m * u * (1 + .02 * u)) * np.exp(-((u - .05 * k) / .16) ** 2) * (u > .02 * k) for k, m in enumerate((1.5, 2, 2.52, 3, 4))) * .05


def thud(v=1.0, fc=70, d=16):
    n = int(.45 * SR); u = np.arange(n) / SR; return (np.sin(2 * math.pi * fc * u * (1 - .4 * u)) * np.exp(-d * u) + lp(rng.normal(0, 1, n), 900) * np.exp(-u * 45) * .8) * v


def step(v=1.0, snow=0.0):
    n = int(.22 * SR); u = np.arange(n) / SR; s = lp(rng.normal(0, 1, n), 420) * np.exp(-u * 40) * (1 - .5 * snow) + bp(rng.normal(0, 1, n), 2000, 8000) * np.exp(-u * 24) * .30 * (1 - snow)
    return (s + bp(rng.normal(0, 1, n), 500, 3200) * np.exp(-((u - .05) / .04) ** 2) * .5 * snow) * v


def heartbeat(v=1.0):
    n = int(.7 * SR); u = np.arange(n) / SR; q = lambda d: np.where(u > d, np.sin(2 * math.pi * 54 * (u - d)) * np.exp(-(u - d) * 15), 0); return lp(q(0) + .7 * q(.2), 190) * v


S = lambda s, fr, g=1.0, pan=0.0, w=.35: (put(sfx, s, fr, g, pan), put(wet, s, fr, g * w, pan))
for fr, p, g, pn in ((11, 1.0, .62, .1), (67, 1.125, .62, -.3), (117, 1.26, .62, .3), (167, 1.5, .62, -.3)):
    S(clink(p, seed=int(fr)), fr, g, pn)                                        # the first four rise
for f0, pn in ((61, -.3), (111, .3), (161, -.3), (421, .3)):
    g0, h0 = ((20, 31) if f0 == 421 else (10, 19)); S(shimmer(), f0 + g0, 1.0, pn, .6); S(thud(.35, 190, 34), f0 + h0 + 2, .8, pn); [S(step(.20), f0 + (66 if f0 == 421 else 28) + 8 * k, 1, pn * (1 + k * .4)) for k in range(3)]
S(thud(.55, 92, 20), 161 + 36, 1.0)                                              # shoulder into shoulder
for k, fr in enumerate(TAKE):
    if fr < 420:
        u = (fr - 211) / 205; S(clink(1.5 * 2 ** ((u * 9 + (k % 4) * 1.0) / 12), .55, .8, k), fr, .16 + .16 * u, .5 * math.sin(k * 2.4), .25)      # roll
S(clink(1.9, 1.3, 1, 77), 431, .55, .2)
wn = np.stack([rng.normal(0, 1, N) for _ in range(2)], -1); gust = 1 + .45 * np.sin(2 * math.pi * .21 * t + 1)[:, None] + .25 * np.sin(2 * math.pi * .53 * t)[:, None]
rain = (bp(wn, 900, 9000) * .05 + lp(wn, 300) * .04) * auto((1, .55), (250, .5), (330, 0), (810, 0)); wind = (bp(wn[::-1], 220, 900) * .055 + bp(wn, 1200, 2600) * .010) * gust * auto((1, 0), (290, 0), (420, .35), (510, .5), (511, .9), (630, .75), (640, 0), (657, 0), (700, .45), (810, .60))
sfx += rain + wind
S(clink(1.0, 2.2, 1.15, 5), 642, .95, 0, .9); S(clink(1.02, 1.0, .8, 6), 646.6, .14, 0, .6)          # one clink in a silent street (and the coin settling)
for fr, v in ((661, .75), (689, .6), (717, .45), (745, .4)):
    S(heartbeat(v), fr, 1, 0, 0)
S(clink(1.26, 1.0, .7, 8), 757, .24, -.1); S(clink(1.5, .9, .7, 9), 779, .18, .1)
ir = np.stack([rng.normal(0, 1, int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2) for _ in range(2)], -1); ir = bp(ir, 300, 7000); ir /= np.sqrt((ir ** 2).sum(0)).max()
from scipy.signal import fftconvolve
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in range(2)], -1); hold = auto((1, 1), (510, 1), (511, 0), (640, 0), (641, 1), (810, 1)); sfx += rev * hold


def limit(x, ceil=db(-1.35)):
    for _ in range(3):
        pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:4 * N].reshape(-1, 4).max(1); la = 240; g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); g = minimum_filter1d(g, 2 * la + 1); g = uniform_filter1d(g, la); x = x * g[:, None]
    return x


M = pyln.Meter(SR); LU = lambda x: M.integrated_loudness(x)
def report(x, nm):
    S_ = dict(zip("12345678", ((1, 60), (61, 210), (211, 420), (421, 510), (511, 600), (601, 705), (706, 741), (742, 810)))); r = {k: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1) for k, (p, q) in S_.items()}
    tp = 20 * math.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max()); g = lambda p, q: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1)
    print(nm, "LUFS", round(LU(x), 1), "TP", round(tp, 2), "per shot", r, "| shots 1-3:", g(1, 420), " 6-8:", g(601, 810), "| last 0.5 s rms dB", round(20 * math.log10(np.sqrt((x[-SR // 2:] ** 2).mean()) + 1e-9), 1), "| 647-656 rms", round(20 * math.log10(np.sqrt((x[int(at(650) * SR):int(at(656.9) * SR)] ** 2).mean()) + 1e-9), 1))


for nm, x, tg in (("mix", mus * .8 + sfx, -12.5), ("sfx_only", sfx, -19.0)):
    x = x * db(tg - LU(x)); x = limit(x); report(x, nm); sf.write(f"{OUT}/{nm}.wav", x, SR, subtype="PCM_24")
