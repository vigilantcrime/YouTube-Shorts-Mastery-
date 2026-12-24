"""contact sheet of finished frames with words, and a list of sudden changes. python film6_look.py PNGDIR OUT.jpg f,f,f"""
import sys, os, cv2, numpy as np
from film6_overlay import Words
d, o = sys.argv[1:3]; have = sorted(int(p[:4]) for p in os.listdir(d) if p.endswith('.png')); W_ = Words(); I = []
for f in map(int, sys.argv[3].split(',')):
    im = np.ascontiguousarray(cv2.imread(f"{d}/{f:04d}.png")[..., ::-1].astype(np.float32) / 255); W_(im, f); x = cv2.resize((np.clip(im, 0, 1) * 255).astype(np.uint8)[..., ::-1], (324, 576), interpolation=cv2.INTER_AREA).copy(); cv2.putText(x, str(f), (6, 570), 0, .6, (255, 255, 255), 1); I.append(x)
n = 6; I += [I[0] * 0] * (-len(I) % n); cv2.imwrite(o, np.vstack([np.hstack(I[k:k + n]) for k in range(0, len(I), n)]))
import film6_story as V
cuts = {a for a, b in V.RANGE.values()}; S = {f: cv2.cvtColor(cv2.resize(cv2.imread(f"{d}/{f:04d}.png"), (270, 480), interpolation=cv2.INTER_AREA), 6).astype(np.float32) for f in have}
st = {f: float(np.abs(S[f] - S[f - 1]).mean()) for f in have if f - 1 in S and f not in cuts}
for f in st:
    q = [st[k] for k in range(f - 4, f + 5) if k in st and k != f]
    if len(q) > 3 and st[f] > 1.8 * np.median(q) + .4: print("sudden change", f, round(st[f], 2), "near", round(float(np.median(q)), 2))
print(len(have), "frames; ranges", have[0], have[-1])
