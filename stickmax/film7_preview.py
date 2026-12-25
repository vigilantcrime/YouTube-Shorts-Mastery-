"""Stick preview, no Blender: python film7_preview.py OUT.jpg --frames 1:64:4 [--cols 8 --w 200]   or OUT.mp4 --frames 1:810"""
import sys, argparse, subprocess
import numpy as np, cv2
import film7_fine as V, body_v12 as B, anim as A
W, H = 540, 960
def draw(f):
    u, i = V.where(f); sh = V.unit(u); im = np.full((H, W, 3), (70, 80, 76), np.uint8); S = .5; P = lambda p: V.project(sh, i, np.asarray(p, float)); items = []
    ppm = lambda z: 1920 * sh["cam"]["lens"][i] / 36 / z * S; pt = lambda q: (int(q[0] * S), int(q[1] * S))
    def poly(ps, col, dz=0): q = P(ps); items.append((q[:, 2].mean() + dz, lambda: cv2.fillConvexPoly(im, (q[:, :2] * S).astype(np.int32), col, cv2.LINE_AA)))
    poly([(-9, -2.5, 0), (12, -2.5, 0), (12, 5, 0), (-9, 5, 0)], (90, 105, 110), 50); a, b, s = V.BX0, V.BX1, V.SEAT
    poly([(a, -.22, s), (b, -.22, s), (b, .22, s), (a, .22, s)], (50, 70, 95), .1); poly([(a, .27, s + .12), (b, .27, s + .12), (b, .33, s + .42), (a, .33, s + .42)], (45, 62, 85))
    for x in (a + .1, b - .1): poly([(x - .03, -.2, 0), (x + .03, -.2, 0), (x + .03, -.2, s), (x - .03, -.2, s)], (40, 40, 40))
    if sh["cup"]: c = P(sh["cup"]["p"][i] + V.Z * .06); items.append((c[2] - .05, lambda: cv2.circle(im, pt(c), int(.05 * ppm(c[2])), (240, 240, 240), -1)))
    for ac in sh["actors"]:
        if "vis" in ac and not ac["vis"][i]: continue
        if "warm" in ac: al = np.clip(ac["warm"][i] / 2.4, 0, 1)
        else: al = ac["alive"][i]
        col0 = np.array((205, 140, 80)) * (1 - ac["deep"][i]) + np.array((200, 70, 20)) * ac["deep"][i] if "deep" in ac else np.array((200, 90, 30)); col0 = col0 * (1 - al) + np.array((165, 200, 235)) * al
        for j, p in enumerate(B.PR):
            a, b = P(ac["a"][i, j]), P(ac["b"][i, j]); z = (a[2] + b[2]) / 2; col = tuple(int(v) for v in col0 * (0.75 + .25 * np.clip((8 - z) / 3, 0, 1)))
            def ln(a=a, b=b, r=B.R0[j], col=col, z=z):
                cv2.line(im, pt(a), pt(b), (20, 18, 22), max(1, int(2 * r * ppm(z)) + 2), cv2.LINE_AA); cv2.line(im, pt(a), pt(b), col, max(1, int(2 * r * ppm(z))), cv2.LINE_AA)
            items.append((z - (B.R0[j] if p == "head" else 0), ln))
        fr = ac["fr"]; c = P(fr["P"][i] + fr["sp"][i] * .34 + fr["fb"][i] * .09)
        if fr["fb"][i] @ A.unit(sh["cam"]["loc"][i] - fr["P"][i]) > 0: items.append((c[2] - .02, lambda c=c, be=float(ac["beat"][i]): cv2.circle(im, pt(c), int(.04 * ppm(c[2])), (40, 30, 240) if be > .1 else (50, 30, 60), -1)))
        if ac.get("thumb"):
            sd, am = ac["thumb"]; h = fr["hand" + sd][i]; p, q = P(h), P(h + V.Z * (.03 + .115 * am[i]))
            if am[i] > .05: items.append((p[2] - .1, lambda p=p, q=q: (cv2.line(im, pt(p), pt(q), (20, 18, 22), int(.055 * ppm(p[2])) + 2, cv2.LINE_AA), cv2.line(im, pt(p), pt(q), (120, 240, 255), int(.055 * ppm(p[2])), cv2.LINE_AA))))
        if ac.get("bun"): c = P(fr["H"][i] + fr["hu"][i] * .08 - fr["hf"][i] * .17); items.append((c[2], lambda c=c: cv2.circle(im, pt(c), int(.085 * ppm(c[2])), (40, 40, 60), -1)))
        if ac.get("scarf"):
            c = P(fr["C"][i] + fr["sp"][i] * .05); items.append((c[2] - .1, lambda c=c: cv2.circle(im, pt(c), int(.10 * ppm(c[2])), (180, 60, 150), -1)))
            for T in ac["scarf"]: q = P(T[i].reshape(-1, 3)); items.append((q[:, 2].mean() - .1, lambda q=q: [cv2.circle(im, pt(v), 2, (180, 60, 150), -1) for v in q[::7]]))
        q = fr["H"][i] + fr["hf"][i] * .2
        if (fr["hf"][i] @ A.unit(sh["cam"]["loc"][i] - fr["H"][i])) > -.2: c = P(q); items.append((c[2] - .02, lambda c=c: cv2.circle(im, pt(c), int(.022 * ppm(c[2])) + 1, (20, 20, 20), -1)))
    for z, fn in sorted(items, key=lambda t: -t[0]): fn()
    cv2.putText(im, f"{f}  FINE {V.fine(f)}  AGAIN {V.asked(f)}  y{sh['year'][i]:.2f}", (10, 24), 0, .6, (255, 255, 255), 1, cv2.LINE_AA)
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
