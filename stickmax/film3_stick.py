"""Stick preview, no Blender.  python film3_stick.py OUT.jpg COLS WIDTH f f f ...   or  OUT.mp4 (whole film, muted)"""
import sys, numpy as np, cv2, math
import film3_missed_calls as V, body_v12 as B, anim as A
from scipy.spatial.transform import Rotation as Ro
SZ = {"phone": (V.PW, V.PL, V.PT), "phone_old": (V.PW, V.PL, V.PT), "papers": (.24, .30, .07), "case": (.34, .26, .09), "cup": (.08, .08, .11)}
def draw(f, W=216):
    u, s, i = V.where(f); k = W / 1080; im = np.full((W * 16 // 9, W, 3), 46, np.uint8); L = []; P = lambda p: V.project(s, i, p); pt = lambda q: (int(q[0] * k * 16), int(q[1] * k * 16))
    def poly(pts, col, bias=0):
        q = [P(p) for p in pts]
        if min(a[2] for a in q) > .3: L.append((np.mean([a[2] for a in q]) + bias, "poly", [pt(a) for a in q], col))
    x0, x1, z0, z1 = V.WIN; y = V.YF; d = s["den"][i]; poly([(-30, y, .15), (40, y, .15), (40, y, 14), (-30, y, 14)], (52, 40, 60), 99); poly([(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)], tuple(int(c) for c in np.array((90, 170, 60)) * min(d, 1.2) * .8 + 22), 50)
    hx, lx, dz = V.DOOR; poly([(hx, y, .15), (lx, y, .15), (lx, y, dz), (hx, y, dz)], (20, 14, 16), 50); a = math.radians(s["door"][i]); poly([(hx, y + .2, .15), (hx + (lx - hx) * math.cos(a), y + .2 + (lx - hx) * math.sin(a), .15), (hx + (lx - hx) * math.cos(a), y + .2 + (lx - hx) * math.sin(a), dz), (hx, y + .2, dz)], (30, 40, 90), 40)
    for ac in s["actors"]:
        if "vis" in ac and not ac["vis"][i]: continue
        al = float(np.clip(ac["warm"][i] / 1.6, 0, 1)) if "warm" in ac else ac["alive"][i]
        if "chill" in ac: al = np.clip(ac["chill"][i] / 1.6, 0, 1)
        c = (60, 190, 240) if "gold" in ac else tuple(int(v) for v in np.array((190, 90, 40)) * (1 - al) + np.array((150, 190, 230)) * al)
        for a, b, r in zip(ac["a"][i], ac["b"][i], B.R1):
            p, q = P(a), P(b)
            if min(p[2], q[2]) > .3: L.append(((p[2] + q[2]) / 2, "cap", pt(p), pt(q), max(1, int(2 * r * float(ac["s"][i] if "s" in ac else 1) * 1920 * s["cam"]["lens"][i] / 36 / p[2] * k)), c))
        t = ac["fr"]; 
        if "hat" in ac: h = t["H"][i] + t["hu"][i] * .2; L.append((P(h)[2] - .1, "cap", pt(P(h)), pt(P(h + t["hu"][i] * .15)), int(.2 * 700 * k), (10, 10, 10)))
        nose = t["H"][i] + t["hf"][i] * .19; q = P(nose); 
        if P(t["H"][i])[2] > q[2]: L.append((q[2] - .12, "cap", pt(q), pt(q), 2, (255, 255, 255)))
    for o in s["props"]:
        if not o["vis"][i] or o["kind"] not in SZ:
            if o["kind"].startswith("cone"): q = P(o["p"][i]); L.append((q[2] - .1, "cap", pt(q), pt(P(o["p"][i] + [0, 0, .2])), int(.07 * 700 * k), (60, 60, 230)))
            continue
        w, h, t = np.array(SZ[o["kind"]]) / 2 * o["s"]; R = Ro.from_quat(o["q"][i][[1, 2, 3, 0]]).as_matrix(); c = o["p"][i]; gl = s["glow"][i] if o["kind"] == "phone" else 0
        for zz, col in ((t, tuple(int(v) for v in np.array((60, 40, 30)) + np.array((195, 170, 130)) * gl) if "phone" in o["kind"] else (200, 210, 220)), (-t, (12, 12, 12) if "phone" in o["kind"] else (90, 110, 130))):
            n = R[:, 2] * np.sign(zz); 
            if n @ (s["cam"]["loc"][i] - c) > 0: poly([c + R @ np.array([a * w, b * h, zz]) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], col, -.05)
    for q in sorted(L, key=lambda x: -x[0]):
        if q[1] == "poly": cv2.fillPoly(im, [np.array(q[2], np.int32)], q[3], cv2.LINE_AA, 4)
        else: cv2.line(im, q[2], q[3], tuple(v // 2 for v in q[5]), q[4] + 2, cv2.LINE_AA, 4); cv2.line(im, q[2], q[3], q[5], max(q[4] - 1, 1), cv2.LINE_AA, 4)
    for yy in (280, 390, 570): cv2.line(im, (0, int(yy * k)), (6, int(yy * k)), (255, 255, 255), 1)
    cv2.putText(im, f"{f}  M{V.missed(f)} A{V.answered(f)}", (4, 14), 0, .42, (255, 255, 255), 1); return im
if __name__ == "__main__":
    if sys.argv[1].endswith(".mp4"):
        import subprocess; W = 360; e = subprocess.Popen(f"ffmpeg -y -loglevel error -f rawvideo -pix_fmt bgr24 -s {W}x{W*16//9} -r 30 -i - -pix_fmt yuv420p {sys.argv[1]}".split(), stdin=subprocess.PIPE); [e.stdin.write(draw(f, W).tobytes()) for f in range(1, 811)]; e.stdin.close(); e.wait()
    else:
        c, W = int(sys.argv[2]), int(sys.argv[3]); fr = []
        for x in sys.argv[4:]:
            q = [int(v) for v in x.split(":")]; fr += q if len(q) == 1 else list(range(q[0], q[1] + 1, q[2] if len(q) > 2 else 1))
        I = [draw(f, W) for f in fr]
        while len(I) % c: I.append(I[0] * 0)
        cv2.imwrite(sys.argv[1], np.vstack([np.hstack(I[j:j + c]) for j in range(0, len(I), c)]))
