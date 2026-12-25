"""The measurable checks on the finished pictures and files.  python film7_check.py PNGDIR FINALDIR"""
import sys, os, json, subprocess, numpy as np, cv2
import film7_fine as V
P, D = sys.argv[1:3]; bad = []; seen = {}; prev = None; dif = []; pu = None
im = lambda f: cv2.imread(f"{P}/{f:04d}.png")
for f in range(1, 811):
    if 641 <= f <= 676 or not os.path.exists(f"{P}/{f:04d}.png"):
        prev = None; continue
    x = im(f)[..., ::-1].astype(np.int16); u, i = V.where(f); sh = V.unit(u); r, g, b = x[..., 0], x[..., 1], x[..., 2]; v = (b > r + 14) & (r > g + 14); keep = np.zeros(v.shape, np.uint8)
    for q in sh["actors"]:                                          # violet belongs to the scarf only
        if "scarf" not in q: continue
        for s_ in q["scarf"]:
            p = V.project(sh, i, np.asarray(s_[i]).reshape(-1, 3))[:, :2]; cv2.fillConvexPoly(keep, cv2.convexHull(p.astype(np.float32)).astype(np.int32), 1)
    n = int((v & (keep > 0)).sum()); keep = cv2.dilate(keep, np.ones((25, 25), np.uint8)); o = int((v & (keep == 0)).sum()); t = seen.setdefault(u, [0, 0]); t[0] += n > 60; t[1] += 1
    if o > 60: bad.append((f, o))
    small = cv2.resize(x.astype(np.float32), (270, 480), interpolation=cv2.INTER_AREA)
    if prev is not None and pu == u:
        dif.append((f, float(np.abs(small - prev).mean())))
    prev, pu = small, u
print("scarf seen per shot:", {k: f"{a}/{b}" for k, (a, b) in seen.items()}); print("violet away from the scarf:", len(bad), "frames", bad[:12])
d = np.array([q[1] for q in dif]); fr = [q[0] for q in dif]; med = np.array([np.median(d[max(0, k - 5):k + 6]) for k in range(len(d))]); j = np.where(d > 2.2 * med + .8)[0]; print("sudden changes inside a shot:", [(fr[k], round(d[k], 1), round(med[k], 1)) for k in j[:15]])
if os.path.exists(f"{P}/0810.png") and os.path.exists(f"{P}/0001.png"):
    q = lambda a, b: round(float(np.abs(im(a).astype(float) - im(b)).mean()), 2); print("step 809>810", q(809, 810), "810>1", q(810, 1), "1>2", q(1, 2))
g = [V.fine(f) for f in range(1, 811)]; y = [V.asked(f) for f in range(1, 811)]; print("score: both only rise", all(b >= a for a, b in zip(g, g[1:])) and all(b >= a for a, b in zip(y, y[1:])), "start", g[0], y[0], "end", g[-1], y[-1])
for n in ("film7_A.mp4", "film7_B.mp4", "film7_effects-only.mp4"):
    p = f"{D}/{n}"
    if os.path.exists(p):
        r = json.loads(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-show_streams", "-show_format", "-of", "json", p], capture_output=True, text=True).stdout); v = r["streams"][0]; e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr.split("Summary")[-1].split()
        print(n, v["codec_name"], v["width"], v["height"], v["r_frame_rate"], v["nb_read_packets"], "frames", r["format"]["duration"], "s", round(int(r["format"]["size"]) / 1e6, 1), "MB", "I", e[e.index("I:") + 1], "TP", e[e.index("Peak:") + 1])
