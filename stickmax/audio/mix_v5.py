"""V5 'He saved her seat for 50 years' - Electro Souls (loop time 96.0) cut on the
beat grid + sound design from the episode's events, mastered for Shorts.

usage: python audio/mix_v5.py out/v5        (reads shots.json + post.json)
writes  <dir>/mix.wav  (48 kHz, -11 LUFS integrated, -1.0 dBTP ceiling)
        --sfx also writes <dir>/sfx_only.wav (design stem without the song)

The song has a silent gap at 3.3-5.2 s and another at 13.9-15.5 s: both are filled
with rain / room tone, scarf foley and a card whoosh so they read as tension.
"""
import sys, os, json, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
D = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, "..", "out", "v5")
meta = json.load(open(os.path.join(D, "shots.json")))
pj = os.path.join(D, "post.json")
post = json.load(open(pj if os.path.exists(pj) else os.path.join(HERE, "..", "episodes", "v5", "post.json")))
SR = 48000
DUR = meta["dur"]
N = int(round(DUR * SR))
rng = np.random.default_rng(55)
LOOP0 = 10.45                     # loop 1 start in the source file (s)
mm = meta["music"]


def lp(x, fc, o=2): return sosfilt(butter(o, fc / (SR / 2), "low", output="sos"), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc / (SR / 2), "high", output="sos"), x, axis=0)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)


def place(bus, sig, t, g=1.0, pan=0.0):
    i = int(round(t * SR))
    if sig.ndim == 1:
        l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
        sig = np.stack([sig * l, sig * r], -1) * 1.414
    j0 = max(0, -i); i = max(0, i)
    seg = sig[j0:j0 + max(0, N - i)] * g
    bus[i:i + len(seg)] += seg


# ------------------------------------------------------------------ music
src, ssr = sf.read(os.path.join(HERE, "..", "audio_src", "song.wav"), always_2d=True)
a = int(round((LOOP0 + mm["offset"]) * ssr)); b = a + int(math.ceil(DUR * ssr)) + ssr
mus = resample_poly(src[a:b], 160, 147, axis=0)[:N].astype(np.float64)     # 44.1k -> 48k
fade = np.ones(N)
fi = int(0.006 * SR); fade[:fi] = np.linspace(0, 1, fi)                  # de-click only: hook starts hot
fo = int(0.30 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 1.5
mus *= fade[:, None]

# ------------------------------------------------------------------ ambience per light state
t = np.arange(N) / SR
wet = np.zeros(N)
for s, st in zip(meta["shots"], meta["states"]):
    if not st["sun"]:
        wet[(t >= s["t0"]) & (t < s["t1"])] = 1.0
c_ = np.cumsum(np.r_[0.0, wet]); k = int(0.045 * SR)                       # 90 ms cross-fade at the cuts
i_ = np.arange(N); lo_, hi_ = np.maximum(i_ - k, 0), np.minimum(i_ + k, N)
wet = (c_[hi_] - c_[lo_]) / (hi_ - lo_)
sfx = np.zeros((N, 2))
rain = np.stack([bp(rng.normal(0, 1, N), 900, 9000) for _ in range(2)], -1) * 0.05
drops = (rng.random((N, 2)) < 0.0009) * rng.normal(0, 1, (N, 2))
rain += hp(lp(drops, 6000), 1500) * 0.5
rain += lp(rng.normal(0, 1, (N, 2)), 300) * 0.05
gap = np.ones(N)                                                          # rain swells inside the music's gaps
for g0, g1 in mm["silence"]:
    gap += 0.9 * np.clip((t - g0 + 0.2) / 0.5, 0, 1) * np.clip((g1 + 0.1 - t) / 0.3, 0, 1)
sfx += rain * (wet * gap)[:, None]
sfx += lp(rng.normal(0, 1, (N, 2)), 700) * 0.022 * (1 - wet)[:, None]     # morning air


def chirp(f0, f1, dur):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = f0 + (f1 - f0) * (tt / dur) + 220 * np.sin(2 * math.pi * 38 * tt)
    return np.sin(2 * math.pi * np.cumsum(f) / SR) * np.sin(math.pi * tt / dur) ** 1.5


def birds(t0, t1, dens=1.5):
    tb = t0 + 0.25
    while tb < t1 - 0.5:
        f = rng.uniform(3000, 5200); pan = rng.uniform(-0.8, 0.8); g = rng.uniform(0.012, 0.028)
        for j in range(rng.integers(2, 5)):
            place(sfx, chirp(f, f * rng.uniform(0.8, 1.25), rng.uniform(0.05, 0.10)), tb + j * rng.uniform(0.09, 0.14), g, pan)
        tb += rng.exponential(1 / dens) + 0.35


run0 = None                                                               # birds over whole sunrise runs
for s, st in list(zip(meta["shots"], meta["states"])) + [(dict(t0=DUR), dict(sun=False))]:
    if st["sun"] and run0 is None:
        run0 = s["t0"]
    elif not st["sun"] and run0 is not None:
        birds(run0, s["t0"]); run0 = None


# ------------------------------------------------------------------ foley
def thunder(v=1.0, dur=3.5):
    n = int(dur * SR); tt = np.arange(n) / SR
    br = np.cumsum(rng.normal(0, 1, n)); br -= lp(br, 5); br /= np.abs(br).max() + 1e-9
    env = np.exp(-tt * 1.0) * (0.5 + 2 * lp(np.abs(rng.normal(0, 1, n)), 6))
    crack = hp(rng.normal(0, 1, n), 1500) * np.exp(-tt * 9) * 0.25
    return np.tanh((lp(br, 380) * 3 * env + crack) * 1.2) * v * np.clip((dur - tt) / 0.8, 0, 1)


def step(v=1.0, wet_amt=1.0):
    n = int(0.3 * SR); tt = np.arange(n) / SR
    thud = lp(rng.normal(0, 1, n), 420) * np.exp(-tt * 38) * 1.3
    splash = bp(rng.normal(0, 1, n), 2000, 9000) * np.exp(-tt * 20) * 0.4 * wet_amt
    scuff = bp(rng.normal(0, 1, n), 600, 3000) * np.exp(-tt * 45) * 0.25
    return (thud + splash + scuff) * v


def cane(v=1.0):
    """rubber tip + hollow wood knock"""
    n = int(0.22 * SR); tt = np.arange(n) / SR
    knock = np.sin(2 * math.pi * 410 * tt) * np.exp(-tt * 55) + 0.6 * np.sin(2 * math.pi * 965 * tt) * np.exp(-tt * 80)
    return (knock * 0.8 + lp(rng.normal(0, 1, n), 900) * np.exp(-tt * 70) * 1.2) * v


def cloth(v=1.0, dur=0.55):
    """hand smoothing wool: a soft band-noise stroke"""
    n = int(dur * SR); tt = np.arange(n) / SR
    e = np.sin(math.pi * np.clip(tt / dur, 0, 1)) ** 1.4 * (0.7 + 0.3 * np.sin(2 * math.pi * 7 * tt))
    return (bp(rng.normal(0, 1, n), 700, 4200) * 0.9 + bp(rng.normal(0, 1, n), 4200, 9000) * 0.25) * e * v


def whoosh(v=1.0, dur=0.75, peak=0.45):
    n = int(dur * SR); tt = np.arange(n) / SR
    e = np.where(tt < peak, (tt / peak) ** 2.2, np.exp(-(tt - peak) * 11))
    x = rng.normal(0, 1, (n, 2)); y = np.zeros((n, 2))
    for lo, hi, c in ((180, 700, 0.25), (500, 1800, 0.5), (1500, 5000, 0.8)):
        y += bp(x, lo, hi) * np.exp(-((tt / peak - c) ** 2) * 5)[:, None]
    return y * e[:, None] * v


for ch, kind, tt_, sd in meta["events"]:
    w = float(wet[min(N - 1, int(tt_ * SR))]); pan = -0.15 if sd == "L" else 0.15
    if kind == "step":
        s_ = step({"he": 0.16, "she": 0.10}.get(ch, 0.12), 0.15 + 0.85 * w)
        if ch == "she":
            s_ = hp(s_, 140) * 1.2                                        # small light shoes
        place(sfx, s_, tt_, pan=pan)
    elif kind == "cane":
        place(sfx, cane(0.20), tt_, pan=0.2)
    elif kind == "cloth":
        place(sfx, cloth(0.075), tt_ - 0.15, pan=-0.1)
# the first gap: wool brushing under the rain while YEAR 1 arrives
for tg, v in ((3.75, 0.06), (4.55, 0.05)):
    place(sfx, cloth(v, 0.7), tg, pan=-0.2)
for c in post.get("cards", []):
    place(sfx, whoosh(0.20), c["t0"] - 0.42)
    n = int(1.1 * SR); tt = np.arange(n) / SR                             # soft low 'page turn' on the card
    place(sfx, np.sin(2 * math.pi * (48 + 22 * np.exp(-tt * 9)) * tt) * np.exp(-tt * 5) * 0.20, c["t0"])
for lt in post.get("lightning", []):
    place(sfx, thunder(0.42), lt + 0.10, pan=rng.uniform(-0.4, 0.4))


def heartbeat(v=1.0):
    n = int(0.75 * SR); tt = np.arange(n) / SR

    def lub(d):
        u = tt - d
        return np.where(u > 0, np.sin(2 * math.pi * 52 * u) * np.exp(-u * 16), 0)
    return lp(lub(0) + 0.7 * lub(0.2), 180) * v


# a lone, slowing heartbeat in the second gap (YEAR 49: he bows his head)
place(sfx, heartbeat(0.75), 14.15)
place(sfx, heartbeat(0.60), 15.02)
# the flare: his heart answers on the twist words
BEAT = 60.0 / mm["bpm"]
n = int(1.8 * SR); tt = np.arange(n) / SR
place(sfx, np.sin(2 * math.pi * (36 + 40 * np.exp(-tt * 7)) * tt) * np.exp(-tt * 2.6) * 0.45, mm["flare"])
for j, tw in enumerate(mm["twist"]):
    place(sfx, heartbeat(1.05 - 0.1 * j), tw)
for j in range(4):
    place(sfx, heartbeat(0.55), mm["twist"][-1] + (j + 1) * 2 * BEAT)
# warm glass shimmer as the glow blooms
n = int(2.4 * SR); tt = np.arange(n) / SR
sh = sum(np.sin(2 * math.pi * f * tt + p) * g for f, p, g in ((1174.7, 0, .5), (1760, 1, .35), (2349.3, 2, .25), (3520, .5, .12)))
place(sfx, sh * np.clip(tt / 0.05, 0, 1) * np.exp(-tt * 1.9) * 0.035, mm["flare"], pan=0.1)


# ------------------------------------------------------------------ mix + master
def master(x, target=-11.0, ceil_db=-1.0):
    meter = pyln.Meter(SR)
    lo = meter.integrated_loudness(x)
    want, ceil = target, 10 ** ((ceil_db - 0.15) / 20)
    la, al = int(0.005 * SR), math.exp(-1 / (0.08 * SR))
    for _ in range(3):                                                    # iterate: the limiter eats some loudness
        y = x * 10 ** ((want - lo) / 20)
        pk = np.abs(resample_poly(y, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1)[:len(y)]
        g = 1 / maximum_filter1d(np.maximum(pk / ceil, 1.0), size=2 * la + 1)
        gs = np.empty_like(g); s = 1.0
        for i in range(len(g)):
            s = g[i] if g[i] < s else al * s + (1 - al) * g[i]
            gs[i] = s
        y = y * gs[:, None]
        got = meter.integrated_loudness(y)
        if abs(got - target) < 0.15:
            break
        want += target - got
    return y, lo, got


y, lo_in, lo_out = master(mus * 0.92 + sfx)
sf.write(os.path.join(D, "mix.wav"), y.astype(np.float32), SR, subtype="PCM_24")
if "--sfx" in sys.argv:                                                    # optional stem, not used for the upload
    z, _, _ = master(sfx, target=-16.0)
    sf.write(os.path.join(D, "sfx_only.wav"), z.astype(np.float32), SR, subtype="PCM_24")
tp = 20 * np.log10(np.abs(resample_poly(y, 4, 1, axis=0)).max())
print(f"music offset {mm['offset']:.3f}s | mix {lo_in:.1f} -> {lo_out:.1f} LUFS, true peak {tp:.2f} dBTP")
r = lambda a_, b_: 20 * np.log10(np.sqrt((y[int(a_ * SR):int(b_ * SR)] ** 2).mean()) + 1e-9)
print("rms dB: hook %.1f | gap1 3.3-5.2 %.1f (deep 4.9-5.18 %.1f) | sweeps %.1f | gap2 %.1f | groove %.1f | flare %.1f" % (
    r(0, 3.2), r(3.3, 5.2), r(4.9, 5.18), r(6.4, 13.9), r(13.9, 15.5), r(15.9, 22.8), r(23.3, 27)))
