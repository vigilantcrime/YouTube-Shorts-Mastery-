"""Which part of a frame changes with the new grip: python film2_patch_rects.py OLD_MODULE_DIR  -> farm/film2_rects.json"""
import sys, json, numpy as np
import film2_sorrys as V, body_v12 as B
sys.path.append(sys.argv[1]); import film2_sorrys_old as O
out = {}; UP = 45; DN = 80
def pts(sh, i, ch, fl, who="he"):
    ac = next(a for a in sh["actors"] if a["name"] == who); P = [(p, B.R0[j]) for j in ch for e in range(max(i - 1, 0), min(i + 2, sh["n"])) for p in (ac["a"][e, j], ac["b"][e, j])]
    P += [(p["p"][e] + p["d_"][e] * s, .09 if s > 0 else .03) for p in fl for e in range(max(i - 1, 0), min(i + 2, sh["n"])) for s in (V.ST0, V.ST1)]
    return [(V.project(sh, i, p), r) for p, r in P]
from mathutils import Quaternion, Vector
for f in list(range(1, 211)) + list(range(601, 718)):
    who = "mender" if 601 <= f < 706 else "he"; u = next(k for k, (a, b) in V.RANGE.items() if a <= f <= b); n, o = V.unit(u), O.unit(u); i = f - V.RANGE[u][0] + n.get("off", 0); h = [next(a for a in s["actors"] if a["name"] == who) for s in (n, o)]
    e = np.abs(h[0]["a"][i] - h[1]["a"][i]).max(1) + np.abs(h[0]["b"][i] - h[1]["b"][i]).max(1); ch = [j for j in range(15) if e[j] > .002]; fl = [], []
    for p, q in zip([p for p in n["props"] if p["kind"] in ("flower", "hammer")], [p for p in o["props"] if p["kind"] in ("flower", "hammer")]):
        if np.abs(p["p"][i] - q["p"][i]).max() + np.abs(p["q"][i] - q["q"][i]).max() > .002:
            for l, x in zip(fl, (p, q)): x["d_"] = np.array([Quaternion(z) @ Vector((0, 0, 1)) for z in x["q"]]); l.append(x)
    P = pts(n, i, ch, fl[0], who) + pts(o, i, ch, fl[1], who)
    if not P: continue
    R = [(q[0], q[1], r * 1920 * n["cam"]["lens"][i] / 36 / q[2]) for q, r in P]; b = [min(x - r for x, y, r in R) - UP, min(y - r for x, y, r in R) - UP, max(x + r for x, y, r in R) + UP, max(y + r for x, y, r in R) + DN]
    c = lambda v, m: int(np.clip(v, 0, m)); out[f] = [c(b[0] // 8 * 8, 1080), c(b[1] // 8 * 8, 1920), c(b[2] // 8 * 8 + 8, 1080), c(b[3] // 8 * 8 + 8, 1920)]
json.dump(out, open("farm/film2_rects.json", "w"), separators=(",", ":")); a = [(r[2] - r[0]) * (r[3] - r[1]) / 1080 / 1920 for r in out.values()]; print(len(out), "frames, share of the picture %.0f%%, most %.0f%%" % (100 * np.mean(a), 100 * max(a)), out[1], out[180])
