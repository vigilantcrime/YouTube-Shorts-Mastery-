"""Scarf cloth: a dense position-based-dynamics strand (pure numpy) and the
ribbon skin built on it.

The strand is the scarf's centre line: N nodes, stiff stretch, soft bending,
a minimum fold radius, self-separation, wind with air drag, friction against
bodies.  Hands pin nodes; soft springs keep a worn scarf in place on a body
frame.  Colliders are spheres and capsules taken from the evaluated
characters every frame (linearly interpolated over the sub-steps, so a moving
arm never tunnels through the cloth) plus static boxes and the ground.

The ribbon skin (`ribbon`) turns the simulated centre line into a flat knitted
band: a temporally coherent band normal (contact normals from the body it
lies on, carried over from the previous frame elsewhere), an elliptical
cross-section, and a final projection of every skin vertex out of the bodies,
so the visible surface never cuts into a body even where the band is wider
than the neck it wraps.
"""
import math
import numpy as np


def unit(v):
    return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


# ------------------------------------------------------------------ colliders
class Colliders:
    """Per-frame colliders.  spheres (F, S, 4) [x y z r], capsules (F, K, 7)
    [ax ay az bx by bz r], mu per sphere/capsule (friction), static boxes
    (B, 6) [min xyz, max xyz] and the ground height."""

    def __init__(self, spheres, capsules, mu_s=None, mu_c=None, boxes=None, ground=0.0):
        self.sph = np.asarray(spheres, float)
        self.cap = np.asarray(capsules, float)
        self.mu_s = np.full(self.sph.shape[1], 0.25) if mu_s is None else np.asarray(mu_s, float)
        self.mu_c = np.full(self.cap.shape[1], 0.35) if mu_c is None else np.asarray(mu_c, float)
        self.box = np.zeros((0, 6)) if boxes is None else np.asarray(boxes, float)
        self.ground = ground

    def at(self, i0, i1, w):
        s = self.sph[i0] * (1 - w) + self.sph[i1] * w
        c = self.cap[i0] * (1 - w) + self.cap[i1] * w
        return s, c


def _push_spheres(X, sph, r, mu, nrm, fr):
    d = X[:, None, :] - sph[None, :, :3]
    L = np.linalg.norm(d, axis=-1)
    pen = sph[None, :, 3] + r - L
    hit = pen > 0
    if not hit.any():
        return
    n = d / np.maximum(L, 1e-9)[..., None]
    push = (n * (pen * hit)[..., None]).sum(1)
    X += push
    w = (pen * hit)
    nrm += (n * w[..., None]).sum(1)
    fr[:] = np.maximum(fr, (hit * mu[None, :]).max(1))


def _push_capsules(X, cap, r, mu, nrm, fr):
    a, b = cap[:, :3], cap[:, 3:6]
    ab = b - a
    den = np.maximum((ab * ab).sum(-1), 1e-12)
    ap = X[:, None, :] - a[None]
    u = np.clip((ap * ab[None]).sum(-1) / den[None], 0, 1)
    c = a[None] + u[..., None] * ab[None]
    d = X[:, None, :] - c
    L = np.linalg.norm(d, axis=-1)
    pen = cap[None, :, 6] + r - L
    hit = pen > 0
    if not hit.any():
        return
    n = d / np.maximum(L, 1e-9)[..., None]
    X += (n * (pen * hit)[..., None]).sum(1)
    nrm += (n * (pen * hit)[..., None]).sum(1)
    fr[:] = np.maximum(fr, (hit * mu[None, :]).max(1))


def _push_boxes(X, box, r, nrm, fr, mu=0.4):
    for lo, hi in zip(box[:, :3] - r, box[:, 3:] + r):
        inside = np.all((X > lo) & (X < hi), axis=1)
        if not inside.any():
            continue
        Xi = X[inside]
        dlo, dhi = Xi - lo, hi - Xi
        dm = np.minimum(dlo, dhi)
        ax = dm.argmin(1)
        k = np.arange(len(Xi))
        sgn = np.where(dlo[k, ax] < dhi[k, ax], -1.0, 1.0)
        Xi[k, ax] += sgn * dm[k, ax]
        n = np.zeros_like(Xi); n[k, ax] = sgn
        X[inside] = Xi
        nrm[inside] += n
        fr[inside] = np.maximum(fr[inside], mu)


# ------------------------------------------------------------------ strand
def simulate(ts, X0, coll, pins, springs, wind, seg, r_node=0.012, sub=10, iters=5,
             drag=2.6, bend=0.10, min_fold=1.25, self_d=0.026, preroll=0, pre_springs=None,
             start=0, stop=None, Xp0=None, state=False):
    """ts: frame times (n,).  X0: (N, 3) initial centre line.
    pins(i) -> list of (node, target (3,), weight 0..1) for frame i
    springs(i) -> (idx (m,), targets (m, 3), k) soft attachment for frame i or None
    wind(t, N) -> (N, 3) wind velocity (m/s) per node at time t
    Returns (n, N, 3) node positions per frame and a contact-normal hint (n, N, 3)."""
    n = len(ts)
    stop = n if stop is None else stop
    N = len(X0)
    dt = (ts[1] - ts[0]) / sub
    X = np.array(X0, float)
    Xp = X.copy() if Xp0 is None else np.array(Xp0, float)
    out = np.zeros((n, N, 3))
    hint = np.zeros((n, N, 3))
    G = np.array([0, 0, -9.81])
    ev = np.arange(0, N - 1, 2); od = np.arange(1, N - 1, 2)
    b0 = np.array([i for i in range(N - 2) if i % 4 in (0, 1)])
    b1 = np.array([i for i in range(N - 2) if i % 4 in (2, 3)])
    ii, jj = np.triu_indices(N, 3)
    seq = [(start, True)] * preroll + [(i, False) for i in range(start, stop)]
    prev_pins = {}
    for step, (i, pre) in enumerate(seq):
        i0 = max(i - 1, 0) if not pre else i
        pn = pins(i)
        pn0 = pins(i0) if not pre else pn
        sp = (pre_springs if pre else springs(i))
        pm = {k: (np.asarray(t, float), w) for k, t, w in pn}
        pm0 = {k: (np.asarray(t, float), w) for k, t, w in pn0}
        nrm_acc = np.zeros((N, 3))
        for s in range(sub):
            w_s = (s + 1) / sub
            sph, cap = coll.at(i0, i, w_s)
            t = ts[i0] + (ts[i] - ts[i0]) * w_s if not pre else ts[i]
            V = X - Xp
            wv = wind(t, N)
            acc = G + drag * (wv - V / dt)
            Xp = X.copy()
            X = X + V * 0.999 + acc * dt * dt
            invm = np.ones(N)
            tgt = {}
            for k, (tp, w) in pm.items():
                t0p, w0 = pm0.get(k, (tp, w))
                tt = t0p * (1 - w_s) + tp * w_s
                ww = w0 * (1 - w_s) + w * w_s
                tgt[k] = (tt, ww)
                if ww >= 0.999:
                    invm[k] = 0.0
            if sp is not None:
                idx, T, kk = sp
                kk = np.asarray(kk, float)
                X[idx] += (T - X[idx]) * (kk[:, None] if kk.ndim else kk)
            # self separation (once per sub-step)
            d = X[jj] - X[ii]
            L = np.linalg.norm(d, axis=1)
            bad = L < self_d
            if bad.any():
                c = (self_d - L[bad]) / np.maximum(L[bad], 1e-9) * 0.5
                dd = d[bad] * c[:, None]
                np.add.at(X, ii[bad], -dd * invm[ii[bad], None])
                np.add.at(X, jj[bad], dd * invm[jj[bad], None])
            nrm = np.zeros((N, 3)); fr = np.zeros(N)
            for it in range(iters):
                for (k, (tt, ww)) in tgt.items():
                    X[k] += (tt - X[k]) * ww
                for E in (ev, od):
                    d = X[E + 1] - X[E]
                    L = np.linalg.norm(d, axis=1)
                    wa, wb = invm[E], invm[E + 1]
                    ws = np.maximum(wa + wb, 1e-9)
                    c = ((L - seg) / np.maximum(L, 1e-9))[:, None] * d
                    X[E] += c * (wa / ws)[:, None]
                    X[E + 1] -= c * (wb / ws)[:, None]
                for B in (b0, b1):
                    d = X[B + 2] - X[B]
                    L = np.linalg.norm(d, axis=1)
                    wa, wb = invm[B], invm[B + 2]
                    ws = np.maximum(wa + wb, 1e-9)
                    rest = 2 * seg
                    k = np.where(L < min_fold * seg, 1.0, bend)
                    tgtL = np.where(L < min_fold * seg, min_fold * seg, rest)
                    c = (((L - tgtL) / np.maximum(L, 1e-9)) * k)[:, None] * d
                    X[B] += c * (wa / ws)[:, None]
                    X[B + 2] -= c * (wb / ws)[:, None]
                # long-range attachment to hard pins (no rubber-band stretch)
                for k, (tt, ww) in tgt.items():
                    if ww < 0.999:
                        continue
                    lim = np.abs(np.arange(N) - k) * seg * 1.01
                    d = X - X[k]
                    L = np.linalg.norm(d, axis=1)
                    over = L > lim
                    if over.any():
                        X[over] = X[k] + d[over] / L[over, None] * lim[over, None]
                nrm[:] = 0
                _push_spheres(X, sph, r_node, coll.mu_s, nrm, fr)
                _push_capsules(X, cap, r_node, coll.mu_c, nrm, fr)
                _push_boxes(X, coll.box, r_node, nrm, fr)
                low = X[:, 2] < coll.ground + r_node
                if low.any():
                    X[low, 2] = coll.ground + r_node
                    nrm[low, 2] += 1.0
                    fr[low] = np.maximum(fr[low], 0.5)
                for (k, (tt, ww)) in tgt.items():
                    if ww >= 0.999:
                        X[k] = tt
            # friction: remove part of the tangential velocity of touching nodes
            touch = np.linalg.norm(nrm, axis=1) > 1e-9
            if touch.any():
                nn = unit(nrm[touch])
                V = X[touch] - Xp[touch]
                vt = V - (V * nn).sum(1, keepdims=True) * nn
                Xp[touch] += vt * fr[touch, None]
            nrm_acc += nrm
        if not pre:
            out[i] = X
            hint[i] = nrm_acc
    if state:
        return out, hint, (X.copy(), Xp.copy())
    return out, hint


def smooth_time(X, sigma, pins=(), falloff=5.0):
    """Zero-lag temporal smoothing of a strand; pinned nodes stay exactly in the
    hand and the correction fades out along the cloth."""
    from scipy.ndimage import gaussian_filter1d
    Y = gaussian_filter1d(X, sigma, axis=0, mode="nearest")
    j = np.arange(X.shape[1])
    if pins:
        W = np.stack([np.exp(-((j - k) / falloff) ** 2) for k, _, _ in pins])            # (P, N)
        W = W / np.maximum(W.sum(0), 1.0)
        for (k, h, w), wj in zip(pins, W):
            e = (h - Y[:, k]) * np.asarray(w)[:, None]
            Y = Y + e[:, None] * wj[None, :, None]
    return Y


# ------------------------------------------------------------------ ribbon skin
def catmull(P, up):
    """Upsample a polyline (F, N, 3) by `up` with uniform Catmull-Rom."""
    F, N, _ = P.shape
    Pe = np.concatenate([2 * P[:, :1] - P[:, 1:2], P, 2 * P[:, -1:] - P[:, -2:-1]], 1)
    out = [P[:, :1]]
    for k in range(N - 1):
        p0, p1, p2, p3 = Pe[:, k], Pe[:, k + 1], Pe[:, k + 2], Pe[:, k + 3]
        for j in range(1, up + 1):
            t = j / up
            t2, t3 = t * t, t * t * t
            q = 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
            out.append(q[:, None])
    return np.concatenate(out, 1)


def _closest_out(P, sph, cap):
    """For points P (M,3): outward normals and surface distances to every
    sphere / capsule.  Returns (normals (M, C, 3), dist (M, C))."""
    nl, dl = [], []
    if len(sph):
        d = P[:, None] - sph[None, :, :3]
        L = np.linalg.norm(d, axis=-1)
        nl.append(d / np.maximum(L, 1e-9)[..., None]); dl.append(L - sph[None, :, 3])
    if len(cap):
        a, b = cap[:, :3], cap[:, 3:6]
        ab = b - a
        den = np.maximum((ab * ab).sum(-1), 1e-12)
        u = np.clip(((P[:, None] - a[None]) * ab[None]).sum(-1) / den[None], 0, 1)
        c = a[None] + u[..., None] * ab[None]
        d = P[:, None] - c
        L = np.linalg.norm(d, axis=-1)
        nl.append(d / np.maximum(L, 1e-9)[..., None]); dl.append(L - cap[None, :, 6])
    if not nl:
        return np.zeros((len(P), 0, 3)), np.zeros((len(P), 0))
    return np.concatenate(nl, 1), np.concatenate(dl, 1)


def band_frames(C, coll_fn, n_init, reach=0.07, temporal=0.6, contact=3.0, smooth=14.0, t_sigma=1.6):
    """Temporally coherent band normals for centre lines C (F, M, 3).
    The band's roll is one angle per ring in a parallel-transport frame; a
    tridiagonal solve balances smoothness along the band, last frame's roll and
    lying flat on the body (contact is unsigned), so it can never flip or pinch.
    coll_fn(f) -> (spheres (S,4), capsules (K,7)).  Returns (F, M, 3)."""
    from scipy.linalg import solveh_banded
    from scipy.ndimage import gaussian_filter1d
    F, M, _ = C.shape
    out = np.zeros_like(C)
    prev = unit(n_init.copy())
    mid = M // 2
    Ts = unit(np.gradient(C, axis=1))
    for f in range(F):
        P, T = C[f], Ts[f]
        # parallel transport from the middle outwards
        U = np.zeros((M, 3))
        u = prev[mid] - T[mid] * (prev[mid] @ T[mid])
        U[mid] = u / max(np.linalg.norm(u), 1e-9)
        for rng_, d in ((range(mid + 1, M), -1), (range(mid - 1, -1, -1), 1)):
            for k in rng_:
                a, b = T[k + d], T[k]
                v = a + b
                q = U[k + d]
                q = q - v * (2 * (q @ v) / max(v @ v, 1e-9)) if v @ v > 1e-6 else q
                q = q - b * (q @ b)
                # reflection through the bisector flips handedness twice: transport = R_b R_v
                q = -q if q @ U[k + d] < 0 else q
                U[k] = q / max(np.linalg.norm(q), 1e-9)
        B = np.cross(T, U)
        thp = np.unwrap(np.arctan2((prev * B).sum(1), (prev * U).sum(1)))
        thp -= 2 * np.pi * np.round(thp[mid] / (2 * np.pi))
        sph, cap = coll_fn(f)
        nc, dc = _closest_out(P, sph, cap)
        w = np.clip(1 - dc / reach, 0, 1) ** 2
        nref = U * np.cos(thp)[:, None] + B * np.sin(thp)[:, None]
        sgn = np.where((nc * nref[:, None]).sum(-1) < 0, -1.0, 1.0)
        nco = (nc * (w * sgn)[..., None]).sum(1)
        cu, cb = (nco * U).sum(1), (nco * B).sum(1)
        wc = np.minimum(np.hypot(cu, cb), 1.0) * contact
        thc = np.arctan2(cb, cu)
        thc = thc + 2 * np.pi * np.round((thp - thc) / (2 * np.pi))
        diag = temporal + wc
        rhs = temporal * thp + wc * thc
        ab = np.zeros((2, M))
        ab[1] = diag + smooth * np.r_[1, np.full(M - 2, 2.0), 1]
        ab[0, 1:] = -smooth
        th = solveh_banded(ab, rhs)
        n = U * np.cos(th)[:, None] + B * np.sin(th)[:, None]
        out[f] = n
        prev = n
    if t_sigma and F > 3:
        out = gaussian_filter1d(out, t_sigma, axis=0, mode="nearest")
        out = unit(out - (out * Ts).sum(-1, keepdims=True) * Ts)
    return out


def ribbon(C, Nb, half_w, half_t, nring, coll_fn, margin=0.004, relax=2):
    """Skin vertices (F, M, nring, 3) of a flat elliptical band around centre
    lines C with band normals Nb.  Ends taper slightly (knitted edge)."""
    from scipy.ndimage import gaussian_filter1d
    F, M, _ = C.shape
    T = unit(np.gradient(C, axis=1))
    W = unit(np.cross(T, Nb))
    ph = 2 * np.pi * (np.arange(nring) + 0.5) / nring
    cw, sw = np.cos(ph), np.sin(ph)
    u = np.linspace(0, 1, M)
    taper = 1 - 0.22 * (np.clip(1 - np.minimum(u, 1 - u) / 0.025, 0, 1) ** 2)
    hw = half_w * taper
    V = (C[:, :, None] + W[:, :, None] * (hw[None, :, None, None] * cw[None, None, :, None])
         + Nb[:, :, None] * (half_t * sw)[None, None, :, None])
    for f in range(F):
        sph, cap = coll_fn(f)
        P = V[f].reshape(-1, 3)
        for it in range(relax + 1):
            nc, dc = _closest_out(P, sph, cap)
            if dc.shape[1]:
                pen = np.clip(margin - dc, 0, None)
                P += (nc * pen[..., None]).sum(1)
            if it < relax:
                G = P.reshape(M, nring, 3)
                G = 0.5 * G + 0.25 * (np.roll(G, 1, 1) + np.roll(G, -1, 1))
                G = gaussian_filter1d(G, 0.7, axis=0, mode="nearest")
                P = G.reshape(-1, 3)
        V[f] = P.reshape(M, nring, 3)
    return V


def penetration(V, coll_fn, step=1):
    """Max depth (m) of skin vertices inside any collider, per frame."""
    F = V.shape[0]
    out = np.zeros(F)
    for f in range(0, F, step):
        sph, cap = coll_fn(f)
        nc, dc = _closest_out(V[f].reshape(-1, 3), sph, cap)
        if dc.shape[1]:
            out[f] = max(0.0, -dc.min())
    return out
