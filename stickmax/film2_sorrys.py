"""Film 2: How many sorrys until someone changes?  Choreography, cameras, flowers, heart cracks and the gate.
unit(u) -> dict for stage_film2.Stage.begin()/frame().  Frame numbers are the film's (1-810)."""
import math, functools
import numpy as np
import anim as A, body_v12 as B, v4_helpers as H
import v12_fake_friends as V12
from v12_fake_friends import curve, u_, bump, beat, REST, RANGE, Z, g, lights, project, yaw_to

HERO = np.array([4.0, 0.90]); X, Y = HERO
GX0, GX1, GY, GZ = 2.72, 3.52, 2.75, 0.215          # garden gate: left and right edge, plane, height of its lower edge
MEND = (3.62, 2.26, 146.0)                           # the quiet one: same place in every shot until the end
NB = 13                                              # flowers that fit in the arms; the rest lie on the ground
POOL = 99
SAY = [12, 88, 121, 171]                             # sorry 1-4: the frame each flower is taken
TAKE = 213 + 202 * (np.arange(1, 95) / 94) ** (1 / 1.45)      # 5 .. 98
T99, DROP99 = 447, 494
HIT = [39, 65, 138, 196]                             # the heart cracks
FULL, WARM = 642, 662                                # last nail; light runs into the cracks


def sorry(f):
    return int(sum(f >= t for t in SAY) + (TAKE <= f).sum() + (f >= T99))


def changed(f):
    return int(f >= 665)


# ------------------------------------------------------------------ the gate
PICK = [.045, .187, .329, .471, .613, .755]          # picket centres; 2, 3 and 4 come off
LOOSE = (2, 3, 4)
NAIL_Z = (.20, .74)


def gate_state(f):
    """tilt (deg), out-lean (deg), state of the three loose pickets (0 on the ground .. 1 nailed on), skew of the last one (deg)"""
    f = float(f)
    c = lambda *k: float(curve(list(k), np.array([f]))[0])
    if f <= 60:                                       # it comes off in his hands
        q = f - 20; dr = 0.0 if q < 0 else min(1.0, (q / 6.0) ** 2) - .10 * math.exp(-max(q - 6, 0) / 3.0) * abs(math.sin(max(q - 6, 0) * .9)) * (q > 6)
        return 13 * dr, 7 * dr, [1 - min(1, max(0, (f - t) / 9.0)) for t in (23, 26, 30)], 0.0
    if f <= 110: return c((61, 13), (92, 13), (104, 9)), c((61, 7), (104, 4)), [0, 0, 0], 0.0
    if f <= 160: return c((111, 7), (150, 5)), 2.0, [1, 0, 0], 0.0
    if f <= 210: return c((161, 5), (200, 4)), 1.5, [1, 0, 0], 0.0
    if f <= 420: return c((211, 4), (292, 4), (300, 0)), c((292, 1.5), (300, 0)), [1, c((258, 0), (268, 1)), c((372, 0), (382, 1))], c((382, 15), (383, 15))
    if f <= 600: return 0, 0, [1, 1, 1], 15.0
    if f <= 705: return 0, 0, [1, 1, 1], c((604, 15), (613, 0))
    return 0, 0, [1, 1, 1], 0.0


def _rot(ax, deg):
    a = math.radians(deg); c, s = math.cos(a), math.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]]) if ax == "x" else (np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]) if ax == "y" else np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]]))


GROUND = {2: ((3.02, 2.36, g + .014), 8), 3: ((2.98, 2.17, g + .014), -12), 4: ((2.90, 2.00, g + .014), -10)}      # where the pickets lie: centre, angle


def gate_pose(f):
    """origin + matrix of the frame, and of every picket (their local origin is the lower end, z up, front = -y)"""
    th, ph, pl, sk = gate_state(f); R = _rot("x", ph) @ _rot("y", th); w = GX1 - GX0; k = min(th / 13.0, 1)
    o = np.array([GX1, GY, GZ - .06 * k]) - R @ np.array([w, 0, 0]); P = {}
    for i, x in enumerate(PICK):
        p, M = o + R @ np.array([x, -.022, 0]), R
        if i == 4 and sk:
            piv = np.array([0, 0, NAIL_Z[0]]); S = R @ _rot("y", sk); p = p + R @ piv - S @ piv; M = S
        if i in LOOSE and pl[LOOSE.index(i)] < 1:
            u = pl[LOOSE.index(i)]; (c, a) = GROUND[i]; G = _rot("z", a) @ _rot("y", 90) @ _rot("z", 90); q = np.array(c) - G @ np.array([0, 0, .5]); e = (1 - u) ** 2 if f <= 60 else 1 - A.ease(u)
            q0 = p; p = q0 * (1 - e) + q * e; p = p + Z * .10 * math.sin(math.pi * e)
            U, _, Vt = np.linalg.svd(M * (1 - e) + G * e); M = U @ Vt
        P[i] = (p, M)
    return o, R, P


# ------------------------------------------------------------------ flowers
ST0, ST1, BLOOM = -.13, .215, .082                     # stem below and above the hold point, bloom radius


def pile_spots(n=POOL, seed=8):
    """resting places round the feet, bottom first: hold point and stem direction"""
    r = np.random.default_rng(seed); out = []; S = []; t = np.linspace(ST0, ST1, 7)
    while len(out) < n:
        a = r.uniform(0, 2 * math.pi); rad = .27 + .34 * r.uniform() ** (1.25 if len(out) > 25 else .8); c = np.array([math.cos(a), math.sin(a)]) * rad; b = r.uniform(0, 2 * math.pi); d = np.array([math.cos(b), math.sin(b)])
        q = c + d * t[:, None]; rr = np.hypot(*q.T); bl = np.hypot(*q[-1])
        if rr.min() < .235 or bl < .30 or rr.max() > .74 or q[:, 1].max() > .20:
            continue
        z = .016
        for q2, z2 in S:
            D = np.linalg.norm(q[:, None] - q2[None], axis=-1)
            if D.min() < .030 or D[-1].min() < .075 or D[:, -1].min() < .075:
                z = max(z, z2 + .020)
        z = min(z, .20); S.append((q, z)); out.append((np.array([X + c[0], Y + c[1], g + z]), A.unit(np.array([d[0], d[1], .10]))))
    return out


SPOT = pile_spots()


SIDE = 2.3                                             # the big bunch: one hand, out at the side, the other arm hangs


def slots(r, side, n=NB + 1, fwd=.205, low=-.475):
    side = np.asarray(side, float) if np.ndim(side) == 0 else np.asarray(side, float)[:, None]
    """flowers in the arms.  Returns hand point and, per slot, hold point and direction"""
    fb, lb = r["fb"], r["lb"]; base = r["S"] + fb * fwd + lb * (.055 * side) + Z * low; ax = A.unit(Z * .88 + fb * .42 + lb * (.20 * np.clip(side, -SIDE, SIDE))); e2 = np.cross(ax, lb); out = []
    for i in range(n):
        s, a = .17 * math.sqrt(i), i * 2.39996 + .6; d = A.unit(ax + s * (math.cos(a) * lb + math.sin(a) * e2)); out.append((base + d * (.035 * math.sin(i * 2.1)), d))
    return base, out


# ------------------------------------------------------------------ one render unit
class Take(V12.Take):
    def __init__(self, u):
        super().__init__(u); self.props = []; self.crack = np.zeros(self.n); self.heal = np.zeros(self.n); self.flash = np.zeros(self.n)

    def prop(self, kind, p, M=None, d=None, hint=(0, -1, .15), vis=None, name=None, s=1.0):
        import char3d as C
        n = self.n; p = np.broadcast_to(np.asarray(p, float), (n, 3)).copy()
        if M is not None:
            q = C.mats_to_quats(np.asarray(M))
        else:
            d = A.unit(np.broadcast_to(np.asarray(d, float), (n, 3)).copy()); h = np.broadcast_to(np.asarray(hint, float), (n, 3)); q = C.quat_track(d, h); self_d = d
        self.props.append(dict(kind=kind, name=name or f"{kind}{len(self.props)}", p=p, q=q, d=None if M is not None else d, vis=np.ones(n, bool) if vis is None else np.asarray(vis, bool), s=s))
        return self.props[-1]

    def gate(self):
        G = [gate_pose(f) for f in self.F]
        self.prop("gframe", np.array([x[0] for x in G]), M=np.array([x[1] for x in G]), name="gframe")
        for i in range(len(PICK)):
            self.prop("picket", np.array([x[2][i][0] for x in G]), M=np.array([x[2][i][1] for x in G]), name=f"picket{i}")

    def pile(self, k):
        for p, d in SPOT[:k]:
            self.prop("flower", p, d=d, hint=(0, 0, 1))

    def shards(self, fr, p0, away, seed):
        """a few splinters leave the heart"""
        r = np.random.default_rng(seed)
        for j in range(7):
            v = np.asarray(away) * r.uniform(.5, 1.4) + r.normal(0, .55, 3) + Z * r.uniform(.2, 1.1); t = np.clip((self.F - fr) / 30, 0, None); p = p0 + v * t[:, None] - Z * 4.9 * (t ** 2)[:, None]; ax = A.unit(r.normal(0, 1, 3)); w = r.uniform(8, 18)
            e = np.stack([np.cos(w * t), np.sin(w * t), np.full(self.n, .4)], -1); self.prop("shard", p, d=e, hint=ax, vis=(self.F >= fr) & (p[:, 2] > g + .01) & (self.F < fr + 16), s=r.uniform(.6, 1.2))

    def hit(self, fr, amt=1.0):
        q = self.F - fr; self.flash += np.where(q < 0, 0, np.exp(-np.clip(q, 0, 99) / 3.2)) * amt

    def finish(self, cam, win=.85, wstep=1.0, rain=1.0):
        self.gate()
        if self.u != 8:                               # just enough light on the gate to be found on a second look
            self.lights.append(dict(loc=(2.55, .9, 2.7), aim=(3.25, GY, .7), col=(.80, .90, 1.0), e=9 if self.u != 5 else 7, size=.8, k=np.ones(self.n), only="gate"))
        full = lambda v: np.broadcast_to(np.asarray(v, float), self.n)
        return dict(u=self.u, n=self.n, sub=1, F=self.F, actors=self.act, props=self.props, coins=[], cam=cam, win=full(win), wstep=full(wstep), lights=self.lights, crack=self.crack, heal=self.heal, flash=self.flash)


def cracks(f):
    """how much of the crack drawing shows (0..1): one line at the start, all of them after the last visitor"""
    n = 1 + sum(f >= t for t in HIT); k = (TAKE <= f).sum(); return (n + 19 * k / 94 + 2 * (f >= DROP99)) / 26.0


def set_heart(k, hits, f0=None):
    k.crack = np.array([cracks(f) for f in k.F]); [k.hit(h) for h in hits]


# ------------------------------------------------------------------ the quiet one
IDLE = .10


def hammer_time(F, taps):
    """0 = hammer drawn back, 1 = on the nail"""
    s = np.full(len(F), IDLE); last = -1e9
    for t in taps:
        t0 = max(t - 13, last + 1); m = F >= t0; v0 = 1.0 if last > 0 and t0 == last + 1 else IDLE; up = u_(F[m], t0, t - 5); dn = np.clip((F[m] - (t - 5)) / 5.0, 0, 1) ** 2; s[m] = v0 * (1 - up) * (F[m] < t - 5) + dn
        m = F > t; s[m] = 1 - (1 - IDLE) * u_(F[m], t + 1, t + 9); last = t
    return s


KNEEL = dict(hip=.491, back=-.314, front=.44, heel=.155, toe=-60.0)      # one knee down (toes tucked), the other foot flat, that knee at a right angle
KN = np.array([3.62, 2.20]); YAW = MEND[2]             # where the hips are while he kneels
FW = np.array([math.cos(math.radians(YAW)), math.sin(math.radians(YAW))]); LV = np.array([-FW[1], FW[0]])
HF, HH_ = .066, .235                                   # hammer: striking face and height of the head on the handle


def mat(d, n):
    """hammer matrix: handle along d, striking face towards n"""
    d = A.unit(np.asarray(d, float)); n = np.asarray(n, float); n = A.unit(n - np.sum(n * d, -1, keepdims=True) * d); return np.stack([np.cross(n, d), n, d], -1)


def turn(M0, M1, e):
    """shortest turn between two matrices, e = 0..1 per frame"""
    from scipy.spatial.transform import Rotation as R
    a, b = R.from_matrix(M0), R.from_matrix(M1); return (R.from_rotvec((b * a.inv()).as_rotvec() * np.asarray(e)[:, None]) * a).as_matrix()


TOP = (.22, .30, .15)                                  # hand at the top of the swing: ahead, to the near side, up from the shoulders
D_TOP, N_TOP = (-.10, -.42, .90), (-.25, .85, .42)
D_HIT = (-.86, .06, .50)


def kneel(c, k, KN=KN):
    """the still pose: every contact with the ground is exact"""
    c.T["breathe"].k.clear(); c.key(0, breathe=0.0, hip_h=KNEEL["hip"], lean=15, head_p=15, head_y=10, koL=0)
    c.key(0, footL=np.r_[KN + FW * KNEEL["back"] + LV * .085, g + KNEEL["heel"]], fpitchL=KNEEL["toe"], footR=np.r_[KN + FW * KNEEL["front"] - LV * .10, g + A.ANK], fpitchR=0.0, fyawL=YAW, fyawR=YAW)


def mender(k, taps=(), pick=4, nz=.74, keys=None, ham=True, warm=None, back=None, at=KN):
    """kneels at the gate, hammer in the near hand, the other hand holds the top of the plank.  pick: a number, or [(frame, number), ...]"""
    F, ts = k.F, k.ts; c = k.char("mender", *at, YAW); c.T["koL"] = A.Track(0.0); kneel(c, k, at)
    if keys: keys(c)
    G = [gate_pose(f) for f in F]; st = [gate_state(f)[2] for f in F]
    def spot(i, q, z, dy, rail=False):                             # a point on plank i (or on the frame while the plank is not up)
        o, M, P = G[q]; on = i not in LOOSE or st[q][LOOSE.index(i)] >= .999; p, R = P[i] if on else (o + M @ np.array([PICK[i], -.022, 0]), M)
        if rail and not on: z, dy = NAIL_Z[1], -.080        # no plank there yet: the hand rests on the bare rail
        return p + R @ np.array([0, dy, z])
    pk = [(0, pick)] if np.isscalar(pick) else pick; mix = lambda fn: sum((np.array([fn(i, q) for q in range(k.n)]) * ((u_(F, f - 4, f + 4) if j else np.ones(k.n)) * (1 - (u_(F, pk[j + 1][0] - 4, pk[j + 1][0] + 4) if j + 1 < len(pk) else 0)))[:, None]) for j, (f, i) in enumerate(pk))
    nail = mix(lambda i, q: spot(i, q, nz, -.0170)); hr = mix(lambda i, q: spot(i, q, nz + .203, -.011 - .084, True))
    s = hammer_time(F, taps) if len(taps) else np.full(k.n, IDLE); r0 = c.evaluate(ts)
    M1 = np.tile(mat(D_HIT, (0, 1, 0)), (k.n, 1, 1)); M0 = np.tile(mat(D_TOP, N_TOP), (k.n, 1, 1)); M = turn(M0, M1, s)
    on = nail - np.einsum("nij,j->ni", M1, np.array([0, HF, HH_])); top = r0["S"] + r0["fb"] * TOP[0] + r0["lb"] * TOP[1] + Z * TOP[2]
    pos = top + (on - top) * s[:, None] + (np.array([-.02, -.05, .02])) * np.sin(np.pi * s)[:, None]
    c.T["handLw"].k.clear(); c.T["handLw"].dense(ts, pos); c.key(0, wL=1.0, elbowL=[-.35, .75, -.55]); c.T["handRw"].k.clear(); c.T["handRw"].dense(ts, hr); c.key(0, wR=1.0, elbowR=[-.2, -.75, -.60])
    if back is not None: back(c)
    r = c.evaluate(ts); n = np.zeros(k.n) if warm is None else warm
    if ham: k.prop("hammer", r["handL"], M=M if ham is True else ham(r, M), name="hammer")
    kw = dict(alive=np.clip(n, 0, 1), beat=np.clip(n, 0, 1) * beat(F) * .8); return k.done(c, **kw)


# ------------------------------------------------------------------ giving and taking
MZ = 1.33


def give(k, he, hs, w, ws, M, tg, slot, d0, settle=16, start=None, reach=9, away=10):
    """the flower goes from hand ws of w to hand hs of he at frame tg, then into the bunch (slot = (p, d) arrays)"""
    F, ts = k.F, k.ts; d0 = A.unit(np.asarray(d0, float)); ax = A.unit(np.r_[w.T["root"].at(ts[0]) - he.T["root"].at(ts[0]), 0])
    gw, gh = M - d0 * .068 + ax * .012, M + d0 * .068 - ax * .012; sp, sd = slot
    arr = u_(F, tg - reach, tg) if start is None else np.ones(k.n); go = u_(F, tg + 3, tg + 3 + settle); sg = 1 if hs == "L" else -1
    rest = sp + sd * .02; free = (np.ones(k.n) if start is not None else u_(F, tg - reach - 6, tg)) * (1 - u_(F, tg + 7 + settle, tg + 19 + settle)); arr = np.ones(k.n); over = Z * .20 * (0 if start is not None else 1 - u_(F, tg - reach - 6, tg))[:, None] if start is None else 0 * Z        # his free hand hangs at his side before and after
    h = rest + (gh - rest) * (arr * (1 - go))[:, None] + Z * (.05 * np.sin(np.pi * arr) + .05 * np.sin(np.pi * go))[:, None] + over
    r0 = he.evaluate(ts); out = r0["S"] + r0["fb"] * .20 + r0["lb"] * (.25 * sg) + Z * -.36; bk = u_(F, tg + 1 + settle, tg + 12 + settle); h = h + (out - h) * bk[:, None] + (Z * .07 + r0["fb"] * .05) * np.sin(np.pi * bk)[:, None]
    he.T["hand" + hs + "w"].k.clear(); he.T["hand" + hs + "w"].dense(ts, h); he.T["w" + hs].k.clear(); he.T["w" + hs].dense(ts, free); he.key(0, **{"hand" + hs: REST["hand" + hs], "elbow" + hs: [-.35, .62 * sg, -.75]})
    w.T["hand" + ws + "w"].k.clear(); w.T["hand" + ws + "w"].key(0, gw); w.T["w" + ws].k.clear(); w.T["w" + ws].dense(ts, 1 - u_(F, tg + 1, tg + 1 + away)); sg = 1 if ws == "L" else -1; w.key(0, **{"elbow" + ws: [-.3, .6 * sg, -.7]})
    hw, hh = w.evaluate(ts)["hand" + ws], he.evaluate(ts)["hand" + hs]
    pre = hw + d0 * .068 - ax * .012; post0 = hh - d0 * .068 + ax * .012; e = go[:, None]; dd = A.unit(d0 * (1 - e) + sd * e); post = post0 * (1 - e) + sp * e
    p = np.where((F < tg)[:, None], pre, post); return k.prop("flower", p, d=dd, hint=(0, -1, .25))


def hero(k, x, y, yaw, keys, hold, n0):
    """the owner of the heart, with n0 flowers in the arm `hold`"""
    he = k.char("he", x, y, yaw); he.feet_at(0, x, y, yaw, width=.105)
    for f, kw in keys:
        he.key(k.T(f), **kw)
    near = max((np.exp(-((k.F - m) / 6.5) ** 2) for m in (27, 102, 134, 184)), key=lambda v: v.max())        # it comes in to meet the new flower
    base, sl = slots(he.evaluate(k.ts), (5.6 - 2.4 * near) * (1 if hold == "L" else -1), fwd=.04 + .10 * near[:, None], low=-.42 + .11 * near[:, None]); he.T["hand" + hold + "w"].dense(k.ts, base); he.T["w" + hold].k.clear(); he.T["w" + hold].dense(k.ts, np.ones(k.n) if n0 else u_(k.F, 8, 24)); he.key(0, **{"hand" + hold: REST["hand" + hold], "elbow" + hold: [-.75, .62 * (1 if hold == "L" else -1), -.75]})
    for i in range(n0):
        k.prop("flower", sl[i][0], d=sl[i][1])
    return he, sl


def jolt(F, t, a=1.0, w=(4, 12)):
    return a * np.where(F < t - 1, 0, bump(F, t - 1, t - 1 + w[0], t - 1 + w[0] + w[1]))


def add(c, k, **kw):
    """lay a movement on top of what is keyed"""
    for nm, v in kw.items():
        b = c.T[nm].sample(k.ts); v = np.asarray(v, float); c.T[nm].k.clear(); c.T[nm].dense(k.ts, b + (v[:, None] if v.ndim == 1 else v))


def bow(w, T, f0, f1, f2, f3, deep=44):
    """down between f0 and f1, stays till f2, up again at f3"""
    for f, l, h, hh, ho in ((f0, 4, 6, .915, 0), (f1, deep, 26, .895, -.06), (f2, deep, 26, .895, -.06), (f3, 2, 0, .915, 0)):
        w.key(T(f), lean=l, head_p=h, hip_h=hh, hip_off=[ho, 0, 0])


def barge(w, T, t0, t1, side, x=X, y=Y, d=.95, dy=.17):
    """leaves straight past him, shoulder first"""
    w.walk(T(t0), T(t1), [(x + side * d, y - dy), (x + side * .50, y + .40), (x - side * .02, y + .545), (x - side * 1.9, y + .42)], step=.55, lift=.07, lean=-1, arm_swing=30, settle=.1, first="L" if side > 0 else "R"); H.unwrap_feet(w); soften(w, T, t0, t1)


def soften(w, T, f0, f1, sg=3.0):
    """arms and chest ease into the walk instead of starting on one frame"""
    from scipy.ndimage import gaussian_filter1d
    tt = np.arange(T(f0) - .5, T(f1) + .5, 1 / 30); mix = np.clip((tt - T(f0) + .1) * 5, 0, 1)
    for nm in ("handL", "handR", "twist", "lean", "side", "head_p"):
        tr = w.T[nm]; r = tr.sample(tt); v = gaussian_filter1d(r, sg, axis=0, mode="nearest"); m = mix.reshape((-1,) + (1,) * (r.ndim - 1)); tr.clear(tt[0], tt[-1]); tr.dense(tt, r * (1 - m) + v * m)


def crack_fx(k, he, hits, away):
    r = he.evaluate(k.ts); set_heart(k, hits)
    for h in hits:
        i = int(np.clip(h - k.F[0], 0, k.n - 1)); p = r["P"][i] + r["sp"][i] * (A.LS * .76 - .06) + r["fb"][i] * (A.R_TORSO + .035); k.shards(h, p, r["fb"][i] * .8 + np.asarray(away, float) * .5, int(h))


DV = .95                                               # how far away a visitor bows
D0 = np.array([.10, -.18, 1.0])


# ------------------------------------------------------------------ shots 1 and 8: same frame, before and after
CAM18 = [(0, (X + .35, Y - .05, 1.49), 575, 9, 1.5)]
HY = -54


def visitor(k, name, side, yaw=None, d=DV, dy=.17):
    x, y = X + side * d, Y - dy; yaw = yaw_to((x, y), HERO) if yaw is None else yaw; yaw = yaw % 360 if side > 0 else yaw
    w = k.char(name, x, y, yaw); w.feet_at(0, x, y, yaw, width=.10); w.key(0, **REST); return w


def dead(k, **kw):
    return dict(alive=np.zeros(k.n), beat=np.zeros(k.n), **kw)


MEET = np.array([X + .40, Y - .24, 1.30])


def shot1():
    k = Take(1); F, T = k.F, k.T
    he, sl = hero(k, X, Y, HY, [(1, dict(lean=7, head_p=16, head_y=26, twist=4)), (13, dict(lean=7, head_p=17, head_y=26, twist=4)), (26, dict(lean=5, head_p=22, head_y=6, twist=0)), (37, dict(lean=5, head_p=14, head_y=16)), (45, dict(lean=6, head_p=30, head_y=0)), (60, dict(lean=8, head_p=34, head_y=0))], "R", 0)
    add(he, k, hip_off=np.stack([jolt(F, 39, -.045), jolt(F, 39, -.03), 0 * F], -1), twist=jolt(F, 39, -17), side=jolt(F, 39, -5))
    w = visitor(k, "v1", 1); bow(w, T, -20, -9, 12, 24); barge(w, T, 22, 76, 1)
    give(k, he, "L", w, "R", MEET, 12, sl[0], D0, start=1, settle=14)
    crack_fx(k, he, HIT[:1], (-.3, -.6, 0)); one = np.ones(k.n); lights(k, (X + .3, Y - .1), warm=1.0, cool=.35)
    k.done(he, alive=one, beat=beat(F - 1) * .8); k.done(w, **dead(k))
    # behind them: the gate comes away in someone's hands
    sq = curve([(1, 0), (15, .10), (21, .0)], F); G0, G1 = 46, 62
    def ks(c):                                         # stands, pulls, looks round; then steps forward and goes down on one knee
        p0 = np.array(MEND[:2]); dn = u_(F, G0 + 1, G1); [c.T[q].k.clear() for q in ("lean", "head_p", "head_y", "hip_h", "footL", "footR", "fpitchL", "root")]
        for f, l, p, y_ in ((1, 9, 16, 6), (14, 13, 18, 6), (25, -4, 8, 4), (32, -2, 26, 6), (42, 4, 32, 6), (54, 17, 24, 8), (62, 15, 15, 10)): c.key(T(f), lean=l, head_p=p, head_y=y_)
        c.T["breathe"].k.clear(); c.T["breathe"].dense(k.ts, 1 - dn)
        h = A.STAND_H + (.50 - A.STAND_H) * sq; c.T["hip_h"].dense(k.ts, h + (KNEEL["hip"] - h) * dn); c.T["root"].dense(k.ts, p0 + (KN - p0) * u_(F, G0, G1 - 4)[:, None])
        c.T["hip_off"].dense(k.ts, np.stack([-.13 * sq, 0 * sq, 0 * sq], -1))
        for sd, t0, t1, to, z1, p1 in (("R", G0, G0 + 8, KN + FW * KNEEL["front"] - LV * .10, A.ANK, 0), ("L", G0 + 6, G0 + 13, KN + FW * KNEEL["back"] + LV * .085, KNEEL["heel"], KNEEL["toe"])):
            fr = p0 + LV * (.12 if sd == "L" else -.12); u = u_(F, t0, t1); c.T["foot" + sd].k.clear(); c.T["foot" + sd].dense(k.ts, np.c_[fr + (to - fr) * u[:, None], g + A.ANK + (z1 - A.ANK) * u + .06 * np.sin(np.pi * u)]); c.T["fpitch" + sd].k.clear(); c.T["fpitch" + sd].dense(k.ts, p1 * u)
    def bk(c):
        top = np.array([gate_pose(f)[0] + gate_pose(f)[1] @ np.array([.62, -.05, .98]) for f in F]); a = u_(F, 17, 29)[:, None]; hd = np.array([MEND[0] - .08, MEND[1] - .20, 1.95]); up = u_(F, 30, 40)[:, None] * (1 - u_(F, 48, 58))[:, None]; e = u_(F, 47, 61)[:, None]
        away = np.array([3.45, 2.16, 1.30]); t2 = top + np.array([-.16, 0, 0]); aw = np.array([3.42, 2.44, 1.28])
        for q, old in (("handLw", (top * (1 - a) + away * a) * (1 - up) + hd * up), ("handRw", t2 * (1 - a) + aw * a)):
            nw = c.T[q].sample(k.ts); c.T[q].k.clear(); c.T[q].dense(k.ts, old * (1 - e) + nw * e)
        for q, sg in (("elbowL", 1), ("elbowR", -1)): v = c.T[q].at(0).copy(); c.T[q].k.clear(); c.T[q].dense(k.ts, np.array([-.1, .7 * sg, -.6]) * (1 - e) + v * e)
    mender(k, pick=4, keys=ks, back=bk, ham=False)
    return k.finish(k.camera(CAM18, focus=np.tile([X + .3, Y - .1, 1.5], (k.n, 1)), fstop=.8), win=.9, wstep=7.0)


def shot8():
    """the first flower the owner gives"""
    k = Take(12); F, T = k.F, k.T; x, y = X, Y
    he = k.char("he", x, y, HY); he.feet_at(0, x, y, HY, width=.105)
    for f, l, hp, hy, hh, ho in ((742, 40, 20, 0, .52, -.15), (746, 39, 20, 2, .54, -.15), (766, 7, 10, 24, .915, 0), (782, 7, 14, 26, .915, 0), (800, 7, 16, 26, .915, 0), (810, 7, 16, 26, .915, 0)):
        he.key(T(f), lean=l, head_p=hp, head_y=hy, hip_h=hh, hip_off=[ho, 0, 0], twist=4)
    M = MEET; d0 = A.unit(D0); w = visitor(k, "friend", 1)
    for f, l, hp in ((742, 6, 22), (764, 5, 10), (784, 6, 12), (796, 17, 18), (810, 26, 22)):
        w.key(T(f), lean=l, head_p=hp, hip_h=.915)
    ax = np.array([1.0, 0, 0]); gh = M + d0 * .068 - ax * .012; gw = M - d0 * .068 + ax * .012
    low = np.array([x + .36, y - .26, g + .34]); a = u_(F, 742, 770)[:, None]; hp_ = low + (gh - low) * a + np.array([0, -.04, 0]) * np.sin(np.pi * a)
    he.T["handLw"].dense(k.ts, hp_); he.key(0, wL=1.0, elbowL=[-.35, .62, -.75]); he.key(T(742), handR=[.10, -.17, -.50]); he.key(T(765), handR=REST["handR"])
    w.T["handRw"].key(0, gw); w.T["wR"].dense(k.ts, u_(F, 782, 804)); w.key(0, elbowR=[-.3, -.6, -.7]); w.key(T(742), handR=[.25, .03, -.13]); w.key(T(812), handR=[.25, .03, -.13])
    hh = he.evaluate(k.ts)["handL"]; e = u_(F, 745, 765)[:, None]; dd = A.unit(np.array([.55, -.45, .75]) * (1 - e) + d0 * e); k.prop("flower", hh - dd * .068 + ax * .012, d=dd, hint=(0, -1, .25)); k.pile(98)
    set_heart(k, []); k.heal = np.ones(k.n); one = np.ones(k.n); BT = beat(F - 810); lights(k, (X + .3, Y - .1), warm=1.0, cool=.35); rw = w.evaluate(k.ts)
    k.prop("hammer", rw["handL"], d=np.tile([-.35, -.10, -.95], (k.n, 1)), hint=(-.9, 0, .3), name="hammer")
    k.done(he, alive=one, beat=BT * .8); k.done(w, alive=one, beat=np.roll(BT, 4) * .8)
    return k.finish(k.camera(CAM18, focus=np.tile([X + .3, Y - .1, 1.5], (k.n, 1)), fstop=.8), win=.9, wstep=7.0)


# ------------------------------------------------------------------ shot 2: three quick visits
def visit_a():
    """from the left: walks into the heart, jumps back, bows, hands over a flower"""
    k = Take(2); F, T = k.F, k.T
    he, sl = hero(k, X, Y, -122, [(61, dict(lean=5, head_p=6, head_y=-30, twist=0)), (74, dict(lean=6, head_p=32, head_y=-6)), (82, dict(lean=6, head_p=14, head_y=-26)), (110, dict(lean=7, head_p=20, head_y=-24))], "L", 1)
    add(he, k, hip_off=np.stack([jolt(F, 65, -.07), 0 * F, 0 * F], -1), lean=jolt(F, 65, -9), twist=jolt(F, 65, 9))
    x0, y0 = X - .62, Y - .17; w = visitor(k, "v2", -1, d=.62)
    for f, l, hp, hy, tw in ((61, 7, -4, 34, -12), (65, 13, -2, 30, -20), (70, -5, 12, 0, 0), (76, 0, 20, 0, 0)): w.key(T(f), lean=l, head_p=hp, head_y=hy, twist=tw)
    yw = w.T["yaw"].at(0)[0]; r = np.array([math.cos(math.radians(yw)), math.sin(math.radians(yw))]); lv = np.array([-r[1], r[0]]); c0, c1 = np.array([x0, y0]), np.array([X - DV, Y - .17])
    H.foot_step(w, "R", T(66), T(72.5), c1 + (c0 - c1) * .25 - lv * .10, yw); H.foot_step(w, "L", T(70), T(76.5), c1 + lv * .10, yw); H.foot_step(w, "R", T(75), T(80), c1 - lv * .10, yw)
    w.T["root"].k.clear(); w.T["root"].dense(k.ts, c0 + (c1 - c0) * u_(F, 65, 78)[:, None]); bow(w, T, 75, 83, 89, 101)
    w.key(T(61), handL=[.20, .05, -.20], handR=[.03, -.17, -.55]); w.key(T(65), handL=[.27, .02, -.17]); w.key(T(70), handL=[.22, .20, .02], handR=[.20, -.20, -.02]); w.key(T(78), handL=[.10, .17, -.45], handR=[.18, -.10, -.35])
    soften(w, T, 61, 112, 1.6); m = np.array([X - .40, Y - .24, 1.30]); fl = give(k, he, "R", w, "L", m, 88, sl[1], D0 * [-1, 1, 1], settle=13, reach=8, away=9); w.T["wL"].k.clear(); w.T["wL"].dense(k.ts, bump(F, 74, 82, 90) if False else u_(F, 72, 82) * (1 - u_(F, 89, 99)))
    hw = w.evaluate(k.ts)["handL"]; d0 = A.unit(D0 * [-1, 1, 1]); m_ = F < 88; fl["p"][m_] = (hw + d0 * .068)[m_]; fl["vis"] = F >= 61
    H.pivot(w, T(100), T(110), 176, maxstep=100); H.unwrap_feet(w)
    crack_fx(k, he, HIT[1:2], (.4, -.7, 0)); lights(k, (X - .3, Y - .1), warm=1.0, cool=.35, side=-1); one = np.ones(k.n)
    k.done(he, alive=one, beat=beat(F - 1) * .8); k.done(w, **dead(k)); mender(k, taps=(), pick=4)
    return k.finish(k.camera([(61, (X - .36, Y - .05, 1.48), 600, 17, 4), (110, (X - .36, Y - .05, 1.48), 612, 17, 4)], focus=np.tile([X - .2, Y - .1, 1.5], (k.n, 1)), fstop=.7), win=.88, wstep=9.0)


def visit_b():
    """from the right: bows, gives, then pats the heart goodbye"""
    k = Take(3); F, T = k.F, k.T; D = .85
    he, sl = hero(k, X, Y, -62, [(111, dict(lean=7, head_p=16, head_y=26, twist=3)), (124, dict(lean=6, head_p=22, head_y=10)), (133, dict(lean=5, head_p=10, head_y=26)), (145, dict(lean=7, head_p=32, head_y=0)), (160, dict(lean=9, head_p=35, head_y=0))], "R", 2)
    add(he, k, hip_off=np.stack([jolt(F, 138, -.05), 0 * F, 0 * F], -1), lean=jolt(F, 138, -8), twist=jolt(F, 138, -7))
    w = visitor(k, "v3", 1, d=D); bow(w, T, 90, 100, 121, 130, 42)
    for f, l, hp, tw in ((130, 3, 6, 0), (138, 21, 10, 20), (142, 21, 10, 20), (154, 2, -4, 0)): w.key(T(f), lean=l, head_p=hp, twist=tw)
    give(k, he, "L", w, "R", MEET + [-.02, 0, 0], 121, sl[2], D0, start=1, settle=12, away=6)
    r = he.evaluate(k.ts); hp = r["P"] + r["sp"] * (A.LS * .76 - .06) + r["fb"] * (A.R_TORSO + .10) + np.array([.02, 0, 0]); lo = w.T["handRw"].at(0).copy(); mid = lo + np.array([.16, .02, -.22]); q1, q2 = u_(F, 122, 135)[:, None], u_(F, 125, 138)[:, None]
    w.T["handRw"].k.clear(); w.T["handRw"].dense(k.ts, (lo + (mid - lo) * q1) * (1 - q2) + hp * q2); w.T["wR"].k.clear(); w.T["wR"].dense(k.ts, 1 - u_(F, 139, 166))
    H.pivot(w, T(145), T(155), 6, maxstep=100, direction=1); w.walk(T(155), T(187), [(X + D, Y - .17), (X + D + 2.2, Y - .1)], step=.55, lift=.07, lean=-2, arm_swing=32, settle=.1); H.unwrap_feet(w); soften(w, T, 150, 187)
    crack_fx(k, he, HIT[2:3], (-.4, -.6, 0)); lights(k, (X + .3, Y - .1), warm=.9, cool=.35, side=1); one = np.ones(k.n)
    k.done(he, alive=one * .97, beat=beat(F - 1) * .7); k.done(w, **dead(k)); mender(k, taps=(118, 131, 144, 157), pick=2)
    return k.finish(k.camera([(111, (X + .34, Y - .05, 1.47), 606, 20, -2), (160, (X + .34, Y - .05, 1.47), 618, 20, -2)], focus=np.tile([X + .2, Y - .1, 1.5], (k.n, 1)), fstop=.7), win=.86, wstep=11.0)


def visit_c():
    """from the left, closer: gives without looking and shoulders past"""
    k = Take(4); F, T = k.F, k.T
    he, sl = hero(k, X, Y, -124, [(161, dict(lean=9, head_p=20, head_y=-24, twist=0)), (174, dict(lean=9, head_p=26, head_y=-10)), (190, dict(lean=8, head_p=16, head_y=-20)), (201, dict(lean=10, head_p=34, head_y=0)), (210, dict(lean=11, head_p=36, head_y=0))], "L", 3)
    add(he, k, hip_off=np.stack([jolt(F, 196, -.03), jolt(F, 196, .05), 0 * F], -1), twist=jolt(F, 196, 20), side=jolt(F, 196, 6))
    w = visitor(k, "v4", -1); bow(w, T, 140, 150, 171, 181, 36); barge(w, T, 179, 233, -1)
    give(k, he, "R", w, "L", np.array([X - .40, Y - .24, 1.30]), 171, sl[3], D0 * [-1, 1, 1], start=1, settle=12, away=13)
    crack_fx(k, he, HIT[3:4], (.3, -.7, 0)); lights(k, (X - .3, Y - .1), warm=.8, cool=.35, side=-1); one = np.ones(k.n)
    k.done(he, alive=one * .92, beat=beat(F - 1) * .6); k.done(w, **dead(k)); mender(k, taps=(186, 199), pick=2)
    return k.finish(k.camera([(161, (X - .30, Y, 1.50), 660, 10, -5), (210, (X - .27, Y, 1.50), 675, 10, -5)], focus=np.tile([X - .2, Y - .1, 1.5], (k.n, 1)), fstop=.7), win=.84, wstep=13.0)


# ------------------------------------------------------------------ shot 3: time-lapse
def shot3():
    k = Take(5); F, T = k.F, k.T; x, y = HERO; rng = np.random.default_rng(12)
    ks = [(f, dict(lean=l, head_p=p, hip_h=h)) for f, l, p, h in ((211, 9, 16, .920), (270, 10, 18, .918), (330, 12, 25, .914), (380, 14, 31, .908), (420, 15, 34, .905))] + [(f, dict(head_y=h)) for f, h in ((211, 0), (222, 22), (240, 20), (254, -20), (275, -18), (292, 10), (330, 0), (420, 0))]
    he = k.char("he", x, y, -88); he.feet_at(0, x, y, -88, width=.105); [he.key(T(f), **kw) for f, kw in ks]
    r = he.evaluate(k.ts); base, sl = slots(r, SIDE); lb = r["lb"]
    for sd, sg in (("L", 1), ("R", -1)):
        he.T["hand" + sd + "w"].dense(k.ts, base); he.key(0, **({"wL": 1.0, "elbowL": [-.45, .62, -.75]} if sg > 0 else {"wR": 0.0, "handR": REST["handR"]}))
    cold = curve([(232, 1.9), (396, -.12)], F); life = curve([(226, 1), (392, 0)], F, A.sstep); set_heart(k, []); k.flash = .35 * sum(np.where(F < t, 0, np.exp(-np.clip(F - t, 0, 99) / 2.0)) for t in TAKE) * curve([(211, 1), (300, .35), (420, .3)], F); k.flash = np.clip(k.flash, 0, 1.2)
    for i in range(4):
        k.prop("flower", sl[i][0], d=sl[i][1])
    for i, t in enumerate(TAKE):                                             # the flower of visitor 5 + i
        n = 4 + i
        if n < NB:
            u = u_(F, t, t + 4)[:, None]; k.prop("flower", sl[n][0] + (1 - u) * Z * .16, d=sl[n][1], vis=F >= t)
        else:
            sp, sd = SPOT[n - NB]; u = np.clip((F - t) / 5.0, 0, 1)[:, None]; d1 = A.unit(np.r_[(sp - np.r_[x, y, 0])[:2] * 1.2, .7]); p0 = base + Z * .16 + r["fb"] * .10; k.prop("flower", p0 + (sp - p0) * np.concatenate([u, u, u ** 2], 1), d=A.unit(d1 * (1 - u) + sd * u), hint=(0, -.2, 1), vis=F >= t)
    k.done(he, alive=curve([(360, 1), (396, 0)], F, A.sstep), chill=cold, beat=curve([(330, 1), (396, 0)], F, A.sstep) * beat(F) * .7)
    SP = 8 / 30.0; lanes = [[] for _ in range(13)]; free = np.full(13, -1e9)
    for i, t in enumerate(TAKE):
        d = -1 if i % 2 else 1; pre, post = 8, 9 + (t < 300) * 2; s = int(np.argmin(free)); pre = max(4.0, t - free[s]) if free[s] > t - pre else pre; free[s] = t + post + .5; lanes[s].append((t, pre, post, d))
    for s, L in enumerate(lanes):
        n = k.n; Z3 = lambda: np.zeros((n, 15, 3)); AC = {q: (Z3(), Z3(), Z3()) for q in (0, -1, 1)}; vis = np.zeros(n, bool); fv = np.zeros(n, bool); fp = np.zeros((n, 3)); FR = {kk: np.zeros((n, 3)) + (np.array([1., 0, 0]) if kk in ("fb", "hf") else np.array([0, 0, 1.0])) for kk in ("P", "C", "S", "H", "sp", "fb", "lb", "hf", "hu")}; HH = .25 / 30
        for t, pre, post, d in L:
            i0, i1 = max(0, math.ceil(t - pre - 211)), min(n - 1, int(t + post - 211))
            if i1 < i0: continue
            idx = np.arange(i0, i1 + 1); far = 1.9 + .5 * rng.uniform(); px = x - d * .50; yb = y + rng.uniform(.62, .95)
            c = A.Character("c", x - d * far, yb, 0 if d > 0 else 180, ground=g, dur=40); c.key(0, **REST); tin, tt, tout = .02, pre * SP, (pre + post) * SP
            c.feet_at(0, x - d * far, yb, 0 if d > 0 else 180); c.walk(tin, tt - .12, [(x - d * far, yb), (px, yb - .25)], step=.72, settle=.05); c.walk(tt + .12, tout + .5, [(px, yb - .25), (x + d * .3, yb + .06), (x + d * (far + .9), yb)], step=.75, settle=.05, lean=0, arm_swing=32)
            sd = "R" if d > 0 else "L"; tp = base[min(max(int(t) - 211, 0), n - 1)] + (np.array([-.36, .10, .08]) if d > 0 else np.array([.07, .02, .10]))
            c.key(0, **{"hand" + sd + "w": tp}); c.key(0, **{"w" + sd: 0.0}); c.key(max(tt - .75, .01), **{"w" + sd: 0.0}); c.key(tt - .05, **{"w" + sd: 1.0}); c.key(tt + .10, **{"w" + sd: 1.0}); c.key(tt + .55, **{"w" + sd: 0.0}); c.key(tt - .05, lean=30, head_p=24); c.key(tt + .12, lean=30, head_p=24); c.key(max(tt - .8, .01), head_p=2); c.key(tt + .7, head_p=0)
            tl = (idx + 211 - t + pre) * SP; al = np.concatenate([tl, tl - HH * 8, tl + HH * 8]); rr = c.evaluate(np.sort(al)); o = np.argsort(np.argsort(al)); a, b, h = B.segs(rr); m = len(idx)
            for q, z in ((0, 0), (-1, 1), (1, 2)):
                e = o[z * m:(z + 1) * m]
                for arr, src in zip(AC[q], (a, b, h)): arr[idx] = src[e]
            e = o[:m]
            for kk in FR: FR[kk][idx] = rr[kk][e]
            vis[idx] = True; fv[idx] = (idx + 211) < t; fp[idx] = rr["hand" + sd][e]
        import stage_v12 as G
        ac = dict(name=f"crowd{s}", a=AC[0][0], b=AC[0][1], h=AC[0][2], prev=AC[-1], next=AC[1], dtv=2 * HH, fr=FR, vis=vis, **dead(k)); G.quats(ac); k.act.append(ac); k.prop("flower", fp + Z * .05, d=(0.05, -.2, 1), vis=fv)
    # behind the crowd: planks go up one by one
    tp = np.arange(216, 420, 11.0); mender(k, taps=tp, pick=[(0, 2), (276, 3)]); lights(k, (x, y), warm=.8 * life, cool=1 - .65 * life, rim=.8, back=.9)
    return k.finish(k.camera([(211, (x - .02, y, 1.42), 565, 7, 2)], focus=np.tile([x, y - .05, 1.5], (k.n, 1)), fstop=.7), win=curve([(211, .85), (420, .5)], F), wstep=(F - 211) / 14.0) | dict(shutter=.24)


# ------------------------------------------------------------------ shot 4: number 99
def shot4():
    k = Take(6); F, T = k.F, k.T; x, y = HERO
    he = k.char("he", x, y, -72); he.feet_at(0, x, y, -72, width=.105)
    for f, l, hp, hy in ((421, 14, 31, 12), (436, 13, 24, 24), (456, 13, 27, 22), (468, 13, 32, 8), (482, 12, 26, 20), (491, 12, 26, 20), (500, 16, 40, 0), (510, 17, 42, 0)):
        he.key(T(f), lean=l, head_p=hp, head_y=hy, hip_h=.906)
    add(he, k, hip_off=np.stack([jolt(F, DROP99, -.05), jolt(F, DROP99, -.045), 0 * F], -1), twist=jolt(F, DROP99, -22), side=jolt(F, DROP99, -6)); r = he.evaluate(k.ts); base, sl = slots(r, SIDE); lb = r["lb"]
    for sd, sg in (("L", 1), ("R", -1)):
        he.T["hand" + sd + "w"].dense(k.ts, base); he.key(0, **({"wL": 1.0, "elbowL": [-.45, .62, -.75]} if sg > 0 else {"wR": 0.0, "handR": REST["handR"]}))
    w = visitor(k, "last", 1); bow(w, T, 414, 435, 457, 472, 52); barge(w, T, 475, 529, 1); w.key(T(475), head_p=-3)
    tgt = sl[NB][0] + sl[NB][1] * .10 + [.05, -.03, .02]; up = w.T["handRw"]; far = tgt + np.array([.22, -.05, .06]); a = u_(F, 434, T99 - 2)[:, None]; up.dense(k.ts, far + (tgt - far) * a); w.T["wR"].dense(k.ts, u_(F, 424, 434) * (1 - u_(F, T99 + 1, 482))); w.key(0, elbowR=[-.3, -.6, -.7]); w.key(T(421), handR=[.20, -.10, -.25]); w.key(T(440), handR=[.20, -.10, -.25]); w.key(T(474), handR=REST["handR"])
    hw = w.evaluate(k.ts)["handR"]; e = u_(F, T99 - 6, T99)[:, None]; dd = A.unit(A.unit(D0) * (1 - e) + sl[NB][1] * e); k.prop("flower", np.where((F < T99)[:, None], (hw + dd * .02) * (1 - e) + sl[NB][0] * e, sl[NB][0]), d=dd)
    for i in range(NB):
        k.prop("flower", sl[i][0], d=sl[i][1])
    k.pile(98 - NB); crack_fx(k, he, [DROP99], (-.3, -.7, 0)); lights(k, (x + .3, y - .1), warm=0, cool=1.0, rim=1.0, back=1.1); k.done(he, **dead(k)); k.done(w, **dead(k)); mender(k, taps=(430, 452, 474, 500), pick=3)
    return k.finish(k.camera([(421, (x + .35, y - .05, 1.47), 572, 8, 1.5), (510, (x + .31, y - .05, 1.47), 585, 8, 1.5)], focus=np.tile([x + .2, y - .1, 1.5], (k.n, 1)), fstop=.7), win=.5, wstep=23.0)


# ------------------------------------------------------------------ shot 5: silence
def shot5():
    k = Take(7); F, T = k.F, k.T; x, y = HERO; he = k.char("he", x, y, -84); he.feet_at(0, x, y, -84, width=.105); LET = 528
    for f, l, hp, hh in ((511, 16, 40, .905), (520, 16, 40, .905), (536, 11, 33, .912), (556, 13, 38, .905), (578, 18, 44, .894), (600, 18, 44, .893)):
        he.key(T(f), lean=l, head_p=hp, hip_h=hh)
    r = he.evaluate(k.ts); base, sl = slots(r, SIDE); lb = r["lb"]; op = u_(F, LET - 8, LET + 6)[:, None]; dn = u_(F, LET + 6, LET + 34)[:, None]
    for sd, sg in (("L", 1), ("R", -1)):
        he.T["hand" + sd + "w"].dense(k.ts, base + lb * .14 * op - Z * .02 * op); he.T["w" + sd].dense(k.ts, (1 - dn[:, 0]) * (sg > 0)); he.key(0, **{"elbow" + sd: [-.45, .62 * sg, -.75], "hand" + sd: REST["hand" + sd]})
    rr = np.random.default_rng(5)
    for i in range(NB + 1):
        t0 = LET - 3 + [0, 2, 1, 4, 3, 6, 5, 7, 9, 8, 11, 10, 14, 12][i] * 1.0; j = int(t0 - 511); p0, dd0 = sl[i][0][j], sl[i][1][j]; sp, sd = SPOT[98 - NB + i]; tl = math.sqrt(2 * max(p0[2] - sp[2], .1) / 9.81) * 30 * 1.12; u = np.clip((F - t0) / tl, 0, 1)
        q = F - t0 - tl; hop = np.where((q > 0) & (q < 6), .022 * np.sin(np.pi * np.clip(q / 6, 0, 1)), 0); p = np.stack([p0[0] + (sp[0] - p0[0]) * u, p0[1] + (sp[1] - p0[1]) * u, p0[2] + (sp[2] - p0[2]) * u ** 2 + hop], -1); d = A.unit(dd0 * (1 - u[:, None]) + sd * u[:, None] + np.array([0, 0, .25]) * np.sin(np.pi * u)[:, None]); m = F < t0; p[m], d[m] = sl[i][0][m], sl[i][1][m]
        hn = A.unit(np.array([0, -1, .15]) * (1 - u[:, None]) + np.array([0, 0, 1.0]) * u[:, None]); k.prop("flower", p, d=d, hint=hn)
    k.pile(98 - NB); set_heart(k, []); lights(k, (x, y), warm=0, cool=.85, rim=.9, back=.5); k.done(he, **dead(k)); mender(k, taps=(), pick=4, at=KN + [.10, 0])
    return k.finish(k.camera([(511, (x - .02, y, 1.42), 565, 10, 4), (600, (x - .02, y, 1.45), 628, 8, 3)], focus=np.tile([x, y - .1, 1.5], (k.n, 1)), fstop=.7), win=.28, wstep=23.0)


# ------------------------------------------------------------------ shot 6: the last nail
def shot6():
    k = Take(8); F, T = k.F, k.T; x, y = HERO
    he = k.char("he", x, y, -118); he.feet_at(0, x, y, -118, width=.105)
    for f, l, hp, hy, tw, hh in ((601, 17, 43, 0, 0, .895), (617, 17, 43, 0, 0, .895), (624, 12, 24, -12, -8, .905), (636, 12, 6, -50, -22, .916), (653, 11, 8, -54, -24, .918), (664, 8, 38, -8, -2, .915), (678, 6, 35, 0, 0, .918), (690, 1, 4, -30, -8, .922), (705, 1, 3, -38, -10, .922)):
        he.key(T(f), lean=l, head_p=hp, head_y=hy, twist=tw, hip_h=hh)
    H.pivot(he, T(622), T(634), -162, width=.105, maxstep=100); H.pivot(he, T(655), T(667), -112, width=.105, maxstep=100); H.unwrap_feet(he)
    he.key(0, **REST); he.key(T(660), handL=REST["handL"]); he.key(T(668), handL=[.23, .24, -.36]); he.key(T(677), handL=[.20, .03, -.25], elbowL=[0, .8, -.6]); k.pile(99)
    wave = curve([(WARM + 2, -.12), (674, .35), (690, 2.2), (705, 2.2)], F, A.sstep); hb = curve([(WARM, 0), (669, 1.6), (677, 1.0), (705, 1)], F, A.sstep); BT = beat(F - 665)
    set_heart(k, []); k.heal = curve([(WARM - 4, 0), (676, 1), (705, 1)], F, A.sstep); k.done(he, alive=np.clip(hb, 0, 1), chill=wave, beat=hb * BT * .8)
    wm = curve([(672, 0), (690, 1), (705, 1)], F, A.sstep); K8 = KN + [.10, 0]; UP = K8 + FW * .34; END = K8 + FW * .06
    def ks(c):                                         # weight on to the front foot, up, the back foot comes beside it, one step back
        [c.T[q].k.clear() for q in ("lean", "head_p", "head_y", "hip_h", "footL", "footR", "fpitchL", "root")]
        for f, hp, hy in ((601, 15, 10), (644, 15, 10), (660, 18, 8), (672, 20, 8), (688, 4, 62), (705, 6, 66)): c.key(T(f), head_p=hp, head_y=hy)
        for f, l in ((601, 15), (644, 15), (653, 24), (660, 17), (668, 5), (676, 3), (705, 4)): c.key(T(f), lean=l)
        c.T["hip_h"].dense(k.ts, KNEEL["hip"] + (A.STAND_H - KNEEL["hip"]) * u_(F, 648, 668)); c.T["root"].dense(k.ts, K8 + (UP - K8) * u_(F, 645, 665)[:, None] + (END - UP) * u_(F, 669, 687)[:, None])
        fL, fR = K8 + FW * KNEEL["back"] + LV * .085, K8 + FW * KNEEL["front"] - LV * .10; mL, eL, eR = UP + FW * .02 + LV * .11, END + LV * .11, END - LV * .10
        a1, a2 = u_(F, 655, 666), u_(F, 669, 678); b1 = u_(F, 677, 686); hl = u_(F, 648, 656)
        c.T["footL"].dense(k.ts, np.c_[fL + (mL - fL) * a1[:, None] + (eL - mL) * a2[:, None], g + KNEEL["heel"] + (A.ANK - KNEEL["heel"]) * a1 + .05 * np.sin(np.pi * a1) + .05 * np.sin(np.pi * a2)]); c.T["fpitchL"].dense(k.ts, KNEEL["toe"] * (1 - a1))
        c.T["footR"].dense(k.ts, np.c_[fR + (eR - fR) * b1[:, None], g + A.ANK + .05 * np.sin(np.pi * b1)])
    def bk(c):
        c.T["wL"].k.clear(); c.T["wR"].k.clear(); c.T["wL"].dense(k.ts, 1 - u_(F, 644, 660)); c.T["wR"].dense(k.ts, 1 - u_(F, 646, 658)); c.key(0, handL=[.10, .24, -.52], handR=REST["handR"]); e = u_(F, 643, 651)[:, None]; c.T["elbowR"].k.clear(); c.T["elbowR"].dense(k.ts, np.array([-.2, -.75, -.6]) * (1 - e) + np.array([-.62, -.15, -.80]) * e)
    dn = u_(F, 644, 660); mender(k, taps=(618, 630, FULL), pick=4, at=K8, keys=ks, back=bk, warm=wm, ham=lambda r, M: turn(M, mat(r["fb"] * .45 + r["lb"] * .12 - Z * .88, r["fb"] * .88 + Z * .45), dn))
    wk = curve([(FULL, 0), (656, .3), (676, 1), (705, 1)], F, A.sstep); lights(k, (x, y), warm=wk, cool=1 - .7 * wk, rim=.9, back=.6)
    k.lights.append(dict(loc=(2.3, 1.2, 2.9), aim=(3.2, GY, .8), col=(1.0, .80, .58), e=25, size=.6, k=curve([(612, .15), (634, .55), (FULL, .8), (656, 1), (705, 1)], F), only="gate"))
    he_f, ga = np.array([x, y - .1, 1.5]), np.array([3.25, 2.6, .95]); fc = curve([(601, he_f), (627, he_f), (639, ga), (654, ga), (664, he_f), (705, he_f)], F)
    return k.finish(k.camera([(601, (x - .10, y, 1.45), 640, 0, 2.5), (616, (x - .12, y, 1.45), 640, 0, 2.5), (642, (x - .47, y + .1, 1.41), 575, -7, 2), (656, (x - .47, y + .1, 1.41), 575, -7, 2), (672, (x - .42, y, 1.44), 592, -7, 2), (705, (x - .42, y, 1.44), 602, -7, 2)], focus=fc, fstop=curve([(601, .7), (627, 1.2), (654, 1.6), (668, 3.2), (705, 3.2)], F)), win=curve([(601, .3), (660, .3), (690, .8)], F), wstep=23.0)


# ------------------------------------------------------------------ shot 7: it was there all along
FLASH = {9: (3, 126), 10: (5, 230), 11: (6, 470)}


def flash(u):
    src, f0 = FLASH[u]; sh = dict(unit(src)); sh["off"] = f0 - RANGE[src][0]; n = sh["n"]
    sh["lights"] = [dict(L, e=L["e"] * .5) for L in sh["lights"]] + [dict(loc=(2.7, 1.1, 2.6), aim=(3.45, 2.5, .8), col=(1.0, .86, .70), e=42, size=.4, k=np.ones(n), only="gate")]
    c = dict(sh["cam"]); m = next(a for a in sh["actors"] if a["name"] == "mender"); c["focus"] = np.linalg.norm(c["loc"] - m["fr"]["C"], axis=1); c["fstop"] = np.full(n, 2.8); sh["cam"] = c; sh["flash"] = sh["flash"]; sh["memory"] = 1; sh["src"] = src; return sh


def covered(sh, i):
    """share of the quiet one hidden behind other people at sample i"""
    fr = next(a for a in sh["actors"] if a["name"] == "mender"); P0 = np.concatenate([fr["a"][i], fr["b"][i], (fr["a"][i] + fr["b"][i]) / 2]); w = np.tile(B.R0, 3) ** 2; hid = np.zeros(len(P0), bool); c = sh["cam"]["loc"][i]; d = P0 - c; L = np.linalg.norm(d, axis=1, keepdims=True); d = d / L
    for p in range(len(P0)):
        u = project(sh, i, P0[p]); hid[p] |= not 0 < u[0] < 1080
    for ac in sh["actors"]:
        if ac is fr or ("vis" in ac and not ac["vis"][i]): continue
        for u in np.linspace(0, 1, 6):
            q = ac["a"][i] + (ac["b"][i] - ac["a"][i]) * u - c; t = d @ q.T; dist = np.sqrt(np.maximum((q ** 2).sum(1)[None] - t ** 2, 0)); hid |= ((dist < B.R0[None]) & (t < L) & (t > 0)).any(1)
    return float((w * hid).sum() / w.sum())


UNITS = {1: shot1, 2: visit_a, 3: visit_b, 4: visit_c, 5: shot3, 6: shot4, 7: shot5, 8: shot6, 9: lambda: flash(9), 10: lambda: flash(10), 11: lambda: flash(11), 12: shot8}


@functools.lru_cache(None)
def unit(u):
    return UNITS[u]()
