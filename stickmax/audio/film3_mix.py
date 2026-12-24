"""Sound of film 3.  Electro Souls (supplied by the channel owner), another part than video 12 + our own effects.
python audio/film3_mix.py  -> out/film3/mix.wav, out/film3/sfx_only.wav   (48 kHz, true peak <= -1 dBTP)
The lamp comes on at the drop (beat 100); the last frame runs straight into frame 1; the bass falls away as the years go by."""
import os, sys, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, ".."))
import film3_missed_calls as V
SR, FPS, NF = 48000, 30, 810; N = NF * SR // FPS; OUT = os.path.join(HERE, "..", "out", "film3"); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(3); t = np.arange(N) / SR; f = t * FPS + 1; BEAT = 60 / 128; F0 = 1318.5
at = lambda fr: (fr - 1) / FPS
bp = lambda x, a, b: sosfilt(butter(2, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)
lp = lambda x, a: sosfilt(butter(2, a / (SR / 2), "low", output="sos"), x, axis=0)
auto = lambda *p: np.interp(f, [q[0] for q in p], [q[1] for q in p])[:, None]


def put(bus, s, fr, g=1.0, pan=0.0):
    i = int(round(at(fr) * SR)); s = np.stack([s * math.cos((pan + 1) * math.pi / 4), s * math.sin((pan + 1) * math.pi / 4)], -1) * 1.41 * g; s = s[:max(0, N - i)]; bus[i:i + len(s)] += s



db = lambda x: 10 ** (x / 20)
# ---------------------------------------------------------------- the song
p = os.path.join(HERE, "loop1.wav"); p = p if os.path.exists(p) else os.path.join(os.path.realpath(os.path.join(HERE, "..", "audio_src")), "..", "audio", "loop1.wav")
src, sr = sf.read(p, always_2d=True); src = resample_poly(src, SR // math.gcd(SR, sr), sr // math.gcd(SR, sr), axis=0)
song = lambda beat, n: src[int(round((.258 + beat * BEAT) * SR)):][:n]
DROP = 100.0; END = DROP + (at(811) - at(V.LAMP)) / BEAT; CUT = 441; IN = 604
mus = np.zeros((N, 2)); a, b = int(at(CUT) * SR), int(at(IN) * SR); j = int(round((132 - END) * BEAT * SR)); x = 960
mus[:a] = song(END, a); q = song(128, a - j); w = np.linspace(0, 1, x)[:, None]; mus[j:j + x] = mus[j:j + x] * (1 - w) + q[:x] * w; mus[j + x:a] = q[x:]      # the quiet part once more, so it never reaches the part video 12 used
mus[a - 96:a] *= np.linspace(1, 0, 96)[:, None]
mus[b:] = song(DROP - (at(V.LAMP) - at(IN)) / BEAT, N - b)
mus *= auto((1, db(-3.5)), (30, db(-6.5)), (60, db(-7.5)), (210, db(-8.0)), (248, db(-6)), (300, db(-2.5)), (380, db(-1.5)), (440, db(-3.0)), (441, 1), (604, 0), (650, db(-7)), (663, db(-3)), (664, db(0)), (741, db(0)), (742, db(-.5)), (810, db(-1.0)))
low = lp(lp(mus, 500), 900); w = auto((1, 0), (603, 0), (604, 1), (658, 1), (668, 0), (810, 0)); mus = mus * (1 - w) + low * 1.3 * w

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


def ring(n_f=13, p=1.0, v=1.0):
    """one burst of a phone: a soft two-note trill over the buzz of the case"""
    n = int(n_f / FPS * SR); u = np.arange(n) / SR; k = (u * 15).astype(int) % 2; f0 = np.where(k == 0, 1046.5, 1318.5) * p; phs = 2 * np.pi * np.cumsum(f0) / SR; e = np.minimum(u / .008, 1) * np.minimum((n / SR - u) / .03, 1); am = .55 + .45 * np.exp(-((u * 15) % 1) * 3)
    return ((np.sin(phs) + .35 * np.sin(2 * phs) + .16 * np.sin(3 * phs)) * am * .16 + lp(np.sign(np.sin(2 * np.pi * 155 * u)), 1400) * .055) * e * v


def refuse():
    """the call is turned down: a falling blip and the phone meeting the palm"""
    n = int(.30 * SR); u = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(620 - 1150 * np.minimum(u, .22)) / SR) * np.exp(-u * 17) * .30 + thud(.9, 130, 30)[:n]


def whoosh(d=.35, v=1.0, lo=300, hi=2600):
    n = int(d * SR); u = np.arange(n) / n; return bp(rng.normal(0, 1, n), lo, hi) * np.sin(np.pi * u) ** 2 * .30 * v


def click(v=1.0):
    n = int(.06 * SR); u = np.arange(n) / SR; return (bp(rng.normal(0, 1, n), 1800, 7000) * np.exp(-u * 260) + .5 * np.sin(2 * np.pi * 420 * u) * np.exp(-u * 130)) * v


def creak(d=.55):
    n = int(d * SR); u = np.arange(n) / n; f_ = 190 + 130 * np.sin(np.pi * u * .9) + 14 * np.sin(2 * np.pi * 9 * u); s = np.sign(np.sin(2 * np.pi * np.cumsum(f_) / SR)) * np.sin(np.pi * u) ** .7; return bp(s, 380, 2400) * .10


S = lambda s, fr, g=1.0, pan=0.0, w=.35: (put(sfx, s, fr, g, pan), put(wet, s, fr, g * w, pan))
def rings(f0, f1, v, pan=.2):
    for fr in range(int(math.ceil(f0 / 20) * 20) - 20, f1, 20):
        a_, b_ = max(fr, f0), min(fr + 13, f1)
        if b_ - a_ > 3: S(ring(b_ - a_, v=v), a_, 1, pan, .5)
for f0, f1, v in ((1, 32, .85), (61, 92, .75), (111, 142, .70), (161, 194, .70), (385, 424, 1.1), (752, 811, .80)): rings(f0, f1, v)
for fr in (34, 94, 145, 197, 426): S(refuse(), fr - 1, 1.0 if fr < 400 else 1.25, .2, .3)
for k in range(3): S(step(.32), 44 + 8 * k, 1, .1 + .15 * k)
S(thud(.45, 150, 28), 69, .7, -.3); S(whoosh(.2, .7), 76, 1, -.3); S(thud(.5, 170, 30), 92, .7, -.2); [S(step(.05 + .16), 97 + 7 * k, .7, -.2) for k in range(2)]                    # papers
for k, fr in enumerate(np.arange(111, 160, 7.03)): S(thud(.30, 95, 24), fr, .8, .3 * (-1) ** k)                                    # a floor full of feet
crowd = sum(bp(rng.normal(0, 1, N), a_, b_) * (1 + .5 * np.sin(2 * np.pi * r_ * t + k)) for k, (a_, b_, r_) in enumerate(((280, 620, 3.1), (700, 1300, 4.3), (1500, 2500, 5.2)))); sfx += np.stack([crowd, np.roll(crowd, 900)], -1) * .030 * auto((110, 0), (111, 1), (158, 1), (161, .35), (210, .25), (380, .05), (400, 0))
S(clink(.9, .4, .5, 4), 153, .30, .3)
for k, fr in enumerate(np.arange(161, 210, 7.4)): S(step(.30), fr, 1, .25 * (-1) ** k); S(clink(1.5 + .25 * (k % 3), .35, .9, k), fr + 1.5, .10, .4 * (-1) ** k)                  # gold that jingles as it walks
# the years: every call a little higher and closer together
P_ = np.interp(np.arange(211, 381), [211, 250, 300, 340, 380], [0, 1.5, 4.5, 8.0, 12.0])
for k in range(12):
    fr = float(np.interp(k + .02, P_, np.arange(211, 381))); d = float(np.interp(k + .36, P_, np.arange(211, 381))) - fr; S(ring(max(d, 4), 2 ** (k / 24), .55 + .02 * k), fr, 1, .2, .5); S(refuse(), fr + d, .55, .2, .25)
for k in range(13): S(whoosh(.34, .55), 212 + k * 12.8, 1, .6 * (-1) ** k, .4)
wn = np.stack([rng.normal(0, 1, N) for _ in range(2)], -1); gust = 1 + .45 * np.sin(2 * math.pi * .21 * t + 1)[:, None] + .25 * np.sin(2 * math.pi * .53 * t)[:, None]
rain = (bp(wn, 900, 9000) * .05 + lp(wn, 300) * .04) * auto((1, .10), (244, .10), (262, .9), (282, .9), (300, 0), (810, 0)); wind = (bp(wn[::-1], 220, 900) * .055 + bp(wn, 1200, 2600) * .010) * gust * auto((1, 0), (290, .15), (380, .4), (440, .5), (441, .8), (500, .75), (536, .85), (576, .7), (591, .25), (664, .14), (741, .1), (745, .04), (810, .04))
sfx += rain + wind
S(click(.35), V.OFF, 1, .1, .5)                                                                                        # behind his back a lamp goes off
S(thud(.25, 180, 40), 473, .6); S(heartbeat(.55), 484, 1, 0, 0); S(heartbeat(.75), 506, 1, 0, 0); S(heartbeat(.9), 526, 1, 0, 0); [S(step(.30, .9), fr, 1, 0) for fr in (511, 517)]
for k, fr in enumerate((536, 541.5, 547, 552.5, 558)): S(step(.62, .8), fr, 1, .3 - .15 * k)
S(click(.8), 563, 1, -.2); S(creak(), 566, 1, -.25, .6); S(thud(.35, 80, 18), 583, .8, -.3)
for k, fr in enumerate((576, 584, 593, 601, 609)): S(step(.38), fr, 1, -.3 + .06 * k, .3)
S(whoosh(.45, .35, 200, 1400), 641, 1, -.15); S(thud(.40, 85, 14), 650, .8, -.15)                                      # the sofa takes him
S(click(1.1), V.LAMP, 1, .3, .4); S(shimmer(.75), V.LAMP, 1.5, .1, .8)
for fr, v in ((666, .8), (688, .65), (712, .45), (742, .35)): S(heartbeat(v), fr, 1, 0, 0)
for k, fr in enumerate((706, 718, 730)): S(whoosh(.28, .8), fr - 3, 1, .4 * (-1) ** k, .4); S(ring(7, 1, .30), fr + 1, 1, .1, .9)
ir = np.stack([rng.normal(0, 1, int(1.6 * SR)) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4.2) for _ in range(2)], -1); ir = bp(ir, 300, 7000); ir /= np.sqrt((ir ** 2).sum(0)).max()
from scipy.signal import fftconvolve
rev = np.stack([fftconvolve(wet[:, c], ir[:, c])[:N] for c in range(2)], -1); sfx += rev * auto((1, 1), (440.9, 1), (441, 0), (450, 0), (451, 1), (810, 1))


def limit(x, ceil=db(-1.35)):
    for _ in range(3):
        pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[:4 * N].reshape(-1, 4).max(1); la = 240; g = np.minimum(1, ceil / np.maximum(pk, 1e-9)); g = minimum_filter1d(g, 2 * la + 1); g = uniform_filter1d(g, la); x = x * g[:, None]
    return x


M = pyln.Meter(SR); LU = lambda x: M.integrated_loudness(x)
def report(x, nm):
    S_ = {"1": (1, 60), "2-4": (61, 210), "5": (211, 380), "6": (381, 440), "7": (441, 535), "8": (536, 590), "9": (591, 705), "10-12": (706, 741), "13": (742, 810)}; cutt = lambda p, q: x[int(at(p) * SR):int(at(q + 1) * SR)]
    print(nm, "LUFS", round(LU(x), 1), "TP", round(20 * math.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max()), 2), {k: round(LU(cutt(*v)), 1) for k, v in S_.items()}, "| first three:", round(LU(cutt(1, 380)), 1), "last three:", round(LU(cutt(V.LAMP, 810)), 1), "| last 0.5 s rms", round(20 * math.log10(np.sqrt((x[-SR // 2:] ** 2).mean()) + 1e-9), 1))


for nm, x, tg in (("mix", mus * .8 + sfx, -12.5), ("sfx_only", sfx, -19.0)):
    for _ in range(3): x = limit(x * db(tg - LU(x)))
    report(x, nm); sf.write(f"{OUT}/{nm}.wav", x, SR, subtype="PCM_24")
