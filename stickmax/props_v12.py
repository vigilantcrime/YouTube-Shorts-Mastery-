"""Jar, coins, top hat, knitted scarf wrap and the materials of video 12."""
import bpy, math, os
import numpy as np
from bl import *

HERE = os.path.dirname(os.path.abspath(__file__))
JR, JH, JT = 0.092, 0.205, 0.0045          # jar: outer radius, height, glass thickness
CR, CT = 0.0300, 0.0074                    # coin radius, thickness
GOLD = (1.0, 0.56, 0.13)
GREEN = (0.018, 0.085, 0.030)              # muted forest green: the only green in the film


def lathe(prof, n=64):
    V, F = [], []
    for r, z in prof:
        V += [(r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z) for k in range(n)]
    m = len(prof)
    for i in range(m - 1):
        for k in range(n):
            a, b = i * n + k, i * n + (k + 1) % n
            F.append((a, b, b + n, a + n))
    return V, F


def mesh(name, V, F, mat, coll=None, smooth=True):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], [tuple(f) for f in F]); me.update()
    me.materials.append(bpy.data.materials[mat] if isinstance(mat, str) else mat)
    me.polygons.foreach_set("use_smooth", np.full(len(F), smooth))
    o = bpy.data.objects.new(name, me); o.rotation_mode = 'QUATERNION'
    (coll or bpy.context.scene.collection).objects.link(o)
    return o


def jar_profile():
    """closed glass body: outside up, rounded lip, inside down to a thick base (local z = 0 at the bottom)"""
    R, H, T = JR, JH, JT
    out = [(0, 0), (R * .80, 0), (R * .93, .004), (R * .99, .013), (R, .026), (R, H * .74), (R * .985, H * .80), (R * .92, H * .855),
           (R * .845, H * .885), (R * .835, H * .91), (R * .875, H * .925), (R * .885, H * .945), (R * .875, H * .965), (R * .86, H * .985), (R * .84, H)]
    inn = [(R * .81, H * .99), (R * .80, H * .96), (R * .79, H * .90), (R * .80, H * .875), (R * .87, H * .845), (R * .985 - T, H * .79), (R - T, H * .73),
           (R - T, .030), (R * .985 - T, .020), (R * .90 - T, .0125), (0, .011)]
    return out + inn


def materials():
    # glass: clear to shadow rays so the light inside the jar reaches his hands and chest
    m, nt, out = node_mat("jar_glass")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (0.93, 0.965, 1.0, 1); b.inputs["Roughness"].default_value = 0.015
    b.inputs["IOR"].default_value = 1.45; b.inputs["Transmission Weight"].default_value = 1.0
    lp = nt.nodes.new("ShaderNodeLightPath"); tr = nt.nodes.new("ShaderNodeBsdfTransparent"); mx = nt.nodes.new("ShaderNodeMixShader")
    f = math_node(nt, 'MAXIMUM', lp.outputs["Is Shadow Ray"], lp.outputs["Is Diffuse Ray"])
    nt.links.new(f, mx.inputs[0]); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0])
    # coins: hard gold, faint warmth of their own so the pile glows
    m, nt, out = node_mat("coin")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.name = "bsdf"
    b.inputs["Base Color"].default_value = (*GOLD, 1); b.inputs["Metallic"].default_value = 1.0; b.inputs["Roughness"].default_value = 0.20
    b.inputs["Emission Color"].default_value = (1.0, 0.45, 0.08, 1); b.inputs["Emission Strength"].default_value = 0.28
    oi = nt.nodes.new("ShaderNodeObjectInfo"); r = ramp(nt, oi.outputs["Random"], [(0, (1.0, 0.50, 0.10)), (1, (1.0, 0.66, 0.22))]); nt.links.new(r.outputs[0], b.inputs["Base Color"])
    nt.links.new(b.outputs[0], out.inputs[0])
    principled("flake", (.9, .95, 1.0), rough=.4, emit=(.75, .87, 1.0), es=.9)
    principled("rim_snow", (.80, .86, .95), rough=.7, sheen=.2)
    principled("hat_silk", (0.006, 0.005, 0.009), rough=0.42, coat=0.12, coat_r=0.25, sheen=0.0)
    principled("hat_band", GOLD, rough=0.25, metal=1.0)
    # knitted forest-green wool
    m, nt, out = node_mat("wool")
    b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.name = "bsdf"
    b.inputs["Roughness"].default_value = 0.9; b.inputs["Sheen Weight"].default_value = 0.5; b.inputs["Sheen Roughness"].default_value = 0.45
    b.inputs["Sheen Tint"].default_value = (0.25, 0.7, 0.32, 1)
    uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
    sep = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(uv.outputs[0], sep.inputs[0])
    # stockinette: little v's running along the scarf (u across, v along, both in stitches)
    fu = math_node(nt, 'PINGPONG', sep.outputs[0], 0.5)
    vv = math_node(nt, 'ADD', sep.outputs[1], math_node(nt, 'MULTIPLY', fu, 1.1))
    s1 = math_node(nt, 'SINE', math_node(nt, 'MULTIPLY', vv, 2 * math.pi)); s2 = math_node(nt, 'SINE', math_node(nt, 'MULTIPLY', fu, 2 * math.pi))
    h = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', s1, 0.5), 0.5), math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', s2, 0.6), 0.4))
    c = ramp(nt, h, [(0.0, tuple(x * 0.38 for x in GREEN)), (0.8, GREEN)]); nt.links.new(c.outputs[0], b.inputs["Base Color"])
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = 0.8; bp.inputs["Distance"].default_value = 0.004
    nt.links.new(h, bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); nt.links.new(b.outputs[0], out.inputs[0])


def flake(R=.0165):
    """one six-armed snowflake"""
    V, F = [], []
    def bar(p, q, w):
        p, q = np.array(p), np.array(q); d = q - p; m = np.array([-d[1], d[0]]) / np.hypot(*d) * w; o = len(V)
        for z in (-w * .7, w * .7):
            V.extend([(*(p + m), z), (*(q + m), z), (*(q - m), z), (*(p - m), z)])
        F.extend([(o + 3, o + 2, o + 1, o), (o + 4, o + 5, o + 6, o + 7)] + [(o + i, o + (i + 1) % 4, o + 4 + (i + 1) % 4, o + 4 + i) for i in range(4)])
    for k in range(6):
        a = k * math.pi / 3; e = np.array([math.cos(a), math.sin(a)]); bar((0, 0), e * R, R * .055)
        for r, l in ((.45, .30), (.72, .22)):
            for s in (-1, 1):
                b = a + s * math.pi / 3; bar(e * R * r, e * R * r + np.array([math.cos(b), math.sin(b)]) * R * l, R * .042)
    return np.array(V), F


def rim_snow(n=120, m=10):
    """a soft uneven ring of snow on the lip of the jar, thinner in places"""
    V, F = [], []; r0 = JR * .865
    for i in range(n):
        a = 2 * math.pi * i / n; t = .55 + .30 * math.sin(2 * a + .6) + .18 * math.sin(5 * a + 2) + .10 * math.sin(11 * a); t = max(t, .12); w, h = .0060 + .0045 * t, .0130 * t
        for j in range(m):
            b = 2 * math.pi * j / m; r = r0 + w * math.cos(b); V.append((r * math.cos(a), r * math.sin(a), JH - .003 + max(h * math.sin(b), -.004)))
    for i in range(n):
        for j in range(m):
            F.append((i * m + j, ((i + 1) % n) * m + j, ((i + 1) % n) * m + (j + 1) % m, i * m + (j + 1) % m))
    return np.array(V), F


def coin_mesh():
    r, t = CR, CT / 2
    prof = [(0, -t * .62), (r * .74, -t * .62), (r * .79, -t), (r * .96, -t), (r, -t * .7), (r, t * .7), (r * .96, t), (r * .79, t), (r * .74, t * .62), (0, t * .62)]
    V, F = lathe(prof, 40)
    # a heart struck into both faces, so the coin reads as a gift and not as money
    return V, F


def heart_relief():
    t = np.linspace(0, 2 * np.pi, 40, endpoint=False)
    x = 16 * np.sin(t) ** 3; y = 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t) + 2
    k = CR * 0.98 / 34
    V, F = [], []
    for sg in (1, -1):
        o = len(V); z = sg * CT * .5
        V += [(a * k, b * k, z * .55) for a, b in zip(x, y)] + [(a * k * .8, b * k * .8, z * 1.02) for a, b in zip(x, y)] + [(0, 0, z * 1.02)]
        for i in range(40):
            j = (i + 1) % 40; q = [(o + i, o + j, o + 40 + j, o + 40 + i), (o + 40 + i, o + 40 + j, o + 80)]
            F += q if sg < 0 else [tuple(reversed(f)) for f in q]
    return V, F


def coin_data():
    V, F = coin_mesh(); V2, F2 = heart_relief(); n = len(V)
    me = bpy.data.meshes.new("coin"); me.from_pydata([tuple(v) for v in V] + [tuple(v) for v in V2], [], [tuple(f) for f in F] + [tuple(i + n for i in f) for f in F2]); me.update()
    me.materials.append(bpy.data.materials["coin"]); me.polygons.foreach_set("use_smooth", np.zeros(len(me.polygons), bool))
    return me


def pile(n=106, cache=os.path.join(HERE, "assets", "v12_pile.npz")):
    """resting positions of the coins in the jar, bottom first: (n,3), (n,4)"""
    if os.path.exists(cache):
        z = np.load(cache); return z["p"], z["q"]
    sc = reset(); materials(); bpy.ops.rigidbody.world_add(); w = sc.rigidbody_world; w.substeps_per_frame = 14; w.solver_iterations = 30
    prof = [(JR * 1.15, JH * 9), (JR * 1.15, JH * 1.0), (JR - JT, JH * .97), (JR - JT, .012), (0, .011)]
    V, F = lathe(prof, 48); j = mesh("j", V, F, "coin", smooth=False)
    bpy.context.view_layer.objects.active = j; bpy.ops.rigidbody.object_add(type='PASSIVE'); j.rigid_body.collision_shape = 'MESH'; j.rigid_body.collision_margin = 0.0005; j.rigid_body.use_margin = True; j.rigid_body.friction = .35
    me = coin_data(); rng = np.random.default_rng(4); cs = []
    for i in range(n):
        o = bpy.data.objects.new(f"c{i}", me); sc.collection.objects.link(o); a = rng.uniform(0, 6.28); r = rng.uniform(0, JR * .55)
        o.location = (r * math.cos(a), r * math.sin(a), JH * .75 + (i // 2) * .024); o.rotation_euler = rng.uniform(-.7, .7, 3); bpy.context.view_layer.objects.active = o
        bpy.ops.rigidbody.object_add(type='ACTIVE'); rb = o.rigid_body; rb.collision_shape = 'CONVEX_HULL'; rb.use_margin = True; rb.collision_margin = .0002; rb.friction = .35; rb.restitution = .05; rb.mass = .02; rb.linear_damping = .08
        cs.append(o)
    w.point_cache.frame_end = 260; sc.frame_end = 260
    for f in range(1, 201):
        sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); P, Q = [], []
    for o in cs:
        M = o.evaluated_get(dg).matrix_world; P.append(M.translation[:]); Q.append(M.to_quaternion()[:])
    P, Q = np.array(P), np.array(Q); ok = (P[:, 2] > 0) & (np.hypot(P[:, 0], P[:, 1]) < JR); P, Q = P[ok], Q[ok]; k = np.argsort(P[:, 2])[:100]; P, Q = P[k], Q[k]; assert len(P) == 100
    os.makedirs(os.path.dirname(cache), exist_ok=True); np.savez(cache, p=P, q=Q); return P, Q


def hat(name, coll):
    r = 0.100
    V, F = lathe([(0, .008), (r, .008), (r * 1.62, .004), (r * 1.66, .010), (r * 1.62, .016), (r * 1.02, .018), (r * .97, .10), (r * 1.03, .215), (r * 1.0, .226), (0, .228)], 48)
    a = mesh(name, V, F, "hat_silk", coll)
    V, F = lathe([(r * 1.035, .019), (r * 1.025, .052)], 48); b = mesh(name + "_band", V, F, "hat_band", coll); b.parent = a
    return a


def wrap_mesh(seed=2, n=120, m=26):
    """the scarf round the neck: two soft overlapping turns with folds; local x forward, z up"""
    rng = np.random.default_rng(seed); ph = rng.uniform(0, 6.28, 6)
    V, F, UV = [], [], []
    for turn, (r0, z0, w, th, tilt) in enumerate(((0.101, 0.020, 0.050, 0.026, 0.020), (0.112, -0.020, 0.052, 0.027, -0.026))):
        o = len(V)
        for i in range(n):
            a = 2 * math.pi * i / n
            wob = 0.006 * math.sin(2 * a + ph[turn]) + 0.004 * math.sin(3 * a + ph[turn + 2])
            for j in range(m):
                b = 2 * math.pi * j / m; cb, sb = math.cos(b), math.sin(b)
                sq = (abs(cb) ** .75 * np.sign(cb), abs(sb) ** .75 * np.sign(sb))
                fold = 1 + .14 * math.sin(2 * b + 3 * a + ph[turn + 4])
                rr = r0 + wob + th * sq[0] * fold; z = z0 - tilt * math.cos(a) + w * .72 * sq[1] + .004 * math.sin(4 * a + ph[turn + 1])
                V.append((rr * math.cos(a), rr * math.sin(a) * .97, z)); UV.append((j / m * 16, i / n * 64))
        F += [(o + i * m + j, o + ((i + 1) % n) * m + j, o + ((i + 1) % n) * m + (j + 1) % m, o + i * m + (j + 1) % m) for i in range(n) for j in range(m)]
    return np.array(V), F, np.array(UV)


def band_mesh(M, nr):
    F = [(i * nr + j, i * nr + (j + 1) % nr, (i + 1) * nr + (j + 1) % nr, (i + 1) * nr + j) for i in range(M - 1) for j in range(nr)]
    F += [tuple(range(nr))[::-1], tuple((M - 1) * nr + j for j in range(nr))]
    UV = np.array([(abs(((j + .5) / nr) * 2 - 1) * 14, i * .9) for i in range(M) for j in range(nr)])
    return F, UV


def set_uv(me, uv):
    l = me.uv_layers.new(name="UVMap"); idx = np.empty(len(me.loops), np.int32); me.loops.foreach_get("vertex_index", idx)
    l.data.foreach_set("uv", uv[idx].astype(np.float32).ravel())
