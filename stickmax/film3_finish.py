"""Raw frames -> finished picture: weather in depth, light bloom, film tone, words.
python film3_finish.py RAW OUT.png-dir --frames 1,40 [--version A --handle @x --nowords]"""
import sys, os, argparse, math
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import post as Q, film3_missed_calls as V, anim as A
W, H = 1080, 1920
def ramp(f, a, b, c, d): return float(np.clip((f - a) / (b - a), 0, 1) * np.clip((d - f) / (d - c), 0, 1))
def seasons(f, u):
    """what falls from the sky: petals, a summer storm, leaves, snow - and spring again at the end"""
    if u == 5: return dict(petal=ramp(f, 205, 214, 240, 256), rain=ramp(f, 246, 258, 284, 298), leaf=ramp(f, 288, 300, 330, 344), snow=ramp(f, 334, 356, 900, 901))
    if u in (6, 7, 8, 9): return dict(snow=1.0)
    return {}


class Weather:
    """rain and snow live in the scene's space: near drops are big and soft, people stand in front of far ones, the shelter keeps them out"""
    def __init__(self, seed=5):
        r = np.random.default_rng(seed); self.box = np.array([[-4.5, -8.6, 0.0], [12.5, 5.2, 7.0]]); n1, n2 = 5200, 6500; sp = self.box[1] - self.box[0]
        self.r = dict(p=r.uniform(0, 1, (n1, 3)) * sp, v=np.stack([r.normal(.5, .10, n1), r.normal(0, .08, n1), -r.uniform(6.5, 8.5, n1)], 1), a=r.uniform(.5, 1, n1))
        self.s = dict(p=r.uniform(0, 1, (n2, 3)) * sp, v=np.stack([r.normal(.10, .08, n2), r.normal(-.04, .06, n2), -r.uniform(.55, 1.15, n2)], 1), a=r.uniform(.6, 1, n2), ph=r.uniform(0, 6.28, n2), w=r.uniform(.7, 1.8, n2), am=r.uniform(.02, .10, n2), rad=.0026 + .0040 * r.uniform(0, 1, n2) ** 2); self.sp = sp

    def cam(self, sh, i):
        c = sh["cam"]; f = A.unit(c["aim"][i] - c["loc"][i]); r = A.unit(np.cross(f, V.Z)); return c["loc"][i], np.stack([r, np.cross(r, f), f]), H * c["lens"][i] / 36, c["focus"][i], c["lens"][i] / 1000 / c["fstop"][i]

    def draw(self, sh, i, z, t, kind, amt, speed=1.0):
        out = np.zeros((H, W), np.float32)
        if amt <= .01:
            return out
        loc, R, F, fd, ap = self.cam(sh, i); D = self.r if kind == "rain" else self.s; t = t * speed; dt = (1 / 60 if kind == "rain" else 1 / 240) * speed; n = int(len(D["p"]) * amt)
        def at(tt):
            p = D["p"][:n] + D["v"][:n] * tt
            if kind == "snow":
                p = p + np.stack([np.sin(D["w"][:n] * tt + D["ph"][:n]), np.cos(.8 * D["w"][:n] * tt + D["ph"][:n]), 0 * D["ph"][:n]], 1) * D["am"][:n, None]
            return p
        a = at(t); base = np.floor(a / self.sp) * self.sp; p1 = a - base + self.box[0]; p0 = at(t - dt) - base + self.box[0]
        dry = p1[:, 1] > 5.4; c1, c0 = (p1 - loc) @ R.T, (p0 - loc) @ R.T
        ok = (c1[:, 2] > .55) & (c0[:, 2] > .5) & ~dry & (p1[:, 2] > .02); c1, c0 = c1[ok], c0[ok]; al, rad = D["a"][:n][ok], (D["rad"][:n][ok] if kind == "snow" else np.full(ok.sum(), .0011))
        q1, q0 = c1[:, :2] / c1[:, 2:] * F * [1, -1] + [W / 2, H / 2], c0[:, :2] / c0[:, 2:] * F * [1, -1] + [W / 2, H / 2]; d = c1[:, 2]
        inn = (q1[:, 0] > -60) & (q1[:, 0] < W + 60) & (q1[:, 1] > -200) & (q1[:, 1] < H + 200); q1, q0, d, al, rad = q1[inn], q0[inn], d[inn], al[inn], rad[inn]
        xi, yi = np.clip(q1[:, 0], 0, W - 1).astype(int), np.clip(q1[:, 1], 0, H - 1).astype(int); vis = z[yi, xi] > d - .02; q1, q0, d, al, rad = q1[vis], q0[vis], d[vis], al[vis], rad[vis]
        coc = ap * F * np.abs(1 / d - 1 / fd) / 2 * .55; px = rad * F / d
        ed = np.array([0, 1.0, 2.2, 4.5, 9, 18, 99.0])
        for k in range(6):
            m = (coc >= ed[k]) & (coc < ed[k + 1])
            if not m.any():
                continue
            s = min(float(coc[m].mean()), 26); q = 1 if s < 3 else 2; cv = np.zeros((H // q, W // q), np.uint8); sg = max(s / 2, .55 if kind == "rain" else 1.0) / q
            for (x1, y1), (x0, y0), pr, ao in zip(q1[m] / q, q0[m] / q, px[m] / q, al[m]):
                w = max(1, int(round(2 * pr))); e = min(1.0, 2 * pr / w) * ao * (1.0 if kind == "snow" else .85)
                if kind == "snow":
                    cv2.circle(cv, (int(x1 * 16), int(y1 * 16)), int(max(pr, .5) * 16), int(255 * e), -1, cv2.LINE_AA, 4); continue
                cv2.line(cv, (int(x0 * 16), int(y0 * 16)), (int(x1 * 16), int(y1 * 16)), int(255 * e), w, cv2.LINE_AA, 4)
            g = cv2.GaussianBlur(cv.astype(np.float32) / 255, (0, 0), sg); g = g if q == 1 else cv2.resize(g, (W, H), interpolation=cv2.INTER_LINEAR); out += g * (1 + .25 * s ** .5)
        return np.clip(out, 0, 1)


class Confetti:
    """petals and leaves: small turning ovals, a few hundred, in the same space as everything else"""
    def __init__(self, seed, n, col, size, fall, drift):
        r = np.random.default_rng(seed); self.box = np.array([[-1.5, -8.4, 0.05], [9.5, 3.0, 5.5]]); self.sp = self.box[1] - self.box[0]; self.p = r.uniform(0, 1, (n, 3)) * self.sp; self.v = np.stack([r.normal(drift, .15, n), r.normal(0, .08, n), -r.uniform(*fall, n)], 1); self.ph, self.w, self.tw = r.uniform(0, 6.28, n), r.uniform(1.5, 3.2, n), r.uniform(2, 6, n); self.sz = size * r.uniform(.7, 1.25, n); self.c = np.array(col)[r.integers(0, len(col), n)]

    def draw(self, x, z, sh, i, t, amt, cam, light):
        loc, R, F, fd, ap = cam(sh, i); n = int(len(self.p) * amt); a = self.p[:n] + self.v[:n] * t + np.stack([np.sin(self.w[:n] * t + self.ph[:n]) * .16, 0 * self.ph[:n], np.cos(2 * self.w[:n] * t + self.ph[:n]) * .03], 1); a = np.mod(a, self.sp) + self.box[0]; c = (a - loc) @ R.T
        for k in np.argsort(-c[:, 2]):
            d = c[k, 2]
            if d < .9: continue
            u, v = W / 2 + c[k, 0] / d * F, H / 2 - c[k, 1] / d * F
            if not (-40 < u < W + 40 and -40 < v < H + 40) or z[int(np.clip(v, 0, H - 1)), int(np.clip(u, 0, W - 1))] < d: continue
            s = self.sz[k] * F / d; coc = min(ap * F * abs(1 / d - 1 / fd) / 2 * .55, 24); an = self.tw[k] * t + self.ph[k]; ax = (max(s * abs(math.cos(an)), s * .22), s * .62); m = int(max(ax) + 2.2 * coc + 3); x0, y0 = int(u) - m, int(v) - m; pt = np.zeros((2 * m + 1, 2 * m + 1), np.uint8)
            cv2.ellipse(pt, (m, m), (max(int(ax[0]), 1), max(int(ax[1]), 1)), math.degrees(an * .7), 0, 360, 255, -1, cv2.LINE_AA); q = pt.astype(np.float32) / 255; q = cv2.GaussianBlur(q, (0, 0), max(coc / 2, .7)) if coc > .6 else q
            X0, Y0, X1, Y1 = max(x0, 0), max(y0, 0), min(x0 + 2 * m + 1, W), min(y0 + 2 * m + 1, H)
            if X1 <= X0 or Y1 <= Y0: continue
            q = q[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0, None] * .92; r = x[Y0:Y1, X0:X1]; r[:] = r * (1 - q) + q * self.c[k] * (light[Y0:Y1, X0:X1] * .9 + .34) * (.75 + .25 * math.cos(an))
        return x


class Finish:
    def __init__(self, words=None):
        self.w, self.words = Weather(), words; self.petal = Confetti(3, 520, [(1.0, .50, .58), (1.0, .66, .70), (.95, .40, .50)], .017, (.45, .9), .35); self.leaf = Confetti(4, 420, [(1.0, .36, .05), (.85, .16, .03), (1.0, .55, .08)], .034, (.6, 1.2), .55); Y, X = np.mgrid[0:H, 0:W].astype(np.float32); r = np.sqrt(((X - W / 2) / (W / 2)) ** 2 * .7 + ((Y - H / 2) / (H / 2)) ** 2 * .8); self.vig = (1 - .26 * Q.smooth(.5, 1.3, r))[..., None]

    @staticmethod
    def window(sh, i, z):
        """soft mask of the window across the road, only where nobody stands in front of it"""
        x0, x1, z0, z1 = V.WIN; m = np.zeros((H, W), np.uint8); q = np.array([V.project(sh, i, (x, V.YF, zz))[:2] for x, zz in ((x0 - .16, z0 - .10), (x1 + .16, z0 - .10), (x1 + .16, z1 + .16), (x0 - .16, z1 + .16))]); cv2.fillPoly(m, [np.round(q).astype(np.int32)], 255, cv2.LINE_AA)
        far = (z > V.project(sh, i, (4, V.YF, 1.4))[2] - .8).astype(np.uint8) * 255; far = cv2.medianBlur(far, 9); return cv2.GaussianBlur((m / 255.0 * (far / 255.0)).astype(np.float32), (0, 0), 3.0)[..., None]

    def __call__(self, rgb, z, f, unit=None, i=None):
        u = unit or next(k for k, (a, b) in V.RANGE.items() if a <= f <= b); sh = V.unit(u); i = f - V.RANGE[u][0] + sh.get('off', 0) if i is None else i; f0 = f; f = f if 'src' not in sh else V.RANGE[sh['src']][0] + i
        if rgb.shape[1] != W:
            rgb = np.maximum(cv2.resize(rgb, (W, H), interpolation=cv2.INTER_CUBIC), 0); z = cv2.resize(z, (W, H), interpolation=cv2.INTER_NEAREST)
        x = rgb * 1.12; m = np.maximum(Q.cmax(x), 1e-6); x = x * np.where(m < .5, np.minimum((m / .5) ** (-.10), 1.7), 1.0)[..., None]           # a touch of fill in the deep shadows
        haze = np.clip(1 - np.exp(-np.clip(z - 7.0, 0, 30) / 40), 0, .35)[..., None] * np.array((.022, .034, .075), np.float32); x = x + haze                       # night air between us and the houses
        se = seasons(f, V.FLASH[u][0] if u in V.FLASH else u); sf, rf = se.get('snow', 0), se.get('rain', 0); tt = f / 30.0
        light = cv2.resize(cv2.GaussianBlur(cv2.resize(np.minimum(x, 1.5), (27, 48), interpolation=cv2.INTER_AREA), (0, 0), 1.6), (W, H), interpolation=cv2.INTER_LINEAR)
        if rf > .01:
            x = x + self.w.draw(sh, i, z, tt, "rain", rf)[..., None] * (light * .85 + np.array((.030, .042, .075), np.float32))
        if sf > .01:
            s = self.w.draw(sh, i, z, tt, "snow", sf)[..., None]; x = x * (1 - s * .7) + s * (light * .9 + np.array((.20, .25, .36), np.float32))
        if se.get("petal", 0) > .01: x = self.petal.draw(x, z, sh, i, tt, se["petal"], self.w.cam, light)
        if se.get("leaf", 0) > .01: x = self.leaf.draw(x, z, sh, i, tt, se["leaf"], self.w.cam, light)
        b, hal = Q.bloom(x, thr=.95); x = x + b * .22 * np.array((1.0, .92, .82), np.float32) + np.clip(Q.cmax(hal) - .3, 0, None)[..., None] * .06 * np.array((1.0, .32, .10), np.float32)
        g = Q.srgb_oetf(np.clip(Q.tonemap_hp(x), 0, 1)).astype(np.float32); g = g + .09 * (g - .5) * 4 * g * (1 - g); L = Q.luma(g)[..., None]
        g = g + (1 - L) ** 3 * np.array((.004, .010, .030), np.float32); g = L + (g - L) * 1.07; g = np.clip(g, 0, 1) * self.vig
        for c, s in ((0, 1.0009), (2, .9991)):
            g[..., c] = cv2.warpAffine(np.ascontiguousarray(g[..., c]), np.float32([[s, 0, (1 - s) * W / 2], [0, s, (1 - s) * H / 2]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        n = cv2.resize(np.random.default_rng(f * 7919).standard_normal((H // 2, W // 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR); L = Q.luma(g); g = g + (n * .009 * (.4 + 2.4 * L * (1 - L)))[..., None]
        if sh.get("flash"):                          # memory: the street fades, the window does not
            k = self.window(sh, i, z); L = Q.luma(g)[..., None]; dim = (L + (g - L) * .16) * np.array((.34, .40, .78), np.float32); g = dim * (1 - k) + np.clip(g * 1.15, 0, 1) * k
        g = np.ascontiguousarray(np.clip(g, 0, 1).astype(np.float32)); f = f0
        if self.words:
            self.words(g, f)
        return (np.clip(g, 0, 1) * 255 + .5).astype(np.uint8)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("raw"); ap.add_argument("out"); ap.add_argument("--frames"); ap.add_argument("--version", default="A"); ap.add_argument("--handle", default="@TheStickMaxTV"); ap.add_argument("--nowords", action="store_true"); a = ap.parse_args()
    import stage_v12 as G
    from film3_overlay import Words
    F = Finish(None if a.nowords else Words(a.handle, a.version)); os.makedirs(a.out, exist_ok=True)
    if a.frames == "all":
        a.frames = ",".join(sorted(p[:4] for p in os.listdir(a.raw) if p.endswith(".exr") and p[0] != "_"))
    for f in map(int, a.frames.split(",")):
        cv2.imwrite(f"{a.out}/{f:04d}.png", F(*G.read_exr(f"{a.raw}/{f:04d}.exr"), f)[..., ::-1])
