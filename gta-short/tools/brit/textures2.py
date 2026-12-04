"""Second texture batch for the hall: wallpaper, embossed lower wall, ceiling plaster (all procedural, original).
usage: python3 tools/brit/textures2.py public_brit/tex"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]; rng = np.random.default_rng(11)

def smooth_noise(h, w, cell, seed):
    r = np.random.default_rng(seed); gh, gw = max(2, h // cell), max(2, w // cell)
    g = r.standard_normal((gh + 1, gw + 1)); g[-1] = g[0]; g[:, -1] = g[:, 0]
    im = Image.fromarray(((g - g.min()) / (g.max() - g.min()) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
    return np.array(im) / 255.0

# 1) wallpaper: muted sage stripes with a small repeating sprig, tile 512 x 512
S = 512
im = Image.new('RGB', (S, S), (118, 128, 104)); d = ImageDraw.Draw(im)
for x in range(0, S, 64):
    d.rectangle([x, 0, x + 31, S], fill=(108, 118, 95))
    d.line([(x + 31, 0), (x + 31, S)], fill=(138, 140, 112), width=2)
for row in range(4):
    for col in range(4):
        cx = col * 128 + (64 if row % 2 else 0) + 47; cy = row * 128 + 64
        for dx in (-S, 0, S):
            for dy in (-S, 0, S):
                x0, y0 = cx + dx, cy + dy
                d.line([(x0, y0 + 16), (x0, y0 - 14)], fill=(150, 146, 112), width=2)
                for k, s in ((-1, 0), (1, 6), (-1, 12)):
                    d.ellipse([x0 + k * 9 - 5, y0 - 10 + s - 3, x0 + k * 9 + 5, y0 - 10 + s + 3], fill=(156, 150, 114))
                d.ellipse([x0 - 4, y0 - 20, x0 + 4, y0 - 12], fill=(170, 120, 96))
a = np.array(im).astype(float)
a *= (0.9 + 0.1 * smooth_noise(S, S, 64, 3))[:, :, None]
a += rng.normal(0, 2.2, a.shape)
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{OUT}/wallpaper.png'); print('wallpaper')

# 2) embossed lower wall (anaglypta-like): cream with soft relief diamonds, tile 512
im = Image.new('L', (S, S), 128); d = ImageDraw.Draw(im)
for i in range(-1, 9):
    for j in range(-1, 9):
        cx, cy = i * 64 + (32 if j % 2 else 0), j * 64
        d.polygon([(cx, cy - 26), (cx + 22, cy), (cx, cy + 26), (cx - 22, cy)], fill=170)
        d.ellipse([cx - 6, cy - 6, cx + 6, cy + 6], fill=95)
h = np.array(im.filter(ImageFilter.GaussianBlur(3))).astype(float)
gy, gx = np.gradient(h); shade = np.clip(0.5 - (gx * 0.6 + gy * 0.8) / 40, 0, 1)
base = np.array([226, 216, 192], float)
a = base[None, None, :] * (0.82 + 0.3 * shade[:, :, None]) + rng.normal(0, 2, (S, S, 1))
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{OUT}/lincrusta.png'); print('lincrusta')

# 3) ceiling plaster: off-white with faint cracks, tile 512
a = 214 + (smooth_noise(S, S, 48, 5) - 0.5) * 18 + rng.normal(0, 2.5, (S, S))
im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGB'); d = ImageDraw.Draw(im)
for k in range(3):
    x, y = rng.uniform(0, S, 2); pts = [(x, y)]
    for t in range(30): x += rng.normal(4, 3); y += rng.normal(0, 4); pts.append((x % S, y % S))
    for p, q in zip(pts, pts[1:]):
        if abs(p[0] - q[0]) < 40 and abs(p[1] - q[1]) < 40: d.line([p, q], fill=(176, 172, 164), width=1)
im.save(f'{OUT}/ceiling.png'); print('ceiling')

# 4) black mould mask (RGBA, transparent bg) 1024x1024: clustered speckle colonies for growth by threshold
M = 1024
n1 = smooth_noise(M, M, 180, 21); n2 = smooth_noise(M, M, 40, 22); n3 = rng.random((M, M))
field = n1 * 0.62 + n2 * 0.28 + n3 * 0.10          # growth order: high values appear first
g = (np.clip(field, 0, 1) * 255).astype(np.uint8)
rgba = np.zeros((M, M, 4), np.uint8); rgba[..., 0] = 22; rgba[..., 1] = 26; rgba[..., 2] = 20; rgba[..., 3] = g
Image.fromarray(rgba, 'RGBA').save(f'{OUT}/mould_field.png'); print('mould_field')
