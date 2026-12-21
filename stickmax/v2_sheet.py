"""Contact sheet from preview frames.
usage: python v2_sheet.py <previewdir> <out.jpg> <cols> <cellw> f1,f2,... | shots (3 frames per shot) | a-b:step"""
import sys, os, json, cv2, numpy as np
d, out, cols, cw, sel = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
have = sorted(int(x[:-4]) for x in os.listdir(d) if x.endswith(".jpg") and x[:-4].isdigit())
meta = json.load(open(os.path.join(os.path.dirname(os.path.abspath(d)), "shots.json")))
fps = meta["fps"]
def shot(f):
    return next((s["name"] for s in meta["shots"] if round(s["t0"] * fps) + 1 <= f <= round(s["t1"] * fps)), "?")
if sel == "shots":
    want = []
    for s in meta["shots"]:
        a, b = round(s["t0"] * fps) + 1, round(s["t1"] * fps)
        want += [a, (a + b) // 2, b]
elif "-" in sel:
    r, st = (sel.split(":") + ["1"])[:2]; a, b = map(int, r.split("-")); want = range(a, b + 1, int(st))
else:
    want = [int(x) for x in sel.split(",")]
fr = []
for w in want:
    c = min(have, key=lambda x: abs(x - w))
    if c not in fr: fr.append(c)
cells = []
for f in fr:
    im = cv2.imread(os.path.join(d, f"{f:04d}.jpg")); h = int(im.shape[0] * cw / im.shape[1])
    im = cv2.resize(im, (cw, h), interpolation=cv2.INTER_AREA)
    cv2.rectangle(im, (0, h - 16), (cw, h), (0, 0, 0), -1)
    cv2.putText(im, f"{shot(f)[:7]} f{f} {(f-1)/fps:.2f}s", (3, h - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.36, (255, 255, 255), 1, cv2.LINE_AA)
    cells.append(cv2.copyMakeBorder(im, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=(80, 80, 80)))
while len(cells) % cols: cells.append(np.zeros_like(cells[0]))
cv2.imwrite(out, np.vstack([np.hstack(cells[i:i + cols]) for i in range(0, len(cells), cols)]), [1, 88])
print(out, len(fr), "frames")
