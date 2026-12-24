import sys, cv2, numpy as np
o, c, W, d = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]; I = []
for f in sys.argv[5:]:
    q = [int(v) for v in f.split(":")]
    for k in (q if len(q) == 1 else range(q[0], q[1] + 1, q[2] if len(q) > 2 else 1)):
        im = cv2.imread(f"{d}/{k:04d}.png"); im = np.zeros((W * 16 // 9, W, 3), np.uint8) if im is None else cv2.resize(im, (W, W * 16 // 9), interpolation=cv2.INTER_AREA); cv2.putText(im, str(k), (5, 18), 0, .5, (255, 255, 255), 1); I.append(im)
while len(I) % c: I.append(I[0] * 0)
cv2.imwrite(o, np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]), [1, 90])
