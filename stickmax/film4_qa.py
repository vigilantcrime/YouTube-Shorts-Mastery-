"""Motion checks of film 4 before anything is rendered: sliding feet, jerks, bodies through each other, hands through things, coins, mark visible, score."""
import numpy as np
import film4_year as V, body_v12 as B, anim as A
bad = 0
def rep(*a):
    global bad; bad += 1; print("  FAULT", *a)
ft = [B.PR.index("ftL"), B.PR.index("ftR")]; hn = [B.PR.index("hnL"), B.PR.index("hnR")]; g = V.g
for u in V.UNITS:
    s = V.unit(u); F = s["F"]; print("unit", u, s["n"], "frames", F[0], F[-1]); AC = [a for a in s["actors"] if not a["name"].startswith("crowd")]
    for ac in AC:
        a, b = ac["a"], ac["b"]; r = ac["fr"]
        for k in ft:
            z = a[:, k, 2] - a[:, k, 2].min(); d = np.r_[0, np.linalg.norm(np.diff(a[:, k, :2], axis=0), axis=1)]; pl = (z < .004) & np.r_[True, z[:-1] < .004]; m = d * pl
            if m.max() > .004: rep(ac["name"], B.PR[k], "slides %.1f cm" % (m.max() * 100), "at", F[m.argmax()])
        X = np.concatenate([a, b], 1); ac2 = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1); ft_ = np.array([B.PR[k % 15][:2] in ('ft', 'sh', 'th') for k in range(30)]); ac2 = np.where(ft_[None], ac2 / 4.5, ac2)
        for k in range(30):
            q = ac2[:, k].argmax()
            if ac2[q, k] > .055: rep(ac["name"], B.PR[k % 15], "jerk %.1f cm" % (ac2[q, k] * 100), "at", F[q + 1])
        for sd in "LR":
            e = np.linalg.norm(r["hand" + sd] - r["handtgt" + sd], axis=1)
            if e.max() > .03: rep(ac["name"], "hand" + sd, "cannot reach by %.1f cm" % (e.max() * 100), "at", F[e.argmax()], "bad frames", int((e > .03).sum()))
            k = B.PR.index("hn" + sd); p = b[:, k]; inx = (p[:, 0] > V.TX0 - .03) & (p[:, 0] < V.TX1) & (p[:, 1] > V.TY0 - .03) & (p[:, 1] < V.TY1 + .03); low = np.where(inx, V.TOP + A.R_HAND * .9 - p[:, 2], 0)
            if low.max() > .012: rep(ac["name"], "hand" + sd, "in the table %.1f cm" % (low.max() * 100), "at", F[low.argmax()])
            for j in ("hn", "fa"):          # hourglass: a post from its foot to its top
                k = B.PR.index(j + sd)
                for w in (0, .5, 1):
                    p = a[:, k] * (1 - w) + b[:, k] * w; d = np.linalg.norm((p - V.HG)[:, :2], axis=1); inn = np.where((p[:, 2] > V.HG[2] - .17) & (p[:, 2] < V.HG[2] + V.HGH + .03), .095 + B.R0[k] - d, 0)
                    if inn.max() > .012: rep(ac["name"], j + sd, "in the hourglass %.1f cm" % (inn.max() * 100), "at", F[inn.argmax()], int((inn > .012).sum()))
        for k in (B.PR.index("thL"), B.PR.index("thR"), B.PR.index("shL"), B.PR.index("shR"), B.PR.index("ftL"), B.PR.index("ftR"), 0):
            for w in (0, .5, 1):
                p = a[:, k] * (1 - w) + b[:, k] * w; inn = np.where((p[:, 2] < V.TOP) & (p[:, 1] > V.TY0) & (p[:, 1] < V.TY1) & (p[:, 0] < V.TX1), p[:, 0] + B.R0[k] - V.TX0, 0)
                if ac["name"] != "seller" and inn.max() > .01: rep(ac["name"], B.PR[k], "in the stall %.1f cm" % (inn.max() * 100), "at", F[inn.argmax()])
    for i in range(len(AC)):
        for j in range(i + 1, len(AC)):
            p, q = AC[i], AC[j]
            for ka in range(15):
                for kb in range(15):
                    M = np.array([[np.linalg.norm((p["a"][:, ka] * (1 - x) + p["b"][:, ka] * x) - (q["a"][:, kb] * (1 - y) + q["b"][:, kb] * y), axis=1) for x in (0, .5, 1)] for y in (0, .5, 1)]).min((0, 1)) - B.R0[ka] - B.R0[kb]
                    if M.min() < -.022: rep(p["name"], B.PR[ka], "passes through", q["name"], B.PR[kb], "%.1f cm" % (-M.min() * 100), "at", F[M.argmin()])
    for nm in ("he", "seller"):
        v = np.array([V.mark_seen(s, i, nm) for i in range(0, s["n"], 3)]); ok = (v[:, 0] > .15) & (v[:, 1] > .6); print("  mark on", nm, "seen in %d%%" % (100 * ok.mean()), "min facing %.2f" % v[:, 0].min(), "" if ok.all() else "hidden at %s" % F[::3][~ok].tolist())
    top = min(V.project(s, i, a["fr"]["H"][i] + V.Z * A.HEAD_R)[1] for i in range(s["n"]) for a in AC if "vis" not in a); print("  highest head at y %.0f" % top)
Y = [V.years(f) for f in range(1, 659)]; G = [V.gold(f) for f in range(1, 659)]
assert all(b >= a for a, b in zip(G, G[1:])) and all(b <= a for a, b in zip(Y, Y[1:])) and (Y[0], G[0], Y[-1], G[-1]) == (60, 0, 1, 1000000) and (V.years(810), V.gold(810)) == (60, 0)
a, b = V.unit(11), V.unit(1); e = max(np.abs(x["a"][-1] - y["a"][0]).max() for x, y in zip(a["actors"], b["actors"])); print("loop step %.4f m" % e, "| score ok: gold only rises, years only fall | faults:", bad)
