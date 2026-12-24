"""frames in a row, enlarged stick preview: python film6_zoom.py OUT.jpg f0 f1 step"""
import sys, cv2, numpy as np
from film6_prev import draw
f0, f1, st = map(int, sys.argv[2:5]); I = [draw(f)[260:860] for f in range(f0, f1 + 1, st)][:10]; I += [I[0] * 0] * (-len(I) % 5)
cv2.imwrite(sys.argv[1], cv2.resize(np.vstack([np.hstack(I[j:j + 5]) for j in range(0, len(I), 5)]), None, fx=.6, fy=.6, interpolation=cv2.INTER_AREA))
