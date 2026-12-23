"""Stage of video 12: street, light, figures and props, set up once per shot and moved every frame.
Every frame is one full render of the whole scene (no layers glued together): the glass bends the real
street, gold mirrors it, and puddles cannot smear or show lamps that are not there."""
import bpy, math, os
import numpy as np
from mathutils import Vector, Quaternion
from bl import *
import anim as A, char3d as C, set3d as S, props_v12 as P, body_v12 as B

HERE = os.path.dirname(os.path.abspath(__file__))
COLD, WARM = (0.020, 0.072, 0.31), (0.74, 0.50, 0.30)
SNOW = (0.80, 0.86, 0.95)


def body_mat(name="figure"):
    """satin skin; per-vertex 'st' = (alive, gold, front glow, heart glow) and 'sn' = snow"""
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "st"
    sp = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(at.outputs["Color"], sp.inputs[0])
    alive, gold, edge = sp.outputs[0], sp.outputs[1], sp.outputs[2]
    hg = nt.nodes.new("ShaderNodeAttribute"); hg.attribute_name = "hg"
    sn = nt.nodes.new("ShaderNodeAttribute"); sn.attribute_name = "sn"
    c = mix_col(nt, alive, COLD, WARM); c = mix_col(nt, gold, c, P.GOLD); c = mix_col(nt, sn.outputs["Fac"], c, SNOW)
    nt.links.new(c, b.inputs["Base Color"])
    ns = math_node(nt, 'SUBTRACT', 1.0, sn.outputs["Fac"])
    nt.links.new(math_node(nt, 'MULTIPLY', gold, ns), b.inputs["Metallic"])
    ro = math_node(nt, 'SUBTRACT', 0.46, math_node(nt, 'MULTIPLY', gold, 0.20)); nt.links.new(ro, b.inputs["Roughness"])
    ng = math_node(nt, 'SUBTRACT', 1.0, gold)
    nt.links.new(math_node(nt, 'MULTIPLY', ng, 0.12), b.inputs["Subsurface Weight"])
    b.inputs["Subsurface Radius"].default_value = (1.0, 0.42, 0.22); b.inputs["Subsurface Scale"].default_value = 0.035
    nt.links.new(math_node(nt, 'MULTIPLY', ng, 0.25), b.inputs["Sheen Weight"])
    b.inputs["Coat Weight"].default_value = 0.12; b.inputs["Coat Roughness"].default_value = 0.25
    # light from within: red-gold round the heart, falling off with distance, never flat
    e1 = nt.nodes.new("ShaderNodeEmission"); e1.inputs[0].default_value = (1.0, 0.16, 0.06, 1); nt.links.new(hg.outputs["Fac"], e1.inputs[1])
    e2 = nt.nodes.new("ShaderNodeEmission"); e2.inputs[0].default_value = (1.0, 0.62, 0.30, 1)
    base = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', alive, ng), 0.02); nt.links.new(base, e2.inputs[1])
    e3 = nt.nodes.new("ShaderNodeEmission"); e3.inputs[0].default_value = (1.0, 0.42, 0.08, 1); nt.links.new(math_node(nt, 'MULTIPLY', edge, 3.0), e3.inputs[1])
    e4 = nt.nodes.new("ShaderNodeEmission"); e4.inputs[0].default_value = (0.05, 0.17, 1.0, 1)
    nt.links.new(math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', 1.0, alive), ng), 0.022), e4.inputs[1])
    sh = b.outputs[0]
    for e in (e1, e2, e3, e4):
        ad = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(sh, ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1]); sh = ad.outputs[0]
    nt.links.new(sh, out.inputs[0])
    return m


def heart_mat(name):
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.name = "bsdf"
    b.inputs["Base Color"].default_value = (0.02, 0.004, 0.012, 1); b.inputs["Roughness"].default_value = 0.22; b.inputs["Coat Weight"].default_value = 0.8
    b.inputs["Emission Color"].default_value = (1.0, 0.0, 0.006, 1); b.inputs["Emission Strength"].default_value = 0
    nt.links.new(b.outputs[0], out.inputs[0]); return m


def add_snow(names):
    """snow lies on whatever faces the sky; amount = value node 'snow' (0..1)"""
    ng = bpy.data.node_groups.new("SnowAmt", "ShaderNodeTree"); ng.interface.new_socket("v", in_out='OUTPUT', socket_type='NodeSocketFloat')
    v = ng.nodes.new("ShaderNodeValue"); v.name = "snow"; v.outputs[0].default_value = 0; go = ng.nodes.new("NodeGroupOutput"); ng.links.new(v.outputs[0], go.inputs[0])
    for n in names:
        m = bpy.data.materials.get(n)
        if not m:
            continue
        nt = m.node_tree; out = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'); src = out.inputs[0].links[0].from_socket
        g = nt.nodes.new("ShaderNodeGroup"); g.node_tree = ng
        ge = nt.nodes.new("ShaderNodeNewGeometry"); sx = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(ge.outputs["True Normal"], sx.inputs[0])
        up = math_node(nt, 'SMOOTH_MIN', math_node(nt, 'MAXIMUM', math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', sx.outputs[2], 0.55), 4.0), 0.0), 1.0); 
        nz = noise(nt, ge.outputs["Position"], 1.7, 6, 0.62); nf = noise(nt, ge.outputs["Position"], 26, 3, 0.6)
        th = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', nz.outputs["Fac"], 0.8), math_node(nt, 'MULTIPLY', nf.outputs["Fac"], 0.2))
        k = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', math_node(nt, 'SUBTRACT', math_node(nt, 'MULTIPLY', g.outputs[0], 0.95), th), 0.08), 7.0)
        k = math_node(nt, 'MINIMUM', math_node(nt, 'MAXIMUM', k, 0.0), 1.0); f = math_node(nt, 'MULTIPLY', k, up)
        d = nt.nodes.new("ShaderNodeBsdfPrincipled"); d.inputs["Base Color"].default_value = (*SNOW, 1); d.inputs["Roughness"].default_value = 0.75
        d.inputs["Subsurface Weight"].default_value = 0.0; d.inputs["Sheen Weight"].default_value = 0.2
        bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.5; bp.inputs["Distance"].default_value = 0.012; nt.links.new(nf.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], d.inputs["Normal"])
        mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(f, mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(d.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    return v


BUS_X = 4.0


def street():
    """the umbrella street, recoloured so nothing competes with the green scarf"""
    S.make_materials(); L = S.LIN
    S.mat_room("room_teal", L((90, 130, 255)), 1.0); S.mat_emit("neon_cyan", L((120, 90, 255)), 14.0); S.mat_emit("neon_pink", L((255, 60, 70)), 16.0)
    S.mat_room("room_warm", L((255, 158, 80)), 2.3); S.mat_room("room_rose", L((255, 120, 70)), 1.3); S.mat_room("room_violet", L((110, 90, 255)), 1.1)
    # the dark smear on the pavement was a mirror-flat puddle patch reflecting the black shelter roof: the slabs are evenly wet instead
    for nd in bpy.data.materials["concrete"].node_tree.nodes:
        if nd.type == 'VALTORGB' and [round(e.position, 2) for e in nd.color_ramp.elements] == [.52, .60]:
            nd.color_ramp.elements[1].position = 1.0; nd.color_ramp.elements[0].position = .97; nd.name = "dry"
        elif nd.type == 'VALTORGB' and abs(nd.color_ramp.elements[0].color[0] - .42) < .01:
            nd.color_ramp.elements[0].color = (.27, .27, .27, 1)
    assert "dry" in bpy.data.materials["concrete"].node_tree.nodes
    for nd in bpy.data.materials["poster"].node_tree.nodes:        # advert: night blue into a low amber sun, no magenta
        if nd.type == 'VALTORGB' and len(nd.color_ramp.elements) == 4:
            for e, c in zip(nd.color_ramp.elements, ((255, 128, 46), (196, 74, 78), (62, 52, 168), (18, 30, 108))):
                e.color = (*L(c), 1)
        if nd.type == 'EMISSION':
            nd.name = "ad"; nd.inputs["Strength"].default_value = 1.7
    S.SKY["storm"] = ([(0.48, (20, 22, 44)), (0.52, (66, 56, 104)), (0.58, (34, 50, 116)), (0.75, (16, 28, 76)), (1.0, (6, 10, 34))], ((70, 90, 150), (14, 20, 50)), 1.6)
    sb = S.SetBuilder(3); sb.street()
    x, i, nums = -42.0 + 4.0, 0, iter(range(3, 99, 2)); br = ["brick_red", "brick_brown", "brick_red", "brick_dark"]
    while x < 46.0:
        n = next(nums)
        if -21 < x < 29:
            sb.house(x, 6.0, br[i % 4], door_bay=(0 if i % 2 == 0 else 2), number=n)
        x += 6.0; i += 1
    for lx in np.arange(-36, 40, 13.0) + 4.0:
        if -20 < lx < 32:
            sb.street_lamp(lx)
    sb.bus_stop(BUS_X)
    for txt, dx, mat, col in (("Open", -1.14, "neon_pink", (1.0, 0.20, 0.16)), ("Caf\u00e9", 1.14, "neon_cyan", (0.36, 0.28, 1.0)), ("Books", -9.0, "neon_amber", (1.0, 0.55, 0.15))):
        sb.neon(txt, (4.0 + dx, S.YF + 0.08, 0.98), 0.26, mat, col, energy=16.0)
    sb.area_lights = [(p, r, (0.42, 0.55, 1.0), 10.0, z) for p, r, c, e, z in sb.area_lights]
    ob = sb.build(); windows(ob["room"])
    bpy.data.node_groups["WinOn"]; S.sky("storm"); S.moon(strength=0.55, color=(0.36, 0.52, 1.0))
    return ob


def windows(ob):
    """every window can switch on its own: face attribute 'win' = one random number per room"""
    me = ob.data; n = len(me.polygons); mi = np.empty(n, np.int32); me.polygons.foreach_get("material_index", mi); c = np.empty(n * 3); me.polygons.foreach_get("center", c); c = c.reshape(-1, 3)
    names = [m.name for m in me.materials]; back = np.array([names[i].startswith("room_") and names[i] != "room_side" for i in mi]); B_ = c[back][:, [0, 2]]
    ids = np.abs(np.sin(B_[:, 0] * 12.9898 + B_[:, 1] * 78.233) * 43758.5453) % 1; k = np.array([np.argmin(((B_ - q) ** 2).sum(1)) for q in c[:, [0, 2]]])
    me.attributes.new("win", 'FLOAT', 'FACE').data.foreach_set("value", ids[k].astype(np.float32))
    ng = bpy.data.node_groups.new("WinOn", "ShaderNodeTree"); ng.interface.new_socket("v", in_out='OUTPUT', socket_type='NodeSocketFloat')
    a = ng.nodes.new("ShaderNodeAttribute"); a.attribute_name = "win"; t = ng.nodes.new("ShaderNodeValue"); t.name = "step"; p = ng.nodes.new("ShaderNodeValue"); p.name = "on"; p.outputs[0].default_value = 1
    w = ng.nodes.new("ShaderNodeTexWhiteNoise"); w.noise_dimensions = '2D'; cv = ng.nodes.new("ShaderNodeCombineXYZ"); ng.links.new(a.outputs["Fac"], cv.inputs[0]); fl = ng.nodes.new("ShaderNodeMath"); fl.operation = "ADD"; ng.links.new(t.outputs[0], fl.inputs[0]); ng.links.new(a.outputs["Fac"], fl.inputs[1]); f2 = ng.nodes.new("ShaderNodeMath"); f2.operation = "FLOOR"; ng.links.new(fl.outputs[0], f2.inputs[0]); ng.links.new(f2.outputs[0], cv.inputs[1]); ng.links.new(cv.outputs[0], w.inputs["Vector"])
    m = ng.nodes.new("ShaderNodeMath"); m.operation = 'LESS_THAN'; ng.links.new(w.outputs["Value"], m.inputs[0]); ng.links.new(p.outputs[0], m.inputs[1]); go = ng.nodes.new("NodeGroupOutput"); ng.links.new(m.outputs[0], go.inputs[0])
    for nm in names:
        mt = bpy.data.materials[nm]; nt = mt.node_tree
        for nd in list(nt.nodes):
            sk = nd.inputs.get("Strength") if nd.type == 'EMISSION' else (nd.inputs.get("Emission Strength") if nd.type == 'BSDF_PRINCIPLED' else None)
            if sk is None:
                continue
            g = nt.nodes.new("ShaderNodeGroup"); g.node_tree = ng; mu = nt.nodes.new("ShaderNodeMath"); mu.operation = 'MULTIPLY'; mu.inputs[1].default_value = sk.default_value
            if sk.links:
                nt.links.new(sk.links[0].from_socket, mu.inputs[1])
            nt.links.new(g.outputs[0], mu.inputs[0]); nt.links.new(mu.outputs[0], sk)


def _attr(me, name, kind='FLOAT', n=1):
    return me.attributes.get(name) or me.attributes.new(name, kind, 'POINT')


class Stage:
    def __init__(self, spp=48, res=(1080, 1920)):
        reset(); self.rig = B.Rig(); street(); P.materials(); self.fig = body_mat()
        self.snow = add_snow(["asphalt", "concrete", "granite", "bench_wood", "shelter_metal", "stone", "brownstone", "iron"])
        sc = S.render_setup(res, spp, 0.0); self.sc = sc
        c = sc.cycles; c.adaptive_threshold = 0.012; c.max_bounces = 8; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 8; c.transparent_max_bounces = 8
        c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.sample_clamp_indirect = 6.0; c.seed = 7; c.use_light_tree = True; c.blur_glossy = 0.3
        sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = 0.5; sc.render.use_persistent_data = False
        vl = sc.view_layers[0]; vl.use_pass_z = True
        s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '16'; s.exr_codec = 'ZIP'
        cd = bpy.data.cameras.new("cam"); self.cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(self.cam); sc.camera = self.cam; self.cam.rotation_mode = 'QUATERNION'
        cd.dof.use_dof = True; cd.clip_start = 0.05; cd.dof.aperture_blades = 9
        self.F = collection("Figures"); self.shot = None
        self.pile = P.pile(); self.coin = P.coin_data(); self.coin2 = self.coin.copy(); m = bpy.data.materials["coin"].copy(); m.node_tree.nodes["bsdf"].inputs["Emission Strength"].default_value = 0.42; self.coin2.materials[0] = m

    # ------------------------------------------------------------- one shot
    def begin(self, sh):
        for o in list(self.F.objects):
            d_ = o.data; bpy.data.objects.remove(o, do_unlink=True)
            if isinstance(d_, bpy.types.Mesh) and not d_.users and d_ not in (self.coin, self.coin2):
                bpy.data.meshes.remove(d_)
        for l in [l for l in bpy.data.lights if l.name.startswith("fx_") and not l.users]:
            bpy.data.lights.remove(l)
        self.shot = sh; self.act = []
        for ac in sh["actors"]:
            d = dict(ac=ac); me = bpy.data.meshes.new(ac["name"])
            me.vertices.add(self.rig.n); f = self.rig.F; me.loops.add(f.size); me.polygons.add(len(f))
            me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, np.int32)); me.update(calc_edges=True)
            me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.materials.append(self.fig); d["me"] = me; d["body"] = self._ob(ac["name"], me)
            hm = C.heart_mesh(ac["name"] + "_heart", size=0.13, depth=0.024, radius=A.R_TORSO * 0.99); d["hm"] = heart_mat("heart_" + ac["name"]); hm.materials.append(d["hm"]); d["heart"] = self._ob(ac["name"] + "_heart", hm)
            if ac.get("bun"):
                me2 = C.sphere_mesh("bun", 0.085, scale=(1, 1, .9)); me2.materials.append(bpy.data.materials["hat_silk"]); d["bun"] = self._ob("bun", me2)
            if ac.get("hat") is not None:
                d["hat"] = P.hat(ac["name"] + "_hat", self.F); d["band"] = d["hat"].children[0]
            if ac.get("scarf"):
                V, F, UV = P.wrap_mesh(); me3 = bpy.data.meshes.new("wrap"); me3.from_pydata(V.tolist(), [], F); me3.update(); P.set_uv(me3, UV); me3.materials.append(bpy.data.materials["wool"])
                me3.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); d["wrap"] = self._ob("wrap", me3); d["tails"] = []
                for k, V in enumerate(ac["scarf"]):
                    n, M, nr = V.shape[:3]; F, UV = P.band_mesh(M, nr); mt = bpy.data.meshes.new("tail"); mt.from_pydata(V[0].reshape(-1, 3).tolist(), [], F); mt.update(); P.set_uv(mt, UV)
                    mt.materials.append(bpy.data.materials["wool"]); mt.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); d["tails"].append(self._ob(f"tail{k}", mt))
            self.act.append(d)
        self.jar = None
        if sh.get("jar") is not None:
            V, F = P.lathe(P.jar_profile(), 72); self.jar = P.mesh("jar", V, F, "jar_glass", self.F); self.pc = []
            for i in range(len(self.pile[0])):
                self.pc.append(self._ob(f"pile{i}", self.coin))
            self.rim = P.mesh("rim", *P.rim_snow(), "rim_snow", self.F)
            ld = bpy.data.lights.new("fx_jar", 'POINT'); ld.color = (1.0, 0.50, 0.14); ld.shadow_soft_size = 0.05; self.jl = self._ob("fx_jar", ld); self.jl.visible_camera = False; self.jl.visible_glossy = False; self.jl.visible_transmission = False
        self.loose = [self._ob(f"loose{i}", self.coin2) for i in range(len(sh.get("coins", [])))]
        if "flake" in sh:
            self.flake = P.mesh("flake", *P.flake(), "flake", self.F, smooth=False)
        fc = bpy.data.collections.get("OnlyFigures") or bpy.data.collections.new("OnlyFigures")
        for o in list(fc.objects):
            fc.objects.unlink(o)
        for o in self.F.objects:
            if o.type == 'MESH':
                fc.objects.link(o)
        rich = any("gold" in ac for ac in sh["actors"]); sh["lights"] = [L for L in sh.get("lights", []) if rich or not L.get("gold")]
        for k, L in enumerate(sh.get("lights", [])):          # film light: shapes the figures, leaves the street alone
            ld = bpy.data.lights.new(f"fx_{k}", 'AREA'); ld.shape = 'DISK'; ld.size = L.get("size", 1.0); ld.color = L["col"]; ld.energy = L["e"]; ld.spread = math.radians(L.get("spread", 150))
            lo = self._ob(f"fx_{k}", ld); lo.location = L["loc"]; look_at(lo, L["aim"]); lo.visible_camera = False
            if L.get("only"):
                oc = bpy.data.collections.get("OnlyOne") or bpy.data.collections.new("OnlyOne")
                for d in self.act:
                    if d["ac"]["name"] == L["only"]:
                        for o in [d["body"], d["wrap"], *d["tails"]]:
                            if o.name not in oc.objects:
                                oc.objects.link(o)
                lo.light_linking.receiver_collection = oc
            elif L.get("gold"):
                gc = bpy.data.collections.get("OnlyGold") or bpy.data.collections.new("OnlyGold")
                for d in self.act:
                    if "gold" in d["ac"] and d["body"].name not in gc.objects:
                        gc.objects.link(d["body"])
                lo.light_linking.receiver_collection = gc
            elif not L.get("set"):
                lo.light_linking.receiver_collection = fc
            L["_o"] = f"fx_{k}"

    def _ob(self, name, data):
        o = bpy.data.objects.new(name, data); o.rotation_mode = 'QUATERNION'; self.F.objects.link(o); return o

    @staticmethod
    def _key(o, p, q, i, n, sub, s=1.0):
        """rigid prop at sample i, moving to i+1 (three keys give Cycles its blur)"""
        fr = bpy.context.scene.frame_current
        for d in (-1, 0, 1):
            j = min(max(i + d, 0), n - 1); o.location = p[j]; o.rotation_quaternion = q[j]
            o.keyframe_insert("location", frame=1000 + d / sub); o.keyframe_insert("rotation_quaternion", frame=1000 + d / sub)
        o.scale = (s,) * 3

    def frame(self, i):
        """place everything at sample i of the shot (samples = frames * sub)"""
        sh = self.shot; sub = sh.get("sub", 1); rig = self.rig; sc = self.sc
        dt = 1 / (30.0 * sub)
        for d in self.act:
            ac = d["ac"]; n = len(ac["a"]); s = ac.get("s", 1.0); s = float(s[i]) if np.ndim(s) else s; vis = ac["vis"][i] if "vis" in ac else True
            for k in ("body", "heart", "hat", "band", "bun", "wrap"):
                if k in d:
                    d[k].hide_render = bool(not vis)
            if not vis:
                continue
            i0, i1 = max(i - 1, 0), min(i + 1, n - 1)
            sz = lambda j: float(ac["s"][j]) if np.ndim(ac.get("s", 1.0)) else s
            sc_ = lambda j: rig.pose(ac["a"][j] / sz(j), ac["b"][j] / sz(j), ac["h"][j]) * sz(j)
            V = sc_(i); moved = np.abs(ac["a"][i1] - ac["a"][i0]).max() + np.abs(ac["b"][i1] - ac["b"][i0]).max()
            vel = (sc_(i1) - sc_(i0)) / ((i1 - i0) * dt) if moved > 5e-4 else np.zeros_like(V)
            if "prev" in ac:
                vel = (rig.pose(*(q[i] for q in ac["next"])) - rig.pose(*(q[i] for q in ac["prev"]))) / ac["dtv"]
            me = d["me"]
            st, hg, sn, off = self.shade(ac, i, V)
            if off is not None:
                V = V + off
            me.vertices.foreach_set("co", V.astype(np.float32).ravel())
            a = _attr(me, "st", 'FLOAT_COLOR'); a.data.foreach_set("color", st.astype(np.float32).ravel())
            _attr(me, "hg").data.foreach_set("value", hg.astype(np.float32)); _attr(me, "sn").data.foreach_set("value", sn.astype(np.float32))
            _attr(me, "velocity", 'FLOAT_VECTOR').data.foreach_set("vector", (vel / 30.0 * 1.0).astype(np.float32).ravel() * VELK); me.update()
            fr = ac["fr"]; Q = lambda f, u, ax="X": C.quat_frame(f, u, forward_axis=ax)
            j = [i0, i, i1]
            hp = fr["P"] + fr["sp"] * (A.LS * 0.76 - 0.06) * s
            self._key(d["heart"], hp, ac["qh"], i, n, sub, s)
            al, be = float(ac["alive"][i]), float(ac["beat"][i]); g = float(ac["gold"][i]) if "gold" in ac else -1
            bs = d["hm"].node_tree.nodes["bsdf"].inputs
            gold = g > 0.85
            bs["Base Color"].default_value = (0.55, 0.24, 0.04, 1) if gold else (*(np.array((0.02, 0.004, 0.012)) * (1 - al) + np.array((0.42, 0.002, 0.012)) * al), 1)
            bs["Metallic"].default_value = 1.0 if gold else 0.0; bs["Emission Strength"].default_value = 0.0 if gold else be * .42
            if "bun" in d:
                self._key(d["bun"], fr["H"] + (fr["hu"] * 0.08 - fr["hf"] * 0.17) * s, ac["qhd"], i, n, sub, s)
            if "hat" in d:
                hs = float(ac["hat"][i]); d["hat"].hide_render = d["band"].hide_render = bool(hs < 0.02 or not vis)
                self._key(d["hat"], fr["H"] + fr["hu"] * (A.HEAD_R * 0.90 * s + ac["hatz"][i]), ac["qhd"], i, n, sub, max(hs, .02) * s)
            if "wrap" in d:
                self._key(d["wrap"], fr["C"] + fr["sp"] * 0.062 * s, ac["qc"], i, n, sub, s)
                for T, o in zip(ac["scarf"], d["tails"]):
                    m = o.data; m.vertices.foreach_set("co", T[i].astype(np.float32).ravel()); v = (T[i1] - T[i0]) / ((i1 - i0) * dt)
                    _attr(m, "velocity", 'FLOAT_VECTOR').data.foreach_set("vector", (v / 30.0).astype(np.float32).ravel() * VELK); m.update()
        n = sh["n"]
        if self.jar:
            J = sh["jar"]; self._key(self.jar, J["p"], J["q"], i, n, sub); cnt = J["count"][i]
            rs = float(J["rim"][i]); self.rim.hide_render = rs < .02; self._key(self.rim, J["p"], J["q"], i, n, sub); self.rim.scale = (1, 1, 1)
            if rs >= .02:
                V0 = P.rim_snow()[0]; V1 = V0.copy(); V1[:, 2] = P.JH - .004 + (V0[:, 2] - P.JH + .004) * rs; self.rim.data.vertices.foreach_set("co", V1.astype(np.float32).ravel()); self.rim.data.update()
            R = [Quaternion(J["q"][min(max(i + d, 0), n - 1)]) for d in (-1, 0, 1)]
            for k, o in enumerate(self.pc):
                o.hide_render = bool(k >= cnt)
                if k < cnt:
                    for d, r in zip((-1, 0, 1), R):
                        o.location = Vector(J["p"][min(max(i + d, 0), n - 1)]) + r @ Vector(self.pile[0][k]); o.rotation_quaternion = r @ Quaternion(self.pile[1][k])
                        o.keyframe_insert("location", frame=1000 + d / sub); o.keyframe_insert("rotation_quaternion", frame=1000 + d / sub)
            top = 0.03 + 0.6 * (self.pile[0][min(cnt, len(self.pile[0])) - 1][2] if cnt else 0); self.jl.location = Vector(J["p"][i]) + R[1] @ Vector((0, 0, max(top, J.get("lz", 0.05)))); self.jl.data.energy = J["light"][i]
        if "flake" in sh:
            K = sh["flake"]; self.flake.hide_render = bool(not K["vis"][i])
            if K["vis"][i]:
                self._key(self.flake, K["p"], K["q"], i, n, sub)
        ad = float(sh["ad"][i]); bpy.data.materials["poster"].node_tree.nodes["ad"].inputs["Strength"].default_value = 1.7 * ad
        for o in bpy.data.objects:
            if o.type == 'LIGHT' and o.name[0] == "A" and o.name[1:].isdigit():
                o.data.energy = 10.0 * ad
        sc.render.motion_blur_shutter = sh.get("shutter", .5)
        for c, o in zip(sh.get("coins", []), self.loose):
            o.hide_render = bool(not c["vis"][i])
            if c["vis"][i]:
                self._key(o, c["p"], c["q"], i, n, sub)
        self.snow.outputs[0].default_value = float(sh["snow"][i])
        wn = bpy.data.node_groups["WinOn"].nodes; wn["on"].outputs[0].default_value = float(sh["win"][i]); wn["step"].outputs[0].default_value = float(sh["wstep"][i])
        for L in sh.get("lights", []):
            if "k" in L:
                bpy.data.objects[L["_o"]].data.energy = L["e"] * float(L["k"][i])
        cam = self.cam; cd = cam.data; Cm = sh["cam"]
        for d in (-1, 0, 1):
            j = min(max(i + d, 0), n - 1); cam.location = Cm["loc"][j]; look_at(cam, Cm["aim"][j]); cam.keyframe_insert("location", frame=1000 + d / sub); cam.keyframe_insert("rotation_quaternion", frame=1000 + d / sub)
        cd.lens = float(Cm["lens"][i]); cd.dof.focus_distance = float(Cm["focus"][i]); cd.dof.aperture_fstop = float(Cm["fstop"][i])
        sc.frame_set(1000)

    def shade(self, ac, i, V):
        """per-vertex state: who is warm, who is gold, where the light is spreading"""
        rig = self.rig; pt = rig.path; pL, pR = pt["L"], pt["R"]; n = rig.n
        if "warm" in ac and ac["warm"] is not None:            # warmth runs out from the hands
            w = float(ac["warm"][i]); p = {"L": pL, "R": pR, "B": np.minimum(pL, pR)}[ac.get("whand", "B")]
            al = A.sstep((w - p) / (0.22 + .25 * (1 - A.sstep(w / .4)))); ed = np.exp(-((w - 0.10 - p) / 0.07) ** 2) * A.sstep((w - .02) / .16) * float(ac.get("spark", np.ones(i + 1))[i])
        else:
            al = np.full(n, float(ac["alive"][i])); ed = np.zeros(n)
        if "chill" in ac:
            q = rig.hd + .10 * rig.hd * np.sin(9 * rig.V0[:, 2]); al = A.sstep((float(ac["chill"][i]) - q) / 0.34)
        go = np.zeros(n)
        if "gold" in ac:
            p = {"L": pL, "R": pR}[ac["ghand"]]; f = float(ac["gold"][i]) * 2.35 - 0.12
            go = A.sstep((f - p) / 0.05); ed = np.maximum(ed, np.exp(-((f - p) / 0.05) ** 2) * (0 < ac["gold"][i] < 1))
        be = float(ac["beat"][i]); hg = (0.055 * np.exp(-(rig.hd / 0.10) ** 2) + 0.030 * np.exp(-rig.hd / 0.22)) * be * (1 - go) * al
        st = np.stack([al, go, np.clip(ed, 0, 1), np.ones(n)], -1)
        sw = float(ac["snow"][i]) if "snow" in ac else 0.0; off = None; sn = np.zeros(n)
        if sw > 0:
            f = rig.F; e1, e2 = V[f[:, 1]] - V[f[:, 0]], V[f[:, 2]] - V[f[:, 0]]; fn = np.cross(e1, e2); N = np.zeros_like(V)
            for q in range(3):
                np.add.at(N, f[:, q], fn)
            N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
            x = rig.V0 * 23.0; nz = 0.5 + 0.22 * (np.sin(x[:, 0] + 1.7 * np.sin(x[:, 1])) + np.sin(1.31 * x[:, 1] + 1.3 * np.sin(x[:, 0] * .9)))
            zz = rig.V0[:, 2]; hand = A.sstep((np.minimum(pL, pR) - .30) / .10) * ((zz > 1.18) | (zz < .15)) * (1 - ((np.hypot(rig.V0[:, 0], rig.V0[:, 1]) < .085) & (zz > 1.2) & (zz < 1.62))); sn = hand * A.sstep((N[:, 2] - (0.98 - 0.42 * sw) + 0.22 * (nz - .5)) / 0.12) * min(sw * 2.5, 1); off = N * (sn * 0.010 * min(1, sw * 1.4))[:, None]
        return st, hg, sn, off


VELK = 30.0          # Cycles reads m/s


def quats(ac):
    fr = ac["fr"]; ac["qh"] = C.quat_frame(fr["fb"], fr["sp"], forward_axis="-Y"); ac["qhd"] = C.quat_frame(fr["hf"], fr["hu"]); ac["qc"] = C.quat_frame(fr["fb"], fr["sp"]); return ac


def read_exr(p):
    """(rgb, depth) of a frame, whichever way it was written"""
    import OpenEXR
    rgb = z = None
    with OpenEXR.File(p) as fh:
        for part in fh.parts:
            for n, c in part.channels.items():
                if rgb is None and (n in ("RGB", "RGBA") or n.endswith("Combined")):
                    rgb = np.asarray(c.pixels, np.float32)[..., :3]
                elif n == "Z" or n.endswith("Depth.Z") or n.endswith("Depth.V") or n.endswith("Depth"):
                    z = np.asarray(c.pixels, np.float32); z = z if z.ndim == 2 else z[..., 0]
        if rgb is None:
            print([list(q.channels) for q in fh.parts])
    return np.clip(np.nan_to_num(rgb, nan=0, posinf=60), 0, 400), z
