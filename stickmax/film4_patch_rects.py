"""Which part of every frame has to be drawn again: python film4_patch_rects.py OLD_MODULE_DIR  -> farm/film4_rects.json"""
import sys, json, numpy as np
import film4_year as V, body_v12 as B
sys.path.append(sys.argv[1]); import film4_year_v1 as O
out = {}; X, Y = lambda v: int(np.clip(v, 0, 1080)), lambda v: int(np.clip(v, 0, 1920))
def box(sh, i, ac, bones=range(15), m=26):
    b = [1e9, 1e9, -1e9, -1e9]
    for j in bones:
        for p in (ac["a"][i, j], ac["b"][i, j]):
            q = V.project(sh, i, p); r = B.R0[j] * 1920 * sh["cam"]["lens"][i] / 36 / q[2] + m; b = [min(b[0], q[0] - r), min(b[1], q[1] - r), max(b[2], q[0] + r), max(b[3], q[1] + r)]
    return b
U = lambda a, b: [min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3])]
area = lambda b: max(0, min(b[2], 1080) - max(b[0], 0)) * max(0, min(b[3], 1920) - max(b[1], 0))
for f in list(range(1, 623)) + list(range(659, 811)):
    u, i = V.where(f); n, o = V.unit(u), O.unit(u); get = lambda s, k: next((a for a in s["actors"] if a["name"] == k), None); up = [j for j, k in enumerate(B.PR) if k[:2] not in ("th", "sh", "ft")]
    R = []
    for ac in n["actors"]:
        k = ac["name"]; q = get(o, k); e = np.abs(ac["a"][i] - q["a"][i]).max(1) + np.abs(ac["b"][i] - q["b"][i]).max(1); ch = [j for j in range(15) if e[j] > .002]
        if ch: R.append(U(box(n, i, ac, ch, 34), box(o, i, q, ch, 34)))
    done = False
    while not done:                                                 # join boxes when one is cheaper than two
        done = True
        for a in range(len(R)):
            for c in range(a + 1, len(R)):
                if area(U(R[a], R[c])) <= 1.12 * (area(R[a]) + area(R[c])) + 12000 or not (R[a][2] < R[c][0] or R[c][2] < R[a][0] or R[a][3] < R[c][1] or R[c][3] < R[a][1]):
                    R[a] = U(R[a], R[c]); del R[c]; done = False; break
            if not done: break
    if R: out[f] = [[X(b[0] // 8 * 8), Y(b[1] // 8 * 8), X(b[2] // 8 * 8 + 8), Y(b[3] // 8 * 8 + 8)] for b in R if area(b) > 0]
json.dump(out, open("farm/film4_rects.json", "w"), separators=(",", ":"))
for u, (a, b) in V.RANGE.items():
    fr = [f for f in range(a, b + 1) if f in out]
    if fr: print(u, "share of the frame %.0f%%" % (100 * np.mean([sum(area(r) for r in out[f]) / 1080 / 1920 for f in fr])), "pieces", max(len(out[f]) for f in fr), out[fr[len(fr) // 2]])
