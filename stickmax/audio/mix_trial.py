"""The sound of the life-or-death videos: a part of the song on its beat grid, plus the
sounds of what happens in the picture, mastered to -11 LUFS.
usage: python audio/mix_trial.py out/v7 [...]     reads shots.json, writes mix.wav"""
import sys, os, json, math
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy.signal import butter, sosfilt, resample_poly
from scipy.ndimage import maximum_filter1d, uniform_filter1d

HERE = os.path.dirname(os.path.abspath(__file__)); SR = 48000; LOOP0 = 10.45
f_ = lambda x, fc, kind, o=2: sosfilt(butter(o, np.asarray(fc) / (SR / 2), kind, output="sos"), x, axis=0)
lp = lambda x, fc: f_(x, fc, "low"); hp = lambda x, fc: f_(x, fc, "high"); bp = lambda x, a, b: f_(x, [a, b], "band")
T = lambda d: np.arange(int(d * SR)) / SR


def sounds(rng):
    N = lambda t: rng.normal(0, 1, len(t))
    def step(v):
        t = T(0.26); return (lp(N(t), 380) * np.exp(-t * 40) * 1.3 + bp(N(t), 1500, 7000) * np.exp(-t * 34) * 0.22) * v * 0.20
    def land(v):
        t = T(0.5); return (np.sin(2 * math.pi * (52 + 60 * np.exp(-t * 38)) * t) * np.exp(-t * 13) * 0.9 + lp(N(t), 700) * np.exp(-t * 26)) * v * 0.34
    def thud(v):
        t = T(0.45); return (np.sin(2 * math.pi * (70 + 80 * np.exp(-t * 45)) * t) * np.exp(-t * 16) + bp(N(t), 300, 2200) * np.exp(-t * 40) * 0.8) * v * 0.34
    def boom(v):
        t = T(1.8); return (np.sin(2 * math.pi * (34 + 46 * np.exp(-t * 7)) * t) * np.exp(-t * 2.6) + lp(N(t), 240) * np.exp(-t * 4) * 1.2) * v * 0.42
    def crack(v):
        t = T(1.1); g = np.zeros(len(t))
        for k in range(9):
            i = int(rng.uniform(0, 0.28) ** 1.3 * SR); n = len(t) - i; g[i:] += bp(rng.normal(0, 1, n), 700, 6000) * np.exp(-np.arange(n) / SR * rng.uniform(50, 130)) * rng.uniform(0.3, 1)
        return (g * 0.7 + lp(N(t), 260) * np.exp(-t * 5) * 1.1) * v * 0.32
    def snap(v):
        t = T(0.9); return (hp(N(t), 1800) * np.exp(-t * 70) * 1.1 + np.sin(2 * math.pi * 190 * np.exp(-t * 5) * t) * np.exp(-t * 20) + lp(N(t), 420) * np.exp(-t * 7)) * v * 0.40
    def whoosh(v):
        t = T(0.7); p = 0.30; e = np.where(t < p, (t / p) ** 2, np.exp(-(t - p) * 10)); y = sum(bp(N(t), a, b) * np.exp(-((t / p - c) ** 2) * 5) for a, b, c in ((180, 700, 0.3), (500, 1800, 0.6), (1500, 5000, 0.9))); return y * e * v * 0.20
    def grab(v):
        t = T(0.35); return (lp(N(t), 900) * np.exp(-t * 46) * 1.4 + bp(N(t), 1200, 3800) * np.exp(-t * 60) + np.sin(2 * math.pi * 120 * t) * np.exp(-t * 30)) * v * 0.42
    def slip(v):
        t = T(0.55); e = np.sin(math.pi * t / 0.55) ** 0.7 * (0.65 + 0.35 * np.sin(2 * math.pi * 31 * t)); return bp(N(t), 900, 4200) * e * v * 0.17
    def ring(v):
        t = T(0.42); return (np.sin(2 * math.pi * 1318 * t) + 0.7 * np.sin(2 * math.pi * 1568 * t)) * (np.sin(2 * math.pi * 22 * t) > 0) * np.minimum(t / 0.01, 1) * np.exp(-t * 2.5) * v * 0.075
    def thunder(v):
        t = T(3.4); br = np.cumsum(N(t)); br -= lp(br, 5); br /= np.abs(br).max(); return np.tanh((lp(br, 380) * 3 * np.exp(-t) * (0.5 + 2 * lp(np.abs(N(t)), 6)) + hp(N(t), 1500) * np.exp(-t * 9) * 0.25) * 1.2) * np.clip((3.4 - t) / 0.8, 0, 1) * v * 0.5
    def ignite(v):
        t = T(2.4); sh = sum(np.sin(2 * math.pi * f * t + p) * g for f, p, g in ((1174.7, 0, .5), (1760, 1, .35), (2349.3, 2, .25), (3520, .5, .12)))
        return (sh * np.clip(t / 0.05, 0, 1) * np.exp(-t * 1.9) * 0.07 + np.sin(2 * math.pi * (36 + 40 * np.exp(-t * 7)) * t) * np.exp(-t * 2.6) * 0.55) * v
    return locals()


def master(x, target=-11.0, ceil_db=-1.0):
    meter = pyln.Meter(SR); lo = meter.integrated_loudness(x); want, ceil = target, 10 ** ((ceil_db - 0.15) / 20); la, al = int(0.005 * SR), math.exp(-1 / (0.08 * SR))
    for _ in range(4):
        y = x * 10 ** ((want - lo) / 20); pk = np.abs(resample_poly(y, 4, 1, axis=0)).max(1).reshape(-1, 4).max(1)[:len(y)]; g = 1 / maximum_filter1d(np.maximum(pk / ceil, 1.0), size=2 * la + 1); gs = np.empty_like(g); s = 1.0
        for i in range(len(g)):
            s = g[i] if g[i] < s else al * s + (1 - al) * g[i]; gs[i] = s
        y = y * gs[:, None]; got = meter.integrated_loudness(y)
        if abs(got - target) < 0.15:
            break
        want += target - got
    return y, got


def mix(D):
    m = json.load(open(os.path.join(D, "shots.json"))); n = int(round(m["dur"] * SR)); rng = np.random.default_rng(77); t = np.arange(n) / SR; mus = np.zeros((n, 2)); parts = m["music"]["parts"]
    src, sr = sf.read(os.path.join(HERE, "..", "audio_src", "song.wav"), always_2d=True)
    for i, (t0, off) in enumerate(parts):                      # joined 25 ms before the beat, so no drum is cut
        a, b = int(max(t0 - 0.025, 0) * SR), int((parts[i + 1][0] - 0.025 if i + 1 < len(parts) else m["dur"]) * SR); x = int(0.010 * SR) if i + 1 < len(parts) else 0; s0 = LOOP0 + off - (0.025 if t0 > 0 else 0)
        q = resample_poly(src[int(round(s0 * sr)):int(round((s0 + (b - a + x) / SR + 0.05) * sr))], 160, 147, axis=0)[:b - a + x]; e = np.ones(len(q)); k = int((0.010 if i else 0.004) * SR); e[:k] = np.linspace(0, 1, k); e[len(e) - x:] = np.linspace(1, 0, x); mus[a:a + len(q)] += q * e[:, None]
    lv = np.sqrt(uniform_filter1d((mus ** 2).mean(1), int(3.0 * SR), mode="nearest") + 1e-9); mus *= np.clip((np.quantile(lv, 0.75) / lv) ** 0.45, 0.8, 1.6)[:, None]       # quiet stretches come up a little
    k = int(0.22 * SR); mus[-k:] *= (np.linspace(1, 0, k) ** 1.5)[:, None]
    wet = np.interp(t, [0, m["sun"][0], m["sun"][1]], [1, 1, 0]); rain = np.stack([bp(rng.normal(0, 1, n), 900, 9000) for _ in range(2)], -1) * 0.022; wind = np.stack([lp(rng.normal(0, 1, n), 420) for _ in range(2)], -1) * (0.05 + 0.03 * np.sin(2 * math.pi * 0.21 * t))[:, None]
    sfx = rain * wet[:, None] + wind; F = sounds(rng); duck = np.ones(n)
    for j, (kind, at, v) in enumerate(m["events"]):
        s = F[kind](float(v)); i = max(int(at * SR), 0); s = s[:n - i]; p = 0.25 * math.sin(j * 2.4) if kind in ("step", "crack", "thud") else 0.0; sfx[i:i + len(s)] += np.stack([s * math.cos((p + 1) * math.pi / 4), s * math.sin((p + 1) * math.pi / 4)], -1) * 1.414
        if kind in ("snap", "grab", "ignite", "boom", "thunder"):
            duck = np.minimum(duck, 1 - 0.34 * np.exp(-np.maximum(t - at, 0) / 0.13) * (t >= at - 0.004))
    y, got = master(mus / (np.sqrt((mus ** 2).mean()) + 1e-9) * 0.16 * duck[:, None] + sfx * 0.62); sf.write(os.path.join(D, "mix.wav"), y.astype(np.float32), SR, subtype="PCM_24")
    r = lambda x: 20 * math.log10(np.sqrt((x ** 2).mean()) + 1e-9); print(D, f"{got:.1f} LUFS, music {r(mus):.0f} dB, effects {r(sfx):.0f} dB, 5 s blocks:", [round(r(y[a * SR:(a + 5) * SR])) for a in range(0, 30, 5)])


if __name__ == "__main__":
    for d in sys.argv[1:]:
        mix(d)
