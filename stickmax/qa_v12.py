"""Motion checks of video 12, frame by frame, before anything is rendered: sliding feet, pops, hands through the jar, coins that float."""
import sys, numpy as np
import v12_fake_friends as V, body_v12 as B, anim as A, props_v12 as P
bad = 0
def rep(*a):
    global bad; bad += 1; print("  FAULT", *a)
ft = [B.PR.index("ftL"), B.PR.index("ftR")]; hn = [B.PR.index("hnL"), B.PR.index("hnR")]
for u in (1, 2, 3, 4, 5, 6, 7, 8, 12):
    s = V.unit(u); F = s["F"]; print("unit", u, s["n"], "frames")
    for ac in s["actors"]:
        if ac["name"].startswith("crowd"):
            continue
        a, b = ac["a"], ac["b"]
        for k in ft:
            z = a[:, k, 2] - a[:, k, 2].min(); d = np.r_[0, np.linalg.norm(np.diff(a[:, k, :2], axis=0), axis=1)]; pl = (z < .004) & np.r_[True, z[:-1] < .004]; m = d * pl
            if m.max() > .004: rep(ac["name"], B.PR[k], "slides %.1f cm" % (m.max() * 100), "at", F[m.argmax()])
        X = np.concatenate([a, b], 1); ac2 = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1); q = np.unravel_index(ac2.argmax(), ac2.shape)
        ft_ = np.array([B.PR[k % 15][:2] in ('ft', 'sh', 'th') for k in range(30)]); ac2 = np.where(ft_[None], ac2 / 4.5, ac2); q = np.unravel_index(ac2.argmax(), ac2.shape)
        if ac2.max() > .055: rep(ac["name"], B.PR[q[1] % 15], "jerk %.1f cm" % (ac2.max() * 100), "at", F[q[0] + 1])
        if "jar" in s:
            J = s["jar"]
            for k in hn:
                c = b[:, k]; d = c - J["p"]; h = (d * J["up"]).sum(1); r = np.linalg.norm(d - h[:, None] * J["up"], axis=1); ins = np.where((h > 0) & (h < P.JH * .86), P.JR + A.R_HAND - .012 - r, 0)
                if ins.max() > .012: rep(ac["name"], B.PR[k], "inside the jar %.1f cm" % (ins.max() * 100), "at", F[ins.argmax()])
            # head and jar
            d = np.linalg.norm(ac["fr"]["H"] - (J["p"] + J["up"] * P.JH / 2), axis=1)
            if d.min() < A.HEAD_R + .09: rep(ac["name"], "head in the jar", d.min().round(2), F[d.argmin()])
    n = len(s["actors"])
    for i in range(n):
        for j in range(i + 1, n):
            p, q = s["actors"][i], s["actors"][j]
            if "crowd" in p["name"] + q["name"]: continue
            for ka in range(15):
                for kb in range(15):
                    best = min(np.linalg.norm((p["a"][:, ka] * (1 - x) + p["b"][:, ka] * x) - (q["a"][:, kb] * (1 - y) + q["b"][:, kb] * y), axis=1).min() - B.R0[ka] - B.R0[kb] for x in (0, .5, 1) for y in (0, .5, 1))
                    if best < -.022: rep(p["name"], B.PR[ka], "passes through", q["name"], B.PR[kb], "%.1f cm" % (-best * 100))
    for c in s["coins"]:
        v = c["vis"]; H = np.concatenate([ac["b"][:, hn] for ac in s["actors"] if not ac["name"].startswith("crowd")], 1); d = np.linalg.norm(H - c["p"][:, None], axis=-1).min(1); J = s["jar"]; jd = np.linalg.norm((c["p"] - J["p"])[:, :2], axis=1); inj = (jd < P.JR) & (c["p"][:, 2] < J["p"][:, 2] + P.JH)
        fl = v & ~inj & (d > A.R_HAND + P.CR + .012)
        if fl.any(): print("  coin in the air", F[fl][0], "-", F[fl][-1], "(%d frames)" % fl.sum())
        st = np.r_[0, np.linalg.norm(np.diff(c["p"], axis=0), axis=1)] * v
        if st.max() > .09: rep("coin jumps %.1f cm" % (st.max() * 100), "at", F[st.argmax()])
sc = [V.fake(f) for f in range(1, 811)]
assert all(b >= a for a, b in zip(sc, sc[1:])) and sc[209] == 3 and sc[419] == 98 and sc[509] == 99 and sc[-1] == 99 and sc[59] == 0, (sc[209], sc[419], sc[509])
print("score 3 at 210, 98 at 420, 99 at 510: ok | faults:", bad)
