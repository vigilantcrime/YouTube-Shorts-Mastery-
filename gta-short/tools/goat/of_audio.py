"""GOAT office-satire series: SFX only (no music), frame-locked via tools/goat/of_timing.json (dumped from src/goat/of).
usage: of_audio.py STORY_INDEX(1-10) OUT.wav"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *

D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'of_timing.json')))
idx = int(sys.argv[1]); S = D[idx - 1]
rng.bit_generator.advance(idx * 7907)
mx = Mix(S['dur'])
def M(*xs):
    n = max(len(x) for x in xs); out = np.zeros(n)
    for x in xs: out[:len(x)] += x
    return out
def env(d, r): t = tt(d); return np.minimum(1, t / 0.003) * np.exp(-t * r)
def thud(g=1.0): t = tt(0.35); return (lp(noise(0.35), 260) * np.exp(-t * 18) * 1.4 + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 16)) * 0.6 * g
def stamp(): t = tt(0.3); return M(thud(1.2), bp(noise(0.3), 800, 5000) * np.exp(-t * 60) * 0.8)
def paper(d=0.22): t = tt(d); return bp(noise(d), 1500, 8000) * np.sin(np.pi * t / d) * 0.45
def slide(d=0.3): t = tt(d); return bp(noise(d), 400, 3000) * np.sin(np.pi * t / d) * 0.4
def pop(f0=700, g=0.5): t = tt(0.14); f = f0 * (1 + 1.5 * np.exp(-t * 40)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 26) * g
def coin(m=88, g=1.0): t = tt(0.5); return ((np.sin(2 * np.pi * m2f(m) * t) + 0.5 * np.sin(2 * np.pi * m2f(m + 7) * t)) * np.exp(-t * 9) * 0.22 + hp(noise(0.5), 6000) * np.exp(-t * 60) * 0.15) * g
def ding(m=84, g=1.0): t = tt(1.0); return sum(np.sin(2 * np.pi * m2f(mm) * t) * np.exp(-t * (3 + k)) for k, mm in enumerate((m, m + 12, m + 19))) * 0.2 * g
def blip(m=72, d=0.12): t = tt(d); return np.sign(np.sin(2 * np.pi * m2f(m) * t)) * np.exp(-t * 25) * 0.1
def glitch_s():
    t = tt(0.4); x = np.sign(np.sin(2 * np.pi * (200 + 1800 * (np.floor(t * 40) % 7) / 7) * t)) * 0.18 * (rng.random(len(t)) > 0.35) + hp(noise(0.4), 3000) * 0.12
    return x * np.minimum(1, (0.4 - t) / 0.05)
def typing(d, rate=11, g=0.08):
    out = np.zeros(int(d * SR)); x = 0.0; r = np.random.default_rng(idx + int(d * 100))
    while x < d - 0.03:
        c = click(); i = int(x * SR); out[i:i + len(c)] += c[:len(out) - i] * g * r.uniform(0.6, 1.2); x += r.exponential(1 / rate) + 0.02
    return out
def steps(n=5, gap=0.32): return np.concatenate([np.concatenate([step(0.5), np.zeros(int(gap * SR))]) for _ in range(n)])
def sad(): t = tt(0.6); f = m2f(64) * (1 - 0.25 * t / 0.6); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 4) * 0.25
def no(): t = tt(0.35); return M(blip(60, 0.15), np.pad(blip(55, 0.18), (int(0.16 * SR), 0)))
def shock(): t = tt(0.5); f = 500 + 900 * t / 0.5; return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.5) * 0.12
def chair(): return M(creak(0.4) * 0.5, slide(0.3) * 0.6)
def door(): t = tt(0.6); return M(thud(0.8), bp(noise(0.6), 300, 2000) * np.exp(-t * 8) * 0.3)
def likes(): return M(*[np.pad(pop(900 + 90 * k, 0.25), (int(k * 0.06 * SR), 0)) for k in range(8)])
def likes_back(): return M(*[np.pad(coin(84 + (k % 5) * 3, 0.5), (int(k * 0.07 * SR), 0)) for k in range(14)])
def rise(): t = tt(0.5); return bp(noise(0.5), 500, 4000) * (t / 0.5) ** 2 * 0.4
def button(): return M(click() * 4, thud(0.5), np.pad(ding(91, 0.6), (int(0.04 * SR), 0)))
def stamp_hard(): return M(stamp(), impact(55, 0.8, 0.4) * 0.6)
def bag(): t = tt(0.4); return M(bp(noise(0.4), 300, 3000) * np.sin(np.pi * t / 0.4) * 0.4, coin(79, 0.3))
def sale(): return M(blip(84, 0.08), np.pad(blip(91, 0.1), (int(0.07 * SR), 0)))
def sale_weak(): return blip(72, 0.1) * 0.7
def double_take(): return M(whoosh(0.2, 600, 4000) * 0.4, np.pad(whoosh(0.2, 600, 4000) * 0.4, (int(0.18 * SR), 0)), np.pad(shock(), (int(0.3 * SR), 0)))
def bubble(): return M(pop(600, 0.4), np.pad(mutter(idx * 3, 0.5) * 0.6, (int(0.05 * SR), 0)))
def laptop_close(): return M(thud(0.5), click() * 3)
def laptop(): return M(creak(0.3) * 0.3, np.pad(ding(96, 0.25), (int(0.25 * SR), 0)))
def slap(): t = tt(0.25); x = bp(noise(0.25), 900, 7000) * np.exp(-t * 40) * 1.2; x[:int(0.003 * SR)] *= 3; return M(x, thud(0.6))
def clock_chime(): return M(ding(76, 0.8), np.pad(ding(72, 0.8), (int(0.35 * SR), 0)))
def folder(): return M(slide(0.25), np.pad(thud(0.5), (int(0.2 * SR), 0)))
def ping(): return M(ding(88, 0.6), np.pad(coin(91, 0.5), (int(0.08 * SR), 0)))
def mug(): t = tt(0.4); return M(thud(0.4), sum(np.sin(2 * np.pi * fq * t) * np.exp(-t * 14) for fq in (1900, 2700)) * 0.08)
def build(): return M(thud(0.4), bp(noise(0.3), 600, 3000) * np.exp(-tt(0.3) * 12) * 0.3)
def sanding(d): t = tt(d); return bp(noise(d), 1500, 7000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 2.3 * t))) * 0.12 * np.minimum(1, t / 0.2) * np.minimum(1, (d - t) / 0.3)
def block(): t = tt(0.2); return M(sum(np.sin(2 * np.pi * fq * t) * np.exp(-t * 30) for fq in (520, 880)) * 0.15, thud(0.3))
def ta_da(): return M(ding(79, 0.6), np.pad(ding(86, 0.7), (int(0.15 * SR), 0)))
def post(): return M(whoosh(0.3, 1500, 7000) * 0.5, np.pad(ding(91, 0.8), (int(0.2 * SR), 0)))
def card(): return M(paper(0.1) * 0.8, blip(79, 0.06) * 0.5)
def sigh(): t = tt(0.9); return bp(noise(0.9), 300, 1800) * np.sin(np.pi * t / 0.9) ** 2 * 0.25
def pause(): return np.zeros(10)
def lamp_dim(): t = tt(0.8); return np.sin(2 * np.pi * 120 * t) * 0.05 * np.exp(-t * 3)

LIB = {'stamp': (stamp, 0.8), 'slide': (slide, 0.6), 'drop': (thud, 0.5), 'coin_small': (lambda: coin(76, 0.5), 0.6), 'coin_big': (lambda: kaching() * 0.5, 0.7), 'pause': (pause, 0),
       'laptop': (laptop, 0.7), 'glitch': (glitch_s, 0.9), 'typing': (lambda: typing(3.2), 1.0), 'typing_late': (lambda: typing(6.0, 9, 0.06), 1.0), 'typing_fast': (lambda: typing(7.6, 18, 0.07), 1.0),
       'kaching': (lambda: kaching() * 0.6, 0.8), 'shock': (shock, 0.8), 'lamp_dim': (lamp_dim, 0.6), 'paper': (paper, 0.7), 'sad': (sad, 0.8), 'pat': (lambda: thud(0.4), 0.6), 'no': (no, 0.8),
       'chair': (chair, 0.7), 'steps': (lambda: steps(6), 0.9), 'door': (door, 0.6), 'shutter': (lambda: M(click() * 3, np.pad(click() * 3, (int(0.07 * SR), 0))), 0.8), 'swipe': (lambda: whoosh(0.25, 700, 5000), 0.5),
       'sticker': (lambda: M(paper(0.12), click() * 2), 0.7), 'likes': (likes, 0.7), 'rise': (rise, 0.6), 'button': (button, 0.9), 'stamp_hard': (stamp_hard, 1.0), 'likes_back': (likes_back, 0.8),
       'bag': (bag, 0.7), 'thud_soft': (lambda: thud(0.6), 0.6), 'sale': (sale, 0.6), 'sale_weak': (sale_weak, 0.6), 'double_take': (double_take, 0.8), 'power_down': (lambda: power_down(0.8) * 0.5, 0.6),
       'bubble': (bubble, 0.7), 'laptop_close': (laptop_close, 0.7), 'slap': (slap, 0.9), 'clock_chime': (clock_chime, 0.7), 'folder': (folder, 0.6), 'ping': (ping, 0.6), 'mug': (mug, 0.7),
       'build': (build, 0.6), 'whoosh': (lambda: whoosh(0.35, 500, 4000), 0.5), 'sanding': (lambda: sanding(9.0), 1.0), 'block': (block, 0.7), 'ta_da': (ta_da, 0.7), 'ding': (ding, 0.6), 'post': (post, 0.8),
       'card': (card, 0.6), 'sigh': (sigh, 0.8)}
# bed: room tone + lamp hum
d = fr(S['dur']); mx.S(lp(noise(d), 300) * 0.05 * np.minimum(1, tt(d) / 0.5), 0, 1.0, 0, 0.2); mx.S(hum(d, 50, 0.012), 0, 1.0, 0, 0.0)
for f0, name in S['sfx']:
    fn, g = LIB[name]; x = fn()
    if len(x) > 20: mx.S(x, fr(f0), g, 0.0, 0.25)
mx.write(sys.argv[2], duck=0.0)
