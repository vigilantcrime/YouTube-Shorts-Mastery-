import sys, time, math, bpy
import numpy as np
sys.path.insert(0, "/home/user/YouTube-Shorts-Mastery-/stickmax")
from bl import *
import set3d as S, anim as A, char3d as C
reset()
sb, objs = S.build_street(bus_stop_x=4.0)
S.sky("storm"); S.moon()
sc = S.render_setup(spp=int(sys.argv[1]))
FPS = 30; DUR = 5.0
sc.render.fps = FPS
ts = np.arange(0, DUR, 1 / FPS)
he = A.Character("he", -2.2, 2.4, 0.0, ground=S.SW)
he.walk(0.3, 3.4, [(-2.2, 2.4), (1.6, 2.4)], end_yaw=-60)
he.key(3.6, head_y=0).key(4.2, head_y=-25, head_p=-5)
res = he.evaluate(ts)
print("\n".join(A.qa(he, res, ts)) or "QA clean")
body = C.Body("he", scarf=True)
tails = C.sim_scarf(res, ts, lambda t: np.array([1.5, 0.0, 0.0]))
body.bake(res, np.arange(len(ts)) + 1, tails)
body.key_material(1, alive=1.0, glow=0.35, heart=25.0)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam")); sc.collection.objects.link(cam); sc.camera = cam
cam.location = (0.2, -3.2, 1.25); cam.data.lens = 32
look_at(cam, (0.2, 2.4, 1.15))
cam.data.dof.use_dof = True; cam.data.dof.focus_distance = 5.6; cam.data.dof.aperture_fstop = 2.8
for t in [float(x) for x in sys.argv[2:]]:
    f = int(round(t * FPS)) + 1
    sc.frame_set(f)
    sc.render.filepath = f"/home/user/YouTube-Shorts-Mastery-/stickmax/out/char_{t:05.2f}.png"
    t0 = time.time(); bpy.ops.render.render(write_still=True); print("frame", t, round(time.time() - t0, 1))
bpy.ops.wm.save_as_mainfile(filepath="/home/user/YouTube-Shorts-Mastery-/stickmax/out/test_char.blend")
