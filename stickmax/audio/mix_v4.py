"""Soundtrack for V4 (Kindness always comes back): Electro Souls loop section
70.0-100.8 s (stutters -> drop -> melodic -> silent gap) + sound design.

usage: python audio/mix_v4.py [out/v4] [--music song.wav] [--sfx-only]
writes  <dir>/mix.wav  (48 kHz, -11 LUFS integrated, -1.0 dBTP ceiling)
        <dir>/sfx_only.wav  (for the 'Add sound' route in the YouTube app)
"""
import sys, os, json, math, argparse
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d

HERE = os.path.dirname(os.path.abspath(__file__))
parser = argparse.ArgumentParser()
parser.add_argument("episode_dir", nargs="?", default=os.path.join(HERE, "..", "out", "v4"))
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
t = np.arange(N) / SR
mm = meta["music"]
XF = meta["transfers"]                       # hand-overs: grab / rel / ign times
T_OVER = meta["over"]                        # the umbrella arrives over him


def ramp(*pts):
    """piecewise-linear automation over the whole track"""
    return np.interp(t, [p[0] for p in pts], [p[1] for p in pts])[:, None]


# rain bed: open rain; everything drops out in the silent gap at the end
end = ramp((0, 1), (DUR - 1.9, 1), (DUR - 0.7, 0.10), (DUR, 0.0))
rain = np.stack([bp(rng.normal(0, 1, N), 900, 9000) for _ in range(2)], -1) * 0.05
drops = (rng.random((N, 2)) < 0.0009) * rng.normal(0, 1, (N, 2))
rain += hp(lp(drops, 6000), 1500) * 0.5
rain += lp(rng.normal(0, 1, (N, 2)), 300) * 0.05
# louder and closer while he sits alone in it, hushed as soon as the umbrella covers him
sfx += rain * end * ramp((0, 0.55), (mm["drop"], 0.7), (mm["melodic"], 0.8), (mm["melodic"] + 2, 1.15),
                         (T_OVER[0], 1.15), (T_OVER[1], 0.45), (DUR, 0.45))
# drops drumming on the canopy (tight, low-mid pats): close at the hook and when it comes back
n_ = int(0.05 * SR); tt = np.arange(n_) / SR
pat = np.zeros((N, 2))
for t_ in np.sort(rng.uniform(0, DUR, int(DUR * 42))):
    f0 = rng.uniform(190, 420)
    hit = (np.sin(2 * math.pi * f0 * tt) * np.exp(-tt * 130) + bp(rng.normal(0, 1, n_), 700, 3200) * np.exp(-tt * 190) * 0.8)
    place(pat, hit * rng.uniform(0.25, 1.0), t_, pan=rng.uniform(-0.7, 0.7))
sfx += pat * 0.16 * end * ramp((0, 1.0), (mm["drop"], 0.8), (mm["drop"] + 1, 0.35), (mm["melodic"] + 0.9, 0.35),
                              (mm["melodic"] + 1.2, 0.0), (T_OVER[0], 0.0), (T_OVER[1], 1.2), (DUR, 1.2))

def thunder(v=1.0, dur=4.5):
    n = int(dur * SR); tt = np.arange(n) / SR
    br = np.cumsum(rng.normal(0, 1, n)); br -= lp(br, 5); br /= np.abs(br).max() + 1e-9
    env = np.exp(-tt * 0.8) * (0.5 + 2 * lp(np.abs(rng.normal(0, 1, n)), 6))
    crack = hp(rng.normal(0, 1, n), 1500) * np.exp(-tt * 9) * 0.3
    return np.tanh((lp(br, 380) * 3 * env + crack) * 1.2) * v
for lt in post.get("lightning", []):
    place(sfx, thunder(0.5), lt + 0.12, pan=rng.uniform(-0.4, 0.4))

def step(v=1.0, wet_amt=1.0):
    n = int(0.3 * SR); tt = np.arange(n) / SR
    thud = lp(rng.normal(0, 1, n), 420) * np.exp(-tt * 38) * 1.3
    splash = bp(rng.normal(0, 1, n), 2000, 9000) * np.exp(-tt * 20) * 0.4 * wet_amt
    scuff = bp(rng.normal(0, 1, n), 600, 3000) * np.exp(-tt * 45) * 0.25
    return (thud + splash + scuff) * v
# only the feet you can see are heard
ON = {"s01": "max ana", "s02": "max ana", "s02b": "ana", "s03": "ana ben", "s04": "ben", "s05": "", "s06": "ben cal",
      "s07": "cal ben", "s08": "cal", "s09": "dee eli", "s10": "", "s11": "", "s12": "eli", "s13": "eli",
      "s14": "ana ben cal dee"}
for ch, kind, tt_, sd in meta["events"]:
    sh = [q for q in meta["shots"] if q["t0"] <= tt_ + 1e-6][-1]
    if kind == "step" and ch in ON[sh["name"].split("_")[0]].split():
        place(sfx, step(0.17 if sh["name"][:3] != "s14" else 0.08), tt_, pan=-0.15 if sd == "L" else 0.15)


def grip(v=1.0):
    """hand closing on the wet handle + a soft canopy flap"""
    n = int(0.35 * SR); tt = np.arange(n) / SR
    tap = lp(rng.normal(0, 1, n), 900) * np.exp(-tt * 60) * 1.2
    flap = bp(rng.normal(0, 1, n), 250, 1600) * np.exp(-((tt - 0.12) / 0.05) ** 2) * 0.8
    return (tap + flap) * v


for x in XF:
    place(sfx, grip(0.22), x["grab"])
place(sfx, grip(0.26), T_OVER[1] - 0.15)

def heartbeat(v=1.0):
    n = int(0.75 * SR); tt = np.arange(n) / SR
    def lub(d): 
        u = tt - d
        return np.where(u > 0, np.sin(2 * math.pi * 52 * u) * np.exp(-u * 16), 0)
    return lp(lub(0) + 0.7 * lub(0.2), 180) * v
# a heart starts at every ignition: two beats, on the song's grid
beat = 60.0 / mm["bpm"]
for t_ in mm["ignitions"][:-1]:
    place(sfx, heartbeat(0.55), t_)
for k in range(3):                                       # his own heart comes back, three beats into the fade
    place(sfx, heartbeat(0.95 - 0.12 * k), mm["ignitions"][-1] + 2 * k * beat)
# his heart slowing down while he sits alone
for t_, v in ((17.95, 0.55), (19.35, 0.45), (20.95, 0.33), (22.9, 0.2)):
    place(sfx, heartbeat(v), t_)
# the drop: sub boom + crack; a smaller one when the drop returns
def impact(v):
    n = int(2.2 * SR); tt = np.arange(n) / SR
    boom = np.sin(2 * math.pi * (34 + 46 * np.exp(-tt * 7)) * tt) * np.exp(-tt * 2.2)
    crack = hp(rng.normal(0, 1, n), 2500) * np.exp(-tt * 30) * 0.35
    return np.tanh((boom + crack) * 1.4) * v
place(sfx, impact(0.55), mm["drop"])
place(sfx, impact(0.28), mm["drop2"])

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
