"""Stage of film 2: the same street with a small house, its front door and a garden gate.  Figures, light and glass come from video 12."""
import bpy, math, os
import numpy as np, cv2
from mathutils import Vector
from bl import *
import anim as A, char3d as C, set3d as S, props_v12 as P, body_v12 as B
import stage_v12 as G12
from stage_v12 import body_mat, heart_mat, windows, read_exr, quats, _attr, VELK
import film2_sorrys as V

MINT = (0.010, 0.330, 0.215)                 # the gate: this green is nowhere else
HEART = 0.220
WY, HX0, HX1 = V.GY, 3.80, 9.6               # house front: plane, left corner, right end
DOOR = 4.50


# ------------------------------------------------------------------ the crack drawing
def crack_map(n=768, seed=4):
    """R = line, G = order (0..1) in which the 26 cracks appear; x to the left of the figure, y up, over the heart's box"""
    r = np.random.default_rng(seed); R = np.zeros((n, n), np.float32); O = np.ones((n, n), np.float32); px = lambda p: (p * [n, -n] + [0, n]).astype(np.float32)
    def jag(p, a, L, k, dev=.42):
        pts = [np.array(p, float)]
        for i in range(k):
            a2 = a + r.normal(0, dev) * (1 if i % 2 else -1); pts.append(pts[-1] + np.array([math.cos(a2), math.sin(a2)]) * L / k)
        return np.array(pts)
    def put(pts, w, o):
        m = np.zeros((n, n), np.uint8)
        for i, (a, b) in enumerate(zip(px(pts[:-1]), px(pts[1:]))):
            cv2.line(m, tuple(int(v * 16) for v in a), tuple(int(v * 16) for v in b), 255, max(2, int(round(w * (1 - .55 * i / len(pts))))), cv2.LINE_AA, 4)
        m = cv2.GaussianBlur(m, (0, 0), 1.2).astype(np.float32) / 255; k = m > .02; O[k & (O > o)] = o; np.maximum(R, m, out=R)
    main = [((.50, .80), -1.45, .62), ((.52, .60), .35, .40), ((.49, .52), -2.75, .44), ((.60, .66), 1.15, .30), ((.44, .62), 2.2, .38)]          # the first five: big and readable
    L = [jag(p, a, l, 7) for p, a, l in main]
    for i, q in enumerate(L):
        put(q, 12 - i, (i + .5) / 26)
    for i in range(5, 26):
        base = L[r.integers(0, len(L))]; p = base[r.integers(1, len(base))]; q = jag(p, r.uniform(0, 6.28), r.uniform(.18, .36), 5); L.append(q); put(q, r.uniform(4.5, 7.5), (i + .5) / 26)
    im = np.zeros((n, n, 4), np.float32); im[..., 0], im[..., 1], im[..., 3] = R, O, 1; return im[::-1].copy()


def glass_heart(name="glass_heart"):
    """a glass heart: clear, tinted, lit from inside; cracks are drawn in it one after the other and can fill with light"""
    a = crack_map(); im = bpy.data.images.new("cracks", a.shape[1], a.shape[0], float_buffer=True, is_data=True); im.pixels.foreach_set(a.ravel()); im.update(); im.pack()
    m, nt, out = node_mat(name); N = nt.nodes.new; Lk = nt.links.new
    def val(nm, v=0.0):
        x = N("ShaderNodeValue"); x.name = nm; x.outputs[0].default_value = v; return x.outputs[0]
    amt, heal, flash, alive, beat = val("crack"), val("heal"), val("flash"), val("alive", 1), val("beat")
    at = N("ShaderNodeAttribute"); at.attribute_name = "huv"; tx = N("ShaderNodeTexImage"); tx.image = im; tx.interpolation = 'Cubic'; tx.extension = 'CLIP'; Lk(at.outputs["Vector"], tx.inputs[0])
    sp = N("ShaderNodeSeparateColor"); Lk(tx.outputs[0], sp.inputs[0])
    on = math_node(nt, 'MINIMUM', math_node(nt, 'MAXIMUM', math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', amt, sp.outputs[1]), 60.0), 0.0), 1.0)
    k = math_node(nt, 'MULTIPLY', sp.outputs[0], on); lit = math_node(nt, 'MINIMUM', math_node(nt, 'MAXIMUM', math_node(nt, 'MULTIPLY', math_node(nt, 'SUBTRACT', math_node(nt, 'MULTIPLY', heal, 1.15), sp.outputs[1]), 8.0), 0.0), 1.0)
    b = N("ShaderNodeBsdfPrincipled"); col = mix_col(nt, alive, (0.006, 0.007, 0.022), (0.90, 0.030, 0.036)); Lk(col, b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = .06; b.inputs["IOR"].default_value = 1.47; Lk(math_node(nt, 'MULTIPLY', alive, .30), b.inputs["Transmission Weight"]); b.inputs["Coat Weight"].default_value = 1.0; b.inputs["Coat Roughness"].default_value = .03
    bp = N("ShaderNodeBump"); bp.inputs["Strength"].default_value = .9; bp.inputs["Distance"].default_value = .004; bp.invert = True; Lk(k, bp.inputs["Height"]); Lk(bp.outputs[0], b.inputs["Normal"])
    e0 = N("ShaderNodeEmission"); e0.inputs[0].default_value = (1.0, .012, .016, 1); Lk(beat, e0.inputs[1])
    ec = N("ShaderNodeEmission"); Lk(mix_col(nt, lit, (.80, .90, 1.0), (1.0, .43, .085)), ec.inputs[0])
    cold = math_node(nt, 'ADD', .95, math_node(nt, 'MULTIPLY', flash, 1.8)); s = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', cold, math_node(nt, 'SUBTRACT', 1.0, lit)), math_node(nt, 'MULTIPLY', lit, 2.7)); Lk(s, ec.inputs[1])
    ad = N("ShaderNodeAddShader"); Lk(b.outputs[0], ad.inputs[0]); Lk(e0.outputs[0], ad.inputs[1]); mx = N("ShaderNodeMixShader"); Lk(k, mx.inputs[0]); Lk(ad.outputs[0], mx.inputs[1]); Lk(ec.outputs[0], mx.inputs[2]); Lk(mx.outputs[0], out.inputs[0]); return m


def heart_ob(me, size):
    """the drawing's coordinates on the wrapped heart: along the arc and up"""
    v = np.empty(len(me.vertices) * 3); me.vertices.foreach_get("co", v); v = v.reshape(-1, 3); R = A.R_TORSO * .99; x = np.arctan2(v[:, 0], -v[:, 1]) * R - .022; uv = np.stack([x / size + .5, (v[:, 2] - v[:, 2].min()) / (v[:, 2].max() - v[:, 2].min()), 0 * x], -1)
    me.attributes.new("huv", 'FLOAT_VECTOR', 'POINT').data.foreach_set("vector", uv.astype(np.float32).ravel())


# ------------------------------------------------------------------ props
def materials():
    m, nt, out = node_mat("gate_paint"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (30, 30, 2.2); nt.links.new(tc.outputs["Object"], mp.inputs[0])
    nz = noise(nt, mp.outputs[0], 1.5, 5, .6); c = ramp(nt, nz.outputs["Fac"], [(.25, tuple(x * .72 for x in MINT)), (.7, MINT)]); nt.links.new(c.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .42; b.inputs["Coat Weight"].default_value = .35; b.inputs["Coat Roughness"].default_value = .2
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .35; bp.inputs["Distance"].default_value = .003; nt.links.new(nz.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); nt.links.new(b.outputs[0], out.inputs[0])
    principled("petal", (.80, .78, .76), rough=.55, sheen=.3); bpy.data.materials["petal"].node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = .12
    principled("flower_eye", (.62, .30, .035), rough=.7); principled("stem", (.060, .028, .055), rough=.55)
    principled("ham_wood", (.20, .085, .035), rough=.45, coat=.3); principled("ham_steel", (.42, .44, .50), rough=.28, metal=1.0); principled("nail", (.55, .56, .60), rough=.3, metal=1.0)
    m, nt, out = node_mat("splinter"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = (.9, .55, .6, 1); b.inputs["Roughness"].default_value = .05; b.inputs["Metallic"].default_value = .3; b.inputs["Emission Color"].default_value = (.85, .9, 1, 1); b.inputs["Emission Strength"].default_value = 1.6; nt.links.new(b.outputs[0], out.inputs[0])


def data_of(mb, name, bevel=0.0, seg=2):
    o = mb.build(name, bevel=bevel, bevel_seg=seg)
    if bevel:
        dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.name = name
    else:
        me = o.data
    bpy.data.objects.remove(o, do_unlink=True); return me


def flower_mesh(seed=0):
    r = np.random.default_rng(seed); mb = MB(); t = np.linspace(V.ST0, V.ST1, 7); bend = lambda z: np.array([.006 * math.sin(9 * z + seed), .010 * math.sin(6 * z + 2 * seed) * (z - V.ST0), z])
    for a, b in zip(t[:-1], t[1:]):
        mb.cyl(bend(a), bend(b), .0052, "stem", 8, caps=False)
    R = V.BLOOM; tilt = math.radians(58); ct, st = math.cos(tilt), math.sin(tilt); O = bend(V.ST1); M = lambda p: O + np.array([p[0], p[1] * ct + p[2] * st, -p[1] * st + p[2] * ct])        # the face nods towards +y
    for layer, (n, L, w, up, z0) in enumerate(((11, 1.0, .30, .10, 0), (9, .80, .27, .42, .004), (6, .52, .22, .85, .008))):
        for i in range(n):
            a = 2 * math.pi * (i + .5 * layer) / n + r.normal(0, .06); l = R * L * r.uniform(.92, 1.06); u = up + r.normal(0, .06); vs, m = [], 6
            for j in range(m + 1):
                s = j / m; wd = R * w * math.sin(math.pi * min(s * .86 + .10, 1)) ** .8; rad = l * s * math.cos(u * s); z = z0 + l * s * math.sin(u * s) * .9 - .10 * l * s ** 3
                for q, dz in ((-1, .16), (0, 0), (1, .16)):
                    vs.append(M((rad * math.cos(a) - q * wd * math.sin(a), rad * math.sin(a) + q * wd * math.cos(a), z + dz * wd)))
            f = [(j * 3 + q, j * 3 + q + 1, j * 3 + q + 4, j * 3 + q + 3) for j in range(m) for q in range(2)]; mb.add(vs, f, "petal", True)
    mb.sphere(M((0, 0, .010)), R * .20, "flower_eye", 12, 8, (1, 1, .7)); me = data_of(mb, f"flower{seed}")
    return me


def picket_mesh():
    mb = MB(); w, d = .040, .011; pr = [(-w, 0), (w, 0), (w, .94), (0, 1.0), (-w, .94)]; n = 5; vs = [(x, -d, z) for x, z in pr] + [(x, d, z) for x, z in pr]
    mb.add(vs, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], "gate_paint"); me = data_of(mb, "picket", .004); return me


def nails_mesh():
    mb = MB(); [mb.cyl((0, -.012, z), (0, -.0165, z), .0075, "nail", 12) for z in V.NAIL_Z]; return data_of(mb, "nails")


def gframe_mesh():
    mb = MB(); w = V.GX1 - V.GX0
    for z in V.NAIL_Z:
        mb.box((w / 2, .012, z), (w, .034, .062), "gate_paint")
    a = np.array([.05, .012, V.NAIL_Z[0]]); b = np.array([w - .05, .012, V.NAIL_Z[1]]); c = (a + b) / 2; L = np.linalg.norm(b - a); th = math.atan2(b[2] - a[2], b[0] - a[0])
    q = np.array([(x, y, z) for z in (-.026, .026) for y in (-.012, .012) for x in (-L / 2, L / 2)]); q = np.stack([q[:, 0] * math.cos(th) - q[:, 2] * math.sin(th), q[:, 1] + .010, q[:, 0] * math.sin(th) + q[:, 2] * math.cos(th)], -1) + c; mb.add(q, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], "gate_paint"); return data_of(mb, "gframe", .004)


def hammer_mesh():
    mb = MB(); mb.cyl((0, 0, -.075), (0, 0, .235), .0135, "ham_wood", 14, r2=.0115); mb.cyl((0, -.030, .235), (0, .052, .235), .0185, "ham_steel", 16); mb.cyl((0, .052, .235), (0, .066, .235), .023, "ham_steel", 16); mb.box((0, -.055, .235), (.030, .055, .016), "ham_steel"); return data_of(mb, "hammer", .002)


def shard_mesh():
    mb = MB(); p = [(-.010, 0, -.007), (.012, 0, -.004), (-.002, 0, .015)]; q = [(x, .003, z) for x, _, z in p]; mb.add(p + q, [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)], "splinter"); return data_of(mb, "shard")


# ------------------------------------------------------------------ the street with a small house
def street():
    S.make_materials(); L = S.LIN
    S.mat_room("room_teal", L((90, 130, 255)), 1.0); S.mat_room("room_warm", L((255, 158, 80)), 2.3); S.mat_room("room_rose", L((255, 120, 70)), 1.3); S.mat_room("room_violet", L((110, 90, 255)), 1.1); S.mat_room("door_light", L((255, 170, 92)), 2.6)
    for nd in bpy.data.materials["concrete"].node_tree.nodes:
        if nd.type == 'VALTORGB' and [round(e.position, 2) for e in nd.color_ramp.elements] == [.52, .60]:
            nd.color_ramp.elements[1].position = 1.0; nd.color_ramp.elements[0].position = .97; nd.name = "dry"
        elif nd.type == 'VALTORGB' and abs(nd.color_ramp.elements[0].color[0] - .42) < .01:
            nd.color_ramp.elements[0].color = (.27, .27, .27, 1)
    assert "dry" in bpy.data.materials["concrete"].node_tree.nodes
    S.SKY["storm"] = ([(0.48, (20, 22, 44)), (0.52, (66, 56, 104)), (0.58, (34, 50, 116)), (0.75, (16, 28, 76)), (1.0, (6, 10, 34))], ((70, 90, 150), (14, 20, 50)), 1.6)
    sb = S.SetBuilder(3); sb.street(); br = ["brick_red", "brick_brown", "brick_red", "brick_dark"]; nums = iter(range(3, 99, 2)); x, i = -38.0, 0
    while x < 46.0:
        n = next(nums)
        if -21 < x < 29 and not 3.0 < x < 9.0:
            sb.house(x, 6.0, br[i % 4], door_bay=(0 if i % 2 == 0 else 2), number=n, garden=not -3 < x < 3)
        x += 6.0; i += 1
    for lx in np.arange(-36, 40, 13.0) + 4.0:
        if -20 < lx < 32:
            sb.street_lamp(lx)
    # the house: brick front, corner, door at street level, one window
    w = sb.M("wall_near"); g = V.g; top = 7.5; op = [(DOOR - .50, DOOR + .50, g, g + 2.62), (6.05, 7.15, g + .85, g + 2.55)]; S.wall_with_openings(w, HX0, HX1, g, top, WY, .22, op, "brick_red"); w.quad((HX0, 5.6, g), (HX0, WY, g), (HX0, WY, top), (HX0, 5.6, top), "brick_red"); w.quad((HX1, WY, g), (HX1, 5.6, g), (HX1, 5.6, top), (HX1, WY, top), "brick_red")
    tr = sb.M("trim"); tr.box(((HX0 + HX1) / 2, WY - .02, g + .14), (HX1 - HX0 + .06, .07, .28), "stone"); dm = sb.M("door"); yd = WY + .13
    for s in (-1, 1):
        tr.box((DOOR + s * .575, WY - .03, g + 1.36), (.15, .12, 2.72), "stone")
    tr.box((DOOR, WY - .05, g + 2.76), (1.46, .18, .16), "stone"); tr.box((DOOR, WY - .15, g + .045), (1.30, .42, .09), "stone")
    dm.box((DOOR, yd, g + 1.10), (.94, .06, 2.04), "wood_door"); dm.box((DOOR, yd - .02, g + 2.16), (1.0, .10, .07), "frame"); dm.box((DOOR, yd + .02, g + 2.40), (1.0, .03, .42), "door_light")
    for s in (-1, 1):
        for z, h, mt in ((1.58, .80, "door_light"), (.62, .72, "wood_door")):
            dm.box((DOOR + s * .215, yd - .032, g + z), (.34, .02, h + .06), "frame" if mt == "door_light" else "wood_door"); dm.box((DOOR + s * .215, yd - .046, g + z), (.28, .015, h), mt)
    dm.sphere((DOOR - .39, yd - .075, g + 1.08), .032, "brass", 14, 10)
    sb.M("lamp").box((DOOR + .86, WY - .12, g + 2.05), (.15, .15, .24), "lamp_glass"); sb.M("lamp").box((DOOR + .86, WY - .12, g + 2.20), (.21, .21, .05), "iron"); sb.lights.append(((DOOR + .86, WY - .30, g + 2.05), (1.0, .62, .32), 16.0, .06))
    q = sb.M("room"); q.quad((5.7, WY + 1.4, g + .5), (7.5, WY + 1.4, g + .5), (7.5, WY + 1.4, g + 2.9), (5.7, WY + 1.4, g + 2.9), "room_warm"); fr = sb.M("frame")
    for xx in (6.08, 6.60, 7.12): fr.box((xx, WY + .12, g + 1.70), (.05, .06, 1.7), "frame")
    for zz in (.88, 1.70, 2.52): fr.box((6.60, WY + .12, g + zz), (1.1, .06, .05), "frame")
    tr.box((6.60, WY - .05, g + .80), (1.36, .16, .10), "stone"); tr.box((6.60, WY - .02, g + 2.66), (1.36, .10, .22), "stone")
    # gate posts, low iron fence, a wet garden behind
    for x in (V.GX0 - .10, V.GX1 + .115):
        tr.box((x, WY + .01, g + .60), (.15, .15, 1.20), "granite"); tr.box((x, WY + .01, g + 1.23), (.20, .20, .06), "granite")
    ir = sb.M("iron"); xs = np.arange(-3.2, V.GX0 - .2, .13)
    for x in xs: ir.cyl((x, WY, g), (x, WY, g + 1.02), .010, "iron", 6); ir.sphere((x, WY, g + 1.04), .02, "iron", 6, 4)
    for z in (.14, .90): ir.cyl((xs[0], WY, g + z), (V.GX0 - .17, WY, g + z), .016, "iron", 8)
    ob = sb.build(); windows(ob["room"]); S.sky("storm"); S.moon(strength=.55, color=(.36, .52, 1.0))
    return ob


class Stage:
    def __init__(self, spp=24, res=(1080, 1920)):
        reset(); self.rig = B.Rig(); street(); materials(); self.fig = body_mat(); self.hm = glass_heart(); sc = S.render_setup(res, spp, 0.0); self.sc = sc
        c = sc.cycles; c.adaptive_threshold = .012; c.max_bounces = 8; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 8; c.transparent_max_bounces = 8; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.sample_clamp_indirect = 6.0; c.seed = 7; c.use_light_tree = True; c.blur_glossy = .3
        sc.render.use_motion_blur = True; sc.render.use_persistent_data = False; sc.view_layers[0].use_pass_z = True; s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '16'; s.exr_codec = 'ZIP'
        cd = bpy.data.cameras.new("cam"); self.cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(self.cam); sc.camera = self.cam; self.cam.rotation_mode = 'QUATERNION'; cd.dof.use_dof = True; cd.clip_start = .05; cd.dof.aperture_blades = 9
        self.F = collection("Figures"); self.D = dict(flower=[flower_mesh(i) for i in range(5)], picket=[picket_mesh()], gframe=[gframe_mesh()], hammer=[hammer_mesh()], shard=[shard_mesh()], nails=[nails_mesh()]); self.keep = {m for v in self.D.values() for m in v}

    def _ob(self, name, data):
        o = bpy.data.objects.new(name, data); o.rotation_mode = 'QUATERNION'; self.F.objects.link(o); return o

    def begin(self, sh):
        for o in list(self.F.objects):
            d = o.data; bpy.data.objects.remove(o, do_unlink=True)
            if isinstance(d, bpy.types.Mesh) and not d.users and d not in self.keep: bpy.data.meshes.remove(d)
        for l in [l for l in bpy.data.lights if l.name.startswith("fx_") and not l.users]: bpy.data.lights.remove(l)
        self.shot = sh; self.act = []; self.pr = []; f = self.rig.F
        for ac in sh["actors"]:
            d = dict(ac=ac); me = bpy.data.meshes.new(ac["name"]); me.vertices.add(self.rig.n); me.loops.add(f.size); me.polygons.add(len(f)); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, np.int32)); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.materials.append(self.fig); d["me"] = me; d["body"] = self._ob(ac["name"], me)
            he = ac["name"] == "he"; hm = C.heart_mesh(ac["name"] + "_heart", size=HEART if he else .13, depth=.046 if he else .024, radius=A.R_TORSO * .99); d["hm"] = self.hm if he else heart_mat("heart_" + ac["name"]); hm.materials.append(d["hm"]); d["heart"] = self._ob(ac["name"] + "_heart", hm)
            if he: heart_ob(hm, HEART)
            self.act.append(d)
        for i, p in enumerate(sh["props"]):
            D = self.D[p["kind"]]; o = self._ob(p["name"], D[i % len(D)]); x = [o]
            if p["kind"] == "picket": x.append(self._ob(p["name"] + "_nails", self.D["nails"][0]))
            self.pr.append((p, x))
        fc = bpy.data.collections.get("OnlyFigures") or bpy.data.collections.new("OnlyFigures"); gc = bpy.data.collections.get("OnlyGate") or bpy.data.collections.new("OnlyGate")
        for c in (fc, gc):
            for o in list(c.objects): c.objects.unlink(o)
        far = {"gframe", "picket", "hammer"}
        for d in self.act:
            for o in (d["body"], d["heart"]):
                if d["ac"]["name"] != "mender" or sh["u"] == 12: fc.objects.link(o)
                if d["ac"]["name"] == "mender": gc.objects.link(o)
        for p, x in self.pr:
            for o in x: (gc if p["kind"] in far and not (p["kind"] == "hammer" and sh["u"] == 12) else fc).objects.link(o)
        for k, L in enumerate(sh["lights"]):
            if L.get("gold"): continue
            ld = bpy.data.lights.new(f"fx_{k}", 'AREA'); ld.shape = 'DISK'; ld.size = L.get("size", 1.0); ld.color = L["col"]; ld.energy = L["e"]; ld.spread = math.radians(150); lo = self._ob(f"fx_{k}", ld); lo.location = L["loc"]; look_at(lo, L["aim"]); lo.visible_camera = False; lo.light_linking.receiver_collection = gc if L.get("only") else fc; L["_o"] = lo.name

    @staticmethod
    def _key(o, p, q, i, n, s=1.0):
        a, b = max(i - 1, 0), min(i + 1, n - 1); o.scale = (s,) * 3
        if np.abs(p[b] - p[a]).max() < 1e-5 and np.abs(q[b] - q[a]).max() < 1e-5:
            o.animation_data_clear(); o.location = p[i]; o.rotation_quaternion = q[i]; return
        for d in (-1, 0, 1):
            j = min(max(i + d, 0), n - 1); o.location = p[j]; o.rotation_quaternion = q[j]; o.keyframe_insert("location", frame=1000 + d); o.keyframe_insert("rotation_quaternion", frame=1000 + d)

    def frame(self, i):
        sh, rig, sc = self.shot, self.rig, self.sc; n = sh["n"]; dt = 1 / 30.0
        for d in self.act:
            ac = d["ac"]; vis = bool(ac["vis"][i]) if "vis" in ac else True; d["body"].hide_render = d["heart"].hide_render = not vis
            if not vis: continue
            i0, i1 = max(i - 1, 0), min(i + 1, n - 1); po = lambda j: rig.pose(ac["a"][j], ac["b"][j], ac["h"][j]); W = po(i); mv = np.abs(ac["a"][i1] - ac["a"][i0]).max() + np.abs(ac["b"][i1] - ac["b"][i0]).max()
            vel = (po(i1) - po(i0)) / ((i1 - i0) * dt) if mv > 5e-4 and "prev" not in ac else np.zeros_like(W)
            if "prev" in ac: vel = (rig.pose(*(q[i] for q in ac["next"])) - rig.pose(*(q[i] for q in ac["prev"]))) / ac["dtv"]
            me = d["me"]; st, hg = self.shade(ac, i); me.vertices.foreach_set("co", W.astype(np.float32).ravel()); _attr(me, "st", 'FLOAT_COLOR').data.foreach_set("color", st.astype(np.float32).ravel()); _attr(me, "hg").data.foreach_set("value", hg.astype(np.float32)); _attr(me, "sn").data.foreach_set("value", np.zeros(rig.n, np.float32)); _attr(me, "velocity", 'FLOAT_VECTOR').data.foreach_set("vector", (vel / 30.0).astype(np.float32).ravel() * VELK); me.update()
            fr = ac["fr"]; hp = fr["P"] + fr["sp"] * (A.LS * .76 - .06); al, be = float(ac["alive"][i]), float(ac["beat"][i])
            if "prev" in ac:
                d["heart"].animation_data_clear(); d["heart"].location = hp[i]; d["heart"].rotation_quaternion = ac["qh"][i]
            else: self._key(d["heart"], hp, ac["qh"], i, n)
            N = d["hm"].node_tree.nodes
            if ac["name"] == "he":
                for k, v in (("crack", sh["crack"][i]), ("heal", sh["heal"][i]), ("flash", sh["flash"][i]), ("alive", al), ("beat", be * .20)): N[k].outputs[0].default_value = float(v)
            else:
                b = N["bsdf"].inputs; b["Base Color"].default_value = (*(np.array((.02, .004, .012)) * (1 - al) + np.array((.42, .002, .012)) * al), 1); b["Emission Strength"].default_value = be * .42
        for p, x in self.pr:
            for o in x:
                o.hide_render = not bool(p["vis"][i])
                if p["vis"][i]: self._key(o, p["p"], p["q"], i, n, p["s"])
        sc.render.motion_blur_shutter = sh.get("shutter", .5); wn = bpy.data.node_groups["WinOn"].nodes; wn["on"].outputs[0].default_value = float(sh["win"][i]); wn["step"].outputs[0].default_value = float(sh["wstep"][i])
        for L in sh["lights"]:
            if "k" in L and "_o" in L: bpy.data.objects[L["_o"]].data.energy = L["e"] * float(L["k"][i])
        cam, cd, Cm = self.cam, self.cam.data, sh["cam"]
        for d in (-1, 0, 1):
            j = min(max(i + d, 0), n - 1); cam.location = Cm["loc"][j]; look_at(cam, Cm["aim"][j]); cam.keyframe_insert("location", frame=1000 + d); cam.keyframe_insert("rotation_quaternion", frame=1000 + d)
        cd.lens = float(Cm["lens"][i]); cd.dof.focus_distance = float(Cm["focus"][i]); cd.dof.aperture_fstop = float(Cm["fstop"][i]); sc.frame_set(1000)

    def shade(self, ac, i):
        rig = self.rig; n = rig.n; al = np.full(n, float(ac["alive"][i]))
        if "chill" in ac:
            q = rig.hd + .10 * rig.hd * np.sin(9 * rig.V0[:, 2]); al = A.sstep((float(ac["chill"][i]) - q) / .34)
        be = float(ac["beat"][i]); hg = (.055 * np.exp(-(rig.hd / .13) ** 2) + .030 * np.exp(-rig.hd / .22)) * be * al; return np.stack([al, 0 * al, 0 * al, 0 * al + 1], -1), hg
