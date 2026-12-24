"""Motion checks of film 3, frame by frame, before anything is rendered: sliding feet, pops, hands through the jar, coins that float."""
import sys, numpy as np
import film3_missed_calls as V, body_v12 as B, anim as A
bad = 0
def rep(*a):
    global bad; bad += 1; print("  FAULT", *a)
ft = [B.PR.index("ftL"), B.PR.index("ftR")]; hn = [B.PR.index("hnL"), B.PR.index("hnR")]
for u in (1, 2, 3, 4, 5, 6, 7, 8, 9, 13):
    s = V.unit(u); F = s["F"]; print("unit", u, s["n"], "frames"); al = [a for a in s["actors"] if not a["name"].startswith("crowd")]
    for ac in al:
        a, b = ac["a"], ac["b"]
        for k in ft:
            z = a[:, k, 2] - a[:, k, 2].min(); d = np.r_[0, np.linalg.norm(np.diff(a[:, k, :2], axis=0), axis=1)]; m = d * ((z < .004) & np.r_[True, z[:-1] < .004])
            if m.max() > .004: rep(ac["name"], B.PR[k], "slides %.1f cm" % (m.max() * 100), "at", F[m.argmax()])
        X = np.concatenate([a, b], 1); ac2 = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1); ft_ = np.array([B.PR[k % 15][:2] in ('ft', 'sh', 'th') for k in range(30)]); ac2 = np.where(ft_[None], ac2 / 4.5, ac2); q = np.unravel_index(ac2.argmax(), ac2.shape)
        if ac2.max() > .055: rep(ac["name"], B.PR[q[1] % 15], "jerk %.1f cm" % (ac2.max() * 100), "at", F[q[0] + 1])
        P = ac["fr"]["P"][:, 2]; 
        if "s" not in ac and u != 9 and (P - .15).min() < .80: rep(ac["name"], "hips drop to %.2f" % (P - .15).min(), "at", F[P.argmin()])
        for sd in "LR":
            r = ac["fr"]["armreach" + sd].max()
            if r > 1.02: rep(ac["name"], "hand" + sd, "does not reach, %.2f" % r, "at", F[ac["fr"]["armreach" + sd].argmax()])
    for i in range(len(al)):
        for j in range(i + 1, len(al)):
            p, q = al[i], al[j]
            for ka in range(15):
                for kb in range(15):
                    D = np.min([np.linalg.norm((p["a"][:, ka] * (1 - x) + p["b"][:, ka] * x) - (q["a"][:, kb] * (1 - y) + q["b"][:, kb] * y), axis=1) for x in (0, .5, 1) for y in (0, .5, 1)], 0) - B.R0[ka] - B.R0[kb]
                    if D.min() < -.030: rep(p["name"], B.PR[ka], "passes through", q["name"], B.PR[kb], "%.1f cm" % (-D.min() * 100), "at", F[D.argmin()])
    for o in s["props"]:                       # phone against heads and bodies
        st = np.linalg.norm(np.diff(o["p"], axis=0), axis=1)
        if st.max() > .16: rep(o["kind"], "jumps %.1f cm" % (st.max() * 100), "at", F[st.argmax()])
        if o["kind"] == "phone":
            he = next(a for a in al if a["name"] == "he"); d = np.linalg.norm(o["p"] - he["fr"]["H"], axis=1)
            if d.min() < .30: rep("phone in the head", d.min().round(2), F[d.argmin()])
            c = o["p"]; a, b = he["a"][:, 0], he["b"][:, 0]; t = np.clip(((c - a) * (b - a)).sum(1) / ((b - a) ** 2).sum(1), 0, 1); d = np.linalg.norm(c - a - (b - a) * t[:, None], axis=1)
            if d.min() < .11: rep("phone in the chest", d.min().round(2), F[d.argmin()])
print("window figure hidden:", {f: round(V.covered(V.where(f)[1], V.where(f)[2]), 2) for f in (1, 30, 55, 70, 100, 120, 150, 170, 200, 230, 330, 390, 410, 435, 712, 724, 735, 810)})
sc = [V.missed(f) for f in range(1, 811)]; an = [V.answered(f) for f in range(1, 811)]
assert all(0 <= b - a <= 3 for a, b in zip(sc, sc[1:])) and (sc[0], sc[59], sc[109], sc[159], sc[209], sc[379], sc[424], sc[425], sc[-1]) == (0, 1, 2, 3, 4, 98, 98, 99, 99) and an[0] == 0 and an[-1] == 1 and all(b >= a for a, b in zip(an, an[1:])), sc
print("score 1, 2, 3, 4, 98, 99 and 0 to 1: ok | faults:", bad)
