"""Fast coloured Workbench preview (body colour follows the key_material "alive" track).
usage: python v2_prev.py <blend> <outdir> <frames a-b:step | f1,f2,..> [WxH]"""
import sys, os, json, bpy, numpy as np
blend, outdir, sel = sys.argv[1:4]
W, H = map(int, (sys.argv[4] if len(sys.argv) > 4 else "270x480").split("x"))
os.makedirs(outdir, exist_ok=True)
meta = json.load(open(os.path.join(os.path.dirname(blend), "shots.json"))); fps = meta["fps"]
bpy.ops.wm.open_mainfile(filepath=blend)
for o in [o for o in bpy.data.objects if o.get("v2name")]:
    o.name = o["v2name"]
sc = bpy.context.scene; sc.timeline_markers.clear()
if "-" in sel:
    r, st = (sel.split(":") + ["1"])[:2]; a, b = map(int, r.split("-")); fr = list(range(a, b + 1, int(st)))
else:
    fr = [int(x) for x in sel.split(",")]
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'OBJECT'; sh.show_shadows = False
sc.display.render_aa = '5'
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
if hasattr(sc.render.image_settings, "media_type"):
    sc.render.image_settings.media_type = 'IMAGE'
sc.render.image_settings.file_format = 'JPEG'
sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
COL = {"ground": (.10, .13, .20), "wall": (.30, .14, .16), "bench": (.35, .22, .12), "shelter": (.12, .25, .38), "advert": (1, .45, .25),
       "stoop": (.34, .22, .24), "iron": (.05, .05, .09), "lamp": (.7, .5, .2), "neon": (1, .3, .7), "glass": (.2, .35, .5)}
for o in sc.objects:
    if o.name.startswith("set_"):
        k = o.name[4:]
        o.color = (*next((v for n, v in COL.items() if k.startswith(n)), (.22, .20, .30)), 1)
chars = [o for o in bpy.data.objects if o.get("v2name")]
glow = {n[5:]: bpy.data.objects[n] for n in meta["glow"] if n.startswith("glow_")}
heart = {n[7:]: bpy.data.objects[n] for n in meta["glow"] if n.startswith("heartL_")}
for f in fr:
    s = next(x for x in meta["shots"] if round(x["t0"] * fps) + 1 <= f <= round(x["t1"] * fps))
    sc.camera = bpy.data.objects[s["cam"]]
    sc.frame_set(f)
    for o in chars:
        c = o.name.split("_")[0]; h = min(1, heart[c].data.energy / 6.0)
        L = meta["life"][c]; T = [k[0] for k in L]; t = (f - 1) / fps
        g = float(np.interp(t, T, [k[1] for k in L])); e = float(np.interp(t, T, [k[2] for k in L])) / 0.55
        if o.name.endswith("_heart"):
            o.color = (.08 + .92 * h, .02, .04, 1)
        else:
            k = 0.62 + 0.38 * e if g > .5 else 1.0
            o.color = ((.16 + .84 * g) * k, (.24 + .58 * g) * k, (.55 - .05 * g) * k, 1)
    sc.render.filepath = os.path.join(outdir, f"{f:04d}.jpg")
    bpy.ops.render.render(write_still=True)
