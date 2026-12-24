"""Motion checks of film 5 before anything is rendered: sliding feet, jerks, bodies through bodies, hands off what they hold, things under the pavement, the score, where the umbrella is."""
import sys, numpy as np
import film5_watched as V, body_v12 as B, anim as A
bad = 0
def rep(*a):
    global bad; bad += 1; print("  FAULT", *a)
ft = [B.PR.index("ftL"), B.PR.index("ftR")]; leg = np.array([B.PR[k % 15][:2] in ('ft', 'sh', 'th') for k in range(30)])
OK_PAIR = {(13, "he", "helper")}                                          # they hold hands
prev = 9
for u in (1, 2, 3, 4, 5, 6, 7, 8, 13, 12):
    s = V.unit(u); F = s["F"]; print("unit", u, s["n"], "frames")
    for ac in s["actors"]:
        if ac["name"].startswith("crowd"): continue
        a, b = ac["a"], ac["b"]; r = ac["fr"]
        for k in ft:
            z = a[:, k, 2]; d = np.r_[0, np.linalg.norm(np.diff(a[:, k, :2], axis=0), axis=1)]; z0 = V.g + A.ANK - .004; pl = (z < z0) & np.r_[True, z[:-1] < z0]; m = d * pl * (0 if ac["name"] == "he" and u == 5 else 1)
            if m.max() > .007: rep(ac["name"], B.PR[k], "slides %.1f cm" % (m.max() * 100), "at", F[m.argmax()])
        X = np.concatenate([a, b], 1); q2 = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1); q2 = np.where(leg[None], q2 / 3.5, q2); lim = np.full(len(q2), .055); lim[(F[1:-1] > 36) & (F[1:-1] < 53)] = .125; lim[(F[1:-1] > 455) & (F[1:-1] < 486)] = .075; lim[(F[1:-1] > 550) & (F[1:-1] < 562)] = .14; lim[(F[1:-1] > 88) & (F[1:-1] < 110)] = .10; lim[(F[1:-1] > 486) & (F[1:-1] < 511)] = .08      # named fast moves: the fall, the laugh, the hand dropping, the high step over the legs, the phone hand coming down on leaving
        for f in np.where(q2.max(1) > lim)[0]: rep(ac["name"], B.PR[q2[f].argmax() % 15], "jerk %.1f cm" % (q2[f].max() * 100), "at", F[f + 1])
        rad = np.maximum(B.R0, B.R1); lo = np.minimum(a[..., 2], b[..., 2]) - rad[None] - V.g; q = np.unravel_index(lo.argmin(), lo.shape)
        if lo.min() < -.022: rep(ac["name"], B.PR[q[1]], "under the pavement %.1f cm" % (-lo.min() * 100), "at", F[q[0]])
        for sd in "LR":
            w = np.clip(r["T"]["w" + sd][:, 0], 0, 1); e = np.linalg.norm(r["hand" + sd] - r["handtgt" + sd], axis=1) * (w > .98)
            if e.max() > .015: rep(ac["name"], "hand" + sd, "misses by %.1f cm" % (e.max() * 100), "at", F[e.argmax()], "first", F[np.argmax(e > .015)])
    n = len(s["actors"])
    for i in range(n):
        for j in range(i + 1, n):
            p, q = s["actors"][i], s["actors"][j]
            if "crowd" in p["name"] or "crowd" in q["name"]: continue
            worst = (0, None)
            for ka in range(15):
                for kb in range(15):
                    if u == 13 and {B.PR[ka][:2], B.PR[kb][:2]} <= {"hn", "fa"}: continue
                    for x in (0, .33, .67, 1):
                        for y in (0, .33, .67, 1):
                            d = np.linalg.norm((p["a"][:, ka] * (1 - x) + p["b"][:, ka] * x) - (q["a"][:, kb] * (1 - y) + q["b"][:, kb] * y), axis=1) - B.R0[ka] - B.R0[kb]
                            if d.min() < worst[0]: worst = (d.min(), (B.PR[ka], B.PR[kb], F[d.argmin()]))
            if worst[0] < -.022: rep(p["name"], worst[1][0], "passes through", q["name"], worst[1][1], "%.1f cm at" % (-worst[0] * 100), worst[1][2])
    U = s["umb"]; rr, zz = .56, .86
    for ac in s["actors"]:                                                # canopy against heads, hands and arms
        vis = ac.get("vis", np.ones(s["n"], bool))
        for k, pn in enumerate(B.PR):
            for x in (0, 1):
                P_ = ac["a"][:, k] * (1 - x) + ac["b"][:, k] * x; d = P_ - U["p"]; h = (d * U["d"]).sum(1); r_ = np.linalg.norm(d - h[:, None] * U["d"], axis=1); zc = 1.10 - .24 * np.clip(r_ / rr, 0, 1) ** 1.6; R = B.R0[k]
                gap = np.where(r_ < rr, np.abs(h - zc), np.hypot(r_ - rr, h - zz)) - R; gap = np.where(vis, gap, 9)
                if gap.min() < -.02 and not ac["name"].startswith("crowd"): rep("canopy through", ac["name"], pn, "%.1f cm at" % (-gap.min() * 100), F[gap.argmin()])
                sh = np.where((h > .1) & (h < 1.0), r_, 9) - R
                if pn == "head" and sh.min() < .0 and not ac["name"].startswith("crowd"): rep("shaft through", ac["name"], pn, "%.1f cm at" % (-sh.min() * 100), F[sh.argmin()])
    a = np.linalg.norm(np.diff(U["p"], 2, axis=0), axis=1)
    if a.max() > .05: rep("umbrella jerks %.1f cm at" % (a.max() * 100), F[a.argmax() + 1])
    he = np.array([*V.HE, V.g]); dst = np.linalg.norm((U["top"] - he)[:, :2], axis=1); print("  umbrella to where he lies: %.2f -> %.2f m" % (dst[0], dst[-1]), "| at x %.0f -> %.0f px" % (V.project(s, 0, U["top"][0])[0], V.project(s, s["n"] - 1, U["top"][-1])[0]))
sc = [V.watched(f) for f in range(1, 811)]; hp = [V.helped(f) for f in range(1, 811)]
assert all(b >= a for a, b in zip(sc, sc[1:])) and sc[71] == 0 and sc[209] == 3 and sc[419] == 98 and sc[-1] == 99 and hp[V.HELPED - 2] == 0 and hp[-1] == 1
print("score 3 at 210, 98 at 420, 99 at 510, helped at", V.HELPED, "ok | faults:", bad)
