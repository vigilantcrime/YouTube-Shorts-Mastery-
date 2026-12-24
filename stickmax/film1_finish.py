"""Raw frames -> finished picture of film 1: snow outside the window, steam over hot food, light bloom, film tone, words.
python film1_finish.py RAW OUT --frames all|1,40 [--version A --nowords]"""
import sys, os, argparse, math
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import post as Q, film1_story as V, anim as A
W, H = 1080, 1920


class Finish:
    def __init__(self, words=None):
        self.words = words; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); r = np.sqrt(((X - W / 2) / (W / 2)) ** 2 * .7 + ((Y - H / 2) / (H / 2)) ** 2 * .8); self.vig = (1 - .24 * Q.smooth(.5, 1.3, r))[..., None]
        g = np.random.default_rng(5); n = 2600; self.lo, self.sp = np.array([-4.5, 1.45, -.6]), np.array([9.0, 5.5, 4.6]); self.p = g.uniform(0, 1, (n, 3)) * self.sp; self.v = np.stack([g.normal(.10, .08, n), g.normal(-.03, .05, n), -g.uniform(.45, 1.0, n)], 1); self.a = g.uniform(.55, 1, n); self.ph = g.uniform(0, 6.28, n); self.om = g.uniform(.7, 1.8, n); self.am = g.uniform(.02, .10, n); self.rad = .0040 + .0065 * g.uniform(0, 1, n) ** 2

    def snow(self, sh, i, z, t, amt):
        """flakes live outside the glass and nowhere else: the window frame, the people and the plates all stand in front of them"""
        out = np.zeros((H, W), np.float32); n = int(len(self.p) * amt)
        if n < 5: return out
        p = self.p[:n] + self.v[:n] * t + np.stack([np.sin(self.om[:n] * t + self.ph[:n]), np.cos(.8 * self.om[:n] * t + self.ph[:n]), 0 * self.ph[:n]], 1) * self.am[:n, None]; p = p - np.floor(p / self.sp) * self.sp + self.lo
        q = V.project(sh, i, p); F = 1920 * sh["cam"]["lens"][i] / 36; ok = (q[:, 0] > 0) & (q[:, 0] < W - 1) & (q[:, 1] > 0) & (q[:, 1] < H - 1); q, al, rad = q[ok], self.a[:n][ok], self.rad[:n][ok]; vis = z[q[:, 1].astype(int), q[:, 0].astype(int)] > q[:, 2]; q, al, rad = q[vis], al[vis], rad[vis]; cv = np.zeros((H, W), np.uint8)
        for (x, y, d), a, r in zip(q, al, rad): cv2.circle(cv, (int(x * 16), int(y * 16)), int(max(r * F / d, .8) * 16), int(230 * a), -1, cv2.LINE_AA, 4)
        m = (z > float(np.linalg.norm(sh["cam"]["loc"][i] - np.array([0, 1.2, 1.5]))) * .985).astype(np.float32); return cv2.GaussianBlur(cv.astype(np.float32) / 255, (0, 0), 1.5) * m

    def steam(self, sh, i, z, f):
        """thin wisps that rise from a full plate"""
        out = np.zeros((H // 2, W // 2), np.float32); t = f / 30.0
        hot = [(k, p) for k, p in enumerate(sh["plates"]) if p["vis"][i] and p["food"][i] > .5]
        if sh["u"] == 4: hot = hot[-1:]
        for k, p in hot:
            c = p["p"][i]
            for s in range(4):
                u = np.linspace(0, 1, 26); ph = s * 1.9 + .4; h = .045 + u * (.20 + .03 * math.sin(s)); sway = .012 * np.sin(u * 7 - t * 2.6 + ph) * (.3 + u) + .020 * np.sin(u * 3 - t * 1.3 + ph * 2) * u; X = c + np.stack([(s - 1.5) * .024 + sway, 0 * u - .01, h], 1); q = V.project(sh, i, X); a = np.sin(np.pi * np.clip(u * 1.02, 0, 1)) ** 1.2 * (.55 + .45 * np.sin(t * 1.7 + ph - u * 4)) * (.75 + .25 * math.sin(t * .9 + ph))
                for j in range(25):
                    x, y, d = q[j]
                    if 2 < x < W - 2 and 2 < y < H - 2 and z[int(y), int(x)] > d - .15:
                        cv2.line(out, tuple(int(v * 8) for v in q[j, :2] / 2), tuple(int(v * 8) for v in q[j + 1, :2] / 2), float(max(a[j], 0)), int(2 + 6 * u[j]), cv2.LINE_AA, 3)
        return cv2.resize(cv2.GaussianBlur(out, (0, 0), 3.6), (W, H), interpolation=cv2.INTER_LINEAR)

    @staticmethod
    def her_plate(sh, i, g):
        """soft mask of the green plate where nothing covers it"""
        p = next(q for q in sh["plates"] if q["kind"] == "green"); th = np.linspace(0, 2 * np.pi, 60); R = V.PR_ * .995; q = np.concatenate([V.project(sh, i, p["p"][i] + np.stack([np.cos(th) * R, np.sin(th) * R, 0 * th + h], 1))[:, :2] for h in (.012, .021)]); m = np.zeros((H, W), np.uint8); cv2.fillConvexPoly(m, cv2.convexHull(np.int32(q)), 255, cv2.LINE_AA)
        green = np.clip((g[..., 1] - np.maximum(g[..., 0], g[..., 2] * .9)) * 9 + .25, 0, 1); hi = np.clip((Q.luma(g) - .5) * 4, 0, 1); k = m / 255.0 * np.clip(cv2.GaussianBlur(np.maximum(green, hi).astype(np.float32), (0, 0), 2.0) * 1.5, 0, 1); return cv2.GaussianBlur(k.astype(np.float32), (0, 0), 1.2)[..., None], q.mean(0)

    def __call__(self, rgb, z, f):
        u, sh, i = V.of(f); t = (f if "src" not in sh else sh["F"][i]) / 30.0
        if rgb.shape[1] != W: rgb = np.maximum(cv2.resize(rgb, (W, H), interpolation=cv2.INTER_CUBIC), 0); z = cv2.resize(z, (W, H), interpolation=cv2.INTER_NEAREST)
        x = rgb * 1.12; m = np.maximum(Q.cmax(x), 1e-6); x = x * np.where(m < .5, np.minimum((m / .5) ** (-.10), 1.7), 1.0)[..., None]
        s = self.snow(sh, i, z, t, float(sh["snowf"][i]))[..., None]; x = x * (1 - s * .7) + s * np.array((.30, .37, .56), np.float32)
        light = cv2.resize(cv2.GaussianBlur(cv2.resize(np.minimum(x, 1.5), (27, 48), interpolation=cv2.INTER_AREA), (0, 0), 1.6), (W, H), interpolation=cv2.INTER_LINEAR); st = self.steam(sh, i, z, t * 30)[..., None]; x = x + st * (light * .55 + np.array((.050, .046, .050), np.float32))
        b, hal = Q.bloom(x, thr=.95); x = x + b * .22 * np.array((1.0, .92, .82), np.float32) + np.clip(Q.cmax(hal) - .3, 0, None)[..., None] * .06 * np.array((1.0, .32, .10), np.float32)
        g = Q.srgb_oetf(np.clip(Q.tonemap_hp(x), 0, 1)).astype(np.float32); g = g + .09 * (g - .5) * 4 * g * (1 - g); L = Q.luma(g)[..., None]; g = g + (1 - L) ** 3 * np.array((.004, .010, .030), np.float32); g = L + (g - L) * 1.07; g = np.clip(g, 0, 1) * self.vig
        for c, k in ((0, 1.0009), (2, .9991)): g[..., c] = cv2.warpAffine(np.ascontiguousarray(g[..., c]), np.float32([[k, 0, (1 - k) * W / 2], [0, k, (1 - k) * H / 2]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        n = cv2.resize(np.random.default_rng(f * 7919).standard_normal((H // 2, W // 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR); L = Q.luma(g); g = g + (n * .009 * (.4 + 2.4 * L * (1 - L)))[..., None]
        if sh.get("flash"):                          # memory: the room fades, her plate does not
            k, c = self.her_plate(sh, i, g); L = Q.luma(g)[..., None]; dim = (L + (g - L) * .16) * np.array((.32, .38, .74), np.float32); gl = cv2.resize(cv2.GaussianBlur(cv2.resize(k[..., 0], (270, 480)), (0, 0), 12), (W, H))[..., None]; g = dim * (1 - k) + np.clip(g * 1.18, 0, 1) * k + gl * .10 * np.array((.25, 1.0, .50), np.float32) * (1 - k)
        g = np.ascontiguousarray(np.clip(g, 0, 1).astype(np.float32))
        if self.words: self.words(g, f)
        return (np.clip(g, 0, 1) * 255 + .5).astype(np.uint8)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("raw"); ap.add_argument("out"); ap.add_argument("--frames"); ap.add_argument("--version", default="A"); ap.add_argument("--handle", default="@TheStickMaxTV"); ap.add_argument("--nowords", action="store_true"); a = ap.parse_args()
    from stage_v12 import read_exr
    w = None
    if not a.nowords:
        from film1_overlay import Words
        w = Words(a.handle, a.version)
    F = Finish(w); os.makedirs(a.out, exist_ok=True)
    if a.frames == "all": a.frames = ",".join(sorted(p[:4] for p in os.listdir(a.raw) if p.endswith(".exr") and p[0] != "_"))
    for f in map(int, a.frames.split(",")): cv2.imwrite(f"{a.out}/{f:04d}.png", F(*read_exr(f"{a.raw}/{f:04d}.exr"), f)[..., ::-1])
