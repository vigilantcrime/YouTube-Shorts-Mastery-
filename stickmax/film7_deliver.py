"""Finished pictures + flashbacks + words + sound -> the files to post.
python film7_deliver.py PNGDIR OUTDIR [--cover 30] [--preview]"""
import os, sys, argparse, subprocess
import numpy as np, cv2
from multiprocessing import Pool
import film7_fine as V, body_v12 as B, anim as A
from film7_overlay import Words
from post import to709
ap = argparse.ArgumentParser(); ap.add_argument("png"); ap.add_argument("out"); ap.add_argument("--handle", default="@TheStickMaxTV"); ap.add_argument("--cover", type=int, default=12); ap.add_argument("--still", help="f1,f2: only these frames, as pictures"); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); WD = {}


def load(p):
    return np.ascontiguousarray(cv2.imread(p)[..., ::-1].astype(np.float32) / 255)


def flash(f):
    """a memory of an earlier frame: everything falls back except the one who had stopped and was looking back"""
    u, i = V.where(f); im = load(f"{a.png}/{V.RANGE[u][0] + i:04d}.png"); sh = V.unit(u); H, W = im.shape[:2]; k = np.zeros((H, W), np.uint8); s = lambda z: 1920 * sh["cam"]["lens"][i] / 36 / z; P = lambda p: V.project(sh, i, p)
    def cap(q, nm, v, grow):
        j = B.PR.index(nm); p, r = P(q["a"][i, j]), P(q["b"][i, j])
        for w in np.linspace(0, 1, 24):
            c = p * (1 - w) + r * w; R = B.R0[j] * (1 - w) + B.R1[j] * w; cv2.circle(k, (int(c[0] * 16), int(c[1] * 16)), int(max(R * s(c[2]) + grow, 1) * 16), v, -1, cv2.LINE_AA, 4)
    ac = {q["name"]: q for q in sh["actors"]}; qt = ac["quiet"]; far = lambda q: P(q["fr"]["C"][i])[2]
    for nm in B.PR: cap(qt, nm, 255, 1)
    for g in qt["scarf"]:
        p = P(np.asarray(g[i]).reshape(-1, 3))[:, :2].reshape(*g[i].shape[:2], 2)
        for m in range(p.shape[0] - 1):
            cv2.fillConvexPoly(k, cv2.convexHull((np.concatenate([p[m], p[m + 1]]) * 16).astype(np.int32)), 255, cv2.LINE_AA, 4)
    X = np.linspace(V.BX0, V.BX1, 2)
    for z in range(3):                                              # the back of the bench stands in front of the legs
        z0 = V.SEAT + .155 + z * .112; y = .272 + z * .020; q = np.array([P(np.array(v))[:2] for v in ((X[0], y, z0 - .046), (X[1], y, z0 - .046), (X[1], y, z0 + .046), (X[0], y, z0 + .046))]); cv2.fillConvexPoly(k, (q * 16).astype(np.int32), 0, cv2.LINE_AA, 4)
    for q in ac.values():
        if q is qt or far(q) > far(qt) or ("vis" in q and not q["vis"][i]): continue
        for nm in B.PR: cap(q, nm, 0, 2)
    k = k.astype(np.float32) / 255; halo = cv2.GaussianBlur(k, (0, 0), 38)[..., None] * np.array((1.0, .70, .38), np.float32) * .42; k = cv2.GaussianBlur(k, (0, 0), 2.0)[..., None]
    L = (im @ np.array((.2126, .7152, .0722), np.float32))[..., None]; dim = (L + (im - L) * .18) * np.array((.26, .32, .56), np.float32); x = dim + halo * (1 - dim) * (1 - k); x = x * (1 - k) + np.clip(im * 1.30 + .03, 0, 1) * k
    return np.ascontiguousarray(np.clip(x, 0, 1).astype(np.float32))


def raw(f):
    return flash(f) if V.RANGE[8][0] <= f <= V.RANGE[10][1] else load(f"{a.png}/{f:04d}.png")


def one(q):
    f, v = q
    if v not in WD:
        cv2.setNumThreads(1); WD[v] = Words(a.handle, v)
    im = raw(f); WD[v](im, f); return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)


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
            e = subprocess.Popen(enc(f"{a.out}/film7_{v}.mp4", f"{HERE}/out/film7/mix.wav"), stdin=subprocess.PIPE)
            for b in p.imap(one, [(f, v) for f in range(1, 811)], 4):
                e.stdin.write(b.tobytes())
            e.stdin.close(); assert e.wait() == 0
    subprocess.run(enc(f"{a.out}/film7_effects-only.mp4", f"{HERE}/out/film7/sfx_only.wav", f"{a.out}/film7_A.mp4"), check=True); cv2.imwrite(f"{a.out}/cover.png", one((a.cover, "A"))[..., ::-1])
    open(f"{a.out}/caption.txt", "w").write("Everyone hears \u201cI\u2019m fine.\u201d Someone hears you. Send this to the one who asks twice.\nFollow for the next question.\n")
