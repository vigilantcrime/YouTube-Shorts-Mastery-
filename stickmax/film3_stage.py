"""Stage of film 3: the street of video 12 with a second pavement, one ground-floor flat across the road, figures, phone and light."""
import bpy, math, os
import numpy as np
from mathutils import Vector, Quaternion
from bl import *
import anim as A, char3d as C, set3d as S, props_v12 as P, body_v12 as B, stage_v12 as G, film3_props as P3, film3_missed_calls as V
from stage_v12 import read_exr, _attr, VELK

g = V.g; YF = S.YF


def flat(sb, x0=1.6, w=3.8):
    """the house across the road: a street door and one big window at street level, old brick above"""
    X0, X1, Z0, Z1 = V.WIN; D = V.DOOR; bays = [x0 + w * f for f in (.27, .73)]; op = [(D[0], D[1], g, D[2]), (X0, X1, Z0, Z1)]; up = []
    for k in range(3):
        zf = 2.75 + 3.1 * k
        for bx in bays: op.append((bx - .5, bx + .5, zf + .7, zf + 2.65)); up.append((bx, zf + .7))
    S.wall_with_openings(sb.M("wall_brick_dark"), x0, x0 + w, g, S.TOP, YF, .35, op, "brick_dark"); t = sb.M("trim")
    for i, (bx, z) in enumerate(up): sb.window(bx, z, 1.0, 1.95, room=("room_warm", "room_rose", "room_rose", "room_warm", "room_warm", "room_dim")[i])
    for k in range(3): t.box((x0 + w / 2, YF - .04, 2.85 + 3.1 * k), (w, .1, .18), "stone")
    t.box((x0 + w / 2, YF - .25, S.TOP + .45), (w, .5, .5), "stone")
    xm = (X0 + X1) / 2; t.box((xm, YF - .07, Z0 - .05), (X1 - X0 + .30, .24, .10), "stone"); t.box((xm, YF - .04, Z1 + .11), (X1 - X0 + .34, .16, .22), "stone")
    for s, x in ((-1, X0), (1, X1)): t.box((x + s * .06, YF - .015, (Z0 + Z1) / 2), (.12, .05, Z1 - Z0), "stone"); t.box((x - s * .025, YF + .14, (Z0 + Z1) / 2), (.05, .07, Z1 - Z0), "frame")
    t.box((xm, YF + .14, Z0 + .025), (X1 - X0, .07, .05), "frame"); t.box((xm, YF + .14, Z1 - .025), (X1 - X0, .07, .05), "frame")
    xd = (D[0] + D[1]) / 2; t.box((xd, YF - .07, D[2] + .12), (D[1] - D[0] + .36, .22, .24), "stone")
    for s, x in ((-1, D[0]), (1, D[1])): t.box((x + s * .07, YF - .03, (g + D[2]) / 2), (.14, .08, D[2] - g), "stone")
    lm = sb.M("lamp"); sx = 3.02; lm.box((sx, YF - .12, 2.02), (.11, .12, .20), "lamp_glass"); lm.box((sx, YF - .12, 2.14), (.16, .17, .04), "iron"); lm.box((sx, YF - .05, 2.02), (.03, .1, .04), "iron"); sb.lights.append(((sx, YF - .25, 2.0), (1.0, .60, .30), 6.0, .06))


def street():
    """the street of video 12, no bus shelter; everything lit keeps to blue, violet, amber and red"""
    S.make_materials(); L = S.LIN
    S.mat_room("room_teal", L((90, 130, 255)), 1.0); S.mat_emit("neon_cyan", L((120, 90, 255)), 14.0); S.mat_emit("neon_pink", L((255, 60, 70)), 16.0); S.mat_room("room_warm", L((255, 158, 80)), 2.0); S.mat_room("room_rose", L((255, 120, 70)), 1.3); S.mat_room("room_violet", L((110, 90, 255)), 1.1)
    for mat, lo in (("concrete", .52), ("asphalt", .44)):          # evenly wet, no mirror patches
        for nd in bpy.data.materials[mat].node_tree.nodes:
            if nd.type == 'VALTORGB' and [round(e.position, 2) for e in nd.color_ramp.elements] == [lo, round(lo + .08, 2)]: nd.color_ramp.elements[1].position = 1.0; nd.color_ramp.elements[0].position = .97; nd.name = "dry"
            elif nd.type == 'VALTORGB' and abs(nd.color_ramp.elements[0].color[0] - .42) < .01: nd.color_ramp.elements[0].color = (.27, .27, .27, 1) if mat == "concrete" else (.20, .20, .20, 1)
        assert "dry" in bpy.data.materials[mat].node_tree.nodes
    S.SKY["storm"] = ([(0.48, (20, 22, 44)), (0.52, (66, 56, 104)), (0.58, (34, 50, 116)), (0.75, (16, 28, 76)), (1.0, (6, 10, 34))], ((70, 90, 150), (14, 20, 50)), 1.6)
    sb = S.SetBuilder(3); sb.street(); gr = sb.M("ground"); gr.box((3, -9.7, g / 2), (90, 13.0, g), "concrete"); gr.box((3, -3.08, g / 2 + .003), (90, .24, g + .006), "granite")
    nums = iter(range(3, 99, 2)); br = ["brick_red", "brick_brown", "brick_red", "brick_dark"]; n_ = 0
    for i, x in enumerate((-16.4, -10.4, -4.4)): sb.house(x, 6.0, br[i % 4], door_bay=0 if i < 2 else 0, number=next(nums))
    flat(sb)
    for i, x in enumerate((5.4, 11.4, 17.4)): sb.house(x, 6.0, br[(i + 1) % 4], door_bay=2, number=next(nums))
    for x, y in ((-9.0, .65), (1.15, .65), (6.15, .65), (14.0, .65), (-2.4, -3.55), (10.6, -3.55)): sb.street_lamp(x, y)
    for txt, x, z, mat, col, sz in (("Open", .46, .98, "neon_pink", (1.0, .20, .16), .26), ("Caf\u00e9", 6.55, .98, "neon_cyan", (.36, .28, 1.0), .26), ("Books", -1.4, .98, "neon_amber", (1.0, .55, .15), .24), ("Music", 8.4, .98, "neon_pink", (1.0, .20, .16), .24)): sb.neon(txt, (x, YF + .08, z), sz, mat, col, energy=14.0)
    ob = sb.build(); G.windows(ob["room"]); S.sky("storm"); S.moon(strength=.55, color=(.36, .52, 1.0)); return ob


def behind_glass(X, sh, i, count=False):
    """a hand that holds a phone stays behind it: nothing of it may come through the screen"""
    PW, PL, PT = V.PW, V.PL, V.PT; c = 0; X = X.copy()
    for p in sh["props"]:
        if not p["kind"].startswith("phone") or not p["vis"][i]: continue
        w, x, y, z = p["q"][i]; R = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]])
        l = (X - p["p"][i]) @ R; m = (np.abs(l[:, 0]) < PW / 2) & (np.abs(l[:, 1]) < PL / 2) & (l[:, 2] > 0) & (np.linalg.norm(l - np.array([0, -.062, -(A.R_HAND * .86 + PT / 2)]), axis=1) < .10); c = max(c, float(l[m, 2].max()) if m.any() else 0); X[m] -= l[m, 2:3] * R[:, 2]
    return c if count else X


class Stage(G.Stage):
    def __init__(self, spp=24, res=(1080, 1920)):
        reset(); self.rig = B.Rig(); street(); P3.materials(); self.fig = G.body_mat(); dc = collection("Den"); P3.den(dc, YF, V.WIN, g, V.SEAT_Z); self.door = P3.door_leaf(dc, V.DOOR, g); self.door.location = (V.DOOR[0] + .01, YF + .20, g + .01)
        self.snow = G.add_snow(["asphalt", "concrete", "granite", "stone", "brownstone", "iron"])
        sc = S.render_setup(res, spp, 0.0); self.sc = sc; c = sc.cycles; c.adaptive_threshold = .012; c.max_bounces = 8; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 6; c.transparent_max_bounces = 8
        c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.sample_clamp_indirect = 6.0; c.seed = 7; c.use_light_tree = True; c.blur_glossy = .3
        sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.render.use_persistent_data = False; sc.view_layers[0].use_pass_z = True
        s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '16'; s.exr_codec = 'ZIP'
        cd = bpy.data.cameras.new("cam"); self.cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(self.cam); sc.camera = self.cam; self.cam.rotation_mode = 'QUATERNION'; cd.dof.use_dof = True; cd.clip_start = .05; cd.dof.aperture_blades = 9
        self.F = collection("Figures"); self.shot = None; self.strings = None
        for nm, p, col, r in (("den_lamp", (4.66, 7.55, 1.66), (.80, .95, .62), .10), ("den_warm", (4.50, 7.05, 1.95), (1.0, .66, .36), .14)):
            ld = bpy.data.lights.new(nm, 'POINT'); ld.color = col; ld.shadow_soft_size = r; ld.energy = 0; o = bpy.data.objects.new(nm, ld); o.location = p; o.visible_camera = False; o.visible_glossy = False; dc.objects.link(o)

    def begin(self, sh):
        def wipe(o):
            for c in list(o.children): wipe(c)
            d = o.data; bpy.data.objects.remove(o, do_unlink=True)
            if isinstance(d, bpy.types.Mesh) and not d.users: bpy.data.meshes.remove(d)
        for n in [o.name for o in self.F.objects if o.parent is None]: wipe(bpy.data.objects[n])
        for l in [l for l in bpy.data.lights if l.name.startswith("fx_") and not l.users]: bpy.data.lights.remove(l)
        self.shot = sh; self.act = []
        for ac in sh["actors"]:
            d = dict(ac=ac); me = bpy.data.meshes.new(ac["name"]); me.vertices.add(self.rig.n); f = self.rig.F; me.loops.add(f.size); me.polygons.add(len(f)); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, np.int32)); me.update(calc_edges=True)
            me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.materials.append(self.fig); d["me"] = me; d["body"] = self._ob(ac["name"], me); d["hm"] = G.heart_mat("heart_" + ac["name"])
            if not ac.get("noheart"): hm = C.heart_mesh(ac["name"] + "_heart", size=.13, depth=.024, radius=A.R_TORSO * .99); hm.materials.append(d["hm"]); d["heart"] = self._ob(ac["name"] + "_heart", hm)
            if ac.get("tie"): d["tie"] = P3.tie("tie", self.F)
            if ac.get("hat") is not None: d["hat"] = P.hat(ac["name"] + "_hat", self.F); d["band"] = d["hat"].children[0]
            self.act.append(d)
        self.pr = [P3.BUILD[p["kind"]](f"prop{i}", self.F) for i, p in enumerate(sh["props"])]
        if sh.get("party"): P3.string_lights(self.F, *sh["party"])
        if sh.get("party"):
            x, y = sh["party"]
            for i, (dx, col) in enumerate(((-1.5, (1, .5, .16)), (.1, (.5, .28, 1)), (1.6, (1, .20, .14)))): ld = bpy.data.lights.new(f"fx_p{i}", 'POINT'); ld.color = col; ld.energy = 26; ld.shadow_soft_size = .3; self._ob(f"fx_p{i}", ld).location = (x + dx, y + .95, 2.45)
        fc = bpy.data.collections.get("OnlyFigures") or bpy.data.collections.new("OnlyFigures")
        for o in list(fc.objects): fc.objects.unlink(o)
        for o in self.F.objects:
            if o.type == 'MESH' and o.name != "strings": fc.objects.link(o)
        for k, L in enumerate(sh["lights"]):
            ld = bpy.data.lights.new(f"fx_{k}", 'AREA'); ld.shape = 'DISK'; ld.size = L.get("size", 1.0); ld.color = L["col"]; ld.energy = L["e"]; ld.spread = math.radians(150); lo = self._ob(f"fx_{k}", ld); lo.location = L["loc"]; look_at(lo, L["aim"]); lo.visible_camera = False
            if L.get("gold"):
                gc = bpy.data.collections.get("OnlyGold") or bpy.data.collections.new("OnlyGold")
                for d in self.act:
                    if "gold" in d["ac"] and d["body"].name not in gc.objects: gc.objects.link(d["body"])
                lo.light_linking.receiver_collection = gc
            elif L.get("set"): lo.visible_glossy = False
            else: lo.light_linking.receiver_collection = fc
            L["_o"] = lo.name
        ld = bpy.data.lights.new("fx_phone", 'POINT'); ld.color = (.36, .52, 1.0); ld.shadow_soft_size = .05; self.pl = self._ob("fx_phone", ld); self.pl.visible_camera = False; self.pl.visible_glossy = False

    def shade(self, ac, i, X):
        """whand "S": the warmth enters at the far shoulder, where the arm lies"""
        rig = self.rig; keep = rig.path["L"]
        if ac.get("whand") == "S": rig.path["L"] = np.linalg.norm(rig.V0 - rig.V0[np.argmin(np.abs(keep - (keep.min() + A.UA + A.FA)))], axis=1)
        try: st, hg, sn, off = super().shade(dict(ac, whand="L") if ac.get("whand") == "S" else ac, i, X)
        finally: rig.path["L"] = keep
        if ac.get("whand"): st[:, 2] *= np.where(np.abs(rig.V0[:, 0]) < .22, np.clip((rig.V0[:, 2] - 1.12) / .14, 0, 1), 1)          # no bright edge below the waist
        return st, hg, sn, off

    def frame(self, i):
        sh = self.shot; n = sh["n"]; rig = self.rig; sc = self.sc; dt = 1 / 30.0
        for d in self.act:
            ac = d["ac"]; s = float(ac["s"][i]) if "s" in ac else 1.0; vis = bool(ac["vis"][i]) if "vis" in ac else True
            for k in ("body", "heart", "hat", "band", "tie"):
                if k in d: d[k].hide_render = not vis
            if not vis: continue
            i0, i1 = max(i - 1, 0), min(i + 1, n - 1); q = lambda j: rig.pose(ac["a"][j] / s, ac["b"][j] / s, ac["h"][j]) * s; Vx = q(i)
            moved = np.abs(ac["a"][i1] - ac["a"][i0]).max() + np.abs(ac["b"][i1] - ac["b"][i0]).max(); vel = (q(i1) - q(i0)) / ((i1 - i0) * dt) if moved > 5e-4 else np.zeros_like(Vx)
            if "prev" in ac: vel = (rig.pose(*(z[i] for z in ac["next"])) - rig.pose(*(z[i] for z in ac["prev"]))) / ac["dtv"]
            me = d["me"]; st, hg, sn, off = self.shade(ac, i, Vx); Vx = Vx if off is None else Vx + off
            if ac["name"] in ("he", "old"): Vx = behind_glass(Vx, sh, i)
            if ac.get("noheart"): hg = hg * 0
            me.vertices.foreach_set("co", Vx.astype(np.float32).ravel()); _attr(me, "st", 'FLOAT_COLOR').data.foreach_set("color", st.astype(np.float32).ravel()); _attr(me, "hg").data.foreach_set("value", hg.astype(np.float32)); _attr(me, "sn").data.foreach_set("value", sn.astype(np.float32))
            _attr(me, "velocity", 'FLOAT_VECTOR').data.foreach_set("vector", (vel / 30.0).astype(np.float32).ravel() * VELK); me.update(); fr = ac["fr"]
            if "heart" in d:
                self._key(d["heart"], fr["P"] + fr["sp"] * (A.LS * .76 - .06) * s, ac["qh"], i, n, 1, s); al, be = float(ac["alive"][i]), float(ac["beat"][i]); gold = "gold" in ac and ac["gold"][i] > .85; bs = d["hm"].node_tree.nodes["bsdf"].inputs
                bs["Base Color"].default_value = (.55, .24, .04, 1) if gold else (*(np.array((.02, .004, .012)) * (1 - al) + np.array((.42, .002, .012)) * al), 1); bs["Metallic"].default_value = 1.0 if gold else 0.0; bs["Emission Strength"].default_value = 0.0 if gold else be * .42
            if "tie" in d: self._key(d["tie"], fr["S"], ac["qc"], i, n, 1, s)
            if "hat" in d: hs = float(ac["hat"][i]); self._key(d["hat"], fr["H"] + fr["hu"] * (A.HEAD_R * .90 * s), ac["qhd"], i, n, 1, hs * s)
        for p, o in zip(sh["props"], self.pr):
            v = not bool(p["vis"][i]); o.hide_render = v
            for c in o.children: c.hide_render = v
            if not v: self._key(o, p["p"], p["q"], i, n, 1, p["s"])
        gl = float(sh["glow"][i]); bpy.data.materials["phone_screen"].node_tree.nodes["on"].outputs[0].default_value = 2.3 * gl; self.pl.data.energy = 2.6 * gl * float(np.clip((sh["phl"][i][2] - .75) / .55, .12, 1) if sh["phl"] is not None else 1)          # a hanging phone lights the pavement, not the hip
        if sh["phl"] is not None: self.pl.location = sh["phl"][i]
        den, lw = float(sh["den"][i]), float(sh["lampw"][i])
        for m in ("den_wall", "den_shade", "den_curtain"): bpy.data.materials[m].node_tree.nodes["den"].outputs[0].default_value = den
        bpy.data.objects["den_lamp"].data.energy = 9.0 * den * (1 - .5 * lw); bpy.data.objects["den_warm"].data.energy = 26.0 * lw
        a = math.radians(float(sh["door"][i])); j1 = min(i + 1, n - 1); q = [Quaternion((0, 0, 1), math.radians(float(sh["door"][min(max(i + d, 0), n - 1)]))) for d in (-1, 0, 1)]
        for d, r in zip((-1, 0, 1), q): self.door.rotation_quaternion = r; self.door.keyframe_insert("rotation_quaternion", frame=1000 + d)
        sc.render.motion_blur_shutter = sh["shutter"]; self.snow.outputs[0].default_value = float(sh["snow"][i]); wn = bpy.data.node_groups["WinOn"].nodes; wn["on"].outputs[0].default_value = float(sh["win"][i]); wn["step"].outputs[0].default_value = float(sh["wstep"][i])
        for L in sh["lights"]: bpy.data.objects[L["_o"]].data.energy = L["e"] * float(L["k"][i])
        cam = self.cam; cd = cam.data; Cm = sh["cam"]
        for d in (-1, 0, 1):
            j = min(max(i + d, 0), n - 1); cam.location = Cm["loc"][j]; look_at(cam, Cm["aim"][j]); cam.keyframe_insert("location", frame=1000 + d); cam.keyframe_insert("rotation_quaternion", frame=1000 + d)
        cd.lens = float(Cm["lens"][i]); cd.dof.focus_distance = float(Cm["focus"][i]); cd.dof.aperture_fstop = float(Cm["fstop"][i]); sc.frame_set(1000)
