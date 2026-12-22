"""Cycles render of a baked episode with the hybrid differential method.

usage: python render_ep.py <blend> [--shots s01_wide,s02_her] [--frames 1,50] [--step N]
                           [--spp 16] [--plate-spp 128] [--res 720x1280]

Per shot:   plate(s) + ground-only pass(es), one per light state
Per frame:  R1 (characters + receivers) inside an automatic border, border QA,
            composite -> <dir>/lin/<frame>.exr  (linear, half float)
"""
import sys, os, json, time, math, argparse
import numpy as np
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import set3d as S, render3d as R
from frame_ranges import shot_frames

ap = argparse.ArgumentParser()
ap.add_argument("blend")
ap.add_argument("--shots", default="")
ap.add_argument("--frames", default="")
ap.add_argument("--step", type=int, default=1)
ap.add_argument("--pick", default="", help="only these frames, e.g. 25,520,875 (stills)")
ap.add_argument("--spp", type=int, default=16)
ap.add_argument("--plate-spp", type=int, default=128)
ap.add_argument("--res", default="720x1280")
ap.add_argument("--char-scale", type=float, default=1.0,
                help="size of the moving-character passes relative to --res (sets stay at full size)")
ap.add_argument("--force", action="store_true")
args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])

D = os.path.dirname(os.path.abspath(args.blend))
meta = json.load(open(os.path.join(D, "shots.json")))
fps = meta["fps"]
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args.blend))
sc = bpy.context.scene
sc.timeline_markers.clear()
print("light-linked glow lights:", R.link_glow_lights())
W, H = map(int, args.res.split("x"))
S.render_setup((W, H), spp=args.spp)
sc.cycles.adaptive_threshold = 0.03
sc.cycles.transparent_max_bounces = 4; sc.cycles.transmission_bounces = 4; sc.cycles.max_bounces = 5
if sc.cycles.use_denoising:
    sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
TMP = os.path.join(D, "passes"); LIN = os.path.join(D, "lin")
os.makedirs(TMP, exist_ok=True); os.makedirs(LIN, exist_ok=True)

ob = bpy.data.objects
_listed = set(meta.get("chars", []))      # moving props outside the naming scheme
chars = [o for o in sc.objects if o.type == 'MESH' and (o.name in _listed or
         o.name.split("_")[0] in ("he", "she", "him", "scarf"))]
char_names = [o.name for o in chars]
glow = [ob[n] for n in meta["glow"]]
casters_all = [o for o in sc.objects if o.type == 'MESH' and (o.name.startswith("set_wall") or
               o.name in ("set_trim", "set_frame", "set_door", "set_room", "set_bulb"))]
def shadow_proxy():
    """One box per house block standing in for the detailed facades in the
    per-frame passes (shadow rays only)."""
    import bmesh
    if "proxy_bldg" in ob:
        return ob["proxy_bldg"]
    me = bpy.data.meshes.new("proxy_bldg"); bm = bmesh.new()
    top = S.FLOOR0 + S.NFLOOR * S.FH + 0.6
    m = bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(140.0, 16.0, top), verts=bm.verts)
    bmesh.ops.translate(bm, vec=(0.0, S.YF + 8.0 + 0.02, top / 2), verts=bm.verts)
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new("proxy_bldg", me)
    sc.collection.objects.link(o)
    return o


PROXY = None if meta.get("open_air") else shadow_proxy()     # open_air: no street, no house fronts
NEAR_SETS = {
    "bus": ["set_ground", "set_bench", "set_shelter"],      # set_glass = house windows only
    "stoop": ["set_ground", "set_stoop", "set_iron"],
}


def receivers_for(shot):
    # which set pieces the characters touch / light in this shot.
    # An episode can list them per shot in shots.json: "receivers": ["set_ground", ...]
    if "receivers" in shot:
        return [ob[n] for n in shot["receivers"] if n in ob]
    if shot["name"].startswith(("s08", "s09b")):
        return [ob[n] for n in NEAR_SETS["stoop"]]
    if shot["name"].startswith("s09"):
        return [ob[n] for n in NEAR_SETS["bus"] + ["set_stoop", "set_iron"]]
    return [ob[n] for n in NEAR_SETS["bus"]]


# ---------------------------------------------------------------- light state per frame
sun = ob.get("sun")
def _fcurves(ad):
    """All F-curves of an animation_data (Blender 5 layered actions)."""
    if not ad or not ad.action:
        return []
    if not hasattr(ad.action, "layers"):
        return list(ad.action.fcurves)
    out = []
    for layer in ad.action.layers:
        for strip in layer.strips:
            for cb in strip.channelbags:
                out.extend(cb.fcurves)
    return out


def _sun_max():
    if not sun:
        return 1.0
    ad = sun.data.animation_data
    vals = [k.co[1] for fc in _fcurves(ad) for k in fc.keyframe_points]
    return max(vals + [float(sun.data.energy), 1e-6])
SUN_MAX = _sun_max()
def sun_w(f):
    sc.frame_set(f)
    return float(sun.data.energy) / SUN_MAX if sun else 0.0


def glow_energy(f):
    sc.frame_set(f)
    return {o.name: float(o.data.energy) for o in glow}


def write_exr(path, rgb):
    import OpenEXR
    rgb = rgb.astype(np.float16)
    hdr = {"compression": OpenEXR.ZIP_COMPRESSION, "type": OpenEXR.scanlineimage}
    ch = {"R": rgb[..., 0].copy(), "G": rgb[..., 1].copy(), "B": rgb[..., 2].copy()}
    with OpenEXR.File(hdr, ch) as f:
        f.write(path)


def set_res(scale):
    """1.0: plates.  args.char_scale: G0 and per-frame character passes."""
    sc.render.resolution_x, sc.render.resolution_y = int(round(W * scale)), int(round(H * scale))


CW, CH = int(round(W * args.char_scale)), int(round(H * args.char_scale))


def wide(shot, on):
    """a travelling shot gets a larger plate (same lens, more picture around it)"""
    px, py = shot.get("pad", (0, 0))
    if not (px or py):
        return
    cd = sc.camera.data; k = W / 1080.0; w, h = W + 2 * int(px * k), H + 2 * int(py * k)
    cd.sensor_fit = 'VERTICAL'; cd.sensor_height = 36.0 * ((h / H) if on else 1.0)
    sc.render.resolution_x, sc.render.resolution_y = (w, h) if on else (W, H)


def pan(shot, img, f):
    """the part of the larger plate that this frame looks at"""
    px, py = shot.get("pad", (0, 0))
    if not (px or py):
        return img
    import cv2
    k = W / 1080.0; dx, dy = shot["pan"][f - int(round(shot["t0"] * fps)) - 1]
    m = np.array([[1, 0, int(px * k) + dx * k], [0, 1, int(py * k) + dy * k]], np.float32)
    return cv2.warpAffine(img, m, (W, H), flags=cv2.INTER_LINEAR | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)


def plate_set(shot, receivers, frame, tag, force=False):
    occ = [o for o in (ob.get("set_lamp"),) if o is not None and o not in receivers]
    # stoops / railings stay real shadow casters near the characters; facades -> proxy
    cast = [o for o in (ob.get("set_stoop"), ob.get("set_iron")) if o is not None and o not in receivers]
    ps = R.Passes(sc, chars, receivers, occ, extra_lights=glow, casters=cast, proxies=[PROXY] if PROXY else [])
    ps.dark_sky = bool(meta.get("open_air"))
    pp = os.path.join(TMP, f"{shot['name']}_{tag}_plate.exr")
    gp = os.path.join(TMP, f"{shot['name']}_{tag}_g0.exr")
    if force or not os.path.exists(pp):
        t = time.time(); set_res(1.0); wide(shot, True); ps.plate(pp, args.plate_spp, frame); wide(shot, False); print(f"  plate {tag} {time.time()-t:.0f}s", flush=True)
    if force or not os.path.exists(gp):
        t = time.time(); set_res(args.char_scale); ps.g0(gp, max(32, args.spp * 2), frame); print(f"  g0    {tag} {time.time()-t:.0f}s", flush=True)
    p, _, _ = R.combined(pp); g, _, _ = R.combined(gp)
    return ps, p[..., :3], g[..., :3]


if args.shots:
    shot_frames(meta, args.shots)  # reject typos and non-contiguous farm ranges
only = set(args.shots.split(",")) if args.shots else None
pick = set(map(int, args.pick.split(","))) if args.pick else None
fr_lim = tuple(map(int, args.frames.split(","))) if args.frames else None
log = []
T0 = time.time()
for shot in meta["shots"]:
    if only and shot["name"] not in only:
        continue
    cam = ob[shot["cam"]]
    sc.camera = cam
    fa, fb = int(round(shot["t0"] * fps)) + 1, int(round(shot["t1"] * fps))
    sa, sb = fa, fb                      # whole shot: light states are decided on it, so
    if fr_lim:                           # machines rendering parts of one shot agree
        fa, fb = max(fa, fr_lim[0]), min(fb, fr_lim[1])
        if fa > fb:
            continue
    if pick and not any(fa <= f <= fb for f in pick):
        continue
    print(f"== {shot['name']} frames {fa}-{fb}", flush=True)
    rec = receivers_for(shot)
    fr_all = list(range(sa, sb + 1))
    ws = [sun_w(f) for f in fr_all]
    states = [("A", sa, ws[0])]
    if max(ws) - min(ws) > 0.01:
        # light is additive in the sun weight: plates at the darkest and brightest
        # frames of this shot, blended per frame by its weight
        f0 = fr_all[int(np.argmin(ws))]
        f1 = fr_all[int(np.argmax(ws))]
        states = [("storm", f0, sun_w(f0)), ("sun", f1, sun_w(f1))]
    passes = {}
    for tag, f, w in states:
        ps, p, g = plate_set(shot, rec, f, tag, args.force)
        passes[tag] = (p, g, w)
    for f in range(fa, fb + 1, args.step):
        if pick and f not in pick:
            continue
        out = os.path.join(LIN, f"{f:04d}.exr")
        if os.path.exists(out) and not args.force:
            continue
        t = time.time(); set_res(args.char_scale)
        # plate / g0 for this frame's light state (light is additive -> blend)
        if len(states) == 1:
            p, g, _ = passes["A"]
        else:
            w = sun_w(f)
            (pa, ga, wa), (pb, gb, wb) = passes["storm"], passes["sun"]
            u = float(np.clip((w - wa) / max(wb - wa, 1e-6), 0, 1))
            p, g = pa * (1 - u) + pb * u, ga * (1 - u) + gb * u
        p = pan(shot, p, f)
        en = glow_energy(f)
        sc.frame_set(f)
        dg = bpy.context.evaluated_depsgraph_get()
        spill = []
        for o in glow:
            if en[o.name] > 0.5:
                rad = 1.3 if o.name.startswith("glow_") else 0.5
                spill.append((o.evaluated_get(dg).matrix_world.translation.copy(), rad))
        ps.prep_r1(f)                         # characters visible as in R1 (plate/G0 hid them)
        vis = [o for o in chars if not o.hide_render]
        pad = int(48 * CW / 720)               # same framing at any resolution
        for attempt in range(3):
            b = R.char_border(sc, vis, ground_z=() if meta.get("open_air") else (0.0, 0.15), frame=f, pad_px=pad, spill=spill)
            if b is not None and (b[1] - b[0]) * (b[3] - b[2]) > 0.62:
                b = None                               # nearly full frame anyway
            rp = os.path.join(TMP, "r1.exr")
            ps.r1(rp, f, args.spp, b if b is not None else (0, 1, 0, 1))
            img, a, valid = R.composite(p, g, rp, char_names, border=b, feather_px=int(36 * CW / 720))
            if b is None:
                break
            # border QA: character coverage must not touch an inner border edge
            x0, x1, y0, y1 = b
            c0, c1 = int(round(x0 * CW)), int(round(x1 * CW))
            r0, r1 = int(round((1 - y1) * CH)), int(round((1 - y0) * CH))
            touch = 0.0
            if c0 > 0: touch = max(touch, a[r0:r1, c0:c0 + 3].max())
            if c1 < CW: touch = max(touch, a[r0:r1, c1 - 3:c1].max())
            if r0 > 0: touch = max(touch, a[r0:r0 + 3, c0:c1].max())
            if r1 < CH: touch = max(touch, a[r1 - 3:r1, c0:c1].max())
            if touch < 0.01:
                break
            print(f"   f{f}: character touches border edge ({touch:.2f}) -> re-render with more padding", flush=True)
            pad *= 2
        write_exr(out, img)
        dt = time.time() - t
        area = 1.0 if b is None else (b[1] - b[0]) * (b[3] - b[2])
        log.append(dict(f=f, s=dt, area=area))
        print(f"   f{f} {dt:.1f}s border {area:.2f}", flush=True)
json.dump(log, open(os.path.join(D, f"render_log_{int(T0)}.json"), "w"))
print(f"done in {time.time() - T0:.0f}s")
