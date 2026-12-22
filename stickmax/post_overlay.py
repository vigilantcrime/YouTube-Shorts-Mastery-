"""Overlay graphics for post.py: captions, time cards, counter, speech bubbles,
twist words, watermark.  Everything is drawn once with PIL into premultiplied
float layers (cached) and composited per frame at 1080x1920.

Channel style ("Through the Storm"): Libre Baskerville, line 0 regular, line 1
bold italic, warm-gold italic twist, soft dark shadow for legibility.
"""
import os, math
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(HERE, "..", "video-engine", "fonts")
F_ROMAN = os.path.join(FONTS, "LibreBaskerville%5Bwght%5D.ttf")
F_ITAL = os.path.join(FONTS, "LibreBaskerville-Italic%5Bwght%5D.ttf")
OW, OH = 1080, 1920
WHITE = (0.97, 0.96, 0.95)
GOLD = (1.0, 0.80, 0.42)
INK = (0.08, 0.09, 0.15)
BUBBLE = (0.985, 0.98, 0.97)

# Shorts safe area: keep clear of bottom 22% and right 12% (UI buttons)
SAFE_BOTTOM = 0.78 * OH
SAFE_RIGHT = 0.88 * OW

_fonts = {}


def font(kind, size, weight=None):
    key = (kind, size, weight)
    if key not in _fonts:
        f = ImageFont.truetype(F_ITAL if kind == "italic" else F_ROMAN, size)
        if weight is not None:
            try:
                f.set_variation_by_axes([weight])
            except Exception:
                pass
        _fonts[key] = f
    return _fonts[key]


STYLES = {   # caption style -> (font kind, size, weight, colour, gold glow)
    "regular": ("roman", 58, 400, WHITE, 0.0),
    "bold": ("roman", 66, 700, WHITE, 0.0),
    "bolditalic": ("italic", 74, 700, (1.0, 1.0, 1.0), 0.0),
    "italic": ("italic", 62, 400, WHITE, 0.0),
    "gold": ("italic", 66, 500, GOLD, 0.45),
}
LINE_Y = {"top": (318, 410, 500), "center": (820, 912, 1002), "lower": (1180, 1272, 1362)}


def ease_out(u):
    u = min(max(u, 0.0), 1.0)
    return 1 - (1 - u) ** 3


def ease_out_back(u, k=1.9):
    u = min(max(u, 0.0), 1.0)
    return 1 + (k + 1) * (u - 1) ** 3 + k * (u - 1) ** 2


def _blur(m, s):
    s = max(float(s), 0.5)
    return cv2.GaussianBlur(m, (0, 0), s)


class Layer:
    """Premultiplied RGB + alpha with an anchor point (ax, ay) in layer px."""
    def __init__(self, rgbp, a, ax, ay):
        self.rgbp, self.a, self.ax, self.ay = rgbp.astype(np.float32), a.astype(np.float32), ax, ay

    @property
    def size(self):
        return self.a.shape[1], self.a.shape[0]


def over(dst_rgbp, dst_a, src_rgbp, src_a):
    return src_rgbp + dst_rgbp * (1 - src_a[..., None]), src_a + dst_a * (1 - src_a)


def text_mask(text, fnt, tracking=0.0):
    """Anti-aliased mask of text; returns (mask, ox, oy, width) with (ox, oy)
    the left-baseline origin inside the mask."""
    asc, desc = fnt.getmetrics()
    if tracking:
        adv = [fnt.getlength(c) + tracking for c in text]
        width = sum(adv) - tracking
    else:
        width = fnt.getlength(text)
    pad = int(fnt.size * 0.2) + 4
    w = int(math.ceil(width)) + 2 * pad + int(fnt.size * 0.3)   # italic overhang
    h = asc + desc + 2 * pad
    im = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(im)
    ox, oy = pad, pad + asc
    if tracking:
        x = ox
        for c, a in zip(text, adv):
            d.text((x, oy), c, font=fnt, fill=255, anchor="ls")
            x += a
    else:
        d.text((ox, oy), text, font=fnt, fill=255, anchor="ls")
    return np.asarray(im, np.float32) / 255.0, ox, oy, width


def text_layer(text, fnt, rgb, shadow=0.8, glow=0.0, glow_rgb=GOLD, tracking=0.0, soft=0.32):
    """White/gold text with a tight drop shadow + a wide soft dark halo (legible
    on bright sunrise frames too) and an optional coloured glow."""
    m, ox, oy, width = text_mask(text, fnt, tracking)
    s = fnt.size
    pad = int(s * 1.1)
    m = np.pad(m, pad)
    ox, oy = ox + pad, oy + pad
    H, W = m.shape
    rgbp = np.zeros((H, W, 3), np.float32)
    a = np.zeros((H, W), np.float32)
    if soft > 0:
        wide = np.clip(_blur(m, s * 0.45) * 1.6, 0, 1) * soft
        rgbp, a = over(rgbp, a, np.zeros_like(rgbp), wide)
    if shadow > 0:
        sh = _blur(m, s * 0.10)
        sh = np.roll(sh, int(round(s * 0.05)), axis=0) * shadow
        rgbp, a = over(rgbp, a, np.zeros_like(rgbp), sh)
    if glow > 0:
        g = np.clip(_blur(m, s * 0.30) * 1.4, 0, 1) * glow
        rgbp, a = over(rgbp, a, g[..., None] * np.array(glow_rgb, np.float32), g)
    rgbp, a = over(rgbp, a, m[..., None] * np.array(rgb, np.float32), m)
    return Layer(rgbp, a, ox + width / 2.0, oy)


def blit(out, L, x, y, opacity=1.0, scale=1.0):
    """Composite layer L so that its anchor lands on (x, y) of out (float RGB
    0..1, display space).  opacity scales the whole layer."""
    if opacity <= 0.002:
        return
    rgbp, a, ax, ay = L.rgbp, L.a, L.ax, L.ay
    if abs(scale - 1.0) > 1e-3:
        h, w = a.shape
        nw, nh = max(1, int(round(w * scale))), max(1, int(round(h * scale)))
        rgbp = cv2.resize(rgbp, (nw, nh), interpolation=cv2.INTER_LINEAR)
        a = cv2.resize(a, (nw, nh), interpolation=cv2.INTER_LINEAR)
        ax, ay = ax * scale, ay * scale
    h, w = a.shape
    x0, y0 = int(round(x - ax)), int(round(y - ay))
    X0, Y0 = max(x0, 0), max(y0, 0)
    X1, Y1 = min(x0 + w, out.shape[1]), min(y0 + h, out.shape[0])
    if X1 <= X0 or Y1 <= Y0:
        return
    sa = a[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] * opacity
    sr = rgbp[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0] * opacity
    reg = out[Y0:Y1, X0:X1]
    out[Y0:Y1, X0:X1] = reg * (1 - sa[..., None]) + sr


def rounded_mask(w, h, r, ss=3):
    im = Image.new("L", (w * ss, h * ss), 0)
    ImageDraw.Draw(im).rounded_rectangle((0, 0, w * ss - 1, h * ss - 1), r * ss, fill=255)
    return np.asarray(im.resize((w, h), Image.LANCZOS), np.float32) / 255.0


def fit_font(kind, size, weight, text, maxw, minscale=0.72):
    f = font(kind, size, weight)
    if f.getlength(text) <= maxw:
        return f
    s2 = max(int(size * maxw / f.getlength(text)), int(size * minscale))
    return font(kind, s2, weight)


def wrap(text, fnt, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if fnt.getlength(t) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def wrap_balanced(text, fnt, maxw):
    """Greedy wrap, then shrink the width as far as the line count allows so
    the lines come out even (no orphan last word)."""
    lines = wrap(text, fnt, maxw)
    if len(lines) < 2:
        return lines
    lo, hi = maxw * 0.3, maxw
    for _ in range(18):
        mid = (lo + hi) / 2
        if len(wrap(text, fnt, mid)) <= len(lines):
            hi = mid
        else:
            lo = mid
    return wrap(text, fnt, hi)


# ======================================================================
class Overlays:
    def __init__(self, post, meta, fps, dur):
        self.post, self.meta, self.fps, self.dur = post, meta, fps, dur
        self.cache = {}
        self._prep_twist()
        self._prep_counter()

    def L(self, key, fn):
        if key not in self.cache:
            self.cache[key] = fn()
        return self.cache[key]

    # -------------------------------------------------------------- timing
    def env(self, t, t0, t1, fin=6, fout=6):
        """0..1 visibility with fade-in/out in frames."""
        fi, fo = fin / self.fps, fout / self.fps
        if t < t0 or t > t1 + 1e-6:
            return 0.0
        a = ease_out((t - t0) / fi) if fi > 0 else 1.0
        if t1 < self.dur - 1e-3:
            a *= min(1.0, max(0.0, (t1 - t) / fo)) if fo > 0 else 1.0
        return a

    # -------------------------------------------------------------- captions
    def captions(self, out, t):
        for i, c in enumerate(self.post.get("captions", [])):
            a = self.env(t, c["t0"], c["t1"])
            if a <= 0:
                continue
            style = c.get("style", "regular")
            kind, size, wt, rgb, glow = STYLES.get(style, STYLES["regular"])
            pos = c.get("pos", "top")
            line = int(c.get("line", 0))
            cx = OW * 0.5 if pos == "top" else OW * 0.47
            maxw = OW * (0.84 if pos == "top" else 0.76)

            def mk():
                f = fit_font(kind, size, wt, c["text"], maxw)
                ls = wrap_balanced(c["text"], f, maxw)
                return [text_layer(s, f, rgb, glow=glow) for s in ls], f.size
            layers, fs = self.L(("cap", i), mk)
            ys = LINE_Y.get(pos, LINE_Y["top"])
            y = ys[min(line, 2)] if line <= 2 else ys[2] + (line - 2) * 92
            rise = (1 - ease_out((t - c["t0"]) * self.fps / 10.0)) * 18
            for k, L in enumerate(layers):
                blit(out, L, cx, y + rise + k * fs * 1.22, a)

    # -------------------------------------------------------------- cards
    def cards(self, out, t):
        for i, c in enumerate(self.post.get("cards", [])):
            a = self.env(t, c["t0"], c["t1"], fin=4, fout=4)
            if a <= 0:
                continue
            # dim the frame toward deep navy
            # (light overall so the world keeps its colour, denser band behind the words)
            yy = (np.arange(out.shape[0], dtype=np.float32) / out.shape[0] - (c.get("y", 0.245) + 0.017)) / 0.10
            dim = ((0.26 + 0.34 * np.exp(-yy ** 2)) * a)[:, None, None]
            out *= (1 - dim)
            out += dim * np.array((0.012, 0.018, 0.045), np.float32)

            def mk():
                txt = c["text"].upper()
                f = font("roman", 132, 500)
                trk = f.size * 0.22
                while f.getlength(txt) + trk * (len(txt) - 1) > OW * 0.84 and f.size > 60:
                    f = font("roman", f.size - 8, 500); trk = f.size * 0.22
                main = text_layer(txt, f, WHITE, tracking=trk, soft=0.0)
                sub = None
                if c.get("sub"):
                    sub = text_layer(c["sub"], fit_font("italic", 50, 400, c["sub"], OW * 0.8), (0.92, 0.90, 0.88), soft=0.0)
                rw = int(min(max(f.getlength(txt) * 0.55, 200), 420))
                rule = np.ones((3, rw), np.float32)
                rule[:, :12] *= np.linspace(0, 1, 12)[None]; rule[:, -12:] *= np.linspace(1, 0, 12)[None]
                rl = Layer(rule[..., None] * np.array(GOLD, np.float32), rule, rw / 2, 1)
                return main, sub, rl
            main, sub, rl = self.L(("card", i), mk)
            u = ease_out((t - c["t0"]) * self.fps / 8.0)
            yc = OH * c.get("y", 0.245)                      # over the building, never across a face
            blit(out, main, OW / 2, yc + (1 - u) * 14, a, scale=1.04 - 0.04 * u)
            blit(out, rl, OW / 2, yc + 58, a)
            if sub is not None:
                blit(out, sub, OW / 2, yc + 140 + (1 - u) * 10, a)

    # -------------------------------------------------------------- counter
    def _prep_counter(self):
        ents = sorted(self.post.get("counter", []), key=lambda e: e["t0"])
        self.counter = []
        for e in ents:
            prev = self.counter[-1] if self.counter else None
            pop = prev is not None and prev["label"] == e["label"] and abs(prev["t1"] - e["t0"]) < 0.05 \
                and str(prev["value"]) != str(e["value"])
            run_start = prev["run_start"] if (prev is not None and prev["label"] == e["label"]
                                              and abs(prev["t1"] - e["t0"]) < 0.05) else e["t0"]
            self.counter.append(dict(e, pop=pop, run_start=run_start))
        for k, e in enumerate(self.counter):
            nxt = self.counter[k + 1] if k + 1 < len(self.counter) else None
            e["run_end"] = e["t1"] if not (nxt and nxt["run_start"] == e["run_start"]) else None
        # run end for all entries in a run
        for k in range(len(self.counter) - 1, -1, -1):
            if self.counter[k]["run_end"] is None:
                self.counter[k]["run_end"] = self.counter[k + 1]["run_end"]

    def counter_draw(self, out, t):
        for i, e in enumerate(self.counter):
            if not (e["t0"] <= t < e["t1"]):
                continue
            a = self.env(t, e["run_start"], e["run_end"])
            if a <= 0:
                continue

            def mk():
                fl = font("roman", 26, 600)
                fv = font("roman", 66, 700)
                lab = text_layer(e["label"].upper(), fl, (1.0, 0.86, 0.58), tracking=4.0, shadow=0.5, soft=0.0)
                val = text_layer(str(e["value"]), fv, WHITE, shadow=0.6, soft=0.0)
                wbox = int(max(fl.getlength(e["label"].upper()) + 4 * len(e["label"]), fv.getlength(str(e["value"])), 150) + 56)
                return lab, val, wbox
            lab, val, wbox = self.L(("ctr", i), mk)
            hbox = 150
            x0, y0 = int(OW * 0.06), int(OH * 0.085)
            rm = self.L(("ctrmask", wbox), lambda: rounded_mask(wbox, hbox, 26))
            reg = out[y0:y0 + hbox, x0:x0 + wbox]
            glass = cv2.GaussianBlur(reg, (0, 0), 14) * 0.62 + 0.05
            ma = rm[..., None] * a
            reg[:] = reg * (1 - ma) + glass * ma
            # thin bright border
            edge = np.clip(rm - cv2.erode(rm, np.ones((3, 3), np.uint8)), 0, 1)[..., None] * 0.35 * a
            reg[:] = reg * (1 - edge) + edge
            blit(out, lab, x0 + wbox / 2, y0 + 44, a)
            sc = 1.0
            flash = 0.0
            if e["pop"]:
                u = (t - e["t0"]) * self.fps / 9.0
                if u < 1:
                    sc = 1.35 - 0.35 * ease_out_back(u)
                    flash = 1 - u
            blit(out, val, x0 + wbox / 2, y0 + 120, a, scale=sc)
            if flash > 0:
                gl = self.L(("ctrglow", i), lambda: text_layer(str(e["value"]), font("roman", 66, 700), GOLD, shadow=0, soft=0, glow=1.0))
                blit(out, gl, x0 + wbox / 2, y0 + 120, a * flash * 0.8, scale=sc)

    # -------------------------------------------------------------- bubbles
    def _bubble_layer(self, i, b):
        f = font("roman", 46, 500)
        lines = wrap_balanced(b["text"], f, OW * 0.56)
        tw = int(max(f.getlength(x) for x in lines))
        lh = int(f.size * 1.32)
        pw, ph = 40, 30
        w, h = tw + 2 * pw, lh * len(lines) + 2 * ph - int(f.size * 0.2)
        m = rounded_mask(w, h, 34)
        pad = 30
        m = np.pad(m, pad)
        sh = np.roll(cv2.GaussianBlur(m, (0, 0), 10), 6, axis=0) * 0.45
        z = np.zeros(m.shape + (3,), np.float32)
        rgbp, al = over(z, np.zeros_like(m), z, sh)
        rgbp, al = over(rgbp, al, m[..., None] * np.array(BUBBLE, np.float32), m)
        asc = f.getmetrics()[0]
        for k, line in enumerate(lines):
            tm, ox, oy, width = text_mask(line, f)
            X0 = int(round(pad + pw + (tw - width) / 2 - ox))
            Y0 = int(round(pad + ph + k * lh + asc - oy))
            hh, ww = tm.shape
            sub = np.zeros_like(m)
            hh2, ww2 = min(hh, sub.shape[0] - Y0), min(ww, sub.shape[1] - X0)
            sub[Y0:Y0 + hh2, X0:X0 + ww2] = tm[:hh2, :ww2]
            rgbp = rgbp * (1 - sub[..., None]) + sub[..., None] * np.array(INK, np.float32)
        # anchor: bottom-centre of the body
        return Layer(rgbp, al, pad + w / 2, pad + h), w, h

    def _bubble_layout(self):
        """Body rects for every bubble: above its speaker point, inside the
        safe area, and stacked upward when it would overlap an earlier bubble
        that is on screen at the same time.  The tail is drawn per frame from
        the body to the speaker, so moving a body never detaches it."""
        bs = self.post.get("bubbles", [])
        lay = []
        for i, b in enumerate(bs):
            L, w, h = self._bubble_layer(i, b)
            tx, ty = b["x"] * OW, b["y"] * OH
            side = b.get("side", "center")
            cx = tx + {"left": 0.28, "right": -0.28}.get(side, 0.0) * w
            cx = min(max(cx, OW * 0.04 + w / 2), SAFE_RIGHT - w / 2)
            bottom = ty - 56
            for j, (Lj, rj, bj) in enumerate(lay):
                if bj["t1"] <= b["t0"] or bj["t0"] >= b["t1"]:
                    continue
                x0, y0, x1, y1 = rj
                if cx - w / 2 < x1 + 16 and cx + w / 2 > x0 - 16 and bottom - h < y1 + 16 and bottom > y0 - 16:
                    bottom = y0 - 22
            bottom = max(bottom, OH * 0.07 + h)
            lay.append((L, (cx - w / 2, bottom - h, cx + w / 2, bottom), b))
        self.bub = lay

    def bubbles(self, out, t):
        if not hasattr(self, "bub"):
            self._bubble_layout()
        for L, (x0, y0, x1, y1), b in self.bub:
            a = self.env(t, b["t0"], b["t1"], fin=3, fout=4)
            if a <= 0:
                continue
            u = (t - b["t0"]) * self.fps / 7.0
            sc = 0.6 + 0.4 * ease_out_back(u) if u < 1 else 1.0
            tx, ty = b["x"] * OW, b["y"] * OH
            cx = (x0 + x1) / 2
            # tail: from the body's bottom edge to just short of the speaker
            bx = min(max(tx, x0 + 46), x1 - 46)
            dx, dy = tx - bx, ty - y1
            dist = max(math.hypot(dx, dy), 1.0)
            tip = (bx + dx * (dist - 14) / dist, y1 + dy * (dist - 14) / dist) if dist > 30 else (bx, y1 + 20)
            X0, Y0 = int(min(bx - 30, tip[0]) - 4), int(y1 - 8)
            X1, Y1 = int(max(bx + 30, tip[0]) + 4), int(max(tip[1], y1) + 4)
            X0, Y0, X1, Y1 = max(X0, 0), max(Y0, 0), min(X1, OW), min(Y1, OH)
            if X1 > X0 and Y1 > Y0 and sc > 0.95:
                mk = np.zeros((Y1 - Y0, X1 - X0), np.uint8)
                pts = np.array([[bx - 20 - X0, y1 - 6 - Y0], [bx + 16 - X0, y1 - 6 - Y0], [tip[0] - X0, tip[1] - Y0]]) * 4
                cv2.fillConvexPoly(mk, pts.astype(np.int32), 255, cv2.LINE_AA, 2)
                ma = (mk.astype(np.float32) / 255 * a)[..., None]
                reg = out[Y0:Y1, X0:X1]
                reg[:] = reg * (1 - ma) + ma * np.array(BUBBLE, np.float32)
            blit(out, L, cx, y1, a, scale=sc)

    # -------------------------------------------------------------- twist
    def _prep_twist(self):
        tw = self.post.get("twist")
        self.twist = None
        if not tw:
            return
        words = tw["words"]
        times = list(tw.get("times", []))
        if not times and tw.get("beats") == "stutter+drop":
            mu = self.meta.get("music", {})
            times = list(mu.get("stutter", []))[:3] + [mu.get("drop")]
        while len(times) < len(words):
            times.append((times[-1] if times else 0.0) + 0.4)
        style = tw.get("style", "gold")
        rgb = GOLD if style == "gold" else WHITE
        size = int(tw.get("size", 96))
        f = font("italic", size, 500 if style == "gold" else 700)
        maxw = OW * float(tw.get("w", 0.78))
        sp = f.getlength(" ")
        # balanced width: shrink while the number of lines stays the same
        def nlines(mw):
            n, cw = 1, 0.0
            for w in words:
                ww = f.getlength(w)
                if cw > 0 and cw + sp + ww > mw:
                    n, cw = n + 1, ww
                else:
                    cw = cw + (sp if cw > 0 else 0) + ww
            return n
        n0 = nlines(maxw)
        if n0 > 1:
            lo, hi = maxw * 0.3, maxw
            for _ in range(18):
                mid = (lo + hi) / 2
                if nlines(mid) <= n0:
                    hi = mid
                else:
                    lo = mid
            maxw = hi
        lines, cur, curw = [], [], 0.0
        for w in words:
            ww = f.getlength(w)
            if cur and curw + sp + ww > maxw:
                lines.append(cur); cur, curw = [], 0.0
            cur.append((w, ww)); curw = curw + (sp if len(cur) > 1 else 0) + ww
        if cur:
            lines.append(cur)
        cx = OW * float(tw.get("x", 0.47))
        y0 = OH * float(tw.get("y", 0.62)) - (len(lines) - 1) * size * 0.62   # block centre, frame fraction
        items = []
        k = 0
        for li, ln in enumerate(lines):
            tot = sum(ww for _, ww in ln) + sp * (len(ln) - 1)
            x = cx - tot / 2
            for w, ww in ln:
                items.append(dict(word=w, x=x + ww / 2, y=y0 + li * size * 1.24, t=times[k],
                                  L=text_layer(w, f, rgb, glow=0.5 if style == "gold" else 0.0),
                                  G=text_layer(w, f, rgb, shadow=0, soft=0, glow=1.0)))
                x += ww + sp
                k += 1
        self.twist = dict(items=items, t1=float(tw.get("t1", self.dur)))

    def twist_draw(self, out, t):
        if not self.twist:
            return
        t1 = self.twist["t1"]
        for it in self.twist["items"]:
            a = self.env(t, it["t"], t1, fin=4, fout=8)
            if a <= 0:
                continue
            u = (t - it["t"]) * self.fps
            pop = getattr(self, "pop", 0.32)               # how much bigger a word lands
            sc = 1 + pop * (1 - ease_out(u / 8.0))
            blit(out, it["L"], it["x"], it["y"], a, scale=sc)
            fl = max(0.0, 1 - u / 12.0)
            if fl > 0:
                blit(out, it["G"], it["x"], it["y"], a * 0.9 * fl, scale=sc * 1.02)

    # -------------------------------------------------------------- watermark
    def watermark(self, out, t):
        wm = self.post.get("watermark")
        if not wm:
            return
        f = font("italic", 30, 400)
        L = self.L("wm", lambda: text_layer(wm, f, WHITE, shadow=0.5, soft=0.0))
        blit(out, L, OW * 0.935 - f.getlength(wm) / 2, OH * 0.09, 0.5)   # right-aligned

    def draw(self, out, t):
        self.cards(out, t)
        self.captions(out, t)
        self.twist_draw(out, t)
        self.bubbles(out, t)
        self.counter_draw(out, t)
        self.watermark(out, t)
