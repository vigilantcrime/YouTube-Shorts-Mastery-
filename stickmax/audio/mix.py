"""Soundtrack for a StickMax episode: Electro Souls cut on the beat grid +
sound design from the episode's events, mastered for Shorts.

usage: python audio/mix.py out/v1        (reads shots.json + post.json)
writes  <dir>/mix.wav  (48 kHz, -11 LUFS integrated, -1.0 dBTP ceiling)
        <dir>/sfx_only.wav  (for the 'Add sound' route in the YouTube app)
"""
import sys, os, json, math, argparse
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly

HERE = os.path.dirname(os.path.abspath(__file__))
parser = argparse.ArgumentParser()
parser.add_argument("episode_dir")
parser.add_argument("--music", default=os.path.join(HERE, "..", "audio_src", "song.wav"))
parser.add_argument("--sfx-only", action="store_true", help="Use original sound effects without external music")
args = parser.parse_args()
D = args.episode_dir
meta = json.load(open(os.path.join(D, "shots.json")))
post = json.load(open(os.path.join(D, "post.json")))
SR = 48000
DUR = meta["dur"]
N = int(round(DUR * SR))
rng = np.random.default_rng(7)
LOOP0 = 10.45                     # loop 1 start in the source file (s)

def lp(x, fc, o=2): return sosfilt(butter(o, fc / (SR / 2), "low", output="sos"), x, axis=0)
def hp(x, fc, o=2): return sosfilt(butter(o, fc / (SR / 2), "high", output="sos"), x, axis=0)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a / (SR / 2), b / (SR / 2)], "band", output="sos"), x, axis=0)

def place(bus, sig, t, g=1.0, pan=0.0):
    i = int(round(t * SR))
    if sig.ndim == 1:
        l, r = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
        sig = np.stack([sig * l, sig * r], -1) * 1.414
    j0 = max(0, -i); i = max(0, i)
    seg = sig[j0:j0 + N - i] * g
    bus[i:i + len(seg)] += seg

# ------------------------------------------------------------------ music
mo = meta["music"]["offset"]
if args.sfx_only:
    mus = np.zeros((N, 2), dtype=np.float64)
else:
    if not os.path.isfile(args.music):
        parser.error("Music source missing. Provide a cleared track with --music or use --sfx-only explicitly.")
    src, ssr = sf.read(args.music, always_2d=True)
    if src.shape[1] == 1:
        src = np.repeat(src, 2, axis=1)
    if src.shape[1] != 2:
        parser.error("Music must be mono or stereo")
    a = int(round((LOOP0 + mo) * ssr))
    b = a + int(math.ceil(DUR * ssr)) + ssr
    if a < 0 or len(src) - a < math.ceil(DUR * ssr):
        parser.error("Music is too short for the episode's beat-grid offset")
    divisor = math.gcd(SR, ssr)
    mus = resample_poly(src[a:b], SR // divisor, ssr // divisor, axis=0)[:N].astype(np.float64)
    fade = np.ones(N)
    fi = int(0.006 * SR); fade[:fi] = np.linspace(0, 1, fi)
    fo = int(0.35 * SR); fade[-fo:] = np.linspace(1, 0, fo) ** 1.5
    mus *= fade[:, None]

# ------------------------------------------------------------------ sound design
sfx = np.zeros((N, 2))
sun0, sun1 = meta["sun"]
t = np.arange(N) / SR
# rain bed: storm until sunrise
wet = np.clip((sun1 - t) / (sun1 - sun0), 0, 1) ** 1.3
rain = np.stack([bp(rng.normal(0, 1, N), 900, 9000) for _ in range(2)], -1) * 0.05
drops = (rng.random((N, 2)) < 0.0009) * rng.normal(0, 1, (N, 2))
rain += hp(lp(drops, 6000), 1500) * 0.5
rain += lp(rng.normal(0, 1, (N, 2)), 300) * 0.05                         # low wash
sfx += rain * wet[:, None]
# morning air after sunrise (very low wind)
air = lp(rng.normal(0, 1, (N, 2)), 700) * 0.025
sfx += air * (1 - wet)[:, None]

def thunder(v=1.0, dur=4.5):
    n = int(dur * SR); tt = np.arange(n) / SR
    br = np.cumsum(rng.normal(0, 1, n)); br -= lp(br, 5); br /= np.abs(br).max() + 1e-9
    env = np.exp(-tt * 0.8) * (0.5 + 2 * lp(np.abs(rng.normal(0, 1, n)), 6))
    crack = hp(rng.normal(0, 1, n), 1500) * np.exp(-tt * 9) * 0.3
    return np.tanh((lp(br, 380) * 3 * env + crack) * 1.2) * v
for lt in post.get("lightning", []):
    place(sfx, thunder(0.55), lt + 0.12, pan=rng.uniform(-0.4, 0.4))

def step(v=1.0, wet_amt=1.0):
    n = int(0.3 * SR); tt = np.arange(n) / SR
    thud = lp(rng.normal(0, 1, n), 420) * np.exp(-tt * 38) * 1.3
    splash = bp(rng.normal(0, 1, n), 2000, 9000) * np.exp(-tt * 20) * 0.4 * wet_amt
    scuff = bp(rng.normal(0, 1, n), 600, 3000) * np.exp(-tt * 45) * 0.25
    return (thud + splash + scuff) * v
for ch, kind, tt, sd in meta["events"]:
    if kind == "step":
        w = float(np.clip((sun1 - tt) / (sun1 - sun0), 0, 1))
        place(sfx, step(0.16, 0.3 + 0.7 * w), tt, pan=-0.15 if sd == "L" else 0.15)

def heartbeat(v=1.0):
    n = int(0.75 * SR); tt = np.arange(n) / SR
    def lub(d): 
        u = tt - d
        return np.where(u > 0, np.sin(2 * math.pi * 52 * u) * np.exp(-u * 16), 0)
    return lp(lub(0) + 0.7 * lub(0.2), 180) * v
mm = meta["music"]
# her heart starting (scarf placed) -- 3 beats, accelerating
T_IGN = 13.15
for k, dt in enumerate((0.0, 0.62, 1.12)):
    place(sfx, heartbeat(0.9 + 0.1 * k), T_IGN + dt)
# his single heartbeat in the silence, when her hand meets the other man's
place(sfx, heartbeat(1.1), mm["hold"] + 0.12)
# the break: sub drop + glassy crack layered under the drop
n = int(2.2 * SR); tt = np.arange(n) / SR
boom = np.sin(2 * math.pi * (34 + 46 * np.exp(-tt * 7)) * tt) * np.exp(-tt * 2.2)
crack = hp(rng.normal(0, 1, n), 2500) * np.exp(-tt * 30) * 0.35
place(sfx, np.tanh((boom + crack) * 1.4) * 0.55, mm["drop"])

# ------------------------------------------------------------------ mix + master
def master(x, target=-11.0, ceil_db=-1.0):
    meter = pyln.Meter(SR)
    lo = meter.integrated_loudness(x)
    x = x * 10 ** ((target - lo) / 20)
    # look-ahead peak limiter (5 ms), 4x oversampled peak estimate
    ceil = 10 ** (ceil_db / 20)
    up = resample_poly(x, 4, 1, axis=0)
    pk = np.abs(up).max(1).reshape(-1, 4).max(1)[:len(x)]
    la = int(0.005 * SR)
    need = np.maximum(pk / ceil, 1.0)
    from scipy.ndimage import maximum_filter1d
    need = maximum_filter1d(need, size=2 * la + 1)
    g = 1 / need
    # smooth: instant attack (already look-ahead), 80 ms release
    a = math.exp(-1 / (0.08 * SR))
    gs = np.empty_like(g); s = 1.0
    for i in range(len(g)):
        s = g[i] if g[i] < s else a * s + (1 - a) * g[i]
        gs[i] = s
    y = x * gs[:, None]
    return y, lo, meter.integrated_loudness(y)

mix = mus * 0.92 + sfx
y, lo_in, lo_out = master(mix)
sf.write(os.path.join(D, "mix.wav"), y.astype(np.float32), SR, subtype="PCM_24")
z, _, lo_s = master(sfx, target=-16.0)
sf.write(os.path.join(D, "sfx_only.wav"), z.astype(np.float32), SR, subtype="PCM_24")
tp = 20 * np.log10(np.abs(resample_poly(y, 4, 1, axis=0)).max())
print(f"music offset {mo:.3f}s | mix {lo_in:.1f} -> {lo_out:.1f} LUFS, true peak {tp:.2f} dBTP | sfx-only {lo_s:.1f} LUFS")
