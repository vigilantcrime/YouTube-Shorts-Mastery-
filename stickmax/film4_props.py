"""Film 4 props: market stall, hourglass with real sand levels, heaps of coins, hooded cloak, the mark."""
import bpy, math
import numpy as np
from bl import *
import anim as A, body_v12 as B, set3d as S, props_v12 as P
import film4_year as V

SAND = (1.0, 0.84, 0.62)
GREEN = (0.0, 0.30, 0.085)                       # the mark: the only green in the film


# ------------------------------------------------------------------ materials
def materials():
    L = S.LIN
    principled("velvet", (0.095, 0.010, 0.022), rough=.75, sheen=.5); principled("table_wood", L((96, 58, 36)), rough=.42, coat=.35, coat_r=.2); principled("dark_wood", L((58, 32, 22)), rough=.35, coat=.5, coat_r=.15)
    principled("canopy_a", (0.085, 0.012, 0.022), rough=.8, sheen=.3); principled("canopy_b", (0.20, 0.13, 0.075), rough=.8, sheen=.3); principled("canopy_c", (0.030, 0.020, 0.085), rough=.8, sheen=.3)
    principled("cloak", (0.026, 0.010, 0.046), rough=.85, sheen=.22); bpy.data.materials["cloak"].node_tree.nodes["Principled BSDF"].inputs["Sheen Tint"].default_value = (.45, .30, .80, 1)
    principled("fruit_a", (0.55, 0.12, 0.012), rough=.45); principled("fruit_b", (0.35, 0.015, 0.012), rough=.35)
    b = principled("sand", SAND, rough=.8, emit=SAND, es=.38)
    m, nt, out = node_mat("heapcoin"); b = nt.nodes.new("ShaderNodeBsdfPrincipled"); at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "rnd"
    r = ramp(nt, at.outputs["Fac"], [(0, (1.0, .48, .09)), (1, (1.0, .67, .23))]); nt.links.new(r.outputs[0], b.inputs["Base Color"]); b.inputs["Metallic"].default_value = 1; b.inputs["Roughness"].default_value = .24
    b.inputs["Emission Color"].default_value = (1.0, .42, .07, 1); b.inputs["Emission Strength"].default_value = .10; nt.links.new(b.outputs[0], out.inputs[0])
    for k in (0, 1):
        glow_mat(f"stall_glow{k}", L((255, 138, 62)))
    S.mat_emit("bulbs", L((255, 176, 96)), 9.0)


def glow_mat(name, col):
    """lit back wall of a stall: bright under the lamp, falling off to the sides and down; the node 'on' switches it"""
    m, nt, out = node_mat(name); e = nt.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = (*col, 1); on = nt.nodes.new("ShaderNodeValue"); on.name = "on"; tc = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(world_pos(nt), tc.inputs[0]); z = tc.outputs[2]
    k = math_node(nt, 'POWER', math_node(nt, 'MINIMUM', math_node(nt, 'MAXIMUM', math_node(nt, 'DIVIDE', math_node(nt, 'SUBTRACT', z, .95), 1.2), 0.0), 1.0), 1.6); w = math_node(nt, 'PINGPONG', math_node(nt, 'ADD', tc.outputs[0], 10.0), .16); shelf = math_node(nt, 'GREATER_THAN', math_node(nt, 'PINGPONG', math_node(nt, 'SUBTRACT', z, .98), .19), .018)
    s = math_node(nt, 'MULTIPLY', math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', k, 1.0), .10), math_node(nt, 'ADD', math_node(nt, 'MULTIPLY', shelf, .85), .15)); nt.links.new(math_node(nt, 'MULTIPLY', s, on.outputs[0]), e.inputs[1]); nt.links.new(e.outputs[0], out.inputs[0])


def mark_mat(mat):
    """a five-pointed star painted into the figure material; vertex attribute 'mk' = position on the skin around its centre"""
    nt = mat.node_tree; out = next(x for x in nt.nodes if x.type == 'OUTPUT_MATERIAL'); src = out.inputs[0].links[0].from_socket
    at = nt.nodes.new("ShaderNodeAttribute"); at.attribute_name = "mk"; sp = nt.nodes.new("ShaderNodeSeparateXYZ"); nt.links.new(at.outputs["Vector"], sp.inputs[0]); u, v = sp.outputs[0], sp.outputs[1]
    M = lambda op, a, b=None: math_node(nt, op, a, b); R, ri = V.MR_, V.MR_ * .50; r = M('SQRT', M('ADD', M('MULTIPLY', u, u), M('MULTIPLY', v, v))); an = M('PINGPONG', M('ADD', M('ARCTAN2', u, v), 4 * math.pi), math.pi / 5)
    c, s = math.cos(math.pi / 5), math.sin(math.pi / 5); n = np.array([ri * s, R - ri * c]); n /= np.linalg.norm(n)
    d = M('ADD', M('MULTIPLY', M('SUBTRACT', M('MULTIPLY', r, M('COSINE', an)), R), float(n[0])), M('MULTIPLY', M('MULTIPLY', r, M('SINE', an)), float(n[1])))
    k = M('MINIMUM', M('MAXIMUM', M('SUBTRACT', .5, M('DIVIDE', d, .0022)), 0.0), 1.0)
    b = nt.nodes.new("ShaderNodeBsdfPrincipled"); b.inputs["Base Color"].default_value = (*GREEN, 1); b.inputs["Roughness"].default_value = .45; b.inputs["Emission Color"].default_value = (0.0, 1.0, .22, 1); lp = nt.nodes.new("ShaderNodeLightPath"); es = nt.nodes.new("ShaderNodeValue"); es.name = "mark_glow"; es.outputs[0].default_value = .05
    nt.links.new(M('MULTIPLY', es.outputs[0], lp.outputs["Is Camera Ray"]), b.inputs["Emission Strength"]); k = M('MULTIPLY', k, M('SUBTRACT', 1.0, lp.outputs["Is Glossy Ray"]))      # the gold never mirrors the green
    mx = nt.nodes.new("ShaderNodeMixShader"); nt.links.new(k, mx.inputs[0]); nt.links.new(src, mx.inputs[1]); nt.links.new(b.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], out.inputs[0]); return es


# ------------------------------------------------------------------ the stall and the market behind it
def canopy(mb, x0, x1, yf, yb, zf, zb, ma, mb_, drop=.26, w=.17):
    n = max(2, round((x1 - x0) / w)); w = (x1 - x0) / n
    for k in range(n):
        a, b = x0 + k * w, x0 + (k + 1) * w; m = ma if k % 2 == 0 else mb_
        mb.quad((a, yf, zf), (b, yf, zf), (b, yb, zb), (a, yb, zb), m); mb.quad((a, yf, zf - .012), (a, yb, zb - .012), (b, yb, zb - .012), (b, yf, zf - .012), m)
        q = 12; top = [(a + w * i / q, yf - .004, zf) for i in range(q + 1)]; low = [(a + w * i / q, yf - .012 - .010 * math.sin(math.pi * i / q), zf - drop + .07 * (1 - math.sin(math.pi * i / q))) for i in range(q + 1)]
        mb.add(top + low, [(i, i + q + 1, i + q + 2, i + 1) for i in range(q)], m, True)


def stall(sb):
    g = V.g; x0, x1, y0, y1, T = V.TX0, V.TX1, V.TY0, V.TY1, V.TOP; t = sb.M("stall")
    t.box(((x0 + x1) / 2, (y0 + y1) / 2, T - .02), (x1 - x0, y1 - y0, .04), "table_wood")
    for lx in (x0 + .06, x1 - .06):
        for ly in (y0 + .06, y1 - .06):
            t.box((lx, ly, (g + T) / 2), (.05, .05, T - g - .04), "dark_wood")
    c = sb.M("cloth"); n = 150                                     # table cloth with soft folds, front and left end
    def drape(P0, P1, nr, m, k):
        P0, P1, nr = map(np.array, (P0, P1, nr)); V_, F = [], []; rows = 10
        for j in range(rows + 1):
            w = j / rows; z = T - .004 - (T - g - .05) * w
            for i in range(m + 1):
                s = i / m * np.linalg.norm(P1 - P0); f = (.004 + .020 * w) * (math.sin(s * 34 + k) + .5 * math.sin(s * 19 + 2 * k)) ; p = P0 + (P1 - P0) * i / m + nr * (.012 + .022 * w + f); V_.append((p[0], p[1], z))
        F = [(j * (m + 1) + i, (j + 1) * (m + 1) + i, (j + 1) * (m + 1) + i + 1, j * (m + 1) + i + 1) for j in range(rows) for i in range(m)]; c.add(V_, F, "velvet", True)
    drape((x0 - .01, y0, 0), (x1, y0, 0), (0, -1, 0), n, .4); drape((x0, y1, 0), (x0, y0 - .01, 0), (-1, 0, 0), 60, 1.7)
    t.box((V.HG[0], V.HG[1], (T + V.HG[2]) / 2), (.215, .215, V.HG[2] - T), "dark_wood"); t.box((V.HG[0], V.HG[1], V.HG[2] - .012), (.235, .235, .018), "table_wood")
    for lx in (x0 - .10, x1 + .1):
        t.cyl((lx, 1.98, g), (lx, 1.98, 2.848), .032, "dark_wood", 12)
    canopy(sb.M("canopy"), x0 - .16, x1 + .3, .50, 2.05, 2.64, 2.86, "canopy_a", "canopy_b"); t.cyl((x0 - .16, .51, 2.64), (x1 + .3, .51, 2.64), .020, "dark_wood", 10)
    t.cyl((V.SEL[0], V.SEL[1], g), (V.SEL[0], V.SEL[1], g + .56), .05, "dark_wood", 12); t.cyl((V.SEL[0], V.SEL[1], g + .56), (V.SEL[0], V.SEL[1], g + .608), .17, "dark_wood", 24)
    rng = np.random.default_rng(8)
    for k, (a, b, y, ma, mb_) in enumerate(((1.35, 2.95, 3.25, "canopy_c", "canopy_b"), (4.65, 6.3, 3.35, "canopy_a", "canopy_c"))):
        o = sb.M("bgstall%d" % k); o.box(((a + b) / 2, y, g + .42), (b - a, .6, .84), "table_wood"); o.quad((a + .03, y + .42, g + .84), (b - .03, y + .42, g + .84), (b - .03, y + .42, 2.15), (a + .03, y + .42, 2.15), f"stall_glow{k}")
        for lx in (a + .02, b - .02):
            o.cyl((lx, y - .28, g), (lx, y - .28, 2.4), .025, "dark_wood", 8)
        canopy(o, a - .12, b + .12, y - .55, y + .5, 2.42, 2.66, ma, mb_, .20, .2)
        for i in range(34):
            r = rng.uniform(.045, .065); o.sphere((rng.uniform(a + .1, b - .1), rng.uniform(y - .22, y + .1), g + .84 + r + (.07 if i % 3 == 0 else 0)), r, "fruit_a" if (i * 7) % 5 < 3 else "fruit_b", 12, 8)
    w = sb.M("strings")
    for xa, xb, y, z, sag in ((-1.0, 3.5, 2.35, 2.74, .30), (3.5, 8.5, 2.35, 2.74, .30), (.5, 5.4, 4.3, 3.35, .35)):
        N = 40; pts = [(xa + (xb - xa) * i / N, y, z - sag * (1 - (2 * i / N - 1) ** 2)) for i in range(N + 1)]
        for p, q in zip(pts[:-1], pts[1:]):
            w.cyl(p, q, .004, "dark_wood", 5, caps=False)
        for p in pts[1::3]:
            w.sphere((p[0], p[1], p[2] - .035), .026, "bulbs", 10, 7)


# ------------------------------------------------------------------ hourglass
CAP = .020; HR, RN = .078, .0075; Z0, Z1 = CAP, V.HGH - CAP; ZM = (Z0 + Z1) / 2


def glass_r(z):
    t = np.clip(np.abs(np.asarray(z, float) - ZM) / (Z1 - ZM), 0, 1); return RN + (HR - RN) * (1 - (1 - t) ** 2.0) ** .85 * (1 - .22 * np.clip((t - .80) / .20, 0, 1) ** 2)


def hourglass(coll):
    z = np.r_[np.linspace(Z0, ZM, 26), np.linspace(ZM, Z1, 26)[1:]]; ro = glass_r(z); w = .0032; prof = [(0, Z0)] + list(zip(ro, z)) + [(0, Z1), (0, Z1 - .001)] + [(max(r - w, .0035), min(max(q, Z0 + .002), Z1 - .002)) for r, q in list(zip(ro, z))[::-1]] + [(0, Z0 + .002)]
    F = [P.mesh("hg_glass", *P.lathe(prof, 56), "jar_glass", coll)]; mb = MB()
    for a, b in ((0, CAP), (V.HGH - CAP, V.HGH)):
        mb.cyl((0, 0, a), (0, 0, b), .098, "dark_wood", 48); mb.cyl((0, 0, a + .006), (0, 0, b - .006), .1005, "brass", 48)
    for k in range(3):
        a = math.radians(50 + 120 * k); p = (.088 * math.cos(a), .088 * math.sin(a)); mb.cyl((*p, CAP), (*p, V.HGH - CAP), .0052, "brass", 12)
        for q in (.05, V.HGH / 2, V.HGH - .05):
            mb.sphere((*p, q), .0085, "brass", 12, 8)
    F.append(mb.build("hg_frame", coll)); return F


_t = np.linspace(0, 1, 400); _zu = ZM + (Z1 - .004 - ZM) * _t; _vu = np.r_[0, np.cumsum(np.maximum(glass_r(_zu[1:]) - .004, 0) ** 2 * np.diff(_zu))]
_zl = Z0 + .003 + (ZM - Z0 - .003) * _t; _vl = np.r_[0, np.cumsum(np.maximum(glass_r(_zl[1:]) - .004, 0) ** 2 * np.diff(_zl))]
FULL = np.interp(Z1 - .020, _zu, _vu)                               # sixty years fill the top nearly to the lid
NS, NR = 14, 7


def sand(years, up, stream=0.0):
    """vertices of the sand above / below the neck: the volume is exact, so the level is the score"""
    v = FULL * (years / 60 if up else 1 - years / 60); zt = float(np.interp(v, _vu, _zu) if up else np.interp(v, _vl, _zl)); z0 = ZM - .004 if up else Z0 + .003
    r = lambda z: np.maximum(glass_r(z) - .0045, .0022); zs = z0 + (zt - z0) * np.linspace(0, 1, NS); R = [(0.0, z0)] + [(float(r(z)), z) for z in zs]; rt = float(r(zt)); dip = min(.35 * rt, .9 * (zt - z0)) * (-(.25 + .75 * stream) if up else .55)
    return R + [(rt * (1 - q), zt + dip * q ** 1.3 * (1 if up else 1)) for q in np.linspace(0, 1, NR + 1)[1:]], zt + (0 if up else dip)


# ------------------------------------------------------------------ coins in heaps
def heap(n, R, H, seed=0, ell=(1, 1), seg=18, coll=None, name="heap", at=(0, 0, 0)):
    """coins laid shell by shell: the first c of them always make a round heap of the right size.  -> object, all vertices, vertices per coin"""
    rng = np.random.default_rng(seed); s = ((np.arange(n) + .5) / n) ** (1 / 3); rho = np.sqrt(rng.uniform(0, 1, n)); th = rng.uniform(0, 2 * np.pi, n); lump = 1 + .07 * np.sin(3 * th + seed) + .05 * np.sin(5 * th + 2 * seed)
    p = np.stack([rho * np.cos(th) * R * ell[0] * lump, rho * np.sin(th) * R * ell[1] * lump, H * (1 - rho) ** .95], -1) * s[:, None]; sl = np.arctan2(H, R)
    nr = np.stack([np.cos(th) * math.sin(sl), np.sin(th) * math.sin(sl), np.full(n, math.cos(sl))], -1); nr = A.unit(nr + rng.normal(0, .34, (n, 3))); low = p[:, 2] < .012; nr[low] = A.unit(nr[low] * [.25, .25, 1]); p[:, 2] = np.maximum(p[:, 2], .005 + .024 * np.sqrt(np.clip(1 - nr[:, 2] ** 2, 0, 1)))
    r, t = V.CR, V.CT / 2; prof = [(0, -t * .6), (r * .76, -t * .6), (r * .82, -t), (r, -t * .75), (r, t * .75), (r * .82, t), (r * .76, t * .6), (0, t * .6)]
    v0, f0 = P.lathe(prof, seg); v0 = np.array(v0); m = len(v0); a = A.unit(np.cross(nr, rng.normal(0, 1, (n, 3)))); b = np.cross(nr, a); M = np.stack([a, b, nr], -1); X = np.einsum("nij,mj->nmi", M, v0) + p[:, None] + np.array(at)
    f0 = np.array(f0); F = (f0[None] + (np.arange(n) * m)[:, None, None]).reshape(-1, 4); me = bpy.data.meshes.new(name); me.vertices.add(n * m); me.vertices.foreach_set("co", X.astype(np.float32).ravel()); me.loops.add(F.size); me.polygons.add(len(F)); me.loops.foreach_set("vertex_index", F.ravel().astype(np.int32)); me.polygons.foreach_set("loop_start", np.arange(0, F.size, 4, np.int32)); me.update(calc_edges=True)
    me.materials.append(bpy.data.materials["heapcoin"]); me.attributes.new("rnd", 'FLOAT', 'POINT').data.foreach_set("value", np.repeat(rng.uniform(0, 1, n), m).astype(np.float32)); me.validate()
    o = bpy.data.objects.new(name, me); coll.objects.link(o); return o, X, m


def heap_count(h, c):
    """coins that are not there yet are folded away inside the first one"""
    o, X, m = h; Y = X.copy(); Y[c:] = X[0, 0] * 1.0; o.data.vertices.foreach_set("co", Y.astype(np.float32).ravel()); o.data.update(); o.hide_render = c < 1


def stack(coll):
    mb = MB(); rng = np.random.default_rng(3); t = V.CT * 1.06
    for k in range(10):
        dx, dy = rng.normal(0, .0016, 2); r = V.CR; z = k * t; mb.add(*(lambda VF: ([(x + dx, y + dy, q + z) for x, y, q in VF[0]], VF[1]))(P.lathe([(0, .0002), (r * .95, .0002), (r, .0012), (r, V.CT - .0012), (r * .95, V.CT), (r * .82, V.CT), (r * .76, V.CT * .85), (0, V.CT * .85)], 28)), "heapcoin", False)
    return mb.build("stack", coll)


# ------------------------------------------------------------------ hooded cloak
CN, CM = 64, 30                                                     # columns round the body, rows down
HN, HM = 48, 22


def _push(X, a, b, r0, r1, gap, it=2):
    for _ in range(it):
        d, g, _t = B.cone(X[:, None], a[None], b[None], r0[None], r1[None]); k = d.argmin(1); q = np.arange(len(X)); e = np.clip(gap - d[q, k], 0, .08); X = X + g[q, k] * e[:, None]
    return X


def cape(ac, i):
    """drapes over the left shoulder and the back; the right arm, and the mark on its shoulder, stay outside"""
    fr = ac["fr"]; C, P_, fb, lb, sp = (fr[k][i] for k in ("C", "P", "fb", "lb", "sp")); up = np.clip((fr["handL"][i][2] - C[2] + .22) / .30, 0, 1); up = up * up * (3 - 2 * up); v = np.linspace(0, 1, CM); D = v * .98; ls = np.linalg.norm(C - P_); out = np.zeros((CM, CN, 3))
    a = np.interp(D, [0, .035, .085, .30, .55, .98], [.070, .115, .180, .200, .225, .270]); b = np.interp(D, [0, .035, .085, .30, .55, .98], [.072, .092, .118, .150, .185, .235])
    t0 = np.radians(np.interp(D, [0, .06, .16, .40, .98], [20 + 30 * up, 30 + 45 * up, 50 + 65 * up, 66 + 58 * up, 72 + 50 * up])); t1 = np.radians(np.interp(D, [0, .04, .10, .20, .98], [310, 262, 226, 214, 232]))
    for j in range(CM):
        d = D[j] - .045; c = C - sp * d if d < ls else P_ - V.Z * (d - ls); ax = sp if d < ls else V.Z; th = t0[j] + (t1[j] - t0[j]) * np.linspace(0, 1, CN); f = 1 + .060 * min(D[j] / .3, 1) * np.sin(th * 7 + 2.2 * D[j]) + .03 * min(D[j] / .3, 1) * np.sin(th * 13 + 1)
        out[j] = c + (np.cos(th) * b[j] * f)[:, None] * fb + (np.sin(th) * a[j] * f)[:, None] * lb
    X = out.reshape(-1, 3); use = [B.PR.index(k) for k in ("torso", "neck", "uaL", "uaR", "faL", "thL", "thR")]; X = _push(X, ac["a"][i, use], ac["b"][i, use], B.R0[use], B.R1[use], .016, 3); Y = X.reshape(CM, CN, 3)
    for _ in range(3):                                              # soft cloth, no creases from the push
        Z_ = Y.copy(); Z_[1:-1] += .5 * ((Y[2:] + Y[:-2]) / 2 - Y[1:-1]); Z_[:, 1:-1] += .5 * ((Y[:, 2:] + Y[:, :-2]) / 2 - Y[:, 1:-1]); Y = Z_
    X = _push(Y.reshape(-1, 3), ac["a"][i, use], ac["b"][i, use], B.R0[use], B.R1[use], .012, 1); return X


def hood(ac, i):
    fr = ac["fr"]; h = float(ac["hood"][i]); H, hf, hu, C, fb, sp = (fr[k][i] for k in ("H", "hf", "hu", "C", "fb", "sp")); hl = np.cross(hu, hf); hl /= np.linalg.norm(hl); al = math.radians(106) * h
    f2 = hf * math.cos(al) + hu * math.sin(al); u2 = hu * math.cos(al) - hf * math.sin(al); s = np.clip((h - .30) / .70, 0, 1); s = s * s * (3 - 2 * s); c = H * (1 - s) + (C + sp * .055 - fb * .115) * s
    ph = np.radians(np.linspace(3, 103, HM)); ps = np.linspace(0, 2 * np.pi, HN, endpoint=False); P_, S_ = np.meshgrid(ph, ps, indexing="ij"); back = -np.cos(P_); si = np.sin(P_)
    r = .236 + .030 * np.exp(-((P_ - .55) / .45) ** 2) * np.clip(np.cos(S_), 0, 1) + .012 * np.clip((P_ - 1.55) / .25, 0, 1) + .005 * np.sin(5 * S_ + 1) * si; k = 1 - .30 * s
    X = c + (r * back * (1 - .42 * s))[..., None] * f2 + (r * si * np.cos(S_) * k)[..., None] * u2 + (r * si * np.sin(S_) * (1 - .16 * s))[..., None] * hl
    X = X.reshape(-1, 3); use = [B.PR.index(q) for q in ("torso", "neck", "head", "uaL", "uaR")]; r0, r1 = B.R0[use].copy(), B.R1[use].copy(); X = _push(X, ac["a"][i, use], ac["b"][i, use], r0, r1, .018, 2)
    if s > 0:
        Y = X.reshape(HM, HN, 3)
        for _ in range(3):
            Y = Y + .5 * s * ((np.roll(Y, 1, 1) + np.roll(Y, -1, 1)) / 2 - Y); Z_ = Y.copy(); Z_[1:-1] += .5 * s * ((Y[2:] + Y[:-2]) / 2 - Y[1:-1]); Y = Z_
        X = _push(Y.reshape(-1, 3), ac["a"][i, use], ac["b"][i, use], r0, r1, .012, 1)
    return X


CAPE_F = [(j * CN + i, j * CN + i + 1, (j + 1) * CN + i + 1, (j + 1) * CN + i) for j in range(CM - 1) for i in range(CN - 1)]
HOOD_F = [(j * HN + i, j * HN + (i + 1) % HN, (j + 1) * HN + (i + 1) % HN, (j + 1) * HN + i) for j in range(HM - 1) for i in range(HN)] + [tuple(range(HN))[::-1]]
