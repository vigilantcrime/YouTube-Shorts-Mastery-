"""Stick preview (no Blender): python film1_prev.py OUT.png frames...   or  --video out.mp4"""
import sys, numpy as np, cv2, math, subprocess
import film1_story as V, body_v12 as B, anim as A
COL = lambda al: tuple(float(x) for x in (np.array([60, 90, 200]) * (1 - al) + np.array([240, 205, 160]) * al))


def draw(f, q=2):
    u, sh, i = V.of(f); W, H = 1080 // q, 1920 // q; im = np.full((H, W, 3), (34, 32, 56), np.uint8); P = lambda p: V.project(sh, i, p); it = []
    def poly(pts, col, bias=0):
        z = P(np.asarray(pts, float)); it.append((z[:, 2].mean() + bias, lambda: cv2.fillPoly(im, [np.int32(z[:, :2] / q * 8)], col, cv2.LINE_AA, 3)))
    def cap(a, b, r, col, bias=0):
        p, s = P(a), P(b); w = max(1, int(2 * r * 1920 * sh["cam"]["lens"][i] / 36 / p[2] / q)); it.append((min(p[2], s[2]) + bias, lambda: cv2.line(im, tuple(int(x / q) for x in p[:2]), tuple(int(x / q) for x in s[:2]), col, w, cv2.LINE_AA)))
    poly([(-5, 1.2, 0), (5, 1.2, 0), (5, 1.2, 3), (-5, 1.2, 3)], (52, 46, 76), 9); poly([(-5, -3, 0), (5, -3, 0), (5, 1.2, 0), (-5, 1.2, 0)], (70, 52, 44), 8); poly([(-.6, 1.19, .95), (.6, 1.19, .95), (.6, 1.19, 2.1), (-.6, 1.19, 2.1)], (40, 60, 120), 7)
    C = V.CLOSE_CUP; poly([(C["x0"], C["y0"], C["z0"]), (C["x1"], C["y0"], C["z0"]), (C["x1"], C["y0"], C["z1"]), (C["x0"], C["y0"], C["z1"])], (30, 20, 20), 1.5); cap((C["x0"], .95, C["shelf"]), (C["x1"], .95, C["shelf"]), .01, (120, 90, 60), .6)
    if "door" in sh or True:
        a = math.radians(float(sh["door"][i]) if "door" in sh else 0); w = C["x1"] - C["x0"]; e = (C["x1"] - w * math.cos(a), C["y0"] - w * math.sin(a)); poly([(C["x1"], C["y0"], C["z0"]), (*e, C["z0"]), (*e, C["z1"]), (C["x1"], C["y0"], C["z1"])], (110, 80, 60))
    t = V.TOP; poly([(-.4, -.36, t), (.4, -.36, t), (.4, .36, t), (-.4, .36, t)], (120, 82, 54), .30); poly([(-.4, -.36, t), (.4, -.36, t), (.4, -.36, t - .04), (-.4, -.36, t - .04)], (90, 60, 40), -.02)
    for sx in (-1, 1):
        for sy in (-1, 1): cap((sx * .36, sy * .32, 0), (sx * .36, sy * .32, .7), .022, (90, 60, 40))
        cap((sx * .84, 0, .46), (sx * .86, 0, .92), .02, (100, 70, 50)); poly([(sx * .44, -.2, .46), (sx * .84, -.2, .46), (sx * .84, .2, .46), (sx * .44, .2, .46)], (100, 70, 50)); [cap((x * sx, y, 0), (x * sx, y, .46), .018, (80, 55, 40)) for x in (.46, .84) for y in (-.18, .18)]
    for pl in sh["plates"]:
        if not pl["vis"][i]: continue
        n = pl["up"][i]; e1 = A.unit(np.cross(n, [0.01, 1, .02])); e2 = np.cross(n, e1); th = np.linspace(0, 6.28, 28); ring = lambda r, h: pl["p"][i] + n * h + (np.cos(th)[:, None] * e1 + np.sin(th)[:, None] * e2) * r; g = pl["kind"] == "green"
        poly(ring(V.PR_, .02), (40, 190, 90) if g else (225, 220, 210), -.05); poly(ring(.07, .021), (20, 150, 70) if g else (200, 195, 185), -.051)
        if pl["food"][i] > .02: r = .078 * pl["food"][i] ** .33; poly(np.concatenate([ring(r, .02), ring(r * .6, .055)]) if False else ring(r, .035), (230, 150, 50), -.06)
    for s in sh["spoons"]:
        a = s["p"][i]; d = s["d"][i]; L = .18 * s["s"][i]; cap(a, a + d * L, .006, (200, 200, 215), -.07); cap(a + d * L * .9, a + d * L, .016, (230, 150, 50) if s["load"][i] > .5 else (200, 200, 215), -.07)
    if "case" in sh and sh["case"]["vis"][i]:
        p, fw = sh["case"]["p"][i], sh["case"]["fw"][i]; poly([p + fw * a + V.Z * b for a, b in ((-.24, -.17), (.24, -.17), (.24, .17), (-.24, .17))], (120, 70, 40))
    for ac in sh["actors"]:
        s = float(ac["s"][i]); al = float(ac["alive"][i]);
        if "warm" in ac: al = float(np.clip(ac["warm"][i] / 1.5, 0, 1))
        if "chill" in ac: al = float(np.clip(ac["chill"][i] / 1.2, 0, 1))
        c = COL(al); dk = tuple(x * .82 for x in c)
        for k, p in enumerate(B.PR):
            cap(ac["a"][i, k], ac["b"][i, k], B.R0[k] * s, c if p in ("head", "torso") or p[2:] == ("R" if ac["name"] == "she" else "L") else dk, -B.R0[k] * s)
        if ac.get("bun"): cap(ac["fr"]["H"][i] + (ac["fr"]["hu"][i] * .1 - ac["fr"]["hf"][i] * .18) * s, ac["fr"]["H"][i] + (ac["fr"]["hu"][i] * .101 - ac["fr"]["hf"][i] * .18) * s, .085 * s, (60, 35, 30), -.1)
        if al > .5: h = ac["fr"]["P"][i] + ac["fr"]["sp"][i] * .33 * s + ac["fr"]["fb"][i] * .09 * s; cap(h, h + 1e-3, .035 * s, (230, 30, 30), -.05)
    for z, fn in sorted(it, key=lambda x: -x[0]): fn()
    cv2.putText(im, f"{f}  HER {V.her(f)}  HIM {V.him(f)}", (10, 24), 0, .6, (255, 255, 255), 1, cv2.LINE_AA); return im


if __name__ == "__main__":
    a = sys.argv
    if a[1] == "--video":
        p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "540x960", "-r", "30", "-i", "-", "-pix_fmt", "yuv420p", a[2]], stdin=subprocess.PIPE)
        for f in range(1, 811): p.stdin.write(draw(f).tobytes())
        p.stdin.close(); p.wait()
    else:
        fr = [int(x) for x in a[2:]]; ims = [draw(f, 3) for f in fr]; n = 6; ims += [np.zeros_like(ims[0])] * (-len(ims) % n); cv2.imwrite(a[1], np.vstack([np.hstack(ims[j:j + n]) for j in range(0, len(ims), n)])[..., ::-1])
