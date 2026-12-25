"""Film 5: How many people watch before one helps?  Choreography, cameras and light of every shot.
unit(k) -> dict for film5_stage.Stage5.begin()/frame().  Frame numbers are the film's (1-810)."""
import math, functools
import numpy as np
import anim as A, body_v12 as B
from v12_fake_friends import curve, beat, u_, bump, REST, yaw_to, WARM_KEY, COOL_KEY, RIM

g = 0.15
Z = np.array([0, 0, 1.0])
RANGE = {1: (1, 72), 2: (73, 118), 3: (119, 164), 4: (165, 210), 5: (211, 420), 6: (421, 510), 7: (511, 585), 8: (586, 625), 13: (626, 705),
         9: (706, 717), 10: (718, 729), 11: (730, 741), 12: (742, 810)}
SIT, SYAW = np.array([.70, 1.55]), -50.0                 # the cardboard
WY = 0.86                                                # the walker's line
V, RA, TW = 1.32, .40, -10 / 30.0                        # walking speed, start-up time, moment the walk starts (film time)
X1 = 1.45                                                # where the walker is on frame 1
HE, HYAW = np.array([3.60, 1.15]), -45.0                 # where he ends up on the ground
D0 = np.array([math.cos(math.radians(HYAW)), math.sin(math.radians(HYAW))]); L0 = np.array([-D0[1], D0[0]])
HELPED = 664
GRIP = 0.17                                              # second hand on the umbrella, up the shaft


class Fig(A.Character):
    """the same skeleton, but the body may lie down: chest frame turns rigidly with the spine, knees can be sent up"""

    def __init__(self, *a, **k):
        super().__init__(*a, **k); self.T["kupL"] = A.Track(0.0); self.T["kupR"] = A.Track(0.0); self.T["roll"] = A.Track(0.0)

    def re(self, name, keys):
        """replace a stretch of one track (a walk has filled it with its own keys)"""
        self.T[name].clear(keys[0][0] / 30.0 - 1e-3, keys[-1][0] / 30.0 + 1e-3); [self.T[name].key(f / 30.0, v) for f, v in keys]; return self

    def smooth(self, names, f0, f1, sg):
        """round off a stretch of tracks, blended in and out over four frames"""
        from scipy.ndimage import gaussian_filter1d
        F = np.arange(f0, f1 + 1.0); m = np.clip(np.minimum(F - f0, f1 - F) / 4, 0, 1)
        for nm in names:
            r = self.T[nm].sample(np.arange(f0 - 12, f1 + 13.0) / 30); v = gaussian_filter1d(r, sg, axis=0, mode="nearest")[12:-12]; w = m.reshape((-1,) + (1,) * (r.ndim - 1)); self.T[nm].clear(f0 / 30 - 1e-3, f1 / 30 + 1e-3); self.T[nm].dense(F / 30, r[12:-12] * (1 - w) + v * w)

    def within(self, sd, ts, frac=.975, until=None):
        """a held-out hand never asks for more than the arm is long"""
        for _ in range(2):
            r = self.evaluate(ts); S_ = r["sho" + sd]; d = r["T"]["hand" + sd + "w"] - S_; L = np.linalg.norm(d, axis=1, keepdims=True); fr = frac if until is None else (frac + (.999 - frac) * u_(ts * 30, until, until + 12))[:, None]; k = np.minimum(1, fr * (A.UA + A.FA) / L); tr = self.T["hand" + sd + "w"]; tr.k.clear(); tr.dense(ts, S_ + d * k)

    def _solve(self, ts, T, P, f, l, u, breath):
        n = len(ts); R = A.rot_axis; lean = np.radians(T["lean"][:, 0]) + np.radians(.6) * breath; side = np.radians(T["side"][:, 0]); tw = np.radians(T["twist"][:, 0])
        sp = R(R(u, l, lean), f, -side); fb = R(R(f, l, lean), f, -side); fb = A.unit(R(fb, sp, tw)); lb = np.cross(sp, fb); C = P + sp * A.LS; S = C - sp * .06
        hp, hy, hr = (np.radians(T[k][:, 0]) for k in ("head_p", "head_y", "head_r"))
        hu = R(sp, lb, hp * .35); hf = R(R(fb, sp, hy), lb, hp); hu = R(hu, A.unit(hf), -hr); H = C + A.unit(hu) * A.NECK; res = {}
        for sd, sg in (("L", 1), ("R", -1)):
            hip = P + l * (A.HIP_W * sg); F = T["foot" + sd]; fy = np.radians(T["fyaw" + sd][:, 0]); ff = np.stack([np.cos(fy), np.sin(fy), np.zeros(n)], -1)
            pole = A.unit(ff * .7 + f * .6 + l * .12 * sg + u * T["kup" + sd][:, :1]); K, Fe, rr = A.two_bone(hip, F, A.TH, A.SH, pole)
            res["hip" + sd], res["knee" + sd], res["ankle" + sd], res["legreach" + sd], res["ffwd" + sd] = hip, K, Fe, rr, ff
            sh = S + lb * (A.SHO_W * sg); loc = T["hand" + sd]; w = np.clip(T["w" + sd][:, :1], 0, 1); tgt = (S + fb * loc[:, :1] + lb * loc[:, 1:2] + sp * loc[:, 2:3]) * (1 - w) + T["hand" + sd + "w"] * w
            ep = T["elbow" + sd]; E, Hn, ar = A.two_bone(sh, tgt, A.UA, A.FA, A.unit(fb * ep[:, :1] + lb * ep[:, 1:2] + sp * ep[:, 2:3]))
            res["sho" + sd], res["elbow" + sd], res["hand" + sd], res["armreach" + sd], res["handtgt" + sd] = sh, E, Hn, ar, tgt
        res.update(P=P, C=C, S=S, H=H, sp=sp, fb=fb, lb=lb, hf=A.unit(hf), hu=A.unit(hu)); return res


class Take:
    def __init__(self, u):
        self.u, self.sub = u, 1; f0, f1 = RANGE[u]; self.n = f1 - f0 + 1; self.F = f0 + np.arange(self.n, dtype=float); self.ts = self.F / 30.0
        self.act, self.phones, self.lights, self.umb, self.sheets, self.stack = [], [], [], None, None, None

    T = staticmethod(lambda f: f / 30.0)

    def char(self, name, x, y, yaw):
        c = Fig(name, x, y, yaw, ground=g, dur=40); c.key(-60, breathe=1.0); return c

    def done(self, c, **k):
        r = c.evaluate(self.ts); a, b, h = B.segs(r); n = self.n
        ac = dict(name=c.name, a=a, b=b, h=h, fr=r, alive=np.zeros(n), beat=np.zeros(n)); ac.update(k); quats(ac); self.act.append(ac); return ac

    def camera(self, keys, lens=60.0, fstop=2.0, focus=None):
        """keys: (frame, aim xyz, px per metre at the aim point, azimuth deg from straight-on, height angle deg)"""
        K = np.array([np.r_[f, aim, math.log(ppm), az, el] for f, aim, ppm, az, el in keys]); W = curve([(k[0], k[1:]) for k in K], self.F, A.ease).reshape(self.n, -1)
        aim = W[:, :3]; d = 1920 * lens / 36 / np.exp(W[:, 3]); az, el = np.radians(W[:, 4]), np.radians(W[:, 5])
        loc = aim + d[:, None] * np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1)
        return dict(loc=loc, aim=aim, lens=np.full(self.n, lens), focus=d if focus is None else np.linalg.norm(loc - focus, axis=1), fstop=np.broadcast_to(fstop, self.n))

    def out(self, cam, win=.8, wstep=1.0, **k):
        n = self.n; d = dict(u=self.u, n=n, sub=1, F=self.F, actors=self.act, coins=[], cam=cam, snow=np.zeros(n), win=np.broadcast_to(win, n), wstep=np.broadcast_to(wstep, n), ad=np.ones(n), lights=self.lights,
                             umb=self.umb, phones=self.phones, sheets=self.sheets, stack=self.stack); d.update(k); return d


def quats(ac):
    import char3d as C
    fr = ac["fr"]; ac["qh"] = C.quat_frame(fr["fb"], fr["sp"], forward_axis="-Y"); ac["qhd"] = C.quat_frame(fr["hf"], fr["hu"]); ac["qc"] = C.quat_frame(fr["fb"], fr["sp"]); return ac


# ------------------------------------------------------------------ props that travel
def umbrella(k, p, d):
    """p: grip (n,3), d: shaft direction (n,3)"""
    import char3d as C
    p, d = (np.broadcast_to(np.asarray(v, float), (k.n, 3)) for v in (p, d)); d = A.unit(d); k.umb = dict(p=p, d=d, q=C.quat_track(d, np.tile([.3, 1.0, 0], (k.n, 1))), top=p + d * 1.10); return k.umb


def phone(k, r, hands, on, look=None, flip=0.0, vis=None):
    """a phone in the raised hand(s): screen to the owner's face"""
    import char3d as C
    h = r["hand" + hands[0]] if len(hands) == 1 else (r["handL"] + r["handR"]) / 2
    to = A.unit(r["H"] - h); lf = A.unit(np.cross(to, Z)); up = np.cross(lf, to); p = h + up * .055 + to * .012
    q = C.quat_frame(to, up, forward_axis="-Y"); k.phones.append(dict(p=p, q=q, n=-to, on=np.broadcast_to(np.asarray(on, float), k.n), vis=np.ones(k.n, bool) if vis is None else vis)); return p


LAND = 48                                                # he hits the pavement


def sheets(F, src):
    """a dozen sheets: burst out of his arm at 38, turn over in the air, come to rest around him.  Same places in every later shot"""
    import char3d as C
    rng = np.random.default_rng(8); out = []
    for i in range(13):
        a = rng.uniform(0, 2 * math.pi) if i > 3 else (-2.6, -2.0, -1.2, -.4)[i]; rad = rng.uniform(.62, 1.30); e = np.array([HE[0] - .05 + 1.15 * rad * math.cos(a), np.clip(HE[1] - .05 + .8 * rad * math.sin(a), .34, 2.6), g + .004 + .0016 * i])
        t0 = 37 + rng.uniform(0, 4); t1 = t0 + rng.uniform(19, 31); u = np.clip((F - t0) / (t1 - t0), 0, 1); s = np.asarray(src) + rng.normal(0, .05, 3); up = rng.uniform(.35, .95)
        flut = np.sin(u * math.pi * rng.uniform(2, 3.4)) * (1 - u) * .13 * (u > 0); w = 1 - (1 - u) ** 1.7
        p = np.stack([s[0] + (e[0] - s[0]) * w + flut, s[1] + (e[1] - s[1]) * w + flut * .5, s[2] + (e[2] - s[2]) * u ** 1.5 + up * 4 * u * (1 - u) * (1 - .4 * u)], -1)
        yw, tl = rng.uniform(0, 6.28) + (1 - u) * rng.uniform(-3, 3), (1 - u) ** .8 * rng.uniform(1.2, 3.0) * rng.choice([-1, 1]) * (u > 0); tl = tl * np.minimum(1, (1 - u) * 6)
        nrm = np.stack([np.sin(tl) * np.cos(yw * .7), np.sin(tl) * np.sin(yw * .7), np.cos(tl)], -1); out.append(dict(p=p, q=C.quat_track(nrm, np.stack([np.cos(yw), np.sin(yw), 0 * yw], -1)), nrm=nrm, vis=F >= t0))
    return out


# ------------------------------------------------------------------ lights
def lights(k, c, z=1.2, warm=0.0, cool=1.0, rim=1.0, back=1.0, side=-1, extra=()):
    x, y = c; full = lambda v: np.broadcast_to(np.asarray(v, float), k.n)
    k.lights = [dict(loc=(x + side * 1.9, y - 1.9, 2.9), aim=(x, y, z), col=WARM_KEY, e=52, size=.9, k=full(warm)),
                dict(loc=(x + side * 1.7, y - 2.1, 2.7), aim=(x, y, z), col=COOL_KEY, e=24, size=1.0, k=full(cool)),
                dict(loc=(x - side * 1.9, y + 1.3, 2.7), aim=(x, y, z), col=RIM, e=80, size=.6, k=full(rim)),
                dict(loc=(x + side * 1.6, y + 1.5, 2.4), aim=(x, y, z), col=(1.0, .45, .20), e=38, size=.6, k=full(back)), *extra]


# ------------------------------------------------------------------ the one on the cardboard
HUGK = dict(handL=[.33, .085, -.36], handR=[.33, -.085, -.36], elbowL=[-.2, .8, -.5], elbowR=[-.2, -.8, -.5])


def seated(k, c):
    """sitting on the cardboard, knees drawn up"""
    d = np.array([math.cos(math.radians(SYAW)), math.sin(math.radians(SYAW))]); l = np.array([-d[1], d[0]])
    c.key(0, hip_h=.115, lean=10, head_p=20, kupL=1.4, kupR=1.4, footL=np.r_[SIT + d * .56 + l * .10, g + .02 + A.ANK], footR=np.r_[SIT + d * .54 - l * .10, g + .02 + A.ANK], fyawL=SYAW, fyawR=SYAW, **HUGK); return c


UD_SIT = np.array([-.16, .10, 1.0])                      # how the umbrella rests over the cardboard
US = np.array([1.00, 1.24, g + .52])


def helper(k, xy, yaw, stoop=1.3, to=None, sd="R", **kw):
    """creeping closer, crouched under the low umbrella"""
    x, y = xy; c = k.char("helper", x, y, yaw); c.feet_at(0, x, y, yaw, width=.10); c.key(0, **REST); L, hh = 2 + 30 * stoop, A.STAND_H - .34 * stoop; c.key(0, lean=L, head_p=8, hip_h=hh)
    if to is not None:
        import v4_helpers as H
        t0, t1, pts, step = to; c.walk(t0, t1, [(x, y)] + pts, step=step, lift=.05, lean=L, arm_swing=6, settle=.1); H.unwrap_feet(c)
        c.T["lean"].k.clear(); c.key(0, lean=L)
    r = c.evaluate(k.ts); fw = A.unit(r["f"]); lf = r["l"]; sg = 1 if sd == "L" else -1; d = A.unit(Z - fw * .02 - lf * sg * .03)
    top = r["H"] + r["hu"] * .02 + Z * (A.HEAD_R + .08) + fw * .27; p = top - d * 1.10; U = umbrella(k, p, d); gp = p + d * .30
    c.T["hand" + sd + "w"].dense(k.ts, gp); c.key(0, **{"w" + sd: 1.0, "elbow" + sd: [-.4, .7 * sg, -.7]}); return k.done(c, **kw)


# ------------------------------------------------------------------ the one who fell
def P3(fwd, left, up, o=None):
    o = HE if o is None else o; return np.r_[o + D0 * fwd + L0 * left, g + up]


PROP = dict(hip_h=.095, hip_off=[0, 0, 0], lean=-50, side=0, twist=-6, head_p=34, head_y=0, head_r=0)
FEETP = dict(footL=P3(.60, .13, .065), footR=P3(.74, -.12, .062), fyawL=HYAW + 8, fyawR=HYAW - 12, fpitchL=0, fpitchR=62, kupL=2.2, kupR=2.2)
FEETL = dict(footL=P3(.79, .15, .062), footR=P3(.83, -.13, .062), fpitchL=66, fpitchR=66, kupL=.5, kupR=.5)     # sunk: legs out flat
GR = P3(-.46, -.34, .062)                                # the hand he leans on
REACH = np.array([3.80, 1.18, g + .86])                  # the hand he holds out


def fallen(k, reach=None, low=0.0, name="he", tremble=1.0):
    """on the ground, propped on one hand, the other held out.  low 0..1: how far he has sunk"""
    low = np.broadcast_to(np.asarray(low, float), k.n); c = k.char(name, *HE, HYAW); c.key(0, **{**PROP, **FEETP}); ts = k.ts
    for nm, a, b in (("lean", -50, -79), ("head_p", 34, 64), ("twist", -6, 0)):
        c.T[nm].k.clear(); c.T[nm].dense(ts, a + (b - a) * low)
    lf = A.sstep((low - .2) / .8)[:, None]
    for nm, v in FEETL.items():
        a, b = np.atleast_1d(np.asarray(FEETP[nm], float)), np.atleast_1d(np.asarray(v, float)); c.T[nm].k.clear(); c.T[nm].dense(ts, a + (b - a) * lf)
    c.T["handRw"].dense(ts, GR + (P3(-.36, -.50, .062) - GR) * low[:, None]); c.key(0, wR=1.0); c.T["elbowR"].k.clear(); c.T["elbowR"].dense(ts, np.array([-.6, -.8, .1]) + np.outer(low, [1.0, -.1, .2]))
    p = np.broadcast_to(REACH if reach is None else reach, (k.n, 3)).copy(); w = np.stack([np.sin(ts * 9.1), np.sin(ts * 7.3 + 1), np.sin(ts * 11.7 + 2)], -1) * .008 * np.broadcast_to(tremble, k.n)[:, None]; c.T["handLw"].dense(ts, p + w); c.key(0, wL=1.0, elbowL=[.2, .8, -.6]); c.within("L", ts); return c


def warmed(k, v=1.0):
    n = np.ones(k.n) * v; return dict(alive=n, beat=n * beat(k.F) * .8)


# ------------------------------------------------------------------ shot 1 and the last one: an umbrella passes between two people
STAND = 1.63


def walk_track(k):
    """one walk used by both: it starts in the last frames of the film and runs on through frame 1"""
    x0 = X1 - V * (1 / 30.0 - TW - RA / 2); Tt = 3.2; D = V * (Tt - RA / 2); ra = RA / Tt
    c = k.char("he", x0, WY, 0); c.feet_at(-50, x0, WY, 0, width=.10); c.key(-50, **REST)
    c.walk(TW, TW + Tt, [(x0, WY), (x0 + D, WY)], step=.70, lift=.09, first="R", lean=6, arm_swing=24, speed_curve=lambda u: np.where(u < ra, u * u / (2 * ra), u - ra / 2) / (1 - ra / 2))
    # he stands and sets off well clear of the cardboard; from frame 32 on it is the old walk, step for step
    from scipy.interpolate import PchipInterpolator as PI
    fx = lambda a, b: (lambda x, g_=PI(a, b): x + (float(g_(x)) - x if x < a[-1] else 0) if x > a[0] else b[0] + (x - a[0]))
    for nm, m in (("footL", fx([x0, 2.55], [STAND, 2.55])), ("footR", fx([x0, 1.89, 3.21], [STAND, 2.08, 3.21])), ("root", fx([x0, 1.50, 2.0, 2.45, 2.78], [STAND, 1.71, 2.11, 2.48, 2.78]))):
        tr = c.T[nm].k
        for t in list(tr): v = np.array(tr[t], float); v[0] = m(v[0]); tr[t] = v
    return c


STK = dict(handR=[.215, -.03, -.22], elbowR=[-.2, -.75, -.6])        # papers held to the chest


OVER, ODIR, HIGH = [1.228, 1.26, g + .71], [-.142, .03, 1.0], .52      # umbrella in the hand-over; his hand is this far up the shaft


def pass_over(k, c, s, t):
    """umbrella and the two hands on it; t = film frame, may be negative (end of the film)"""
    cl = lambda a, b: A.ease((t - a) / (b - a)); wk = c.evaluate(k.ts)
    over, od, pull = np.array(OVER), np.array(ODIR), np.array([.05, .0, .0])          # high, in the open between them, the handle hanging free
    p = over + np.outer(cl(-9, 5), pull); p = p + np.outer(cl(5, 26), US - (over + pull)); d = od + np.outer(cl(4, 26), UD_SIT - od)
    sw = np.exp(-np.clip(t - 12, 0, 99) / 7.0) * np.sin(np.clip(t - 12, 0, 99) * .55) * .07; d = d + np.stack([sw, 0 * sw, 0 * sw], -1); U = umbrella(k, p, d)
    k.low = (.22 - .18 * cl(5, 28))[:, None]; hp = U["p"] + U["d"] * HIGH; return U, hp


TWS = [(-9, 28), (1, 44), (6, 34)]                       # his chest follows the hand with the umbrella


def shot1():
    k = Take(1); F, T = k.F, k.T; c = walk_track(k); t = F; s = k.char("helper", *SIT, SYAW); seated(k, s); U, hp = pass_over(k, c, s, t); S0 = 37.0
    # ---- the slip: front foot shoots away, both feet fly, he lands on his back, papers everywhere
    r0 = c.evaluate(np.array([T(S0)])); cut = T(S0)
    st = {n: c.T[n].at(cut).copy() for n in c.T}
    for n in c.T:
        c.T[n].clear(cut + 1e-4, 99)
        if n not in ("handLw", "handRw", "wL", "wR", "breathe"): c.T[n].key(cut, st[n])
    front, rear = ("L", "R") if st["footL"][0] > st["footR"][0] else ("R", "L"); x0 = st["root"][0]; gz = g + A.ANK
    c.key(T(42), root=[x0 + .27, WY + .03]); c.key(T(LAND), root=HE - [.02, .02]); c.key(T(54), root=HE); c.key(T(72), root=HE)
    for f, h in ((40, .90), (43, .77), (46, .42), (LAND, .098), (51, .125), (54, .095), (72, .095)): c.key(T(f), hip_h=h)
    for f, v in ((40, -8), (43, -30), (46, -52), (LAND, -66), (51, -70), (56, -58), (62, -50), (72, -50)): c.key(T(f), lean=v)
    for f, v in ((40, 0), (44, -14), (LAND, -45), (72, -45)): c.key(T(f), yaw=v)
    c.key(T(43), hip_off=[0, 0, 0], side=0); c.key(T(41), twist=-12); c.key(T(54), twist=-6); c.key(T(41), head_p=18); c.key(T(LAND), head_p=62); c.key(T(52), head_p=70); c.key(T(60), head_p=34)
    FT = {"L": FEETP["footL"], "R": FEETP["footR"]}; fx = st["foot" + front][0]
    for sd, a, b in ((front, 0.0, .56), (rear, 2.0, .44)):
        y0 = st["foot" + sd][1]; q = st["foot" + sd]
        pts = [(S0, q), (S0 + 3 + a, [q[0] + (.34 if sd == front else .22), y0 - .02, gz + (.05 if sd == front else .14)]), (44 + a * .5, [x0 + 1.02 - a * .06, .74 if sd == "R" else .92, g + b]), (48, [HE[0] + .62, .60 if sd == "R" else .86, g + b * .82]), (52.5 + a * .5, FT[sd]), (56, FT[sd]), (72, FT[sd])]
        for f, p in pts: c.key(T(f), **{"foot" + sd: p})
        c.key(T(41), **{"fpitch" + sd: 28}); c.key(T(47), **{"fpitch" + sd: 60}); c.key(T(53 + a * .5), **{"fpitch" + sd: 62 if sd == "R" else 0}); c.key(T(41), **{"fyaw" + sd: 0}); c.key(T(50), **{"fyaw" + sd: FEETP["fyaw" + sd]}); c.key(T(40), **{"kup" + sd: 0}); c.key(T(47), **{"kup" + sd: 2.2})
    # arms: papers hugged, the umbrella hand lets go; both fly up in the slip; one comes down behind him, the other is held out
    for q in ("handR", "elbowR"): c.T[q].k.clear()
    c.key(T(-40), **STK); c.key(T(37), **STK); c.key(T(43), handR=[.36, -.28, .06], elbowR=[-.2, -.9, .1]); c.key(T(47), handR=[.05, -.44, .05], elbowR=[-.6, -.8, .1]); c.key(T(43), handL=[.30, .34, .12], elbowL=[.0, .9, -.3]); c.key(T(48), handL=[.16, .42, .30])
    c.key(T(42), wR=0.0); c.key(T(LAND + 7), wR=1.0); c.key(T(0), handRw=GR + [0, 0, .02]); c.key(T(47), handRw=GR + [0, 0, .02]); c.key(T(50), handRw=GR, elbowR=[-.6, -.8, .1])
    w = 1 - u_(F, 4, 15); w2 = u_(F, 54, 66); m = F < 40; c.T["handLw"].dense(k.ts, np.where(m[:, None], hp, REACH + np.stack([np.sin(k.ts * 9.1), np.sin(k.ts * 7.3 + 1), np.sin(k.ts * 11.7 + 2)], -1) * .008)); c.T["wL"].dense(k.ts, np.where(m, w, w2))
    c.key(T(-2), elbowL=[-.1, .8, -.6]); c.key(T(60), elbowL=[.2, .8, -.6], handL=[.35, .25, -.05])
    c.re("twist", TWS + [(18, 0), (36, -3)])
    for f, hy in ((-6, 40), (1, 45), (7, 35), (18, 0), (37, 0)): c.key(T(f), head_y=hy)
    c.smooth(("handL", "handR", "lean", "hip_h", "head_p", "yaw", "root"), 34, 64, 1.5); c.smooth(("wR", "elbowR", "handR"), 35, 60, 2.2); c.within("L", k.ts); ac = k.done(c, **warmed(k))
    # ---- the one on the cardboard: takes hold, looks up, looks after him
    s.T["handLw"].dense(k.ts, U["p"] + U["d"] * k.low); s.key(0, elbowL=[.1, .9, -.4]); s.T["wL"].k.clear(); s.T["wL"].dense(k.ts, np.ones(k.n))
    for f, hp_, hy, ln in ((1, -14, 16, 20), (8, -14, 16, 18), (14, -12, 16, 9), (24, -2, 32, 5), (40, 6, 46, 8), (72, 8, 48, 9)): s.key(T(f), head_p=hp_, head_y=hy, lean=ln)
    k.done(s)
    r = ac["fr"]; src = r["S"][int(38 - 1)] + r["fb"][37] * .2 - Z * .15; k.sheets = sheets(F, src)
    import char3d as C
    k.stack = dict(p=r["S"] + r["fb"] * .150 - r["lb"] * .0 - r["sp"] * .235, q=C.quat_frame(r["fb"], r["sp"]), vis=F < 38)
    cx = curve([(1, 1.28), (20, 1.62), (50, 3.02), (72, 3.10)], F, A.sstep); cam = k.camera(CAM1 + [(56, (2.74, 1.0, 1.10), 350, 4, 6), (72, (2.78, 1.0, 1.06), 356, 4, 6)], fstop=2.0, focus=curve([(1, (1.3, 1.1, 1.2)), (20, (1.7, 1.1, 1.1)), (52, (3.4, 1.1, .7)), (72, (3.4, 1.1, .7))], F))
    lights(k, (1.6, 1.0), warm=1.0, cool=.5, extra=[dict(loc=(2.2, -1.1, 3.0), aim=(3.5, 1.1, .7), col=WARM_KEY, e=48, size=.9, k=np.ones(k.n)), dict(loc=(5.4, 2.3, 2.7), aim=(3.5, 1.1, .6), col=RIM, e=60, size=.6, k=np.ones(k.n))]); return k.out(cam)


CAM1 = [(-80, (1.24, 1.05, 1.235), 430, 6, 5), (1, (1.24, 1.05, 1.235), 430, 6, 5)]


def shot12():
    """back where it began: the umbrella goes back to the one on the cardboard.  Frame 810 is frame 0"""
    k = Take(12); k.ts = (k.F - 810) / 30.0; F, t = k.F, k.F - 810; T = k.T; c = walk_track(k); s = k.char("helper", *SIT, SYAW); seated(k, s)
    c.T["handR"].k.clear(); c.T["elbowR"].k.clear(); c.key(T(-80), **STK); c.key(T(-2), elbowL=[-.1, .8, -.6])
    U, hp = pass_over(k, c, s, t)
    # before the handing over he holds it over both of them
    q = 1 - A.ease((t + 44) / 26.0); p = U["p"] + np.outer(np.exp(-((t + 12) / 6.0) ** 2), [-.035, 0, 0]) + np.outer(q, [.0, .03, .03]); d = U["d"] + np.outer(q, [.03, 0, 0]); U = umbrella(k, p, d); hp = U["p"] + U["d"] * HIGH
    c.T["handLw"].dense(k.ts, hp); c.T["wL"].dense(k.ts, np.ones(k.n))
    c.re("twist", [(-68, 40), (-20, 36)] + TWS)
    for f, hy in ((-68, 50), (-20, 52), (-8, 46), (1, 45)): c.key(T(f), head_y=hy)
    for f, ln, p_ in ((-68, 5, 16), (-46, 6, 20), (-34, 7, 24), (-22, 7, 24), (-11, 2, 16), (0, 2, 6)): (c.key(T(f), lean=ln) if f < -9 else 0, c.key(T(f), head_p=p_))
    k.done(c, **warmed(k)); w = A.ease((t + 40) / 18.0); s.T["handLw"].dense(k.ts, U["p"] + U["d"] * k.low); s.T["wL"].dense(k.ts, w); s.key(0, elbowL=[.1, .9, -.4])
    for q_ in ("lean", "head_p", "head_y"): s.T[q_].k.clear()
    for f, hp_, hy, ln in ((-68, 0, 24, 6), (-44, -8, 26, 3), (-20, -13, 18, 18), (1, -14, 16, 20)): s.key(T(f), head_p=hp_, head_y=hy, lean=ln)
    k.done(s, **warmed(k)); r = k.act[0]["fr"]
    import char3d as C
    k.stack = dict(p=r["S"] + r["fb"] * .150 - r["sp"] * .235, q=C.quat_frame(r["fb"], r["sp"]), vis=np.ones(k.n, bool)); F_ = k.F; k.F = t; cam = k.camera(CAM1, fstop=2.0, focus=np.tile([1.3, 1.1, 1.2], (k.n, 1))); k.F = F_
    lights(k, (1.6, 1.0), warm=1.0, cool=.5); return k.out(cam, win=.9)


# ------------------------------------------------------------------ three people pass
def shot2():
    """one looks, and steps over him"""
    import v4_helpers as H
    k = Take(2); F, T = k.F, k.T; he = fallen(k, reach=curve([(73, (3.98, 1.46, g + .74)), (92, (3.98, 1.46, g + .74)), (112, (3.84, 1.24, g + .80))], F)); 
    d = np.array([-.7071, -.7071]); cr = HE + D0 * .62; cr = cr + np.array([.7071, -.7071]) * .06; st = cr - d * 1.74; c = k.char("one", *st, -135); c.feet_at(0, *st, -135); c.key(0, **REST)
    c.walk(T(61), T(129), [tuple(st), tuple(cr + d * 1.56)], step=.66, lift=.10, first="L", lean=4, arm_swing=24, settle=.1, speed_curve=lambda u: u - .045 * np.sin(2 * np.pi * u) * 1.0); H.unwrap_feet(c)
    for sd in "LR":                                          # high over the legs
        tr = c.T["foot" + sd].k; ks = sorted(tr); s = np.array([(tr[t][:2] - cr) @ d for t in ks]); air = np.array([tr[t][2] for t in ks]) > g + A.ANK + .012
        last = -9.0
        for t, q, a in zip(ks, s, air):
            if not a: last = q
            elif last < 0: tr[t] = tr[t] + np.array([0, 0, .33 * math.exp(-(abs(q + .06) / .30) ** 4)])
    for f, p, y, ln in ((66, 5, 0, 4), (76, 8, 10, 4), (84, 34, 26, 13), (98, 40, 18, 15), (106, 14, 0, 4), (118, -4, 0, 1)): c.key(T(f), head_p=p, head_y=y)
    ad = curve([(70, 0), (84, 9), (98, 11), (107, 0), (118, -2)], F); r = c.T["lean"].sample(k.ts); c.T["lean"].clear(T(73), T(118)); c.T["lean"].dense(k.ts, r[:, 0] + ad)
    sp = curve([(80, 0), (92, 1), (100, 1), (112, 0)], F); r = c.T["handL"].sample(k.ts), c.T["handR"].sample(k.ts)
    for nm, q, sg in (("handL", r[0], 1), ("handR", r[1], -1)): c.T[nm].clear(T(73), T(118)); c.T[nm].dense(k.ts, q * (1 - sp[:, None]) + np.array([.06, .36 * sg, -.42]) * sp[:, None])
    k.done(he, **warmed(k)); k.done(c); s = k.char("helper", *SIT, SYAW); seated(k, s); s.T["handLw"].key(0, US); s.key(0, wL=1.0, elbowL=[.1, .9, -.4], head_p=6, head_y=46, lean=8); umbrella(k, US, UD_SIT); k.done(s); k.sheets = sheets(F, HE.tolist() + [1.0])
    lights(k, (3.7, 1.0), z=.8, warm=.9, cool=.6, side=1); return k.out(k.camera([(73, (3.55, 1.12, .93), 418, 52, 7), (118, (3.55, 1.12, .93), 426, 52, 7)], focus=np.tile([3.6, 1.1, .8], (k.n, 1)), fstop=.95))


def shot3():
    """one points at him"""
    import v4_helpers as H
    k = Take(3); F, T = k.F, k.T; he = fallen(k, low=.08, reach=REACH + [-.10, -.02, .06]); x, y = 2.50, .98; yaw = yaw_to((x, y), HE + [-.35, .35]); c = k.char("two", x - .9, y - .06, 0); c.feet_at(0, x - .9, y - .06, 0); c.key(0, **REST)
    c.walk(T(104), T(128), [(x - .9, y - .06), (x, y)], step=.5, lift=.09, first="R", lean=5, arm_swing=22, end_yaw=yaw, settle=.2); H.unwrap_feet(c)
    for f, ln, p, tw, hy in ((130, 3, 10, 0, 0), (135, 12, 24, 10, 0), (140, 12, 24, 10, 0), (144, 6, 16, 8, 0), (148, 13, 25, 11, 0), (152, 6, 12, 8, 0), (156, 13, 25, 11, 0), (164, 11, 22, 10, 0)): c.key(T(f), head_p=p, head_y=hy)
    c.T["lean"].clear(T(126), 99); c.T["twist"].clear(T(126), 99); [c.key(T(f), lean=a, twist=b) for f, a, b in ((136, 11, 10), (141, 12, 10), (145, 7, 8), (149, 13, 11), (153, 7, 8), (157, 13, 11), (164, 11, 10))]; c.T["handL"].clear(T(127), 99); c.T["handR"].clear(T(127), 99); c.key(T(134), handR=REST["handR"])
    tip = HE + [-.36, .36]; sh = np.array([x + .1, y - .08, g + 1.33]); dr = A.unit(np.r_[tip, g + .98] - sh)
    ex = curve([(125, 0), (138, 1), (164, 1)], F); jab = .565 + .05 * (np.exp(-((F - 140) / 2.5) ** 2) + np.exp(-((F - 148) / 2.5) ** 2) + np.exp(-((F - 156) / 2.5) ** 2)); c.T["handRw"].dense(k.ts, sh + dr * jab[:, None]); c.T["wR"].dense(k.ts, ex); c.key(T(120), elbowR=[-.1, -.8, -.5])
    c.key(T(140), handL=[.12, .21, -.36], elbowL=[-.7, .7, -.2]); c.key(T(164), handL=[.12, .21, -.36])
    c.smooth(("handL", "handR", "lean", "twist", "head_p"), 112, 163, 1.8)
    for _ in range(3):                                        # the arm points straight at him from where the shoulder really is
        S_ = c.evaluate(k.ts)["shoR"]; t_ = np.r_[HE + [-.40, .30], g + .98]; dr = t_ - S_; dr /= np.linalg.norm(dr, axis=1, keepdims=True); c.T["handRw"].k.clear(); c.T["handRw"].dense(k.ts, S_ + dr * ((jab - .565) / .05 * .035 + .95)[:, None] * (A.UA + A.FA))
    k.done(he, **warmed(k)); k.done(c); helper(k, (1.50, 2.52), -10); k.sheets = sheets(F, HE.tolist() + [1.0])
    lights(k, (3.9, 1.1), z=.8, warm=.85, cool=.7, side=-1, back=.35); return k.out(k.camera([(119, (3.36, 1.12, .93), 424, -12, 4), (164, (3.36, 1.12, .93), 432, -12, 4)], focus=np.tile([3.2, 1.1, .9], (k.n, 1)), fstop=.95), wstep=1.0)


def film_pose(c, t0, t1, sd="R", T=lambda f: f / 30.0, out=.36, hi=.02):
    sg = 1 if sd == "L" else -1; c.key(T(t0), **{"hand" + sd: REST["hand" + sd]}); c.key(T(t1), **{"hand" + sd: [out, .05 * sg, hi], "elbow" + sd: [-.1, .7 * sg, -.75]})


def shot4():
    """one holds up a phone"""
    k = Take(4); F, T = k.F, k.T; he = fallen(k, low=.16); x, y = 4.62, .84; yaw = yaw_to((x, y), HE + [-.1, .2]); c = k.char("three", x, y, yaw); c.feet_at(0, x, y, yaw, width=.11); c.key(0, **REST)
    c.key(T(165), handR=[.17, -.06, -.33], elbowR=[-.3, -.7, -.6]); c.key(T(170), handR=[.17, -.06, -.33]); c.key(T(183), handR=[.37, -.03, .03], elbowR=[-.1, -.7, -.75]); c.key(T(210), handR=[.37, -.03, .03])
    c.key(T(172), handL=REST["handL"]); c.key(T(186), handL=[.35, .07, .0], elbowL=[-.1, .7, -.75]); c.key(T(210), handL=[.35, .07, .0])
    for f, ln, p in ((165, 8, 34), (172, 8, 34), (184, -1, 6), (194, 6, 12), (210, 8, 14)): c.key(T(f), lean=ln, head_p=p)
    k.done(he, **warmed(k)); ac = k.done(c); phone(k, ac["fr"], "R", curve([(165, .5), (181, .6), (184, 1), (210, 1)], F)); helper(k, (3.40, 3.12), -25); k.sheets = sheets(F, HE.tolist() + [1.0])
    lights(k, (3.9, 1.0), z=.8, warm=.8, cool=.8, side=-1, back=.6); return k.out(k.camera([(165, (3.78, 1.05, .93), 430, 27, 12), (210, (3.78, 1.05, .93), 438, 27, 12)], focus=np.tile([4.2, 1.0, .9], (k.n, 1)), fstop=.95))


# ------------------------------------------------------------------ time-lapse: 4 to 98
TAKE = 212 + 200 * (np.arange(1, 96) / 95) ** (1 / 1.45)


def watched(f):
    if f < 211: return int(f >= 90) + int(f >= 135) + int(f >= 183)
    if f < 421: return int(min(98, 3 + sum(1 for t in TAKE if f >= t)))
    return 98 + int(f >= 443)


def helped(f):
    return int(f >= HELPED)


RC = np.array([3.62, 1.30]); SLOTS = [(104, 1.05), (0, 1.16), (76, 1.05), (180, 1.12), (130, 1.08), (50, 1.08), (152, 1.10), (28, 1.12), (165, 1.55), (14, 1.60), (140, 1.42), (40, 1.42), (90, 1.42)]


def shot5():
    k = Take(5); F, T = k.F, k.T; n = k.n; low = curve([(211, .2), (320, .55), (420, 1)], F, A.sstep); reach = curve([(211, REACH), (320, REACH + [.02, .06, -.10]), (420, (3.86, 1.40, g + .52))], F, A.sstep)
    he = fallen(k, reach=reach, low=low); cold = curve([(236, 1.9), (398, -.12)], F); k.done(he, alive=curve([(362, 1), (398, 0)], F, A.sstep), chill=cold, beat=curve([(330, 1), (398, 0)], F, A.sstep) * beat(F) * .7)
    helper(k, (2.55, 2.96), -8, to=(T(211), T(420), [(2.92, 2.94)], .10)); SP = 8 / 30.0; rng = np.random.default_rng(5); ns = len(SLOTS); lanes = [[] for _ in SLOTS]; last = np.full(ns, -1.0)
    lanes[0].append([204.0, -1]); lanes[1].append([199.0, -1]); last[:2] = 199, 204
    for i, t in enumerate(TAKE[:95]):
        s = i + 2 if i + 2 < ns else int(np.argmin(last)); lanes[s].append([t, i]); last[s] = t
    for s, L in enumerate(lanes):
        an, rr = SLOTS[s]; ca, sa = math.cos(math.radians(an)), math.sin(math.radians(an)); px = RC[0] + rr * 1.12 * ca; py = min(RC[1] + rr * .92 * sa, 2.50) if sa > .05 else RC[1] - .15; dx = 1 if (ca > 0 or (abs(ca) < .3 and s % 2)) else -1; yb = min(py + .22, 2.55)
        Z3 = lambda: np.zeros((n, 15, 3)); AC = {q: (Z3(), Z3(), Z3()) for q in (0, -1, 1)}; vis = np.zeros(n, bool); seg = np.full(n, -1); FR = None; H_ = .25 / 30; pp = np.zeros((n, 3)); pq = np.zeros((n, 4)); on = np.zeros(n); pn = np.zeros((n, 3))
        for j, (t, i) in enumerate(L):
            t_out = L[j + 1][0] - 6.0 if j + 1 < len(L) else 999.0; pre = 5.5; i0, i1 = max(0, math.ceil(t - pre - 211)), min(n - 1, int(t_out + 4.6 - 211)); i1 = max(i0, i1); idx = np.arange(i0, i1 + 1)
            far = 1.75 + .4 * rng.uniform(); c = Fig("c", px + dx * far, yb, 180 if dx > 0 else 0, ground=g, dur=300); c.key(-9, **REST); yaw = yaw_to((px, py), RC); c.feet_at(-9, px + dx * far, yb, 180 if dx > 0 else 0)
            tt = pre * SP; c.walk(.02, tt - .10, [(px + dx * far, yb), (px, py)], step=.7, settle=.05, end_yaw=yaw, arm_swing=30, lean=5); te = (t_out - t + pre) * SP
            if t_out < 900: c.walk(te, te + 5.0 * SP + .3, [(px, py), (px + dx * (far + .5), yb)], step=.75, settle=.05, arm_swing=30, lean=3)
            sd = "R" if rng.uniform() < .5 else "L"; sg = 1 if sd == "L" else -1; hh = rng.uniform(-.03, .07); c.T["hand" + sd].k.clear(); c.T["elbow" + sd].k.clear(); c.key(-9, **{"hand" + sd: REST["hand" + sd]}); c.key(tt - .8, **{"hand" + sd: REST["hand" + sd]}); up = [.36, .03 * sg, hh]; c.key(tt - .15, **{"hand" + sd: up, "elbow" + sd: [-.1, .7 * sg, -.75]}); c.key(max(te, tt) + .0, **{"hand" + sd: up}); c.key(max(te, tt) + .7, **{"hand" + sd: REST["hand" + sd]})
            c.key(-9, head_p=10); tl = (idx + 211 - t + pre) * SP; lnn = rng.uniform(3, 10)
            if te - tt > 1: c.key(tt + .2, lean=lnn, head_p=rng.uniform(8, 18)); c.key(te - .05, lean=lnn)
            al = np.concatenate([tl, tl - H_ * 8, tl + H_ * 8]); r = c.evaluate(np.sort(al)); o = np.argsort(np.argsort(al)); a, b, h = B.segs(r); m = len(idx)
            for q, z in ((0, 0), (-1, 1), (1, 2)):
                e = o[z * m:(z + 1) * m]
                for arr, src in zip(AC[q], (a, b, h)): arr[idx] = src[e]
            e = o[:m]
            if FR is None: FR = {kk: np.zeros((n, 3)) + (np.array([1., 0, 0]) if kk in ("fb", "hf") else np.array([0, 0, 1.0])) for kk in ("P", "C", "S", "H", "sp", "fb", "lb", "hf", "hu")}
            for kk in FR: FR[kk][idx] = r[kk][e]
            k2 = type("K", (), {})(); k2.phones = []; k2.n = m; phone(k2, {kk: r[kk][e] for kk in ("H", "hand" + sd)}, sd, 1.0); pp[idx] = k2.phones[0]["p"]; pq[idx] = k2.phones[0]["q"]; pn[idx] = k2.phones[0]["n"]
            vis[idx] = True; seg[idx] = j; on[idx] = np.clip((idx + 211 - t + .5) / .6, 0, 1) * np.clip((t_out + 1 - idx - 211) / 1.0, 0, 1)
        if FR is None: continue
        ac = dict(name=f"crowd{s}", a=AC[0][0], b=AC[0][1], h=AC[0][2], prev=AC[-1], next=AC[1], dtv=2 * H_, fr=FR, alive=np.zeros(n), beat=np.zeros(n), vis=vis, seg=seg); quats(ac); k.act.append(ac); k.phones.append(dict(p=pp, q=pq, n=pn, on=on, vis=vis, seg=seg))
    k.sheets = sheets(F, HE.tolist() + [1.0]); amt = np.array([sum(p["on"][i] for p in k.phones) for i in range(n)]) / 13.0
    lights(k, (3.6, 1.2), z=.7, warm=.7 * curve([(230, 1), (396, 0)], F, A.sstep), cool=.8, extra=[dict(loc=(3.6, 2.9, 2.5), aim=(3.6, 1.2, .3), col=(.80, .90, 1.0), e=46, size=1.6, k=amt), dict(loc=(3.2, -.7, 2.6), aim=(3.6, 1.3, .3), col=(.80, .90, 1.0), e=22, size=1.2, k=amt)])
    d = k.out(k.camera([(211, (3.60, 1.2, .93), 418, 0, 13)], focus=np.tile([3.6, 1.1, .5], (n, 1)), fstop=1.1), win=curve([(211, .85), (420, .5)], F), wstep=(F - 211) / 14.0); d["shutter"] = .24; return d


# ------------------------------------------------------------------ number 99
COLD_REACH = np.array([3.86, 1.40, g + .52])


def shot6():
    """films, laughs, walks off"""
    import v4_helpers as H
    k = Take(6); F, T = k.F, k.T; he = fallen(k, reach=COLD_REACH, low=1.0); k.done(he); x, y = 4.44, 1.26; yaw = yaw_to((x, y), HE + [-.1, .1]); c = k.char("last", x, y, yaw); c.feet_at(0, x, y, yaw, width=.11); c.key(0, **REST)
    c.key(T(421), handL=[.18, .06, -.32], elbowL=[-.3, .7, -.6]); c.key(T(430), handL=[.18, .06, -.32]); c.key(T(442), handL=[.37, .04, .03], elbowL=[-.1, .7, -.75]); c.key(T(482), handL=[.37, .04, .03]); c.key(T(494), handL=[.20, .20, -.36]); c.key(T(508), handL=[.06, .17, -.53])
    for f, ln, p in ((421, 6, 26), (432, 5, 22), (442, 6, 12), (452, 8, 14)): c.key(T(f), lean=ln, head_p=p)
    c.key(T(452), handR=REST["handR"])
    for f in (460, 467, 474, 481):                         # shoulders shake, the free arm hangs on the far side
        c.key(T(f), hip_h=A.STAND_H, lean=-8, head_p=-16); c.key(T(f + 3.5), hip_h=A.STAND_H - .014, lean=3, head_p=4)
    c.key(T(488), lean=-2, head_p=0, hip_h=A.STAND_H)
    H.pivot(c, T(486), T(496), 4, maxstep=100, direction=1); c.walk(T(496), T(534), [(x, y), (x + 2.5, y - .10)], step=.62, lift=.08, lean=2, arm_swing=30, settle=.1); H.unwrap_feet(c)
    from v12_fake_friends import soften
    soften(c, T, 486); c.smooth(("handL", "head_p", "head_y"), 478, 522, 4); ac = k.done(c); phone(k, ac["fr"], "L", curve([(421, .5), (441, .6), (443, 1), (488, 1), (492, .4)], F)); helper(k, (4.92, 2.94), -125); k.sheets = sheets(F, HE.tolist() + [1.0])
    lights(k, (4.0, 1.1), z=.8, warm=0, cool=1.0, side=-1); return k.out(k.camera([(421, (3.92, 1.1, .93), 424, 3, 8), (510, (3.96, 1.1, .93), 434, 3, 8)], focus=np.tile([4.2, 1.15, .9], (k.n, 1)), fstop=.95), win=.5, wstep=15.0)


# ------------------------------------------------------------------ nobody
DOWN = np.array([3.90, 1.36, g + .064]); DROP = 552


def shot7():
    k = Take(7); F, T = k.F, k.T; q = np.clip((F - DROP) / 7.0, 0, 1); fall = q ** 2; p = COLD_REACH + (DOWN - COLD_REACH) * fall[:, None]; sag = curve([(511, 0), (536, -.03), (546, -.01), (DROP, -.03)], F); p[:, 2] += sag * (1 - fall)
    p[:, 2] += .030 * np.where(F > DROP + 7, np.sin(np.pi * np.clip((F - DROP - 7) / 5, 0, 1)), 0); he = fallen(k, reach=p, low=1.0, tremble=1.6 * (1 - fall)); hp = curve([(511, 64), (546, 60), (DROP + 2, 60), (DROP + 12, 70), (585, 70)], F); he.T["head_p"].k.clear(); he.T["head_p"].dense(k.ts, hp); k.done(he)
    helper(k, (6.6, 2.7), 180); k.sheets = sheets(F, HE.tolist() + [1.0]); lights(k, (3.6, 1.2), z=.4, warm=0, cool=.75, rim=.8, back=.35)
    return k.out(k.camera([(511, (3.66, 1.2, .66), 500, 26, 20), (585, (3.72, 1.24, .60), 590, 28, 21)], focus=np.tile([3.7, 1.25, .4], (k.n, 1)), fstop=1.6), win=.28, wstep=15.0)


# ------------------------------------------------------------------ the turn
HP = np.array([4.42, 1.52])                              # where the helper stands
UH, UHD = np.array([3.94, 1.66, g + 1.10]), np.array([-.36, -.14, 1.0])


def shot8():
    """the rain stops falling on the hand"""
    k = Take(8); F, T = k.F, k.T; he = fallen(k, reach=np.tile(DOWN, (k.n, 1)), low=1.0, tremble=0); w = curve([(586, 0), (607, 0), (613, .018), (618, .006), (625, .02)], F); he.T["handLw"].k.clear(); he.T["handLw"].dense(k.ts, DOWN + np.outer(w, [0, 0, 1.0])); k.done(he)
    s = u_(F, 592, 606)[:, None]; umbrella(k, (UH + [.95, .25, .1]) * (1 - s) + UH * s, UHD); c = k.char("helper", *(HP + [.05, .1]), 200); c.feet_at(0, *(HP + [.05, .1]), 200); c.key(0, **REST); k.sheets = sheets(F, HE.tolist() + [1.0])
    lights(k, (3.8, 1.35), z=.2, warm=.25 * s[:, 0], cool=.8, rim=.7, back=.5); return k.out(k.camera([(586, DOWN + [-.02, -.02, .10], 1000, 95, 22), (625, DOWN + [-.02, -.02, .11], 1080, 95, 22)], focus=np.tile(DOWN, (k.n, 1)), fstop=2.4), win=.4, wstep=15.0)


def shot13():
    """the one with nothing holds out a hand"""
    k = Take(13); F, T = k.F, k.T; yh = yaw_to(HP, HE + [.15, .1]); h = k.char("helper", *HP, yh); h.feet_at(0, *HP, yh, width=.12); h.key(0, **REST); GRAB, UP0, UP1 = 652, 660, 686
    for f, ln, p, hh in ((626, 14, 26, .86), (638, 26, 34, .81), (GRAB, 29, 35, .80), (UP0, 28, 33, .795), (672, 19, 24, .85), (UP1, 2, 4, .915), (705, 3, 5, .918)): h.key(T(f), lean=ln, head_p=p, hip_h=hh)
    for f, v in ((626, 0), (672, 0), (694, 26), (705, 26)): h.key(T(f), twist=v, head_y=-v * .7)
    # hands meet at M, then rise with him
    M0 = np.array([3.98, 1.40, g + .68]); M1 = np.array([4.12, 1.27, g + .98]); M = curve([(626, M0), (UP0, M0), (UP1 - 2, M1), (705, M1)], F); of = A.unit(np.array([-.8, -.25, 0])) * .050 
    ho = curve([(626, M0 + [.12, .04, .22]), (640, M0 + [.03, .01, .03]), (GRAB - 2, M0), (GRAB, M0)], F); hm = np.where((F < GRAB)[:, None], ho, M); h.T["handLw"].dense(k.ts, hm - of); h.T["wL"].dense(k.ts, curve([(626, .75), (638, 1)], F)); h.key(0, elbowL=[-.2, .8, -.5], handL=[.3, .1, -.25])
    U = umbrella(k, UH + np.outer(u_(F, UP0, UP1), [.06, -.10, .16]), UHD + np.outer(u_(F, UP0, UP1), [.31, 0, .06])); h.T["handRw"].dense(k.ts, U["p"]); h.key(0, wR=1.0, elbowR=[-.4, -.7, -.7])
    # he: a finger's lift, the arm comes up, takes the hand, is pulled up on to his own feet
    he = fallen(k, low=1.0, tremble=0); r = he.T; 
    for q in ("lean", "head_p", "twist", "handLw", "handRw", "wR", "footL", "footR", "fyawL", "fyawR", "fpitchL", "fpitchR", "kupL", "kupR"): r[q].k.clear()
    hw = curve([(626, DOWN + [0, 0, .02]), (634, DOWN + [0, 0, .03]), (GRAB - 1, M0), (GRAB, M0)], F); hw[:, 2] += .05 * np.sin(np.pi * np.clip((F - 634) / 17, 0, 1)); r["handLw"].dense(k.ts, np.where((F < GRAB)[:, None], hw, M) + np.outer(u_(F, 640, GRAB - 1), of))
    F0 = np.array([3.80, 1.10]); yf = yaw_to(F0, HP)
    for f, ln, p, tw in ((626, -79, 64, 0), (636, -75, 52, 0), (646, -55, 40, 6), (GRAB, -47, 36, 8), (UP0, -44, 30, 6), (667, 6, 18, 4), (673, 24, 14, 2), (UP1, 4, 6, -14), (694, 3, 4, -26), (705, 3, 4, -26)): he.key(T(f), lean=ln, head_p=p, twist=tw)
    for f, rt, hh, yw in ((626, HE, .095, HYAW), (UP0 - 2, HE, .095, HYAW), (667, HE + [.05, -.02], .30, HYAW + 14), (675, HE + [.14, -.04], .62, HYAW + 34), (UP1, F0, .905, yf), (705, F0, .918, yf)): he.key(T(f), root=rt, hip_h=hh, yaw=yw)
    lx = np.array([-math.sin(math.radians(yf)), math.cos(math.radians(yf))])
    for sd, sg, a, b in (("L", 1, 642, 652), ("R", -1, 648, 658)):
        q0 = FEETL["foot" + sd]; q1 = np.r_[F0 + lx * .11 * sg, g + A.ANK]; mid = (q0 + q1) / 2 + [0, 0, .10]; y0 = FEETP["fyaw" + sd]
        for f, p in ((626, q0), (a, q0), (a + 1.5, q0 * .96 + q1 * .04 + [0, 0, .05]), ((a + b) / 2, mid), (b, q1), (705, q1)): he.key(T(f), **{"foot" + sd: p})
        for f, v in ((a, y0), (b, yf)): he.key(T(f), **{"fyaw" + sd: v})
        he.key(T(626), **{"kup" + sd: .5}); he.key(T(650), **{"kup" + sd: 1.6}); he.key(T(664), **{"kup" + sd: 1.6}); he.key(T(678), **{"kup" + sd: 0})
    he.key(T(648), fpitchR=66); he.key(T(656), fpitchR=0); he.key(T(642), fpitchL=66); he.key(T(651), fpitchL=0); GR1 = P3(-.36, -.50, .062)
    he.within("L", k.ts, until=GRAB); he.T["handRw"].dense(k.ts, np.tile(GR1, (k.n, 1))); r["wR"].dense(k.ts, 1 - u_(F, 656, 668)); he.key(0, handR=REST["handR"]); he.key(T(660), elbowR=[-.6, -.8, .1]); he.key(T(680), elbowR=REST["elbowR"])
    hb = lambda a: curve([(a, 0), (a + 6, 1.6), (a + 13, 1.0), (705, 1.0)], F, A.sstep); w1 = curve([(GRAB + 1, -.05), (664, .5), (676, 1.2), (692, 2.8), (705, 2.8)], F, A.sstep); sp = curve([(GRAB, 0), (GRAB + 4, .9), (684, .7), (694, 0)], F); BT = beat(F - HELPED)
    k.done(he, whand="L", warm=w1, spark=sp, alive=np.clip(hb(HELPED), 0, 1), beat=hb(HELPED) * BT * .8); k.done(h, whand="L", warm=w1, spark=sp, alive=np.clip(hb(HELPED + 3), 0, 1), beat=hb(HELPED + 3) * np.roll(BT, 4) * .8); k.sheets = sheets(F, HE.tolist() + [1.0])
    wk = curve([(626, .12), (GRAB, .2), (676, 1), (705, 1)], F, A.sstep); lights(k, (4.0, 1.25), z=.95, warm=wk, cool=1 - .75 * wk, rim=1.0, back=1.0)
    return k.out(k.camera([(626, (3.84, 1.25, 1.20), 388, 10, 6), (705, (3.98, 1.25, 1.28), 396, 6, 5)], focus=curve([(626, (3.9, 1.3, .8)), (705, (4.1, 1.25, 1.3))], F), fstop=1.8), win=.6, wstep=15.0)


# ------------------------------------------------------------------ it was there all along
FLASH = {9: (2, 76), 10: (4, 186), 11: (6, 497)}


def flash(u):
    src, f0 = FLASH[u]; sh = dict(unit(src)); sh["off"] = f0 - RANGE[src][0]; n = sh["n"]; h = next(a for a in sh["actors"] if a["name"] == "helper"); c0 = h["fr"]["C"][0]
    sh["lights"] = [dict(L, e=L["e"] * .5) for L in sh["lights"]] + [dict(loc=(c0[0] + .5, c0[1] - 1.7, 2.3), aim=(c0[0], c0[1], 1.0), col=(1.0, .88, .74), e=17, size=.35, k=np.ones(n), only="helper")]
    c = dict(sh["cam"]); c["focus"] = np.linalg.norm(c["loc"] - h["fr"]["C"], axis=1); c["fstop"] = np.full(n, 2.8); sh["cam"] = c; sh["flash"] = 1; sh["src"] = src; return sh


UNITS = {1: shot1, 2: shot2, 3: shot3, 4: shot4, 5: shot5, 6: shot6, 7: shot7, 8: shot8, 13: shot13, 9: lambda: flash(9), 10: lambda: flash(10), 11: lambda: flash(11), 12: shot12}


@functools.lru_cache(None)
def unit(u):
    return UNITS[u]()


def project(sh, i, p):
    c = sh["cam"]; f = A.unit(c["aim"][i] - c["loc"][i]); r = A.unit(np.cross(f, Z)); u = np.cross(r, f); d = np.asarray(p, float) - c["loc"][i]; z = d @ f; s = 1920 * c["lens"][i] / 36 / z
    return np.array([540 + (d @ r) * s, 960 - (d @ u) * s, z])
