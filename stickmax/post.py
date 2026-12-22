"""StickMax finishing pass: linear EXR frames -> graded, rained-on, captioned
1080x1920 Short with the mastered mix.

usage:
  python post.py <episode_dir> [--frames a,b] [--preview DIR] [--no-mux]
                 [--stills] [--jobs 2] [--out NAME.mp4]
  distributed:  python post.py <dir> --frames a,b --segment segA.mkv     (any machine;
                frame-deterministic: rain/grain/flash/shake are seeded by frame/time)
                python post.py <dir> --concat segA.mkv segB.mkv ... [--mux mix.wav]
  native 1080x1920 input is graded at full size with no resampling; smaller
  input (720x1280 renders, 360x640 tests) is graded at 720x1280, then upscaled.

inputs  <dir>/lin/NNNN.exr   linear composites from render_ep.py (720x1280)
        <dir>/shots.json     fps, dur, nf, sun, shots[t0,t1,push], music
        <dir>/post.json      look + graphics (schema below)
        <dir>/mix.wav        mastered soundtrack (audio/mix.py)
--preview DIR  uses JPG/PNG frames from DIR (sRGB, e.g. Workbench previews,
        any step; the nearest earlier frame is held) so an episode can be
        checked before Cycles has finished.
outputs <dir>/final.mp4 (or final_fA-B.mp4 for a partial range),
        <dir>/final_sheet.jpg (one frame per second), --stills: <dir>/post_stills/

post.json (every key optional):
  exposure  float, scene-linear multiplier before the tonemap (default 0.46)
  lift      float, night shadow lift gamma (default 0.74; 1 = off)
  bloom     float, bloom strength (default 0.25)
  lightning [t, ...]               2-5 frame cool flash with flicker
  rain      [[t, amount], ...]     default: 1 until shots.sun[0], fades to 0 by sun[1]
  splash    float, ripple strength (default 1; 0 = off; a shot in shots.json can
                                   carry its own "splash", e.g. 0 for close-ups)
  night     [[t, w], ...]          grade: 1 midnight blue, 0 golden morning
                                   (default follows shots.sun)
  shake     [t, ...]               3-frame micro shake (drops / impacts)
  captions  [{t0, t1, text, style: regular|bold|bolditalic|italic|gold,
              line: 0|1|2, pos: top|center|lower}]
  cards     [{t0, t1, text, sub?}]           full-screen time card ("DAY 47")
  counter   [{t0, t1, label, value}]         glass box top-left; the value pops
                                             when it changes between back-to-back
                                             entries with the same label
  bubbles   [{t0, t1, text, x, y, side?}]    speech bubble; (x, y) normalised
                                             screen point the tail touches (the
                                             speaker's head), bubble sits above
  twist     {words: [...], times: [...], t1, style: gold|white, size?}
            (legacy: "beats": "stutter+drop" takes times from shots.json music)
  title     written to the mp4 metadata
  watermark small low-opacity handle, top right
"""
import sys, os, json, math, argparse, subprocess, time, glob
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import post_overlay as PO
from frame_ranges import shot_frames

OW, OH = 1080, 1920
WW, WH = 720, 1280            # design space: rain, bloom and blur radii are defined at this size
cv2.setNumThreads(1)


# ====================================================================== colour
def aces(x):
    return np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0)


def aces_inv(y):
    y = np.clip(y, 0.0, 0.96)
    a = 2.43 * y - 2.51
    b = 0.59 * y - 0.03
    c = 0.14 * y
    disc = np.sqrt(np.maximum(b * b - 4 * a * c, 0))
    return np.maximum((-b - disc) / (2 * a), 0.0)


def srgb_oetf(x):
    x = np.maximum(x, 0.0)
    return np.where(x <= 0.0031308, 12.92 * x, 1.055 * np.power(x, 1 / 2.4) - 0.055)


def srgb_eotf(v):
    v = np.clip(v, 0.0, 1.0)
    return np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)


def smooth(e0, e1, x):
    u = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return u * u * (3 - 2 * u)


def tonemap_hp(x):
    """Hue-preserving ACES: tonemap the max channel and scale RGB by the ratio
    so saturated reds/pinks never clip toward pink-white; only the very top
    highlights drift toward the per-channel curve so hot cores still go white."""
    m = np.maximum(cmax(x), 1e-6)
    tm = aces(m)
    y_hp = x * (tm / m)[..., None]
    y_pc = aces(x)
    w = (smooth(0.86, 1.0, tm) * 0.55)[..., None]
    return y_hp * (1 - w) + y_pc * w


def shadow_lift(x, gamma, pivot=0.6, kmax=5.0):
    """Hue-preserving fill light: raises scene values under `pivot` (wet brick,
    street, blue figure) so night stays colourful on a phone; highlights untouched."""
    m = np.maximum(cmax(x), 1e-6)
    k = np.where(m < pivot, np.minimum((m / pivot) ** (gamma - 1), kmax), 1.0)
    return x * k[..., None].astype(np.float32)


BT709 = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]


def to709(fmt):
    """RGB pipe -> BT.709 YUV (ffmpeg would otherwise use the BT.601 matrix)."""
    return ["-vf", f"scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format={fmt}"] + BT709


def final_x264(a, dur):
    """Delivery encode: high quality, peak rate chosen so the file stays under
    ~60 MB whatever the episode length."""
    rate = a.maxrate or f"{int(1000 * min(16.0, (57 * 8 - 28) / max(dur, 1.0) - 0.32))}k"
    return ["-c:v", "libx264", "-profile:v", "high", "-preset", a.preset, "-tune", "film", "-crf", str(a.crf),
            "-maxrate", rate, "-bufsize", "28M", "-threads", str(a.threads), "-movflags", "+faststart"]


def cmax(x):
    return np.maximum(np.maximum(x[..., 0], x[..., 1]), x[..., 2])


def cmin(x):
    return np.minimum(np.minimum(x[..., 0], x[..., 1]), x[..., 2])


def luma(x):
    return x[..., 0] * 0.2126 + x[..., 1] * 0.7152 + x[..., 2] * 0.0722


def bloom(x, thr=0.85, knee=0.6):
    """Multi-scale bloom of exposed scene-linear x.  Always computed on a 360x640
    buffer, so the look is identical at 720 and 1080 working width.  Returns
    (bloom, halation) images at the size of x."""
    H, W = x.shape[:2]
    m = cmax(x)
    k = smooth(thr - knee, thr + knee, m) * np.maximum(m - thr * 0.5, 0) / np.maximum(m, 1e-6)
    b = x * k[..., None]
    b = cv2.resize(b, (WW // 2, WH // 2), interpolation=cv2.INTER_AREA)
    levels, cur = [], b
    for i in range(5):
        cur = cv2.GaussianBlur(cur, (0, 0), 1.6 if i == 0 else 2.2)
        levels.append(cur)
        if i < 4:
            cur = cv2.pyrDown(cur)
    wts = (0.20, 0.24, 0.22, 0.19, 0.15)
    acc = np.zeros((H, W, 3), np.float32)
    for w, l in zip(wts, levels):
        acc += w * cv2.resize(l, (W, H), interpolation=cv2.INTER_LINEAR)
    hal = cv2.resize(levels[1], (W, H), interpolation=cv2.INTER_LINEAR)
    return acc, hal


def work_size(im):
    """Working resolution follows the input: >= 1080 wide is graded natively at
    1080x1920 (no resampling), anything smaller at 720x1280."""
    H, W = im.shape[:2]
    w, h = (OW, OH) if W >= OW else (WW, WH)
    if (W, H) == (w, h):
        return im
    im = cv2.resize(im, (w, h), interpolation=cv2.INTER_AREA if W > w else cv2.INTER_CUBIC)
    return np.maximum(im, 0)          # cubic undershoot


# ====================================================================== rain
class Rain:
    LAYERS = (  # count, length px, thickness, alpha, speed px/s, blur sigma, slant
        (900, (12, 26), 1, 0.13, (1500, 2100), 0.0, 0.10),
        (220, (34, 66), 1, 0.24, (2400, 3000), 0.6, 0.13),
        (55, (70, 120), 2, 0.22, (3200, 3800), 1.6, 0.15),
        (14, (150, 260), 4, 0.16, (4200, 5000), 4.5, 0.17),
    )

    def __init__(self, seed=11):
        rng = np.random.default_rng(seed)
        self.L = []
        for n, (l0, l1), th, al, (v0, v1), bl, sl in self.LAYERS:
            self.L.append(dict(
                x=rng.uniform(-0.25 * WW, 1.1 * WW, n), y=rng.uniform(0, WH + 300, n),
                ln=rng.uniform(l0, l1, n), v=rng.uniform(v0, v1, n), a=al * rng.uniform(0.55, 1.0, n),
                th=th, bl=bl, sl=sl, n=n))

    def frame(self, t, fi, amount):
        out = np.zeros((WH, WW), np.float32)
        if amount <= 0.01:
            return out
        for L in self.L:
            n = int(L["n"] * min(1.0, amount * 1.15))
            if n == 0:
                continue
            canvas = np.zeros((WH, WW), np.uint8)
            per = WH + 300
            y = (L["y"][:n] + L["v"][:n] * t) % per - 150
            x = L["x"][:n] + L["sl"] * y
            ln, al = L["ln"][:n], L["a"][:n]
            for xi, yi, li, ai in zip(x, y, ln, al):
                p1 = (int(xi * 16), int(yi * 16))
                p0 = (int((xi - L["sl"] * li) * 16), int((yi - li) * 16))
                cv2.line(canvas, p0, p1, int(255 * ai), L["th"], cv2.LINE_AA, 4)
            layer = canvas.astype(np.float32) / 255
            if L["bl"] > 0:
                layer = cv2.GaussianBlur(layer, (0, 0), L["bl"]) * (1 + L["bl"] * 0.25)
            out += layer
        # small ripple rings on the wet ground (bottom third)
        rng = np.random.default_rng(1000 + fi)
        ns = int(70 * amount)
        canvas = np.zeros((WH, WW), np.uint8)
        xs = rng.uniform(0, WW, ns)
        ys = rng.uniform(0.70 * WH, 0.995 * WH, ns)
        szs = rng.uniform(2.0, 6.0, ns) * (0.6 + 0.8 * (ys / WH - 0.7) / 0.3)
        for xi, yi, s in zip(xs, ys, szs):
            a = int(rng.uniform(70, 150))
            c = (int(xi * 16), int(yi * 16))
            cv2.ellipse(canvas, c, (int(s * 16), int(s * 0.32 * 16)), 0, 0, 360, a, 1, cv2.LINE_AA, 4)
        self.splash = cv2.GaussianBlur(canvas, (0, 0), 0.7).astype(np.float32) / 255 * 0.6 * min(1.0, amount ** 0.6)
        return out * min(1.0, amount ** 0.6)


# ====================================================================== episode
class Episode:
    def __init__(self, d, preview=None):
        self.d = d
        self.meta = json.load(open(os.path.join(d, "shots.json")))
        pp = os.path.join(d, "post.json")
        self.post = json.load(open(pp)) if os.path.exists(pp) else {}
        self.fps = float(self.meta["fps"])
        self.dur = float(self.meta["dur"])
        self.nf = int(self.meta.get("nf", round(self.dur * self.fps)))
        self.ex = float(self.post.get("exposure", 0.46))
        self.lift = float(self.post.get("lift", 0.74))
        self.bloom_k = float(self.post.get("bloom", 0.25))
        self.preview = preview
        if preview:
            fs = sorted(glob.glob(os.path.join(preview, "*.jpg")) + glob.glob(os.path.join(preview, "*.png")))
            self.avail = {int(os.path.splitext(os.path.basename(p))[0][-4:]): p for p in fs
                          if os.path.splitext(os.path.basename(p))[0][-4:].isdigit()}
        else:
            fs = glob.glob(os.path.join(d, "lin", "*.exr"))
            self.avail = {int(os.path.splitext(os.path.basename(p))[0]): p for p in fs
                          if os.path.splitext(os.path.basename(p))[0].isdigit()}
        self.keys = np.array(sorted(self.avail))
        self.rain = Rain()
        self.ov = PO.Overlays(self.post, self.meta, self.fps, self.dur)
        self.shots = self.meta["shots"]
        sun = self.meta.get("sun", [self.dur + 1, self.dur + 2])
        self.sun = (float(sun[0]), float(sun[1]))
        self.lightning = [float(v) for v in self.post.get("lightning", [])]
        self.shake = [float(v) for v in self.post.get("shake", [])]
        rk = self.post.get("rain")
        self.rain_keys = np.array(rk, float) if rk else None
        # vignette (output res, elliptical)
        Y, X = np.mgrid[0:OH, 0:OW].astype(np.float32)
        r = np.sqrt(((X - OW / 2) / (OW / 2)) ** 2 * 0.85 + ((Y - OH / 2) / (OH / 2)) ** 2 * 0.7)
        self.vig = (1 - 0.30 * smooth(0.45, 1.25, r))[..., None].astype(np.float32)

    # ---------------------------------------------------------------- source
    def source_frame(self, f):
        if not len(self.keys):
            raise SystemExit("no source frames")
        i = np.searchsorted(self.keys, f, side="right") - 1
        k = int(self.keys[max(i, 0)])
        p = self.avail[k]
        if self.preview:
            im = cv2.imread(p, cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32) / 255
            im = work_size(im)
            return aces_inv(srgb_eotf(im)) / self.ex, k
        import OpenEXR
        with OpenEXR.File(p) as fh:
            ch = None
            for part in fh.parts:
                for name, c in part.channels.items():
                    if name in ("RGB", "RGBA") or name.endswith("Combined"):
                        ch = np.asarray(c.pixels, np.float32); break
                if ch is not None:
                    break
            if ch is None:
                ch = np.stack([np.asarray(fh.parts[0].channels[c].pixels, np.float32) for c in "RGB"], -1)
        im = np.nan_to_num(ch[..., :3], nan=0.0, posinf=60.0)
        im = np.clip(im, 0, 400)
        return work_size(im), k

    # ---------------------------------------------------------------- timing
    def shot_at(self, t):
        f = round(t * self.fps)                    # same frame as the renderer's camera switch
        for s in self.shots:
            if round(s["t0"] * self.fps) <= f < round(s["t1"] * self.fps):
                return s
        return self.shots[-1]

    def rain_amount(self, t):
        if self.rain_keys is not None:
            return float(np.interp(t, self.rain_keys[:, 0], self.rain_keys[:, 1]))
        return float(1 - smooth(self.sun[0], self.sun[1], t))

    def night(self, t):
        """1 = storm night grade, 0 = sunrise grade (post.json "night": [[t, w], ...] overrides)."""
        nk = self.post.get("night")
        if nk:
            nk = np.array(nk, float)
            return float(np.interp(t, nk[:, 0], nk[:, 1]))
        return float(1 - smooth(self.sun[0], self.sun[1], t))

    def flash(self, t):
        env = (1.0, 0.45, 0.85, 0.30, 0.12, 0.05)
        e = 0.0
        for tl in self.lightning:
            k = int(round((t - tl) * self.fps))
            if 0 <= k < len(env):
                e = max(e, env[k])
        return e

    # ---------------------------------------------------------------- render
    def frame(self, f):
        t = (f - 1) / self.fps
        x, src_k = self.source_frame(f)
        x = x * self.ex
        nw = self.night(t)
        if not self.preview:
            x = shadow_lift(x, self.lift * nw + 0.88 * (1 - nw))
        H, W = x.shape[:2]
        # lightning (scene light, sky-weighted)
        e = self.flash(t)
        if e > 0:
            yy = np.linspace(0, 1, H, dtype=np.float32)[:, None, None]
            sky = 0.55 + 0.45 * (1 - yy) ** 1.5
            x = x * (1 + 1.6 * e * sky) + e * sky * 0.05 * np.array((0.22, 0.42, 1.0), np.float32)   # electric blue, no grey haze
        # bloom + halation
        bl, hal = bloom(x)
        x = x + bl * self.bloom_k * np.array((1.0, 0.93, 0.84), np.float32)
        hm = np.clip(cmax(hal) - 0.25, 0, None)[..., None]
        x = x + hm * 0.10 * np.array((1.0, 0.32, 0.10), np.float32)
        y = tonemap_hp(x)
        # rain, lit by the frame's own light (neon pink rain near neon, amber near lamps)
        amt = self.rain_amount(t)
        if amt > 0.01:
            splash_k = float(self.shot_at(t).get("splash", self.post.get("splash", 1.0)))
            r, spl = self.rain.frame(t, f, amt), self.rain.splash
            if W != WW:
                r = cv2.resize(r, (W, H), interpolation=cv2.INTER_LINEAR)
                spl = cv2.resize(spl, (W, H), interpolation=cv2.INTER_LINEAR)
            small = cv2.resize(y, (24, 42), interpolation=cv2.INTER_AREA)
            small = cv2.GaussianBlur(small, (0, 0), 1.6)
            light = cv2.resize(small, (W, H), interpolation=cv2.INTER_LINEAR)
            rc = r[..., None] * (0.04 + 2.2 * light) + spl[..., None] * (2.0 * splash_k * light)
            y = y + rc * (1 - y)
        g = srgb_oetf(np.clip(y, 0, 1)).astype(np.float32)
        g = self.grade(g, self.night(t))
        # push-in + shake -> 1080x1920 (Lanczos)
        s = self.shot_at(t)
        u = min(max((t - s["t0"]) / max(s["t1"] - s["t0"], 1e-3), 0.0), 1.0)
        u = u * u * (3 - 2 * u)
        z = 1 + (float(s.get("push", 1.0)) - 1) * u
        sc = OW / W * z
        dx = dy = rot = 0.0
        for ts in self.shake:
            k = int(round((t - ts) * self.fps))
            if 0 <= k < 3:
                rr = np.random.default_rng(int(ts * 1000) + k)
                amp = (1.0, 0.6, 0.3)[k]
                dx, dy = rr.uniform(-11, 11) * amp, rr.uniform(-9, 9) * amp
                rot = rr.uniform(-0.35, 0.35) * amp
        M = cv2.getRotationMatrix2D((W / 2, H / 2), rot, sc)
        M[0, 2] += OW / 2 - W / 2 + dx
        M[1, 2] += OH / 2 - H / 2 + dy
        out = cv2.warpAffine(g, M, (OW, OH), flags=cv2.INTER_LANCZOS4, borderMode=cv2.BORDER_REFLECT)
        out = np.clip(out, 0, 1) * self.vig
        out = self.lens(out, f)
        self.ov.draw(out, t)
        return (np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8)

    def grade(self, g, night=1.0):
        """Display-referred grade (sRGB-encoded floats).  night: 1 storm, 0 sunrise."""
        day = 1.0 - night
        # gentle filmic S around the mids (end points fixed, shadows not crushed)
        g = g + 0.11 * (g - 0.5) * 4 * g * (1 - g)
        L = luma(g)
        ws = ((1 - L) ** 2.0)[..., None]
        wh = smooth(0.45, 1.0, L)[..., None]
        wm = (4 * L * (1 - L))[..., None]
        # night: shadows and lower mids pulled toward a rich midnight blue/teal
        # (true black lifts to navy, never grey); warm highlights stay warm
        cool = np.array((1 - 0.16 * night, 1 + 0.02 * night, 1 + 0.22 * night), np.float32)
        g = g * (1 + ws * (cool - 1))
        g = g + ws * np.array((-0.004, 0.018, 0.066), np.float32) * (0.35 + 0.65 * night)
        g = g + ws * np.array((0.012, 0.006, 0.0), np.float32) * day
        g = g + wh * np.array((0.030, 0.010, -0.030), np.float32)
        # a lit ivory body must never read as grey under the moonlight: near-neutral
        # upper mids get their candle warmth back (blue lifeless figures, neon and
        # crimson are more saturated and stay untouched)
        if night > 0:
            mx = cmax(g)
            sat = (mx - cmin(g)) / np.maximum(mx, 1e-4)
            wi = smooth(0.22, 0.48, L) * (1 - smooth(0.16, 0.34, sat)) * night
            wi = cv2.GaussianBlur(wi.astype(np.float32), (0, 0), g.shape[1] / 360.0)
            g = g + wi[..., None] * np.array((0.070, 0.008, -0.034), np.float32)
        # sunrise: golden mids, peach highlights
        if day > 0:
            g = g + day * (wm * np.array((0.035, 0.012, -0.035), np.float32) + wh * np.array((0.02, 0.0, -0.02), np.float32))
        # saturation + vibrance, protecting warm ivory skin hues
        L = luma(g)[..., None]
        mx, mn = cmax(g), cmin(g)
        sat = (mx - mn) / np.maximum(mx, 1e-4)
        r_, gg, b_ = g[..., 0], g[..., 1], g[..., 2]
        warm = ((r_ >= gg) & (gg >= b_)).astype(np.float32) * smooth(0.0, 0.08, r_ - b_) * (1 - smooth(0.25, 0.45, sat))
        k = 1.10 + 0.22 * (1 - sat) * (1 - 0.75 * warm)
        g = L + (g - L) * k[..., None]
        return np.clip(g, 0, 1)

    def lens(self, out, f):
        # slight lateral chromatic aberration toward the edges
        c = (OW / 2, OH / 2)
        for ch, s in ((0, 1.0016), (2, 0.9984)):
            M = np.float32([[s, 0, (1 - s) * c[0]], [0, s, (1 - s) * c[1]]])
            out[..., ch] = cv2.warpAffine(np.ascontiguousarray(out[..., ch]), M, (OW, OH), flags=cv2.INTER_LINEAR,
                                          borderMode=cv2.BORDER_REFLECT)
        # fine animated film grain (soft, luminance weighted)
        rng = np.random.default_rng(f * 7919)
        n = rng.standard_normal((OH // 3, OW // 3)).astype(np.float32)
        n = cv2.resize(n, (OW, OH), interpolation=cv2.INTER_LINEAR)
        L = luma(out)
        out += (n * self.post.get("grain", 0.017) * (0.35 + 2.6 * L * (1 - L)))[..., None]
        return out


# ====================================================================== driver
_EP = None


def _init(d, preview):
    global _EP
    cv2.setNumThreads(1)
    _EP = Episode(d, preview)


def _work(f):
    return f, _EP.frame(f)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("dir")
    ap.add_argument("--frames")
    ap.add_argument("--shots", help="Comma-separated contiguous shot names")
    ap.add_argument("--preview")
    ap.add_argument("--no-mux", action="store_true")
    ap.add_argument("--no-video", action="store_true")
    ap.add_argument("--stills", action="store_true")
    ap.add_argument("--jobs", type=int, default=2)
    ap.add_argument("--out")
    ap.add_argument("--crf", type=int, default=18)
    ap.add_argument("--maxrate", help="video peak rate, e.g. 14M (default: fits ~60 MB)")
    ap.add_argument("--threads", type=int, default=2, help="x264 threads")
    ap.add_argument("--preset", default="slow")
    ap.add_argument("--segment", help="exact path of a video-only segment (.mkv: near-lossless 10-bit; .mp4: delivery encode)")
    ap.add_argument("--concat", nargs="+", help="stitch segments (in order) into the final mp4")
    ap.add_argument("--mux", help="audio for --concat (default <dir>/mix.wav)")
    a = ap.parse_args()
    d = os.path.abspath(a.dir)
    if a.concat:
        return concat(d, a)
    ep = Episode(d, a.preview)
    if a.frames and a.shots:
        ap.error("--frames and --shots are mutually exclusive")
    if a.segment and (a.out or a.no_video):
        ap.error("--segment cannot be combined with --out or --no-video")
    try:
        frames = shot_frames(ep.meta, a.shots or "")
        if a.frames:
            f0, f1 = map(int, a.frames.split(","))
            if not (1 <= f0 <= f1 <= ep.nf):
                raise ValueError("Frame range is outside the episode")
            frames = list(range(f0, f1 + 1))
        f0, f1 = frames[0], frames[-1]
    except (ValueError, KeyError) as exc:
        ap.error(str(exc))
    if not ep.avail:
        ap.error("No source frames found")
    if not a.preview:
        missing = [f for f in frames if f not in ep.avail]
        if missing:
            ap.error(f"Missing {len(missing)} source frames (first: {missing[0]}); render these before finishing")
    full = (f0 == 1 and f1 == ep.nf)
    stills = a.stills or len(frames) <= 12
    sdir = os.path.join(d, "post_stills")
    if stills:
        os.makedirs(sdir, exist_ok=True)
    outp = os.path.abspath(a.segment) if a.segment else os.path.join(d, a.out or ("final.mp4" if full else f"final_f{f0}-{f1}.mp4"))
    os.makedirs(os.path.dirname(outp), exist_ok=True)
    ff = None
    if a.segment and not outp.lower().endswith(".mp4"):
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", f"{OW}x{OH}", "-r", str(ep.fps), "-i", "-",
               *to709("yuv420p10le"), "-c:v", "libx264", "-preset", "fast", "-crf", "12",
               "-threads", str(a.threads), outp]
        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    elif not a.no_video:
        cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
               "-s", f"{OW}x{OH}", "-r", str(ep.fps), "-i", "-"]
        mix = os.path.join(d, "mix.wav")
        if not a.no_mux and not a.segment and not os.path.exists(mix):
            ap.error("mix.wav missing; build the soundtrack or pass --no-mux explicitly")
        mux = not a.no_mux and not a.segment
        if mux:
            cmd += ["-ss", f"{(f0 - 1) / ep.fps:.4f}", "-t", f"{len(frames) / ep.fps:.4f}", "-i", mix,
                    "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "320k"]
        cmd += to709("yuv420p") + final_x264(a, len(frames) / ep.fps)
        if ep.post.get("title"):
            cmd += ["-metadata", f"title={ep.post['title']}"]
        cmd += [outp]
        ff = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    sheet = {}
    want = {int(round((k + 0.5) * ep.fps)) + 1 for k in range(int(math.ceil(ep.dur)))}
    t0 = time.time()
    if a.jobs > 1:
        import multiprocessing as mp
        pool = mp.get_context("fork").Pool(a.jobs, initializer=_init, initargs=(d, a.preview))
        it = pool.imap(_work, frames, chunksize=1)
    else:
        _init(d, a.preview)
        it = map(_work, frames)
    for n, (f, im) in enumerate(it):
        if ff is not None:
            ff.stdin.write(im.tobytes())
        if stills:
            cv2.imwrite(os.path.join(sdir, f"{f:04d}.jpg"), im[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 92])
        if f in want or len(frames) <= 40:
            sheet[f] = cv2.resize(im, (180, 320), interpolation=cv2.INTER_AREA)
        if n % 60 == 0:
            el = time.time() - t0
            print(f"  f{f}  {n + 1}/{len(frames)}  {el:.0f}s  ({el / (n + 1):.2f}s/frame)", flush=True)
    if a.jobs > 1:
        pool.close(); pool.join()
    if ff is not None:
        ff.stdin.close()
        if ff.wait() != 0:
            raise RuntimeError(f"ffmpeg failed writing {outp}")
    if sheet and not a.segment:
        ks = sorted(sheet)
        cols = 8
        rows = int(math.ceil(len(ks) / cols))
        S = np.zeros((rows * 320, cols * 180, 3), np.uint8)
        for i, k in enumerate(ks):
            r, c = divmod(i, cols)
            tile = sheet[k].copy()
            cv2.putText(tile, f"{(k - 1) / ep.fps:.1f}s", (6, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (255, 255, 255), 1, cv2.LINE_AA)
            S[r * 320:(r + 1) * 320, c * 180:(c + 1) * 180] = tile
        cv2.imwrite(os.path.join(d, "final_sheet.jpg" if full else f"final_sheet_f{f0}-{f1}.jpg"), S[..., ::-1],
                    [cv2.IMWRITE_JPEG_QUALITY, 88])
    print(f"done {len(frames)} frames in {time.time() - t0:.0f}s -> {outp if ff else sdir}")


def concat(d, a):
    """Stitch near-lossless segments (rendered anywhere, frame-deterministic)
    into the final h264 + AAC mp4 and its contact sheet."""
    meta = json.load(open(os.path.join(d, "shots.json")))
    pp = os.path.join(d, "post.json")
    post = json.load(open(pp)) if os.path.exists(pp) else {}
    fps = float(meta["fps"])
    lst = os.path.join(d, "_concat.txt")
    with open(lst, "w") as fh:
        for sgm in a.concat:
            fh.write(f"file '{os.path.abspath(sgm)}'\n")
    outp = os.path.join(d, a.out) if a.out else os.path.join(d, "final.mp4")
    mix = a.mux or os.path.join(d, "mix.wav")
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-r", str(fps), "-i", lst]
    if not a.no_mux:
        if not os.path.exists(mix):
            raise SystemExit(f"{mix} missing; build the soundtrack or pass --no-mux explicitly")
        cmd += ["-i", mix, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "320k", "-shortest"]
    cmd += ["-vf", "scale=flags=accurate_rnd+full_chroma_int,format=yuv420p", "-r", str(fps)]
    cmd += BT709 + final_x264(a, float(meta["dur"]))
    if post.get("title"):
        cmd += ["-metadata", f"title={post['title']}"]
    cmd += [outp]
    t0 = time.time()
    subprocess.run(cmd, check=True)
    os.remove(lst)
    # contact sheet, one frame per second
    sh = os.path.join(d, "final_sheet.jpg")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", outp, "-vf",
                    "fps=1,scale=180:320,tile=8x" + str(int(math.ceil(meta["dur"] / 8))), "-frames:v", "1", sh], check=True)
    print(f"concat {len(a.concat)} segments in {time.time() - t0:.0f}s -> {outp}")


if __name__ == "__main__":
    main()
