"""Stick preview, no Blender: python film5_stick.py OUT.jpg COLUMNS WIDTH frame frame a:b:step ...   (OUT.mp4 = moving preview)"""
import sys, math, os
import numpy as np, cv2
import film5_watched as V, body_v12 as B, anim as A
RN = np.array([[math.cos(t), math.sin(t)] for t in np.arange(24) * math.pi / 12])


def draw(f, W=270):
    u = next(k for k, (a, b) in V.RANGE.items() if a <= f <= b); s = V.unit(u); i = f - V.RANGE[u][0] + s.get("off", 0); H = W * 16 // 9; k = W / 1080; im = np.full((H, W, 3), 34, np.uint8); L = []
    P = lambda p: V.project(s, i, p); pt = lambda q: (int(q[0] * k * 16), int(q[1] * k * 16))
    def ln(p, q, r, c): L.append(((p[2] + q[2]) / 2, "l", p, q, r, c))
    def pg(X, c, bias=0): Q = [P(x) for x in X]; L.append((np.mean([q[2] for q in Q]) + bias, "p", Q, None, 0, c))
    for y in np.arange(0, 3.5, .5): pg([(-4, y, V.g), (12, y, V.g), (12, y + .02, V.g), (-4, y + .02, V.g)], (60, 56, 52), 9)
    for x in np.arange(-4, 12, .5): pg([(x, 0, V.g), (x + .02, 0, V.g), (x + .02, 3.4, V.g), (x, 3.4, V.g)], (60, 56, 52), 9)
    for x in np.arange(-2, 11, .6): a = P((x, 3.4, V.g)), P((x, 3.4, V.g + .9)); ln(*a, .015, (70, 60, 60))
    c0 = V.SIT; pg([(c0[0] + a, c0[1] + b, V.g + .02) for a, b in ((-.5, -.55), (.6, -.5), (.55, .35), (-.5, .3))], (70, 110, 150), 3)
    for ac in s["actors"]:
        if "vis" in ac and not ac["vis"][i]: continue
        al = ac["alive"][i]; col = tuple(int(x) for x in np.array((190, 90, 40)) * (1 - al) + np.array((150, 190, 230)) * al)
        if ac["name"] == "helper": col = tuple(int(c * .85) for c in col)
        for a, b, r, pn in zip(ac["a"][i], ac["b"][i], B.R1, B.PR):
            ln(P(a), P(b), r, col)
        fr = ac["fr"]; h = fr["P"][i] + fr["sp"][i] * .335 + fr["fb"][i] * .09; q = P(h); view = fr["fb"][i] @ (s["cam"]["loc"][i] - h)
        if view > 0: L.append((q[2] - .02, "l", q, q, .035, (30, 20, 230) if ac["beat"][i] > .1 else (20, 10, 20)))
    for sh in s["sheets"] or []:
        if sh["vis"][i]:
            n = sh["nrm"][i]; e = A.unit(np.cross(n, [0.3, 1, .1])); e2 = np.cross(n, e); pg([sh["p"][i] + e * a + e2 * b for a, b in ((-.105, -.148), (.105, -.148), (.105, .148), (-.105, .148))], (225, 225, 225))
    if s["stack"] is not None and s["stack"]["vis"][i]: q = P(s["stack"]["p"][i]); ln(q, q, .09, (225, 225, 225))
    for p in s["phones"]:
        if p["vis"][i]:
            c = p["p"][i]; nn = p["n"][i]; q = P(c); face = nn @ (s["cam"]["loc"][i] - c) < 0; ln(P(c - V.Z * .05), P(c + V.Z * .05), .032, (255, 245, 200) if face else (20, 20, 20))
            if not face and p["on"][i] > .5: L.append((q[2] - .05, "l", P(c + V.Z * .05), P(c + V.Z * .05), .02, (255, 255, 255)))
    U = s["umb"]; p, d = U["p"][i], U["d"][i]; ln(P(p - d * .08), P(p + d * 1.08), .012, (90, 90, 90)); e = A.unit(np.cross(d, [0.3, 1, .1])); e2 = np.cross(d, e); rim = [p + d * .86 + (e * a + e2 * b) * .56 for a, b in RN]; top = p + d * 1.10
    mid = [p + d * 1.02 + (e * a + e2 * b) * .30 for a, b in RN]
    for a in range(24): b = (a + 1) % 24; pg([mid[a], mid[b], rim[b], rim[a]], (60, 150 + 3 * (a % 8), 30)); pg([top, mid[a], mid[b]], (70, 170, 40))
    for z, kd, p, q, r, c in sorted(L, key=lambda x: -x[0]):
        if kd == "p": 
            if min(x[2] for x in p) > .1: cv2.fillPoly(im, [np.array([pt(x) for x in p], np.int32)], c, cv2.LINE_AA, 4)
        else:
            t = max(1, int(2 * r * 1920 * s["cam"]["lens"][i] / 36 / max(p[2], .2) * k)); cv2.line(im, pt(p), pt(q), tuple(x // 2 for x in c), t + 2, cv2.LINE_AA, 4); cv2.line(im, pt(p), pt(q), c, max(t - 1, 1), cv2.LINE_AA, 4)
    cv2.rectangle(im, (int(82 * k), int(283 * k)), (int(512 * k), int(387 * k)), (90, 80, 80), 1); cv2.rectangle(im, (int(568 * k), int(283 * k)), (int(998 * k), int(387 * k)), (90, 80, 80), 1); cv2.putText(im, f"W {V.watched(f)}", (int(110 * k), int(360 * k)), 0, .0021 * W, (255, 255, 255), 1, cv2.LINE_AA); cv2.putText(im, f"H {V.helped(f)}", (int(600 * k), int(360 * k)), 0, .0021 * W, (255, 255, 255), 1, cv2.LINE_AA)
    cv2.putText(im, str(f), (4, 14), 0, .45, (255, 255, 255), 1, cv2.LINE_AA); return im


if __name__ == "__main__":
    fr = []
    for a in sys.argv[4:]: q = [int(x) for x in a.split(":")]; fr += [q[0]] if len(q) == 1 else list(range(q[0], q[1] + 1, q[2] if len(q) > 2 else 1))
    c, W = int(sys.argv[2]), int(sys.argv[3]); I = [draw(f, W) for f in fr]
    if sys.argv[1].endswith(".mp4"):
        import subprocess
        p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{I[0].shape[1]}x{I[0].shape[0]}", "-r", "30", "-i", "-", "-pix_fmt", "yuv420p", "-crf", "18", sys.argv[1]], stdin=subprocess.PIPE); [p.stdin.write(x.tobytes()) for x in I]; p.stdin.close(); p.wait()
    else:
        while len(I) % c: I.append(I[0] * 0)
        cv2.imwrite(sys.argv[1], np.vstack([np.hstack(I[i:i + c]) for i in range(0, len(I), c)]))
