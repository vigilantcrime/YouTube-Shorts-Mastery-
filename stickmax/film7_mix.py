"""Sound of film 7.  Electro Souls (supplied by the channel owner) + our own effects.
python film7_mix.py  -> out/film7/mix.wav, out/film7/sfx_only.wav   (48 kHz, true peak <= -1 dBTP)
The song is cut so that frame 810 runs straight into frame 1: the last shot is the drop, the opening is what follows it."""
import os, sys, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import film7_fine as V; TAKE = V.TAKE
SR, FPS, NF = 48000, 30, 810; N = NF * SR // FPS; OUT = os.path.join(HERE, "out", "film7"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7); t = np.arange(N) / SR; f = t * FPS + 1; BEAT = 60 / 128; F0 = 1174.7
at = lambda fr: (fr - 1) / FPS
bp = lambda x, a, b: sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)
lp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "low", output="sos"), x, axis=0)
auto = lambda *p: np.interp(f, [q[0] for q in p], [q[1] for q in p])[:, None]


def put(bus, s, fr, g=1.0, pan=0.0):
    i = int(round(at(fr) * SR)); s = np.stack([s * math.cos((pan + 1) * math.pi / 4), s * math.sin((pan + 1) * math.pi / 4)], -1) * 1.41 * g; s = s[:max(0, N - i)]; bus[i:i + len(s)] += s


# ---------------------------------------------------------------- the song: beats 52-88 of the owner's own track, led in by its quiet passage (212 on)
info = sf.info(os.path.join(HERE, "audio_src", "song.wav")); src, sr = sf.read(os.path.join(HERE, "audio_src", "song.wav"), frames=int(info.samplerate * 140), always_2d=True)
src = resample_poly(src, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr), axis=0); song = lambda beat, n: src[int(round((.258 + beat * BEAT) * SR)):][:n]; db = lambda x: 10 ** (x / 20)
CUT, IN, LAST = 373, 528, 677; DROP = 52.0; END = DROP + (at(811) - at(LAST)) / BEAT; mus = np.zeros((N, 2)); a, b, c0 = (int(round(at(q) * SR)) for q in (CUT, IN, LAST))
mus[:a] = song(END, a); mus[a - 96:a] *= np.linspace(1, 0, 96)[:, None]        # cuts dead
q = song(228.0 - (at(LAST) - at(IN)) / BEAT, c0 - b).copy(); q[:48000] *= (np.linspace(0, 1, 48000) ** 1.5)[:, None]; q[-480:] *= np.linspace(1, 0, 480)[:, None]; mus[b:c0] = q; mus[c0:] = song(DROP, N - c0)      # comes back soft and warm
mus *= auto((1, db(-2.5)), (24, db(-6.0)), (168, db(-6.0)), (260, db(-4.0)), (372, db(-2.0)), (IN, db(0)), (572, db(2.0)), (676, db(3.0)), (677, db(.5)), (810, db(.5)))
low = lp(mus, 900); w = auto((1, 0), (240, 0), (372, .55), (373, 0), (527, 0), (528, .85), (572, .25), (620, 0), (810, 0)); mus = mus * (1 - w) + low * 1.25 * w      # the colour drains from the song as it drains from the year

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
env = lambda n, a_, d: np.minimum(np.arange(n) / SR / a_, 1) * np.minimum((n - np.arange(n)) / SR / d, 1)


def hiss(fr0, fr1, g):
    """sand running through the neck"""
    n = int((fr1 - fr0) / FPS * SR); x = bp(rng.normal(0, 1, n), 5200, 11000) * .10 + bp(rng.normal(0, 1, n), 2200, 4200) * .03; return x * env(n, .05, .12) * g


def cloth(dur, g):
    n = int(dur * SR); u = np.arange(n) / n; return (bp(rng.normal(0, 1, n), 350, 2600) * np.sin(np.pi * u) ** 2 * (1 + .5 * np.sin(u * 60)) * .16 + lp(rng.normal(0, 1, n), 260) * np.sin(np.pi * u) ** 3 * .5) * g


def tap(p=1.0):
    n = int(.5 * SR); u = np.arange(n) / SR; return sum(a_ * np.sin(2 * math.pi * 2350 * p * m * u) * np.exp(-d * u) for m, a_, d in ((1, .5, 22), (1.72, .3, 30), (2.9, .2, 45))) * .4 + bp(rng.normal(0, 1, n), 1500, 7000) * np.exp(-u * 300) * .7


def rattle(k, spread, g, seed, up=1.0):
    """many coins at once"""
    r = np.random.default_rng(seed); n = int((spread + .8) * SR); s = np.zeros(n)
    for j in range(k):
        i = int(spread * SR * r.beta(1.4, 2.2)); c = clink(up * 2 ** (r.integers(-3, 9) / 12), .5, .8, seed * 100 + j) * r.uniform(.25, .8); s[i:i + len(c)] += c[:n - i]
    return s * g / math.sqrt(k)


def pop(p=1.0):
    """the thumb goes up: a small round note"""
    n = int(.35 * SR); u = np.arange(n) / SR; return (np.sin(2 * math.pi * 420 * p * u * (1 + .9 * np.exp(-u * 45))) * np.exp(-u * 17) + .3 * np.sin(2 * math.pi * 840 * p * u) * np.exp(-u * 26)) * np.minimum(u / .002, 1) * .5


def breath(dur, g, up=True):
    n = int(dur * SR); u = np.arange(n) / n; e = np.sin(np.pi * u ** (1.4 if up else .7)) ** 2; return (bp(rng.normal(0, 1, n), 500, 2400) * e * .20 + bp(rng.normal(0, 1, n), 1800, 5200) * e * .05) * g


# three passers-by: a touch, his answer, and he sinks a little lower each time
S(thud(.45, 120, 30), 6, .55, -.3); S(cloth(.4, .7), 1, .8, -.2); S(pop(1.0), 8, .75, .05); S(cloth(.6, .8), 34, .9); S(thud(.3, 85, 18), 50, .6)
S(cloth(.35, .7), 66, .8, .3); S(pop(.94), 77, .72, .05); S(cloth(.6, .8), 96, .9); S(thud(.32, 80, 18), 110, .6)
S(cloth(.35, .6), 118, .8, -.3); S(pop(1.12), 126, .4, -.45); S(pop(.88), 131, .70, .05); S(cloth(.65, .9), 150, .9); S(thud(.36, 76, 16), 164, .65)
ST = lambda c, pn, g_, sn=0.0, lo=1, hi=811, off=0: [S(step(.5, sn), e[1] * 30 + off, g_, pn, .15) for e in c if lo <= e[1] * 30 + off < hi]
for fr, pn in ((38, -.5), (46, -.6), (54, -.75), (62, -.9), (69, .3), (79, .4), (89, .5), (99, .7), (109, .9), (157, -.6), (166, -.8)): S(step(.55), fr, .42, pn, .15)
for k, fr in enumerate(TAKE):                                      # the years: one soft step for everyone, a duller answer each time
    S(step(.45, .35 * (k % 3 == 0)), fr, .30 + .10 * (k / 95), .8 * math.sin(k * 2.4), .2)
for k, (p, d) in enumerate(V.PUMP): S(pop(.86 * 2 ** (-k / 14)), p + d * .36, .62 - .03 * k, .05); S(cloth(.5, .6), p + d * .6, .7)
wn = np.stack([rng.normal(0, 1, N) for _ in range(2)], -1); gust = 1 + .45 * np.sin(2 * math.pi * .21 * t + 1)[:, None] + .25 * np.sin(2 * math.pi * .53 * t)[:, None]
sfx += (bp(wn[::-1], 220, 900) * .055 + bp(wn, 1200, 2600) * .010) * gust * auto((1, .10), (200, .12), (372, .40), (373, .85), (527, .75), (572, .35), (676, .25), (677, .10), (810, .10))
for k in range(26):                                                 # birds in the summer mornings only
    fr = rng.uniform(1, 200) if k < 13 else rng.uniform(680, 806); f0 = rng.uniform(2600, 4300); n = int(rng.uniform(.10, .22) * SR); u = np.arange(n) / SR; m = np.sin(2 * math.pi * (f0 * u + rng.uniform(300, 900) * np.sin(2 * math.pi * rng.uniform(9, 17) * u) / 60)) * np.sin(np.pi * np.arange(n) / n) ** 2; put(sfx, m, fr, .030, rng.uniform(-.9, .9)); put(wet, m, fr, .03, rng.uniform(-.9, .9))
# nobody there: a breath, the smallest answer, the hand drops
S(breath(.7, .8), 380, 1, 0, 0); S(pop(.60), 397, .42, .05, 0); S(cloth(.45, .5), 417, 1, 0, 0); S(thud(.55, 72, 14), 430, .8, 0, 0); S(breath(1.1, .7, False), 432, 1, 0, 0)
for fr, pn in ((449, .9), (456, .75), (463, .6), (470, .45), (477, .4)): S(step(.6, .9), fr, .75, pn, .2)          # steps in the snow
S(cloth(.4, .6), 463, .9, .1); S(thud(.42, 105, 20), 484, .9, .15, .3); S(cloth(.7, .8), 494, 1, .2); S(cloth(.7, 1.0), 510, 1, .35); S(thud(.55, 66, 12), 531, .9, .35)
S(breath(1.2, .8, False), 552, 1, 0, .3); S(cloth(.7, .8), 553, 1); S(shimmer(.75), 562, 1.6, 0, .9); S(clink(.75, 2.2, .5, 40), V.TICK, .42, 0, .9)
for fr, v in ((574, .75), (600, .7), (626, .7), (641, .9), (653, .95), (665, 1.0)): S(heartbeat(v), fr, .75, 0, 0)
for fr, p in ((641, .75), (653, .84), (665, 1.0)): S(shimmer(p), fr, 1.0, .3, .8); S(clink(p, 1.2, .5, int(fr)), fr, .34, .3, .8)
S(thud(.8, 70, 8), 677, .8); S(pop(1.0), 703, .7, .05); S(cloth(.6, .7), 731, .8); S(shimmer(.75), 768, 1.2, .4, .8); S(heartbeat(.8), 770, .7, .2, 0); S(heartbeat(.7), 796, .7, .2, 0); S(cloth(.5, .7), 798, .9, -.2)
for fr, pn in ((683, -.3), (692, -.1), (701, .1), (710, .25), (719, .4), (728, .4), (737, .45), (746, .5), (766, -.9), (774, -.7), (782, -.6), (790, -.5)): S(step(.6), fr, .55, pn, .15)
ir = np.stack([rng.normal(0, 1, int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2) for _ in range(2)], -1); ir = bp(ir, 300, 7000); ir /= np.sqrt((ir ** 2).sum(0)).max()
from scipy.signal import fftconvolve
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in range(2)], -1); hold = auto((1, 1), (372, 1), (373, 0), (452, 0), (470, 1), (810, 1)); sfx += rev * hold


def limit(x, ceil=db(-1.35)):
    for _ in range(3):
        pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:4 * N].reshape(-1, 4).max(1); la = 240; g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); g = minimum_filter1d(g, 2 * la + 1); g = uniform_filter1d(g, la); x = x * g[:, None]
    return x


M = pyln.Meter(SR); LU = lambda x: M.integrated_loudness(x)
def report(x, nm):
    S_ = dict(zip(("1", "2", "3", "4", "5", "6", "7", "flash", "11"), ((1, 64), (65, 116), (117, 168), (169, 372), (373, 452), (453, 545), (546, 640), (641, 676), (677, 810)))); r = {k: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1) for k, (p, q) in S_.items()}
    tp = 20 * math.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max()); g = lambda p, q: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1)
    print(nm, "LUFS", round(LU(x), 1), "TP", round(tp, 2), "per shot", r, "| shots 1-3:", g(1, 168), " last shot:", g(677, 810), " 7-11:", g(546, 810), "| last 0.5 s rms dB", round(20 * math.log10(np.sqrt((x[-SR // 2:] ** 2).mean()) + 1e-9), 1), "| quiet 374-448 rms", round(20 * math.log10(np.sqrt((x[int(at(374) * SR):int(at(448) * SR)] ** 2).mean()) + 1e-9), 1))


for nm, x, tg in (("mix", mus * .8 + sfx, -12.5), ("sfx_only", sfx, -19.0)):
    x = x * db(tg - LU(x)); x = limit(x); report(x, nm); sf.write(f"{OUT}/{nm}.wav", x, SR, subtype="PCM_24")
