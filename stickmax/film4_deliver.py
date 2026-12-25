"""Finished pictures + flashbacks + words + sound -> the files to post.
python film4_deliver.py PNGDIR OUTDIR [--cover 30] [--preview]"""
import os, sys, argparse, subprocess
import numpy as np, cv2
from multiprocessing import Pool
import film4_year as V, body_v12 as B, anim as A
from film4_overlay import Words
from post import to709
ap = argparse.ArgumentParser(); ap.add_argument("png"); ap.add_argument("out"); ap.add_argument("--handle", default="@TheStickMaxTV"); ap.add_argument("--cover", type=int, default=30); ap.add_argument("--still", help="f1,f2: only these frames, as pictures"); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); WD = {}; LIFT = .78        # a gentle lift for phones in daylight: median near 50


def load(p):
    return np.ascontiguousarray(cv2.imread(p)[..., ::-1].astype(np.float32) / 255)


def flash(f):
    """a memory of an earlier frame: everything falls back except the mark on both shoulders and the hand that said stop"""
    u, i = V.where(f); im = load(f"{a.png}/{V.RANGE[u][0] + i:04d}.png"); sh = V.unit(u); H, W = im.shape[:2]; k = np.zeros((H, W), np.uint8); st = np.zeros((H, W), np.float32); s = lambda z: 1920 * sh["cam"]["lens"][i] / 36 / z
    se = next(q for q in sh["actors"] if q["name"] == "seller")
    def cap(q, nm, v, grow):
        j = B.PR.index(nm); p, r = V.project(sh, i, q["a"][i, j]), V.project(sh, i, q["b"][i, j]); t = np.linspace(0, 1, 24)
        for w in t:
            c = p * (1 - w) + r * w; R = B.R0[j] * (1 - w) + B.R1[j] * w; cv2.circle(k, (int(c[0] * 16), int(c[1] * 16)), int(max(R * s(c[2]) + grow, 1) * 16), v, -1, cv2.LINE_AA, 4)
    he = next(q for q in sh["actors"] if q["name"] == "he")
    for nm in ("uaR", "faR", "hnR"):
        cap(se, nm, 255, 1)
    for nm in B.PR:                                                 # the buyer stands in front of that arm
        cap(he, nm, 0, 1)
    for q in (he, se):
        m, d = V.mark(q, i); p = V.project(sh, i, m); cv2.circle(st, tuple(p[:2].astype(int)), int(.06 * s(p[2])), 1.0, -1, cv2.LINE_AA)
    p, r = V.project(sh, i, V.HG + V.Z * .02), V.project(sh, i, V.HG + V.Z * (V.HGH - .03)); w = .085 * s(p[2]); y, x_ = np.mgrid[0:H, 0:W]; k[(np.abs(x_ - p[0]) < w) & (y < p[1]) & (y > r[1]) & (im[..., 0] - im[..., 2] < .42)] = 0        # the sand stays dark
    k = cv2.GaussianBlur(k.astype(np.float32) / 255, (0, 0), 2.5)[..., None]; L = im @ np.array((.2126, .7152, .0722), np.float32); L = L[..., None]; dim = (L + (im - L) * .16) * np.array((.30, .36, .74), np.float32); x = dim * (1 - k) + np.clip(im * 1.12, 0, 1) * k
    g = np.clip(im[..., 1] - np.maximum(im[..., 0], im[..., 2]) - .035, 0, 1) * 9; g = np.clip(g, 0, 1) * cv2.GaussianBlur(st, (0, 0), 4); m, d = V.mark(he, i); up = A.unit(np.cross(np.cross(d, V.Z), d)); sd = np.cross(up, d); r = [V.MR_ * (1 if q % 2 == 0 else .5) for q in range(10)]
    pt = np.array([V.project(sh, i, m + sd * r[q] * np.sin(q * np.pi / 5) + up * r[q] * np.cos(q * np.pi / 5))[:2] for q in range(10)]); pg = np.zeros((H, W), np.uint8); cv2.fillPoly(pg, [(pt * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    g = np.maximum(g, pg.astype(np.float32) / 255); im = im * (1 - pg[..., None] / 255.0) + np.array((.10, .52, .27), np.float32) * (pg[..., None] / 255.0)        # the whole star, also where the light hits it
    x = x * (1 - g[..., None]) + np.clip(im * 1.25 + np.array((.03, .30, .12), np.float32), 0, 1) * g[..., None]; halo = cv2.GaussianBlur(g, (0, 0), 16)[..., None] * np.array((.10, 1.0, .35), np.float32) * 1.3; return np.ascontiguousarray(np.clip(x + halo * (1 - x), 0, 1).astype(np.float32))


def raw(f):
    return flash(f) if V.RANGE[8][0] <= f <= V.RANGE[10][1] else load(f"{a.png}/{f:04d}.png")


def one(q):
    f, v = q
    if v not in WD:
        cv2.setNumThreads(1); WD[v] = Words(a.handle, v)
    im = np.ascontiguousarray(np.clip(raw(f), 0, 1) ** LIFT).astype(np.float32); WD[v](im, f); return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)


def enc(out, wav, src=None):
    inp = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-"] if src is None else ["-i", src]
    v = [*to709("yuv420p"), "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "14", "-maxrate", "24M", "-bufsize", "36M", "-threads", "3"] if src is None else ["-c:v", "copy"]
    return ["nice", "-n", "10", "ffmpeg", "-y", "-loglevel", "error", *inp, "-i", wav, "-map", "0:v", "-map", "1:a", *v, "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", "-t", "27", out]


if __name__ == "__main__":
    os.makedirs(a.out, exist_ok=True)
    if a.still:
        for f in map(int, a.still.split(",")):
            cv2.imwrite(f"{a.out}/w{f:04d}.png", one((f, "A"))[..., ::-1])
        sys.exit()
    miss = [f for f in range(1, 811) if not V.RANGE[8][0] <= f <= V.RANGE[10][1] and not os.path.exists(f"{a.png}/{f:04d}.png")]; assert not miss, (len(miss), miss[:20])
    with Pool(3) as p:
        for v in "AB":
            e = subprocess.Popen(enc(f"{a.out}/film4_{v}.mp4", f"{HERE}/out/film4/mix.wav"), stdin=subprocess.PIPE)
            for b in p.imap(one, [(f, v) for f in range(1, 811)], 4):
                e.stdin.write(b.tobytes())
            e.stdin.close(); assert e.wait() == 0
    subprocess.run(enc(f"{a.out}/film4_effects-only.mp4", f"{HERE}/out/film4/sfx_only.wav", f"{a.out}/film4_A.mp4"), check=True); cv2.imwrite(f"{a.out}/cover.png", one((a.cover, "A"))[..., ::-1])
    open(f"{a.out}/caption.txt", "w").write("How much gold for one year of your life?\nSend this to someone who never stops working.\nFollow for the next question.\n")
