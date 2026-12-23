"""One continuous body for the stick figures (video 12).

A rest mesh is cut once from a smooth union of the same bones and radii as char3d, then
every frame each vertex is carried by its bones and pulled back on to the smooth surface of
the posed bones.  The topology never changes, so nothing flickers, joints have no seams and
an arm that rests on the chest never melts into it (only parts that touch in the rest pose blend)."""
import math
import numpy as np
import anim as A

PR = ["torso", "neck", "head", "uaL", "faL", "hnL", "uaR", "faR", "hnR", "thL", "shL", "ftL", "thR", "shR", "ftR"]
RAD = dict(torso=(A.R_TORSO * 1.0, A.R_TORSO * 0.98), neck=(A.R_NECK, A.R_NECK), head=(A.HEAD_R, A.HEAD_R),
           ua=(A.R_UA, A.R_FA), fa=(A.R_FA, A.R_FA * 0.93), hn=(A.R_HAND, A.R_HAND * 0.97),
           th=(A.R_TH * 1.04, A.R_SH), sh=(A.R_SH, A.R_SH * 0.90), ft=(0.056, 0.055))
R0 = np.array([RAD[p if p in RAD else p[:2]][0] for p in PR])
R1 = np.array([RAD[p if p in RAD else p[:2]][1] for p in PR])


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def segs(r):
    """end points and a side hint of all bones: (n, 15, 3) each, from anim.evaluate()"""
    a, b, h = {}, {}, {}
    lb = r["lb"]
    a["torso"], b["torso"] = r["P"], r["C"] - r["sp"] * 0.015
    hn = r["H"] - r["hu"] * A.HEAD_R * 0.75
    a["neck"], b["neck"] = r["C"] - r["sp"] * 0.03, hn
    a["head"], b["head"] = r["H"], r["H"] + r["hu"] * 1e-3
    for s in "LR":
        a["ua" + s], b["ua" + s] = r["sho" + s], r["elbow" + s]
        a["fa" + s], b["fa" + s] = r["elbow" + s], r["hand" + s]
        d = unit(r["hand" + s] - r["elbow" + s])
        a["hn" + s], b["hn" + s] = r["hand" + s] - d * 0.004, r["hand" + s] + d * 0.018
        a["th" + s], b["th" + s] = r["hip" + s], r["knee" + s]
        a["sh" + s], b["sh" + s] = r["knee" + s], r["ankle" + s]
        ff = r["ffwd" + s]; pit = np.radians(r["T"]["fpitch" + s][:, 0])
        lf = np.cross(np.array([0, 0, 1.0]), ff); fw = A.rot_axis(ff, unit(lf), -pit); up = np.cross(fw, lf)
        c = r["ankle" + s] - up * 0.009
        a["ft" + s], b["ft" + s] = c - fw * 0.018, c + fw * 0.112
    for p in PR:
        h[p] = r["hf"] if p == "head" else lb
        if p[:2] == "ft":
            h[p] = np.cross(np.array([0, 0, 1.0]), r["ffwd" + p[2]])
    a["head"] = r["H"]
    S = lambda d: np.stack([d[p] for p in PR], 1)
    return S(a), S(b), S(h)


def frames_of(a, b, h):
    """(…,15,3,3) rotation with columns x, y(hint), z(bone)"""
    z = unit(b - a); y = unit(h - np.sum(h * z, -1, keepdims=True) * z); x = np.cross(y, z)
    return np.stack([x, y, z], -1)


def cone(p, a, b, ra, rb):
    """distance and gradient to round bones; p (V,k,3), a,b (V,k,3), ra,rb (V,k)"""
    ab = b - a; pa = p - a
    t = np.clip(np.sum(pa * ab, -1) / np.maximum(np.sum(ab * ab, -1), 1e-12), 0, 1)
    q = pa - ab * t[..., None]
    L = np.sqrt(np.sum(q * q, -1)) + 1e-9
    return L - (ra + (rb - ra) * t), q / L[..., None], t


class Rig:
    """rest mesh + skin, shared by every figure (accessories are separate objects)"""

    def __init__(self, vox=0.0085, kj=0.0055, kt=0.022):
        from skimage.measure import marching_cubes
        ch = A.Character("rest", 0, 0, 90.0, ground=0.0)
        ch.key(0, handL=[0.0, 0.43, -0.42], handR=[0.0, -0.43, -0.42], elbowL=[-1, 0, 0], elbowR=[-1, 0, 0], lean=0, breathe=0)
        ch.feet_at(0, 0, 0, 90.0, width=0.21)
        r = ch.evaluate(np.array([0.0]))
        a, b, h = (x[0] for x in segs(r))
        lo = np.minimum(a, b).min(0) - 0.26; hi = np.maximum(a, b).max(0) + 0.26
        ax = [np.arange(l, u, vox, np.float32) for l, u in zip(lo, hi)]
        D = np.empty((len(PR),) + tuple(len(x) for x in ax), np.float32)
        G = np.stack(np.meshgrid(*ax, indexing="ij"), -1).reshape(-1, 3)
        for j in range(len(PR)):
            ab = b[j] - a[j]; pa = G - a[j].astype(np.float32)
            t = np.clip(pa @ ab.astype(np.float32) / max(ab @ ab, 1e-12), 0, 1)
            D[j] = (np.linalg.norm(pa - t[:, None] * ab.astype(np.float32), axis=1) - (R0[j] + (R1[j] - R0[j]) * t)).reshape(D.shape[1:])
        E = np.exp(-np.clip(D, -0.3, 0.3) / 0.012).sum(0)
        F = -0.012 * np.log(E)
        V, T, _, _ = marching_cubes(F, 0.0, spacing=(vox,) * 3)
        V = V + np.array([x[0] for x in ax])
        self.F = T[:, ::-1].astype(np.int32) if self._inward(V, T) else T.astype(np.int32)
        # even out the thin slivers marching cubes leaves behind (they turn over in motion and show as dark specks)
        import scipy.sparse as sp
        e = np.concatenate([self.F[:, [0, 1]], self.F[:, [1, 2]], self.F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
        M_ = sp.csr_matrix((np.ones(len(e), np.float32), (e[:, 0], e[:, 1])), shape=(len(V),) * 2); M_.data[:] = 1; nb = sp.diags(1.0 / np.asarray(M_.sum(1)).ravel()) @ M_
        for _ in range(14):
            V = V + .6 * (nb @ V - V)
            for _ in range(2):
                d, gg, _t = cone(V[:, None], a[None], b[None], R0[None], R1[None]); m = d.min(1, keepdims=True); w = np.exp(-(d - m) / .012); sw = w.sum(1, keepdims=True)
                gr = ((w / sw)[..., None] * gg).sum(1); V = V - ((m[:, 0] - .012 * np.log(sw[:, 0])) / np.maximum((gr * gr).sum(-1), .25))[:, None] * gr
        d0 = np.stack([cone(V, a[j], b[j], R0[j], R1[j])[0] for j in range(len(PR))], 1)
        near = np.argsort(d0, 1)[:, :5]
        self.near = near
        dn = np.take_along_axis(d0, near, 1)
        # parts that do not touch here in the rest pose never blend here
        self.pen = 1.4 * np.clip(dn - 0.055, 0, None) + np.where(dn > 0.11, 1.0, 0.0)
        tw = np.exp(-np.clip(d0[:, 0], 0, None) / 0.035)
        head = np.exp(-np.clip(d0[:, 2], 0, None) / 0.03)
        self.k = kj + (kt - kj) * tw * (1 - head) + 0.004 * head
        # rest coordinates in every bone frame + carry weights
        M = frames_of(a, b, h)
        loc = np.einsum("vkij,vki->vkj", M[near], V[:, None] - a[near])
        ln = np.linalg.norm(b - a, axis=-1)
        self.loc = loc
        w = np.exp(-np.clip(dn, 0, None) / 0.018) * (self.pen < 0.9); self.w = w / w.sum(1, keepdims=True)
        # path length along the body from each hand and from the heart (for spreading gold / warmth)
        own = near[:, 0]; t = np.stack([cone(V, a[j], b[j], R0[j], R1[j])[2] for j in range(len(PR))], 1)
        s = lambda n: t[:, PR.index(n)] * ln[PR.index(n)]
        arm = A.UA + A.FA
        self.path = {}
        for sd, od in (("L", "R"), ("R", "L")):
            P = np.zeros((len(V), len(PR)))
            cz = A.LS
            P[:, 0] = arm + (cz - s("torso")) * 1.0
            P[:, 1] = arm + s("neck"); P[:, 2] = arm + 0.17 + (V[:, 2] - (r["H"][0, 2] - A.HEAD_R)) * 0.9
            P[:, PR.index("ua" + sd)] = arm - s("ua" + sd); P[:, PR.index("fa" + sd)] = A.FA - s("fa" + sd); P[:, PR.index("hn" + sd)] = 0
            P[:, PR.index("ua" + od)] = arm + 0.12 + s("ua" + od); P[:, PR.index("fa" + od)] = arm + 0.12 + A.UA + s("fa" + od)
            P[:, PR.index("hn" + od)] = 2 * arm + 0.12
            for q in "LR":
                P[:, PR.index("th" + q)] = arm + cz + s("th" + q); P[:, PR.index("sh" + q)] = arm + cz + A.TH + s("sh" + q)
                P[:, PR.index("ft" + q)] = arm + cz + A.TH + A.SH + s("ft" + q)
            wp = np.exp(-np.clip(dn, 0, None) / 0.02); wp /= wp.sum(1, keepdims=True)
            self.path[sd] = (np.take_along_axis(P, near, 1) * wp).sum(1).astype(np.float32)
        self.heart0 = r["P"][0] + r["sp"][0] * (A.LS * 0.76 - 0.06) + r["fb"][0] * A.R_TORSO
        self.hd = np.linalg.norm(V - self.heart0, axis=1).astype(np.float32)
        # folds in armpits and groin are relaxed over the surface before the last pull-back
        import scipy.sparse as sp
        e = np.concatenate([self.F[:, [0, 1]], self.F[:, [1, 2]], self.F[:, [2, 0]]]); e = np.concatenate([e, e[:, ::-1]])
        M_ = sp.csr_matrix((np.ones(len(e), np.float32), (e[:, 0], e[:, 1])), shape=(len(V),) * 2); M_.data[:] = 1
        self.nb = sp.diags(1.0 / np.asarray(M_.sum(1)).ravel()) @ M_
        jt = np.concatenate([a[[PR.index(x) for x in ("uaL", "uaR", "thL", "thR")]]])
        dj = np.min(np.linalg.norm(V[:, None] - jt[None], axis=-1), 1)
        je = np.concatenate([a[[PR.index(x) for x in ("faL", "faR", "shL", "shR")]]])
        de = np.min(np.linalg.norm(V[:, None] - je[None], axis=-1), 1)
        self.rx = np.clip(np.maximum(1.0 * np.clip((0.20 - dj) / 0.06, 0, 1), 0.6 * np.clip((0.13 - de) / 0.05, 0, 1)), 0, 1)[:, None]
        self.n = len(V)
        self.V0 = V
        self.r0 = r

    @staticmethod
    def _inward(V, T):
        a, b, c = V[T[:, 0]], V[T[:, 1]], V[T[:, 2]]
        return np.einsum("ij,ij->i", a, np.cross(b, c)).sum() < 0

    def pose(self, a, b, h, it=5):
        """a,b,h (15,3) -> vertices (V,3), carry weights are kept for velocity"""
        M = frames_of(a, b, h); nr = self.near
        X = np.einsum("vkij,vkj->vki", M[nr], self.loc) + a[nr]
        p = (X * self.w[..., None]).sum(1)
        an, bn, ra, rb = a[nr], b[nr], R0[nr], R1[nr]
        for q in range(it):
            if q == it - 2:
                for _ in range(30):
                    p = p + self.rx * (self.nb @ p - p)
            d, g, _t = cone(p[:, None], an, bn, ra, rb)
            e = d + self.pen; m = e.min(1, keepdims=True); k = self.k[:, None]
            w = np.exp(-(e - m) / k); sw = w.sum(1, keepdims=True)
            f = m[:, 0] - self.k * np.log(sw[:, 0])
            gr = ((w / sw)[..., None] * g).sum(1)
            gl = np.maximum(np.sum(gr * gr, -1), 0.25)
            p = p - np.clip(f / gl, -0.05, 0.05)[:, None] * gr
        return p
