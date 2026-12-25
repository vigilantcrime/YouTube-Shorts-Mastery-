"""Motion checks of film 7 before anything is rendered: feet, jerks, bodies through each other and through the bench, hands, thumb, quiet figure, score, loop."""
import numpy as np
import film7_fine as V, body_v12 as B, anim as A
bad = 0
def rep(*a):
    global bad; bad += 1; print("  FAULT", *a)
ft = [B.PR.index("ftL"), B.PR.index("ftR")]; W3 = (0, .5, 1)
def seen(s, i, ac, nm):
    """share of a body part that no nearer person covers, and its place on screen"""
    k = B.PR.index(nm); c = (ac["a"][i, k] + ac["b"][i, k]) / 2; q = V.project(s, i, c); hid = False
    for o in s["actors"]:
        if o is ac or ("vis" in o and not o["vis"][i]): continue
        for j in range(15):
            a, b = V.project(s, i, o["a"][i, j]), V.project(s, i, o["b"][i, j]); ab = b[:2] - a[:2]; t = np.clip((q[:2] - a[:2]) @ ab / max(ab @ ab, 1e-6), 0, 1); z = a[2] + (b[2] - a[2]) * t
            if z < q[2] - .1 and np.linalg.norm(q[:2] - a[:2] - ab * t) < B.R0[j] * 1920 * s["cam"]["lens"][i] / 36 / z: hid = True
    return not hid and 0 < q[0] < 1080, q
for u in V.UNITS:
    s = V.unit(u); F = s["F"]; print("unit", u, s["n"], "frames", F[0], F[-1], [a["name"] for a in s["actors"]]); AC = [a for a in s["actors"] if not a["name"].startswith("crowd")]
    for ac in AC:
        a, b = ac["a"], ac["b"]; r = ac["fr"]; vis = np.asarray(ac.get("vis", np.ones(len(F), bool)))
        for k in ft:
            z = a[:, k, 2] - a[:, k, 2].min(); d = np.r_[0, np.linalg.norm(np.diff(a[:, k, :2], axis=0), axis=1)]; pl = (z < .004) & np.r_[True, z[:-1] < .004]; m = d * pl * vis
            if m.max() > .004: rep(ac["name"], B.PR[k], "slides %.1f cm" % (m.max() * 100), "at", F[m.argmax()], int((m > .004).sum()))
        X = np.concatenate([a, b], 1); ac2 = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1) * vis[1:-1, None]; leg = np.array([B.PR[k % 15][:2] in ('ft', 'sh', 'th') for k in range(30)]); ac2 = np.where(leg[None], ac2 / 4.5, ac2)
        for k in range(30):
            q = ac2[:, k].argmax()
            if ac2[q, k] > .05: rep(ac["name"], B.PR[k % 15], "jerk %.1f cm" % (ac2[q, k] * 100), "at", F[q + 1])
        for sd in "LR":
            e = np.linalg.norm(r["hand" + sd] - r["handtgt" + sd], axis=1) * vis
            if e.max() > .02: rep(ac["name"], "hand" + sd, "cannot reach by %.1f cm" % (e.max() * 100), "at", F[e.argmax()], "frames", int((e > .02).sum()))
        for k in range(15):                                         # the bench: seat, back
            for w in W3:
                p = a[:, k] * (1 - w) + b[:, k] * w; R = B.R0[k]; inx = (p[:, 0] > V.BX0 - R * .6) & (p[:, 0] < V.BX1 + R * .6)
                pen = np.where(inx & (abs(p[:, 1]) < .22), np.minimum(V.SEAT + .02 + R - p[:, 2], p[:, 2] + R - V.SEAT + .02), 0); pen = np.where(inx & (p[:, 2] > .55) & (p[:, 2] < .86), np.maximum(pen, R + .03 - abs(p[:, 1] - .285)), pen) * vis
                if pen.max() > .02: rep(ac["name"], B.PR[k], "in the bench %.1f cm" % (pen.max() * 100), "at", F[pen.argmax()], int((pen > .02).sum()))
        P_ = np.stack([a * (1 - w) + b * w for w in W3], 2)         # hand and forearm through own head or chest
        for k in ("hnL", "faL", "hnR", "faR"):
            j = B.PR.index(k)
            for o in ("head", "torso", "thL", "thR", "shL", "shR"):
                q = B.PR.index(o); M = np.linalg.norm(P_[:, j, :, None] - P_[:, q, None], axis=-1).min((1, 2)) - B.R0[j] - B.R0[q]; M = np.where(vis, M, 0)
                if M.min() < -.03 and ac["name"][:4] != "walk": rep(ac["name"], k, "in own", o, "%.1f cm" % (-M.min() * 100), "at", F[M.argmin()], int((M < -.025).sum()))
        if ac.get("thumb"):
            h = r["hand" + ac["thumb"][0]] + V.Z * .14; m = np.where(ac["thumb"][1] > .3, np.linalg.norm(h - r["H"], axis=1) - A.HEAD_R, 1)
            if m.min() < .03: rep(ac["name"], "thumb near head %.1f cm" % (m.min() * 100), "at", F[m.argmin()])
    for i in range(len(AC)):
        for j in range(i + 1, len(AC)):
            p, q = AC[i], AC[j]; vis = np.asarray(p.get("vis", True)) & np.asarray(q.get("vis", True))
            Pa, Qa = (np.stack([z["a"] * (1 - w) + z["b"] * w for w in W3], 2) for z in (p, q))
            if (np.linalg.norm(p["fr"]["P"] - q["fr"]["P"], axis=1) + 9 * ~vis).min() > 1.6: continue
            for ka in range(15):
                for kb in range(15):
                    M = np.linalg.norm(Pa[:, ka, :, None] - Qa[:, kb, None], axis=-1).min((1, 2)) - B.R0[ka] - B.R0[kb]; M = np.where(vis, M, 9)
                    if M.min() < -.022: rep(p["name"], B.PR[ka], "passes through", q["name"], B.PR[kb], "%.1f cm" % (-M.min() * 100), "at", F[M.argmin()], int((M < -.022).sum()))
    qf = next((x for x in AC if x["name"] == ("he" if u == 11 else "quiet")), None)
    if u in (1, 2, 3, 4, 11):
        v = [seen(s, i, qf, "torso") for i in range(s["n"])]; print("  quiet figure seen in %d%%" % (100 * np.mean([x[0] for x in v])), "runs", "".join("x" if x[0] else "." for x in v), "at", v[0][1][:2].round(), v[-1][1][:2].round())
    print("  highest head at y %.0f" % min(V.project(s, i, a["fr"]["H"][i] + V.Z * A.HEAD_R)[1] for i in range(s["n"]) for a in AC if "vis" not in a))
S = [(V.fine(f), V.asked(f)) for f in range(1, 811)]; assert all(b[0] >= a[0] and b[1] >= a[1] for a, b in zip(S, S[1:])) and S[0] == (0, 0) and S[371][0] == 98 and S[-1] == (99, 1)
a, b = V.unit(11), V.unit(1); print("loop: body step", {y["name"]: round(float(np.abs(x["a"][-1] - y["a"][0]).max()), 4) for y in b["actors"] for x in a["actors"] if x["name"] == {"he": "sitter", "quiet": "he"}.get(y["name"], y["name"])}, "| faults:", bad)
# side views: no round hand over hips or chest, seen from the camera
for u in (1, 2, 3, 6, 11):
    s = V.unit(u)
    for ac in s["actors"]:
        if ac["name"] == "sitter" or (ac["name"] == "he" and u != 11): continue
        hit = []
        for i in range(s["n"]):
            if "vis" in ac and not ac["vis"][i]: continue
            v = A.unit((s["cam"]["loc"][i] - ac["fr"]["P"][i]) * [1, 1, 0])
            if abs(v @ ac["fr"]["f"][i]) > .60: continue
            q = lambda p: V.project(s, i, p); h0, c0 = q(ac["fr"]["P"][i]), q(ac["fr"]["C"][i]); k = 1920 * s["cam"]["lens"][i] / 36 / h0[2]
            for sd in "LR":
                h = q(ac["fr"]["hand" + sd][i]); ab = c0[:2] - h0[:2]; t = np.clip((h[:2] - h0[:2]) @ ab / (ab @ ab), 0, 1); d = np.linalg.norm(h[:2] - h0[:2] - ab * t) / k
                near = (s["cam"]["loc"][i] - ac["fr"]["hand" + sd][i]) @ v < (s["cam"]["loc"][i] - ac["fr"]["P"][i]) @ v
                if d < (.13 if near else .10) and near: hit.append(int(s["F"][i]))
        if hit: print("  side view, hand over the body:", u, ac["name"], len(hit), hit[:3], hit[-1])
