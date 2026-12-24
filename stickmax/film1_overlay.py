"""Words and score of film 1.  Everything sits inside x 65-1015, y 280-1240."""
import math
import numpy as np, cv2
from post_overlay import font, text_layer, rounded_mask, GOLD, WHITE, OW, OH
from recut import heart_mask, blit_sub
import film1_story as V

CLOSE = (0.984, 0.788, 0.427)                 # closing gold #FBC968
HOOK = {"A": ("How many times", "did she eat?"), "B": ("She said she already ate.", "She lied.")}
PH, PW, PY = 104, 430, 283                     # pill height, width, top
PX = {"HER": 82, "HIM": 568}               # each score stands over its own chair


def plate_icon(full, s=54):
    """a white plate seen from above: with food on it, or bare"""
    n = s * 6; y, x = np.mgrid[0:n, 0:n].astype(np.float32); r = np.hypot(x - n / 2, y - n / 2) / (n / 2 - 6); a = np.clip((1 - r) * n / 12, 0, 1); lum = .84 + .10 * (n - x - y + n / 2) / n - (np.abs(r - .66) < .035) * .22; rgb = np.stack([lum, lum * .97, lum * .92], -1)
    if full:
        q = np.hypot(x - n / 2, y - n / 2) / (n / 2 - 6) * (1 + .035 * np.sin(3 * np.arctan2(y - n / 2, x - n / 2))); k = np.clip((.50 - q) * n / 12, 0, 1)[..., None]; rgb = rgb * (1 - k) + np.array((.96, .60, .20), np.float32) * (1 - .25 * q[..., None]) * k
    return cv2.resize(np.dstack([np.clip(rgb, 0, 1) * a[..., None], a]).astype(np.float32), (s, s), interpolation=cv2.INTER_AREA)


class Words:
    def __init__(self, handle="@TheStickMaxTV", version="A"):
        self.h, self.v, self.c = handle, version, {}
        self.pm = rounded_mask(PW, PH, PH // 2).astype(np.float32)
        self.pm = self.pm if self.pm.max() <= 1.01 else self.pm / 255; self.full, self.bare = plate_icon(1), plate_icon(0)
        e = cv2.erode(self.pm, np.ones((3, 3), np.uint8), iterations=2); self.edge = np.clip(self.pm - e, 0, 1)
        self.chg = {"HIM": self._chg(V.him), "HER": [V.HER_EAT]}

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
        x0, y0 = PX[name], PY; reg = out[y0:y0 + PH, x0:x0 + PW]
        bl = cv2.GaussianBlur(cv2.copyMakeBorder(reg, 40, 40, 40, 40, cv2.BORDER_REFLECT), (0, 0), 13)[40:-40, 40:-40]
        glass = bl * .30 + np.array((.030, .028, .060), np.float32); m = self.pm[..., None] * .90; reg[:] = reg * (1 - m) + glass * m
        ec = np.array((.62, .56, .50), np.float32) * (1 - hot) + np.array((1.0, .66, .30), np.float32) * hot; reg[:] = reg + (ec - reg) * (self.edge * (.42 + .4 * hot))[..., None]
        cx, cy = x0 + 62, y0 + PH // 2
        s = self.full if val else self.bare; h = s.shape[0]; r = out[cy - h // 2:cy - h // 2 + h, cx - h // 2:cx - h // 2 + h]
        if hot > 0:
            g = np.zeros((190, 190), np.float32); cv2.circle(g, (95, 95), 27, 1.0, -1); g = cv2.GaussianBlur(g, (0, 0), 17) * 1.1 * hot; q = out[cy - 95:cy + 95, cx - 95:cx + 95]; q[:] = q + g[..., None] * np.array((1.0, .55, .20), np.float32) * (1 - q)
        r[:] = r * (1 - s[..., 3:]) + s[..., :3]
        ff = font("roman", 38, 700); w = ff.getlength(name) + 3 * len(name); self.text(out, name, "roman", 38, 700, (1.0, .86, .58), cx + 48 + w / 2, y0 + PH / 2 + 14, track=3.0)
        last = max([c for c in self.chg[name] if c <= f], default=-99); d = f - last; amp = .42 if (name == "HER" or f < 151 or f > 360) else .12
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
        her = V.her(f); hot = 0.0 if not her else min(1, (f - V.HER_EAT + 1) / 7.0)
        yy = np.arange(OH, dtype=np.float32); shade = lambda k, c, w: k * np.exp(-((yy - c) / w) ** 4)          # soft dark band so words read over the window
        t1 = f <= 60; t2 = 470 <= f <= 540; t3 = f >= 691; b = shade(.30, 335, 110) + (shade(.42, 500, 125) if (t1 or t2 or t3) else 0)
        out *= (1 - np.clip(b, 0, .6))[:, None, None]
        self.pill(out, "HER", her, f, hot); self.pill(out, "HIM", V.him(f), f)
        a, c = HOOK[self.v]; self.pair(out, a, c, f, 1, 60, first=True)
        self.pair(out, "Her plate", "was never used.", f, 472, 540)
        self.pair(out, "She was never full.", "She was a mother.", f, 691, 810, gold=True)
        fw = font("italic", 30, 400); self.text(out, self.h, "italic", 30, 400, WHITE, 70 + fw.getlength(self.h) / 2, 1228, .5)
