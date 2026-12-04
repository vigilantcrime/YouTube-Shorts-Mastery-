"""Population-weighted dot field over the UK silhouette (impressionistic; ~1 dot per 14,000 people).
usage: python3 tools/brit/dots.py src/brit/uk10m.json src/brit/ukdots.json"""
import sys, json, re, numpy as np
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src)); W, H = d['w'], d['h']
S = 2
mask = Image.new('L', (W * S, H * S), 0); dr = ImageDraw.Draw(mask)
for sub in re.findall(r'M[^M]+', d['uk']):
    pts = [(float(a) * S, float(b) * S) for a, b in re.findall(r'(-?[\d.]+),(-?[\d.]+)', sub)]
    if len(pts) > 2: dr.polygon(pts, fill=255)
m = np.array(mask) > 0
# affine lon/lat -> px from the known cities
LL = {'London': (-0.1276, 51.5072), 'Cardiff': (-3.1791, 51.4816), 'Birmingham': (-1.8904, 52.4862), 'Manchester': (-2.2426, 53.4808), 'Belfast': (-5.9301, 54.5973),
      'Newcastle': (-1.6178, 54.9783), 'Edinburgh': (-3.1883, 55.9533), 'Glasgow': (-4.2518, 55.8642), 'Aberdeen': (-2.0943, 57.1497), 'Inverness': (-4.2247, 57.4778),
      'Kirkwall': (-2.9605, 58.9810), 'Lerwick': (-1.1452, 60.1530), 'Plymouth': (-4.1427, 50.3755), 'Penzance': (-5.5371, 50.1186)}
A = np.array([[lo, la, lo * la, la * la, 1] for lo, la in LL.values()]); B = np.array([d['cities'][k] for k in LL])
coef, *_ = np.linalg.lstsq(A, B, rcond=None)
px = lambda lo, la: np.array([lo, la, lo * la, la * la, 1]) @ coef
err = np.abs(A @ coef - B).max(); print('fit max err px', round(err, 2))
POP = [  # (lon, lat, metro population in millions)
    (-0.1276, 51.5072, 9.6), (-1.8904, 52.4862, 2.9), (-2.2426, 53.4808, 2.8), (-1.5491, 53.8008, 1.9), (-2.9916, 53.4084, 1.5), (-4.2518, 55.8642, 1.8),
    (-1.6178, 54.9783, 1.1), (-1.4701, 53.3811, 0.8), (-2.5879, 51.4545, 0.75), (-1.1581, 52.9548, 0.8), (-1.1398, 52.6369, 0.55), (-1.4044, 50.9097, 0.9),
    (-0.1372, 50.8225, 0.5), (-0.3367, 53.7676, 0.3), (-2.1794, 53.0027, 0.4), (-1.5197, 52.4068, 0.4), (1.2979, 52.6309, 0.25), (-4.1427, 50.3755, 0.26),
    (-3.9436, 51.6214, 0.3), (-3.1791, 51.4816, 0.5), (-5.9301, 54.5973, 0.6), (-3.1883, 55.9533, 0.9), (-2.0943, 57.1497, 0.23), (-2.9707, 56.462, 0.15),
    (-1.2348, 54.5742, 0.4), (-0.9781, 51.4543, 0.4), (-0.7594, 52.0406, 0.27), (-3.5339, 50.7184, 0.13), (-4.2247, 57.4778, 0.07), (-1.2577, 51.752, 0.16),
    (0.1218, 52.2053, 0.15), (-2.7, 53.75, 0.35), (-1.08, 53.96, 0.2), (0.5, 51.3, 0.5), (0.47, 51.73, 0.4), (-0.42, 51.88, 0.3)]
yy, xx = np.mgrid[0:H * S, 0:W * S] / S
dens = np.full((H * S, W * S), 0.05)
for lo, la, p in POP:
    cx, cy = px(lo, la); sig = 5 + 9 * np.sqrt(p)
    dens += p * np.exp(-((xx - cx) ** 2 + (yy - cy) ** 2) / (2 * sig ** 2)) / (sig ** 2) * 60
dens *= m
prob = dens / dens.sum()
rng = np.random.default_rng(5)
N = 5000
idx = rng.choice(prob.size, size=N, replace=False, p=prob.ravel())
ys, xs = np.unravel_index(idx, prob.shape)
pts = [[round(float(x) / S + rng.uniform(-.25, .25), 1), round(float(y) / S + rng.uniform(-.25, .25), 1), round(float(rng.uniform(0.55, 1)), 2)] for x, y in zip(xs, ys)]
wg = d['cities']['WoodGreen']
pts.append([wg[0], wg[1], 0.0])                       # the one dark dot (index N)
json.dump({'w': W, 'h': H, 'dots': pts}, open(out, 'w'), separators=(',', ':'))
print('dots', len(pts), 'near WoodGreen within 20px:', sum(1 for p in pts if (p[0]-wg[0])**2+(p[1]-wg[1])**2 < 400))
