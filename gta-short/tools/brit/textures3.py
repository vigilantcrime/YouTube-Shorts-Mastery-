"""Street textures for the paper dioramas: London stock brick, paving slabs, tarmac (procedural).
usage: python3 tools/brit/textures3.py public_brit/tex"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = sys.argv[1]; rng = np.random.default_rng(21)
def noise(h, w, cell, seed):
    r = np.random.default_rng(seed); g = r.random((h // cell + 2, w // cell + 2))
    return np.array(Image.fromarray((g * 255).astype(np.uint8)).resize((w + cell * 2, h + cell * 2), Image.BICUBIC))[:h, :w] / 255.0
# brick: 512 x 512, bricks 64 x 21 with 3px mortar, stretcher bond
S = 512; im = Image.new('RGB', (S, S), (150, 140, 120)); d = ImageDraw.Draw(im)
bw, bh, m = 64, 21, 3
for row in range(S // (bh + m) + 1):
    off = (bw // 2) if row % 2 else 0
    for col in range(-1, S // bw + 2):
        x0 = col * bw + off; y0 = row * (bh + m)
        base = np.array([176, 140, 92]) * rng.uniform(0.78, 1.12) + rng.normal(0, 6, 3)
        if rng.random() < 0.12: base = base * np.array([1.08, 0.82, 0.7])      # the odd reddish brick
        if rng.random() < 0.08: base = base * 0.72                              # sooty
        for dx in (-S, 0, S):
            d.rectangle([x0 + dx, y0, x0 + dx + bw - m - 1, y0 + bh - 1], fill=tuple(int(v) for v in np.clip(base, 0, 255)))
a = np.array(im).astype(float) * (0.85 + 0.3 * noise(S, S, 8, 2))[:, :, None] + rng.normal(0, 5, (S, S, 1))
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f'{OUT}/brick.png'); print('brick')
# paving slabs 512: 4 x 4 slabs of 128 with dark joints
a = 128 + (noise(S, S, 32, 4) - 0.5) * 40 + rng.normal(0, 7, (S, S))
for k in range(0, S, 128): a[k:k + 3, :] *= 0.55; a[:, k:k + 3] *= 0.55
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGB').save(f'{OUT}/slabs.png'); print('slabs')
# tarmac 512: fine aggregate speckle
a = 62 + (noise(S, S, 64, 6) - 0.5) * 18 + rng.normal(0, 10, (S, S))
sp = rng.random((S, S)) < 0.025; a[sp] += rng.uniform(20, 60, sp.sum())
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGB').filter(ImageFilter.GaussianBlur(0.4)).save(f'{OUT}/tarmac.png'); print('tarmac')
