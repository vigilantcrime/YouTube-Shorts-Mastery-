"""Small bpy helpers: materials and a batched mesh builder (one object per
material group, built with from_pydata so big sets sync fast)."""
import bpy, math, bmesh
import numpy as np
from mathutils import Vector, Matrix, Euler


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene


def node_mat(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    return m, nt, out


def principled(name, col, rough=0.5, metal=0.0, emit=None, es=0.0, coat=0.0, coat_r=0.1,
               spec=0.5, sheen=0.0, alpha=1.0):
    m, nt, out = node_mat(name)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled")
    b.inputs["Base Color"].default_value = (*col, 1)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    b.inputs["Specular IOR Level"].default_value = spec
    b.inputs["Coat Weight"].default_value = coat
    b.inputs["Coat Roughness"].default_value = coat_r
    b.inputs["Sheen Weight"].default_value = sheen
    b.inputs["Alpha"].default_value = alpha
    if emit is not None:
        b.inputs["Emission Color"].default_value = (*emit, 1)
        b.inputs["Emission Strength"].default_value = es
    nt.links.new(b.outputs[0], out.inputs[0])
    return m


def world_pos(nt):
    g = nt.nodes.new("ShaderNodeNewGeometry")
    return g.outputs["Position"]


def noise(nt, vec, scale, detail=4.0, rough=0.55):
    n = nt.nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = scale
    n.inputs["Detail"].default_value = detail
    n.inputs["Roughness"].default_value = rough
    if vec is not None:
        nt.links.new(vec, n.inputs["Vector"])
    return n


def ramp(nt, fac, stops):
    r = nt.nodes.new("ShaderNodeValToRGB")
    els = r.color_ramp.elements
    while len(els) < len(stops):
        els.new(0.5)
    for e, (p, c) in zip(els, stops):
        e.position = p
        e.color = (*c, 1) if len(c) == 3 else c
    nt.links.new(fac, r.inputs["Fac"])
    return r


def math_node(nt, op, a, b=None, val=None):
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    if isinstance(a, (int, float)):
        n.inputs[0].default_value = a
    else:
        nt.links.new(a, n.inputs[0])
    if b is not None:
        if isinstance(b, (int, float)):
            n.inputs[1].default_value = b
        else:
            nt.links.new(b, n.inputs[1])
    return n.outputs[0]


def mix_col(nt, fac, a, b):
    n = nt.nodes.new("ShaderNodeMix")
    n.data_type = 'RGBA'
    if isinstance(fac, (int, float)):
        n.inputs[0].default_value = fac
    else:
        nt.links.new(fac, n.inputs[0])
    for sock, v in ((n.inputs[6], a), (n.inputs[7], b)):
        if isinstance(v, tuple):
            sock.default_value = (*v, 1)
        else:
            nt.links.new(v, sock)
    return n.outputs[2]


class MB:
    """Batched mesh builder. Each primitive picks a material slot by name."""

    def __init__(self):
        self.V, self.F, self.M = [], [], []
        self.mats = []

    def _slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def add(self, verts, faces, mat, smooth=False):
        o = len(self.V)
        s = self._slot(mat)
        self.V.extend([tuple(v) for v in verts])
        for f in faces:
            self.F.append(tuple(i + o for i in f))
            self.M.append((s, smooth))

    def quad(self, a, b, c, d, mat):
        self.add([a, b, c, d], [(0, 1, 2, 3)], mat)

    def box(self, c, size, mat, rot=0.0, M=None):
        """axis-aligned box (rot around z, radians) centered at c, size (sx,sy,sz)."""
        sx, sy, sz = [s / 2 for s in size]
        pts = np.array([(x, y, z) for z in (-sz, sz) for y in (-sy, sy) for x in (-sx, sx)])
        cr, sr = math.cos(rot), math.sin(rot)
        R = np.array([[cr, -sr, 0], [sr, cr, 0], [0, 0, 1]])
        pts = pts @ R.T + np.asarray(c, float)
        if M is not None:
            pts = np.array([tuple(M @ Vector(p)) for p in pts])
        f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
        self.add(pts, f, mat)

    def cyl(self, a, b, r, mat, n=12, r2=None, caps=True, smooth=True):
        a, b = np.asarray(a, float), np.asarray(b, float)
        r2 = r if r2 is None else r2
        d = b - a
        L = np.linalg.norm(d)
        z = d / L
        x = np.cross(z, [0, 0, 1]) if abs(z[2]) < 0.9 else np.cross(z, [1, 0, 0])
        x /= np.linalg.norm(x)
        y = np.cross(z, x)
        V = []
        for k in range(n):
            t = 2 * math.pi * k / n
            dirv = math.cos(t) * x + math.sin(t) * y
            V.append(a + r * dirv)
        for k in range(n):
            t = 2 * math.pi * k / n
            dirv = math.cos(t) * x + math.sin(t) * y
            V.append(b + r2 * dirv)
        F = [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)]
        if caps:
            F.append(tuple(reversed(range(n))))
            F.append(tuple(range(n, 2 * n)))
        self.add(V, F, mat, smooth)

    def sphere(self, c, r, mat, nu=16, nv=10, scale=(1, 1, 1)):
        c = np.asarray(c, float)
        V = [c + np.array([0, 0, -r * scale[2]])]
        for j in range(1, nv):
            ph = -math.pi / 2 + math.pi * j / nv
            for i in range(nu):
                th = 2 * math.pi * i / nu
                V.append(c + np.array([r * scale[0] * math.cos(ph) * math.cos(th),
                                       r * scale[1] * math.cos(ph) * math.sin(th),
                                       r * scale[2] * math.sin(ph)]))
        V.append(c + np.array([0, 0, r * scale[2]]))
        F = []
        for i in range(nu):
            F.append((0, 1 + (i + 1) % nu, 1 + i))
        for j in range(nv - 2):
            for i in range(nu):
                a = 1 + j * nu + i
                b = 1 + j * nu + (i + 1) % nu
                F.append((a, b, b + nu, a + nu))
        top = len(V) - 1
        base = 1 + (nv - 2) * nu
        for i in range(nu):
            F.append((base + i, base + (i + 1) % nu, top))
        self.add(V, F, mat, True)

    def build(self, name, collection=None, bevel=0.0, bevel_seg=2):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.V, [], self.F)
        me.update()
        for m in self.mats:
            me.materials.append(bpy.data.materials[m] if isinstance(m, str) else m)
        mi = np.array([s for s, _ in self.M], np.int32)
        sm = np.array([b for _, b in self.M], bool)
        me.polygons.foreach_set("material_index", mi)
        me.polygons.foreach_set("use_smooth", sm)
        ob = bpy.data.objects.new(name, me)
        (collection or bpy.context.scene.collection).objects.link(ob)
        if bevel > 0:
            md = ob.modifiers.new("bevel", "BEVEL")
            md.width = bevel
            md.segments = bevel_seg
            md.limit_method = 'ANGLE'
            md.harden_normals = False
        return ob


def collection(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if c.name not in (parent or bpy.context.scene.collection).children:
        (parent or bpy.context.scene.collection).children.link(c)
    return c


def look_at(obj, target, roll=0.0):
    d = Vector(target) - obj.location
    q = d.to_track_quat('-Z', 'Y')
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = q @ Matrix.Rotation(roll, 4, 'Z').to_quaternion() if roll else q
