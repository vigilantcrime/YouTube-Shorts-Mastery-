"""Raw frames -> finished picture: weather in depth, light bloom, film tone, words.
python film2_finish.py RAW OUT.png-dir --frames 1,40 [--version A --handle @x --nowords]"""
import sys, os, argparse, math
import numpy as np, cv2
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import post as Q, film2_sorrys as V, anim as A
W, H = 1080, 1920
RAIN = lambda f: 1.0 if f < 640 else (float(1 - .72 * A.sstep((f - 640) / 40)) if f < 742 else float(.28 + .72 * A.sstep((f - 742) / 60)))        # it eases when the gate is whole
SNOWF = lambda f: 0.0


class Weather:
    """rain and snow live in the scene's space: near drops are big and soft, people stand in front of far ones, the shelter keeps them out"""
    def __init__(self, seed=5):
        r = np.random.default_rng(seed); self.box = np.array([[-4.5, -5.6, 0.0], [12.5, 5.2, 7.0]]); n1, n2 = 5200, 6500; sp = self.box[1] - self.box[0]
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
        dry = (p1[:, 0] > V.GX1 + .28) & (p1[:, 1] > V.GY); c1, c0 = (p1 - loc) @ R.T, (p0 - loc) @ R.T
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


class Finish:
    def __init__(self, words=None):
        self.w, self.words = Weather(), words; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); r = np.sqrt(((X - W / 2) / (W / 2)) ** 2 * .7 + ((Y - H / 2) / (H / 2)) ** 2 * .8); self.vig = (1 - .26 * Q.smooth(.5, 1.3, r))[..., None]

    @staticmethod
    def friend(sh, i, z):
        """soft mask of the quiet one and the gate, only where nobody stands in front"""
        import body_v12 as B
        from mathutils import Quaternion, Vector
        ac = next(a for a in sh["actors"] if a["name"] == "mender"); m = np.zeros((H, W), np.uint8); dm = np.full((H, W), 99., np.float32)
        def line(p, q, r):
            u, v = V.project(sh, i, p), V.project(sh, i, q); s = H * sh["cam"]["lens"][i] / 36 / u[2]; cv2.line(m, tuple(int(c) for c in u[:2]), tuple(int(c) for c in v[:2]), 255, max(2, int(2 * r * s)) + 3, cv2.LINE_AA)
        for p, q, r in zip(ac["a"][i], ac["b"][i], np.maximum(B.R0, B.R1)):
            line(p, q, r)
        for p in sh["props"]:
            R = lambda v: p["p"][i] + np.array(Quaternion(p["q"][i]) @ Vector(v))
            if p["kind"] == "picket": line(R((0, 0, .03)), R((0, 0, .95)), .040)
            elif p["kind"] == "gframe": [line(R((0.02, 0, h)), R((.78, 0, h)), .030) for h in V.NAIL_Z]; line(R((.05, 0, V.NAIL_Z[0])), R((.75, 0, V.NAIL_Z[1])), .026)
            elif p["kind"] == "hammer": line(R((0, 0, -.06)), R((0, 0, .23)), .014); line(R((0, -.05, .235)), R((0, .05, .235)), .020)
        d = V.project(sh, i, ac["fr"]["C"][i])[2]; near = cv2.medianBlur(((z > d - .75) & (z < d + 1.0)).astype(np.uint8) * 255, 11) / 255.0; k = (m / 255.0) * near; return cv2.GaussianBlur(k.astype(np.float32), (0, 0), 2.0)[..., None]

    def __call__(self, rgb, z, f, unit=None, i=None):
        u = unit or next(k for k, (a, b) in V.RANGE.items() if a <= f <= b); sh = V.unit(u); i = f - V.RANGE[u][0] + sh.get('off', 0) if i is None else i; f0 = f; f = f if 'src' not in sh else V.RANGE[sh['src']][0] + i
        if rgb.shape[1] != W:
            rgb = np.maximum(cv2.resize(rgb, (W, H), interpolation=cv2.INTER_CUBIC), 0); z = cv2.resize(z, (W, H), interpolation=cv2.INTER_NEAREST)
        x = rgb * 1.12; m = np.maximum(Q.cmax(x), 1e-6); x = x * np.where(m < .5, np.minimum((m / .5) ** (-.10), 1.7), 1.0)[..., None]           # a touch of fill in the deep shadows
        haze = np.clip(1 - np.exp(-np.clip(z - 6.0, 0, 30) / 34), 0, .35)[..., None] * np.array((.022, .034, .075), np.float32); x = x + haze                       # night air between us and the houses
        sf = SNOWF(f) if u != 5 else SNOWF(f); rf = RAIN(f); tt = f / 30.0; sp = 1.0
        light = cv2.resize(cv2.GaussianBlur(cv2.resize(np.minimum(x, 1.5), (27, 48), interpolation=cv2.INTER_AREA), (0, 0), 1.6), (W, H), interpolation=cv2.INTER_LINEAR)
        if rf > .01:
            x = x + self.w.draw(sh, i, z, tt, "rain", rf)[..., None] * (light * .85 + np.array((.030, .042, .075), np.float32))
        if sf > .01:
            s = self.w.draw(sh, i, z, tt, "snow", sf)[..., None]; x = x * (1 - s * .7) + s * (light * .9 + np.array((.20, .25, .36), np.float32))
        b, hal = Q.bloom(x, thr=.95); x = x + b * .22 * np.array((1.0, .92, .82), np.float32) + np.clip(Q.cmax(hal) - .3, 0, None)[..., None] * .06 * np.array((1.0, .32, .10), np.float32)
        g = Q.srgb_oetf(np.clip(Q.tonemap_hp(x), 0, 1)).astype(np.float32); g = g + .09 * (g - .5) * 4 * g * (1 - g); L = Q.luma(g)[..., None]
        g = g + (1 - L) ** 3 * np.array((.004, .010, .030), np.float32); g = L + (g - L) * 1.07; g = np.clip(g, 0, 1) * self.vig
        for c, s in ((0, 1.0009), (2, .9991)):
            g[..., c] = cv2.warpAffine(np.ascontiguousarray(g[..., c]), np.float32([[s, 0, (1 - s) * W / 2], [0, s, (1 - s) * H / 2]]), (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        n = cv2.resize(np.random.default_rng(f * 7919).standard_normal((H // 2, W // 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_LINEAR); L = Q.luma(g); g = g + (n * .009 * (.4 + 2.4 * L * (1 - L)))[..., None]
        if sh.get("memory"):                          # memory: the street fades, he does not
            k = self.friend(sh, i, z); L = Q.luma(g)[..., None]; dim = (L + (g - L) * .16) * np.array((.30, .36, .74), np.float32); g = dim * (1 - k) + np.clip(g * 1.12, 0, 1) * k
        g = np.ascontiguousarray(np.clip(g, 0, 1).astype(np.float32)); f = f0
        if self.words:
            self.words(g, f)
        return (np.clip(g, 0, 1) * 255 + .5).astype(np.uint8)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("raw"); ap.add_argument("out"); ap.add_argument("--frames"); ap.add_argument("--version", default="A"); ap.add_argument("--handle", default="@TheStickMaxTV"); ap.add_argument("--nowords", action="store_true"); a = ap.parse_args()
    from stage_v12 import read_exr
    from film2_overlay import Words
    F = Finish(None if a.nowords else Words(a.handle, a.version)); os.makedirs(a.out, exist_ok=True)
    if a.frames == "all":
        a.frames = ",".join(sorted(p[:4] for p in os.listdir(a.raw) if p.endswith(".exr") and p[0] != "_"))
    for f in map(int, a.frames.split(",")):
        cv2.imwrite(f"{a.out}/{f:04d}.png", F(*read_exr(f"{a.raw}/{f:04d}.exr"), f)[..., ::-1])
