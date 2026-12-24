"""ten frames in a row: a strip of every second frame and how much each step changes. python film6_row.py PNGDIR OUT.jpg first last"""
import sys, cv2, numpy as np
d, o, a, b = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); I = [cv2.imread(f"{d}/{f:04d}.png") for f in range(a, b + 1)]
g = [cv2.GaussianBlur(cv2.cvtColor(x, 6).astype(np.float32), (0, 0), 6) for x in I]; st = [float(np.abs(p - q).mean()) for p, q in zip(g, g[1:])]; j = [float(np.abs(p + r - 2 * q).max()) for p, q, r in zip(g, g[1:], g[2:])]
print(a, b, "mean step", np.round(st, 2), "max flicker", np.round(j, 0)); cv2.imwrite(o, np.hstack([cv2.resize(x, (378, 672), interpolation=cv2.INTER_AREA) for x in I[::2]]))
