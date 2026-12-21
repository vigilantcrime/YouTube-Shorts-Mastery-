"""Coloured Workbench contact sheet, straight from the blend.
usage: python v5_sheet.py <out.jpg> <cols> a-b:step[,a-b:step,...] [cam] [width]"""
import sys, os, json, bpy, cv2, numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); D = os.path.join(HERE, "out", "v5")
out, cols, sel = sys.argv[1], int(sys.argv[2]), sys.argv[3]
camname = sys.argv[4] if len(sys.argv) > 4 and sys.argv[4] != "-" else None
W = int(sys.argv[5]) if len(sys.argv) > 5 else 216
bpy.ops.wm.open_mainfile(filepath=os.path.join(D, "v5.blend"))
sc = bpy.context.scene
meta = json.load(open(os.path.join(D, "shots.json"))); fps = meta["fps"]
sc.render.engine = 'BLENDER_WORKBENCH'
sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'OBJECT'; sh.show_shadows = False; sh.show_cavity = True
sc.display.render_aa = '5'
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, W * 16 // 9, 100
sc.render.image_settings.media_type = 'IMAGE'; sc.render.image_settings.file_format = 'JPEG'
sc.view_settings.view_transform = 'Standard'
sc.timeline_markers.clear()
KEEP = ("set_ground", "set_bench", "set_shelter", "set_lamp", "set_stoop", "set_advert")
COL = {"he": (1.0, .72, .42, 1), "she": (1, .62, .66, 1), "him": (.4, .9, .75, 1), "scarf": (.75, .02, .03, 1), "set": (.10, .14, .26, 1)}
for o in sc.objects:
    if o.type != 'MESH': continue
    if o.name.startswith("set_") and o.name not in KEEP: o.hide_render = True
    c = COL.get(o.name.split("_")[0], (.5, .5, .5, 1))
    if o.name == "set_bench": c = (.35, .2, .1, 1)
    if o.name in ("he_cane", "he_canetop"): c = (.25, .10, .04, 1)
    if o.name.endswith("cap"): c = (.25, .12, .06, 1)
    o.color = c
fr = []
for part in sel.split(","):
    r, st = (part.split(":") + ["1"])[:2]; a, b = (r.split("-") + [r])[:2]
    fr += list(range(int(a), int(b) + 1, int(st)))
tmp = os.path.join(D, f"_tmp_{os.getpid()}.jpg"); cells = []
for f in fr:
    s = next((s for s in meta["shots"] if round(s["t0"] * fps) + 1 <= f <= round(s["t1"] * fps)), meta["shots"][-1])
    sc.camera = bpy.data.objects[camname or s["cam"]]
    sc.frame_set(f); sc.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    im = cv2.imread(tmp)
    cv2.putText(im, f"{s['name'][:3]} f{f} {(f-1)/fps:.2f}", (3, im.shape[0] - 5), cv2.FONT_HERSHEY_SIMPLEX, 0.38, (255, 255, 255), 1, cv2.LINE_AA)
    cells.append(cv2.copyMakeBorder(im, 1, 1, 1, 1, cv2.BORDER_CONSTANT, value=(90, 90, 90)))
os.remove(tmp)
while len(cells) % cols: cells.append(np.zeros_like(cells[0]))
cv2.imwrite(out, np.vstack([np.hstack(cells[i:i + cols]) for i in range(0, len(cells), cols)]), [1, 88]); print(out, len(fr))
