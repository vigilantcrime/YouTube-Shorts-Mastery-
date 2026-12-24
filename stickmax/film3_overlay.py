"""Words and score of film 3.  Everything sits inside x 65-1015, y 280-1240."""
import math
import numpy as np, cv2
from post_overlay import font, text_layer, rounded_mask, GOLD, WHITE, OW, OH
from recut import blit_sub
import film3_missed_calls as V

CLOSE = (0.984, 0.788, 0.427)                 # closing gold #FBC968
HOOK = {"A": ("How many times", "can someone call you?"), "B": ("He missed 99 calls.", "Watch the window.")}
PH, PW, PY = 104, 430, 283                     # pill height, width, top
PX = {"MISSED": 82, "ANSWERED": 568}


def handset(s=50, ang=45):
    """a plain telephone handset; lying down = missed"""
    n = s * 6; m = np.zeros((n, n), np.uint8); R = n * .46; md = math.radians(ang + 90); c = np.array([n / 2, n / 2]) - .66 * R * np.array([math.cos(md), math.sin(md)])
    cv2.ellipse(m, tuple(c.astype(int)), (int(R), int(R)), ang, 28, 152, 255, int(R * .32), cv2.LINE_AA)
    for a in (28, 152):
        t = math.radians(a + ang); e = np.array([math.cos(t), math.sin(t)]); q = c + e * R; cv2.line(m, tuple((q + e * R * .02).astype(int)), tuple((q - e * R * .34).astype(int)), 255, int(R * .42), cv2.LINE_AA)
    return cv2.resize(m, (s, s), interpolation=cv2.INTER_AREA).astype(np.float32) / 255


class Words:
    def __init__(self, handle="@TheStickMaxTV", version="A"):
        self.h, self.v, self.c = handle, version, {}
        self.pm = rounded_mask(PW, PH, PH // 2).astype(np.float32)
        self.pm = self.pm if self.pm.max() <= 1.01 else self.pm / 255; self.icon = {'MISSED': handset(56, 180), 'ANSWERED': handset(56, 45)}
        e = cv2.erode(self.pm, np.ones((3, 3), np.uint8), iterations=2); self.edge = np.clip(self.pm - e, 0, 1)
        self.chg = {"MISSED": self._chg(V.missed), "ANSWERED": [V.LAMP]}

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
        cx, cy = x0 + (62 if name == 'MISSED' else 54), y0 + PH // 2
        a = self.icon[name]; h = a.shape[0]; col = np.array((1.0, .42, .24), np.float32) if name == "MISSED" else np.array((.42, .52, .98), np.float32) * (1 - hot) + np.array((1.0, .80, .42), np.float32) * hot
        if hot > 0:
            g = np.zeros((190, 190), np.float32); g[70:70 + h, 70:70 + h] = a; g = cv2.GaussianBlur(g, (0, 0), 17) * 1.0 * hot; r = out[cy - 95:cy + 95, cx - 95:cx + 95]; r[:] = r + g[..., None] * np.array((1.0, .52, .20), np.float32) * (1 - r)
        r = out[cy - h // 2:cy - h // 2 + h, cx - h // 2:cx - h // 2 + h]; r[:] = r * (1 - a[..., None]) + col * a[..., None]
        sz = 32 if name == "MISSED" else 27; tk = 1.6 if name == "MISSED" else 1.0; ff = font("roman", sz, 700); w = ff.getlength(name) + tk * len(name); self.text(out, name, "roman", sz, 700, (1.0, .86, .58), cx + (38 if name == 'MISSED' else 34) + w / 2, y0 + PH / 2 + sz * .36, track=tk)
        last = max([c for c in self.chg[name] if c <= f], default=-99); d = f - last; amp = .42 if (name == "ANSWERED" or f < 211 or f > 380) else .16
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
        ans = V.answered(f); hot = 0.0 if not ans else min(1, (f - V.LAMP + 1) / 7.0)
        yy = np.arange(OH, dtype=np.float32); shade = lambda k, c, w: k * np.exp(-((yy - c) / w) ** 4)          # soft dark band so words read over lit windows
        t = f <= 62 or 462 <= f <= 512 or f >= 742; b = shade(.30, 335, 110) + (shade(.42, 500, 125) if t else 0); out *= (1 - np.clip(b, 0, .6))[:, None, None]
        self.pill(out, "MISSED", V.missed(f), f); self.pill(out, "ANSWERED", ans, f, hot); a, c = HOOK[self.v]; self.pair(out, a, c, f, 1, 60, first=True)
        self.pair(out, "Then the phone", "went quiet.", f, 464, 510); self.pair(out, "One day", "it stops ringing.", f, 744, 810, gold=True)
        fw = font("italic", 30, 400); self.text(out, self.h, "italic", 30, 400, WHITE, 70 + fw.getlength(self.h) / 2, 1228, .5)
