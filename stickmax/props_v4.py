"""V4 props: an open red umbrella (8 ribs, drooping scalloped panels, ribs,
stretchers, shaft, ferrule, J-hook handle).

Local frame of every umbrella object: origin = GRIP0 (middle of the straight
handle grip), +Z = shaft (up), +X = the side the hook curls toward.
A hand holding at offset o along the shaft sits at origin + Z*o.
"""
import math
import numpy as np
import bpy
from bl import MB, principled, node_mat, collection

R_CAN = 0.56          # canopy radius at the rib tips (horizontal)
Z_TOP = 1.10          # canopy apex above the grip
DROOP = 0.24          # apex -> rib tip drop
EXP = 1.6             # rib curvature
NRIB = 8
GRIP_HI = 0.15        # second grip point (on the shaft, just above the handle)


def rib_z(s):
    """height of the rib / canopy at radial fraction s (0 apex .. 1 tip)"""
    return Z_TOP - DROOP * np.power(np.clip(s, 0, 1), EXP)


def canopy_points(n_s=10, n_t=48):
    """canopy surface samples (local), incl. the rim, for QA"""
    out = []
    for s in np.linspace(0.05, 1.0, n_s):
        for k in range(n_t):
            out.append(_surf(s, 2 * math.pi * k / n_t))
    return np.array(out)


def _surf(s, th):
    """point on the taut canopy: straight chords between neighbouring ribs,
    with a slight sag in the panel middle."""
    dth = 2 * math.pi / NRIB
    k = math.floor(th / dth)
    u = th / dth - k
    a0, a1 = k * dth, (k + 1) * dth
    r = R_CAN * s
    z = rib_z(s)
    p0 = np.array([r * math.cos(a0), r * math.sin(a0), z])
    p1 = np.array([r * math.cos(a1), r * math.sin(a1), z])
    p = p0 * (1 - u) + p1 * u
    sag = 0.012 * s * math.sin(math.pi * u)
    p[2] -= sag
    return p


def materials():
    if "umb_fabric" not in bpy.data.materials:
        m, nt, out = node_mat("umb_fabric")
        b = nt.nodes.new("ShaderNodeBsdfPrincipled")
        b.inputs["Base Color"].default_value = (0.80, 0.012, 0.022, 1)   # signal red: the one object to follow
        b.inputs["Roughness"].default_value = 0.42
        b.inputs["Sheen Weight"].default_value = 0.35
        b.inputs["Sheen Tint"].default_value = (1.0, 0.25, 0.25, 1)
        b.inputs["Coat Weight"].default_value = 0.65                   # rain-wet sheen
        b.inputs["Coat Roughness"].default_value = 0.07
        b.inputs["Emission Color"].default_value = (1.0, 0.012, 0.03, 1)     # stays red at night
        b.inputs["Emission Strength"].default_value = 0.16
        b.inputs["Transmission Weight"].default_value = 0.12           # lamp light glows through
        # fine fabric weave bump
        tc = nt.nodes.new("ShaderNodeTexCoord")
        wv = nt.nodes.new("ShaderNodeTexWave")
        wv.inputs["Scale"].default_value = 160
        wv.inputs["Distortion"].default_value = 0.4
        nt.links.new(tc.outputs["Object"], wv.inputs["Vector"])
        bump = nt.nodes.new("ShaderNodeBump"); bump.inputs["Strength"].default_value = 0.08
        nt.links.new(wv.outputs["Fac"], bump.inputs["Height"])
        nt.links.new(bump.outputs[0], b.inputs["Normal"])
        nt.links.new(b.outputs[0], out.inputs[0])
    if "umb_metal" not in bpy.data.materials:
        principled("umb_metal", (0.62, 0.62, 0.64), rough=0.28, metal=1.0)
    if "umb_dark" not in bpy.data.materials:
        principled("umb_dark", (0.02, 0.018, 0.02), rough=0.35, metal=0.6, coat=0.4)
    if "umb_handle" not in bpy.data.materials:
        principled("umb_handle", (0.09, 0.035, 0.018), rough=0.3, coat=0.8, coat_r=0.05)


def _canopy_mesh(name):
    n_s, n_t = 14, 8 * 8
    V = [(0, 0, Z_TOP)]
    for j in range(1, n_s + 1):
        s = j / n_s
        for k in range(n_t):
            V.append(tuple(_surf(s, 2 * math.pi * k / n_t)))
    F = []
    for k in range(n_t):
        F.append((0, 1 + k, 1 + (k + 1) % n_t))
    for j in range(n_s - 1):
        a, b = 1 + j * n_t, 1 + (j + 1) * n_t
        for k in range(n_t):
            F.append((a + k, b + k, b + (k + 1) % n_t, a + (k + 1) % n_t))
    me = bpy.data.meshes.new(name)
    me.from_pydata(V, [], F)
    me.update()
    me.polygons.foreach_set("use_smooth", np.ones(len(F), bool))
    return me


def build(prefix="umb", coll=None):
    """returns {part: object}; all parts share the same keyed transform"""
    materials()
    coll = coll or collection("Props")
    objs = {}
    # canopy (one smooth surface, solidified so it has a real hem thickness)
    me = _canopy_mesh(prefix + "_canopy_me")
    me.materials.append(bpy.data.materials["umb_fabric"])
    ob = bpy.data.objects.new(prefix + "_canopy", me)
    sol = ob.modifiers.new("solid", "SOLIDIFY"); sol.thickness = 0.004; sol.offset = -1.0
    coll.objects.link(ob); objs["canopy"] = ob
    # frame: ribs, tips, stretchers, runner, shaft, ferrule, rim piping
    mb = MB()
    for k in range(NRIB):
        th = 2 * math.pi * k / NRIB
        c, s_ = math.cos(th), math.sin(th)
        prev = None
        for s in np.linspace(0.06, 0.985, 9):
            p = np.array([R_CAN * s * c, R_CAN * s * s_, rib_z(s) - 0.007])
            if prev is not None:
                mb.cyl(prev, p, 0.0032, "umb_dark", 6, caps=False)
            prev = p
        tip = np.array([R_CAN * c, R_CAN * s_, rib_z(1.0)])
        mb.sphere(tip, 0.0075, "umb_metal", 8, 5)
        # stretcher: runner on the shaft -> rib at s = 0.45
        q = np.array([R_CAN * 0.45 * c, R_CAN * 0.45 * s_, rib_z(0.45) - 0.008])
        mb.cyl((0, 0, Z_TOP - 0.30), q, 0.0024, "umb_dark", 5, caps=False)
    mb.cyl((0, 0, Z_TOP - 0.33), (0, 0, Z_TOP - 0.26), 0.012, "umb_dark", 12)                  # runner
    mb.cyl((0, 0, 0.065), (0, 0, Z_TOP - 0.01), 0.0072, "umb_dark", 10)       # shaft
    mb.cyl((0, 0, Z_TOP - 0.03), (0, 0, Z_TOP + 0.075), 0.007, "umb_metal", 10, r2=0.0022)  # ferrule
    mb.cyl((0, 0, Z_TOP - 0.035), (0, 0, Z_TOP - 0.002), 0.016, "umb_dark", 12)  # top notch cap
    frame = mb.build(prefix + "_frame", coll)
    objs["frame"] = frame
    # handle: straight grip + J hook curling toward +X
    hb = MB()
    hb.cyl((0, 0, -0.075), (0, 0, 0.075), 0.0155, "umb_handle", 14)
    hb.cyl((0, 0, 0.075), (0, 0, 0.09), 0.011, "umb_metal", 12)
    rc = 0.042
    cx = rc
    prev = np.array([0, 0, -0.075])
    for a in np.linspace(0, math.radians(195), 14)[1:]:
        p = np.array([cx - rc * math.cos(a), 0.0, -0.075 - rc * math.sin(a)])
        hb.cyl(prev, p, 0.0155, "umb_handle", 12)
        hb.sphere(p, 0.0155, "umb_handle", 12, 6)
        prev = p
    objs["handle"] = hb.build(prefix + "_handle", coll)
    for o in objs.values():
        o.rotation_mode = 'QUATERNION'
    return objs
