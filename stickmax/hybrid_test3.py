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
ps = R.Passes(sc, chars, ground, occ)
o = "/home/user/YouTube-Shorts-Mastery-/stickmax/out/"


b = R.char_border(sc, chars, frame=61); print("border", b)
t = time.time(); ps.r1(o + "h3_r1.exr", 61, 24, b); print("r1", round(time.time() - t, 1))
