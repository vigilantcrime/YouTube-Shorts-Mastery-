import sys, time, math, bpy
sys.path.insert(0, "/home/user/YouTube-Shorts-Mastery-/stickmax")
from bl import *
import set3d as S
reset()
t0 = time.time()
sb, objs = S.build_street(bus_stop_x=4.0)
S.sky("storm"); S.moon()
sc = S.render_setup(spp=int(sys.argv[1]) if len(sys.argv) > 1 else 24)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
sc.collection.objects.link(cam); sc.camera = cam
cam.location = (-1.5, -6.5, 1.5); cam.data.lens = 28
look_at(cam, (2.5, 3.5, 3.2))
print("build", round(time.time() - t0, 1))
t0 = time.time()
sc.render.filepath = "/home/user/YouTube-Shorts-Mastery-/stickmax/out/look.png"
bpy.ops.render.render(write_still=True)
print("render", round(time.time() - t0, 1))
