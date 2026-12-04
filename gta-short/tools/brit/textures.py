"""Procedural, tileable textures for the 'Not On The Postcard' paper world (all original, no source images).
usage: python3 tools/brit/textures.py public_brit/tex"""
import sys, numpy as np
from PIL import Image, ImageFilter
OUT = sys.argv[1]
rng = np.random.default_rng(7)

def tile_noise(h, w, scale, octaves=4, seed=0):
    r = np.random.default_rng(seed); acc = np.zeros((h, w)); amp = 1.0; tot = 0
    for o in range(octaves):
        gh, gw = max(2, int(h / scale * 2 ** o)), max(2, int(w / scale * 2 ** o))
        g = r.standard_normal((gh, gw))
        # tileable bicubic-ish upsample via FFT-free periodic interpolation
        yi = np.linspace(0, gh, h, endpoint=False); xi = np.linspace(0, gw, w, endpoint=False)
        y0 = np.floor(yi).astype(int); x0 = np.floor(xi).astype(int); fy = yi - y0; fx = xi - x0
        fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
        y1 = (y0 + 1) % gh; x1 = (x0 + 1) % gw
        a = g[y0][:, x0]; b = g[y0][:, x1]; c = g[y1][:, x0]; d = g[y1][:, x1]
        v = (a * (1 - fx) + b * fx) * (1 - fy)[:, None] + (c * (1 - fx) + d * fx) * fy[:, None]
        acc += v * amp; tot += amp; amp *= 0.5
    acc /= tot; return (acc - acc.min()) / (acc.max() - acc.min() + 1e-9)

def save(a, name, mode='L'):
    Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), mode).save(f'{OUT}/{name}'); print(name, a.shape)

# 1) paper grain (grey, multiply-blend): low-freq cloudiness + fine fibres
S = 768
base = tile_noise(S, S, 160, 5, 1) * 0.55 + tile_noise(S, S, 18, 3, 2) * 0.45
fib = np.zeros((S, S))
for i in range(1400):
    x, y = rng.uniform(0, S, 2); ang = rng.uniform(0, np.pi); L = rng.uniform(6, 34)
    for t in np.linspace(0, 1, int(L)):
        xx = int(x + np.cos(ang) * L * t + np.sin(t * 6) * 1.2) % S; yy = int(y + np.sin(ang) * L * t) % S
        fib[yy, xx] += rng.uniform(0.3, 1)
fib = np.array(Image.fromarray((np.clip(fib, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))) / 255
grain = 236 + (base - 0.5) * 26 - fib * 22 + rng.normal(0, 3.2, (S, S))
save(grain, 'paper.png')

# 2) coir doormat: dense short directional fibres, golden brown, RGB
M = 1024
mat = np.zeros((M, M, 3))
col = np.array([0.62, 0.45, 0.24])
lum = tile_noise(M, M, 90, 4, 3) * 0.35 + 0.65
img = np.ones((M, M, 3)) * col * 0.55
cnt = 26000
xs = rng.uniform(0, M, cnt); ys = rng.uniform(0, M, cnt)
from PIL import ImageDraw
pim = Image.new('RGB', (M, M), tuple(int(c * 255 * 0.42) for c in col)); dr = ImageDraw.Draw(pim)
for i in range(cnt):
    x, y = xs[i], ys[i]; ang = rng.normal(-1.2, 0.5); L = rng.uniform(10, 26); sh = rng.uniform(0.55, 1.25)
    c = tuple(int(np.clip(v * 255 * sh, 0, 255)) for v in (col * rng.uniform(0.85, 1.15, 3)))
    for dx in (-M, 0, M):
        for dy in (-M, 0, M):
            dr.line([(x + dx, y + dy), (x + dx + np.cos(ang) * L, y + dy + np.sin(ang) * L)], fill=c, width=int(rng.integers(1, 3)))
a = np.array(pim).astype(float) * lum[:, :, None]
# woven rows (the bristle tufts are planted in rows)
rows = (0.88 + 0.12 * np.cos(np.arange(M) / M * np.pi * 2 * 48))[:, None, None]
save(a * rows, 'coir.png', 'RGB')

# 3) dark stained floorboards: 6 boards across 1536 x 1024, tile vertically
FW, FH = 1536, 1024
wood = np.zeros((FH, FW, 3))
bw = FW // 6
for b in range(6):
    tone = rng.uniform(0.75, 1.05)
    yy = np.arange(FH)[:, None]; xx = np.arange(bw)[None, :]
    rings = np.sin((xx * 0.06 + np.sin(yy / FH * np.pi * 2 * rng.uniform(1, 3) + b) * 6 + tile_noise(FH, bw, 60, 3, 10 + b) * 9) * 1.3)
    g = 0.5 + 0.25 * rings + 0.25 * (tile_noise(FH, bw, 25, 4, 20 + b) - 0.5)
    c0 = np.array([0.20, 0.12, 0.07]) * tone; c1 = np.array([0.33, 0.21, 0.12]) * tone
    seg = c0 + (c1 - c0) * g[:, :, None]
    seg[:, :3] *= 0.45; seg[:, -2:] *= 0.6  # board gaps
    wood[:, b * bw:(b + 1) * bw] = seg
    # one board end-joint per board at a random height
    j = int(rng.uniform(0, FH)); wood[j:j + 3, b * bw:(b + 1) * bw] *= 0.45
save(wood * 255, 'floor.png', 'RGB')

# 4) film grain frames (4 variants) for an animated overlay
for k in range(4):
    g = rng.normal(128, 26, (540, 960)); save(g, f'grain{k}.png')
