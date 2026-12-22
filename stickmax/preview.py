"""Fast Workbench preview of every shot (motion check)."""
import sys, os, json, time, bpy
args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
# preview.py <blend> <outdir> <step> [k/n] [f0-f1]   k/n = worker k of n (run n in parallel)
part, nparts = (int(v) for v in args[3].split("/")) if len(args) > 3 else (0, 1)
lo_f, hi_f = (int(v) for v in args[4].split("-")) if len(args) > 4 else (0, 10 ** 9)
blend, outdir, step = args[0], args[1], int(args[2])
os.makedirs(outdir, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=blend)
sc = bpy.context.scene
meta = json.load(open(os.path.join(os.path.dirname(blend), "shots.json")))
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.shading.light = 'STUDIO'
sc.display.shading.color_type = 'OBJECT'
TINT = {"he": (1.0, 0.45, 0.12, 1), "she": (0.2, 0.5, 1.0, 1), "him": (1.0, 0.75, 0.2, 1), "scarf": (0.75, 0.03, 0.06, 1)}
for o in sc.objects:
    if o.type == 'MESH':
        o.color = TINT.get(o.name.split("_")[0], (0.45, 0.47, 0.5, 1))
        if "heart" in o.name:
            o.color = (1, 0.05, 0.1, 1)
sc.display.shading.show_shadows = True
sc.display.render_aa = '5'
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 360, 640, 100
if hasattr(sc.render.image_settings, 'media_type'):
    sc.render.image_settings.media_type = 'IMAGE'
sc.render.image_settings.file_format = 'JPEG'
sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
for o in sc.objects:
    if o.type == 'MESH' and o.name.startswith("set_") and o.name not in ("set_ground", "set_bench", "set_shelter", "set_lamp", "set_stoop"):
        o.hide_render = True
fps = meta["fps"]
t0 = time.time()
for s in meta["shots"]:
    sc.camera = bpy.data.objects[s["cam"]]
    fa, fb = int(round(s["t0"] * fps)) + 1, int(round(s["t1"] * fps))
    for f in range(fa, fb + 1, step):
        if (f // step) % nparts != part or not lo_f <= f <= hi_f:
            continue
        sc.frame_set(f)
        sc.render.filepath = os.path.join(outdir, f"{f:04d}.jpg")
        bpy.ops.render.render(write_still=True)
print("preview", round(time.time() - t0, 1))
