"""Film 1: "She said she already ate."  Choreography, cameras and light of every shot.
Table centre is the world origin, floor z = 0, back wall y = 1.2, the camera looks along +y.
She sits on the left, he sits on the right, all their lives."""
import math, functools
import numpy as np
import anim as A, body_v12 as B

Z = np.array([0, 0, 1.0])
RANGE = {1: (1, 60), 2: (61, 105), 3: (106, 150), 4: (151, 360), 5: (361, 420), 6: (421, 540), 7: (541, 690), 8: (691, 702), 9: (703, 714), 10: (715, 726), 11: (727, 810)}
TOP, SEAT, HX = .74, .46, .64                       # table top, chair seat, how far from the middle they sit
PR_, PH_ = .118, .021                               # plate radius and height
HERS = np.array([-.268, -.205, TOP])                 # the place of her own plate, never moved
HIS = np.array([.215, -.020, TOP])                  # where his food lands
KID, OLD = .62, .84
WARM_KEY, COOL_KEY, RIM = (1.0, .70, .42), (.34, .52, 1.0), (.30, .50, 1.0)
CLOSE_CUP = dict(x0=1.58, x1=2.26, y0=.86, y1=1.2, z0=1.08, z1=1.86, shelf=1.43)
MARK = np.array([1.88, .985, 1.43 + .012 + PR_])    # her plate standing in the cupboard


def curve(keys, x, f=A.ease):
    x = np.asarray(x, float); k = [np.atleast_1d(np.asarray(v, float)) for _, v in keys]; t = [a for a, _ in keys]
    out = np.tile(k[0], (len(x), 1))
    for i in range(len(t) - 1):
        m = x >= t[i]; out[m] = (k[i] + (k[i + 1] - k[i]) * f((x[m] - t[i]) / (t[i + 1] - t[i]))[:, None])
    return out[:, 0] if out.shape[1] == 1 else out


def u_(F, a, b):
    return A.ease((np.asarray(F, float) - a) / (b - a))


def smooth(p, s):
    from scipy.ndimage import gaussian_filter1d
    return gaussian_filter1d(np.asarray(p, float), s, axis=0, mode="nearest")


def beat(F, amp=1.0, bpm=64):
    x = (F / 30.0 * bpm / 60) % 1; return amp * (0.72 + 0.55 * np.exp(-((x - .12) / .07) ** 2) + 0.34 * np.exp(-((x - .34) / .08) ** 2))


# ------------------------------------------------------------------ the count: plates eaten
EAT = [48, 94, 139]
NLAPSE = 97
TAKE = 157 + 196 * (np.arange(NLAPSE) / (NLAPSE - 1)) ** (1 / 1.42)          # 97 plates between frames 157 and 353
HER_EAT = 635


def him(f):
    return sum(f >= t for t in EAT) + int(sum(f >= t for t in TAKE))


def her(f):
    return int(f >= HER_EAT)


# ------------------------------------------------------------------ one render unit
class Fig:
    """a figure of any size: solved at rig size, placed at x, y with scale s (array)"""

    def __init__(self, k, name, x, y, yaw, s=1.0):
        self.k, self.name = k, name; self.s = np.broadcast_to(np.asarray(s, float), k.n).astype(float); self.o = np.array([x, y, 0.0]); self.c = A.Character(name, 0, 0, yaw, ground=0.0, dur=40); self.c.key(k.ts[0] - 1, breathe=1.0)
        a = math.radians(yaw); self.f = np.array([math.cos(a), math.sin(a), 0]); self.l = np.array([-math.sin(a), math.cos(a), 0]); self.right = "R"

    def key(self, f, **q):
        self.c.key(f / 30.0, **q)

    def pose(self, rows, names):
        """rows of (frame, values...) for the named tracks"""
        for r in rows:
            self.key(r[0], **dict(zip(names, r[1:])))

    def sit(self, swing=0.0):
        """on the chair; feet reach the floor when the legs are long enough, else they dangle"""
        k = self.k; s = self.s; hz = SEAT + .080 * s; self.c.T["hip_h"].dense(k.ts, hz / s); fz = np.maximum(A.ANK * s, hz - (.57 if self.name == "she" else .47) * s)
        for sd, sg in (("L", 1), ("R", -1)):
            fw = .43 * s + (swing * .05 * np.clip((1.0 - s) / (1 - KID), 0, 1) * np.sin(k.F / 30 * 2 * math.pi * 1.1 + (sg > 0) * 1.9) if swing else 0); p = self.f * fw[:, None] + self.l * (.085 * sg) * s[:, None] + Z * (fz + (0 if not swing else .01))[:, None]
            self.c.T["foot" + sd].k.clear(); self.c.T["foot" + sd].dense(k.ts, p / s[:, None])
        return self

    def hand(self, sd, w, wt=1.0, pole=None):
        """hand path in world space"""
        T = self.c.T; T["hand" + sd + "w"].k.clear(); T["hand" + sd + "w"].dense(self.k.ts, (np.broadcast_to(w, (self.k.n, 3)) - self.o) / self.s[:, None]); T["w" + sd].k.clear(); T["w" + sd].dense(self.k.ts, np.broadcast_to(wt, self.k.n))
        if pole is not None:
            self.key(0, **{"elbow" + sd: pole})

    def ev(self):
        r = self.c.evaluate(self.k.ts); q = dict(r); s = self.s[:, None]
        for n in ("P", "C", "S", "H", "shoL", "shoR", "handL", "handR", "elbowL", "elbowR", "ankleL", "ankleR", "handtgtL", "handtgtR"):
            q[n] = self.o + r[n] * s
        self.raw = r; return q

    def at(self, r, fwd, left, up):
        """points relative to the resting shoulders, in body lengths of this figure"""
        S = r["S"]; g = lambda v: np.broadcast_to(np.asarray(v, float), self.k.n)[:, None]
        return S + (self.f * g(fwd) + self.l * g(left) + Z * g(up)) * self.s[:, None]

    def done(self, **kw):
        r = self.ev(); a, b, h = B.segs(self.raw); s = self.s[:, None, None]; n = self.k.n; ac = dict(name=self.name, a=self.o + a * s, b=self.o + b * s, h=h, fr=r, s=self.s, alive=np.ones(n), beat=np.zeros(n)); ac.update(kw)
        ac["alive"] = np.broadcast_to(ac["alive"], n); ac["beat"] = np.broadcast_to(ac["beat"], n)
        if _bpy():
            import film1_stage as G; G.quats(ac)
        self.k.act.append(ac); return r


def _bpy():
    import sys; return "bpy" in sys.modules


class Take:
    def __init__(self, u):
        self.u = u; f0, f1 = RANGE[u]; self.n = f1 - f0 + 1; self.F = f0 + np.arange(self.n).astype(float); self.ts = self.F / 30.0; self.act = []; self.plates = []; self.spoons = []; self.lights = []; self.extra = {}

    def full(self, v):
        v = np.asarray(v, float); return np.broadcast_to(v, (self.n,) + v.shape[1:] if v.ndim > 1 else ((self.n, 3) if v.shape == (3,) else self.n)).copy()

    def plate(self, kind, p, food=0.0, n=None, vis=True, spin=0.0, stain=0.0):
        """p: centre of the foot of the plate, n: its up direction"""
        n = self.full(Z) if n is None else A.unit(self.full(n)); hint = np.tile([math.sin(spin), math.cos(spin), .02], (self.n, 1)); bad = np.abs((n * hint).sum(1)) > .95; hint[bad] = Z
        d = dict(kind=kind, p=self.full(np.asarray(p, float)), up=n, hint=hint, food=self.full(food), vis=np.broadcast_to(vis, self.n).copy(), stain=self.full(stain)); self.plates.append(d); return d

    def camera(self, keys, lens=60.0, fstop=2.0, focus=None):
        K = np.array([np.r_[f, aim, math.log(ppm), az, el] for f, aim, ppm, az, el in keys]); V = curve([(k[0], k[1:]) for k in K], self.F).reshape(self.n, -1)
        aim = V[:, :3]; d = 1920 * lens / 36 / np.exp(V[:, 3]); az, el = np.radians(V[:, 4]), np.radians(V[:, 5]); loc = aim + d[:, None] * np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1)
        fd = d if focus is None else np.linalg.norm(loc - focus, axis=1); return dict(loc=loc, aim=aim, lens=np.full(self.n, lens), focus=fd, fstop=np.broadcast_to(fstop, self.n))

    def out(self, cam, lamp=1.0, day=0.0, snow=1.0, **kw):
        d = dict(u=self.u, n=self.n, sub=1, F=self.F, actors=self.act, plates=self.plates, spoons=self.spoons, cam=cam, lamp=self.full(lamp), day=self.full(day), snowf=self.full(snow), lights=self.lights); d.update(self.extra); d.update(kw); return d


# ------------------------------------------------------------------ hands, spoon and plate
def push_point(plate, side):
    """where a hand (radius .064 s) rests when it pushes a plate: side -1 = behind it on the left"""
    return lambda s: plate + np.array([side, 0, 0]) * (PR_ + .030 * np.asarray(s))[..., None] + Z * (.066 * np.asarray(s) + .006)[..., None]


SP = .150                                            # spoon: hand to tip


def eat_path(fig, r, F, cyc, plate, rest):
    """hand and spoon of someone eating.  cyc: (scoop frame, mouth frame, back frame).  rest: where the hand waits (n,3).
    returns hand path, spoon direction, load on the spoon 0..1, weight of the spoon being in the hand"""
    s = fig.s[:, None]; tip = plate + Z * .034; ds = A.unit(fig.f * .55 - Z * .84); n = len(F)
    scoop = tip - ds * SP * s; mouth = r["H"] + (r["hf"] * .19 - r["hu"] * .055) * s; dm = A.unit(-fig.f * .80 + Z * .12 + np.array([0, .30, 0])); mh = mouth - dm * SP * s
    P = np.array(rest, float).copy(); D = np.tile(ds, (n, 1)); load = np.zeros(n); inh = np.zeros(n); first = cyc[0][0]
    for j, (a, m, b) in enumerate(cyc):
        g = a - 9 if j == 0 else cyc[j - 1][2]; w = u_(F, g, a)[:, None]; P = P * (1 - w) + scoop * w + Z * (.09 * np.sin(np.pi * w) * (j == 0)) - fig.f * (.05 * np.sin(np.pi * w) * (j == 0)); w2 = u_(F, a + 1, m)[:, None]; P = P * (1 - w2) + mh * w2; D = D * (1 - w2) + dm * w2
        P = P + (fig.f * .07 * s) * (np.sin(np.pi * w2) * 1.0); load = np.where((F >= a) & (F < m), 1.0, load)
        last = j == len(cyc) - 1; tgt = rest if last else scoop; w3 = u_(F, m + 2, b)[:, None]; P = P * (1 - w3) + tgt * w3 + Z * (.06 * np.sin(np.pi * w3) * last); D = D * (1 - w3) + ds * w3
    return P, A.unit(D), load, (F >= first - 1).astype(float)


def spoon(k, hand, d, load, s, inh=None, lay=None):
    """spoon in the hand; before that it lies on the plate (lay: tip position, direction)"""
    s = np.broadcast_to(s, k.n)[:, None]; p = hand - d * .030 * s
    if lay is not None:
        w = inh[:, None]; p = p * w + lay[0] * (1 - w); d = A.unit(d * w + lay[1] * (1 - w))
    k.spoons.append(dict(p=p, d=d, load=np.asarray(load, float), s=s[:, 0], vis=np.ones(k.n, bool)))


def wave(fig, r, F, f0, f1, per=11.0, fwd=.36, left=-.20, up=.17, amp=.085):
    """'no, no, I already ate': an open hand swings from side to side in front of the chest"""
    x = np.sin((F - f0) / per * 2 * math.pi) * amp * u_(F, f0 - 2, f0 + 3) * (1 - u_(F, f1 - 3, f1 + 2)); return fig.at(r, fwd + x, left, up - np.abs(x) * .35)


def lights(k, c=(0, 0), warm=1.0, cool=.35, rim=1.0, back=.8, lamp=1.0):
    """film light on the figures only: warm key from the lamp side, cool rim from the window, low amber kick"""
    x, y = c; f = lambda v: k.full(v)
    k.lights = [dict(loc=(x - .5, y - 2.4, 2.6), aim=(x, y, 1.05), col=WARM_KEY, e=58, size=.9, k=f(warm)),
                dict(loc=(x + .7, y - 2.4, 2.5), aim=(x, y, 1.05), col=COOL_KEY, e=24, size=1.1, k=f(cool)),
                dict(loc=(x - 1.75, y + .95, 2.0), aim=(x - .3, y, 1.1), col=RIM, e=46, size=.6, k=f(rim)),
                dict(loc=(x + 1.75, y + .95, 2.0), aim=(x + .3, y, 1.0), col=RIM, e=46, size=.6, k=f(rim)),
                dict(loc=(x, y - 1.6, .35), aim=(x, y, .9), col=(1.0, .50, .25), e=9, size=.9, k=f(back))]


CAM1 = ((.0, -.02, .905), 556, 0, 17)


def pair(k, s_he, s_she=1.0, swing=0.0, hx=HX):
    she = Fig(k, "she", -HX, 0, -12, s_she); he = Fig(k, "he", hx, 0, 192, s_he); she.sit(); he.sit(swing); he.key(0, elbowL=[-.2, .9, .05], elbowR=[-.2, -.7, -.5]); she.key(0, elbowR=[-.2, -.9, .05], elbowL=[-.2, .7, -.5]); return she, he


def rest_pt(fig, fwd=.27):
    x = np.sign(-fig.o[0]); return np.stack([np.full(fig.k.n, fig.o[0] + x * fwd), np.full(fig.k.n, .17), TOP + .068 * fig.s], -1)


def rest_far(fig, r, sd, fwd=.27):
    """the far hand lies on the edge of the table"""
    fig.hand(sd, rest_pt(fig, fwd))


def near_rest(fig, fwd=.31, y=-.20):
    """a waiting hand: his on the table edge, hers on the table behind her plate, so nothing covers it and no hand lies in a lap"""
    if fig.name == "she":
        return np.stack([np.full(fig.k.n, -HX + .275), np.full(fig.k.n, .030), TOP + .068 * fig.s], -1)
    x = np.sign(-fig.o[0]); return np.stack([np.full(fig.k.n, fig.o[0] + x * fwd), np.full(fig.k.n, y), TOP + .068 * fig.s], -1)


# ------------------------------------------------------------------ shots 1, 2, 3: three quick meals
def meal(u, cam, F_, tired=0.0, x0=-.02, day=0.0, snow=1.0):
    """she slides the only plate over and waves it off; he eats.  F_: dict of frames"""
    k = Take(u); F = k.F; f0 = RANGE[u][0]; she, he = pair(k, KID, swing=1.0); s0, s1 = F_["slide"]; w0, w1 = F_["wave"]; sc, mo, bk = F_["eat"]
    e = lambda v: A.sstep(v)
    p = HIS * 1.0; st = np.array([x0, HIS[1], TOP]); q = curve([(s0, st), (s1, p)], F, lambda x: 1 - (1 - np.clip(x, 0, 1)) ** 2.2)
    she.pose([(s0, 16, 16, 12), (s1, 25, 24, 20), (s1 + 11, 8 + tired, 7, 0), (w0 + 8, 5 + tired, 3, -3), (w1, 6 + tired, 9, -2), (w1 + 10, 7 + tired, 13, 0), (RANGE[u][1] + 5, 7 + tired, 14, 0)], ("lean", "head_p", "twist"))
    he.pose([(s0, 5, 14, 0), (s1, 8, 30, 0), (w0 + 2, 5, -7, 0), (sc - 9, 5, -5, 0), (sc, 15, 30, -6), (mo, 7, 8, 0), (bk, 9, 20, 0), (RANGE[u][1] + 5, 10, 20, 0)], ("lean", "head_p", "twist"))
    r = she.ev(); hp = push_point(q, -1)(she.s); wv = wave(she, r, F, w0, w1); rel = u_(F, s1 - 1, w0 + 5)[:, None]; dn = u_(F, w1 - 2, w1 + 9)[:, None]
    H = hp * (1 - rel) + wv * rel; H = H * (1 - dn) + near_rest(she, .30, -.21) * dn; hx_ = np.minimum(H[:, 0], .025); H = np.where((F <= s1 + 2)[:, None], np.stack([hx_, H[:, 1], H[:, 2]], -1), H); she.hand("R", smooth(H, 1.1)); rest_far(she, r, "L", .24); rest_far(he, he.ev(), "R", .27)
    r = he.ev(); w = near_rest(he, .27, -.22); P, D, L, inh = eat_path(he, r, F, [(sc, mo, bk)], q, w); he.hand("L", P)
    g = u_(F, sc - 4, sc)[:, None] * 0 + inh[:, None]; ld = A.unit(np.array([-.62, .30, .10])); lay = (q + np.array([.150, -.055, .034]), ld)
    r = he.ev(); spoon(k, r["handL"], D, L, he.s, inh, lay)
    food = curve([(sc, 1.0), (sc + 3, .86), (mo, .86)], F); k.plate("white", q, food); k.plate("green", HERS)
    BT = beat(F - 1); she.done(alive=1.0, beat=BT * .8, bun=1); he.done(alive=1.0, beat=np.roll(BT, 3) * .8); lights(k)
    return k.out(k.camera(cam, focus=k.full(np.array([0, -.10, 1.0]))), day=day, snow=snow)


def shot1():
    return meal(1, [(1, *CAM1)], dict(slide=(-6, 14), wave=(20, 42), eat=(36, 47, 58)))


def shot2():
    return meal(2, [(61, (-.03, -.02, .915), 590, -27, 13), (105, (-.03, -.02, .915), 600, -27, 13)], dict(slide=(56, 69), wave=(74, 95), eat=(83, 93, 104)), tired=2)


def shot3():
    return meal(3, [(106, (.02, .0, .90), 585, 25, 24), (150, (.02, .0, .90), 595, 25, 24)], dict(slide=(101, 114), wave=(119, 140), eat=(128, 138, 149)), tired=4)


# ------------------------------------------------------------------ shot 4: the years
def shot4():
    k = Take(4); F = k.F; gr = curve([(158, KID), (350, 1.0)], F, lambda x: np.clip(x, 0, 1)); sh = curve([(175, 1.0), (350, OLD)], F, lambda x: np.clip(x, 0, 1)); she, he = pair(k, gr, sh, 1.0); T_ = 14.0625; ph = (F - 151) / T_
    # she: push, wave, push, wave ... slower and lower every year
    she.pose([(151, 11, 12, 0), (230, 14, 18, 0), (300, 20, 27, 0), (360, 24, 34, 0)], ("lean", "head_p", "twist")); r = she.ev(); st = np.array([-.03, HIS[1], TOP]); fr = (ph * .5) % 1; en = curve([(200, 1), (345, .35)], F)
    ps = push_point(st + np.array([1, 0, 0]) * (.10 * en * np.sin(np.clip(fr / .38, 0, 1) * np.pi / 2))[:, None], -1)(she.s); wv = she.at(r, .36 + .080 * en * np.sin((fr - .45) / .5 * 4 * np.pi), -.20, .17 - .16 * (1 - en)); w = A.sstep((fr - .36) / .12) * (1 - A.sstep((fr - .90) / .10)); H = ps * (1 - w)[:, None] + wv * w[:, None]
    old = u_(F, 326, 350)[:, None]; H = smooth(H, 1.0) * (1 - old) + near_rest(she, .30, -.21) * old; H = H + (Z * .02 - np.array([0, .05, 0])) * np.sin(np.pi * old); she.hand("R", H); she.c.T["elbowR"].k.clear(); [she.key(q_, elbowR=p_) for q_, p_ in ((151, [-.2, -.9, .05]), (326, [-.2, -.9, .05]), (342, [-.45, -.75, .30]), (360, [-.45, -.75, .30]))]; rest_far(she, r, "L", .24)
    # he: spoon, mouth, spoon, mouth, and a bigger man each time
    he.pose([(151, 9, 16, 0), (360, 8, 12, 0)], ("lean", "head_p", "twist")); per = T_ * .75; q = (F - 151) / per; ea = .5 - .5 * np.cos(2 * np.pi * q); ea = A.sstep(ea); nod = curve([(151, 24), (360, 24)], F) * (1 - ea) + 6 * ea; he.c.T["head_p"].k.clear(); he.c.T["head_p"].dense(k.ts, nod)
    r = he.ev(); s = he.s[:, None]; ds, dm = A.unit(he.f * .55 - Z * .84), A.unit(-he.f * .80 + Z * .12 + np.array([0, .30, 0])); D = A.unit(ds * (1 - ea)[:, None] + dm * ea[:, None]); sc = HIS + Z * .036 - ds * SP * s; mh = r["H"] + (r["hf"] * .19 - r["hu"] * .055) * s - dm * SP * s
    P = sc * (1 - ea)[:, None] + mh * ea[:, None] + he.f * (.06 * s) * np.sin(np.pi * ea)[:, None]; stop = u_(F, 345, 360)[:, None]; P = P * (1 - stop) + near_rest(he, .30, -.22) * stop; he.hand("L", smooth(P, .6)); rest_far(he, r, "R", .30); r = he.ev(); spoon(k, r["handL"], D, np.where((np.gradient(ea) > 0) & (ea > .02) & (F < 350), 1.0, 0.0), he.s)
    # 97 plates: over from her side, empty, on to the stack between them
    gap = np.gradient(TAKE); rng = np.random.default_rng(4); base = np.array([.055, .232, TOP]); y = 0
    for i, t in enumerate(TAKE):
        g = gap[i]; pre, post = min(9, max(.5 * g, .8)), min(9, 1.4 * g); hold = .35 * g; top = base + np.array([.010 * math.sin(i * .21) + rng.normal(0, .0028), .008 * math.sin(i * .13 + 1) + rng.normal(0, .0028), .0088 * i])
        a = np.clip((F - (t - pre)) / pre, 0, 1); b = A.sstep((F - (t + hold)) / post); p = st + (HIS - st) * (1 - (1 - a) ** 2)[:, None]; p = p * (1 - b)[:, None] + top * b[:, None] + Z * (.14 * np.sin(np.pi * b))[:, None]
        k.plate("white", p, np.clip(1 - (F - (t - 1)) / max(hold + 1, 1), 0, 1) * (F < t + hold), vis=F >= t - pre, stain=np.clip((F - t) / 2, 0, 1), spin=rng.uniform(0, 6.28))
    k.plate("green", HERS); life = curve([(205, 1), (345, 0)], F, A.sstep); cold = curve([(215, 1.9), (348, -.12)], F); BT = beat(F - 1)
    she.done(alive=curve([(300, 1), (345, 0)], F, A.sstep), chill=cold, beat=curve([(230, 1), (338, 0)], F, A.sstep) * BT * .7, bun=1); he.done(alive=1.0, beat=BT * .8); lights(k, warm=1 - .25 * (1 - life), cool=.35 + .35 * (1 - life))
    yr = .5 - .5 * np.cos(2 * np.pi * (F - 158) / 48.0); day = yr * (F > 158) * (F < 350); d = k.out(k.camera([(151, *CAM1), (360, (.0, -.02, .955), 556, 0, 15)], focus=k.full(np.array([0, -.10, 1.0]))), day=smooth(day, 1), snow=np.clip(1 - 1.8 * day, 0, 1)); d["shutter"] = .24; return d


# ------------------------------------------------------------------ shot 5: he leaves
def shot5():
    import v4_helpers as H
    k = Take(5); F = k.F; she = Fig(k, "she", -HX, 0, -12, OLD); she.sit(); she.key(0, elbowR=[-.45, -.75, .30], elbowL=[-.2, .7, -.5])
    she.pose([(361, 23, 30, 0), (369, 21, 12, 0), (380, 18, 0, 0), (405, 18, 0, 0), (420, 23, 20, 0)], ("lean", "head_p", "twist")); r = she.ev(); w = (u_(F, 361, 376) * (1 - u_(F, 398, 414)))[:, None]; she.hand("R", near_rest(she, .30, -.21) * (1 - w) + wave(she, r, F, 374, 398, 12, amp=.075) * w + (she.f * .03 - np.array([0, .05, 0])) * np.sin(np.pi * w)); rest_far(she, r, "L", .24)
    x0, y0 = .74, -.46; he = Fig(k, "he", x0, y0, 184); c = he.c; c.feet_at(0, 0, 0, 184, width=.10); c.key(0, hip_h=A.STAND_H)
    he.pose([(361, 7, 22, 0), (374, 6, 20, 0), (381, 9, 33, 0), (388, 5, 18, 0), (396, 5, 16, 0)], ("lean", "head_p", "twist")); H.pivot(c, 390 / 30, 403 / 30, 12, maxstep=100, direction=1); c.walk(403 / 30, 452 / 30, [(0, 0), (.6, .06), (2.5, .5)], step=.58, lift=.07, lean=4, arm_swing=22, settle=.1); H.unwrap_feet(c)
    c.key(403 / 30, head_p=12); c.key(420 / 30, head_p=16); c.T["handL"].k.clear(); c.key(0, handL=[.04, .20, -.555]); c.key(0, handR=[-.10, -.17, -.53]); c.key(390 / 30, handR=[-.10, -.17, -.53]); r = he.ev(); hR = r["handL"]; fw = r["fb"] * [1, 1, 0]; tl = np.cumsum(np.r_[0, np.diff(hR[:, 0])]) * 0
    k.extra["case"] = dict(p=hR - Z * .33, fw=A.unit(fw), vis=np.ones(k.n, bool))
    he.done(alive=1.0, beat=beat(F - 1) * .7); she.done(alive=0.0, bun=1); lights(k, (.1, -.1), warm=.75, cool=.7)
    return k.out(k.camera([(361, (.07, -.05, 1.0), 510, 0, 13), (420, (.12, -.05, 1.0), 510, 0, 13)], focus=k.full(np.array([0, -.15, 1.2]))), chair_he=.0)


# ------------------------------------------------------------------ shot 6: the cupboard
OPEN, SEE = 424, 446


def shot6():
    k = Take(6); F = k.F; C = CLOSE_CUP; hx, hy = 1.34, .56; he = Fig(k, "he", hx, hy, 8); c = he.c; c.feet_at(0, 0, 0, 2, width=.10); c.key(0, hip_h=A.STAND_H)
    ang = curve([(OPEN, 0), (OPEN + 9, 42), (SEE, 106)], F, lambda x: A.sstep(x)); w_ = C["x1"] - C["x0"]
    he.pose([(421, 9, 10, 26, 8), (430, 5, 6, 20, 12), (444, 4, 2, 14, 18), (450, 0, -4, 14, 18), (458, 2, 0, 14, 18), (473, 14, 2, 31, 4), (480, 12, 4, 24, 4), (500, 5, 20, -34, -4), (514, 11, 36, -38, -4), (524, 14, 42, -38, -4), (540, 14, 41, -38, -4)], ("lean", "head_p", "twist", "head_y"))
    he.pose([(421, .922), (500, .922), (520, .905), (540, .905)], ("hip_h",)); r = he.ev()
    a = np.radians(ang); knob = np.stack([C["x1"] - (w_ - .05) * np.cos(a), C["y0"] - .02 - (w_ - .05) * np.sin(a), np.full(k.n, 1.34)], -1); grip = knob + np.stack([-np.sin(a) * .055, -np.cos(a) * .055, 0 * a], -1)
    side = he.at(r, .10, -.20, -.50); lf = np.stack([-np.sin(np.radians(34 + 0 * F)), 0 * F, 0 * F], -1); hold_c = r["S"] + r["fb"] * .325 - Z * .20                 # the plate held in front of the chest
    out = u_(F, 474, 502)[:, None]; nrm0 = A.unit(np.array([-.05, -1.0, .13])); look = A.unit(-r["fb"] * .10 + Z * .52 + np.array([.12, -.80, 0])); up = A.unit(nrm0 * (1 - out) + look * out); mid = MARK * (1 - out) + hold_c * out + np.array([0, -.20, .055]) * np.sin(np.pi * np.clip(out * 1.0, 0, 1) ** .62); wob = 0
    ax = A.unit(np.cross(up, Z)); ax = np.where(ax[:, :1] < 0, -ax, ax); eL, eR = mid + ax * (PR_ + .024) - up * .050, mid - up * .022 * out + A.unit(-ax + np.array([.0, 0, -.32]) * (1 - out)) * (PR_ + .030)
    take = u_(F, 452, 473)[:, None]; let = u_(F, 432, 446)[:, None]; HR = grip * (1 - let) + side * let; HR = HR * (1 - take) + eR * take + (-r["lb"] * .05 + Z * .15 - np.array([0, .05, 0])) * np.sin(np.pi * take); he.hand("R", HR)
    for q_, p_ in ((421, [-.25, -.75, -.6]), (455, [-.25, -.75, -.6]), (467, [-.1, -.95, .25]), (479, [-.1, -.95, .25]), (495, [-.25, -.75, -.6]), (540, [-.25, -.75, -.6])):
        c.key(q_ / 30, elbowR=p_)                             # the elbow comes up while he reaches over the shelf
    lt = u_(F, 480, 501)[:, None]; HL = he.at(r, -.13, .16, -.52) * (1 - lt) + eL * lt; he.hand("L", HL, pole=[-.2, .8, -.6])
    # one slow stroke over the clean glaze with the thumb side of his hand
    k.plate("green", mid - up * .006, n=up)
    for i in range(16):
        k.plate("white", np.array([1.94 + .004 * math.sin(i * 2.1), 1.02 + .003 * math.cos(i * 1.7), C["z0"] + .012 + .0092 * i]), stain=1.0, spin=i * 1.3)
    chill = curve([(462, 1.9), (520, -.12)], F); he.done(alive=curve([(500, 1), (520, 0)], F, A.sstep), chill=chill, beat=curve([(440, 1), (516, 0)], F, A.sstep) * beat(F - 1) * .7)
    warm = curve([(446, .85), (520, .30)], F, A.sstep); lights(k, (1.55, .3), warm=warm, cool=curve([(446, .4), (520, .95)], F, A.sstep), back=.4); k.lights.append(dict(loc=(1.35, -.55, 2.05), aim=(1.88, 1.0, 1.45), col=(1.0, .86, .66), e=9, size=.35, k=u_(F, OPEN + 6, SEE), set=1))
    fc = curve([(421, (1.55, .55, 1.4)), (440, (1.6, .5, 1.45)), (446, (1.75, .75, 1.5)), (476, (1.75, .75, 1.5)), (494, (1.55, .30, 1.4))], F)
    return k.out(k.camera([(421, (1.70, .55, 1.37), 600, 8, 3), (478, (1.70, .55, 1.37), 610, 8, 3), (512, (1.61, .45, 1.375), 650, 7, 3), (540, (1.61, .45, 1.375), 660, 7, 3)], focus=fc), door=ang, lamp=curve([(446, 1), (520, .45)], F, A.sstep))


# ------------------------------------------------------------------ shot 7: the turn.  Same table, same camera as shot 1
HERQ = np.array([-.225, -.020, TOP])


def shot7():
    k = Take(7); F = k.F; she, he = pair(k, 1.0, OLD); q = curve([(545, (.10, HERQ[1], TOP)), (566, HERQ)], F, lambda x: A.ease(x))
    he.pose([(541, 13, 16, 0), (547, 14, 17, -4), (566, 25, 24, -16), (577, 8, 6, 0), (584, 5, 3, 3), (602, 6, 8, 2), (612, 7, 12, 0), (655, 7, 12, 0), (668, 15, 18, -8), (690, 15, 17, -8)], ("lean", "head_p", "twist"))
    she.pose([(541, 23, 36, 0), (562, 23, 36, 0), (571, 21, 38, 0), (586, 17, 1, 0), (600, 16, -2, 0), (607, 9, -6, 0), (613, 12, 10, 0), (622, 20, 30, 6), (634, 10, 8, 0), (645, 12, 18, 0), (652, 9, 8, 0), (660, 16, 24, 4), (673, 9, 8, 0), (686, 7, 2, 0), (690, 7, 1, 0)], ("lean", "head_p", "twist"))
    r = he.ev(); hp = push_point(q, 1)(he.s); wv = wave(he, r, F, 577, 602, 11); a = u_(F, 566, 577)[:, None]; b = u_(F, 601, 612)[:, None]; H = hp * (1 - a) + wv * a; H = H * (1 - b) + near_rest(he, .30, -.21) * b
    rr = she.ev(); wait = near_rest(she, .30, -.21); P, D, L, inh = eat_path(she, rr, F, [(622, HER_EAT - 1, 646), (660, 673, 686)], q, wait); she.hand("R", P); she.c.T["elbowR"].k.clear(); [she.key(q_, elbowR=p_) for q_, p_ in ((541, [-.45, -.75, .30]), (606, [-.45, -.75, .30]), (622, [-.2, -.9, .05]), (690, [-.2, -.9, .05]))]
    she.hand("L", rest_pt(she, .24) * (1 - (m := u_(F, 648, 662)[:, None])) + np.array([-.095, .165, TOP + .066 * OLD]) * m + Z * .05 * np.sin(np.pi * m)); he.hand("L", H)      # and across the table their other hands find each other
    c = u_(F, 654, 670)[:, None]; he.hand("R", rest_pt(he, .30) * (1 - c) + np.array([-.022, .150, TOP + .150]) * c + Z * .06 * np.sin(np.pi * c))
    rr = she.ev(); lay = (q + np.array([-.145, -.060, .034]), A.unit(np.array([.62, .28, .10]))); spoon(k, rr["handR"], D, L, she.s, inh * 1.0, lay)
    k.plate("green", q, curve([(622, 1.0), (626, .86), (660, .86), (664, .72)], F)); BT = beat(F - HER_EAT)
    w1 = curve([(618, -.05), (626, .30), (636, 1.0), (656, 2.7), (690, 2.7)], F, A.sstep); h1 = curve([(616, 0), (635, 1.6), (645, 1.0), (690, 1.0)], F, A.sstep); w2 = curve([(628, -.05), (645, .8), (668, 2.7), (690, 2.7)], F, A.sstep); h2 = curve([(630, 0), (646, 1.5), (655, 1.0), (690, 1.0)], F, A.sstep); sp = curve([(617, 0), (622, .55), (655, .5), (664, 0)], F)
    she.done(warm=w1, whand="R", spark=sp, alive=np.clip(h1, 0, 1), beat=h1 * BT * .8, bun=1); he.done(warm=w2, whand="L", spark=sp, alive=np.clip(h2, 0, 1), beat=h2 * np.roll(BT, 4) * .8)
    wk = curve([(606, 0), (650, 1)], F, A.sstep); lights(k, warm=.32 + .72 * wk, cool=.95 - .6 * wk, back=.5 + .4 * wk); k.extra["case"] = dict(p=k.full(np.array([1.02, -.42, .27])), fw=k.full(np.array([.35, 1.0, 0])), vis=np.zeros(k.n, bool))
    return k.out(k.camera([(541, *CAM1), (690, CAM1[0], 575, 0, 16)], focus=k.full(np.array([0, -.10, 1.0]))), lamp=.45 + .6 * wk)


# ------------------------------------------------------------------ shots 8-10: her plate was clean all along
FLASH = {8: (1, 26), 9: (2, 78), 10: (3, 123)}


def flash(u):
    src, f0 = FLASH[u]; sh = dict(unit(src)); sh["off"] = f0 - RANGE[src][0]; n = sh["n"]; sh["lights"] = [dict(L, e=L["e"] * .5) for L in sh["lights"]] + [dict(loc=(HERS[0] - .1, -.75, 1.9), aim=tuple(HERS), col=(1.0, .92, .80), e=1.6, size=.25, k=np.ones(n), set=1, spread=35)]
    c = dict(sh["cam"]); c["focus"] = np.linalg.norm(c["loc"] - HERS, axis=1); sh["cam"] = c; sh["flash"] = 1; sh["src"] = src; return sh


# ------------------------------------------------------------------ shot 11: another evening, the other way round.  Runs into frame 1
def shot11():
    k = Take(11); F = k.F; she, he = pair(k, 1.0, OLD); start = np.array([.215, HIS[1], TOP]); q = curve([(782, start), (818, (-.215, HIS[1], TOP))], F, A.ease)
    he.pose([(727, 6, 14, 0), (742, 6, 10, 0), (752, 6, 9, 0), (766, 6, 9, 0), (778, 9, 16, 0), (796, 14, 20, -5), (810, 18, 22, -12)], ("lean", "head_p", "twist"))
    she.pose([(727, 7, 12, 0), (738, 5, -3, 0), (762, 5, -4, 0), (774, 6, 2, 0), (796, 6, 14, 0), (810, 6, 18, 0)], ("lean", "head_p", "twist"))
    she.c.T["head_r"].k.clear(); r = she.ev(); a = (u_(F, 730, 740) * (1 - u_(F, 766, 780)))[:, None]; she.hand("R", near_rest(she, .30, -.215) * (1 - a) + wave(she, r, F, 740, 766, 11) * a - she.f * (.10 * np.sin(np.pi * a)) + Z * (.05 * np.sin(np.pi * a))); rest_far(she, r, "L", .24)
    r = he.ev(); hp = push_point(q, 1)(he.s); a = u_(F, 762, 780)[:, None]; b = np.sin(np.pi * a) * .07; no = (u_(F, 744, 752) * (1 - u_(F, 764, 772)))[:, None]
    he.c.T["head_y"].dense(k.ts, 20 * np.sin((F - 746) / 9.0 * 2 * np.pi) * no[:, 0]); he.c.T["head_r"].dense(k.ts, 7 * np.sin((F - 746) / 9.0 * 2 * np.pi) * no[:, 0])
    he.hand("L", near_rest(he, .255, -.225) * (1 - a) + hp * a + Z * b); rest_far(he, r, "R", .30); k.plate("green", q, 1.0); D = A.unit(np.array([.62, .28, .10])); s = k.full(OLD); lay = q + np.array([-.145, -.060, .034]); k.spoons.append(dict(p=lay, d=k.full(D), load=np.zeros(k.n), s=s, vis=np.ones(k.n, bool)))
    BT = beat(F - 810); she.done(alive=1.0, beat=BT * .8, bun=1); he.done(alive=1.0, beat=np.roll(BT, 3) * .8); lights(k)
    return k.out(k.camera([(727, CAM1[0], 572, 0, 17), (800, *CAM1)], focus=k.full(np.array([0, -.10, 1.0]))))


UNITS = {1: shot1, 2: shot2, 3: shot3, 4: shot4, 5: shot5, 6: shot6, 7: shot7, 8: lambda: flash(8), 9: lambda: flash(9), 10: lambda: flash(10), 11: shot11}


@functools.lru_cache(None)
def unit(u):
    return UNITS[u]()


def of(f):
    """(shot, sample) of a frame of the film"""
    u = next(k for k, (x, y) in RANGE.items() if x <= f <= y); sh = unit(u); return u, sh, int(f - RANGE[u][0] + sh.get("off", 0))


def project(sh, i, p):
    c = sh["cam"]; f = A.unit(c["aim"][i] - c["loc"][i]); r = A.unit(np.cross(f, Z)); u = np.cross(r, f); d = np.asarray(p, float) - c["loc"][i]; z = d @ f; s = 1920 * c["lens"][i] / 36 / z
    return np.stack([540 + (d @ r) * s, 960 - (d @ u) * s, z], -1)
