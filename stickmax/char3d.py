"""3D StickMax characters: rigid capsule parts (no skin deformation, so no
mesh glitches) keyed per frame from anim.Character, plus a verlet-simulated
scarf and a glowing heart."""
import bpy, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion
from bl import *
import anim as A


def capsule_mesh(name, L, r1, r2, nu=24, nv=12, flat=1.0):
    mb = MB()
    mb.cyl((0, 0, 0), (0, 0, L), r1, "body", nu, r2=r2, caps=False)
    mb.sphere((0, 0, 0), r1, "body", nu, nv)
    mb.sphere((0, 0, L), r2, "body", nu, nv)
    me = bpy.data.meshes.new(name)
    V = np.array(mb.V)
    V[:, 1] *= flat
    me.from_pydata(V.tolist(), [], mb.F)
    me.update()
    me.polygons.foreach_set("use_smooth", np.ones(len(mb.F), bool))
    return me


def sphere_mesh(name, r, scale=(1, 1, 1), offset=(0, 0, 0), nu=32, nv=18):
    mb = MB()
    mb.sphere(offset, r, "body", nu, nv, scale=scale)
    me = bpy.data.meshes.new(name)
    me.from_pydata(mb.V, [], mb.F)
    me.update()
    me.polygons.foreach_set("use_smooth", np.ones(len(mb.F), bool))
    return me


def heart_mesh(name, size=0.125, depth=0.022, radius=None, side=0.022):
    """Puffy heart, point down, facing local -Y.  With `radius` it is wrapped
    round a cylinder of that radius about the origin (the chest), `side` metres
    of arc toward +X, so it hugs the body instead of floating or sinking in."""
    t = np.linspace(0, 2 * np.pi, 96, endpoint=False)
    x = 16 * np.sin(t) ** 3
    y = 13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)
    x, y = x / 34 * size, (y + 2) / 34 * size
    n = len(t)
    rings = [(1.0, -0.35), (1.0, 0.0), (0.97, 0.45), (0.88, 0.75), (0.70, 0.93), (0.45, 1.0), (0.20, 1.0)]
    P = np.concatenate([np.stack([x * s, np.full(n, h * depth), y * s], -1) for s, h in rings]
                       + [np.array([[0.0, depth, 0.0]])])
    if radius:
        th = (P[:, 0] + side) / radius
        r = radius + P[:, 1]
        V = np.stack([r * np.sin(th), -r * np.cos(th), P[:, 2]], -1)
    else:
        V = np.stack([P[:, 0], -P[:, 1], P[:, 2]], -1)
    c = len(V) - 1
    F = [tuple(range(n))]
    for k in range(len(rings) - 1):
        for i in range(n):
            j = (i + 1) % n
            F.append((k * n + i, (k + 1) * n + i, (k + 1) * n + j, k * n + j))
    k = (len(rings) - 1) * n
    F += [(k + i, c, k + (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in V], [], F)
    me.update()
    me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
    return me


GLOW_GAIN = 1.05     # scene glow 0.55 -> emission ~1.05 (x rim)
HEART_GAIN = 0.3    # scene heart 28 -> ~8.4, stays saturated red


COLD = (0.022, 0.065, 0.26)     # lifeless: cold midnight blue (never grey)
COLD_EMIT = (0.18, 0.45, 1.0)   # faint frost-blue inner light of a lifeless body
COLD_GLOW = 0.10
WARM = (0.92, 0.80, 0.64)       # alive: warm ivory, lit from inside


def body_material(name, grey=COLD, white=WARM):
    """Luminous body: soft satin surface + self-emission with a rim boost at
    grazing angles (how a glowing figure reads on camera).  Keyed inputs:
    node 'alive' (Mix fac, grey -> white) and value node 'glow' (emission)."""
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.name = "bsdf"
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = 'RGBA'; mx.name = "alive"
    mx.inputs[0].default_value = 0.0
    mx.inputs[6].default_value = (*grey, 1)
    mx.inputs[7].default_value = (*white, 1)
    nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = 0.5
    b.inputs["Coat Weight"].default_value = 0.18
    b.inputs["Coat Roughness"].default_value = 0.28
    b.inputs["Sheen Weight"].default_value = 0.35
    b.inputs["Subsurface Weight"].default_value = 0.25          # light glows through the surface
    b.inputs["Subsurface Radius"].default_value = (1.0, 0.45, 0.25)
    b.inputs["Subsurface Scale"].default_value = 0.03
    b.inputs["Emission Color"].default_value = (1.0, 0.80, 0.56, 1)   # warm gold inner light (overridden by emit_col)
    gv = nt.nodes.new("ShaderNodeValue"); gv.name = "glow"; gv.outputs[0].default_value = 0.0
    lw = nt.nodes.new("ShaderNodeLayerWeight"); lw.inputs["Blend"].default_value = 0.35
    rim = nt.nodes.new("ShaderNodeMath"); rim.operation = 'MULTIPLY_ADD'
    nt.links.new(lw.outputs["Facing"], rim.inputs[0])
    rim.inputs[1].default_value = 1.1            # rim boost
    rim.inputs[2].default_value = 0.75           # base
    st = nt.nodes.new("ShaderNodeMath"); st.operation = 'MULTIPLY'
    nt.links.new(rim.outputs[0], st.inputs[0]); nt.links.new(gv.outputs[0], st.inputs[1])
    # lifeless bodies keep a faint frost-blue light so warm light never turns them grey:
    # strength = glow*rim + (1-alive)*COLD_GLOW*rim ; colour = mix(COLD_EMIT, warm, alive)
    av = nt.nodes.new("ShaderNodeValue"); av.name = "alive_v"
    cold = nt.nodes.new("ShaderNodeMath"); cold.operation = 'MULTIPLY_ADD'
    nt.links.new(rim.outputs[0], cold.inputs[0])
    add = nt.nodes.new("ShaderNodeMath"); add.operation = 'ADD'
    nt.links.new(st.outputs[0], add.inputs[0])
    nt.links.new(add.outputs[0], b.inputs["Emission Strength"])
    ecol = nt.nodes.new("ShaderNodeMix"); ecol.data_type = 'RGBA'; ecol.name = "emit_col"
    ecol.inputs[6].default_value = (*COLD_EMIT, 1)
    ecol.inputs[7].default_value = (1.0, 0.80, 0.56, 1)
    nt.links.new(ecol.outputs[2], b.inputs["Emission Color"])
    # 'alive_v' mirrors the keyed 'alive' factor (key_material keys both)
    one_minus = nt.nodes.new("ShaderNodeMath"); one_minus.operation = 'SUBTRACT'; one_minus.name = "inv_alive"
    one_minus.inputs[0].default_value = 1.0
    nt.links.new(av.outputs[0], one_minus.inputs[1])
    nt.links.new(av.outputs[0], ecol.inputs[0])
    k = nt.nodes.new("ShaderNodeMath"); k.operation = 'MULTIPLY'
    nt.links.new(one_minus.outputs[0], k.inputs[0]); k.inputs[1].default_value = COLD_GLOW
    nt.links.new(k.outputs[0], cold.inputs[1]); cold.inputs[2].default_value = 0.0
    nt.links.new(cold.outputs[0], add.inputs[1])
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def heart_material(name):
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.name = "bsdf"
    b.inputs["Base Color"].default_value = (0.03, 0.004, 0.006, 1)   # black when dead
    b.inputs["Roughness"].default_value = 0.3
    b.inputs["Coat Weight"].default_value = 0.6
    b.inputs["Emission Color"].default_value = (1.0, 0.006, 0.018, 1)  # deep red
    b.inputs["Emission Strength"].default_value = 0.0
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def scarf_material(name="scarf"):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (0.30, 0.004, 0.010, 1)   # deep crimson wool
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Sheen Weight"].default_value = 0.45
    b.inputs["Sheen Roughness"].default_value = 0.4
    b.inputs["Sheen Tint"].default_value = (1.0, 0.18, 0.16, 1)
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wv = nt.nodes.new("ShaderNodeTexWave")
    wv.inputs["Scale"].default_value = 40
    wv.inputs["Distortion"].default_value = 2
    nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
    bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.35
    nt.links.new(wv.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


PARTS = [  # name, joint a, joint b, r1, r2
    ("torso", "P", "C", A.R_TORSO, A.R_TORSO * 0.95),
    ("neck", "C", "Hn", A.R_NECK, A.R_NECK),
    ("uaL", "shoL", "elbowL", A.R_UA, A.R_FA), ("faL", "elbowL", "handL", A.R_FA, A.R_FA * 0.95),
    ("uaR", "shoR", "elbowR", A.R_UA, A.R_FA), ("faR", "elbowR", "handR", A.R_FA, A.R_FA * 0.95),
    ("thL", "hipL", "kneeL", A.R_TH, A.R_SH), ("shL", "kneeL", "ankleL", A.R_SH, A.R_SH * 0.92),
    ("thR", "hipR", "kneeR", A.R_TH, A.R_SH), ("shR", "kneeR", "ankleR", A.R_SH, A.R_SH * 0.92),
]
LENS = {"torso": A.LS, "neck": A.NECK - A.HEAD_R * 0.7, "uaL": A.UA, "faL": A.FA, "uaR": A.UA,
        "faR": A.FA, "thL": A.TH, "shL": A.SH, "thR": A.TH, "shR": A.SH}


class Body:
    def __init__(self, name, scarf=False, bun=False, cap=False, grey=COLD,
                 white=WARM, heart=True):
        self.name = name
        self.coll = collection("Char_" + name)
        self.mat = body_material("body_" + name, grey, white)
        self.objs = {}
        for pn, a, b, r1, r2 in PARTS:
            me = capsule_mesh(f"{name}_{pn}", LENS[pn], r1, r2)
            self._add(pn, me, self.mat)
        self._add("head", sphere_mesh(f"{name}_head", A.HEAD_R), self.mat)
        self._add("handL", sphere_mesh(f"{name}_hL", A.R_HAND, nu=20, nv=12), self.mat)
        self._add("handR", sphere_mesh(f"{name}_hR", A.R_HAND, nu=20, nv=12), self.mat)
        for sd in "LR":
            self._add("foot" + sd, sphere_mesh(f"{name}_f{sd}", 0.066, scale=(1.75, 1.0, 0.86),
                                               offset=(0.05, 0, -0.008), nu=24, nv=12), self.mat)
        self.heart = None
        if heart:
            self.hmat = heart_material("heart_" + name)
            self._add("heart", heart_mesh(f"{name}_heart", radius=A.R_TORSO * 0.985), self.hmat)
        if bun:
            hm = bpy.data.materials.get("hair") or principled("hair", (0.03, 0.028, 0.03), rough=0.5, coat=0.4)
            self._add("bun", sphere_mesh(f"{name}_bun", 0.085, scale=(1, 1, 0.9)), hm)
        if cap:
            cm = bpy.data.materials.get("capmat") or principled("capmat", (0.05, 0.045, 0.04), rough=0.7, sheen=0.4)
            mb = MB()
            mb.sphere((0, 0, 0.05), 0.215, "c", 32, 16, scale=(1.05, 1.02, 0.55))
            mb.cyl((0.0, 0, 0.06), (0.0, 0, 0.075), 0.235, "c", 32)
            me = bpy.data.meshes.new(f"{name}_cap"); me.from_pydata(mb.V, [], mb.F); me.update()
            me.polygons.foreach_set("use_smooth", np.ones(len(mb.F), bool))
            self._add("cap", me, cm)
        self.scarf = scarf
        if scarf:
            sm = scarf_material()
            mb = MB()
            # neck wrap: thick ring
            n = 28
            for k in range(n):
                th0, th1 = 2 * np.pi * k / n, 2 * np.pi * (k + 1) / n
                a = (0.095 * math.cos(th0), 0.095 * math.sin(th0), 0.0)
                b = (0.095 * math.cos(th1), 0.095 * math.sin(th1), 0.0)
                mb.cyl(a, b, 0.05, "s", 12)
            mb.sphere((0.11, 0.025, -0.04), 0.055, "s", 16, 10, scale=(0.8, 1.1, 1.0))  # knot
            me = bpy.data.meshes.new(f"{name}_wrap"); me.from_pydata(mb.V, [], mb.F); me.update()
            me.polygons.foreach_set("use_smooth", np.ones(len(mb.F), bool))
            self._add("wrap", me, sm)
            self.NT = 7
            for t in range(2):
                for k in range(self.NT):
                    me = capsule_mesh(f"{name}_tail{t}{k}", 0.075, 0.045, 0.043, nu=16, nv=8, flat=0.32)
                    self._add(f"tail{t}{k}", me, sm)

    def _add(self, pn, me, mat):
        me.materials.append(mat)
        ob = bpy.data.objects.new(f"{self.name}_{pn}", me)
        ob.rotation_mode = 'QUATERNION'
        self.coll.objects.link(ob)
        self.objs[pn] = ob
        return ob

    # -------------------------------------------------------------- keying
    def bake(self, res, frames, scarf_pts=None, scale=1.0, shift=0.0):
        """scale: size of the figure (a child is 0.6); shift: moving camera offset taken off every position"""
        n = len(frames)
        J = dict(res)
        J["Hn"] = res["H"] - res["hu"] * A.HEAD_R * 0.7
        tr = {}
        lb = res["lb"]
        for pn, a, b, r1, r2 in PARTS:
            pa, pb = J[a], J[b]
            tr[pn] = (pa, quat_track(pb - pa, lb))
        tr["head"] = (res["H"], quat_frame(res["hf"], res["hu"]))
        tr["handL"] = (res["handL"], quat_track(res["handL"] - res["elbowL"], lb))
        tr["handR"] = (res["handR"], quat_track(res["handR"] - res["elbowR"], lb))
        for sd in "LR":
            ff = res["ffwd" + sd]
            pit = np.radians(res["T"]["fpitch" + sd][:, 0])
            lft = np.cross(np.array([0, 0, 1.0]), ff)
            fw = A.rot_axis(ff, unit3(lft), -pit)
            up = np.cross(fw, lft)
            tr["foot" + sd] = (res["ankle" + sd], quat_frame(fw, up))
        if "heart" in self.objs:
            pos = res["P"] + res["sp"] * (A.LS * 0.76 - 0.06)      # on the torso axis; the mesh wraps the chest
            tr["heart"] = (pos, quat_frame(res["fb"], res["sp"], forward_axis="-Y"))
        if "bun" in self.objs:
            tr["bun"] = (res["H"] - res["hf"] * 0.17 + res["hu"] * 0.08, quat_frame(res["hf"], res["hu"]))
        if "cap" in self.objs:
            tr["cap"] = (res["H"] + res["hu"] * 0.06 + res["hf"] * 0.015, quat_frame(res["hf"], res["hu"]))
        if self.scarf:
            nb = res["C"] + res["sp"] * 0.06
            tr["wrap"] = (nb, quat_frame(res["fb"], res["sp"]))
            for t in range(2):
                pts = scarf_pts[t]
                for k in range(self.NT):
                    a, b = pts[:, k], pts[:, k + 1]
                    tr[f"tail{t}{k}"] = (a, quat_track(b - a, res["lb"]))
        for pn, (loc, q) in tr.items():
            self.objs[pn].scale = (scale,) * 3
            key_object(self.objs[pn], frames, loc * scale - shift, q)

    def key_material(self, frame, alive=None, glow=None, heart=None):
        nt = self.mat.node_tree
        if alive is not None:
            s = nt.nodes["alive"].inputs[0]
            s.default_value = alive
            s.keyframe_insert("default_value", frame=frame)
            if "alive_v" in nt.nodes:     # drives the cold-emission term
                v = nt.nodes["alive_v"].outputs[0]
                v.default_value = alive
                v.keyframe_insert("default_value", frame=frame)
        if glow is not None:
            s = nt.nodes["glow"].outputs[0]
            s.default_value = glow * GLOW_GAIN
            s.keyframe_insert("default_value", frame=frame)
        if heart is not None and "heart" in self.objs:
            s = self.hmat.node_tree.nodes["bsdf"].inputs["Emission Strength"]
            s.default_value = heart * HEART_GAIN
            s.keyframe_insert("default_value", frame=frame)

    def set_visible(self, parts, frames_vis):
        """frames_vis: list of (frame, bool)."""
        for pn in parts:
            ob = self.objs[pn]
            for f, v in frames_vis:
                ob.hide_render = not v
                ob.keyframe_insert("hide_render", frame=f)
                ob.hide_viewport = not v
                ob.keyframe_insert("hide_viewport", frame=f)
            fc = None


def unit3(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def quat_frame(fwd, up, forward_axis="X"):
    """Quaternions for frames whose local +X (or -Y) = fwd and +Z = up."""
    fwd = unit3(fwd)
    up = unit3(up - np.sum(up * fwd, -1, keepdims=True) * fwd)
    left = np.cross(up, fwd)
    if forward_axis == "X":
        M = np.stack([fwd, left, up], -1)          # columns x,y,z
    else:   # local -Y = fwd, +Z = up, +X = left  (right-handed: x = y cross z)
        M = np.stack([left, -fwd, up], -1)
    return mats_to_quats(M)


def quat_track(d, hint):
    """Local +Z along d, +Y as close as possible to hint."""
    z = unit3(d)
    y = hint - np.sum(hint * z, -1, keepdims=True) * z
    y = unit3(y)
    x = np.cross(y, z)
    M = np.stack([x, y, z], -1)
    return mats_to_quats(M)


def mats_to_quats(M):
    q = np.array([Matrix(m.tolist()).to_quaternion()[:] for m in M])
    # keep hemisphere continuity
    for i in range(1, len(q)):
        if np.dot(q[i], q[i - 1]) < 0:
            q[i] = -q[i]
    return q


def ensure_fcurve(act, datablock, path, index=0):
    """Use the newer layered-action API, with Blender 4.3 legacy support."""
    if hasattr(act, "fcurve_ensure_for_datablock"):
        return act.fcurve_ensure_for_datablock(datablock, path, index=index)
    curve = act.fcurves.find(path, index=index)
    return curve if curve is not None else act.fcurves.new(path, index=index)


def key_object(ob, frames, loc, quat):
    ob.animation_data_create()
    act = ob.animation_data.action
    if act is None:
        act = bpy.data.actions.new(ob.name + "_act")
        ob.animation_data.action = act
    frames = np.asarray(frames, float)
    for path, data, nc in (("location", loc, 3), ("rotation_quaternion", quat, 4)):
        for i in range(nc):
            fc = ensure_fcurve(act, ob, path, index=i)
            kp = fc.keyframe_points
            if len(kp):
                kp.clear()
            kp.add(len(frames))
            co = np.empty(2 * len(frames), np.float32)
            co[0::2] = frames
            co[1::2] = data[:, i]
            kp.foreach_set("co", co)
            kp.foreach_set("interpolation", np.full(len(frames), 1, np.int32))   # LINEAR
            fc.update()


# ------------------------------------------------------------------ scarf sim
def sim_scarf(res, ts, wind_fn, NT=7, seg=0.072, collide=None, anchor_side=(0.035, -0.035)):
    """Two verlet tails hanging from the front of the neck wrap.
    Returns list of (n, NT+1, 3) arrays."""
    n = len(ts)
    out = []
    for t, side in enumerate(anchor_side):
        anc = res["C"] + res["sp"] * 0.02 + res["fb"] * 0.13 + res["lb"] * side
        p = anc[0] + np.array([[0, 0, -seg * k] for k in range(NT + 1)])
        p += res["fb"][0] * 0.02
        prev = p.copy()
        traj = np.zeros((n, NT + 1, 3))
        sub = 6
        dt = (ts[1] - ts[0]) / sub if n > 1 else 1 / 30
        for i in range(n):
            for s in range(sub):
                a = anc[max(i - 1, 0)] + (anc[i] - anc[max(i - 1, 0)]) * (s + 1) / sub
                w = wind_fn(ts[i]) * (1.0 + 0.35 * math.sin(ts[i] * 7.3 + t * 2 + s * 0.3))
                acc = np.array([0, 0, -9.8]) + w
                vel = (p - prev) * 0.985
                prev = p.copy()
                p = p + vel + acc * dt * dt
                p[0] = a
                for _ in range(4):
                    for k in range(NT):
                        d = p[k + 1] - p[k]
                        L = np.linalg.norm(d) + 1e-9
                        corr = (L - seg) / L
                        if k == 0:
                            p[k + 1] -= d * corr
                        else:
                            p[k] += d * corr * 0.5
                            p[k + 1] -= d * corr * 0.5
                    # collide with torso capsule (front) so tails rest on the chest
                    P0, C0 = res["P"][i], res["C"][i]
                    ax = C0 - P0
                    for k in range(1, NT + 1):
                        u = np.clip(np.dot(p[k] - P0, ax) / np.dot(ax, ax), 0, 1)
                        c = P0 + ax * u
                        d = p[k] - c
                        L = np.linalg.norm(d)
                        rad = A.R_TORSO + 0.03
                        if L < rad:
                            p[k] = c + d / (L + 1e-9) * rad
                    if collide is not None:
                        p = collide(p)
            traj[i] = p
        out.append(traj)
    return out


class Scarf:
    """Free scarf: a knitted loop (shape key 'loose' opens it wide enough to
    pass over a head) plus two verlet tails anchored at the knot."""
    R0, R1, TUBE = 0.098, 0.25, 0.048

    def __init__(self, name="scarf", NT=7):
        self.name = name
        self.NT = NT
        self.coll = collection("Scarf_" + name)
        sm = scarf_material()
        mb = MB()
        n, m = 40, 12
        V, F = [], []
        for i in range(n):
            th = 2 * np.pi * i / n
            for j in range(m):
                ph = 2 * np.pi * j / m
                rr = self.R0 + self.TUBE * math.cos(ph) * (1.15 if math.cos(ph) > 0 else 1.0)
                V.append((rr * math.cos(th), rr * math.sin(th), self.TUBE * 0.85 * math.sin(ph)))
        for i in range(n):
            for j in range(m):
                a = i * m + j
                b = i * m + (j + 1) % m
                c = ((i + 1) % n) * m + (j + 1) % m
                d = ((i + 1) % n) * m + j
                F.append((a, d, c, b))
        nk = len(V)
        kb = MB()
        kb.sphere((self.R0 + 0.035, 0.0, -0.035), 0.055, "s", 16, 10, scale=(0.85, 1.15, 1.0))
        V += [tuple(v) for v in kb.V]
        F += [tuple(i + nk for i in f) for f in kb.F]
        me = bpy.data.meshes.new(name + "_loop")
        me.from_pydata(V, [], F)
        me.update()
        me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
        me.materials.append(sm)
        ob = bpy.data.objects.new(name + "_loop", me)
        ob.rotation_mode = 'QUATERNION'
        self.coll.objects.link(ob)
        ob.shape_key_add(name="Basis")
        sk = ob.shape_key_add(name="loose")
        Vn = np.array(V)
        r = np.hypot(Vn[:, 0], Vn[:, 1])
        ang = np.arctan2(Vn[:, 1], Vn[:, 0])
        dr = self.R1 - self.R0
        Vl = Vn.copy()
        Vl[:, 0] = (r + dr) * np.cos(ang)
        Vl[:, 1] = (r + dr) * np.sin(ang)
        sk.data.foreach_set("co", Vl.ravel())
        self.loop = ob
        self.tails = []
        for t in range(2):
            for k in range(NT):
                me = capsule_mesh(f"{name}_tail{t}{k}", 0.075, 0.045, 0.043, nu=16, nv=8, flat=0.32)
                me.materials.append(sm)
                o = bpy.data.objects.new(f"{name}_tail{t}{k}", me)
                o.rotation_mode = 'QUATERNION'
                self.coll.objects.link(o)
                self.tails.append(o)

    def objects(self):
        return [self.loop] + self.tails

    def bake(self, frames, pos, fwd, up, loose, tails):
        q = quat_frame(fwd, up)
        key_object(self.loop, frames, pos, q)
        kb = self.loop.data.shape_keys.key_blocks["loose"]
        self.loop.data.shape_keys.animation_data_create()
        act = bpy.data.actions.new(self.name + "_sk")
        self.loop.data.shape_keys.animation_data.action = act
        fc = ensure_fcurve(act, self.loop.data.shape_keys, 'key_blocks["loose"].value', index=0)
        co = np.empty(2 * len(frames), np.float32)
        co[0::2] = frames
        co[1::2] = loose
        fc.keyframe_points.add(len(frames))
        fc.keyframe_points.foreach_set("co", co)
        fc.update()
        side = np.cross(up, fwd)
        for t in range(2):
            pts = tails[t]
            for k in range(self.NT):
                a, b = pts[:, k], pts[:, k + 1]
                key_object(self.tails[t * self.NT + k], frames, a, quat_track(b - a, side))


def sim_tails(anchor_fn, frame_fn, ts, wind_fn, colliders, NT=7, seg=0.072):
    """anchor_fn(i) -> list of 2 anchor points at frame i; colliders(i) -> list
    of capsules (a, b, r).  Returns 2 arrays (n, NT+1, 3)."""
    n = len(ts)
    out = []
    anc0 = anchor_fn(0)
    P = [np.array([anc0[t] + np.array([0, 0, -seg * k]) for k in range(NT + 1)]) for t in range(2)]
    prev = [p.copy() for p in P]
    traj = [np.zeros((n, NT + 1, 3)) for _ in range(2)]
    sub = 6
    dt = (ts[1] - ts[0]) / sub
    # pre-roll so tails settle
    for i in [0] * 40 + list(range(n)):
        anc = anchor_fn(i)
        ancp = anchor_fn(max(i - 1, 0))
        caps = colliders(i)
        for t in range(2):
            p, pv = P[t], prev[t]
            for s in range(sub):
                a = ancp[t] + (anc[t] - ancp[t]) * (s + 1) / sub
                w = wind_fn(ts[i]) * (1.0 + 0.4 * math.sin(ts[i] * 6.1 + t * 2.3 + s * 0.4))
                acc = np.array([0, 0, -9.8]) + w
                vel = (p - pv) * 0.982
                pv = p.copy()
                p = p + vel + acc * dt * dt
                p[0] = a
                for _ in range(3):
                    for k in range(NT):
                        d = p[k + 1] - p[k]
                        L = np.linalg.norm(d) + 1e-9
                        c = (L - seg) / L
                        if k == 0:
                            p[k + 1] -= d * c
                        else:
                            p[k] += d * c * 0.5
                            p[k + 1] -= d * c * 0.5
                    for (ca, cb, cr) in caps:
                        ax = cb - ca
                        den = np.dot(ax, ax) + 1e-9
                        for k in range(1, NT + 1):
                            u = np.clip(np.dot(p[k] - ca, ax) / den, 0, 1)
                            c0 = ca + ax * u
                            d = p[k] - c0
                            L = np.linalg.norm(d)
                            if L < cr:
                                p[k] = c0 + d / (L + 1e-9) * cr
            P[t], prev[t] = p, pv
            traj[t][i] = p
    return traj


# ------------------------------------------------------------------ cloth scarf (continuous knitted band)
def knit_material(name="scarf_knit"):
    """Crimson wool with a rib-knit (V-stitch) relief that is UV-anchored, so
    the stitches stay on the cloth while it moves."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (0.30, 0.004, 0.010, 1)
    b.inputs["Roughness"].default_value = 0.85
    b.inputs["Sheen Weight"].default_value = 0.45
    b.inputs["Sheen Roughness"].default_value = 0.4
    b.inputs["Sheen Tint"].default_value = (1.0, 0.18, 0.16, 1)
    uv = nt.nodes.new("ShaderNodeUVMap")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    nt.links.new(uv.outputs[0], sep.inputs[0])
    # u: metres along the scarf, v: 0..1 around the band
    rows = math_node(nt, 'MULTIPLY', sep.outputs[0], 190.0)        # stitch rows / metre
    col = math_node(nt, 'MULTIPLY', sep.outputs[1], 64.0)          # stitch columns around
    fc = math_node(nt, 'FRACT', col)
    vv = math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', fc, 0.5))
    chev = math_node(nt, 'FRACT', math_node(nt, 'ADD', rows, math_node(nt, 'MULTIPLY', vv, 1.1)))
    tri = math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', chev, 0.5))
    rib = math_node(nt, 'ABSOLUTE', math_node(nt, 'SUBTRACT', fc, 0.5))     # rib valleys between columns
    h = math_node(nt, 'SUBTRACT', tri, math_node(nt, 'MULTIPLY', math_node(nt, 'POWER', rib, 3.0), 2.0))
    tc = nt.nodes.new("ShaderNodeTexCoord")
    fuzz = noise(nt, tc.outputs["UV"], 900.0, 2, 0.6)
    hh = math_node(nt, 'ADD', h, math_node(nt, 'MULTIPLY', fuzz.outputs["Fac"], 0.25))
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.55
    bump.inputs["Distance"].default_value = 0.0015
    nt.links.new(hh, bump.inputs["Height"])
    nt.links.new(bump.outputs[0], b.inputs["Normal"])
    # stitch shadows deepen the colour in the valleys
    dk = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', tri, 0.5), 0.75)
    mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'
    mx.inputs[0].default_value = 1.0
    mx.inputs[6].default_value = (0.30, 0.004, 0.010, 1)
    nt.links.new(dk, mx.inputs[7])
    nt.links.new(mx.outputs[2], b.inputs["Base Color"])
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


class ClothScarf:
    """One continuous scarf mesh whose vertices are baked per frame as
    absolute shape keys (exact, frame-deterministic, motion-blur friendly)."""

    def __init__(self, name="scarf"):
        self.name = name
        self.coll = collection("Scarf_" + name)
        self.ob = None

    def objects(self):
        return [self.ob]

    def bake(self, frames, V, length):
        """V: (F, M, R, 3) skin vertices per frame (ring-major)."""
        F, M, R, _ = V.shape
        caps = np.stack([V[:, 0].mean(1), V[:, -1].mean(1)], 1)          # end-cap centres
        Vall = np.concatenate([V.reshape(F, M * R, 3), caps], 1).astype(np.float32)
        faces = []
        for i in range(M - 1):
            for j in range(R):
                a = i * R + j; b = i * R + (j + 1) % R
                faces.append((a, b, b + R, a + R))
        c0, c1 = M * R, M * R + 1
        for j in range(R):
            faces.append((c0, (j + 1) % R, j))
            faces.append((c1, (M - 1) * R + j, (M - 1) * R + (j + 1) % R))
        me = bpy.data.meshes.new(self.name + "_cloth")
        me.from_pydata(Vall[0].tolist(), [], faces)
        me.update()
        me.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
        # UV: u = metres along, v = around
        uvl = me.uv_layers.new(name="UVMap")
        loops = np.zeros(len(me.loops) * 2, np.float32)
        lv = np.zeros(len(me.loops), np.int32)
        me.loops.foreach_get("vertex_index", lv)
        uu = np.zeros(M * R + 2); vv = np.zeros(M * R + 2)
        uu[:M * R] = np.repeat(np.linspace(0, length, M), R)
        vv[:M * R] = np.tile(np.arange(R) / R, M)
        uu[c0], uu[c1] = 0.0, length
        loops[0::2] = uu[lv]; loops[1::2] = vv[lv]
        uvl.data.foreach_set("uv", loops)
        me.materials.append(knit_material())
        ob = bpy.data.objects.new(self.name + "_cloth", me)
        self.coll.objects.link(ob)
        self.ob = ob
        ob.shape_key_add(name="f0001", from_mix=False)
        key = me.shape_keys
        key.use_relative = False
        for k in range(1, F):
            kb = ob.shape_key_add(name=f"f{k + 1:04d}", from_mix=False)
            kb.data.foreach_set("co", Vall[k].ravel())
        for kb in key.key_blocks:
            kb.interpolation = 'KEY_LINEAR'
        key.eval_time = key.key_blocks[0].frame
        key.keyframe_insert("eval_time", frame=int(frames[0]))
        key.eval_time = key.key_blocks[-1].frame
        key.keyframe_insert("eval_time", frame=int(frames[-1]))
        act = key.animation_data.action
        try:
            fcs = act.fcurves
        except AttributeError:
            fcs = [act.fcurve_ensure_for_datablock(key, "eval_time")]
        for fc in fcs:
            for kp in fc.keyframe_points:
                kp.interpolation = 'LINEAR'
        sd = ob.modifiers.new("smooth", "SUBSURF")
        sd.levels = 1
        sd.render_levels = 1
        return ob
