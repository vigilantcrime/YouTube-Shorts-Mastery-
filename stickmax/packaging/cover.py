"""Shorts cover / thumbnail composer in the @TheStickMaxTV style.

usage:
  python packaging/cover.py <src> <out.jpg> --lines "He gave her his scarf." "She wore it to *him.*"
         [--t 12.5 | --auto] [--exposure 0.3] [--pos upper|middle|lower] [--size 92]

<src>: final.mp4 (frame at --t seconds, or --auto = most vivid sharp frame),
       an image (jpg/png), or a linear EXR from the renderer (tonemapped here).
Text: one argument per line; line 1 regular, line 2+ bold italic; words in
*stars* are set in warm gold italic (the twist word).  Output is 1080x1920.
"""
import sys, os, argparse, subprocess, json
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FONTS = os.path.join(ROOT, "..", "video-engine", "fonts")
F_REG = os.path.join(FONTS, "LibreBaskerville%5Bwght%5D.ttf")
F_ITA = os.path.join(FONTS, "LibreBaskerville-Italic%5Bwght%5D.ttf")
W, H = 1080, 1920
GOLD = (244, 196, 98)


# ---------------------------------------------------------------- sources
def aces(x):
    return np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1)


def tonemap_hp(lin, ex):
    """Hue-preserving filmic tonemap (reds stay red, whites still go white)."""
    x = np.maximum(lin * ex, 0)
    m = x.max(-1, keepdims=True)
    tm = aces(m)
    hp = x * (tm / np.maximum(m, 1e-6))
    pc = aces(x)
    w = np.clip((tm - 0.75) / 0.25, 0, 1) * 0.6
    y = hp * (1 - w) + pc * w
    return np.clip(y, 0, 1) ** (1 / 2.2)


def load_exr(path, ex):
    sys.path.insert(0, ROOT)
    from render3d import combined
    rgb = combined(path)[0][..., :3].astype(np.float32)
    return (tonemap_hp(rgb, ex) * 255).astype(np.uint8)


def video_frame(path, t):
    cmd = ["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", path, "-frames:v", "1",
           "-f", "image2pipe", "-vcodec", "png", "-"]
    buf = subprocess.run(cmd, capture_output=True, check=True).stdout
    im = cv2.imdecode(np.frombuffer(buf, np.uint8), cv2.IMREAD_COLOR)
    return im[..., ::-1]


def duration(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                          "-of", "json", path], capture_output=True, text=True).stdout
    return float(json.loads(out)["format"]["duration"])


def vividness(rgb):
    """Pick-a-frame score: colourful, bright subject, sharp (not a blur/cut)."""
    small = cv2.resize(rgb, (180, 320), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    hsv = cv2.cvtColor(small, cv2.COLOR_RGB2HSV)
    sat = hsv[..., 1].mean()
    lum = small.mean()
    centre = small[80:240, 40:140].mean()
    sharp = cv2.Laplacian(cv2.cvtColor((small * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY), cv2.CV_32F).var()
    return sat * 1.5 + centre * 1.2 + min(sharp / 400, 1.0) * 0.6 - abs(lum - 0.32) * 0.8


def load_src(src, t, auto, ex):
    ext = os.path.splitext(src)[1].lower()
    if ext == ".exr":
        return load_exr(src, ex)
    if ext in (".mp4", ".mov", ".mkv", ".webm"):
        if auto:
            d = duration(src)
            best = None
            for tt in np.linspace(0.4, d - 0.4, 24):
                f = video_frame(src, tt)
                s = vividness(f)
                if best is None or s > best[0]:
                    best = (s, tt, f)
            print(f"auto-picked t={best[1]:.2f}s")
            return best[2]
        return video_frame(src, t or 0.0)
    im = cv2.imread(src, cv2.IMREAD_COLOR)
    if im is None:
        sys.exit(f"cannot read {src}")
    return im[..., ::-1]


# ---------------------------------------------------------------- look
def fit_cover(rgb, zoom=1.0, focus=(0.5, 0.5)):
    """Scale to fill 1080x1920; zoom > 1 crops in around focus (normalised x, y)."""
    h, w = rgb.shape[:2]
    if zoom > 1.0:
        cw, ch = w / zoom, h / zoom
        cx = min(max(focus[0] * w, cw / 2), w - cw / 2)
        cy = min(max(focus[1] * h, ch / 2), h - ch / 2)
        x0, y0 = int(round(cx - cw / 2)), int(round(cy - ch / 2))
        rgb = rgb[y0:y0 + int(round(ch)), x0:x0 + int(round(cw))]
        h, w = rgb.shape[:2]
    s = max(W / w, H / h)
    im = cv2.resize(rgb, (int(round(w * s)), int(round(h * s))), interpolation=cv2.INTER_LANCZOS4)
    y0 = (im.shape[0] - H) // 2
    x0 = (im.shape[1] - W) // 2
    return im[y0:y0 + H, x0:x0 + W]


def grade(rgb):
    x = rgb.astype(np.float32) / 255
    # gentle S-curve + vibrance
    x = np.clip(x, 0, 1)
    x = x + 0.18 * (x - x ** 2) * (x - 0.5) * 4 * 0.5
    g = x.mean(-1, keepdims=True)
    sat = np.abs(x - g).max(-1, keepdims=True)
    x = g + (x - g) * (1.0 + 0.30 * (1 - np.clip(sat * 2, 0, 1)))
    # soft bloom on highlights
    hi = np.clip(x - 0.72, 0, 1)
    bl = cv2.GaussianBlur(hi, (0, 0), 28) * 0.9 + cv2.GaussianBlur(hi, (0, 0), 8) * 0.5
    x = 1 - (1 - x) * (1 - bl * np.array([1.0, 0.85, 0.7], np.float32))
    # vignette
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H * 0.46) / (H * 0.6)) ** 2)
    x *= (1 - 0.42 * np.clip(r - 0.35, 0, 1) ** 1.6)[..., None]
    return (np.clip(x, 0, 1) * 255).astype(np.uint8)


def font(path, size, bold=False):
    f = ImageFont.truetype(path, size)
    try:
        f.set_variation_by_name("Bold" if bold else "Regular")
    except Exception:
        pass
    return f


def layout_line(text, size, bold, italic):
    """[(word, font, colour)] with *gold* words."""
    out = []
    for wd in text.split(" "):
        gold = wd.startswith("*") and wd.rstrip(".,!?…").endswith("*") or (wd.startswith("*") and wd.endswith("*"))
        if wd.startswith("*") and "*" in wd[1:]:
            gold = True
        clean = wd.replace("*", "")
        if gold:
            out.append((clean, font(F_ITA, int(size * 1.12), True), GOLD))
        else:
            out.append((clean, font(F_ITA if italic else F_REG, size, bold), (255, 255, 255)))
    return out


def draw_text(img, lines, size, pos):
    base = Image.fromarray(img).convert("RGBA")
    txt = Image.new("RGBA", base.size, (0, 0, 0, 0))
    shadow = Image.new("RGBA", base.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(txt); ds = ImageDraw.Draw(shadow)
    laid = []
    for i, ln in enumerate(lines):
        s = size if i == 0 else int(size * 1.08)
        words = layout_line(ln, s, bold=(i > 0), italic=(i > 0))
        width = sum(d.textlength(wd, font=f) for wd, f, _ in words) + s * 0.28 * (len(words) - 1)
        if width > W * 0.88 and width * 0.72 <= W * 0.88:      # shrink to one line rather than wrap
            s = int(s * W * 0.88 / width)
            words = layout_line(ln, s, bold=(i > 0), italic=(i > 0))
        space = s * 0.28
        items = [(wd, f, c, d.textlength(wd, font=f)) for wd, f, c in words]
        def rw(r):
            return sum(x[3] for x in r) + space * (len(r) - 1)
        rows = [items]
        if rw(items) > W * 0.88:                                 # balanced two/three-row wrap
            best = None
            for k in range(1, len(items)):
                cand = [items[:k], items[k:]]
                m = max(rw(r) for r in cand)
                if best is None or m < best[0]:
                    best = (m, cand)
            rows = best[1]
        for r in rows:
            laid.append((r, s, space))
    lh = [int(s * 1.32) for _, s, _ in laid]
    total = sum(lh)
    y = {"upper": int(H * 0.17), "middle": int(H * 0.40 - total / 2), "lower": int(H * 0.60)}[pos]
    # dark band behind text for legibility (soft)
    band = Image.new("L", base.size, 0)
    ImageDraw.Draw(band).rectangle([0, y - 60, W, y + total + 50], fill=150)
    band = band.filter(ImageFilter.GaussianBlur(70))
    dark = Image.new("RGBA", base.size, (8, 6, 14, 255))
    base = Image.composite(dark, base, band.point(lambda v: int(v * 0.75)))
    for (r, s, space), h in zip(laid, lh):
        wtot = sum(w for *_, w in r) + space * (len(r) - 1)
        x = (W - wtot) / 2
        for wd, f, c, ww in r:
            ds.text((x + 3, y + 5), wd, font=f, fill=(0, 0, 0, 230))
            d.text((x, y), wd, font=f, fill=c + (255,))
            x += ww + space
        y += h
    shadow = shadow.filter(ImageFilter.GaussianBlur(7))
    glow = txt.filter(ImageFilter.GaussianBlur(14))
    gl = Image.new("RGBA", base.size, (255, 200, 120, 0))
    gl.putalpha(glow.split()[3].point(lambda v: int(v * 0.35)))
    out = Image.alpha_composite(base, shadow)
    out = Image.alpha_composite(out, gl)
    out = Image.alpha_composite(out, txt)
    return np.array(out.convert("RGB"))


def watermark(img):
    pil = Image.fromarray(img).convert("RGBA")
    lay = Image.new("RGBA", pil.size, (0, 0, 0, 0))
    f = font(F_ITA, 30)
    ImageDraw.Draw(lay).text((W - 70, 70), "@TheStickMaxTV", font=f, fill=(255, 255, 255, 150), anchor="ra")
    return np.array(Image.alpha_composite(pil, lay).convert("RGB"))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("out")
    ap.add_argument("--lines", nargs="+", required=True)
    ap.add_argument("--t", type=float, default=None)
    ap.add_argument("--auto", action="store_true")
    ap.add_argument("--exposure", type=float, default=0.3)
    ap.add_argument("--pos", default="upper", choices=["upper", "middle", "lower"])
    ap.add_argument("--size", type=int, default=92)
    ap.add_argument("--zoom", type=float, default=1.0, help="crop-in factor around --focus")
    ap.add_argument("--focus", default="0.5,0.5", help="normalised x,y of the subject")
    a = ap.parse_args()
    rgb = load_src(a.src, a.t, a.auto, a.exposure)
    fx, fy = (float(v) for v in a.focus.split(","))
    img = grade(fit_cover(rgb, a.zoom, (fx, fy)))
    img = draw_text(img, a.lines, a.size, a.pos)
    img = watermark(img)
    Image.fromarray(img).save(a.out, quality=93)
    print("wrote", a.out, img.shape)


if __name__ == "__main__":
    main()
