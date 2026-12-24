"""Words and score of film 5.  Everything sits inside x 65-1015, y 280-1240."""
import math
import numpy as np, cv2
from post_overlay import font, rounded_mask, WHITE, OH
from overlay_v12 import Words as W12, CLOSE, PH, PW, PY
import film5_watched as V

HOOK = {"A": ("How many people watch", "before one helps?"), "B": ("99 people saw him fall.", "Watch the umbrella.")}
PX = {"WATCHED": 82, "HELPED": 568}


def eye_icon(s=54):
    """a plain open eye"""
    n = s * 6; y, x = np.mgrid[0:n, 0:n].astype(np.float32); x = (x - n / 2) / (n / 2); y = (y - n / 2) / (n / 2); R = 1.16; h = math.sqrt(R * R - .92 ** 2)
    lid = np.maximum(np.hypot(x, y - h), np.hypot(x, y + h)) - R; ring = np.clip((.075 - np.abs(lid + .06)) * n / 5, 0, 1); iris = np.clip((.235 - np.hypot(x, y)) * n / 5, 0, 1); a = np.maximum(ring, iris)
    rgb = np.ones((n, n, 3), np.float32) * np.array((.80, .90, 1.0), np.float32); return cv2.resize(np.dstack([rgb * a[..., None], a]).astype(np.float32), (s, s), interpolation=cv2.INTER_AREA)


class Words(W12):
    def __init__(self, handle="@TheStickMaxTV", version="A"):
        super().__init__(handle, version); self.eye = eye_icon(); ch = lambda fn: [f for f in range(2, 811) if fn(f) != fn(f - 1)]; self.chg = {"WATCHED": ch(V.watched), "HELPED": ch(V.helped)}

    def pill(self, out, name, val, f, hot=0.0):
        x0, y0 = PX[name], PY; reg = out[y0:y0 + PH, x0:x0 + PW]; bl = cv2.GaussianBlur(cv2.copyMakeBorder(reg, 40, 40, 40, 40, cv2.BORDER_REFLECT), (0, 0), 13)[40:-40, 40:-40]
        glass = bl * .30 + np.array((.030, .028, .060), np.float32); m = self.pm[..., None] * .90; reg[:] = reg * (1 - m) + glass * m; ec = np.array((.50, .56, .66), np.float32) * (1 - hot) + np.array((1.0, .66, .30), np.float32) * hot; reg[:] = reg + (ec - reg) * (self.edge * (.42 + .4 * hot))[..., None]; cx, cy = x0 + 56, y0 + PH // 2
        if name == "WATCHED": s = self.eye; h = s.shape[0]; r = out[cy - h // 2:cy - h // 2 + h, cx - h // 2:cx - h // 2 + h]; r[:] = r * (1 - s[..., 3:]) + s[..., :3]
        else:
            col = np.array((.30, .42, .95), np.float32) * (1 - hot) + np.array((.95, .06, .07), np.float32) * hot; h = self.heart.shape[0]
            if hot > 0: g = np.zeros((190, 190), np.float32); g[72:72 + h, 72:72 + h] = self.heart; g = cv2.GaussianBlur(g, (0, 0), 17) * 1.2 * hot; r = out[cy - 95:cy + 95, cx - 95:cx + 95]; r[:] = r + g[..., None] * np.array((1.0, .22, .10), np.float32) * (1 - r)
            r = out[cy - h // 2 + 2:cy - h // 2 + 2 + h, cx - h // 2:cx - h // 2 + h]; a = self.heart[..., None] * (.75 + .25 * hot); r[:] = r * (1 - a) + col * a
        ff = font("roman", 29, 700); w = ff.getlength(name) + 1.0 * len(name); self.text(out, name, "roman", 29, 700, (1.0, .86, .58), cx + 36 + w / 2, y0 + PH / 2 + 10, track=1.0)
        last = max([c for c in self.chg[name] if c <= f], default=-99); d = f - last; amp = .42 if (name == "HELPED" or f < 211 or f > 420) else .16; sc = 1 + amp * max(0, 1 - d / 9.0) ** 2; fn = font("roman", 66, 700); wid = fn.getlength(str(val))
        self.text(out, str(val), "roman", 66, 700, (1.0, .80, .42) if hot > .5 else (1.0, .985, .95), x0 + PW - 30 - max(wid, fn.getlength("0")) / 2, y0 + PH / 2 + 23 * sc, 1.0, sc)

    def __call__(self, out, f):
        h = V.helped(f); hot = 0.0 if not h else min(1, (f - V.HELPED + 1) / 7.0); yy = np.arange(OH, dtype=np.float32); shade = lambda k, c, w: k * np.exp(-((yy - c) / w) ** 4)
        t = f <= 64 or 524 <= f <= 588 or f >= 742; b = shade(.30, 335, 110) + (shade(.42, 500, 125) if t else 0); out *= (1 - np.clip(b, 0, .6))[:, None, None]
        self.pill(out, "WATCHED", V.watched(f), f); self.pill(out, "HELPED", h, f, hot); a, c = HOOK[self.v]; self.pair(out, a, c, f, 1, 60, first=True)
        self.pair(out, "99 watched.", "Not one helped.", f, 526, 585); self.pair(out, "The one with nothing", "gave everything.", f, 742, 810, gold=True)
        fw = font("italic", 30, 400); self.text(out, self.h, "italic", 30, 400, WHITE, 70 + fw.getlength(self.h) / 2, 1228, .5)
