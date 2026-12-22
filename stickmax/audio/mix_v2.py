"""Soundtrack for V2 "Check on your strong friend": Electro Souls 0-30 s cut on the
beat grid + sound design from the episode's events, mastered for Shorts.

usage: python audio/mix_v2.py [out/v2] [--music audio_src/song.wav]
writes <dir>/mix.wav       (48 kHz, -11 LUFS integrated, true peak <= -1 dBTP)
       --sfx-only writes <dir>/sfx_only.wav instead (no song)
"""
import sys, os, json, math, argparse
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument("episode_dir", nargs="?", default=os.path.join(HERE, "..", "out", "v2"))
ap.add_argument("--music", default=os.path.join(HERE, "..", "audio_src", "song.wav"))
ap.add_argument("--sfx-only", action="store_true")
args = ap.parse_args()
D = args.episode_dir
meta = json.load(open(os.path.join(D, "shots.json")))
post = json.load(open(os.path.join(D, "post.json")))
mm = meta["music"]
SR, DUR = 48000, meta["dur"]
N = int(round(DUR * SR))
rng = np.random.default_rng(11)
LOOP0 = 10.45                     # loop 1 start in the source file (s)
t = np.arange(N) / SR


def flt(x, fc, kind, o=2): return sosfilt(butter(o, np.asarray(fc) / (SR / 2), kind, output="sos"), x, axis=0)
def lp(x, fc): return flt(x, fc, "low")
def hp(x, fc): return flt(x, fc, "high")
def bp(x, a, b): return flt(x, [a, b], "band")
def env(keys): return np.interp(t, [k[0] for k in keys], [k[1] for k in keys])


def place(bus, sig, at, g=1.0, pan=0.0):
    i = int(round(at * SR))
    if sig.ndim == 1:
        a = (pan + 1) * math.pi / 4
        sig = np.stack([sig * math.cos(a), sig * math.sin(a)], -1) * 1.414
    j0 = max(0, -i); i = max(0, i)
    seg = sig[j0:j0 + max(0, N - i)] * g
    bus[i:i + len(seg)] += seg


# ------------------------------------------------------------------ music
if args.sfx_only:
    mus = np.zeros((N, 2))
else:
    if not os.path.isfile(args.music):
        ap.error("music source missing: pass --music or use --sfx-only")
    src, ssr = sf.read(args.music, always_2d=True)
    src = np.repeat(src, 2, 1) if src.shape[1] == 1 else src[:, :2]
    a = int(round((LOOP0 + mm["offset"]) * ssr))
    d = math.gcd(SR, ssr)
    mus = resample_poly(src[a:a + int(math.ceil(DUR * ssr)) + ssr], SR // d, ssr // d, axis=0)[:N].astype(np.float64)
    e = np.ones(N)
    fi, fo = int(0.004 * SR), int(0.012 * SR)          # exact 16 bars: only de-click fades, the loop runs on
    e[:fi] = np.linspace(0, 1, fi); e[-fo:] = np.linspace(1, 0, fo)
    # his heart stops: the music sinks under the rain, then opens again on the re-ignition
    dk, ri = mm["dark"], mm["reignite"]
    e *= env([(0, 1), (dk - 0.05, 1), (dk + 0.25, 0.50), (ri - 0.9, 0.62), (ri - 0.02, 0.80), (ri, 1.0), (DUR, 1.0)])
    dark = lp(mus, 700)
    w = env([(0, 0), (dk - 0.05, 0), (dk + 0.3, 0.75), (ri - 0.9, 0.55), (ri - 0.02, 0.2), (ri, 0), (DUR, 0)])[:, None]
    mus = (mus * (1 - w) + dark * w) * e[:, None]

# ------------------------------------------------------------------ sound design
sfx = np.zeros((N, 2))
amt = env(post.get("rain", [[0, 1], [DUR, 1]]))
rain = np.stack([bp(rng.normal(0, 1, N), 900, 9000) for _ in range(2)], -1) * 0.05
drops = (rng.random((N, 2)) < 0.0009) * rng.normal(0, 1, (N, 2))
rain += hp(lp(drops, 6000), 1500) * 0.5 + lp(rng.normal(0, 1, (N, 2)), 300) * 0.05
sfx += rain * (amt ** 1.6)[:, None]


def thunder(v=1.0, dur=4.5):
    n = int(dur * SR); u = np.arange(n) / SR
    br = np.cumsum(rng.normal(0, 1, n)); br -= lp(br, 5); br /= np.abs(br).max() + 1e-9
    e = np.exp(-u * 0.8) * (0.5 + 2 * lp(np.abs(rng.normal(0, 1, n)), 6))
    crack = hp(rng.normal(0, 1, n), 1500) * np.exp(-u * 9) * 0.3
    return np.tanh((lp(br, 380) * 3 * e + crack) * 1.2) * v


for lt in post.get("lightning", []):
    place(sfx, thunder(0.5), lt + 0.12, pan=0.2)


def step(v):
    n = int(0.3 * SR); u = np.arange(n) / SR
    return (lp(rng.normal(0, 1, n), 420) * np.exp(-u * 38) * 1.3
            + bp(rng.normal(0, 1, n), 2000, 9000) * np.exp(-u * 20) * 0.4
            + bp(rng.normal(0, 1, n), 600, 3000) * np.exp(-u * 45) * 0.25) * v


# footsteps only for people who are on screen (or walking into the shot)
ON = {"max": [(0, DUR)], "ava": [(0, 7.0), (20.5, DUR)], "leo": [(0, 10.6)], "kai": [(0, 17.2)]}
for ch, kind, tt, sd in meta["events"]:
    if kind == "step" and any(a <= tt <= b for a, b in ON.get(ch, [])):
        g = 0.15
        if ch == "ava" and tt > 20:                     # coming closer
            g *= np.interp(tt, [20.5, 23.5], [0.25, 1.0])
        if (ch == "ava" and 5.5 < tt < 20) or (ch == "kai" and tt > 15):
            g *= 0.55                                   # walking away
        place(sfx, step(g), tt, pan=-0.15 if sd == "L" else 0.15)


def heartbeat(v=1.0):
    n = int(0.75 * SR); u = np.arange(n) / SR
    lub = lambda d, f: np.where(u > d, np.sin(2 * math.pi * f * (u - d)) * np.exp(-(u - d) * 16), 0)
    return lp(lub(0, 56) + 0.7 * lub(0.2, 50), 200) * v


def chime(root, v=1.0, dur=2.6):
    """soft glassy bloom for an ignition"""
    n = int(dur * SR); u = np.arange(n) / SR
    out = np.zeros((n, 2))
    for k, (m, a) in enumerate(((1, 1.0), (1.5, 0.6), (2, 0.55), (3, 0.25), (4, 0.15))):
        for c in range(2):
            out[:, c] += a * np.sin(2 * math.pi * root * m * (1 + 0.0015 * (c - 0.5)) * u + k) * np.exp(-u * (1.6 + 0.7 * k))
    return out * (1 - np.exp(-u * 90))[:, None] * v


# strongest pitch class of the slice in 200-1000 Hz, so the chimes stay in tune
root = 440.0
if not args.sfx_only:
    m = mus.mean(1)[: 1 << 20]
    sp = np.abs(np.fft.rfft(m * np.hanning(len(m)))); fq = np.fft.rfftfreq(len(m), 1 / SR)
    sel = (fq > 200) & (fq < 1000)
    pc = np.round(12 * np.log2(fq[sel] / 440.0)).astype(int) % 12
    k = int(np.argmax(np.bincount(pc, sp[sel] ** 2, 12)))
    root = 440.0 * 2 ** (k / 12)
    root = root / 2 if root > 660 else root

for n_, (nm, ti) in enumerate(sorted(mm["ignitions"].items(), key=lambda x: x[1])):
    place(sfx, chime(root, 0.085 + 0.01 * n_), ti)
    for k, dt in enumerate((0.0, 0.62, 1.12)):
        place(sfx, heartbeat(0.75 + 0.08 * k), ti + dt)

# his own heart: slows down on the stoop, last beat before it goes black
for tt, g in ((14.60, 0.55), (15.10, 0.5), (19.0, 0.55), (20.1, 0.5), (21.3, 0.45), (22.12, 0.6)):
    place(sfx, heartbeat(g), tt)

# re-ignition: warm swell into the downbeat, sub bloom, heart racing back
ri = mm["reignite"]
n = int(1.6 * SR); u = np.arange(n) / SR
sw = np.zeros((n, 2))
for c in range(2):
    for m_, a in ((0.5, 1.0), (0.75, 0.6), (1.0, 0.7), (1.5, 0.35)):
        sw[:, c] += a * np.sin(2 * math.pi * root * m_ * (1 + 0.002 * (c - 0.5)) * u + c)
sw = (sw * 0.10 + bp(rng.normal(0, 1, (n, 2)), 500, 5000) * 0.10) * ((u / u[-1]) ** 2.6)[:, None]
sw[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))[:, None]
place(sfx, sw, ri - 1.6)
n = int(2.4 * SR); u = np.arange(n) / SR
place(sfx, np.tanh(np.sin(2 * math.pi * (root / 8 + 40 * np.exp(-u * 9)) * u) * np.exp(-u * 2.0) * 1.3) * 0.42, ri)
place(sfx, chime(root, 0.16, 3.4), ri)
place(sfx, chime(root * 1.5, 0.07, 3.0), mm["words"][1])
place(sfx, chime(root * 2, 0.06, 1.8), mm["words"][2])
for k, dt in enumerate((0.0, 0.66, 1.25, 1.8)):
    place(sfx, heartbeat(0.9), ri + dt)
end = int(0.02 * SR)
sfx[-end:] *= np.linspace(1, 0.0, end)[:, None]


# ------------------------------------------------------------------ mix + master
def limit(x, ceil):
    pk = np.abs(resample_poly(x, 4, 1, axis=0)).max(1)[: 4 * len(x)].reshape(-1, 4).max(1)
    la = int(0.004 * SR)
    g = 1 / maximum_filter1d(np.maximum(pk / ceil, 1.0), 2 * la + 1)
    a = math.exp(-1 / (0.07 * SR)); gs = np.empty_like(g); s = 1.0
    for i in range(len(g)):
        s = g[i] if g[i] < s else a * s + (1 - a) * g[i]
        gs[i] = s
    return x * uniform_filter1d(gs, la)[:, None]


def tpk(x): return 20 * np.log10(np.abs(resample_poly(x, 4, 1, axis=0)).max() + 1e-12)


def master(x, target, ceil_db=-1.0):
    """loudness, then limiter; iterated so the limited file sits on target"""
    meter = pyln.Meter(SR); lo = meter.integrated_loudness(x); gain = target - lo
    for _ in range(4):
        y = limit(x * 10 ** (gain / 20), 10 ** ((ceil_db - 0.15) / 20))
        err = target - meter.integrated_loudness(y)
        if abs(err) < 0.08:
            break
        gain += err
    over = tpk(y) - ceil_db
    if over > 0:
        y = y * 10 ** (-over / 20)
    return y, lo, meter.integrated_loudness(y)


if args.sfx_only:
    y, a, b = master(sfx, -16.0); nm = "sfx_only.wav"
else:
    y, a, b = master(mus * 0.92 + sfx, -11.0); nm = "mix.wav"
sf.write(os.path.join(D, nm), y, SR, subtype="PCM_24")
print(f"{nm}: music offset {mm['offset']:.3f}s root {root:.0f}Hz | {a:.1f} -> {b:.1f} LUFS, true peak {tpk(y):.2f} dBTP, {len(y)/SR:.3f}s"
      + ("" if args.sfx_only else f" | song vs sfx RMS {20*np.log10(np.std(mus*0.92)/np.std(sfx)):+.1f} dB"))
