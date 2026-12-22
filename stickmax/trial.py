"""trial.py: shared kit of the life-or-death videos (v7 to v11).

A scene is written as clips (stand, gait, air, ride, hang ...) that hold every body
channel for every frame; clips are cross-faded into one timeline per actor and solved
with the exact limb solver of anim.py.  Everything that breaks (steps, planks, road) is a
rigid piece with a release time.  The camera may travel: its path is taken off every
moving thing, so the picture behind stays one still plate that is rendered once.
"""
import os, sys, json, math
import numpy as np
from scipy.ndimage import gaussian_filter1d
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import anim as A
from anim import unit, rot_axis, sstep

FPS, BEAT = 30, 60.0 / 128.0
BAR = 4 * BEAT
DUR, NF = 30.0, 900
ts = np.arange(NF) / FPS
X, Y, Z = np.eye(3)
ARM, LEG = A.UA + A.FA, A.TH + A.SH
V3 = ("P", "footL", "footR", "handL", "handR", "handLw", "handRw", "elbowL", "elbowR")
S1 = ("yaw", "lean", "side", "twist", "head_p", "head_y", "head_r", "fyawL", "fyawR", "fpitchL", "fpitchR", "wL", "wR", "koL", "koR", "gr")
WORLD = ("P", "footL", "footR", "handLw", "handRw")


def K(*keys):
    """keys (t, value) -> smooth channel over the whole video"""
    tr = A.Track(keys[0][1])
    for t, v in keys:
        tr.key(t, v)
    out = tr.sample(ts)
    return out[:, 0] if out.shape[1] == 1 else out


def ch(v, dim=None):
    """number, vector, channel or [(t, value)] keys -> channel"""
    v = K(*v) if isinstance(v, list) else np.asarray(v, float)
    return np.broadcast_to(v, (NF,) if dim is None else (NF, dim))


def ramp(t0, dur):
    return A.ease((ts - t0) / max(dur, 1e-6))


def frame(yaw, lean, side=0.0, twist=0.0):
    n = NF
    yaw, lean, side, twist = (np.radians(ch(v)) for v in (yaw, lean, side, twist))
    f = np.stack([np.cos(yaw), np.sin(yaw), np.zeros(n)], -1); l = np.stack([-np.sin(yaw), np.cos(yaw), np.zeros(n)], -1)
    u = np.tile(Z, (n, 1))
    sp = rot_axis(rot_axis(u, l, lean), f, -side)
    fb = rot_axis(f, u, twist); fb = unit(fb - np.sum(fb * sp, -1, keepdims=True) * sp)
    return dict(f=f, l=l, sp=sp, fb=fb, lb=np.cross(sp, fb))


class Clip(dict):
    def __init__(self, **kw):
        super().__init__()
        for k in V3:
            self[k] = np.zeros((NF, 3))
        for k in S1:
            self[k] = np.zeros(NF)
        self.set(handL=(0.02, 0.17, -0.56), handR=(0.02, -0.17, -0.56), elbowL=(-0.35, 0.6, -0.7), elbowR=(-0.35, -0.6, -0.7))
        self.set(**kw)

    def set(self, **kw):
        """value: number / vector / whole channel, or a list of (t, value) keys"""
        for k, v in kw.items():
            if isinstance(v, list):
                v = K(*v)
            v = np.asarray(v, float)
            self[k] = np.array(np.broadcast_to(v, (NF, 3) if k in V3 else (NF,)))
        return self

    def copy(self):
        c = Clip()
        for k, v in self.items():
            c[k] = v.copy()
        return c


def blend(first, *steps):
    """steps: (t, dur, clip) - the next clip takes over from t to t + dur.
    A 4th value shapes the change: 2 = like a fall (slow, then fast), 0.5 = the reverse"""
    out = first.copy()
    for t, d, c, *e in steps:
        w = np.clip((ts - t) / d, 0, 1) ** e[0] if e else ramp(t, d)
        for sd in "LR":                              # a free hand has no place in the world yet: take the other clip's
            wa, wb = (1 - w) * out["w" + sd], w * c["w" + sd]; q = wa + wb; k = "hand" + sd + "w"
            mix = (out[k] * wa[:, None] + c[k] * wb[:, None]) / np.maximum(q, 1e-9)[:, None]
            out[k] = np.where(q[:, None] > 1e-9, mix, c[k])
        for k in out:
            if k in ("handLw", "handRw"):
                continue
            ww = w[:, None] if out[k].ndim == 2 else w
            out[k] = out[k] * (1 - ww) + c[k] * ww
    return out


# ------------------------------------------------------------------ clips
def stand(x, y, z, yaw, s=1.0, width=0.1, stride=0.0, **kw):
    """both feet planted at (x, y, z); stride > 0 puts the left foot forward"""
    p = np.stack([np.broadcast_to(np.asarray(v, float), NF) for v in (x, y, z)], -1)
    yaw = ch(yaw); fr = frame(yaw, 0)
    c = Clip(P=p + Z * (A.STAND_H - 0.02) * s, yaw=yaw, lean=2.0, gr=1.0, fyawL=yaw, fyawR=yaw)
    for sd, sg in (("L", 1), ("R", -1)):
        c["foot" + sd] = p + fr["l"] * width * s * sg + fr["f"] * stride * 0.5 * s * sg + Z * A.ANK * s
    return c.set(**kw)


def turns(x, y, z, keys, s=1.0, width=0.1, dur=0.55, **kw):
    """stands and turns on the spot, one foot after the other.  keys: [(t, yaw)], x and y may be paths"""
    def yw(a, d):
        o = np.full(NF, float(keys[0][1]))
        for t, v in keys[1:]:
            o = o + (v - o) * ramp(t + a * dur, d * dur)
        return o
    body, fl, fr_ = yw(0, 1), yw(0.0, 0.5), yw(0.45, 0.55)
    c = stand(x, y, z, body, s, width, **kw); g = np.stack([np.broadcast_to(np.asarray(v, float), NF) for v in (x, y, z)], -1)
    for sd, sg, yy in (("L", 1, fl), ("R", -1, fr_)):
        move = np.clip(np.abs(np.gradient(yy)) * FPS / 200.0, 0, 1)
        c["foot" + sd] = g + frame(yy, 0)["l"] * width * s * sg + Z * (A.ANK * s + 0.07 * s * gaussian_filter1d(move, 1.0))[:, None]; c["fyaw" + sd] = yy
    return c


def air(P, yaw, s=1.0, legs=((0.18, -0.55), (-0.12, -0.66)), **kw):
    """no ground: feet hang from the pelvis at (forward, up) metres, each may be keyed"""
    yaw = ch(yaw); lean = kw.pop("lean", 5.0)
    lean = ch(lean)
    fr = frame(yaw, lean * 0.5); c = Clip(P=P, yaw=yaw, lean=lean, fyawL=yaw, fyawR=yaw)
    for sd, sg, lg in (("L", 1, legs[0]), ("R", -1, legs[1])):
        lg = ch(lg, 2)
        c["foot" + sd] = c["P"] + s * (fr["f"] * lg[:, :1] + fr["sp"] * lg[:, 1:2] + fr["l"] * 0.09 * sg)
    return c.set(**kw)


def arc(t0, p0, t1, p1, h):
    """thrown path from p0 to p1, h metres over the straight line"""
    u = np.clip((ts - t0) / (t1 - t0), 0, 1)[:, None]
    at = lambda p: p if np.ndim(p) == 2 else np.asarray(p, float)
    return at(p0) * (1 - u) + at(p1) * u + Z * (4 * h * u * (1 - u))


def drop(t0, p0, v0=(0, 0, 0), g=9.8):
    u = np.maximum(ts - t0, 0)[:, None]
    return np.asarray(p0, float) + np.asarray(v0, float) * u - Z * (0.5 * g * u * u)


def fingers(hold, fr, reach=0.97, sd=None, half=0.13, s=1.0):
    """pelvis position that hangs exactly from the grip point(s)"""
    r = reach * ARM * s
    if sd is None:
        S = hold - fr["sp"] * math.sqrt(max(r * r - ((half - A.SHO_W) * s) ** 2, 1e-6))
    else:
        S = hold - fr["sp"] * r - fr["lb"] * A.SHO_W * s * (1 if sd == "L" else -1)
    return S + fr["sp"] * (0.06 - A.LS) * s


def hang(hold, yaw, sd=None, sway=0.0, half=0.13, s=1.0, reach=0.97, kick=0.10, rate=1.0, free=(0.10, -0.30, -0.48), side=0.0, seed=0, **kw):
    """hangs from a ledge by both hands (sd None) or by one; hold: point or path"""
    hold = ch(hold, 3); yaw = ch(yaw)
    sway = ch(sway)
    fr = frame(yaw, sway, side); P = fingers(hold, fr, reach, sd, half, s)
    c = Clip(P=P, yaw=yaw, lean=sway, side=side, fyawL=yaw, fyawR=yaw, fpitchL=-28.0, fpitchR=-28.0, head_p=-18.0)
    kick = ch(kick)
    ph = 2 * math.pi * rate * ts + seed
    for q, sg in (("L", 1), ("R", -1)):
        a = kick * np.sin(ph + (0 if sg > 0 else math.pi)) + 0.05
        up = 0.80 - 0.55 * np.maximum(kick, 0) * (1 + np.sin(ph + (0 if sg > 0 else math.pi) + 0.9)) * 0.5
        c["foot" + q] = P + s * (fr["f"] * a[:, None] - fr["sp"] * up[:, None] + fr["l"] * 0.085 * sg)
        if sd in (None, q):
            c["hand" + q + "w"] = hold + fr["l"] * (half * s * sg if sd is None else 0); c["w" + q][:] = 1
            c["elbow" + q] = np.tile((-0.5, 0.8 * sg, 0.1), (NF, 1))
        else:
            c["hand" + q] = np.tile((free[0], abs(free[1]) * sg, free[2]), (NF, 1))
    return c.set(**kw)


def brace(c, sg, wall, t0=0.0, t1=DUR, below=-0.3):
    """shoes stay outside a wall whose face is at x = wall (sg +1: open side at larger x)"""
    for sd in "LR":
        F = c["foot" + sd]; x = F[:, 0] * sg; w0 = wall * sg + 0.09; w = w0 + 0.07 * np.log1p(np.exp(np.clip((x - w0) / 0.07, -40, 40)))
        m = np.clip((below - F[:, 2]) / 0.15, 0, 1) * (ts >= t0) * (ts <= t1); F[:, 0] = (x * (1 - m) + w * m) * sg
    return c


def dive(edge, yaw, t0, hold, s=1.0, up=None, spread=0.06, rise=1.4, **kw):
    """drops flat at a ledge at t0 and holds somebody's hand (path `hold`); from `up` on kneels and pulls"""
    edge = ch(edge, 3); yaw = ch(yaw); fr = frame(yaw, 0); up = up if up is not None else DUR + 5
    bk = K((t0 - 0.45, 1.15), (t0 - 0.05, 0.62), (t0 + 0.35, 0.56), (up, 0.58), (up + rise, 0.74)); z = K((t0 - 0.45, 0.62), (t0 - 0.05, 0.17), (up, 0.17), (up + rise, 0.50))
    c = Clip(P=edge - fr["f"] * (bk * s)[:, None] + Z * (z * s)[:, None], yaw=yaw, lean=[(t0 - 0.45, 45), (t0 - 0.05, 88), (up, 87), (up + rise, 76)], fyawL=yaw, fyawR=yaw,
             fpitchL=-58.0, fpitchR=-58.0, head_p=-24.0, elbowL=(0.0, 0.9, 0.3), elbowR=(0.0, -0.9, 0.3), wL=1.0, wR=1.0)
    for sd, sg, k in (("L", 1, 0.84), ("R", -1, 0.76)):
        back = K((t0 - 0.45, 0.25), (t0 - 0.05, k), (up, k), (up + rise * 0.7, 0.58))
        c["foot" + sd] = c["P"] * [1, 1, 0] + edge * [0, 0, 1] - fr["f"] * (back * s)[:, None] + fr["l"] * 0.09 * sg * s + Z * 0.075 * s
        c["hand" + sd + "w"] = hold + fr["l"] * spread * 0.5 * sg * s + Z * 0.05
    return c.set(**kw)


def kneel(x, y, z, yaw, s=1.0, lean=82.0, h=0.46, back=0.60, **kw):
    """on his knees, bent over an edge; x may be a path"""
    yaw = ch(yaw); fr = frame(yaw, 0); p = np.stack([ch(v) for v in (x, y, z)], -1)
    c = Clip(P=p + Z * (ch(h) * s)[:, None], yaw=yaw, lean=lean, fyawL=yaw, fyawR=yaw, fpitchL=-50.0, fpitchR=-50.0)
    for sd, sg in (("L", 1), ("R", -1)):
        c["foot" + sd] = p - fr["f"] * back * s + fr["l"] * 0.10 * sg * s + Z * 0.075 * s
    return c.set(**kw)


def sit(x, y, z, yaw, s=1.0, **kw):
    """sits on an edge, legs hanging over it"""
    yaw = ch(yaw); fr = frame(yaw, 0); p = np.stack([ch(v) for v in (x, y, z)], -1)
    c = Clip(P=p + Z * 0.10 * s, yaw=yaw, lean=-3.0, fyawL=yaw, fyawR=yaw, fpitchL=-14.0, fpitchR=-14.0)
    for sd, sg, k in (("L", 1, 0.0), ("R", -1, 1.9)):
        a = 0.45 + 0.05 * np.sin(2 * math.pi * 0.5 * ts + k)
        c["foot" + sd] = p + s * (fr["f"] * a[:, None] + fr["l"] * 0.09 * sg - Z * 0.31)
    return c.set(**kw)


def mantle(edge, yaw, t0, dur, half=0.16, s=1.0, **kw):
    """climbs over a ledge onto his feet; edge: point on the rim"""
    edge = ch(edge, 3); yaw = ch(yaw); fr = frame(yaw, 0)
    k = lambda *v: K(*[(t0 + dur * q, x) for q, x in v])
    at = lambda a: edge + s * (fr["f"] * a[:, :1] + Z * a[:, 1:2])
    c = Clip(P=at(k((0, (-0.10, -1.00)), (0.28, (-0.20, -0.42)), (0.52, (-0.12, 0.22)), (0.76, (0.16, 0.56)), (1, (0.42, A.STAND_H - 0.02)))), yaw=yaw,
             lean=k((0, 0.0), (0.28, 14.0), (0.52, 52.0), (0.76, 48.0), (1, 6.0)), head_p=k((0, -20.0), (0.5, -8.0), (1, 0.0)), fyawL=yaw, fyawR=yaw)
    fl = k((0, (-0.02, -1.80)), (0.28, (-0.12, -1.10)), (0.46, (-0.20, -0.35)), (0.62, (0.20, A.ANK + 0.06)), (0.68, (0.24, A.ANK)), (1, (0.24, A.ANK)))
    fg = k((0, (-0.16, -1.84)), (0.4, (-0.30, -1.30)), (0.62, (-0.32, -0.60)), (0.84, (0.24, A.ANK + 0.16)), (0.97, (0.50, A.ANK)), (1, (0.50, A.ANK)))
    c["footL"], c["footR"] = at(fl) + fr["l"] * 0.09 * s, at(fg) - fr["l"] * 0.09 * s
    for sd, sg in (("L", 1), ("R", -1)):
        c["hand" + sd + "w"] = edge + s * (fr["f"] * 0.05 + fr["l"] * half * sg + Z * 0.02); c["w" + sd] = 1 - ramp(t0 + dur * 0.72, dur * 0.2)
        c["elbow" + sd] = np.tile((-0.7, 0.7 * sg, 0.2), (NF, 1))
    return c.set(**kw)


def gait(plants, yaw, s=1.0, run=1.0, lean=12.0, lift=0.16, width=None, arms=1.0, crouch=0.0, **kw):
    """plants: [(landing time, 'L'/'R', (x, y, z) of the ground there)].  run 1 = sprint with a
    flight phase, 0 = walk.  Feet never slide; the body is carried over each planted foot."""
    plants = sorted(plants, key=lambda p: p[0]); n = len(plants)
    tl = np.array([p[0] for p in plants]); pos = np.array([p[2] for p in plants], float)
    yaw = ch(yaw); fr = frame(yaw, 0)
    run = ch(run)
    c = Clip(yaw=yaw, lean=ch(lean), fyawL=yaw, fyawR=yaw, gr=1.0)
    w = (0.055 + 0.03 * (1 - run.mean())) if width is None else width
    for sd, sg in (("L", 1), ("R", -1)):
        idx = [i for i in range(n) if plants[i][1] == sd]
        F = np.zeros((NF, 3)); pit = np.zeros(NF); F[:] = pos[idx[0]]
        for a, b in zip(idx[:-1], idx[1:]):
            T = tl[b] - tl[a]; r = float(np.interp(tl[b], ts, run))
            t_off = max(tl[b] - T * (0.40 + 0.24 * r), tl[a] + 0.06)
            m = ts >= t_off
            u = np.clip((ts[m] - t_off) / (tl[b] - t_off), 0, 1)
            d = pos[b] - pos[a]; hx = sstep(np.clip((u - 0.05) / 0.95, 0, 1))
            zu = sstep(np.clip(u * (1.7 if d[2] > 0 else 1.0) - (0 if d[2] > -0.02 else 0.0), 0, 1)) if d[2] >= 0 else sstep(np.clip((u - 0.35) / 0.65, 0, 1))
            far = min(1.0, np.linalg.norm(d) / (0.5 * s) + 0.15)
            q = pos[a] + d * np.stack([hx, hx, zu], -1)
            q[:, 2] += lift * s * far * (1 + 0.5 * r) * np.sin(np.pi * u ** 0.8) ** 1.2
            F[m] = q
            pit[m] = (-(18 + 38 * r) * np.exp(-((u - 0.22) / 0.20) ** 2) + 10 * np.exp(-((u - 0.9) / 0.1) ** 2)) * far
        c["foot" + sd] = F + fr["l"] * w * s * sg + Z * A.ANK * s; c["fpitch" + sd] = pit
    ph = np.interp(ts, tl, np.arange(n))
    mid = np.concatenate([[pos[:2].mean(0)], (pos[1:] + pos[:-1]) / 2])
    P = np.stack([np.interp(ph, np.arange(n), mid[:, k]) for k in range(3)], -1)
    P = gaussian_filter1d(P, 2.2, axis=0, mode="nearest")
    going = np.clip(np.minimum(ts - tl[0], tl[-1] - ts) / 0.25, 0, 1)
    speed = np.linalg.norm(np.gradient(P[:, :2], axis=0), axis=1) * FPS
    bob = -(0.018 + 0.022 * run) * np.cos(2 * np.pi * (ph - 0.30)) * going
    c["P"] = P + Z * (A.STAND_H * s - 0.03 * s - (0.05 * run + crouch) * going * s + bob * s)[:, None]
    i0 = [p[1] for p in plants].index("L")
    sw = np.cos(np.pi * (ph - i0)) * going * arms                       # +1 when the left foot lands: right arm forward
    for sd, sg, q in (("L", 1, -sw), ("R", -1, sw)):
        mid_r, amp_r = np.array((0.05, 0.17 * sg, -0.27)), np.array((0.29, -0.06 * sg, 0.17))
        mid_w, amp_w = np.array((0.04, 0.18 * sg, -0.54)), np.array((0.21, -0.02 * sg, 0.03))
        rr = (run * going)[:, None]
        c["hand" + sd] = (mid_r * rr + mid_w * (1 - rr)) + (amp_r * rr + amp_w * (1 - rr)) * q[:, None]
        c["elbow" + sd] = np.tile((-1.0, 0.45 * sg, -0.35), (NF, 1))
    c["twist"] = 9 * sw * (0.5 + 0.5 * run); c["side"] = 1.5 * np.sin(np.pi * (ph - i0)) * going
    c.events = [("step", float(t)) for t in tl]
    return c.set(**kw)


def ride(res, s=1.0, s0=1.0, up=0.36, back=0.26, lean=0.55, wob=0.0, seed=0.0, **kw):
    """piggyback on an already solved figure (world joints)"""
    P, sp, fb, lb = res["P"], res["sp"], res["fb"], res["lb"]
    yaw = np.degrees(np.unwrap(np.arctan2(res["f"][:, 1], res["f"][:, 0])))
    w = ch(wob)
    c = Clip(P=P + sp * up * s0 - fb * back * s0, yaw=yaw, lean=np.degrees(np.arctan2(np.sum(sp * res["f"], -1), sp[:, 2])) * lean + w * 5 * np.sin(2 * np.pi * 1.07 * ts + seed),
             side=w * 5 * np.sin(2 * np.pi * 0.53 * ts + seed), fyawL=yaw, fyawR=yaw, koL=0.9, koR=-0.9, fpitchL=-15.0, fpitchR=-15.0)
    for sd, sg in (("L", 1), ("R", -1)):
        c["foot" + sd] = P + (fb * 0.17 + lb * 0.20 * sg + sp * 0.02) * s0
        c["hand" + sd + "w"] = res["C"] + (fb * 0.115 + lb * 0.05 * sg - sp * 0.03) * s0; c["w" + sd][:] = 1
        c["elbow" + sd] = np.tile((-0.1, 0.9 * sg, -0.5), (NF, 1))
    return c.set(**kw)


# ------------------------------------------------------------------ actors
_solver = A.Character("solver", 0, 0, 0)
JOINTS = ["P", "C", "S", "H"] + [j + sd for j in ("hip", "knee", "ankle", "sho", "elbow", "hand", "handtgt") for sd in "LR"]


class Actor:
    def __init__(self, name, clip, s=1.0, tint=None, smooth=1.1, vis=(0, DUR), glow=0.5, light=22.0, **acc):
        self.name, self.s, self.tint, self.acc, self.vis, self.glow, self.light = name, s, tint, acc, vis, glow, light
        self.clip = clip.copy()
        if smooth:
            for k in ("P", "lean", "side", "twist", "head_p", "head_y", "head_r", "handL", "handR", "yaw"):
                self.clip[k] = gaussian_filter1d(self.clip[k], smooth, axis=0, mode="nearest")
        self.solve()

    def solve(self):
        c, s = self.clip, self.s
        T = {k: (v / s if k in WORLD else v) for k, v in c.items()}
        T = {k: (v[:, None] if v.ndim == 1 else v) for k, v in T.items()}
        fr = frame(c["yaw"], 0); u = np.tile(Z, (NF, 1)); br = np.sin(2 * np.pi * ts / 3.6)
        P = T["P"].copy(); r = _solver._solve(ts, T, P, fr["f"], fr["l"], u, br)
        need = np.zeros(NF)
        for sd in "LR":                              # planted legs must reach: sink the pelvis
            d = T["foot" + sd] - r["hip" + sd]; hz = np.linalg.norm(d[:, :2], axis=1)
            need = np.maximum(need, (-d[:, 2] - np.sqrt(np.maximum((LEG * 0.992) ** 2 - hz ** 2, 0))) * c["gr"])
        if need.max() > 1e-6:
            from scipy.ndimage import maximum_filter1d
            need = np.maximum(gaussian_filter1d(maximum_filter1d(need, 5), 1.4), need)
            P[:, 2] -= need; r = _solver._solve(ts, T, P, fr["f"], fr["l"], u, br)
        A.Character._calm_joints(r)
        r["T"] = {k: T[k] for k in ("fpitchL", "fpitchR")}
        r["f"], r["l"] = fr["f"], fr["l"]
        self.own = r                                  # the figure at its own size
        self.res = {k: (v * s if k in JOINTS else v) for k, v in r.items() if k != "T"}
        return self

    def __getitem__(self, k):
        return self.res[k]


def splice(a, b, f):
    """from picture f on, actor a is the figure b: a clean change of pose on a camera cut"""
    j = lambda u, v: np.concatenate([u[:f], v[f:]]) if isinstance(u, np.ndarray) and len(u) == NF else u
    a.own = {k: ({q: j(w, b.own[k][q]) for q, w in v.items()} if k == "T" else j(v, b.own[k])) for k, v in a.own.items()}
    a.res = {k: j(v, b.res[k]) for k, v in a.res.items()}; clip = a.clip.copy()
    for k in clip:
        clip[k] = j(clip[k], b.clip[k])
    a.clip = clip
    return a


class Piece:
    """rigid part.  boxes: [(centre, size, material)] in its own space"""
    def __init__(self, name, boxes, home, rel=None, v=(0, 0, 0), axis=(0, 1, 0), spin=0.0, vis=(0, DUR), shake=0.35, path=None, rot0=None, bevel=0.02, rock=0, g=9.8, base=0.0):
        self.name, self.boxes, self.vis, self.bevel, self.rock, self.rel, self.base = name, boxes, vis, bevel, rock, rel, math.radians(base)
        home = np.broadcast_to(np.asarray(home, float), (NF, 3)) if path is None else path
        self.loc = np.array(home); ang = np.zeros(NF); ax = np.asarray(axis, float); ax = ax / np.linalg.norm(ax)
        if boxes is None:
            raise ValueError(name)
        if rel is not None:
            u = np.maximum(ts - rel, 0); i = min(int(np.ceil(rel * FPS)), NF - 1)
            base = np.where((ts >= rel)[:, None], self.loc[i], self.loc)
            amp = 0.012 * np.clip((ts - rel + shake) / max(shake, 1e-3), 0, 1) * (ts < rel)
            jit = np.stack([np.sin(ts * 61 + rel * 7), np.sin(ts * 47 + rel), np.sin(ts * 73 + rel * 3)], -1) * amp[:, None]
            self.loc = base + jit + np.asarray(v, float) * u[:, None] - Z * (0.5 * g * u * u)[:, None]
            ang = spin * u * np.clip(u / 0.25, 0, 1)
        if rot0 is not None:
            ang = ang + rot0
        self.quat = np.concatenate([np.cos(ang / 2)[:, None], np.sin(ang / 2)[:, None] * ax], 1); self.ax, self.ang = ax, ang


def rocks(name, home, rel, rng, k=4, mat="stone", spread=0.5, r=(0.04, 0.11), v=1.6):
    """splinters that burst off when something breaks"""
    out = []
    for j in range(k):
        o = np.asarray(home, float) + rng.uniform(-1, 1, 3) * np.array((spread, 0.6, 0.08))
        q = rng.uniform(*r)
        out.append(Piece(f"{name}_r{j}", [((0, 0, 0), (q, q, q), mat)], o, rel + rng.uniform(0, 0.08), v=(rng.uniform(-v, v), rng.uniform(-v, 0.3 * v), rng.uniform(0, 1.2 * v)),
                         axis=rng.normal(0, 1, 3), spin=rng.uniform(4, 14), vis=(rel, rel + 1.6), shake=0, rock=int(rng.integers(1, 1e6))))
    return out


# ------------------------------------------------------------------ camera, labels and checks in pixels
class Cam:
    def __init__(self, loc, aim, lens):
        self.loc, self.aim, self.lens = np.asarray(loc, float), np.asarray(aim, float), lens
        self.fw = unit(self.aim - self.loc); self.rt = unit(np.cross(self.fw, Z)); self.up = np.cross(self.rt, self.fw)

    def px(self, P):
        v = np.asarray(P, float) - self.loc; d = np.maximum(v @ self.fw, 0.05); k = 960.0 * self.lens / 18.0 / d
        return np.stack([540 + (v @ self.rt) * k, 960 - (v @ self.up) * k, k, d], -1)


class Scene:
    def __init__(self, ep, shots, off=0.0):
        """shots: [(t0, Cam, push)]; off: path of the travelling camera (n, 3)"""
        self.ep, self.actors, self.pieces, self.ropes, self.events, self.off = ep, [], [], [], [], np.broadcast_to(np.asarray(off, float), (NF, 3))
        self.shots = shots; self.grips = []; self.report = []
        self.idx = np.array([max(j for j, q in enumerate(shots) if round(q[0] * FPS) <= f) for f in range(NF)])

    def add(self, *things):
        for t in things:
            (self.actors if isinstance(t, Actor) else self.pieces).append(t)
        return things[0]

    def a(self, name):
        return next(q for q in self.actors if q.name == name)

    def screen(self, P):
        """final-picture pixels of a path (n, 3), with travel and push-in"""
        out = np.zeros((NF, 4)); Q = P - self.off
        for j, (t0, cam, push) in enumerate(self.shots):
            m = self.idx == j; t1 = self.shots[j + 1][0] if j + 1 < len(self.shots) else DUR
            u = sstep((ts[m] - t0) / (t1 - t0)); z = 1 + (push - 1) * u
            q = cam.px(Q[m]); q[:, 0] = 540 + (q[:, 0] - 540) * z; q[:, 1] = 960 + (q[:, 1] - 960) * z; q[:, 2] *= z; out[m] = q
        return out

    def grip(self, name, sd, target, t0, t1, tol=0.02):
        self.grips.append((name, sd, target, t0, t1, tol))

    def check(self, inside=()):
        """pops, slipping grips, bodies in each other, figures leaving the picture"""
        R = []
        for ac in self.actors:
            sx = self.screen(ac["P"])[:, 0]; vis = (ts >= ac.vis[0]) & (ts <= ac.vis[1]) & (np.abs(sx - 540) < 800); r = ac.own
            for t0, _, _ in self.shots[1:]:
                vis &= np.abs(ts - t0) > 0.12
            for j, lim in dict(H=3.6, handL=7, handR=7, elbowL=7, elbowR=7, kneeL=17, kneeR=17, ankleL=13, ankleR=13).items():
                d = np.linalg.norm(np.diff(r[j] - 0, n=2, axis=0), axis=1) * FPS * vis[1:-1]
                i = 0
                while i < len(d):
                    if d[i] > lim:
                        q = i + int(d[i:i + 10].argmax()); R.append(f"{ac.name} {j} jumps {d[q]:.1f} m/s at t={ts[q + 1]:.2f}"); i += 12
                    i += 1
            for sd in "LR":                          # planted feet stay planted
                F, An = ac.clip["foot" + sd], ac.res["ankle" + sd]
                e = np.linalg.norm(F - An, axis=1) * vis * (ac.clip["gr"] > 0.98)
                if e.max() > 0.02:
                    R.append(f"{ac.name} foot{sd} misses the ground by {e.max() * 100:.0f} cm at t={ts[int(e.argmax())]:.2f}")
        for n, sd, tg, t0, t1, tol in self.grips:
            m = (ts >= t0) & (ts <= t1); tg_ = np.broadcast_to(np.asarray(tg, float), (NF, 3)); e = np.linalg.norm(self.a(n)["hand" + sd] - tg_, axis=1) * m
            if e.max() > tol:
                R.append(f"{n} hand{sd} is {e.max() * 100:.1f} cm off its grip at t={ts[int(e.argmax())]:.2f}")
        for i, a in enumerate(self.actors):
            for b in self.actors[i + 1:]:
                m = (ts >= max(a.vis[0], b.vis[0])) & (ts <= min(a.vis[1], b.vis[1]))
                if not m.any():
                    continue
                d = np.where(m, np.linalg.norm(a["H"] - b["H"], axis=1), 9) - A.HEAD_R * (a.s + b.s)
                if d.min() < -0.01:
                    R.append(f"{a.name}/{b.name} heads overlap {-d.min() * 100:.0f} cm at t={ts[int(d.argmin())]:.2f}")
        for n, t0, t1 in inside:
            ac = self.a(n); m = (ts >= t0) & (ts <= t1)
            for j, top in (("H", 1), ("ankleL", 0), ("ankleR", 0), ("handL", 0), ("handR", 0)):
                q = self.screen(ac[j]); rr = q[:, 2] * (A.HEAD_R if top else 0.07) * ac.s
                o = np.maximum.reduce([20 - (q[:, 0] - rr), (q[:, 0] + rr) - 1060, 20 - (q[:, 1] - rr), (q[:, 1] + rr) - 1900]) * m
                if o.max() > 0:
                    R.append(f"{n} {j} leaves the picture by {o.max():.0f} px at t={ts[int(o.argmax())]:.2f}")
        self.report = R
        print("QA:", "\n".join(R) if R else "clean")
        return R

    def clear(self, name, piece, d, spans, cap=0.42, gap=0.012, only=None):
        """keeps a hanging figure outside a prop that does not move: head, trunk and (if asked) legs are
        pushed along d (a unit axis) and the arms follow.  spans: [(t0, t1, legs)]
        only: just the first so many boxes of the prop.  gap: wider where a near edge would hide the head"""
        from scipy.ndimage import maximum_filter1d
        ac = self.a(name); d = np.asarray(d, float); ax = int(np.abs(d).argmax()); sg = d[ax]; o = [i for i in range(3) if i != ax]
        boxes = [(np.asarray(c, float), np.asarray(s, float) / 2) for p in self.pieces if p.name in piece for c, s, m in p.boxes[:only]]
        home = [p.loc for p in self.pieces if p.name in piece for _ in p.boxes[:only]]; vis = [p for p in self.pieces if p.name in piece for _ in p.boxes[:only]]
        seg = [("H", "H", A.HEAD_R, 0), ("P", "C", A.R_TORSO, 0)] + [(a + q, b + q, r, 1) for q in "LR" for a, b, r in (("hip", "knee", A.R_TH), ("knee", "ankle", A.R_SH))]
        total = np.zeros(NF)
        for it in range(3):
            need = np.zeros(NF)
            for a, b_, r, leg in seg:
                on = np.any([(ts >= t0) & (ts <= t1) & bool(not leg or lg) for t0, t1, lg in spans], axis=0)
                for k in ([0] if a == b_ else np.linspace(0, 1, 9)):
                    x = ac[a] * (1 - k) + ac[b_] * k; rr = (r + gap) * ac.s
                    for (c, h), L, p in zip(boxes, home, vis):
                        q = x - L - c; w2 = sum(np.maximum(np.abs(q[:, i]) - h[i], 0) ** 2 for i in o); reach = np.sqrt(np.maximum(rr * rr - w2, 0))
                        push = np.where((reach > 0) & on & (ts >= p.vis[0]) & (ts <= (p.vis[1] if p.rel is None else p.rel)), h[ax] + reach - sg * q[:, ax], 0)
                        need = np.maximum(need, push * (push > 0))
            if need.max() < 0.004:
                break
            need = np.minimum(need, cap); w = np.maximum(gaussian_filter1d(maximum_filter1d(need, 9), 2.6), 0); total += w
            for k in ("P", "footL", "footR"):
                ac.clip[k] = ac.clip[k] + d * (w * (1 - ac.clip["gr"]))[:, None]
            ac.solve(); up = np.zeros(NF)                       # the arms still reach: hang a little higher
            for q in "LR":
                v = ac.clip["hand" + q + "w"] - ac["sho" + q]; far = np.hypot(v[:, 0], v[:, 1]); L = 0.985 * ARM * ac.s
                up = np.maximum(up, (v[:, 2] - np.sqrt(np.maximum(L * L - far ** 2, 0.01))) * (ac.clip["w" + q] > 0.95) * (v[:, 2] > 0) * (total > 0.01))
            up = gaussian_filter1d(maximum_filter1d(np.clip(up, 0, 0.3), 5), 1.6)
            for k in ("P", "footL", "footR"):
                ac.clip[k] = ac.clip[k] + Z * (up * (1 - ac.clip["gr"]))[:, None]
            ac.solve()
        return total

    # -------------------------------------------------------------- motion check without rendering
    def sheet(self, path, times, cols=8, w=270):
        import cv2, char3d_parts as CP
        T = []
        for t in times:
            i = min(int(round(t * FPS)), NF - 1); j = self.idx[i]; cam = self.shots[j][1]; k = w / 1080
            im = np.full((w * 16 // 9, w, 3), (60, 32, 24), np.uint8); D = []
            for p in self.pieces:
                if not p.vis[0] <= ts[i] <= p.vis[1]:
                    continue
                for c, sz, _ in p.boxes:
                    q = np.array([[a, b, e] for a in (-.5, .5) for b in (-.5, .5) for e in (-.5, .5)]) * sz + c
                    q = rot_axis(q, np.tile(Z, (8, 1)), np.full(8, p.base))
                    q = rot_axis(q, np.tile(p.ax, (8, 1)), np.full(8, p.ang[i])) + p.loc[i] - self.off[i]
                    s_ = cam.px(q); D.append((s_[:, 3].mean(), "box", s_[:, :2] * k))
            for ac in self.actors:
                if not ac.vis[0] <= ts[i] <= ac.vis[1]:
                    continue
                J = {q: ac.res[q][i] - self.off[i] for q in JOINTS}; J["Hn"] = J["H"]
                col = (235, 245, 255) if ac.tint is None else tuple(int(255 * min(1, v ** 0.5)) for v in ac.tint[::-1])
                for _, a, b, r1, r2 in CP.PARTS:
                    s_ = cam.px(np.array([J[a], J[b]])); D.append((s_[:, 3].mean(), "cap", s_, (r1 + r2) / 2 * ac.s, col))
                for q, r in (("H", A.HEAD_R), ("handL", A.R_HAND), ("handR", A.R_HAND), ("ankleL", 0.075), ("ankleR", 0.075)):
                    s_ = cam.px(J[q]); D.append((s_[3], "dot", s_, r * ac.s, col))
            for r in self.ropes:
                s_ = cam.px(r["C"][i] - self.off[i]); D.append((s_[:, 3].min(), "rope", s_[:, :2] * k))
            for d in sorted(D, key=lambda q: -q[0]):
                if d[1] == "box":
                    h = cv2.convexHull(d[2].astype(np.float32).reshape(-1, 1, 2)).astype(np.int32); cv2.fillConvexPoly(im, h, (120, 80, 90), cv2.LINE_AA); cv2.polylines(im, [h], True, (200, 150, 120), 1, cv2.LINE_AA)
                elif d[1] == "cap":
                    a, b = (d[2][:, :2] * k).round().astype(int); th = max(int(2 * d[3] * d[2][0, 2] * k), 1)
                    cv2.line(im, tuple(map(int, a)), tuple(map(int, b)), (30, 20, 20), th + 2, cv2.LINE_AA); cv2.line(im, tuple(map(int, a)), tuple(map(int, b)), d[4], th, cv2.LINE_AA)
                elif d[1] == "dot":
                    c = tuple(int(round(v)) for v in d[2][:2] * k); q = max(int(d[3] * d[2][2] * k), 1); cv2.circle(im, c, q + 1, (30, 20, 20), -1, cv2.LINE_AA); cv2.circle(im, c, q, d[4], -1, cv2.LINE_AA)
                else:
                    cv2.polylines(im, [d[2].round().astype(np.int32)], False, (40, 40, 230), 4, cv2.LINE_AA)
            cv2.putText(im, f"{ts[i]:.2f}", (5, 14), 0, 0.45, (0, 255, 255), 1, cv2.LINE_AA); T.append(im)
        T += [np.zeros_like(T[0])] * ((-len(T)) % cols)
        cv2.imwrite(path, np.vstack([np.hstack(T[q:q + cols]) for q in range(0, len(T), cols)]), [1, 88])


# ------------------------------------------------------------------ scarf
def colliders(actors, off=0.0, grow=0.0, extra=()):
    """what cloth may not pass: heads, chests, arms, thighs"""
    import cloth
    sph, cap = [], []
    for ac in actors:
        r, s = ac.res, ac.s
        sph.append(np.concatenate([r["H"], np.full((NF, 1), A.HEAD_R * s + grow)], 1))
        for a, b, q in (("P", "C", A.R_TORSO), ("C", "H", A.R_NECK), ("shoL", "elbowL", A.R_UA), ("elbowL", "handL", A.R_FA), ("shoR", "elbowR", A.R_UA), ("elbowR", "handR", A.R_FA),
                        ("hipL", "kneeL", A.R_TH), ("hipR", "kneeR", A.R_TH)):
            cap.append(np.concatenate([r[a], r[b], np.full((NF, 1), q * s + grow)], 1))
    for t0, t1, c in extra:                          # an edge the cloth lies over, only from t0 to t1
        cap.append(np.where(((ts >= t0) & (ts <= t1))[:, None], np.asarray(c, float), np.array([0, 0, -1e4, 0, 0, -1e4 - 1, 0.01])))
    return cloth.Colliders(np.stack(sph, 1), np.stack(cap, 1), ground=-1e6)


def scarf(actor, wind, others=(), tail=24, seg=0.045, side=-1.0, free=None, half_w=0.052, half_t=0.013, extra_pins=None, settle=30):
    """one knitted band: once round the neck, then a long tail in the wind.
    side: which shoulder the tail leaves from (-1 = the figure's right).  extra_pins(i) -> [(node, point, weight)]"""
    import cloth
    r, s = actor.res, actor.s; nl = 15; th = np.linspace(0, 2 * np.pi * 1.08, nl) + (math.pi / 2 * side) + 0.35
    base = r["C"] + r["sp"] * 0.068 * s; R0 = 0.103 * s
    loop = np.stack([base + (r["fb"] * math.cos(a) + r["lb"] * math.sin(a)) * R0 - r["sp"] * (0.012 * s * math.cos(a) + 0.022 * s * (k / nl)) for k, a in enumerate(th)], 1)
    seg0 = np.linalg.norm(np.diff(loop[0], axis=0), axis=1).mean(); N = nl + tail
    d0 = np.array([0, 0, -1.0]); X0 = np.concatenate([loop[0], loop[0, -1] + d0 * seg * np.arange(1, tail + 1)[:, None] + unit(loop[0, -1] - base[0]) * 0.05])
    pins = lambda i: [(k, loop[i, k], 1.0) for k in range(nl)] + (extra_pins(i) if extra_pins else [])
    coll = colliders([actor, *others])
    sg = np.r_[np.full(nl - 1, seg0), np.full(tail, seg)]
    C = _strand(X0, coll, pins, wind, sg, nl, settle)
    return _skin(C, coll, half_w * s, half_t * s, unit(np.concatenate([loop[0] - base[0], np.tile(loop[0, -1] - base[0], (tail, 1))])), sg.sum())


def rope(p0, p1, actors, wind, length, n=34, half_w=0.05, half_t=0.013, slack_end=None, extra=()):
    """a scarf held between two hands (paths p0, p1); p1 may be None = free end; w1(t) weight"""
    seg = length / (n - 1); w1 = slack_end if slack_end is not None else np.ones(NF)
    X0 = p0[0] + (np.asarray(p1[0]) - p0[0]) * np.linspace(0, 1, n)[:, None] if p1 is not None else p0[0] - Z * seg * np.arange(n)[:, None]
    pins = lambda i: [(0, p0[i], 1.0)] + ([(n - 1, p1[i], float(w1[i]))] if p1 is not None and w1[i] > 0 else [])
    coll = colliders(actors, extra=extra); sg = np.full(n - 1, seg)
    C = _strand(X0, coll, pins, wind, sg, 0, 30)
    return _skin(C, coll, half_w, half_t, np.tile([0.0, -1.0, 0.0], (n, 1)), length)


def _strand(X0, coll, pins, wind, sg, nl, settle):
    import cloth
    return cloth.simulate(ts, X0, coll, pins, lambda i: None, wind, sg[-1], r_node=0.016, sub=8, iters=5, drag=2.4, bend=0.06, self_d=0.02, preroll=settle, pre_springs=None)[0]


def _skin(C, coll, half_w, half_t, n0, length):
    import cloth
    C = gaussian_filter1d(C, 0.8, axis=0, mode="nearest"); up = 2
    Cu = cloth.catmull(C, up); n0u = np.repeat(n0, up, 0)[:Cu.shape[1]]
    fn = lambda f: (coll.sph[f], coll.cap[f])
    Nb = cloth.band_frames(Cu, fn, n0u)
    return dict(C=C, V=cloth.ribbon(Cu, Nb, half_w, half_t, 10, fn), length=length)
