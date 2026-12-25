"""Draws only the changed part of every frame: python film4_patch_render.py OUT --frames 41:50 --spp 24 [--scale 1.0]"""
import sys, os, argparse, time, json
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--frames", required=True); ap.add_argument("--spp", type=int, default=24); ap.add_argument("--scale", type=float, default=1.0); ap.add_argument("--threads", type=int, default=0); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.makedirs(a.out, exist_ok=True)
import film4_stage as G, film4_year as V
RECT = json.load(open(f"{HERE}/farm/film4_rects.json")); fr = []
for p in a.frames.split(","):
    q = list(map(int, p.split(":"))); fr += q if len(q) == 1 else range(q[0], q[1] + 1)
fr = [f for f in fr if str(f) in RECT and not all(os.path.exists(f"{a.out}/{f:04d}_{k}.exr") for k in range(len(RECT[str(f)])))]
if fr:
    st = G.Stage(a.spp, (1080, 1920)); r = st.sc.render; r.use_border = r.use_crop_to_border = True; cur = None
    if a.threads:
        r.threads_mode = 'FIXED'; r.threads = a.threads
    for f in fr:
        u, i = V.where(f)
        if u != cur:
            st.begin(V.unit(u)); cur = u
        t = time.time(); st.frame(i)
        for k, (x0, y0, x1, y1) in enumerate(RECT[str(f)]):
            r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = (x0 + .01) / 1080, min((x1 + .01) / 1080, 1), (1920 - y1 + .01) / 1920, min((1920 - y0 + .01) / 1920, 1)
            r.filepath = f"{a.out}/t{f:04d}_{k}.exr"; G.bpy.ops.render.render(write_still=True); os.replace(r.filepath, f"{a.out}/{f:04d}_{k}.exr")
        print("frame", f, round(time.time() - t, 1), flush=True)
