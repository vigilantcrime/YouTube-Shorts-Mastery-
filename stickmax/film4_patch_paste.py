"""Sets the new pieces into the finished pictures, with a soft edge: python film4_patch_paste.py PIECES OLDPNG NEWPNG [frames]"""
import sys, os, json, numpy as np, cv2
from multiprocessing import Pool
import film4_finish as FN, post as Q
P, OLD, NEW = sys.argv[1:4]; HERE = os.path.dirname(os.path.abspath(__file__)); RECT = json.load(open(f"{HERE}/farm/film4_rects.json")); ST = {}
CAP = float(os.environ.get("CAP", 2.5))
ramp = np.concatenate([np.linspace(0, 1.2, 1500), np.linspace(1.21, 40, 1500)]).astype(np.float32)


def fwd(x):
    x = x * 1.12; x = x * np.where(x < .5, np.minimum((np.maximum(x, 1e-6) / .5) ** (-.10), 1.7), 1.0); g = np.asarray(Q.srgb_oetf(np.clip(Q.tonemap_hp(np.repeat(x[None, :, None], 3, 2)), 0, 1)))[0, :, 0]; return np.maximum.accumulate(g + .09 * (g - .5) * 4 * g * (1 - g))


def one(f):
    if not ST: cv2.setNumThreads(1); ST["F"] = FN.Finish(None); ST["lut"] = fwd(ramp)
    fn = ST["F"]; old = cv2.imread(f"{OLD}/{f:04d}.png")[..., ::-1]; g = old.astype(np.float32) / 255 / fn.vig; x = np.minimum(np.interp(g, ST["lut"], ramp), CAP).astype(np.float32);        # clipped highlights must not be blown up: they would add a false red glow
    z = np.full((1920, 1080), 6.0, np.float32); m = np.zeros((1920, 1080), np.float32); d = np.load(f"{P}/{f:04d}.npz")
    for k, (x0, y0, x1, y1) in enumerate(RECT[str(f)]):
        c = d[f"c{k}"].astype(np.float32); assert c.shape[:2] == (y1 - y0, x1 - x0), (f, c.shape, x0, y0, x1, y1); x[y0:y1, x0:x1] = c; z[y0:y1, x0:x1] = d[f"z{k}"]
        e = np.full(c.shape[:2], 99.0, np.float32); yy, xx = np.mgrid[0:y1 - y0, 0:x1 - x0]
        for a, on in ((xx, x0 > 0), (x1 - x0 - 1 - xx, x1 < 1080), (yy, y0 > 0), (y1 - y0 - 1 - yy, y1 < 1920)):
            if on: e = np.minimum(e, a)
        w = np.clip((e - 3) / 24, 0, 1); m[y0:y1, x0:x1] = np.maximum(m[y0:y1, x0:x1], w * w * (3 - 2 * w))
    new = fn(x, z, f); r = old * (1 - m[..., None]) + new * m[..., None]; cv2.imwrite(f"{NEW}/{f:04d}.png", (r + .5).clip(0, 255).astype(np.uint8)[..., ::-1]); q = (m > .02) & (m < .6); return f, round(float(np.abs(new.astype(float) - old)[q].mean()), 2) if q.any() else 0


if __name__ == "__main__":
    os.makedirs(NEW, exist_ok=True); fr = [int(x) for x in sys.argv[4].split(",")] if len(sys.argv) > 4 else [int(k) for k in RECT]
    with Pool(3) as p: R = p.map(one, fr, 4)
    print("edge difference new/old: mean %.2f, worst %s" % (np.mean([q[1] for q in R]), sorted(R, key=lambda q: -q[1])[:6]))
