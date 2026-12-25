"""Sound of film 6.  The song supplied by the channel owner + our own effects.
python audio/mix_film6.py  -> out/film6/mix.wav, out/film6/sfx_only.wav   (48 kHz, true peak <= -1 dBTP)
The song is cut so that frame 810 runs straight into frame 1: the ending is the drop, the opening is what follows it."""
import os, sys, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import film6_story as V
SR, FPS, NF = 48000, 30, 810; N = NF * SR // FPS; OUT = os.path.join(HERE, "..", "out", "film6"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(6); t = np.arange(N) / SR; f = t * FPS + 1; BEAT = 60 / 128; F0 = 1600
at = lambda fr: (fr - 1) / FPS
bp = lambda x, a, b: sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)
lp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "low", output="sos"), x, axis=0)
auto = lambda *p: np.interp(f, [q[0] for q in p], [q[1] for q in p])[:, None]


def put(bus, s, fr, g=1.0, pan=0.0):
    i = int(round(at(fr) * SR)); s = np.stack([s * math.cos((pan + 1) * math.pi / 4), s * math.sin((pan + 1) * math.pi / 4)], -1) * 1.41 * g; s = s[:max(0, N - i)]; bus[i:i + len(s)] += s


# ---------------------------------------------------------------- the song
q0, sr = sf.info(os.path.join(HERE, "..", "audio_src", "song.wav")).samplerate, None; src, sr = sf.read(os.path.join(HERE, "..", "audio_src", "song.wav"), start=int(110 * q0), stop=int(152 * q0), always_2d=True); src = resample_poly(src, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr), axis=0)
song = lambda beat, n: src[int(round((.258 + beat * BEAT - 110) * SR)):][:n]
DROP = 260.0; END = DROP + (at(811) - at(V.MEET)) / BEAT                   # the drop lands on the embrace; the opening is what follows the ending
mus = np.zeros((N, 2)); a, b = int(at(511) * SR), int(at(601) * SR)
mus[:a] = song(END, a); mus[a - 96:a] *= np.linspace(1, 0, 96)[:, None]        # cuts dead at 511
mus[b:] = song(DROP - (at(V.MEET) - at(601)) / BEAT, N - b); mus[b:b + 2400] *= np.linspace(0, 1, 2400)[:, None]
db = lambda x: 10 ** (x / 20)
mus *= auto((1, db(-4.5)), (40, db(-5.7)), (255, db(-5.7)), (330, db(-4.5)), (435, db(-2.5)), (510, db(-3.0)), (511, 1), (601, db(6)), (650, db(6)), (665, db(.5)), (706, db(.5)), (810, db(0)))
low = lp(mus, 700); w = auto((1, 0), (600, 0), (601, .6), (V.MEET, .6), (V.MEET + 1, 0), (810, 0)); mus = mus * (1 - w) + low * 1.4 * w        # comes back warm, then opens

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


def palm(v=1.0, p=1.0):
    """a soft hand lands on a cold pane: low pat, a short glassy hum, a breath"""
    n = int(.6 * SR); u = np.arange(n) / SR; r = np.random.default_rng(int(p * 100)); s = np.sin(2 * math.pi * 118 * p * u) * np.exp(-u * 26) * .7 + lp(r.normal(0, 1, n), 1300) * np.exp(-u * 70) * .8
    return (s + sum(a_ * np.sin(2 * math.pi * f_ * p * u) * np.exp(-u * d) for f_, a_, d in ((640, .16, 16), (1510, .08, 22), (2730, .035, 30))) + bp(r.normal(0, 1, n), 1800, 6000) * np.exp(-((u - .20) / .10) ** 2) * .035) * v


def click(v=1.0):
    n = int(.08 * SR); u = np.arange(n) / SR; return bp(rng.normal(0, 1, n), 1500, 5000) * np.exp(-u * 130) * v


def latch(v=1.0):
    return np.r_[click(v), np.zeros(int(.03 * SR)), click(v * .7)]


def wish(p=1.0, v=1.0):
    n = int(.9 * SR); u = np.arange(n) / SR; return sum(a_ * np.sin(2 * math.pi * 880 * p * m * u) * np.exp(-u * d) for m, a_, d in ((1, .10, 6), (2.0, .05, 8), (3.01, .02, 12))) * np.minimum(u / .004, 1) * v


for k, fr in enumerate((12, 98, 180, 241)): S(palm(.75), fr, 1, .1); S(wish(2 ** (k * 2 / 12), 1.0), fr + 1, 1, .2, .6)
S(thud(.7, 82, 18), 203, 1, -.4); S(latch(.5), 203.5, 1, -.4)                    # the door shuts, and the cheering behind it dims
cheer = sum(np.sin(2 * math.pi * (260 + 37 * k) * t[:, None] * (1 + .01 * np.sin(2 * math.pi * (3 + .3 * k) * t[:, None])) + k) for k in range(9)) * .003 + bp(np.stack([rng.normal(0, 1, N)] * 2, -1), 400, 1600) * .035; sfx += cheer * (1 + .5 * np.sin(2 * math.pi * 4.3 * t))[:, None] * auto((1, 0), (195, 0), (196, 1.0), (201, 1.0), (205, .22), (250, .05), (256, 0), (810, 0))
for fr in (139, 146, 153, 226, 233, 440, 449, 458, 467): S(step(.35), fr, 1, -.2)
for k, fr in enumerate(V.TAKE): u = k / 93; S(palm(.30, 1 + .25 * u), fr, 1, .6 * math.sin(k * 2.4), .2); S(wish(2 ** ((u * 12 + (k % 3) * 2) / 12), .35 + .25 * u), fr, 1, .6 * math.sin(k * 2.4), .3); S(click(.20), fr - 4, 1, .6 * math.sin(k * 2.4), 0)
S(palm(.9), 490, 1, 0, .6); S(wish(2 ** (14 / 12), 1.2), 491, 1, .1, .8)
wn = np.stack([rng.normal(0, 1, N) for _ in range(2)], -1); gust = 1 + .45 * np.sin(2 * math.pi * .21 * t + 1)[:, None] + .25 * np.sin(2 * math.pi * .53 * t)[:, None]
sfx += (bp(wn[::-1], 220, 900) * .055 + bp(wn, 1200, 2600) * .010) * gust * auto((1, .18), (255, .18), (256, .5), (435, .5), (436, .2), (510, .2), (511, .85), (600, .85), (601, .9), (633, .8), (640, .6), (660, .18), (706, .15), (810, .18))
S(palm(.35, 1.4), 577, 1, 0, .8)
for k, fr in enumerate(np.arange(603.5, 634, 6.67)): S(step(.9, .8), fr, 1, -.2 + .05 * k, .2)
S(latch(.7), 634, 1, -.2); S(thud(.35, 130, 22), 642, 1, -.3)
for fr in (638, 646, 654): S(step(.55), fr, 1, -.2)
S(thud(.35, 95, 20), 663, 1, -.1)          # knees
for fr in (646, 651, 657, 663): S(step(.30), fr, 1, .3)
S(thud(.45, 110, 20), V.MEET, 1); S(wish(2 ** (7 / 12), 1.6), V.MEET, 1, 0, .9); S(wish(2 ** (12 / 12), 1.2), V.MEET + 4, 1, 0, .9)
for fr, v in ((672, .7), (700, .6), (745, .45), (773, .45), (801, .4)): S(heartbeat(v), fr, 1, 0, 0)
for fr in (706, 718, 730): S(thud(.3, 60, 9), fr, 1, 0, .8); S(wish(1.5, .5), fr + 1, 1, 0, .8)
for fr in (760, 767, 774): S(step(.22), fr, 1, -.2)
S(palm(.30, 1.1), 796, 1, .1, .7)
ir = np.stack([rng.normal(0, 1, int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2) for _ in range(2)], -1); ir = bp(ir, 300, 7000); ir /= np.sqrt((ir ** 2).sum(0)).max()
from scipy.signal import fftconvolve
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in range(2)], -1); hold = auto((1, 1), (510, 1), (511, 0), (575, 0), (577, 1), (810, 1)); sfx += rev * hold


def limit(x, ceil=db(-1.35)):
    for _ in range(3):
        pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:4 * N].reshape(-1, 4).max(1); la = 240; g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); g = minimum_filter1d(g, 2 * la + 1); g = uniform_filter1d(g, la); x = x * g[:, None]
    return x


M = pyln.Meter(SR); LU = lambda x: M.integrated_loudness(x)
def report(x, nm):
    S_ = dict(zip("12345678X9"[:0] or ["1", "2", "3", "4", "5", "6", "7-8", "9-10", "11-13", "14"], ((1, 75), (76, 135), (136, 195), (196, 255), (256, 435), (436, 510), (511, 600), (601, 705), (706, 741), (742, 810)))); r = {k: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1) for k, (p, q) in S_.items()}
    tp = 20 * math.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max()); g = lambda p, q: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1)
    print(nm, "LUFS", round(LU(x), 1), "TP", round(tp, 2), "per shot", r, "| first three:", g(1, 195), " last three (embrace, memories, home):", g(634, 810), "| last 0.5 s rms dB", round(20 * math.log10(np.sqrt((x[-SR // 2:] ** 2).mean()) + 1e-9), 1), "| 580-600 rms", round(20 * math.log10(np.sqrt((x[int(at(585) * SR):int(at(600.9) * SR)] ** 2).mean()) + 1e-9), 1))


for nm, x, tg in (("mix", mus * .8 + sfx, -12.5), ("sfx_only", sfx, -19.0)):
    x = x * db(tg - LU(x)); x = limit(x); report(x, nm); sf.write(f"{OUT}/{nm}.wav", x, SR, subtype="PCM_24")
