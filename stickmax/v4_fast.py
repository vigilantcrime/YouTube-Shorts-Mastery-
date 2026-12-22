"""Fast 2D stick preview of V4 (projected capsules, no renderer) + joint-speed check.
python v4_fast.py <out.jpg> cols t0:t1:dt ..."""
import sys, os, json, bpy, numpy as np, math
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "out", "v4")
bpy.ops.wm.open_mainfile(filepath=os.path.join(D, "v4.blend"))
sc = bpy.context.scene; sc.timeline_markers.clear()
for o in sc.objects:                       # only transforms matter
    if o.type == 'MESH' and o.name.startswith("set_") and o.name not in ("set_bench", "set_lamp", "set_shelter"): o.hide_viewport = True
meta = json.load(open(os.path.join(D, "shots.json"))); fps = meta["fps"]
COL = {"max": (255, 190, 80), "ana": (90, 190, 255), "ben": (100, 230, 130), "cal": (230, 130, 255), "dee": (255, 140, 115), "eli": (240, 240, 100)}
parts = []
for o in sc.objects:
    if o.type == 'MESH' and o.name.startswith("he_"):
        bb = np.array([c[:] for c in o.bound_box]); lo, hi = bb.min(0), bb.max(0); c = (lo + hi) / 2; e = (hi - lo) / 2
        k = int(np.argmax(e)); r = float(np.sort(e)[:2].max()) if k != 0 else float(np.sort(e)[1])
        a = c.copy(); b = c.copy(); a[k] -= max(e[k] - r, 0); b[k] += max(e[k] - r, 0)
        parts.append((o, o.name.split("_")[1], o.name.split("_")[2], a, b, r))
can = bpy.data.objects["scarf_umb_canopy"]; Vc = np.array([v.co[:] for v in can.data.vertices]); Fc = [tuple(p.vertices) for p in can.data.polygons]
SHAFT = np.array([[0, 0, -.075], [0, 0, .9]]); HK = np.array([[0.042 - .042 * math.cos(a), 0, -.075 - .042 * math.sin(a)] for a in np.linspace(0, 3.4, 8)])
bpts = [(np.array(p), np.array(q)) for p, q in (((9, .97, .57), (11, .97, .57)), ((9, 1.4, .57), (11, 1.4, .57)), ((9, 1.43, .85), (11, 1.43, .85)), ((7, .65, .15), (7, .65, 4)), ((2.4, 1.2, .15), (2.4, 1.2, 2.45)), ((5.6, 1.2, .15), (5.6, 1.2, 2.45)), ((2.2, 1.05, 2.45), (5.8, 1.05, 2.45)), ((-40, .2, .15), (40, .2, .15)))]
W, H = 225, 400
def frame(t):
    f = min(int(round(t * fps)) + 1, meta["nf"]); s = [q for q in meta["shots"] if q["t0"] - .01 <= (f - 1) / fps][-1]
    sc.frame_set(f); cam = bpy.data.objects[s["cam"]]; Mi = np.linalg.inv(np.array(cam.matrix_world)); L = cam.data.lens / 36 * H
    def pr(p): q = Mi[:3, :3] @ p + Mi[:3, 3]; return (W / 2 + L * q[0] / -q[2], H / 2 - L * q[1] / -q[2], -q[2])
    im = Image.new("RGB", (W, H), (28, 34, 58)); d = ImageDraw.Draw(im); items = []
    for p, q in bpts:
        P, Q = pr(p), pr(q)
        if P[2] > .2 and Q[2] > .2: d.line([P[:2], Q[:2]], fill=(90, 95, 120), width=2)
    for o, n, pn, a, b, r in parts:
        M = np.array(o.matrix_world); A, B = pr(M[:3, :3] @ a + M[:3, 3]), pr(M[:3, :3] @ b + M[:3, 3])
        if min(A[2], B[2]) < .2: continue
        items.append(((A[2] + B[2]) / 2 - (.15 if pn == "heart" else 0), "c", A, B, r * L / ((A[2] + B[2]) / 2), (230, 20, 30) if pn == "heart" else COL[n], pn))
    M = np.array(can.matrix_world); Vw = Vc @ M[:3, :3].T + M[:3, 3]; Pv = [pr(v) for v in Vw]
    for fc in Fc[::1]:
        z = np.mean([Pv[i][2] for i in fc])
        if z > .2: items.append((z, "p", [Pv[i][:2] for i in fc]))
    sh = [pr(M[:3, :3] @ p + M[:3, 3]) for p in SHAFT]; hk = [pr(M[:3, :3] @ p + M[:3, 3]) for p in HK]
    items.append(((sh[0][2]), "l", [p[:2] for p in sh], 2)); items.append((hk[0][2], "l", [p[:2] for p in hk], 4))
    for it in sorted(items, key=lambda x: -x[0]):
        if it[1] == "c":
            _, _, A, B, r, c, pn = it; dk = tuple(int(v * .45) for v in c)
            for rr, cc in ((r + 1, dk), (r, c)):
                d.line([A[:2], B[:2]], fill=cc, width=max(1, int(2 * rr)))
                for P in (A, B): d.ellipse([P[0] - rr, P[1] - rr, P[0] + rr, P[1] + rr], fill=cc)
        elif it[1] == "p": d.polygon(it[2], fill=(170, 20, 30), outline=(120, 10, 20))
        else: d.line(it[2], fill=(15, 10, 10), width=it[3])
    d.text((4, 3), f"{s['name']} {t:.2f}", fill=(255, 255, 0)); return im
if __name__ == "__main__":
    out, cols = sys.argv[1], int(sys.argv[2]); ims = []
    for a in sys.argv[3:]:
        t0, t1, dt = map(float, a.split(":")); ims += [frame(t) for t in np.arange(t0, t1 - 1e-6, dt)]
    rows = -(-len(ims) // cols); sh = Image.new("RGB", (W * cols, H * rows))
    for i, im in enumerate(ims): sh.paste(im, (W * (i % cols), H * (i // cols)))
    sh.save(out, quality=88); print(sh.size, len(ims))
