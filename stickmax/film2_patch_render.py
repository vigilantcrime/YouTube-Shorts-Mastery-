"""Draws only the changed part of every frame: python film2_patch_render.py OUT --frames 1:10 --spp 24"""
import sys, os, argparse, time, json
ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--frames", required=True); ap.add_argument("--spp", type=int, default=24); ap.add_argument("--scale", type=float, default=1.0); ap.add_argument("--threads", type=int, default=0); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.makedirs(a.out, exist_ok=True)
import stage_film2 as G, film2_sorrys as V
RECT = json.load(open(f"{HERE}/farm/film2_rects.json")); fr = []
for p in a.frames.split(","):
    q = list(map(int, p.split(":"))); fr += q if len(q) == 1 else range(q[0], q[1] + 1)
st = G.Stage(a.spp, (1080, 1920)); r = st.sc.render; r.use_border = r.use_crop_to_border = True; cur = None
if a.threads: r.threads_mode = 'FIXED'; r.threads = a.threads
for f in fr:
    if str(f) not in RECT: continue
    u = next(k for k, (x, y) in V.RANGE.items() if x <= f <= y); sh = V.unit(u)
    if u != cur: st.begin(sh); cur = u
    t = time.time(); st.frame(f - V.RANGE[u][0] + sh.get("off", 0)); x0, y0, x1, y1 = RECT[str(f)]
    r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = (x0 + .01) / 1080, min((x1 + .01) / 1080, 1), (1920 - y1 + .01) / 1920, min((1920 - y0 + .01) / 1920, 1)
    r.filepath = f"{a.out}/t{f:04d}.exr"; G.bpy.ops.render.render(write_still=True); os.replace(r.filepath, f"{a.out}/{f:04d}_0.exr"); print("frame", f, round(time.time() - t, 1), flush=True)
