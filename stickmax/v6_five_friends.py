"""Video 5 - HE HAD 5 FRIENDS.  THEN IT RAINED.
A glowing man stands with his five friends.  Lightning strikes, the rain comes down
and his light goes out.  One by one, on the beat, they leave: 5, 4, 3, 2, 1, 0.
He sits down alone.  The last one to go comes back with an umbrella and stays.

Same street, bench, characters and umbrella as "Pass it on" (v4).
usage: python v6_five_friends.py          -> out/v6/v6.blend + shots.json + post.json
"""
import sys, os, json, math
import numpy as np
import bpy
from mathutils import Vector
from scipy.ndimage import gaussian_filter1d
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from bl import *
import set3d as S, anim as A, char3d as C
import props_v4 as U

OUT = os.path.join(HERE, "out", "v6")
os.makedirs(OUT, exist_ok=True)
FPS = A.FPS
NF = 798
DUR = NF / FPS                        # 26.6 s, ends on a beat
ts = np.arange(NF) / FPS
frames = np.arange(NF) + 1
g = S.SW
Z = np.array([0, 0, 1.0])
BEAT = 60.0 / 128.0


def bt(k):
    """video time of beat k of the song part that starts at 96.0 s of the loop"""
    return 0.35175 + k * BEAT


T_STRIKE = 3.3                        # the song drops into silence: lightning, his light goes out
LEAVE = dict(dee=bt(11), cal=bt(14), eli=bt(17), ben=bt(20), ana=bt(24.5))
T_ZERO = bt(26)
T_ALONE = bt(29)                      # second silence of the song
T_GROOVE = bt(33)
T_OVER0, T_OVER1 = 20.60, 21.25       # the umbrella moves over him
T_IGN = bt(45)                        # 21.445: his heart starts again
T_SIT = bt(48)                        # she sits down beside him

BUS_X = 4.0
BX, BY = 10.0, 1.15
SEAT_Z = g + 0.40 + 0.02
PEL_Y = BY + 0.03
PEL_H = SEAT_Z + 0.085 - g
FEET_Y = BY - 0.47
MX, AX = 9.72, 10.38                  # where the two end up on the bench

def yaw_to(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))


# ------------------------------------------------------------------ helpers
def stand(ch, t, x, y, yaw, width=0.1, lean=3.0):
    ch.key(t, root=[x, y], yaw=yaw, hip_h=A.STAND_H, lean=lean, side=0, twist=0, hip_off=[0, 0, 0])
    ch.feet_at(t, x, y, yaw, width=width)


HUG = dict(handL=[0.13, -0.10, -0.17], handR=[0.15, 0.12, -0.21], elbowL=[0.2, 0.7, -0.6], elbowR=[0.2, -0.7, -0.6])
REST = dict(handL=[0.02, 0.17, -0.56], handR=[0.02, -0.17, -0.56], elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
KNEES = dict(handL=[0.36, 0.15, -0.36], handR=[0.36, -0.15, -0.36], elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])


def cold(ch, t, lean=12.0, head_p=22.0, head_y=0.0):
    ch.key(t, lean=lean, head_p=head_p, head_y=head_y, **HUG)


SHIVERS = []


def shiver(*a, **k):
    """queued, applied after all posing: it keys the hands on every frame, so
    any hand key set later inside its window would pop for a single frame"""
    k["amp"] = 0.6 * k.get("amp", 1.0)
    SHIVERS.append((a, k))


def unwrap_feet(c):
    """foot yaw keys -> one continuous angle.  (walk() restarts a step from the
    wrapped heading; the interpolation then spun a planted foot by 360 deg.)"""
    for sd in "LR":
        k = c.T["fyaw" + sd].k
        tk = sorted(k)
        v = np.degrees(np.unwrap(np.radians([k[t][0] for t in tk])))
        for t, a in zip(tk, v):
            k[t] = np.array([a])


def foot_step(ch, sd, t_lift, t_land, tgt_xy, yaw, lift=0.045, sense=0):
    nm = "foot" + sd
    src = ch.T[nm].at(t_lift).copy()
    y0 = ch.T["fyaw" + sd].at(t_lift)[0]
    gz = ch.T["ground"].at(t_lift)[0]
    tgt = np.r_[tgt_xy, gz + A.ANK]
    n = max(4, int((t_land - t_lift) * FPS))
    tt = np.linspace(t_lift, t_land, n + 1)
    uu = (tt - t_lift) / (t_land - t_lift)
    hz = A.sstep(np.clip((uu - 0.06) / 0.84, 0, 1) ** 0.9)
    pos = src[None] + (tgt - src)[None] * hz[:, None]
    pos[:, 2] += lift * np.sin(np.pi * np.clip(uu, 0, 1) ** 0.8) ** 1.3
    dy = (yaw - y0 + 180) % 360 - 180
    if sense and dy * sense < -90:           # turn the same way round as the body
        dy += 360 * sense
    fy = y0 + dy * A.sstep(uu)
    for k in (nm, "fyaw" + sd, "fpitch" + sd):
        ch.T[k].clear(t_lift, t_land + 0.05)
    ch.T[nm].key(t_lift - 1e-3, src)
    ch.T[nm].dense(tt, pos)
    ch.T[nm].key(t_land + 0.05, tgt)
    ch.T["fyaw" + sd].key(t_lift - 1e-3, y0)
    ch.T["fyaw" + sd].dense(tt, fy)
    ch.T["fyaw" + sd].key(t_land + 0.05, yaw)
    ch.T["fpitch" + sd].key(t_lift - 1e-3, 0.0)
    ch.T["fpitch" + sd].key(t_land + 0.05, 0.0)
    ch.events.append(("step", float(t_land), sd))


def pivot(ch, t0, t1, yaw1, width=0.1, direction=None, maxstep=60.0):
    """turn on the spot with small stepping feet (no foot ever slides)."""
    x, y = ch.T["root"].at(t0)
    yaw0 = ch.T["yaw"].at(t0)[0]
    d = ((yaw1 - yaw0 + 180) % 360) - 180
    if direction is not None and np.sign(d) != direction and abs(d) > 1:
        d = d - 360 * np.sign(d)
    n = int(math.ceil(abs(d) / maxstep))
    n = max(n, 1)
    fr = [(k + 1) / n for k in range(n)] + [1.0]
    side = "L" if d > 0 else "R"
    dt = (t1 - t0) / (len(fr) + 0.4)
    for k, f in enumerate(fr):
        yk = yaw0 + d * f
        ya = math.radians(yk)
        lv = np.array([-math.sin(ya), math.cos(ya)])
        off = width if side == "L" else -width
        tl = t0 + k * dt
        foot_step(ch, side, tl, tl + dt * 1.25, np.array([x, y]) + lv * off, yk, sense=np.sign(d))
        side = "R" if side == "L" else "L"
    tt = np.linspace(t0, t1, 16)
    ch.T["yaw"].clear(t0 + 1e-4, t1)
    ch.T["yaw"].key(t0, yaw0)
    ch.T["yaw"].dense(tt, yaw0 + d * A.sstep((tt - t0) / (t1 - t0)))
    ch.T["yaw"].key(t1 + 0.3, yaw0 + d)
    ch.key(t0, root=[x, y]); ch.key(t1 + 0.3, root=[x, y])


def look(ch, t, target, extra_p=0.0, extra_y=0.0, roll=0.0):
    a, p = A.look_angles(ch, t, target)
    ch.key(t, head_y=float(np.clip(a + extra_y, -80, 80)), head_p=float(np.clip(p + extra_p, -40, 45)), head_r=roll)


def head_pos(ch, t):
    x, y = ch.T["root"].at(t)
    z = ch.T["ground"].at(t)[0] + ch.T["hip_h"].at(t)[0] + A.LS + A.NECK
    return np.array([x, y, z])



# ------------------------------------------------------------------ characters: a tight row, arms round each other
NAMES = ["max", "ana", "ben", "cal", "dee", "eli"]
POS = dict(max=(MX, 0.58), ana=(10.15, 0.76), ben=(9.29, 0.76), cal=(8.88, 0.51), eli=(10.54, 0.52), dee=(10.93, 0.76))
YAW0 = dict(max=-90.0, ana=-98.0, ben=-82.0, cal=-72.0, eli=-108.0, dee=-112.0)
ch = {n: A.Character(n, *POS[n], YAW0[n], ground=g, dur=DUR) for n in NAMES}
mx, ana, ben, cal, dee, eli = (ch[n] for n in NAMES)
for n, c in ch.items():
    stand(c, 0.0, *POS[n], YAW0[n])
    c.key(0.0, **REST)

# --- the hook: they bounce together on the beat, the outer ones cheer
for j, (n, c) in enumerate(ch.items()):
    dip = 0.045 if n != "max" else 0.05
    for k in range(-1, 7):
        t_ = bt(k)
        if t_ + BEAT / 2 < 0 or t_ > T_STRIKE:
            continue
        if t_ >= 0:
            c.key(t_, hip_h=A.STAND_H - dip, head_r=(4 if (k + j) % 2 else -4))
        c.key(t_ + BEAT / 2, hip_h=A.STAND_H)
    c.key(0.0, hip_h=A.STAND_H - 0.02)
    c.key(T_STRIKE, hip_h=A.STAND_H, head_r=0)
up = lambda s, z: [0.14, 0.24 * s, z]
for c, sd, s_, ph in ((cal, "R", -1, 0), (dee, "L", 1, 0)):      # the arm on the outside goes up
    for k in range(-1, 7):
        t_ = bt(k)
        if t_ + BEAT / 2 < 0 or t_ > T_STRIKE - 0.1:
            continue
        if t_ >= 0:
            c.key(t_, **{"hand" + sd: up(s_, 0.36 + 0.06 * ph)})
        c.key(t_ + BEAT / 2, **{"hand" + sd: up(s_, 0.52)})
    c.key(0.0, **{"hand" + sd: up(s_, 0.44), "elbow" + sd: [0.1, 0.95 * s_, -0.1]})
    c.key(T_STRIKE, **{"hand" + sd: up(s_, 0.46)})
    c.key(T_STRIKE + 0.55, **{"hand" + sd: REST["hand" + sd], "elbow" + sd: REST["elbow" + sd]})
mx.key(0.0, head_y=-16, head_p=-2)
mx.key(1.2, head_y=20, head_p=-4)
mx.key(2.4, head_y=-14, head_p=-4)
mx.key(T_STRIKE, head_y=-4, head_p=-4, **REST)
mx.key(T_STRIKE + 0.30, lean=9, head_p=10)
for c, y_ in ((ana, -24), (ben, 24), (cal, 20), (dee, -20), (eli, -22)):
    c.key(0.0, head_y=y_ * 0.4, head_p=-2)
    c.key(1.6, head_y=y_, head_p=0)
    c.key(T_STRIKE, head_y=y_ * 0.5, head_p=-2)

# --- the strike: his light goes out, he folds, they all look at him
cold(mx, 4.45, lean=13, head_p=24, head_y=0)
cold(mx, 7.0, lean=15, head_p=28, head_y=8)
cold(mx, 9.0, lean=15, head_p=28, head_y=-6)
for n in ("ana", "ben", "cal", "dee", "eli"):
    c = ch[n]
    c.key(T_STRIKE + 0.22, lean=-5)
    look(c, T_STRIKE + 0.75, head_pos(mx, 4.2) + [0, 0, -0.12])
    c.key(T_STRIKE + 0.9, lean=2)
    look(c, LEAVE[n] - 0.35, head_pos(mx, 4.2) + [0, 0, -0.12])


def leave(n, side, path, turn=0.55, speed=1.32, lift=0.09):
    """looks away, turns and walks out of his life"""
    c = ch[n]; t0 = LEAVE[n]
    yaw = 0.0 if side > 0 else 180.0
    c.key(t0 - 0.05, head_r=0)
    c.key(t0 + 0.25, head_y=float(np.clip(((yaw - YAW0[n] + 180) % 360 - 180) * 0.45, -60, 60)), head_p=4)
    pivot(c, t0, t0 + turn, yaw, direction=(1 if side > 0 else -1), maxstep=95.0)
    c.key(t0 + turn + 0.35, head_y=0, head_p=6)
    d = sum(np.linalg.norm(np.subtract(path[k + 1], path[k])) for k in range(len(path) - 1))
    t1 = t0 + turn + 0.02 + d / speed
    c.walk(t0 + turn + 0.02, t1, path, first=("R" if side > 0 else "L"), end_yaw=yaw, lift=lift, arm_swing=16.0, settle=0.3)
    return t1


leave("dee", 1, [POS["dee"], (11.9, 0.42), (17.6, 0.36)])
leave("cal", -1, [POS["cal"], (8.1, 0.30), (2.6, 0.30)])
leave("eli", 1, [POS["eli"], (11.4, 0.34), (17.0, 0.34)])
leave("ben", -1, [POS["ben"], (8.55, 0.36), (3.2, 0.30)])
# the last one: he looks up at her, reaches after her, she goes too
look(mx, 10.7, head_pos(ana, 10.7), extra_p=-2)
mx.key(10.7, lean=8, **HUG)
look(ana, 10.6, head_pos(mx, 10.6) + [0, 0, -0.05])
T_ANA_OFF = leave("ana", 1, [POS["ana"], (10.9, 0.44), (14.3, 0.36)], speed=1.40)
mx.key(11.75, handL=HUG["handL"], elbowL=HUG["elbowL"])
mx.key(12.45, handL=[0.20, 0.44, -0.02], elbowL=[-0.2, 0.7, -0.6], lean=6, head_y=52, head_p=2, twist=14)
mx.key(13.1, handL=[0.18, 0.42, -0.06], elbowL=[-0.2, 0.7, -0.6], lean=7, head_y=56, head_p=6, twist=14)
mx.key(13.95, lean=10, head_y=20, head_p=20, twist=0, handL=REST["handL"], elbowL=REST["elbowL"], handR=REST["handR"], elbowR=REST["elbowR"])
# he sinks onto the bench in the silence
mx.key(14.15, root=list(POS["max"]), hip_h=A.STAND_H, lean=10)
mx.key(14.65, lean=32, root=[MX, PEL_Y - 0.22], hip_h=PEL_H + 0.06, head_y=0)
mx.key(15.20, lean=12, root=[MX, PEL_Y], hip_h=PEL_H, head_p=24, **KNEES)
cold(mx, 16.3, lean=16, head_p=30, head_y=-3)
cold(mx, 20.6, lean=18, head_p=31, head_y=0)
shiver(mx, 4.4, 10.4, amp=0.9, seed=21)
shiver(mx, 16.0, 20.9, amp=0.9, seed=22)
# the rain stops hitting him: he looks up at the umbrella, then at her
mx.key(20.95, head_p=28, head_y=0)
mx.key(21.45, head_p=-20, head_y=14, lean=12)
mx.key(22.10, head_p=-6, head_y=44, lean=8, **KNEES)
mx.key(23.6, head_p=-3, head_y=38, head_r=4, lean=6)
mx.key(24.3, side=0)
mx.key(25.3, head_p=3, head_y=14, head_r=8, lean=6, side=3)
mx.key(DUR, head_p=3, head_y=10, head_r=9, lean=6, side=3.5)

# --- she runs back with an umbrella and stays
T_BACK = 17.05
ana.T["root"].clear(T_ANA_OFF + 0.4, DUR)
pivot(ana, 16.2, 16.95, 180.0, direction=1, maxstep=95.0)
ana.walk(T_BACK, 20.50, [(14.3, 0.36), (13.4, 0.32), (11.3, 0.38), (AX, FEET_Y - 0.02)], first="L", end_yaw=yaw_to((AX, FEET_Y), (MX, 1.0)),
         lift=0.10, arm_swing=14.0, settle=0.3)
ana.key(18.4, head_y=0, head_p=2)
look(ana, 20.3, np.array([MX, 1.0, 1.30]))
ana.key(21.3, lean=8)
look(ana, 21.8, np.array([MX, 0.98, 1.42]))
look(ana, T_SIT - 0.1, np.array([MX, 0.98, 1.42]))
pivot(ana, T_SIT, T_SIT + 0.75, -90.0, width=0.1, direction=1, maxstep=95.0)
t_ = T_SIT + 0.80
ana.key(t_, root=[AX, FEET_Y - 0.02], hip_h=A.STAND_H, lean=6, head_y=-10)
ana.key(t_ + 0.45, lean=30, root=[AX, PEL_Y - 0.22], hip_h=PEL_H + 0.06, head_y=-20)
ana.key(t_ + 0.95, lean=8, root=[AX, PEL_Y], hip_h=PEL_H, head_y=-34, head_p=0, handL=KNEES["handL"], elbowL=KNEES["elbowL"])
ana.key(24.4, side=0)
ana.key(25.4, lean=6, head_y=-14, head_p=3, head_r=-8, side=-3)
ana.key(DUR, lean=6, head_y=-10, head_p=3, head_r=-9, side=-3.5)

# ------------------------------------------------------------------ evaluate: bodies, then hands that touch something
for a_, k_ in SHIVERS:
    A.add_shiver(*a_, **k_)
for c in ch.values():
    unwrap_feet(c)
res = {n: c.evaluate(ts) for n, c in ch.items()}
T = ts


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def ease(x):
    return A.ease(np.clip(x, 0, 1))


def slerpv(a, b, w):
    return unit(a * (1 - w[:, None]) + b * w[:, None])


# ana's right and ben's left hand rest on his shoulders until they go
rM = res["max"]
for c, sd, sg, t_off in ((ana, "R", 1.0, 8.75), (ben, "L", -1.0, LEAVE["ben"] - 0.15)):
    tgt = rM["S"] + rM["lb"] * (0.055 * sg) + rM["sp"] * 0.0 - rM["fb"] * (A.R_TORSO + 0.075)      # round his back
    for i in range(NF):
        if T[i] <= t_off + 0.5:
            c.T["hand" + sd + "w"].key(T[i], tgt[i])
    c.key(0.0, **{"w" + sd: 1.0, "elbow" + sd: [-0.35, 0.55 * -sg, -0.6]})
    c.key(t_off, **{"w" + sd: 1.0})
    c.key(t_off + 0.40, **{"w" + sd: 0.0, "hand" + sd: [0.06, 0.18 * -sg, -0.50]})

# the umbrella: in her right hand from the moment she is back
rA = res["ana"]
carry_h = rA["S"] + rA["f"] * 0.30 - rA["l"] * 0.06 - Z * 0.13
carry_u = unit(Z[None] + rA["f"] * 0.07 - rA["l"] * 0.03)
mh = rM["H"].copy()
shA = rA["S"] - rA["lb"] * A.SHO_W
dv = shA - mh; dv[:, 2] = 0; dv = unit(dv)
i_ref = int(21.4 * FPS)
over_h = np.tile(mh[i_ref] + dv[i_ref] * 0.36, (NF, 1)); over_h[:, 2] = rA["S"][i_ref, 2] + 0.06
over_u = np.tile(unit(Z - dv[i_ref] * 0.30), (NF, 1))
mid_h = np.tile(np.array([(MX + AX) / 2 + 0.02, PEL_Y - 0.26, g + PEL_H + 0.50]), (NF, 1))
mid_u = np.tile(unit(np.array([0.0, 0.05, 1.0])), (NF, 1))
w1 = ease((T - T_OVER0) / (T_OVER1 - T_OVER0))
w2 = ease((T - (T_SIT + 0.25)) / 1.35)
G = carry_h * (1 - w1[:, None]) + over_h * w1[:, None]
UU = slerpv(carry_u, over_u, w1)
G = G * (1 - w2[:, None]) + mid_h * w2[:, None]
UU = slerpv(UU, mid_u, w2)
G = gaussian_filter1d(G, 1.2, axis=0, mode="nearest")
UU = unit(gaussian_filter1d(UU, 1.2, axis=0, mode="nearest"))
psi = np.unwrap(np.arctan2(-rA["f"][:, 1], -rA["f"][:, 0]))
psi = gaussian_filter1d(psi, 7.0, mode="nearest")
HOOK = np.stack([np.cos(psi), np.sin(psi), np.zeros(NF)], -1)
HOOK = unit(HOOK - np.sum(HOOK * UU, -1, keepdims=True) * UU)
T_HAVE = 15.9                          # out of sight until then
for i in range(NF):
    if T[i] >= T_HAVE - 0.5:
        ana.T["handRw"].key(T[i], G[i].copy())
ana.key(T_HAVE - 0.45, wR=0.0)
ana.key(T_HAVE, wR=1.0, elbowR=[-0.15, -0.75, -0.55])
ana.key(DUR, wR=1.0)
G[T < T_HAVE] = [18.0, 0.4, -6.0]

res = {n: c.evaluate(ts) for n, c in ch.items()}
report = []
for n, c in ch.items():
    report += A.qa(c, res[n], ts)
m = T >= T_HAVE + 0.1
err = np.linalg.norm(res["ana"]["handR"][m] - G[m], axis=1)
if err.max() > 0.002:
    report.append(f"ana's hand is off the umbrella by {err.max()*100:.1f} cm at t={T[m][int(err.argmax())]:.2f}")
SEEN = dict(max=[(0, DUR)], ana=[(0, 14.0), (18.1, DUR)], ben=[(0, 12.4)], cal=[(0, 9.3)], dee=[(0, 7.9)], eli=[(0, 10.4)])
for n in NAMES:
    r = res[n]
    vis = np.zeros(NF, bool)
    for a_, b_ in SEEN[n]:
        vis |= (T >= a_) & (T <= b_)
    for j in ("handL", "handR", "elbowL", "elbowR", "kneeL", "kneeR", "ankleL", "ankleR", "H"):
        dv_ = np.linalg.norm(np.diff(r[j], n=2, axis=0), axis=1) * FPS * vis[1:-1]
        lim = dict(H=2.2, knee=5.5, ankl=4.8, elbo=3.0, hand=2.6)[j[:4] if j != "H" else "H"]
        i = 0
        while i < len(dv_):
            if dv_[i] > lim:
                q_ = i + int(dv_[i:i + 10].argmax())
                report.append(f"{n} {j} pops {dv_[q_]:.1f} m/s at t={T[q_ + 1]:.2f}"); i += 10
            i += 1
    for sd in "LR":
        ca = np.where(vis, np.sum(r["ffwd" + sd] * r["f"], -1), 1.0)
        if ca.min() < -0.35:
            report.append(f"{n} foot{sd} points {math.degrees(math.acos(max(-1, ca.min()))):.0f} deg off the body at t={T[int(ca.argmin())]:.2f}")
CP = U.canopy_points(8, 32)
SHAFT = np.array([[0, 0, z] for z in np.linspace(-0.12, U.Z_TOP, 14)])


def umb_world(pts):
    xax = HOOK; yax = np.cross(UU, xax)
    return G[:, None, :] + (xax[:, None, :] * pts[None, :, 0:1] + yax[:, None, :] * pts[None, :, 1:2] + UU[:, None, :] * pts[None, :, 2:3])


CPW, SHW = umb_world(CP), umb_world(SHAFT)
for n in NAMES:
    r = res[n]
    for part, cen, rad in (("head", r["H"], A.HEAD_R + 0.04), ("chest", r["C"], A.R_TORSO + 0.05)):
        d1 = np.linalg.norm(CPW - cen[:, None, :], axis=2).min(1)
        d2 = np.linalg.norm(SHW - cen[:, None, :], axis=2).min(1)
        bad = (d1 < rad) | (d2 < rad - 0.02)
        if bad.any():
            i = int(np.argmin(np.minimum(d1, d2 + 0.02)))
            report.append(f"umbrella touches {n} {part} at t={T[i]:.2f} (canopy {d1[i]:.3f}, shaft {d2[i]:.3f})")
for a_ in range(6):
    for b_ in range(a_ + 1, 6):
        ra, rb = res[NAMES[a_]], res[NAMES[b_]]
        d = np.linalg.norm(ra["C"][:, :2] - rb["C"][:, :2], axis=1)
        dh = np.linalg.norm(ra["H"] - rb["H"], axis=1)
        if d.min() < 0.40 or dh.min() < 2 * A.HEAD_R + 0.02:
            i = int(min(range(NF), key=lambda q: min(d[q] - 0.40, dh[q] - 0.42)))
            report.append(f"{NAMES[a_]}-{NAMES[b_]}: chests {d[i]:.2f} m, heads {dh[i]:.2f} m apart at t={T[i]:.2f}")
print("QA:", "\n".join(report) if report else "clean")
if "--qa" in sys.argv:
    sys.exit()

# ------------------------------------------------------------------ build scene
reset()
sb = S.SetBuilder(3)
S.make_materials()
sb.street()
x = -42.0 + 4.0
i_ = 0
nums = iter(range(3, 99, 2))
bricks = ["brick_red", "brick_brown", "brick_red", "brick_dark"]
while x < 46.0:
    sb.house(x, 6.0, bricks[i_ % 4], door_bay=(0 if i_ % 2 == 0 else 2), number=next(nums))
    x += 6.0
    i_ += 1
for lx in np.arange(-36, 40, 13.0) + 4.0:
    sb.street_lamp(lx)
sb.bus_stop(BUS_X)
sb.bench(BX, BY, seat=0.40)
# shop-sign colour spilling over the house fronts: magenta from the left, cyan from the right
for px, py, pz, col, en in ((7.4, 1.9, 2.6, (1.0, 0.16, 0.55), 190.0), (12.7, 1.9, 2.6, (0.10, 0.62, 1.0), 210.0), (10.0, 2.2, 4.4, (0.55, 0.20, 1.0), 120.0)):
    sb.lights.append(((px, py, pz), col, en, 0.35))
for txt, dx, mat, col in S.NEONS:
    sb.neon(txt, (4.0 + dx, S.YF + 0.08, 0.98), 0.26, mat, col, energy=30.0)
objs = sb.build()
for o in bpy.data.objects:                 # the colour wash itself must not show up as a disc in the puddles
    if o.type == "LIGHT" and any((o.location - Vector(p)).length < 0.01 for p in ((7.4, 1.9, 2.6), (12.7, 1.9, 2.6), (10.0, 2.2, 4.4))):
        o.visible_glossy = False; o.visible_camera = False; print("wash", o.name)
world = S.sky("storm")
moon = S.moon(strength=0.45, color=(0.42, 0.62, 1.0))
sc = S.render_setup(spp=16)
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, NF


ACC = {"ana": dict(bun=True), "ben": dict(cap=True)}
BN = {n: "he_" + n for n in NAMES}
bodies = {n: C.Body(BN[n], grey=C.COLD, white=C.WARM, **ACC.get(n, {})) for n in NAMES}
for n, b in bodies.items():
    b.bake(res[n], frames)
umb = U.build("scarf_umb", collection("Props"))
q = C.quat_frame(HOOK, UU, forward_axis="X")
for o in umb.values():
    C.key_object(o, frames, G, q)


def F(t):
    return int(round(t * FPS)) + 1


# his light flickers, dies, and starts again under the umbrella
S0 = T_STRIKE
FL = [(0, 1.0), (S0 - 0.034, 1.0), (S0 + 0.034, 0.12), (S0 + 0.13, 0.85), (S0 + 0.23, 0.10), (S0 + 0.37, 0.55), (S0 + 0.60, 0.05), (S0 + 0.75, 0.0)]
for n in NAMES:
    b = bodies[n]
    b.key_material(1, alive=1.0, glow=0.55 if n == "max" else 0.42, heart=30.0)
for t_, a_ in FL:
    bodies["max"].key_material(F(t_), alive=a_, glow=0.55 * a_, heart=30.0 * a_)
for t_, al, gl, he in ((T_IGN - 0.05, 0.0, 0.0, 0.0), (T_IGN, 0.06, 0.05, 46.0), (T_IGN + 0.35, 0.22, 0.12, 34.0), (T_IGN + 1.2, 1.0, 0.58, 30.0)):
    bodies["max"].key_material(F(t_), alive=al, glow=gl, heart=he)
glow_lights = []
for n in NAMES:
    if n == "max":
        gk = [(t_, 30 * a_) for t_, a_ in FL] + [(T_IGN - 0.05, 0), (T_IGN + 1.2, 30)]
        hk = [(t_, 6 * a_) for t_, a_ in FL] + [(T_IGN - 0.05, 0), (T_IGN, 9.0), (T_IGN + 1.2, 6)]
    else:
        gk, hk = [(0, 15), (T_STRIKE + 2, 15), (13.9, 15), (16.0, 28)], [(0, 6)]
    r = res[n]
    for nm, col, soft, off, keys in (("glow_", (1.0, 0.80, 0.56), 0.25, r["P"] + r["sp"] * 0.35 + r["fb"] * 0.25, gk),
                                     ("heartL_", (1.0, 0.08, 0.1), 0.05, r["P"] + r["sp"] * (A.LS * 0.7) + r["fb"] * 0.2, hk)):
        ld = bpy.data.lights.new(nm + BN[n], "POINT"); ld.color = col; ld.shadow_soft_size = soft
        lo = bpy.data.objects.new(nm + BN[n], ld); collection("Char_" + BN[n]).objects.link(lo)
        C.key_object(lo, frames, off, np.tile([1.0, 0, 0, 0], (NF, 1)))
        for t_, e in keys:
            ld.energy = e; ld.keyframe_insert("energy", frame=F(t_))
        glow_lights.append(lo)

# ------------------------------------------------------------------ cameras: auto-framed
VS = 18.0                 # half sensor height (portrait, sensor fit AUTO -> vertical 36 mm)
ASPECT = 720 / 1280


def body_pts(n, i, full=True):
    r = res[n]
    top = 0.27 + {"ana": 0.07, "ben": 0.10}.get(n, 0.0)      # headroom incl. bun / cap
    pts = [r["H"][i] + Z * top, r["H"][i] - Z * A.HEAD_R, r["H"][i] + [0.33, 0, 0],
           r["H"][i] - [0.33, 0, 0], r["H"][i] + [0, 0.3, 0], r["H"][i] - [0, 0.3, 0], r["handL"][i], r["handR"][i], r["C"][i]]
    if full:
        pts += [r["ankleL"][i] - Z * 0.07, r["ankleR"][i] - Z * 0.07, r["kneeL"][i], r["kneeR"][i]]
    else:
        pts += [r["P"][i]]
    return pts


def umb_pts(i):
    return list(CPW[i, ::5])


def frame_cam(name, t0, t1, az, el, lens, subjects, aim=None, push=1.05, margin=0.07, dmin=1.2, ybias=0.0,
              fstop=2.4, extra=(), late=()):
    """place a static camera looking from azimuth az / elevation el (deg) so
    every point of the subjects stays inside the frame (incl. push-in)."""
    i0, i1 = int(t0 * FPS), min(int(t1 * FPS), NF - 1)
    P = []
    for i in range(i0, i1 + 1, 2):
        for sbj in subjects:
            if sbj == "umb":
                P += umb_pts(i)
            elif sbj.endswith("+"):
                P += body_pts(sbj[:-1], i, full=False)
            else:
                P += body_pts(sbj, i)
        for e in extra:
            P.append(np.asarray(e, float))
        for sbj, ta in late:                 # subjects that only matter from time ta on
            if T[i] >= ta:
                P += umb_pts(i) if sbj == "umb" else body_pts(sbj.rstrip("+"), i, full=not sbj.endswith("+"))
    P = np.array(P)
    lo, hi = P.min(0), P.max(0)
    c = (lo + hi) / 2 if aim is None else np.asarray(aim, float)
    d = np.array([math.cos(math.radians(el)) * math.cos(math.radians(az)),
                  math.cos(math.radians(el)) * math.sin(math.radians(az)), math.sin(math.radians(el))])
    tv = VS / lens; th = tv * ASPECT
    lim = (1 - margin) / push

    def fits(D):
        cam = c + d * D
        fw = -d; rt = np.cross(fw, Z); rt /= np.linalg.norm(rt); up = np.cross(rt, fw)
        v = P - cam
        zc = v @ fw
        if (zc < 0.3).any():
            return False
        xn = (v @ rt) / zc / th
        yn = (v @ up) / zc / tv - ybias
        return (np.abs(xn) <= lim).all() and (np.abs(yn) <= lim).all()
    D = dmin
    while not fits(D) and D < 40:
        D += 0.02
    loc = c + d * D
    # vertical recentre: shift the aim so the subject's extent is centred (+ybias)
    cd = bpy.data.cameras.new(name); cd.lens = lens
    co = bpy.data.objects.new(name, cd); sc.collection.objects.link(co)
    co.location = Vector(loc)
    look_at(co, Vector(c))
    cd.dof.use_dof = True
    cd.dof.focus_distance = float(D)
    cd.dof.aperture_fstop = fstop
    cd.clip_start = 0.05
    return co, D



REC = ["set_ground", "set_bench", "set_stoop", "set_iron", "set_lamp"]
ALL = ["max", "ana", "ben", "cal", "dee", "eli"]
SHOT_LIST = [
    ("s01_hook", 0.0, (-90, -1, 34, ALL, dict(fstop=3.2, margin=0.015, aim=(9.92, 0.62, 1.52))), 1.07),
    ("s02_strike", T_STRIKE, (-84, 0, 50, ["max+"], dict(fstop=1.8, margin=0.10)), 1.07),
    ("s03_two", bt(10), (-100, 4, 32, ["max", "ana", "ben", "eli"], dict(fstop=2.8, margin=0.06)), 1.04),
    ("s04_eli", bt(16.5), (-38, 2, 32, ["max", "ana", "ben"], dict(fstop=2.4, margin=0.10)), 1.05),
    ("s05_ben", bt(19.5), (-140, 2, 32, ["max", "ana"], dict(fstop=2.4, margin=0.14)), 1.05),
    ("s06_ana", bt(23.5), (-96, 1, 40, ["max"], dict(fstop=2.2, margin=0.03, aim=(10.0, 0.6, 1.26), extra=[(10.45, 0.6, 1.0)])), 1.04),      # headroom for the counter
    ("s07_alone", T_ALONE, (-112, 12, 30, ["max"], dict(fstop=3.2, margin=0.10, dmin=3.9)), 1.07),
    ("s08_cold", T_GROOVE, (-92, 1, 50, ["max+"], dict(fstop=1.8, margin=0.10)), 1.08),
    ("s09_back", bt(38), (-132, 3, 32, ["max"], dict(fstop=2.8, margin=0.08, late=[("ana", 19.9), ("umb", 19.9)])), 1.04),
    ("s10_over", bt(43.5), (-88, 2, 38, ["max+", "ana+", "umb"], dict(fstop=2.0, margin=0.05)), 1.06),
    ("s11_stay", bt(49.5), (-90, 4, 32, ["max", "umb"], dict(fstop=3.2, margin=0.05, late=[("ana", 24.4)], extra=[(10.05, 0.9, g + 2.72)])), 1.04),
]
SHOTS = []
for k, (nm, t0, (az, el, lens, subj, kw), push) in enumerate(SHOT_LIST):
    t1 = SHOT_LIST[k + 1][1] if k + 1 < len(SHOT_LIST) else DUR
    co, D = frame_cam("c" + nm.split("_")[0][1:], t0, t1, az, el, lens, subj, push=push, **kw)
    SHOTS.append(dict(name=nm, t0=round(t0, 4), t1=round(t1, 4), cam=co, push=push, receivers=REC))
    print(f"{nm:11s} {t0:6.2f}-{t1:6.2f}  dist {D:.2f}  cam {tuple(round(v, 2) for v in co.location)}")
for s in SHOTS:
    mk = sc.timeline_markers.new(s["name"], frame=F(s["t0"])); mk.camera = s["cam"]
sc.camera = SHOTS[0]["cam"]
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "v6.blend"))
chars = sorted(o.name for n in bodies for o in bodies[n].objs.values()) + sorted(o.name for o in umb.values())
meta = dict(fps=FPS, dur=DUR, nf=NF, sun=[DUR + 10, DUR + 20],
            shots=[{k: (v.name if k == "cam" else v) for k, v in s.items()} for s in SHOTS],
            chars=chars, glow=[o.name for o in glow_lights],
            events=[(n,) + tuple(e) for n, c in ch.items() for e in c.events],
            heads={n: np.round(res[n]["H"], 4).tolist() for n in NAMES},
            music=dict(offset=96.0, bpm=128.0, strike=T_STRIKE, leave=LEAVE, zero=T_ZERO, alone=T_ALONE,
                       groove=T_GROOVE, over=[T_OVER0, T_OVER1], ignite=T_IGN))
json.dump(meta, open(os.path.join(OUT, "shots.json"), "w"), indent=1)
post = {"title": "He had 5 friends. Then it rained.", "bloom": 0.25, "lightning": [T_STRIKE, 14.0],
        "shake": [T_STRIKE], "rain": [[0, 0], [T_STRIKE - 0.02, 0], [T_STRIKE + 0.2, 1], [21.2, 1], [DUR, 0.6]]}
json.dump(post, open(os.path.join(OUT, "post.json"), "w"), indent=1)
print("saved", NF, "frames")
