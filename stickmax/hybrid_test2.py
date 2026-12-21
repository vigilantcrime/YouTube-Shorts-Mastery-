import sys, time, bpy
import numpy as np
sys.path.insert(0, "/home/user/YouTube-Shorts-Mastery-/stickmax")
from bl import *
import set3d as S
bpy.ops.wm.open_mainfile(filepath="/home/user/YouTube-Shorts-Mastery-/stickmax/out/test_char.blend")
sc = bpy.context.scene
sc.frame_set(61)
chars = [o for o in sc.objects if o.name.startswith("he_")]
env = [o for o in bpy.data.collections["Set"].objects]
mb = MB()
mb.quad((-70, 0.0, S.SW + 0.001), (70, 0.0, S.SW + 0.001), (70, S.YF, S.SW + 0.001), (-70, S.YF, S.SW + 0.001), "concrete")
mb.quad((-70, -16, 0.001), (70, -16, 0.001), (70, 0.0, 0.001), (-70, 0.0, 0.001), "asphalt")
cat = mb.build("catcher"); cat.is_shadow_catcher = True
vl = sc.view_layers[0]
vl.cycles.use_pass_shadow_catcher = True
sc.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; sc.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
sc.render.image_settings.color_depth = '16'
sc.render.image_settings.exr_codec = 'ZIP'
sc.view_settings.exposure = 0.0
occluders = {"set_lamp", "set_shelter", "set_bench"}
def plate():
    for o in chars: o.hide_render = True
    for o in env: o.hide_render = False; o.is_holdout = False
    cat.hide_render = True
    sc.render.film_transparent = False; sc.render.use_border = False
def charpass(border):
    for o in chars: o.hide_render = False
    for o in env:
        occ = o.name in occluders
        o.hide_render = not occ
        o.is_holdout = occ
        for a in ("visible_diffuse", "visible_glossy", "visible_transmission", "visible_shadow", "visible_volume_scatter"):
            setattr(o, a, not occ)
    cat.hide_render = False
    sc.render.film_transparent = True
    sc.render.use_border = True; sc.render.use_crop_to_border = False
    sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = border
sc.cycles.samples = int(sys.argv[1])
plate(); sc.render.filepath = "/home/user/YouTube-Shorts-Mastery-/stickmax/out/h2_plate.exr"
t = time.time(); bpy.ops.render.render(write_still=True); print("plate", round(time.time() - t, 1))
charpass((0.25, 0.75, 0.0, 0.62)); sc.render.filepath = "/home/user/YouTube-Shorts-Mastery-/stickmax/out/h2_char.exr"
t = time.time(); bpy.ops.render.render(write_still=True); print("char", round(time.time() - t, 1))
