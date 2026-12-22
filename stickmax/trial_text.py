"""trial_text.py: names, question, live counter, grip bars, speech and the last line for the
videos made with trial.py, drawn on the finished pictures and joined with the sound.
usage: python trial_text.py <dir with shots.json, story.json> <clips dir> <out.mp4>
       python trial_text.py <dir> <folder with 0001.jpg ...> <sheet.jpg> --on      (single frames)"""
import sys, os, json, glob, math, subprocess as sp
import numpy as np, cv2
from scipy.ndimage import gaussian_filter1d
import post_overlay as PO
from post_overlay import OW, OH, GOLD, WHITE, font, text_layer, over, rounded_mask, ease_out_back, fit_font
from post import to709
from recut import blit_sub, clips, Draw, WM
FPS = 30
SAFE = (44, 150, 1000, 1500)
HOT = np.array((1.0, 0.36, 0.30)); ICE = np.array((0.97, 0.96, 0.95))
LABEL = {"REAL": GOLD, "FAKE": (0.62, 1.0, 0.35), "EGO": (0.45, 0.68, 1.0), "LOVE": (1.0, 0.45, 0.62)}
up = lambda t, a, d: min(max((t - a) / d, 0.0), 1.0)
sm = lambda u: u * u * (3 - 2 * u)


def number(s):
    d = "".join(c for c in s if c.isdigit()); return float(d or 0)


def level(keys, t):
    """0 at the first value, 1 at the most extreme one"""
    v = [number(k[1]) for k in keys]; m = max(abs(x - v[0]) for x in v) or 1.0
    return abs(v[index(keys, t)] - v[0]) / m


def index(keys, t):
    return max([i for i, k in enumerate(keys) if k[0] <= t + 1e-6], default=0)


class Story:
    def __init__(self, d, words=False):
        """words=False (the default): the pictures tell the story, only the channel mark is drawn"""
        self.words = words
        m = json.load(open(os.path.join(d, "shots.json"))); self.s = s = json.load(open(os.path.join(d, "story.json")))
        self.nf, self.dur, self.sun = m["nf"], m["dur"], m["sun"]; self.cache = {}; t = np.arange(self.nf) / FPS
        z = np.ones(self.nf); cut = np.zeros(self.nf, int)
        for i, q in enumerate(m["shots"]):
            k = (t >= q["t0"] - 1e-6) & (t < q["t1"] - 1e-6 if i + 1 < len(m["shots"]) else True)
            u = np.clip((t - q["t0"]) / (q["t1"] - q["t0"]), 0, 1); z[k] = 1 + (q.get("push", 1.0) - 1) * sm_(u)[k]; cut[k] = i
        self.tr = {}
        for n, a in s["track"].items():
            a = np.array(a, float); a[:, 0] = 540 + (a[:, 0] - 540) * z; a[:, 1] = 960 + (a[:, 1] - 960) * z; a[:, 3] *= z; b = a.copy()
            for i in set(cut):
                k = cut == i; b[k] = gaussian_filter1d(a[k], 3, axis=0, mode="nearest")
            self.tr[n] = b
        self.say = []; busy = []
        for who, text, t0, t1 in s.get("say", []):
            self.say.append((who, text, t0, t1, self.place(who, text, t0, t1, busy))); busy.append(self.say[-1])

    def L(self, k, fn):
        if k not in self.cache:
            self.cache[k] = fn()
        return self.cache[k]

    def at(self, who, t):
        return self.tr[who][min(max(int(round(t * FPS)), 0), self.nf - 1)]

    def tagtop(self, who, t):
        """how far the tag above a head reaches"""
        h = 0
        if any(l[0] == who and l[2] <= t <= l[3] for l in self.s.get("labels", [])):
            h += 74
        if any(l[0] == who and t <= l[2] for l in self.s.get("meters", [])):
            h += 64
        return h

    # ------------------------------------------------ speech
    def place(self, who, text, t0, t1, busy):
        """the offset from the head that covers the least"""
        _, w, h = self.L(("b", text), lambda: Draw._bub(None, text)); best = None
        for side in (0, -1, 1):
            for rise in (0, 1, 2, -1):
                c = 0.0
                for t in np.linspace(t0, t1, 5):
                    x, y, _, r = self.at(who, t); top = self.tagtop(who, t)
                    if rise == -1:
                        if side == 0:
                            c += 9; continue
                        off = np.array([side * (r + 34 + w / 2), 0.2 * r])
                    else:
                        off = np.array([side * (0.42 * w + 10), -(r + top + 40 + h / 2 + rise * 80)])
                    cx, cy = self.fit(x + off[0], y + off[1], w, h); c += (abs(cx - x - off[0]) + abs(cy - y - off[1])) / 60 + rise * rise * 0.12 + (0.05 if side else 0)
                    bx = (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2)
                    for n in self.tr:
                        X, Y, _, R = self.at(n, t); tp = self.tagtop(n, t)
                        c += (0 if n == who and rise == -1 else 14) * lap(bx, (X - R, Y - R, X + R, Y + R)) + 1.2 * lap(bx, (X - 1.1 * R, Y + R, X + 1.1 * R, Y + 5 * R)) + (4 * lap(bx, (X - 105, Y - R - tp - 14, X + 105, Y - R)) if tp else 0)
                    c += 5 * lap(bx, (150, 150, 930, 440))
                    for o in busy:
                        if o[2] - 0.1 <= t <= o[3] + 0.1:
                            _, ow, oh = self.L(("b", o[1]), lambda: Draw._bub(None, o[1])); ox, oy = self.centre(o, t); c += 6 * lap(bx, (ox - ow / 2, oy - oh / 2, ox + ow / 2, oy + oh / 2))
                if best is None or c < best[0]:
                    best = (c, side, rise)
        return best[1:]

    def fit(self, x, y, w, h):
        return min(max(x, SAFE[0] + w / 2), SAFE[2] - w / 2), min(max(y, 452 + h / 2), SAFE[3] - h / 2)

    def centre(self, o, t):
        who, text, _, _, (side, rise) = o; _, w, h = self.L(("b", text), lambda: Draw._bub(None, text)); x, y, _, r = self.at(who, t)
        off = (side * (r + 34 + w / 2), 0.2 * r) if rise == -1 else (side * (0.42 * w + 10), -(r + self.tagtop(who, o[2]) + 40 + h / 2 + rise * 80))
        return self.fit(x + off[0], y + off[1], w, h)

    def speech(self, out, t):
        for o in self.say:
            who, text, t0, t1, _ = o
            if not t0 <= t <= t1:
                continue
            a = min(1.0, (t - t0) * FPS / 3 + 0.34, (t1 - t) * FPS / 4 + 0.01); u = (t - t0) * FPS / 7.0; k = 0.7 + 0.3 * ease_out_back(u) if u < 1 else 1.0
            B, w, h = self.L(("b", text), lambda: Draw._bub(None, text)); cx, cy = self.centre(o, t); x, y, _, r = self.at(who, t)
            d = np.array([x - cx, y - cy]); n = max(np.linalg.norm(d), 1.0); d /= n; edge = min((w / 2) / max(abs(d[0]), 1e-3), (h / 2) / max(abs(d[1]), 1e-3))
            reach = min(n - r - 12, edge + 64)
            if reach > edge + 6 and k > 0.93:
                c = np.array([cx, cy]); q = np.array([-d[1], d[0]]); root = c + d * max(edge - 26, 0); pts = np.array([root + q * 22, root - q * 22, c + d * reach])
                mk = np.zeros((OH, OW), np.uint8); cv2.fillConvexPoly(mk, np.round(pts * 16).astype(np.int32), 255, cv2.LINE_AA, 4)
                x0, y0 = np.maximum(pts.min(0).astype(int) - 3, 0); x1, y1 = pts.max(0).astype(int) + 4
                ma = (mk[y0:y1, x0:x1].astype(np.float32) / 255 * a)[..., None]; g = out[y0:y1, x0:x1]; g[:] = g * (1 - ma) + ma * np.array(PO.BUBBLE, np.float32)
            blit_sub(out, B, cx, cy, a, k)

    # ------------------------------------------------ names and grip bars
    def tag(self, text):
        f = font("roman", 40, 700); col = np.array(LABEL.get(text, WHITE), np.float32); m, ox, oy, tw = PO.text_mask(text, f, 3.0); w, h, p = int(tw) + 52, 60, 16
        a = np.pad(rounded_mask(w, h, 30), p); inner = np.pad(rounded_mask(w - 6, h - 6, 27), p + 3); z = np.zeros(a.shape + (3,), np.float32)
        rgb, al = over(z, np.zeros_like(a), z, np.roll(cv2.GaussianBlur(a, (0, 0), 7), 4, axis=0) * 0.6); rgb, al = over(rgb, al, a[..., None] * col, a)
        rgb, al = over(rgb, al, inner[..., None] * np.array((0.05, 0.04, 0.15), np.float32), inner)
        t = np.zeros_like(a); X, Y = int(round(p + w / 2 - tw / 2 - ox)), int(round(p + h / 2 + 14 - oy)); y0, x0 = max(Y, 0), max(X, 0)
        g = m[y0 - Y:, x0 - X:][: a.shape[0] - y0, : a.shape[1] - x0]; t[y0:y0 + g.shape[0], x0:x0 + g.shape[1]] = g
        return PO.Layer(*over(rgb, al, t[..., None] * (0.35 * col + 0.65), t), p + w / 2, p + h / 2)

    def labels(self, out, t):
        for who, text, t0, t1, how in self.s.get("labels", []):
            G = self.L(("t", text), lambda: self.tag(text)); e = t - t1
            if t < t0 or e > (1.5 if how == "drop" else 0.25):
                continue
            x, y, _, r = self.at(who, min(t, t1)); lift = 64 if any(q[0] == who and min(t, t1) <= q[2] for q in self.s.get("meters", [])) else 0
            x = min(max(x, 130), 950); y = y - r - 46 - lift
            if e > 0 and how == "drop":                      # the word falls into the dark
                R = cv2.getRotationMatrix2D((G.ax + 60, G.ay + 60), 160 * e, 1.0); sz = (G.a.shape[1] + 120, G.a.shape[0] + 120); src = cv2.copyMakeBorder(np.dstack([G.rgbp, G.a]), 60, 60, 60, 60, cv2.BORDER_CONSTANT)
                q = cv2.warpAffine(src, R, sz, flags=cv2.INTER_LINEAR); G = PO.Layer(q[..., :3], q[..., 3], G.ax + 60, G.ay + 60)
                blit_sub(out, G, x - 70 * e, y + 1150 * e * e, 1 - up(e, 0.9, 0.6), max(1 - 0.4 * e, 0.4))
            else:
                blit_sub(out, G, x, y, 1.0 if e <= 0 else 1 - e / 0.25)
        for who, keys, t1 in self.s.get("meters", []):
            if t > t1 + 0.3:
                continue
            x, y, _, r = self.at(who, min(t, t1)); x = min(max(x, 150), 930); y = y - r - 34; v = float(np.interp(t, [k[0] for k in keys], [k[1] for k in keys])); W, H, p = 210, 26, 12
            low = np.clip((45 - v) / 30, 0, 1); col = (np.array((0.35, 1.0, 0.52)) * (1 - low) + HOT * low).astype(np.float32)
            full = self.L("mf", lambda: np.pad(rounded_mask(W, H, 13), p)); inn = self.L("mi", lambda: np.pad(rounded_mask(W - 6, H - 6, 10), p + 3)); z = np.zeros(full.shape + (3,), np.float32)
            rgb, a = over(z, np.zeros_like(full), z, cv2.GaussianBlur(full, (0, 0), 5) * 0.6); rgb, a = over(rgb, a, full[..., None] * np.float32((0.97, 0.96, 0.95)), full); rgb, a = over(rgb, a, inn[..., None] * np.float32((0.05, 0.04, 0.15)), inn)
            fm = inn * np.clip((W - 6) * v / 100 - (np.arange(full.shape[1], dtype=np.float32) - p - 3), 0, 1)[None]; rgb, a = over(rgb, a, fm[..., None] * col, fm)
            o = 1 - up(t, t1, 0.3); blit_sub(out, PO.Layer(rgb, a, p + W / 2, p + H / 2), x, y, o)
            if not any(l[0] == who for l in self.s.get("labels", [])):
                continue
            n = int(round(v)); N = self.L(("mn", n, low > 0.5), lambda: text_layer(f"{n}%", font("roman", 30, 700), tuple(0.25 + 0.75 * col), shadow=0.95, soft=0.6)); blit_sub(out, N, x + W / 2 + 40 if x < 800 else x - W / 2 - 40, y + 11, o)

    # ------------------------------------------------ top of the picture
    def top(self, out, t):
        s = self.s; tl = s["last_t"]
        if t < tl:
            u = sm(up(t, 3.45, 0.4)); o = 1 - up(t, tl - 0.45, 0.35); text = s["question"]
            Q = self.L("q", lambda: text_layer(text, fit_font("roman", 82, 700, text, 900), WHITE, shadow=0.9, soft=0.5))
            blit_sub(out, Q, 540, 268 - 34 * u, o, 1 - 0.34 * u); c = s.get("counter")
            if c and t < c["end"] + 0.35:
                i = index(c["keys"], t); val = c["keys"][i][1]; lv = level(c["keys"], t); col = tuple(ICE * (1 - lv) + HOT * lv); tk = c["keys"][i][0]
                often = len(c["keys"]) > 1 and min(b_[0] - a_[0] for a_, b_ in zip(c["keys"], c["keys"][1:])) < 0.7
                k = 1.0 if often or i == 0 else 1.55 - 0.55 * ease_out_back(up(t, tk, 0.3)); o = 1 - up(t, c["end"], 0.35)
                lab = self.L("cl", lambda: text_layer(c["label"], font("roman", 38, 700), (1.0, 0.86, 0.56), tracking=3.0, shadow=0.95, soft=0.6)); V = self.L(("cv", val, round(lv, 2)), lambda: text_layer(val, font("roman", 92, 700), col, shadow=0.95, soft=0.6))
                lw = sum(font("roman", 38, 700).getlength(q) + 3 for q in c["label"]); vw = font("roman", 92, 700).getlength(val); T = lw + 30 + vw; y = 398 - 34 * u + 4
                blit_sub(out, lab, 540 - T / 2 + lw / 2, y - 14, o); blit_sub(out, V, 540 + T / 2 - vw / 2, y, o, k)
        else:
            for i, (text, kind, size, col, y) in enumerate(((s["last"][0], "roman", 64, WHITE, 262), (s["last"][1], "italic", 80, GOLD, 366))):
                a = tl + 0.42 * i
                if t >= a:
                    X = self.L(("l", i), lambda: text_layer(text, fit_font(kind, size, 700 if i else 500, text, 920), col, shadow=0.95, soft=0.6, glow=0.35 * i)); u = up(t, a, 0.3); blit_sub(out, X, 540, y + 16 * (1 - u) ** 2, min(u * 1.6, 1.0))

    def mark(self, out):
        W = self.L("wm", lambda: text_layer(WM, font("italic", 30, 400), WHITE, shadow=0.7, soft=0.2)); blit_sub(out, W, 540, 1478, 0.62)

    def shade(self, out, t):
        """a soft violet veil so the words read over lit windows"""
        d = sm(up(t, self.sun[0], self.sun[1] - self.sun[0])); yy = np.arange(560, dtype=np.float32)
        b = ((0.62 - 0.32 * d) * np.exp(-((yy - 290) / 185.0) ** 4))[:, None, None]; out[:560] = out[:560] * (1 - b) + b * (np.float32((0.045, 0.02, 0.13)) * (1 - d) + np.float32((0.26, 0.08, 0.30)) * d)

    def choice(self, out, t):
        c = self.s.get("choice")
        if not c or not c[2] <= t <= c[3] + 0.9:
            return
        for i, (word, col) in enumerate(((c[0], np.float32(GOLD)), (c[1], np.float32((1.0, 0.30, 0.30))))):
            done = t >= c[3]; e = t - c[3]; p = 24; w, h = 330, 132
            hot = (0.5 + 0.5 * math.cos(math.pi * (t - c[2]) / 0.46875 + math.pi * i)) if not done else (1.0 if i == 0 else 0.0)
            f = np.pad(rounded_mask(w, h, 40), p); n = np.pad(rounded_mask(w - 10, h - 10, 36), p + 5); z = np.zeros(f.shape + (3,), np.float32); q = round(hot * 6) / 6
            rgb, a = over(z, np.zeros_like(f), z, cv2.GaussianBlur(f, (0, 0), 9) * 0.6); rgb, a = over(rgb, a, f[..., None] * col, f); rgb, a = over(rgb, a, n[..., None] * (np.float32((0.06, 0.04, 0.16)) * (1 - q) + col * q), n)
            k = (0.6 + 0.4 * ease_out_back(up(t, c[2], 0.25))) * (1 + 0.05 * hot + (0.22 * math.sin(math.pi * up(e, 0, 0.35)) if done and i == 0 else 0)); o = up(t, c[2], 0.1) * (1 - up(e, 0.55 if i == 0 else 0.0, 0.35))
            x = 540 + (-1 if i == 0 else 1) * 186; blit_sub(out, PO.Layer(rgb, a, p + w / 2, p + h / 2), x, 560, o, k)
            T = self.L(("ch", i, q > 0.5), lambda: text_layer(word, font("roman", 66, 700), (0.06, 0.04, 0.16) if q > 0.5 else tuple(col), shadow=0.0, soft=0.0)); blit_sub(out, T, x, 560 + 23 * k, o, k)

    def __call__(self, out, f):
        t = (f - 1) / FPS
        if self.words:
            self.shade(out, t); self.labels(out, t); self.speech(out, t); self.choice(out, t); self.top(out, t)
        self.mark(out)


sm_ = lambda u: u * u * (3 - 2 * u)


def lap(a, b):
    w, h = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1])
    return max(w, 0) * max(h, 0) / max((b[2] - b[0]) * (b[3] - b[1]), 1.0) if w > 0 and h > 0 else 0.0


def main():
    d, src, outp = sys.argv[1:4]; D = Story(d, "--words" in sys.argv)
    if "--on" in sys.argv:
        T = []
        for p in sorted(glob.glob(os.path.join(src, "[0-9]*.jpg"))):
            im = cv2.imread(p)[..., ::-1].astype(np.float32) / 255; D(im, int(os.path.basename(p)[:4])); T.append((np.clip(im, 0, 1) * 255).astype(np.uint8)[..., ::-1])
        cv2.imwrite(outp, np.hstack([cv2.resize(x, (720, 1280), interpolation=cv2.INTER_AREA) for x in T]), [1, 92]); return
    C = clips(src); lst = outp + ".txt"; open(lst, "w").write("".join(f"file '{os.path.abspath(c)}'\n" for _, c in C))
    rd = sp.Popen(["ffmpeg", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", lst, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=sp.PIPE, bufsize=OW * OH * 3)
    wr = sp.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{OW}x{OH}", "-r", str(FPS), "-i", "-", "-i", os.path.join(d, "mix.wav"), "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "320k",
                   *to709("yuv420p"), "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-tune", "film", "-crf", "17", "-maxrate", "16M", "-bufsize", "30M", "-movflags", "+faststart", "-metadata", f"title={D.s['name']}", outp], stdin=sp.PIPE)
    for f in range(1, D.nf + 1):
        b = rd.stdout.read(OW * OH * 3)
        if len(b) < OW * OH * 3:
            raise SystemExit(f"clips end at frame {f}")
        im = np.frombuffer(b, np.uint8).reshape(OH, OW, 3).astype(np.float32) / 255; D(im, f); wr.stdin.write((np.clip(im, 0, 1) * 255 + 0.5).astype(np.uint8).tobytes())
    extra = len(rd.stdout.read()); wr.stdin.close(); rd.wait()
    if wr.wait() or extra:
        raise SystemExit(f"failed, {extra} bytes too many")
    os.remove(lst); print("done", outp)


if __name__ == "__main__":
    main()
