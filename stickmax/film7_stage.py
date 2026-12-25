"""Stage of film 7: a park walk by day, its seasons, the figures of video 12, the thumb, the coffee."""
import bpy, math
import numpy as np
from bl import *
import anim as A, char3d as C, set3d as S, props_v12 as P, body_v12 as B, stage_v12 as G, film7_props as Q, film7_fine as V
from stage_v12 import read_exr, _attr, VELK

LIGHT = (.115, .300, .640)              # his blue in the first frame


def _unused_nodes():
    """stage_v12 dims a poster and the street windows every frame; the park has neither"""
    m, nt, out = node_mat("poster"); e = nt.nodes.new("ShaderNodeEmission"); e.name = "ad"; nt.links.new(e.outputs[0], out.inputs[0])
    ng = bpy.data.node_groups.new("WinOn", "ShaderNodeTree")
    for n in ("on", "step"): ng.nodes.new("ShaderNodeValue").name = n


class Stage(G.Stage):
    def __init__(self, spp=24, res=(1080, 1920)):
        reset(); self.rig = B.Rig(); P.materials(); _unused_nodes(); self.park, self.leaves = Q.park(V); self.fig = G.body_mat(); self.skin = G.body_mat("hero"); self.cold = [q for nd in self.skin.node_tree.nodes if nd.type == "MIX" for q in nd.inputs if q.type == "RGBA" and not q.links and np.allclose(tuple(q.default_value)[:3], G.COLD, atol=1e-4)]; assert len(self.cold) == 1; self.sky = Q.sky()
        self.snow = G.add_snow(["gravel", "lawn", "plank", "kerb", "hedge", "bark"]); sc = S.render_setup(res, spp, 0.0); self.sc = sc; c = sc.cycles; c.adaptive_threshold = .012; c.max_bounces = 6; c.diffuse_bounces = 3; c.glossy_bounces = 3; c.transmission_bounces = 4
        c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.denoising_prefilter = 'FAST'; c.sample_clamp_indirect = 6.0; c.seed = 7; c.use_light_tree = True; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.render.use_persistent_data = False
        sc.view_layers[0].use_pass_z = True; s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '16'; s.exr_codec = 'ZIP'
        cd = bpy.data.cameras.new("cam"); self.cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(self.cam); sc.camera = self.cam; self.cam.rotation_mode = 'QUATERNION'; cd.dof.use_dof = True; cd.clip_start = .05; cd.dof.aperture_blades = 9
        self.F = collection("Figures"); self.shot = None; self.coin = self.coin2 = None; self.fist = {"L": Q.fist(1), "R": Q.fist(-1)}
        ld = bpy.data.lights.new("sun", 'SUN'); ld.angle = math.radians(1.6); self.sun = bpy.data.objects.new("sun", ld); self.sun.location = (-5.5, 5.2, 5.4); look_at(self.sun, (0, 0, .4)); sc.collection.objects.link(self.sun)

    def begin(self, sh):
        G.Stage.begin(self, sh)
        for d in self.act:
            if "deep" in d["ac"]: d["me"].materials[0] = self.skin                # his own skin: light blue that deepens
        fc = bpy.data.collections["OnlyFigures"]; self.th = []; self.cup = None
        if sh["u"] in (1, 2, 3, 4, 11):                             # those far behind stand in plain daylight; the film light is for the bench
            for d in self.act:
                if (d["ac"]["name"] == "quiet" and sh["u"] != 11) or d["ac"]["name"].startswith("walk"):
                    for o in [d["body"], d["heart"], d.get("wrap"), d.get("bun"), *d.get("tails", [])]:
                        if o is not None and o.name in fc.objects: fc.objects.unlink(o)
        for d in self.act:
            if d["ac"].get("thumb"):
                v0, v1, F = self.fist[d["ac"]["thumb"][0]]; me = bpy.data.meshes.new("fist"); me.from_pydata(v1.tolist(), [], F.tolist()); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.materials.append(self.skin if "deep" in d["ac"] else self.fig); me.update(); o = self._ob("fist", me); fc.objects.link(o); self.th.append((d, o))
        if sh["cup"]:
            self.cup = Q.cup(self.F); [fc.objects.link(o) for o in self.cup]

    def frame(self, i):
        sh = self.shot; n = sh["n"]; wn = float(V.winter(sh["year"][i])); sun = float(sh["sun"][i]); self.leaves.set(sh["year"][i]); self.sky.nodes["cold"].outputs[0].default_value = wn; self.sky.nodes["bg"].inputs[1].default_value = .95 - .30 * wn
        for d in self.act:
            if "deep" in d["ac"]: q = float(d["ac"]["deep"][i]); self.cold[0].default_value = (*(np.array(LIGHT) * (1 - q) + np.array(G.COLD) * q), 1)
        l = self.sun.data; l.energy = (5.6 - 2.2 * wn) * sun; l.color = (1.0, .74 + .08 * wn, .46 + .30 * wn)
        for d, o in self.th:
            ac = d["ac"]; sd, am = ac["thumb"]; v0, v1, F = self.fist[sd]; a = float(np.clip(am[i], 0, 1)); o.hide_render = a < .02; fr = ac["fr"]
            if a < .02: continue
            e = fr["hand" + sd] - fr["elbow" + sd]; e = A.unit(e * [1, 1, .35]); up = np.tile(V.Z, (n, 1)); m = o.data; e2 = 1 - (1 - a) ** 2; m.vertices.foreach_set("co", (v0 * (1 - e2) + v1 * e2).astype(np.float32).ravel())
            W = self.rig.pose(ac["a"][i], ac["b"][i], ac["h"][i]); st, hg, sn, off = self.shade(ac, i, W); h = np.linalg.norm(W - fr["hand" + sd][i], axis=1) < .075; k = len(v0)
            _attr(m, "st", 'FLOAT_COLOR').data.foreach_set("color", np.tile(st[h].mean(0), (k, 1)).astype(np.float32).ravel()); _attr(m, "hg").data.foreach_set("value", np.full(k, hg[h].mean(), np.float32)); _attr(m, "sn").data.foreach_set("value", np.zeros(k, np.float32)); m.update(); self._key(o, fr["hand" + sd], C.quat_frame(e, up), i, n, 1)
        if self.cup: self._key(self.cup[0], sh["cup"]["p"], C.quat_frame(np.tile([1.0, 0, 0], (n, 1)), sh["cup"]["up"]), i, n, 1)
        G.Stage.frame(self, i)
