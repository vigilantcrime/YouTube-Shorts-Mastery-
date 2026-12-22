"""Umbrella vs set geometry (railings, stoop, lamps, facades), every frame: python3 v3_umb_qa.py"""
import os, bpy
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.open_mainfile(filepath=os.path.join(HERE, "out/v3/v3.blend"))
sc = bpy.context.scene
def tree(o):
    return BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])
sc.frame_set(1)
sets = {o.name: tree(o) for o in sc.objects if o.type == 'MESH' and o.name.startswith("set_") and o.data.polygons}
hits = {}
for f in range(1, sc.frame_end + 1):
    sc.frame_set(f)
    for n in ("him_umb", "she_umb"):
        o = bpy.data.objects[n]
        if o.scale[0] < 0.01:
            continue
        t = tree(o)
        for sn, st in sets.items():
            if t.overlap(st):
                hits.setdefault((n, sn), []).append(f)
print("UMBRELLA vs SET:", "clean" if not hits else {k: (v[0], v[-1], len(v)) for k, v in hits.items()}, f"({len(sets)} set meshes)")
