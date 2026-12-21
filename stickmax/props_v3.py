"""V3 props: a good-looking open umbrella (8 ribs, fabric sagging between
ribs, hemmed rim, rib tips, stretchers, runner, top ferrule, J-hook handle).

Local frame: origin = grip point (centre of the holding hand sphere),
+Z = shaft towards the canopy, +X = direction the J-hook curls towards.
"""
import math
import numpy as np
import bpy
from bl import MB, principled, node_mat, collection
import char3d as C
import anim as A

R = 0.53          # canopy radius
H = 0.24          # dome height (apex -> rim at the ribs)
APEX = 0.82       # shaft length grip -> canopy apex
SAG = 0.035       # fabric sag between ribs at the rim
NRIB = 8
SUB = 8           # fabric subdivisions per panel
NRING = 10


def canopy_z(r, th):
    """canopy surface height (local) at radius r (m) and angle th."""
    u = np.clip(r / R, 0, 1)
    s = 0.5 * (1 - np.cos(NRIB * th))          # 0 on a rib, 1 mid-panel
    return APEX - H * u ** 1.5 - SAG * u ** 2 * s


def canopy_r(r, th):
    """fabric pulls in slightly between ribs at the rim (scalloped edge)."""
    u = np.clip(r / R, 0, 1)
    s = 0.5 * (1 - np.cos(NRIB * th))
    return r * (1 - 0.035 * s * u ** 2)


def canopy_points(nu=NRIB * SUB, nring=NRING):
    """fabric vertices (local), rings from the apex outwards."""
    th = np.linspace(0, 2 * np.pi, nu, endpoint=False)
    pts = [np.array([[0, 0, APEX]])]
    for j in range(1, nring + 1):
        r = R * j / nring
        rr = canopy_r(r, th)
        pts.append(np.stack([rr * np.cos(th), rr * np.sin(th), canopy_z(r, th)], -1))
    return np.concatenate(pts, 0)


def fabric_material(name="umb_fabric"):
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (0.36, 0.012, 0.022, 1)    # deep crimson nylon
    b.inputs["Roughness"].default_value = 0.42
    b.inputs["Sheen Weight"].default_value = 0.25
    b.inputs["Sheen Tint"].default_value = (1.0, 0.2, 0.2, 1)
    b.inputs["Coat Weight"].default_value = 0.55                     # rain-wet sheen
    b.inputs["Coat Roughness"].default_value = 0.07
    # light glows through the fabric when lit from behind
    b.inputs["Subsurface Weight"].default_value = 0.0
    b.inputs["Transmission Weight"].default_value = 0.0
    tr = nt.nodes.new("ShaderNodeBsdfTranslucent")
    tr.inputs["Color"].default_value = (0.9, 0.06, 0.06, 1)
    mx = nt.nodes.new("ShaderNodeMixShader")
    mx.inputs[0].default_value = 0.22
    nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tr.outputs[0], mx.inputs[2])
    nt.links.new(mx.outputs[0], out.inputs[0])
    m.use_backface_culling = False
    return m


def make_materials():
    fabric_material()
    if "umb_metal" not in bpy.data.materials:
        principled("umb_metal", (0.55, 0.55, 0.58), rough=0.25, metal=1.0)
    if "umb_wood" not in bpy.data.materials:
        principled("umb_wood", (0.16, 0.06, 0.025), rough=0.35, coat=0.6, coat_r=0.06)
    if "umb_tip" not in bpy.data.materials:
        principled("umb_tip", (0.02, 0.02, 0.022), rough=0.3, coat=0.4)


def build_umbrella(name, coll=None):
    make_materials()
    mb = MB()
    nu = NRIB * SUB
    th = np.linspace(0, 2 * np.pi, nu, endpoint=False)
    # --- fabric: fan around the apex + quad rings
    V = [(0.0, 0.0, APEX)]
    for j in range(1, NRING + 1):
        r = R * j / NRING
        rr = canopy_r(r, th)
        z = canopy_z(r, th)
        for k in range(nu):
            V.append((rr[k] * math.cos(th[k]), rr[k] * math.sin(th[k]), z[k]))
    F = []
    for k in range(nu):
        F.append((0, 1 + k, 1 + (k + 1) % nu))
    for j in range(NRING - 1):
        a0 = 1 + j * nu
        b0 = 1 + (j + 1) * nu
        for k in range(nu):
            F.append((a0 + k, b0 + k, b0 + (k + 1) % nu, a0 + (k + 1) % nu))
    mb.add(V, F, "umb_fabric", smooth=True)
    # hem along the rim
    rim = np.array(V[1 + (NRING - 1) * nu:])
    for k in range(nu):
        a, b = rim[k], rim[(k + 1) % nu]
        mb.cyl(a + [0, 0, -0.002], b + [0, 0, -0.002], 0.0045, "umb_fabric", 6, caps=False)
    # --- ribs (just under the fabric), tips, stretchers
    z_run = APEX - 0.33
    for i in range(NRIB):
        t = 2 * np.pi * i / NRIB
        rs = np.linspace(0.02, R * 0.995, 9)
        pts = [np.array([r * math.cos(t), r * math.sin(t), canopy_z(r, t) - 0.009]) for r in rs]
        for a, b in zip(pts[:-1], pts[1:]):
            mb.cyl(a, b, 0.004, "umb_metal", 6, caps=False)
        tip = np.array([R * 1.005 * math.cos(t), R * 1.005 * math.sin(t), canopy_z(R, t) - 0.012])
        mb.sphere(tip, 0.0085, "umb_tip", 8, 6, scale=(1, 1, 1.4))
        rm = R * 0.42
        mid = np.array([rm * math.cos(t), rm * math.sin(t), canopy_z(rm, t) - 0.012])
        mb.cyl((0.0, 0.0, z_run + 0.01), mid, 0.0028, "umb_metal", 5)
    # runner + top notch
    mb.cyl((0, 0, z_run - 0.02), (0, 0, z_run + 0.03), 0.014, "umb_tip", 12)
    mb.cyl((0, 0, APEX - 0.035), (0, 0, APEX - 0.005), 0.016, "umb_tip", 12)
    # --- shaft + top ferrule
    mb.cyl((0, 0, -0.10), (0, 0, APEX), 0.0085, "umb_metal", 10)
    mb.cyl((0, 0, APEX), (0, 0, APEX + 0.07), 0.007, "umb_tip", 8, r2=0.0035)
    mb.sphere((0, 0, APEX + 0.07), 0.0045, "umb_tip", 8, 5)
    # --- J-hook handle (wood): straight grip then the hook curling to +x
    mb.cyl((0, 0, 0.07), (0, 0, -0.13), 0.0145, "umb_wood", 14)
    cx, cz, rh = 0.048, -0.13, 0.048
    angs = np.linspace(math.pi, 2 * math.pi + 0.55, 14)
    hp = [np.array([cx + rh * math.cos(a), 0, cz + rh * math.sin(a)]) for a in angs]
    for a, b in zip(hp[:-1], hp[1:]):
        mb.cyl(a, b, 0.0135, "umb_wood", 12, caps=False)
        mb.sphere(b, 0.0135, "umb_wood", 12, 7)
    mb.sphere((0, 0, 0.07), 0.016, "umb_tip", 10, 6)      # brass-dark collar
    ob = mb.build(name, coll)
    ob.rotation_mode = 'QUATERNION'
    return ob


class UmbrellaRig:
    """Keys an umbrella to a character's hand.  Shaft direction is keyed as
    tilts (deg) in the holder's heading frame (fwd, left) plus an optional
    world tilt, so the umbrella stays upright while the arm moves."""

    def __init__(self, ch, side="R"):
        self.ch = ch
        self.side = side
        self.tilt = A.Track([8.0, 0.0])       # (forward deg, left deg) in heading frame
        self.wtilt = A.Track([0.0, 0.0])      # world (x deg, y deg)
        self.roll = A.Track(0.0)              # spin about the shaft (deg)

    def frames(self, res, ts):
        n = len(ts)
        f, l = res["f"], res["l"]
        tf, tl = np.radians(self.tilt.sample(ts)).T
        wx, wy = np.radians(self.wtilt.sample(ts)).T
        Z = np.tile([0, 0, 1.0], (n, 1))
        d = Z + f * np.tan(tf)[:, None] + l * np.tan(tl)[:, None]
        d = d + np.stack([np.tan(wx), np.tan(wy), np.zeros(n)], -1)
        d = d / np.linalg.norm(d, axis=1, keepdims=True)
        # local +x: the holder's forward, made perpendicular to the shaft, then rolled
        x = f - np.sum(f * d, -1, keepdims=True) * d
        x = x / np.linalg.norm(x, axis=1, keepdims=True)
        rr = np.radians(self.roll.sample(ts)[:, 0])
        x = A.rot_axis(x, d, rr)
        loc = res["hand" + self.side]
        return loc, x, d

    def bake(self, ob, res, ts, frames):
        loc, x, d = self.frames(res, ts)
        q = C.quat_frame(x, d)
        C.key_object(ob, frames, loc, q)
        return loc, x, d


def world_points(local, loc, x, d):
    """local (N,3) -> world per frame (F,N,3)."""
    y = np.cross(d, x)
    return (loc[:, None, :] + local[None, :, 0:1] * x[:, None, :] + local[None, :, 1:2] * y[:, None, :]
            + local[None, :, 2:3] * d[:, None, :])
