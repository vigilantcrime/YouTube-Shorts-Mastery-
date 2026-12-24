"""Sound of film 5.  Electro Souls (supplied by the channel owner) + our own effects.
python audio/film5_mix.py -> out/film5/mix.wav, out/film5/sfx_only.wav   (48 kHz, true peak <= -1 dBTP)
The song is cut so that frame 810 runs straight into frame 1.  It dies at 511 and comes back, muffled and warm, when the rain stops on his hand."""
import os, sys, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly, fftconvolve
from scipy.ndimage import minimum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
from film5_watched import TAKE, HELPED
SR, FPS, NF = 48000, 30, 810; N = NF * SR // FPS; OUT = os.path.join(HERE, "..", "out", "film5"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(5); t = np.arange(N) / SR; f = t * FPS + 1; BEAT = 60 / 128
at = lambda fr: (fr - 1) / FPS
bp = lambda x, a, b: sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)
lp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "low", output="sos"), x, axis=0)
hp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "high", output="sos"), x, axis=0)
auto = lambda *p: np.interp(f, [q[0] for q in p], [q[1] for q in p])[:, None]
db = lambda x: 10 ** (x / 20)


def put(bus, s, fr, g=1.0, pan=0.0):
    i = int(round(at(fr) * SR)); s = np.stack([s * math.cos((pan + 1) * math.pi / 4), s * math.sin((pan + 1) * math.pi / 4)], -1) * 1.41 * g; j = max(0, -i); i = max(i, 0); s = s[j:][:max(0, N - i)]; bus[i:i + len(s)] += s


# ---------------------------------------------------------------- the song: beats 4-51 of its first run (video 12 used 140 and later)
info = sf.info(os.path.join(HERE, "..", "audio_src", "song.wav")); s0 = int(10.45 * info.samplerate); src, sr = sf.read(os.path.join(HERE, "..", "audio_src", "song.wav"), start=s0, frames=int(112 * info.samplerate), always_2d=True)
gcd = math.gcd(SR, sr); src = resample_poly(src, SR // gcd, sr // gcd, axis=0); src = src if src.shape[1] == 2 else np.repeat(src[:, :1], 2, 1)
song = lambda beat, n: src[int(round((.258 + beat * BEAT) * SR)):][:n]
DROP = 4.0; END = DROP + (at(811) - at(HELPED)) / BEAT; mus = np.zeros((N, 2)); a, b, c = int(at(511) * SR), int(at(606) * SR), int(at(HELPED) * SR)
mus[:a] = song(END, a); mus[a - 96:a] *= np.linspace(1, 0, 96)[:, None]
pre = song(196 + 8 - (at(HELPED) - at(606)) / BEAT, c - b).copy(); pre = lp(pre, 1500); pre[:9600] *= np.linspace(0, 1, 9600)[:, None]; pre[-480:] *= np.linspace(1, 0, 480)[:, None]; mus[b:c] = pre * db(9)
mus[c:] = song(DROP, N - c); mus[c:c + 48] *= np.linspace(0, 1, 48)[:, None]
mus *= auto((1, db(-4.5)), (40, db(-6)), (210, db(-6)), (300, db(-4.5)), (420, db(-2.5)), (510, db(-4)), (511, 1), (606, db(-3)), (HELPED - 1, db(0)), (HELPED, db(-.6)), (706, db(-1)), (742, db(-1.4)), (810, db(-2.4)))

# ---------------------------------------------------------------- our own sounds
sfx, wet = np.zeros((N, 2)), np.zeros((N, 2)); u_ = lambda d: np.arange(int(d * SR)) / SR; nz = lambda n: rng.normal(0, 1, n)


def thud(v=1.0, fc=70, d=16):
    u = u_(.45); return (np.sin(2 * math.pi * fc * u * (1 - .4 * u)) * np.exp(-d * u) + lp(nz(len(u)), 900) * np.exp(-u * 45) * .8) * v


def step(v=1.0):
    u = u_(.22); return (lp(nz(len(u)), 420) * np.exp(-u * 40) + bp(nz(len(u)), 1800, 7500) * np.exp(-u * 26) * .32) * v


def splash(v=1.0, d=9):
    u = u_(.6); return bp(nz(len(u)), 700, 6500) * np.exp(-u * d) * np.minimum(u / .004, 1) * v


def swish(d=.30, a=500, b=3500, v=1.0):
    u = u_(d); return bp(nz(len(u)), a, b) * np.sin(np.pi * u / d) ** 2 * v


def flap(v=1.0):
    u = u_(.16); return bp(nz(len(u)), 900, 7000) * np.exp(-u * 30) * (1 + .8 * np.sin(2 * math.pi * 62 * u)) * v


def shutter(v=1.0, p=1.0):
    u = u_(.12); q = lambda d, k: np.where(u > d, np.exp(-(u - d) * k), 0); return (bp(nz(len(u)), 2200 * p, 9000) * (q(0, 260) + .7 * q(.045, 200)) + np.sin(2 * math.pi * 1500 * p * u) * q(0, 300) * .3) * v


def drip(p=1.0, v=1.0):
    u = u_(.12); return np.sin(2 * math.pi * (900 * p * u + 2600 * p * u ** 2)) * np.exp(-u * 45) * v


def heartbeat(v=1.0):
    u = u_(.7); q = lambda d: np.where(u > d, np.sin(2 * math.pi * 54 * (u - d)) * np.exp(-(u - d) * 15), 0); return lp(q(0) + .7 * q(.2), 190) * v


S = lambda s, fr, g=1.0, pan=0.0, w=.3: (put(sfx, s, fr, g, pan), put(wet, s, fr, g * w, pan))
for fr, pn in ((1, 0), (16, .1), (32, .3)): S(step(.30), fr, 1, pn)
S(swish(.28, 300, 2400), 3, .55, -.3); S(flap(.7), 9, .8, -.4); S(thud(.18, 180, 30), 9, 1, -.3)                      # the umbrella changes hands
S(swish(.22, 900, 6000), 37, .9, .2); S(thud(1.0, 62, 13), 48, 1.15, .2, .5); S(splash(.75), 48, 1, .2, .5); S(thud(.4, 95, 22), 52, 1, .1)
for k in range(9): S(flap(.35 + .25 * rng.uniform()), 41 + k * 2.6, .7, rng.uniform(-.5, .7))
for fr in (76, 87, 101, 110): S(step(.26), fr, 1, .5 - (fr - 76) / 36)                                                  # one steps over
S(swish(.30, 400, 2200), 92, .40, 0)
for fr in (120, 128): S(step(.28), fr, 1, -.5)
S(swish(.22, 700, 3500), 133, .45, -.3); [S(swish(.12, 900, 4000), q, .25, -.2) for q in (140, 148, 156)]
S(swish(.25, 500, 2600), 176, .35, .4); S(shutter(1.0), 183, .75, .4, .5)
for k, fr in enumerate(TAKE):
    v = (fr - 211) / 205; S(shutter(1.0, .85 + .5 * rng.uniform()), fr, .16 + .20 * v, .75 * math.sin(k * 2.4), .35)       # ninety-five phones
    if k % 2 == 0: S(step(.12), fr - 1.5, 1, .7 * math.sin(k * 1.7))
S(shutter(1.0), 443, .85, .3, .5)
for q in (460, 467, 474, 481): S(swish(.12, 300, 1300), q, .22, .3)
for fr in (490, 497, 504, 510): S(step(.24), fr, 1, .4 + (fr - 490) / 40)
S(thud(.5, 80, 18), 559, .9, .2, .7); S(splash(.35, 14), 559, .8, .2, .6)                                               # his hand
S(swish(.5, 250, 1500), 594, .35, .4); S(step(.16), 588, 1, .6); S(step(.16), 598, 1, .4)
r2 = np.random.default_rng(3)
for k in range(34): fr = 592 + 218 * r2.uniform(); (S(drip(r2.uniform(.7, 1.4), .10), fr, .8 if fr < 706 or fr > 742 else 0, r2.uniform(-.6, .6)))   # rain on cloth, not on him
S(thud(.35, 130, 26), 652, .9, .1, .5); S(swish(.6, 250, 1800), 664, .5, 0); S(step(.3), 668, 1, 0); S(step(.3), 681, 1, 0)
for fr, v in ((655, .75), (664, .9), (692, .6), (720, .45), (748, .4)): S(heartbeat(v), fr, 1, 0, 0)
for fr in (706, 718, 730): S(swish(.24, 500, 2600), fr - 2, .35, 0)
S(flap(.5), 784, .6, -.3); S(step(.28), 803, 1, 0)
wn = np.stack([nz(N) for _ in range(2)], -1); wn2 = np.stack([nz(N) for _ in range(2)], -1)
patter = np.zeros((N, 2)); idx = rng.integers(0, N, 5200); pl = rng.integers(0, 2, 5200); patter[idx, pl] = rng.uniform(.2, 1, 5200) ** 2; patter = bp(patter, 1500, 7000) * 3.0
rain = (bp(wn, 900, 9000) * .045 + lp(wn2, 300) * .035 + patter * .45) * auto((1, .60), (420, .60), (510, .8), (511, 1.45), (590, 1.45), (606, .55), (663, .45), (700, .30), (810, .55)); clothr = lp(patter, 1500) * 1.4 * auto((1, 0), (592, 0), (606, .8), (705, .5), (742, .3), (810, 0)); sfx += rain + clothr
ir = np.stack([nz(int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2) for _ in range(2)], -1); ir = bp(ir, 300, 7000); ir /= np.sqrt((ir ** 2).sum(0)).max()
sfx += np.stack([fftconvolve(wet[:, q], ir[:, q])[:N] for q in range(2)], -1) * auto((1, 1), (510, 1), (511, 0), (550, 0), (551, 1), (810, 1))


def limit(x, ceil=db(-1.35)):
    for _ in range(3):
        pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:4 * N].reshape(-1, 4).max(1); la = 240; g = minimum_filter1d(np.minimum(1, ceil / np.maximum(pk, 1e-9)), 2 * la + 1); x = x * uniform_filter1d(g, la)[:, None]
    return x


M = pyln.Meter(SR); LU = lambda x: M.integrated_loudness(x)
SH = dict(zip(("1", "2a", "2b", "2c", "3", "4", "5", "6", "7", "8"), ((1, 72), (73, 118), (119, 164), (165, 210), (211, 420), (421, 510), (511, 585), (586, 705), (706, 741), (742, 810))))


def report(x, nm):
    g = lambda p, q: round(LU(x[int(at(p) * SR):int(at(q + 1) * SR)]), 1); print(nm, "LUFS", round(LU(x), 1), "TP", round(20 * math.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max()), 2), "per shot", {k: g(*v) for k, v in SH.items()}, "| first three:", g(1, 210), "| last three:", g(606, 810), "| last 0.5 s rms dB", round(20 * math.log10(np.sqrt((x[-SR // 2:] ** 2).mean()) + 1e-9), 1))


for nm, x, tg in (("mix", mus * .8 + sfx, -12.5), ("sfx_only", sfx, -19.0)):
    x = limit(x * db(tg - LU(x))); x = limit(x * db(min(3, tg - LU(x)))) ; report(x, nm); sf.write(f"{OUT}/{nm}.wav", x, SR, subtype="PCM_24")
