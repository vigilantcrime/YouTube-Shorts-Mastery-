"""Words and score of film 2.  Everything sits inside x 65-1015, y 280-1240."""
import math
import numpy as np, cv2
from post_overlay import font, text_layer, rounded_mask, GOLD, WHITE, OW, OH
from recut import heart_mask, blit_sub
import film2_sorrys as V

CLOSE = (0.984, 0.788, 0.427)                 # closing gold #FBC968
HOOK = {"A": ("How many sorrys", "until someone changes?"), "B": ("99 people said sorry.", "Watch who fixed it.")}
PH, PY = 104, 283
PWS = {"SORRY": 436, "CHANGED": 462}                     # pill height, width, top
PX = {"SORRY": 80, "CHANGED": 538}


def flower_icon(s=50):
    n = s * 6; y, x = np.mgrid[0:n, 0:n].astype(np.float32); X, Y = (x - n / 2) / (n / 2), (y - n / 2) / (n / 2); r = np.hypot(X, Y); th = np.arctan2(Y, X)
    pet = .60 + .34 * np.abs(np.cos(4 * th)) ** .6; a = np.clip((pet - r) * n / 14, 0, 1); eye = np.clip((.24 - r) * n / 14, 0, 1); lum = (.80 + .20 * np.clip(r / .6, 0, 1))[..., None]
    rgb = np.array((1.0, .98, .95), np.float32) * lum * (1 - eye[..., None]) + np.array((.95, .62, .20), np.float32) * eye[..., None]
    return cv2.resize(np.dstack([rgb * a[..., None], a]).astype(np.float32), (s, s), interpolation=cv2.INTER_AREA)


class Words:
    def __init__(self, handle="@TheStickMaxTV", version="A"):
        self.h, self.v, self.c = handle, version, {}
        self.coin = flower_icon(); self.heart = heart_mask(46)
        self.pm, self.edge = {}, {}
        for k, w in PWS.items():
            m = rounded_mask(w, PH, PH // 2).astype(np.float32); m = m if m.max() <= 1.01 else m / 255; self.pm[k] = m; self.edge[k] = np.clip(m - cv2.erode(m, np.ones((3, 3), np.uint8), iterations=2), 0, 1)
        self.chg = {"SORRY": self._chg(V.sorry), "CHANGED": self._chg(V.changed)}

    @staticmethod
    def _chg(fn):
        return [f for f in range(2, 811) if fn(f) != fn(f - 1)]

    def L(self, key, fn):
        if key not in self.c:
            self.c[key] = fn()
        return self.c[key]

    def text(self, out, s, kind, size, w, rgb, x, y, a=1.0, sc=1.0, glow=0.0, track=0.0):
        L = self.L((s, kind, size, w, rgb, glow, track), lambda: text_layer(s, font(kind, size, w), rgb, glow=glow, glow_rgb=rgb, shadow=.85, soft=.42, tracking=track)); blit_sub(out, L, x, y, a, sc)

    def pill(self, out, name, val, f, hot=0.0):
        x0, y0, PW = PX[name], PY, PWS[name]; reg = out[y0:y0 + PH, x0:x0 + PW]
        bl = cv2.GaussianBlur(cv2.copyMakeBorder(reg, 40, 40, 40, 40, cv2.BORDER_REFLECT), (0, 0), 13)[40:-40, 40:-40]
        glass = bl * .30 + np.array((.030, .028, .060), np.float32); m = self.pm[name][..., None] * .90; reg[:] = reg * (1 - m) + glass * m
        ec = np.array((.62, .56, .50), np.float32) * (1 - hot) + np.array((1.0, .66, .30), np.float32) * hot; reg[:] = reg + (ec - reg) * (self.edge[name] * (.42 + .4 * hot))[..., None]
        cx, cy = x0 + 62, y0 + PH // 2
        if name == "SORRY":
            s = self.coin; h = s.shape[0]; r = out[cy - h // 2:cy - h // 2 + h, cx - h // 2:cx - h // 2 + h]; r[:] = r * (1 - s[..., 3:]) + s[..., :3]
        else:
            col = np.array((.30, .42, .95), np.float32) * (1 - hot) + np.array((.95, .06, .07), np.float32) * hot; h = self.heart.shape[0]
            if hot > 0:
                g = np.zeros((190, 190), np.float32); g[72:72 + h, 72:72 + h] = self.heart; g = cv2.GaussianBlur(g, (0, 0), 17) * 1.2 * hot; r = out[cy - 95:cy + 95, cx - 95:cx + 95]; r[:] = r + g[..., None] * np.array((1.0, .22, .10), np.float32) * (1 - r)
            r = out[cy - h // 2 + 2:cy - h // 2 + 2 + h, cx - h // 2:cx - h // 2 + h]; a = self.heart[..., None] * (.75 + .25 * hot); r[:] = r * (1 - a) + col * a
        ff = font("roman", 33, 700); w = ff.getlength(name) + 2.5 * len(name); self.text(out, name, "roman", 33, 700, (1.0, .86, .58), cx + 40 + w / 2, y0 + PH / 2 + 13, track=2.5)
        last = max([c for c in self.chg[name] if c <= f], default=-99); d = f - last; amp = .42 if (name == "CHANGED" or f < 211 or f > 420) else .16
        sc = 1 + amp * max(0, 1 - d / 9.0) ** 2; fn = font("roman", 78, 700); wid = fn.getlength(str(val)); rgb = (1.0, .80, .42) if hot > .5 else (1.0, .985, .95)
        self.text(out, str(val), "roman", 78, 700, rgb, x0 + PW - 44 - max(wid, fn.getlength("0")) / 2, y0 + PH / 2 + 27 * sc, 1.0, sc)

    def pair(self, out, a, b, f, f0, f1, gold=False, first=False, x=540, y=(478, 558)):
        if not f0 <= f <= f1:
            return
        for i, (s, kind, size, w) in enumerate(((a, "roman", 60, 400), (b, "italic", 74, 700))):
            if not s:
                continue
            fr = f0 + i * 5; al = 1.0 if first else min(max((f - fr + 1) / 6.0, 0), 1); al *= min(1, (f1 - f + 1) / 5.0) if f1 < 810 else 1; rise = 0 if first else 14 * (1 - al) ** 2
            while font(kind, size, w).getlength(s) > 900:
                size -= 1
            self.text(out, s, kind, size, w, CLOSE if gold else (1.0, .99, .97), x, y[i] + rise, al, glow=.35 if gold else 0)

    def __call__(self, out, f):
        real = V.changed(f); hot = 0.0 if not real else min(1, (f - 664) / 7.0)
        yy = np.arange(OH, dtype=np.float32); shade = lambda k, c, w: k * np.exp(-((yy - c) / w) ** 4)          # soft dark band so words read over lit windows
        t1 = f <= 64; t2 = 528 <= f <= 604; t3 = f >= 706; b = shade(.30, 335, 110) + (shade(.42, 500, 125) if (t1 or t2 or t3) else 0) + (shade(.42, 500, 125) if 660 <= f < 706 else 0)
        out *= (1 - np.clip(b, 0, .6))[:, None, None]
        self.pill(out, "SORRY", V.sorry(f), f); self.pill(out, "CHANGED", real, f, hot)
        a, c = HOOK[self.v]; self.pair(out, a, c, f, 1, 60, first=True)
        self.pair(out, "99 sorrys.", "Still broken.", f, 541, 604)
        self.pair(out, "One said nothing.", "And fixed it.", f, 668, 705)
        self.pair(out, "Sorry is a word.", "Change is the apology.", f, 706, 810, gold=True)
        fw = font("italic", 30, 400); self.text(out, self.h, "italic", 30, 400, WHITE, 70 + fw.getlength(self.h) / 2, 1228, .5)
