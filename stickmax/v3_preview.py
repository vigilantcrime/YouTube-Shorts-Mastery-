"""Workbench contact sheets for V3: python3 v3_preview.py <outdir> <frame> [<frame> ...] [--cols N]"""
import sys, os, json, bpy, cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
out = sys.argv[1]; a = sys.argv[2:]
cols = int(a[a.index("--cols") + 1]) if "--cols" in a else 7
if "--cols" in a:
    a = a[:a.index("--cols")]
fr = []
for x in a:
    if "-" in x:                       # start-end:step
        r, st = x.split(":"); p, q = r.split("-"); fr += list(range(int(p), int(q) + 1, int(st)))
    else:
        fr.append(int(x))
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, "out/v3/v3.blend"))
sc = bpy.context.scene
meta = json.load(open(os.path.join(HERE, "out/v3/shots.json")))
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading
sh.light = 'STUDIO'; sh.color_type = 'MATERIAL'; sh.show_shadows = True
sc.display.render_aa = 'FXAA'
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 270, 480, 100
sc.render.image_settings.media_type = 'IMAGE'; sc.render.image_settings.file_format = 'JPEG'
sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = 0
sc.timeline_markers.clear()
for o in sc.objects:                          # facades are slow in software GL: keep what bodies can touch
    if o.type == 'MESH' and o.name.startswith('set_') and o.name not in ('set_ground', 'set_stoop', 'set_iron', 'set_lamp'):
        o.hide_render = True
os.makedirs(out, exist_ok=True)
tiles = []
for f in fr:
    t = (f - 1) / meta["fps"]
    s = [s for s in meta["shots"] if s["t0"] - 1e-3 <= t][-1]
    sc.camera = bpy.data.objects[s["cam"]]
    sc.frame_set(f)
    p = os.path.join(out, f"{f:04d}.jpg"); sc.render.filepath = p
    bpy.ops.render.render(write_still=True)
    im = cv2.imread(p); cv2.putText(im, f"{s['name']} {t:.2f}", (6, 470), 0, 0.45, (0, 0, 255), 1, cv2.LINE_AA)
    tiles.append(im)
while len(tiles) % cols:
    tiles.append(np.zeros_like(tiles[0]))
sheet = np.vstack([np.hstack(tiles[i:i + cols]) for i in range(0, len(tiles), cols)])
cv2.imwrite(os.path.join(out, "sheet.jpg"), sheet, [cv2.IMWRITE_JPEG_QUALITY, 88])
print("sheet", sheet.shape)
