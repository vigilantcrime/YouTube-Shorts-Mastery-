"""Split an episode into N contiguous frame ranges for the render farm.
Boundaries snap to shot cuts when one is within SNAP frames (fewer duplicate
plates), otherwise a long shot is split (both halves share identical plates).
usage: python farm/plan.py out/v2/shots.json N   -> prints "f0,f1" per line"""
import sys, json
meta = json.load(open(sys.argv[1])); N = int(sys.argv[2])
fps, nf = meta["fps"], meta["nf"]
cuts = sorted({int(round(s["t0"] * fps)) + 1 for s in meta["shots"]} | {nf + 1})
SNAP = 30
bounds = [1]
for k in range(1, N):
    ideal = 1 + round(k * nf / N)
    near = min(cuts, key=lambda c: abs(c - ideal))
    b = near if abs(near - ideal) <= SNAP else ideal
    if b > bounds[-1]:
        bounds.append(b)
bounds.append(nf + 1)
for a, b in zip(bounds[:-1], bounds[1:]):
    print(f"{a},{b - 1}")
