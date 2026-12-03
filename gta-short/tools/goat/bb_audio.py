"""GOAT "brick by brick" 3D series: SFX only (the owner adds music), frame-locked via tools/goat/bb_timing.json
(dumped from src/goat/bb with tools/goat/bb_dump.tsx). usage: bb_audio.py STORY_INDEX(1-10) OUT.wav"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *

D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bb_timing.json')))
idx = int(sys.argv[1]); S = D[idx - 1]
rng.bit_generator.advance(idx * 7919)
mx = Mix(S['dur']); DUR = fr(S['dur'])

def M(*xs):
    n = max(len(x) for x in xs); out = np.zeros(n)
    for x in xs: out[:len(x)] += x
    return out
def at(x, s): return np.pad(x, (int(s * SR), 0))
def fade(x, a=0.4, b=0.8): t = np.arange(len(x)) / SR; d = len(x) / SR; return x * np.minimum(1, t / a) * np.minimum(1, np.maximum(0, d - t) / b)
def glide(f0, f1, d, g=0.2, wave=np.sin, vib=0.0):
    t = tt(d); f = f0 * (f1 / f0) ** (t / d) * (1 + vib * np.sin(2 * np.pi * 6 * t)); return wave(2 * np.pi * np.cumsum(f) / SR) * g
def env(d, a=0.005, r=8.0): t = tt(d); return np.minimum(1, t / a) * np.exp(-t * r)
def thud(g=1.0): t = tt(0.35); return (lp(noise(0.35), 260) * np.exp(-t * 18) * 1.4 + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 16)) * 0.6 * g
def pop(f0=700, g=0.5): t = tt(0.14); f = f0 * (1 + 1.5 * np.exp(-t * 40)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26) * g
def coin(m=88, g=1.0): t = tt(0.5); return ((np.sin(2 * np.pi * m2f(m) * t) + 0.5 * np.sin(2 * np.pi * m2f(m + 7) * t)) * np.exp(-t * 9) * 0.22 + hp(noise(0.5), 6000) * np.exp(-t * 60) * 0.15) * g
def ding(m=84, g=1.0): t = tt(1.0); return sum(np.sin(2 * np.pi * m2f(mm) * t) * np.exp(-t * (3 + k)) for k, mm in enumerate((m, m + 12, m + 19))) * 0.2 * g
def blip(m=72, d=0.12): t = tt(d); return np.sign(np.sin(2 * np.pi * m2f(m) * t)) * np.exp(-t * 25) * 0.1
def glitch_s():
    t = tt(0.45); x = np.sign(np.sin(2 * np.pi * (200 + 1800 * (np.floor(t * 40) % 7) / 7) * t)) * 0.18 * (rng.random(len(t)) > 0.35) + hp(noise(0.45), 3000) * 0.12
    return x * np.minimum(1, (0.45 - t) / 0.05)
def bubble(): return M(pop(620, 0.4), at(mutter(idx * 3 + int(rng.integers(50)), 0.5) * 0.55, 0.05))
def react(): return M(*[at(mutter(int(rng.integers(1000)), 0.8) * 0.5, k * 0.07) for k in range(3)])
def gasp(): t = tt(0.6); return M(*[at(bp(noise(0.6), 700 + 200 * k, 3200) * np.sin(np.pi * t / 0.6) ** 1.5 * 0.35, k * 0.04) for k in range(3)])
def laugh(n=1, d=1.4):
    out = np.zeros(int(d * SR))
    for k in range(n):
        f0 = rng.uniform(180, 320); t = tt(d * 0.8); am = (np.sin(2 * np.pi * rng.uniform(5, 7) * t) > 0).astype(float)
        v = (np.sin(2 * np.pi * np.cumsum(f0 * (1 - 0.2 * t / d)) / SR) + 0.4 * bp(noise(d * 0.8), 600, 2500)) * am * np.exp(-t * 1.6) * 0.18
        s = int(rng.uniform(0, 0.15) * SR); out[s:s + len(v)] += v[:len(out) - s]
    return out
def scream(n=3, d=1.2):
    return M(*[at(glide(rng.uniform(700, 1000), rng.uniform(450, 600), d, 0.07, vib=0.04) * np.sin(np.pi * tt(d) / d) + bp(noise(d), 1500, 4000) * 0.05 * np.sin(np.pi * tt(d) / d), rng.uniform(0, 0.25)) for _ in range(n)])
def footsteps(d, rate, g=0.5, lo=500):
    out = np.zeros(int(d * SR))
    for _ in range(int(rate * d)):
        s = int(rng.uniform(0, max(0.01, d - 0.15)) * SR); c = lp(step(rng.uniform(0.4, 1.0)), lo * rng.uniform(0.8, 1.4)); out[s:s + len(c)] += c[:len(out) - s]
    return fade(out, 0.3, 0.6) * g
def splash(g=1.0, d=0.9): t = tt(d); return (lp(noise(d), 3500) * np.exp(-t * 5) * 0.8 + bp(noise(d), 1500, 7000) * np.exp(-t * 9) * 0.4 + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 14) * 0.6) * g
def waves(d, g=1.0): t = tt(d); return fade(lp(noise(d), 900) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.16 * t) ** 2) * 0.35 + hp(noise(d), 4000) * 0.03 * (0.5 + 0.5 * np.sin(2 * np.pi * 0.16 * t)), 1.0, 1.0) * g
def breeze(d, lo=300, hi=1600, g=0.12): t = tt(d); return fade(bp(noise(d), lo, hi) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.11 * t + 1)), 1.0, 1.0) * g
def chirps(d, n, lo=2500, hi=5200, g=0.05):
    out = np.zeros(int(d * SR))
    for _ in range(n):
        s = int(rng.uniform(0, d - 0.3) * SR); f0 = rng.uniform(lo, hi); c = M(*[at(glide(f0, f0 * rng.uniform(1.1, 1.5), 0.07, 1.0) * np.sin(np.pi * tt(0.07) / 0.07), k * 0.09) for k in range(int(rng.integers(2, 5)))]) * g
        out[s:s + len(c)] += c[:len(out) - s]
    return out
def crickets(d): t = tt(d); return fade(np.sin(2 * np.pi * 4600 * t) * (np.sin(2 * np.pi * 28 * t) > 0.3) * (np.sin(2 * np.pi * 0.9 * t) > -0.2) * 0.02, 1.0, 1.0)
def creak_n(d, f0=90, lo=400, hi=2200): n = int(d * SR); t = np.arange(n) / SR; f = f0 + 40 * np.sin(2 * np.pi * 1.3 * t); return bp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), lo, hi) * np.sin(np.pi * t / d) * 0.2
def siren(d=1.6): t = tt(d); f = np.where((t * 2.5) % 1 < 0.5, 880, 660); return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.09 * np.minimum(1, (d - t) / 0.2)
def horn(d=1.6, f0=82): t = tt(d); x = sum(np.sign(np.sin(2 * np.pi * f0 * h * t)) / h for h in (1, 1.5, 2)); return lp(x, 900) * 0.18 * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.3)
def sad_horn(): return np.concatenate([lp(np.sign(np.sin(2 * np.pi * np.cumsum(m2f(m) * (1 - (0.03 if k == 3 else 0) * tt(dd) / dd)) / SR)), 1500) * env(dd, 0.02, 1.5) * 0.12 for k, (m, dd) in enumerate([(55, 0.32), (54, 0.32), (53, 0.32), (52, 1.0)])])
def fanfare(): return M(*[at(M(ding(m, 0.7), lp(np.sign(np.sin(2 * np.pi * m2f(m - 12) * tt(0.5))), 2500) * env(0.5, 0.01, 3) * 0.07), k * 0.13) for k, m in enumerate((72, 76, 79, 84))])
def confetti(): return M(*[at(pop(rng.uniform(900, 2200), 0.12), rng.uniform(0, 0.8)) for _ in range(24)], fade(bp(noise(1.2), 2000, 8000) * 0.08, 0.05, 0.6))
def drumroll(d=2.4):
    x = np.zeros(int(d * SR)); t = np.arange(len(x)) / SR; s = 0.0
    while s < d - 0.1:
        c = snare()[:int(0.08 * SR)] * 0.25; i = int(s * SR); x[i:i + len(c)] += c[:len(x) - i]; s += 0.045
    return x * (0.4 + 0.6 * t / d)
def timelapse(d=2.6): t = tt(d); return M(bp(noise(d), 300, 5000) * (0.3 + 0.7 * np.sin(2 * np.pi * 3 * t * t / d) ** 2) * 0.25 * np.sin(np.pi * t / d), glide(200, 1600, d, 0.05) * np.sin(np.pi * t / d))
def ticks(d=2.6, rate=16): return M(*[at(tick() * 0.8, k / rate) for k in range(int(d * rate))])
def meow(): d = 0.7; t = tt(d); f = 520 + 380 * np.sin(np.pi * t / d) ** 0.7; x = sum(np.sin(2 * np.pi * np.cumsum(f * h) / SR) / h ** 1.3 for h in (1, 2, 3, 4)); return bp(x, 400, 4000) * np.sin(np.pi * t / d) ** 0.6 * 0.18
def growl(d=1.4): t = tt(d); return lp(noise(d) * (0.5 + 0.5 * np.sin(2 * np.pi * 34 * t)), 420, 3) * 1.6 * np.sin(np.pi * t / d) + np.sin(2 * np.pi * 55 * t) * 0.15 * np.sin(np.pi * t / d)
def yell(): return glide(330, 520, 0.9, 0.12, wave=lambda p: np.tanh(np.sin(p) * 3), vib=0.03) * np.sin(np.pi * tt(0.9) / 0.9) + bp(noise(0.9), 900, 3000) * 0.04 * np.sin(np.pi * tt(0.9) / 0.9)
def hop(): return M(glide(260, 620, 0.16, 0.18) * np.exp(-tt(0.16) * 6), whoosh(0.2, 600, 3500) * 0.3)
def slip(): return M(glide(1400, 2600, 0.25, 0.08) * np.sin(np.pi * tt(0.25) / 0.25), at(whoosh(0.5, 300, 2500) * 0.4, 0.15))
def sputter(): return M(*[at(lp(noise(0.08), 900) * np.exp(-tt(0.08) * 30) * rng.uniform(0.5, 1.2), s) for s in np.cumsum(rng.uniform(0.06, 0.22, 10))])
def launch(): t = tt(2.5); return M(rumble(2.5) * 0.7, bp(noise(2.5), 300, 5000) * (t / 2.5) ** 0.8 * np.exp(-np.maximum(0, t - 1.8) * 3) * 0.5)
def explosion(): return M(impact(36, 2.0, 0.9), at(debris(1.6) * 0.6, 0.1))
def crash(): return M(impact(48, 1.4, 0.7), at(debris(1.2) * 0.5, 0.05), wood(1.2))
def flag(): t = tt(1.0); return bp(noise(1.0), 400, 3000) * (0.5 + 0.5 * np.sin(2 * np.pi * 9 * t)) * np.sin(np.pi * t) * 0.3
def gate(): return M(plate() * 0.8, thud(1.1), at(creak_n(0.4, 140, 900, 4000), 0.02))
def lights_on(): return M(click() * 5, at(power_up(0.6) * 0.6, 0.02), at(hum(1.2, 120, 0.02), 0.2))
def motor(d=1.8): t = tt(d); f = 60 + 220 * (t / d) ** 1.5; return lp(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)), 1200) * 0.13 * np.minimum(1, t / 0.1) * np.minimum(1, (d - t) / 0.3)
def treadmill_bed(d): t = tt(d); return M(hum(d, 92, 0.03), fade(lp(noise(d), 180) * 0.15 * (0.6 + 0.4 * np.sin(2 * np.pi * 2.4 * t) ** 2), 0.5, 0.5), footsteps(d, 22, 0.25, 450))
def dolly(): t = tt(1.4); return M(glide(180, 900, 1.4, 0.06) * np.sin(np.pi * t / 1.4), whoosh(1.4, 200, 3000) * 0.5)
def digging(d=3.0): return M(*[at(M(bp(noise(0.25), 700, 4500) * np.exp(-tt(0.25) * 12) * 0.3, wood(0.4)), k * 0.42 + rng.uniform(0, 0.08)) for k in range(int(d / 0.42))])
def coins(n, span, base=84): return M(*[at(coin(base + int(rng.integers(0, 10)), 0.45), rng.uniform(0, span)) for _ in range(n)])
def paddle(d=1.6): return M(*[at(splash(0.18, 0.3), k * 0.4) for k in range(int(d / 0.4))])
def swim(d=2.0): return M(*[at(splash(0.14, 0.25), k * 0.33 + rng.uniform(0, 0.05)) for k in range(int(d / 0.33))])
def brick(): return M(wood(0.9), thud(0.4), at(click() * 2, 0.01))
def ice_step(): return M(step(0.7), hp(noise(0.12), 3000) * np.exp(-tt(0.12) * 40) * 0.25)
def ice_break(): return M(crack() * 1.5, at(crack() * 1.2, 0.08), impact(44, 1.2, 0.8) * 0.6, at(debris(1.0) * 0.4, 0.1), at(glass_ring(1.2), 0.05))
def ui_crack(): return M(crack() * 1.2, at(glass_ring(1.0) * 0.6, 0.02), at(thud(0.3), 0))
def end_hit(): return M(impact(45, 1.2, 0.3) * 0.8, at(shimmer(0.6), 0.05))
def reveal(): return M(shimmer(0.8), ding(84, 0.6))
def wave_build(): t = tt(1.2); return lp(noise(1.2), 700) * (t / 1.2) ** 2 * 0.9 + hp(noise(1.2), 3000) * (t / 1.2) ** 3 * 0.1
def wave_crash(): t = tt(2.6); return M(impact(40, 1.6, 0.4) * 0.6, lp(noise(2.6), 4000) * np.exp(-t * 1.3) * 0.7, hp(noise(2.6), 3000) * np.exp(-t * 2) * 0.15)

ONE = {
    'bubble': (bubble, 0.7), 'react': (react, 0.75), 'gasp': (gasp, 0.8), 'laugh': (lambda: laugh(1), 0.8), 'crowd_laugh': (lambda: laugh(7, 1.8), 0.85),
    'ui_tick': (lambda: tick() * 2, 0.6), 'ui_crack': (ui_crack, 0.8), 'end_hit': (end_hit, 0.9), 'glitch': (glitch_s, 0.8), 'whip': (lambda: whoosh(0.28, 800, 6500), 0.6),
    'whoosh': (lambda: whoosh(0.45, 500, 4000), 0.5), 'dolly_zoom': (dolly, 0.7), 'reveal': (reveal, 0.7), 'sign_flip': (lambda: M(whoosh(0.2, 900, 5000) * 0.4, at(wood(0.6), 0.15)), 0.7),
    'ice_step': (ice_step, 0.6), 'ice_creak': (lambda: creak_n(1.2, 140, 900, 4000) * 1.5, 0.7), 'ice_break': (ice_break, 1.0), 'splash': (lambda: splash(1.0), 0.9), 'splash_small': (lambda: splash(0.4, 0.5), 0.7),
    'digging': (digging, 0.8), 'shing': (lambda: M(shimmer(0.4), ding(91, 0.5)), 0.6), 'steps': (lambda: footsteps(2.0, 5, 0.9), 0.8), 'pop_big': (lambda: M(pop(300, 0.6), thud(0.6)), 0.8),
    'wood': (lambda: wood(1.0), 0.8), 'crowd_rush': (lambda: M(footsteps(2.5, 60, 0.6), react()), 0.9), 'coin': (lambda: coin(88, 1.0), 0.6), 'coin_fast': (lambda: coins(22, 2.0), 0.7),
    'coin_burst': (lambda: M(kaching() * 0.5, coins(16, 1.0, 88)), 0.8), 'drumroll': (drumroll, 0.8), 'door_creak': (lambda: creak(1.0), 0.7), 'sad_horn': (sad_horn, 0.8),
    'door_slam_open': (lambda: M(thud(1.2), whoosh(0.3, 300, 2500) * 0.4), 0.9), 'fanfare': (fanfare, 0.8), 'confetti': (confetti, 0.7), 'horn': (horn, 0.8), 'crash': (crash, 1.0),
    'creak_big': (lambda: creak(1.6) * 1.2, 0.8), 'swim': (swim, 0.7), 'brick': (brick, 0.7), 'beep': (lambda: blip(84, 0.12), 0.6), 'launch': (launch, 0.9), 'sputter': (sputter, 0.8),
    'alarm': (siren, 0.7), 'fall_whistle': (lambda: glide(1800, 500, 2.0, 0.08) * np.minimum(1, (2.0 - tt(2.0)) / 0.1), 0.7), 'explosion': (explosion, 1.0), 'flag': (flag, 0.6),
    'growl': (growl, 0.8), 'thunder': (thunder, 0.9), 'scream': (lambda: scream(3), 0.8), 'crowd_run': (lambda: M(footsteps(2.5, 50, 0.7), scream(4, 1.0) * 0.6), 0.9),
    'lights_on': (lights_on, 0.8), 'meow': (meow, 0.9), 'gate_slam': (gate, 0.9), 'paddle': (paddle, 0.6), 'wave_build': (wave_build, 0.8), 'wave_crash': (wave_crash, 1.0),
    'hop': (hop, 0.5), 'land': (lambda: thud(0.9), 0.7), 'slip': (slip, 0.7), 'motor_rev': (motor, 0.8), 'crowd_scream': (lambda: scream(7, 1.4), 0.9), 'yell': (yell, 0.8),
    'timelapse': (timelapse, 0.8), 'tick_fast': (ticks, 0.6), 'party': (lambda: M(crowd(3.5, 0.6), at(confetti() * 0.4, 0.3)), 0.6),
}
BED = {
    'amb_snow': lambda d: M(breeze(d, 300, 1500, 0.14), fade(hp(noise(d), 5000) * 0.01)),
    'amb_desert': lambda d: M(breeze(d, 200, 1100, 0.13), chirps(d, 3, 2000, 3000, 0.03)),
    'amb_studio': lambda d: M(fade(lp(noise(d), 400) * 0.06), crowd(d, 0.18)),
    'amb_ocean': lambda d: waves(d, 0.9), 'amb_beach': lambda d: M(waves(d, 1.0), chirps(d, 4, 1200, 2000, 0.03)),
    'amb_meadow': lambda d: M(breeze(d, 400, 2000, 0.08), chirps(d, 16)), 'amb_garden': lambda d: M(breeze(d, 400, 2000, 0.07), chirps(d, 14)),
    'amb_night': lambda d: M(breeze(d, 150, 900, 0.12), crickets(d)), 'amb_city': lambda d: M(fade(lp(noise(d), 160, 3) * 0.5), fade(bp(noise(d), 400, 1500) * 0.03)),
    'amb_jungle': lambda d: M(chirps(d, 26, 1800, 5500, 0.05), crickets(d) * 0.6, breeze(d, 300, 1500, 0.05)),
    'rain': lambda d: rain(d, 0.5), 'treadmill': treadmill_bed, 'waterfall': lambda d: fade(bp(noise(d), 200, 5000) * 0.22, 1.0, 1.0),
    'crowd_walk': lambda d: footsteps(d, 20, 0.35), 'surf_rumble': lambda d: fade(lp(noise(d), 220, 3) * 0.6, 1.0, 1.0),
}
missing = [n for _, n in S['sfx'] if n not in ONE and n not in BED]
if missing: raise SystemExit(f'missing SFX: {missing}')
for f0, name in S['sfx']:
    if name in BED: x = BED[name](DUR - fr(f0)); mx.S(x, fr(f0), 0.55, 0.0, 0.1)
    else: fn, g = ONE[name]; x = fn(); mx.S(x, fr(f0), g, float(rng.uniform(-0.2, 0.2)), 0.25)
mx.write(sys.argv[2], duck=0.0)
