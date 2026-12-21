import sys, subprocess, cv2, numpy as np, os
ts = sys.argv[2:]; name = sys.argv[1]
subprocess.run([sys.executable, "render.py", "still", *ts], check=True, stderr=subprocess.DEVNULL)
ims = [cv2.resize(cv2.imread(f"out/still_{float(t):06.2f}.png"), (360, 640)) for t in ts]
for im, t in zip(ims, ts):
    cv2.putText(im, t, (8, 630), cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)
rows = [np.hstack(ims[i:i+5] + [np.zeros_like(ims[0])] * (5 - len(ims[i:i+5]))) for i in range(0, len(ims), 5)]
cv2.imwrite(f"out/{name}.jpg", np.vstack(rows), [cv2.IMWRITE_JPEG_QUALITY, 85])
