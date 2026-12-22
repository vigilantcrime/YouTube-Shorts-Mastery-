"""Hand speed report (relative to the chest): flags snaps > lim m/s.  python v2_speed.py"""
import re, sys
src = open("v2_strong_friend.py").read()
src = src[:src.index("# ------------------------------------------------------------------ build scene")]
exec(compile(src, "v2_strong_friend.py", "exec"), {"__name__": "x", "__file__": __file__.replace("v2_speed", "v2_strong_friend")}, G := {}) if False else None
G = {"__name__": "x", "__file__": __file__}
exec(compile(src, "v2_strong_friend.py", "exec"), G)
np = G["np"]; lim = float(sys.argv[1]) if len(sys.argv) > 1 else 2.2
for nm, r in G["res"].items():
    for k, ref in (("handL", "C"), ("handR", "C"), ("elbowL", "C"), ("elbowR", "C"), ("H", "P"), ("kneeL", "P"), ("kneeR", "P"), ("C", "P")):
        v = np.linalg.norm(np.diff(r[k] - r[ref], axis=0), axis=1) * 30
        l = lim if k[0] in "he" else (1.6 if k in ("H", "C") else 3.0)
        i = 0
        bad = np.where(v > l)[0]
        while len(bad):
            j = bad[0]; e = j
            while e + 1 in bad: e += 1
            print(f"{nm:4s} {k:7s} {j/30:.2f}-{(e+1)/30:.2f}s  max {v[j:e+1].max():.1f} m/s")
            bad = bad[bad > e]
# hands against the character's own head / torso while on screen
A = G["A"]
SHOW = {"ava": [(0, 6.56), (22.97, 30)], "leo": [(0, 2.34), (4.69, 12.18)], "kai": [(0, 2.34), (10.31, 16.4)], "max": [(0, 30)]}
for nm, r in G["res"].items():
    T = np.arange(len(r["H"])) / 30
    vis = np.any([(T >= a) & (T < b) for a, b in SHOW[nm]], axis=0)
    for sd in "LR":
        h = r["hand" + sd]
        ab = r["C"] - r["P"]
        u = np.clip(((h - r["P"]) * ab).sum(1) / (ab * ab).sum(1), 0, 1)
        for lab, d in (("own head", A.HEAD_R + A.R_HAND - np.linalg.norm(h - r["H"], axis=1)),
                       ("own torso", A.R_TORSO + A.R_HAND - np.linalg.norm(h - r["P"] - ab * u[:, None], axis=1))):
            b = np.where((d > 0.015) & vis)[0]
            if len(b): print(f"SELF {nm} hand{sd} in {lab}: {T[b[0]]:.2f}-{T[b[-1]]:.2f}s n={len(b)} max {100*d[b].max():.1f}cm at {T[b[d[b].argmax()]]:.2f}")
for nm, r in G["res"].items():
    y = r["T"]["yaw"][:, 0]
    for sd in "LR":
        fy = r["T"]["fyaw" + sd][:, 0]
        d = np.abs((fy - y + 180) % 360 - 180); w = np.abs(np.diff(fy)) * 30
        for lab, x, l in (("foot/body yaw gap", d, 75), ("foot spin deg/s", w, 700)):
            bad = np.where(x > l)[0]
            if len(bad): print(f"{nm} foot{sd} {lab}: {bad[0]/30:.2f}-{bad[-1]/30:.2f}s max {x.max():.0f}")
if len(sys.argv) > 2:
    nm, sd, a, b = sys.argv[2:6]; r = G["res"][nm]
    for i in range(int(float(a) * 30), int(float(b) * 30)):
        f = lambda v: "(" + ",".join(f"{x:6.3f}" for x in v) + ")"
        print(f"{i/30:.2f} P{f(r['P'][i])} knee-P{f(r['knee'+sd][i]-r['P'][i])} ank-P{f(r['ankle'+sd][i]-r['P'][i])} reach {float(np.ravel(r['legreach'+sd][i])[0]):.3f} hip_off {r['T']['hip_off'][i,2]:.3f} hip_h {r['T']['hip_h'][i,0]:.3f}")
