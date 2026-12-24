"""Video 12: How many fake friends to find a real one?  Choreography, cameras and light of all eight shots.
shot(k) -> dict for stage_v12.Stage.begin()/frame().  Frame numbers here are the brief's (1-810)."""
import math, functools
import numpy as np
import anim as A, body_v12 as B, props_v12 as P, cloth

g = 0.15
Z = np.array([0, 0, 1.0])
HERO, SEAT = np.array([4.0, 0.55]), (4.66, 2.02)         # he stands in front of the shelter; the scarf man's place on its bench
RANGE = {1: (1, 60), 2: (61, 110), 3: (111, 160), 4: (161, 210), 5: (211, 420), 6: (421, 510), 7: (511, 600), 8: (601, 705),
         9: (706, 717), 10: (718, 729), 11: (730, 741), 12: (742, 810)}      # render units (brief shot 2 = units 2-4, 7 = 9-11)
WARM_KEY, COOL_KEY, RIM = (1.0, 0.70, 0.42), (0.34, 0.52, 1.0), (0.30, 0.50, 1.0)


def yaw_to(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))


def curve(keys, x, f=A.ease):
    """hold and ease between (frame, value) keys"""
    x = np.asarray(x, float); k = [np.atleast_1d(np.asarray(v, float)) for _, v in keys]; t = [a for a, _ in keys]
    out = np.tile(k[0], (len(x), 1))
    for i in range(len(t) - 1):
        m = x >= t[i]; out[m] = (k[i] + (k[i + 1] - k[i]) * f((x[m] - t[i]) / (t[i + 1] - t[i]))[:, None])
    return out[:, 0] if out.shape[1] == 1 else out


# ------------------------------------------------------------------ jar and coin handling
class Take:
    """one render unit: local time ts (s), F = the brief's frame number of every sample"""

    def __init__(self, u, sub=1):
        self.u, self.sub = u, sub; f0, f1 = RANGE[u]; self.n = (f1 - f0 + 1) * sub; self.F = f0 + np.arange(self.n) / sub
        self.ts = self.F / 30.0; self.act = []; self.coins = []; self.jar = None; self.lights = []

    def T(self, f):
        return f / 30.0

    def char(self, name, x, y, yaw):
        c = A.Character(name, x, y, yaw, ground=g, dur=40); c.key(self.ts[0] - 1, breathe=1.0); return c

    def hold_jar(self, c, off, tilt=None, hands="LR", w=None):
        """jar travels with the chest; hands grip its sides.  off(F) -> (n,3) fwd,left,up from the shoulder centre"""
        r = c.evaluate(self.ts); o = off
        base = r["S"] + r["fb"] * o[:, :1] + r["lb"] * o[:, 1:2] + Z * o[:, 2:3]                 # bottom centre of the jar
        fw = r["fb"] * [1, 1, 0]; fw = A.unit(fw); lf = np.cross(Z, fw); up = np.tile(Z, (self.n, 1))
        ti = np.zeros(self.n) if tilt is None else np.radians(tilt)                              # + = pours forward
        up = A.rot_axis(up, lf, ti); fw2 = A.rot_axis(fw, lf, ti)
        import char3d as C
        mid = base + Z * 0.09; base = mid - up * 0.09
        self.jar = dict(p=base, q=C.quat_frame(fw2, up), up=up, fw=fw2, lf=lf)
        for sd, sg in (("L", 1), ("R", -1)):
            d = lf * sg * (P.JR + A.R_HAND - 0.010); self.jar["grip" + sd] = base + up * 0.080 + d - fw2 * 0.022
            if sd not in hands:
                continue
            c.T["hand" + sd + "w"].k.clear(); c.T["hand" + sd + "w"].dense(self.ts, self.jar["grip" + sd])
            c.T["w" + sd].k.clear(); ww = np.ones(self.n) if w is None else w[sd]; c.T["w" + sd].dense(self.ts, ww)
            c.key(self.ts[0], **{"elbow" + sd: [-0.45, 0.62 * sg, -0.75]})
        return self.jar

    def done(self, c, **k):
        """evaluate a figure and register it"""
        r = c.evaluate(self.ts); a, b, h = B.segs(r); n = self.n
        ac = dict(name=c.name, a=a, b=b, h=h, fr=r, alive=np.zeros(n), beat=np.zeros(n)); ac.update(k)
        if "grow" in ac:                       # rich people swell: scaled about the spot where they stand
            s, o = ac.pop("grow"); sc = lambda q: o + (q - o) * s.reshape((-1,) + (1,) * (q.ndim - 1)); ac["a"], ac["b"] = sc(a), sc(b); ac["s"] = s
            for q in ("P", "C", "S", "H", "shoL", "shoR", "handL", "handR"):
                r[q] = sc(r[q])
        if ac.get("scarf"):
            ac["scarf"] = tails(self, a, b, r, *ac["scarf"])
        import stage_v12 as G
        G.quats(ac); self.act.append(ac); return ac

    def coin(self, p, d, vis):
        """loose coin: path p, face direction d (n,3)"""
        import char3d as C
        self.coins.append(dict(p=p, q=C.quat_track(d, np.tile([0.13, 0.31, 0.94], (self.n, 1))), vis=np.asarray(vis, bool)))

    def camera(self, keys, lens=60.0, fstop=2.0, focus=None):
        """keys: (frame, aim xyz, px per metre at the aim point, azimuth deg from straight-on, height angle deg)"""
        K = np.array([np.r_[f, aim, math.log(ppm), az, el] for f, aim, ppm, az, el in keys]); V = curve([(k[0], k[1:]) for k in K], self.F, A.ease)
        V = V.reshape(self.n, -1); aim = V[:, :3]; d = 1920 * lens / 36 / np.exp(V[:, 3]); az, el = np.radians(V[:, 4]), np.radians(V[:, 5])
        loc = aim + d[:, None] * np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1)
        fd = d if focus is None else np.linalg.norm(loc - focus, axis=1)
        return dict(loc=loc, aim=aim, lens=np.full(self.n, lens), focus=fd, fstop=np.broadcast_to(fstop, self.n))

    def out(self, cam, snow, jar_n=None, jar_light=None, rim=0.0, win=0.8, wstep=1.0, ad=1.0):
        d = dict(u=self.u, n=self.n, sub=self.sub, F=self.F, actors=self.act, coins=self.coins, cam=cam, snow=np.broadcast_to(snow, self.n), win=np.broadcast_to(win, self.n), wstep=np.broadcast_to(wstep, self.n), ad=np.broadcast_to(ad, self.n), lights=self.lights)
        if self.jar is not None:
            self.jar.update(count=np.broadcast_to(jar_n, self.n).astype(int), light=np.broadcast_to(jar_light, self.n), rim=np.broadcast_to(rim, self.n)); d["jar"] = self.jar
        return d


def tails(tk, a, b, r, lens_=(13, 9), wind=0.5, seed=0):
    """two hanging ends of the scarf: front and over the shoulder"""
    ts = tk.ts; n = tk.n; ra, rb = B.R0, B.R1; use = [i for i, p in enumerate(B.PR) if p != "head"]
    cap = np.concatenate([a[:, use], b[:, use], np.broadcast_to(np.maximum(ra, rb)[use][None, :, None] + 0.004, (n, len(use), 1))], -1)
    sph = np.concatenate([a[:, [2]], np.full((n, 1, 1), A.HEAD_R)], -1); out = []; ph = seed * 1.7
    base = r["C"] + r["sp"] * 0.045
    for k, (N, fw, lf) in enumerate(((lens_[0], 0.100, 0.058), (lens_[1], 0.092, -0.052))):
        seg = 0.045; p0 = base + r["fb"] * fw + r["lb"] * lf; p1 = p0 + r["fb"] * 0.030 - r["sp"] * 0.036
        X0 = p1[0] - Z * seg * np.arange(-1, N - 1)[:, None] + r["fb"][0] * 0.02
        w = lambda t, m, k=k: np.array([0.35 * math.sin(1.9 * t + ph + k), 0.18 * math.sin(1.3 * t + 2 * k), 0.0]) * wind * np.linspace(0, 1, m)[:, None]
        C = cloth.simulate(ts, X0, cloth.Colliders(sph, cap), lambda i: [(0, p0[i], 1.0), (1, p1[i], 1.0)], lambda i: None, w, seg, r_node=0.018, sub=10, iters=6, drag=3.0, bend=0.05, preroll=40)[0]
        from scipy.ndimage import gaussian_filter1d
        C = gaussian_filter1d(C, 0.7, axis=0, mode="nearest"); Cu = cloth.catmull(C, 3); fn = lambda f: (sph[f], cap[f])
        Nb = cloth.band_frames(Cu, fn, np.tile(r["fb"][0], (Cu.shape[1], 1))); out.append(cloth.ribbon(Cu, Nb, 0.050, 0.014, 14, fn))
    return out


def beat(F, amp=1.0, bpm=64):
    """heartbeat brightness: lub-dub"""
    x = (F / 30.0 * bpm / 60) % 1; return amp * (0.72 + 0.55 * np.exp(-((x - .12) / .07) ** 2) + 0.34 * np.exp(-((x - .34) / .08) ** 2))


REST = dict(handL=[0.03, 0.165, -0.555], handR=[0.03, -0.165, -0.555], elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
CHEST = dict(handR=[0.185, 0.015, -0.13], elbowR=[0.05, -0.75, -0.65])


def lean_coin(J):
    """one coin in the jar leans on the back of the glass with its face to us, so it can be read: positions, face direction"""
    th = math.radians(66); dy = P.JR - .012 - P.CR * math.cos(th)
    return J["p"] + Z * (.013 + P.CR * math.sin(th)) + np.array([.004, dy, 0]), A.unit(np.array([.10, -math.sin(th), math.cos(th)]))


# ------------------------------------------------------------------ brief shot 6: one clink
def shot6():
    k = Take(8); F, T = k.F, k.T; x, y = HERO
    DROP, LAND, GLOW = 635, 642, 646
    he = k.char("he", x, y, -90 + 8)
    he.feet_at(0, x, y, -82, width=0.105)
    # hollow: rolled shoulders, chin down.  Then breath comes in, chest opens, and only then does he look up
    for f, lean, hp, hh in ((601, 15, 34, .905), (643, 15, 34, .905), (650, 16.5, 37, .898), (660, 9, 25, .916), (668, 6, 14, .919), (680, 4, 5, .921), (705, 4, 4, .921)):
        he.key(T(f), lean=lean, head_p=hp, hip_h=hh)
    he.key(T(601), head_y=0, twist=0); he.key(T(655), head_y=2, twist=0); he.key(T(671), head_y=31, twist=7, head_r=0); he.key(T(690), head_y=35, twist=9, head_r=-5); he.key(T(705), head_y=35, twist=9, head_r=-5)
    off = curve([(601, (.225, 0, -.375)), (645, (.225, 0, -.375)), (652, (.215, 0, -.372)), (668, (.232, .0, -.355)), (705, (.232, 0, -.355))], F)
    J = k.hold_jar(he, off)
    fx, fy = x + 0.66, y - 0.20
    fr = k.char("friend", fx, fy, 172); fr.feet_at(0, fx, fy, 170, width=0.10); fr.key(0, **REST)
    top = J["p"] + J["up"] * P.JH
    over = top[0] + np.array([0.012, -0.002, 0.075])              # coin held just above the mouth of the jar
    fr.key(T(601), lean=6, head_p=20, twist=-4); fr.key(T(618), lean=7, twist=-3); fr.key(T(631), lean=9.5, twist=20, head_p=29); fr.key(T(640), lean=9.5, twist=20, head_p=30)
    fr.key(T(656), lean=6, twist=5, head_p=14); fr.key(T(668), lean=4, twist=2, head_p=3); fr.key(T(705), lean=3.5, twist=2, head_p=2, head_y=-6); fr.key(T(660), head_y=0)
    fr.key(T(601), **CHEST); fr.key(T(705), **CHEST)
    # and then his free hand comes to rest on his friend's shoulder
    hs = he.evaluate(k.ts)["shoL"]; fr.T["handLw"].dense(k.ts, hs + np.array([.055, -.03, .095])); fr.T["wL"].dense(k.ts, u_(F, 674, 690)); fr.key(T(601), handL=REST["handL"]); fr.key(T(672), handL=REST["handL"], elbowL=[-.1, .6, -.8])
    hand = over + np.array([0.052, 0.022, 0.052])                 # round hand; the coin is pressed against its lower front
    c0 = top[0] + np.array([0.36, -0.03, -0.02])
    pth = curve([(601, c0), (616, c0 + [.02, 0, -.01]), (631, hand), (637, hand), (641, hand + [.018, 0, .022]), (662, c0 + [.10, .02, 0]), (705, c0 + [.10, .02, 0])], F); arc = np.exp(-((F - 623) / 4.5) ** 2) * .035; pth[:, 2] += arc
    fr.T["handRw"].dense(k.ts, pth); fr.T["wR"].dense(k.ts, curve([(601, 0), (611, 0), (624, 1), (641, 1), (663, 0), (705, 0)], F))
    fr.key(T(601), elbowR=[-0.1, -0.7, -0.7])
    r = fr.evaluate(k.ts); hR = r["handR"]
    # the coin: in his hand, falls, rings, leans to rest on the glass floor
    rel = over - hand; pc = hR + rel; dirn = np.tile(A.unit(np.array([-0.42, -0.86, 0.10])), (k.n, 1)); i0 = int(DROP - 601); pc0 = pc[i0].copy(); vis = np.ones(k.n, bool)
    floor, face = lean_coin(J)
    for i in range(i0, k.n):
        t = (F[i] - DROP) / 30; z = pc0[2] - 0.5 * 9.81 * t * t
        fl = floor[i]
        if F[i] < LAND and z > fl[2] + .03:
            u = (F[i] - DROP) / (LAND - DROP); pc[i] = np.r_[pc0[:2] + (fl[:2] - pc0[:2]) * u, z]; dirn[i] = A.unit(np.array([-0.42 + .3 * u, -0.86 + .4 * u, 0.10 + .8 * u]))
        else:
            q = F[i] - LAND; wob = .55 * math.exp(-q / 5.0); hop = .030 * abs(math.sin(math.pi * min(q, 5) / 5)) if q < 5 else (.007 * abs(math.sin(math.pi * (q - 5) / 3)) if q < 8 else 0)
            dirn[i] = A.unit(face + np.array([wob * math.cos(q * 1.5), 0, wob * math.sin(q * 1.5)])); pc[i] = fl + Z * hop - np.array([0, 1, 0]) * .5 * hop
    k.coin(pc, dirn, vis)
    # light: coin, jar, hands, heart, face.  The body has already reacted at 650
    glow = curve([(LAND, 0), (LAND + 2, 1.0), (LAND + 8, .62), (664, 1.0), (705, .85)], F, A.sstep)
    warm = curve([(GLOW, -.05), (656, .42), (668, 1.0), (682, 2.6), (705, 2.6)], F, A.sstep); hb = curve([(655, 0), (661, 1.7), (668, 1.0), (705, 1.0)], F, A.sstep)
    warm2 = curve([(657, -.05), (668, .75), (690, 2.7), (705, 2.7)], F, A.sstep); hb2 = curve([(663, 0), (670, 1.5), (677, 1.0), (705, 1.0)], F, A.sstep)
    BT = beat(F - LAND)
    sp = curve([(GLOW - 1, 0), (GLOW + 2, 1), (675, .8), (683, 0)], F)
    k.done(he, whand="B", warm=warm, spark=sp, alive=np.clip(hb, 0, 1), beat=hb * BT * .8, snow=np.full(k.n, .75))
    k.done(fr, whand="R", warm=warm2, spark=sp, alive=np.clip(hb2, 0, 1), beat=hb2 * np.roll(BT, 4) * .8, snow=np.full(k.n, .6), scarf=[(13, 9), .5])
    mid = np.array([x + .22, y - .15, 0]); wk = curve([(LAND, 0), (656, .25), (674, 1), (705, 1)], F, A.sstep)
    k.lights = [dict(loc=(x - 1.7, y - 2.0, 3.0), aim=(x + .2, y, 1.5), col=WARM_KEY, e=46, size=.8, k=wk),
                dict(loc=(x - 1.5, y - 2.2, 2.7), aim=(x + .2, y, 1.5), col=COOL_KEY, e=20, size=1.0, k=1 - .8 * wk),
                dict(loc=(x + 2.0, y + 1.4, 2.7), aim=(x + .2, y, 1.6), col=RIM, e=70, size=.6, k=np.ones(k.n)),
                dict(loc=(x - 1.6, y + 1.6, 2.4), aim=(x + .2, y, 1.6), col=(1.0, .45, .20), e=38, size=.6, k=np.ones(k.n))]
    jc = J["p"][0] + Z * .115
    cam = k.camera([(601, jc + [.03, 0, .02], 1750, -7, 9), (647, jc + [.05, 0, .03], 1900, -5, 8), (663, (x + .27, y - .18, 1.575), 680, 0, 1.5), (705, (x + .27, y - .18, 1.575), 695, 0, 1.5)], lens=60, fstop=2.0,
                   focus=curve([(601, jc), (648, jc), (661, (x + .15, y - .10, 1.75)), (705, (x + .15, y - .10, 1.75))], F))
    d = k.out(cam, .92, 0, glow * 2.0, rim=.9, win=.5, wstep=23.0, ad=.5); d["jar"]["lz"] = .03; return d



# ------------------------------------------------------------------ shared acting
PIN = 0.058                                    # a coin stands this far above the line between two hands


def lights(k, c, warm=0.0, cool=1.0, rim=1.0, back=1.0, side=-1):
    """key from one side (warm and cold on the same stand), cool rim behind, soft amber kick from the street"""
    x, y = c; full = lambda v: np.broadcast_to(np.asarray(v, float), k.n)
    k.lights = [dict(loc=(x - side * .4, y - 3.6, 2.2), aim=(x, y, 1.2), col=(1.0, .78, .50), e=75, size=3.0, k=np.ones(k.n), gold=1),
                dict(loc=(x + side * 1.9, y - 1.8, 2.9), aim=(x, y, 1.5), col=WARM_KEY, e=46, size=.8, k=full(warm)),
                dict(loc=(x + side * 1.7, y - 2.0, 2.7), aim=(x, y, 1.5), col=COOL_KEY, e=20, size=1.0, k=full(cool)),
                dict(loc=(x - side * 1.9, y + 1.3, 2.7), aim=(x, y, 1.6), col=RIM, e=80, size=.6, k=full(rim)),
                dict(loc=(x + side * 1.6, y + 1.5, 2.4), aim=(x, y, 1.6), col=(1.0, .45, .20), e=36, size=.6, k=full(back))]


def bench_man(k, warm=0.0, spot=0.0):
    """the friend.  Same seat, same pose, coin hand closed on his heart, in every shot until he stands up"""
    x, y = SEAT; c = k.char("friend", x, y + .16, -90 - 6); PEL = 0.40 + 0.02 + 0.085
    c.key(0, hip_h=PEL, lean=7, head_p=16, head_y=-9, **{**REST, **CHEST}); c.key(0, handL=[0.30, 0.10, -0.40])
    c.key(0, footL=[x + .11, y - .30, g + A.ANK], footR=[x - .10, y - .27, g + A.ANK], fyawL=-86, fyawR=-98)
    n = np.full(k.n, float(warm)); d = k.done(c, alive=n, beat=n * beat(k.F) * .8, scarf=[(9, 7), .15])
    if spot:
        k.lights.append(dict(loc=(x - .9, y - 1.6, 2.3), aim=(x, y, 1.2), col=(1.0, .72, .45), e=26 * spot, size=.5, k=np.ones(k.n)))
    return d


def u_(F, a, b):
    return A.ease((np.asarray(F, float) - a) / (b - a))


def bump(F, a, b, c):
    """0 -> 1 at b -> 0"""
    return u_(F, a, b) * (1 - u_(F, b, c))


def handoff(k, he, hsd, to, tsd, M, t0, tc, tg, back, close, hup=None):
    """coin passes at point M.  he: his hand hsd is there until tg; to: hand tsd arrives at tc and leaves with the coin at tg"""
    F, ts = k.F, k.ts; J = k.jar; ax = A.unit((to.T["root"].at(ts[0]) - he.T["root"].at(ts[0])).tolist() + [0.0])
    Mh, Mt = M - ax * .066 - Z * PIN, M + ax * .066 - Z * PIN
    u = 1 - u_(F, tg + 1, back) if hup is None else hup
    he.T["hand" + hsd + "w"].k.clear(); he.T["hand" + hsd + "w"].dense(ts, J["grip" + hsd] * (1 - u)[:, None] + Mh * u[:, None] + Z * (np.sin(np.pi * u) * .05)[:, None] + A.unit((J["grip" + hsd] - J["p"]) * [1, 1, 0]) * (np.sin(np.pi * np.clip(u * 1.5, 0, 1)) * .055)[:, None]); he.T["w" + hsd].k.clear(); he.T["w" + hsd].key(0, 1.0)
    sg = 1 if hsd == "L" else -1; he.key(0, **{"elbow" + hsd: [-0.35, 0.62 * sg, -0.75]})
    to.T["hand" + tsd + "w"].k.clear(); to.T["hand" + tsd + "w"].key(0, Mt); w = u_(F, t0, tc) * (1 - u_(F, tg, close)); to.T["w" + tsd].k.clear(); to.T["w" + tsd].dense(ts, w)
    return ax


def coin_follow(k, he, hsd, to, tsd, ax, tg, close, up_to=None):
    """the coin stands on the giver's hand, then rides the taker's hand and sinks into the closed fist"""
    F, ts = k.F, k.ts; a, b = he.evaluate(ts)["hand" + hsd] + ax * .066 + Z * PIN, to.evaluate(ts)["hand" + tsd]; sink = u_(F, tg + 2, close - 2)[:, None]
    p = np.where((F < tg)[:, None], a, b + (-ax * .066 + Z * PIN) * (1 - sink)); d = np.tile(A.unit(np.array([0.10, -1.0, 0.12])), (k.n, 1))
    k.coin(p, d, F < close - 2); return p


# ------------------------------------------------------------------ brief shot 1 and 8: the same pose, before and after
def two(k):
    x, y = HERO; he = k.char("he", x, y, -34); he.feet_at(0, x, y, -36, width=.10); fx, fy = x + .68, y - .20
    fr = k.char("friend", fx, fy, 172); fr.feet_at(0, fx, fy, 170, width=.10); fr.key(0, **REST); return he, fr, np.array([x + .335, y - .205, 1.475])


CAM18 = [(0, (4.31, .45, 1.555), 705, -3, 1.5)]


def shot1():
    k = Take(1); F, T = k.F, k.T; he, fr, M = two(k)
    for f, lean, hp, hy, tw in ((1, 5, 8, 26, 10), (14, 6, 9, 26, 11), (28, 3, 6, 24, 2), (41, 3, 5, 22, 0), (47, 5, 17, 22, 0), (54, 3, 4, 22, 0), (60, 3, 4, 22, 0)):
        he.key(T(f), lean=lean, head_p=hp, head_y=hy, twist=tw)
    for f, lean, hp, tw in ((1, 9, 18, 12), (11, 10.5, 21, 18), (17, 10.5, 21, 18), (32, 6, 26, 5), (44, 8, 33, 2), (60, 7, 31, 2)):
        fr.key(T(f), lean=lean, head_p=hp, twist=tw)
    fr.key(T(1), **REST); fr.key(T(16), handR=[.17, .0, -.14], elbowR=[0.0, -.75, -.65]); fr.key(T(60), handR=[.17, .0, -.14])
    fr.key(T(22), handL=REST["handL"]); fr.key(T(40), handL=[.205, .035, -.205], elbowL=[0.0, .75, -.6]); fr.key(T(60), handL=[.205, .035, -.205])
    J = k.hold_jar(he, np.tile([.215, .03, -.335], (k.n, 1)), hands="L")
    ax = handoff(k, he, "R", fr, "R", M, -9, 11, 16, 34, 34); coin_follow(k, he, "R", fr, "R", ax, 16, 34)
    one = np.ones(k.n); BT = beat(F - 1); lights(k, (4.3, .5), warm=1.0, cool=.35)
    k.done(he, alive=one, beat=BT * .8); k.done(fr, scarf=[(12, 9), .5])
    return k.out(k.camera(CAM18, focus=np.tile([4.3, .42, 1.7], (k.n, 1)), fstop=2.4), 0, 99, 7.0)


def shot8():
    k = Take(12); F, T = k.F, k.T; he, fr, M = two(k)
    for f, lean, hp, hy, tw in ((742, 4, 6, 24, 0), (750, 7, 24, 8, -3), (762, 7, 25, 8, -3), (772, 3, 7, 25, 6), (784, 5, 8, 26, 10), (810, 5, 8, 26, 10)):
        he.key(T(f), lean=lean, head_p=hp, head_y=hy, twist=tw)
    for f, lean, hp, tw in ((742, 3, 4, 0), (764, 3, 5, 0), (780, 4, 12, 2), (792, 3, 9, 0), (800, 5, 13, 5), (810, 9, 18, 12)):
        fr.key(T(f), lean=lean, head_p=hp, twist=tw)
    fr.key(0, **REST)
    J = k.hold_jar(he, np.tile([.215, .03, -.335], (k.n, 1)), hands="L"); top = J["p"] + J["up"] * P.JH; bot, face = lean_coin(J)
    ax = handoff(k, he, "R", fr, "R", M, 800, 820, 900, 910, 990, hup=np.zeros(k.n))
    Mh = M - ax * .066 - Z * PIN; over = top + Z * .085 + [.02, -.02, 0]              # hand above the jar, coin drawn up to it
    q1, q2 = u_(F, 743, 755)[:, None], u_(F, 764, 782)[:, None]; hp = J["gripR"] * (1 - q1) + over * q1; hp += Z * (.05 * np.sin(np.pi * q1)) + A.unit((J["gripR"] - J["p"]) * [1, 1, 0]) * .07 * np.sin(np.pi * np.clip(q1 * 1.4, 0, 1)); hp = hp * (1 - q2) + Mh * q2
    he.T["handRw"].k.clear(); he.T["handRw"].dense(k.ts, hp); r = he.evaluate(k.ts); h = r["handR"]
    under = h + np.array([.010, -.026, -.070]); held = h + ax * .066 + Z * PIN; up = u_(F, 753, 763)[:, None]; tr = u_(F, 764, 778)[:, None]
    p = (bot * (1 - up) + under * up) * (1 - tr) + held * tr; d = A.unit(face * (1 - up) + np.array([.10, -1, .12]) * up); k.coin(p, d, np.ones(k.n, bool))
    one = np.ones(k.n); BT = beat(F - 810); lights(k, (4.3, .5), warm=1.0, cool=.35); sn = curve([(742, .75), (810, .75)], F)
    k.done(he, alive=one, beat=BT * .8, snow=sn); k.done(fr, alive=one, beat=np.roll(BT, 4) * .8, snow=sn * .8, scarf=[(12, 9), .5])
    return k.out(k.camera(CAM18, focus=np.tile([4.3, .42, 1.7], (k.n, 1)), fstop=2.4), .92, 0, 3.0, rim=.9, win=.9)


# ------------------------------------------------------------------ brief shot 2: three get rich
def rich(k, f0, gold0, hat0, ghand, o):
    """colour, size and hat of someone turning gold: the body swells first, the colour chases it, the hat lands last"""
    F = k.F; gd = np.clip((F - f0 - gold0) / 8.0, 0, 1); x = F - f0 - gold0 + 2; s = 1 + .09 * u_(x, 0, 9) + .035 * bump(x, 4, 9, 17)
    q = F - f0 - hat0; hs = np.where(q < 0, 0, 1 + .28 * np.exp(-np.clip(q, 0, 99) / 2.4) * np.cos(np.clip(q, 0, 99) * 1.15)); hz = np.where(q < 0, 0, .03 * np.exp(-np.clip(q, 0, 99) / 1.6))
    return dict(gold=gd, ghand=ghand, hat=hs, hatz=hz, grow=(s, np.r_[o, g]))


def handover(u, side, hy0, cams, exit_, tone, seed):
    """one of the three handoffs (50 frames).  side: where the taker stands (-1 = left of him)"""
    k = Take(u); f0 = RANGE[u][0]; F = k.F; L = F - f0; T = lambda f: (f0 + f) / 30; x, y = HERO
    he = k.char("he", x, y, hy0); he.feet_at(0, x, y, hy0, width=.10)
    tx, ty = x + side * .70, y - .17; yaw = yaw_to((tx, ty), (x, y)); w = k.char("taker%d" % u, tx, ty, yaw); w.feet_at(0, tx, ty, yaw, width=.10); w.key(0, **REST)
    hsd, tsd = ("R", "L") if side < 0 else ("L", "R"); osd = "L" if hsd == "R" else "R"
    M = np.array([x + side * .33, y - .20, 1.47]); hy = 24 * side * (1 if True else 1)
    lean0 = {2: 4, 3: 6, 4: 8}[u]
    hyw = ((yaw_to((x, y), (tx, ty)) - hy0 + 180) % 360 - 180) * .8
    for f, ln, hp, tw in ((0, lean0 + 2, 9, .25), (10, lean0 + 3, 11, .3), (22, lean0, 6, 0), (50, lean0 + 2, 14, 0)):
        he.key(T(f), lean=ln, head_p=hp, twist=tw * hyw)
    he.key(T(0), head_y=hyw * .8); he.key(T(24), head_y=hyw * .8)
    for f, ln, hp, tw in ((0, 8, 16, 12), (6, 9.5, 21, 18), (10, 9.5, 21, 18), (15, 1, 10, 0), (20, -5, -8, 0), (26, -6, -10, 0)):
        w.key(T(f), lean=ln, head_p=hp, twist=tw * (1 if tsd == "R" else -1))
    w.key(T(12), hip_h=A.STAND_H - .03); w.key(T(0), hip_h=A.STAND_H - .02); w.key(T(20), hip_h=A.STAND_H + .004)
    S2 = 1 if tsd == "L" else -1
    w.key(T(8), **{"hand" + tsd: [.18, .02 * S2, -.16]}); w.key(T(18), **{"hand" + tsd: [.20, .05 * S2, -.17]}); w.key(T(26), **{"hand" + tsd: [.03, .17 * S2, -.555]})
    J = k.hold_jar(he, np.tile([.215, .02 * (1 if osd == "L" else -1), -.335 - .004 * lean0], (k.n, 1)), hands=osd)
    ax = handoff(k, he, hsd, w, tsd, M, f0 - 9, f0 + 6, f0 + 9, f0 + 24, f0 + 18); coin_follow(k, he, hsd, w, tsd, ax, f0 + 9, f0 + 18)
    tone(k, he, w, T, hyw); ex = exit_(w, T); one = np.ones(k.n); BT = beat(F - 1)
    k.done(he, alive=one * {2: 1, 3: .97, 4: .92}[u], beat=BT * {2: .8, 3: .7, 4: .6}[u])
    k.done(w, **rich(k, f0, 10, 19, tsd, np.array([tx, ty])), bun=(u == 3)); bench_man(k)
    lights(k, (x + side * .3, y - .05), warm={2: 1.0, 3: .9, 4: .8}[u], cool=.35, side=cams[1])
    fc = np.tile([x + side * .25, y - .1, 1.6], (k.n, 1)); return k.out(k.camera(cams[0], focus=fc, fstop=1.2), 0, 98 - (u - 2), 6.8 - .1 * u)


def soften(w, T, f0=None, sg=3.2):
    """arms start to swing gradually, not on a single frame; from frame f0 on (easing in over 6 frames)"""
    from scipy.ndimage import gaussian_filter1d
    t0 = T(0) if T(0) > 0 else 13.9; tt = np.arange(t0, t0 + 3.2, 1 / 30); mix = np.ones(len(tt)) if f0 is None else np.clip((tt - T(f0)) * 5, 0, 1)
    for nm in ("handL", "handR", "twist", "lean", "side"):
        r = w.T[nm].sample(tt); v = gaussian_filter1d(r, sg, axis=0, mode="nearest"); m = mix.reshape((-1,) + (1,) * (r.ndim - 1)); w.T[nm].k.clear(); w.T[nm].dense(tt, r * (1 - m) + v * m)


def _off(yaw1, t0, pts, lean=-3, dur=33):
    def f(w, T):
        import v4_helpers as H
        H.pivot(w, T(t0), T(t0 + 10), yaw1, maxstep=100); w.walk(T(t0 + 10), T(t0 + 10 + dur), pts, step=.55, lift=.07, lean=lean, arm_swing=34, settle=.1); H.unwrap_feet(w); soften(w, T)
    return f


def shot2a():
    x, y = HERO
    def tone(k, he, w, T, hyw):                # he nods goodbye; the man nods back, already turning
        w.key(T(22), head_p=-6); w.key(T(26), head_p=18, head_y=0); w.key(T(30), head_p=-7); he.key(T(31), head_p=6); he.key(T(36), head_p=20); he.key(T(42), head_p=8); he.key(T(38), head_y=hyw * .8); he.key(T(49), head_y=hyw * 1.15)
    return handover(2, -1, -118, ([(61, (3.80, .47, 1.575), 635, -12, 3), (110, (3.80, .47, 1.575), 648, -12, 3)], -1), _off(176, 21, [(x - .70, y - .17), (x - 2.9, y + .05)]), tone, 1)


def shot2b():
    x, y = HERO
    def tone(k, he, w, T, hyw):                # he lifts a hand to say goodbye; nobody looks
        he.key(T(38), head_y=hyw * .8); he.key(T(49), head_y=hyw * 1.1)
    return handover(3, 1, -62, ([(111, (4.20, .47, 1.575), 630, -31, 0), (160, (4.20, .47, 1.575), 642, -31, 0)], 1), _off(4, 21, [(x + .70, y - .17), (x + 2.9, y - .25)]), tone, 2)


def shot2c():
    x, y = HERO
    def tone(k, he, w, T, hyw):                # walks straight through him: his shoulder goes, the jar is clutched
        for f, tw, sd, ho in ((28, 0, 0, 0), (32, 0, 0, 0), (35.5, -26, 7, .055), (42, -10, 3, .03), (49, -6, 2, .02)):
            he.key(T(f), twist=tw, side=sd, hip_off=[0, ho, 0])
        he.key(T(32), head_r=0, head_p=8); he.key(T(37), head_r=9, head_p=20); he.key(T(49), head_r=3, head_p=21); he.key(T(36), head_y=hyw * .8); he.key(T(49), head_y=-hyw * .4)
    def ex(w, T):
        import v4_helpers as H
        w.walk(T(22), T(62), [(x - .70, y - .17), (x - .44, y + .38), (x + .02, y + .535), (x + 1.7, y + .40)], step=.55, lift=.07, lean=-2, arm_swing=30, settle=.1); H.unwrap_feet(w); soften(w, T)
    return handover(4, -1, -128, ([(161, (3.80, .50, 1.575), 625, -12, -5), (210, (3.84, .50, 1.575), 640, -12, -5)], -1), ex, tone, 3)


# ------------------------------------------------------------------ brief shot 3: time-lapse
def fake(f):
    """the FAKE score at a frame of the film"""
    if f < 61: return 0
    if f < 211: return int(f >= 61 + 29) + int(f >= 111 + 27) + int(f >= 161 + 38)
    if f < 421: return int(min(98, 3 + sum(1 for t in TAKE if f >= t)))
    return 98 + int(f >= 491)


TAKE = 212 + 203 * (np.arange(1, 96) / 95) ** (1 / 1.45)               # the moment each of the 95 takes a coin (4 .. 98)


def shot3():
    k = Take(5); F, T = k.F, k.T; x, y = HERO; rng = np.random.default_rng(12)
    he = k.char("he", x, y, -90); he.feet_at(0, x, y, -90, width=.105)
    for f, ln, hp, hh in ((211, 7, 12, .921), (270, 8, 14, .920), (330, 11, 22, .914), (380, 14, 30, .908), (420, 15, 33, .905)):
        he.key(T(f), lean=ln, head_p=hp, hip_h=hh)
    for f, hy in ((211, 0), (222, 22), (240, 20), (254, -20), (275, -18), (292, 10), (330, 0), (420, 0)):
        he.key(T(f), head_y=hy)
    J = k.hold_jar(he, curve([(211, (.225, 0, -.350)), (420, (.215, 0, -.372))], F)); life = curve([(226, 1), (392, 0)], F, A.sstep); cold = curve([(232, 1.9), (396, -.12)], F)      # the cold climbs from hands and feet, the heart goes last
    k.done(he, alive=curve([(360, 1), (396, 0)], F, A.sstep), chill=cold, beat=curve([(330, 1), (396, 0)], F, A.sstep) * beat(F) * .7, snow=curve([(318, 0), (420, .7)], F, lambda v: np.clip(v, 0, 1))); bench_man(k)
    SP = 8 / 30.0; lanes = [[] for _ in range(13)]; free = np.full(13, -1e9)
    for i, t in enumerate(TAKE[:95]):
        d = -1 if i % 2 else 1; rng_ = rng.uniform; back = True; pre, post = 8, 9 + (t < 300) * 2; s = int(np.argmin(free))
        if free[s] > t - pre:
            pre = max(4.0, t - free[s])
        free[s] = t + post + .5; lanes[s].append((t, pre, post, d, back, i))
    for s, L in enumerate(lanes):
        n = k.n; Z3 = lambda: np.zeros((n, 15, 3)); AC = {q: (Z3(), Z3(), Z3()) for q in (0, -1, 1)}; vis = np.zeros(n, bool); gd = np.zeros(n); hat = np.zeros(n); FR = None; H = .25 / 30
        for t, pre, post, d, back, i in L:
            i0, i1 = max(0, math.ceil(t - pre - 211)), min(n - 1, int(t + post - 211))
            if i1 < i0:
                continue
            idx = np.arange(i0, i1 + 1); far = 1.9 + .5 * rng.uniform(); px = x - d * .47; py = y + (rng.uniform(.10, .30) if back else rng.uniform(-.34, -.22)); yb = y + rng.uniform(.62, 1.15) if back else y - rng.uniform(.50, .85)
            c = A.Character("c", x - d * far, yb, 0 if d > 0 else 180, ground=g, dur=40); c.key(0, **REST); tin, tt, tout = 0.02, pre * SP, (pre + post) * SP
            c.feet_at(0, x - d * far, yb, 0 if d > 0 else 180); c.walk(tin, tt - .12, [(x - d * far, yb), (px, py if not back else yb - .25)], step=.72, settle=.05)
            c.walk(tt + .12, tout + .5, [(px, py if not back else yb - .25), (x + d * .3, yb + .06), (x + d * (far + .9), yb)], step=.75, settle=.05, lean=0, arm_swing=32)
            sd = "L" if (d > 0) == (not back) else "R"; tp = J["p"][min(max(int(t) - 211, 0), n - 1)] + Z * (P.JH + .06)
            c.key(0, **{"hand" + sd + "w": tp}); c.key(0, **{"w" + sd: 0.0}); c.key(max(tt - .55, .01), **{"w" + sd: 0.0}); c.key(tt - .05, **{"w" + sd: 1.0}); c.key(tt + .10, **{"w" + sd: 1.0}); c.key(tt + .55, **{"w" + sd: 0.0})
            tl = (idx + 211 - t + pre) * SP; al = np.concatenate([tl, tl - H * 8, tl + H * 8]); r = c.evaluate(np.sort(al)); o = np.argsort(np.argsort(al)); a, b, h = B.segs(r); m = len(idx)
            sz = rng.uniform(.93, 1.05)
            for q, z in ((0, 0), (-1, 1), (1, 2)):
                e = o[z * m:(z + 1) * m]
                for arr, src in zip(AC[q], (a, b, h)):
                    arr[idx] = src[e]
            e = o[:m]
            if FR is None:
                FR = {kk: np.zeros((n, 3)) + (np.array([1., 0, 0]) if kk in ("fb", "hf") else np.array([0, 0, 1.0])) for kk in ("P", "C", "S", "H", "sp", "fb", "lb", "hf", "hu")}
            for kk in FR:
                FR[kk][idx] = r[kk][e]
            vis[idx] = True; gd[idx] = np.clip((idx + 211 - t) / 2.2, 0, 1); hat[idx] = (idx + 211 - t) > 2.0
        if FR is None:
            continue
        import stage_v12 as G
        ac = dict(name=f"crowd{s}", a=AC[0][0], b=AC[0][1], h=AC[0][2], prev=AC[-1], next=AC[1], dtv=2 * H, fr=FR, alive=np.zeros(n), beat=np.zeros(n), gold=gd, ghand="R", hat=hat.astype(float), hatz=np.zeros(n), vis=vis, bun=s % 5 == 2)
        G.quats(ac); k.act.append(ac)
    cnt = np.array([98 - fake(f) for f in F]); lit = .6 + 6.0 * (cnt / 98) ** .8 * (cnt > 0); lights(k, (x, y), warm=.8 * life, cool=1 - .65 * life, rim=.8, back=.9)
    fl = (F - 211) / 14.0; d = k.out(k.camera([(211, (x, y, 1.525), 620, -8, 1)], focus=np.tile([x, y - .05, 1.6], (k.n, 1)), fstop=1.2), curve([(296, 0), (405, .9)], F, A.sstep), cnt + 1, lit, rim=curve([(330, 0), (415, .8)], F, A.sstep),
                                           win=curve([(211, .85), (420, .5)], F), wstep=fl); d["shutter"] = .24; return d


# ------------------------------------------------------------------ brief shot 4: the only laugh
def shot4():
    k = Take(6); F, T = k.F, k.T; x, y = HERO; he = k.char("he", x, y, -72); he.feet_at(0, x, y, -72, width=.105)
    for f, ln, hp, hy in ((421, 14, 30, 12), (434, 14, 30, 14), (464, 14, 29, 14), (472, 13, 21, 26), (488, 14, 24, 26), (500, 16, 33, 14), (510, 17, 36, 12)):
        he.key(T(f), lean=ln, head_p=hp, head_y=hy, hip_h=.906)
    fx, fy = x + .72, y - .17; w = k.char("last", fx, fy, 168); w.feet_at(0, fx, fy, 168, width=.11); w.key(0, **REST)
    J = k.hold_jar(he, np.tile([.215, 0, -.372], (k.n, 1))); top = J["p"][0] + Z * P.JH
    for f, ln, hp, tw in ((421, 10, 24, 14), (430, 11, 30, 20), (436, 10, 24, 12), (443, -2, 4, 0), (449, -5, -9, 0), (454, -4, 2, 0), (460, 11, 38, 6), (466, 11, 38, 6), (471, -3, 3, 0)):
        w.key(T(f), lean=ln, head_p=hp, twist=tw)
    # three shakes: a hand on the belly, the chest rocks, the head is thrown back
    w.key(T(463), handL=[.03, .165, -.555], elbowL=[-.35, .6, -.7])
    for q, f in enumerate((473, 479, 485)):
        w_ = dict(elbowL=[-.25, .75, -.55]); w.key(T(f), hip_h=A.STAND_H, lean=-7, head_p=-20, handL=[.185, .045, -.30], handR=[.02, -.200, -.50], **w_); w.key(T(f + 3), hip_h=A.STAND_H - .012, lean=1, head_p=-4, handL=[.175, .045, -.335], handR=[.05, -.160, -.55], **w_)
    w.key(T(490), hip_h=A.STAND_H, lean=-3, head_p=-4, handR=[.03, -.165, -.555]); w.key(T(488.5), handL=[.175, .045, -.335]); w.key(T(496.5), handL=[.03, .165, -.555], elbowL=[-.35, .6, -.7])
    import v4_helpers as H
    H.pivot(w, T(487), T(497), 6, maxstep=100, direction=1); w.walk(T(497), T(532), [(fx, fy), (fx + 2.4, fy - .06)], step=.60, lift=.07, lean=-4, arm_swing=36, settle=.1); H.unwrap_feet(w)
    # his hand goes in, comes out with the last coin
    up = top + np.array([.03, -.005, .075]); inn = top + np.array([.012, 0, .030]); hp = curve([(421, up + [.10, -.02, .02]), (428, inn), (431, inn), (438, up + [.10, -.03, .06])], F)
    w.T["handRw"].dense(k.ts, hp); w.T["wR"].dense(k.ts, 1 - u_(F, 437, 449)); w.key(T(437), handR=[.20, -.05, -.17]); w.key(T(449), handR=[.21, -.05, -.15]); w.key(T(457), handR=[.03, -.165, -.555]); soften(w, T, 487)
    r = w.evaluate(k.ts); h = r["handR"]; bot, face = lean_coin(J); o = np.array([-.045, -.045, -.012]); lift = u_(F, 429, 434)[:, None]; sink = 1 - u_(F, 441, 447)[:, None]
    k.coin(bot * (1 - lift) + (h + o * sink) * lift, A.unit(face * (1 - lift) + np.array([-.35, -.93, .1]) * lift), F < 446)
    lights(k, (x + .3, y - .05), warm=0.0, cool=1.0, rim=1.0, back=1.1); k.done(he, snow=np.full(k.n, .75)); k.done(w, **rich(k, 421, 20, 31, "R", np.array([fx, fy])), snow=np.full(k.n, .0)); bench_man(k)
    fc = curve([(421, (x + .2, y - .2, 1.6)), (491, (x + .2, y - .2, 1.6)), (506, (x, y - .1, 1.75)), (510, (x, y - .1, 1.75))], F)
    return k.out(k.camera([(421, (x + .30, y - .1, 1.56), 640, 3, 1), (510, (x + .27, y - .1, 1.56), 655, 3, 1)], focus=fc, fstop=1.2), .92, 0, curve([(421, 1.6), (434, 1.6), (440, 0)], F), rim=.85, win=.5, wstep=23.0, ad=.55)


# ------------------------------------------------------------------ brief shot 5: empty
def shot5():
    k = Take(7); F, T = k.F, k.T; x, y = HERO; he = k.char("he", x, y, -82); he.feet_at(0, x, y, -82, width=.105)
    for f, ln, hp, hh in ((511, 13, 26, .908), (517, 14, 28, .904), (536, 11, 27, .908), (560, 11, 27, .908), (566, 9, 23, .911), (579, 19, 43, .893), (584, 18, 41, .896), (600, 18, 42, .894)):
        he.key(T(f), lean=ln, head_p=hp, hip_h=hh)
    tilt = curve([(514, 0), (518, -7), (535, 178), (541, 172), (600, 172)], F); sh = np.exp(-((F - 545) / 2.2) ** 2) * .035 + np.exp(-((F - 551) / 2.0) ** 2) * .026
    off = curve([(511, (.215, 0, -.372)), (518, (.225, 0, -.360)), (534, (.262, 0, -.345)), (560, (.262, 0, -.345)), (580, (.245, 0, -.350)), (600, (.245, 0, -.350))], F); off[:, 2] += -sh
    J = k.hold_jar(he, off, tilt=tilt); k.done(he, snow=np.full(k.n, .8)); bench_man(k); lights(k, (x, y), warm=0, cool=.85, rim=.9, back=.5)
    # one snowflake settles on the upturned glass
    i = 566 - 511; end = J["p"] + np.array([-.012, -.030, .004]); t = np.clip((F - 526) / 40.0, 0, 1); st = end[i] + np.array([.10, -.05, .62]); p = st + (end[i] - st) * t[:, None]; sw = (1 - t) * np.sin(t * 9.0) * .05; p[:, 0] += sw
    m = F >= 566; p[m] = end[m]; ang = (1 - t) * 3.0; nrm = A.unit(np.stack([.5 * np.sin(ang), -.5 + .2 * np.cos(ang) + .0 * ang, np.full(k.n, .9)], -1))
    import char3d as C
    d = k.out(k.camera([(511, (x - .02, y, 1.53), 640, 17.5, 1), (600, (x - .03, y, 1.54), 745, 14.5, 1)], focus=np.tile([x, y - .18, 1.6], (k.n, 1)), fstop=1.2), .92, 0, 0, rim=curve([(520, .85), (526, 0)], F), win=.28, wstep=23.0, ad=.3)
    d["flake"] = dict(p=p, q=C.quat_track(nrm, np.tile([1.0, 0, 0], (k.n, 1))), vis=F >= 526); return d


# ------------------------------------------------------------------ brief shot 7: he was there all along
FLASH = {9: (2, 82), 10: (5, 211), 11: (6, 497)}         # unit -> (source unit, first source frame); 12 frames each, same cameras


def flash(u):
    src, f0 = FLASH[u]; sh = dict(unit(src)); sh["off"] = f0 - RANGE[src][0]; n = sh["n"]; x, y = SEAT
    sh["lights"] = [dict(L, e=L["e"] * .55) for L in sh["lights"]] + [dict(loc=(x - .5, y - 1.7, 2.4), aim=(x, y, 1.1), col=(1.0, .86, .70), e=30, size=.35, k=np.ones(n), only="friend")]
    c = dict(sh["cam"]); fr = next(a for a in sh["actors"] if a["name"] == "friend"); c["focus"] = np.linalg.norm(c["loc"] - fr["fr"]["C"], axis=1); c["fstop"] = np.full(n, 2.8); sh["cam"] = c; sh["flash"] = 1; sh["src"] = src; return sh


def covered(sh, i):
    """share of the seated friend hidden behind other people at sample i"""
    fr = next(a for a in sh["actors"] if a["name"] == "friend"); P0 = np.concatenate([fr["a"][i], fr["b"][i], (fr["a"][i] + fr["b"][i]) / 2]); w = np.tile(B.R0, 3) ** 2; hid = np.zeros(len(P0), bool)
    c = sh["cam"]["loc"][i]; d = P0 - c; L = np.linalg.norm(d, axis=1, keepdims=True); d = d / L
    for ac in sh["actors"]:
        if ac is fr or ("vis" in ac and not ac["vis"][i]):
            continue
        for u in np.linspace(0, 1, 6):
            q = ac["a"][i] + (ac["b"][i] - ac["a"][i]) * u - c; t = d @ q.T; dist = np.sqrt(np.maximum((q ** 2).sum(1)[None] - t ** 2, 0)); hid |= ((dist < B.R0[None]) & (t < L) & (t > 0)).any(1)
    return float((w * hid).sum() / w.sum())


UNITS = {9: lambda: flash(9), 10: lambda: flash(10), 11: lambda: flash(11), 1: shot1, 2: shot2a, 3: shot2b, 4: shot2c, 5: shot3, 6: shot4, 7: shot5, 8: shot6, 12: shot8}


@functools.lru_cache(None)
def unit(u):
    return UNITS[u]()


def project(sh, i, p):
    """pixel position (1080x1920) and distance of a world point"""
    c = sh["cam"]; f = A.unit(c["aim"][i] - c["loc"][i]); r = A.unit(np.cross(f, Z)); u = np.cross(r, f); d = np.asarray(p, float) - c["loc"][i]; z = d @ f; s = 1920 * c["lens"][i] / 36 / z
    return np.array([540 + (d @ r) * s, 960 - (d @ u) * s, z])
