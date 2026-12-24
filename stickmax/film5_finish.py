"""Raw frames -> finished picture: rain in depth, splashes on the pavement, dry under the umbrella, bloom, film tone.
python film5_finish.py RAW OUT --frames 1,40|all [--nowords --version A]"""
import sys, os, argparse, math
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import post as Q, film5_watched as V, anim as A, body_v12 as B
W, H = 1080, 1920
R_CAN = .56


class Rain:
    def __init__(self, seed=5):
        r = np.random.default_rng(seed); self.box = np.array([[-7.0, -6.6, 0.0], [12.5, 5.2, 6.0]]); n = 9000; self.sp = self.box[1] - self.box[0]
        self.p, self.v, self.a = r.uniform(0, 1, (n, 3)) * self.sp, np.stack([r.normal(.5, .10, n), r.normal(0, .08, n), -r.uniform(6.5, 8.5, n)], 1), r.uniform(.5, 1, n)
        m = 3400; self.g = r.uniform([-3.5, .02], [10.0, 3.6], (m, 2)); self.gt, self.gp, self.gs = r.uniform(0, 1, m), r.uniform(.42, .75, m), r.uniform(.6, 1.3, m)
        self.jit = r.uniform(-.25, .25, (m, 16, 2)); self.dir = r.uniform(0, 2 * math.pi, (m, 5)); self.dv = r.uniform(.5, 1, (m, 5))

    def cam(self, sh, i):
        c = sh["cam"]; f = A.unit(c["aim"][i] - c["loc"][i]); r = A.unit(np.cross(f, V.Z)); return c["loc"][i], np.stack([r, np.cross(r, f), f]), H * c["lens"][i] / 36, c["focus"][i], c["lens"][i] / 1000 / c["fstop"][i]

    @staticmethod
    def dry(sh, i, p):
        """under the umbrella; the rain slants, so the dry place is a little downwind"""
        t = sh["umb"]["top"][i]; dz = t[2] - p[:, 2]; return (dz > .12) & (np.hypot(p[:, 0] - t[0] - .066 * dz, p[:, 1] - t[1]) < R_CAN * .97)

    def draw(self, sh, i, z, t, amt):
        out = np.zeros((H, W), np.float32); loc, R, F, fd, ap = self.cam(sh, i); n = int(len(self.p) * amt); at = lambda tt: self.p[:n] + self.v[:n] * tt
        a = at(t); base = np.floor(a / self.sp) * self.sp; p1 = a - base + self.box[0]; p0 = at(t - 1 / 60) - base + self.box[0]; c1, c0 = (p1 - loc) @ R.T, (p0 - loc) @ R.T
        ok = (c1[:, 2] > .55) & (c0[:, 2] > .5) & ~self.dry(sh, i, p1) & (p1[:, 2] > np.where(p1[:, 1] > 0, .15, .02)); c1, c0, al = c1[ok], c0[ok], self.a[:n][ok]
        q1, q0, d = c1[:, :2] / c1[:, 2:] * F * [1, -1] + [W / 2, H / 2], c0[:, :2] / c0[:, 2:] * F * [1, -1] + [W / 2, H / 2], c1[:, 2]; inn = (q1[:, 0] > -60) & (q1[:, 0] < W + 60) & (q1[:, 1] > -200) & (q1[:, 1] < H + 200); q1, q0, d, al = q1[inn], q0[inn], d[inn], al[inn]
        xi, yi = np.clip(q1[:, 0], 0, W - 1).astype(int), np.clip(q1[:, 1], 0, H - 1).astype(int); vis = z[yi, xi] > d - .02; q1, q0, d, al = q1[vis], q0[vis], d[vis], al[vis]
        coc = ap * F * np.abs(1 / d - 1 / fd) / 2 * .55; px = .0011 * F / d; ed = np.array([0, 1.0, 2.2, 4.5, 9, 18, 99.0])
        for k in range(6):
            m = (coc >= ed[k]) & (coc < ed[k + 1])
            if not m.any(): continue
            s = min(float(coc[m].mean()), 26); q = 1 if s < 3 else 2; cv = np.zeros((H // q, W // q), np.uint8); sg = max(s / 2, .55) / q
            for (x1, y1), (x0, y0), pr, ao in zip(q1[m] / q, q0[m] / q, px[m] / q, al[m]):
                w = max(1, int(round(2 * pr))); cv2.line(cv, (int(x0 * 16), int(y0 * 16)), (int(x1 * 16), int(y1 * 16)), int(255 * min(1.0, 2 * pr / w) * ao * .85), w, cv2.LINE_AA, 4)
            g = cv2.GaussianBlur(cv.astype(np.float32) / 255, (0, 0), sg); out += (g if q == 1 else cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR)) * (1 + .25 * s ** .5)
        return np.clip(out, 0, 1)

    def splash(self, sh, i, z, t, still=False):
        """drops bursting on the pavement: a ring that opens and a few beads thrown up"""
        loc, R, F, fd, ap = self.cam(sh, i); u = t / self.gp + self.gt; k = np.floor(u).astype(int); age = (u - k) * self.gp; live = age < .20
        P = np.c_[self.g + self.jit[np.arange(len(k)), k % 16], np.where(self.g[:, 1] > .25, .152, .162)]; live &= P[:, 1] > .03; live &= ~self.dry(sh, i, P); cv = np.zeros((H, W), np.uint8)
        c = (P - loc) @ R.T; live &= c[:, 2] > .8; ix = np.where(live)[0]; out = np.zeros((H, W), np.float32)
        for j in ix:
            d = c[j, 2]; x, y = c[j, 0] / d * F + W / 2, H / 2 - c[j, 1] / d * F
            if not (-20 < x < W + 20 and 200 < y < H + 20): continue
            if z[min(max(int(y), 0), H - 1), min(max(int(x), 0), W - 1)] < d - .10: continue
            a = age[j] / .20; sc = F / d; coc = ap * F * abs(1 / d - 1 / fd) / 2 * .55; rr = (.006 + .030 * a ** .6) * self.gs[j] * sc; tilt = abs((loc[2] - .15) / d); fade = (1 - a) ** 1.3 / (1 + coc * .5) * min(1, sc / 520)
            cv2.ellipse(cv, (int(x * 16), int(y * 16)), (int(max(rr, 1) * 16), int(max(rr * tilt, .6) * 16)), 0, 0, 360, int(120 * fade), 1 if sc < 700 else 2, cv2.LINE_AA, 4)
            for q in range(5):
                e = self.dir[j, q]; hh = max(0, (.75 * age[j] - 4.9 * age[j] ** 2) * self.dv[j, q] * 1.15) * self.gs[j]; bx = P[j] + np.array([math.cos(e) * .22 * age[j], math.sin(e) * .22 * age[j], hh]); b = R @ (bx - loc)
                cv2.circle(cv, (int((b[0] / b[2] * F + W / 2) * 16), int((H / 2 - b[1] / b[2] * F) * 16)), int(max(.0018 * sc, .55) * 16), int(190 * fade), -1, cv2.LINE_AA, 4)
        return cv2.GaussianBlur(cv.astype(np.float32) / 255, (0, 0), .7)


class Finish:
    def __init__(self, words=None):
        self.w, self.words = Rain(), words; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); r = np.sqrt(((X - W / 2) / (W / 2)) ** 2 * .7 + ((Y - H / 2) / (H / 2)) ** 2 * .8); self.vig = (1 - .26 * Q.smooth(.5, 1.3, r))[..., None]

    @staticmethod
    def friend(sh, i, z):
        """soft mask of the one with the umbrella, only where nobody stands in front"""
        ac = next(a for a in sh["actors"] if a["name"] == "helper"); m = np.zeros((H, W), np.uint8); S = lambda p: V.project(sh, i, p)
        for p, q, r in zip(ac["a"][i], ac["b"][i], np.maximum(B.R0, B.R1)):
            u, v = S(p), S(q); s = H * sh["cam"]["lens"][i] / 36 / u[2]; cv2.line(m, tuple(int(c) for c in u[:2]), tuple(int(c) for c in v[:2]), 255, max(2, int(2 * r * s)) + 3, cv2.LINE_AA)
        U = sh["umb"]; p, d = U["p"][i], U["d"][i]; e = A.unit(np.cross(d, [.3, 1, .1])); e2 = np.cross(d, e); pts = [p + d * 1.12] + [p + d * h + (e * math.cos(a) + e2 * math.sin(a)) * r for h, r in ((.85, .575), (1.04, .30)) for a in np.arange(0, 6.28, .2)]
        cv2.fillConvexPoly(m, cv2.convexHull(np.array([S(x)[:2] for x in pts], np.float32)).astype(np.int32), 255, cv2.LINE_AA); u, v = S(p - d * .1), S(p + d); cv2.line(m, tuple(int(c) for c in u[:2]), tuple(int(c) for c in v[:2]), 255, 9, cv2.LINE_AA)
        dd = S(ac["fr"]["C"][i])[2]; near = cv2.medianBlur(((z > dd - .85) & (z < dd + .9)).astype(np.uint8) * 255, 11) / 255.0; return cv2.GaussianBlur(((m / 255.0) * near).astype(np.float32), (0, 0), 2.0)[..., None]

    def __call__(self, rgb, z, f, unit=None, i=None):
        u = unit or next(k for k, (a, b) in V.RANGE.items() if a <= f <= b); sh = V.unit(u); i = f - V.RANGE[u][0] + sh.get("off", 0) if i is None else i; f0 = f; f = f if "src" not in sh else V.RANGE[sh["src"]][0] + i
        if rgb.shape[1] != W: rgb = np.maximum(cv2.resize(rgb, (W, H), interpolation=cv2.INTER_CUBIC), 0); z = cv2.resize(z, (W, H), interpolation=cv2.INTER_NEAREST)
        x = rgb * 1.12; m = np.maximum(Q.cmax(x), 1e-6); x = x * np.where(m < .5, np.minimum((m / .5) ** (-.10), 1.7), 1.0)[..., None]
        x = x + np.clip(1 - np.exp(-np.clip(z - 6.0, 0, 30) / 34), 0, .35)[..., None] * np.array((.022, .034, .075), np.float32); tt = (f - (810 if f >= 742 else 0)) / 30.0 + 40.0        # rain time runs through the loop
        light = cv2.resize(cv2.GaussianBlur(cv2.resize(np.minimum(x, 1.5), (27, 48), interpolation=cv2.INTER_AREA), (0, 0), 1.6), (W, H), interpolation=cv2.INTER_LINEAR)
        amt = .62 if f < 421 else (float(np.interp(f, [421, 511, 700, 742, 810], [.62, 1.0, 1.0, .62, .62])))
        x = x + self.w.draw(sh, i, z, tt, amt)[..., None] * (light * .85 + np.array((.030, .042, .075), np.float32)); x = x + self.w.splash(sh, i, z, tt)[..., None] * (light * 1.1 + np.array((.05, .07, .13), np.float32))
        b, hal = Q.bloom(x, thr=.95); x = x + b * .22 * np.array((1.0, .92, .82), np.float32) + np.clip(Q.cmax(hal) - .3, 0, None)[..., None] * .06 * np.array((1.0, .32, .10), np.float32)
        g = Q.srgb_oetf(np.clip(Q.tonemap_hp(x), 0, 1)).astype(np.float32); g = g + .09 * (g - .5) * 4 * g * (1 - g); L = Q.luma(g)[..., None]; g = g + (1 - L) ** 3 * np.array((.004, .010, .030), np.float32); g = L + (g - L) * 1.07; g = np.clip(g, 0, 1) * self.vig
        for c, s in ((0, 1.0009), (2, .9991)): g[..., c] = cv2.warpAffine(np.ascontiguousarray(g[..., c]), np.float32([[s, 0, (1 - s) * W / 2], [0, s, (1 - s) * H / 2]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        n = cv2.resize(np.random.default_rng(f * 7919).standard_normal((H // 2, W // 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR); L = Q.luma(g); g = g + (n * .009 * (.4 + 2.4 * L * (1 - L)))[..., None]
        if sh.get("flash"): k = self.friend(sh, i, z); L = Q.luma(g)[..., None]; g = (L + (g - L) * .16) * np.array((.30, .36, .74), np.float32) * (1 - k) + np.clip(g * 1.15, 0, 1) * k
        g = np.ascontiguousarray(np.clip(g, 0, 1).astype(np.float32))
        if self.words: self.words(g, f0)
        return (np.clip(g, 0, 1) * 255 + .5).astype(np.uint8)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("raw"); ap.add_argument("out"); ap.add_argument("--frames"); ap.add_argument("--version", default="A"); ap.add_argument("--handle", default="@TheStickMaxTV"); ap.add_argument("--nowords", action="store_true"); a = ap.parse_args()
    from stage_v12 import read_exr
    if not a.nowords: from film5_words import Words
    F = Finish(None if a.nowords else Words(a.handle, a.version)); os.makedirs(a.out, exist_ok=True)
    if a.frames == "all": a.frames = ",".join(sorted(p[:4] for p in os.listdir(a.raw) if p.endswith(".exr") and p[0] != "_"))
    for f in [int(q) for q in a.frames.split(",") if not os.path.exists(f"{a.out}/{int(q):04d}.png")]: cv2.imwrite(f"{a.out}/{f:04d}.png", F(*read_exr(f"{a.raw}/{f:04d}.exr"), f)[..., ::-1])
