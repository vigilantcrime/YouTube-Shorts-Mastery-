"""Stage of film 4: a night market, its light, figures and props, set up once per shot and moved every frame.  Every frame is one full render."""
import math

import bpy
from mathutils import Vector
from bl import *
import bpy, numpy as np
import anim as A, char3d as C, set3d as S, props_v12 as P, body_v12 as B, stage_v12 as G, film4_props as Q, film4_year as V
from stage_v12 import read_exr, _attr, VELK


def street():
    S.make_materials(); Q.materials(); L = S.LIN
    S.mat_room("room_teal", L((90, 120, 255)), .8); S.mat_room("room_warm", L((255, 150, 72)), 1.05); S.mat_room("room_rose", L((255, 110, 62)), .75); S.mat_room("room_violet", L((110, 90, 255)), .9)
    principled("curtain_a", L((130, 34, 34)), rough=.8, sheen=.3, emit=L((255, 110, 62)), es=.22); principled("curtain_b", L((170, 140, 100)), rough=.8, sheen=.3, emit=L((255, 160, 90)), es=.26)
    for nd in bpy.data.materials["asphalt"].node_tree.nodes:        # the road is damp, never a mirror
        if nd.type == 'BSDF_PRINCIPLED':
            for l in list(nd.inputs["Roughness"].links):
                bpy.data.materials["asphalt"].node_tree.links.remove(l)
            nd.inputs["Roughness"].default_value = .55; nd.inputs["Coat Weight"].default_value = 0
    for nd in bpy.data.materials["concrete"].node_tree.nodes:      # evenly wet slabs, no mirror patch
        if nd.type == 'VALTORGB' and [round(e.position, 2) for e in nd.color_ramp.elements] == [.52, .60]:
            nd.color_ramp.elements[1].position = 1.0; nd.color_ramp.elements[0].position = .97; nd.name = "dry"
        elif nd.type == 'VALTORGB' and abs(nd.color_ramp.elements[0].color[0] - .42) < .01:
            nd.color_ramp.elements[0].color = (.30, .30, .30, 1)
    assert "dry" in bpy.data.materials["concrete"].node_tree.nodes
    S.SKY["storm"] = ([(0.48, (20, 22, 44)), (0.52, (66, 56, 104)), (0.58, (34, 50, 116)), (0.75, (16, 28, 76)), (1.0, (6, 10, 34))], ((70, 90, 150), (14, 20, 50)), 1.6)
    sb = S.SetBuilder(3); sb.street(); x, i, nums = -38.0, 0, iter(range(3, 99, 2)); br = ["brick_red", "brick_brown", "brick_red", "brick_dark"]
    while x < 46.0:
        n = next(nums)
        if -15 < x < 23:
            sb.house(x, 6.0, br[i % 4], door_bay=(0 if i % 2 == 0 else 2), number=n)
        x += 6.0; i += 1
    for lx in (-6.0, 7.6, 20.0):
        sb.street_lamp(lx, 2.0)
    Q.stall(sb); ob = sb.build(); G.windows(ob["room"]); S.sky("storm"); S.moon(strength=.55, color=(.36, .52, 1.0)); return ob


def point(name, loc, col, r=.12):
    ld = bpy.data.lights.new(name, 'POINT'); ld.color = col; ld.shadow_soft_size = r; o = bpy.data.objects.new(name, ld); o.location = loc; o.visible_camera = False; o.visible_glossy = False; bpy.context.scene.collection.objects.link(o); return ld


class Stage:
    def __init__(self, spp=24, res=(1080, 1920)):
        reset(); self.rig = B.Rig(); street(); P.materials(); self.fig = G.body_mat(); self.mark = Q.mark_mat(self.fig)
        self.snow = G.add_snow(["asphalt", "concrete", "granite", "stone", "brownstone", "iron", "canopy_a", "canopy_b", "canopy_c"])
        sc = S.render_setup(res, spp, 0.0); self.sc = sc; c = sc.cycles; c.adaptive_threshold = .012; c.max_bounces = 8; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 8; c.transparent_max_bounces = 8
        c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.sample_clamp_indirect = 6.0; c.seed = 7; c.use_light_tree = True; c.blur_glossy = .3; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.render.use_persistent_data = False
        sc.view_layers[0].use_pass_z = True; s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '16'; s.exr_codec = 'ZIP'
        cd = bpy.data.cameras.new("cam"); self.cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(self.cam); sc.camera = self.cam; self.cam.rotation_mode = 'QUATERNION'; cd.dof.use_dof = True; cd.clip_start = .05; cd.dof.aperture_blades = 9
        self.F = collection("Figures"); self.PR = collection("Props"); me = bpy.data.meshes.new("coin1"); v, f = P.coin_mesh(); me.from_pydata([tuple(q) for q in v], [], f); m = bpy.data.materials["coin"].copy(); m.node_tree.nodes["bsdf"].inputs["Emission Strength"].default_value = .40; me.materials.append(m); self.coin = me
        self.heapL, self.heapR = Q.heap(V.NH, .185, .235, 1, coll=self.PR, name="heapL"), Q.heap(V.NH, .215, .30, 2, coll=self.PR, name="heapR"); self.heapR[0].location = V.MR
        self.wave = Q.heap(100, .105, .085, 5, coll=self.PR, name="wave"); self.stack = Q.stack(self.PR); self.stack.data.attributes.new("rnd", 'FLOAT', 'POINT').data.foreach_set("value", np.linspace(0, 1, len(self.stack.data.vertices)).astype(np.float32))
        self.floor = [Q.heap(n, r, h, 10 + k, (1.35, .80), 12, self.PR, f"floor{k}", at) for k, (n, r, h, at) in enumerate(((760, .27, .24, (4.28, .47, V.g)), (900, .30, .33, (4.74, .46, V.g)), (300, .17, .11, (3.96, .44, V.g))))]
        self.hg = Q.hourglass(self.PR); [setattr(o, "location", V.HG) for o in self.hg]; M = 1 + Q.NS + Q.NR; self.sand = []
        for k in range(2):
            v, f = P.lathe([(0, 0)] * M, 40); o = P.mesh(f"sand{k}", v, f, "sand", self.PR); o.location = V.HG; self.sand.append(o)
        self.stream = P.mesh("stream", *P.lathe([(0, 0), (1, 0), (1, 1), (0, 1)], 14), "sand", self.PR)
        self.lamp = point("lamp", (4.30, .98, 2.20), (1.0, .60, .28)); self.bg = [point("bg0", (2.15, 2.85, 2.05), (1.0, .55, .24)), point("bg1", (5.45, 2.95, 2.05), (1.0, .55, .24))]

    def _ob(self, name, data):
        o = bpy.data.objects.new(name, data); o.rotation_mode = 'QUATERNION'; self.F.objects.link(o); return o

    def begin(self, sh):
        for o in list(self.F.objects):
            d_ = o.data; bpy.data.objects.remove(o, do_unlink=True)
            if isinstance(d_, bpy.types.Mesh) and not d_.users and d_ is not self.coin:
                bpy.data.meshes.remove(d_)
        for l in [l for l in bpy.data.lights if l.name.startswith("fx_") and not l.users]:
            bpy.data.lights.remove(l)
        self.shot = sh; self.act = []; sh["cape"] = {}
        for ac in sh["actors"]:
            d = dict(ac=ac); me = bpy.data.meshes.new(ac["name"]); me.vertices.add(self.rig.n); f = self.rig.F; me.loops.add(f.size); me.polygons.add(len(f)); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, np.int32)); me.update(calc_edges=True)
            me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.materials.append(self.fig); d["me"] = me; d["body"] = self._ob(ac["name"], me)
            hm = C.heart_mesh(ac["name"] + "_heart", size=.13, depth=.024, radius=A.R_TORSO * .99); d["hm"] = G.heart_mat("heart_" + ac["name"]); hm.materials.append(d["hm"]); d["heart"] = self._ob(ac["name"] + "_heart", hm)
            if ac.get("bun"):
                m2 = C.sphere_mesh("bun", .085, scale=(1, 1, .9)); m2.materials.append(bpy.data.materials["hat_silk"]); d["bun"] = self._ob("bun", m2)
            if ac.get("cape"):
                for nm, n, F in (("cape", Q.CN * Q.CM, Q.CAPE_F), ("hood", Q.HN * Q.HM, Q.HOOD_F)):
                    m = bpy.data.meshes.new(nm); m.from_pydata(np.random.default_rng(0).uniform(0, 1, (n, 3)).tolist(), [], F); m.update(); m.materials.append(bpy.data.materials["cloak"]); m.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); o = self._ob(nm, m); s = o.modifiers.new("t", "SOLIDIFY"); s.thickness = .009; s.offset = 0; u = o.modifiers.new("s", "SUBSURF"); u.levels = u.render_levels = 1; d[nm] = o
            self.act.append(d)
        self.loose = [self._ob(f"loose{i}", self.coin) for i in range(len(sh["coins"]))]
        fc = bpy.data.collections.get("OnlyFigures") or bpy.data.collections.new("OnlyFigures")
        for o in list(fc.objects):
            fc.objects.unlink(o)
        for o in self.F.objects:
            if o.type == 'MESH':
                fc.objects.link(o)
        for o in [*self.PR.objects, *(bpy.data.objects["set_" + q] for q in ("cloth", "stall", "canopy"))]:
            fc.objects.link(o)
        gold = []
        for L in sh["lights"]:                                      # the soft gold light follows the gold: the seller always, him as he changes
            if L.get("gold"):
                gold += [dict(L, only="seller"), dict(L, only="he", k=np.asarray(L["k"]) * np.clip(next(a["gold"] for a in sh["actors"] if a["name"] == "he") * 1.4 - .3, 0, 1))]
            else:
                gold.append(L)
        self.lights = gold
        for k, L in enumerate(gold):
            ld = bpy.data.lights.new(f"fx_{k}", 'AREA'); ld.shape = 'DISK'; ld.size = L.get("size", 1.0); ld.color = L["col"]; ld.energy = L["e"]; ld.spread = math.radians(150); lo = self._ob(f"fx_{k}", ld); lo.location = L["loc"]; look_at(lo, L["aim"]); lo.visible_camera = False
            if L.get("only"):
                oc = bpy.data.collections.get("Only_" + L["only"]) or bpy.data.collections.new("Only_" + L["only"])
                for d in self.act:
                    if d["ac"]["name"] == L["only"] and d["body"].name not in oc.objects:
                        oc.objects.link(d["body"])
                lo.light_linking.receiver_collection = oc
            else:
                lo.light_linking.receiver_collection = fc
            L["_o"] = f"fx_{k}"

    @staticmethod
    def _key(o, p, q, i, n):
        for d in (-1, 0, 1):
            j = min(max(i + d, 0), n - 1); o.location = p[j]; o.keyframe_insert("location", frame=1000 + d)
            if q is not None:
                o.rotation_quaternion = q[j]; o.keyframe_insert("rotation_quaternion", frame=1000 + d)

    def frame(self, i):
        sh = self.shot; rig = self.rig; sc = self.sc; n = sh["n"]; dt = 1 / 30.0; self.mark.outputs[0].default_value = .015 + 2.2 * float(sh["glow"][i])
        for d in self.act:
            ac = d["ac"]; vis = ac["vis"][i] if "vis" in ac else True
            for k in ("body", "heart", "bun", "cape", "hood"):
                if k in d:
                    d[k].hide_render = bool(not vis)
            if not vis:
                continue
            i0, i1 = max(i - 1, 0), min(i + 1, n - 1); pose = lambda j: rig.pose(ac["a"][j], ac["b"][j], ac["h"][j]); W = pose(i)
            if "prev" in ac:
                vel = (rig.pose(*(q[i] for q in ac["next"])) - rig.pose(*(q[i] for q in ac["prev"]))) / ac["dtv"]
            else:
                mv = np.abs(ac["a"][i1] - ac["a"][i0]).max() + np.abs(ac["b"][i1] - ac["b"][i0]).max(); vel = (pose(i1) - pose(i0)) / ((i1 - i0) * dt) if mv > 5e-4 else np.zeros_like(W)
            me = d["me"]; st, hg, sn, off = G.Stage.shade(self, ac, i, W); mk = np.full((rig.n, 3), 9.0)
            if ac["name"] in ("he", "seller"):
                c, nd = V.mark(ac, i); up = A.unit(np.cross(np.cross(nd, V.Z), nd)); sd = np.cross(up, nd); q = W - c; m = (np.linalg.norm(q, axis=1) < .085) & (q @ nd > -.045) & (q @ nd < .035); j = np.where(m)[0]
                if len(j):                                          # the mark is on the shoulder only: never on a hand that touches it
                    dd = lambda names: B.cone(W[j][:, None], *(ac[z][i, [B.PR.index(w_) for w_ in names]][None] for z in "ab"), *(z[[B.PR.index(w_) for w_ in names]][None] for z in (B.R0, B.R1)))[0].min(1); m[j[dd(("hnL", "faL", "hnR", "faR")) < dd(("torso", "neck", "uaR"))]] = False
                mk[m] = np.stack([q @ sd, q @ up, 0 * q[:, 0]], -1)[m]
                if off is not None:
                    w = np.clip((np.linalg.norm(q, axis=1) - .05) / .03, 0, 1); sn = sn * w; off = off * w[:, None]
            if off is not None:
                W = W + off
            me.vertices.foreach_set("co", W.astype(np.float32).ravel()); _attr(me, "st", 'FLOAT_COLOR').data.foreach_set("color", st.astype(np.float32).ravel()); _attr(me, "hg").data.foreach_set("value", hg.astype(np.float32)); _attr(me, "sn").data.foreach_set("value", sn.astype(np.float32))
            _attr(me, "mk", 'FLOAT_VECTOR').data.foreach_set("vector", mk.astype(np.float32).ravel()); _attr(me, "velocity", 'FLOAT_VECTOR').data.foreach_set("vector", (vel / 30.0).astype(np.float32).ravel() * VELK); me.update()
            fr = ac["fr"]; self._key(d["heart"], fr["P"] + fr["sp"] * (A.LS * .76 - .06), ac["qh"], i, n); al, be = float(ac["alive"][i]), float(ac["beat"][i]); g = float(ac["gold"][i]) if "gold" in ac else 0; k = float(np.clip((g - .28) / .16, 0, 1)); bs = d["hm"].node_tree.nodes["bsdf"].inputs
            red = np.array((.02, .004, .012)) * (1 - al) + np.array((.42, .002, .012)) * al; bs["Base Color"].default_value = (*(red * (1 - k) + np.array((.55, .24, .04)) * k), 1); bs["Metallic"].default_value = k; bs["Emission Strength"].default_value = be * .42 * (1 - k)
            if "bun" in d:
                self._key(d["bun"], fr["H"] + fr["hu"] * .08 - fr["hf"] * .17, ac["qhd"], i, n)
            if "cape" in d:
                for nm, fn in (("cape", Q.cape), ("hood", Q.hood)):
                    X, X0, X1 = fn(ac, i), fn(ac, i0), fn(ac, i1); m = d[nm].data; m.vertices.foreach_set("co", X.astype(np.float32).ravel()); _attr(m, "velocity", 'FLOAT_VECTOR').data.foreach_set("vector", ((X1 - X0) / ((i1 - i0) * dt) / 30 * VELK).astype(np.float32).ravel()); m.update()
        # gold on the tables and the ground
        Q.heap_count(self.heapL, int(sh["heapL"][i])); Q.heap_count(self.heapR, int(sh["heapR"][i])); self._key(self.heapL[0], sh["heapLp"] + V.ML, None, i, n); fl = float(sh["floor"][i])
        for k, h in enumerate(self.floor):
            Q.heap_count(h, int(len(h[1]) * np.clip(fl * 1.25 - (.0, .10, .25)[k], 0, 1) ** 1.5))
        for nm, o in (("wave", self.wave[0]), ("stack", self.stack)):
            o.hide_render = nm not in sh
            if nm in sh:
                self._key(o, sh[nm]["p"], None, i, n)
        # sand
        yr, sm = float(sh["years"][i]), float(sh["stream"][i]); low = 0
        for k, o in enumerate(self.sand):
            pr, zt = Q.sand(yr, k == 0, sm); o.hide_render = bool((yr if k == 0 else 60 - yr) < .02); o.data.vertices.foreach_set("co", np.array(P.lathe(pr, 40)[0], np.float32).ravel()); o.data.update(); low = zt
        s = self.stream; s.hide_render = sm < .05; s.location = V.HG + [0, 0, low if yr < 59.98 else Q.Z0 + .003]; s.scale = (.0036 * sm, .0036 * sm, Q.ZM + .004 - s.location[2] + V.HG[2])
        for c, o in zip(sh["coins"], self.loose):
            o.hide_render = bool(not c["vis"][i])
            if c["vis"][i]:
                self._key(o, c["p"], c["q"], i, n)
        # street
        sc.render.motion_blur_shutter = sh.get("shutter", .5); self.snow.outputs[0].default_value = float(sh["snow"][i]); wn = bpy.data.node_groups["WinOn"].nodes; wn["on"].outputs[0].default_value = float(sh["win"][i]); wn["step"].outputs[0].default_value = float(sh["wstep"][i]); sl = sh["stall"][i if len(sh["stall"]) > 1 else 0]
        for k in (0, 1):
            v = float(sl[k]); bpy.data.materials[f"stall_glow{k}"].node_tree.nodes["on"].outputs[0].default_value = .01 + .80 * v; self.bg[k].energy = 26 * v
        v = float(max(sl)); bpy.data.materials["bulbs"].node_tree.nodes["Emission"].inputs["Strength"].default_value = .05 + 9 * v; self.lamp.energy = 7 + 9 * v
        for L in self.lights:
            bpy.data.objects[L["_o"]].data.energy = L["e"] * float(L["k"][i])
        cam = self.cam; cd = cam.data; Cm = sh["cam"]
        for d in (-1, 0, 1):
            j = min(max(i + d, 0), n - 1); cam.location = Cm["loc"][j]; look_at(cam, Cm["aim"][j]); cam.keyframe_insert("location", frame=1000 + d); cam.keyframe_insert("rotation_quaternion", frame=1000 + d)
        cd.lens = float(Cm["lens"][i]); cd.dof.focus_distance = float(Cm["focus"][i]); cd.dof.aperture_fstop = float(Cm["fstop"][i]); sc.frame_set(1000)
