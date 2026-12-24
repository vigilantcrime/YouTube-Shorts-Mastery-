"""Stage of film 6: the house across the street, the rooms on our side, the little window and its lamp.
Built once; every shot only shows, hides and dims.  Figures, light linking and blur come from stage_v12."""
import bpy, math, os
import numpy as np
from mathutils import Vector, Quaternion
from bl import *
import stage_v12 as G, set3d as S, props_v12 as P, body_v12 as B, anim as A, film6_story as V
from stage_v12 import read_exr

L_ = S.LIN; FS, W0, YF, YG = V.FS, V.W0, V.YF, V.YG
GREEN = L_((38, 214, 110))                       # the lamp of the little window: the only green in the film
ROOM_COL = dict(amber=((255, 158, 80), 1.5), rose=((255, 122, 78), 1.35), gold=((255, 188, 84), 2.1), dance=((255, 168, 104), 1.7), stage=((255, 206, 140), 2.3), blue=((112, 124, 255), 1.0), little=((255, 184, 110), 1.7))


def value_emit(name, col, strength, vary=True):
    """glowing wall whose strength is one value node ('k')"""
    m, nt, out = node_mat(name); em = nt.nodes.new("ShaderNodeEmission"); em.name = "em"; em.inputs["Color"].default_value = (*L_(col), 1)
    v = nt.nodes.new("ShaderNodeValue"); v.name = "k"; v.outputs[0].default_value = strength; s = v.outputs[0]
    if vary:
        r = ramp(nt, noise(nt, world_pos(nt), 1.1, 3, .5).outputs["Fac"], [(.3, (.5,) * 3), (.7, (1,) * 3)]); s = math_node(nt, 'MULTIPLY', r.outputs[0], s)
    nt.links.new(s, em.inputs["Strength"]); nt.links.new(em.outputs[0], out.inputs[0]); return m


def fog_mat(name):
    """breath on cold glass round a hand"""
    m, nt, out = node_mat(name); tc = nt.nodes.new("ShaderNodeTexCoord"); ln = nt.nodes.new("ShaderNodeVectorMath"); ln.operation = 'LENGTH'; nt.links.new(tc.outputs["Object"], ln.inputs[0])
    v = nt.nodes.new("ShaderNodeValue"); v.name = "k"; v.outputs[0].default_value = 0
    r = ramp(nt, math_node(nt, 'DIVIDE', ln.outputs["Value"], .19), [(.30, (1,) * 3), (1.0, (0,) * 3)]); nz = noise(nt, world_pos(nt), 26, 4, .6); q = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', nz.outputs["Fac"], .7), .55)
    f = math_node(nt, 'MINIMUM', math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', r.outputs[0], q), math_node(nt, 'MULTIPLY', v.outputs[0], .32)), .32)
    d = nt.nodes.new("ShaderNodeBsdfDiffuse"); d.inputs[0].default_value = (.80, .86, .95, 1); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (.62, .74, 1.0, 1); e.inputs[1].default_value = .32
    ad = nt.nodes.new("ShaderNodeAddShader"); nt.links.new(d.outputs[0], ad.inputs[0]); nt.links.new(e.outputs[0], ad.inputs[1]); tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    nt.links.new(f, mx.inputs[0]); nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(ad.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0]); return m


def shade_level(nt):
    v = nt.nodes.new("ShaderNodeValue"); v.name = "k"; v.outputs[0].default_value = 1.5; return v.outputs[0]


def materials():
    P.GREEN = (.70, .62, .50); P.materials(); w = bpy.data.materials["wool"].node_tree.nodes["bsdf"]; w.inputs["Sheen Tint"].default_value = (1.0, .92, .80, 1); w.inputs["Sheen Weight"].default_value = .3   # cream wool
    pr = lambda n, c, **k: principled(n, L_(c), **k)
    pr("r_plain", (98, 92, 116), rough=.85); pr("r_plain_floor", (92, 74, 66), rough=.6, coat=.15); pr("r_white", (176, 172, 166), rough=.45, coat=.2); pr("r_ceil", (120, 118, 126), rough=.9)
    pr("r_rich", (74, 22, 34), rough=.55, sheen=.4); pr("r_rich_floor", (52, 24, 18), rough=.16, coat=.8, coat_r=.06); pr("r_gold", (0, 0, 0), rough=.24, metal=1.0); bpy.data.materials["r_gold"].node_tree.nodes[1].inputs["Base Color"].default_value = (*P.GOLD, 1)
    pr("r_cloth", (214, 206, 196), rough=.8, sheen=.3); pr("r_chair", (66, 18, 26), rough=.5, sheen=.5); pr("r_dance", (120, 70, 54), rough=.7); pr("r_wood", (140, 82, 48), rough=.22, coat=.6, coat_r=.1); pr("r_dark", (22, 20, 30), rough=.7)
    pr("r_fame", (48, 36, 72), rough=.7, sheen=.3); pr("r_marble", (34, 30, 40), rough=.08, coat=.9, coat_r=.03); pr("r_carpet", (110, 26, 30), rough=.95, sheen=.6); pr("cell_side", (150, 104, 74), rough=.8, emit=L_((255, 150, 80)), es=.30); pr("little_side", (190, 140, 100), rough=.8, emit=L_((255, 176, 104)), es=.85); [pr(n_, c_, rough=.6, emit=L_(c_), es=e_) for n_, c_, e_ in (("cell_wood", (142, 74, 40), .55), ("cell_b1", (176, 52, 44), .5), ("cell_b2", (196, 120, 60), .5), ("cell_b3", (232, 200, 160), .6), ("cell_pic", (92, 74, 150), .5))]; pr("cell_floor", (92, 62, 44), rough=.6)
    pr("curt", (96, 62, 40), rough=.9, emit=L_((255, 168, 84)), es=.045); pr("curt_dark", (46, 48, 70), rough=.9, emit=L_((70, 86, 150)), es=.03); pr("door_plain", (104, 72, 52), rough=.5, coat=.3)
    S.mat_emit("fairy", L_((255, 196, 120)), 9.0); S.mat_emit("candle", L_((255, 176, 84)), 14.0); S.mat_emit("marquee", L_((255, 214, 150)), 7.0)
    value_emit("frost", (255, 196, 128), 1.6)
    # lamp shade: green glass lit from inside, brighter low where the bulb is
    m, nt, out = node_mat("lamp_green"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = (*(np.array(GREEN) * .5), 1); b.inputs["Roughness"].default_value = .18; b.inputs["Coat Weight"].default_value = .6
    tc = nt.nodes.new("ShaderNodeTexCoord"); sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Object"], sp.inputs[0]); r = ramp(nt, math_node(nt, 'DIVIDE', math_node(nt, 'SUBTRACT', sp.outputs[2], .24), .19), [(0, (1.0,) * 3), (.45, (.52,) * 3), (1, (.16,) * 3)])
    b.inputs["Emission Color"].default_value = (*GREEN, 1); nt.links.new(math_node(nt, 'MULTIPLY', r.outputs[0], shade_level(nt)), b.inputs["Emission Strength"]); nt.links.new(b.outputs[0], out.inputs[0])


def lamp(coll, p, tag, energy=9.0):
    o = []; V1, F = P.lathe([(0, 0), (.075, 0), (.078, .012), (.060, .022), (.016, .034), (.013, .25), (0, .25)], 32); o.append(P.mesh("lampfoot" + tag, V1, F, "brass", coll))
    V1, F = P.lathe([(.158, .235)] + [(.160 * math.cos(q) ** .85, .243 + .190 * math.sin(q)) for q in np.linspace(0, 1.42, 18)] + [(.150 * math.cos(q) ** .85, .243 + .180 * math.sin(q)) for q in np.linspace(1.40, 0, 14)], 64); o.append(P.mesh("lampshade" + tag, V1, F, "lamp_green", coll))
    for q in o: q.location = p
    ld = bpy.data.lights.new("lamp" + tag, 'POINT'); ld.energy = energy; ld.color = (1.0, .74, .42); ld.shadow_soft_size = .05; lo = bpy.data.objects.new("lamp" + tag, ld); lo.location = Vector(p) + Vector((0, 0, .21)); coll.objects.link(lo); lo.visible_glossy = False; return o + [lo]


class Stage6(G.Stage):
    def __init__(self, spp=24, res=(1080, 1920)):
        reset(); self.rig = B.Rig(); S.make_materials(); materials(); self.fig = G.body_mat(); self.coin = self.coin2 = None; self.root = {}
        # what stage_v12.frame() wants to find
        ng = bpy.data.node_groups.new("WinOn", "ShaderNodeTree"); [setattr(ng.nodes.new("ShaderNodeValue"), "name", n) for n in ("on", "step")]
        next(n for n in bpy.data.materials["poster"].node_tree.nodes if n.type == 'EMISSION').name = "ad"
        self.concrete(); self.across(); self.rooms(); self.snow = G.add_snow(["asphalt", "concrete", "granite", "stone", "brownstone", "iron"])
        S.SKY["storm"] = ([(0.48, (20, 22, 44)), (0.52, (66, 56, 104)), (0.58, (34, 50, 116)), (0.75, (16, 28, 76)), (1.0, (6, 10, 34))], ((70, 90, 150), (14, 20, 50)), 1.6); S.sky("storm"); S.moon(strength=.55, color=(.36, .52, 1.0))
        sc = S.render_setup(res, spp, 0.0); self.sc = sc; c = sc.cycles; c.adaptive_threshold = .012; c.max_bounces = 8; c.diffuse_bounces = 3; c.glossy_bounces = 4; c.transmission_bounces = 8; c.transparent_max_bounces = 10
        c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.sample_clamp_indirect = 6.0; c.seed = 7; c.use_light_tree = True; c.blur_glossy = .3; sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.render.use_persistent_data = False
        sc.view_layers[0].use_pass_z = True; s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '16'; s.exr_codec = 'ZIP'
        cd = bpy.data.cameras.new("cam"); self.cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(self.cam); sc.camera = self.cam; self.cam.rotation_mode = 'QUATERNION'; cd.dof.use_dof = True; cd.clip_start = .05; cd.dof.aperture_blades = 9
        self.F = collection("Figures"); self.shot = None

    # -------------------------------------------------------------- street and house across
    @staticmethod
    def concrete():
        for nd in bpy.data.materials["concrete"].node_tree.nodes:          # evenly wet slabs (see lessons.md)
            if nd.type == 'VALTORGB' and [round(e.position, 2) for e in nd.color_ramp.elements] == [.52, .60]: nd.color_ramp.elements[1].position = 1.0; nd.color_ramp.elements[0].position = .97
            elif nd.type == 'VALTORGB' and abs(nd.color_ramp.elements[0].color[0] - .42) < .01: nd.color_ramp.elements[0].color = (.27, .27, .27, 1)

    def across(self):
        sb = S.SetBuilder(3); sb.street(-40, 30); tr = sb.M("trim"); fm = sb.M("frame"); gl = sb.M("glass"); rm = MB(); rng = np.random.default_rng(8); self.cells = {}; self.curt = {}
        doors = (-11.8, -3.1, 5.6); hs = [(-19.05, -10.35, "brick_brown"), (-10.35, -1.65, "brick_red"), (-1.65, 7.05, "brick_dark")]; top = V.floor(6) + .2
        for a, b, br in hs:
            op = []
            for x in [c for c in V.COLS if a < c < b]:
                for r in range(6):
                    zf = V.floor(r)
                    if r == 0 and x in doors: op.append((x - .65, x + .65, zf, zf + 2.75)); continue
                    op.append((x - V.WW / 2, x + V.WW / 2, zf + V.SILL, zf + V.SILL + V.WH)); self.cell(sb, x, r, rng)
            if a < V.LX < b: op.append((V.LX - V.LW / 2, V.LX + V.LW / 2, FS + V.LS_, FS + V.LS_ + V.LH)); self.little(sb)
            S.wall_with_openings(sb.M("wall_" + br), a, b, S.SW, top, YF, .30, op, br); tr.box((a, YF - .05, (top + 1) / 2), (.34, .16, top - 1), "stone")
            for r in range(7): tr.box(((a + b) / 2, YF - .05, V.floor(r) - .16), (b - a, .16, .20), "stone")
            tr.box(((a + b) / 2, YF - .25, top + .2), (b - a, .6, .5), "stone")
        for x in doors[:2] + doors[2:]: sb.door(x, {-11.8: 11, -3.1: 13, 5.6: 15}[x]); sb.stoop(x)
        for x in (-13.6, -7.6, -1.2, 4.2): sb.street_lamp(x, .30)
        sb.lights = [(p, c, e * (.75 if e > 100 else 1), q) for p, c, e, q in sb.lights]; ob = sb.build()
        # upper floors of the row on our side are never seen; it only shows as darkness in the glass

    def frame_(self, sb, x, w, z0, h, y=YF + .13):
        tr, fm = sb.M("trim"), sb.M("frame"); t = .05
        tr.box((x, YF - .06, z0 - .06), (w + .34, .24, .12), "stone"); tr.box((x, YF - .03, z0 + h + .13), (w + .30, .14, .26), "stone")
        for s in (-1, 1): tr.box((x + s * (w / 2 + .06), YF - .015, z0 + h / 2), (.12, .05, h), "stone"); fm.box((x + s * (w / 2 - t / 2), y, z0 + h / 2), (t, .07, h), "frame")
        for z in (z0 + t / 2, z0 + h - t / 2): fm.box((x, y, z), (w, .07, t), "frame")
        g = sb.M("glass"); yy = YG; g.quad((x - w / 2, yy, z0), (x + w / 2, yy, z0), (x + w / 2, yy, z0 + h), (x - w / 2, yy, z0 + h), "glass")

    def shell(self, name, x, zf, hw, depth, mat, coll, side="cell_side"):
        """room behind a window: glowing back wall, plain sides"""
        m = MB(); y0, y1 = YF + .30, YF + .30 + depth; z1 = zf + 2.75; m.quad((x - hw, y1, zf), (x + hw, y1, zf), (x + hw, y1, z1), (x - hw, y1, z1), mat)
        for s in (-1, 1): m.quad((x + s * hw, y0, zf), (x + s * hw, y1, zf), (x + s * hw, y1, z1), (x + s * hw, y0, z1), side)
        m.quad((x - hw, y0, zf), (x + hw, y0, zf), (x + hw, y1, zf), (x - hw, y1, zf), "cell_floor"); m.quad((x - hw, y0, z1), (x + hw, y0, z1), (x + hw, y1, z1), (x - hw, y1, z1), side); return m.build(name, coll)

    def cell(self, sb, x, r, rng):
        zf = V.floor(r); z0 = zf + V.SILL; self.frame_(sb, x, V.WW, z0, V.WH); C = collection("Cells"); key = (x, r)
        if (r in (1, 2, 3)) and x in (-8.9, -6.0, -3.1):
            nm = "cell_%g_%d" % key; value_emit(nm, (255, 160, 90), 1.0); self.cells[key] = dict(mat=nm, ob=self.shell(nm, x, zf, 1.18, 2.3, nm, C), decor={})
            for st in {V.STYLE[key]} | ({"gold", "dance", "stage"} if key == (V.TX, 2) else set()): self.cells[key]["decor"][st] = self.decor(st, x, zf, "%s_%g_%d" % (st, x, r))
        m = MB(); u = rng.random(); cm = "curt" if u < .30 else "curt_dark"; n = 14
        for i in range(n):                                              # drawn curtain in soft folds
            xa = x - V.WW / 2 + V.WW * i / n; xb = xa + V.WW / n; xm = (xa + xb) / 2; y = YG + .10; m.quad((xa, y, z0 - .1), (xm, y - .035, z0 - .1), (xm, y - .035, z0 + V.WH + .1), (xa, y, z0 + V.WH + .1), cm); m.quad((xm, y - .035, z0 - .1), (xb, y, z0 - .1), (xb, y, z0 + V.WH + .1), (xm, y - .035, z0 + V.WH + .1), cm)
        self.curt[key] = m.build("curtain_%g_%d" % key, C)

    def decor(self, st, x, zf, nm):
        m = MB(); y = YF + 1.6; b = YF + 2.55
        if st == "gold":
            m.cyl((x, y, zf + 2.75), (x, y, zf + 2.42), .012, "r_gold", 8); m.cyl((x, y, zf + 2.40), (x, y, zf + 2.44), .05, "r_gold", 12, r2=.26)
            for k in range(8): a = k * math.pi / 4; m.sphere((x + .26 * math.cos(a), y + .26 * math.sin(a), zf + 2.48), .035, "candle", 8, 6)
            m.box((x + .62, b, zf + 1.65), (.72, .05, .95), "r_gold"); m.box((x + .62, b - .03, zf + 1.65), (.56, .05, .79), "r_rich"); [m.box((x + s * 1.05, y + .5, zf + 1.35), (.12, .12, 2.7), "r_gold") for s in (-1, 1)]
        elif st == "dance":
            for q in (0, 1):
                for k in range(15): u = k / 14; m.sphere((x - 1.1 + 2.2 * u, y + .2 + .5 * q, zf + 2.55 - (.34 + .12 * q) * math.sin(math.pi * u)), .026, "fairy", 8, 6)
        elif st == "stage":
            for s in (-1, 1): [m.sphere((x + s * 1.02, b - .05, zf + .35 + .30 * k), .042, "marquee", 8, 6) for k in range(8)]
            [m.sphere((x - .84 + .28 * k, b - .05, zf + 2.45), .042, "marquee", 8, 6) for k in range(7)]
        else:
            s = 1 if (int(abs(x) * 10) + int(zf)) % 2 else -1; m.box((x + s * .62, b - .10, zf + .85), (.62, .26, 1.7), "cell_wood"); [m.box((x + s * (.44 + .09 * k), b - .27, zf + 1.22), (.05, .10, .26 + .03 * (k % 3)), ("cell_b1", "cell_b2", "cell_b3")[k % 3]) for k in range(5)]
            m.box((x - s * .55, b - .02, zf + 1.6), (.5, .03, .64), "cell_b3"); m.box((x - s * .55, b - .04, zf + 1.6), (.40, .03, .54), "cell_pic")
        o = m.build("decor_" + nm, collection("Cells")); return o

    def little(self, sb):
        self.frame_(sb, V.LX, V.LW, FS + V.LS_, V.LH); C = collection("Little"); value_emit("little", *ROOM_COL["little"]); self.shell("little", V.LX, FS, .68, 1.9, "little", C, "little_side"); m = MB(); m.box((V.LX, YG + .22, FS + V.LS_ - .03), (V.LW + .3, .34, .05), "r_white")
        m.box((V.LX - .30, YF + 2.12, FS + 1.62), (.34, .03, .42), "r_wood"); m.box((V.LX - .30, YF + 2.10, FS + 1.62), (.27, .03, .35), "r_plain"); m.build("little_sill", C); lamp(C, V.LAMP_, "_far", 7.0)
        m = MB(); y = YG + .09; m.quad((V.LX - .5, y, FS + .4), (V.LX + .5, y, FS + .4), (V.LX + .5, y, FS + 2.1), (V.LX - .5, y, FS + 2.1), "curt_dark"); self.lcurt = m.build("little_curtain", collection("Cells"))

    # -------------------------------------------------------------- rooms on our side
    def wall(self, name, coll, x0, x1, h, op, mat, frame="r_white", bars=(), thick=.12):
        """wall towards the street, seen from inside; op = openings (x0, x1, z0, z1) above the floor, the first is the window"""
        m = MB(); y = W0 - thick + .02; S.wall_with_openings(m, x0, x1, FS, FS + h, y, thick + .10, [(a, b, FS + c, FS + d) for a, b, c, d in op], mat); m.quad((x0, W0 + .14, FS - .3), (x1, W0 + .14, FS - .3), (x1, W0 + .14, FS), (x0, W0 + .14, FS), mat); o = [m.build(name + "_wall", coll)]
        a, b, c, d = op[0]; f = MB(); t = .055; w = b - a; zc = FS + (c + d) / 2; yf = W0 + .035
        for x in (a + t / 2, b - t / 2): f.box((x, yf, zc), (t, .07, d - c), frame)
        for z in (c + t / 2, d - t / 2): f.box(((a + b) / 2, yf, FS + z), (w, .07, t), frame)
        for x in bars: f.box((x, yf, zc), (.045, .06, d - c), frame)
        for x, wd in ((a - .05, .10), (b + .05, .10)): f.box((x, y - .015, zc - .05), (wd, .05, d - c + .1), frame)
        f.box(((a + b) / 2, y - .015, FS + d + .05), (w + .2, .05, .10), frame); o.append(f.build(name + "_frame", coll, bevel=.006))
        g = MB(); g.quad((a, W0 + .012, FS + c), (b, W0 + .012, FS + c), (b, W0 + .012, FS + d), (a, W0 + .012, FS + d), "glass"); o.append(g.build(name + "_glass", coll)); return o

    def box_room(self, name, coll, x0, x1, y1, h, wall, floor_, ceil="r_ceil", door=None):
        """floor, ceiling, side and back walls as separate objects, so the camera can stand behind one"""
        q = {}; y0 = W0 + .12
        def one(k, *v): m = MB(); [m.quad(*z) for z in v]; q[k] = m.build(f"{name}_{k}", coll)
        z, t = FS, FS + h; one("floor", ((x0, y1 - (1.6 if door else 0), z), (x1, y1 - (1.6 if door else 0), z), (x1, y0, z), (x0, y0, z), floor_)); one("ceil", ((x0, y1, t), (x1, y1, t), (x1, y0, t), (x0, y0, t), ceil)); one("left", ((x0, y1, z), (x0, y0, z), (x0, y0, t), (x0, y1, t), wall)); one("right", ((x1, y1, z), (x1, y0, z), (x1, y0, t), (x1, y1, t), wall))
        if door: m = MB(); S.wall_with_openings(m, x0, x1, z, t, y1, -.12, [door], wall); q["back"] = m.build(f"{name}_back", coll)
        else: one("back", ((x0, y1, z), (x1, y1, z), (x1, y1, t), (x0, y1, t), wall))
        return q

    def light(self, coll, name, p, col, e, r=.1, area=None, aim=None):
        ld = bpy.data.lights.new(name, 'AREA' if area else 'POINT'); ld.color = col; ld.energy = e
        if area: ld.shape = 'DISK'; ld.size = area
        else: ld.shadow_soft_size = r
        o = bpy.data.objects.new(name, ld); o.location = p; coll.objects.link(o); o.visible_camera = False; o.visible_glossy = False
        if area: look_at(o, aim or (p[0], p[1], p[2] - 1))
        return o

    def rooms(self):
        self.R = {}; new = lambda n: collection("Room_" + n)
        # ---- the first room: small, plain, one lamp
        C = new("plain"); w = self.wall("plain", C, -1.25, 2.3, 2.72, [(-1.0, 1.78, .60, 2.36)], "r_plain"); door = (V.PD - .45, V.PD + .45, FS, FS + 2.05); q = self.box_room("plain", C, -1.25, 2.3, V.BACK, 2.72, "r_plain", "r_plain_floor", door=door)
        m = MB(); m.box((.39, W0 - .20, FS + .575), (2.95, .30, .05), "r_white"); sill = m.build("plain_sill", C, bevel=.008); lp = lamp(C, (.98, W0 - .19, FS + .60), "_near", 9.0)
        m = MB(); fx, fy = V.FR[0], V.FR[1]; m.cyl((fx, fy, FS + .27), (fx, fy, FS + .31), .17, "r_wood", 24); [m.cyl((fx + .11 * math.cos(a), fy + .11 * math.sin(a), FS + .28), (fx + .14 * math.cos(a), fy + .14 * math.sin(a), FS), .016, "r_wood", 8) for a in (.6, 2.7, 4.8)]
        b = V.BACK; x = 1.35; m.box((x, b + .24, FS + .74), (.90, .44, .045), "r_wood"); [m.box((x + sx * .40, b + .24 + sy * .17, FS + .36), (.045, .045, .72), "r_wood") for sx in (-1, 1) for sy in (-1, 1)]
        for xx, s in ((x - .16, 1.0), (x + .16, .72)): m.cyl((xx, b + .25, FS + .765), (xx, b + .25, FS + .765 + .11 * s), .045 * s, "r_cloth", 20)        # two cups, a big one and a small one
        m.build("plain_things", C, bevel=.004); m = MB(); m.box((V.PD - .48, b + .02, FS + 1.0275), (.07, .06, 2.055), "r_white"); m.box((V.PD + .48, b + .02, FS + 1.0275), (.07, .06, 2.055), "r_white"); m.box((V.PD, b + .02, FS + 2.09), (1.03, .06, .07), "r_white"); cas = m.build("plain_case", C)
        m = MB(); yb = b - 1.55; m.quad((-2.2, yb, FS), (1.6, yb, FS), (1.6, yb, FS + 2.6), (-2.2, yb, FS + 2.6), "r_dark"); m.quad((-2.2, yb, FS + 2.6), (1.6, yb, FS + 2.6), (1.6, b, FS + 2.6), (-2.2, b, FS + 2.6), "r_dark"); hall = m.build("plain_hall", C); self.light(C, "hall", (V.PD, b - .9, FS + 2.3), (.45, .58, 1.0), 14, .15)
        self.glowl = self.light(C, "plain_glow", (.5, W0 - 1.9, FS + 2.6), (1.0, .60, .28), 0, area=1.6); self.light(C, "plain_dim", (.9, W0 - 2.6, FS + 2.6), (.55, .66, 1.0), 34, area=1.4)
        self.R["plain"] = dict(c=C, hide=[q["back"], q["right"], hall, cas]); self.R["plain_back"] = dict(c=C, hide=w)
        # ---- the rich room: a table for ten, laid for one
        C = new("rich"); self.wall("rich", C, -1.9, 4.6, 3.3, [(-1.0, 3.3, .08, 2.85)], "r_rich", "r_gold", bars=(1.9,)); q = self.box_room("rich", C, -1.9, 4.6, W0 - 6.6, 3.3, "r_rich", "r_rich_floor"); m = MB(); tx, y0, y1 = 1.62, W0 - 1.00, W0 - 4.6
        m.box((tx, (y0 + y1) / 2, FS + .74), (.96, y0 - y1, .05), "r_cloth"); m.box((tx, (y0 + y1) / 2, FS + .60), (.98, y0 - y1 + .02, .26), "r_cloth"); [m.box((tx + a, b, FS + .3), (.08, .08, .6), "r_gold") for a in (-.38, .38) for b in (y0 - .15, y1 + .15)]
        for k in range(5):
            y = y0 - .40 - .70 * k
            for s in (-1, 1): m.cyl((tx + s * .31, y, FS + .767), (tx + s * .31, y, FS + .778), .10, "r_gold", 24, r2=.125)
            m.box((tx - .66, y, FS + .45), (.40, .42, .06), "r_chair"); m.box((tx - .87, y, FS + .82), (.05, .42, .78), "r_chair"); m.box((tx - .87, y, FS + 1.22), (.06, .46, .04), "r_gold"); [m.cyl((tx - .66 + a, y + b, FS), (tx - .66 + a, y + b, FS + .43), .018, "r_gold", 8) for a in (-.17, .17) for b in (-.17, .17)]
        for y in (y0 - .75, y0 - 2.15): m.cyl((tx, y, FS + .77), (tx, y, FS + .95), .035, "r_gold", 16, r2=.018); m.cyl((tx, y, FS + .95), (tx, y, FS + 1.10), .013, "r_cloth", 10); m.sphere((tx, y, FS + 1.125), .014, "candle", 8, 8, (1, 1, 1.9))
        m.build("rich_things", C, bevel=.006); self.light(C, "rich_l", (.9, W0 - 2.4, FS + 3.0), (1.0, .72, .42), 60, area=.9); self.light(C, "rich_c", (tx, y0 - .8, FS + 1.25), (1.0, .62, .28), 5, .04); self.R["rich"] = dict(c=C, hide=[q["back"], q["right"]])
        # ---- the dance room: wood, strings of little lights
        C = new("dance"); self.wall("dance", C, -1.9, 4.6, 3.1, [(-1.0, 3.2, .10, 2.60)], "r_dance", bars=(2.0,)); q = self.box_room("dance", C, -1.9, 4.6, W0 - 6.6, 3.1, "r_dance", "r_wood"); m = MB()
        for a, b, sag in (((-1.8, W0 - .20), (1.9, W0 - .22), .30), ((1.9, W0 - .22), (4.5, W0 - .3), .26), ((-1.8, W0 - 1.8), (3.0, W0 - .5), .34)):
            pt = [np.array([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, FS + 2.92 - sag * math.sin(math.pi * u)]) for u in np.linspace(0, 1, 15)]; [m.cyl(p, q_, .005, "r_dark", 6) for p, q_ in zip(pt[:-1], pt[1:])]; [m.sphere(p - [0, 0, .03], .027, "fairy", 10, 8) for p in pt]
        m.box((2.35, W0 - .75, FS + .36), (.7, .46, .72), "r_dark"); V1, F = P.lathe([(.02, 0), (.03, .10), (.07, .20), (.16, .30), (.24, .36)], 28); h = P.mesh("horn", V1, F, "r_gold", C); h.location = (2.35, W0 - .78, FS + .82); h.rotation_quaternion = Quaternion((1, 0, 0), math.radians(38)); m.cyl((2.35, W0 - .78, FS + .72), (2.35, W0 - .78, FS + .76), .16, "r_gold", 24)
        m.build("dance_things", C); self.light(C, "dance_l", (.8, W0 - 2.2, FS + 2.8), (1.0, .66, .36), 58, area=1.2); self.R["dance"] = dict(c=C, hide=[q["back"], q["right"]])
        # ---- behind the famous one's door
        C = new("fame"); D = V.DX; self.wall("fame", C, -2.4, 4.6, 3.1, [(-.42, 3.0, .10, 2.60), (D - .44, D + .44, 0, 2.08)], "r_fame", bars=(2.1,)); q = self.box_room("fame", C, -2.4, 4.6, W0 - 6.6, 3.1, "r_fame", "r_carpet"); m = MB(); [m.box((D + s * .475, W0 - .11, FS + 1.0425), (.07, .06, 2.085), "r_gold") for s in (-1, 1)]; m.box((D, W0 - .11, FS + 2.115), (1.02, .06, .07), "r_gold")
        [m.sphere((D - .42 + .14 * k, W0 - .15, FS + 2.27), .032, "marquee", 10, 8) for k in range(7)]
        # corridor behind the door: bright, with the crowd pressed against the frosted glass
        m.build("fame_things", C); m = MB(); y = W0 + .46; m.quad((D - .43, y, FS), (D + .43, y, FS), (D + .43, y, FS + 2.1), (D - .43, y, FS + 2.1), "frost"); [m.quad((D + s * .44, W0 + .1, FS), (D + s * .44, y, FS), (D + s * .44, y, FS + 2.1), (D + s * .44, W0 + .1, FS + 2.1), "r_dark") for s in (-1, 1)]; m.quad((D - .44, W0 + .1, FS + 2.09), (D + .44, W0 + .1, FS + 2.09), (D + .44, y, FS + 2.09), (D - .44, y, FS + 2.09), "r_dark"); m.build("fame_hall", C)
        m = MB()
        for x, z, s in ((-.20, 1.40, 1), (.17, 1.52, .9), (.02, 1.16, .85)): m.sphere((D + x, W0 + .22, FS + z), .125 * s, "r_dark", 20, 14); m.cyl((D + x, W0 + .22, FS + z - .1), (D + x, W0 + .22, FS + .1), .05, "r_dark", 12)
        for x, z, x2, z2 in ((-.34, 1.62, -.24, 1.22), (.34, 1.74, .22, 1.34), (-.06, 1.78, -.14, 1.3)): m.cyl((D + x2, W0 + .20, FS + z2), (D + x, W0 + .13, FS + z), .034, "r_dark", 12); m.sphere((D + x, W0 + .12, FS + z), .046, "r_dark", 14, 10)
        self.crowdob = m.build("fame_crowd", C); self.light(C, "fame_l", (.7, W0 - 2.3, FS + 2.8), (.95, .62, .55), 40, area=1.0); self.R["fame"] = dict(c=C, hide=[q["back"], q["right"]])
        # ---- the best room of all
        C = new("best"); self.wall("best", C, -1.9, 4.6, 4.4, [(-1.0, 3.6, .06, 4.0)], "r_dark", "r_gold", bars=(2.1,)); q = self.box_room("best", C, -1.9, 4.6, W0 - 7, 4.4, "r_dark", "r_marble", "r_gold"); m = MB()
        for x, y in ((-1.32, W0 - .42), (3.0, W0 - .9)): m.cyl((x, y, FS), (x, y, FS + 4.4), .15, "r_gold", 32); m.cyl((x, y, FS), (x, y, FS + .16), .22, "r_gold", 32, r2=.17)
        cx, cy = 1.55, W0 - 1.7
        for rr, z in ((.62, 2.62), (.40, 2.90)): [(m.sphere((cx + rr * math.cos(a), cy + rr * math.sin(a), FS + z), .035, "candle", 10, 8), m.cyl((cx + rr * math.cos(a), cy + rr * math.sin(a), FS + z - .05), (cx, cy, FS + z + .25), .010, "r_gold", 6)) for a in np.arange(0, 6.28, math.pi / 5)]
        m.cyl((cx, cy, FS + 2.6), (cx, cy, FS + 4.4), .02, "r_gold", 10); m.sphere((cx, cy, FS + 2.75), .11, "r_gold", 24, 16); m.box((1.9, W0 - 1.0, FS + .24), (1.3, .62, .36), "r_carpet"); m.box((1.9, W0 - .72, FS + .58), (1.3, .12, .55), "r_carpet"); [m.box((1.9 + s * .70, W0 - 1.0, FS + .34), (.12, .66, .56), "r_gold") for s in (-1, 1)]
        m.build("best_things", C, bevel=.01); self.light(C, "best_l", (cx, cy, FS + 2.4), (1.0, .72, .40), 75, .25); self.R["best"] = dict(c=C, hide=[q["back"], q["right"]])
        C = new("wide"); xa, xb = -7.78, -4.78; self.wall("wide", C, -12, -1, 5.6, [(xa, xb, .06, 5.0)], "r_dark", "r_gold"); q = self.box_room("wide", C, -12, -1, W0 - 7, 5.6, "r_dark", "r_marble", "r_dark"); self.light(C, "wide_l", (-6.3, W0 - 2.5, FS + 4.4), (1.0, .72, .40), 26, area=1.5); self.R["wide"] = dict(c=C, hide=[q["back"], q["right"], q["left"]])
        self.pr = {}
        V1, F = P.lathe([(0, 0), (.040, 0), (.040, .006), (.010, .014), (.008, .085), (.020, .095), (.040, .125), (.046, .165), (.043, .20), (.039, .20), (.041, .165), (.034, .128), (0, .108)], 32); self.pr["goblet"] = P.mesh("goblet", V1, F, "r_gold")
        m = MB(); m.box((.42, 0, 1.03), (.84, .045, 2.06), "r_wood"); o = m.build("door_leaf"); self.pr["door_leaf"] = o
        # the famous one's door is a frame round frosted glass
        bpy.data.objects.remove(o); m = MB(); [m.box((x, 0, 1.03), (.10, .045, 2.06), "r_rich") for x in (.05, .79)]; m.box((.42, 0, .30), (.64, .045, .60), "r_rich"); m.box((.42, 0, 2.0), (.64, .045, .12), "r_rich"); m.box((.42, 0, 1.27), (.64, .012, 1.34), "frosted"); m.sphere((.75, -.05, 1.02), .035, "r_gold", 14, 10)
        mt, nt, out = node_mat("frosted"); tl = nt.nodes.new("ShaderNodeBsdfTranslucent"); tl.inputs[0].default_value = (.95, .86, .76, 1); tr = nt.nodes.new("ShaderNodeBsdfRefraction"); tr.inputs["Roughness"].default_value = .32; tr.inputs["IOR"].default_value = 1.08; mx = nt.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = .75; nt.links.new(tl.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0]); self.pr["door_leaf"] = m.build("door_leaf")
        m = MB(); m.box((.45, 0, 1.02), (.89, .045, 2.03), "door_plain"); [m.box((.45, -.024 * s, z), (.62, .012, h), "door_plain") for s in (-1, 1) for z, h in ((.52, .70), (1.42, .86))]; [m.sphere((.82, .05 * s, 1.0), .032, "brass", 14, 10) for s in (-1, 1)]; self.pr["plain_leaf"] = m.build("plain_leaf", bevel=.004)
        for o in self.pr.values(): o.rotation_mode = 'QUATERNION'

    # -------------------------------------------------------------- a shot
    def begin(self, sh):
        super().begin(sh); room = sh["room"]; show = lambda c, on: [setattr(o, "hide_render", not on) for o in c.objects]
        for r in self.R.values(): show(r["c"], False)
        for o in bpy.data.objects: o.visible_camera = o.visible_camera if o.type == 'LIGHT' else True
        if room:
            show(self.R[room]["c"], True)
            for o in self.R[room]["hide"]: o.visible_camera = False
        own = room in ("plain", "plain_back"); show(collection("Little"), not own); self.lcurt.hide_render = not own
        for k, o in self.curt.items(): o.hide_render = k in sh["cells"]
        for k, c in self.cells.items():
            c["ob"].hide_render = k not in sh["cells"]
            for st, o in c["decor"].items(): o.hide_render = sh["cells"].get(k) != st
            if k in sh["cells"]: bpy.data.materials[c["mat"]].node_tree.nodes["em"].inputs["Color"].default_value = (*L_(ROOM_COL[sh["cells"][k]][0]), 1)
        for n, o in self.pr.items(): o.hide_render = n not in [r["kind"] for r in sh["rigid"]]
        # the clue stays quiet until everybody sees it; the memories show it as it was, lifted in the finish
        q = (.55, .85, .45) if sh["room"] in ("plain", "rich", "dance", "fame", "best") or "celldim" in sh else (1.4, 1.7, .85)
        for m_, v_ in (("lamp_green", q[0]), ("little", q[1])): bpy.data.materials[m_].node_tree.nodes["k"].outputs[0].default_value = v_
        next(n_ for n_ in bpy.data.materials["little_side"].node_tree.nodes if n_.type == 'BSDF_PRINCIPLED').inputs["Emission Strength"].default_value = q[2]; bpy.data.objects["lamp_far"].data.energy = 7.0 if q[0] > 1 else 4.0
        self.fogo = []
        for i, f in enumerate(sh["fog"]):
            V1 = [(0, 0, 0)] + [(.19 * math.cos(a), 0, .19 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 40, endpoint=False)]; F = [(0, 1 + k, 1 + (k + 1) % 40) for k in range(40)]; m = fog_mat(f"fog{i}"); o = P.mesh(f"fog{i}", V1, F, m, self.F); o.location = f["p"]; o.visible_shadow = False; self.fogo.append((o, m, f["s"]))
        try: self.cam.data.dof.use_dof = True
        except Exception: pass

    def frame(self, i):
        sh = self.shot; n = sh["n"]
        for k, st in sh["cells"].items(): bpy.data.materials[self.cells[k]["mat"]].node_tree.nodes["k"].outputs[0].default_value = ROOM_COL[st][1] * float(sh["dim"][i]) * float(sh.get("celldim", {}).get(k, np.ones(n))[i])
        for r in sh["rigid"]: self._key(self.pr[r["kind"]], r["p"], r["q"], i, n, 1)
        for o, m, s in self.fogo: m.node_tree.nodes["k"].outputs[0].default_value = float(s[i]); o.hide_render = bool(s[i] < .01)
        if "crowd" in sh: bpy.data.materials["frost"].node_tree.nodes["k"].outputs[0].default_value = 2.0 * float(sh["crowd"][i])
        self.glowl.data.energy = (330 if sh["room"] == "plain_back" else 200) * float(sh["glow"][i]) if "glow" in sh else 0
        super().frame(i)
