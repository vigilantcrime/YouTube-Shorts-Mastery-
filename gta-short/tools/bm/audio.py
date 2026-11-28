"""Brink's-Mat film: original score + cue-driven SFX + VO mix (everything synthesised here, no samples, no licensed music).
usage: python3 -I audio.py <cues.json> <vo.wav (48k)> <out.wav> <dur_s>
Writes a 48 kHz stereo master; loudness is normalised afterwards with ffmpeg loudnorm (-14 LUFS, -1 dBTP)."""
import sys, json
import numpy as np, soundfile as sf
from scipy import signal

SR = 48000
cues_path, vo_path, out_path, DUR = sys.argv[1], sys.argv[2], sys.argv[3], float(sys.argv[4])
C = json.load(open(cues_path)); c = lambda k: C[k]
N = int(SR * DUR); rng = np.random.default_rng(83)

def m2f(m): return 440.0 * 2 ** ((m - 69) / 12)
def place(buf, x, at, g=1.0):
    i = int(round(at * SR))
    if i >= buf.shape[-1] or i + len(x) <= 0: return
    a = max(0, -i); j = min(buf.shape[-1], i + len(x)); buf[..., max(i, 0):j] += g * x[a:a + (j - max(i, 0))]
def placeS(buf, x, at, g=1.0, pan=0.0):
    place(buf[0], x, at, g * np.cos((pan + 1) * np.pi / 4)); place(buf[1], x, at, g * np.sin((pan + 1) * np.pi / 4))
def lp(x, fc, o=2): return signal.sosfilt(signal.butter(o, min(0.98, fc / (SR / 2)), 'low', output='sos'), x)
def hp(x, fc, o=2): return signal.sosfilt(signal.butter(o, fc / (SR / 2), 'high', output='sos'), x)
def bp(x, lo, hi, o=2): return signal.sosfilt(signal.butter(o, [lo / (SR / 2), min(0.98, hi / (SR / 2))], 'band', output='sos'), x)
def noise(d): return rng.standard_normal(int(d * SR))
def env(n, a, d, s=0.0, r=None):
    t = np.arange(n) / SR; e = np.exp(-t / d) * (1 - s) + s; na = max(1, int(a * SR)); e[:na] *= np.linspace(0, 1, na)
    if r: nr = min(n, int(r * SR)); e[-nr:] *= np.linspace(1, 0, nr)
    return e
def seg(a, b, fi=1.0, fo=1.0):
    """gain curve: 1 inside [a,b] with fades"""
    t = np.arange(N) / SR; g = np.clip((t - a) / max(fi, 1e-3), 0, 1) * np.clip((b - t) / max(fo, 1e-3), 0, 1); return g

# ------------------------------------------------------------------ SCORE
mus = np.zeros((2, N))
T = np.arange(N) / SR
# harmonic plan (root midi, minor?) per section
plan = [(0, 50, 'm'), (c('title'), 46, 'M'), (c('press'), 43, 'm'), (c('noye'), 45, 'M'), (c('money'), 46, 'M'), (c('jan85'), 50, 'm'),
        (c('roadrage'), 43, 'm'), (c('turns'), 43, 'm'), (c('bank'), 46, 'M'), (c('y43'), 50, 'm'), (c('somewhere'), 46, 'M'), (c('check'), 50, 'M')]
def chord_at(t):
    r, q = plan[0][1], plan[0][2]
    for a, rr, qq in plan:
        if t >= a: r, q = rr, qq
    return r, q
# drone pad: detuned saws through a slowly breathing low-pass, rendered in 4 s blocks with crossfades
blk = 4 * SR; pad = np.zeros((2, N + blk))
for b0 in range(0, N, blk // 2):
    t0 = b0 / SR; r, q = chord_at(t0 + 1.0); notes = [r - 12, r, r + 7, r + (3 if q == 'm' else 4) + 12]
    tt = np.arange(blk) / SR; x = np.zeros((2, blk))
    for k, m in enumerate(notes):
        for d, pan in ((-0.07, -0.6), (0.06, 0.6)):
            f = m2f(m) * 2 ** (d / 12); ph = rng.uniform(0, 1)
            saw = 2 * ((f * tt + ph) % 1) - 1; amp = 0.16 if k == 0 else 0.07
            x[0] += saw * amp * np.cos((pan + 1) * np.pi / 4); x[1] += saw * amp * np.sin((pan + 1) * np.pi / 4)
    cut = 380 + 260 * (0.5 + 0.5 * np.sin(2 * np.pi * (t0 / 23.0)))
    x = np.stack([lp(x[0], cut, 4), lp(x[1], cut, 4)]) * np.hanning(blk)
    pad[:, b0:b0 + blk] += x
pad = pad[:, :N]
pad_g = 0.55 + 0.0 * T
pad_g *= np.clip(T / 2.5, 0, 1)
pad_g *= 1 - 0.85 * seg(c('fordham') - 1, c('trial') + 0.5, 2.0, 2.0)          # officer: pull back
pad_g *= 1 - seg(c('title') - 0.14, c('title') + 0.02, 0.05, 0.02)                # hard silence before the title
pad_g *= 1 - 0.9 * seg(c('gold') - 0.02, c('gold') + 0.5, 0.03, 0.25)           # drop out on "Gold"
mus += pad * pad_g

# single sustained note for DC Fordham (sine + soft octave), no pulse
nf = int((c('trial') - c('fordham') + 3) * SR); tt = np.arange(nf) / SR
sus = (np.sin(2 * np.pi * m2f(62) * tt) * 0.12 + np.sin(2 * np.pi * m2f(74) * tt) * 0.03) * env(nf, 2.5, 1e9, 1.0, 3.0)
placeS(mus, sus, c('fordham') - 0.5, 1.0, -0.1); placeS(mus, sus, c('fordham') - 0.5, 1.0, 0.1)

# pulse: soft kick + ticking hat; tempo 84; sections where it runs and how hard
BPM = 84; BEAT = 60 / BPM
kick_n = int(0.5 * SR); kt = np.arange(kick_n) / SR
KICK = np.sin(2 * np.pi * (48 * kt + 90 * (1 - np.exp(-kt * 30)) / 30)) * np.exp(-kt * 9)
HAT = hp(noise(0.06), 7000, 2) * env(int(0.06 * SR), 0.001, 0.018)
TICK = bp(noise(0.03), 2500, 6000) * env(int(0.03 * SR), 0.0005, 0.006)
pulse = [(1.6, c('title') - 0.2, 0.5, 'sparse'), (c('estate') + 5.5, c('press'), 0.8, 'full'), (c('press') + 1.0, c('noye'), 0.55, 'half'),
         (c('market'), c('jan85') - 0.5, 0.65, 'full'), (c('roadrage'), c('turns'), 0.5, 'half'), (c('y43') + 2, c('check') - 0.5, 0.5, 'half')]
for a, b, g, mode in pulse:
    t = a; i = 0
    while t < b:
        fade = min(1, (t - a) / 3, (b - t) / 2)
        if mode == 'sparse':
            if i % 2 == 0: placeS(mus, KICK, t, 0.55 * g * fade)
        else:
            if i % 1 == 0: placeS(mus, KICK, t, 0.6 * g * fade)
            if mode == 'full': placeS(mus, HAT, t + BEAT / 2, 0.16 * g * fade, 0.3)
            placeS(mus, TICK, t + BEAT * 0.25, 0.10 * g * fade, -0.4); placeS(mus, TICK, t + BEAT * 0.75, 0.07 * g * fade, 0.4)
        t += BEAT; i += 1
# curse: heavy low hits every two bars
t = c('turns') + 1
while t < c('bank') - 1:
    n = int(2.5 * SR); tt = np.arange(n) / SR
    hit = (np.sin(2 * np.pi * 41 * tt) * 0.8 + lp(noise(2.5), 200) * 0.25) * np.exp(-tt * 1.6)
    placeS(mus, hit, t, 0.55); t += BEAT * 8

# bell motif (D F E A) at chapter starts
def bell(f, d=3.0):
    n = int(d * SR); tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * tt) + 0.45 * np.sin(2 * np.pi * f * 2.76 * tt) * np.exp(-tt * 3) + 0.25 * np.sin(2 * np.pi * f * 5.4 * tt) * np.exp(-tt * 6)) * np.exp(-tt * 1.4)
MOTIF = [62, 65, 64, 69]
for k, at in enumerate([c('title') + 0.6, c('press'), c('noye'), c('money'), c('turns'), c('y43'), c('somewhere')]):
    for j, m in enumerate(MOTIF):
        placeS(mus, bell(m2f(m + (0 if k % 2 == 0 else -2))), at + j * BEAT * 0.75, 0.10, (-0.3, 0.2, -0.1, 0.3)[j])
# final resolve: D major chord swell under "rich / prison / dead" → end
for m in (50, 57, 62, 66, 69):
    n = int((DUR - c('rich')) * SR); tt = np.arange(n) / SR
    x = lp(2 * ((m2f(m) * tt) % 1) - 1, 900, 2) * env(n, 2.5, 1e9, 1.0, 3.0) * 0.05
    placeS(mus, x, c('rich'), 1.0, rng.uniform(-0.5, 0.5))

# ------------------------------------------------------------------ SFX
sfx = np.zeros((2, N))
def whoosh(d=0.6, lo=300, hi=4000):
    n = int(d * SR); x = noise(d); x = bp(x, lo, hi); tt = np.linspace(0, 1, n); return x * np.sin(np.pi * tt) ** 2
def thud(f=60, d=0.6, g=1.0):
    n = int(d * SR); tt = np.arange(n) / SR
    return g * (np.sin(2 * np.pi * (f * tt + 40 * (1 - np.exp(-tt * 25)) / 25)) * np.exp(-tt * 7) + lp(noise(d), 900) * np.exp(-tt * 30) * 0.6)
def stamp(): return mixs(thud(70, 0.5), bp(noise(0.08), 800, 3000) * env(int(0.08 * SR), 0.001, 0.02) * 0.8)
def clunk():
    n = int(1.4 * SR); tt = np.arange(n) / SR
    return (np.sin(2 * np.pi * 55 * tt) * np.exp(-tt * 4) + bp(noise(1.4), 150, 1200) * np.exp(-tt * 10) * 0.7 +
            sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * 6) * 0.15 for f in (310, 487, 733)))
def riser(d, f0=80, f1=900):
    n = int(d * SR); tt = np.arange(n) / SR; f = f0 * (f1 / f0) ** (tt / d)
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.4 + bp(noise(d), 500, 6000) * 0.3) * (tt / d) ** 2
def impact():
    n = int(4 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (36 * tt + 60 * (1 - np.exp(-tt * 12)) / 12)) * np.exp(-tt * 1.2) + lp(noise(4), 2500) * np.exp(-tt * 3) * 0.6
def pop_(): n = int(0.09 * SR); tt = np.arange(n) / SR; return np.sin(2 * np.pi * (900 - 2500 * tt) * tt) * np.exp(-tt * 45)
def zip_(d=0.35): n = int(d * SR); tt = np.arange(n) / SR; return bp(noise(d), 2000, 9000) * np.sin(np.pi * tt / d) * 0.6
def jet(d=6.0):
    n = int(d * SR); tt = np.linspace(0, 1, n); x = lp(noise(d), 900, 2) * 0.6 + bp(noise(d), 1500, 5000) * 0.15
    return x * np.exp(-((tt - 0.55) / 0.25) ** 2)
def heartbeat():  # noqa
    return mixs(thud(48, 0.35, 0.8), np.concatenate([np.zeros(int(0.22 * SR)), thud(44, 0.35, 0.55)]))
def mixs(*xs):
    o = np.zeros(max(len(x) for x in xs))
    for x in xs: o[:len(x)] += x
    return o
def clinks(k=6):
    o = np.zeros(int(1.6 * SR))
    for i in range(k):
        f = rng.uniform(2500, 5200); n = int(0.25 * SR); tt = np.arange(n) / SR; s = int(rng.uniform(0, 1.3) * SR)
        o[s:s + n] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 28) * rng.uniform(0.3, 0.8)
    return o
def sparkle():
    o = np.zeros(int(1.4 * SR))
    for i in range(9):
        f = m2f(86 + rng.integers(0, 10)); n = int(0.5 * SR); tt = np.arange(n) / SR; s = int(i * 0.09 * SR)
        o[s:s + n] += np.sin(2 * np.pi * f * tt) * np.exp(-tt * 9) * 0.4
    return o
def typer(d=1.2):
    o = np.zeros(int(d * SR)); t = 0.0
    while t < d - 0.05:
        s = int(t * SR); x = bp(noise(0.02), 1500, 6000) * env(int(0.02 * SR), 0.0005, 0.004); o[s:s + len(x)] += x; t += rng.uniform(0.06, 0.12)
    return o
def furnace(d):
    n = int(d * SR); tt = np.linspace(0, 1, n); x = lp(noise(d), 300, 2) * 1.2 + bp(noise(d), 400, 1800) * 0.25
    return x * np.clip(tt * 5, 0, 1) * np.clip((1 - tt) * 5, 0, 1)
def van(d=2.5):
    n = int(d * SR); tt = np.arange(n) / SR; f = 38 + 10 * tt
    x = (2 * ((np.cumsum(f) / SR) % 1) - 1); x = lp(x, 260, 3) + lp(noise(d), 500) * 0.3
    return x * np.exp(-tt * 1.1) * np.clip(tt * 6, 0, 1)

S = lambda x, at, g=1.0, pan=0.0: placeS(sfx, x, at, g, pan)
# S01
for i, ch in enumerate('0640'): S(pop_(), 0.35 + i * 0.06 + 0.5, 0.12, -0.5)
for i in range(10): S(pop_(), c('date') + i * 0.05 + 0.5, 0.08, -0.5)
S(jet(6.5), c('warehouse') - 2.0, 0.35, 0.4)
S(pop_(), c('warehouse'), 0.25)
# S02–S05
S(whoosh(0.5), c('six') - 0.15, 0.25, -0.6); S(pop_(), c('million'), 0.2, 0.6)
S(clunk(), c('vault') + 1.35, 0.6); S(riser(1.3, 120, 600), c('vault') + 0.1, 0.12)
S(thud(45, 1.4, 1.0), c('gold'), 0.7)
for i in range(14): S(TICK, c('n6800') + i * 0.07, 0.25, 0.5)
S(stamp(), c('t3'), 0.35); S(pop_(), c('takeall'), 0.2)
for i in range(18): S(TICK, c('m26') + i * 0.075, 0.25)
S(pop_(), c('today'), 0.2); S(stamp(), c('twoprison') + 0.3, 0.35)
S(riser(5.3, 60, 1400), c('decades'), 0.2)
for i in range(5): S(thud(90, 0.4, 0.5), c('decades') + 2.0 + i * 0.32, 0.25, rng.uniform(-0.5, 0.5))
S(impact(), c('title'), 0.75)
# S07 render R1: wind + distant jet
S(lp(noise(6), 700) * np.hanning(int(6 * SR)) * 0.5, c('estate'), 0.35); S(jet(6), c('estate') + 0.3, 0.3, -0.3)
# S08–S11
for k in ('unit7', 'secco', 'weekend', 'jm'): S(pop_(), c(k), 0.18, 0.3)
S(whoosh(0.9, 200, 3000), c('hk') - 0.1, 0.35, 0.5); S(zip_(0.8), c('hk') + 1.7, 0.2); S(whoosh(0.9, 200, 3000), c('didntknow') + 0.6, 0.35, -0.5)
S(zip_(0.3), c('didntknow') + 1.3, 0.25); S(riser(2.0, 100, 500), c('inside') - 1.4, 0.14)
S(whoosh(0.5), c('black') - 0.2, 0.25, -0.6)
for i in range(3): S(clinks(3)[: int(0.4 * SR)], c('keys') + 0.15 * i, 0.25, -0.3 + 0.3 * i)
S(zip_(0.5), c('bil'), 0.25); S(whoosh(0.5), c('robinson') - 0.3, 0.2, 0.6)
# S12 raid
for k in ('morning', 'tied', 'combos', 'petrol', 'vaultopen'): S(pop_(), c(k), 0.2)
t = c('terrified')
while t < c('vaultopen') - 0.3: S(heartbeat(), t, 0.45); t += 0.85
S(clunk(), c('vaultopen'), 0.6)
# S13 vault render + van
for k, g in (('inside3', 0.15), ('diamonds', 0.15)): S(pop_(), c(k), g)
S(van(3.0), c('van'), 0.35, 0.3)
# S14–S16
S(typer(1.0), c('press') + 0.1, 0.25); S(bp(noise(0.25), 1000, 8000) * env(int(0.25 * SR), 0.001, 0.05), c('press') + 1.1, 0.3)
S(pop_(), c('howknow'), 0.15); S(pop_(), c('answer'), 0.15)
S(stamp(), c('confessed'), 0.45); S(zip_(0.4), c('names'), 0.25); S(zip_(0.4), c('mcavoy') - 0.3, 0.25); S(stamp(), c('blackjail'), 0.35)
S(whoosh(1.0, 150, 2500), c('dec84'), 0.3); S(stamp(), c('y25'), 0.45, -0.4); S(stamp(), c('y25') + 0.35, 0.45, -0.3)
S(pop_(), c('gone'), 0.2); S(thud(55, 0.8), c('whohad'), 0.3)
# S17–S19
S(whoosh(0.6, 500, 6000), c('serial'), 0.25); S(pop_(), c('serial') + 0.4, 0.15); S(thud(50, 0.8), c('impossible'), 0.3); S(pop_(), c('change'), 0.2)
S(whoosh(1.0, 150, 2500), c('noye') - 0.1, 0.3)
S(furnace(c('market') - c('melted')), c('melted'), 0.35); S(clinks(8), c('copper') + 0.2, 0.3, -0.4)
for i in range(6): S(pop_(), c('market') + i * 0.12, 0.12)
S(sparkle(), c('jewellery'), 0.35)
# S20 money
S(whoosh(1.0, 150, 2500), c('money') + 0.1, 0.3); S(zip_(1.0), c('swiss') - 0.2, 0.25, 0.3); S(zip_(1.0), c('swiss') + 0.5, 0.2, 0.5)
S(pop_(), c('property') + 0.4, 0.18); S(stamp(), c('twelve'), 0.45)
# S21 officer: no SFX by design (only the tiles at the start)
for i in range(10): S(pop_(), c('jan85') + 0.5 + i * 0.05, 0.06, -0.5)
# S22–S23
S(stamp(), c('notguilty'), 0.45); S(stamp(), c('y86') + 1.4, 0.5); S(thud(50, 0.6), c('y14'), 0.35)
S(lp(noise(8), 400) * np.hanning(int(8 * SR)) * 0.6, c('roadrage'), 0.25)
S(stamp(), c('m25') + 0.9, 0.45)
# S24 curse
for k in ('wilson', 'urq', 'perry', 'francis', 'palmer'): S(thud(40, 1.2, 1.0), c(k) + 0.3, 0.45)
S(stamp(), c('cursename') - 0.95, 0.6); S(impact(), c('cursename') - 0.95, 0.35)
# S25–S28
S(bp(noise(0.5), 400, 3000) * np.hanning(int(0.5 * SR)), c('bank') + 0.3, 0.3); S(stamp(), c('collapsed') + 0.05, 0.45); S(pop_(), c('boe'), 0.2)
S(whoosh(1.0, 150, 2500), c('y43') - 0.2, 0.3)
for i in range(18): S(TICK, c('m16') - 0.3 + i * 0.07, 0.2, -0.4)
for i in range(18): S(TICK, c('m27') - 0.3 + i * 0.07, 0.2, 0.4)
S(thud(48, 1.0), c('neverrec'), 0.35); S(stamp(), c('four') + 0.4, 0.3)
S(sparkle(), c('somewhere') + 0.4, 0.25); S(sparkle(), c('rings'), 0.2)
for k in ('rich', 'prison'): S(pop_(), c(k), 0.2)
S(thud(45, 1.0), c('others') + 0.9, 0.4)
S(typer(1.8), c('question') - 0.4, 0.2)
S(impact(), c('end') + 0.2, 0.4)

# ------------------------------------------------------------------ VO + ducking + mix
vo, sr = sf.read(vo_path, always_2d=True); assert sr == SR, sr
vo = vo.mean(axis=1); vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
envv = np.sqrt(lp(vo ** 2, 6, 1).clip(0)); envv /= envv.max() + 1e-9
duck = 1 - 0.55 * np.clip(envv * 3.5, 0, 1); duck = lp(duck, 3, 1)
out = np.stack([vo, vo]) * 1.0 + mus * duck * 0.42 + sfx * 0.9
out /= np.abs(out).max() / 0.95
fade = np.clip((DUR - T) / 1.5, 0, 1); out *= fade
sf.write(out_path, out.T.astype(np.float32), SR, subtype='FLOAT')
print('ok', out.shape, round(float(np.abs(out).max()), 3))
