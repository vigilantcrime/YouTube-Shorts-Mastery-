"""Scene QA on a baked .blend + shots.json.  Every body part (and scarf piece)
is reduced to sample spheres along its capsule axis, then per shot / frame:
  1. OCCLUSION  - a visible sample hidden from the shot camera by set geometry
  2. COLLISION  - a sample sphere penetrating set geometry (walls, posts, glass,
                  stoops, bench, lamps)
  3. FRAMING    - a head circle cut by the frame edge
usage: python qa_scene.py <blend> [step]
"""
import sys, os, json, bpy, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from bpy_extras.object_utils import world_to_camera_view as w2c

blend = sys.argv[1]
step = int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2].isdigit() else 2
bpy.ops.wm.open_mainfile(filepath=blend)
sc = bpy.context.scene
meta = json.load(open(os.path.join(os.path.dirname(blend), "shots.json")))
fps = meta["fps"]
sc.timeline_markers.clear()
dg = bpy.context.evaluated_depsgraph_get()

SEE_THROUGH = ("set_glass",)
SIT_OK = {"set_bench": ("torso", "pelvis")} if "--strict" in sys.argv else {"set_bench": ("torso", "thL", "thR", "pelvis")}      # seated contact is intended
TOL = 0.012                                                     # 1.2 cm skin tolerance

# ---------------------------------------------------------------- set BVHs
bvh, aabb = {}, {}
for o in sc.objects:
    if o.type == 'MESH' and o.name.startswith("set_") and o.name != "set_ground":
        oe = o.evaluated_get(dg); me = oe.to_mesh()
        V = [o.matrix_world @ v.co for v in me.vertices]
        P = [tuple(p.vertices) for p in me.polygons]
        if P:
            bvh[o.name] = BVHTree.FromPolygons(V, P)
            a = np.array([v[:] for v in V]); aabb[o.name] = (a.min(0), a.max(0))
        oe.to_mesh_clear()

# ---------------------------------------------------------------- sample spheres per part
def local_samples(ob):
    bb = np.array([c[:] for c in ob.bound_box]); lo, hi = bb.min(0), bb.max(0)
    c = (lo + hi) / 2; e = (hi - lo) / 2
    k = int(np.argmax(e)); others = [i for i in range(3) if i != k]
    r = float(min(e[others]))
    if e[k] - r < 0.01:                       # sphere-like
        return [(Vector(c), r)]
    n = max(2, int(np.ceil((e[k] - r) * 2 / (r * 0.8))) + 1)
    out = []
    for u in np.linspace(-1, 1, n):
        p = c.copy(); p[k] += u * (e[k] - r)
        out.append((Vector(p), r))
    return out

parts = {}
for o in sc.objects:
    if o.type != 'MESH' or o.name.startswith("set_"):
        continue
    cn = o.name.split("_")[0]
    if cn not in ("he", "she", "him", "scarf"):
        continue
    parts[o.name] = local_samples(o)
print("parts", len(parts), "set objects", len(bvh))

occl, coll, cut = {}, {}, {}
for s in meta["shots"]:
    cam = bpy.data.objects[s["cam"]]
    fa, fb = int(round(s["t0"] * fps)) + 1, int(round(s["t1"] * fps))
    for f in list(range(fa, fb + 1, step)) + [fb]:
        sc.frame_set(f)
        co = cam.matrix_world.translation
        for name, smp in parts.items():
            ob = bpy.data.objects[name]
            if ob.hide_render:
                continue
            mw = ob.matrix_world
            sx = max(ob.matrix_world.to_scale())
            if sx < 0.05:
                continue                      # scaled to nothing = hidden
            cn, pn = name.split("_", 1)
            for lp, r in smp:
                P = mw @ lp; R = r * sx
                # ---- collision
                for nm, t in bvh.items():
                    lo, hi = aabb[nm]
                    if (P.x < lo[0] - R or P.x > hi[0] + R or P.y < lo[1] - R or P.y > hi[1] + R
                            or P.z < lo[2] - R or P.z > hi[2] + R):
                        continue
                    if pn in SIT_OK.get(nm, ()):
                        continue
                    hit = t.find_nearest(P, R - TOL)
                    if hit[0] is not None:
                        coll.setdefault((cn, pn, nm), []).append((f, round(R - hit[3], 3)))
                # ---- occlusion (characters only)
                if cn == "scarf":
                    continue
                v = w2c(sc, cam, P)
                if not (0 < v.x < 1 and 0 < v.y < 1 and v.z > 0):
                    continue
                d = P - co; L = d.length; d.normalize()
                for nm, t in bvh.items():
                    if nm in SEE_THROUGH:
                        continue
                    h = t.ray_cast(co, d, L - R)
                    if h[0] is not None:
                        occl.setdefault((s["name"], cn, pn, nm), []).append(f)
                        break
            if pn == "head":
                P = mw @ smp[0][0]; R = smp[0][1] * sx
                v = w2c(sc, cam, P)
                if v.z > 0 and -0.3 < v.x < 1.3 and -0.3 < v.y < 1.3:
                    vf = cam.data.view_frame(scene=sc)       # honours sensor fit + aspect
                    hw = max(abs(c.x) for c in vf) / abs(vf[0].z)
                    hh = max(abs(c.y) for c in vf) / abs(vf[0].z)
                    fx = R / (v.z * 2 * hw)
                    fy = R / (v.z * 2 * hh)
                    inside = 0 < v.x < 1 and 0 < v.y < 1
                    if (v.x - fx < 0 < v.x + fx) or (v.x - fx < 1 < v.x + fx) or \
                       (v.y - fy < 0 < v.y + fy) or (v.y - fy < 1 < v.y + fy):
                        cut.setdefault((s["name"], cn), []).append(f)

def rng(fr):
    fr = [x if isinstance(x, int) else x[0] for x in fr]
    return f"f{min(fr)}-{max(fr)} x{len(fr)}"

print("\n== OCCLUSION (body hidden from camera by set) ==")
for k, fr in sorted(occl.items()):
    print("  %-10s %-5s %-12s by %-18s %s" % (k[0], k[1], k[2], k[3], rng(fr)))
print("\n== COLLISION (penetration > %.1f cm) ==" % (TOL * 100))
for k, fr in sorted(coll.items()):
    print("  %-5s %-12s into %-18s %s  max %.1f cm" % (k[0], k[1], k[2], rng(fr), 100 * max(x[1] for x in fr)))
print("\n== HEAD CUT BY FRAME EDGE ==")
for k, fr in sorted(cut.items()):
    print("  %-10s %-5s %s" % (k[0], k[1], rng(fr)))
n = len(occl) + len(coll) + len(cut)
print("\nSCENE QA:", "clean" if n == 0 else f"{n} issue groups")
