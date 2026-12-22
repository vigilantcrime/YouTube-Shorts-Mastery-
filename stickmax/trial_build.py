"""trial_build.py: turns a trial.Scene into a Blender file for the render farm.
Night city far below, glowing figures, breaking stone, a scarf, dawn at the end."""
import os, json, math
import numpy as np, bpy
from mathutils import Vector
from bl import *
import set3d as S3, char3d as C, anim as A
from trial import NF, FPS, DUR, ts, HERE

LIN = S3.LIN
F = lambda t: int(round(t * FPS)) + 1
NIGHT_HAZE, DAWN_HAZE = LIN((74, 44, 130)), LIN((217, 144, 221))


def city_sky():
    """night: violet city glow, stars; dawn: sun behind the skyline, pink clouds, blue above"""
    w = bpy.data.worlds.new("sky"); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out, bg = nt.nodes.new("ShaderNodeOutputWorld"), nt.nodes.new("ShaderNodeBackground"); geo = nt.nodes.new("ShaderNodeNewGeometry")
    dv = nt.nodes.new("ShaderNodeVectorMath"); dv.operation = 'SCALE'; dv.inputs["Scale"].default_value = -1.0; nt.links.new(geo.outputs["Incoming"], dv.inputs[0]); D = dv.outputs[0]
    sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(D, sep.inputs[0]); z = sep.outputs[2]
    mp = nt.nodes.new("ShaderNodeVectorMath"); mp.operation = 'MULTIPLY'; mp.inputs[1].default_value = (3.0, 1.0, 13.0); nt.links.new(D, mp.inputs[0])
    cl = noise(nt, mp.outputs[0], 2.2, 7, 0.58); cl.inputs["Distortion"].default_value = 0.6
    cloud = ramp(nt, cl.outputs["Fac"], [(0.46, (0, 0, 0)), (0.66, (1, 1, 1))]).outputs[0]
    n_ = ramp(nt, z, [(0.0, LIN((150, 62, 170))), (0.07, LIN((92, 40, 150))), (0.20, LIN((38, 24, 104))), (0.6, LIN((14, 12, 52)))]).outputs[0]
    n_ = mix_col(nt, math_node(nt, 'MULTIPLY', cloud, 0.55), n_, LIN((112, 52, 156)))
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 90.0; nt.links.new(D, vo.inputs["Vector"])
    star = math_node(nt, 'MULTIPLY', math_node(nt, 'LESS_THAN', vo.outputs["Distance"], 0.055), math_node(nt, 'SUBTRACT', 1.0, cloud)); n_ = mix_col(nt, star, n_, (2.2, 2.0, 3.0))
    d_ = ramp(nt, z, [(0.0, LIN((255, 196, 96))), (0.035, LIN((255, 164, 96))), (0.075, LIN((255, 120, 128))), (0.13, LIN((228, 112, 200))), (0.26, LIN((140, 130, 240))), (0.6, LIN((80, 130, 240)))]).outputs[0]
    d_ = mix_col(nt, math_node(nt, 'MULTIPLY', cloud, 0.75), d_, LIN((255, 196, 150)))
    dot = nt.nodes.new("ShaderNodeVectorMath"); dot.operation = 'DOT_PRODUCT'; q = Vector((-0.10, 1.0, 0.045)).normalized(); dot.inputs[1].default_value = q; nt.links.new(D, dot.inputs[0])
    halo = math_node(nt, 'POWER', math_node(nt, 'MAXIMUM', dot.outputs["Value"], 0.0), 300.0); d_ = mix_col(nt, math_node(nt, 'MULTIPLY', halo, 0.8), d_, (0.95, 0.50, 0.15))
    fac = nt.nodes.new("ShaderNodeValue"); fac.name = "sunmix"; fac.outputs[0].default_value = 0.0
    def times(c, k):
        v = nt.nodes.new("ShaderNodeVectorMath"); v.operation = 'SCALE'; v.inputs["Scale"].default_value = k; nt.links.new(c, v.inputs[0]); return v.outputs[0]
    nt.links.new(mix_col(nt, fac.outputs[0], times(n_, 0.5), times(d_, 3.0)), bg.inputs[0])       # linear in the dawn, see haze()
    nt.links.new(bg.outputs[0], out.inputs[0]); return w


def tex(nt, kind, vec, **inp):
    n = nt.nodes.new(kind); nt.links.new(vec, n.inputs["Vector"])
    for k, v in inp.items():
        n.inputs[k.replace("_", " ")].default_value = v
    return n


def dawn_node(nt):
    v = nt.nodes.new("ShaderNodeValue"); v.name = "sunmix"; v.outputs[0].default_value = 0.0
    return v.outputs[0]


def haze(nt, shader, reach=330.0, keep=0.76):
    """air between the camera and the city.  Everything here is linear in the light of the
    dawn, because the renderer blends a night picture and a dawn picture frame by frame."""
    cd = nt.nodes.new("ShaderNodeCameraData")
    f = math_node(nt, 'SUBTRACT', 1.0, math_node(nt, 'EXPONENT', math_node(nt, 'DIVIDE', cd.outputs["View Distance"], -reach)))
    em, off = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeEmission"); off.inputs[1].default_value = 0.0
    nt.links.new(mix_col(nt, dawn_node(nt), tuple(c * 0.57 for c in NIGHT_HAZE), tuple(c * 0.86 for c in DAWN_HAZE)), em.inputs[0]); nt.links.new(f, em.inputs[1])
    mx, ad = nt.nodes.new("ShaderNodeMixShader"), nt.nodes.new("ShaderNodeAddShader"); nt.links.new(math_node(nt, 'MULTIPLY', f, keep), mx.inputs[0])
    nt.links.new(shader, mx.inputs[1]); nt.links.new(off.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], ad.inputs[0]); nt.links.new(em.outputs[0], ad.inputs[1])
    return ad.outputs[0]


def mat_tower(name="tower"):
    """walls full of lit windows; every window has its own colour or is dark"""
    m, nt, out = node_mat(name); pos = world_pos(nt); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(pos, sep.inputs[0])
    nrm = nt.nodes.new("ShaderNodeNewGeometry").outputs["Normal"]; ns = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(nrm, ns.inputs[0])
    oi = nt.nodes.new("ShaderNodeObjectInfo")
    u = math_node(nt, 'DIVIDE', math_node(nt, 'ADD', sep.outputs[0], sep.outputs[1]), 1.75); v = math_node(nt, 'DIVIDE', sep.outputs[2], 3.0)
    cell = nt.nodes.new("ShaderNodeCombineXYZ")
    nt.links.new(math_node(nt, 'FLOOR', u), cell.inputs[0]); nt.links.new(math_node(nt, 'FLOOR', v), cell.inputs[1]); nt.links.new(math_node(nt, 'FLOOR', math_node(nt, 'DIVIDE', sep.outputs[1], 40.0)), cell.inputs[2])
    wn = nt.nodes.new("ShaderNodeTexWhiteNoise"); wn.noise_dimensions = '3D'; nt.links.new(cell.outputs[0], wn.inputs["Vector"])
    fl = nt.nodes.new("ShaderNodeCombineXYZ"); nt.links.new(math_node(nt, 'FLOOR', v), fl.inputs[0]); nt.links.new(math_node(nt, 'FLOOR', math_node(nt, 'DIVIDE', u, 9.0)), fl.inputs[1])
    wf = nt.nodes.new("ShaderNodeTexWhiteNoise"); wf.noise_dimensions = '3D'; nt.links.new(fl.outputs[0], wf.inputs["Vector"])
    fu, fv = math_node(nt, 'FRACT', u), math_node(nt, 'FRACT', v)
    def inside(x, a, b):
        return math_node(nt, 'MULTIPLY', math_node(nt, 'GREATER_THAN', x, a), math_node(nt, 'LESS_THAN', x, b))
    bar = math_node(nt, 'GREATER_THAN', math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', fu, 0.5)), 0.025)
    win = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', inside(fu, 0.17, 0.83), inside(fv, 0.24, 0.80)), bar)
    room = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', math_node(nt, 'POWER', fv, 2.0), 1.5), 0.25)       # ceiling lamps: brighter at the top of each window
    lit = math_node(nt, 'GREATER_THAN', math_node(nt, 'ADD', wn.outputs["Value"], math_node(nt, 'MULTIPLY', wf.outputs["Value"], 0.45)), 0.86)
    side = math_node(nt, 'LESS_THAN', math_node(nt, 'ABSOLUTE', ns.outputs[2]), 0.5)
    sepc = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(wn.outputs["Color"], sepc.inputs[0])
    col = ramp(nt, sepc.outputs[1], [(0.0, LIN((255, 176, 92))), (0.42, LIN((255, 206, 140))), (0.60, LIN((255, 120, 70))), (0.72, LIN((255, 70, 150))), (0.84, LIN((90, 190, 255))), (0.95, LIN((160, 110, 255)))])
    col.color_ramp.interpolation = 'CONSTANT'
    st = math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', math_node(nt, 'MULTIPLY', win, lit), side), math_node(nt, 'MULTIPLY', room, math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', sepc.outputs[2], 1.9), 0.5)))
    b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Roughness"].default_value = 0.35; b.inputs["Coat Weight"].default_value = 0.4
    nz = noise(nt, pos, 0.05, 2, 0.5); wall = ramp(nt, nz.outputs["Fac"], [(0.35, LIN((30, 24, 70))), (0.65, LIN((58, 34, 92)))])
    nt.links.new(wall.outputs[0], b.inputs["Base Color"]); nt.links.new(col.outputs[0], b.inputs["Emission Color"]); nt.links.new(st, b.inputs["Emission Strength"])
    nt.links.new(haze(nt, b.outputs[0]), out.inputs[0]); return m


def mat_streets(name="streets"):
    """the ground far below: glowing avenues with traffic"""
    m, nt, out = node_mat(name); pos = world_pos(nt); sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(pos, sep.inputs[0])
    def road(x):
        d = math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', math_node(nt, 'FRACT', math_node(nt, 'DIVIDE', math_node(nt, 'ADD', x, 2000.0), 40.0)), 0.5))
        return math_node(nt, 'GREATER_THAN', d, 0.36), d
    rx, dx = road(sep.outputs[0]); ry, dy = road(sep.outputs[1]); r = math_node(nt, 'MAXIMUM', rx, ry)
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.inputs["Scale"].default_value = 0.42; nt.links.new(pos, vo.inputs["Vector"])      # single head and tail lamps
    sc_ = nt.nodes.new("ShaderNodeSeparateColor"); nt.links.new(vo.outputs["Color"], sc_.inputs[0])
    cars = ramp(nt, sc_.outputs[0], [(0.0, LIN((255, 214, 150))), (0.5, LIN((255, 60, 50))), (0.8, LIN((255, 150, 60)))]); cars.color_ramp.interpolation = 'CONSTANT'
    s = math_node(nt, 'MULTIPLY', r, math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', math_node(nt, 'LESS_THAN', vo.outputs["Distance"], 0.20), 7.0), 0.16))
    b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = (*LIN((26, 22, 60)), 1); b.inputs["Roughness"].default_value = 0.4
    nt.links.new(mix_col(nt, math_node(nt, 'LESS_THAN', vo.outputs["Distance"], 0.20), LIN((150, 60, 230)), cars.outputs[0]), b.inputs["Emission Color"]); nt.links.new(s, b.inputs["Emission Strength"])
    nt.links.new(haze(nt, b.outputs[0]), out.inputs[0]); return m


def mat_slab(name, c1, c2, ember=2.2, scale=2.6):
    """wet stone that travels with its piece; light glows in the cracks"""
    m, nt, out = node_mat(name); tc = nt.nodes.new("ShaderNodeTexCoord"); oi = nt.nodes.new("ShaderNodeObjectInfo")
    add = nt.nodes.new("ShaderNodeVectorMath"); add.operation = 'ADD'; nt.links.new(tc.outputs["Object"], add.inputs[0])
    r = nt.nodes.new("ShaderNodeVectorMath"); r.operation = 'SCALE'; r.inputs[0].default_value = (37.0, 53.0, 71.0); nt.links.new(oi.outputs["Random"], r.inputs["Scale"]); nt.links.new(r.outputs[0], add.inputs[1]); p = add.outputs[0]
    b = nt.nodes.new("ShaderNodeBsdfPrincipled"); nz = noise(nt, p, 3.5, 6, 0.62)
    nt.links.new(ramp(nt, nz.outputs["Fac"], [(0.32, LIN(c1)), (0.68, LIN(c2))]).outputs[0], b.inputs["Base Color"])
    wet = noise(nt, p, 1.3, 3, 0.5); nt.links.new(ramp(nt, wet.outputs["Fac"], [(0.42, (0.10,) * 3), (0.62, (0.55,) * 3)]).outputs[0], b.inputs["Roughness"])
    b.inputs["Coat Weight"].default_value = 0.6; b.inputs["Coat Roughness"].default_value = 0.08
    warp = noise(nt, p, 4.0, 3, 0.6); wa = nt.nodes.new("ShaderNodeVectorMath"); wa.operation = 'SCALE'; wa.inputs["Scale"].default_value = 0.22; nt.links.new(warp.outputs["Color"], wa.inputs[0])
    pw = nt.nodes.new("ShaderNodeVectorMath"); pw.operation = 'ADD'; nt.links.new(p, pw.inputs[0]); nt.links.new(wa.outputs[0], pw.inputs[1])
    vo = nt.nodes.new("ShaderNodeTexVoronoi"); vo.feature = 'DISTANCE_TO_EDGE'; vo.inputs["Scale"].default_value = scale; nt.links.new(pw.outputs[0], vo.inputs["Vector"])
    crack = ramp(nt, vo.outputs["Distance"], [(0.0, (1, 1, 1)), (0.022, (0, 0, 0))])
    b.inputs["Emission Color"].default_value = (*LIN((255, 120, 40)), 1); nt.links.new(math_node(nt, 'MULTIPLY', crack.outputs[0], ember), b.inputs["Emission Strength"])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.5; bump.inputs["Distance"].default_value = 0.012
    fine = noise(nt, p, 24.0, 5, 0.65); nt.links.new(math_node(nt, 'SUBTRACT', fine.outputs["Fac"], math_node(nt, 'MULTIPLY', crack.outputs[0], 1.4)), bump.inputs["Height"]); nt.links.new(bump.outputs[0], b.inputs["Normal"])
    nt.links.new(b.outputs[0], out.inputs[0]); return m


def materials():
    S3.make_materials(); mat_tower(); mat_streets()
    mat_slab("stair", (92, 44, 120), (164, 86, 150)); mat_slab("road", (40, 34, 96), (72, 58, 148), scale=1.6); mat_slab("deck", (120, 52, 70), (196, 104, 92), ember=0.0)
    mat_slab("brickroof", (112, 40, 60), (176, 74, 80), ember=0.0)
    S3.mat_emit("nosing", LIN((255, 176, 70)), 7.0); S3.mat_emit("line", LIN((255, 196, 60)), 2.4)
    S3.mat_emit("b_pink", LIN((255, 60, 150)), 30.0); S3.mat_emit("b_cyan", LIN((60, 220, 255)), 26.0); S3.mat_emit("b_amber", LIN((255, 170, 60)), 30.0)
    S3.mat_emit("beacon", LIN((255, 30, 40)), 40.0); S3.mat_emit("screen", LIN((120, 220, 255)), 9.0)
    principled("pole", LIN((60, 40, 110)), rough=0.3, metal=0.6, coat=0.5); principled("cable", LIN((210, 130, 60)), rough=0.4, coat=0.3)
    S3.mat_emit("win_w", LIN((255, 186, 104)), 2.6); S3.mat_emit("win_c", LIN((90, 200, 255)), 2.0); S3.mat_emit("win_p", LIN((255, 90, 170)), 2.0)
    principled("wall", LIN((132, 44, 74)), rough=0.55, coat=0.3); principled("trim", LIN((226, 128, 84)), rough=0.4, coat=0.5); principled("win_d", LIN((30, 34, 150)), rough=0.22, coat=0.3)
    principled("hair", LIN((226, 34, 48)), rough=0.5, coat=0.4, emit=LIN((226, 34, 48)), es=0.12)          # a bun in the scarf's red: a dark one looks like a bite out of the head at night
    principled("wood", LIN((168, 92, 48)), rough=0.5, coat=0.5); principled("cash", LIN((60, 200, 110)), rough=0.6, emit=LIN((60, 220, 120)), es=0.5)


def city(seed=5, base=-72.0, clear=None):
    """blocks of towers whose roofs lie far below, a skyline on the horizon"""
    rng = np.random.default_rng(seed); mb, sm = MB(), MB(); coll = collection("Set")
    def tower(x, y, w, d, top):
        mb.box((x, y, (base + top) / 2), (w, d, top - base), "tower"); 
        if rng.random() < 0.55:
            h = rng.uniform(3, 9); mb.box((x + rng.uniform(-2, 2), y + rng.uniform(-2, 2), top + h / 2), (w * 0.55, d * 0.55, h), "tower"); top += h
        if rng.random() < 0.30:
            sm.box((x, y, top + 2.5), (0.25, 0.25, 5.0), "pole"); sm.sphere((x, y, top + 5.2), 0.45, "beacon", 8, 6)
        if rng.random() < 0.22:
            m = rng.choice(["b_pink", "b_cyan", "b_amber"]); h = rng.uniform(8, 20)
            sm.box((x + rng.uniform(-0.4, 0.4) * w, y - d / 2 - 0.3, top - h / 2 - 3), (0.9, 0.3, h), m)
        if rng.random() < 0.35:                          # lit roof edge
            m = rng.choice(["b_pink", "b_cyan", "b_amber"])
            sm.box((x, y - d / 2 - 0.12, top - 0.2 if top < -20 else top), (w, 0.22, 0.28), m)
    for j in range(0, 17):
        y = 20 + 40.0 * j + 20
        for i in range(-9, 10):
            x = 40.0 * i
            if abs(x) > 30 + y * 0.42 or (clear and clear(x, y)):
                continue
            for ox in (-7.2, 7.2):
                for oy in (-7.2, 7.2):
                    if y < 130:
                        top = rng.uniform(-60, -30)
                    elif y < 330:
                        top = rng.uniform(-58, -14) + 16 * (rng.random() < 0.12)
                    else:
                        top = rng.uniform(-46, 2) + rng.uniform(10, 52) * (rng.random() < 0.28)
                    tower(x + ox, y + oy, rng.uniform(10.5, 13.4), rng.uniform(10.5, 13.4), top)
    tower(-44, 150, 17, 17, 16); tower(40, 190, 18, 18, 34); tower(-66, 300, 22, 22, 58); tower(66, 330, 22, 22, 44)      # frame the picture
    mb.quad((-900, -200, base), (900, -200, base), (900, 900, base), (-900, 900, base), "streets")
    a = mb.build("set_city", coll); b_ = sm.build("set_signs", coll)
    return [a, b_]


def build(sc_, sun=(24.6, 28.2), alive=None, statics=None, music=None, story=None, exposure=0.46, rain=None, lightning=(), shake=(), key=1.0, receivers=(), city_seed=5):
    """write out/<ep>/<ep>.blend, shots.json, post.json, story.json"""
    ep = sc_.ep; OUT = os.path.join(HERE, "out", ep); os.makedirs(OUT, exist_ok=True); fr = np.arange(NF) + 1; off = sc_.off
    reset(); materials(); city(city_seed); chars, lights = [], []
    if statics:
        statics()
    world = city_sky(); S3.moon(strength=0.35, color=(0.50, 0.55, 1.0))
    sun_o = S3.sun_light([(1, 0.0), (F(sun[0]), 0.0), (F(sun[1]), S3.SUN_ENERGY * 1.3), (NF, S3.SUN_ENERGY * 1.3)], rot=(72.0, 0.0, 48.0))
    for nt in [world.node_tree] + [bpy.data.materials[m].node_tree for m in ("tower", "streets")]:
        for n in nt.nodes:
            if n.name.startswith("sunmix"):
                o = n.outputs[0]
                for f, v in ((F(sun[0]), 0.0), (F(sun[1]), 1.0)):
                    o.default_value = v; o.keyframe_insert("default_value", frame=f)
    def area(nm, loc, aim, col, e, size):
        ld = bpy.data.lights.new(nm, "AREA"); ld.shape = 'DISK'; ld.size = size; ld.energy = e * key; ld.color = col
        lo = bpy.data.objects.new(nm, ld); lo.location = loc; collection("SetLights").objects.link(lo); look_at(lo, aim); lo.visible_camera = False; lo.visible_glossy = False
    area("key", (-5.5, -6.5, 6.0), (0, 0, 0.3), (1.0, 0.80, 0.70), 520.0, 3.0); area("rimP", (5.5, 4.5, 3.4), (0, 0, 0.4), (1.0, 0.22, 0.62), 620.0, 2.4)
    area("rimC", (-5.5, 4.5, 1.6), (0, 0, 0.2), (0.16, 0.60, 1.0), 560.0, 2.4); area("under", (0.5, -3.0, -7.0), (0, 0, 0), (0.70, 0.30, 1.0), 300.0, 5.0)
    # figures
    alive = alive or {}
    for ac in sc_.actors:
        B = C.Body(ac.name, scarf=False, **{k: v for k, v in ac.acc.items() if k in ("bun", "cap")})
        nt = B.mat.node_tree
        if ac.tint is not None:
            t = np.array(ac.tint, float); nt.nodes["alive"].inputs[7].default_value = (*(t * 0.8 + 0.06), 1); nt.nodes["emit_col"].inputs[7].default_value = (*t, 1)
        for n_, soc, stops in (("alive", "Base Color", [(0.0, C.COLD), (0.28, (0.03, 0.12, 0.66)), (0.45, (0.08, 0.32, 1.0)), (0.62, (0.24, 0.55, 1.0))]), ("emit_col", "Emission Color", [(0.0, C.COLD_EMIT), (0.45, (0.10, 0.42, 1.0)), (0.62, (0.26, 0.60, 1.0))])):
            w_ = tuple(nt.nodes[n_].inputs[7].default_value)[:3]                     # fading: his colour turns sky blue, then deep blue, never grey
            rp = ramp(nt, nt.nodes["alive_v"].outputs[0], stops + [(0.78, w_), (1.0, w_)]); nt.links.new(rp.outputs[0], nt.nodes["bsdf"].inputs[soc])
        B.bake(ac.own, fr, scale=ac.s, shift=off)
        ks = alive.get(ac.name, [(0, 1.0)])
        for t, a in ks:
            B.key_material(F(t), alive=a, glow=ac.glow * a, heart=30.0 * a)
        if ac.vis != (0, DUR):
            B.set_visible(list(B.objs), [(1, ac.vis[0] <= 0)] * 1 + ([(F(ac.vis[0]), True)] if ac.vis[0] > 0 else []) + ([(F(ac.vis[1]), False)] if ac.vis[1] < DUR else []))
        chars += [o.name for o in B.objs.values()]; r = ac.res; s = ac.s
        col = (1.0, 0.80, 0.56) if ac.tint is None else tuple(np.array(ac.tint) / max(ac.tint))
        for nm, c_, soft, p, e in (("glow_", col, 0.25 * s, r["P"] + (r["sp"] * 0.35 + r["fb"] * 0.25) * s, ac.light), ("heartL_", (1.0, 0.08, 0.1), 0.05, r["P"] + (r["sp"] * A.LS * 0.7 + r["fb"] * 0.2) * s, 5.0 * s)):
            ld = bpy.data.lights.new(nm + ac.name, "POINT"); ld.color = c_; ld.shadow_soft_size = soft
            lo = bpy.data.objects.new(nm + ac.name, ld); collection("Char_" + ac.name).objects.link(lo); C.key_object(lo, fr, p - off, np.tile([1.0, 0, 0, 0], (NF, 1)))
            on = lambda t: ac.vis[0] <= t <= ac.vis[1]
            kk = sorted(set([(t, a) for t, a in ks] + [(q, float(np.interp(q, *zip(*ks)))) for q in ac.vis]))
            for t, a in kk:
                ld.energy = e * a if on(t) else 0.0; ld.keyframe_insert("energy", frame=F(t))
                if nm == "glow_":
                    m_ = min(max((a - 0.55) / 0.23, 0), 1); ld.color = tuple(np.array(c_) * m_ + np.array((0.16, 0.45, 1.0)) * (1 - m_)); ld.keyframe_insert("color", frame=F(t))
            if ac.vis[0] > 0:
                ld.energy = 0.0; ld.keyframe_insert("energy", frame=F(ac.vis[0]) - 1)
            if ac.vis[1] < DUR:
                ld.energy = 0.0; ld.keyframe_insert("energy", frame=F(ac.vis[1]) + 1)
            lights.append(lo.name)
    for j, r in enumerate(sc_.ropes):
        o = C.ClothScarf(f"scarf{j}").bake(fr, r["V"] - off[:, None, None, :], r["length"]); chars.append(o.name)
    # breaking pieces
    pc = collection("Pieces"); rng = np.random.default_rng(3)
    for p in sc_.pieces:
        mb = MB()
        for c, sz, m in p.boxes:
            if p.rock:
                q = np.random.default_rng(p.rock); n0 = len(mb.V); mb.sphere(c, 0.62, m, 7, 5)
                mb.V[n0:] = [tuple(np.array(v) * np.array(sz) * q.uniform(0.75, 1.25)) for v in mb.V[n0:]]; mb.M = [(a, False) for a, _ in mb.M]
            else:
                mb.box(c, sz, m)
        if p.base:
            cb, sb = math.cos(p.base), math.sin(p.base); mb.V = [(v[0] * cb - v[1] * sb, v[0] * sb + v[1] * cb, v[2]) for v in mb.V]
        o = mb.build(p.name, pc, bevel=0.0 if p.rock else p.bevel); o.rotation_mode = 'QUATERNION'
        a, b = max(int(p.vis[0] * FPS), 0), min(int(p.vis[1] * FPS) + 2, NF)
        if b <= a:
            bpy.data.objects.remove(o); continue
        C.key_object(o, fr[a:b], p.loc[a:b] - off[a:b], p.quat[a:b])
        for f, v in [(1, a <= 0)] + ([(a + 1, True)] if a > 0 else []) + ([(b, False)] if b < NF else []):
            o.hide_render = not v; o.keyframe_insert("hide_render", frame=f); o.hide_viewport = not v; o.keyframe_insert("hide_viewport", frame=f)
        chars.append(o.name)
    for j, (P, c) in enumerate(getattr(sc_, "bulbs", [])):
        mb = MB(); mb.sphere((0, 0, 0), 0.055, "b_" + c, 12, 8); o = mb.build(f"bulb{j}", pc); o.rotation_mode = 'QUATERNION'; Q = np.asarray(P) - off
        C.key_object(o, fr, Q, np.tile([1.0, 0, 0, 0], (NF, 1))); chars.append(o.name)
    sc = S3.render_setup(spp=16); sc.render.fps = FPS; sc.frame_start, sc.frame_end = 1, NF
    shots = []
    for j, (t0, cam, push) in enumerate(sc_.shots):
        cd = bpy.data.cameras.new(f"c{j}"); cd.lens = cam.lens; cd.clip_start, cd.clip_end = 0.1, 2000.0; co = bpy.data.objects.new(f"c{j}", cd); sc.collection.objects.link(co)
        co.location = Vector(cam.loc); look_at(co, Vector(cam.aim)); t1 = sc_.shots[j + 1][0] if j + 1 < len(sc_.shots) else DUR
        shots.append(dict(name=f"s{j + 1:02d}", t0=round(t0, 4), t1=round(t1, 4), cam=co.name, push=push, receivers=list(receivers)))
        a, z = int(round(t0 * FPS)), int(round(t1 * FPS)); q = off[a:z][:, [0, 2]] * np.array([1.0, -1.0]) * (960.0 * cam.lens / 18.0 / 230.0)     # the skyline drifts by as the camera travels
        c = (q.max(0) + q.min(0)) / 2; pad = np.ceil((q.max(0) - q.min(0)) / 2) + 2
        if pad.max() > 6:
            shots[-1].update(pad=[int(v) for v in pad], pan=np.round(q - c, 2).tolist())
    sc.camera = bpy.data.objects[shots[0]["cam"]]
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f"{ep}.blend"), compress=True)
    meta = dict(fps=FPS, dur=DUR, nf=NF, sun=list(sun), open_air=True, shots=shots, chars=chars, glow=lights, events=sorted([list(e) for e in sc_.events], key=lambda e: e[1]), music=music or {})
    json.dump(meta, open(os.path.join(OUT, "shots.json"), "w"))
    rain = rain or [[0, 0.55], [sun[0], 0.55], [sun[1] - 1.0, 0.0]]
    json.dump({"title": (story or {}).get("title", ""), "bloom": 0.25, "exposure": exposure, "splash": 0, "grain": 0.008, "rain": rain, "lightning": list(lightning), "shake": list(shake)}, open(os.path.join(OUT, "post.json"), "w"))
    st = dict(story or {}); st["track"] = {ac.name: np.c_[np.round(sc_.screen(ac["H"]), 1)[:, :3], np.round(ac.s * A.HEAD_R * sc_.screen(ac["H"])[:, 2], 1)].tolist() for ac in sc_.actors}
    json.dump(st, open(os.path.join(OUT, "story.json"), "w"))
    print("saved", ep, len(chars), "moving objects")
