"""Workbench contact sheets for V4:  python v4_sheet.py <out.jpg> cols t0:t1:dt [t0:t1:dt ...]"""
import sys, os, json, bpy
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__))
D = os.path.join(HERE, "out", "v4")
out, cols = sys.argv[1], int(sys.argv[2])
bpy.ops.wm.open_mainfile(filepath=os.path.join(D, "v4.blend"))
sc = bpy.context.scene
sc.timeline_markers.clear()
meta = json.load(open(os.path.join(D, "shots.json")))
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light = 'STUDIO'; sh.color_type = 'OBJECT'; sh.show_shadows = True; sh.show_cavity = True
COL = {"max": (1, .75, .3, 1), "ana": (.35, .75, 1, 1), "ben": (.4, .9, .5, 1), "cal": (.9, .5, 1, 1),
       "dee": (1, .55, .45, 1), "eli": (.95, .95, .4, 1)}
for o in sc.objects:
    n = o.name.split("_")
    if n[0] == "he": o.color = COL[n[1]] if n[2] != "heart" else (1, 0, 0, 1)
    elif n[0] == "scarf": o.color = (.75, .03, .05, 1) if n[2] == "canopy" else (.05, .03, .03, 1)
    elif o.name == "set_ground": o.color = (.25, .27, .32, 1)
    elif o.name in ("set_bench", "set_lamp"): o.color = (.45, .35, .25, 1)
    else: o.color = (.33, .38, .5, 1)
W, H = 270, 480
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.display.render_aa = '5'
if hasattr(sc.render.image_settings, 'media_type'):
    sc.render.image_settings.media_type = 'IMAGE'
sc.render.image_settings.file_format = 'JPEG'
sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
ims = []
tmp = os.path.join(D, f"_tmp_{os.getpid()}.jpg")
for a in sys.argv[3:]:
    t0, t1, dt = map(float, a.split(":"))
    t = t0
    while t < t1 - 1e-6:
        f = min(int(round(t * meta["fps"])) + 1, meta["nf"])
        s = [q for q in meta["shots"] if q["t0"] - 0.01 <= (f - 1) / meta["fps"]][-1]
        sc.camera = bpy.data.objects[s["cam"]]
        sc.frame_set(f); sc.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        im = Image.open(tmp).convert("RGB")
        ImageDraw.Draw(im).text((6, 4), f"{s['name']} {t:.2f}", fill=(255, 255, 0))
        ims.append(im.copy()); t += dt
os.remove(tmp)
rows = -(-len(ims) // cols)
sheet = Image.new("RGB", (W * cols, H * rows))
for i, im in enumerate(ims):
    sheet.paste(im, (W * (i % cols), H * (i // cols)))
sheet.save(out, quality=88)
print("sheet", out, sheet.size, len(ims))
