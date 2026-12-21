"""Framing report per shot: which characters are in frame, head size and the
head's margin to the frame edges (in head radii), sampled every few frames.
usage: python v2_frame.py out/v2/v2.blend [step]"""
import sys, os, json, bpy, numpy as np
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as w2c
blend = sys.argv[1]; step = int(sys.argv[2]) if len(sys.argv) > 2 else 6
bpy.ops.wm.open_mainfile(filepath=blend)
sc = bpy.context.scene
meta = json.load(open(os.path.join(os.path.dirname(blend), "shots.json")))
fps = meta["fps"]; sc.timeline_markers.clear()
names = sorted({n.split("_")[0] for n in meta["chars"]})
for s in meta["shots"]:
    cam = bpy.data.objects[s["cam"]]
    vf = cam.data.view_frame(scene=sc)
    hw = max(abs(c.x) for c in vf) / abs(vf[0].z); hh = max(abs(c.y) for c in vf) / abs(vf[0].z)
    fa, fb = int(round(s["t0"] * fps)) + 1, int(round(s["t1"] * fps))
    print(f"== {s['name']} f{fa}-{fb} ({s['t0']:.2f}-{s['t1']:.2f})  cam {cam.data.lens:.0f}mm")
    for f in list(range(fa, fb + 1, step)) + [fb]:
        sc.frame_set(f)
        row = []
        for nm in names:
            h = bpy.data.objects.get(nm + "_head")
            if h is None or h.hide_render:
                continue
            P = h.matrix_world.translation
            v = w2c(sc, cam, P)
            if v.z <= 0:
                continue
            rx = 0.2 / (v.z * 2 * hw); ry = 0.2 / (v.z * 2 * hh)
            m = min((v.x) / rx, (1 - v.x) / rx, v.y / ry, (1 - v.y) / ry)   # margin in head radii (from centre)
            ins = 0 < v.x < 1 and 0 < v.y < 1
            if m > -1:
                row.append(f"{nm}:({v.x:.2f},{1-v.y:.2f}) r{ry*1280:.0f}px m{m:.1f}")
        print(f"  f{f:4d} " + " | ".join(row))
