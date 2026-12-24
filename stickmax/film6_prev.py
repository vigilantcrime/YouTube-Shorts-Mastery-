"""Stick preview: every body as solid capsules, the windows as lines.  python film6_prev.py OUTDIR [u,u]   -> sheets + a muted film"""
import sys, os, numpy as np, cv2, subprocess
import film6_story as V, body_v12 as B, anim as A
W, H = 540, 960


def seg(im, sh, i, p, q, col, w=1):
    p, q = np.asarray(p, float), np.asarray(q, float); c = sh["cam"]; f = A.unit(c["aim"][i] - c["loc"][i]); dp, dq = (p - c["loc"][i]) @ f, (q - c["loc"][i]) @ f
    if max(dp, dq) < .3: return
    if dp < .3: p = q + (p - q) * (dq - .3) / (dq - dp)
    if dq < .3: q = p + (q - p) * (dp - .3) / (dp - dq)
    a, b = V.project(sh, i, p)[:2] / 2, V.project(sh, i, q)[:2] / 2
    if np.abs(np.r_[a, b]).max() < 9000: cv2.line(im, tuple(int(v) for v in a), tuple(int(v) for v in b), col, w, cv2.LINE_AA)


def rect(im, sh, i, x0, x1, y, z0, z1, col, w=1):
    P = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]
    for a in range(4): seg(im, sh, i, P[a], P[(a + 1) % 4], col, w)


def draw(f):
    u, sh, i = V.at(f); im = np.full((H, W, 3), (46, 34, 30), np.uint8)
    for r in range(0, 5):
        for x in V.COLS:
            lit = (x, r) in sh["cells"]; P = [V.project(sh, i, p) for p in ((x - .75, V.YF, V.floor(r) + .3), (x + .75, V.YF, V.floor(r) + .3), (x + .75, V.YF, V.floor(r) + 2.55), (x - .75, V.YF, V.floor(r) + 2.55))]
            if min(p[2] for p in P) > .5 and lit:
                d = sh.get("celldim", {}).get((x, r), np.ones(sh["n"]))[i] * sh["dim"][i]; cv2.fillPoly(im, [np.array([p[:2] / 2 for p in P]).astype(int)], tuple(int(v * (.25 + .75 * d)) for v in (60, 130, 190)))
            elif min(p[2] for p in P) > .5: rect(im, sh, i, x - .75, x + .75, V.YF, V.floor(r) + .3, V.floor(r) + 2.55, (90, 80, 80))
    P = [V.project(sh, i, p) for p in ((V.LX - .45, V.YF, V.FS + .52), (V.LX + .45, V.YF, V.FS + .52), (V.LX + .45, V.YF, V.FS + 1.97), (V.LX - .45, V.YF, V.FS + 1.97))]
    if min(p[2] for p in P) > .5: cv2.fillPoly(im, [np.array([p[:2] / 2 for p in P]).astype(int)], (90, 150, 150)); q = V.project(sh, i, V.LAMP_ + [0, 0, .3]); cv2.circle(im, tuple(int(v / 2) for v in q[:2]), max(2, int(.14 * 3200 / q[2] / 2)), (80, 220, 40), -1)
    todo = []; L = A.unit(np.array([.4, -.5, .8]))
    for ac in sh["actors"]:
        if "vis" in ac and not ac["vis"][i]: continue
        s = ac.get("s", 1.0); al = float(np.atleast_1d(ac["alive"])[min(i, len(np.atleast_1d(ac["alive"])) - 1)]); col = np.array((200, 90, 40)) * (1 - al) + np.array((140, 190, 225)) * al
        if "gold" in ac and ac["gold"][i] > .5: col = np.array((30, 170, 230))
        for j in range(15):
            a, b = ac["a"][i, j], ac["b"][i, j]; m = max(2, int(np.linalg.norm(b - a) / .05))
            for t in np.linspace(0, 1, m):
                p = a + (b - a) * t; q = V.project(sh, i, p); todo.append((q[2], q[:2] / 2, (B.R0[j] * (1 - t) + B.R1[j] * t) * s * 1920 * sh["cam"]["lens"][i] / 36 / q[2] / 2, col * (.78 + .22 * (j % 3) / 2)))
        fr = ac["fr"]; hp = fr["P"][i] + (fr["sp"][i] * (A.LS * .76 - .06) + fr["fb"][i] * .10) * s; q = V.project(sh, i, hp); todo.append((q[2], q[:2] / 2, .05 * s * 3200 / q[2] / 2, np.array((40, 40, 230)) * (.3 + .7 * al)))
        if "scarf" in ac:
            c = fr["C"][i] + fr["sp"][i] * .062 * s
            for t in np.linspace(-1, 1, 9): q = V.project(sh, i, c + fr["lb"][i] * .10 * t * s + fr["fb"][i] * .10 * np.sqrt(max(0, 1 - t * t)) * s); todo.append((q[2], q[:2] / 2, .06 * s * 3200 / q[2] / 2, np.array((225, 235, 240))))
            for Tl in ac["scarf"]:
                for c in Tl[i].mean(1): q = V.project(sh, i, c); todo.append((q[2], q[:2] / 2, .045 * s * 3200 / q[2] / 2, np.array((225, 235, 240))))
        if "hat" in ac and ac["hat"][i] > .3:
            for t in np.linspace(0, .22, 6): q = V.project(sh, i, fr["H"][i] + fr["hu"][i] * (.18 + t)); todo.append((q[2], q[:2] / 2, (.16 if t == 0 else .1) * 3200 / q[2] / 2, np.array((25, 20, 20))))
    for g in sh.get("fog", []):
        q = V.project(sh, i, g["p"]); todo.append((q[2] + .02, q[:2] / 2, .16 * g["s"][i] * 3200 / q[2] / 2, np.array((150, 140, 130))))
    for z, p, r, c in sorted(todo, key=lambda t: -t[0]):
        if z > .4 and r > .4 and np.abs(p).max() < 3000: cv2.circle(im, (int(p[0] * 8), int(p[1] * 8)), int(r * 8), tuple(int(v) for v in c), -1, cv2.LINE_AA, 3)
    if sh["room"] in ("plain", "rich", "dance", "fame", "best"): rect(im, sh, i, *((-1.0, 2.3) if sh["room"] != "fame" else (-.45, 2.6)), V.W0, V.FS + (.6 if sh["room"] == "plain" else .1), V.FS + 2.6, (200, 200, 200), 2)
    if sh["room"] == "fame": rect(im, sh, i, V.DX - .42, V.DX + .42, V.W0, V.FS, V.FS + 2.1, (120, 160, 220), 2)
    if sh["room"] == "plain_back": rect(im, sh, i, V.PD - .45, V.PD + .45, V.BACK, V.FS, V.FS + 2.1, (120, 160, 220), 2)
    if u in (11, 12, 13): im = (im * .5).astype(np.uint8)
    cv2.rectangle(im, (41, 141), (256, 193), (20, 20, 20), -1); cv2.putText(im, "WISHES %d" % V.wishes(f), (55, 175), 0, .7, (255, 255, 255), 2); cv2.rectangle(im, (284, 141), (499, 193), (20, 20, 20), -1); cv2.putText(im, "ENOUGH %d" % (f >= V.MEET), (298, 175), 0, .7, (255, 255, 255), 2); cv2.putText(im, str(f), (8, 24), 0, .6, (255, 255, 255), 1); return im


if __name__ == "__main__":
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); us = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else list(V.RANGE)
    for u in us:
        a, b = V.RANGE[u]; fs = np.linspace(a, b, 10 if b - a > 20 else 5).round().astype(int); ims = [cv2.resize(draw(int(f)), (324, 576), interpolation=cv2.INTER_AREA) for f in fs]; cv2.imwrite(f"{out}/u{u}.jpg", np.vstack([np.hstack(ims[j:j + 5]) for j in range(0, len(ims), 5)])); print("unit", u, flush=True)
    if len(sys.argv) > 3:
        e = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-pix_fmt", "yuv420p", f"{out}/prev.mp4"], stdin=subprocess.PIPE)
        for f in range(1, 811): e.stdin.write(draw(f).tobytes())
        e.stdin.close(); e.wait()
