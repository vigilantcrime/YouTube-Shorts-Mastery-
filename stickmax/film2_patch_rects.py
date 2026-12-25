"""Which part of every frame differs from the version already drawn: python film2_patch_rects.py OLD_MODULE_DIR  -> farm/film2_rects.json"""
import sys, json, numpy as np
import film2_sorrys as V, body_v12 as B
sys.path.append(sys.argv[1]); import film2_sorrys_old as O
from scipy.spatial.transform import Rotation as Rt
SIDE_, UP, DN = 56, 48, 80; out = {}
EXT = dict(flower=[((0, 0, V.ST0), .02), ((0, 0, V.ST1), .10)], hammer=[((0, 0, -.08), .03), ((0, -.09, .235), .03), ((0, .07, .235), .03)], picket=[((0, 0, 0), .06), ((0, 0, 1), .06)], gframe=[((0, 0, 0), .05), ((.8, 0, 1), .05)], shard=[((0, 0, 0), .03)])
def body(s, ac, i, js): return [(p, B.R0[j]) for j in js for e in range(max(i - 1, 0), min(i + 2, s["n"])) for p in (ac["a"][e, j], ac["b"][e, j])]
def prop(s, p, i): return [(p["p"][e] + Rt.from_quat(np.roll(p["q"][e], -1)).as_matrix() @ np.array(v), r) for e in range(max(i - 1, 0), min(i + 2, s["n"])) for v, r in EXT[p["kind"]]]
for f in range(1, 811):
    u = next(k for k, (a, b) in V.RANGE.items() if a <= f <= b); n, o = V.unit(u), O.unit(u); i = f - V.RANGE[u][0] + n.get("off", 0); P = []
    for a in n["actors"]:
        b = next(x for x in o["actors"] if x["name"] == a["name"])
        if "vis" in a and not (a["vis"][i] or b["vis"][i]): continue
        d = np.abs(a["a"][i] - b["a"][i]).max(1) + np.abs(a["b"][i] - b["b"][i]).max(1); js = np.where(d > .002)[0]
        for s, x in ((n, a), (o, b)): P += body(s, x, i, js)
    assert len(n["props"]) == len(o["props"])
    for a, b in zip(n["props"], o["props"]):
        if not (a["vis"][i] or b["vis"][i]) or np.abs(a["p"][i] - b["p"][i]).max() + min(np.abs(a["q"][i] - b["q"][i]).max(), np.abs(a["q"][i] + b["q"][i]).max()) < .002: continue
        P += prop(n, a, i) + prop(o, b, i)
    if not P: continue
    R = [(q[0], q[1], r * 1920 * n["cam"]["lens"][i] / 36 / q[2]) for p, r in P for q in [V.project(n, i, p)]]; b = [min(x - r for x, y, r in R) - SIDE_, min(y - r for x, y, r in R) - UP, max(x + r for x, y, r in R) + SIDE_, max(y + r for x, y, r in R) + DN]
    c = lambda v, m: int(np.clip(v, 0, m)); r = [c(b[0] // 8 * 8, 1080), c(b[1] // 8 * 8, 1920), c(b[2] // 8 * 8 + 8, 1080), c(b[3] // 8 * 8 + 8, 1920)]
    out[f] = [0, 0, 1080, 1920] if u in (9, 10, 11) or (r[2] - r[0]) * (r[3] - r[1]) > .6 * 1080 * 1920 else r
json.dump(out, open("farm/film2_rects.json", "w"), separators=(",", ":")); ar = {f: (r[2] - r[0]) * (r[3] - r[1]) / 1080 / 1920 for f, r in out.items()}; fr = sorted(out); print(len(out), "frames; not:", [x for x in range(1, 811) if x not in out][:3], "sum", sum(ar.values())); print({k: (round(np.mean([ar.get(f, 0) for f in range(a, b + 1)]), 2)) for k, (a, b) in V.RANGE.items()}, fr[0])
