"""python film3_patch_paste.py FULLDIR PATCHDIR OUTDIR   lay the repaired phone into the finished frames (soft edge, light matched along the border)"""
import sys, os, cv2, numpy as np
from film3_patch import box, MARG
A, B, O = sys.argv[1:4]; os.makedirs(O, exist_ok=True); D = []
for n in sorted(os.listdir(B)):
    if not n.endswith(".png") or not os.path.exists(f"{A}/{n}"): continue
    x0, y0, x1, y1 = box(int(n[:4])); a, b = cv2.imread(f"{A}/{n}").astype(np.float32), cv2.imread(f"{B}/{n}").astype(np.float32); p, q = a[y0:y1, x0:x1], b[y0:y1, x0:x1]; h, w = p.shape[:2]
    m = np.zeros((h, w), np.float32); i = 34; m[i if y0 else 0:h - i if y1 < 1920 else h, i if x0 else 0:w - i if x1 < 1080 else w] = 1; m = cv2.GaussianBlur(m, (0, 0), 9)
    ring = ((m > .05) & (m < .95)); d = p - q; k = ring.astype(np.float32); g = cv2.GaussianBlur(d * k[..., None], (0, 0), 30) / (cv2.GaussianBlur(k, (0, 0), 30)[..., None] + 1e-4)
    D.append((np.abs(d[ring]).mean(), np.abs((d - g)[ring]).mean())); p[:] = p * (1 - m[..., None]) + (q + g) * m[..., None]; cv2.imwrite(f"{O}/{n}", np.clip(a + .5, 0, 255).astype(np.uint8))
D = np.array(D); print("frames", len(D), "| edge difference before / after matching (of 255):", D.mean(0).round(2), "worst", D.max(0).round(2))
