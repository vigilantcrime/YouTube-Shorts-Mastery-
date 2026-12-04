"""GOAT "escape the matrix" series: SFX only (the owner adds the trending music). Frame-locked to the EV tables in
src/goat/nv/r{1..5}.tsx, which are parsed straight from the source so audio and picture can't drift apart.
usage: nv_audio.py REEL(1-5) OUT.wav"""
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *

idx = int(sys.argv[1]); ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'goat', 'nv')
src = open(os.path.join(ROOT, f'r{idx}.tsx')).read()
E = {k: int(v) for k, v in re.findall(r'(\w+): (\d+)', re.search(r'export const EV%d = \{([^}]*)\}' % idx, src).group(1))}
DURF = int(re.search(r'export const DUR%d = (\d+)' % idx, src).group(1))
rng.bit_generator.advance(idx * 104729)
mx = Mix(DURF); D = fr(DURF)

def M(*xs):
    n = max(len(x) for x in xs); out = np.zeros(n)
    for x in xs: out[:len(x)] += x
    return out
def at(x, s): return np.pad(x, (int(s * SR), 0))
def fade(x, a=0.4, b=0.8): t = np.arange(len(x)) / SR; d = len(x) / SR; return x * np.minimum(1, t / a) * np.minimum(1, np.maximum(0, (d - t) / b))
def glide(f0, f1, d, g=0.2, wave=np.sin, vib=0.0):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d) * (1 + vib * np.sin(2 * np.pi * 6 * t)); return wave(2 * np.pi * np.cumsum(f) / SR) * g
def env(d, a=0.005, r=8.0): t = tt(d); return np.minimum(1, t / a) * np.exp(-t * r)
def pop(f0=700, g=0.5): t = tt(0.14); f = f0 * (1 + 1.5 * np.exp(-t * 40)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26) * g
def ding(m=84, g=1.0): t = tt(1.0); return sum(np.sin(2 * np.pi * m2f(mm) * t) * np.exp(-t * (3 + k)) for k, mm in enumerate((m, m + 12, m + 19))) * 0.2 * g
def splash(g=1.0, d=0.9): t = tt(d); return (lp(noise(d), 3500) * np.exp(-t * 5) * 0.8 + bp(noise(d), 1500, 7000) * np.exp(-t * 9) * 0.4 + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 14) * 0.6) * g
def waves(d, g=1.0): t = tt(d); return fade(lp(noise(d), 900) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.16 * t) ** 2) * 0.35 + hp(noise(d), 4000) * 0.03 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.16 * t)), 1.0, 1.0) * g
def breeze(d, lo=300, hi=1600, g=0.12): t = tt(d); return fade(bp(noise(d), lo, hi) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t + 1)), 1.0, 1.0) * g
def slip(): return M(glide(1400, 2600, 0.25, 0.08) * np.sin(np.pi * tt(0.25) / 0.25), at(whoosh(0.5, 300, 2500) * 0.4, 0.15))
def lights_on(): return M(click() * 5, at(power_up(0.6) * 0.6, 0.02), at(hum(1.2, 120, 0.02), 0.2))
def swim(d=2.0): return M(*[at(splash(0.14, 0.25), k * 0.33 + rng.uniform(0, 0.05)) for k in range(int(d / 0.33))])
def thud(g=1.0): t = tt(0.35); return (lp(noise(0.35), 260) * np.exp(-t * 18) * 1.4 + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 14)) * g
def tear(d=0.32): t = tt(d); x = bp(noise(d), 900, 6000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 70 * t * (1 + t)))) ; return x * np.sin(np.pi * t / d) ** 0.6 * 0.9
def heartbeat(a, b, r0=1.1, r1=2.2, g=0.9):
    t = a
    while t < b:
        u = (t - a) / max(1e-6, b - a); mx.S(M(kick(0.9), at(kick(0.6), 0.16)), t, g * (0.6 + 0.4 * u), 0, 0.05); t += 1 / mixr(r0, r1, u)
def mixr(a, b, u): return a + (b - a) * u
def steps(a, b, every, g=0.35, lo=500):
    t = a
    while t < b: mx.S(step(1.0) if lo == 500 else lp(step(1.0), lo), t, g * rng.uniform(0.75, 1.1), rng.uniform(-0.3, 0.3), 0.15); t += every
def awaken(f):  # the moment the red thing comes off: tear + rising shimmer + low swell
    mx.S(tear(), fr(f), 0.9, -0.05, 0.25); mx.S(shimmer(0.9), fr(f + 3), 0.7, 0.1, 0.6)
    t = tt(1.6); mx.S(lp(noise(1.6), 500) * (t / 1.6) ** 2 * np.exp(-np.maximum(0, t - 1.4) * 20) * 0.5, fr(f) - 1.2, 0.6, 0, 0.3)
    mx.S(np.sin(2 * np.pi * 55 * t) * np.exp(-t * 1.5) * 0.6, fr(f), 0.7, 0, 0.2)
def caption_types(lines):
    for at_f, txt in lines:
        for c in range(0, len(txt), 2): mx.S(click(), fr(at_f) + c / 1.35 / FPS, 0.06, -0.1, 0.0)
def tail(f): mx.S(tinnitus(3.0), fr(f), 0.35, 0, 0.2)

# shared bed: dark room tone under everything (the music goes on top)
mx.S(fade(drone(D, 41.2, 0.10), 0.3, 1.0), 0, 0.8, 0, 0.1)

if idx == 1:  # THE BUCKET
    mx.S(fade(breeze(D, 200, 900, 0.10), 0.3, 1.0), 0, 0.7, 0, 0.2)
    for k in range(5): mx.S(mutter(k * 31 + 7, 1.8), k * 2.2 + 0.3, 0.12, rng.uniform(-0.6, 0.6), 0.4)
    mx.S(grab(), fr(4), 0.6, 0.4); mx.S(grab(), fr(14), 0.5, 0.4); mx.S(whoosh(0.5, 200, 2000), fr(E['c0yank']), 0.5, 0.4); mx.S(thud(1.0), fr(E['c0land']), 0.8, 0.3)
    awaken(E['rip']); mx.S(thud(0.25), fr(84), 0.4, -0.1)
    steps(fr(E['run']), fr(E['jump']), 0.2, 0.4); mx.S(whoosh(0.4, 400, 3500), fr(E['jump']), 0.5, 0.3)
    for k, f in enumerate(range(E['jump'] + 12, E['lip'], 13)): mx.S(M(grab(), wood(0.3)), fr(f), 0.4, 0.35)
    for key in ('grabA', 'grabB', 'grabC'): mx.S(M(grab(), thud(0.5)), fr(E[key]), 0.8, 0.2)
    heartbeat(fr(E['grabA']), fr(E['yank']), 1.2, 2.6)
    mx.S(wood(0.7), fr(E['lip']), 0.6, 0.4); mx.S(creak(1.0), fr(E['lip']), 0.25, 0.3)
    mx.S(whoosh(0.8, 150, 2500), fr(E['yank']), 0.8, 0.2); mx.S(M(impact(44, 1.4, 0.5), thud(1.3)), fr(E['land']), 1.0, 0.1, 0.4)
    mx.S(click() * 6, fr(E['collarOn']), 0.6, 0); mx.S(power_down(1.2), fr(E['glowOff']), 0.25, 0, 0.3); tail(E['collarOn'] + 4)
    for k, f in enumerate(range(E['climb2'] + 20, DURF, 14)): mx.S(grab(), fr(f), 0.2, 0.5)
elif idx == 2:  # THE LINE
    steps(0.0, D, 0.55, 0.12, 400)
    door = hum(D, 120, 0.05); t = mx.T[:len(door)]; gate_ = np.where((t < fr(E['dark'])) | (t > fr(E['relight'])), 1.0, 0.0); mx.S(door * lp(gate_, 30), 0, 0.6, 0.4, 0.1)
    mx.S(creak(0.6), fr(E['collapse']), 0.3, 0.4); mx.S(M(thud(1.2), at(thud(0.5), 0.12)), fr(E['land']), 0.9, 0.4)
    mx.S(shh() * 0.6, fr(E['drop']), 0.5, -0.2); awaken(E['drop'] + 2)
    mx.S(grab(), fr(E['take']), 0.6, -0.3); mx.S(whoosh(0.35, 500, 3000), fr(E['refuse']), 0.6, -0.3); mx.S(grab() * 0.7, fr(E['refuse']), 0.5, -0.3)
    heartbeat(fr(E['take']), fr(E['away']), 1.0, 1.6, 0.6)
    t = E['away']
    while t < DURF: mx.S(step(0.9), fr(t), 0.3 * max(0.15, 1 - (t - E['away']) / 170), -0.3, 0.5); t += 15
    mx.S(M(power_down(1.4), plate() * 0.5, thud(0.8)), fr(E['dark']), 0.8, 0.4, 0.5); tail(E['dark'] + 6)
    mx.S(M(lights_on(), at(ding(76, 0.4), 0.3)), fr(E['relight']), 0.6, 0.4, 0.5)
elif idx == 3:  # THE WHEEL
    t = tt(D); bed = lp(noise(D), 220) * (0.6 + 0.4 * np.sin(2 * np.pi * (1.25 * 30 / 360) * 8 * t)) * 0.25; mx.S(fade(bed, 0.3, 1.0), 0, 0.8, 0, 0.1)
    for k in range(int(D / 1.2)): mx.S(creak(0.7), k * 1.2 + 0.2, 0.1, 0.1, 0.3)
    steps(0.0, D, 0.11, 0.1, 400)
    mx.S(M(thud(0.8), grab()), fr(E['trip']), 0.6, 0.2); mx.S(thud(1.2), fr(E['tripLand']), 0.8, 0.1); mx.S(thud(1.0), fr(E['trip2'] + 58), 0.6, 0.1)
    awaken(E['rip']); mx.S(slip(), fr(E['stop'] + 4), 0.6, -0.3); mx.S(whoosh(0.6, 200, 3000), fr(E['out']), 0.7, -0.3); mx.S(M(impact(46, 1.2, 0.4), thud(1.2)), fr(E['land']), 1.0, -0.4, 0.3)
    steps(fr(156), fr(E['grab']), 0.3, 0.4)
    mx.S(M(grab(), thud(0.6)), fr(E['grab']), 0.9, -0.1); heartbeat(fr(E['grab']), fr(E['heave']), 1.3, 2.6); mx.S(creak(1.6), fr(E['grab'] + 20), 0.35, 0)
    mx.S(whoosh(0.7, 200, 3500), fr(E['heave']), 0.8, -0.2); mx.S(thud(1.3), fr(E['yland']), 0.9, -0.4); mx.S(thud(0.9), fr(244), 0.6, -0.3)
    mx.S(M(pop(900, 0.6), shimmer(0.9)), fr(E['badgeOff']), 0.6, -0.3, 0.5); mx.S(grab() * 0.6, fr(E['help'] + 6), 0.4, -0.3)
elif idx == 4:  # THE STRINGS
    for k in range(0, DURF, 15): mx.S(M(wood(0.6), at(click() * 2, 0.01)), fr(k), 0.18, rng.uniform(-0.4, 0.4), 0.3)
    mx.S(fade(rope_creak(D) * 0.6, 0.3, 1.0), 0, 0.25, 0.5, 0.3)
    mx.S(glide(900, 1700, 0.5, 0.06), fr(E['resist']), 0.6, 0); mx.S(glide(1100, 2000, 0.4, 0.06), fr(56), 0.6, 0)
    for key in ('snap1', 'snap2', 'snap3'): mx.S(M(snap(), at(whoosh(0.4, 1500, 6000) * 0.4, 0.02)), fr(E[key]), 0.9, rng.uniform(-0.2, 0.2), 0.4)
    awaken(E['snap3']); mx.S(M(thud(1.2), at(thud(0.6), 0.1)), fr(84), 0.9, 0)
    mx.S(thud(1.0), fr(E['fall1'] + 4), 0.8, 0); heartbeat(fr(E['try1']), fr(E['stand']), 0.9, 1.5, 0.6)
    mx.S(shimmer(0.9), fr(E['stand']), 0.5, 0, 0.5)
    t = E['step']
    while t < DURF: mx.S(step(0.9), fr(t), 0.35 * max(0.2, 1 - (t - E['step']) / 200), -0.3, 0.4); t += int(mixr(22, 15, min(1, (t - E['step']) / 80)))
    mx.S(M(glide(700, 380, 0.5, 0.05), at(click() * 3, 0)), fr(E['slack']), 0.6, -0.2, 0.5)
elif idx == 5:  # THE RIVER
    t = tt(D); roar = lp(noise(D), 1800, 3) * 0.6 + bp(noise(D), 1500, 6000) * 0.25
    g = np.clip((t - fr(E['buds'])) / 0.25, 0, 1); muff = lp(roar, 300) * 0.5
    mx.S(fade(muff * (1 - g) * 0.6 + roar * (0.25 + 0.75 * g), 0.3, 1.0), 0, 0.9, 0.5, 0.2)
    # tinny music leaking from the earbuds until he pulls them out
    leak = sum(np.sign(np.sin(2 * np.pi * m2f(m) * t)) * ((t * 2 + k * 0.5) % 1 < 0.4) for k, m in enumerate((79, 83, 86)))
    mx.S(hp(leak, 2500) * 0.02 * (1 - g), 0, 1.0, -0.2, 0.1)
    mx.S(fade(waves(D, 0.6), 0.3, 1.0), 0, 0.5, -0.3, 0.3)
    for f in (41, 104, 330): mx.S(whoosh(0.7, 300, 3000), fr(f), 0.4, 0.6, 0.4)
    mx.S(click() * 4, fr(E['buds']), 0.5, -0.2); mx.S(splash(0.2, 0.3), fr(E['buds'] + 14), 0.4, -0.2); awaken(E['buds'] + 1)
    mx.S(splash(0.6, 0.8), fr(E['swim'] - 6), 0.6, -0.1); mx.S(swim(fr(E['rock'] - E['swim'])), fr(E['swim']), 0.7, -0.1, 0.2)
    mx.S(M(thud(1.0), splash(0.8, 0.8)), fr(E['bump']), 0.9, 0); heartbeat(fr(E['bump']), fr(E['climb']), 1.4, 2.6)
    mx.S(M(impact(50, 1.0, 0.6), splash(0.9, 0.9)), fr(E['rock']), 1.0, 0.3, 0.3); mx.S(splash(0.5, 0.6), fr(E['climb'] + 10), 0.5, 0.3)
    mx.S(shimmer(0.9), fr(E['stand']), 0.45, 0.3, 0.6); mx.S(whoosh(0.9, 200, 2500), fr(E['gone']), 0.6, 0.5, 0.5); tail(E['gone'] + 8)

lines = re.findall(r"\{text: (['\"])(.*?)\1, at: EV%d\.(\w+)\}" % idx, src)
caption_types([(E[k], txt) for _, txt, k in lines])
mx.write(sys.argv[2], duck=0.0)
