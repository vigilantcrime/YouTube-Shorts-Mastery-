"""Words and score of film 7.  Everything sits inside x 65-1015, y 280-1240."""
import numpy as np, cv2
from post_overlay import font, rounded_mask, WHITE, OH
from recut import heart_mask
from overlay_v12 import Words as W12, PH, PY
import film7_fine as V

HOOK = {"A": ("How many \u201cI\u2019m fine\u201ds", "until someone asks again?"), "B": ("99 people asked.", "Count who asks again.")}
PX, PWS = {"FINE": 66, "ASKED AGAIN": 454}, {"FINE": 372, "ASKED AGAIN": 560}
LOW, SAME, EVERY, END = (404, 450), (576, 636), (641, 676), (714, 810)


def thumb_icon(s=54):
    n = s * 8; m = np.zeros((n, n), np.uint8); r = lambda x0, y0, x1, y1, q: (cv2.rectangle(m, (int((x0 + q) * n), int(y0 * n)), (int((x1 - q) * n), int(y1 * n)), 255, -1), cv2.rectangle(m, (int(x0 * n), int((y0 + q) * n)), (int(x1 * n), int((y1 - q) * n)), 255, -1), [cv2.circle(m, (int(x * n), int(y * n)), int(q * n), 255, -1) for x in (x0 + q, x1 - q) for y in (y0 + q, y1 - q)])
    r(.08, .46, .24, .92, .04); cv2.line(m, (int(.50 * n), int(.46 * n)), (int(.58 * n), int(.17 * n)), 255, int(.155 * n), cv2.LINE_AA); cv2.fillPoly(m, [(np.array([(.30, .48), (.46, .40), (.62, .42), (.62, .90), (.30, .88)]) * n).astype(np.int32)], 255)
    for k in range(4): r(.42, .405 + .13 * k, .92 - .025 * k * (k > 1), .515 + .13 * k, .054)
    a = cv2.resize(m.astype(np.float32) / 255, (s, s), interpolation=cv2.INTER_AREA); g = np.linspace(1.0, .78, s)[:, None, None]; return np.dstack([np.array((1.0, .80, .50), np.float32) * g * a[..., None], a]).astype(np.float32)


class Words(W12):
    def __init__(self, handle="@TheStickMaxTV", version="A"):
        self.h, self.v, self.c = handle, version, {}; self.ic, self.heart = thumb_icon(), heart_mask(46); self.pm, self.edge = {}, {}
        for k, w in PWS.items():
            m = rounded_mask(w, PH, PH // 2).astype(np.float32); m = m if m.max() <= 1.01 else m / 255; self.pm[k] = m; self.edge[k] = np.clip(m - cv2.erode(cv2.copyMakeBorder(m, 1, 1, 1, 1, cv2.BORDER_CONSTANT), np.ones((3, 3), np.uint8), iterations=2)[1:-1, 1:-1], 0, 1)
        self.fn = {"FINE": V.fine, "ASKED AGAIN": V.asked}; self.chg = {k: self._chg(f) for k, f in self.fn.items()}

    def pill(self, out, name, f, hot=0.0):
        val = str(self.fn[name](f)); pw = PWS[name]; x0, y0 = PX[name], PY; reg = out[y0:y0 + PH, x0:x0 + pw]; bl = cv2.GaussianBlur(cv2.copyMakeBorder(reg, 40, 40, 40, 40, cv2.BORDER_REFLECT), (0, 0), 13)[40:-40, 40:-40]
        m = self.pm[name][..., None] * .90; reg[:] = reg * (1 - m) + (bl * .22 + np.array((.030, .028, .060), np.float32)) * m; ec = np.array((.62, .56, .50), np.float32) * (1 - hot) + np.array((1.0, .66, .30), np.float32) * hot; reg[:] = reg + (ec - reg) * (self.edge[name] * (.42 + .4 * hot))[..., None]
        cx, cy = x0 + 58, y0 + PH // 2
        if name == "FINE":
            s = self.ic; h = s.shape[0]; r = out[cy - h // 2:cy - h // 2 + h, cx - h // 2:cx - h // 2 + h]; r[:] = r * (1 - s[..., 3:]) + s[..., :3]
        else:
            col = np.array((.30, .42, .95), np.float32) * (1 - hot) + np.array((.95, .06, .07), np.float32) * hot; h = self.heart.shape[0]
            if hot > 0:
                g = np.zeros((190, 190), np.float32); g[72:72 + h, 72:72 + h] = self.heart; g = cv2.GaussianBlur(g, (0, 0), 17) * 1.2 * hot; r = out[cy - 95:cy + 95, cx - 95:cx + 95]; r[:] = r + g[..., None] * np.array((1.0, .22, .10), np.float32) * (1 - r)
            r = out[cy - h // 2 + 2:cy - h // 2 + 2 + h, cx - h // 2:cx - h // 2 + h]; a = self.heart[..., None] * (.75 + .25 * hot); r[:] = r * (1 - a) + col * a
        ff = font("roman", 36, 700); w = ff.getlength(name) + 3 * len(name); self.text(out, name, "roman", 36, 700, (1.0, .86, .58), cx + 42 + w / 2, y0 + PH / 2 + 13, track=3.0)
        last = max([c for c in self.chg[name] if c <= f], default=-99); d = f - last; amp = .14 if 169 <= f < 372 else .40; sc = 1 + amp * max(0, 1 - d / 9.0) ** 2; fn = font("roman", 74, 700); wid = fn.getlength(val); rgb = (1.0, .80, .42) if hot > .5 else (1.0, .985, .95)
        self.text(out, val, "roman", 74, 700, rgb, x0 + pw - 36 - max(wid, fn.getlength("0")) / 2, y0 + PH / 2 + 26 * sc, 1.0, sc)

    def __call__(self, out, f):
        hot = min(1, (f - V.TICK + 1) / 7.0) if f >= V.TICK else 0.0; yy = np.arange(OH, dtype=np.float32); sh = lambda k, c, w: k * np.exp(-((yy - c) / w) ** 2); t = max([np.clip(min((f - a + 6) / 6, (b + 6 - f) / 6), 0, 1) if b < 810 else np.clip((f - a + 6) / 6, 0, 1) for a, b in ((-9, 58), LOW, (SAME[0], EVERY[1]), END)])
        out *= (1 - np.clip(sh(.16, 335, 150) + sh(.30, 480, 230) * t, 0, .42))[:, None, None]          # soft dark band, so words read over the sky
        self.pill(out, "FINE", f); self.pill(out, "ASKED AGAIN", f, hot)
        self.pair(out, *HOOK[self.v], f, 1, 58, first=True); self.pair(out, "Everyone asked once.", "Nobody asked again.", f, *LOW); self.pair(out, "One person", "asked again.", f, *SAME); self.pair(out, "They had stopped", "every single time.", f, *EVERY); self.pair(out, "Be the one", "who asks again.", f, *END, gold=True)
        fw = font("italic", 30, 400); self.text(out, self.h, "italic", 30, 400, WHITE, 70 + fw.getlength(self.h) / 2, 1228, .5)
