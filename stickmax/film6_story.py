"""Film 6: Who has the best life?  Choreography, cameras and light of every shot.
unit(k) -> dict for film6_stage.Stage6.begin()/frame().  Frame numbers are the film's (1-810).

The place: a street of brick houses.  "Our side" is one room at a time behind a window at y = W0, floor FS up;
"across" is the facade at y = YF with windows (column, row).  Between two big windows sits the little one."""
import math, functools
import numpy as np
import anim as A, body_v12 as B, v12_fake_friends as V0, v4_helpers as H
from v12_fake_friends import curve, u_, bump, beat, project, yaw_to, REST, soften

Z = np.array([0, 0, 1.0])
YF, YG = 5.5, 5.66                              # facade plane, glass of the windows across
W0 = -4.5                                       # glass of the room on our side
floor = lambda r: 1.65 + 3.1 * r
ROW = 2; FS = floor(ROW)                        # floor of the room on our side = floor of the row across
COLS = [-17.6, -14.7, -11.8, -8.9, -6.0, -3.1, -0.2, 2.7, 5.6]
WW, WH, SILL = 1.5, 2.25, 0.30                  # big windows across
TX, LX = -6.0, -4.55                            # the window everybody seems to want, and the little one beside it
LW, LH, LS_ = 0.90, 1.45, 0.52                  # little window: width, height, sill above the floor
LAMP_ = np.array([LX + .25, YG + .24, FS + LS_ + .02])          # foot of the lamp in the little window
LITTLE = np.array([LX, YG, FS + 1.25])
XS = -0.42                                      # where people stand at the glass on our side
HAND = A.R_HAND + 0.012
CHILD = 0.62
RANGE = {1: (1, 75), 2: (76, 135), 3: (136, 195), 4: (196, 255), 5: (256, 435), 6: (436, 510), 7: (511, 548), 8: (549, 600), 9: (601, 633),
         10: (634, 705), 11: (706, 717), 12: (718, 729), 13: (730, 741), 14: (742, 810)}
WARM_KEY, COOL_KEY, RIM = (1.0, 0.70, 0.42), (0.34, 0.52, 1.0), (0.30, 0.50, 1.0)


class _On(list):
    def __bool__(self):                         # a scarf without hanging ends is still a scarf
        return True


class Take(V0.Take):
    def __init__(self, u):
        self.u, self.sub = u, 1; f0, f1 = RANGE[u]; self.n = f1 - f0 + 1; self.F = f0 + np.arange(self.n, dtype=float)
        self.ts = self.F / 30.0; self.act = []; self.coins = []; self.jar = None; self.lights = []; self.rigid = []; self.fog = []

    def char(self, name, x, y, yaw, z=FS, width=.10):
        c = A.Character(name, x, y, yaw, ground=z, dur=40); c.key(0, breathe=1.0, **REST); c.feet_at(0, x, y, yaw, width=width); return c

    def done(self, c, size=1.0, at=None, **k):
        """evaluate and register; size scales the finished figure about the spot 'at' (x, y, z)"""
        r = c.evaluate(self.ts); a, b, h = B.segs(r); n = self.n
        ac = dict(name=c.name, a=a, b=b, h=h, fr=r, alive=np.zeros(n), beat=np.zeros(n)); ac.update(k)
        for q in ("alive", "beat"):
            ac[q] = np.broadcast_to(np.asarray(ac[q], float), n)
        if "scarf" in ac:
            ac["scarf"] = _On(V0.tails(self, a, b, r, *ac["scarf"]) if ac["scarf"] else [])
        if size != 1.0:
            o = np.asarray(at, float); sc = lambda q: o + (q - o) * size; ac["a"], ac["b"], ac["s"] = sc(a), sc(b), size
            for q in ("P", "C", "S", "H", "shoL", "shoR", "handL", "handR", "ankleL", "ankleR"):
                r[q] = sc(r[q])
            if "scarf" in ac:
                ac["scarf"] = _On([sc(T) for T in ac["scarf"]])
        import stage_v12 as G
        G.quats(ac); self.act.append(ac); return ac

    def out(self, cam, room, cells, dim=1.0, **k):
        n = self.n; bc = lambda v: np.broadcast_to(np.asarray(v, float), n)
        d = dict(u=self.u, n=n, sub=1, F=self.F, actors=self.act, coins=[], cam=cam, snow=bc(.92), win=bc(1), wstep=bc(1), ad=bc(1), lights=self.lights,
                 rigid=self.rigid, fog=self.fog, room=room, cells=cells, dim=bc(dim)); d.update(k); return d


# ------------------------------------------------------------------ acting helpers
def look(c, t, target, amt=1.0, lim=68, roll=0.0, dp=0.0):
    """head turns to a point in the world (time in seconds)"""
    y, p = A.look_angles(c, t, target); y -= c.T["twist"].at(t)[0]; c.key(t, head_y=float(np.clip(y, -lim, lim)) * amt, head_p=float(np.clip(p, -25, 40)) * amt - c.T["lean"].at(t)[0] * .6 + dp, head_r=roll)


def press(k, c, sd, f0, f1, p, f2=None, f3=None):
    """a hand comes up and lies flat on the glass at p from f1 on (off again between f2 and f3)"""
    w = u_(k.F, f0, f1); w = w if f2 is None else w * (1 - u_(k.F, f2, f3)); sg = 1 if sd == "L" else -1
    c.T["hand" + sd + "w"].k.clear(); c.key(0, **{"hand" + sd + "w": p}); c.T["w" + sd].k.clear(); c.T["w" + sd].dense(k.ts, w); c.key(0, **{"elbow" + sd: [-0.25, 0.75 * sg, -0.75]})
    k.fog.append(dict(p=np.array([p[0], (W0 if p[1] < 0 else YG) + (-.006 if p[1] < 0 else .006), p[2] + .01]), s=curve([(f1 - 1, 0), (f1 + 14, 1)], k.F)))


def glass_pt(x, z, side=0):
    """point for the middle of a hand lying on the glass; side 0 = our window from inside, 1 = a window across from inside"""
    return np.array([x, W0 - HAND, z]) if side == 0 else np.array([x, YG + HAND, z])


def steps_round(k, c, ctr, r, ph, f0, f1, turn, n):
    """dance: walk round a centre in n little steps while always facing it (ph = own angle, turn in degrees)"""
    ctr = np.asarray(ctr, float); pos = lambda q: ctr + r * np.array([math.cos(math.radians(q)), math.sin(math.radians(q))]); T = lambda f: f / 30.0
    d = (f1 - f0) / n; sd = "L" if turn < 0 else "R"; c.T["footL"].k.clear(); c.T["footR"].k.clear(); c.T["fyawL"].k.clear(); c.T["fyawR"].k.clear(); a = ph; yw = a + 180; p = pos(a); c.feet_at(T(f0) - .5, *p, yw)
    c.T["fpitchL"].key(0, 0); c.T["fpitchR"].key(0, 0); tt = np.linspace(f0, f1, int(f1 - f0) * 2 + 1); q = ph + turn * (tt - f0) / (f1 - f0)
    for i in range(n + 1):
        a = ph + turn * min((i + 1) / n, 1.0); y = math.radians(a + 180); lv = np.array([-math.sin(y), math.cos(y)]); t0 = T(f0 + i * d * (n / (n + 1.0))); H.foot_step(c, sd, t0, t0 + T(d * .92), pos(a) + lv * (.1 if sd == "L" else -.1), a + 180, lift=.05); sd = "R" if sd == "L" else "L"
    c.T["root"].k.clear(); c.T["yaw"].k.clear(); s = np.interp(tt, [f0, f0 + 5, f1 - 5, f1], [0, .06, .94, 1]) if False else A.sstep((tt - f0) / (f1 - f0)) * .25 + .75 * (tt - f0) / (f1 - f0)
    c.T["root"].dense(T(tt), np.stack([pos(ph + turn * x) for x in s])); c.T["yaw"].dense(T(tt), ph + 180 + turn * s)
    bob = -.012 - .012 * np.cos(2 * math.pi * (tt - f0) / d); c.T["hip_h"].dense(T(tt), A.STAND_H + bob); c.T["side"].dense(T(tt), 5 * np.sin(math.pi * (tt - f0) / d))


def run(c, f0, f1, pts, n, stance=.8, lift=.16, lean=12, swing=40, end_yaw=None, bent=1.0, first="R", still0=True, still1=True, hx=.03):
    """brisk steps: n plants along the way, each foot flat and still while it carries the body, both in the air in between when stance < 1"""
    pts = np.asarray(pts, float); seg = np.linalg.norm(np.diff(pts, axis=0), axis=1); cum = np.r_[0, np.cumsum(seg)]; D = cum[-1]; T = lambda f: np.asarray(f) / 30.0; g = c.T["ground"].at(T(f0))[0]
    P = lambda s: np.stack([np.interp(s, cum, pts[:, 0]), np.interp(s, cum, pts[:, 1])], -1); hd = lambda s: np.degrees(np.unwrap(np.arctan2(*(P(s + .30) - P(s - .30) + 1e-9).T[::-1])))
    ff = np.arange(f0, f1 + .01, .5); u = (ff - f0) / (f1 - f0); a = .22 if still0 else 1e-6; b = .28 if still1 else 1e-6; v = np.minimum(1, np.minimum((u + 1e-9) / a if still0 else 9, (1 - u) / b if still1 else 9)); v = np.clip(v, 0, 1) * np.ones(len(u)); q = np.r_[0, np.cumsum((v[1:] + v[:-1]) / 2)]; q = q / q[-1] * D
    ss = np.linspace(-.3 if False else 0, D, 80); H0 = c.T["yaw"].at(T(f0))[0]; hh = hd(ss); hh += np.round((H0 - hh[0]) / 360) * 360; yaw = np.interp(q, ss, hh); w = A.sstep((ff - f0) / 7); yaw = H0 * (1 - w) + yaw * w
    if end_yaw is not None:
        ey = end_yaw + np.round((yaw[-1] - end_yaw) / 360) * 360; w = A.sstep((ff - f1 + 9) / 9); yaw = yaw * (1 - w) + ey * w
    sd = first; when = lambda s: np.interp(s, q, ff); st = (f1 - f0) / n * stance; last = {k: (c.T["foot" + k].at(T(f0)).copy(), c.T["fyaw" + k].at(T(f0))[0], f0 + (0 if k == first else .7 * (f1 - f0) / n)) for k in "LR"}; pl = [((i + .5) * D / n) for i in range(n)]
    for k in "LR":
        for nm in ("foot", "fyaw", "fpitch"): c.T[nm + k].clear(T(f0) + 1e-4, 1e9)
    plan = [(s, when(s) - st / 2, when(s) + st / 2) for s in pl] + [(D, f1 - 2.0, 1e9), (D, f1 + 2.5, 1e9)]
    for i, (s, ta, tb) in enumerate(plan):
        p0, y0, t0 = last[sd]; ta = max(ta, t0 + 4.0); y1 = float(np.interp(min(when(s), f1), ff, yaw)); lf = np.array([-math.sin(math.radians(y1)), math.cos(math.radians(y1))]); p1 = np.r_[P(np.array(s)) + lf * (.075 if i < n else .10) * (1 if sd == "L" else -1), g + A.ANK]
        x = np.linspace(0, 1, 13); tt = t0 + (ta - t0) * x; e = A.sstep(np.clip((x - .05) / .88, 0, 1)); pos = p0 + (p1 - p0) * e[:, None]; far = min(1, np.linalg.norm((p1 - p0)[:2]) / .6); pos[:, 2] += lift * (.35 + .65 * far) * np.sin(math.pi * x ** .8) ** 1.2
        c.T["foot" + sd].key(T(t0 - .02), p0); c.T["foot" + sd].dense(T(tt), pos); c.T["fyaw" + sd].dense(T(tt), y0 + (y1 - y0) * A.sstep(x)); c.T["fpitch" + sd].dense(T(tt), (-26 * np.exp(-((x - .25) / .2) ** 2) + 10 * np.exp(-((x - .85) / .1) ** 2)) * far); c.T["fpitch" + sd].key(T(ta + 1), 0)
        c.T["foot" + sd].key(T(ta + .5), p1); last[sd] = (p1, y1, tb if tb < 1e8 else ta + 1); sd = "R" if sd == "L" else "L"
    L0, W0_ = c.T["lean"].at(T(f0))[0], c.T["twist"].at(T(f0))[0]; w0 = A.sstep((ff - f0) / 8); hs0 = {k: c.T["hand" + k].at(T(f0)).copy() for k in "LR"}
    for nm in ("root", "yaw", "twist", "lean"): c.T[nm].clear(T(f0) + 1e-4, T(f1) + .3)
    c.T["root"].dense(T(ff), P(q)); c.T["yaw"].dense(T(ff), yaw); sp = np.clip(v, 0, 1); ph = np.interp(q, pl, np.arange(n)) if n > 1 else q * 0; sg = 1 if first == "R" else -1; sw = np.cos(math.pi * ph) * sp * sg
    c.T["lean"].dense(T(ff), L0 * (1 - w0) + (3 + (lean - 3) * sp) * w0); c.T["twist"].dense(T(ff), W0_ * (1 - w0) - 9 * sw * swing / 50 * w0); h0 = c.T["hip_h"].at(T(f0))[0]; c.T["hip_h"].clear(T(f0) + 1e-4, T(f1)); c.T["hip_h"].dense(T(ff), h0 - .035 * sp + .022 * sp * -np.cos(2 * math.pi * ph))
    for k, s2 in (("L", 1), ("R", -1)):
        an = np.radians(swing) * sw * s2; b = bent * sp; rr = .56 - .20 * b; c.T["hand" + k].clear(T(f0) + 1e-4, T(f1)); c.T["hand" + k].dense(T(ff), np.stack([hx + .10 * b + rr * np.sin(an), np.full(len(ff), s2 * (.165 - .02 * b)), -rr * np.cos(an) + .06 * b], -1) * w0[:, None] + hs0[k] * (1 - w0[:, None]))
    for nm in ("root", "yaw"): c.T[nm].key(T(f1) + .3, c.T[nm].at(T(f1)))


def join_hands(k, a, b, lift=0.02):
    """two dancers hold both hands; the grip sits half way between them"""
    ra, rb = a.evaluate(k.ts), b.evaluate(k.ts); m = (ra["S"] + rb["S"]) / 2; ax = A.unit((rb["S"] - ra["S"]) * [1, 1, 0]); lf = np.cross(Z, ax)
    for c, sg in ((a, 1), (b, -1)):
        for sd, s2 in (("L", 1), ("R", -1)):
            p = m + lf * sg * s2 * .27 + Z * lift - ax * sg * (A.R_HAND - .012); c.T["hand" + sd + "w"].k.clear(); c.T["hand" + sd + "w"].dense(k.ts, p)


# ------------------------------------------------------------------ light for the people on our side
def lights(k, c, warm=0.0, cool=1.0, rim=1.0, gold=1.0, room=0.0):
    x, y, z = c; full = lambda v: np.broadcast_to(np.asarray(v, float), k.n)
    k.lights += [dict(loc=(x + 2.6, y - 2.6, z + 2.6), aim=(x, y, z + 1.2), col=(1.0, .78, .50), e=60, size=2.4, k=full(gold), gold=1),
                 dict(loc=(x + 2.3, y - 1.9, z + 2.6), aim=(x, y, z + 1.3), col=WARM_KEY, e=46, size=1.0, k=full(warm)),
                 dict(loc=(x + 2.0, y - 2.2, z + 2.5), aim=(x, y, z + 1.3), col=COOL_KEY, e=26, size=1.2, k=full(cool)),
                 dict(loc=(x - 1.1, y - 2.0, z + 2.2), aim=(x, y, z + 1.4), col=RIM, e=26, size=.6, k=full(rim)),
                 dict(loc=(x + .5, y + 2.2, z + 2.5), aim=(x, y, z + 1.4), col=(.45, .62, 1.0), e=60, size=1.2, k=full(rim))]


def far_light(k, x=TX, warm=1.0):
    """a soft light from the street on the people across, so their colour reads"""
    k.lights += [dict(loc=(x + 1.6, YF - 4.2, FS + 2.6), aim=(x, YG + .5, FS + 1.2), col=(1.0, .82, .62), e=150 * warm, size=1.6, k=np.ones(k.n))]


CAM = dict(aim=(0.23, W0 - .46, FS + 1.42), ppm=520, az=33, el=2.0)


def cam_room(k, dx=0.0, push=0.0, dz=0.0, fstop=4.0, ppm=None, az=None):
    """the same place for every room on our side: over the shoulder, through the glass, to the windows across"""
    a = np.array(CAM["aim"]) + [dx, 0, dz]; p = ppm or CAM["ppm"]; z = az or CAM["az"]; f0, f1 = RANGE[k.u]
    c = k.camera([(f0, tuple(a), p, z, CAM["el"]), (f1, tuple(a + np.array([-.02, .05, 0]) * push), p * (1 + .03 * push), z, CAM["el"])], lens=60, fstop=fstop); c["focus"] = c["focus"] * 1.25; return c


# ------------------------------------------------------------------ people in the windows across
def in_little(k, him=True, child_look=None):
    """the little window: lamp, small friend, and (until they leave) the one who lives there"""
    n = k.n; o = np.array([LX - .02, YG + .30, FS]); T = lambda f: f / 30
    c = k.char("friend", o[0], o[1], -90); c.key(0, lean=4, head_p=2, head_y=-24 if child_look is None else child_look, handL=[.24, .10, -.05], elbowL=[-.2, .8, -.6])
    k.done(c, size=CHILD, at=o, alive=1.0, beat=beat(k.F) * .7, scarf=())
    if him:
        h = k.char("home", LX - .27, YG + .62, -70); h.key(0, lean=6, head_p=6, head_y=18); k.done(h, alive=0.0, scarf=())


def gold_across(k, seed=0):
    x = TX - .12; w = k.char("gold_far", x, YG + .62, -72); T = lambda f: f / 30
    w.key(0, lean=-2, head_p=-4, head_y=10, handR=[.20, -.06, -.12], elbowR=[0, -.8, -.6]); f0, f1 = RANGE[k.u]
    for i, f in enumerate(np.arange(f0, f1 + 20, 18)):
        w.key(T(f), handR=[.20, -.06, -.12 if i % 2 else .10], lean=-2 - 4 * (i % 2 == 0), head_y=10 + 14 * (i % 2)); w.key(T(f), handL=[.05, .2, -.53])
    k.done(w, gold=np.ones(k.n), ghand="R", hat=np.ones(k.n), hatz=np.zeros(k.n)); return w


def dancers(k, ctr, f0, f1, turn, n, names, r=.34, ph=0.0, stop=None, **kw):
    z = FS; a = k.char(names[0], ctr[0] + r, ctr[1], 180, z); b = k.char(names[1], ctr[0] - r, ctr[1], 0, z)
    steps_round(k, a, ctr, r, ph, f0, f1, turn, n); steps_round(k, b, ctr, r, ph + 180, f0, f1, turn, n); join_hands(k, a, b)
    w = np.ones(k.n) if stop is None else 1 - u_(k.F, *stop)
    for c in (a, b):
        for sd in "LR":
            c.T["w" + sd].k.clear(); c.T["w" + sd].dense(k.ts, w)
    return a, b


def famous_across(k):
    """somebody in a hat with a crowd round them, arms in the air"""
    n = k.n; w = k.char("star_far", TX, YG + .95, -80); w.key(0, lean=-3, head_p=-6, handL=[.10, .36, .30], handR=[.10, -.36, .30], elbowL=[-.2, .9, -.2], elbowR=[-.2, -.9, -.2]); T = lambda f: f / 30
    f0, f1 = RANGE[k.u]
    for i, f in enumerate(np.arange(f0, f1 + 20, 9)):
        w.key(T(f), side=5 if i % 2 else -5, hip_h=A.STAND_H - (.0 if i % 2 else .02))
    k.done(w, alive=1.0, beat=beat(k.F), hat=np.ones(n), hatz=np.zeros(n))
    for j, (dx, dy, yw) in enumerate(((-.62, .62, -20), (.62, .66, 200), (-.42, 1.45, -60), (.44, 1.5, 240))):
        c = k.char(f"crowd{j}", TX + dx, YG + dy, yw); 
        for i, f in enumerate(np.arange(f0 - 3 * j, f1 + 20, 7)):
            up = i % 2; c.key(T(f), hip_h=A.STAND_H - .035 * up, handL=[.16, .22, .30 + .14 * up], handR=[.16, -.22, .44 - .14 * up], elbowL=[.1, .9, -.2], elbowR=[.1, -.9, -.2], head_p=-6)
        k.done(c, alive=.75, beat=np.zeros(n))


def watcher(k, name, x, zf, t_in=None, sd=None, warm=0.0, tw=0.0, gold=False, size=1.0, scarf=False, hat=False):
    """someone at a window across, hand on the glass, looking at the little window"""
    side = 1 if LX > x else -1; yaw = -90 + side * 16; c = k.char(name, x - side * .10, YG + .45, yaw, zf); c.key(0, lean=9, twist=side * 8); sd = sd or ("L" if side > 0 else "R")
    look(c, 0, LITTLE, lim=62, roll=-side * 4); p = glass_pt(x + side * .22, zf + 1.52, 1); c.key(0, **{"hand" + sd + "w": p, "w" + sd: 1.0, "elbow" + sd: [-.25, .75 if sd == "L" else -.75, -.75]})
    kw = dict(alive=warm)
    if gold: kw.update(gold=np.ones(k.n), ghand="R")
    if hat: kw.update(hat=np.ones(k.n), hatz=np.zeros(k.n))
    if scarf: kw.update(scarf=())
    return k.done(c, **kw)


BIG = [(c, r) for r in (3, 2, 1) for c in (-8.9, -6.0, -3.1)]            # the nine big windows of the time-lapse
STYLE = {(-8.9, 3): "amber", (-6.0, 3): "rose", (-3.1, 3): "gold", (-8.9, 2): "dance", (-6.0, 2): "gold", (-3.1, 2): "amber", (-8.9, 1): "blue", (-6.0, 1): "amber", (-3.1, 1): "rose"}


# ------------------------------------------------------------------ 1 and 14: the first room
def shot1():
    k = Take(1); F = k.F; T = lambda f: f / 30; he = k.char("he", XS, W0 - .47, 96)
    for f, lean, tw in ((1, 7, -4), (12, 12, -8), (22, 13, -8), (44, 11, -6), (56, 14, -10), (75, 14, -10)):
        he.key(T(f), lean=lean, twist=tw)
    tgt = np.array([TX, YG, FS + 1.6])
    for f, dp, rl in ((1, -4, 0), (14, 0, 3), (34, 2, 6), (56, 10, 8), (75, 10, 8)):
        look(he, T(f), tgt, dp=dp, roll=rl)
    press(k, he, "R", -8, 12, glass_pt(XS + .30, FS + 1.56)); he.key(0, handL=[.04, .165, -.55])
    k.done(he, scarf=[(12, 8), .25]); sit_friend(k, look_up=True)
    gold_across(k); far_light(k); lights(k, (XS, W0 - .5, FS), warm=0, cool=1.0, rim=1.0)
    return k.out(cam_room(k, push=1), "plain", {(TX, ROW): "gold"}, lamp=1.0)


FR = np.array([1.02, W0 - .62, FS])             # the small friend's place by the lamp


def sit_friend(k, look_up=True):
    """the small friend sits on a low stool under the lamp and looks up"""
    h = .30 / CHILD + .06; c = k.char("friend", FR[0], FR[1], 200); yw = math.radians(200); f = np.array([math.cos(yw), math.sin(yw)]); l = np.array([-f[1], f[0]])
    c.key(0, hip_h=h, lean=6, head_p=-14, head_y=-52, handL=[.30, .10, -.40], handR=[.30, -.10, -.40])
    for sd, s in (("L", 1), ("R", -1)):
        c.key(0, **{"foot" + sd: np.r_[FR[:2] + f * .40 + l * .10 * s, FS + A.ANK]})
    return k.done(c, size=CHILD, at=FR, alive=.85, beat=beat(k.F) * .5, scarf=())


def shot14():
    """back in the first room: the glass is behind them now, and somebody across the street is looking in"""
    k = Take(14); F = k.F; T = lambda f: f / 30; he = k.char("he", XS, W0 - .47, 96)
    for f, lean, tw in ((742, 8, -4), (750, 6, -6), (756, 5, -14)):
        he.key(T(f), lean=lean, twist=tw)
    tgt = np.array([TX, YG, FS + 1.6]); look(he, T(742), tgt, dp=2); look(he, T(748), tgt, dp=0)
    he.key(T(757), head_y=-62, head_p=16, head_r=0); H.pivot(he, T(757), T(775), -52, maxstep=80, direction=-1); H.unwrap_feet(he)
    he.key(T(772), head_y=20, head_p=22, twist=6, lean=6); he.key(T(784), head_y=22, head_p=24, twist=8, lean=8); he.key(T(810), head_y=22, head_p=24, twist=8, lean=8)
    fx = XS + .66; o = np.array([fx, W0 - .62, FS]); fr = k.char("friend", fx, o[1], 172)
    fr.key(0, lean=5, head_p=-16, twist=0); fr.key(T(742), head_y=4); fr.key(T(810), head_y=2)
    # their hand rests on the small friend's shoulder, the friend's hand holds on to them
    r0 = fr.evaluate(k.ts); sh = o + (r0["H"] - o) * CHILD + A.unit(np.array([-.35, .1, 1.0])) * (A.HEAD_R * CHILD + A.R_HAND - .004); w = u_(F, 768, 786)
    he.T["handLw"].dense(k.ts, sh); he.T["wL"].dense(k.ts, w); he.key(0, elbowL=[-.2, .7, -.7]); press_off = 1 - u_(F, 744, 756)
    he.key(0, handRw=glass_pt(XS + .30, FS + 1.56)); he.T["wR"].dense(k.ts, press_off); he.key(0, elbowR=[-.25, -.75, -.75])
    BT = beat(F - 742); k.done(he, alive=1.0, beat=BT * .9, scarf=[(12, 8), .3]); k.done(fr, size=CHILD, at=o, alive=1.0, beat=np.roll(BT, 4) * .8, scarf=())
    # someone new comes to the rich window
    w = k.char("someone", TX - .72, YG + 1.3, -60); run(w, 758, 780, [(TX - .72, YG + 1.3), (TX - .10, YG + .46)], 3, stance=1.2, lift=.06, lean=5, swing=16, end_yaw=-74, bent=0); w.key(T(792), lean=9); w.key(T(810), lean=9)
    look(w, T(785), np.array([XS, W0, FS + 1.4])); look(w, T(810), np.array([XS, W0, FS + 1.4])); w.key(0, handLw=glass_pt(TX + .14, FS + 1.55, 1)); w.T["wL"].dense(k.ts, u_(F, 782, 797)); w.key(0, elbowL=[-.25, .75, -.75])
    k.done(w, alive=0.0); far_light(k); lights(k, (XS + .2, W0 - .5, FS), warm=1.15, cool=.12, rim=.8)
    return k.out(cam_room(k, push=0), "plain", {(TX, ROW): "gold"}, lamp=1.0, glow=np.full(k.n, 1.0), empty_little=1)


# ------------------------------------------------------------------ 2: the rich one
def shot2():
    k = Take(2); F = k.F; T = lambda f: f / 30; w = k.char("gold", XS, W0 - .48, 100)
    for f, lean, tw in ((76, 2, 6), (84, 3, 4), (98, 11, -8), (112, 14, -10), (135, 15, -10)):
        w.key(T(f), lean=lean, twist=tw)
    look(w, T(76), (1.4, W0 - 3, FS + .9), lim=60); look(w, T(82), (1.4, W0 - 3, FS + .9), lim=60); look(w, T(92), LITTLE, dp=-2); look(w, T(112), LITTLE, dp=6, roll=6); look(w, T(135), LITTLE, dp=8, roll=7)
    press(k, w, "R", 84, 98, glass_pt(XS + .30, FS + 1.56)); w.key(T(76), handL=[.24, .10, -.16], elbowL=[-.1, .8, -.6]); w.key(T(88), handL=[.24, .10, -.16]); w.key(T(104), handL=[.05, .20, -.54])
    a = k.done(w, gold=np.ones(k.n), ghand="R", hat=np.ones(k.n), hatz=np.zeros(k.n))
    r = a["fr"]; k.rigid.append(dict(kind="goblet", p=r["handL"] + r["fb"] * .045 + Z * -.02, q=np.tile([1.0, 0, 0, 0], (k.n, 1))))
    d = dancers(k, (TX, YG + .85), 70, 142, 300, 9, ("d1", "d2"), r=.32, ph=20); BT = beat(F)
    for c in d: k.done(c, alive=1.0, beat=BT * .9)
    in_little(k); far_light(k); lights(k, (XS, W0 - .5, FS), warm=.7, cool=.35, rim=.9)
    return k.out(cam_room(k, push=1), "rich", {(TX, ROW): "dance"})


# ------------------------------------------------------------------ 3: the couple
def shot3():
    k = Take(3); F = k.F; T = lambda f: f / 30; ctr = (XS + .22, W0 - .60)
    a, b = dancers(k, ctr, 130, 159, 172, 4, ("a", "b"), r=.33, ph=0, stop=(156, 168))         # a ends on the left, b on the right
    for c, y1, dr in ((a, 97, 1), (b, 112, -1)):
        c.key(T(159.5), side=0, hip_h=A.STAND_H - .02); H.unwrap_feet(c); H.pivot(c, T(161), T(172), y1, maxstep=100); H.unwrap_feet(c)
        c.key(T(136), lean=-2, head_p=4, head_y=0, twist=0); c.key(T(156), lean=-1, head_p=6, head_y=0, twist=0)
    k_ = c.T["yaw"].at(T(172)); tgt = np.array([TX, YG, FS + 1.7])
    for c, lim in ((a, 60), (b, 60)):
        c.key(T(174), lean=5, twist=0); look(c, T(170), LITTLE); c.key(T(186), lean=8 if c is a else 11, twist=0); look(c, T(188), LITTLE, dp=6, roll=5); look(c, T(195), LITTLE, dp=7, roll=6)
    ra = b.T["root"].at(T(173)); p = glass_pt(ra[0] + .27, FS + 1.55); hw = b.T["handRw"]; tt = k.ts; old = hw.sample(tt); m = (F >= 166)[:, None]; hw.k.clear(); hw.dense(tt, np.where(m, p, old))
    ow = b.T["wR"].sample(tt)[:, 0]; b.T["wR"].k.clear(); b.T["wR"].dense(tt, np.where(F < 166, ow, u_(F, 168, 180))); k.fog.append(dict(p=np.array([p[0], W0 - .006, p[2] + .01]), s=curve([(179, 0), (193, 1)], F)))
    b.key(0, elbowR=[-.25, -.75, -.75])
    cold = curve([(160, 1.0), (192, .12)], F, A.sstep); ch = curve([(158, 1.9), (194, .10)], F, A.sstep); hb = curve([(158, 1), (188, .15)], F, A.sstep) * beat(F)
    for c in (a, b): k.done(c, alive=cold, chill=ch, beat=hb * .9)
    famous_across(k); in_little(k); far_light(k); lights(k, (XS + .2, W0 - .6, FS), warm=curve([(158, 1.0), (190, .35)], F), cool=curve([(158, .2), (190, .8)], F), rim=.9)
    return k.out(cam_room(k, push=1), "dance", {(TX, ROW): "stage"})


# ------------------------------------------------------------------ 4: the famous one, behind the closed door
DX = -1.02                                      # middle of the door in the wall beside the window


def shot4():
    k = Take(4); F = k.F; T = lambda f: f / 30; x0 = DX + .02; y0 = W0 - .56; c = k.char("star", x0, y0, 92)
    for f, lean, hh, hp in ((196, 16, .895, 6), (203, 18, .885, 14), (210, 6, .915, 8), (219, 17, .890, 40), (226, 15, .895, 34), (238, 13, .905, 10), (255, 17, .895, 18)):
        c.key(T(f), lean=lean, hip_h=hh, head_p=hp)
    # both hands push the door shut
    dz = FS + 1.30; push = curve([(196, W0 - .185), (203, W0 - .105)], F)
    for sd, s in (("L", -1), ("R", 1)):
        c.T["hand" + sd + "w"].dense(k.ts, np.stack([np.full(k.n, x0 + s * .17), push, np.full(k.n, dz)], -1)); c.T["w" + sd].dense(k.ts, 1 - u_(F, 207, 215)); c.key(0, **{"elbow" + sd: [-.25, -.75 * s, -.75]})
    for sd, s in (("L", 1), ("R", -1)): c.key(T(206), **{"hand" + sd: c.T["hand" + sd].at(0)}); c.key(T(214), **{"hand" + sd: [-.09, s * .23, -.53]})
    x1 = XS - .06; run(c, 221, 237, [(x0, y0), (x1, W0 - .47)], 2, stance=1.2, lift=.05, lean=10, swing=10, end_yaw=100, bent=0, hx=-.07); c.key(T(246), handL=V0.REST["handL"])
    for f, ln in ((249, 15), (255, 16)): c.key(T(f), lean=ln)
    look(c, T(212), (x0, W0, FS + .4)); c.key(T(219), head_y=0); look(c, T(249), LITTLE, dp=9, roll=8); look(c, T(255), LITTLE, dp=9, roll=8)
    p = glass_pt(x1 + .30, FS + 1.55); hw = c.T["handRw"]; old = hw.sample(k.ts); hw.k.clear(); hw.dense(k.ts, np.where((F >= 217)[:, None], p, old)); c.T["wR"].k.clear(); c.T["wR"].dense(k.ts, np.where(F < 217, 1 - u_(F, 207, 215), u_(F, 230, 241)))
    k.fog.append(dict(p=np.array([p[0], W0 - .006, p[2] + .01]), s=curve([(240, 0), (253, 1)], F)))
    al = curve([(203, 1), (236, .0)], F, A.sstep); k.done(c, alive=al, chill=curve([(202, 1.9), (244, -.1)], F, A.sstep), beat=al * beat(F) * .9, hat=np.ones(k.n), hatz=np.zeros(k.n))
    watcher(k, "gold_far", TX, FS, gold=True, hat=False); in_little(k); far_light(k); lights(k, (XS - .2, W0 - .5, FS), warm=curve([(200, .9), (230, .15)], F), cool=curve([(200, .2), (230, 1)], F), rim=.9)
    ang = curve([(196, 14), (203, 0)], F, A.ease); q = np.stack([np.cos(np.radians(-ang) / 2), 0 * F, 0 * F, np.sin(np.radians(-ang) / 2)], -1)
    k.rigid.append(dict(kind="door_leaf", p=np.tile([DX - .42, W0 - .02, FS], (k.n, 1)), q=q)); crowd = curve([(196, 1), (203, 1), (240, .55)], F)
    return k.out(cam_room(k, push=1, dx=-.42), "fame", {(TX, ROW): "gold"}, crowd=crowd)


# ------------------------------------------------------------------ 5: time-lapse of the whole street
def _takes(n=94, a=263.0, b=429.0):
    return a + (b - a) * (np.arange(n) / (n - 1)) ** (1 / 1.35)


TAKE = _takes()                                 # the moments of wishes 5 .. 98


def wishes(f):
    n = sum(f >= t for t in (12, 98, 180, 241)); return int(n + (TAKE <= f).sum() + (f >= 490))


def shot5():
    k = Take(5); F = k.F; n = k.n; rng = np.random.default_rng(6); SP = 8 / 30.0; HH = .25 / 30; dimc = {c: np.ones(n) for c in BIG}
    in_little(k, him=False); seq = [[] for _ in BIG]; free = np.full(len(BIG), -1e9); last = -1
    for i, t in enumerate(TAKE):
        o = [j for j in range(len(BIG)) if j != last]; j = min(o, key=lambda q: free[q] + rng.uniform(0, 3)); last = j; seq[j].append((t, i)); free[j] = t
    me_ids = set(range(1, 94, 7)); slots = []
    for j, L in enumerate(seq):
        AC = {}; 
        for who in ("p", "me"):
            z3 = lambda: np.zeros((n, 15, 3)); AC[who] = dict(d={q: (z3(), z3(), z3()) for q in (0, -1, 1)}, vis=np.zeros(n, bool), al=np.zeros(n), gd=np.zeros(n), hat=np.zeros(n), FR=None)
        x, r = BIG[j]; zf = floor(r); side = 1 if LX > x else -1
        for m, (t, i) in enumerate(L):
            prev = L[m - 1][0] if m else -1e9; nxt = L[m + 1][0] if m + 1 < len(L) else 1e9
            t_in = max((prev + t) / 2 + .5, t - 9) if m else 256; t_out = min((t + nxt) / 2 + .5, t + 60) if nxt < 1e8 else 436
            if nxt < 1e8 and nxt - 9 > (t + nxt) / 2: t_out = nxt - 9.0
            i0, i1 = max(0, math.ceil(t_in - 256)), min(n - 1, math.ceil(t_out - 256) - 1)
            if i1 < i0: continue
            pre = (t - t_in) * SP; c = A.Character("c", x - side * .75, YG + .85, -90 + side * 40, ground=zf, dur=60); c.key(0, **REST); c.feet_at(0, x - side * .75, YG + .85, -90 + side * 40)
            gait = max(pre - .25, .5); t0 = 2.0 + pre - .10 - gait; c.walk(t0, t0 + gait, [(x - side * .75, YG + .85), (x - side * .10, YG + .45)], step=.45, lift=.06, settle=.05, end_yaw=-90 + side * 16); H.unwrap_feet(c)
            tp = 2.0 + pre; sd = "L" if side > 0 else "R"; p = glass_pt(x + side * .22, zf + 1.52, 1); c.key(0, **{"hand" + sd + "w": p, "w" + sd: 0.0, "elbow" + sd: [-.25, .75 if sd == "L" else -.75, -.75]}); c.key(tp - .30, **{"w" + sd: 0.0}); c.key(tp, **{"w" + sd: 1.0})
            c.key(tp + .1, lean=9, twist=side * 8); c.key(tp - .3, twist=0); c.key(tp + 50, lean=9, twist=side * 8); look(c, tp - .1, LITTLE, lim=62); look(c, tp + 50, LITTLE, lim=62, roll=-side * 4)
            idx = np.arange(i0, i1 + 1); m_ = len(idx); tl = 2.0 + (idx + 256 - t_in) * SP; al = np.concatenate([tl, tl - HH * 8, tl + HH * 8]); o = np.argsort(np.argsort(al, kind="stable"), kind="stable"); rr = c.evaluate(np.sort(al)); a, b, h = B.segs(rr)
            S = AC["me" if i in me_ids else "p"]
            for q, z in ((0, 0), (-1, 1), (1, 2)):
                e = o[z * m_:(z + 1) * m_]
                for arr, src in zip(S["d"][q], (a, b, h)): arr[idx] = src[e]
            e = o[:m_]
            if S["FR"] is None:
                S["FR"] = {kk: np.zeros((n, 3)) + (np.array([1., 0, 0]) if kk in ("fb", "hf") else np.array([0, 0, 1.0])) for kk in ("P", "C", "S", "H", "sp", "fb", "lb", "hf", "hu")}
            for kk in S["FR"]: S["FR"][kk][idx] = rr[kk][e]
            S["vis"][idx] = True; g = (t - 256) / 170; warm = 0.0 if i in me_ids else float(1 - g * 1.05 + rng.uniform(-.3, .3) > .5); S["al"][idx] = min(1, warm)
            S["gd"][idx] = float(i not in me_ids and i % 6 == 1 and g < .62); S["hat"][idx] = float(i not in me_ids and i % 11 == 5)
            dimc[(x, r)][i0] *= .12 if t_in > 256 else 1.0          # lit from the first frame
            if i0 + 1 < n and t_in > 256: dimc[(x, r)][i0 + 1] *= .55
        import stage_v12 as G
        for who, S in AC.items():
            if S["FR"] is None: continue
            # a body that is not there keeps a sane pose so nothing degenerates
            v = np.where(S["vis"])[0]; near = v[np.abs(np.arange(n)[:, None] - v[None]).argmin(1)]
            for q in S["d"]:
                for arr in S["d"][q]: arr[:] = arr[near]
            for kk in S["FR"]: S["FR"][kk] = S["FR"][kk][near]
            for z in (-1, 1): S["d"][z] = tuple(S["d"][z])
            ac = dict(name=f"crowd{who}{j}", a=S["d"][0][0], b=S["d"][0][1], h=S["d"][0][2], prev=S["d"][-1], next=S["d"][1], dtv=2 * HH, fr=S["FR"], alive=S["al"], beat=S["al"] * .6, vis=S["vis"])
            if who == "me": ac["scarf"] = _On()
            else: ac.update(gold=S["gd"], ghand="R", hat=S["hat"], hatz=np.zeros(n))
            G.quats(ac); k.act.append(ac)
    lights_out(k); cam = k.camera([(256, (-6.0, YF, 9.62), 139, 0, 0)], lens=60, fstop=8.0)
    d = k.out(cam, None, {c: STYLE[c] for c in BIG}, celldim=dimc, flick=np.floor((F - 256) / 5)); d["shutter"] = .24; return d


def lights_out(k, e=1.0):
    """light on the front of the house, for the people in the windows only"""
    for z in (6.2, 9.4, 12.5):
        k.lights.append(dict(loc=(-3.2, -2.5, z + 1.5), aim=(-6.0, YG, z), col=(1.0, .82, .62), e=420 * e, size=3.0, k=np.ones(k.n)))


# ------------------------------------------------------------------ 6 and 7: the best room of all
def shot6():
    k = Take(6); F = k.F; T = lambda f: f / 30; he = k.char("he", 1.15, W0 - 2.0, 138)
    run(he, 428, 473, [(1.15, W0 - 2.0), (.45, W0 - 1.35), (XS, W0 - .47)], 5, stance=1.25, lift=.08, lean=5, swing=24, end_yaw=96, bent=0)
    he.key(T(436), head_y=-25, head_p=-16); he.key(T(448), head_y=24, head_p=-18); he.key(T(458), head_y=10, head_p=-8); he.key(T(492), lean=10, twist=-8); he.key(T(510), lean=11, twist=-8); 
    tgt = np.array([TX, YG, FS + 1.5]); look(he, T(480), tgt, dp=-4); look(he, T(494), tgt, dp=-2); look(he, T(500), tgt, dp=0); look(he, T(510), LITTLE, dp=2)
    press(k, he, "R", 477, 490, glass_pt(XS + .30, FS + 1.56)); k.done(he, scarf=[(12, 8), .5])
    for i, x in enumerate((-8.9, -6.0, -3.1)): watcher(k, f"w{i}", x, FS)
    in_little(k, him=False); far_light(k); lights(k, (XS + .3, W0 - .8, FS), warm=.55, cool=.6, rim=.9)
    return k.out(cam_room(k, push=1), "best", {(x, 2): STYLE[(x, 2)] for x in (-8.9, -6.0, -3.1)})


def street_faces(k):
    for i, (x, r) in enumerate(BIG): watcher(k, f"w{i}", x, floor(r))


def shot7():
    k = Take(7); F = k.F; T = lambda f: f / 30; X7 = -7.24; he = k.char("he", X7, W0 - .47, 88)
    he.key(T(511), lean=10, twist=-6); he.key(T(520), lean=8, twist=-4); he.key(T(533), lean=5, twist=0); he.key(T(548), lean=5, twist=0); look(he, T(511), (-6.0, YG, FS + 1.6)); look(he, T(518), (-6.0, YG, FS + 1.6)); look(he, T(530), LITTLE); look(he, T(548), LITTLE)
    p = glass_pt(X7 + .30, FS + 1.52); q = curve([(511, p), (522, p), (546, p + [.05, 0, -.30])], F); he.T["handRw"].dense(k.ts, q); he.key(0, wR=1.0, elbowR=[-.25, -.75, -.75]); k.done(he, scarf=[(12, 8), .1])
    street_faces(k); in_little(k, him=False); lights_out(k, .7); lights(k, (X7, W0 - .5, FS), warm=.2, cool=1.3, rim=1.2)
    cam = k.camera([(511, (-6.25, YF, 9.55), 122, 0, 0), (548, (-6.28, YF, 9.55), 125, 0, 0)], lens=36, fstop=8.0)
    return k.out(cam, "wide", {c: STYLE[c] for c in BIG}, dim=curve([(515, 1), (546, .30)], F))


def shot8():
    """what everybody was looking at"""
    k = Take(8); F = k.F; T = lambda f: f / 30; o = np.array([LX - .16, YG + .30, FS]); c = k.char("friend", o[0], o[1], -90)
    c.key(T(549), lean=6, head_y=-14, head_p=0); c.key(T(561), head_y=-18, head_p=-2); c.key(T(575), head_y=20, head_p=0); c.key(T(586), head_y=6, head_p=14); c.key(T(600), head_y=4, head_p=18); c.key(T(574), lean=6); c.key(T(600), lean=9)
    ps = glass_pt(LX - .32, FS + .93, 1); hp = o + (ps - o) / CHILD; c.key(0, handLw=hp, wL=1.0, elbowL=[-.25, .75, -.75]); k.fog.append(dict(p=np.array([ps[0], YG + .006, ps[2] + .005]), s=np.full(k.n, .9)))
    k.done(c, size=CHILD, at=o, alive=1.0, beat=beat(F, bpm=52) * .8, scarf=())
    for i, x in enumerate((-6.0, -3.1)): watcher(k, f"w{i}", x + (.36 if i == 0 else -.36), FS)
    k.lights += [dict(loc=(LX + 1.2, YF - 2.6, FS + 2.2), aim=(LX, YG + .3, FS + 1), col=(.6, .72, 1.0), e=60, size=1.2, k=np.ones(k.n)), dict(loc=(LX - 3, YF - 3, FS + 2.5), aim=(TX, YG + .4, FS + 1.2), col=COOL_KEY, e=110, size=1.5, k=np.ones(k.n))]
    cam = k.camera([(549, (LX + .02, YG, FS + 1.36), 290, 0, 0), (600, (LX + .02, YG, FS + 1.32), 395, 0, 0)], lens=60, fstop=2.4)
    return k.out(cam, None, {(x, 2): STYLE[(x, 2)] for x in (-6.0, -3.1)}, dim=.30)


# ------------------------------------------------------------------ 9: they run
def shot9():
    k = Take(9); F = k.F; T = lambda f: f / 30; y = 1.1; c = k.char("he", -11.0, y, 0, .15)
    run(c, 590, 650, [(-11.0, y), (-1.4, y)], 9, stance=.72, lift=.22, lean=17, swing=52, still0=False, still1=False); c.key(T(601), head_p=-6)
    a = k.done(c, scarf=[(13, 10), 2.2]); x = a["fr"]["P"][:, 0]
    k.lights += [dict(loc=(-6 + 3, y - 3.4, 3.2), aim=(-5.5, y, 1.1), col=COOL_KEY, e=120, size=1.6, k=np.ones(k.n)), dict(loc=(-9.5, y + 1.6, 3.0), aim=(-5.5, y, 1.2), col=(1.0, .62, .32), e=120, size=1.0, k=np.ones(k.n)), dict(loc=(-2.5, y + 1.8, 3.0), aim=(-5, y, 1.2), col=RIM, e=120, size=1.0, k=np.ones(k.n))]
    aim = np.stack([x + .35, np.full(k.n, y), np.full(k.n, 1.36)], -1); cam = k.camera([(601, (0, y, 1.36), 470, 0, 2)], lens=60, fstop=2.8); d = 1920 * 60 / 36 / 470; el = math.radians(2)
    cam["aim"] = aim; cam["loc"] = aim + d * np.array([0, -math.cos(el), math.sin(el)]); return k.out(cam, None, {})


# ------------------------------------------------------------------ 10: the plain door
BACK = W0 - 3.7                                 # back wall of the first room
PD = -.35                                       # middle of its door
MEET = 666


def fw_3(v, d): return np.array([v[0] * d, v[1] * d, 0.0])


lf_3 = fw_3


def shot10():
    k = Take(10); F = k.F; T = lambda f: f / 30; hx, hy = PD - .26, BACK + 1.25; KY = 10; fw = np.array([math.cos(math.radians(KY)), math.sin(math.radians(KY))]); lf = np.array([-fw[1], fw[0]]); KN = np.array([hx, hy]) + fw * .40
    he = k.char("he", PD, BACK - 1.75, 90); run(he, 622, 653, [(PD, BACK - 1.75), (PD, BACK - .1), (hx, hy)], 4, stance=.95, lift=.10, lean=10, swing=16, end_yaw=KY, still0=False, bent=.35)
    hp = he.T["hip_h"].at(T(652))[0]; g = curve([(652, 0), (667, 1)], F, A.sstep)            # both knees down: the toes stay where they are
    he.T["root"].clear(T(652.5), 1e9); he.T["root"].dense(k.ts[F >= 653], (np.array([hx, hy]) + fw * (.40 * g)[:, None])[F >= 653]); he.T["hip_h"].clear(T(652.5), 1e9); he.T["hip_h"].dense(k.ts[F >= 653], (hp + (A.TH + .066 - hp) * np.sin(g * math.pi / 2) ** 1.2)[F >= 653])
    for sd in "LR": he.T["fpitch" + sd].clear(T(652.5), 1e9); he.T["fpitch" + sd].dense(k.ts[F >= 653], (-62 * g)[F >= 653])
    for f, ln, hd in ((656, 6, 10), (667, 5, 6), (680, 6, 8), (692, 7, 9), (705, 6, 8)): he.key(T(f), lean=ln, head_p=hd)
    he.key(T(634), head_y=0); he.key(T(660), head_y=0, head_r=0); he.key(T(674), head_y=-6, head_r=-12); he.key(T(705), head_y=-6, head_r=-12)
    # the small friend jumps up from the window and runs to them
    ex = KN + fw * 0.31 + lf * 0.115; s0 = np.array([.46, W0 - .80]); o = np.array([ex[0], ex[1], FS]); q = lambda p: o[:2] + (np.asarray(p) - o[:2]) / CHILD
    fr = k.char("friend", *q(s0), -150); run(fr, 640, MEET, [tuple(q(s0)), tuple(q((.40, W0 - 1.65))), tuple(ex)], 4, stance=.9, lift=.13, lean=10, swing=14, end_yaw=KY + 180, bent=.5)
    fr.key(T(634), head_y=20, head_p=-4); fr.key(T(644), head_y=0, head_p=-10); fr.key(T(660), head_p=-6, head_y=0, head_r=0); fr.key(T(674), lean=6, head_p=0, head_r=-10); fr.key(T(705), lean=6, head_p=0, head_r=-12)
    rh = he.evaluate(k.ts); rf = fr.evaluate(k.ts); w = u_(F, 652, MEET + 3); w2 = u_(F, 640, 657); Cf = o + (rf["C"] - o) * CHILD
    for sd, s in (("L", 1), ("R", -1)):                       # small arms round their neck, their arms round the small back
        p = rh["C"] + rh["sp"] * .05 - rh["fb"] * .04 - rh["lb"] * s * .165; fr.T["hand" + sd + "w"].dense(k.ts, o + (p - o) / CHILD); fr.T["w" + sd].dense(k.ts, w); fr.key(0, **{"elbow" + sd: [.1, .9 * s, -.2]})
        far = Cf + fw_3(fw, .10) + lf_3(lf, .30 * s) + [0, 0, .06]; So = rh["C"] + lf_3(lf, .11 * s); d_ = far - So; far = So + d_ * np.minimum(1, .53 / np.linalg.norm(d_, axis=1))[:, None]; near = Cf - rf["fb"] * .115 - rf["lb"] * s * .035 - rf["sp"] * (.02 if sd == "L" else .10); m_ = u_(F, 662, MEET + 8)[:, None]
        he.T["hand" + sd + "w"].dense(k.ts, far * (1 - m_) + near * m_ + lf_3(lf, s) * (.07 * np.sin(math.pi * m_))); he.T["w" + sd].dense(k.ts, w2); he.key(0, **{"elbow" + sd: [.05, 1.3 * s, -.15]})
    warm = curve([(MEET, -.05), (674, .45), (688, 1.3), (702, 2.7)], F, A.sstep); hb = curve([(670, 0), (677, 1.6), (685, 1)], F, A.sstep); BT = beat(F - MEET)
    k.done(he, whand="B", warm=warm, spark=curve([(MEET, 0), (MEET + 4, .8), (690, .5), (700, 0)], F), alive=np.clip(hb, 0, 1), beat=hb * BT * .9, scarf=[(12, 8), .4], snow=curve([(634, .8), (690, .25)], F))
    k.done(fr, size=CHILD, at=o, alive=1.0, beat=np.roll(BT, 4) * .8, scarf=())
    ang = curve([(634, 20), (643, 100), (705, 106)], F, A.ease); k.rigid.append(dict(kind="plain_leaf", p=np.tile([PD - .45, BACK, FS], (k.n, 1)), q=np.stack([np.cos(np.radians(-ang) / 2), 0 * F, 0 * F, np.sin(np.radians(-ang) / 2)], -1)))
    glow = curve([(MEET, 0), (694, 1)], F, A.sstep); m = np.array([KN[0], KN[1], FS])
    k.lights += [dict(loc=m + [2.0, 2.4, 2.3], aim=m + [0, 0, 1.1], col=WARM_KEY, e=60, size=1.0, k=.15 + .85 * glow), dict(loc=m + [-1.6, 2.6, 2.3], aim=m + [0, 0, 1.1], col=COOL_KEY, e=30, size=1.0, k=1 - .75 * glow),
                 dict(loc=m + [-1.2, -.9, 2.3], aim=m + [0, 0, 1.3], col=RIM, e=36, size=.6, k=np.ones(k.n)), dict(loc=m + [1.3, -.8, 2.3], aim=m + [0, 0, 1.2], col=(1.0, .5, .22), e=30, size=.6, k=.2 + .8 * glow)]
    d = 1920 * 50 / 36 / 505; aim = np.array([PD + .36, BACK + 1.45, FS + 1.22]); az = math.radians(16); loc = aim + d * np.array([math.sin(az), math.cos(az), .03])
    cam = dict(loc=np.tile(loc, (k.n, 1)), aim=np.tile(aim, (k.n, 1)), lens=np.full(k.n, 50.0), focus=np.full(k.n, d), fstop=np.full(k.n, 2.8))
    return k.out(cam, "plain_back", {}, lamp=1.0, glow=glow)


# ------------------------------------------------------------------ 11-13: it was there all along
FLASH = {11: (2, 116), 12: (3, 182), 13: (4, 242)}


def flash(u):
    src, f0 = FLASH[u]; sh = dict(unit(src)); sh["off"] = f0 - RANGE[src][0]; sh["flash"] = 1; sh["src"] = src; c = dict(sh["cam"]); c["focus"] = np.linalg.norm(c["loc"] - LITTLE, axis=1); sh["cam"] = c; return sh


UNITS = {1: shot1, 2: shot2, 3: shot3, 4: shot4, 5: shot5, 6: shot6, 7: shot7, 8: shot8, 9: shot9, 10: shot10, 11: lambda: flash(11), 12: lambda: flash(12), 13: lambda: flash(13), 14: shot14}


@functools.lru_cache(None)
def unit(u):
    return UNITS[u]()


def at(f):
    """(unit number, shot, sample index) of a film frame"""
    u = next(k for k, (a, b) in RANGE.items() if a <= f <= b); s = unit(u); return u, s, f - RANGE[u][0] + s.get("off", 0)
