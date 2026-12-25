"""The quiet one, in numbers: hammer clear of the body, hammer on the nail and not in the wood, knee and feet on the ground."""
import sys, numpy as np, film2_sorrys as V, body_v12 as B, anim as A
from scipy.spatial.transform import Rotation as Rt
def seg(p, a, b):
    t = np.clip(((p - a) @ (b - a)) / max((b - a) @ (b - a), 1e-9), 0, 1); return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1), t
hz = np.linspace(-.075, .235, 40); hy = np.linspace(-.082, .066, 25); LOC = np.r_[np.c_[0 * hz, 0 * hz, hz], np.c_[0 * hy, hy, 0 * hy + .235]]; HR = np.r_[0 * hz + .0135, np.where(hy > .05, .023, .0185)]; J = {p: i for i, p in enumerate(B.PR)}
worst = {}
def low(n, v, f):
    if v < worst.get(n, (9, 0))[0]: worst[n] = (round(float(v), 4), int(f))
for u in ([int(x) for x in sys.argv[1:]] or [1, 2, 3, 4, 5, 6, 7, 8, 12]):
    s = V.unit(u); m = next(a for a in s["actors"] if a["name"] == ("friend" if u == 12 else "mender")); h = [p for p in s["props"] if p["kind"] == "hammer"]; worst = {}; hit = []
    for i, f in enumerate(s["F"]):
        a, b = m["a"][i], m["b"][i]; ends = lambda p: (a[J[p]], b[J[p]], B.R0[J[p]], B.R1[J[p]])
        if h:
            P = h[0]["p"][i] + LOC @ Rt.from_quat(np.roll(h[0]["q"][i], -1)).as_matrix().T
            for p in B.PR:
                x, y, r0, r1 = ends(p); d, t = seg(P, x, y); d = d - r0 - (r1 - r0) * t - HR
                if p == "hnL": continue
                if p == "faL": d = d[np.r_[hz, 9 + 0 * hy] > .10]
                low("hammer-" + (p if p in ("head", "neck", "torso") else p[:2] if p[:2] in ("ft", "sh", "th") else p), d.min(), f)
            if u != 12:
                o, R, PK = V.gate_pose(f); Q = (P - o) @ R; k = (Q[:, 0] > -.04) & (Q[:, 0] < .84) & (Q[:, 2] < 1.0) & (Q[:, 2] > 0); face = P[40 + 24]
                if k.any(): low("hammer-gate wood", (-.033 - Q[k, 1] - np.where(np.arange(65)[k] < 40, .0135, 0)).min(), f)
                nl = min(np.linalg.norm(face - (p + M @ np.array([0, -.0165, z]))) for p, M in PK.values() for z in V.NAIL_Z)
                hit.append(nl)
        if u == 12: continue
        gz = [min(a[J[p], 2] - B.R0[J[p]], b[J[p], 2] - B.R1[J[p]]) - V.g for p in ("shL", "ftL", "ftR")]; low("lowest point left leg", min(gz[:2]), f); low("lowest right foot", gz[2], f)
        if 61 <= f <= 645:
            low("knee gap(-)", -(a[J["shL"], 2] - B.R0[J["shL"]] - V.g), f); low("toe gap(-)", -gz[1], f)
            v1, v2 = a[J["thR"]] - b[J["thR"]], b[J["shR"]] - a[J["shR"]]; an = np.degrees(np.arccos(v1 @ v2 / np.linalg.norm(v1) / np.linalg.norm(v2))); low("front knee angle", an / 100, f)
        o, R, PK = V.gate_pose(f)
        for p in ("ftR", "shR", "hnR", "faR", "hnL", "faL", "uaR", "uaL", "head"):
            for q, rr in ((a[J[p]], B.R0[J[p]]), (b[J[p]], B.R1[J[p]])):
                L = (q - o) @ R
                if -.02 < L[0] < .82 and -.0 < L[2] < 1.0 + rr and f > 34: low("body-gate " + p, -.033 - L[1] - rr, f); 
        fr = m["fr"]
        for q in "LR": low("hand reach miss(-) " + q, -np.linalg.norm(fr["hand" + q][i] - fr["handtgt" + q][i]), f)
        for x in ("faR", "hnR", "uaR"):
            for t in np.linspace(0, 1, 9):
                d, tt = seg((a[J["faL"]] * (1 - t) + b[J["faL"]] * t)[None], a[J[x]], b[J[x]]); low("arm-arm", d[0] - .11, f)
    print("unit", u); [print("   %-26s %7.1f cm at %d" % (n, v * 100, f)) for n, (v, f) in worst.items()]
    if hit: hit = np.array(hit); F = s["F"]; print("   face to nail at hits (cm):", [(int(F[i]), round(hit[i] * 100, 2)) for i in range(1, len(hit) - 1) if hit[i] < .02 and hit[i] <= hit[i - 1] and hit[i] < hit[i + 1]][:12])
