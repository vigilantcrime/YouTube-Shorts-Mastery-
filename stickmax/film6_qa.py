"""Motion checks of film 6 before anything is rendered: sliding feet, jerks, hands through the glass, bodies through each other, hands that miss, heads cut by the frame, the score."""
import sys, numpy as np
import film6_story as V, body_v12 as B, anim as A
bad = 0
def rep(*a):
    global bad; bad += 1; print("  FAULT", *a)
ft = [B.PR.index("ftL"), B.PR.index("ftR")]; hn = [B.PR.index("hnL"), B.PR.index("hnR")]; LEG = np.array([B.PR[k % 15][:2] in ('ft', 'sh', 'th') for k in range(30)])
for u in ([int(x) for x in sys.argv[1].split(",")] if len(sys.argv) > 1 else (1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 14)):
    s = V.unit(u); F = s["F"].astype(int); n = s["n"]; print("unit", u, n, "frames", len(s["actors"]), "figures")
    for ac in s["actors"]:
        a, b, sz = ac["a"], ac["b"], ac.get("s", 1.0); nm = ac["name"]; vis = ac.get("vis", np.ones(n, bool))
        if nm.startswith("crowd") and u == 5: continue
        for k in ft:
            z = a[:, k, 2] - a[:, k, 2].min(); d = np.r_[0, np.linalg.norm(np.diff(a[:, k, :2], axis=0), axis=1)]; pl = (z < .004) & np.r_[True, z[:-1] < .004]; m = d * pl
            if m.max() > .006: rep(nm, B.PR[k], "slides %.1f cm" % (m.max() * 100), "at", F[m.argmax()], "(%d frames)" % (m > .006).sum())
        X = np.concatenate([a, b], 1); q2 = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1); q2 = np.where(LEG[None], q2 / 4.5, q2); q = np.unravel_index(q2.argmax(), q2.shape)
        if q2.max() > .055: rep(nm, B.PR[q[1] % 15], "jerk %.1f cm" % (q2.max() * 100), "at", F[q[0] + 1])
        R = np.maximum(B.R0, B.R1) * sz                       # nobody goes through the glass
        for y, sg in ((V.W0, -1), (V.YG, 1)):
            if (abs(ac["fr"]["P"][:, 1] - y).min() < 2) and s["room"] != "plain_back" and u != 9:
                over = ((X[:, :, 1] - y) * sg); lim = -np.tile(R, 2)[None] ; pen = np.where((ac["fr"]["P"][:, 1] - y)[:, None] * sg > 0, np.tile(R, 2)[None] - over, -9); q = np.unravel_index(pen.argmax(), pen.shape)
                if pen.max() > .012: rep(nm, B.PR[q[1] % 15], "through the glass %.1f cm" % (pen.max() * 100), "at", F[q[0]])
        for sd in "LR":
            e = np.linalg.norm(ac["fr"]["hand" + sd] - (ac["fr"]["handtgt" + sd] if sz == 1 else ac["fr"]["hand" + sd]), axis=1)
            if e.max() > .03: rep(nm, "hand" + sd, "cannot reach by %.1f cm" % (e.max() * 100), "at", F[e.argmax()], "(%d frames)" % (e > .03).sum())
        for i in range(0, n, 3):                              # heads are full circles
            if not vis[i]: continue
            c = V.project(s, i, ac["fr"]["H"][i])
            if c[2] > 0:
                r = A.HEAD_R * sz * 1920 * s["cam"]["lens"][i] / 36 / c[2]
                if -r < c[0] < 1080 + r and not (r - 2 < c[0] < 1082 - r) and r > 20: rep(nm, "head cut by the frame at", F[i], c[:2].round(), round(r)); break
    M = s["actors"]
    for i in range(len(M)):
        for j in range(i + 1, len(M)):
            p, q = M[i], M[j]
            if u == 5 or np.linalg.norm(p["fr"]["P"] - q["fr"]["P"], axis=1).min() > 1.6: continue
            sp, sq = p.get("s", 1.0), q.get("s", 1.0); w = (0, 0, "", "")
            for ka in range(15):
                for kb in range(15):
                    d = np.min([np.linalg.norm((p["a"][:, ka] * (1 - x) + p["b"][:, ka] * x) - (q["a"][:, kb] * (1 - y) + q["b"][:, kb] * y), axis=1) for x in (0, .5, 1) for y in (0, .5, 1)], 0) - B.R0[ka] * sp - B.R0[kb] * sq
                    if d.min() < w[0]: w = (d.min(), F[d.argmin()], B.PR[ka], B.PR[kb])
            if w[0] < -.022: rep(p["name"], w[2], "passes through", q["name"], w[3], "%.1f cm" % (-w[0] * 100), "at", w[1])
sc = [V.wishes(f) for f in range(1, 811)]
print("score", [(f, sc[f - 1]) for f in (1, 75, 135, 195, 255, 435, 489, 490, 810)]); assert all(b >= a for a, b in zip(sc, sc[1:])) and (sc[0], sc[74], sc[134], sc[194], sc[254], sc[434], sc[509]) == (0, 1, 2, 3, 4, 98, 99)
print("faults:", bad)
