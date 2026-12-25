"""python film3_patch.py OUT --frames ...   like film3_render.py, but only the square around the phones (hand kept behind the glass); the rest of the picture is black.
box(f) gives the square, film3_patch_paste.py lays it into the finished frame."""
import sys, os, argparse, time, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import film3_missed_calls as V
W, H, MARG = 1080, 1920, 70


def box(f):
    u, sh, i = V.where(f); P = []
    if u == 9:                               # the whole inside of the window: both figures and every shadow they throw
        x0, x1, z0, z1 = V.WIN; q = np.array([V.project(sh, i, (x, V.YF, z))[:2] for x in (x0, x1) for z in (z0, z1)]); a, b = q.min(0) - 60, q.max(0) + 60; return [int(max(a[0], 0)), int(max(a[1], 0)), int(min(b[0], W)), int(min(b[1], H))]
    for p in sh["props"]:
        if p["kind"] != "phone" or not p["vis"][i]: continue
        for j in (max(i - 1, 0), i, min(i + 1, sh["n"] - 1)): P.append(V.project(sh, i, p["p"][j])[:2])
    P = np.array(P); d = V.project(sh, i, sh["props"][[q["kind"] for q in sh["props"]].index("phone")]["p"][i])[2]; r = .15 * W * 60 / 36 * (H / W) / d + MARG
    a, b = P.min(0) - r, P.max(0) + r; return [int(max(a[0], 0)), int(max(a[1], 0)), int(min(b[0], W)), int(min(b[1], H))]


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("out"); ap.add_argument("--frames", required=True); ap.add_argument("--spp", type=int, default=24); ap.add_argument("--scale", type=float, default=1.0); ap.add_argument("--threads", type=int, default=0); a = ap.parse_args()
    import film3_stage as G, OpenEXR
    fr = []
    for p in a.frames.split(","):
        q = [int(v) for v in p.split(":")]; fr += q if len(q) == 1 else list(range(q[0], q[1] + 1))
    os.makedirs(a.out, exist_ok=True); st = G.Stage(a.spp, (W, H)); r = st.sc.render; r.use_border = r.use_crop_to_border = True; cur = None
    if a.threads: r.threads_mode = 'FIXED'; r.threads = a.threads
    for f in fr:
        t0 = time.time(); u, sh, i = V.where(f); x0, y0, x1, y1 = box(f)
        if u != cur: st.begin(sh); cur = u
        o = G.bpy.data.objects["set_drawing"]; o.scale.x, o.location.x = (-1, 2 * 3.72) if u == 9 else (1, 0)          # the grown-up of the drawing hangs on the old one's side
        if u == 7:                       # a dead phone: no street lamp flashing over it while it drops
            for m in ("phone_body", "phone_back"):
                for nd in G.bpy.data.materials[m].node_tree.nodes:
                    if nd.type == 'BSDF_PRINCIPLED': nd.inputs["Metallic"].default_value = 0; nd.inputs["Coat Weight"].default_value = 0; nd.inputs["Roughness"].default_value = .6; nd.inputs["Specular IOR Level"].default_value = .05
        r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0 / W, x1 / W, 1 - y1 / H, 1 - y0 / H; st.frame(i); r.filepath = f"{a.out}/_{f:04d}.exr"; G.bpy.ops.render.render(write_still=True); c, z = G.read_exr(r.filepath); os.remove(r.filepath)
        h, w = z.shape; assert abs(h - (y1 - y0)) < 3 and abs(w - (x1 - x0)) < 3, (z.shape, box(f)); C = np.zeros((H, W, 3), np.float16); Z = np.full((H, W), 60.0, np.float32); h, w = min(h, H - y0), min(w, W - x0); C[y0:y0 + h, x0:x0 + w] = c[:h, :w]; Z[y0:y0 + h, x0:x0 + w] = z[:h, :w]
        OpenEXR.File({"compression": OpenEXR.ZIP_COMPRESSION, "type": OpenEXR.scanlineimage}, {"RGB": C, "Z": Z}).write(f"{a.out}/{f:04d}.exr"); print("frame", f, u, round(time.time() - t0, 1), flush=True)
