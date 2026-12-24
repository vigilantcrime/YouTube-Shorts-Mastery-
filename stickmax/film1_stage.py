"""Stage of film 1: a kitchen at night, one table, one lamp, one window; figures and props moved every frame.
Skin, hearts and body mesh are those of video 12; the room, plates, food, spoons, cupboard and suitcase are new."""
import bpy, math
import numpy as np
from mathutils import Vector, Matrix
from bl import *
import anim as A, char3d as C, set3d as S, props_v12 as P, body_v12 as B, stage_v12 as G12, film1_story as V
from stage_v12 import _attr, VELK, quats, read_exr, body_mat, heart_mat

GREEN = (0.004, 0.30, 0.085)             # her plate: the only green in the film
T = V.TOP


def wood(name, dark, light, rough=.42, scale=(1.2, 14, 14), coat=.15):
    m, nt, out = node_mat(name); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); tc = nt.nodes.new("ShaderNodeTexCoord"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = scale; nt.links.new(tc.outputs["Object"], mp.inputs[0])
    ge = nt.nodes.new("ShaderNodeNewGeometry"); ad = nt.nodes.new("ShaderNodeVectorMath"); ad.operation = 'ADD'; nt.links.new(mp.outputs[0], ad.inputs[0]); cx = nt.nodes.new("ShaderNodeCombineXYZ"); nt.links.new(math_node(nt, 'MULTIPLY', ge.outputs["Random Per Island"], 40.0), cx.inputs[0]); nt.links.new(cx.outputs[0], ad.inputs[1])
    n = noise(nt, ad.outputs[0], 1.6, 7, .62); n2 = noise(nt, ad.outputs[0], 7.0, 4, .6); f = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', n.outputs["Fac"], .75), math_node(nt, 'MULTIPLY', n2.outputs["Fac"], .25))
    r = ramp(nt, f, [(.30, dark), (.68, light)]); t = math_node(nt, 'ADD', .78, math_node(nt, 'MULTIPLY', ge.outputs["Random Per Island"], .44)); mu = nt.nodes.new("ShaderNodeVectorMath"); mu.operation = 'SCALE'; nt.links.new(r.outputs[0], mu.inputs[0]); nt.links.new(t, mu.inputs["Scale"]); nt.links.new(mu.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = rough; b.inputs["Coat Weight"].default_value = coat; b.inputs["Coat Roughness"].default_value = .28; bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .25; bp.inputs["Distance"].default_value = .002; nt.links.new(f, bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); nt.links.new(b.outputs[0], out.inputs[0])


def plaster(name, col, var=.18, sc=3.0):
    m, nt, out = node_mat(name); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); n = noise(nt, world_pos(nt), sc, 6, .6); n2 = noise(nt, world_pos(nt), 60, 3, .6)
    r = ramp(nt, n.outputs["Fac"], [(.3, tuple(c * (1 - var) for c in col)), (.7, tuple(c * (1 + var) for c in col))]); nt.links.new(r.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .82
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .18; bp.inputs["Distance"].default_value = .003; nt.links.new(n2.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); nt.links.new(b.outputs[0], out.inputs[0])


def emit(name, col, s):
    m, nt, out = node_mat(name); e = nt.nodes.new("ShaderNodeEmission"); e.name = "e"; e.inputs[0].default_value = (*col, 1); e.inputs[1].default_value = s; nt.links.new(e.outputs[0], out.inputs[0]); return m


def materials():
    plaster("wall", (.105, .078, .135)); plaster("panel", (.050, .046, .098), .10); wood("floor", (.055, .026, .014), (.135, .068, .034), .38, (1.0, 12, 12), .25); wood("table", (.115, .048, .020), (.235, .108, .046), .34, (1.1, 13, 13), .35); wood("chair", (.075, .032, .016), (.150, .066, .030), .40, (9, 9, 1.2)); wood("cup", (.095, .044, .024), (.185, .090, .046), .42, (9, 9, 1.2)); wood("cup_in", (.050, .024, .015), (.090, .045, .026), .6, (2, 9, 9), 0)
    principled("frame", (.34, .29, .26), .45, coat=.2); principled("brass", (.80, .50, .20), .28, 1.0); principled("steel", (.72, .72, .76), .20, 1.0); principled("iron", (.02, .02, .028), .4, .6)
    principled("china", (.74, .70, .63), .22, coat=.6, coat_r=.06); principled("jade", GREEN, .16, coat=1.0, coat_r=.03); principled("jade_in", tuple(c * .80 for c in GREEN), .14, coat=1.0, coat_r=.03); principled("china_in", (.66, .62, .55), .24, coat=.5, coat_r=.08)
    m, nt, out = node_mat("rice"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); n = noise(nt, world_pos(nt), 1, 2, .5); tc = nt.nodes.new("ShaderNodeTexCoord"); n = noise(nt, tc.outputs["Object"], 120, 3, .6); r = ramp(nt, n.outputs["Fac"], [(.35, (.62, .25, .045)), (.65, (.90, .52, .15))]); nt.links.new(r.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .5; b.inputs["Subsurface Weight"].default_value = .25; b.inputs["Subsurface Radius"].default_value = (1, .5, .2); b.inputs["Subsurface Scale"].default_value = .008
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .8; bp.inputs["Distance"].default_value = .004; nt.links.new(n.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); nt.links.new(b.outputs[0], out.inputs[0])
    principled("meat", (.22, .070, .022), .38, coat=.4); principled("sauce", (.33, .115, .03), .35, coat=.3); principled("hair", (.011, .0045, .0035), .55, spec=.25); principled("leather", (.20, .075, .028), .42, coat=.2); principled("leather_d", (.085, .032, .014), .45); principled("curtain", (.20, .045, .040), .9, sheen=.4); principled("shade_out", (.055, .030, .022), .35, .3, coat=.3); emit("bulb", (1.0, .62, .28), 9.0); emit("shade_in", (1.0, .52, .20), 1.6)
    principled("snow", (.62, .70, .86), .8, emit=(.10, .16, .42), es=.35); principled("house", (.030, .032, .055), .9, emit=(.016, .024, .070), es=.8); principled("house2", (.040, .030, .045), .9, emit=(.026, .020, .058), es=.8); emit("lit", (1.0, .50, .16), 1.7); emit("lit2", (1.0, .66, .30), 1.1); emit("unlit", (.030, .055, .14), .5)
    m, nt, out = node_mat("sky"); e = nt.nodes.new("ShaderNodeEmission"); tc = nt.nodes.new("ShaderNodeTexCoord"); sx = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(tc.outputs["Generated"], sx.inputs[0]); d = nt.nodes.new("ShaderNodeValue"); d.name = "day"; d.outputs[0].default_value = 0
    a = ramp(nt, sx.outputs[2], [(0, (.045, .085, .27)), (.45, (.030, .062, .23)), (1, (.008, .018, .085))]); c = ramp(nt, sx.outputs[2], [(0, (.95, .46, .26)), (.35, (.46, .38, .50)), (1, (.12, .20, .52))]); nt.links.new(mix_col(nt, d.outputs[0], a.outputs[0], c.outputs[0]), e.inputs[0]); e.inputs[1].default_value = 1.0; nt.links.new(e.outputs[0], out.inputs[0])


def room():
    materials(); m = MB(); r = np.random.default_rng(3); W = 1.2
    # floor boards run left to right
    y = -4.0; k = 0
    while y < W:
        x = -4.5 - r.uniform(0, 1.6)
        while x < 5.5:
            L = r.uniform(1.4, 2.6); m.box((x + L / 2, y + .065, -.012 + r.uniform(-.0006, .0006)), (L - .003, .127, .024), "floor"); x += L
        y += .130
    a, b_, z0, z1 = -.60, .60, .98, 2.14                                   # window hole
    m2 = MB()
    for x0, x1, c0, c1 in ((-4.6, a, 0, 3.2), (b_, 5.6, 0, 3.2), (a, b_, 0, z0), (a, b_, z1, 3.2)):
        m2.box(((x0 + x1) / 2, W + .10, (c0 + c1) / 2), (x1 - x0, .20, c1 - c0), "wall")
    m2.box((.5, W + .10, 3.25), (10.2, .3, .1), "wall")
    # panelled lower wall and rail
    m3 = MB(); m3.box((.5, W - .008, .42), (10.2, .016, .84), "panel"); m3.box((.5, W - .018, .855), (10.2, .040, .040), "panel"); m3.box((.5, W - .014, .07), (10.2, .028, .14), "panel")
    for x in np.arange(-4.4, 5.6, .34):
        m3.box((x, W - .016, .49), (.032, .020, .70), "panel")
    # window: frame, bars, sill
    f = .055
    for x in (a + f / 2, b_ - f / 2, 0):
        m3.box((x, W + .05, (z0 + z1) / 2), (f if x else .042, .06, z1 - z0), "frame")
    for z in (z0 + f / 2, z1 - f / 2, 1.62):
        m3.box((0, W + .05, z), (b_ - a, .05, f if z != 1.62 else .036), "frame")
    m3.box((0, W - .03, z0 - .02), (b_ - a + .16, .16, .036), "frame")
    for x in (a - .045, b_ + .045):
        m3.box((x, W - .010, (z0 + z1) / 2), (.09, .026, z1 - z0 + .18), "frame")
    m3.box((0, W - .010, z1 + .045), (b_ - a + .18, .026, .09), "frame")
    m3.cyl((a - .30, W - .075, z1 + .16), (b_ + .30, W - .075, z1 + .16), .011, "brass")
    # snow against the panes
    ms = MB(); u = np.linspace(a + f, b_ - f, 60); h = .035 + .030 * np.sin(u * 5 + 1) ** 2 + .05 * np.abs(u / .6) ** 3
    for zb, s in ((z0 + f, 1.0), (1.638, .45)):
        P_ = [(x, W + .06, zb - .004) for x in u] + [(x, W + .06, zb + q * s) for x, q in zip(u, h)] + [(x, W + .17, zb + q * s * .8) for x, q in zip(u, h)]; n = len(u); ms.add(P_, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)] + [(n + i, n + i + 1, 2 * n + i + 1, 2 * n + i) for i in range(n - 1)], "snow", True)
    ms.build("sill_snow")
    # curtains: gathered cloth drawn to the sides
    mc = MB()
    for sd in (-1, 1):
        nu, nv = 90, 24; VV = []
        for j in range(nv):
            v = j / (nv - 1); wd = .30 - .10 * math.exp(-((v - .62) / .16) ** 2)
            for i in range(nu):
                q = i / (nu - 1); VV.append((sd * (.92 - wd * q) + 0, W - .075 + .030 * math.sin(q * 34 + .6 * math.sin(v * 3) + sd) * (.5 + .5 * v), z1 + .15 - v * 1.38))
        mc.add(VV, [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)], "curtain", True)
    mc.build("curtains")
    m.build("floor", bevel=.0015); m2.build("walls"); m3.build("trim", bevel=.004)
    # table
    mt = MB()
    for k in range(5):
        mt.box((0, -.288 + .144 * k, T - .018), (.80, .1425, .036), "table")
    for sx in (-1, 1):
        mt.box((sx * .355, 0, T - .068), (.022, .60, .062), "table")
        for sy in (-1, 1):
            mt.cyl((sx * .355, sy * .315, T - .036), (sx * .345, sy * .305, 0), .026, "table", 20, .019)
    for sy in (-1, 1):
        mt.box((0, sy * .315, T - .068), (.68, .022, .062), "table")
    mt.build("table", bevel=.004, bevel_seg=3)
    # two chairs
    for sd in (-1, 1):
        mk = MB(); X = lambda q: sd * q
        mk.box((X(.655), 0, V.SEAT - .017), (.40, .40, .034), "chair")
        for y in (-.17, .17):
            mk.cyl((X(.490), y, V.SEAT - .02), (X(.475), y * 1.06, 0), .018, "chair", 16, .013); mk.cyl((X(.835), y, V.SEAT - .02), (X(.865), y * 1.06, 0), .018, "chair", 16, .013); mk.cyl((X(.835), y, V.SEAT - .02), (X(.885), y, .96), .017, "chair", 16, .013)
        for y in (-.085, 0, .085):
            mk.cyl((X(.845), y, V.SEAT), (X(.878), y, .90), .009, "chair", 12)
        mk.box((X(.880), 0, .905), (.022, .36, .085), "chair"); mk.cyl((X(.48), -.17, .22), (X(.85), -.17, .22), .010, "chair", 12); mk.cyl((X(.48), .17, .22), (X(.85), .17, .22), .010, "chair", 12); mk.build(f"chair{sd}", bevel=.004, bevel_seg=3)
    # the lamp
    V1, F1 = P.lathe([(.030, .175), (.045, .170), (.060, .140), (.205, .012), (.212, 0)], 64); o = P.mesh("lamp_out", V1, F1, "shade_out"); o.location = (0, -.02, 2.27); V1, F1 = P.lathe([(.044, .164), (.056, .134), (.200, .010), (.210, 0)], 64); o = P.mesh("lamp_in", V1, F1, "shade_in"); o.location = (0, -.02, 2.268)
    ml = MB(); ml.sphere((0, -.02, 2.315), .042, "bulb", 24, 16); ml.cyl((0, -.02, 2.43), (0, -.02, 3.6), .005, "iron"); ml.build("lamp_bits")
    # cupboard (the door is its own object)
    c = V.CLOSE_CUP; mb = MB(); x0, x1, y0, y1, z0, z1 = (c[q] for q in ("x0", "x1", "y0", "y1", "z0", "z1")); t = .022; xm, ym, zm = (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2
    mb.box((x0 - t / 2, ym, zm), (t, y1 - y0, z1 - z0 + 2 * t), "cup"); mb.box((x1 + t / 2, ym, zm), (t, y1 - y0, z1 - z0 + 2 * t), "cup"); mb.box((xm, ym, z1 + t / 2), (x1 - x0, y1 - y0, t), "cup"); mb.box((xm, ym, z0 - t / 2), (x1 - x0, y1 - y0, t), "cup"); mb.box((xm, y1 - .006, zm), (x1 - x0, .012, z1 - z0), "cup_in"); mb.box((xm, ym + .015, c["shelf"]), (x1 - x0, y1 - y0 - .03, .020), "cup_in"); mb.box((xm, ym - .012, z1 + .036), (x1 - x0 + .12, y1 - y0 + .06, .030), "cup"); mb.build("cupboard", bevel=.003)
    w, h = x1 - x0 + .03, z1 - z0 + .03; md = MB(); fr = .075
    md.box((-w / 2, 0, 0), (w - 2 * fr + .02, .012, h - 2 * fr + .02), "cup")
    for x in (-fr / 2, -w + fr / 2):
        md.box((x, 0, 0), (fr, .024, h), "cup")
    for z in (h / 2 - fr / 2, -h / 2 + fr / 2):
        md.box((-w / 2, 0, z), (w - 2 * fr, .024, fr), "cup")
    md.box((-w / 2, -.008, 0), (w - 2 * fr - .07, .012, h - 2 * fr - .07), "cup"); md.sphere((-w + .045, -.034, 1.34 - zm), .017, "brass", 20, 14); md.cyl((-w + .045, 0, 1.34 - zm), (-w + .045, -.03, 1.34 - zm), .008, "brass"); door = md.build("door", bevel=.004); door.location = (x1 + .012, y0 - .013, zm)
    # outside: snowy roofs, a few lit windows
    mo = MB(); x = -7.5; i = 0
    while x < 8:
        w = r.uniform(1.7, 2.6); h = r.uniform(-.35, .75); y = 8.0 + r.uniform(0, 1.6); mat = ("house", "house2")[i % 2]; mo.box((x + w / 2, y, h / 2 - 2.25), (w * .98, 1.2, h + 4.5), mat); pk = r.uniform(.5, .9)
        mo.add([(x - .08, y - .7, h), (x + w + .08, y - .7, h), (x + w / 2, y - .1, h + pk), (x - .08, y + .6, h), (x + w + .08, y + .6, h)], [(0, 1, 2), (1, 4, 2), (3, 0, 2)], "snow"); mo.box((x + w * .75, y - .1, h + pk * .75), (.22, .22, .6), mat); mo.box((x + w * .75, y - .1, h + pk * .75 + .32), (.26, .26, .06), "snow")
        for q in range(5):
            for z in np.arange(h - .28, -2.2, -.42):
                u = r.random(); mt_ = "lit" if u < .20 else ("lit2" if u < .32 else "unlit"); xx = x + w * (.14 + .18 * q); mo.box((xx, y - .61, z), (.13, .02, .21), mt_); mo.box((xx, y - .63, z - .115), (.16, .05, .018), "snow")
        x += w + r.uniform(0, .35); i += 1
    mo.build("outside"); me = bpy.data.meshes.new("sky"); me.from_pydata([(-16, 13, -4), (16, 13, -4), (16, 13, 9), (-16, 13, 9)], [], [(0, 1, 2, 3)]); me.materials.append(bpy.data.materials["sky"]); o = bpy.data.objects.new("sky", me); bpy.context.scene.collection.objects.link(o)
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; bg = w.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.10, .13, .30, 1); bg.inputs[1].default_value = .085
    for nm, col, e, size, loc, aim in (("moon", (.36, .52, 1.0), 95, 1.6, (.9, 3.4, 3.1), (-.1, -.4, .6)), ("lamp", (1.0, .60, .27), 34, .30, (0, -.02, 2.255), (0, -.02, 0)), ("fill", (.40, .46, .95), 24, 3.0, (0, -4.6, 2.8), (0, .6, .8))):
        ld = bpy.data.lights.new("room_" + nm, 'AREA'); ld.shape = 'DISK'; ld.size = size; ld.color = col; ld.energy = e; ld.spread = math.radians(165 if nm == "lamp" else 120); lo = bpy.data.objects.new("room_" + nm, ld); bpy.context.scene.collection.objects.link(lo); lo.location = loc; look_at(lo, aim); lo.visible_camera = False
        if nm == "fill": lo.visible_glossy = False
    # sockets of the cupboard get their own small glow only through fx lights


def plate_mesh(kind):
    """one foot, a wide flat well, a raised rim; local z = 0 is the foot"""
    R = V.PR_; prof = [(0, .0025), (R * .50, .0025), (R * .53, 0), (R * .60, 0), (R * .64, .0045), (R * .985, .0170), (R, .0190), (R * .995, .0212), (R * .97, .0212)]; inn = [(R * .70, .0128), (R * .62, .0072), (R * .57, .0058), (0, .0056)]
    a, b = ("jade", "jade_in") if kind == "green" else ("china", "china_in"); V1, F1 = P.lathe(prof + inn, 72); me = bpy.data.meshes.new("plate_" + kind); me.from_pydata(V1, [], F1); me.materials.append(bpy.data.materials[a]); me.materials.append(bpy.data.materials[b]); n = 72 * (len(prof) + 1); me.polygons.foreach_set("material_index", np.array([1 if i >= n else 0 for i in range(len(F1))], np.int32)); me.polygons.foreach_set("use_smooth", np.ones(len(F1), bool)); me.update(); return me


def food_mesh():
    r = np.random.default_rng(8); m = MB(); nu, nv = 72, 20; VV = []
    for j in range(nv + 1):
        q = j / nv
        for i in range(nu):
            a = 2 * math.pi * i / nu; lump = 1 + .055 * math.sin(3 * a + 1) + .035 * math.sin(7 * a + 2 * q); rad = .072 * lump * math.sin(q * math.pi / 2) ** .8; VV.append((rad * math.cos(a), rad * math.sin(a), .036 * math.cos(q * math.pi / 2) ** .75 * (1 + .10 * math.sin(4 * a + 9 * q)) + .0010 * r.normal()))
    m.add(VV, [(j * nu + i, (j + 1) * nu + i, (j + 1) * nu + (i + 1) % nu, j * nu + (i + 1) % nu) for j in range(nv) for i in range(nu)], "rice", True)
    for k in range(13):                                   # small pieces, scattered: never a pattern that looks like a face
        a, q = 2.4 * k + r.uniform(-.5, .5), math.sqrt((k + .6) / 13) * .86; rad = .072 * math.sin(q * math.pi / 2) ** .8; c, w = np.array((rad * math.cos(a), rad * math.sin(a), .036 * math.cos(q * math.pi / 2) ** .75 + .001)), r.uniform(.0050, .0085); m.sphere(c, w, "meat", 14, 10, (r.uniform(.9, 1.5), r.uniform(.8, 1.2), .7))
    o = m.build("food_src"); me = o.data; bpy.data.objects.remove(o); return me


def stain_mesh():
    """what is left when a plate has been eaten from"""
    r = np.random.default_rng(2); VV, F = [], []
    for cx, cy, rad in ((.010, -.012, .038), (-.030, .020, .017), (.036, .024, .012), (-.018, -.040, .010)):
        o = len(VV); n = 40; VV.append((cx, cy, .0074)); ph = r.uniform(0, 6, 3)
        for i in range(n):
            a = 2 * math.pi * i / n; q = rad * (1 + .22 * math.sin(2 * a + ph[0]) + .13 * math.sin(5 * a + ph[1])); VV.append((cx + q * math.cos(a), cy + q * math.sin(a), .0068))
        F += [(o, o + 1 + i, o + 1 + (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new("stain"); me.from_pydata(VV, [], F); me.materials.append(bpy.data.materials["sauce"]); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.update(); return me


def spoon_mesh():
    """local z runs from the end of the handle to the tip"""
    VV, n = [], 14; L = .182; prof = [(0, .0058, .0020), (.02, .0062, .0020), (.06, .0042, .0019), (.115, .0030, .0020), (.128, .0040, .0020), (.138, .0105, .0024), (.150, .0155, .0026), (.162, .0160, .0026), (.172, .0125, .0024), (.180, .0055, .0020), (L, .0010, .0010)]
    for z, w, h in prof:
        dip = .007 * math.exp(-((z - .156) / .015) ** 2)
        for i in range(n):
            a = 2 * math.pi * i / n; VV.append((w * math.cos(a), h * math.sin(a) - dip * (1 - (math.cos(a)) ** 2 * .8), z))
    F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(prof) - 1) for i in range(n)] + [tuple(range(n))[::-1]]; me = bpy.data.meshes.new("spoon"); me.from_pydata(VV, [], F); me.materials.append(bpy.data.materials["steel"]); me.polygons.foreach_set("use_smooth", np.ones(len(F), bool)); me.update(); return me


def case_mesh():
    m = MB(); m.box((0, 0, 0), (.46, .15, .32), "leather")
    for x in (-.15, .15):
        m.box((x, 0, 0), (.030, .156, .326), "leather_d"); m.box((x, -.081, .06), (.022, .010, .030), "brass"); m.box((x, .081, .06), (.022, .010, .030), "brass")
    for x in (-.218, .218):
        for z in (-.148, .148):
            m.box((x, 0, z), (.030, .158, .030), "leather_d")
    for a, b in (((-.055, 0, .16), (-.050, 0, .195)), ((-.050, 0, .195), (.050, 0, .195)), ((.050, 0, .195), (.055, 0, .16))):
        m.cyl(a, b, .009, "leather_d")
    o = m.build("case", bevel=.010, bevel_seg=3); return o


class Stage:
    _key = staticmethod(G12.Stage._key); shade = G12.Stage.shade

    def __init__(self, spp=24, res=(1080, 1920)):
        reset(); self.rig = B.Rig(); room(); self.fig = body_mat(); sc = S.render_setup(res, spp, 0.0); self.sc = sc
        c = sc.cycles; c.adaptive_threshold = .012; c.max_bounces = 7; c.diffuse_bounces = 4; c.glossy_bounces = 3; c.denoising_input_passes = 'RGB_ALBEDO_NORMAL'; c.sample_clamp_indirect = 5.0; c.seed = 7; c.use_light_tree = True; c.blur_glossy = .3
        sc.render.use_motion_blur = True; sc.render.motion_blur_shutter = .5; sc.render.use_persistent_data = False; sc.view_layers[0].use_pass_z = True
        s = sc.render.image_settings; s.media_type = 'MULTI_LAYER_IMAGE'; s.file_format = 'OPEN_EXR_MULTILAYER'; s.color_depth = '16'; s.exr_codec = 'ZIP'
        cd = bpy.data.cameras.new("cam"); self.cam = bpy.data.objects.new("cam", cd); sc.collection.objects.link(self.cam); sc.camera = self.cam; self.cam.rotation_mode = 'QUATERNION'; cd.dof.use_dof = True; cd.clip_start = .05; cd.dof.aperture_blades = 9
        self.F = collection("Figures"); self.mesh = dict(green=plate_mesh("green"), white=plate_mesh("white"), food=food_mesh(), stain=stain_mesh(), spoon=spoon_mesh()); mm = MB(); mm.sphere((0, 0, 0), .011, "rice", 16, 10, (1, .8, .7)); o = mm.build("load"); self.mesh["load"] = o.data; bpy.data.objects.remove(o); o = case_mesh(); self.case = o; o.rotation_mode = 'QUATERNION'; self.keep = {m.name for m in self.mesh.values()}

    def _ob(self, name, data):
        o = bpy.data.objects.new(name, data); o.rotation_mode = 'QUATERNION'; self.F.objects.link(o); return o

    def begin(self, sh):
        for o in list(self.F.objects):
            d = o.data; bpy.data.objects.remove(o, do_unlink=True)
            if isinstance(d, bpy.types.Mesh) and not d.users and d.name not in self.keep: bpy.data.meshes.remove(d)
        for l in [l for l in bpy.data.lights if l.name.startswith("fx_") and not l.users]: bpy.data.lights.remove(l)
        self.shot = sh; self.act = []; people = []
        for nm, k in (("jade", 1.0), ("jade_in", .8)):              # before the reveal her plate keeps to itself: same green, deeper
            bpy.data.materials[nm].node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*(c * k * (.42 if sh["u"] <= 4 and not sh.get("flash") else 1.0) for c in GREEN), 1)
        for ac in sh["actors"]:
            d = dict(ac=ac); me = bpy.data.meshes.new(ac["name"]); me.vertices.add(self.rig.n); f = self.rig.F; me.loops.add(f.size); me.polygons.add(len(f)); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 3, np.int32)); me.update(calc_edges=True); me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.materials.append(self.fig); d["me"] = me; d["body"] = self._ob(ac["name"], me)
            hm = C.heart_mesh(ac["name"] + "_heart", size=.13, depth=.024, radius=A.R_TORSO * .99); d["hm"] = heart_mat("heart_" + ac["name"]); hm.materials.clear(); hm.materials.append(d["hm"]); d["heart"] = self._ob(ac["name"] + "_heart", hm); people += [d["body"], d["heart"]]
            if ac.get("bun"):
                m = C.sphere_mesh("bun", .088, scale=(1, 1, .92)); m.materials.append(bpy.data.materials["hair"]); d["bun"] = self._ob("bun", m); people.append(d["bun"])
            self.act.append(d)
        self.pl = []
        for k, p in enumerate(sh["plates"]):
            d = dict(p=p, o=self._ob(f"plate{k}", self.mesh[p["kind"]]), q=C.quat_track(p["up"], p["hint"]))
            if p["food"].max() > .02: d["food"] = self._ob(f"food{k}", self.mesh["food"])
            if p["stain"].max() > .02: d["stain"] = self._ob(f"stain{k}", self.mesh["stain"])
            self.pl.append(d)
        self.sp = [dict(s=s, o=self._ob(f"spoon{k}", self.mesh["spoon"]), l=self._ob(f"load{k}", self.mesh["load"]), q=C.quat_track(s["d"], np.tile([0, -.3, 1.0], (sh["n"], 1)))) for k, s in enumerate(sh["spoons"])]
        fc = bpy.data.collections.get("OnlyFigures") or bpy.data.collections.new("OnlyFigures")
        for o in list(fc.objects): fc.objects.unlink(o)
        for o in people: fc.objects.link(o)
        for k, L in enumerate(sh["lights"]):
            ld = bpy.data.lights.new(f"fx_{k}", 'AREA'); ld.shape = 'DISK'; ld.size = L["size"]; ld.color = L["col"]; ld.energy = L["e"]; ld.spread = math.radians(L.get("spread", 150)); lo = self._ob(f"fx_{k}", ld); lo.location = L["loc"]; look_at(lo, L["aim"]); lo.visible_camera = False; lo.visible_glossy = bool(L.get("set"))
            if not L.get("set"): lo.light_linking.receiver_collection = fc
            L["_o"] = lo.name
        if "case" in sh:
            c = sh["case"]; self.cq = C.quat_frame(c["fw"], np.tile(V.Z, (sh["n"], 1)))

    def frame(self, i):
        sh = self.shot; rig = self.rig; sc = self.sc; n = sh["n"]; dt = 1 / 30.0; i0, i1 = max(i - 1, 0), min(i + 1, n - 1)
        for d in self.act:
            ac = d["ac"]; s = float(ac["s"][i]); ps = lambda j: rig.pose(ac["a"][j] / ac["s"][j], ac["b"][j] / ac["s"][j], ac["h"][j]) * ac["s"][j]; X = ps(i); moved = np.abs(ac["a"][i1] - ac["a"][i0]).max() + np.abs(ac["b"][i1] - ac["b"][i0]).max()
            vel = (ps(i1) - ps(i0)) / ((i1 - i0) * dt) if moved > 5e-4 else np.zeros_like(X); me = d["me"]; st, hg, sn, off = self.shade(ac, i, X); me.vertices.foreach_set("co", X.astype(np.float32).ravel())
            _attr(me, "st", 'FLOAT_COLOR').data.foreach_set("color", st.astype(np.float32).ravel()); _attr(me, "hg").data.foreach_set("value", hg.astype(np.float32)); _attr(me, "sn").data.foreach_set("value", sn.astype(np.float32)); _attr(me, "velocity", 'FLOAT_VECTOR').data.foreach_set("vector", (vel / 30.0).astype(np.float32).ravel() * VELK); me.update()
            fr = ac["fr"]; self._key(d["heart"], fr["P"] + fr["sp"] * (A.LS * .76 - .06) * ac["s"][:, None], ac["qh"], i, n, 1, s); al, be = float(np.clip(ac["alive"][i], 0, 1)), float(ac["beat"][i]); bs = d["hm"].node_tree.nodes["bsdf"].inputs
            bs["Base Color"].default_value = (*(np.array((.02, .004, .012)) * (1 - al) + np.array((.42, .002, .012)) * al), 1); bs["Emission Strength"].default_value = be * .42
            if "bun" in d: self._key(d["bun"], fr["H"] + (fr["hu"] * .085 - fr["hf"] * .185) * ac["s"][:, None], ac["qhd"], i, n, 1, s)
        for d in self.pl:
            p = d["p"]; vis = bool(p["vis"][i]); d["o"].hide_render = not vis
            for k in ("food", "stain"):
                if k in d: d[k].hide_render = bool(not vis or p[k][i] < .02)
            if not vis: continue
            j0 = i0 if p["vis"][i0] else i; PP = p["p"].copy(); PP[i0] = p["p"][j0]; self._key(d["o"], PP, d["q"], i, n, 1)
            if "food" in d and p["food"][i] >= .02:
                self._key(d["food"], PP + p["up"] * .0056, d["q"], i, n, 1); f = float(p["food"][i]); d["food"].scale = (f ** .40, f ** .40, f ** .55)
            if "stain" in d and p["stain"][i] >= .02: self._key(d["stain"], PP, d["q"], i, n, 1, .3 + .7 * float(p["stain"][i]))
        for d in self.sp:
            s = d["s"]; self._key(d["o"], s["p"], d["q"], i, n, 1, float(s["s"][i])); d["l"].hide_render = bool(s["load"][i] < .5); self._key(d["l"], s["p"] + s["d"] * (.157 * s["s"])[:, None] + V.Z * .007, d["q"], i, n, 1, float(s["s"][i]) * 1.1)
        c = sh.get("case"); self.case.hide_render = bool(c is None or not c["vis"][i])
        if not self.case.hide_render: self._key(self.case, c["p"] + V.Z * .135, self.cq, i, n, 1)
        door = bpy.data.objects["door"]; ang = sh.get("door", np.zeros(n))
        for q in (-1, 0, 1): door.rotation_euler = (0, 0, math.radians(float(ang[min(max(i + q, 0), n - 1)]))); door.keyframe_insert("rotation_euler", frame=1000 + q)
        for L in sh["lights"]: bpy.data.objects[L["_o"]].data.energy = L["e"] * float(L["k"][i])
        lamp, day = float(sh["lamp"][i]), float(sh["day"][i]); bpy.data.objects["room_lamp"].data.energy = 34 * lamp; bpy.data.materials["bulb"].node_tree.nodes["e"].inputs[1].default_value = 9 * lamp; bpy.data.materials["shade_in"].node_tree.nodes["e"].inputs[1].default_value = 1.6 * lamp
        bpy.data.materials["sky"].node_tree.nodes["day"].outputs[0].default_value = day; mo = bpy.data.objects["room_moon"].data; mo.energy = 95 * (1 + .8 * day); mo.color = tuple(np.array((.36, .52, 1.0)) * (1 - day) + np.array((1.0, .66, .44)) * day)
        sc.render.motion_blur_shutter = sh.get("shutter", .5); cam = self.cam; cd = cam.data; K = sh["cam"]
        for q in (-1, 0, 1):
            j = min(max(i + q, 0), n - 1); cam.location = K["loc"][j]; look_at(cam, K["aim"][j]); cam.keyframe_insert("location", frame=1000 + q); cam.keyframe_insert("rotation_quaternion", frame=1000 + q)
        cd.lens = float(K["lens"][i]); cd.dof.focus_distance = float(K["focus"][i]); cd.dof.aperture_fstop = float(K["fstop"][i]); sc.frame_set(1000)
