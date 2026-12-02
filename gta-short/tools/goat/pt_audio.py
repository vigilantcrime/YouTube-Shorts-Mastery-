"""GOAT split-screen series: SFX only (no music; the owner adds music). Frame-locked via tools/goat/pt_timing.json
(dumped from src/goat/pt). usage: pt_audio.py STORY_INDEX(1-10) OUT.wav"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sfx import *

D = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pt_timing.json')))
T = D['PT']; idx = int(sys.argv[1]); S = D['stories'][idx - 1]
rng.bit_generator.advance(idx * 104729)
mx = Mix(T['DUR'])
PL, PR = -0.45, 0.45

# ---------- small sound library ----------
def M(*xs):
    n = max(len(x) for x in xs); out = np.zeros(n)
    for x in xs: out[:len(x)] += x
    return out
def env(d, r=None): t = tt(d); return np.minimum(1, t / 0.004) * (np.exp(-t * r) if r else np.sin(np.pi * t / d))
def pop(f0=600, g=0.6): t = tt(0.14); f = f0 * (1 + 1.6 * np.exp(-t * 40)); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 28) * g
def gun(): t = tt(0.09); return bp(noise(0.09), 2000, 8000) * np.exp(-t * 90) * 0.8 + np.sin(2 * np.pi * 1800 * t) * np.exp(-t * 70) * 0.25  # price-gun click
def paper(d=0.18): return bp(noise(d), 1800, 9000) * env(d, 22) * 0.55
def rustle(d=0.35): t = tt(d); return bp(noise(d), 500, 5000) * np.sin(np.pi * t / d) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 13 * t))) * 0.5
def jingle():
    t = tt(0.6); return sum(np.sin(2 * np.pi * f * t) * np.exp(-np.maximum(0, t - 0.03 * i) * (9 + i * 3)) * (t >= 0.03 * i) for i, f in enumerate((2600, 3300, 4100, 5200))) * 0.08
def coin(m=88, g=1.0): t = tt(0.5); return ((np.sin(2 * np.pi * m2f(m) * t) + 0.5 * np.sin(2 * np.pi * m2f(m + 7) * t)) * np.exp(-t * 9) * 0.22 + hp(noise(0.5), 6000) * np.exp(-t * 60) * 0.15) * g
def ding(m=79, g=1.0): t = tt(1.2); return sum(np.sin(2 * np.pi * m2f(mm) * t) * np.exp(-t * (2.5 + k)) for k, mm in enumerate((m, m + 12, m + 19))) * 0.2 * g
def blip(m=84): t = tt(0.12); return np.sign(np.sin(2 * np.pi * m2f(m) * t)) * np.exp(-t * 30) * 0.12
def thud(g=1.0): t = tt(0.4); return (lp(noise(0.4), 300) * np.exp(-t * 20) * 1.4 + np.sin(2 * np.pi * 70 * t) * np.exp(-t * 16)) * 0.6 * g
def err(): t = tt(0.34); f = np.where(t < 0.14, 520, 330); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.5 + np.sin(2 * np.pi * np.cumsum(f) / SR); return lp(x, 2600) * 0.3 * np.minimum(1, t / 0.004) * np.where(t < 0.14, 1, np.exp(-(t - 0.14) * 12)) * (np.abs(t - 0.14) > 0.012)
def tickfast(): t = tt(0.02); return bp(noise(0.02), 2500, 8000) * np.exp(-t * 260) * 0.8
def clunk(): t = tt(0.6); return (lp(noise(0.6), 900) * np.exp(-t * 26) * 1.2 + np.sin(2 * np.pi * 95 * t) * np.exp(-t * 14) * 0.7) * 0.6
def lamp_hum(d): t = tt(d); return (np.sin(2 * np.pi * 120 * t) + 0.3 * np.sin(2 * np.pi * 240 * t)) * 0.012 * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4)
def riser(d): t = tt(d); return bp(noise(d), 600, 6000) * (t / d) ** 2 * 0.35
def swell(d): t = tt(d); return lp(noise(d), 1200) * np.sin(np.pi * t / d) * 0.25
def notif(): return np.concatenate([ding(83, 0.8)[:int(0.11 * SR)], ding(88, 0.8)])
def door(): t = tt(0.9); return M(bp(noise(0.9), 200, 1400) * np.exp(-t * 6) * 0.4, ding(91, 0.5)[:len(t)] * 0.6)
def till(): return kaching() * 0.6
def engine(d, f0=48): t = tt(d); x = M(np.sign(np.sin(2 * np.pi * f0 * t + 2 * np.sin(2 * np.pi * 7 * t))) * 0.3, lp(noise(d), 300) * 0.6); return lp(x, 600) * np.minimum(1, t / 0.4) * np.minimum(1, (d - t) / 0.4) * 0.5
def reverse_beep(d): t = tt(d); return np.sin(2 * np.pi * 1050 * t) * (np.sin(2 * np.pi * 1.6 * t) > 0) * 0.07
def chainclank():
    p = plate(); x = np.zeros(int(0.35 * SR) + len(p))
    for k in range(5): i = int(k * 0.07 * SR); x[i:i + len(p)] += p * (0.6 - k * 0.08)
    return x
def hydraulic(d=0.9): t = tt(d); f = 180 + 140 * t / d; return (np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.08 + bp(noise(d), 800, 3000) * 0.1) * np.sin(np.pi * t / d)
def chirp2(): t = tt(0.4); return np.sin(2 * np.pi * 2200 * t) * ((t < 0.08) | ((t > 0.16) & (t < 0.24))) * 0.12
def clap_board(): t = tt(0.25); x = bp(noise(0.25), 900, 7000) * np.exp(-t * 45) * 1.3; x[:int(0.003 * SR)] *= 3; return x
def shutter(): t = tt(0.16); return bp(noise(0.16), 1500, 8000) * (np.exp(-t * 90) + 0.7 * np.exp(-np.maximum(0, t - 0.07) * 90) * (t > 0.07)) * 0.7
def glitch(): t = tt(0.25); return (np.sign(np.sin(2 * np.pi * (300 + 900 * rng.random()) * t)) * (rng.random(len(t)) > 0.5) * 0.12 + hp(noise(0.25), 3000) * 0.1) * np.exp(-t * 8)
def dig(): t = tt(0.5); return bp(noise(0.5), 300, 2500) * (np.abs(np.sin(2 * np.pi * 3 * t)) ** 3) * 0.6
def grow(d=3.0): t = tt(d); return (lp(noise(d), 500) * 0.25 + bp(noise(d), 2000, 7000) * 0.06 * (t / d)) * np.sin(np.pi * t / d)
def leaves(d=1.0): t = tt(d); return bp(noise(d), 2500, 9000) * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * t)) * np.sin(np.pi * t / d) * 0.25
def cheer(d=2.4): return M(crowd(d, 0.6), applause(d, 0.5))
def stamp(): return M(thud(1.4), clap_board() * 0.4)
def stinger(): t = tt(1.2); return np.tanh(sum(np.sign(np.sin(2 * np.pi * m2f(m) * t)) for m in (55, 59, 62)) * 0.6) * np.exp(-t * 2.2) * 0.25
def snap(): t = tt(0.3); x = bp(noise(0.3), 1200, 8000) * np.exp(-t * 35); x[:int(0.003 * SR)] *= 4; return x * 0.8
def pin(): return M(gun() * 0.8, ding(86, 0.5))
def waves(d): t = tt(d); return lp(noise(d), 700) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.18 * t) ** 2) * 0.22 * np.minimum(1, t / 1.0)
def traffic(d): t = tt(d); return lp(noise(d), 400) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * t)) * 0.18 * np.minimum(1, t / 1.0)
def room(d): t = tt(d); return M(lp(noise(d), 250) * 0.08 * np.minimum(1, t / 1.0), hum(d, 50, 0.01))

AMB = {'spends_vs_builds': traffic, 'leased_vs_owned': traffic, 'wears_vs_uses': traffic, 'followers_vs_customers': room, 'gambles_vs_invests': traffic,
       'scrolled_vs_skilled': room, 'eats_out_vs_preps': room, 'flexes_vs_funds': waves, 'talks_vs_ships': room, 'courses_vs_clients': room}

# ---------- act 1: two spotlights clunk on, the hum of the stage ----------
mx.S(clunk(), fr(1), 0.7, PL, 0.5); mx.S(clunk(), fr(6), 0.7, PR, 0.5)
mx.S(lamp_hum(fr(T['ENV1'])), 0, 1.0, 0, 0.1)
mx.S(lp(noise(fr(T['ENV1'])), 200) * 0.05, 0, 1.0, 0, 0.2)

KIND = {
    'tag': lambda g: M(gun() * 0.8, pop(700 if g else 520, 0.35)),
    'bag': lambda g: M(rustle(0.32), pop(560, 0.3)),
    'bill': lambda g: M(paper(0.2), pop(480, 0.25)), 'slip': lambda g: M(paper(0.2), pop(440, 0.25)), 'pass': lambda g: M(paper(0.22), pop(600, 0.25)), 'cert': lambda g: M(paper(0.26), pop(520, 0.25)),
    'card': lambda g: M(blip(86 if g else 72), pop(660 if g else 480, 0.3)), 'bubble': lambda g: M(blip(77), pop(620, 0.35)), 'badge': lambda g: M(coin(84, 0.7), pop(720, 0.25)),
    'note': lambda g: M(ding(88 if g else 76, 0.45), pop(800, 0.2)), 'chain': lambda g: jingle() * 1.6, 'watch': lambda g: M(jingle(), gun() * 0.4),
    'box': lambda g: M(thud(0.6), paper(0.12) * 0.5), 'jar': lambda g: coin(79, 0.6), 'phone': lambda g: gun() * 0.5, 'camera': lambda g: shutter() * 0.7, 'mic': lambda g: M(thud(0.3), gun() * 0.3),
    'lamp': lambda g: M(gun() * 0.4, ding(95, 0.2)), 'food': lambda g: M(rustle(0.3), paper(0.1)), 'cup': lambda g: M(pop(900, 0.3), paper(0.08)), 'envelope': lambda g: M(whoosh(0.3, 1500, 7000) * 0.4, paper(0.12)),
}
for sd, pan in (('L', PL), ('R', PR)):
    for it in S[sd]['items']:
        t0 = fr(it['at']); mx.S(KIND[it['kind']](it['good']), t0, 0.75, pan, 0.25)
        mx.S(shimmer(0.25) * 0.5, t0 + 0.02, 0.4, pan, 0.4)
        if it['v']:
            for k in range(4): mx.S(tickfast(), t0 + 0.05 + k * 0.06, 0.25, pan * 0.6, 0.05)
            if it['good']: mx.S(coin(91, 0.6), t0 + 0.28, 0.45, pan, 0.3)
        if it['kind'] == 'slip': mx.S(err() * 0.5, t0 + 0.42, 0.5, pan, 0.2)

# ---------- act 2: walk off, camera pulls back, their worlds switch on ----------
mx.S(whoosh(1.4, 120, 2400), fr(T['CAM0']), 0.3, 0, 0.5); mx.S(riser(fr(T['ENV1'] - T['CAM0'])), fr(T['CAM0']), 0.2, 0, 0.4)
for sd, pan in (('L', PL), ('R', PR)):
    for k in range(S[sd]['steps']): mx.S(step(0.55), fr(T['WALK'] + k * 10 + 11), 1.0, pan, 0.2)
mx.S(power_up(1.2) * 0.5, fr(T['ENV0']), 0.3, 0, 0.4); mx.S(swell(2.2), fr(T['ENV0']), 0.3, 0, 0.5)
amb_d = fr(T['DUR'] - T['ENV0'])
mx.S(AMB[S['id']](amb_d) * np.minimum(1, tt(amb_d) / 1.2), fr(T['ENV0']), 0.55, 0, 0.3)

# ---------- act 3: the verdict, the message, the payoff ----------
mx.S(M(thud(1.3), stab() * 0.25), fr(T['COLOR']), 0.75, PL, 0.6); mx.S(M(ding(84, 1.0), shimmer(0.8) * 0.6), fr(T['COLOR'] + 2), 0.7, PR, 0.7)
for a, txt in ((T['CAP1'], S['cap'][0]), (T['CAP2'], S['cap'][1])):
    for c in range(0, len(txt), 2):
        if txt[c] != ' ': mx.S(click(), fr(a) + c / 1.5 / 30, 0.09, 0, 0.0)
PAY = {
    'door': lambda: door(), 'till': lambda: till(), 'truck': lambda: M(engine(2.4), reverse_beep(2.0)), 'chain': lambda: chainclank(), 'lift': lambda: hydraulic(),
    'truckoff': lambda: engine(2.0, 60) * 1.2, 'steps': lambda: np.concatenate([np.concatenate([step(0.4), np.zeros(int(0.26 * SR))]) for _ in range(5)]), 'vanbeep': lambda: chirp2(),
    'clap': lambda: clap_board(), 'hand': lambda: rustle(0.25), 'shutter': lambda: shutter(), 'glitch': lambda: np.concatenate([glitch() for _ in range(6)]), 'error': lambda: err(),
    'dig': lambda: np.concatenate([dig(), dig()]), 'grow': lambda: grow(3.0), 'coins': lambda: M(*[np.pad(coin(84 + 3 * k, 0.6), (int(k * 0.11 * SR), 0)) for k in range(10)]),
    'shuffle': lambda: np.concatenate([np.concatenate([step(0.35), np.zeros(int(0.12 * SR))]) for _ in range(6)]), 'chair': lambda: M(creak(0.5) * 0.6, thud(0.4)), 'ding': lambda: ding(84),
    'run': lambda: np.concatenate([np.concatenate([step(0.7), np.zeros(int(0.12 * SR))]) for _ in range(8)]), 'tape': lambda: snap(), 'cheer': lambda: cheer(2.6), 'notif': lambda: notif(),
    'ping': lambda: M(notif() * 0.8, coin(91, 0.7)), 'stamp': lambda: stamp(), 'sag': lambda: M(rustle(0.5), thud(0.3)), 'stinger': lambda: stinger(), 'till_bad': lambda: M(till() * 0.7, err() * 0.4), 'pin': lambda: pin(),
}
SIDE = {'leased_vs_owned': {'truck': PL, 'chain': PL, 'lift': PL, 'truckoff': PL, 'steps': PR, 'vanbeep': PR}, 'wears_vs_uses': {'clap': PR, 'hand': PL, 'till': PL, 'shutter': PR},
        'followers_vs_customers': {'glitch': PL, 'error': PL, 'till': PR}, 'gambles_vs_invests': {'dig': PR, 'grow': PR, 'coins': PR}, 'scrolled_vs_skilled': {'door': -0.1, 'shuffle': PL, 'chair': PR, 'ding': PR},
        'eats_out_vs_preps': {'run': PR, 'tape': PR, 'cheer': PR, 'notif': PL}, 'flexes_vs_funds': {'error': PL, 'notif': PL, 'ping': PR}, 'talks_vs_ships': {'stamp': PR, 'cheer': PR, 'sag': PL},
        'courses_vs_clients': {'stinger': PL, 'till_bad': PL, 'pin': PR}, 'spends_vs_builds': {'door': PR, 'till': PR}}
for f0, name in S['sfx']:
    pan = SIDE.get(S['id'], {}).get(name, 0.0)
    mx.S(PAY[name](), fr(f0), 1.1, pan, 0.35)
if S['id'] == 'gambles_vs_invests': mx.S(leaves(2.6), fr(320), 0.8, PR, 0.4)
if S['id'] == 'eats_out_vs_preps': mx.S(cheer(3.0) * 0.4, fr(292), 0.5, PR, 0.4)
if S['id'] == 'talks_vs_ships': mx.S(cheer(3.2), fr(306), 0.6, PR, 0.4)
mx.S(swell(1.6), fr(T['OUT0'] - 20), 0.4, 0, 0.6)
mx.write(sys.argv[2])
