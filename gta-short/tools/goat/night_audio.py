"""GOAT night series: SFX only (no music; the owner adds music). Frame-locked to src/goat/tl/Night.tsx.
usage: night_audio.py STORY_INDEX(1-10) OUT.wav"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *

T = dict(L2=58, WIN1=186, YEARS=252, FLIP=288, A3L2=326, DAWN=405, A4L2=420, BUB=430, TW0=432, TW1=528, FALL=466, END_GHOST=538, END=570)
DUR = 615
PROPS = {3: 'mic', 9: 'charts', 10: 'ring'}
idx = int(sys.argv[1]); prop = PROPS.get(idx, 'laptop')
rng.bit_generator.advance(idx * 7919)  # each video gets its own random texture
mx = Mix(DUR)
LOW, MID, HERO = -0.35, 0.0, 0.3   # small pans: top room left, hero room right

# ---------- extra sounds ----------
def env(d, a=0.005, r=None):
    t = tt(d); return np.minimum(1, t / a) * (np.exp(-t * r) if r else np.sin(np.pi * t / d))
def err():  # negative "declined" blip, two falling tones
    t = tt(0.32); f = np.where(t < 0.13, 520, 330); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(f) / SR)
    return lp(x, 2600) * 0.32 * np.minimum(1, t / 0.004) * np.where(t < 0.13, 1, np.exp(-(t - 0.13) * 12)) * (np.abs(t - 0.13) > 0.012)
def swipe(): d = 0.12; return bp(noise(d), 1500, 6000) * env(d) * 0.25
def pop(f0=600): t = tt(0.14); f = f0 * (1 + 1.6 * np.exp(-t * 40)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28) * 0.6
def coin(m=88): t = tt(0.5); return (np.sin(2 * np.pi * m2f(m) * t) + 0.5 * np.sin(2 * np.pi * m2f(m + 7) * t)) * np.exp(-t * 9) * 0.22 + hp(noise(0.5), 6000) * np.exp(-t * 60) * 0.15
def ding(m=79): t = tt(1.4); return sum(np.sin(2 * np.pi * m2f(mm) * t) * np.exp(-t * (2.5 + k)) for k, mm in enumerate((m, m + 12, m + 19))) * 0.22
def notif(): return np.concatenate([ding(83)[:int(0.12 * SR)] * np.linspace(1, 0.8, int(0.12 * SR)), ding(88)])
def snore(d=1.6):
    t = tt(d); e = np.sin(np.pi * np.clip(t / (d * 0.55), 0, 1)) ** 2 * (t < d * 0.55)
    x = lp(noise(d), 260) * (1 + 0.8 * np.sin(2 * np.pi * 34 * t)) * e * 1.4
    ex = np.sin(np.pi * np.clip((t - d * 0.6) / (d * 0.4), 0, 1)) * (t > d * 0.6); return x + bp(noise(d), 500, 2500) * ex * 0.12
def rustle(d=0.6): return bp(noise(d), 400, 4500) * env(d) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 9 * tt(d)))) * 0.5
def thud(): t = tt(0.5); return (lp(noise(0.5), 300) * np.exp(-t * 18) * 1.6 + np.sin(2 * np.pi * 62 * t) * np.exp(-t * 14)) * 0.8
def spring(): t = tt(0.6); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 7) for f in (410, 655, 930)) * 0.06 * (1 + 0.5 * np.sin(2 * np.pi * 14 * t))
def alarm(d=0.9):
    t = tt(d); g = (np.sin(2 * np.pi * 18 * t) > 0)
    return (np.sin(2 * np.pi * 2350 * t) + 0.6 * np.sin(2 * np.pi * 3420 * t) + 0.3 * np.sin(2 * np.pi * 5200 * t)) * g * 0.12 * np.minimum(1, (d - t) / 0.05)
def cricket(): t = tt(0.22); return np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 30 * t) > 0.2) * np.sin(np.pi * t / 0.22) * 0.035
def bird(seed):
    r = np.random.default_rng(seed); out = []
    for _ in range(r.integers(2, 5)):
        d = r.uniform(0.05, 0.11); t = tt(d); f0 = r.uniform(2800, 4200); f = f0 + r.uniform(-1500, 1500) * t / d
        out += [np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * 0.05, np.zeros(int(r.uniform(0.03, 0.08) * SR))]
    return np.concatenate(out)
def sip(): d = 0.7; t = tt(d); return bp(noise(d), 700, 3200) * (0.5 + 0.5 * np.sin(2 * np.pi * 11 * t)) * env(d) * 0.28
def clink(): return plate() * 0.5
def shutter(): t = tt(0.16); return (bp(noise(0.16), 1500, 8000) * (np.exp(-t * 90) + 0.7 * np.exp(-np.maximum(0, t - 0.07) * 90) * (t > 0.07))) * 0.7
def flutter(d): t = tt(d); x = bp(noise(d), 900, 6000) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * (14 + 22 * t / d) * t))); return x * (t / d) ** 0.8 * 0.35
def riser(d): t = tt(d); f = 180 * np.exp(t / d * 2.2); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.10 + bp(noise(d), 800, 7000) * 0.12) * (t / d) ** 2
def tickfast(): t = tt(0.02); return bp(noise(0.02), 2500, 8000) * np.exp(-t * 260) * 0.8
def keys(a, b, rate=7.0, g=0.07, pan=HERO):
    r = np.random.default_rng(int(a * 100) + idx); x = fr(a)
    while x < fr(b):
        mx.S(click(), x, g * r.uniform(0.6, 1.1), pan, 0.08); x += r.exponential(1 / rate) + 0.03
        if r.random() < 0.06: mx.S(click(), x + 0.02, g * 1.4, pan, 0.08); x += 0.25  # space bar / pause

# ---------- night bed: air, crickets, a wall clock ----------
d_night = fr(T['DAWN'] + 10)
mx.S(lp(noise(d_night), 500) * 0.022 * np.minimum(1, tt(d_night) / 1.0) * np.minimum(1, (d_night - tt(d_night)) / 0.5), 0.0, 1.0, 0, 0.1)
mx.S(hum(fr(DUR), 50, 0.012), 0.0, 1.0, 0, 0.0)
for k in range(28):
    t0 = 0.4 + k * 0.48 + (0.12 if k % 3 == 1 else 0)
    if t0 < fr(T['DAWN']): mx.S(cricket(), t0, 1.0, -0.7 if k % 2 else 0.7, 0.4)
for f0 in range(0, T['YEARS'], 15): mx.S(tick(), fr(f0), 0.35 if (f0 // 15) % 2 == 0 else 0.25, 0.75, 0.1)
for f0 in range(T['FLIP'] + 15, T['DAWN'], 15): mx.S(tick(), fr(f0), 0.3, 0.75, 0.1)

# ---------- header: title builds ----------
mx.S(whoosh(0.5, 300, 4000), 0.0, 0.35, 0, 0.3); mx.S(pop(520), fr(4), 0.35, 0, 0.2)
mx.S(whoosh(0.4, 600, 5000), fr(T['L2'] - 6), 0.25, 0); mx.S(pop(760), fr(T['L2']), 0.3, 0, 0.2)

# ---------- top room: the phone never stops ----------
for f0 in range(6, T['DAWN'] + 4, 18): mx.S(swipe(), fr(f0), 0.7, LOW, 0.05)
for i in range(4):
    t0 = 18 + i * 52; mx.S(err(), fr(t0), 0.55, LOW, 0.15)

# ---------- middle room: asleep ----------
for k in range(8):
    t0 = 0.6 + k * 1.75
    if t0 + 1.6 < fr(T['DAWN'] + 8): mx.S(snore(1.6), t0, 0.32, MID, 0.15)
for f0 in [round(T['DAWN'] * k / 4) for k in (1, 2, 3)]: mx.S(coin(84), fr(f0), 0.18, MID, 0.2)

# ---------- hero room, night: the work ----------
if prop == 'mic':
    # headphone bleed: tight muffled loop he's recording to, plus his low muffled takes
    for b in range(int(fr(T['FLIP']) / (60 / 140))):
        t0 = 0.2 + b * 60 / 140
        if t0 > fr(T['FLIP'] - 4): break
        if 40 / 30 < t0 < 92 / 30 or 146 / 30 < t0 < 184 / 30: continue  # sip and stretch breaks
        mx.S(lp(kick(0.5), 500), t0, 0.35, HERO, 0.05) if b % 2 == 0 else mx.S(lp(snare(), 1200), t0, 0.12, HERO, 0.05)
        mx.S(lp(hat(), 4000), t0 + 30 / 140, 0.06, HERO, 0.0)
    for k, t0 in enumerate([0.9, 3.4, 4.2, 6.7]): mx.S(lp(mutter(900 + k * 13 + idx, 0.8), 900), t0, 0.22, HERO, 0.1)
else:
    for a, b in [(4, 38), (92, 144), (186 + 40, 280)]: keys(a, b)
    if prop == 'charts':
        for t0 in (60, 112, 130, 236, 262): mx.S(click(), fr(t0), 0.22, HERO, 0.1); mx.S(click(), fr(t0) + 0.09, 0.18, HERO, 0.1)
    if prop == 'ring':
        mx.S(power_up(0.6) * 0.4, 0.0, 0.4, HERO, 0.2)
        for t0 in (100, 124, 230, 268): mx.S(shutter(), fr(t0), 0.45, HERO, 0.2)
mx.S(sip(), fr(46), 0.8, HERO, 0.2); mx.S(clink(), fr(86), 0.25, HERO, 0.3)
mx.S(rustle(0.7), fr(146), 0.55, HERO, 0.2); mx.S(creak(0.6), fr(150), 0.35, HERO, 0.2); mx.S(rustle(0.5), fr(172), 0.35, HERO, 0.2)
# the first win
mx.S(ding(79), fr(T['WIN1']), 0.7, HERO, 0.6); mx.S(kaching(), fr(T['WIN1'] + 4), 0.55, HERO, 0.5); mx.S(shimmer(0.6), fr(T['WIN1']), 0.5, HERO, 0.6)

# ---------- 5 YEARS LATER: the clock spins ----------
mx.S(whoosh(0.7, 200, 3000), fr(T['YEARS'] - 8), 0.5, 0, 0.4); mx.S(impact(55, 0.6, 0.3), fr(T['YEARS']), 0.4, 0, 0.4)
x = fr(T['YEARS'] + 2); gap = 0.11
while x < fr(T['FLIP'] - 2): mx.S(tickfast(), x, 0.35, 0.75, 0.05); gap = max(0.028, gap * 0.9); x += gap
mx.S(riser(fr(T['FLIP'] - T['YEARS'])), fr(T['YEARS']), 0.7, 0, 0.4)
# the flip
mx.S(impact(40, 1.6, 0.25), fr(T['FLIP']), 0.85, HERO, 0.6); mx.S(shimmer(1.0), fr(T['FLIP']), 0.7, HERO, 0.8); mx.S(stab() * 0.6, fr(T['FLIP']), 0.5, 0, 0.5)
mx.S(whoosh(0.5, 500, 5000), fr(T['FLIP'] + 2), 0.3, 0); mx.S(pop(620), fr(T['FLIP'] + 6), 0.3, 0)
mx.S(pop(760), fr(T['A3L2']), 0.3, 0, 0.2)
# money keeps landing while he sleeps
for i in range(4): mx.S(coin(84 + [0, 4, 7, 12][i]), fr(T['FLIP'] + 14 + i * 30), 0.6, HERO, 0.4); mx.S(kaching(), fr(T['FLIP'] + 16 + i * 30), 0.22 + 0.04 * i, HERO, 0.4)
for f0 in range(T['FLIP'] + 8, T['DAWN'], 5): mx.S(tickfast(), fr(f0), 0.12, HERO + 0.2, 0.05)
for k in range(3): mx.S(snore(1.8) * 0.5, fr(T['FLIP'] + 40) + k * 1.9, 0.18, HERO, 0.2)

# ---------- 7 AM ----------
for k in range(3): mx.S(alarm(0.42), fr(T['DAWN']) + k * 0.5, 0.55, 0.6, 0.25)
mx.S(whoosh(0.5, 300, 3000), fr(T['DAWN'] - 4), 0.3, 0); mx.S(pop(520), fr(T['DAWN'] + 2), 0.3, 0); mx.S(pop(760), fr(T['A4L2']), 0.3, 0)
for k in range(10): mx.S(bird(idx * 100 + k), fr(T['DAWN'] + 8) + k * 1.4, 1.0, (-0.6, 0.6)[k % 2], 0.4)
mx.S(rustle(0.5), fr(T['DAWN'] + 4), 0.6, LOW, 0.2); mx.S(step(0.6), fr(T['DAWN'] + 13), 1.0, LOW)
mx.S(rustle(0.5), fr(T['DAWN'] + 8), 0.55, MID, 0.2); mx.S(step(0.6), fr(T['DAWN'] + 17), 1.0, MID)
mx.S(pop(880), fr(T['BUB']), 0.55, LOW, 0.3); mx.S(pop(700), fr(T['BUB'] + 8), 0.55, MID, 0.3)
# the cash tower
mx.S(impact(60, 0.5, 0.4), fr(T['TW0']), 0.5, HERO, 0.3)
mx.S(flutter(fr(T['TW1'] - T['TW0'])), fr(T['TW0']), 1.0, 0.45, 0.3)
mx.S(riser(fr(T['TW1'] - T['TW0'])), fr(T['TW0']), 0.6, 0.3, 0.4)
for k, f0 in enumerate(range(T['TW0'], T['TW1'], 3)): mx.S(coin(76 + (k // 4) % 24), fr(f0), 0.07 + 0.08 * k / 32, 0.45, 0.2)
mx.S(kaching(), fr(T['TW1']), 0.9, 0.45, 0.6); mx.S(impact(38, 1.8, 0.2), fr(T['TW1']), 0.75, 0.3, 0.6); mx.S(shimmer(1.2), fr(T['TW1']), 0.6, 0.45, 0.8)
# they drop; he sits up and checks his phone
mx.S(thud(), fr(T['FALL'] + 8), 0.7, LOW, 0.25); mx.S(spring(), fr(T['FALL'] + 8), 0.8, LOW, 0.3)
mx.S(thud(), fr(T['FALL'] + 14), 0.65, MID, 0.25); mx.S(spring(), fr(T['FALL'] + 14), 0.8, MID, 0.3)
mx.S(rustle(0.6), fr(T['FALL']), 0.45, HERO, 0.2); mx.S(notif(), fr(T['FALL'] + 20), 0.5, HERO, 0.4)

# ---------- the end ----------
mx.S(whoosh(0.8, 200, 2500), fr(T['END_GHOST']), 0.3, 0, 0.5)
mx.S(whoosh(0.6, 150, 2000), fr(T['END'] - 6), 0.4, 0, 0.5); mx.S(impact(36, 1.6, 0.1), fr(T['END']), 0.7, 0, 0.7)
mx.S(pop(560), fr(T['END'] + 4), 0.4, 0, 0.4); mx.S(shimmer(0.9), fr(T['END'] + 18), 0.6, 0, 0.8); mx.S(pop(840), fr(T['END'] + 18), 0.4, 0, 0.4)
mx.write(sys.argv[2])
