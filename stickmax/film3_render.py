"""python film3_render.py OUT --frames 640,650 --spp 48 --scale 1.0     (brief frame numbers; a unit is chosen by its frames)"""
import sys, os, argparse, time
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--frames", required=True); ap.add_argument("--spp", type=int, default=48); ap.add_argument("--scale", type=float, default=1.0)
ap.add_argument("--crop", help="x0,y0,x1,y1 in final pixels: a 100% piece for inspection"); ap.add_argument("--redo", action="store_true"); ap.add_argument("--threads", type=int, default=0); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import film3_stage as G, film3_missed_calls as V
fr = []
for p in a.frames.split(","):
    q = p.split(":"); s, _, st = (q[0], None, 1) if len(q) == 1 else (q[0], q[1], int(q[2]) if len(q) > 2 else 1)
    fr += [int(s)] if len(q) == 1 else list(range(int(s), int(q[1]) + 1, st))
os.makedirs(a.out, exist_ok=True)
fr = [f for f in fr if a.redo or not os.path.exists(f"{a.out}/{f:04d}.exr")]
if fr:
    t0 = time.time(); st = G.Stage(a.spp, (int(1080 * a.scale), int(1920 * a.scale))); r = st.sc.render
    if a.threads:
        r.threads_mode = 'FIXED'; r.threads = a.threads
    if a.crop:
        x0, y0, x1, y1 = map(float, a.crop.split(",")); r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0 / 1080, x1 / 1080, 1 - y1 / 1920, 1 - y0 / 1920
    cur = None; print("stage", round(time.time() - t0, 1), flush=True)
    for f in fr:
        u = next(k for k, (x, y) in V.RANGE.items() if x <= f <= y); sh = V.unit(u)
        if u != cur:
            st.begin(sh); cur = u; print("unit", u, round(time.time() - t0, 1), flush=True)
        sub = sh["sub"]; i0 = (f - V.RANGE[u][0]) * sub + sh.get('off', 0); t1 = time.time()
        if sub == 1:
            st.frame(i0); r.filepath = f"{a.out}/_{f:04d}.exr"; G.bpy.ops.render.render(write_still=True); os.replace(r.filepath, f"{a.out}/{f:04d}.exr")
        else:
            import numpy as np, OpenEXR
            acc = None
            for j in range(sub):
                st.frame(i0 + j); r.filepath = f"{a.out}/_{f:04d}_{j}.exr"; G.bpy.ops.render.render(write_still=True); rgb, z = G.read_exr(r.filepath); os.remove(r.filepath)
                acc = rgb / sub if acc is None else acc + rgb / sub
            OpenEXR.File({"compression": OpenEXR.ZIP_COMPRESSION, "type": OpenEXR.scanlineimage}, {"RGB": acc.astype("float16"), "Z": z.astype("float32")}).write(f"{a.out}/{f:04d}.exr")
        print("frame", f, round(time.time() - t1, 1), flush=True)
