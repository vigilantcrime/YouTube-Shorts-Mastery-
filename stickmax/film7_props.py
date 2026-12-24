"""New things of film 7: the fist with its thumb, the coffee, the park (bench, trees whose leaves turn and fall, path, hedge)."""
import math
import numpy as np
import bpy
from bl import *
import props_v12 as P, anim as A


# ------------------------------------------------------------------ fist with a raised thumb
def fist(side=1, vox=.0032):
    """local x = along the forearm, z = up (the thumb), y = left.  side +1: a left hand (fingers curl to the right).  returns (V small, V full, F)"""
    from skimage.measure import marching_cubes
    lo, hi = np.array([-.10, -.10, -.10]), np.array([.105, .10, .175]); ax = [np.arange(l, h, vox) for l, h in zip(lo, hi)]; X = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    def cap(a, b, ra, rb):
        a, b = np.array(a, float), np.array(b, float); ab = b - a; t = np.clip(((X - a) @ ab) / (ab @ ab), 0, 1); return np.linalg.norm(X - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)
    smin = lambda a, b, k: -k * np.log(np.exp(-np.clip(a / k, -40, 40)) + np.exp(-np.clip(b / k, -40, 40)))
    s = side; D = np.linalg.norm(X * [1, 1.06, 1.0], axis=-1) - .0615; D = smin(D, cap((-.085, 0, 0), (-.03, 0, 0), .0505, .054), .012)
    for k, z in enumerate((.031, .006, -.019, -.042)):              # four fingers wrapped round the front, stacked under the thumb
        r = (.0195, .0200, .0190, .0170)[k]; q = (.044, .047, .045, .038)[k]; th = np.radians([42, 8, -30, -68, -100]); pts = [(q * 1.02 * math.cos(t), s * q * math.sin(t), z) for t in th]; f = np.minimum.reduce([cap(a, b, r, r) for a, b in zip(pts, pts[1:])]); D = smin(D, f, .0035)
    pts = [(-.004, s * .010, .030), (.000, s * .008, .078), (-.010, s * .007, .110), (-.024, s * .006, .136)]; rr = (.031, .0265, .0250, .0225)      # the thumb leans back a little, like a real one
    t = cap(pts[0], pts[1], rr[0], rr[1])
    for i in (1, 2):
        t = smin(t, cap(pts[i], pts[i + 1], rr[i], rr[i + 1]), .004)
    D = smin(D, t, .010); V, F, _, _ = marching_cubes(D, 0.0, spacing=(vox,) * 3); V = V + lo
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); import scipy.sparse as sp
    e = np.concatenate([e, e[:, ::-1]]); M = sp.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(V),) * 2); M.data[:] = 1; nb = sp.diags(1 / np.asarray(M.sum(1)).ravel()) @ M
    for _ in range(6): V = V + .5 * (nb @ V - V)
    a, b, c = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]
    if np.einsum("ij,ij->i", a, np.cross(b, c)).sum() < 0: F = F[:, ::-1]
    n = V / np.maximum(np.linalg.norm(V, axis=1, keepdims=True), 1e-6); return n * .057, V, F.astype(int)


def cup(coll):
    V, F = P.lathe([(0, 0), (.027, 0), (.028, .003), (.036, .108), (.0385, .110), (.0385, .116), (.035, .122), (.0, .122)], 40); o = P.mesh("cup", V, F, "paper", coll)
    V, F = P.lathe([(.0315, .034), (.0350, .078), (.0355, .078), (.0320, .033)], 40); s = P.mesh("sleeve", V, F, "sleeve", coll); s.parent = o; V, F = P.lathe([(.0392, .108), (.0392, .117), (.034, .124), (0, .124)], 40); l = P.mesh("lid", V, F, "lid", coll); l.parent = o; return [o, s, l]


# ------------------------------------------------------------------ the park
def ground_mat(name, cols, scale, rough=.9, bumpy=.25):
    m, nt, out = node_mat(name); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); p = world_pos(nt); a, c = noise(nt, p, scale, 5, .6), noise(nt, p, scale * 34, 3, .6)
    f = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', a.outputs["Fac"], .6), math_node(nt, 'MULTIPLY', c.outputs["Fac"], .4)); r = ramp(nt, f, [(.36, cols[0]), (.64, cols[1])]); nt.links.new(r.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough
    bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bumpy; bp.inputs["Distance"].default_value = .01; nt.links.new(c.outputs["Fac"], bp.inputs["Height"]); nt.links.new(bp.outputs[0], b.inputs["Normal"]); nt.links.new(b.outputs[0], out.inputs[0]); return m


def wood_mat(name, a, b_):
    m, nt, out = node_mat(name); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1.0, 13, 13); nt.links.new(world_pos(nt), mp.inputs["Vector"]); n = noise(nt, mp.outputs[0], 3.2, 6, .62)
    r = ramp(nt, n.outputs["Fac"], [(.32, a), (.68, b_)]); nt.links.new(r.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = .55; b.inputs["Coat Weight"].default_value = .12; nt.links.new(b.outputs[0], out.inputs[0]); return m


def leaf_mat():
    m, nt, out = node_mat("leaf"); at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "lc"; d, t, x = nt.nodes.new("ShaderNodeBsdfDiffuse"), nt.nodes.new("ShaderNodeBsdfTranslucent"), nt.nodes.new("ShaderNodeMixShader")
    for q in (d, t): nt.links.new(at.outputs["Color"], q.inputs[0])
    x.inputs[0].default_value = .42; nt.links.new(d.outputs[0], x.inputs[1]); nt.links.new(t.outputs[0], x.inputs[2]); nt.links.new(x.outputs[0], out.inputs[0]); return m


def materials():
    ground_mat("gravel", ((.175, .132, .098), (.300, .236, .178)), 1.1); ground_mat("lawn", ((.030, .062, .012), (.075, .125, .028)), .9, 1.0, .5); ground_mat("bark", ((.030, .021, .015), (.095, .070, .052)), 5.0, .95, 1.0); ground_mat("hedge", ((.010, .030, .008), (.035, .075, .020)), 7.0, 1.0, 1.0)
    wood_mat("plank", (.070, .030, .013), (.190, .088, .038)); principled("castiron", (.012, .015, .017), rough=.42, metal=.6, coat=.2); principled("kerb", (.26, .24, .22), rough=.85); leaf_mat()
    principled("paper", (.80, .77, .72), rough=.6); principled("sleeve", (.30, .17, .085), rough=.85); principled("lid", (.05, .045, .045), rough=.4)
    for nd in bpy.data.materials["wool"].node_tree.nodes:           # the one violet thing in the film
        if nd.type == 'BSDF_PRINCIPLED': nd.inputs["Sheen Tint"].default_value = (.62, .35, .95, 1); base = nd
    nt = bpy.data.materials["wool"].node_tree; hs = nt.nodes.new("ShaderNodeRGBToBW"); src = base.inputs["Base Color"].links[0].from_socket; nt.links.new(src, hs.inputs[0]); r = ramp(nt, hs.outputs[0], [(0.0, (.060, .012, .135)), (.16, (.225, .062, .420))]); nt.links.new(r.outputs[0], base.inputs["Base Color"])


def bench(mb, V):
    x0, x1, s = V.BX0, V.BX1, V.SEAT; c, w = (x0 + x1) / 2, x1 - x0
    for k in range(5): mb.box((c, -.176 + k * .088, s), (w, .074, .036), "plank")
    for k in range(3): mb.box((c, .272 + k * .020, s + .155 + k * .112), (w, .028, .088), "plank", M=None)
    for x in (x0 + .09, x1 - .09):
        for a, b, r in (((x, -.17, 0), (x, -.17, s - .02), .020), ((x, .21, 0), (x, .21, s - .02), .020), ((x, -.19, s - .032), (x, .23, s - .032), .018), ((x, .20, s - .03), (x, .345, s + .43), .018), ((x, -.24, .012), (x, -.13, .012), .024), ((x, .16, .012), (x, .28, .012), .024)): mb.cyl(a, b, r, "castiron", n=14)


def tree(mb, base, seed, scale=1.0, depth=5, lean=0.0):
    r = np.random.default_rng(seed); tips = []
    def grow(p, d, L, R, k):
        d = d / np.linalg.norm(d); m = p + d * L * .5 + r.normal(0, .035 * L, 3); q = p + d * L; mb.cyl(p, m, R, "bark", n=12 if k > 3 else 6, r2=R * .88, caps=False); mb.cyl(m, q, R * .88, "bark", n=12 if k > 3 else 6, r2=R * .74, caps=False)
        if k <= 2: tips.append(m)
        if k == 0: tips.append(q); return
        nc = 3 if k in (depth, depth - 1) else 2; a0 = r.uniform(0, 6.28)
        for j in range(nc):
            a = a0 + 6.283 * j / nc + r.normal(0, .35); th = math.radians(r.uniform(24, 44)); s = np.cross(d, [0, 0, 1.0]) if abs(d[2]) < .95 else np.array([1.0, 0, 0]); s /= np.linalg.norm(s); t = np.cross(d, s); e = d * math.cos(th) + (s * math.cos(a) + t * math.sin(a)) * math.sin(th); e[2] += .16; grow(q, e, L * r.uniform(.66, .82), R * .66, k - 1)
    grow(np.array([*base, -.05]), np.array([lean, 0, 1.0]), 2.35 * scale, .135 * scale, depth); return np.array(tips)


TREES = ((2.45, 4.05, 3, 1.0, .02), (-2.05, 3.55, 5, 1.05, -.02), (-5.0, 7.4, 8, 1.1, 0), (.55, 7.7, 11, 1.12, 0), (4.6, 7.2, 14, 1.05, 0), (-1.9, 10.8, 17, 1.2, 0), (2.9, 11.2, 21, 1.15, 0), (7.6, 10.5, 24, 1.2, 0), (-6.2, 11.6, 27, 1.2, 0))


class Leaves:
    """every leaf is one small quad that can turn colour, shrink away and lie on the ground"""
    def __init__(self, tips, coll):
        r = np.random.default_rng(77); C, S, K = [], [], []
        for (x, y, *_), T in zip(TREES, tips):
            far = y > 6; n = 100 if not far else 60; c = np.repeat(T, n, 0) + r.normal(0, (.27 if not far else .36), (len(T) * n, 3)) * [1, 1, .72]; C.append(c); S.append(np.full(len(c), .062 if not far else .088) * r.uniform(.7, 1.25, len(c))); K.append(np.zeros(len(c)))
        n = 5200; c = np.stack([r.uniform(-6.5, 9.5, 3 * n), r.uniform(-1.1, 9.0, 3 * n), r.uniform(.006, .020, 3 * n)], 1); w = np.exp(-(c[:, 1] - 4.5) ** 2 / 14) * .8 + .2; c = c[r.uniform(0, 1, 3 * n) < w][:n]; c = c[~((abs(c[:, 0] - .35) < .85) & (abs(c[:, 1]) < .5))]; C.append(c); S.append(.032 * r.uniform(.7, 1.3, len(c))); K.append(np.ones(len(c)))
        self.c, self.s, self.k = np.concatenate(C), np.concatenate(S), np.concatenate(K); N = len(self.c); self.r = r.uniform(0, 1, N); self.r2 = r.uniform(0, 1, N); nrm = A.unit(r.normal(0, 1, (N, 3)) + [0, 0, .5]); g = self.k > 0; nrm[g] = A.unit(r.normal(0, .16, (g.sum(), 3)) + [0, 0, 1.0]); u = A.unit(np.cross(nrm, r.normal(0, 1, (N, 3)))); v = np.cross(nrm, u)
        self.o = np.stack([u, u * .35 + v * .50, -u * .45 + v * .42, -u, -u * .45 - v * .42, u * .35 - v * .50], 1) * self.s[:, None, None]; me = bpy.data.meshes.new("leaves"); me.from_pydata((self.c[:, None] + self.o).reshape(-1, 3).tolist(), [], np.arange(6 * N).reshape(-1, 6).tolist()); me.materials.append(bpy.data.materials["leaf"]); me.attributes.new("lc", 'FLOAT_COLOR', 'POINT'); me.update(); self.me = me; self.ob = bpy.data.objects.new("leaves", me); coll.objects.link(self.ob); self.y = None; print("leaves", N, flush=True)

    def set(self, year):
        y = float(year) % 1.0
        if self.y is not None and abs(y - self.y) < 1e-4: return
        self.y = y; r, r2, tr = self.r, self.r2, self.k < 1; I = lambda *p: float(np.interp(y, [q[0] for q in p], [q[1] for q in p]))
        amt = I((0, 1.05), (.24, 1.05), (.41, -.05), (.64, -.05), (.80, 1.05)); lie = I((.20, -.05), (.38, 1.05), (.42, 1.05), (.49, .16), (.52, .16), (.60, -.05)); s = np.where(tr, np.clip((amt - r) / .06, 0, 1), np.clip((lie - r) / .06, 0, 1))
        green = np.array([.052, .118, .018]) * (.65 + .7 * r2)[:, None]; fresh = np.array([.150, .240, .045]) * (.7 + .6 * r2)[:, None]; pal = np.array([[.60, .20, .018], [.66, .34, .030], [.46, .085, .016], [.40, .21, .035]]); aut = pal[(r2 * 3.999).astype(int)] * (.75 + .5 * r)[:, None]
        t = np.clip((y - .09 - .10 * r2) / .07, 0, 1) * (y < .6); f = np.where(y > .6, np.clip((1.0 - y) / .10, 0, 1), 0); f = f[..., None] if np.ndim(f) else f; col = green * (1 - f) + fresh * f; col = np.where(tr[:, None], col * (1 - t[:, None]) + aut * t[:, None], aut * .62)
        self.me.vertices.foreach_set("co", (self.c[:, None] + self.o * s[:, None, None]).astype(np.float32).ravel()); rgba = np.concatenate([col, np.ones((len(col), 1))], 1); self.me.attributes["lc"].data.foreach_set("color", np.repeat(rgba, 6, 0).astype(np.float32).ravel()); self.me.update()


def park(V):
    materials(); co = collection("Set"); mb = MB(); mb.quad((-30, -12, 0), (34, -12, 0), (34, 5.75, 0), (-30, 5.75, 0), "gravel"); mb.box((2, 5.8, .03), (64, .12, .10), "kerb"); n = 12
    for i in range(n):                                              # the lawn rises gently towards the trees
        a, b = 5.85 + 34 * (i / n) ** 1.4, 5.85 + 34 * ((i + 1) / n) ** 1.4; h = lambda y: .06 + .0021 * (y - 5.85) ** 2; mb.quad((-45, a, h(a)), (50, a, h(a)), (50, b, h(b)), (-45, b, h(b)), "lawn")
    r = np.random.default_rng(4)
    for x in np.arange(-26, 30, .55): mb.sphere((x + r.normal(0, .08), 14.6 + r.normal(0, .3), .55), .62 + r.uniform(0, .22), "hedge", 12, 8, (1.0, 1, 1.45))
    for x in np.arange(-34, 38, 2.4):                               # crowns of the wood behind
        X, Y, H = x + r.normal(0, .5), 25 + r.normal(0, 2.0), r.uniform(2.6, 4.6)
        for _ in range(26): d = r.normal(0, 1, 3); d /= np.linalg.norm(d); mb.sphere((X + d[0] * 1.5, Y + d[1], H + d[2] * 1.7), r.uniform(.55, 1.0), "hedge", 10, 7)
        mb.box((X, Y, 1.2), (1.6, .6, 3.4), "hedge")
    bench(mb, V)
    for x, y in ((-3.55, 5.35), (5.3, 5.35)):                       # two lamp posts, off by day
        mb.cyl((x, y, 0), (x, y, .5), .06, "castiron", 14, .045); mb.cyl((x, y, .5), (x, y, 3.1), .034, "castiron", 14, .028); mb.sphere((x, y, 3.25), .15, "paper", 18, 12)
    ob = mb.build("park", co); m2 = MB(); tips = [tree(m2, t[:2], t[2], t[3], 5 if t[1] < 6 else 4, t[4]) for t in TREES]; m2.build("trees", co); bv = ob.modifiers.new("b", "BEVEL"); bv.width = .006; bv.segments = 2; bv.limit_method = 'ANGLE'; return ob, Leaves(tips, co)


def sky():
    """summer morning <-> winter overcast, one value 'cold'"""
    w = bpy.data.worlds.new("sky"); bpy.context.scene.world = w; w.use_nodes = True; nt = w.node_tree; [nt.nodes.remove(n) for n in list(nt.nodes)]
    out, bg, tc, sp = (nt.nodes.new("ShaderNode" + k) for k in ("OutputWorld", "Background", "TexCoord", "SeparateXYZ")); nt.links.new(tc.outputs["Generated"], sp.inputs[0]); k = nt.nodes.new("ShaderNodeValue"); k.name = "cold"; z = math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', sp.outputs[2], .5), .5)
    a = ramp(nt, z, [(.48, (.30, .25, .18)), (.52, (1.0, .74, .46)), (.60, (.62, .66, .66)), (1.0, (.16, .32, .62))]); b = ramp(nt, z, [(.48, (.22, .26, .32)), (.52, (.34, .41, .52)), (.62, (.25, .33, .46)), (1.0, (.17, .24, .37))]); nt.links.new(mix_col(nt, k.outputs[0], a.outputs[0], b.outputs[0]), bg.inputs[0]); bg.name = "bg"; bg.inputs[1].default_value = .55; nt.links.new(bg.outputs[0], out.inputs[0]); return nt
