"""Sound of film 2.  Electro Souls (supplied by the channel owner) + our own effects.
python audio/mix_film2.py  -> out/film2/mix.wav, out/film2/sfx_only.wav   (48 kHz, true peak <= -1 dBTP)
The song is cut so that frame 810 runs straight into frame 1: the ending is the drop, the opening is what follows it."""
import os, sys, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
from film2_sorrys import TAKE, SAY, HIT, T99, DROP99, FULL
SR, FPS, NF = 48000, 30, 810; N = NF * SR // FPS; OUT = os.path.join(HERE, "..", "out", "film2"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(12); t = np.arange(N) / SR; f = t * FPS + 1; BEAT = 60 / 128; F0 = 1600
at = lambda fr: (fr - 1) / FPS
bp = lambda x, a, b: sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)
lp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "low", output="sos"), x, axis=0)
auto = lambda *p: np.interp(f, [q[0] for q in p], [q[1] for q in p])[:, None]


def put(bus, s, fr, g=1.0, pan=0.0):
    i = int(round(at(fr) * SR)); s = np.stack([s * math.cos((pan + 1) * math.pi / 4), s * math.sin((pan + 1) * math.pi / 4)], -1) * 1.41 * g; s = s[:max(0, N - i)]; bus[i:i + len(s)] += s


# ---------------------------------------------------------------- the song
T0 = 10.45; src, sr = sf.read(os.path.join(HERE, "..", "audio_src", "song.wav"), start=int(T0 * 44100), frames=112 * 44100, always_2d=True); src = resample_poly(src, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr), axis=0)
song = lambda beat, n: src[int(round((.258 + beat * BEAT) * SR)):][:n]
DROP = 96.0; END = DROP + (at(811) - at(665)) / BEAT; j = int(at(211) * SR); MID = 73 + (END + at(211) / BEAT) % 1        # opening = what follows the drop; time-lapse = the build that leads up to it
mus = np.zeros((N, 2)); a, b = int(at(511) * SR), int(at(657) * SR); xf = 480
mus[:j + xf] = song(END, j + xf); mus[j:j + xf] *= np.linspace(1, 0, xf)[:, None]; m2 = song(MID, a - j).copy(); m2[:xf] *= np.linspace(0, 1, xf)[:, None]; mus[j:a] += m2; mus[a - 96:a] *= np.linspace(1, 0, 96)[:, None]        # cuts dead at 511
mus[b:] = song(DROP - (at(665) - at(657)) / BEAT, N - b); mus[b:b + 2400] *= np.linspace(0, 1, 2400)[:, None]
db = lambda x: 10 ** (x / 20)
mus *= auto((1, db(-4.0)), (40, db(-6.5)), (210, db(-6.5)), (212, db(-5.0)), (300, db(-3.5)), (420, db(-1.5)), (510, db(-2.0)), (511, 1), (657, db(0.5)), (706, db(.5)), (810, db(0)))
low = lp(mus, 700); w = auto((1, 0), (656, 0), (657, .75), (672, 0), (810, 0)); mus = mus * (1 - w) + low * 1.5 * w        # comes back warm, then opens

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


def crack(v=1.0, seed=0):
    """glass gives way: a dry snap, a few ticks, a thin ring"""
    r = np.random.default_rng(seed); n = int(.9 * SR); u = np.arange(n) / SR; q = bp(r.normal(0, 1, n), 2500, 14000) * np.exp(-u * 160) * 1.5 + np.sin(2 * math.pi * 210 * u) * np.exp(-u * 60) * .5
    for k in range(9):
        d = r.uniform(.006, .22); m = u > d; q += m * bp(r.normal(0, 1, n), 3500, 15000) * np.exp(-np.clip(u - d, 0, 9) * r.uniform(200, 500)) * r.uniform(.25, .8)
    for m in (2310, 3170, 4480, 6100): q += .10 * np.sin(2 * math.pi * m * (1 + r.normal(0, .01)) * u + r.uniform(0, 6)) * np.exp(-u * r.uniform(9, 16))
    return q * v * .55


def tock(v=1.0, p=1.0, seed=0):
    """hammer on wood"""
    r = np.random.default_rng(seed); n = int(.4 * SR); u = np.arange(n) / SR
    return (sum(a * np.sin(2 * math.pi * fq * p * u) * np.exp(-d * u) for fq, a, d in ((185, .8, 32), (412, .65, 42), (870, .35, 70), (2350, .22, 60), (3920, .10, 48))) + bp(r.normal(0, 1, n), 900, 6000) * np.exp(-u * 260) * .9) * np.minimum(u / .0005, 1) * v


def rustle(v=1.0, dur=.28, seed=0):
    """petals and stems"""
    r = np.random.default_rng(seed); n = int(dur * SR); u = np.arange(n) / SR; return bp(r.normal(0, 1, n), 1800, 9000) * np.sin(np.pi * u / dur) ** 2 * (.6 + .4 * np.sin(2 * math.pi * 31 * u)) * v * .35


def creak(dur=.35, v=1.0):
    n = int(dur * SR); u = np.arange(n) / SR; ph = 2 * math.pi * np.cumsum(260 + 160 * u / dur + 30 * np.sin(2 * math.pi * 9 * u)) / SR; return bp(np.sign(np.sin(ph)) * .4 + rng.normal(0, .25, n), 300, 3500) * np.sin(np.pi * u / dur) * v


def bell(p=1.0, v=1.0):
    n = int(2.6 * SR); u = np.arange(n) / SR; return sum(a * np.sin(2 * math.pi * 659.26 * p * m * u) * np.exp(-d * u) for m, a, d in ((1, .5, 2.2), (2, .25, 3.2), (3, .10, 5), (1.5, .22, 2.6))) * np.minimum(u / .004, 1) * v


S = lambda s, fr, g=1.0, pan=0.0, w=.35: (put(sfx, s, fr, g, pan), put(wet, s, fr, g * w, pan))
for i, fr in enumerate(SAY + [T99]):                                             # a flower changes hands
    S(rustle(1.0, .30, i), fr - 4, 1.0, .15 * (-1) ** i); S(thud(.16, 220, 40), fr, .8, 0)
for i, fr in enumerate(HIT + [DROP99]):                                          # and the heart cracks
    S(thud(.5, 95, 20), fr - 1, .9); S(crack(1.0 + .06 * i, 20 + i), fr, 1.0, 0, .5)
S(creak(.30, .30), 15, 1, -.5, .5); S(tock(.55, .8, 3), 25, .8, -.5, .6); [S(tock(.30, .7 + .1 * q, 4 + q), f_, .7, -.5, .6) for q, f_ in enumerate((34, 37, 41))]     # far left: the gate comes off
for f_ in (118, 131, 144, 157, 186, 199, 430, 452, 474, 500): S(tock(.34, 1, int(f_)), f_, .8, -.45, .6)
for q, f_ in enumerate(np.arange(216, 420, 11.0)): S(tock(.22, 1, q), f_, .7, -.45, .6)
for f_, pn in ((28, .2), (37, .1), (46, 0), (55, -.3), (72, -.2), (79, -.3), (104, -.4), (150, .3), (158, .45), (186, -.3), (195, 0), (204, .3), (482, .3), (492, .1), (502, -.2)): S(step(.22), f_, 1, pn)
for k, fr in enumerate(TAKE):
    u = (fr - 211) / 205; S(rustle(.8, .12, k), fr - 1, .5 + .4 * u, .5 * math.sin(k * 2.4), .2)
    if k % 2 == 0: S(crack(.30, 100 + k)[:int(.25 * SR)], fr, .5 + .5 * u, .3 * math.sin(k), .3)
for i in range(14): S(rustle(.7, .16, 300 + i), 539 + i * 1.1, .55, .3 * math.sin(i * 2)); S(thud(.10, 150, 50), 541 + i * 1.1, .5, .3 * math.sin(i * 2))
S(tock(.50, 1, 61), 618, .8, -.4, .7); S(tock(.62, 1, 62), 630, .9, -.35, .7); S(tock(1.0, 1.0, 63), FULL, 1.15, -.3, .9)
for i, fr in enumerate((663, 666, 669, 672, 675)): S(clink(.75 * 2 ** ([0, 4, 7, 11, 12][i] / 12), 1.2, .5, 70 + i), fr, .16, .1 * (i - 2), .7)
S(bell(1.0, .55), 665, .8, 0, .6)
for f_ in (672, 679): S(step(.16), f_, 1, -.3)
S(rustle(1.0, .35, 91), 746, 1.0, 0); S(rustle(.8, .3, 92), 800, .8, .2); S(bell(1.4983, .30), 804, .6, .1, .6)
wn = np.stack([rng.normal(0, 1, N) for _ in range(2)], -1); gust = 1 + .45 * np.sin(2 * math.pi * .21 * t + 1)[:, None] + .25 * np.sin(2 * math.pi * .53 * t)[:, None]
rain = (bp(wn, 900, 9000) * .05 + lp(wn, 300) * .04) * auto((1, .55), (250, .5), (420, .45), (510, .5), (511, .85), (600, .75), (636, .45), (680, .22), (742, .22), (810, .5)); wind = (bp(wn[::-1], 220, 900) * .055 + bp(wn, 1200, 2600) * .010) * gust * auto((1, 0), (290, 0), (420, .2), (510, .3), (511, .6), (630, .5), (644, .15), (657, 0), (810, 0))
sfx += rain + wind
for fr, v in ((661, .75), (689, .6), (717, .45), (745, .4)):
    S(heartbeat(v), fr, 1, 0, 0)
ir = np.stack([rng.normal(0, 1, int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2) for _ in range(2)], -1); ir = bp(ir, 300, 7000); ir /= np.sqrt((ir ** 2).sum(0)).max()
from scipy.signal import fftconvolve
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in range(2)], -1); hold = auto((1, 1), (510, 1), (511, 0), (611, 0), (612, 1), (810, 1)); sfx += rev * hold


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
