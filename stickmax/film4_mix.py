"""Sound of film 4.  Electro Souls (supplied by the channel owner) + our own effects.
python film4_mix.py  -> out/film4/mix.wav, out/film4/sfx_only.wav   (48 kHz, true peak <= -1 dBTP)
The song is cut so that frame 810 runs straight into frame 1: the last shot is the drop, the opening is what follows it."""
import os, sys, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from film4_year import TAKE
SR, FPS, NF = 48000, 30, 810; N = NF * SR // FPS; OUT = os.path.join(HERE, "out", "film4"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(4); t = np.arange(N) / SR; f = t * FPS + 1; BEAT = 60 / 128; F0 = 1600
at = lambda fr: (fr - 1) / FPS
bp = lambda x, a, b: sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)
lp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "low", output="sos"), x, axis=0)
auto = lambda *p: np.interp(f, [q[0] for q in p], [q[1] for q in p])[:, None]


def put(bus, s, fr, g=1.0, pan=0.0):
    i = int(round(at(fr) * SR)); s = np.stack([s * math.cos((pan + 1) * math.pi / 4), s * math.sin((pan + 1) * math.pi / 4)], -1) * 1.41 * g; s = s[:max(0, N - i)]; bus[i:i + len(s)] += s


# ---------------------------------------------------------------- the song (beats 0-40 and 230-250 of the owner's own track)
P0 = 10.45 + .258; info = sf.info(os.path.join(HERE, "audio_src", "song.wav")); src, sr = sf.read(os.path.join(HERE, "audio_src", "song.wav"), frames=int(info.samplerate * 140), always_2d=True)
src = resample_poly(src, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr), axis=0); song = lambda beat, n: src[int(round((P0 + beat * BEAT) * SR)):][:n]; db = lambda x: 10 ** (x / 20)
DROP = 238.0; END = DROP + (at(811) - at(659)) / BEAT; mus = np.zeros((N, 2)); a, b, c0 = (int(round(at(q) * SR)) for q in (377, 568, 659))
mus[:a] = song(END, a); mus[a - 96:a] *= np.linspace(1, 0, 96)[:, None]        # cuts dead at 377
mus[b:] = song(DROP - (at(659) - at(568)) / BEAT, N - b); mus[b:b + 24000] *= (np.linspace(0, 1, 24000) ** 1.5)[:, None]
mus *= auto((1, db(-1.5)), (30, db(-5.5)), (156, db(-5.5)), (250, db(-3.5)), (376, db(-1.5)), (568, db(4.5)), (650, db(4.5)), (659, db(0)), (810, db(0)))
low = lp(mus, 750); w = auto((1, 0), (567, 0), (568, .55), (620, .2), (658, 0), (810, 0)); mus = mus * (1 - w) + low * 1.4 * w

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


# three trades: sand runs, coins land, each answer bigger than the last
S(hiss(4, 36, .9), 4, 1, .0); S(clink(1.0, seed=1), 34, .62, -.1)
S(hiss(66, 88, 1.0), 66, 1, .0); S(rattle(3, .06, .5, 3), 69, .6, .2); S(clink(1.125, seed=2), 86, .55, -.1); S(rattle(6, .10, .9, 4), 86, .75, -.1)
S(hiss(112, 138, 1.1), 112, 1, .0); S(rattle(10, .4, .8, 5), 111, .7, .2); S(clink(1.26, seed=3), 136, .5, -.1); S(rattle(22, .32, 1.4, 6), 134, .8, -.1)
S(hiss(158, 369, 1.0), 158, 1, .0)
for k, fr in enumerate(TAKE):
    u = (fr - 162) / 204; S(clink(1.0 * 2 ** ((u * 12 + (k % 4) * 1.0) / 12), .55, .8, k), fr, .20 + .18 * u, .5 * math.sin(k * 2.4), .25)
for fr, g_, pn, sn in ((217, .30, -.4, .1), (224, .3, -.45, .1), (234, .26, -.6, .1), (248, .2, -.7, .1), (258, .28, -.2, .3), (266, .28, -.25, .3), (276, .24, -.4, .3), (287, .2, -.5, .3), (297, .15, -.6, .3), (309, .5, -.3, .5), (317, .5, -.3, .5), (327, .45, -.45, .6), (338, .4, -.55, .7), (347, .32, -.65, .7), (393, .4, -.2, .8), (403, .4, -.2, .8), (714, .7, -.45, 0), (732, .75, -.35, 0), (748, .8, -.25, 0), (763, .7, -.2, 0)):
    S(step(.6, sn), fr, g_, pn, .15)
wn = np.stack([rng.normal(0, 1, N) for _ in range(2)], -1); gust = 1 + .45 * np.sin(2 * math.pi * .21 * t + 1)[:, None] + .25 * np.sin(2 * math.pi * .53 * t)[:, None]
wind = (bp(wn[::-1], 220, 900) * .055 + bp(wn, 1200, 2600) * .010) * gust * auto((1, .10), (200, .12), (376, .35), (377, .95), (600, .75), (659, .12), (810, .10))
crowd = np.zeros((N, 2))
for _ in range(9):
    v = rng.uniform(170, 620); x = bp(np.stack([rng.normal(0, 1, N)] * 2, -1), v, v * 1.35); m = np.clip(np.interp(t, np.arange(0, 28, .19), rng.uniform(-.4, 1, len(np.arange(0, 28, .19)))), 0, 1); crowd += x * m[:, None] * [rng.uniform(.3, 1), rng.uniform(.3, 1)] * .028
crowd *= auto((1, .8), (157, .8), (330, 0), (659, 0), (690, .8), (810, .8)); sfx += wind + crowd        # the market murmurs, then nobody is there
# the low point: the whole heap for one year
S(thud(.7, 62, 9), 377, .8); S(cloth(.7, .5), 398, 1, -.2)
n = int(26 / FPS * SR); r_ = bp(rng.normal(0, 1, n), 700, 5200) * env(n, .10, .15) * (.7 + .3 * np.sin(np.arange(n) / SR * 90)) * .16; S(r_, 452, .8); S(rattle(46, .85, 2.0, 9, .9), 452, .85); S(thud(.4, 110, 20), 478, .8)
S(tap(1.0), 502, .55, 0, .8); S(tap(1.0), 511, .55, 0, .8)
S(cloth(.75, 1.0), 542, 1.2, .1, .5); S(thud(.35, 80, 14), 560, .8, .1)
S(shimmer(.75), 566, 2.2, 0, .9); S(clink(.75, 2.0, .7, 40), 568, .42, 0, .9)
for fr, v in ((588, .6), (606, .7), (623, .85), (635, .9), (647, .95)):
    S(heartbeat(v), fr, .7, 0, 0)
for fr, p in ((623, .75), (635, .84), (647, 1.0)):
    S(shimmer(p), fr, 1.0, 0, .8); S(clink(p, 1.2, .7, int(fr)), fr, .36, 0, .8)
S(thud(.8, 70, 8), 659, .9); S(cloth(.5, .6), 742, .9, .2)
ir = np.stack([rng.normal(0, 1, int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2) for _ in range(2)], -1); ir = bp(ir, 300, 7000); ir /= np.sqrt((ir ** 2).sum(0)).max()
from scipy.signal import fftconvolve
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in range(2)], -1); hold = auto((1, 1), (376, 1), (377, 0), (440, 0), (441, 1), (810, 1)); sfx += rev * hold


def limit(x, ceil=db(-1.35)):
    for _ in range(3):
        pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:4 * N].reshape(-1, 4).max(1); la = 240; g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); g = minimum_filter1d(g, 2 * la + 1); g = uniform_filter1d(g, la); x = x * g[:, None]
    return x


M = pyln.Meter(SR); LU = lambda x: M.integrated_loudness(x)
def report(x, nm):
    S_ = dict(zip(("1", "2", "3", "4", "5", "6", "7", "flash", "11"), ((1, 64), (65, 110), (111, 156), (157, 376), (377, 436), (437, 530), (531, 622), (623, 658), (659, 810)))); r = {k: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1) for k, (p, q) in S_.items()}
    tp = 20 * math.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max()); g = lambda p, q: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1)
    print(nm, "LUFS", round(LU(x), 1), "TP", round(tp, 2), "per shot", r, "| shots 1-3:", g(1, 156), " last shot:", g(659, 810), " 9-11:", g(635, 810), "| last 0.5 s rms dB", round(20 * math.log10(np.sqrt((x[-SR // 2:] ** 2).mean()) + 1e-9), 1), "| silence 410-436 rms", round(20 * math.log10(np.sqrt((x[int(at(410) * SR):int(at(436.9) * SR)] ** 2).mean()) + 1e-9), 1))


for nm, x, tg in (("mix", mus * .8 + sfx, -12.5), ("sfx_only", sfx, -19.0)):
    x = x * db(tg - LU(x)); x = limit(x); report(x, nm); sf.write(f"{OUT}/{nm}.wav", x, SR, subtype="PCM_24")
