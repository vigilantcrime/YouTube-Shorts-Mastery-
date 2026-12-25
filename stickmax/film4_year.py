"""Film 4: Would you sell one year of your life?  Choreography, cameras and light of every shot.
unit(u) -> dict for film4_stage.Stage.begin()/frame().  Film frames 1-810."""
import math, functools
import numpy as np
import anim as A, body_v12 as B, v4_helpers as H4
from v12_fake_friends import curve, u_, bump, beat, soften

g = 0.15
Z = np.array([0, 0, 1.0])
RANGE = {1: (1, 64), 2: (65, 110), 3: (111, 156), 4: (157, 376), 5: (377, 436), 6: (437, 530), 7: (531, 622), 8: (623, 634), 9: (635, 646), 10: (647, 658), 11: (659, 810)}
FLASH = {8: (1, 10), 9: (2, 96), 10: (3, 143)}                      # unit -> (source unit, first source frame), same cameras
BUY, SEL = np.array([3.47, .93]), np.array([4.53, 1.55])           # he stands at the left end of the stall; the seller sits behind it
TX0, TX1, TY0, TY1, TOP = 3.77, 5.14, .74, 1.38, .92               # table
HG = np.array([4.17, 1.21, 1.09])                                  # foot of the hourglass (on its wooden block)
HGH = .32
ML, MR = np.array([3.99, .94, TOP]), np.array([4.80, 1.01, TOP])   # his heap, the seller's mountain
NH = 900                                                           # coins in a full heap
WARM_KEY, COOL_KEY, RIM = (1.0, 0.70, 0.42), (0.34, 0.52, 1.0), (0.30, 0.50, 1.0)
CR, CT = .030, .0074
NEARH, FARH = np.array([3.86, .80, .92 + .066]), np.array([3.84, 1.05, .92 + .066])       # his hands resting on the edge of the table
hang = lambda k, c: (lambda r: r["P"] + r["lb"] * .17 - Z * .035)(c.evaluate(k.ts))       # the far hand hangs beside the hip, hidden behind it
REST = dict(handL=[0.03, 0.165, -0.555], handR=[0.03, -0.165, -0.555], elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])

# ------------------------------------------------------------------ score
T1, T2, T3, CUT, GLOW, NEW = 34, 86, 136, 377, 568, 659             # moments of the three trades, silence, reveal, the new night
TAKE = 162 + 204 * (np.arange(1, 57) / 56) ** (1 / 1.30)           # the moment each of the 56 years goes (56 .. 1)


def years(f):
    if f >= NEW or f < T1: return 60
    if f < T2: return 59
    if f < T3: return 58
    return 57 - int((TAKE <= f).sum())


def gold(f):
    if f >= NEW or f < T1: return 0
    if f < T2: return 1
    if f < T3: return 11
    n = int((TAKE <= f).sum())
    if n == 0: return 111
    if n >= 56: return 1000000
    v = 111 * (1000000 / 111) ** (n / 56); q = 10 ** (len(str(int(v))) - 3); return int(v // q * q) + (0 if q < 10 else 0)


# ------------------------------------------------------------------ one render unit
class Take:
    def __init__(self, u, shift=0):
        self.u = u; f0, f1 = RANGE[u]; self.n = f1 - f0 + 1; self.F = f0 + np.arange(self.n) - float(shift)   # F = acting time (film frame, or before the loop point: <= 0)
        self.ts = self.F / 30.0; self.act = []; self.coins = []; self.lights = []; self.x = {}

    def T(self, f):
        return f / 30.0

    def full(self, v):
        return np.broadcast_to(np.asarray(v, float), self.n)

    def char(self, name, x, y, yaw, width=.10):
        c = A.Character(name, x, y, yaw, ground=g, dur=60); c.key(-20, breathe=1.0); c.feet_at(-20, x, y, yaw, width=width); c.key(-20, **REST); return c

    def body(self, c, rows, names):
        for r in rows:
            c.key(self.T(r[0]), **dict(zip(names, r[1:])))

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
        r = c.evaluate(self.ts); a, b, h = B.segs(r); n = self.n
        ac = dict(name=c.name, a=a, b=b, h=h, fr=r, alive=np.zeros(n), beat=np.zeros(n)); ac.update(k)
        import stage_v12 as G
        G.quats(ac); self.act.append(ac); return ac

    def coin(self, p, d, vis):
        import char3d as C
        self.coins.append(dict(p=p, q=C.quat_track(d, np.tile([0.13, 0.31, 0.94], (self.n, 1))), vis=np.asarray(vis, bool)))

    def camera(self, keys, lens=60.0, fstop=2.0, focus=None):
        """keys: (frame, aim xyz, px per metre at the aim point, azimuth deg from straight-on, height angle deg)"""
        K = [(f, np.r_[aim, math.log(ppm), az, el]) for f, aim, ppm, az, el in keys]; V = curve(K, self.F, A.ease).reshape(self.n, -1)
        aim = V[:, :3]; d = 1920 * lens / 36 / np.exp(V[:, 3]); az, el = np.radians(V[:, 4]), np.radians(V[:, 5])
        loc = aim + d[:, None] * np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1)
        fd = d if focus is None else np.linalg.norm(loc - focus, axis=1)
        return dict(loc=loc, aim=aim, lens=np.full(self.n, lens), focus=fd, fstop=np.broadcast_to(fstop, self.n))

    def out(self, cam, **k):
        n = self.n; full = self.full
        d = dict(u=self.u, n=n, F=self.F, actors=self.act, coins=self.coins, cam=cam, lights=self.lights, snow=full(0), win=full(.62), wstep=full(1.0), stall=np.ones((n, 2)), glow=full(0),
                 years=full(60), stream=full(0), heapL=np.zeros(n, int), heapLp=np.zeros((n, 3)), heapR=np.full(n, NH), floor=full(0), tsnow=full(0))
        for q, v in {**self.x, **k}.items():
            d[q] = np.broadcast_to(v, d[q].shape) if q in d and isinstance(d[q], np.ndarray) else v
        return d


def rise(F, ts, seed=0):
    return None


def light(k, c, warm=1.0, cool=.35, rim=1.0, back=1.0, side=-1, gold=1.0):
    x, y = c; full = k.full
    k.lights = [dict(loc=(x - side * .4, y - 3.6, 2.2), aim=(x, y, 1.2), col=(1.0, .78, .50), e=70, size=3.0, k=full(gold), gold=1),
                dict(loc=(x + side * 1.9, y - 1.9, 2.9), aim=(x, y, 1.45), col=WARM_KEY, e=46, size=.8, k=full(warm)),
                dict(loc=(x + side * 1.7, y - 2.1, 2.7), aim=(x, y, 1.45), col=COOL_KEY, e=20, size=1.0, k=full(cool)),
                dict(loc=(x - side * 1.9, y + 1.5, 2.9), aim=(x, y, 1.5), col=RIM, e=80, size=.6, k=full(rim)),
                dict(loc=(x + side * 1.7, y + 1.5, 2.6), aim=(x, y, 1.5), col=(1.0, .45, .20), e=36, size=.6, k=full(back))]


# ------------------------------------------------------------------ the two of them
OFFER = np.array([4.350, 1.135, 1.130])                            # the seller's free hand: low, elbow at the body, open beside the hourglass: this, for that
SEL_EL, OLD_EL = [-.55, -.12, -.72], [-.90, 0, -.40]             # elbow while it offers / while it rests
LREST, RREST = np.array([4.68, 1.09, 1.19]), np.array([4.47, 1.16, TOP + .064])


def hips(k, c):
    """bending forward sends the hips back, so the knees stay clear of the stall"""
    l = np.clip(c.T["lean"].sample(k.ts)[:, 0] - 8, 0, 60); o = c.T["hip_off"].sample(k.ts); o[:, 0] -= l * .0022; c.T["hip_off"].k.clear(); c.T["hip_off"].dense(k.ts, o)


def seller(k, rows, lean0=21):
    """stooped gold figure on a stool.  rows: frame, lean, head_p, head_y, twist"""
    x, y = SEL; c = k.char("seller", x, y, -95); c.key(-20, hip_h=.70, lean=lean0, head_p=20, head_y=-44, twist=0)
    c.key(-20, footL=[x + .02, y - .27, g + A.ANK], footR=[x - .17, y - .20, g + A.ANK])
    k.body(c, rows, ("lean", "head_p", "head_y", "twist")); return c


def seller_done(k, c, hood=0.0, **kw):
    n = k.n; return k.done(c, gold=np.ones(n), ghand="R", hood=k.full(hood), cape=True, **kw)


def flat(p, n):
    return np.tile(np.asarray(p, float), (n, 1))


def shake(F, a, b, amp, per=13.0):
    """'no': the head goes from side to side"""
    return amp * np.sin(2 * np.pi * (F - a) / per) * np.sin(np.pi * np.clip((F - a) / (b - a), 0, 1))


def add(c, k, name, v):
    """add a dense offset to a keyed channel"""
    b = c.T[name].sample(k.ts); c.T[name].k.clear(); c.T[name].dense(k.ts, b + np.asarray(v).reshape(b.shape))


CAM1 = [(-151, (4.03, 1.0, 1.43), 552, 0, 4), (64, (4.03, 1.0, 1.43), 552, 0, 4)]
SCOOP = np.array([3.92, .86, 1.20])                               # his open hand waits here for the first coin


def loop(u):
    """the last shot (acting time -151..0) runs straight into the first (1..64): one take, cut at the loop point"""
    k = Take(u, 810 if u == 11 else 0); F, T = k.F, k.T; n = k.n; x, y = BUY
    he = k.char("he", x - 1.55, y, 0); he.walk(T(-112), T(-46), [(x - 1.55, y), (x, y)], step=.52, lift=.07, settle=.15, lean=5, arm_swing=26, end_yaw=1); H4.unwrap_feet(he)
    k.body(he, [(-46, 3, 6, 9, 0, .92), (-16, 3, 9, 11, 0, .92), (6, 17, 17, 11, 4, .905), (30, 18, 19, 11, 5, .905), (35, 18.5, 22, 11, 5, .902), (50, -3, 12, 2, 0, .918), (58, -2, 9, 4, 0, .92), (64, -1, 10, 6, 0, .92)], ("lean", "head_p", "head_y", "twist", "hip_h"))
    he.key(T(-112), hip_h=.92)
    hips(k, he); hR = k.hands(he, "R", [(-112, ("W",)), (-16, ("W",)), (6, SCOOP, .03), (34, SCOOP), (37, SCOOP - Z * .025), (51, ("L", .30, -.05, -.05), .02), (64, ("L", .30, -.05, -.045))], elbow=[-.30, -.65, -.70])
    k.hands(he, "L", [(-112, ("W",)), (64, ("W",))])
    se = seller(k, [(-151, 26, 34, -8, 0), (-122, 25, 32, -8, 0), (-102, 25, 30, -8, 0), (-88, 20, 12, -63, 0), (-70, 20, 12, -63, 0), (-52, 23, 12, -63, 4), (-30, 22, 12, -63, 3), (-14, 26, 13, -63, 5), (4, 23, 13, -63, 4), (12, 26, 14, -63, 6), (40, 23, 15, -63, 3), (52, 24, 27, -40, 2), (64, 24, 28, -38, 2)])
    add(se, k, "head_y", shake(F, -44, 6, 12)); r = se.evaluate(k.ts); H = r["H"]
    k.hands(se, "R", [(-151, RREST), (-76, RREST), (-54, OFFER + [0, 0, .01], .02), (-32, OFFER + [.01, .01, -.01]), (-14, OFFER + [0, -.02, .02]), (3, OFFER), (11, OFFER + [0, -.025, .02]), (22, OFFER + [0, -.02, .015]), (44, OFFER + [0, 0, -.005]), (64, OFFER + [.01, .01, -.015])], elbow=OLD_EL); se.key(T(-76), elbowR=OLD_EL); se.key(T(-54), elbowR=SEL_EL)
    lft = r["lb"]; k.hands(se, "L", [(-151, H + lft * .27 - r["hf"] * .10 + Z * .02), (-143, H + lft * .26 - r["hf"] * .08 + Z * .06), (-126, H + lft * .25 + r["hf"] * .13 + Z * .05, .03), (-104, LREST, .03), (6, LREST), (14, LREST + [.03, .02, -.03]), (23, LREST + [-.09, -.03, .10]), (36, LREST, .02), (64, LREST)], elbow=[-.25, .55, -.8])
    # the coin: from the seller's fingers in a high arc into his open hand
    a, b0 = LREST + [-.10, -.05, .17], hR + Z * .072; q = np.clip((F - 20) / (T1 - 20.0), 0, 1)[:, None]; p = a * (1 - q) + b0 * q + Z * (4 * .30 * q * (1 - q)); spin = (F - 20) * .95
    d = np.where(F[:, None] < T1, np.stack([np.sin(spin) * .5, -np.abs(np.cos(spin)) - .25, np.sin(spin)], -1), np.array([.12, -.80, .55])); k.coin(p, A.unit(d), (F >= 20))
    yr = curve([(6, 60.0), (T1, 59.0)], F, lambda v: np.clip(v, 0, 1)); st = np.clip((F - 5) / 3, 0, 1) * np.clip((T1 - 2 - F) / 4, 0, 1)
    light(k, (4.0, 1.1), warm=1.0, cool=.35); BT = beat(F); one = np.ones(n)
    k.done(he, alive=one, beat=BT * .8, gold=curve([(T1, 0), (T1 + 14, .094)], F), ghand="R"); hood = curve([(-146, 1.0), (-124, 0.0)], F); seller_done(k, se, hood=hood)
    return k.out(k.camera(CAM1, focus=flat([4.0, 1.05, 1.5], n), fstop=1.05), years=yr, stream=st, wstep=1.0, win=.62)


# ------------------------------------------------------------------ trades two and three
def shot2():
    k = Take(2); F, T = k.F, k.T; n = k.n; x, y = BUY; f0 = 65
    he = k.char("he", x + .03, y, 4); k.body(he, [(65, 22, 18, 8, 5, .90), (75, 32, 20, 8, 7, .89), (80, 32, 20, 8, 7, .89), (93, 17, 30, -4, 2, .905), (100, 15, 34, -6, 2, .905), (110, 16, 34, -6, 2, .905)], ("lean", "head_p", "head_y", "twist", "hip_h"))
    hips(k, he); a, m, h = np.array([4.42, .90, TOP]), np.array([4.17, .885, TOP]), np.array([3.94, .87, TOP]); s1, s2 = u_(F, 63, 75)[:, None], u_(F, 80, 93)[:, None]; sp = a * (1 - s1) + m * s1; sp = sp * (1 - s2) + h * s2
    up = Z * .055; k.hands(he, "R", [(60, [3.92, .90, 1.10]), (76, m + up + [-.085, -.02, .008], .05), (80, m + up + [-.085, -.02, .008]), (94, h + up + [-.075, -.02, .016]), (110, h + up + [-.075, -.02, .016])], elbow=[-.30, -.65, -.70])
    k.x["_"] = 0; k.hands(he, "L", [(60, np.array([3.87, 1.12, TOP + .066])), (84, np.array([3.87, 1.12, TOP + .066])), (98, h + up + [-.06, .09, .07], .05), (110, h + up + [-.06, .09, .07])])
    se = seller(k, [(65, 25, 24, -40, 3), (76, 27, 20, -63, 5), (90, 24, 13, -63, 4), (110, 23, 14, -63, 3)]); add(se, k, "head_y", shake(F, 84, 110, 9))
    k.hands(se, "R", [(60, OFFER), (72, OFFER + [0, .06, .01]), (80, OFFER + [0, .06, .01]), (94, OFFER + [0, -.02, .015]), (110, OFFER + [0, -.01, .005])], elbow=SEL_EL)
    k.hands(se, "L", [(60, a + [.095, .02, .068]), (63, a + [.095, .02, .068]), (75, m + [.115, .06, .070]), (79, m + [.13, .07, .08]), (93, LREST, .04), (110, LREST)], elbow=[-.25, .55, -.8])
    k.coin(flat([3.84, .81, TOP + CT / 2], n), flat([0, 0, 1], n), np.ones(n, bool)); light(k, (4.0, 1.1), warm=.95, cool=.35, side=-1); BT = beat(F)
    k.done(he, alive=np.ones(n), beat=BT * .75, gold=curve([(65, .094), (93, .094), (107, .150)], F), ghand="R"); seller_done(k, se)
    return k.out(k.camera([(65, (4.02, 1.02, 1.40), 575, -22, 5), (110, (4.02, 1.02, 1.40), 590, -22, 5)], focus=flat([4.0, 1.05, 1.5], n), fstop=1.0), years=curve([(66, 59.0), (T2, 58.0)], F, lambda v: np.clip(v, 0, 1)), stream=np.clip((F - 66) / 3, 0, 1) * np.clip((T2 + 2 - F) / 4, 0, 1),
                 stack=dict(p=sp), win=.62)


def shot3():
    k = Take(3); F, T = k.F, k.T; n = k.n; x, y = BUY
    he = k.char("he", x + .04, y, 6); k.body(he, [(111, 30, 22, 2, 0, .885), (119, 38, 20, 2, 0, .875), (125, 38, 22, 2, 0, .875), (140, 22, 34, 0, 0, .895), (146, 19, 40, 0, 0, .90), (151, 22, 42, 0, 0, .895), (156, 21, 42, 0, 0, .895)], ("lean", "head_p", "head_y", "twist", "hip_h"))
    hips(k, he); a, m, h = np.array([4.50, .92, TOP]), np.array([4.25, .905, TOP]), np.array([3.99, .92, TOP]); s1, s2 = u_(F, 109, 121)[:, None], u_(F, 126, 141)[:, None]; hp = a * (1 - s1) + m * s1; hp = hp * (1 - s2) + h * s2
    gr = lambda p, s: p + [-.115, .115 * s, .080]
    for sd, s in (("R", -1), ("L", 1)):
        k.hands(he, sd, [(108, [3.98, .95 + .14 * s, 1.14]), (120, gr(m, s) + [.0, 0, .07], .02), (125, gr(m, s)), (141, gr(h, s)), (145, gr(h, s) + Z * .012), (150, gr(h, s)), (156, gr(h, s))], elbow=[-.30, -.70 if sd == "R" else .70, -.55])
    se = seller(k, [(111, 27, 22, -42, 3), (121, 29, 20, -44, 5), (132, 26, 16, -63, 6), (156, 24, 17, -63, 3)]); add(se, k, "head_y", shake(F, 128, 156, 10))
    k.hands(se, "R", [(108, OFFER + [0, .03, -.005]), (117, OFFER + [0, .03, -.01]), (126, OFFER + [0, .03, -.01]), (140, OFFER + [0, -.02, .015]), (148, OFFER), (156, OFFER + [0, -.01, .01])], elbow=SEL_EL)
    k.hands(se, "L", [(108, a + [.17, .06, .07]), (110, a + [.17, .06, .07]), (121, m + [.18, .07, .07]), (125, m + [.21, .08, .10]), (140, LREST, .04), (156, LREST)], elbow=[-.25, .55, -.8])
    k.coin(flat([3.84, .81, TOP + CT / 2], n), flat([0, 0, 1], n), np.ones(n, bool)); light(k, (4.0, 1.1), warm=.9, cool=.4, side=-1); BT = beat(F)
    k.done(he, alive=np.ones(n), beat=BT * .7, gold=curve([(111, .150), (139, .150), (153, .215)], F), ghand="R"); seller_done(k, se)
    return k.out(k.camera([(111, (4.02, 1.02, 1.39), 590, 9, 0), (156, (4.02, 1.02, 1.39), 612, 9, 0)], focus=flat([4.0, 1.05, 1.5], n), fstop=1.0), years=curve([(112, 58.0), (T3, 57.0)], F, lambda v: np.clip(v, 0, 1)), stream=np.clip((F - 112) / 3, 0, 1) * np.clip((T3 + 2 - F) / 4, 0, 1),
                 wave=dict(p=hp), stack=dict(p=flat([3.90, .79, TOP], n)), win=.62)


# ------------------------------------------------------------------ time-lapse: gold up, years down, everybody leaves
CAMW = ((3.60, 1.05, 1.42), 440, 0, 4)


def friend(k, name, x, y, yaw, leave, look, bun=False, kind=0):
    F, T = k.F, k.T; c = k.char(name, x, y, yaw); c.key(-20, lean=2, head_p=5, head_y=0)
    return c


def shot4():
    k = Take(4); F, T = k.F, k.T; n = k.n; x, y = BUY; u = lambda a, b: u_(F, a, b)
    he = k.char("he", x + .02, y, 3); k.body(he, [(157, 12, 22, 0, 0, .912), (200, 14, 24, 0, 0, .91), (260, 20, 27, 0, 0, .90), (320, 27, 30, 0, 0, .885), (376, 33, 31, 0, 0, .87)], ("lean", "head_p", "head_y", "twist", "hip_h"))
    hips(k, he); tph = 2 * np.pi * (F - 157) / np.interp(F, [157, 376], [17, 13]); sw = .5 - .5 * np.cos(tph)
    far, near = np.array([4.045, .84, 1.22]), np.array([3.88, .82, 1.19]); hp = near + (far - near) * sw[:, None] + Z * (.05 * np.sin(tph))[:, None] + Z * (.07 * u(170, 340))[:, None]; hp[F > 366] = hp[F > 366]
    e = u(362, 374)[:, None]; hp = hp * (1 - e) + (near + Z * .09) * e; k.hands(he, "R", [(157, hp)], elbow=[-.30, -.65, -.70])
    k.hands(he, "L", [(157, hang(k, he)), (376, hang(k, he))], elbow=[-.3, .6, -.7])
    gd = curve([(157, .215), (330, 1.0)], F, lambda v: np.clip(v, 0, 1) ** 1.15); hb = curve([(200, 1), (268, 0)], F, A.sstep); sn = curve([(215, 0), (360, .55)], F, lambda v: np.clip(v, 0, 1))
    k.done(he, alive=np.ones(n), beat=beat(F) * .7 * hb, gold=gd, ghand="R", snow=sn)
    se = seller(k, [(157, 24, 17, -63, 3), (300, 24, 20, -63, 3), (376, 25, 26, -44, 2)]); add(se, k, "head_y", shake(F, 175, 350, 7, 22))
    k.hands(se, "R", [(157, OFFER), (344, OFFER), (370, RREST)], elbow=SEL_EL); se.key(T(344), elbowR=SEL_EL); se.key(T(370), elbowR=OLD_EL); tl = 2 * np.pi * (F - 160) / 15
    k.hands(se, "L", [(157, LREST + np.stack([-.10 * (.5 - .5 * np.cos(tl)), -.03 * (.5 - .5 * np.cos(tl)), .05 * np.sin(tl)], -1) * (1 - u(350, 366))[:, None])], elbow=[-.25, .55, -.8]); seller_done(k, se)
    # those who love him: they wait, they call, they go
    one = np.ones(n); wait = []
    a = k.char("friend1", 2.60, 1.86, -10); a.key(-20, lean=2, head_p=6, head_y=0)
    k.body(a, [(157, 2, 6, 0), (176, 5, 8, 0), (196, 3, 8, 0), (208, 3, 24, 0)], ("lean", "head_p", "head_y"))
    H4.pivot(a, T(212), T(224), 178, maxstep=100, direction=1); a.walk(T(224), T(258), [(2.60, 1.86), (1.45, 1.90)], step=.50, lift=.07, lean=5, settle=.1, arm_swing=24); H4.unwrap_feet(a); soften(a, T, 212)
    wave_ = np.stack([.13 * np.ones(n), -.24 + .06 * np.sin(2 * np.pi * (F - 160) / 9), .22 * np.ones(n)], -1); r = a.evaluate(k.ts); wp = r["S"] + r["fb"] * wave_[:, :1] + r["lb"] * wave_[:, 1:2] + r["sp"] * wave_[:, 2:3]
    k.hands(a, "R", [(157, wp), (188, wp), (200, ("L", .16, -.30, -.20)), (212, ("W",))], elbow=[-.05, -.8, -.5]); al = 1 - u(206, 226) * .0
    k.done(a, alive=al, beat=beat(F + 9) * .7)
    b = k.char("friend2", 3.16, 2.34, -25); k.body(b, [(157, 2, 8, 0), (240, 2, 8, 0), (250, 3, 28, 0)], ("lean", "head_p", "head_y")); H4.pivot(b, T(254), T(266), 176, maxstep=100, direction=1); b.walk(T(266), T(306), [(3.16, 2.34), (1.60, 2.32)], step=.50, lift=.07, lean=5, settle=.1, arm_swing=22); H4.unwrap_feet(b); soften(b, T, 254)
    k.hands(b, "L", [(157, ("W",)), (205, ("W",)), (216, ("L", .30, .05, -.05)), (236, ("L", .30, .05, -.05)), (248, ("W",))]); k.done(b, alive=one, beat=beat(F + 4) * .7)
    # the one who loves him most waits longest: a hand on his back; he does not turn
    c = k.char("love", 2.90, 1.06, -2); c.walk(T(232), T(250), [(2.90, 1.06), (3.04, 1.04)], step=.2, lift=.04, settle=.1, end_yaw=-2, arm_swing=8)
    k.body(c, [(157, 2, 8, 0), (200, 2, 8, 0), (230, 2, 8, 0), (254, 7, 10, 0), (284, 7, 12, 0), (292, 4, 26, 0), (302, 5, 34, 0)], ("lean", "head_p", "head_y"))
    H4.pivot(c, T(304), T(318), 176, maxstep=100, direction=1); c.walk(T(318), T(356), [(3.04, 1.04), (1.62, 1.08)], step=.42, lift=.06, lean=6, settle=.1, arm_swing=14); H4.unwrap_feet(c); soften(c, T, 304)
    sh = he.evaluate(k.ts); back = sh["C"] - sh["fb"] * (A.R_TORSO + .045) - sh["sp"] * .10
    k.hands(c, "R", [(157, ("W",)), (238, ("W",)), (254, back, .03), (284, back), (300, ("W",))], elbow=[-.25, -.6, -.75]); k.hands(c, "L", [(157, ("W",)), (310, ("W",))]); k.done(c, alive=one, beat=beat(F) * .8, bun=True)
    # the street behind: a crowd that thins out to nobody
    rng = np.random.default_rng(4); t = 157.0; lanes = []; i = 0
    while t < 318:
        d = 1 if i % 2 else -1; lanes.append((t, d, 2.62 + .30 * rng.uniform(), rng.uniform(9, 13))); t += 5.5 + 10 * ((t - 157) / 161) ** 2 + rng.uniform(0, 3); i += 1
    slots = [[] for _ in range(4)]; free = [-1e9] * 4
    for L in lanes:
        s = int(np.argmin(free))
        if free[s] <= L[0]:
            slots[s].append(L); free[s] = L[0] + L[3] + 1
    SP = 1.9
    for s, Ls in enumerate(slots):
        Q = [np.zeros((n, 15, 3)) for _ in range(9)]; vis = np.zeros(n, bool); FR = {kk: np.tile([1., 0, 0] if kk in ("fb", "hf") else [0, 0, 1.0], (n, 1)) for kk in ("P", "C", "S", "H", "sp", "fb", "lb", "hf", "hu")}
        for t0, d, yy, dur in Ls:
            idx = np.arange(max(0, math.ceil(t0 - 157)), min(n - 1, int(t0 + dur - 157)) + 1)
            if len(idx) < 2:
                continue
            c = A.Character("c", 0, yy, 0 if d > 0 else 180, ground=g, dur=60); c.key(0, **REST); xa, xb = 3.7 - d * 2.4, 3.7 + d * 2.4; c.key(0, root=[xa, yy]); c.feet_at(0, xa, yy, 0 if d > 0 else 180); c.walk(.02, SP * 1.35, [(xa, yy), (xb, yy)], step=.72, settle=.05, arm_swing=30)
            tl = (idx + 157 - t0) / dur * SP * 1.3 + .04; hh = .25 * SP * 1.3 / dur
            for z, dt in enumerate((0, -hh, hh)):
                tt = np.clip(tl + dt, 0, None); r = c.evaluate(tt); q = B.segs(r)
                for m in range(3):
                    Q[z * 3 + m][idx] = q[m]
                if z == 0:
                    for kk in FR:
                        FR[kk][idx] = r[kk]
            vis[idx] = True
        import stage_v12 as G
        ac = dict(name=f"crowd{s}", a=Q[0], b=Q[1], h=Q[2], prev=(Q[3], Q[4], Q[5]), next=(Q[6], Q[7], Q[8]), dtv=.5 / 30, fr=FR, alive=np.zeros(n), beat=np.zeros(n), vis=vis); G.quats(ac); k.act.append(ac)
    # coins stream across the table from the seller's side to his
    prog = np.clip((F - 162) / 204, 0, 1); cnt = (111 + (NH - 111) * prog ** 1.15).astype(int); hL = .30 * (cnt / NH) ** (1 / 3)
    for s in range(9):
        p = np.zeros((n, 3)); d = np.zeros((n, 3)) + [0, 0, 1.0]; vis = np.zeros(n, bool); per = 11.0
        for i, f in enumerate(F):
            ph = (f - 158 - s * per / 9) / per; j = math.floor(ph); q = ph - j; t0 = f - q * per; r = np.random.default_rng(1000 + s * 97 + j)
            if ph < 0 or t0 > 358:
                continue
            a_, b_ = MR + [-.16 + r.uniform(-.05, .05), -.10 + r.uniform(-.1, .1), .16], ML + [r.uniform(-.09, .09), r.uniform(-.09, .06), hL[i] * .95]
            p[i] = a_ * (1 - q) + b_ * q + Z * (4 * r.uniform(.16, .34) * q * (1 - q)); w = f * r.uniform(.6, 1.1) + r.uniform(0, 6); d[i] = [math.cos(w) * .6, -abs(math.sin(w)), math.sin(w * 1.3)]; vis[i] = True
        k.coin(p, A.unit(d), vis)
    life = curve([(200, 1), (330, 0)], F, A.sstep); light(k, (3.9, 1.1), warm=.25 + .65 * life, cool=1 - .6 * life, rim=.9, back=.4 + .5 * life); m = u(364, 376)
    return k.out(k.camera([(157, *CAMW), (376, *CAMW)], focus=flat([3.7, 1.05, 1.5], n), fstop=1.0), years=np.array([years(f) for f in F], float), stream=np.clip((F - 158) / 4, 0, 1) * np.clip((369 - F) / 4, 0, 1), heapL=cnt, heapR=(NH * (1 - prog ** 1.15 * .94)).astype(int),
                 floor=curve([(185, 0), (366, 1)], F, lambda v: np.clip(v, 0, 1)), snow=curve([(215, 0), (362, .9)], F, A.sstep), tsnow=0.0, win=curve([(157, .62), (330, .18)], F), wstep=(F - 157) / 13.0 + 1, stall=np.stack([1 - u(286, 291), 1 - u(322, 327)], -1), shutter=.24)


# ------------------------------------------------------------------ the low point
def old(k, yaw=10, rows=()):
    x, y = BUY; he = k.char("he", x - .02, y, yaw); k.body(he, rows, ("lean", "head_p", "head_y", "twist", "hip_h")); return he


COLD = dict(snow=.9, win=.18, wstep=14.0, stall=np.zeros((1, 2)), years=1.0, heapL=NH, heapR=int(NH * .06), floor=1.0)


def shot5():
    k = Take(5); F, T = k.F, k.T; n = k.n
    he = old(k, 3, [(377, 33, 31, 0, 0, .87), (384, 33, 31, 0, 0, .87)]); H4.pivot(he, T(386), T(404), -138, maxstep=75, direction=-1); H4.unwrap_feet(he)
    k.body(he, [(388, 30, 28, 0, 0, .87), (404, 20, 10, -34, 0, .89), (412, 25, 8, -38, 8, .885), (420, 25, 8, -38, 8, .885), (431, 31, 42, -16, 0, .87), (436, 31, 42, -16, 0, .87)], ("lean", "head_p", "head_y", "twist", "hip_h"))
    hips(k, he); k.hands(he, "R", [(377, np.array([3.86, .82, 1.26])), (384, np.array([3.86, .82, 1.26])), (398, ("L", .12, -.17, -.48)), (411, ("L", .47, -.13, -.10), .02), (420, ("L", .47, -.13, -.11)), (431, ("L", .06, -.17, -.53)), (436, ("L", .06, -.17, -.53))], elbow=[-.35, -.6, -.7]); k.hands(he, "L", [(377, hang(k, he)), (384, hang(k, he)), (400, ("L", .16, .19, -.42), .05), (436, ("L", .08, .17, -.52))])
    k.done(he, alive=np.ones(n), gold=np.ones(n), ghand="R", snow=k.full(.55)); se = seller(k, [(377, 25, 26, -44, 2), (436, 25, 28, -44, 2)]); k.hands(se, "R", [(377, RREST)]); k.hands(se, "L", [(377, LREST - Z * .16)]); seller_done(k, se)
    light(k, (3.7, 1.1), warm=.18, cool=1.0, rim=.9, back=.35)
    return k.out(k.camera([(377, (3.42, 1.05, 1.42), 446, 0, 4), (436, (3.40, 1.05, 1.42), 474, 0, 4)], focus=flat([3.5, 1.0, 1.6], n), fstop=1.0), **COLD)


PUSH = np.array([.34, -.02, 0])


def shot6():
    k = Take(6); F, T = k.F, k.T; n = k.n
    he = old(k, 4, [(437, 20, 30, 0, 0, .89), (443, 18, 32, 0, 0, .895), (452, 24, 30, 0, 0, .88), (476, 44, 14, 0, 0, .855), (484, 44, 10, 0, 0, .855), (495, 26, 12, 2, 6, .885), (512, 27, 13, 2, 8, .885), (520, 25, 16, 2, 6, .885), (530, 25, 38, 0, 0, .88)])
    hips(k, he); q = u_(F, 453, 477)[:, None]; hp = ML + PUSH * q; gr = lambda s: hp + [-.215, .09 * s, .10]
    pt = np.array([4.05, 1.06, 1.33]); tp = np.exp(-((F - 502) / 1.8) ** 2) + np.exp(-((F - 511) / 1.8) ** 2)
    pin = pt - A.unit(HG + Z * .20 - pt) * (.045 * (1 - tp))[:, None]
    k.hands(he, "R", [(437, ("W",)), (451, gr(-1), .03), (482, gr(-1)), (496, pin, .08), (518, pin), (529, NEARH)], elbow=[-.30, -.70, -.55]); k.hands(he, "L", [(437, ("W",)), (451, gr(1), .03), (482, gr(1)), (498, np.array([3.84, 1.05, TOP + .066]), .03), (530, np.array([3.84, 1.05, TOP + .066]))], elbow=[-.30, .70, -.55])
    k.done(he, alive=np.ones(n), gold=np.ones(n), ghand="R", snow=k.full(.55))
    se = seller(k, [(437, 25, 28, -44, 2), (456, 24, 30, -30, 2), (480, 23, 26, -28, 0), (500, 22, 16, -63, 0), (512, 22, 14, -63, 0), (530, 22, 14, -63, 0)]); add(se, k, "head_y", shake(F, 505, 531, 15, 12)); no = OFFER + [.035, -.01, .015] + shake(F, 506, 530, 1, 11)[:, None] * [.035, 0, 0]
    k.hands(se, "R", [(437, RREST + [.01, .05, 0]), (484, RREST + [.01, .05, 0]), (503, no, .02), (530, no)], elbow=OLD_EL); se.key(T(484), elbowR=OLD_EL); se.key(T(503), elbowR=SEL_EL); k.hands(se, "L", [(437, LREST + [0, 0, -.16])]); seller_done(k, se)
    light(k, (3.9, 1.1), warm=.18, cool=1.0, rim=.9, back=.35)
    return k.out(k.camera([(437, (4.00, 1.02, 1.36), 590, 0, 6), (530, (4.02, 1.02, 1.37), 625, 0, 6)], focus=flat([3.95, 1.05, 1.5], n), fstop=1.0), **{**COLD, "heapLp": PUSH * q})


def shot7():
    """the hood falls.  Same shoulder, same mark; and when he looks down at his own, the other does it too"""
    k = Take(7); F, T = k.F, k.T; n = k.n; G_ = GLOW
    he = old(k, 4, [(531, 25, 38, 0, 0, .88), (541, 25, 32, 0, 0, .88), (552, 24, 10, 2, 0, .885), (G_, 23, 10, 2, 0, .885), (G_ + 8, 13, 5, 4, -5, .895), (586, 14, 6, 4, -4, .895), (597, 18, 30, -63, -8, .89), (606, 18, 30, -63, -8, .89), (615, 15, 7, 4, 0, .895), (622, 15, 7, 4, 0, .895)])
    hips(k, he); pr = lambda r: r["shoR"] + r["sp"] * .045 + r["fb"] * .135 + r["lb"] * .03      # at the shoulder, fingers on the star
    k.hands(he, "R", [(531, NEARH), (622, NEARH)], elbow=[-.35, -.6, -.7]); r = he.evaluate(k.ts)
    k.hands(he, "L", [(531, np.array([3.84, 1.05, TOP + .066])), (574, FARH), (587, np.array([3.93, 1.04, 1.40])), (597, pr(r), .04), (622, pr(r))], elbow=[-.05, .75, -.65])
    k.done(he, alive=np.ones(n), gold=np.ones(n), ghand="R", snow=k.full(.55))
    se = seller(k, [(531, 22, 14, -63, 0), (538, 24, 24, -40, 0), (552, 14, 4, -44, 0), (560, 12, 2, -44, 0), (586, 12, 4, -44, 0), (597, 16, 30, 20, 8), (606, 16, 30, 20, 8), (615, 13, 6, -44, 0), (622, 13, 6, -44, 0)]); se.key(T(531), head_y=-63)
    k.hands(se, "R", [(531, OFFER + [.035, -.01, .015]), (552, RREST + [.01, .05, 0]), (570, RREST + [.01, .05, 0]), (590, RREST + [0, .05, 0]), (622, RREST + [0, .05, 0])], elbow=SEL_EL); se.key(T(531), elbowR=SEL_EL); se.key(T(552), elbowR=OLD_EL); r = se.evaluate(k.ts); H = r["H"]
    hd = lambda a, b, c: H + r["lb"] * a + r["hf"] * b + r["hu"] * c
    k.hands(se, "L", [(531, LREST - Z * .16), (533, LREST - Z * .16), (543, hd(.20, .16, .08), .02), (556, hd(.25, -.12, .06), .02), (570, LREST - Z * .12), (584, LREST - Z * .12), (597, pr(r), .05), (622, pr(r))], elbow=[-.05, .75, -.65])
    seller_done(k, se, hood=curve([(543, 0), (560, 1.0)], F)); w = curve([(G_, 0), (G_ + 14, 1)], F, A.sstep); light(k, (3.95, 1.1), warm=.18 + .35 * w, cool=1.0, rim=.9, back=.35 + .4 * w)
    gl = curve([(G_, 0), (G_ + 5, 1.0), (G_ + 16, .72), (622, .85)], F, A.sstep)
    return k.out(k.camera([(531, (4.03, 1.05, 1.38), 640, 0, 4), (556, (4.06, 1.08, 1.44), 700, 0, 4), (622, (4.06, 1.08, 1.44), 725, 0, 4)], focus=curve([(531, (4.2, 1.2, 1.5)), (622, (4.0, 1.1, 1.5))], F), fstop=1.2), **{**COLD, "heapLp": flat(PUSH, n), "glow": gl})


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


# ------------------------------------------------------------------ the mark: on the front corner of the right shoulder
MA, MR_ = math.radians(52), .037                                    # angle from the front towards the outside; radius of the star


def mark(ac, i):
    """centre and outward normal of the mark in the world: seen from the shoulder joint, where the skin is in that direction"""
    fr = ac["fr"]; s = fr["shoR"][i] - fr["sp"][i] * .012; d = A.unit(fr["fb"][i] * math.cos(MA) - fr["lb"][i] * math.sin(MA) + fr["sp"][i] * .10); t = .05
    for _ in range(12):                                             # walk out to the surface of the arm and chest bones
        p = s + d * t; e = [B.cone(p[None], ac["a"][i, j][None], ac["b"][i, j][None], B.R0[j], B.R1[j])[0][0] for j in (0, 6)]; t -= min(e) * .8
    return s + d * t, d


def mark_seen(sh, i, name):
    """(how squarely it faces us, share not hidden behind limbs)"""
    ac = next(a for a in sh["actors"] if a["name"] == name); m, d = mark(ac, i); c = sh["cam"]["loc"][i]; v = A.unit(c - m); up = A.unit(np.cross(np.cross(d, Z), d)); sd = np.cross(up, d); hid = 0; P0 = [m] + [m + (sd * math.cos(a) + up * math.sin(a)) * MR_ * .8 + d * .004 for a in np.arange(0, 6.28, .785)]
    for p in P0:
        h = False
        for o in sh["actors"]:
            if "vis" in o and not o["vis"][i]:
                continue
            for j in range(15):
                for w in np.linspace(0, 1, 7):
                    q = o["a"][i, j] * (1 - w) + o["b"][i, j] * w - p; t = q @ v
                    if t > B.R0[j] * .8 and np.linalg.norm(q - v * t) < B.R0[j] and (o is not ac or j not in (0, 6) or t > .10): h = True
        hid += h
    return float(d @ v), 1 - hid / len(P0)
