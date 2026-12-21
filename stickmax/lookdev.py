"""Quick full-frame look renders (no hybrid compositing) for colour/lighting
decisions:  python lookdev.py <blend> <outdir> shot:frame [shot:frame ...]
           [--res 360x640] [--spp 32]"""
import sys, os, json, time
import bpy
args = sys.argv[1:]
blend, outdir = args[0], args[1]
res, spp = (360, 640), 32
jobs = []
i = 2
while i < len(args):
    a = args[i]
    if a == "--res":
        res = tuple(int(v) for v in args[i + 1].split("x")); i += 2; continue
    if a == "--spp":
        spp = int(args[i + 1]); i += 2; continue
    jobs.append(a); i += 1

def _fcurves(ad):
    """All F-curves of an animation_data (Blender 5 layered actions)."""
    if not ad or not ad.action:
        return []
    out = []
    for layer in ad.action.layers:
        for strip in layer.strips:
            for cb in strip.channelbags:
                out.extend(cb.fcurves)
    return out

bpy.ops.wm.open_mainfile(filepath=blend)
sc = bpy.context.scene
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import render3d as R
print("light-linked glow lights:", R.link_glow_lights())
sunrot = os.environ.get("SUNROT")
if sunrot and "sun" in bpy.data.objects:
    import math
    bpy.data.objects["sun"].rotation_euler = tuple(math.radians(float(v)) for v in sunrot.split(","))
sune = os.environ.get("SUNE")
if sune and "sun" in bpy.data.objects:
    ad = bpy.data.objects["sun"].data.animation_data
    for fc in _fcurves(ad):
        for k in fc.keyframe_points:
            k.co[1] *= float(sune); k.handle_left[1] *= float(sune); k.handle_right[1] *= float(sune)
skys = os.environ.get("SKYS")
if skys:
    for n in sc.world.node_tree.nodes:
        if n.type == 'BACKGROUND':
            for l in n.inputs[1].links:
                pass
    sc.world.node_tree.nodes["Background"].inputs[1].default_value = float(skys) if not sc.world.node_tree.nodes["Background"].inputs[1].is_linked else 0
meta = json.load(open(os.path.join(os.path.dirname(blend), "shots.json")))
cams = {s["name"]: s["cam"] for s in meta["shots"]}
sc.render.resolution_x, sc.render.resolution_y = res
sc.cycles.samples = spp
sc.cycles.adaptive_threshold = 0.03
sc.render.image_settings.file_format = 'OPEN_EXR'
sc.render.image_settings.color_depth = '16'
os.makedirs(outdir, exist_ok=True)
for j in jobs:
    shot, fr = j.split(":")
    sc.camera = bpy.data.objects[cams[shot]]
    sc.frame_set(int(fr))
    sc.render.filepath = os.path.join(outdir, f"{shot}_{int(fr):04d}.exr")
    t = time.time()
    bpy.ops.render.render(write_still=True)
    print(f"{shot} f{fr} {time.time() - t:.1f}s", flush=True)
