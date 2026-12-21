import sys, time, bpy
import numpy as np
sys.path.insert(0, "/home/user/YouTube-Shorts-Mastery-/stickmax")
from bl import *
import set3d as S, render3d as R
bpy.ops.wm.open_mainfile(filepath="/home/user/YouTube-Shorts-Mastery-/stickmax/out/test_char.blend")
sc = bpy.context.scene
chars = [o for o in sc.objects if o.name.startswith("he_")]
ground = [bpy.data.objects["set_ground"]]
occ = [bpy.data.objects[n] for n in ("set_lamp", "set_shelter", "set_bench") if n in bpy.data.objects]
cast = [o for o in bpy.data.objects if o.name.startswith("set_wall") or o.name in ("set_trim", "set_stoop")]
ps = R.Passes(sc, chars, ground, occ, casters=cast)
sc.cycles.adaptive_threshold = float(sys.argv[2])
o = "/home/user/YouTube-Shorts-Mastery-/stickmax/out/"
spp = int(sys.argv[1])
t = time.time(); ps.g0(o + f"h4_g0_{spp}.exr", spp); print("g0", round(time.time() - t, 1))
for f in (61, 64):
    b = R.char_border(sc, chars, frame=f)
    t = time.time(); ps.r1(o + f"h4_r1_{spp}_{f}.exr", f, spp, b); print("r1", f, round(time.time() - t, 1))
sc.cycles.max_bounces = 3; sc.cycles.diffuse_bounces = 1; sc.cycles.glossy_bounces = 1; sc.cycles.transparent_max_bounces = 2
t = time.time(); ps.g0(o + f"h4b_g0.exr", spp); print("g0b", round(time.time() - t, 1))
b = R.char_border(sc, chars, frame=61)
t = time.time(); ps.r1(o + f"h4b_r1.exr", 61, spp, b); print("r1b", round(time.time() - t, 1))
