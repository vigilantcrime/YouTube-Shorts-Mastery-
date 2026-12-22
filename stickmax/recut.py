"""recut.py: the research pass on the finished pictures.  Takes the rendered clips of a
video, draws the new story elements on them (tracked to the heads in the 3D scene),
takes slow bars out of picture and sound together, and writes the upload file.

usage: python recut.py <ep> <clips dir> <heads.json> <out.mp4> [--stills t,t,... --sheet out.jpg]
"""
import sys, os, json, glob, math, subprocess as sp
import numpy as np, cv2
import post_overlay as PO
from post_overlay import OW, OH, GOLD, WHITE, font, text_layer, text_mask, blit, over, rounded_mask, ease_out, ease_out_back
from post import to709, BT709
HERE = os.path.dirname(os.path.abspath(__file__))
FPS = 30
WM = "@TheStickMaxTV"
BEAT = 0.46875
RED = (0.95, 0.13, 0.16)

# ---------------------------------------------------------------- what each video gets
CUTS = {                                             # whole bars that go, in seconds of the full version
    "v1": [(4.59375, 8.34375), (11.625, 13.5), (17.71875, 19.59375), (25.21875, 27.09375)],
    "v4": [(21.6642, 25.4142)],
}
TITLE = {"v1": "She was cold. I gave her my scarf.", "v2": "He made everyone glow. Nobody asked how he was.",
         "v3": "He said \u201cI\u2019m fine\u201d for 99 days", "v4": "He gave away his umbrella. Watch where it goes.",
         "v6": "He had 5 friends. Then it rained."}
CLEAN3 = lambda t: t < 4.2 or t > 22.49              # frames of video 3 that came without text
TEXT = {
    "v3": dict(
        captions=[dict(t0=-0.4, t1=4.15, text="He said \u201cI\u2019m fine\u201d for 99 days.", style="regular", line=0),
                  dict(t0=2.30, t1=4.15, text="Nobody asked twice.", style="bolditalic", line=1),
                  dict(t0=25.8, t1=29.64, text="Send this to your \u201cI\u2019m fine\u201d friend.", style="italic", line=2)],
        counter=[dict(t0=-0.4, t1=4.15, label="DAY", value="1")],
        twist=dict(words=["Always", "ask", "twice."], times=[22.5, 22.969, 23.4375], style="gold", y=0.16, size=104, x=0.5)),
    "v6": dict(
        captions=[dict(t0=-0.4, t1=3.27, text="He had 5 friends.", style="regular", line=0),
                  dict(t0=0.82, t1=3.27, text="Then it rained.", style="bolditalic", line=1),
                  dict(t0=25.05, t1=26.61, text="Send this to your one.", style="italic", line=2)],
        twist=dict(words=["One", "came", "back."], times=[23.79, 24.26, 24.73], style="gold", y=0.178, size=104, x=0.5)),
}
# speech bubbles of video 3: who, words, time, centre of the bubble
SAY = [
    ("him_head", "You okay?", 0.30, 1.22, (560, 640)),
    ("he_head", "I\u2019m fine.", 1.10, 2.08, (232, 742)),
    ("he_head", "I\u2019m fine.", 6.45, 7.90, (815, 292)),
    ("he_head", "I\u2019m fine.", 10.20, 11.66, (770, 400)),
    ("she_head", "You good?", 11.95, 12.75, (345, 655)),
    ("he_head", "I\u2019m fine.", 12.62, 13.22, (205, 838)),
    ("him_head", "You okay?", 14.10, 14.85, (700, 700)),
    ("he_head", "I\u2019m fine.", 14.80, 15.43, (790, 880)),
    ("him_head", "No. Are you really okay?", 16.12, 17.30, (400, 600)),
    ("he_head", "\u2026No.", 17.85, 19.15, (800, 600)),
]
LIGHT = [(0, 100), (3.75, 100), (4.45, 70), (9.375, 70), (10.05, 40), (13.125, 40), (13.8, 12), (19.0, 9), (21.9, 5), (22.5, 0),
         (26.25, 0), (27.2, 100), (99, 100)]
LEAVES = [5.508, 6.914, 8.3205, 9.727, 11.836]
IGN6 = 21.4455


def blit_sub(out, L, x, y, opacity=1.0, scale=1.0):
    """like blit, but moves smoothly between pixels (for things that follow a head)"""
    if opacity <= 0.002:
        return
    h, w = L.a.shape
    x0, y0 = x - L.ax * scale, y - L.ay * scale
    X0, Y0 = int(math.floor(x0)), int(math.floor(y0))
    W, H = int(math.ceil(w * scale)) + 2, int(math.ceil(h * scale)) + 2
    M = np.float32([[scale, 0, x0 - X0], [0, scale, y0 - Y0]])
    src = np.dstack([L.rgbp, L.a])
    im = cv2.warpAffine(src, M, (W, H), flags=cv2.INTER_LINEAR if scale >= 0.99 else cv2.INTER_AREA, borderValue=(0, 0, 0, 0))
    ax0, ay0, ax1, ay1 = max(X0, 0), max(Y0, 0), min(X0 + W, OW), min(Y0 + H, OH)
    if ax1 <= ax0 or ay1 <= ay0:
        return
    im = im[ay0 - Y0:ay1 - Y0, ax0 - X0:ax1 - X0] * opacity
    reg = out[ay0:ay1, ax0:ax1]
    reg[:] = reg * (1 - im[..., 3:4]) + im[..., :3]


def heart_mask(s):
    """filled heart, s px wide"""
    n, a = s * 8, np.linspace(0, 2 * math.pi, 400)
    x = 16 * np.sin(a) ** 3; y = 13 * np.cos(a) - 5 * np.cos(2 * a) - 2 * np.cos(3 * a) - np.cos(4 * a)
    m = np.zeros((n, n), np.uint8)
    cv2.fillPoly(m, [np.stack([n / 2 + x * n / 33, n * 0.47 - y * n / 33], -1).astype(np.int32)], 255)
    return cv2.resize(m, (s, s), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


class Draw:
    def __init__(self, ep, heads):
        self.ep, self.heads = ep, heads
        m = json.load(open(os.path.join(HERE, "out", ep, "shots.json")))
        self.dur, self.nf, self.shots = m["dur"], m["nf"], m["shots"]
        t = TEXT.get(ep)
        self.ov = PO.Overlays(dict(t, watermark=WM), m, FPS, self.dur) if t else None
        if self.ov:
            self.ov.pop = 0.08                 # words side by side: a bigger pop touches the word before
        self.cache = {}
        self.first = None                      # videos 1, 2, 4: the first line is there from the very first frame
        if ep in ("v1", "v2", "v4"):
            q = json.load(open(os.path.join(HERE, "out", ep, "post.json")))
            self.first = q["captions"][0]; self.base = PO.Overlays(q, m, FPS, self.dur)

    def L(self, k, fn):
        if k not in self.cache:
            self.cache[k] = fn()
        return self.cache[k]

    def head(self, name, f):
        return self.heads[name][min(max(f, 1), self.nf) - 1]

    def __call__(self, out, f):
        t = (f - 1) / FPS
        if self.first and t < self.first["t0"] + 8 / FPS:
            self.opening(out, t)
        if self.ep == "v1" and t > 27.0:
            self.ending1(out, t)
        if self.ov and (self.ep != "v3" or CLEAN3(t)):
            PO.LINE_Y["top"] = (392, 484, 460) if self.ep == "v3" else (318, 410, 438)
            tb = 23.6 if self.ep == "v6" else 24.8
            if t > tb:                 # a soft dark band so the gold words read over the lit windows
                yy = np.arange(OH, dtype=np.float32)
                band = (0.62 if self.ep == "v6" else 0.5) * min((t - tb) / 0.25, 1) * np.exp(-((yy - (348 if self.ep == "v6" else 330)) / (120 if self.ep == "v6" else 165)) ** 4)
                out *= (1 - band)[:, None, None]; out += band[:, None, None] * np.array((0.03, 0.015, 0.05), np.float32)
            self.ov.captions(out, t); self.ov.twist_draw(out, t); self.ov.counter_draw(out, t)
            if self.ep == "v6":
                if t < 23.7:
                    L = self.L("wm", lambda: text_layer(WM, font("italic", 30, 400), WHITE, shadow=0.5, soft=0.0))
                    blit(out, L, OW * 0.935 - font("italic", 30, 400).getlength(WM) / 2, 268, 0.5)
            else:
                self.ov.watermark(out, t)
        if self.ep == "v2":
            self.light(out, t, f)
        if self.ep == "v3":
            self.say(out, t, f)
        if self.ep == "v6":
            self.friends(out, t)

    def ending1(self, out, t):
        """video 1: the last words sit on his pale body: a soft shade under them, and his blue is a true blue"""
        w = min(max((t - 28.45) / 0.55, 0), 1); w = w * w * (3 - 2 * w)
        if w > 0:                              # only his body is both bright and as blue as it is red here
            lo = cv2.GaussianBlur(out, (0, 0), 1.6); mx, mn = lo.max(2), lo.min(2)
            k = np.clip(((lo[..., 2] - lo[..., 0]) / np.maximum(mx, 1e-3) + 0.36) / 0.14, 0, 1)
            k *= np.clip((0.66 - (mx - mn) / np.maximum(mx, 1e-3)) / 0.10, 0, 1) * np.clip((mx - 0.17) / 0.08, 0, 1)
            k = cv2.GaussianBlur(k, (0, 0), 1.5)[..., None] * w
            g = (out @ np.array((0.30, 0.45, 0.25), np.float32))[..., None]
            blue = g * np.array((0.44, 0.66, 1.62), np.float32) + np.maximum(g - 0.42, 0) * np.array((1.3, 1.1, 0.4), np.float32)
            out += k * 0.8 * (blue - out)
        tw = self.base.twist; items = [i for i in tw["items"] if t >= i["t"]]
        if not items:
            return
        sh = np.zeros(out.shape[:2], np.float32)
        for it in items:
            L = it["L"]; h, wd = L.a.shape; X, Y = int(round(it["x"] - L.ax)), int(round(it["y"] - L.ay))
            sh[Y:Y + h, X:X + wd] = np.maximum(sh[Y:Y + h, X:X + wd], L.a * self.base.env(t, it["t"], tw["t1"], fin=4, fout=8))
        sm = cv2.resize(sh, (OW // 4, OH // 4), interpolation=cv2.INTER_AREA)
        sm = np.clip(cv2.GaussianBlur(cv2.dilate(sm, np.ones((9, 9), np.uint8)), (0, 0), 9) * 1.1, 0, 1)
        out *= 1 - 0.62 * cv2.resize(sm, (OW, OH), interpolation=cv2.INTER_LINEAR)[..., None]
        self.base.twist_draw(out, t)

    def opening(self, out, t):
        c = self.first; a = self.base.env(t, c["t0"], c["t1"])
        if a >= 0.999:
            return
        kind, size, wt, rgb, glow = PO.STYLES[c["style"]]
        L = self.L("first", lambda: PO.text_layer(c["text"], PO.fit_font(kind, size, wt, c["text"], OW * 0.84), rgb, glow=glow))
        x, y = OW * 0.5, PO.LINE_Y["top"][0]
        h, w = L.a.shape; X, Y = int(round(x - L.ax)), int(round(y - L.ay)); pad = 20
        if a <= 0.002:                         # the picture behind the words, before they start to fade in
            self.clean = out[Y:Y + h + pad, X:X + w].copy()
        else:                                  # and back again where the half-faded line stands
            y0 = int(round(y + (1 - PO.ease_out((t - c["t0"]) * FPS / 10.0)) * 18 - L.ay)) - Y
            k = np.zeros((h + pad, w), np.float32); k[y0:y0 + h] = L.a[:h + pad - y0]
            k = np.clip(cv2.GaussianBlur(cv2.dilate(k, np.ones((5, 5), np.uint8)), (0, 0), 2) * 6, 0, 1)[..., None]
            r = out[Y:Y + h + pad, X:X + w]; out[Y:Y + h + pad, X:X + w] = r * (1 - k) + self.clean * k
        blit(out, L, x, y, 1.0)

    # ------------------------------------------------ video 2: his light runs out
    def light(self, out, t, f):
        x, y, r, _ = self.head("he_head", f)
        v = float(np.interp(t, [a for a, _ in LIGHT], [b for _, b in LIGHT]))
        W, H = 316, 34
        cx = min(max(x, 40 + W / 2), 0.90 * OW - W / 2 + 20)
        top = max(y - r - 42, 110 if t > 3.7 else 500)
        pad = 16
        low = float(np.clip((45 - v) / 30, 0, 1))
        col = np.array(GOLD) * (1 - low) + np.array(RED) * low
        drain = any(a <= t < a + 0.75 for a in (3.75, 9.375, 13.125)) or 22.4 <= t < 22.7
        fillup = 26.25 <= t < 27.5
        rm = self.L("rm", lambda: rounded_mask(W, H, 17))
        inner = self.L("in", lambda: rounded_mask(W - 8, H - 8, 13))
        a = np.zeros((H + 2 * pad, W + 2 * pad), np.float32); rgb = np.zeros(a.shape + (3,), np.float32)
        full = np.pad(rm, pad)
        sh = np.roll(cv2.GaussianBlur(full, (0, 0), 6), 3, axis=0) * 0.55
        rgb, a = over(rgb, a, np.zeros_like(rgb), sh)
        rgb, a = over(rgb, a, full[..., None] * (np.array((0.97, 0.96, 0.94)) * (1 - low) + np.array((1.0, 0.36, 0.36)) * low).astype(np.float32), full)                     # light rim
        core = np.pad(self.L("core", lambda: rounded_mask(W - 5, H - 5, 15)), ((pad + 2, pad + 3), (pad + 2, pad + 3)))
        rgb, a = over(rgb, a, core[..., None] * np.array((0.05, 0.05, 0.13), np.float32), core)
        wpx = (W - 8) * v / 100.0
        ramp = np.clip(wpx - np.arange(W - 8, dtype=np.float32), 0, 1)[None]
        fm = np.pad(inner * ramp, ((pad + 4, pad + 4), (pad + 4, pad + 4)))
        shade = np.linspace(1.12, 0.86, H - 8, dtype=np.float32)
        shade = np.pad(shade, (pad + 4, pad + 4), mode="edge")[:, None, None]
        c = np.clip(col * shade, 0, 1)
        if drain or fillup:
            c = c * 0.6 + 0.4
        rgb, a = over(rgb, a, fm[..., None] * c, fm)
        if v > 2:                                                                                               # glow of the filled part
            gl = cv2.GaussianBlur(fm, (0, 0), 7) * (0.55 if (drain or fillup) else 0.28)
            rgb = rgb + gl[..., None] * col * (1 - a[..., None] * 0.7); a = np.clip(a + gl * 0.35 * (1 - a), 0, 1)
        blit_sub(out, PO.Layer(rgb.astype(np.float32), a, pad + W / 2, pad + H / 2), cx, top)
        lab = self.L("lab", lambda: text_layer("HIS LIGHT", font("roman", 33, 700), (1.0, 0.97, 0.90), tracking=1.0, shadow=0.95, soft=0.55))
        pc = int(round(v))
        num = self.L(("n", pc, low > 0.5), lambda: text_layer(f"{pc}%", font("roman", 42, 700), (1.0, 0.68, 0.64) if low > 0.5 else (1.0, 0.88, 0.58), shadow=0.95, soft=0.6))
        k = 1.0 + (0.16 * math.sin(min((t - max([z for z in (3.75, 9.375, 13.125, 26.25) if z <= t], default=-9)) / 0.7, 1) * math.pi) if t >= 3.75 else 0)
        blit_sub(out, lab, cx - W / 2 + 94, top - 31)
        blit_sub(out, num, cx + W / 2 - 44, top - 30, scale=k)

    # ------------------------------------------------ video 3: "I\u2019m fine."
    def say(self, out, t, f):
        for i, (who, text, t0, t1, (cx, cy)) in enumerate(SAY):
            if not (t0 <= t <= t1):
                continue
            a = min(1.0, (t - t0) * FPS / 3 + 0.34, (t1 - t) * FPS / 4 + 0.01)
            u = (t - t0) * FPS / 7.0
            sc = 0.7 + 0.3 * ease_out_back(u) if u < 1 else 1.0
            L, w, h = self.L(("b", i), lambda: self._bub(text))
            x, y, r, _ = self.head(who, f)
            d = np.array([x - cx, y - cy]); n = np.linalg.norm(d); d /= n
            tip = np.array([x, y]) - d * (r + 12)
            # the tail starts inside the bubble and ends just short of the head, at most 95 px outside the bubble
            edge = min((w / 2) / max(abs(d[0]), 1e-3), (h / 2) / max(abs(d[1]), 1e-3))
            reach = min(np.dot(tip - (cx, cy), d), edge + 95)
            if reach > edge + 6 and sc > 0.93:
                tp = np.array([cx, cy]) + d * reach; q = np.array([-d[1], d[0]])
                root = np.array([cx, cy]) + d * max(edge - 26, 0)
                pts = np.array([root + q * 24, root - q * 24, tp])
                mk = np.zeros((OH, OW), np.uint8)
                cv2.fillConvexPoly(mk, np.round(pts * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
                x0, y0 = np.maximum(pts.min(0).astype(int) - 3, 0); x1, y1 = pts.max(0).astype(int) + 4
                ma = (mk[y0:y1, x0:x1].astype(np.float32) / 255 * a)[..., None]
                reg = out[y0:y1, x0:x1]; reg[:] = reg * (1 - ma) + ma * np.array(PO.BUBBLE, np.float32)
            blit_sub(out, L, cx, cy, a, sc)

    def _bub(self, text):
        f = font("roman", 50, 600)
        lines = PO.wrap_balanced(text, f, 330)
        tw = int(max(f.getlength(x) for x in lines)); lh = int(f.size * 1.28)
        w, h = tw + 76, lh * len(lines) + 44
        pad = 30
        m = np.pad(rounded_mask(w, h, min(40, h // 2)), pad)
        sh = np.roll(cv2.GaussianBlur(m, (0, 0), 10), 6, axis=0) * 0.5
        z = np.zeros(m.shape + (3,), np.float32)
        rgb, al = over(z, np.zeros_like(m), z, sh)
        rgb, al = over(rgb, al, m[..., None] * np.array(PO.BUBBLE, np.float32), m)
        asc = f.getmetrics()[0]
        for k, line in enumerate(lines):
            tm, ox, oy, width = text_mask(line, f)
            X, Y = int(round(pad + w / 2 - width / 2 - ox)), int(round(pad + 18 + k * lh + asc - oy))
            sub = np.zeros_like(m); ys, xs = max(Y, 0), max(X, 0)
            hh, ww = min(tm.shape[0] - (ys - Y), m.shape[0] - ys), min(tm.shape[1] - (xs - X), m.shape[1] - xs)
            sub[ys:ys + hh, xs:xs + ww] = tm[ys - Y:ys - Y + hh, xs - X:xs - X + ww]
            rgb = rgb * (1 - sub[..., None]) + sub[..., None] * np.array(PO.INK, np.float32)
        return PO.Layer(rgb, al, pad + w / 2, pad + h / 2), w, h

    # ------------------------------------------------ video 6: five hearts, five friends
    def friends(self, out, t):
        W, H, y0 = (618 if t < IGN6 else 470), 104, 118
        x0 = OW // 2 - W // 2
        left = 5 - sum(t >= a + 0.25 for a in LEAVES)
        real = t >= IGN6
        n = 1 if real else left
        rm = self.L(("fr", W), lambda: rounded_mask(W, H, 52))
        reg = out[y0:y0 + H, x0:x0 + W]
        glass = cv2.GaussianBlur(reg, (0, 0), 16) * 0.16 + np.array((0.025, 0.025, 0.10), np.float32)
        reg[:] = reg * (1 - rm[..., None]) + glass * rm[..., None]
        edge = np.clip(rm - cv2.erode(rm, np.ones((5, 5), np.uint8), borderType=cv2.BORDER_CONSTANT, borderValue=0), 0, 1)[..., None] * 0.55
        reg[:] = reg * (1 - edge) + edge * np.array(GOLD if real else (0.9, 0.9, 0.95), np.float32)
        word = "REAL ONE" if real else ("FRIEND" if n == 1 else "FRIENDS")
        last = max([a + 0.25 for a in LEAVES if a + 0.25 <= t] + ([IGN6] if real else []), default=-9)
        u = (t - last) * FPS / 9
        k = 1.45 - 0.45 * ease_out_back(u) if 0 <= u < 1 else 1.0
        num = self.L(("fn", n, real), lambda: text_layer(str(n), font("roman", 74, 700), GOLD if real else WHITE, shadow=0.6, soft=0.0, glow=0.5 if real else 0.0))
        blit(out, num, x0 + 66, y0 + 78, 1.0, k)
        lab = self.L(("fl", word), lambda: text_layer(word, font("roman", 36, 700), (1.0, 0.88, 0.62), tracking=2.0, shadow=0.5, soft=0.0))
        blit(out, lab, x0 + (218 if not real else 230), y0 + 65)
        s = 42
        hm = self.L("hm", lambda: np.pad(heart_mask(s), 14))
        for j in range(1 if real else 5):
            alive = (j < left) if not real else j == 0
            tk = (LEAVES[4 - j] + 0.25) if not real else IGN6
            z = 1.0
            if (not alive or (real and j == 0)) and 0 <= t - tk < 0.4:
                z = 1 + 0.55 * math.sin((t - tk) / 0.4 * math.pi)
            col = np.array(RED if alive else (0.22, 0.32, 0.78), np.float32)
            rgb = hm[..., None] * col; al = hm.copy()
            if alive:
                gl = cv2.GaussianBlur(hm, (0, 0), 6) * 0.55
                rgb = rgb + gl[..., None] * col * (1 - al[..., None]); al = np.clip(al + gl * 0.4 * (1 - al), 0, 1)
            blit_sub(out, PO.Layer(rgb, al, hm.shape[1] / 2, hm.shape[0] / 2), x0 + (366 if not real else 398) + j * 49, y0 + H / 2 + 2, 1.0, z)


def clips(d):
    return sorted((int(os.path.basename(x)[:4]), x) for x in glob.glob(os.path.join(d, "[0-9][0-9][0-9][0-9].mkv")))


def sound(ep, full, dur, wav):
    """the finished mix without the bars that go: exact beats, joined 25 ms before the beat so no drum is cut or doubled"""
    import soundfile as sf
    y, sr = sf.read(os.path.join(HERE, "out", ep, "mix.wav"), always_2d=True)
    y = y[:int(full * sr)]; x = int(0.010 * sr); out = None; t0 = 0.0
    parts = []
    for a, b in CUTS.get(ep, []):
        parts.append((t0, a - 0.025)); t0 = b - 0.025
    parts.append((t0, len(y) / sr))
    for a, b in parts:
        p, q = int(round(a * sr)), min(int(round(b * sr)), len(y))
        if out is None:
            out = y[p:min(q + x, len(y))].copy(); continue
        piece = y[p - x:min(q + x, len(y))]; r = np.linspace(0, 1, 2 * x)[:, None]
        out = np.concatenate([out[:-2 * x], out[-2 * x:] * np.cos(r * math.pi / 2) + piece[:2 * x] * np.sin(r * math.pi / 2), piece[2 * x:]])
    n = int(round(dur * sr)); out = out[:n]
    if len(out) < n:
        out = np.concatenate([out, np.zeros((n - len(out), 2))])
    k = int(0.03 * sr); out[-k:] *= np.linspace(1, 0, k)[:, None]
    sf.write(wav, out, sr, subtype="PCM_24")


def main():
    ep, d, hj, outp = sys.argv[1:5]
    heads = json.load(open(hj)) if os.path.exists(hj) else {}
    D = Draw(ep, heads)
    C = clips(d)
    drop = np.zeros(D.nf + 2, bool)
    # a cut that falls between two frames: its first frame was finished with the zoom of the shot before it,
    # so it popped for 1/30 s.  The frame after it stands in for it.
    twice = {int(round(q["t0"] * FPS)) + 2 for q in D.shots if int(round(q["t0"] * FPS)) / FPS < q["t0"] - 1e-4}
    segs, t0 = [], 0.0
    for a, b in CUTS.get(ep, []):
        fa, fb = int(round(a * FPS)) + 1, int(round(b * FPS)) + 1
        drop[fa:fb] = True; segs.append((t0, (fa - 1) / FPS)); t0 = (fb - 1) / FPS
    segs.append((t0, D.nf / FPS))
    if "--stills" in sys.argv:
        T = []
        w = int(sys.argv[sys.argv.index("--width") + 1]) if "--width" in sys.argv else 270
        for t in sys.argv[sys.argv.index("--stills") + 1].split(","):
            f = int(round(float(t) * FPS)) + 1
            f += f + 1 in twice
            s, c = [(a, x) for a, x in C if a <= f][-1]
            r = sp.run(["ffmpeg", "-loglevel", "error", "-ss", f"{max((f - s) / FPS - 0.001, 0):.4f}", "-i", c, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
            im = np.frombuffer(r, np.uint8).reshape(OH, OW, 3).astype(np.float32) / 255
            D(im, f)
            im = cv2.resize((np.clip(im, 0, 1) * 255).astype(np.uint8)[..., ::-1], (w, w * 16 // 9), interpolation=cv2.INTER_AREA)
            cv2.putText(im, t, (6, im.shape[0] - 8), 0, 0.5, (0, 255, 255), 1, cv2.LINE_AA); T.append(im)
        n = int(sys.argv[sys.argv.index("--cols") + 1]) if "--cols" in sys.argv else 7
        T += [np.zeros_like(T[0])] * ((-len(T)) % n)
        cv2.imwrite(outp, np.vstack([np.hstack(T[i:i + n]) for i in range(0, len(T), n)]), [1, 90]); return
    nkeep = int((~drop[1:D.nf + 1]).sum())
    wav = outp + ".wav"; sound(ep, D.nf / FPS, nkeep / FPS, wav)
    if "--sound" in sys.argv:                        # only swap the sound of an export that exists
        tmp = outp + ".tmp.mp4"
        sp.run(["ffmpeg", "-y", "-loglevel", "error", "-i", outp, "-i", wav, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k",
                "-movflags", "+faststart", "-map_metadata", "0", tmp], check=True)
        os.replace(tmp, outp); os.remove(wav); print("new sound in", outp); return
    lst = outp + ".txt"; open(lst, "w").write("".join(f"file '{os.path.abspath(c)}'\n" for _, c in C))
    rd = sp.Popen(["ffmpeg", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=sp.PIPE, bufsize=OW * OH * 3)
    dur = nkeep / FPS
    wr = sp.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{OW}x{OH}", "-r", str(FPS), "-i", "-", "-i", wav,
                   "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "320k", *to709("yuv420p"), "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-tune", "film",
                   "-crf", "17", "-maxrate", "15M", "-bufsize", "28M", "-movflags", "+faststart", "-metadata", f"title={TITLE[ep]}", outp], stdin=sp.PIPE)
    n = 0
    for f in range(1, D.nf + 1):
        b = rd.stdout.read(OW * OH * 3)
        if len(b) < OW * OH * 3:
            raise SystemExit(f"clips end at frame {f}")
        if drop[f] or f + 1 in twice:
            continue
        im = np.frombuffer(b, np.uint8).reshape(OH, OW, 3)
        if D.ov or ep in ("v2", "v3", "v6") or (D.first and f < 40) or (ep == "v1" and f > 27 * FPS):
            fl = im.astype(np.float32) / 255
            D(fl, f); im = (np.clip(fl, 0, 1) * 255 + 0.5).astype(np.uint8)
        for _ in range(2 if f in twice else 1):
            wr.stdin.write(im.tobytes()); n += 1
    extra = len(rd.stdout.read()); wr.stdin.close(); rd.wait()
    if wr.wait() or extra or n != nkeep:
        raise SystemExit(f"failed: frames {n}/{nkeep}, extra {extra}")
    os.remove(lst); os.remove(wav)
    print(f"done {ep}: {n} frames, {dur:.2f} s -> {outp}")


if __name__ == "__main__":
    main()
