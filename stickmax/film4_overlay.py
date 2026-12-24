"""Words and score of film 4.  Everything sits inside x 65-1015, y 280-1240."""
import numpy as np, cv2
from post_overlay import font, text_layer, rounded_mask, WHITE, OH
from recut import blit_sub
from overlay_v12 import Words as W12, coin_icon, CLOSE, PH, PY
import film4_year as V

HOOK = {"A": ("How much gold", "for one year of your life?"), "B": ("He sold 59 years.", "Look who bought them.")}
PX, PWS = {"GOLD": 68, "YEARS": 640}, {"GOLD": 558, "YEARS": 372}
LOW, SAME, END = (384, 434), (625, 704), (712, 810)


def glass_icon(s=50):
    n = s * 8; im = np.zeros((n, n, 4), np.float32); p = lambda *q: np.array([[int(x * n), int(y * n)] for x, y in q])
    def poly(q, c):
        m = np.zeros((n, n), np.uint8); cv2.fillPoly(m, [p(*q)], 255); m = m[..., None] / 255.0; im[..., :3] = im[..., :3] * (1 - m) + np.array(c, np.float32) * m; im[..., 3:] = np.maximum(im[..., 3:], m)
    poly(((.22, .12), (.78, .12), (.53, .5), (.78, .88), (.22, .88), (.47, .5)), (.42, .40, .46)); poly(((.30, .24), (.70, .24), (.51, .5), (.49, .5)), (1, .90, .72)); poly(((.5, .66), (.72, .86), (.28, .86)), (1, .90, .72))
    poly(((.14, .05), (.86, .05), (.86, .14), (.14, .14)), (.86, .62, .30)); poly(((.14, .86), (.86, .86), (.86, .95), (.14, .95)), (.86, .62, .30)); im[..., :3] *= im[..., 3:]; return cv2.resize(im, (s, s), interpolation=cv2.INTER_AREA)


class Words(W12):
    def __init__(self, handle="@TheStickMaxTV", version="A"):
        self.h, self.v, self.c = handle, version, {}; self.ic = {"GOLD": coin_icon(), "YEARS": glass_icon()}; self.pm, self.edge = {}, {}
        for k, w in PWS.items():
            m = rounded_mask(w, PH, PH // 2).astype(np.float32); m = m if m.max() <= 1.01 else m / 255; self.pm[k] = m; self.edge[k] = np.clip(m - cv2.erode(cv2.copyMakeBorder(m, 1, 1, 1, 1, cv2.BORDER_CONSTANT), np.ones((3, 3), np.uint8), iterations=2)[1:-1, 1:-1], 0, 1)
        self.fn = {"GOLD": V.gold, "YEARS": V.years}; self.chg = {k: self._chg(f) for k, f in self.fn.items()}

    def pill(self, out, name, f):
        val = self.fn[name](f); pw = PWS[name]; x0, y0 = PX[name], PY; reg = out[y0:y0 + PH, x0:x0 + pw]; bl = cv2.GaussianBlur(cv2.copyMakeBorder(reg, 40, 40, 40, 40, cv2.BORDER_REFLECT), (0, 0), 13)[40:-40, 40:-40]
        m = self.pm[name][..., None] * .90; reg[:] = reg * (1 - m) + (bl * .30 + np.array((.030, .028, .060), np.float32)) * m; reg[:] = reg + (np.array((.62, .56, .50), np.float32) - reg) * (self.edge[name] * .42)[..., None]
        cx, cy = x0 + 50, y0 + PH // 2; s = self.ic[name]; h = s.shape[0]; r = out[cy - h // 2:cy - h // 2 + h, cx - h // 2:cx - h // 2 + h]; r[:] = r * (1 - s[..., 3:]) + s[..., :3]
        ff = font("roman", 32, 700); w = ff.getlength(name) + 3 * len(name); self.text(out, name, "roman", 32, 700, (1.0, .86, .58), cx + 34 + w / 2, y0 + PH / 2 + 12, track=3.0)
        last = max([c for c in self.chg[name] if c <= f], default=-99); d = f - last; amp = .14 if 157 <= f < 366 else (.42 if f < 640 else 0); s_ = f"{val:,}"; size = {1: 68, 2: 68, 3: 68, 5: 64, 6: 60, 7: 57}.get(len(s_), 53); lim = pw - 50 - 34 - w - 48; fn = font("roman", size, 700); wid = fn.getlength(s_)
        sc = 1 + min(amp, max(0, lim / wid - 1) + .06) * max(0, 1 - d / 9.0) ** 2; self.text(out, s_, "roman", size, 700, (1.0, .985, .95), x0 + pw - 34 - max(wid, fn.getlength("0")) / 2, y0 + PH / 2 + size * .345 * sc, 1.0, sc)

    def __call__(self, out, f):
        yy = np.arange(OH, dtype=np.float32); sh = lambda k, c, w: k * np.exp(-((yy - c) / w) ** 4); t = any(a <= f <= b + 4 for a, b in ((1, 60), LOW, SAME, END))
        out *= (1 - np.clip(sh(.30, 335, 110) + (sh(.44, 505, 125) if t else 0), 0, .62))[:, None, None]
        self.pill(out, "GOLD", f); self.pill(out, "YEARS", f)
        self.pair(out, *HOOK[self.v], f, 1, 60, first=True); self.pair(out, "A million in gold.", "One year left.", f, *LOW); self.pair(out, "The seller", "was always him.", f, *SAME); self.pair(out, "You can't buy", "it back.", f, *END, gold=True)
        fw = font("italic", 30, 400); self.text(out, self.h, "italic", 30, 400, WHITE, 70 + fw.getlength(self.h) / 2, 1228, .5)
