"""Stick preview, no Blender: python film4_preview.py OUT.jpg --frames 1:64:4 [--cols 8 --w 200]   or OUT.mp4 --frames 1:810"""
import sys, argparse, subprocess
import numpy as np, cv2
import film4_year as V, body_v12 as B, anim as A
W, H = 540, 960
def draw(f):
    u, i = V.where(f); sh = V.unit(u); im = np.full((H, W, 3), (38, 30, 36), np.uint8); S = .5; P = lambda p: V.project(sh, i, np.asarray(p, float)); items = []
    ppm = lambda z: 1920 * sh["cam"]["lens"][i] / 36 / z * S; pt = lambda q: (int(q[0] * S), int(q[1] * S))
    def poly(ps, col, dz=0): q = P(ps); items.append((q[:, 2].mean() + dz, lambda: cv2.fillConvexPoly(im, (q[:, :2] * S).astype(np.int32), col, cv2.LINE_AA)))
    def ball(p, r, col, dz=0): q = P(p); items.append((q[2] + dz, lambda: cv2.circle(im, pt(q), max(1, int(r * ppm(q[2]))), col, -1, cv2.LINE_AA)))
    g, T = V.g, V.TOP; x0, x1, y0, y1 = V.TX0, V.TX1, V.TY0, V.TY1
    poly([(-9, 0.25, g), (17, .25, g), (17, 5.5, g), (-9, 5.5, g)], (60, 50, 58), 50)
    poly([(x0, y0, g), (x1, y0, g), (x1, y0, T), (x0, y0, T)], (50, 30, 90)); poly([(x0, y0, T), (x1, y0, T), (x1, y1, T), (x0, y1, T)], (70, 90, 130), .25); poly([(3.6, .55, 2.32), (5.2, .55, 2.32), (5.2, .55, 2.62), (3.6, .55, 2.62)], (40, 40, 110))
    h = V.HG; q0, q1 = P(h + [-.09, 0, 0]), P(h + [.09, 0, V.HGH]); yr = sh["years"][i] / 60
    poly([h + [-.1, 0, -.17], h + [.1, 0, -.17], h, h + [0, 0, 0]], (60, 90, 130)); 
    def hg():
        c = h + [0, 0, V.HGH / 2]; a, b, c_ = P(h), P(h + [0, 0, V.HGH]), P(c); w = .085 * ppm(a[2]); 
        for y_, s in ((a, 1), (b, -1)): cv2.polylines(im, [np.array([pt(c_), (int(y_[0] * S - w), int(y_[1] * S)), (int(y_[0] * S + w), int(y_[1] * S))])], True, (230, 230, 230), 1, cv2.LINE_AA)
        tp = c_ + (b - c_) * yr; ww = w * yr; cv2.fillPoly(im, [np.array([pt(c_), (int(tp[0] * S - ww), int(tp[1] * S)), (int(tp[0] * S + ww), int(tp[1] * S))])], (170, 215, 250))
        if sh["stream"][i] > .1: cv2.line(im, pt(c_), pt(a), (170, 215, 250), 2)
    items.append((P(h)[2], hg))
    for c, o, m in ((sh["heapL"][i], sh["heapLp"][i], V.ML), (sh["heapR"][i], np.zeros(3), V.MR)):
        if c: s = (c / V.NH) ** (1 / 3); [ball(m + o + [x_ * s, 0, z_ * s], r_ * s, (30, 170, 235), -.05) for x_, z_, r_ in ((0, .08, .14), (.10, .05, .11), (-.10, .05, .11), (0, .17, .08))]
    for key, r_ in (("stack", .035), ("wave", .12)):
        if key in sh: ball(sh[key]["p"][i] + [0, 0, r_ * .8], r_, (30, 170, 235))
    if sh["floor"][i] > .02: s = sh["floor"][i]; [ball((x_, .45, g + .05), .20 * s, (25, 150, 215)) for x_ in (4.1, 4.4, 4.7)]
    for c in sh["coins"]:
        if c["vis"][i]: ball(c["p"][i], .03, (90, 220, 255))
    for ac in sh["actors"]:
        if "vis" in ac and not ac["vis"][i]: continue
        go = float(ac["gold"][i]) if "gold" in ac else 0; crowd = ac["name"].startswith("crowd"); base = np.array((150, 90, 50)) if crowd else np.array((165, 200, 235)); gc = np.array((20, 135, 200)) if ac["name"] == "seller" else np.array((40, 165, 230))
        for j, p in enumerate(B.PR):
            a, b = P(ac["a"][i, j]), P(ac["b"][i, j]); z = (a[2] + b[2]) / 2; k_ = {"hnR": .04, "faR": .15, "uaR": .3, "torso": .4, "neck": .42, "head": .5, "hnL": .8, "faL": .7}.get(p, .55); col = gc if go > k_ or go >= .99 else base; col = tuple(int(v) for v in col * (0.86 + .14 * np.clip((6.2 - z), 0, 1)))
            def ln(a=a, b=b, r=B.R0[j], col=col, z=z):
                cv2.line(im, pt(a), pt(b), (20, 18, 22), max(1, int(2 * r * ppm(z)) + 2), cv2.LINE_AA); cv2.line(im, pt(a), pt(b), col, max(1, int(2 * r * ppm(z))), cv2.LINE_AA)
            items.append((z - (B.R0[j] if p == "head" else 0), ln))
        if ac["name"] in ("he", "seller"):
            m, d = V.mark(ac, i); vw = A.unit(sh["cam"]["loc"][i] - m)
            if d @ vw > .1: ball(m, .036, (90, 230, 60), -.06)
            fr = ac["fr"]
            if ac["beat"][i] > .02: ball(fr["P"][i] + fr["sp"][i] * .34 + fr["fb"][i] * .09, .045, (40, 30, 240), -.02)
        if ac.get("cape"):
            hd = float(ac["hood"][i]); fr = ac["fr"]; ball(fr["H"][i] - fr["hf"][i] * (.03 + .16 * hd) - V.Z * .25 * hd, .245 - .06 * hd, (70, 35, 60), +.08); ball(fr["C"][i] + fr["lb"][i] * .10 - fr["fb"][i] * .05, .17, (70, 35, 60), .02)
        fr = ac["fr"]; q = fr["H"][i] + fr["hf"][i] * .2
        if (fr["hf"][i] @ A.unit(sh["cam"]["loc"][i] - fr["H"][i])) > -.2: ball(q, .022, (20, 20, 20), -.02)
    for z, fn in sorted(items, key=lambda t: -t[0]): fn()
    cv2.putText(im, f"{f}  G {V.gold(f)}  Y {V.years(f)}", (10, 24), 0, .6, (255, 255, 255), 1, cv2.LINE_AA)
    for y_ in (280, 390, 420, 570, 620, 1240): cv2.line(im, (0, y_ // 2), (12, y_ // 2), (0, 255, 255), 1)
    return im
if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--frames"); ap.add_argument("--cols", type=int, default=8); ap.add_argument("--w", type=int, default=230); a = ap.parse_args(); fr = []
    for p in a.frames.split(","):
        q = list(map(int, p.split(":"))); fr += [q[0]] if len(q) == 1 else list(range(q[0], q[1] + 1, q[2] if len(q) > 2 else 1))
    if a.out.endswith(".mp4"):
        e = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{W}x{H}", "-r", "30", "-i", "-", "-pix_fmt", "yuv420p", "-crf", "20", a.out], stdin=subprocess.PIPE); [e.stdin.write(draw(f).tobytes()) for f in fr]; e.stdin.close(); e.wait()
    else:
        t = [cv2.resize(draw(f), (a.w, a.w * 16 // 9), interpolation=cv2.INTER_AREA) for f in fr]; t += [np.zeros_like(t[0])] * (-len(t) % a.cols); cv2.imwrite(a.out, np.vstack([np.hstack(t[i:i + a.cols]) for i in range(0, len(t), a.cols)]))
