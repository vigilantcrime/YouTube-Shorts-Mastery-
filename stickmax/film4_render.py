"""python film4_render.py OUT --frames 1:11 --spp 24 --scale 1.0"""
import sys, os, argparse, time
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--frames", required=True); ap.add_argument("--spp", type=int, default=24); ap.add_argument("--scale", type=float, default=1.0)
ap.add_argument("--crop", help="x0,y0,x1,y1 in final pixels"); ap.add_argument("--redo", action="store_true"); ap.add_argument("--threads", type=int, default=0); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import film4_stage as G, film4_year as V
fr = []
for p in a.frames.split(","):
    q = list(map(int, p.split(":"))); fr += q if len(q) == 1 else list(range(q[0], q[1] + 1, q[2] if len(q) > 2 else 1))
os.makedirs(a.out, exist_ok=True); fr = [f for f in fr if a.redo or not os.path.exists(f"{a.out}/{f:04d}.exr")]
if fr:
    t0 = time.time(); st = G.Stage(a.spp, (int(1080 * a.scale), int(1920 * a.scale))); r = st.sc.render
    if a.threads:
        r.threads_mode = 'FIXED'; r.threads = a.threads
    if a.crop:
        x0, y0, x1, y1 = map(float, a.crop.split(",")); r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0 / 1080, x1 / 1080, 1 - y1 / 1920, 1 - y0 / 1920
    cur = None; print("stage", round(time.time() - t0, 1), flush=True)
    for f in fr:
        u, i = V.where(f)
        if u != cur:
            st.begin(V.unit(u)); cur = u; print("unit", u, round(time.time() - t0, 1), flush=True)
        t1 = time.time(); st.frame(i); r.filepath = f"{a.out}/_{f:04d}.exr"; G.bpy.ops.render.render(write_still=True); os.replace(r.filepath, f"{a.out}/{f:04d}.exr"); print("frame", f, round(time.time() - t1, 1), flush=True)
