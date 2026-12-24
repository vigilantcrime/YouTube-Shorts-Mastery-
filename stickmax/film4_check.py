"""The measurable checks on the finished pictures and files.  python film4_check.py PNGDIR FINALDIR"""
import sys, os, json, subprocess, numpy as np, cv2
import film4_year as V
P, D = sys.argv[1:3]; bad = []; strong = {}; seen = {"he": 0, "seller": 0}; early = 0; prev = None; dif = []; pu = None
im = lambda f: cv2.imread(f"{P}/{f:04d}.png")
for f in range(1, 811):
    if 623 <= f <= 658 or not os.path.exists(f"{P}/{f:04d}.png"):
        prev = None; continue
    x = im(f)[..., ::-1].astype(np.int16); u, i = V.where(f); sh = V.unit(u); g = (x[..., 1] - np.maximum(x[..., 0], x[..., 2])) > 26; keep = np.zeros(g.shape, np.uint8)
    for nm in ("he", "seller"):
        ac = next(q for q in sh["actors"] if q["name"] == nm); m, _ = V.mark(ac, i); p = V.project(sh, i, m); s = 1920 * sh["cam"]["lens"][i] / 36 / p[2]; k = np.zeros(g.shape, np.uint8); cv2.circle(k, tuple(p[:2].astype(int)), int(.062 * s), 1, -1); keep |= k; n = int((g & (k > 0)).sum())
        if f <= 156:
            seen[nm] += n > 60
    early += f <= 156; o = int((g & (keep == 0)).sum())
    if o > 40:
        bad.append((f, o))
    small = cv2.resize(x.astype(np.float32), (270, 480), interpolation=cv2.INTER_AREA)
    if prev is not None and pu == u:
        dif.append((f, float(np.abs(small - prev).mean())))
    prev, pu = small, u
print("mark visible in frames 1-156:", {k: f"{v}/{early}" for k, v in seen.items()}); print("green away from the mark:", len(bad), "frames", bad[:12])
d = np.array([q[1] for q in dif]); fr = [q[0] for q in dif]; med = np.array([np.median(d[max(0, k - 5):k + 6]) for k in range(len(d))]); j = np.where(d > 2.2 * med + .8)[0]; print("sudden changes inside a shot:", [(fr[k], round(d[k], 1), round(med[k], 1)) for k in j[:15]])
if os.path.exists(f"{P}/0810.png") and os.path.exists(f"{P}/0001.png"):
    q = lambda a, b: round(float(np.abs(im(a).astype(float) - im(b)).mean()), 2); print("step 809>810", q(809, 810), "810>1", q(810, 1), "1>2", q(1, 2))
g = [V.gold(f) for f in range(1, 659)]; y = [V.years(f) for f in range(1, 659)]; print("score: gold only rises", all(b >= a for a, b in zip(g, g[1:])), "| years only fall", all(b <= a for a, b in zip(y, y[1:])))
for n in ("film4_A.mp4", "film4_B.mp4", "film4_effects-only.mp4"):
    p = f"{D}/{n}"
    if os.path.exists(p):
        r = json.loads(subprocess.run(["ffprobe", "-v", "error", "-count_packets", "-show_streams", "-show_format", "-of", "json", p], capture_output=True, text=True).stdout); v = r["streams"][0]; e = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "ebur128=peak=true", "-vn", "-f", "null", "-"], capture_output=True, text=True).stderr.split("Summary")[-1].split()
        print(n, v["codec_name"], v["width"], v["height"], v["r_frame_rate"], v["nb_read_packets"], "frames", r["format"]["duration"], "s", round(int(r["format"]["size"]) / 1e6, 1), "MB", "I", e[e.index("I:") + 1], "TP", e[e.index("Peak:") + 1])
