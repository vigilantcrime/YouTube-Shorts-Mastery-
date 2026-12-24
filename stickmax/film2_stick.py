"""Stick preview without Blender: python film2_stick.py OUT.png COLS f f f ...   or   OUT.mp4 0 f0 f1"""
import sys, subprocess
import numpy as np, cv2, film2_sorrys as V, body_v12 as B
W = 270


def draw(f):
    u = next(k for k, (a, b) in V.RANGE.items() if a <= f <= b); s = V.unit(u); i = f - V.RANGE[u][0] + s.get("off", 0); im = np.full((W * 16 // 9, W, 3), 40, np.uint8); k = W / 1080; L = []
    def ln(p, q, r, c, o=1):
        p, q = V.project(s, i, p), V.project(s, i, q)
        if min(p[2], q[2]) > .3: L.append((p, q, r, c, o))
    for ac in s["actors"]:
        if "vis" in ac and not ac["vis"][i]: continue
        al = ac["alive"][i]; col = (190, 90, 40) if al < .5 else (150, 190, 230); col = (200, 130, 90) if ac["name"] == "mender" and al < .5 else col
        for a, b, r in zip(ac["a"][i], ac["b"][i], B.R1): ln(a, b, r, col)
        fr = ac["fr"]; h = fr["P"][i] + fr["sp"][i] * (.52 * .76 - .06) + fr["fb"][i] * .13
        c = float(s["crack"][i]); ln(h, h, .085 if ac["name"] == "he" else .05, (60, 60, 220) if al > .5 else (60, 20, 30))
        if ac["name"] == "he": ln(h + fr["fb"][i] * .05, h + fr["fb"][i] * .05, .07 * c, (90, 220, 255) if s["heal"][i] > .5 else (255, 255, 255), 0); ln(h + fr["fb"][i] * .06, h + fr["fb"][i] * .06, .12 * min(s["flash"][i], 1), (255, 255, 255), 0)
    from mathutils import Quaternion, Vector
    for p in s["props"]:
        if not p["vis"][i]: continue
        o = p["p"][i]; R = lambda v: o + np.array(Quaternion(p["q"][i]) @ Vector(v))
        if p["kind"] == "flower": ln(R((0, 0, V.ST0)), R((0, 0, V.ST1)), .008, (90, 60, 90)); ln(R((0, .0, V.ST1)), R((0, 0.0, V.ST1)), V.BLOOM * .8, (235, 235, 235))
        elif p["kind"] == "picket": ln(R((0, 0, 0)), R((0, 0, 1.0)), .045, (150, 200, 40))
        elif p["kind"] == "gframe": [ln(R((0, 0, z)), R((.8, 0, z)), .035, (120, 170, 30)) for z in V.NAIL_Z]
        elif p["kind"] == "hammer": ln(R((0, 0, -.05)), R((0, 0, .24)), .014, (60, 110, 160)); ln(R((0, -.05, .23)), R((0, .05, .23)), .024, (160, 160, 160))
        elif p["kind"] == "shard": ln(o, o, .012, (255, 255, 255))
    for x in (3.97 - .15, 4.92 - .15): ln((x, 2.75, .15), (x, 2.75, 2.3), .03, (60, 90, 140))
    ln((3.62, 2.75, .15), (3.62, 2.75, 3), .03, (70, 70, 90)); ln((2.66, 2.75, .15), (2.66, 2.75, 1.3), .05, (70, 70, 90))
    for p, q, r, c, o in sorted(L, key=lambda x: -(x[0][2] + x[1][2])):
        t = max(1, int(2 * r * 1920 * s["cam"]["lens"][i] / 36 / p[2] * k)); a, b = tuple(int(x * k) for x in p[:2]), tuple(int(x * k) for x in q[:2])
        if o and t > 3: cv2.line(im, a, b, tuple(x // 2 for x in c), t + 2, cv2.LINE_AA)
        cv2.line(im, a, b, c, max(t - 1, 1), cv2.LINE_AA)
    cv2.line(im, (0, int(620 * k)), (W, int(620 * k)), (70, 70, 70), 1); cv2.putText(im, f"{f}  S{V.sorry(f)} C{V.changed(f)}", (4, 14), 0, .45, (255, 255, 255), 1); return im


if __name__ == "__main__":
    if sys.argv[1].endswith("mp4"):
        e = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{W*16//9}", "-r", "30", "-i", "-", "-pix_fmt", "yuv420p", sys.argv[1]], stdin=subprocess.PIPE)
        for f in range(int(sys.argv[3]), int(sys.argv[4]) + 1): e.stdin.write(draw(f).tobytes())
        e.stdin.close(); e.wait()
    else:
        c = int(sys.argv[2]); I = [draw(f) for a in sys.argv[3:] for f in (range(*[int(x) + (j == 1) for j, x in enumerate(a.split(":"))]) if ":" in a else [int(a)])]
        while len(I) % c: I.append(I[0] * 0)
        cv2.imwrite(sys.argv[1], np.vstack([np.hstack(I[j:j + c]) for j in range(0, len(I), c)]))
