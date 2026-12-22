"""Video 4 - KINDNESS ALWAYS COMES BACK.  Opens on the drop: a glowing man
gives his red umbrella to a soaked stranger; the umbrella is passed on five
times down the rainy street; he ends up alone and cold on a bench - until
the last person in the chain brings it back, and everyone stands with him.

usage: python v4_pass_it_on.py            -> out/v4/v4.blend + shots.json + post.json
"""
import sys, os, json, math, time
import numpy as np
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from bl import *
import set3d as S, anim as A, char3d as C
import props_v4 as U

OUT = os.path.join(HERE, "out", "v4")
os.makedirs(OUT, exist_ok=True)
FPS = A.FPS
DUR = 30.8
ts = np.arange(0, DUR, 1 / FPS)
NF = len(ts)
frames = np.arange(NF) + 1
g = S.SW
Z = np.array([0, 0, 1.0])

# ------------------------------------------------------------------ music (Electro Souls, 128 BPM)
GRID = json.load(open(os.path.join(HERE, "audio", "grid.json")))
BEAT = 60.0 / GRID["bpm"]
MUSIC_OFF = 70.0                     # song time (rel. loop start) at video t = 0


def bt(k):
    """video time of song beat k"""
    return GRID["phase"] + k * BEAT - MUSIC_OFF


T_STUT = [bt(149), bt(150), bt(151)]
T_DROP = bt(152)                     # 1.508: the drop
T_DIP = bt(163)                      # 6.664: one-beat dropout inside the drop
T_DROP2 = bt(168)                    # 9.008: drop comes back
T_MELO = bt(179)                     # 14.164: sub out, melodic section
T_FADE = bt(209)                     # 28.227: music fades to the silent gap (~30.1)

# ------------------------------------------------------------------ layout
BUS_X = 4.0                          # bus shelter (x 2.4..5.6, y 1.2..2.6), advert at x 5.58
BX, BY = 10.0, 1.15                  # open bench in front of the stoops 8.86 / 11.14
SEAT_Z = g + 0.40 + 0.02
MX = BX + 0.45                       # max sits on the right half
PEL_Y = BY + 0.03
PEL_H = SEAT_Z + 0.085 - g
FEET_Y = BY - 0.47
LAMP = (7.0, 0.65)

# chain spots (pelvis ground positions)
MAX0 = (6.55, 0.42)                  # hook, between the lit shelter and the lamp
ANA0 = (5.72, 0.42)
BEN0 = (4.00, 0.40)                  # in front of the bus shelter, in the rain
ANA1 = (4.83, 0.38)
CAL0 = (1.25, 0.62)                  # left of the shelter, "Open" neon behind
BEN1 = (2.12, 0.46)
DEE0 = (-2.35, 0.75)                 # in front of the stoops
CAL1 = (-1.48, 0.72)
ELI0 = (-3.20, 0.78)                 # right behind dee
E_END = (9.72, 0.52)                 # eli holds the umbrella over max
# where the chain gathers at the end (left of the bench, in the rain)
WAIT = {"ana": (8.45, 1.12), "ben": (8.17, 0.56), "cal": (7.86, 1.22), "dee": (7.56, 0.66)}      # just out of frame
FINAL = {"ana": (9.27, 0.66), "ben": (8.84, 0.56), "cal": (8.27, 1.00), "dee": (7.88, 0.68)}     # they step in together
BEN2 = (2.02, 1.48)                  # where they step aside after giving (out of the return lane)
CAL2 = (-0.65, 1.22)
DEE2 = (DEE0[0] + 0.08, DEE0[1] + 0.5)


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


# ------------------------------------------------------------------ characters
NAMES = ["max", "ana", "ben", "cal", "dee", "eli"]
ch = {
    "max": A.Character("max", *MAX0, 180.0, ground=g, dur=DUR),
    "ana": A.Character("ana", *ANA0, 0.0, ground=g, dur=DUR),
    "ben": A.Character("ben", *BEN0, 10.0, ground=g, dur=DUR),
    "cal": A.Character("cal", *CAL0, 15.0, ground=g, dur=DUR),
    "dee": A.Character("dee", *DEE0, 5.0, ground=g, dur=DUR),
    "eli": A.Character("eli", *ELI0, 10.0, ground=g, dur=DUR),
}
mx, ana, ben, cal, dee, eli = (ch[n] for n in NAMES)
WALKS = {n: [] for n in NAMES}
_walk = A.Character.walk


def _rec_walk(self, t0, t1, *a, **k):
    WALKS[self.name].append((t0, t1 + k.get("settle", 0.35)))
    return _walk(self, t0, t1, *a, **k)


A.Character.walk = _rec_walk
for n, c in ch.items():
    stand(c, 0.0, *c.T["root"].at(0), c.T["yaw"].at(0)[0])
    c.key(0.0, **REST)

# umbrella chain: holder, hand, offset along the shaft (alternating so the
# receiver's hand never lands on the giver's)
OWN = [("max", "R", U.GRIP_HI), ("ana", "L", 0.0), ("ben", "R", U.GRIP_HI),
       ("cal", "L", 0.0), ("dee", "R", U.GRIP_HI), ("eli", "L", 0.0)]
# transfers: giver -> receiver: extend start, receiver grip, giver lets go, drawn in, ignition
XF = [
    dict(ext=0.00, grab=T_STUT[2], rel=1.30, draw=1.85, ign=bt(154)),
    dict(ext=4.30, grab=4.85, rel=5.05, draw=5.55, ign=bt(160)),
    dict(ext=8.05, grab=8.60, rel=8.80, draw=9.30, ign=T_DROP2),
    dict(ext=11.85, grab=12.35, rel=12.55, draw=13.00, ign=bt(176)),
    dict(ext=13.45, grab=13.85, rel=14.00, draw=14.45, ign=T_MELO),
]
T_OVER0, T_OVER1 = 25.95, 26.55      # eli moves the umbrella over max
T_MAX_IGN = bt(207)                  # 27.289

# --- MAX: holds the umbrella, gives it away, walks to the bench, sits, cools
mx.key(0.0, head_p=6)
look(mx, 0.35, head_pos(ana, 0.3) + [0, 0, -0.05])
mx.key(1.0, lean=6)
# steps out into the rain on the drop
pivot(mx, 1.34, 1.92, -10.0, direction=1, maxstep=95.0)
mx.walk(1.93, 4.80, [MAX0, (7.25, 0.22), (8.2, 0.30), (9.25, 0.62), (MX, FEET_Y)], first="R", end_yaw=-90.0,
        lift=0.09, arm_swing=14.0, settle=0.25)
mx.key(1.60, head_y=-20, head_p=-6)
mx.key(2.6, head_y=10, head_p=2)
mx.key(5.10, lean=5, root=[MX, FEET_Y], hip_h=A.STAND_H, head_y=0, head_p=6)
mx.key(5.55, lean=32, root=[MX, PEL_Y - 0.22], hip_h=PEL_H + 0.06)
mx.key(6.05, lean=8, root=[MX, PEL_Y], hip_h=PEL_H, **KNEES)
mx.key(6.8, head_p=10, head_y=-6)
mx.key(10.5, head_p=12, head_y=-4)
mx.key(T_MELO, lean=9, head_p=14, head_y=-2)
cold(mx, 17.4, lean=13, head_p=22, head_y=-4)
mx.key(17.4, wL=0, wR=0)
cold(mx, 21.0, lean=17, head_p=28, head_y=-2)
cold(mx, 25.6, lean=18, head_p=30, head_y=0)
shiver(mx, 16.8, 26.4, amp=0.8, seed=21)
# the rain stops hitting him: he looks up at the umbrella, then at eli
mx.key(26.25, head_p=26, head_y=0)
mx.key(26.85, head_p=-22, head_y=-14, lean=12)
mx.key(27.55, head_p=-6, head_y=-42, lean=8, **KNEES)
mx.key(29.4, head_p=-4, head_y=-48, head_r=-6, lean=6)
mx.key(30.8, head_p=-3, head_y=-50, head_r=-7, lean=6)

# --- ANA: cold under the lamp, receives, walks to the bus stop, gives to ben
cold(ana, 0.0, lean=12, head_p=24, head_y=8)
shiver(ana, 0.0, XF[0]["ign"] + 0.2, amp=1.0, seed=3)
look(ana, 0.45, head_pos(mx, 0.4) + [0, 0, -0.1])
ana.key(0.28, **HUG)
ana.key(0.6, handL=[0.18, 0.13, -0.32], elbowL=[-0.2, 0.7, -0.6], handR=[0.05, -0.17, -0.5])
ana.key(XF[0]["ign"] + 0.3, lean=4)
look(ana, T_DROP + 0.35, head_pos(mx, 1.9) + [0, 0, -0.1])
pivot(ana, 2.72, 3.28, 180.0, direction=-1, maxstep=95.0)
ana.walk(3.30, 4.30, [ANA0, (5.30, 0.40), ANA1], first="R",
         end_yaw=180.0, lift=0.09, arm_swing=16.0, settle=0.25)
look(ana, 3.6, head_pos(ben, 3.6))
look(ana, 5.4, head_pos(ben, 5.4) + [0, 0, 0.05])
# watches ben go, then rests under the shelter (dry, glowing) until the end
ana.walk(5.85, 7.12, [ANA1, (4.75, 1.0), (BUS_X + 0.62, 1.64)], first="L",
         end_yaw=172.0, lift=0.08, arm_swing=12.0, settle=0.25)
ana.key(9.6, head_y=0, head_p=4)

# --- BEN: cold in front of the shelter
cold(ben, 0.0, lean=12, head_p=26, head_y=-10)
shiver(ben, 0.0, bt(160) + 0.2, amp=1.0, seed=5)
look(ben, 3.3, head_pos(ana, 3.3) + [0, 0, -0.15])
ben.key(3.9, head_p=8)
ben.key(4.05, lean=10, **HUG)
ben.key(4.45, handR=[0.18, -0.14, -0.32], elbowR=[-0.2, -0.7, -0.6], handL=[0.05, 0.17, -0.5])
look(ben, bt(160) + 0.2, head_pos(ana, 5.4))
ben.key(bt(160) + 0.2, lean=4)
pivot(ben, 5.6, 6.25, 180.0, direction=-1)
ben.walk(6.38, 8.0, [BEN0, (2.9, 0.38), BEN1], first="L", end_yaw=180.0, lift=0.09, arm_swing=14.0, settle=0.25)
look(ben, 7.4, head_pos(cal, 7.4))
look(ben, 9.3, head_pos(cal, 9.3) + [0, 0, 0.05])
ben.walk(11.5, 12.6, [BEN1, BEN2], first="R", end_yaw=165.0, lift=0.08, arm_swing=10.0, settle=0.25)

# --- CAL: cold by the "Open" window, left of the shelter
cold(cal, 0.0, lean=14, head_p=26, head_y=6)
shiver(cal, 0.0, T_DROP2 + 0.2, amp=1.1, seed=7)
cal.key(6.66, head_p=30, head_y=4)            # the dropout beat: alone, head down
look(cal, 7.55, head_pos(ben, 7.55) + [0, 0, -0.15])
cal.key(7.85, lean=12, **HUG)
cal.key(8.2, handL=[0.18, 0.13, -0.32], elbowL=[-0.2, 0.7, -0.6], handR=[0.05, -0.17, -0.5])
look(cal, T_DROP2 + 0.2, head_pos(ben, 9.0))
cal.key(T_DROP2 + 0.2, lean=4)
pivot(cal, 9.25, 9.8, 180.0, direction=1)
cal.walk(9.84, 11.85, [CAL0, (0.2, 0.52), CAL1], first="R", end_yaw=180.0, lift=0.09, arm_swing=14.0, settle=0.25)
look(cal, 11.2, head_pos(dee, 11.2))
pivot(cal, 12.9, 13.34, 20.0, direction=1, maxstep=95.0)
cal.walk(13.36, 14.3, [CAL1, CAL2], first="L", end_yaw=20.0, lift=0.08, arm_swing=10.0, settle=0.25)

# --- DEE: cold in front of the stoops, gives it on at once to eli behind him
cold(dee, 0.0, lean=12, head_p=24, head_y=-12)
shiver(dee, 0.0, bt(176) + 0.2, amp=1.0, seed=9)
look(dee, 11.0, head_pos(cal, 11.0) + [0, 0, -0.15])
dee.key(11.6, lean=10, **HUG)
dee.key(11.95, handR=[0.18, -0.13, -0.32], elbowR=[-0.2, -0.7, -0.6], handL=[0.05, 0.17, -0.5])
look(dee, bt(176) + 0.1, head_pos(cal, 12.7))
dee.key(bt(176) + 0.1, lean=4)
look(dee, 13.0, head_pos(eli, 13.0) + [0, 0, -0.1], extra_y=-10)
pivot(dee, 12.95, 13.45, 180.0, direction=-1)
look(dee, 13.6, head_pos(eli, 13.6) + [0, 0, -0.05])
# sidesteps out of eli's way, still facing him
dee.walk(14.1, 14.75, [DEE0, DEE2], first="R", face=180.0, end_yaw=180.0,
         lift=0.06, arm_swing=4.0, settle=0.2)

# --- ELI: the coldest one, right behind dee
cold(eli, 0.0, lean=16, head_p=28, head_y=-6)
shiver(eli, 0.0, T_MELO + 0.2, amp=1.2, seed=11)
look(eli, 12.9, head_pos(dee, 12.9) + [0, 0, -0.2])
eli.key(13.05, lean=14, **HUG)
eli.key(13.4, handL=[0.18, 0.13, -0.30], elbowL=[-0.2, 0.7, -0.6], handR=[0.05, -0.17, -0.5])
look(eli, T_MELO + 0.1, head_pos(dee, 14.1) + [0, 0, 0.05])
eli.key(T_MELO + 0.1, lean=4)

# eli carries it all the way back to the bench (around the shelter, behind the lamp)
ELI_PATH = [ELI0, (-2.45, 0.38), (6.02, 0.32), (6.33, 0.86), (6.75, 1.30), (7.62, 1.32), (9.02, 0.58), E_END]
eli.walk(14.75, 25.92, ELI_PATH, first="R", end_yaw=yaw_to(E_END, (MX, 0.95)), lift=0.09,
         arm_swing=14.0, settle=0.3)
for tt_ in (16.0, 20.0, 23.5):
    eli.key(tt_, head_p=4, head_y=0)
look(eli, 26.4, np.array([MX, 0.95, 1.4]))
eli.key(26.6, lean=9)
look(eli, 28.0, np.array([MX, 0.95, 1.45]))
eli.key(30.8, lean=9, head_r=6)

# the others follow and gather behind eli (arrivals staggered after the lonely shots)
for nm, t0, spd, path in (
        ("ana", 21.9, 1.22, [(BUS_X + 0.62, 1.64), (BUS_X + 1.05, 0.62), (6.30, 0.95), (7.4, 1.20), WAIT["ana"]]),
        ("ben", 20.75, 1.33, [BEN2, (1.95, 0.80), (2.7, 0.56), (5.8, 0.55), (6.5, 1.1), (7.3, 1.15), (7.8, 0.95), WAIT["ben"]]),
        ("cal", 20.1, 1.36, [CAL2, (0.2, 0.58), (5.8, 0.55), (6.5, 1.1), WAIT["cal"]]),
        ("dee", 19.6, 1.38, [DEE2, (-1.5, 0.62), (5.8, 0.50), (6.42, 1.05), (6.95, 1.22), (7.38, 1.05), WAIT["dee"]])):
    c = ch[nm]
    d = sum(np.linalg.norm(np.subtract(path[k + 1], path[k])) for k in range(len(path) - 1))
    t1 = t0 + d / spd
    c.walk(t0, t1, path, first="L", end_yaw=yaw_to(path[-1], (MX, 1.0)), lift=0.09, arm_swing=18.0, settle=0.3)
    look(c, t1 + 0.4, np.array([MX, 1.0, 1.35]))
    c.key(t1 + 2.0, head_p=4)
    print(f"{nm} walks {d:.1f} m {t0:.1f}->{t1:.1f}")
# ... and on the reveal they all step in around him
for nm, t0, t1 in (("ana", 27.90, 28.95), ("ben", 28.20, 29.20), ("cal", 28.0, 29.1), ("dee", 28.1, 29.2)):
    ch[nm].walk(t0, t1, [WAIT[nm]] + ([(8.72, 0.70)] if nm == "ana" else []) + [FINAL[nm]], first="L", end_yaw=yaw_to(FINAL[nm], (MX, 1.0)), lift=0.07, arm_swing=8.0, settle=0.3)
    look(ch[nm], t1 + 0.4, np.array([MX, 1.0, 1.35]))

# ------------------------------------------------------------------ evaluate pass 1 (bodies)
for a_, k_ in SHIVERS:
    A.add_shiver(*a_, **k_)
for c in ch.values():
    unwrap_feet(c)
res = {n: c.evaluate(ts) for n, c in ch.items()}


def unit(v):
    return v / np.linalg.norm(v, axis=-1, keepdims=True)


def carry(nm, side, o):
    """hand point, shaft direction for holding the umbrella over oneself"""
    r = res[nm]
    s = 1.0 if side == "L" else -1.0
    f, l = r["f"], r["l"]
    hz = -0.13 if o == 0 else 0.0
    hand = r["S"] + f * 0.30 + l * (0.06 * s) + Z * hz
    u = unit(Z[None] + f * 0.07 + l * (0.03 * s))
    return hand, u


def ease(x):
    return A.ease(np.clip(x, 0, 1))


def slerpv(a, b, w):
    v = a * (1 - w[:, None]) + b * w[:, None]
    return unit(v)


G = np.zeros((NF, 3)); UU = np.zeros((NF, 3)); HOOK = np.zeros((NF, 3))
hold = {n: {"L": np.zeros(NF), "R": np.zeros(NF)} for n in NAMES}       # hand weight
hand_tgt = {n: {"L": np.zeros((NF, 3)), "R": np.zeros((NF, 3))} for n in NAMES}
T = ts

# default: owner k from the end of transfer k-1 to the start of transfer k
bounds = [0.0] + [x["draw"] for x in XF] + [DUR + 1]
for k, (nm, sd, o) in enumerate(OWN):
    m = (T >= (bounds[k] if k else -1)) & (T < (XF[k]["ext"] if k < len(XF) else T_OVER0))
    hnd, u = carry(nm, sd, o)
    G[m] = hnd[m] - u[m] * o
    UU[m] = u[m]
    HOOK[m] = -res[nm]["f"][m]

for k, x in enumerate(XF):
    gn, gs, go = OWN[k]
    rn, rs, ro = OWN[k + 1]
    rg, rr = res[gn], res[rn]
    sg = 1.0 if gs == "L" else -1.0
    sr = 1.0 if rs == "L" else -1.0
    shg = rg["S"] + rg["lb"] * (A.SHO_W * sg)
    shr = rr["S"] + rr["lb"] * (A.SHO_W * sr)
    mid = (shg + shr) / 2
    mid[:, 2] = (rg["S"][:, 2] + rr["S"][:, 2]) / 2 + (0.04 if go else -0.12)
    toward = rr["H"] - rg["H"]; toward[:, 2] = 0; toward = unit(toward)
    ux = unit(Z[None] + toward * 0.12)
    gx = mid - ux * go                                   # giver's hand sits at mid
    hg, ug = carry(gn, gs, go); Gg = hg - ug * go
    hr_, ur = carry(rn, rs, ro); Gr = hr_ - ur * ro
    t_at = x["grab"] - 0.15
    w_in = ease((T - x["ext"]) / (t_at - x["ext"]))
    w_out = ease((T - x["rel"]) / (x["draw"] - x["rel"]))
    m = (T >= x["ext"]) & (T < x["draw"])
    Gx = Gg * (1 - w_in[:, None]) + gx * w_in[:, None]
    Ux = slerpv(ug, ux, w_in)
    Gx = Gx * (1 - w_out[:, None]) + Gr * w_out[:, None]
    Ux = slerpv(Ux, ur, w_out)
    G[m] = Gx[m]; UU[m] = Ux[m]
    hk = -(rg["f"] * (1 - w_out[:, None]) + rr["f"] * w_out[:, None])
    HOOK[m] = hk[m]

# final: eli holds it out over max's head
rE, rM = res["eli"], res["max"]
hE, uE = carry("eli", "L", 0.0)
GE = hE.copy()
mh = rM["H"].copy()
shE = rE["S"] + rE["lb"] * A.SHO_W
dvec = shE - mh; dvec[:, 2] = 0; dvec = unit(dvec)
over_hand = mh + dvec * 0.36
over_hand[:, 2] = rE["S"][:, 2] + 0.06
u_over = unit(Z[None] - dvec * 0.30)
w = ease((T - T_OVER0) / (T_OVER1 - T_OVER0))
m = T >= T_OVER0
Gf = GE * (1 - w[:, None]) + over_hand * w[:, None]
Uf = slerpv(uE, u_over, w)
G[m] = Gf[m]; UU[m] = Uf[m]
HOOK[m] = -rE["f"][m]

# smooth the prop path a little (removes shiver jitter); hands follow it exactly
from scipy.ndimage import gaussian_filter1d
G = gaussian_filter1d(G, 1.2, axis=0, mode="nearest")
UU = unit(gaussian_filter1d(UU, 1.2, axis=0, mode="nearest"))
# giver and receiver face each other, so the crook has to turn half round during a
# hand-over: ease its heading as an angle (blending the vectors flips it in one frame)
_psi = np.unwrap(np.arctan2(HOOK[:, 1], HOOK[:, 0]))
_psi = gaussian_filter1d(_psi, 7.0, mode="nearest")
HOOK = np.stack([np.cos(_psi), np.sin(_psi), np.zeros(NF)], -1)
HOOK = unit(HOOK - np.sum(HOOK * UU, -1, keepdims=True) * UU)

# hand weights and world targets
for k, (nm, sd, o) in enumerate(OWN):
    t_start = 0.0 if k == 0 else XF[k - 1]["grab"]
    t_end = XF[k]["rel"] if k < len(XF) else DUR + 1
    c = ch[nm]
    for i in range(NF):
        if t_start - 0.45 <= T[i] <= t_end + 0.4:
            c.T["hand" + sd + "w"].key(T[i], G[i] + UU[i] * o)
    if k == 0:
        c.key(0.0, **{"w" + sd: 1.0})
    else:
        c.key(t_start - 0.42, **{"w" + sd: 0.0})
        c.key(t_start, **{"w" + sd: 1.0})
    pole = [-0.15, 0.75, -0.55] if sd == "L" else [-0.15, -0.75, -0.55]
    c.key(t_start, **{"elbow" + sd: pole})
    if k < len(XF):
        c.key(t_end, **{"w" + sd: 1.0})
        c.key(t_end + 0.35, **{"w" + sd: 0.0})
        # don't drop local keys into a walk (the walk owns the arm swing there)
        if not any(a - 0.1 <= t_end + 0.8 and t_end <= b_ + 0.4 for a, b_ in WALKS[nm]):
            hand_rest = [0.08, 0.18, -0.48] if sd == "L" else [0.08, -0.18, -0.48]
            c.key(t_end + 0.35, **{"hand" + sd: hand_rest})
            c.key(t_end + 0.8, **{"hand" + sd: REST["hand" + sd], "elbow" + sd: REST["elbow" + sd]})

res = {n: c.evaluate(ts) for n, c in ch.items()}
report = []
for n, c in ch.items():
    report += A.qa(c, res[n], ts)
# hands that hold must sit exactly on the prop
for k, (nm, sd, o) in enumerate(OWN):
    t_start = 0.0 if k == 0 else XF[k - 1]["grab"]
    t_end = XF[k]["rel"] if k < len(XF) else DUR
    m = (T >= t_start) & (T <= t_end)
    err = np.linalg.norm(res[nm]["hand" + sd][m] - (G[m] + UU[m] * o), axis=1)
    if err.max() > 0.002:
        i = int(err.argmax())
        report.append(f"{nm} hand{sd} off the umbrella by {err.max()*100:.1f}cm at t={T[m][i]:.2f}")

# pops: velocity jump between two frames of any joint (m/s), feet vs body heading
for n in NAMES:
    r = res[n]
    for j in ("handL", "handR", "elbowL", "elbowR", "kneeL", "kneeR", "ankleL", "ankleR", "H"):
        dv = np.linalg.norm(np.diff(r[j], n=2, axis=0), axis=1) * FPS
        lim = dict(H=2.2, knee=5.5, ankl=4.8, elbo=3.0, hand=2.6)[j[:4] if j != "H" else "H"]
        if n != "max":
            dv[(T[1:-1] > 15.1) & (T[1:-1] < 25.4)] = 0      # off camera
        i = 0
        while i < len(dv):
            if dv[i] > lim:
                w_ = dv[i:i + 10]; q_ = i + int(w_.argmax())
                report.append(f"{n} {j} pops {dv[q_]:.1f} m/s at t={T[q_ + 1]:.2f}")
                i += 10
            i += 1
    for sd in "LR":
        ca = np.sum(r["ffwd" + sd] * r["f"], -1)
        if n != "max":                            # nobody but max is on camera in s10-s12
            ca[(T > (11.36 if n == "ben" else 15.1)) & (T < 25.4)] = 1.0
        if ca.min() < -0.35:
            report.append(f"{n} foot{sd} points {math.degrees(math.acos(max(-1, ca.min()))):.0f} deg off the body at t={T[int(ca.argmin())]:.2f}")
# umbrella vs bodies (canopy samples, shaft, handle)
CP = U.canopy_points(8, 32)
SHAFT = np.array([[0, 0, z] for z in np.linspace(-0.12, U.Z_TOP, 14)])


def umb_world(pts):
    xax = HOOK; yax = np.cross(UU, xax)
    return G[:, None, :] + (xax[:, None, :] * pts[None, :, 0:1] + yax[:, None, :] * pts[None, :, 1:2]
                            + UU[:, None, :] * pts[None, :, 2:3])


CPW = umb_world(CP)
SHW = umb_world(SHAFT)
uqa = []
for n in NAMES:
    r = res[n]
    for part, cen, rad in (("head", r["H"], A.HEAD_R + 0.05), ("chest", r["C"], A.R_TORSO + 0.05)):
        d1 = np.linalg.norm(CPW - cen[:, None, :], axis=2).min(1)
        d2 = np.linalg.norm(SHW - cen[:, None, :], axis=2).min(1)
        bad = (d1 < rad) | (d2 < rad - 0.02)
        if bad.any():
            i = int(np.argmin(np.minimum(d1, d2 + 0.02)))
            uqa.append(f"umbrella touches {n} {part} at t={T[i]:.2f} (canopy {d1[i]:.3f}, shaft {d2[i]:.3f})")
# umbrella vs other people's moving arms (hands not holding it)
# people vs people
pqa = []
for a_ in range(len(NAMES)):
    for b_ in range(a_ + 1, len(NAMES)):
        ra, rb = res[NAMES[a_]], res[NAMES[b_]]
        d = np.linalg.norm(ra["C"][:, :2] - rb["C"][:, :2], axis=1)
        if d.min() < 0.42:
            i = int(d.argmin())
            pqa.append(f"{NAMES[a_]}-{NAMES[b_]} chests {d.min():.2f} m apart at t={T[i]:.2f}")
report += uqa + pqa
print("QA:", "\n".join(report) if report else "clean")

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
for txt, dx, mat, col in S.NEONS:
    sb.neon(txt, (4.0 + dx, S.YF + 0.08, 0.98), 0.26, mat, col, energy=30.0)
objs = sb.build()
world = S.sky("storm")
moon = S.moon(strength=0.45, color=(0.42, 0.62, 1.0))
sc = S.render_setup(spp=16)
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, NF

ACC = {"ana": dict(bun=True), "ben": dict(cap=True), "dee": dict(bun=True)}
# object prefixes "he_" / "scarf_" are what the stock render_ep / qa_scene pick up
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


# ------------------------------------------------------------------ materials / glow over time
b = bodies
MAXK = [(0, 1.0, 0.55, 28.0), (15.4, 1.0, 0.52, 26.0), (18.0, 0.62, 0.30, 16.0), (20.6, 0.06, 0.06, 7.0),
        (24.0, 0.04, 0.02, 4.0), (T_MAX_IGN - 0.05, 0.04, 0.02, 4.0), (T_MAX_IGN, 0.10, 0.06, 46.0),
        (T_MAX_IGN + 0.35, 0.25, 0.12, 34.0), (T_MAX_IGN + 1.1, 1.0, 0.58, 30.0)]
for t_, al, gl, he in MAXK:
    b["max"].key_material(F(t_), alive=al, glow=gl, heart=he)
IGN = {OWN[k + 1][0]: XF[k]["ign"] for k in range(len(XF))}
for n, t_ in IGN.items():
    b[n].key_material(F(0), alive=0.0, glow=0.0, heart=0.0)
    b[n].key_material(F(t_ - 0.04), alive=0.0, glow=0.0, heart=0.0)
    b[n].key_material(F(t_), alive=0.04, glow=0.04, heart=36.0)
    b[n].key_material(F(t_ + 0.35), alive=0.2, glow=0.12, heart=32.0)
    b[n].key_material(F(t_ + 1.3), alive=1.0, glow=0.55, heart=30.0)

glow_lights = []
for n in NAMES:
    if n == "max":
        gk = [(0, 30), (15.4, 28), (18.0, 14), (20.6, 3), (24.0, 0.8), (T_MAX_IGN - 0.05, 0.8), (T_MAX_IGN + 1.1, 30)]
        hk = [(0, 6), (15.4, 5.5), (18.0, 3.5), (20.6, 1.6), (24.0, 0.9), (T_MAX_IGN - 0.05, 0.9), (T_MAX_IGN, 9.0), (T_MAX_IGN + 1.1, 6)]
    else:
        t_ = IGN[n]
        gk = [(0, 0), (t_, 0), (t_ + 1.3, 30)]
        hk = [(0, 0), (t_ - 0.04, 0), (t_ + 0.35, 7), (t_ + 1.3, 6)]
    r = res[n]
    ld = bpy.data.lights.new("glow_" + BN[n], "POINT"); ld.color = (1.0, 0.80, 0.56); ld.shadow_soft_size = 0.25
    lo = bpy.data.objects.new("glow_" + BN[n], ld); collection("Char_" + BN[n]).objects.link(lo)
    C.key_object(lo, frames, r["P"] + r["sp"] * 0.35 + r["fb"] * 0.25, np.tile([1.0, 0, 0, 0], (NF, 1)))
    for t_, e in gk:
        ld.energy = e; ld.keyframe_insert("energy", frame=F(t_))
    hd = bpy.data.lights.new("heartL_" + BN[n], "POINT"); hd.color = (1.0, 0.08, 0.1); hd.shadow_soft_size = 0.05
    ho = bpy.data.objects.new("heartL_" + BN[n], hd); collection("Char_" + BN[n]).objects.link(ho)
    C.key_object(ho, frames, r["P"] + r["sp"] * (A.LS * 0.7) + r["fb"] * 0.2, np.tile([1.0, 0, 0, 0], (NF, 1)))
    for t_, e in hk:
        hd.energy = e; hd.keyframe_insert("energy", frame=F(t_))
    glow_lights += [lo, ho]

# ------------------------------------------------------------------ cameras: auto-framed
VS = 18.0                 # half sensor height (portrait, sensor fit AUTO -> vertical 36 mm)
ASPECT = 720 / 1280


def body_pts(n, i, full=True):
    r = res[n]
    top = 0.27 + {"ana": 0.07, "dee": 0.07, "ben": 0.10}.get(n, 0.0)      # headroom incl. bun / cap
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


REC_BUS = ["set_ground", "set_shelter", "set_bench", "set_lamp", "set_advert"]
REC_STOOP = ["set_ground", "set_stoop", "set_iron", "set_lamp"]
REC_BENCH = ["set_ground", "set_bench", "set_stoop", "set_iron", "set_lamp"]
SHOT_LIST = [
    # name, t0, (az, el, lens, subjects, kwargs), push, receivers
    ("s01_give", 0.0, (-112, 4, 34, ["max+", "ana+", "umb"], dict(fstop=1.8, margin=0.08)), 1.06, REC_BUS),
    ("s02_drop", T_DROP, (-58, -4, 30, ["max", "ana+", "umb"], dict(fstop=2.4, margin=0.05)), 1.06, REC_BUS),
    ("s02b_warm", bt(154), (-98, 0, 36, ["ana+"], dict(fstop=1.8, margin=0.05, dmin=3.55, aim=(5.68, 0.35, 1.80))), 1.06, REC_BUS),
    ("s03_bus", bt(156), (-58, 2, 30, ["ana", "ben", "umb"], dict(fstop=2.4)), 1.05, REC_BUS),
    ("s04_turn", bt(161), (-128, -8, 28, ["ben", "umb"], dict(fstop=2.4)), 1.04, REC_BUS),
    ("s05_cold", T_DIP, (-78, 2, 55, ["cal+"], dict(fstop=1.6, margin=0.12)), 1.08, REC_BUS),
    ("s06_pass3", bt(164), (-122, 3, 30, ["ben", "cal", "umb"], dict(fstop=2.4)), 1.05, REC_BUS),
    ("s07_walk", bt(170), (-28, 3, 30, ["ben", "cal", "umb", "dee", "eli"], dict(fstop=2.8, margin=0.04)), 1.04, REC_STOOP),
    ("s08_pass4", bt(173), (-118, 2, 32, ["cal", "dee", "eli+", "umb"], dict(fstop=2.2)), 1.05, REC_STOOP),
    ("s09_pass5", bt(177), (-72, 3, 34, ["dee", "eli", "umb"], dict(fstop=2.4)), 1.05, REC_STOOP),
    ("s10_alone", bt(181), (-128, 8, 28, ["max"], dict(fstop=2.8, margin=0.10, dmin=4.3)), 1.05, REC_BENCH),
    ("s11_heart", bt(187), (-96, 2, 50, ["max+"], dict(fstop=1.8, margin=0.10)), 1.08, REC_BENCH),
    ("s12_high", bt(195), (-104, 58, 30, ["max"], dict(fstop=4.0, margin=0.1, dmin=3.4, aim=(10.72, 0.9, 0.95))), 1.05, REC_BENCH),
    ("s13_umb", bt(203), (-96, 3, 36, ["max+", "eli+", "umb"], dict(fstop=2.0, margin=0.05)), 1.06, REC_BENCH),
    ("s14_reveal", T_FADE, (-72, 8, 32, ["max", "eli", "ana", "ben", "cal", "dee", "umb"], dict(fstop=4.0, margin=0.03)), 1.02, REC_BENCH),
]
SHOTS = []
for k, (nm, t0, (az, el, lens, subj, kw), push, rec) in enumerate(SHOT_LIST):
    t1 = SHOT_LIST[k + 1][1] if k + 1 < len(SHOT_LIST) else DUR
    co, D = frame_cam("c" + nm.split("_")[0][1:], t0, t1, az, el, lens, subj, push=push, **kw)
    SHOTS.append(dict(name=nm, t0=round(t0, 4), t1=round(t1, 4), cam=co, push=push, receivers=rec))
    print(f"{nm:11s} {t0:6.2f}-{t1:6.2f}  dist {D:.2f}  cam {tuple(round(v, 2) for v in co.location)}")

for s in SHOTS:
    mk = sc.timeline_markers.new(s["name"], frame=F(s["t0"]))
    mk.camera = s["cam"]
sc.camera = SHOTS[0]["cam"]

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "v4.blend"))
chars = sorted(o.name for n in bodies for o in bodies[n].objs.values()) + sorted(o.name for o in umb.values())
meta = dict(fps=FPS, dur=DUR, nf=NF, sun=[DUR + 10, DUR + 20],
            shots=[{k: (v.name if k == "cam" else v) for k, v in s.items()} for s in SHOTS],
            chars=chars, glow=[o.name for o in glow_lights],
            events=[(n,) + e for n, c in ch.items() for e in c.events],
            transfers=[dict(grab=x["grab"], rel=x["rel"], ign=x["ign"]) for x in XF], over=[T_OVER0, T_OVER1],
            music=dict(offset=MUSIC_OFF, bpm=GRID["bpm"], phase=GRID["phase"], drop=T_DROP,
                       stutter=T_STUT, dip=T_DIP, drop2=T_DROP2, melodic=T_MELO, fade=T_FADE,
                       ignitions=sorted([XF[k]["ign"] for k in range(len(XF))] + [T_MAX_IGN])))
json.dump(meta, open(os.path.join(OUT, "shots.json"), "w"), indent=1)

post = {
    "lightning": [round(T_DIP, 3), 19.25],
    "rain": [[0.0, 1.0], [26.2, 1.0], [DUR, 0.55]],
    "shake": [round(T_DROP, 3), round(T_DROP2, 3)],
    "captions": [
        {"t0": 0.10, "t1": 4.4, "text": "He gave away his umbrella.", "style": "regular", "line": 0, "pos": "top"},
        {"t0": T_STUT[1], "t1": 4.4, "text": "Watch where it goes.", "style": "bolditalic", "line": 1, "pos": "top"},
        {"t0": 15.35, "t1": 21.5, "text": "He never asked for it back.", "style": "regular", "line": 0, "pos": "top"},
        {"t0": 16.3, "t1": 21.5, "text": "He just sat in the rain.", "style": "bolditalic", "line": 1, "pos": "top"},
    ],
    "counter": [
        {"t0": round(T_DROP, 3), "t1": round(XF[1]["ign"], 3), "label": "PASSED ON", "value": "1"},
        {"t0": round(XF[1]["ign"], 3), "t1": round(XF[2]["ign"], 3), "label": "PASSED ON", "value": "2"},
        {"t0": round(XF[2]["ign"], 3), "t1": round(XF[3]["ign"], 3), "label": "PASSED ON", "value": "3"},
        {"t0": round(XF[3]["ign"], 3), "t1": round(XF[4]["ign"], 3), "label": "PASSED ON", "value": "4"},
        {"t0": round(XF[4]["ign"], 3), "t1": 16.9, "label": "PASSED ON", "value": "5"},
        {"t0": 26.4, "t1": round(T_MAX_IGN, 3), "label": "PASSED ON", "value": "5"},
        {"t0": round(T_MAX_IGN, 3), "t1": DUR, "label": "CAME BACK", "value": "6"},
    ],
    "twist": {"words": ["Kindness", "always", "comes back."],
              "times": [round(T_MAX_IGN, 3), round(T_FADE, 3), round(bt(211), 3)], "t1": DUR, "style": "gold"},
    "title": "Kindness always comes back",
    "watermark": "@TheStickMaxTV",
}
json.dump(post, open(os.path.join(OUT, "post.json"), "w"), indent=1)
print("saved", NF, "frames")
