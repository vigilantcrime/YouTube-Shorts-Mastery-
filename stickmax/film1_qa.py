"""Motion checks of film 1 before rendering: sliding feet, jerks, bodies through each other / the table, hands off plates, score, accent plate in sight."""
import numpy as np, film1_story as V, body_v12 as B, anim as A
bad = 0
def rep(*a):
    global bad; bad += 1; print("  FAULT", *a)
ft = [B.PR.index("ftL"), B.PR.index("ftR")]
for u in (1, 2, 3, 4, 5, 6, 7, 11):
    s = V.unit(u); F = s["F"]; print("shot", u, s["n"], "frames")
    for ac in s["actors"]:
        a, b, sc = ac["a"], ac["b"], ac["s"]
        for k in ft:
            z = a[:, k, 2] - a[:, k, 2].min(); d = np.r_[0, np.linalg.norm(np.diff(a[:, k, :2], axis=0), axis=1)]; pl = (z < .004) & np.r_[True, z[:-1] < .004] & (a[:, k, 2] < .075)
            if (d * pl).max() > .004: rep(ac["name"], B.PR[k], "slides %.1f cm" % ((d * pl).max() * 100), "at", F[(d * pl).argmax()])
        X = np.concatenate([a, b], 1); j = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1); w = np.array([4.5 if B.PR[k % 15][:2] in ("ft", "sh", "th") else 1 for k in range(30)]); j = j / w; lim = .085 if u == 4 else .055
        for k in range(30):
            if j[:, k].max() > lim: rep(ac["name"], B.PR[k % 15], "jerk %.1f cm" % (j[:, k].max() * 100), "at", F[j[:, k].argmax() + 1])
        for sd in "LR":                                           # reach
            e = np.linalg.norm(ac["fr"]["hand" + sd] - ac["fr"]["handtgt" + sd], axis=1)
            if u != 5 and e.max() > .012: rep(ac["name"], "hand", sd, "misses its mark by %.1f cm" % (e.max() * 100), "at", F[e.argmax()])
        if u not in (5, 6) or ac["name"] == "she":                 # table top: a slab x +-.40, y +-.36, z .70-.74
            for k, p in enumerate(B.PR):
                for q in np.linspace(0, 1, 5):
                    P = a[:, k] * (1 - q) + b[:, k] * q; r = B.R0[k] * sc; ins = (np.abs(P[:, 0]) < .40 - .0) & (np.abs(P[:, 1]) < .36); dz = np.minimum(P[:, 2] + r - .70, .74 - (P[:, 2] - r)); dz = np.where(ins, dz, 0)
                    if dz.max() > .018: rep(ac["name"], p, "in the table %.1f cm" % (dz.max() * 100), "at", F[dz.argmax()]); break
        H = ac["fr"]["H"]                                           # hands and head
        for sd in "LR":
            d = np.linalg.norm(ac["fr"]["hand" + sd] - H, axis=1) - (A.HEAD_R + A.R_HAND) * sc
            if d.min() < -.015: rep(ac["name"], "hand", sd, "in the head %.1f cm" % (-d.min() * 100), "at", F[d.argmin()])
    P = s["actors"]
    if len(P) == 2:
        for ka in range(15):
            for kb in range(15):
                best = np.min([np.linalg.norm((P[0]["a"][:, ka] * (1 - x) + P[0]["b"][:, ka] * x) - (P[1]["a"][:, kb] * (1 - y) + P[1]["b"][:, kb] * y), axis=1) - B.R0[ka] * P[0]["s"] - B.R0[kb] * P[1]["s"] for x in (0, .5, 1) for y in (0, .5, 1)], 0)
                if best.min() < -.02: rep("she", B.PR[ka], "passes through he", B.PR[kb], "%.1f cm" % (-best.min() * 100), "at", F[best.argmin()])
    g = [p for p in s["plates"] if p["kind"] == "green"]
    for p in s["plates"]:
        if u != 4:
            st = np.linalg.norm(np.diff(p["p"], axis=0), axis=1)
            if st.max() > .075: rep(p["kind"], "plate jumps %.1f cm" % (st.max() * 100), "at", F[st.argmax()])
    if u <= 4:                                                      # her plate: share of its rim not covered by arms or bodies
        i_ = range(0, s["n"], 3); th = np.linspace(0, 6.28, 24)[:-1]; share = []
        for i in i_:
            pts = np.concatenate([g[0]["p"][i] + np.stack([np.cos(th) * r, np.sin(th) * r, .02 + 0 * th], -1) for r in (.115, .06)]); c = s["cam"]["loc"][i]; hid = np.zeros(len(pts), bool)
            for ac in s["actors"]:
                for k in range(15):
                    for q in np.linspace(0, 1, 9):
                        o = ac["a"][i, k] * (1 - q) + ac["b"][i, k] * q; d = A.unit(pts - c); t = d @ (o - c); hid |= (np.linalg.norm(o - c - d * t[:, None], axis=1) < B.R0[k] * ac["s"][i]) & (t < np.linalg.norm(pts - c, axis=1))
            share.append(1 - hid.mean())
        print("  her plate in sight: %.0f%% on average, %.0f%% at worst (frame %d)" % (100 * np.mean(share), 100 * min(share), F[0] + 3 * int(np.argmin(share))))
sc = [(V.her(f), V.him(f)) for f in range(1, 811)]
assert all(b[0] >= a[0] and b[1] >= a[1] for a, b in zip(sc, sc[1:])); assert sc[0] == (0, 0) and sc[149] == (0, 3) and sc[359] == (0, 100) and sc[633] == (0, 100) and sc[-1] == (1, 100), (sc[149], sc[359], sc[-1])
for f in (1, 28, 80, 130, 550, 690, 755, 810):                       # layout: heads under the words
    u, s, i = V.of(f); print(f, [tuple(int(v) for v in (V.project(s, i, ac["fr"]["H"][i] + np.array([0, 0, .2 * ac["s"][i]]))[:2])) for ac in s["actors"]])
print("score 0/3 at 150, 0/100 at 360, 1/100 at 810: ok | faults:", bad)
