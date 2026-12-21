"""V5 props: walking cane, folded red scarf, worn scarf (wrap + simulated
tails), and a scaled character (a child) built on the full-size rig.

Object names start with 'he_' / 'scarf_' so render_ep / qa_scene treat them
as character geometry (rendered per frame, never baked into the plate)."""
import math
import numpy as np
import bpy
from mathutils import Matrix, Quaternion
from bl import *
import anim as A
import char3d as C

DT = 1.0 / A.FPS


# ------------------------------------------------------------------ materials
def cane_materials():
    wood = bpy.data.materials.get("cane_wood") or principled(
        "cane_wood", (0.075, 0.028, 0.012), rough=0.28, coat=0.8, coat_r=0.06, sheen=0.0)
    brass = bpy.data.materials.get("cane_brass") or principled(
        "cane_brass", (0.85, 0.58, 0.25), rough=0.22, metal=1.0)
    rub = bpy.data.materials.get("cane_rubber") or principled(
        "cane_rubber", (0.012, 0.010, 0.010), rough=0.65)
    return wood, brass, rub


# ------------------------------------------------------------------ cane
LC = 0.84          # tip contact -> hand centre
CANE_R = 0.0115


def make_cane(coll):
    """Two objects keyed with the same transform: shaft (tip at local origin,
    shaft along +z, symmetric bound box -> clean QA samples) and the crook
    (curves over the top of the hand towards local +x)."""
    cane_materials()
    mb = MB()
    mb.cyl((0, 0, 0.0), (0, 0, 0.04), 0.0145, "cane_rubber", 16)
    mb.cyl((0, 0, 0.04), (0, 0, 0.05), 0.0135, "cane_brass", 16)
    mb.cyl((0, 0, 0.05), (0, 0, LC + 0.075), CANE_R, "cane_wood", 16, r2=CANE_R * 1.08)
    mb.cyl((0, 0, LC - 0.085), (0, 0, LC - 0.07), CANE_R * 1.35, "cane_brass", 16)
    shaft = mb.build("he_cane", coll)
    # crook: half torus from the shaft top over to the front, ending downwards
    mb = MB()
    Rm, n = 0.046, 14
    cz = LC + 0.075
    pts = []
    for k in range(n + 1):
        a = math.pi * k / n
        pts.append((Rm - Rm * math.cos(a), 0.0, cz + Rm * math.sin(a) * 0.95))
    pts.append((2 * Rm + 0.002, 0.0, cz - 0.03))
    for a, b in zip(pts[:-1], pts[1:]):
        mb.cyl(a, b, CANE_R * 1.08, "cane_wood", 14)
        mb.sphere(b, CANE_R * 1.08, "cane_wood", 12, 8)
    mb.sphere(pts[0], CANE_R * 1.08, "cane_wood", 12, 8)
    crook = mb.build("he_canetop", coll)
    for o in (shaft, crook):
        o.rotation_mode = 'QUATERNION'
        for p in o.data.polygons:
            p.use_smooth = True
    return shaft, crook


# ------------------------------------------------------------------ folded scarf
FOLD_L, FOLD_W, FOLD_T = 0.34, 0.16, 0.042


def make_folded_scarf(coll):
    sm = C.scarf_material()
    mb = MB()
    L, W, T = FOLD_L, FOLD_W, FOLD_T
    lay = T / 2 - 0.001
    for z in (-T / 4, T / 4):
        mb.box((-0.01, 0, z), (L - 0.04, W, lay), "s")
    # rounded fold at the -x end
    mb.cyl((-L / 2 + 0.01, -W / 2, 0), (-L / 2 + 0.01, W / 2, 0), T / 2, "s", 16)
    # fringe at the open +x end (two layers of tassels)
    for z in (-T / 4, T / 4):
        for k in range(7):
            y = -W / 2 + 0.012 + k * (W - 0.024) / 6
            mb.cyl((L / 2 - 0.035, y, z), (L / 2 - 0.004, y, z * 0.9), 0.0045, "s", 6)
    mb.mats = [sm]
    ob = mb.build("scarf_fold", coll, bevel=0.006, bevel_seg=2)
    ob.rotation_mode = 'QUATERNION'
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


# ------------------------------------------------------------------ helpers
def frames_to_quats(X, Z):
    """rotation quats for frames whose local +x = X and local +z ~ Z."""
    X = C.unit3(X)
    Z = Z - np.sum(Z * X, -1, keepdims=True) * X
    Z = C.unit3(Z)
    Y = np.cross(Z, X)
    M = np.stack([X, Y, Z], -1)
    return C.mats_to_quats(M)


def quat_slerp(q0, q1, w):
    out = []
    for a, b, u in zip(q0, q1, w):
        qa, qb = Quaternion(a), Quaternion(b)
        out.append(qa.slerp(qb, float(u))[:])
    out = np.array(out)
    for i in range(1, len(out)):
        if np.dot(out[i], out[i - 1]) < 0:
            out[i] = -out[i]
    return out


def quat_rotate(q, v):
    """rotate vectors v (N,3) by quats q (N,4) (w,x,y,z)."""
    w, x, y, z = q[:, 0:1], q[:, 1:2], q[:, 2:3], q[:, 3:4]
    u = np.concatenate([x, y, z], 1)
    t = 2 * np.cross(u, v)
    return v + w * t + np.cross(u, t)


def key_visibility(objs, frames_vis):
    for ob in objs:
        for f, v in frames_vis:
            ob.hide_render = not v
            ob.keyframe_insert("hide_render", frame=f)
            ob.hide_viewport = not v
            ob.keyframe_insert("hide_viewport", frame=f)


# ------------------------------------------------------------------ scaled character
POS_KEYS = ["P", "C", "S", "H"] + [k + s for k in ("hip", "knee", "ankle", "sho", "elbow", "hand", "handtgt")
                                    for s in "LR"]


class Scaled:
    """Author a full-size Character in a 'virtual' space; the world is the
    virtual space scaled by s about O = (ox, oy, ground).  Planted virtual
    feet stay planted, ground stays ground."""

    def __init__(self, s, ox, oy, g):
        self.s = s
        self.O = np.array([ox, oy, g], float)

    def v2(self, p):          # world (x,y) -> virtual
        p = np.asarray(p, float)
        return self.O[:2] + (p - self.O[:2]) / self.s

    def v3(self, p):
        p = np.asarray(p, float)
        return self.O + (p - self.O) / self.s

    def world_res(self, res):
        out = dict(res)
        for k in POS_KEYS:
            out[k] = self.O + (res[k] - self.O) * self.s
        return out

    def local_res(self, res):
        out = dict(res)
        for k in POS_KEYS:
            out[k] = res[k] - self.O
        return out

    def parent(self, body, name):
        e = bpy.data.objects.new(name, None)
        e.location = tuple(self.O)
        e.scale = (self.s,) * 3
        body.coll.objects.link(e)
        for ob in body.objs.values():
            ob.parent = e
            ob.matrix_parent_inverse = Matrix.Identity(4)
        return e


# ------------------------------------------------------------------ worn scarf (child)
def make_wrap(coll, R=0.068, r=0.030, knot=True):
    sm = C.scarf_material()
    mb = MB()
    n = 32
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        p0 = (R * math.cos(a0), R * math.sin(a0) * 0.92, 0.004 * math.cos(2 * a0))
        p1 = (R * math.cos(a1), R * math.sin(a1) * 0.92, 0.004 * math.cos(2 * a1))
        mb.cyl(p0, p1, r, "s", 14, caps=False)
        mb.sphere(p1, r, "s", 14, 8)
    if knot:
        mb.sphere((R + 0.006, -0.028, -0.022), 0.034, "s", 18, 10, scale=(0.75, 1.0, 1.15))
    mb.mats = [sm]
    ob = mb.build("scarf_wrap", coll)
    ob.rotation_mode = 'QUATERNION'
    for p in ob.data.polygons:
        p.use_smooth = True
    return ob


def ribbon_verts(chain, side, width, thick):
    """chain (n,3), side (n,3) unit -> 4 verts per node (rect cross-section)."""
    t = np.gradient(chain, axis=0)
    t = C.unit3(t)
    w = side - np.sum(side * t, -1, keepdims=True) * t
    w = C.unit3(w)
    nrm = np.cross(t, w)
    hw, ht = width / 2, thick / 2
    V = np.stack([chain + w * hw + nrm * ht, chain - w * hw + nrm * ht,
                  chain - w * hw - nrm * ht, chain + w * hw - nrm * ht], 1)
    return V.reshape(-1, 3)


def ribbon_faces(n, off=0):
    F = []
    for i in range(n - 1):
        a, b = off + 4 * i, off + 4 * (i + 1)
        for k in range(4):
            F.append((a + k, a + (k + 1) % 4, b + (k + 1) % 4, b + k))
    F.append(tuple(off + k for k in (3, 2, 1, 0)))
    e = off + 4 * (n - 1)
    F.append((e, e + 1, e + 2, e + 3))
    return F


def sim_chains(anchor_fn, ts, n, seg, colliders_fn, boxes, wind_fn, pre=30, sub=8, iters=6,
               damp=0.985, bend=0.25):
    """Verlet chains pinned at node 0 and 1 (anchor_fn(i) -> list of (p0, p1)).
    colliders_fn(i) -> [(a, b, r)] capsules; boxes [(lo, hi)] AABBs."""
    NF = len(ts)
    anc = [anchor_fn(i) for i in range(NF)]
    nc = len(anc[0])
    X = []
    for (p0, p1) in anc[0]:
        d = C.unit3(p1 - p0)
        X.append(np.array([p0 + d * seg * k for k in range(n)]))
    X = np.array(X)
    Xp = X.copy()
    out = np.zeros((NF, nc, n, 3))
    g = np.array([0, 0, -9.81])
    dt = DT / sub

    def collide(X, caps):
        for a, b, r in caps:
            ab = b - a
            L2 = max(np.dot(ab, ab), 1e-9)
            u = np.clip(((X - a) @ ab) / L2, 0, 1)
            c = a + u[..., None] * ab
            d = X - c
            dl = np.linalg.norm(d, axis=-1)
            m = dl < r
            if m.any():
                X[m] = c[m] + d[m] / np.maximum(dl[m], 1e-9)[:, None] * r
        for lo, hi in boxes:
            m = np.all((X > lo) & (X < hi), axis=-1)
            if m.any():
                P = X[m]
                dlo, dhi = P - lo, hi - P
                k = np.argmin(np.concatenate([dlo, dhi], 1), 1)
                for j in range(len(P)):
                    kk = k[j]
                    if kk < 3:
                        P[j, kk] = lo[kk]
                    else:
                        P[j, kk - 3] = hi[kk - 3]
                X[m] = P
        return X

    steps = [(0, True)] * pre + [(i, False) for i in range(NF)]
    for i, warm in steps:
        a = anc[i]
        caps = colliders_fn(i)
        wv = wind_fn(ts[i])
        for s in range(sub):
            V = (X - Xp) * damp
            Xp = X.copy()
            X = X + V + (g + wv) * dt * dt
            for c in range(nc):
                X[c, 0], X[c, 1] = a[c]
            for it in range(iters):
                for c in range(nc):
                    d = X[c, 1:] - X[c, :-1]
                    L = np.linalg.norm(d, axis=-1, keepdims=True)
                    corr = (L - seg) / np.maximum(L, 1e-9) * d * 0.5
                    X[c, 1:] -= corr
                    X[c, :-1] += corr
                    # bending: pull each node toward the midpoint of its neighbours
                    mid = (X[c, :-2] + X[c, 2:]) * 0.5
                    X[c, 1:-1] += (mid - X[c, 1:-1]) * bend * 0.5
                    X[c, 0], X[c, 1] = a[c]
                X = collide(X, caps)
                for c in range(nc):
                    X[c, 0], X[c, 1] = a[c]
        if not warm:
            out[i] = X
    return out


def make_shape_animated(name, coll, mat, frames_verts, faces, f0, subsurf=2):
    """Mesh whose vertices follow frames_verts[k] at scene frame f0+k, via one
    absolute shape key per frame (keys switch on exactly one frame each)."""
    me = bpy.data.meshes.new(name)
    me.from_pydata(frames_verts[0].tolist(), [], faces)
    me.update()
    me.polygons.foreach_set("use_smooth", np.ones(len(faces), bool))
    me.materials.append(mat)
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    ob.shape_key_add(name="Basis", from_mix=False)
    keys = me.shape_keys
    keys.use_relative = True
    act = bpy.data.actions.new(name + "_sk")
    keys.animation_data_create()
    keys.animation_data.action = act
    basis = frames_verts[0]
    nfr = len(frames_verts)
    for k in range(1, nfr):
        kb = ob.shape_key_add(name=f"f{k}", from_mix=False)
        kb.data.foreach_set("co", frames_verts[k].astype(np.float32).ravel())
        fc = act.fcurve_ensure_for_datablock(keys, f'key_blocks["f{k}"].value')
        kp = fc.keyframe_points
        pts = [(f0 + k - 1, 0.0), (f0 + k, 1.0), (f0 + k + 1, 0.0)]
        kp.add(len(pts))
        for j, (fr, v) in enumerate(pts):
            kp[j].co = (fr, v)
            kp[j].interpolation = 'LINEAR'
    if subsurf:
        md = ob.modifiers.new("sub", "SUBSURF")
        md.levels = 1
        md.render_levels = subsurf
    return ob
