"""python film2_check.py PNGDIR : numbers for the finished pictures (accent colour, words, loop, jumps)"""
import sys, os, glob, numpy as np, cv2
import film2_sorrys as V
from film2_overlay import Words
D = sys.argv[1]; fs = sorted(int(os.path.basename(p)[:4]) for p in glob.glob(D + "/*.png")); U = {u: V.unit(u) for u in {next(k for k, (a, b) in V.RANGE.items() if a <= f <= b) for f in fs}}
rd = lambda f: cv2.imread(f"{D}/{f:04d}.png"); prev = None; dif = {}; worst = (0, 0); see = {}
for f in fs:
    im = rd(f); h, w = im.shape[:2]; s = h / 1920; hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); m = ((hsv[..., 0] > 55) & (hsv[..., 0] < 92) & (hsv[..., 1] > 110) & (hsv[..., 2] > 45)).astype(np.uint8)
    u = next(k for k, (a, b) in V.RANGE.items() if a <= f <= b); sh = U[u]; i = f - V.RANGE[u][0] + sh.get("off", 0); P = [V.project(sh, i, p["p"][i]) for p in sh["props"] if p["kind"] in ("gframe", "picket")]
    P += [V.project(sh, i, p["p"][i] + np.array(V.quat_up(p["q"][i]))) for p in sh["props"] if p["kind"] == "picket"] if hasattr(V, "quat_up") else []
    x0, x1 = min(p[0] for p in P) - 330, max(p[0] for p in P) + 330; y0 = min(p[1] for p in P) - 620; o = m.copy(); o[int(max(y0 * s, 0)):, int(max(x0 * s, 0)):int(max(min(x1 * s, w), 0))] = 0; n = int(o.sum() / s / s); see[f] = int(m.sum() / s / s)
    if n > worst[0]: worst = (n, f)
    if prev is not None and prev[0] == f - 1: dif[f] = float(np.abs(im.astype(np.int16) - prev[1]).mean())
    prev = (f, im.astype(np.int16))
print("accent colour outside the gate, worst frame: %d px at %d" % worst); print("gate visible px, min per frame:", sorted((v, k) for k, v in see.items())[:4])
cuts = {a for a, b in V.RANGE.values()}; j = sorted(((v, k) for k, v in dif.items() if k not in cuts), reverse=True)[:8]; print("largest frame-to-frame change inside a shot:", [(k, round(v, 1)) for v, k in j])
if 1 in fs and 810 in fs: print("810 -> 1 change %.2f" % np.abs(rd(1).astype(np.int16) - rd(810)).mean(), "| 1 -> 2 change", dif.get(2), "| 809 -> 810", dif.get(810))
for v in "AB":
    W = Words("@TheStickMaxTV", v); b = [9999, 9999, 0, 0]
    for f in range(1, 811, 3):
        a = np.zeros((1920, 1080, 3), np.float32) + .35; c = a.copy(); W(c, f); y, x = np.where(np.abs(c - a).max(2) > .45)
        if len(x): b = [min(b[0], x.min()), min(b[1], y.min()), max(b[2], x.max()), max(b[3], y.max())]
    print(v, "bright letters inside x %d-%d, y %d-%d (allowed 65-1015, 280-1240)" % (b[0], b[2], b[1], b[3]))
