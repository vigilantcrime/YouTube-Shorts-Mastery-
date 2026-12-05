"""Family series audio: sad piano bed + caption typing + wake shimmer + body hits, frame-locked to EV tables in src/fam/r{i}.tsx.
usage: audio.py REEL OUT.wav"""
import sys, os, re
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'goat'))
from sfx import *
i = int(sys.argv[1]); src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'src', 'fam', f'r{i}.tsx')).read()
E = {k: int(v) for k, v in re.findall(r'(\w+): (\d+)', re.search(r'export const EV%d = \{([^}]*)\}' % i, src).group(1))}
DURF = int(re.search(r'export const DUR%d = (\d+)' % i, src).group(1)); D = fr(DURF)
rng.bit_generator.advance(i * 7919); mx = Mix(DURF)
def thud(g=1.0): t = tt(0.35); return (lp(noise(0.35), 260) * np.exp(-t * 18) * 1.4 + np.sin(2 * np.pi * 75 * t) * np.exp(-t * 14)) * g
def tone(f0, d, g):
    t = tt(d); return sum(np.sin(2 * np.pi * f0 * k * t) / k ** 1.7 for k in range(1, 6)) * np.exp(-t * 1.4) * np.minimum(1, t * 300) * g
def pad(fs, d, g):
    t = tt(d); e = np.minimum(1, t / 1.2) * np.minimum(1, (d - t) / 1.2); return e * sum(np.sin(2 * np.pi * f * t * (1 + s)) for f in fs for s in (-.003, .003)) / len(fs) * g
roots = [57, 55, 53, 52, 50, 57, 55, 53, 52, 50][i - 1]
prog = [[0, 3, 7], [-4, 0, 3], [-9, -5, -2], [-2, 2, 5]]  # i  VI  III  VII (minor)
beat = 60 / 64 * 2; wake = E.get('wake', E['l2'])
k = 0; t0 = 0.0
while t0 < D - 0.5:
    c = [roots + x for x in prog[k % 4]]; lift = fr(wake) <= t0
    if lift: c = [x + (4 if j == 1 else 0) for j, x in enumerate(c)] if k % 2 == 0 else c
    mx.S(pad([m2f(x) for x in c], beat + 0.4, 1.0), t0, 0.05 + 0.03 * lift, 0, 0.5)
    for j, x in enumerate(c + [c[0] + 12]): mx.S(tone(m2f(x + 12), beat + 1.5, 1.0), t0 + j * beat / 4, 0.055, (j - 1.5) * 0.2, 0.5)
    k += 1; t0 += beat
mx.S(tone(m2f(roots + 24), 3.0, 1.0), fr(E['l2']), 0.12, 0, 0.6)
mx.S(shimmer(0.9), fr(wake), 0.5, 0, 0.6)
for key, v in E.items():
    if re.match(r'(stumble|kneel|drop|fall|collapse|sink|lie|slam|arrive)', key): mx.S(thud(0.7), fr(v), 0.5, 0, 0.3)
    if re.match(r'b\d', key): mx.S(thud(1.0), fr(v + 14), 0.7, 0.3, 0.3)
for txt, key in re.findall(r"\{text: '((?:[^'\\]|\\.)*)', at: E\.(\w+)\}", src):
    for c in range(0, len(txt), 2): mx.S(click(), fr(E[key]) + c / 1.35 / FPS, 0.05, -0.1, 0.0)
mx.write(sys.argv[2], duck=0.0)
