"""Film 7: How many "I'm fine"s until someone asks again?  Choreography, cameras and light of every shot.
unit(u) -> dict for film7_stage.Stage.begin()/frame().  Film frames 1-810."""
import math, functools
import numpy as np
import anim as A, body_v12 as B, v4_helpers as H4
from v12_fake_friends import curve, u_, bump, beat, soften, tails

g = 0.0
Z = np.array([0, 0, 1.0])
RANGE = {1: (1, 64), 2: (65, 116), 3: (117, 168), 4: (169, 372), 5: (373, 452), 6: (453, 545), 7: (546, 640), 8: (641, 652), 9: (653, 664), 10: (665, 676), 11: (677, 810)}
FLASH = {8: (1, 40), 9: (2, 99), 10: (3, 152)}                      # unit -> (source unit, first source frame), same cameras
SEAT, HX, SX, SY = .44, 0.0, .63, .08                               # bench height; the two places on it
BX0, BX1 = -.36, 1.06                                               # ends of the bench
PEL = SEAT + .02 + .085
QP = np.array([1.62, 3.40])                                         # where the quiet one has stopped, from the first frame on
WARM_KEY, COOL_KEY, RIM = (1.0, 0.72, 0.44), (0.40, 0.58, 1.0), (1.0, 0.80, 0.55)
REST = dict(handL=[0.03, 0.165, -0.555], handR=[0.03, -0.165, -0.555], elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
T1, T2, T3, T99, TOUCH, GLOW, TICK = 8, 77, 131, 397, 484, 562, 572
TAKE = 171 + 192 * (np.arange(1, 96) / 95) ** (1 / 1.30)            # the moment of each of the next 95 (4 .. 98)


def fine(f):
    if f < T1: return 0
    if f < T2: return 1
    if f < T3: return 2
    if f < 169: return 3
    return 3 + int((TAKE <= f).sum()) + int(f >= T99)


def asked(f):
    return int(f >= TICK)


class Take:
    def __init__(self, u, shift=0):
        self.u = u; f0, f1 = RANGE[u]; self.n = f1 - f0 + 1; self.F = f0 + np.arange(self.n) - float(shift); self.ts = self.F / 30.0; self.act = []; self.lights = []; self.cup = None

    def T(self, f):
        return f / 30.0

    def full(self, v):
        return np.broadcast_to(np.asarray(v, float), self.n)

    def char(self, name, x, y, yaw, width=.10):
        c = A.Character(name, x, y, yaw, ground=g, dur=60); c.key(-20, breathe=1.0); c.feet_at(-20, x, y, yaw, width=width); c.key(-20, **REST); return c

    def body(self, c, rows, names=("lean", "head_p", "head_y", "twist", "side")):
        """walkers keep their gait: what is asked here is added to it (lean counts from 3)"""
        for j, nm in enumerate(names):
            if any(e[0] == "step" for e in c.events) and nm in ("lean", "twist", "side"):
                v = c.T[nm].sample(self.ts)[:, 0] + curve([(r[0], r[j + 1] - 3 * (nm == "lean")) for r in rows], self.F); c.T[nm].k.clear(); c.T[nm].dense(self.ts, v); continue
            for r in rows:
                c.key(self.T(r[0]), **{nm: r[j + 1]})

    def hands(self, c, sd, keys, elbow=None):
        """keys: (frame, where[, lift]); where = world point, ("L",fwd,left,up) from the shoulders, ("W",) = the walk's own swing, or a (n,3) path"""
        if elbow is not None:
            c.key(-20, **{"elbow" + sd: elbow})
        c.T["w" + sd].k.clear(); c.T["w" + sd].key(-20, 0.0); r = c.evaluate(self.ts); n = self.n
        def at(s):
            if isinstance(s, tuple) and s[0] == "L":
                return r["S"] + r["fb"] * s[1] + r["lb"] * s[2] + r["sp"] * s[3]
            if isinstance(s, tuple) and s[0] == "W":
                return r["hand" + sd]
            return np.broadcast_to(np.asarray(s, float), (n, 3))
        out = at(keys[0][1]).copy()
        for (f0, *_), (f1, s, *l) in zip(keys, keys[1:]):
            m = self.F >= f0; u = u_(self.F, f0, f1)[:, None]; v = out * (1 - u) + at(s) * u; v = v + Z * (np.sin(np.pi * u) * (l[0] if l else 0)); out = np.where(m[:, None], v, out)
        c.T["hand" + sd + "w"].k.clear(); c.T["hand" + sd + "w"].dense(self.ts, out); c.T["w" + sd].k.clear(); c.T["w" + sd].key(-20, 1.0)
        return out

    def done(self, c, **k):
        """thumb=(side, amount) puts a raised thumb on that hand"""
        r = c.evaluate(self.ts); a, b, h = B.segs(r); n = self.n
        ac = dict(name=c.name, a=a, b=b, h=h, fr=r, alive=np.ones(n), beat=np.zeros(n)); ac.update(k)
        if ac.get("scarf"):
            ac["scarf"] = tails(self, a, b, r, *ac["scarf"])
        import stage_v12 as G
        G.quats(ac); self.act.append(ac); return ac

    def camera(self, keys, lens=60.0, fstop=1.8, focus=None):
        """keys: (frame, aim xyz, px per metre at the aim point, azimuth deg from straight-on, height angle deg)"""
        K = [(f, np.r_[aim, math.log(ppm), az, el]) for f, aim, ppm, az, el in keys]; V = curve(K, self.F, A.ease).reshape(self.n, -1)
        aim = V[:, :3]; d = 1920 * lens / 36 / np.exp(V[:, 3]); az, el = np.radians(V[:, 4]), np.radians(V[:, 5])
        loc = aim + d[:, None] * np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1); fd = d if focus is None else np.linalg.norm(loc - focus, axis=1)
        return dict(loc=loc, aim=aim, lens=np.full(self.n, lens), focus=fd, fstop=np.broadcast_to(fstop, self.n))

    def out(self, cam, **k):
        """year: 0 summer, .25 autumn, .5 winter, .75 spring, 1 summer ...; sun: strength of the sun"""
        full = self.full
        d = dict(u=self.u, n=self.n, sub=1, F=self.F, actors=self.act, coins=[], cam=cam, lights=self.lights, snow=full(0), win=full(0), wstep=full(1.0), ad=full(0), year=full(0), sun=full(1.0), fall=full(0), cup=self.cup)
        for q, v in k.items():
            d[q] = full(v) if q in ("snow", "year", "sun", "fall") else v
        return d


def light(k, c, warm=1.0, cool=.2, rim=1.0, side=-1):
    x, y = c; full = k.full
    k.lights = [dict(loc=(x + side * 1.9, y - 2.4, 2.7), aim=(x, y, 1.0), col=WARM_KEY, e=60, size=1.2, k=full(warm)),
                dict(loc=(x + side * 1.7, y - 2.4, 2.5), aim=(x, y, 1.0), col=COOL_KEY, e=34, size=1.4, k=full(cool)),
                dict(loc=(x - side * 1.9, y + 1.7, 2.7), aim=(x, y, 1.1), col=RIM, e=85, size=.7, k=full(rim))]


# ------------------------------------------------------------------ people
def sit(k, name="he", yaw=-90, x=HX):
    c = k.char(name, x, SY, yaw); c.key(-20, hip_h=PEL, footL=[x + .13, -.40, g + A.ANK], footR=[x - .10, -.40, g + A.ANK], fyawL=-80, fyawR=-96); return c


def knee(k, c, sd):
    """a hand resting on the knee"""
    r = c.evaluate(k.ts); return r["knee" + sd] + np.array([.030 if sd == "L" else -.030, .035, .131])


UP = ("L", .34, .23, -.03)                                          # where the thumbs-up is shown: beside the chest, clear of head and body


def quiet_pose(k, c, f0=-600):
    """stopped mid-walk: one foot still points onward, the chest has turned back to the bench"""
    x, y = QP; T = k.T(f0); c.key(T, root=[x, y], yaw=-52, hip_h=A.STAND_H - .012, footL=[x + .17, y + .09, g + A.ANK], footR=[x - .13, y - .06, g + A.ANK], fyawL=-8, fyawR=-62, fpitchL=0, fpitchR=0, lean=4, head_p=5, head_y=-36, twist=-24, side=0, hip_off=[0, 0, 0], **REST)


def quiet(k):
    c = k.char("quiet", *QP, -52); quiet_pose(k, c); c.key(-20, handL=[.05, .17, -.55], handR=[.02, -.17, -.55]); return k.done(c, scarf=[(10, 7), .22])


def strollers(k, off=0):
    """people far behind who simply keep walking; one clock for the whole opening, so the loop has no seam"""
    for i, (x0, y, d, v, bun) in enumerate(((-1.6, 4.20, 1, 1.12, 0), (3.6, 2.72, -1, 1.05, 1), (-7.2, 5.15, 1, 1.20, 1), (6.6, 4.68, -1, 1.10, 0), (-4.6, 2.22, 1, 1.0, 0), (9.6, 1.80, -1, 1.15, 0))):
        # x0 = place at film frame 1 (acting time 1)
        t0, t1 = -8.0, 9.0; xs = x0 + d * v * t0; c = k.char(f"walk{i}", xs, y, 0 if d > 0 else 180); c.walk(t0, t1, [(xs, y), (x0 + d * v * t1, y)], step=.60, lift=.07, lean=3, arm_swing=22, speed_curve=lambda u: u); H4.unwrap_feet(c); arms(c)
        r = c.evaluate(k.ts); X = r["P"][:, 0]; vis = (np.abs(X - .6) < 4.6)
        if vis.any():
            k.done(c, bun=bool(bun), vis=vis)


CAM = {1: ((.12, 0, 1.235), 530, -10, 2), 2: ((.16, 0, 1.225), 535, -3, 2), 3: ((.10, 0, 1.225), 540, -15, 2)}


def cam(k, u, push=0):
    f0, f1 = RANGE[u]; a, p, az, el = CAM[u]; return k.camera([(-900, a, p, az, el)], focus=np.tile([HX + .05, -.05, 1.1], (k.n, 1)))


def arms(c):
    """everyone hurries with bent arms, hands up and clear in front: in profile no round hand lies over hips or chest"""
    for nm in ("handL", "handR"):
        t = c.T[nm]; t.k = {q: np.array([.262 + .17 * (v[0] - .03), v[1] * .92, -.115 + .24 * (v[0] - .03)]) for q, v in t.k.items()}
    c.key(-20, elbowL=[-.75, .35, -.60], elbowR=[-.75, -.35, -.60])


def leave(w, k, f0, pts, dur, turn=9, yaw=180, lean=2, dirn=None):
    H4.pivot(w, k.T(f0), k.T(f0 + turn), yaw, maxstep=100, direction=dirn); w.walk(k.T(f0 + turn), k.T(f0 + turn + dur), pts, step=.58, lift=.07, lean=lean, arm_swing=28, settle=.1); H4.unwrap_feet(w); arms(w)


def sofa(c, k, f0):
    """arms start to swing gradually, not on a single frame; from frame f0 on"""
    from scipy.ndimage import gaussian_filter1d
    tt = np.arange(k.ts[0] - .5, k.ts[-1] + .5, 1 / 30); mix = np.clip((tt - k.T(f0)) * 5, 0, 1)
    for nm in ("handL", "handR", "twist", "lean", "side"):
        v0 = c.T[nm].sample(tt); v = gaussian_filter1d(v0, 3.2, axis=0, mode="nearest"); m = mix[:, None]; c.T[nm].k.clear(); c.T[nm].dense(tt, v0 * (1 - m) + v * m)


# ------------------------------------------------------------------ shot 1, and the last shot that runs into it
def loop(u):
    """unit 1: acting time 1..64.  unit 11: the same place at acting time -133..0, with someone new on the bench and him in the quiet one's place"""
    last = u == 11; k = Take(u, 810 if last else 0); F, T = k.F, k.T; n = k.n; one = np.ones(n)
    he = sit(k, "sitter" if last else "he")
    k.body(he, [(-133, 22, 32, -10, 0, 0), (-122, 22, 32, -14, 0, 0), (-108, 1, -4, -20, 0, 0), (-92, 1, -4, 16, 4, 0), (-80, 2, -2, 26, 6, 0), (-60, 27, 40, 4, 0, 0), (-20, 28, 41, 0, 0, 0), (-9, 19, 26, -18, -3, 0), (0, 7, 7, -32, -7, 0), (8, 0, -7, -38, -9, 0), (28, 0, -6, -38, -9, 0), (35, 1, -1, -32, -6, 0), (51, 27, 40, -4, 0, 0), (64, 29, 42, -2, 0, 0)])
    kl, kr = knee(k, he, "L"), knee(k, he, "R"); k.hands(he, "R", [(-400, kr), (900, kr)], elbow=[-.30, -.70, -.45])
    k.hands(he, "L", [(-400, kl), (-122, kl), (-106, UP, .02), (-80, UP), (-64, kl, .02), (-12, kl), (6, UP, .02), (34, UP), (49, kl, .02), (900, kl)], elbow=[-.25, .75, -.60])
    th = curve([(-116, 0), (-107, 1), (-78, 1), (-70, 0), (-9, 0), (1, .85), (5, 1), (35, 1), (43, 0)], F)
    k.done(he, thumb=("L", th), alive=one * 0, deep=curve([(36, 0), (62, .18)], F, A.sstep))
    # the friend: a pat on the shoulder, a wave, gone
    w = k.char("friend", -2.55, .02, 0); w.walk(T(-74), T(-18), [(-2.55, .02), (-.665, -.04)], step=.58, lift=.07, lean=3, arm_swing=26, settle=.1); w.key(T(-14), yaw=0)
    leave(w, k, 23, [(-.665, -.04), (-3.0, .15)], 46, turn=13, yaw=180, dirn=1)
    k.body(w, [(-12, 5, 8, 0, 0, 0), (-4, 10, 18, 0, 6, 0), (12, 10, 18, 0, 6, 0), (20, 4, 6, -8, 0, 0)]); H4.unwrap_feet(w); sofa(w, k, 22)
    sh = he.evaluate(k.ts)["shoR"] + np.array([-.075, -.02, .085]); pat = sh + Z * (.05 * np.exp(-((F - 6) / 1.8) ** 2) + .05 * np.exp(-((F + 0.5) / 1.6) ** 2) * 0)[:, None]
    k.hands(w, "R", [(-400, ("W",)), (-16, ("W",)), (-3, pat, .05), (11, pat), (24, ("L", .26, -.27, .10), .02), (29, ("L", .26, -.24, .12)), (42, ("W",))], elbow=[-.25, -.75, -.55]); k.hands(w, "L", [(-400, ("W",)), (-30, ("W",)), (-14, np.array([-.645, .17, .84])), (17, np.array([-.645, .17, .84])), (29, ("W",))]); k.done(w)
    strollers(k)
    if last:
        x, y = QP; h = k.char("he", -1.15, 1.24, 0); h.walk(T(-150), T(-64), [(-1.15, 1.40), (-.1, 1.48), (.80, 2.35), (x - .55, y), (x, y)], step=.60, lift=.07, lean=3, arm_swing=22, settle=.12, end_yaw=0); arms(h)
        H4.unwrap_feet(h); H4.foot_step(h, "R", T(-60), T(-50), np.array([x - .13, y - .06]), -62); H4.foot_step(h, "L", T(-51), T(-41), np.array([x + .17, y + .09]), -8); quiet_pose(k, h, -40); h.key(T(-62), yaw=0, root=[x, y]); h.key(T(-62), head_y=0, twist=0, lean=3)
        k.body(h, [(-134, 3, 6, -40, -20, 0), (-122, 3, 6, -34, -14, 0), (-108, 3, 4, -10, 0, 0), (-90, 3, 4, -10, 0, 0), (-70, 3, 5, -52, -10, 0), (-44, 3, 5, -36, 0, 0)]); H4.unwrap_feet(h)
        BT = beat(F - 0); k.done(h, beat=BT * 1.0)
        f = k.char("quiet", -.80, .84, 0); f.walk(T(-150), T(-50), [(-.80, .76), (.6, .84), (3.4, 1.45)], step=.60, lift=.07, lean=3, arm_swing=22, settle=.1); H4.unwrap_feet(f); arms(f); k.body(f, [(-150, 3, 4, 22, 4, 0), (-116, 3, 4, 22, 4, 0), (-96, 3, 3, 0, 0, 0)]); k.done(f, beat=BT * .8, scarf=[(12, 8), .3])
    else:
        quiet(k)
    light(k, (HX, .1), warm=1.0, cool=.2); return k.out(cam(k, 1))


def shot2():
    """a colleague lifts a coffee without stopping"""
    k = Take(2); F, T = k.F, k.T; n = k.n; one = np.ones(n); he = sit(k)
    k.body(he, [(65, 14, 20, 14, 2, 0), (76, 2, -5, 38, 8, 0), (92, 2, -4, 42, 9, 0), (97, 4, 2, 36, 7, 0), (110, 31, 43, 4, 0, 0), (116, 32, 44, 2, 0, 0)])
    kl, kr = knee(k, he, "L"), knee(k, he, "R"); k.hands(he, "R", [(0, kr), (900, kr)], elbow=[-.30, -.70, -.45]); up = ("L", .34, .22, -.07); k.hands(he, "L", [(0, kl), (59, kl), (75, up, .02), (96, up), (109, kl, .02), (900, kl)], elbow=[-.25, .75, -.60])
    k.done(he, thumb=("L", curve([(62, 0), (72, 1), (96, 1), (104, 0)], F)), alive=one * 0, deep=curve([(97, .18), (114, .36)], F, A.sstep))
    w = k.char("colleague", -.55, .82, 0); w.walk(T(40), T(122), [(-.55, .80), (2.75, .98)], step=.60, lift=.07, lean=3, arm_swing=22, settle=.1); H4.unwrap_feet(w); arms(w)
    k.body(w, [(60, 3, 6, -40, -30, 0), (82, 3, 6, -52, -34, 0), (94, 3, 3, 0, 0, 0)], ("lean", "head_p", "head_y", "twist", "side")[:4])
    q = [(0, ("L", .26, -.13, -.20)), (62, ("L", .26, -.13, -.20)), (71, ("L", .31, -.17, .12)), (82, ("L", .31, -.17, .12)), (94, ("L", .26, -.13, -.20))]; k.hands(w, "R", q, elbow=[-.2, -.75, -.65]); a = k.done(w); r = a["fr"]
    lf = A.unit(r["lb"] * [1, 1, 0]); tl = curve([(62, 0), (71, 9), (82, 9), (94, 0)], F); up_ = A.rot_axis(np.tile(Z, (n, 1)), lf, np.radians(-tl)); k.cup = dict(p=r["handR"] + lf * (.032 + A.R_HAND - .008) - up_ * .055, up=up_)
    strollers(k); quiet(k); light(k, (HX, .1), warm=.9, cool=.3); return k.out(cam(k, 2))


def shot3():
    """a neighbour gives the same thumb back and is gone"""
    k = Take(3); F, T = k.F, k.T; n = k.n; he = sit(k)
    k.body(he, [(117, 24, 34, -6, 0, 0), (119, 22, 31, -10, 0, 0), (132, 6, 1, -36, -7, 0), (147, 6, 1, -38, -8, 0), (152, 8, 6, -30, -5, 0), (164, 35, 46, -2, 0, 0), (168, 35.5, 46, -2, 0, 0)])
    kl, kr = knee(k, he, "L"), knee(k, he, "R"); k.hands(he, "R", [(0, kr), (900, kr)], elbow=[-.30, -.70, -.45]); up = ("L", .32, .22, -.13); k.hands(he, "L", [(0, kl), (117, kl), (131, up, .02), (150, up), (163, kl, .02), (900, kl)], elbow=[-.25, .75, -.60])
    k.done(he, thumb=("L", curve([(119, 0), (129, 1), (150, 1), (158, 0)], F)), alive=np.zeros(n), deep=curve([(151, .36), (167, .54)], F, A.sstep))
    w = k.char("neighbour", -.70, .10, -10); w.feet_at(T(100), -.70, .10, -10); leave(w, k, 143, [(-.70, .10), (-3.2, .35)], 44, turn=12, yaw=178, dirn=1)
    k.body(w, [(110, 3, 10, 0, 0, 0), (121, 6, 14, 0, 6, 0), (138, 6, 14, 0, 6, 0), (145, 3, 5, 0, 0, 0)]); sofa(w, k, 143); up = ("L", .33, -.17, -.02)
    k.hands(w, "R", [(0, ("L", .16, -.19, -.42)), (114, ("L", .18, -.19, -.38)), (127, up, .02), (140, up), (155, ("W",))], elbow=[-.25, -.75, -.60]); k.hands(w, "L", [(0, np.array([-.66, .27, .84])), (137, np.array([-.66, .27, .84])), (149, ("W",))]); k.done(w, bun=True, thumb=("R", curve([(116, 0), (125, 1), (140, 1), (147, 0)], F)))
    strollers(k); quiet(k); light(k, (HX, .1), warm=.8, cool=.4); return k.out(cam(k, 3))


# ------------------------------------------------------------------ the years: everyone passes, he answers, slower and lower
PUMP = ((170, 17), (187, 14), (201, 14), (215, 15), (230, 16), (246, 18), (265, 20), (286, 23), (310, 27), (338, 32))


def crowd(k, n, t0, ts_, slots=9, seed=12):
    """one crossing per tick of the score, all behind the bench"""
    import stage_v12 as G
    rng = np.random.default_rng(seed); W = 2.5; H = .22 / 30; lanes = [[] for _ in range(slots)]; free = np.full(slots, -1e9)
    for i, t in enumerate(ts_):
        dur = max(9.0, 15 - 6 * i / len(ts_)); s = int(np.argmin(free)); a = max(t - dur * .5, free[s]); b = a + dur; free[s] = b + .5; lanes[s].append((a, b, 1 if i % 2 else -1, rng.uniform(.78, 2.1), rng.uniform(.94, 1.04)))
    for s, L in enumerate(lanes):
        Q = [np.zeros((n, 15, 3)) for _ in range(9)]; vis = np.zeros(n, bool); FR = {kk: np.tile([1., 0, 0] if kk in ("fb", "hf") else [0, 0, 1.0], (n, 1)) for kk in ("P", "C", "S", "H", "sp", "fb", "lb", "hf", "hu")}
        for a, b, d, y, sp in L:
            idx = np.arange(max(0, math.ceil(a - t0)), min(n - 1, int(b - t0)) + 1)
            if len(idx) < 2: continue
            c = A.Character("c", -d * 2.0, y, 0 if d > 0 else 180, ground=g, dur=40); c.key(-20, **REST); c.walk(0, W, [(.2 - d * 2.1, y), (.2 + d * 2.1, y)], step=.62, lift=.07, lean=4, arm_swing=26, speed_curve=lambda u: u, settle=.05); arms(c)
            hy = -60 if d > 0 else 60; c.key(0, head_y=0); c.key(W * .5, head_y=hy * .6, twist=hy * .2); c.key(W, head_y=0)
            tl = (idx + t0 - a) / (b - a) * W; tl = np.clip(tl, .03, W - .03); dt = W / (b - a) * .5; al = np.concatenate([tl, tl - dt, tl + dt]); al = np.clip(al, 0, W); r = c.evaluate(np.sort(al)); o = np.argsort(np.argsort(al)); m = len(idx); aa, bb, hh = B.segs(r)
            for z in range(3):
                e = o[z * m:(z + 1) * m]
                for j, src in enumerate((aa, bb, hh)): Q[z * 3 + j][idx] = src[e]
            for kk in FR: FR[kk][idx] = r[kk][o[:m]]
            vis[idx] = True
        ac = dict(name=f"crowd{s}", a=Q[0], b=Q[1], h=Q[2], prev=(Q[3], Q[4], Q[5]), next=(Q[6], Q[7], Q[8]), dtv=1 / 30, fr=FR, alive=np.ones(n), beat=np.zeros(n), vis=vis, bun=s % 3 == 1); G.quats(ac); k.act.append(ac)


def years_go(F):
    """where the year stands during the time-lapse: summer, a whole year, and on into the next winter"""
    return curve([(169, 0), (374, 1.5)], F, lambda x: np.clip(x, 0, 1) * .9 + .1 * A.sstep(x))


def shot4():
    k = Take(4); F, T = k.F, k.T; n = k.n; he = sit(k); s = lambda f: (f - 169) / 203
    sag = lambda f: (33 + 8 * s(f), 44 + 5 * s(f)); rows = [(169, *sag(169), 0, 0, 0)]; hk = []; tk = [(168, 0)]; kl0 = None
    for i, (f, p) in enumerate(PUMP):
        q = i / (len(PUMP) - 1); hy = (-30 if i % 2 else 30) * (1 - .6 * q); a, b, c, d = f, f + p * .36, f + p * .60, f + p * .98; lo = sag(d); lf = 1 - q * .72
        rows += [(b, lo[0] - 27 * lf, lo[1] - 42 * lf, hy, hy * .2, 0), (c, lo[0] - 26 * lf, lo[1] - 40 * lf, hy, hy * .2, 0), (d, *lo, 0, 0, 0)]; hk.append((a, b, c, d, q)); tk += [(a + .5, 0), (b - .5, 1), (c, 1), (d - p * .12, 0)]
    k.body(he, rows); kl, kr = knee(k, he, "L"), knee(k, he, "R"); k.hands(he, "R", [(0, kr), (900, kr)], elbow=[-.30, -.70, -.45]); K = [(0, kl), (169, kl)]
    for a, b, c, d, q in hk:
        up = ("L", .32 - .04 * q, .22, -.12 - .07 * q); K += [(b, up), (c, up), (d, kl)]
    k.hands(he, "L", K, elbow=[-.25, .75, -.60]); sn = curve([(255, 0), (268, .5), (284, .5), (296, 0), (352, 0), (372, .55)], F)
    k.done(he, thumb=("L", curve(tk, F)), alive=np.zeros(n), deep=curve([(172, .54), (345, 1)], F, lambda x: np.clip(x, 0, 1)), snow=sn); quiet(k); crowd(k, n, 169, TAKE); light(k, (HX, .1), warm=curve([(169, .8), (360, .12)], F), cool=curve([(169, .4), (360, 1.0)], F), rim=curve([(169, 1), (360, .6)], F))
    y = years_go(F); wn = winter(y); d = k.out(cam3(k), snow=wn, year=y, sun=1 - .75 * wn, fall=wn * .9); d["shutter"] = .24; return d


def cam3(k):
    a, p, az, el = CAM[3]; return k.camera([(169, a, p, az, el), (372, a, p * 1.02, az, el)], focus=np.tile([HX + .05, -.05, 1.1], (k.n, 1)))


def winter(y):
    """0..1 how deep the winter is at year y"""
    x = (np.asarray(y, float) % 1); return np.clip(1 - np.abs(x - .5) / .17, 0, 1) ** .7


WINTER = dict(year=1.5, snow=.92, sun=.22, fall=.8)


def shot5():
    """nobody is there.  He answers anyway"""
    k = Take(5); F, T = k.F, k.T; n = k.n; he = sit(k)
    k.body(he, [(373, 41, 49, 0, 0, 0), (378, 41, 48, 0, 0, 0), (390, 16, 8, -26, -5, 0), (398, 14, 4, -32, -6, 0), (404, 14, 4, -32, -6, 0), (413, 14, 5, 26, 5, 0), (418, 15, 7, 26, 5, 0), (435, 43, 51, 0, 0, 0), (452, 44, 52, 0, 0, 0)])
    kl, kr = knee(k, he, "L"), knee(k, he, "R"); k.hands(he, "R", [(0, kr), (900, kr)], elbow=[-.30, -.70, -.45]); up = ("L", .33, .22, -.13); lo = ("L", .33, .22, -.17); k.hands(he, "L", [(0, kl), (380, kl), (396, up, .02), (404, up), (419, lo), (430, kl), (900, kl)], elbow=[-.25, .75, -.60])
    k.done(he, alive=np.zeros(n), deep=np.ones(n), thumb=("L", curve([(384, 0), (394, 1), (417, 1), (426, 0)], F)), snow=k.full(.55)); light(k, (HX, .1), warm=.10, cool=1.0, rim=.6)
    return k.out(k.camera([(373, (.16, 0, 1.0), 600, 4, 2), (452, (.16, 0, 1.0), 640, 4, 2)], focus=np.tile([HX + .05, -.05, 1.1], (n, 1))), **WINTER)


HOLD = np.array([.205, -.325, .640])                                 # where the two hands come to rest: on his own knee
OVER = np.array([.052, .010, .100])                                # her hand lies on top of his


def held(F, h):
    """path of his hand once it is held: down from the raised thumb to the bench"""
    u = u_(F, 494, 524)[:, None]; return h * (1 - u) + HOLD * u + np.array([.02, -.05, 0]) * np.sin(np.pi * u)


def shot6():
    """steps.  Out of habit the thumb goes up again; a hand closes over it and takes it down"""
    k = Take(6); F, T = k.F, k.T; n = k.n; he = sit(k)
    k.body(he, [(453, 44, 52, 0, 0, 0), (460, 42, 47, 6, 0, 0), (474, 12, 2, 34, 7, 0), (484, 12, 4, 36, 7, 0), (496, 16, 20, 22, 4, 0), (512, 18, 24, 18, 3, 0), (530, 15, 8, 40, 7, 0), (545, 16, 10, 40, 7, 0)])
    kl, kr = knee(k, he, "L"), knee(k, he, "R"); k.hands(he, "R", [(0, kr), (900, kr)], elbow=[-.30, -.70, -.45])
    up = np.array([.255, -.265, .965]); he.key(T(488), elbowL=[-.25, .75, -.60]); he.key(T(526), elbowL=[-.60, .20, -.75]); hp = curve([(461, kl[0]), (476, up)], F); hp = hp + Z * (.02 * np.sin(np.pi * u_(F, 461, 476)))[:, None]; w0 = u_(F, 461, 470)[:, None]; hp = np.where((F < 470)[:, None], kl * (1 - w0) + hp * w0, hp); hp = np.where((F >= 484)[:, None], held(F, up), hp)
    he.T["handLw"].k.clear(); he.T["handLw"].dense(k.ts, hp); he.T["wL"].k.clear(); he.T["wL"].key(-20, 1.0); th = curve([(464, 0), (474, 1), (481, 1), (491, 0)], F)
    k.done(he, alive=np.zeros(n), deep=np.ones(n), thumb=("L", th), snow=k.full(.55))
    fr = arrive(k, hp); k.done(fr, scarf=[(12, 8), .3], snow=k.full(.35)); light(k, (HX + .3, 0), warm=.22, cool=1.0, rim=.7)
    return k.out(k.camera([(453, (.32, 0, 1.17), 565, 5, 2), (505, (.33, 0, 1.17), 575, 5, 2), (545, (.33, 0, 1.08), 620, 5, 2)], focus=np.tile([HX + .2, -.12, 1.1], (n, 1))), **WINTER)


def arrive(k, hp):
    F, T = k.F, k.T; fr = k.char("quiet", 2.1, -.62, 180); fr.walk(T(424), T(473), [(2.35, -.66), (1.2, -.60), (.72, -.44)], step=.56, lift=.06, lean=3, arm_swing=18, settle=.15, end_yaw=212); H4.unwrap_feet(fr); arms(fr)
    y1 = 212.0; fr.key(T(478), yaw=y1, root=[.72, -.44], hip_h=A.STAND_H); fr.key(T(504), yaw=y1, root=[.72, -.44], hip_h=A.STAND_H); fr.key(T(532), yaw=262, root=[SX, SY], hip_h=PEL); fr.key(T(900), yaw=262, root=[SX, SY], hip_h=PEL)
    for f, v in ((492, None),):                                     # small steps square the feet to the bench before sitting
        H4.foot_step(fr, "L", T(490), T(498), np.array([SX + .10, -.40]), 272, lift=.03); H4.foot_step(fr, "R", T(498), T(506), np.array([SX - .10, -.41]), 262, lift=.03)
    k.body(fr, [(466, 3, 6, 0, 0, 0), (482, 12, 24, 0, 8, 0), (494, 14, 26, 0, 8, 0), (504, 16, 24, -6, 4, 0), (517, 27, 14, -12, 0, 0), (532, 11, 8, -32, -8, 0), (545, 11, 10, -34, -8, 0)]); H4.unwrap_feet(fr)
    fr.key(T(478), hip_off=[0, 0, 0]); c = hp + OVER * np.array([1, 1, 1]) + Z * (.030 * (1 - u_(F, 482, 492)))[:, None]; r = None
    k.hands(fr, "R", [(0, ("W",)), (462, ("W",)), (TOUCH, c, .10), (900, c)], elbow=[-.30, -.30, -.90]); fr.key(T(505), elbowR=[-.30, -.30, -.90]); fr.key(T(532), elbowR=[-.70, .15, -.70]); rr = fr.evaluate(k.ts); kn = rr["kneeL"] + np.array([0, .035, .134])
    k.hands(fr, "L", [(0, ("W",)), (464, ("W",)), (489, hp + np.array([.105, -.065, -.010]), .02), (502, hp + np.array([.105, -.065, -.010])), (531, kn, .08), (900, kn)], elbow=[-.30, .70, -.45]); return fr


def shot7():
    """his body gives first; then the warmth, from the held hand to the heart"""
    k = Take(7); F, T = k.F, k.T; n = k.n; he = sit(k)
    k.body(he, [(546, 16, 12, 38, 7, 0), (551, 15, 14, 34, 6, 0), (566, 34, 46, 4, 0, 0), (574, 34, 44, 4, 0, 3), (600, 27, 32, -4, 0, 19), (640, 28, 33, -4, 0, 20)]); he.key(T(568), head_r=0); he.key(T(600), head_r=14); he.key(T(640), head_r=15)
    kr = knee(k, he, "R"); k.hands(he, "R", [(0, kr), (900, kr)], elbow=[-.30, -.70, -.45]); he.key(-20, elbowL=[-.60, .20, -.75]); he.T["handLw"].k.clear(); he.T["handLw"].key(-20, HOLD); he.T["wL"].k.clear(); he.T["wL"].key(-20, 1.0)
    warm = curve([(GLOW, -.05), (574, .45), (590, 1.1), (612, 2.7), (640, 2.7)], F, A.sstep); hb = curve([(574, 0), (581, 1.6), (590, 1.05), (640, 1.05)], F, A.sstep); BT = beat(F - TICK); sp = curve([(GLOW - 1, 0), (GLOW + 3, .8), (604, .6), (614, 0)], F)
    k.done(he, whand="L", deep=np.ones(n), warm=warm, spark=sp, alive=np.clip(hb, 0, 1), beat=hb * BT, snow=k.full(.5))
    fr = sit(k, "quiet", 262, SX); fr.key(-20, hip_h=PEL, footL=[SX + .10, -.40, g + A.ANK], footR=[SX - .10, -.41, g + A.ANK], fyawL=272, fyawR=262)
    k.body(fr, [(546, 11, 10, -34, -8, 0), (560, 11, 10, -34, -8, 0), (570, 11, 20, -34, -8, 0), (598, 7, 12, -16, -6, -3), (640, 7, 12, -16, -6, -3)]); fr.key(T(574), head_r=0); fr.key(T(606), head_r=11); kn = knee(k, fr, "L"); k.hands(fr, "L", [(0, kn), (900, kn)], elbow=[-.30, .70, -.45]); fr.key(-20, elbowR=[-.70, .15, -.70]); fr.T["handRw"].k.clear(); fr.T["handRw"].key(-20, HOLD + OVER); fr.T["wR"].k.clear(); fr.T["wR"].key(-20, 1.0)
    k.done(fr, beat=curve([(580, 0), (590, 1)], F, A.sstep) * np.roll(BT, 4) * .8, scarf=[(10, 7), .2], snow=k.full(.3)); w = curve([(GLOW, 0), (600, 1)], F, A.sstep); light(k, (HX + .3, 0), warm=.22 + .8 * w, cool=1 - .8 * w, rim=.7 + .3 * w)
    return k.out(k.camera([(546, (.33, 0, 1.08), 680, -4, 2), (640, (.33, 0, 1.075), 790, -4, 2)], focus=np.tile([HX + .2, -.05, 1.1], (n, 1))), **{**WINTER, "sun": .22 + .6 * w, "fall": .6})


UNITS = {1: lambda: loop(1), 2: shot2, 3: shot3, 4: shot4, 5: shot5, 6: shot6, 7: shot7, 11: lambda: loop(11)}


@functools.lru_cache(None)
def unit(u):
    return UNITS[u]()


def where(f):
    """film frame -> (unit to draw, sample)"""
    u = next(k for k, (a, b) in RANGE.items() if a <= f <= b); i = f - RANGE[u][0]
    if u in FLASH:
        s, f0 = FLASH[u]; return s, f0 + i - RANGE[s][0]
    return u, i


def project(sh, i, p):
    c = sh["cam"]; f = A.unit(c["aim"][i] - c["loc"][i]); r = A.unit(np.cross(f, Z)); u = np.cross(r, f); d = np.asarray(p, float) - c["loc"][i]; z = d @ f; s = 1920 * c["lens"][i] / 36 / z
    return np.stack([540 + (d @ r) * s, 960 - (d @ u) * s, z], -1)
