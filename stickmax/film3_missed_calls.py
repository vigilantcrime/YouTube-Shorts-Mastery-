"""Film 3: How many calls did he miss?  Acting, cameras and light of every shot.
Frame numbers are the film's (1-810).  Built on the helpers of video 12 (v12_fake_friends.py)."""
import math, functools
import numpy as np
from scipy.spatial.transform import Rotation as Ro
import anim as A, body_v12 as B
from v12_fake_friends import curve, yaw_to, beat, u_, bump, soften, REST, project, WARM_KEY, COOL_KEY, RIM, Z

g = 0.15
RANGE = {1: (1, 60), 2: (61, 110), 3: (111, 160), 4: (161, 210), 5: (211, 380), 6: (381, 440), 7: (441, 535), 8: (536, 590), 9: (591, 705),
         10: (706, 717), 11: (718, 729), 12: (730, 741), 13: (742, 810)}
HERO = np.array([3.86, -4.2])                               # his place on the near pavement
WIN = (3.25, 4.75, 0.60, 2.25)                              # the window across the road: x0, x1, z0, z1 (facade y = 5.5)
YF = 5.5
OLD, SEAT2, SEAT_Z = np.array([4.23, 7.0]), np.array([3.58, 7.0]), 0.57    # the two places on the sofa behind that window
DOOR = (1.90, 2.80, 2.32)                                   # x hinge, x lock side, top
FLIP = {1: 34, 2: 94, 3: 145, 4: 197, 6: 426}               # the frame each call is turned down
TAKE = 214 + 163 * (np.arange(1, 95) / 94) ** (1 / 1.45)    # calls 5 .. 98
TOUCH = 660; LAMP = 664


def missed(f):
    n = sum(f >= FLIP[k] for k in (1, 2, 3, 4)) + int((TAKE <= f).sum()) if f < 381 else 98 + int(f >= FLIP[6])
    return int(n)


def answered(f):
    return int(f >= LAMP)


# ---------------------------------------------------------------- phone: long axis u, screen normal n, held against the ball of the hand
PW, PL, PT = 0.125, 0.245, 0.014
def rot(n, u):
    n = A.unit(np.asarray(n, float)); u = np.asarray(u, float); u = A.unit(u - np.sum(u * n, -1, keepdims=True) * n); return Ro.from_matrix(np.stack([np.cross(u, n), u, n], -1))


def wxyz(R):
    q = R.as_quat()[:, [3, 0, 1, 2]]
    for i in range(1, len(q)):
        if q[i] @ q[i - 1] < 0: q[i] = -q[i]
    return q


class Take:
    def __init__(self, u):
        self.u = u; f0, f1 = RANGE[u]; self.n = f1 - f0 + 1; self.sub = 1; self.F = f0 + np.arange(self.n, dtype=float); self.ts = self.F / 30
        self.act, self.props, self.lights = [], [], []; self.glow = np.zeros(self.n); self.phl = None

    def char(self, name, x, y, yaw, width=.10):
        c = A.Character(name, x, y, yaw, ground=g, dur=40); c.key(self.ts[0] - 1, breathe=1.0); c.feet_at(0, x, y, yaw, width=width); c.key(0, **REST); return c

    def done(self, c, **k):
        r = c.evaluate(self.ts); a, b, h = B.segs(r); n = self.n
        ac = dict(name=c.name, a=a, b=b, h=h, fr=r, alive=np.zeros(n), beat=np.zeros(n)); ac.update(k)
        if "grow" in ac:
            s, o = ac.pop("grow"); s = np.broadcast_to(np.asarray(s, float), n).copy(); sc = lambda q: o + (q - o) * s.reshape((-1,) + (1,) * (q.ndim - 1)); ac["a"], ac["b"] = sc(a), sc(b); ac["s"] = s
            for q in ("P", "C", "S", "H", "shoL", "shoR", "handL", "handR"):
                r[q] = sc(r[q])
        import char3d as C
        fr = r; ac["qh"] = C.quat_frame(fr["fb"], fr["sp"], forward_axis="-Y"); ac["qhd"] = C.quat_frame(fr["hf"], fr["hu"]); ac["qc"] = C.quat_frame(fr["fb"], fr["sp"])
        self.act.append(ac); return ac

    def prop(self, kind, p, q=None, vis=True, s=1.0):
        n = self.n; p = np.broadcast_to(np.asarray(p, float), (n, 3)).copy(); q = np.tile([1.0, 0, 0, 0], (n, 1)) if q is None else q
        self.props.append(dict(kind=kind, p=p, q=q, vis=np.broadcast_to(vis, n), s=s)); return self.props[-1]

    def phone(self, c, sd, keys, wob=True, glow=None, main=True, swing=None):
        """keys: (frame, hand (fwd, left, up from the shoulders), n, u, 'w'orld or 'b'ody).  Sets the arm, adds the phone."""
        F, n = self.F, self.n; nm = "hand" + sd; hk = curve([(k[0], k[1]) for k in keys], F)
        if swing is not None:                                 # let the arm go back to its walking swing
            old = c.T[nm].sample(self.ts); w = np.asarray(swing)[:, None]; hk = hk * (1 - w) + old * w
        c.T[nm].k.clear(); c.T[nm].dense(self.ts, hk); r = c.evaluate(self.ts); fw = A.unit(r["f"] * [1, 1, 0]); lf = np.cross(Z, fw)
        def wr(k):
            v = [np.asarray(x, float) for x in k[2:4]]
            v = [np.tile(x, (n, 1)) if k[4] == "w" else fw * x[0] + lf * x[1] + Z * x[2] for x in v]; return rot(*v)
        R = wr(keys[0])
        for k0, k1 in zip(keys[:-1], keys[1:]):
            m = F >= k0[0]
            if m.any():
                a, b = wr(k0), wr(k1); w = u_(F, k0[0], k1[0]); d = (a.inv() * b).as_rotvec() * w[:, None]; q = R.as_quat(); q[m] = (a * Ro.from_rotvec(d)).as_quat()[m]; R = Ro.from_quat(q)
        gl = np.zeros(n) if glow is None else glow
        if wob and glow is not None:
            R = R * Ro.from_rotvec(np.stack([0 * F, 0 * F, np.radians(3.2) * np.sin(2 * np.pi * F / 3.6) * np.clip(gl, 0, 1) * (ringing(F, self.u) > 0)], -1))
        M = R.as_matrix(); nn, uu = M[:, :, 2], M[:, :, 1]; H = r["hand" + sd]; p = H + nn * (A.R_HAND * .86 + PT / 2) + uu * .062
        self.prop("phone" if main else "phone_old", p, wxyz(R))
        if main:
            self.glow = gl; self.phl = p + nn * .07; self.pn = nn
        return p, R, r

    def camera(self, keys, lens=60.0, fstop=2.0, focus=None):
        """keys: (frame, aim, px per metre at the aim, azimuth, height angle)"""
        K = [np.r_[f, aim, math.log(ppm), az, el] for f, aim, ppm, az, el in keys]; V = curve([(k[0], k[1:]) for k in K], self.F).reshape(self.n, -1)
        aim = V[:, :3]; d = 1920 * lens / 36 / np.exp(V[:, 3]); az, el = np.radians(V[:, 4]), np.radians(V[:, 5])
        loc = aim + d[:, None] * np.stack([np.sin(az) * np.cos(el), -np.cos(az) * np.cos(el), np.sin(el)], -1); fd = d if focus is None else np.linalg.norm(loc - focus, axis=1)
        return dict(loc=loc, aim=aim, lens=np.full(self.n, lens), focus=fd, fstop=np.broadcast_to(np.asarray(fstop, float), self.n))

    def out(self, cam, den=0.0, snow=0.0, win=0.85, wstep=1.0, door=0.0, party=False, shutter=.5, lampw=0.0):
        b = lambda v: np.broadcast_to(np.asarray(v, float), self.n)
        return dict(u=self.u, n=self.n, sub=1, F=self.F, actors=self.act, props=self.props, cam=cam, den=b(den), snow=b(snow), win=b(win), wstep=b(wstep), door=b(door), lampw=b(lampw),
                    lights=self.lights, glow=self.glow, phl=self.phl, party=party, shutter=shutter)


def ringing(F, u):
    """1 while the phone buzzes (two buzzes a second or so), 0 between"""
    F = np.asarray(F, float); return ((F % 20) < 13).astype(float) if u != 5 else np.zeros_like(F)


def ring_glow(F, on, off, base=.72):
    """screen light: up on 'on', softly pulsing, gone when the call is refused"""
    p = base + (1 - base) * (.5 + .5 * np.sin(2 * np.pi * (F - on) / 20 + .9)); return np.clip((F - on) / 3, 0, 1) * np.clip((off + 3 - F) / 4, 0, 1) * p


def lights(k, c, warm=1.0, cool=.35, rim=1.0, back=1.0, side=-1, gold=False):
    """the film light of video 12: key from one side, cool rim behind, soft amber kick from the street"""
    x, y = c; full = lambda v: np.broadcast_to(np.asarray(v, float), k.n)
    k.lights += [dict(loc=(x + side * 1.9, y - 1.8, 2.9), aim=(x, y, 1.5), col=WARM_KEY, e=46, size=.8, k=full(warm)), dict(loc=(x + side * 1.7, y - 2.0, 2.7), aim=(x, y, 1.5), col=COOL_KEY, e=20, size=1.0, k=full(cool)),
                 dict(loc=(x - side * 1.9, y + 1.3, 2.7), aim=(x, y, 1.6), col=RIM, e=80, size=.6, k=full(rim)), dict(loc=(x + side * 1.6, y + 1.5, 2.4), aim=(x, y, 1.6), col=(1.0, .45, .20), e=36, size=.6, k=full(back))]
    if gold:
        k.lights.append(dict(loc=(x - side * .4, y - 3.6, 2.2), aim=(x, y, 1.2), col=(1.0, .78, .50), e=75, size=3.0, k=np.ones(k.n), gold=1))


def street_glow(k, amt):
    """the bright street of the good years: warm light on the houses across the road, gone by winter"""
    k.lights.append(dict(loc=(4.0, -.6, 5.2), aim=(4.0, 5.5, 2.2), col=(1.0, .56, .30), e=190, size=3.0, k=np.broadcast_to(np.asarray(amt, float), k.n), set=1)); k.lights.append(dict(loc=(8.5, -.4, 4.0), aim=(7.0, 5.5, 2.0), col=(.56, .34, 1.0), e=110, size=2.0, k=np.broadcast_to(np.asarray(amt, float), k.n), set=1))


def gait(c, t0, t1, pts, n, stance=.55, lift=.10, heel=0.0, yaw1=None, lean=8, swing=20, bob=.02, ease=(.12, .18), first="R"):
    """steps under a body that keeps moving: every foot lands ahead of the pelvis, stands still, leaves behind it.
    n = number of steps, stance = share of a stride each foot is down"""
    pts = np.asarray(pts, float); sl = np.linalg.norm(np.diff(pts, axis=0), axis=1); cum = np.r_[0, np.cumsum(sl)]; D = cum[-1]; tt = np.arange(t0, t1 + 1e-9, 1 / 60); v = A.sstep((tt - t0) / (ease[0] * (t1 - t0)) * .75 + .25) * A.sstep((t1 - tt) / (ease[1] * (t1 - t0)) + .02); S = np.r_[0, np.cumsum((v[1:] + v[:-1]) / 2)]; S = S / S[-1] * D
    P = lambda q: np.stack([np.interp(q, cum, pts[:, j]) for j in (0, 1)], -1); hd = lambda q: np.unwrap(np.arctan2(*(P(np.clip(q + .25, 0, D)) - P(np.clip(q - .25, 0, D))).T[::-1])) if np.ndim(q) else float(np.arctan2(*(P(min(q + .25, D)) - P(max(q - .25, 0)))[::-1]))
    s_t = lambda t: float(np.interp(t, tt, S)); T_ = (t1 - t0) / n; g_ = c.T["ground"].at(t0)[0]; y0 = c.T["yaw"].at(t0)[0]; other = {"L": "R", "R": "L"}; last = {}; H = np.degrees(hd(S)); H = H + round((y0 - H[0]) / 360) * 360
    if yaw1 is not None: H = H + ((yaw1 - H + 180) % 360 - 180) * A.sstep((tt - (t1 - .30)) / .30)
    w = A.sstep((tt - t0) / .2); H = y0 + (H - y0) * w; yw = lambda t: float(np.interp(t, tt, H))
    for nm in ("root", "yaw", "footL", "footR", "fyawL", "fyawR", "fpitchL", "fpitchR", "handL", "handR", "twist", "lean", "hip_h", "hip_off", "side"): c.T[nm].clear(t0 + 1e-4, 99)
    c.T["root"].dense(tt, P(S)); c.T["yaw"].dense(tt, H); sd = first
    for i in range(n + 1):                                    # step i: foot sd is in the air until about t0 + (i + .5) T
        tl = min(t0 + (i + .62) * T_, t1 - .02 + .10 * (i == n)); st = 2 * T_ * stance; tm = tl + (st / 2 if i < n - 1 else .5); s_ = s_t(min(tm, t1)); lo = max(tl - 2 * T_ * (1 - stance), t0 if i < 2 else last[sd] + .04, last.get(sd, -9) + .04)
        a = math.radians(yw(min(tm, t1))); lv = np.array([-math.sin(a), math.cos(a)]) * (.075 if i < n - 1 else .095) * (1 if sd == "L" else -1); tgt = np.r_[P(s_) + lv, g_ + A.ANK]; src = c.T["foot" + sd].at(lo); fy0 = c.T["fyaw" + sd].at(lo)[0]; dy = (math.degrees(a) - fy0 + 180) % 360 - 180
        q = np.linspace(lo, tl, max(5, int((tl - lo) * 60) + 1)); u = (q - lo) / (tl - lo); hz = A.sstep(u); pos = src + (tgt - src) * hz[:, None]; k = min(1, np.linalg.norm(tgt - src) / .4); pos[:, 2] += k * (lift * np.sin(np.pi * u) ** 1.2 + heel * np.sin(np.pi * np.clip(u / .75, 0, 1)) ** 1.5)
        c.T["foot" + sd].dense(q, pos); c.T["foot" + sd].key(tl + .01, tgt); c.T["foot" + sd].key(99, tgt); c.T["fyaw" + sd].key(lo, fy0); c.T["fyaw" + sd].dense(q, fy0 + dy * A.sstep(u)); c.T["fpitch" + sd].dense(q, k * (-(30 if heel else 16) * np.sin(np.pi * np.clip(u / .7, 0, 1)) ** 2 + 8 * np.exp(-((u - .9) / .09) ** 2) * (u < .999))); c.T["fpitch" + sd].key(tl + .01, 0.0)
        c.T["foot" + sd].key(lo, src); last[sd] = tl; sd = other[sd]
    vv = np.gradient(S, tt); vv = np.clip(vv / max(np.median(vv), .1), 0, 1); ph = np.pi * ((tt - t0) / T_ - .3); sw = (1 if first == "R" else -1) * np.sin(ph + .3) * vv
    c.T["hip_h"].dense(tt, A.STAND_H - .035 * vv - bob * np.cos(2 * ph) * vv); c.T["lean"].dense(tt, 3 + (lean - 3) * A.sstep((tt - t0) / .2 + .3) * np.clip(vv * 1.3, 0, 1)); c.T["twist"].dense(tt, -8 * sw * swing / 40)
    for nm, sg in (("handL", 1), ("handR", -1)):
        an = np.radians(swing) * sw * sg; r = .56 - (.16 if heel else .05) * np.clip(vv, 0, 1); c.T[nm].dense(tt, np.stack([.03 + (.08 if heel else 0) * vv + r * np.sin(an), .17 * sg + 0 * an, -r * np.cos(an)], -1)); c.T[nm].key(t1 + .3, REST[nm])
    for nm in ("lean", "twist"): c.T[nm].key(t1 + .1, c.T[nm].at(t1))


# ---------------------------------------------------------------- the one in the window
OS = .90
def old(k, stoop=0.0, lap=0.0, **kw):
    """same seat in every shot.  stoop 0..1 (years), lap 0 = phone at the ear, 1 = phone in the lap"""
    n = k.n; st, lp = (np.broadcast_to(np.asarray(v, float), n) for v in (stoop, lap)); x, y = OLD; o = np.r_[x, y, g]
    c = k.char("old", x, y, -90 - 4); c.key(0, hip_h=(SEAT_Z - g) / OS + .080, breathe=.8)
    c.key(0, footL=[x + .10, y - .43, g + A.ANK], footR=[x - .10, y - .41, g + A.ANK], fyawL=-86, fyawR=-98)
    c.T["lean"].dense(k.ts, 9 + 19 * st); c.T["head_p"].dense(k.ts, 6 + 38 * st)
    for q in ("head_y", "head_r"):
        if q in kw: c.T[q].dense(k.ts, np.broadcast_to(np.asarray(kw.pop(q), float), n))
    chest = kw.pop("chest", False)
    if "lift" in kw:                                          # the head comes up
        l = kw.pop("lift"); c.T["lean"].k.clear(); c.T["head_p"].k.clear(); c.T["lean"].dense(k.ts, 9 + 19 * st - 14 * l); c.T["head_p"].dense(k.ts, 6 + 38 * st - 47 * l)
    if chest:                                                 # both hands hold the silent phone up, just under the heart
        c.T["lean"].k.clear(); c.T["lean"].dense(k.ts, 9 + 11 * st - 7 * l); r = c.evaluate(k.ts); sp, fb = r["sp"], r["fb"]; lt = A.unit(np.cross(sp, fb)); fh = A.unit(fb * [1, 1, 0]); ctr = r["P"] + sp * .335 + fh * .235; ctr[:, 2] -= .088
        for sd, s_ in (("L", 1), ("R", -1)):
            q = c.T["hand%sw" % sd]; q.k.clear(); q.dense(k.ts, ctr + lt * s_ * .112 - fh * .012); c.key(0, **{"w" + sd: 1.0, "elbow" + sd: [-.25, s_ * 1.0, -.45]})
        nn = A.unit(Z * .92 - fh * .39); uu = A.unit(Z * .39 + fh * .92); k.prop("phone_old", o + (ctr - o) * OS, wxyz(rot(nn, uu)), s=.92); return c, k.done(c, grow=(OS, o), **kw)
    r = c.evaluate(k.ts); hs = np.cross(r["hu"], r["hf"]); ear = r["H"] + hs * (A.HEAD_R + .055) - r["hu"] * .045 + r["hf"] * .03       # the ear on the lamp side
    thigh = np.array([x, y - .20, SEAT_Z + .175]); lapR = np.tile(np.array([x - .075, thigh[1], thigh[2]]), (n, 1)); lapL = lapR + [.155, .01, 0]
    lapR, lapL = (o + (v - o) / OS for v in (lapR, lapL)); w = lp[:, None]
    c.T["handRw"].k.clear(); c.T["handRw"].dense(k.ts, lapR); c.key(0, wR=1.0, elbowR=[-.75, -.30, -.6]); c.T['handLw'].k.clear(); c.T['handLw'].dense(k.ts, ear * (1 - w) + lapL * w); c.key(0, wL=1.0); c.T['elbowL'].dense(k.ts, np.array([-.1, .85, -.6]) * (1 - w) + np.array([-.6, .45, -.65]) * w)
    r = c.evaluate(k.ts); sc = lambda q: o + (q - o) * OS; H = sc(r["handL"]) * (1 - w) + sc(r["handR"]) * w; up = A.unit(r["hu"] * .95 + r["hf"] * -.05)
    Ra, Rl = rot(-hs, up), rot(np.tile([0, -.25, 1.0], (n, 1)), np.tile([1.0, .1, 0], (n, 1))); d = (Ra.inv() * Rl).as_rotvec() * w; R = Ra * Ro.from_rotvec(d); M = R.as_matrix()
    k.prop("phone_old", H + M[:, :, 2] * (.045) * (1 - w) + M[:, :, 2] * .060 * w + M[:, :, 1] * (.045 * (1 - w) + .070 * w), wxyz(R), s=.92); return c, k.done(c, grow=(OS, o), **kw)


def on_line(x, y, dx=0.0):
    """camera azimuth that puts the window straight behind a point (dx = metres aside at the window)"""
    return math.degrees(math.atan2(x - (4.0 + dx), 6.2 - y))


# hand places (fwd, left, up from between the shoulders) and phone directions
UP = np.array([.10, 0, 1.0])
def held(ps, fwd=.43, left=.02, up=.01, camz=.10, tw=.62):
    """phone up in front of him, screen turned half to him and half to us.  ps = his heading"""
    f = np.array([math.cos(math.radians(ps)), math.sin(math.radians(ps)), 0]); return ([fwd, left, up], -f * tw + np.array([0, -1.0, 0]) + Z * camz, Z + f * .16, "w")
DOWN = ([.36, -.13, -.20], (0, 0, -1), (1, .15, 0), "b")
HANG = ([.05, -.185, -.545], (.05, 1, 0), (.10, .0, -1), "b")
def mir(h):
    """the same place on his left side"""
    m = lambda v: (v[0], -v[1], v[2]); return (m(h[0]), m(h[1]), m(h[2]), "b") if h[3] == "b" else h
DOWNL, HANGL = mir(DOWN), mir(HANG)


def key_up(f, h): return (f, *h)


# ---------------------------------------------------------------- shot 1 and the last shot: the same picture
PSI = -30
def cam1():
    x, y = HERO; return (x + .23, y - .10, 1.575), 735, on_line(x, y, .1), 1.0


HOVER = [.275, -.215, .005]                                    # the free hand, a hand's breadth from the screen


def shot1():
    k = Take(1); F, T = k.F, lambda f: f / 30; x, y = HERO; he = k.char("he", x, y, PSI)
    for f, ln, hp, hy, tw in ((1, 5, 15, -2, -4), (12, 5.5, 17, -2, -4), (20, 3, 10, -2, 2), (27, 2, 6, 4, 4), (36, 5, 6, 10, -2)):
        he.key(T(f), lean=ln, head_p=hp, head_y=hy, twist=tw)
    he.walk(T(37), T(37) + 1.55, [(x, y), (x + 2.0, y + .05)], step=.60, lift=.07, lean=4, arm_swing=26, settle=.1)
    from v4_helpers import unwrap_feet
    unwrap_feet(he); soften(he, T, 37); he.key(T(37), head_y=8); he.key(T(52), head_y=0, head_p=4)
    hl = curve([(1, HOVER), (9, [HOVER[0] + .012, HOVER[1] + .012, HOVER[2]]), (24, REST["handR"])], F); w = u_(F, 36, 48)[:, None]; hl = hl * (1 - w) + he.T["handR"].sample(k.ts) * w; he.T["handR"].k.clear(); he.T["handR"].dense(k.ts, hl)
    he.key(0, elbowR=[-.4, -.7, -.6], elbowL=[-.2, .7, -.7])
    H = held(PSI); gl = ring_glow(F, -30, 33); k.phone(he, "L", [key_up(1, H), key_up(19, H), key_up(23, ([.42, .02, .045], *H[1:])), key_up(34, DOWNL), key_up(39, DOWNL), key_up(52, HANGL)], glow=gl, swing=.0 * F)
    k.done(he, alive=np.ones(k.n), beat=beat(F - 1) * .8); old(k, 0.0); street_glow(k, 1); lights(k, (x + .1, y), side=-1)
    aim, ppm, az, el = cam1(); tr = lambda dx: (aim[0] + dx, aim[1], aim[2])
    return k.out(k.camera([(1, aim, ppm, az, el), (36, aim, ppm, az, el), (72, tr(1.0), ppm, on_line(x + 1.0, y, .05), el)], focus=curve([(1, (x + .15, y - .1, 1.7)), (37, (x + .15, y - .1, 1.7)), (72, (x + 1.1, y - .1, 1.7))], F)), den=.62, win=.95)


def shot13():
    k = Take(13); F, T = k.F, lambda f: f / 30; x, y = HERO; he = k.char("he", x, y, PSI)
    for f, ln, hp, hy, tw in ((742, 2, -4, 24, 2), (752, 2, -4, 24, 2), (762, 3, 10, 2, 0), (778, 4, 13, -2, -3), (810, 5, 15, -2, -4)):
        he.key(T(f), lean=ln, head_p=hp, head_y=hy, twist=tw)
    he.key(T(742), handR=REST["handR"], elbowR=[-.4, -.7, -.6], elbowL=[-.2, .7, -.7]); he.key(T(782), handR=REST["handR"]); he.key(T(796), handR=[.20, -.225, -.22]); he.key(T(811), handR=HOVER)
    H = held(PSI); gl = np.clip((F - 751) / 3, 0, 1) * (.72 + .28 * (.5 + .5 * np.sin(2 * np.pi * (F - 811 + 1 + 30) / 20 + .9)))
    k.phone(he, "L", [key_up(742, HANGL), key_up(754, HANGL), key_up(774, H), key_up(810, H)], glow=gl)
    k.done(he, alive=np.ones(k.n), beat=beat(F - 810) * .8); old(k, 0.0, alive=np.ones(k.n), beat=beat(F - 806) * .8); street_glow(k, 1); lights(k, (x + .1, y), side=-1); aim, ppm, az, el = cam1()
    return k.out(k.camera([(742, aim, ppm, az, el)], focus=np.tile([x + .15, y - .1, 1.7], (k.n, 1))), den=1.35, win=.95)


# ---------------------------------------------------------------- three refusals
def shot2():
    """work: a briefcase in one hand, a colleague pushing papers at him"""
    k = Take(2); F = k.F; T = lambda f: (60 + f) / 30; x, y = 1.05, -4.35; ps = -48; he = k.char("he", x, y, ps); wx, wy = x - .80, y - .12; w = k.char("boss", wx, wy, 6)
    for f, ln, hp, hy, tw in ((0, 4, 14, 0, -6), (12, 5, 16, 0, -6), (22, 4, 12, 2, -6), (30, 3, 6, -30, -8), (38, 3, 4, -88, -20), (50, 5, 8, -92, -24)):
        he.key(T(f), lean=ln, head_p=hp, head_y=hy, twist=tw)
    H = held(ps, tw=.45); gl = ring_glow(F, 40, 93); k.phone(he, "R", [key_up(61, H), key_up(81, H), key_up(84, ([.42, .02, .04], *H[1:])), key_up(94, DOWN), key_up(98, DOWN), key_up(110, HANG)], glow=gl)
    he.key(0, elbowR=[-.2, -.7, -.7]); he.key(0, handL=[.06, .20, -.53])
    for f, ln, hp in ((0, 3, 2), (8, 1, 0), (18, 9, 8), (26, 9, 8), (32, 10, 10), (38, 12, 11), (50, 12, 11)):
        w.key(T(f), lean=ln, head_p=hp)
    pp = curve([(61, (.27, 0, -.30)), (69, (.25, 0, -.29)), (79, (.40, 0, -.14)), (86, (.38, 0, -.15)), (92, (.42, 0, -.12)), (96, (.40, 0, -.13)), (102, (.42, 0, -.12)), (110, (.42, 0, -.12))], F)
    for sd, s in (("L", 1), ("R", -1)):
        w.T["hand" + sd].k.clear(); w.T["hand" + sd].dense(k.ts, pp + [-.02, .15 * s, -.02]); w.key(0, **{"elbow" + sd: [-.4, .6 * s, -.75]})
    r = w.evaluate(k.ts); ctr = r["S"] + r["fb"] * pp[:, :1] + r["lb"] * pp[:, 1:2] + r["sp"] * pp[:, 2:3]; k.prop("papers", ctr, wxyz(rot(A.unit(r["sp"] * .9 - r["fb"] * .42), r["fb"])))
    k.done(w, tie=1, noheart=1); r = he.evaluate(k.ts); sw = 0 * F; k.prop("case", r["handL"], wxyz(rot(r["lb"] * [1, 1, 0], np.tile(Z, (k.n, 1)))))
    k.done(he, alive=np.full(k.n, .98), beat=beat(F - 1) * .75); old(k, .22); street_glow(k, 1); lights(k, (x - .2, y), side=1)
    a0 = on_line(x, y, -.35); return k.out(k.camera([(61, (x - .20, y, 1.50), 690, a0, 3.5), (110, (x - .24, y, 1.50), 705, a0, 3.5)], focus=np.tile([x, y - .1, 1.6], (k.n, 1))), den=.54)


def dancer(k, nm, x, y, yaw, f0, sd, ph, cup=True, hat="cone"):
    F = k.F; T = lambda f: (f0 + f) / 30; c = k.char(nm, x, y, yaw); s = 1 if sd == "L" else -1; os_ = "R" if sd == "L" else "L"; b = 2 * np.pi * (F - f0) / 14.06 + ph
    c.T["hip_h"].dense(k.ts, A.STAND_H - .030 + .022 * np.cos(b)); c.T["side"].dense(k.ts, 5 * np.sin(b / 2)); c.T["head_r"].dense(k.ts, 6 * np.sin(b / 2 + .5)); c.T["twist"].dense(k.ts, 7 * np.sin(b / 2)); c.key(0, lean=-1, head_p=-3)
    c.T["hand" + sd].k.clear(); c.T["hand" + sd].dense(k.ts, np.stack([.20 + 0 * b, s * (.24 + .02 * np.sin(b / 2)), .22 + .05 * np.cos(b)], -1)); c.key(0, **{"elbow" + sd: [.1, .9 * s, -.5]})
    c.T["hand" + os_].k.clear(); c.T["hand" + os_].dense(k.ts, np.stack([.22 + .04 * np.sin(b / 2), -s * (.17 + 0 * b), -.22 + .06 * np.sin(b / 2 + 1)], -1)); c.key(0, **{"elbow" + os_: [-.3, -.8 * s, -.6]})
    return c


def cup(k, r, sd):
    k.prop("cup", r["hand" + sd] + Z * .035 + A.unit(r["f"]) * .050, None)


def shot3():
    """a party: everybody bounces, the phone is one more light"""
    k = Take(3); F = k.F; T = lambda f: (110 + f) / 30; x, y = 6.95, -4.25; ps = -78; he = k.char("he", x, y, ps); b = 2 * np.pi * (F - 111) / 14.06
    w = 1 - .75 * bump(F, 111, 128, 146); he.T["hip_h"].dense(k.ts, A.STAND_H - .026 + .018 * np.cos(b) * w); he.T["side"].dense(k.ts, 3.5 * np.sin(b / 2) * w)
    for f, ln, hp, hy, tw in ((1, 4, 16, -8, -4), (20, 4, 17, -8, -4), (27, 2, 12, -4, 0), (34, -1, 0, 6, 4), (40, -3, -9, 26, 8), (50, -3, -9, 26, 8)):
        he.key(T(f), lean=ln, head_p=hp, head_y=hy, twist=tw)
    H = held(ps, .40, -.10, -.02, camz=.35, tw=.05); H = (H[0], (-.35, -1, .30), (.05, -.10, 1), "w"); gl = ring_glow(F, 90, 144)
    k.phone(he, "R", [key_up(111, H), key_up(131, H), key_up(135, ([.39, -.10, .02], *H[1:])), key_up(145, DOWN), key_up(149, DOWN), key_up(160, HANG)], glow=gl)
    he.key(0, elbowR=[-.1, -.8, -.6], elbowL=[.1, .8, -.5]); he.key(T(1), handL=[.24, .17, -.22]); he.key(T(33), handL=[.24, .17, -.22]); he.key(T(43), handL=[.24, .24, .20]); he.key(T(50), handL=[.24, .24, .20])
    cup(k, he.evaluate(k.ts), "L"); k.done(he, alive=np.full(k.n, .95), beat=beat(F - 1) * .7)
    for nm, dx, dy, yw, sd, ph, col in (("d1", .74, .12, -128, "R", .4, "cone_red"), ("d2", -.80, .18, -52, "L", 2.2, "cone_violet"), ("d3", -.98, 1.25, -80, "R", 3.6, "cone_red"), ("d4", 1.1, 1.35, -110, "L", 5.0, "cone_violet")):
        c = dancer(k, nm, x + dx, y + dy, yw, 111, sd, ph); r = c.evaluate(k.ts); cup(k, r, sd); k.done(c, noheart=1, alive=np.ones(k.n)); import char3d as C
        k.prop(col, r["H"] + r["hu"] * A.HEAD_R * .90, C.quat_frame(r["hf"], r["hu"]))
    old(k, .42); street_glow(k, .9); lights(k, (x, y), side=-1); a0 = on_line(x, y, -.22)
    return k.out(k.camera([(111, (x + .02, y, 1.54), 625, a0, -1.5), (160, (x + .02, y, 1.54), 640, a0, -1.5)], focus=np.tile([x, y - .1, 1.6], (k.n, 1))), den=.46, party=(x, y))


def shot4():
    """a gold crowd takes him by the hand"""
    k = Take(4); F = k.F; T = lambda f: (160 + f) / 30; x, y = 2.35, -4.20; D = 2.9; t0, t1 = T(-14), T(66); from v4_helpers import unwrap_feet
    def walker(nm, dx, dy, lean, sw=26, first="R", dt=0):
        c = A.Character(nm, x + dx, y + dy, 0, ground=g, dur=40); c.key(0, breathe=1.0, **REST); c.feet_at(0, x + dx, y + dy, 0, width=.10); c.walk(t0 - dt, t1 - dt, [(x + dx, y + dy), (x + dx + D, y + dy)], step=.58, lift=.07, lean=lean, arm_swing=sw, settle=.1, first=first); unwrap_feet(c); return c
    he = walker("he", 0, 0, -1); G1 = walker("g1", .92, .03, 9, 18, "L"); G2 = walker("g2", -.77, .16, 7, 20, "L", .1); G3 = walker("g3", 1.75, .75, 5, 28, "R", .2); G4 = walker("g4", -.10, 1.0, 4, 28, "L", .3)
    for f, hp, hy in ((1, 17, -36), (18, 18, -36), (25, 14, -34), (33, 6, -14), (40, 1, 2), (50, 1, 4)):
        he.key(T(f), head_p=hp, head_y=hy)
    gl = ring_glow(F, 140, 196); H = ([.31, -.20, -.02], (-.42, -1, .20), (.14, 0, 1), "w"); k.phone(he, "R", [key_up(161, H), key_up(183, H), key_up(186, ([.31, -.20, .03], *H[1:])), key_up(197, ([.26, -.20, -.24], *DOWN[1:])), key_up(200, ([.26, -.20, -.24], *DOWN[1:])), key_up(212, HANG)], glow=gl)
    ra, rb = he.evaluate(k.ts), G1.evaluate(k.ts); M = (ra["S"] + rb["S"]) / 2 + Z * -.27 + np.array([-.02, -.03, 0]); tug = .03 * np.sin(2 * np.pi * (F - 161) / 15); M[:, 0] += tug; M = M + np.array([0, 0, 0])
    he.T["handLw"].dense(k.ts, M - [.056, 0, 0]); he.key(0, wL=1.0, elbowL=[-.2, .5, -.85]); G1.T["handRw"].dense(k.ts, M + [.056, 0, 0]); G1.key(0, wR=1.0, elbowR=[-.5, -.4, -.75]); G1.key(0, head_y=0); G1.key(T(1), head_y=-150 * .0, head_p=0)
    for f, hy in ((1, -34), (20, -40), (30, -10), (50, 0)): G1.key(T(f), head_y=hy)
    he.T["lean"].k.clear(); he.T["lean"].dense(k.ts, curve([(161, -4), (178, -5), (196, 0), (210, 5)], F))
    r2 = G2.evaluate(k.ts); rh = he.evaluate(k.ts); G2.T["handLw"].dense(k.ts, rh["C"] - rh["fb"] * .150 - Z * .10); G2.key(0, wL=1.0, elbowL=[-.2, .6, -.7]); G2.T["handRw"].dense(k.ts, rh["C"] - rh["fb"] * .130 - Z * .16 + [0, -.11, 0]); G2.key(0, wR=0.0)
    k.done(he, alive=np.full(k.n, .9), beat=beat(F - 1) * .6); one = np.ones(k.n)
    for c in (G1, G2, G3, G4): k.done(c, gold=one, ghand="R", hat=one, hatz=0 * one, noheart=0)
    old(k, .60); street_glow(k, .9); dx = he.evaluate(k.ts)["P"][:, 0]; lights(k, (float(dx.mean()) + .2, y), warm=.9, side=-1, gold=True)
    a0 = on_line(float(dx[0]) + .3, y, .55); a1 = on_line(float(dx[-1]) + .3, y, .30); cm = k.camera([(161, (float(dx[0]) + .30, y, 1.52), 610, a0, 0), (210, (float(dx[0]) + .30, y, 1.52), 610, a1, 0)]); sh = np.stack([dx - dx[0], 0 * dx, 0 * dx], -1); from scipy.ndimage import gaussian_filter1d
    cm["loc"] = cm["loc"] + gaussian_filter1d(sh, 3, axis=0, mode="nearest"); cm["aim"] = cm["aim"] + gaussian_filter1d(sh, 3, axis=0, mode="nearest"); return k.out(cm, den=.40)


# ---------------------------------------------------------------- years
def shot5():
    k = Take(5); F, T = k.F, lambda f: f / 30; x, y = HERO; he = k.char("he", x, y, PSI); rng = np.random.default_rng(3)
    for f, ln, hp, hh in ((211, 4, 13, .921), (270, 6, 16, .920), (320, 10, 21, .914), (380, 13, 26, .908)):
        he.key(T(f), lean=ln, head_p=hp, hip_h=hh)
    ph = np.interp(F, [211, 250, 300, 340, 380], [0, 1.5, 4.5, 8.0, 12.0]); fl = .5 - .5 * np.cos(2 * np.pi * ph); fl = A.sstep(fl)            # phone up, phone down, up, down ...
    H = held(PSI); a = np.array(H[0]); mid = np.array([.385, .06, -.10]); hk = a + (mid - a) * fl[:, None]; he.T["handL"].k.clear(); he.T["handL"].dense(k.ts, hk); he.key(0, elbowL=[-.2, .7, -.7], handR=REST["handR"])
    r = he.evaluate(k.ts); n = k.n; Ra = rot(np.tile(H[1], (n, 1)), np.tile(H[2], (n, 1))); fw = r["f"]; Rb = rot(np.tile([0, 0, -1.0], (n, 1)), fw); R = Ra * Ro.from_rotvec((Ra.inv() * Rb).as_rotvec() * fl[:, None]); M = R.as_matrix()
    p = r["handL"] + M[:, :, 2] * (A.R_HAND * .86 + PT / 2) + M[:, :, 1] * .062; k.prop("phone", p, wxyz(R)); k.glow = np.clip(1.15 - 1.6 * fl, 0, 1) * .9; k.phl = p + M[:, :, 2] * .07; k.pn = M[:, :, 2]
    life = curve([(226, 1), (355, 0)], F, A.sstep); cold = curve([(232, 1.9), (362, -.12)], F)
    k.done(he, alive=curve([(328, 1), (362, 0)], F, A.sstep), chill=cold, beat=curve([(300, 1), (362, 0)], F, A.sstep) * beat(F) * .7, snow=curve([(338, 0), (380, .6)], F)); old(k, curve([(211, .60), (380, .92)], F))
    street_glow(k, curve([(211, .85), (370, .12)], F))
    # a few passers-by, always behind him, a different time every time
    SP = 6 / 30.0; H_ = .25 / 30; t = 206.0; i = 0
    while t < 378:
        d = 1 if i % 2 else -1; c = A.Character("c", x - d * 2.6, y, 0 if d > 0 else 180, ground=g, dur=40); yb = y + rng.uniform(.75, 1.35); c = A.Character("c", x - d * 2.6, yb, 0 if d > 0 else 180, ground=g, dur=40); c.key(0, **REST); c.feet_at(0, x - d * 2.6, yb, 0 if d > 0 else 180); c.walk(.02, 4.4, [(x - d * 2.6, yb), (x + d * 2.6, yb)], step=.72, settle=.05, arm_swing=30)
        idx = np.arange(max(0, math.ceil(t - 211)), min(n - 1, int(t + 21 - 211)) + 1); vis = np.zeros(n, bool); vis[idx] = True; ac = {}
        for q, o in ((0, 0), (-1, -H_ * 6), (1, H_ * 6)):
            rr = c.evaluate(np.sort(np.clip((F + 0 - t) * SP + o, 0, 4.4))); ac[q] = B.segs(rr) if q else (B.segs(rr), rr)
        (aa, bb, hh), rr = ac[0]; import char3d as C
        k.act.append(dict(name="crowd%d" % i, a=aa, b=bb, h=hh, prev=ac[-1], next=ac[1], dtv=2 * H_, fr=rr, alive=np.full(n, 1.0 * (i % 3 == 1)), beat=np.zeros(n), vis=vis, noheart=1,
                          qh=C.quat_frame(rr["fb"], rr["sp"], forward_axis="-Y"), qhd=C.quat_frame(rr["hf"], rr["hu"]), qc=C.quat_frame(rr["fb"], rr["sp"])))
        t += rng.uniform(9, 17); i += 1
    lights(k, (x + .1, y), warm=.12 + .88 * life, cool=1 - .65 * life, side=-1); aim, ppm, az, el = cam1()
    return k.out(k.camera([(211, aim, ppm * .93, on_line(x, y, .1), el)], focus=np.tile([x + .1, y - .1, 1.7], (n, 1))), den=curve([(211, .36), (380, .20)], F), snow=curve([(336, 0), (380, .8)], F, A.sstep), win=curve([(211, .85), (380, .55)], F), wstep=(F - 211) / 13.0, shutter=.24)


# ---------------------------------------------------------------- call 99, and then nothing
def shot6():
    k = Take(6); F, T = k.F, lambda f: f / 30; x, y = HERO; ps = -46; he = k.char("he", x, y, ps)
    for f, ln, hp, hy, tw in ((381, 11, 24, 6, 0), (388, 11, 24, 6, 0), (400, 10, 22, -4, -4), (418, 11, 25, -4, -4), (427, 12, 22, 4, 0), (440, 14, 27, 10, 2)):
        he.key(T(f), lean=ln, head_p=hp, head_y=hy, twist=tw, hip_h=.910)
    he.key(T(381), handR=REST["handR"], elbowR=[-.4, -.7, -.6], elbowL=[-.2, .7, -.7]); he.key(T(396), handR=REST["handR"]); he.key(T(408), handR=[.27, -.20, -.10]); he.key(T(413), handR=[.275, -.195, -.09]); he.key(T(436), handR=REST["handR"])      # almost
    H = held(ps, .40, -.02, -.04, tw=.5); LOW = ([.30, .10, -.32], (-.3, -.5, 1), (.8, -.1, .5), "b"); gl = np.clip((F - 384) / 3, 0, 1) * ring_glow(F, 384, 425)
    k.phone(he, "L", [key_up(381, LOW), key_up(386, LOW), key_up(399, H), key_up(414, H), key_up(426, DOWNL), key_up(430, DOWNL), key_up(441, HANGL)], glow=gl)
    k.done(he, snow=np.full(k.n, .6)); old(k, 1.0); lights(k, (x + .1, y), warm=0, cool=1.0, side=-1)
    return k.out(k.camera([(381, (x + .20, y - .08, 1.50), 760, on_line(x, y, -.15), 1), (440, (x + .20, y - .08, 1.50), 785, on_line(x, y, -.15), 1)], focus=np.tile([x + .1, y - .1, 1.7], (k.n, 1))), den=.18, snow=.85, win=.55, wstep=13.0)


OFF = 452                                                     # the window goes dark behind his back
def shot7():
    k = Take(7); F, T = k.F, lambda f: f / 30; x, y = HERO; ps = -62; he = k.char("he", x, y, ps); from v4_helpers import pivot, unwrap_feet
    for f, ln, hp, hy, tw in ((441, 12, 26, 0, 0), (470, 12, 27, 0, 0), (476, 11, 24, 0, 0), (486, 15, 34, 0, 0), (494, 14, 32, 0, 0), (505, 8, 14, 50, 16), (512, 6, 4, 78, 24)):
        he.key(T(f), lean=ln, head_p=hp, head_y=hy, twist=tw, hip_h=.910)
    pivot(he, T(508), T(522), 74, maxstep=80, direction=1); unwrap_feet(he); he.key(T(522), head_y=14, twist=2, lean=3, head_p=-2); he.key(T(535), head_y=2, twist=0, lean=6, head_p=-3)
    he.key(0, handR=REST["handR"], elbowL=[-.2, .7, -.7])
    H = held(ps, .36, .04, -.14, tw=.20, camz=.55); S = ([.37, .04, -.10], *H[1:]); L = ([.33, .06, -.24], *H[1:]); k.phone(he, "L", [key_up(441, HANGL), key_up(458, H), key_up(468, H), key_up(473, S), key_up(484, L), key_up(500, L), key_up(516, HANGL)])
    k.done(he, snow=np.full(k.n, .75)); old(k, 1.0, lap=u_(F, 441, 452)); lights(k, (x, y), warm=0, cool=.85, rim=.9, back=.5, side=-1)
    fc = curve([(441, (x, y - .1, 1.7)), (512, (x, y - .1, 1.7)), (530, (x + .4, y + 2.6, 1.7))], F)
    return k.out(k.camera([(441, (x + .10, y - .02, 1.56), 720, on_line(x, y, .28), 1), (498, (x + .10, y - .02, 1.58), 755, on_line(x, y, .28), 1), (526, (x + .30, y, 1.52), 700, on_line(x, y, -1.15), 1), (535, (x + .30, y, 1.52), 705, on_line(x, y, -1.15), 1)], focus=fc),
                 den=.17 * np.clip((OFF + 3 - F) / 5, 0, 1), snow=.92, win=.30, wstep=13.0)


# ---------------------------------------------------------------- the door
def shot8():
    k = Take(8); F, T = k.F, lambda f: f / 30; xd = 2.36; he = k.char("he", 4.9, 1.6, 140); from v4_helpers import unwrap_feet
    p0, p1 = (4.30, 3.20), (2.60, 5.17); he = A.Character("he", *p0, 130.6, ground=g, dur=40); he.key(0, breathe=1.0, **REST); he.feet_at(0, *p0, 130.6)
    gait(he, T(528), T(561), [p0, p1], 6, stance=.46, lift=.05, heel=.20, yaw1=96, lean=15, swing=19, bob=.03, ease=(.05, .22)); gait(he, T(571), T(606), [p1, (2.44, 5.7), (2.46, 6.65)], 4, stance=.62, lift=.07, lean=7, swing=14)
    he.key(T(536), head_p=-4, head_y=0); he.key(T(556), head_p=2); he.key(T(566), head_p=10); he.key(T(576), head_p=2); he.key(T(590), head_p=4, head_y=-14)
    da = 78 * A.ease((F - 566) / 17.0); hx, lx, _ = DOOR; an = np.radians(da); lat = np.stack([hx + (lx - hx - .10) * np.cos(an), YF + .20 + (lx - hx - .10) * np.sin(an), np.full(k.n, 1.20)], -1); nrm = np.stack([np.sin(an), -np.cos(an), 0 * an], -1)
    knob = lat + nrm * (.055 + A.R_HAND * .9); he.T["handRw"].dense(k.ts, knob); he.T["wR"].dense(k.ts, u_(F, 547, 562) * (1 - u_(F, 566, 578))); he.key(0, elbowR=[-.1, -.6, -.8])
    hk = he.T["handR"].sample(k.ts); fw = he.evaluate(k.ts); k.phone(he, "L", [key_up(536, HANGL), key_up(590, HANGL)], swing=np.full(k.n, .9))
    k.done(he, snow=curve([(536, .7), (590, .5)], F)); old(k, 1.0, lap=1.0); lights(k, (2.9, 4.2), warm=0, cool=1.0, rim=.9, back=.5, side=1)
    return k.out(k.camera([(536, (3.32, 5.0, 1.52), 440, 8, 1), (590, (3.26, 5.0, 1.50), 462, 8, 1)], focus=np.tile([2.8, 4.8, 1.6], (k.n, 1)), fstop=2.8), den=0, snow=.92, win=.45, wstep=13.0, door=da)


# ---------------------------------------------------------------- not too late
SIDE = 1
def shot9():
    k = Take(9); F, T = k.F, lambda f: f / 30; sx, sy = SEAT2; from v4_helpers import pivot, unwrap_feet
    p0 = (2.36, 6.45); st = (sx, sy - .42); he = A.Character("he", *p0, 0, ground=g, dur=40); he.key(0, breathe=1.0, **REST); he.feet_at(0, *p0, 0)
    gait(he, T(588), T(615), [p0, st], 3, stance=.62, lift=.06, lean=5, swing=14); pivot(he, T(628), T(640), -92, maxstep=70, direction=-1); unwrap_feet(he)
    for f, hp, hy, ln in ((591, 6, 6, 0), (606, 10, 4, 0), (614, 20, -6, 0), (628, 22, -8, 8)): he.key(T(f), head_p=hp, head_y=hy, **(dict(lean=ln) if ln else {}))
    PEL = SEAT_Z - g + .085; h0 = he.T["hip_h"].at(T(628))[0]; sit = u_(F, 637, 653)
    for q in ("hip_h", "root"): he.T[q].clear(T(634), 99)
    he.T["hip_h"].dense(k.ts[F >= 634], (h0 + (PEL - h0) * sit)[F >= 634]); he.T["root"].dense(k.ts[F >= 634], (np.array(st) + np.outer(sit, [0, .42]))[F >= 634])
    for f, ln, hp, hy, tw in ((636, 7, 14, 24, 6), (645, 26, 14, 36, 8), (653, 9, 14, 40, 10), (660, 10, 17, 44, 12), (676, 7, 12, 42, 10), (690, 5, 9, 40, 8), (705, 5, 9, 40, 8)): he.key(T(f), lean=ln, head_p=hp, head_y=hy, twist=tw)
    he.key(T(690), head_r=-4); he.key(T(664), head_r=0)
    lift = curve([(604, 0), (612, .10), (624, .82), (660, .80), (684, 1.0)], F); tn = curve([(606, 0), (626, 52), (652, 50), (705, 42)], F) * -1
    warm2 = curve([(LAMP, -.05), (676, .75), (697, 2.7)], F, A.sstep); hb2 = curve([(668, 0), (675, 1.5), (682, 1.0)], F, A.sstep); warm = curve([(TOUCH, -.05), (672, .5), (692, 2.7)], F, A.sstep); hb = curve([(664, 0), (671, 1.6), (678, 1.0)], F, A.sstep); BT = beat(F - LAMP); sp = curve([(LAMP - 3, 0), (LAMP, 1), (682, .8), (692, 0)], F)
    c, o = old(k, 1.0, chest=True, lift=lift, head_y=tn, head_r=curve([(660, 0), (690, 7)], F), whand="S", warm=warm2, spark=sp, alive=np.clip(hb2, 0, 1), beat=hb2 * np.roll(BT, 4) * .8)
    # his near arm goes up behind the old one and round the far shoulder; the other hand lies on the sofa beside him
    for f, sd_ in ((644, 0), (656, 9), (705, 10)): he.key(T(f), side=sd_ * SIDE)
    fr = o["fr"]; far = fr["shoL"] + fr["sp"] * .085 - fr["fb"] * .015 + fr["lb"] * .035; back = fr["S"] - fr["fb"] * .20 + fr["sp"] * .08 + np.array([-.16, 0, 0])
    he.key(T(591), elbowL=[-.4, .5, -.7]); he.key(T(638), elbowL=[-.4, .5, -.7]); he.key(T(652), elbowL=[-.8, .5, -.3]); he.key(T(645), handL=[.20, .16, -.36])
    he.key(T(628), handR=REST["handR"]); he.T["handR"].clear(T(629), 99); he.key(T(652), handR=[.27, -.16, -.33], elbowR=[-.3, -.9, -.5]); r = he.evaluate(k.ts)
    a1, a2, a3 = (u_(F, *q)[:, None] for q in ((638, 648), (647, 654), (651, TOUCH))); p = r["handL"].copy(); side_ = r["shoL"] + np.array([.10, .22, -.06]); p = p * (1 - a1) + side_ * a1; p = p * (1 - a2) + back * a2; p = p * (1 - a3) + far * a3
    he.T["handLw"].dense(k.ts, p); he.T["wL"].k.clear(); he.T["wL"].dense(k.ts, (F >= 638) * 1.0)
    kn = np.tile([sx - .25, sy - .20, SEAT_Z + A.R_HAND * .9], (k.n, 1)); he.T["handRw"].dense(k.ts, kn); he.T["wR"].k.clear(); he.T["wR"].dense(k.ts, u_(F, 640, 655))
    ah = k.done(he, whand="L", warm=warm, spark=sp, alive=np.clip(hb, 0, 1), beat=hb * BT * .8, snow=curve([(591, .5), (670, .4), (700, .0)], F))
    d0 = A.unit(-ah["fr"]["sp"] * .93 + ah["fr"]["lb"] * .36)                       # the raised arm rolls with the shoulder, so the skin does not wring at the armpit
    for b_ in (3, 4, 5):
        d1 = A.unit(ah["b"][:, b_] - ah["a"][:, b_]) if b_ < 5 else d1; v = np.cross(d0, d1); c_ = np.sum(d0 * d1, -1, keepdims=True); L_ = ah["fr"]["lb"]; ah["h"][:, b_] = L_ * c_ + np.cross(v, L_) + v * np.sum(v * L_, -1, keepdims=True) / np.maximum(1 + c_, .05)
    on = curve([(LAMP, 0), (LAMP + 5, 1.0)], F, A.sstep); mx = 3.95
    k.lights = [dict(loc=(2.45, 5.9, 2.15), aim=(4.0, 6.9, 1.0), col=COOL_KEY, e=24, size=.7, k=1 - .75 * on, set=1), dict(loc=(4.3, 3.4, 3.1), aim=(4.0, 6.9, 1.1), col=COOL_KEY, e=60, size=.8, k=1 - .8 * on),
                dict(loc=(3.2, 3.6, 2.6), aim=(3.95, 6.9, 1.2), col=WARM_KEY, e=95, size=.9, k=on), dict(loc=(4.9, 7.8, 2.4), aim=(4.0, 6.9, 1.2), col=RIM, e=26, size=.5, k=1 - .6 * on), dict(loc=(4.62, 7.35, 2.0), aim=(3.95, 6.9, 1.2), col=(1.0, .62, .32), e=38, size=.35, k=on)]
    return k.out(k.camera([(591, (mx - .02, 6.6, 1.27), 545, -2, 1), (632, (mx - .02, 6.6, 1.27), 560, -2, 1), (690, (mx - .02, 6.6, 1.20), 690, -1, 1), (705, (mx - .02, 6.6, 1.20), 695, -1, 1)], focus=np.tile([mx, 6.75, 1.2], (k.n, 1)), fstop=3.2),
                 den=on * 1.15, snow=.92, win=.55, wstep=13.0, door=np.full(k.n, 78.0), lampw=on)


# ---------------------------------------------------------------- the window was there all along
FLASH = {10: (1, 25), 11: (3, 148), 12: (6, 383)}             # unit -> (source unit, first source frame)
def flash(u):
    src, f0 = FLASH[u]; sh = dict(unit(src)); sh["off"] = f0 - RANGE[src][0]; sh["lights"] = [dict(L, e=L["e"] * .5) for L in sh["lights"]]; n = sh["n"]
    c = dict(sh["cam"]); c["focus"] = np.linalg.norm(c["loc"] - np.r_[OLD, 1.2], axis=1); c["fstop"] = np.full(n, 3.2); sh["cam"] = c; sh["flash"] = 1; sh["src"] = src; sh["den"] = np.maximum(sh["den"], .75) + .45; return sh


UNITS = {1: shot1, 2: shot2, 3: shot3, 4: shot4, 5: shot5, 6: shot6, 7: shot7, 8: shot8, 9: shot9, 10: lambda: flash(10), 11: lambda: flash(11), 12: lambda: flash(12), 13: shot13}


@functools.lru_cache(None)
def unit(u):
    return UNITS[u]()


def where(f):
    u = next(k for k, (a, b) in RANGE.items() if a <= f <= b); s = unit(u); return u, s, f - RANGE[u][0] + s.get("off", 0)


def covered(sh, i):
    """share of the figure in the window hidden behind people nearer to us"""
    fr = next(a for a in sh["actors"] if a["name"] == "old"); P0 = np.concatenate([fr["a"][i], fr["b"][i], (fr["a"][i] + fr["b"][i]) / 2]); w = np.tile(B.R0, 3) ** 2; hid = np.zeros(len(P0), bool); c = sh["cam"]["loc"][i]; d = P0 - c; L = np.linalg.norm(d, axis=1, keepdims=True); d = d / L
    vis = P0[:, 2] > WIN[2]; 
    for ac in sh["actors"]:
        if ac is fr or ("vis" in ac and not ac["vis"][i]): continue
        for u in np.linspace(0, 1, 6):
            q = ac["a"][i] + (ac["b"][i] - ac["a"][i]) * u - c; t = d @ q.T; dist = np.sqrt(np.maximum((q ** 2).sum(1)[None] - t ** 2, 0)); hid |= ((dist < B.R0[None]) & (t < L) & (t > 0)).any(1)
    w = w * vis; return float((w * hid).sum() / w.sum())
