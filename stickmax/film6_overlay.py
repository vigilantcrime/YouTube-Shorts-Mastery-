"""Words and score of film 6.  Everything sits inside x 65-1015, y 280-1240."""
import numpy as np, cv2, math
import overlay_v12 as O
from post_overlay import font, WHITE, OW, OH
from recut import heart_mask
import film6_story as V

HOOK = {"A": ("Who has", "the best life?"), "B": ("They made 99 wishes.", "Watch the little window.")}


def star_icon(s=46):
    n = s * 6; p = np.array([[n / 2 + (n * .48 if k % 2 == 0 else n * .20) * math.sin(k * math.pi / 5), n * .52 - (n * .48 if k % 2 == 0 else n * .20) * math.cos(k * math.pi / 5)] for k in range(10)])
    a = np.zeros((n, n), np.uint8); cv2.fillPoly(a, [(p * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); a = cv2.GaussianBlur(a.astype(np.float32) / 255, (0, 0), 5); a = np.clip((a - .3) * 3, 0, 1); y = np.linspace(1.08, .80, n)[:, None, None]
    return cv2.resize(np.dstack([np.clip(np.array((1.0, .76, .34)) * y, 0, 1) * a[..., None], a]).astype(np.float32), (s, s), interpolation=cv2.INTER_AREA)


class Words(O.Words):
    """same pills, icons and type as video 12; the names are WISHES and ENOUGH"""
    def __init__(self, handle="@TheStickMaxTV", version="A"):
        super().__init__(handle, version); self.coin = star_icon(); self.chg = {"FAKE": [f for f in range(2, 811) if V.wishes(f) != V.wishes(f - 1)], "REAL": [V.MEET]}

    def text(self, out, s, *a, **k):
        super().text(out, {"FAKE": "WISHES", "REAL": "ENOUGH"}.get(s, s), *a, **k)

    def pill(self, out, name, val, f, hot=0.0):
        """as in video 12, with room for the longer names"""
        x0, y0 = O.PX[name], O.PY; PH, PW = O.PH, O.PW; reg = out[y0:y0 + PH, x0:x0 + PW]
        bl = cv2.GaussianBlur(cv2.copyMakeBorder(reg, 40, 40, 40, 40, cv2.BORDER_REFLECT), (0, 0), 13)[40:-40, 40:-40]; glass = bl * .30 + np.array((.030, .028, .060), np.float32); m = self.pm[..., None] * .90; reg[:] = reg * (1 - m) + glass * m
        ec = np.array((.62, .56, .50), np.float32) * (1 - hot) + np.array((1.0, .66, .30), np.float32) * hot; reg[:] = reg + (ec - reg) * (self.edge * (.42 + .4 * hot))[..., None]; cx, cy = x0 + 54, y0 + PH // 2
        if name == "FAKE": s = self.coin; h = s.shape[0]; r = out[cy - h // 2:cy - h // 2 + h, cx - h // 2:cx - h // 2 + h]; r[:] = r * (1 - s[..., 3:]) + s[..., :3]
        else:
            col = np.array((.30, .42, .95), np.float32) * (1 - hot) + np.array((.95, .06, .07), np.float32) * hot; h = self.heart.shape[0]
            if hot > 0: g = np.zeros((190, 190), np.float32); g[72:72 + h, 72:72 + h] = self.heart; g = cv2.GaussianBlur(g, (0, 0), 17) * 1.2 * hot; r = out[cy - 95:cy + 95, cx - 95:cx + 95]; r[:] = r + g[..., None] * np.array((1.0, .22, .10), np.float32) * (1 - r)
            r = out[cy - h // 2 + 2:cy - h // 2 + 2 + h, cx - h // 2:cx - h // 2 + h]; a = self.heart[..., None] * (.75 + .25 * hot); r[:] = r * (1 - a) + col * a
        lab = {"FAKE": "WISHES", "REAL": "ENOUGH"}[name]; ff = font("roman", 34, 700); w = ff.getlength(lab) + 2 * len(lab); self.text(out, lab, "roman", 34, 700, (1.0, .86, .58), cx + 36 + w / 2, y0 + PH / 2 + 12, track=2.0)
        last = max([c for c in self.chg[name] if c <= f], default=-99); d = f - last; amp = .42 if (name == "REAL" or f < 256 or f > 435) else .16; sc = 1 + amp * max(0, 1 - d / 9.0) ** 2; fn = font("roman", 74, 700); wid = fn.getlength(str(val)); rgb = (1.0, .80, .42) if hot > .5 else (1.0, .985, .95)
        self.text(out, str(val), "roman", 74, 700, rgb, x0 + PW - 34 - max(wid, fn.getlength("0")) / 2, y0 + PH / 2 + 26 * sc, 1.0, sc)

    def __call__(self, out, f):
        en = int(f >= V.MEET); hot = 0.0 if not en else min(1, (f - V.MEET + 1) / 7.0); yy = np.arange(OH, dtype=np.float32); shade = lambda k, c, w: k * np.exp(-((yy - c) / w) ** 4)
        t = f <= 79 or 551 <= f <= 603 or f >= 706; b = shade(.30, 335, 110) + (shade(.42, 500, 125) if t else 0); out *= (1 - np.clip(b, 0, .6))[:, None, None]
        self.pill(out, "FAKE", V.wishes(f), f); self.pill(out, "REAL", en, f, hot); a, c = HOOK[self.v]; self.pair(out, a, c, f, 1, 75, first=True)
        self.pair(out, "Everyone was looking", "at the room they left.", f, 553, 600); self.pair(out, "Someone is wishing", "for your life.", f, 706, 810, gold=True)
        fw = font("italic", 30, 400); self.text(out, self.h, "italic", 30, 400, WHITE, 70 + fw.getlength(self.h) / 2, 1228, .5)
