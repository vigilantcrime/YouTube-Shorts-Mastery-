"""Motion checks of film 2, before anything is rendered."""
import numpy as np
import film2_sorrys as V, body_v12 as B, anim as A
bad = 0
def rep(*a):
    global bad; bad += 1; print("  FAULT", *a)
ft = [B.PR.index("ftL"), B.PR.index("ftR")]; hn = [B.PR.index("hnL"), B.PR.index("hnR")]
for u in (1, 2, 3, 4, 5, 6, 7, 8, 12):
    s = V.unit(u); F = s["F"]; print("unit", u, s["n"], "frames" if u == 12 else "frames, quiet one hidden %.0f%%" % (100 * np.mean([V.covered(s, i) for i in range(0, s["n"], 6)])))
    P = [ac for ac in s["actors"] if not ac["name"].startswith("crowd")]
    for ac in P:
        a, b = ac["a"], ac["b"]
        for k in ft:
            z = a[:, k, 2] - a[:, k, 2].min(); d = np.r_[0, np.linalg.norm(np.diff(a[:, k, :2], axis=0), axis=1)]; pl = (z < .004) & np.r_[True, z[:-1] < .004]; m = d * pl
            if m.max() > .004: rep(ac["name"], B.PR[k], "slides %.1f cm" % (m.max() * 100), "at", F[m.argmax()])
        X = np.concatenate([a, b], 1); ac2 = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1); ft_ = np.array([B.PR[k % 15][:2] in ('ft', 'sh', 'th') for k in range(30)]); ac2 = np.where(ft_[None], ac2 / 4.5, ac2)
        if ac["name"] == "mender" and u != 1: ac2[:, [k for k in range(30) if B.PR[k % 15] in ("uaL", "faL", "hnL")]] = 0       # the hammer stops dead on the nail
        if ac["name"] == "mender" and u == 5: ac2[:] = 0                                                                     # time-lapse
        if ac["name"] in ("he", "v2"):
            for h in V.HIT + [V.DROP99]: ac2[(F[1:-1] >= h - 2) & (F[1:-1] <= h + 3)] = 0                                    # the blow itself
        for k in np.where(ac2.max(0) > .055)[0]: rep(ac["name"], B.PR[k % 15], "jerk %.1f cm" % (ac2[:, k].max() * 100), "at", F[ac2[:, k].argmax() + 1])
        gz = np.minimum(a[..., 2], b[..., 2]) - np.maximum(B.R0, B.R1)
        if gz.min() < V.g - .03: rep(ac["name"], "below ground", gz.min(), F[np.unravel_index(gz.argmin(), gz.shape)[0]])
        r = ac["fr"]
        for q in "LR":
            e = np.linalg.norm(r["hand" + q] - r["handtgt" + q], axis=1)
            if e.max() > .03: rep(ac["name"], "hand", q, "misses by %.1f cm" % (e.max() * 100), "at", F[e.argmax()])
    for i in range(len(P)):
        for j in range(i + 1, len(P)):
            p, q = P[i], P[j]
            for ka in range(15):
                for kb in range(15):
                    dd = np.min([np.linalg.norm((p["a"][:, ka] * (1 - x) + p["b"][:, ka] * x) - (q["a"][:, kb] * (1 - y) + q["b"][:, kb] * y), axis=1) for x in (0, .5, 1) for y in (0, .5, 1)], 0) - B.R0[ka] - B.R0[kb]
                    if dd.min() < -.022: rep(p["name"], B.PR[ka], "passes through", q["name"], B.PR[kb], "%.1f cm" % (-dd.min() * 100), F[dd.argmin()])
    for p in s["props"]:
        if p["kind"] in ("shard",): continue
        v = p["vis"]; st = np.r_[0, np.linalg.norm(np.diff(p["p"], axis=0), axis=1)] * v * np.r_[False, v[:-1]]; lim = .9 if u == 5 else (.24 if u == 7 or p['kind'] in ('hammer', 'picket') else .12)
        if st.max() > lim: rep(p["name"], "jumps %.1f cm" % (st.max() * 100), "at", F[st.argmax()])
sc = [V.sorry(f) for f in range(1, 811)]
assert all(0 <= b - a <= 1 or 211 < i < 421 for i, (a, b) in enumerate(zip(sc, sc[1:]))) and all(b >= a for a, b in zip(sc, sc[1:])) and (sc[0], sc[209], sc[419], sc[-1]) == (0, 4, 98, 99), (sc[0], sc[209], sc[419], sc[-1])
print("score 0 at 1, 4 at 210, 98 at 420, 99 at the end: ok | faults:", bad)
