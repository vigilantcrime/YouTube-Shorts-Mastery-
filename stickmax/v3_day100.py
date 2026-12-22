"""Video 3 - DAY 100: "It took 100 days for someone to stop".

A cold figure sits on a brownstone stoop in the rain, night after night.
The same warm passer-by walks past with his red umbrella (DAY 1, 12, 47, 99).
On DAY 100 he stops - in the song's silence - turns back, holds the umbrella
over him, then sits beside him.  The groove returns as the cold heart ignites.

usage: python v3_day100.py [frames-check]
writes out/v3/v3.blend + out/v3/shots.json
"""
import sys, os, json, math, time
import numpy as np
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from bl import *
import set3d as S, anim as A, char3d as C
import props_v3 as U

OUT = os.path.join(HERE, "out", "v3")
os.makedirs(OUT, exist_ok=True)
FPS = A.FPS
g = S.SW

# ------------------------------------------------------------------ music (Electro Souls, 128 BPM)
GRID = json.load(open(os.path.join(HERE, "audio", "grid.json")))
BEAT = 60.0 / GRID["bpm"]
K0 = 63                                         # beat 63 (loop 29.789 s): the one-beat gap before the breakdown
MUSIC_OFF = GRID["phase"] + K0 * BEAT           # song time (rel. loop start) at video t = 0


def tb(k):
    """video time of song beat k (beats counted from the loop start)"""
    return GRID["phase"] + k * BEAT - MUSIC_OFF


def fr(t):
    """snap a time to the frame grid"""
    return round(t * FPS) / FPS


T_SIL = tb(94)          # 14.531  music falls silent  -> he stops
T_GROOVE = tb(96)       # 15.469  groove slams back   -> umbrella over him
T_IGNITE = tb(100)      # 17.344  his heart ignites (on the bar after the groove slams back)
T_GAP = tb(111)         # 22.500  one-beat kick gap   -> heart flare + twist
DUR = round(tb(126) + 0.1, 3)  # 29.63 (low end drops out at beat 126)
ts = np.arange(0, DUR, 1 / FPS)
NF = len(ts)
frames = np.arange(NF) + 1
T_SUN0, T_SUN1 = 23.0, 27.5

# day cards on bar downbeats (bars start at beat 64 + 4n)
CUT = {k: fr(tb(k)) for k in (68, 72, 76, 80, 84, 88, 92, 96, 100, 104, 108, 111, 116)}
DAY = [("DAY 1", 0.0), ("DAY 12", CUT[72]), ("DAY 47", CUT[80]), ("DAY 99", CUT[88]), ("DAY 100", CUT[92])]

# ------------------------------------------------------------------ layout (x_offset 0)
X0 = 0.0
D = X0 - 4.86                     # door / stoop centre of house 6 (stoop-free street to its right)
STEP6_Z = S.SW + 2 * (S.FLOOR0 - S.SW) / 8     # tread of the second step from the bottom (0.525)
SEAT_Z = STEP6_Z
PEL_Y = 2.27                      # pelvis over the tread (y 2.10 .. 2.40)
PEL_H = SEAT_Z + 0.088 - g        # pelvis over the sidewalk when seated
FEET_Y = 1.60                     # feet on the sidewalk in front of the bottom step
S_X = D - 0.36                    # the sitter
P_X = D + 0.38                    # the passer-by, seated beside him on DAY 100
W_Y = 1.12                        # walking line on the sidewalk
YAW = -90.0                       # facing the street
HANG = 0.235                      # hanging hands clear of the thighs (rig default 0.17 grazes them)


# ------------------------------------------------------------------ helpers
def seat_keys(ch, t, x, lean, head_p=0.0, head_y=0.0, head_r=0.0):
    ch.key(t, root=[x, PEL_Y], yaw=YAW, hip_h=PEL_H, lean=lean, side=0, twist=0, hip_off=[0, 0, 0],
           head_p=head_p, head_y=head_y, head_r=head_r)
    ch.feet_at(t, x, FEET_Y, YAW, width=0.1)


def speed_plan(t0, t1, v, ramp=0.7, dips=(), stop_end=True):
    """speed profile with ease-in/out ramps and optional dips [(t, depth, width)].
    returns (speed_curve(u), D, s(t))"""
    tt = np.linspace(t0, t1, 2000)
    w = A.ease(np.clip((tt - t0) / ramp, 0, 1))
    if stop_end:
        w = w * A.ease(np.clip((t1 - tt) / ramp, 0, 1))
    vel = v * w
    for tc, depth, width in dips:
        vel = vel * (1 - depth * np.exp(-((tt - tc) / width) ** 2))
    s = np.r_[0, np.cumsum((vel[1:] + vel[:-1]) / 2 * np.diff(tt))]
    Dl = s[-1]
    sc = lambda u: np.interp(t0 + np.asarray(u) * (t1 - t0), tt, s / Dl)
    st = lambda t: float(np.interp(t, tt, s))
    return sc, Dl, st


def widen_hands(ch, t0, t1, sides="LR"):
    """push the walk's hanging / swinging hands out to clear the thighs"""
    for sd in sides:
        tr = ch.T["hand" + sd]
        for t in [t for t in tr.k if t0 - 1e-6 <= t <= t1 + 1e-6]:
            v = tr.k[t].copy()
            v[1] = HANG if sd == "L" else -HANG
            tr.k[t] = v


def freeze(ch, t):
    """key the current pose just before a hidden teleport (no interpolation towards it)"""
    for nm in ("root", "yaw", "footL", "footR", "fyawL", "fyawR", "fpitchL", "fpitchR"):
        if any(k < t for k in ch.T[nm].k):
            ch.T[nm].key(t, ch.T[nm].at(t))


def pass_walk(ch, t0, t1, tp, xp, v=1.25, dips=(), stop_end=True, first="R"):
    """walk along the sidewalk towards -x so that the walker is at x = xp at time tp."""
    sc, Dl, st = speed_plan(t0, t1, v, dips=dips, stop_end=stop_end)
    xs = xp + st(tp)
    xe = xs - Dl
    freeze(ch, t0 - 0.02)
    ch.key(t0 - 0.01, root=[xs, W_Y], yaw=180.0)
    ch.feet_at(t0 - 0.01, xs, W_Y, 180.0)
    ch.key(t0, root=[xs, W_Y], yaw=180.0)
    ch.feet_at(t0, xs, W_Y, 180.0)
    ch.walk(t0, t1, [(xs, W_Y), (xe, W_Y)], first=first, speed_curve=sc, lean=6.0, lift=0.10)
    widen_hands(ch, t0 - 0.02, t1 + 0.4, "L")
    return xs, xe


UMB_HAND = [0.30, -0.19, 0.07]           # right hand holding the umbrella (local fwd, left, up)
UMB_ELB = [-0.25, -0.75, -0.6]
HUG_L, HUG_R = [0.13, -0.10, -0.17], [0.15, 0.12, -0.21]      # arms wrapped round himself (cold)
HUG_EL, HUG_ER = [0.2, 0.7, -0.6], [0.2, -0.7, -0.6]


def hold_umbrella(ch, t0, t1):
    """override the walk's right-arm swing with the umbrella grip."""
    ch.T["handR"].clear(t0 - 0.02, t1 + 0.6)
    ch.T["elbowR"].clear(t0 - 0.02, t1 + 0.6)
    ch.key(t0 - 0.02, handR=UMB_HAND, elbowR=UMB_ELB, wR=0)
    ch.key(t1 + 0.6, handR=UMB_HAND, elbowR=UMB_ELB, wR=0)


# ------------------------------------------------------------------ characters
he = A.Character("he", S_X, PEL_Y, YAW, ground=g, dur=DUR)      # the sitter
pa = A.Character("him", 0.0, W_Y, 180.0, ground=g, dur=DUR)    # passer-by, days 1 / 47 / 100
pb = A.Character("she", 0.0, W_Y, 180.0, ground=g, dur=DUR)    # same passer-by, days 12 / 99 (second rig)
for c in (pa, pb):
    c.key(0.0, handL=[0.02, HANG, -0.56], handR=[0.02, -HANG, -0.56])

# ---------------- the sitter: more closed-in every day
POSE = {   # lean, head_p, head_r, hands ('knees' = resting on the knees, 'hug' = arms wrapped round himself)
    1: (14.0, 24.0, 3.0, "knees"),
    12: (22.0, 30.0, -4.0, "hug"),
    47: (30.0, 34.0, 5.0, "hug"),
    99: (37.0, 40.0, 7.0, "hug"),
}
day_t = {1: 0.0, 12: CUT[72], 47: CUT[80], 99: CUT[88]}
T_REL0 = T_GROOVE + 1.05          # the rain stops on him: his arms let go of himself, so the heart is open when it lights
T_REL1 = T_IGNITE + 0.12
HANDMODE = []    # (t0, t1, mode) world-target ranges computed after pass 1
for i, d in enumerate((1, 12, 47, 99)):
    t0 = day_t[d]
    t1 = (day_t[(1, 12, 47, 99)[i + 1]] - 1 / FPS) if i < 3 else T_REL0
    lean, hp, hr, mode = POSE[d]
    for t in (t0, t1):
        seat_keys(he, t, S_X, lean, head_p=hp, head_y=2.0, head_r=hr)
        if mode == "hug":
            up = 0.0024 * max(0.0, lean - 22.0)
            he.key(t, handL=[HUG_L[0] - up, HUG_L[1], HUG_L[2] + 2.2 * up], handR=[HUG_R[0] - up, HUG_R[1], HUG_R[2] + 2.2 * up],
                   elbowL=[0.2, 0.7 + 40 * up, -0.6 + 30 * up], elbowR=[0.2, -0.7 - 40 * up, -0.6 + 30 * up], wL=0.0, wR=0.0)
        else:
            he.key(t, wL=1.0, wR=1.0, elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
    if mode == "knees":
        HANDMODE.append((t0, t1))
HANDMODE.append((T_REL0, DUR))
he.key(T_REL1, wL=1.0, wR=1.0, elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
# DAY 1: a tiny turn as the warm light passes
he.key(2.75, head_p=20.0, head_y=-14.0)      # lifts his eyes after the warm light ... it is gone
he.key(3.95, head_p=25.0, head_y=1.0)
# DAY 100: under the umbrella he lifts his head and looks up at him
T_LOOKUP = T_GROOVE + 0.45
he.key(T_GROOVE + 0.35, lean=37.0, head_p=40.0, head_y=2.0, head_r=7.0)
he.key(T_LOOKUP + 0.75, lean=31.0, head_p=16.0, head_y=8.0, head_r=2.0)
he.key(T_IGNITE + 0.45, lean=24.0, head_p=-12.0, head_y=22.0, head_r=-3.0)
he.key(19.15, lean=20.0, head_p=-14.0, head_y=24.0, head_r=-3.0)
# follows him as he sits down beside him (to his left = +x)
he.key(20.05, lean=17.0, head_p=-6.0, head_y=30.0)
he.key(21.05, lean=14.0, head_p=2.0, head_y=38.0, head_r=-5.0)
he.key(T_GAP, lean=10.0, head_p=2.0, head_y=30.0, head_r=-4.0)
he.key(24.2, lean=9.0, head_p=-4.0, head_y=6.0, head_r=0.0)      # both watch the sun come up
he.key(DUR, lean=9.0, head_p=-5.0, head_y=4.0, head_r=3.0)
he.key(DUR, root=[S_X, PEL_Y], hip_h=PEL_H)
A.add_shiver(he, 0.0, fr(T_GROOVE + 1.2), amp=0.8, seed=31)

# ---------------- passer-by walks (A: days 1, 47, 100 / B: days 12, 99)
VIS = {"him": [(0.0, CUT[72]), (CUT[80], CUT[88]), (CUT[92], DUR + 1)],
       "she": [(CUT[72], CUT[80]), (CUT[88], CUT[92])]}

pass_walk(pa, -1.6, 5.4, 2.1, S_X, v=1.0, first="R")          # day 1: glances at him
hold_umbrella(pa, -1.6, 5.4)
pass_walk(pb, 2.6, 9.0, 5.7, S_X, first="L")           # day 12: a quick glance
hold_umbrella(pb, 2.6, 9.0)
pass_walk(pa, 5.95, 11.75, 9.0, S_X, v=1.32, first="R")  # day 47: doesn't look
hold_umbrella(pa, 5.95, 11.75)
pass_walk(pb, 9.7, 16.5, 13.05, S_X, v=1.25, dips=((13.05, 0.45, 0.5),), first="L")   # day 99: slows, looks, walks on
hold_umbrella(pb, 9.7, 16.5)

# day 100: walks past ... and stops in the silence
X_STOP = S_X - 0.72
T100 = 12.45
sc100, D100, st100 = speed_plan(T100, T_SIL + 0.2, 1.25, ramp=0.75)
xs100 = X_STOP + D100
freeze(pa, T100 - 0.02)
pa.key(T100 - 0.01, root=[xs100, W_Y], yaw=180.0); pa.feet_at(T100 - 0.01, xs100, W_Y, 180.0)
pa.key(T100, root=[xs100, W_Y], yaw=180.0); pa.feet_at(T100, xs100, W_Y, 180.0)
pa.walk(T100, T_SIL + 0.2, [(xs100, W_Y), (X_STOP, W_Y)], first="R", speed_curve=sc100, lean=6.0, lift=0.10,
        settle=0.3)
widen_hands(pa, T100, T_SIL + 0.6, "L")
hold_umbrella(pa, T100, T_SIL + 0.2)
# the silence: he stands still, then looks back over his right shoulder at the stoop
T_LOOKBACK = T_SIL + 0.0
pa.key(T_LOOKBACK, head_y=0.0, head_p=2.0, twist=0.0)
pa.key(T_LOOKBACK + 0.28, head_y=-58.0, head_p=7.0, twist=-10.0)
pa.key(T_GROOVE - 0.35, head_y=-64.0, head_p=8.0, twist=-12.0)
# groove: he turns back, walks to the stoop and faces him from the front-left
SIT_HEAD0 = np.array([S_X, 1.80, 1.22])
STAND_P = (S_X + 0.52, 1.30)
FACE_SIT = math.degrees(math.atan2(SIT_HEAD0[1] - STAND_P[1], SIT_HEAD0[0] - STAND_P[0]))
T_TURN0, T_TURN1 = T_GROOVE - 0.35, T_GROOVE + 1.15
pa.walk(T_TURN0, T_TURN1, [(X_STOP, W_Y), (X_STOP + 0.6, W_Y + 0.02), STAND_P],
        first="R", end_yaw=FACE_SIT, lift=0.08, arm_swing=0.0, settle=0.25, lean=4.0)
widen_hands(pa, T_TURN0, T_TURN1 + 0.3, "L")
hold_umbrella(pa, T_TURN0, T_TURN1)
# a real turn (about 0.7 s, past the stoop side) instead of flipping to the walking direction
pa.T["yaw"].clear(T_TURN0 - 0.001, T_TURN1 + 0.3)
pa.key(T_TURN0, yaw=180.0)
pa.key(T_TURN0 + 0.72, yaw=28.0)
pa.key(T_TURN0 + 0.95, yaw=42.0)
pa.key(T_TURN1 + 0.12, yaw=FACE_SIT)
pa.key(T_TURN1 + 0.4, yaw=FACE_SIT)
pa.T["handL"].clear(T_TURN0 + 0.05, T_TURN1 - 0.1)
pa.key(T_TURN0 + 0.4, handL=[0.03, HANG + 0.08, -0.53])       # free arm swings clear of the quick turn step
pa.key(T_TURN1 - 0.05, handL=[0.03, HANG, -0.55])
pa.T["twist"].clear(T_TURN0, T_TURN0 + 0.7)
pa.key(T_TURN0, twist=-12.0)
pa.key(T_TURN0 + 0.65, twist=0.0)
pa.key(T_TURN0 + 0.72, head_y=42.0, head_p=10.0)               # his eyes stay on him through the turn
pa.key(T_TURN0 + 1.05, head_y=26.0, head_p=16.0)
pa.key(T_TURN1 + 0.1, head_y=0.0, head_p=26.0, twist=0.0)     # looks down at him
pa.key(T_IGNITE + 0.6, head_y=0.0, head_p=24.0)
pa.key(19.10, head_y=2.0, head_p=22.0, lean=6.0)
# shifts to the seat beside him (body still towards him), turns and sits, umbrella kept over him
SIT_STAND = (P_X, FEET_Y)
pa.walk(19.15, 20.10, [STAND_P, SIT_STAND], first="R", face=FACE_SIT, end_yaw=YAW, lift=0.07, arm_swing=0.0,
        settle=0.2, lean=4.0)
widen_hands(pa, 19.15, 20.35, "L")
pa.T["handL"].clear(19.16, 20.29)
pa.key(19.5, handL=[0.03, HANG + 0.05, -0.54])
pa.key(19.45, head_y=10.0, head_p=18.0)
pa.key(20.30, lean=6.0, root=[P_X, SIT_STAND[1]], hip_h=A.STAND_H, head_y=-38.0, head_p=10.0)
pa.key(20.70, lean=30.0, root=[P_X, PEL_Y - 0.24], hip_h=PEL_H + 0.07, head_y=-34.0, head_p=4.0)
pa.key(21.15, lean=12.0, root=[P_X, PEL_Y], hip_h=PEL_H, head_y=-40.0, head_p=4.0, head_r=6.0)
pa.key(T_GAP, lean=10.0, head_y=-30.0, head_p=2.0)
pa.key(24.2, lean=9.0, head_y=-4.0, head_p=-4.0, head_r=-2.0)
pa.key(DUR, lean=9.0, head_y=-6.0, head_p=-4.0, head_r=-3.0)
pa.key(DUR, root=[P_X, PEL_Y], hip_h=PEL_H)
pa.key(20.30, handL=[0.02, HANG, -0.56], wL=0.0)
pa.key(20.57, handL=[0.27, HANG + 0.05, -0.33], wL=0.0)      # the free hand comes forward onto the knee
pa.key(20.88, handL=[0.35, 0.25, -0.17])
pa.key(21.15, handL=[0.36, 0.17, -0.27], wL=1.0)
pa.key(DUR, wL=1.0)

# glances (head yaw towards the sitter's head)
SIT_HEAD = np.array([S_X, 1.95, 1.33])


def glance(ch, t_on, t_hold, t_off, amount=1.0, pitch=8.0):
    a, p = A.look_angles(ch, t_hold, SIT_HEAD)
    ch.key(t_on, head_y=0.0, head_p=0.0)
    ch.key(t_hold - 0.15, head_y=a * amount, head_p=p * 0.6 + pitch)
    ch.key(t_hold + 0.15, head_y=a * amount, head_p=p * 0.6 + pitch)
    ch.key(t_off, head_y=0.0, head_p=2.0)


glance(pa, 0.8, 1.5, 2.6)                       # day 1: curious look
glance(pb, 4.8, 5.3, 5.95, amount=0.9)           # day 12: quick glance
pa.key(7.5, head_y=0.0, head_p=10.0)              # day 47: eyes down, doesn't look
pa.key(11.5, head_y=0.0, head_p=10.0)
glance(pb, 12.1, 12.85, 13.55, amount=1.0, pitch=4.0)   # day 99: looks... and still walks on

# ------------------------------------------------------------------ evaluate pass 1 -> world hand targets
res = {c.name: c.evaluate(ts) for c in (he, pa, pb)}


def knee_hand(r, i, sd):
    """hand resting on top of the knee (sphere on the thigh's end, no overlap)"""
    k = r["knee" + sd][i]
    hp_ = r["hip" + sd][i]
    along = (k - hp_) / np.linalg.norm(k - hp_)
    return k - along * 0.05 + np.array([0, 0, A.R_TH + A.R_HAND - 0.004])


rH = res["he"]
for (t0, t1) in HANDMODE:
    for i in range(NF):
        t = ts[i]
        if t0 - 1e-6 <= t <= t1 + 1e-6:
            he.T["handLw"].key(t, knee_hand(rH, i, "L"))
            he.T["handRw"].key(t, knee_hand(rH, i, "R"))
            if t < T_REL0 - 1e-6:
                he.T["wL"].key(t, 1.0)
                he.T["wR"].key(t, 1.0)

# ---------------- DAY 100 umbrella in world space: held out over him, then shared
rA = res["him"]
T_OVER0 = T_GROOVE + 0.70
T_OVER1 = T_GROOVE + 1.35
fs_ = np.array([math.cos(math.radians(FACE_SIT)), math.sin(math.radians(FACE_SIT)), 0.0])
rs_ = np.array([fs_[1], -fs_[0], 0.0])
OVER_SIT = np.array([STAND_P[0], STAND_P[1], g + A.STAND_H + A.LS - 0.06]) + rs_ * A.SHO_W + fs_ * 0.40 + [0, 0, 0.10]
OVER_BOTH = np.array([D + 0.01, 2.07, 1.30])           # grip between them (seated), near chin height
for i in range(NF):
    t = ts[i]
    if t < T_OVER0 - 0.45 or t > DUR + 0.1:
        continue
    if t < T_OVER1:
        w = A.ease((t - (T_OVER0 - 0.45)) / (T_OVER1 - (T_OVER0 - 0.45)))
        p = rA["handR"][i] * (1 - w) + OVER_SIT * w
    elif t < 19.15:
        p = OVER_SIT + np.array([0.0, 0.0, 0.012 * math.sin((t - T_OVER1) * 2.1)])
    elif t < 21.15:
        w = A.ease((t - 19.15) / (21.15 - 19.15))
        p = OVER_SIT * (1 - w) + OVER_BOTH * w + np.array([0.0, 0.0, 0.05 * math.sin(math.pi * w)])
    else:
        p = OVER_BOTH + np.array([0.0, 0.0, 0.008 * math.sin((t - 21.15) * 1.7)])
    pa.T["handRw"].key(t, p)
pa.T["wR"].clear(T_OVER0 - 0.44, DUR + 2)
pa.key(T_OVER0 - 0.45, wR=0.0)
pa.key(T_OVER1, wR=1.0)
pa.key(DUR, wR=1.0)
pa.key(T_OVER1, elbowR=[-0.1, -0.8, -0.6])
pa.key(21.15, elbowR=[0.1, -0.85, -0.5])

res = {c.name: c.evaluate(ts) for c in (he, pa, pb)}
rA = res["him"]
for i in range(NF):
    t = ts[i]
    if t >= 20.55 - 1e-6:
        pa.T["handLw"].key(t, knee_hand(rA, i, "L"))
res = {c.name: c.evaluate(ts) for c in (he, pa, pb)}

# ---------------- umbrella rigs
uA = U.UmbrellaRig(pa, "R")
uB = U.UmbrellaRig(pb, "R")
for rig in (uA, uB):
    rig.tilt.key(0.0, [9.0, 0.0])
# day 100: tilt towards the sitter (world) while held over him and while sharing it
uA.tilt.key(T_OVER0 - 0.45, [9.0, 0.0])
uA.tilt.key(T_OVER1, [0.0, 0.0])
uA.wtilt.key(T_OVER0 - 0.45, [0.0, 0.0])
uA.wtilt.key(T_OVER1, [-9.0, 11.0])       # leans the canopy towards him
uA.wtilt.key(19.15, [-9.0, 11.0])
uA.wtilt.key(21.15, [-8.0, 3.0])          # seated: canopy over both, more of it over him
uA.wtilt.key(DUR, [-11.0, 4.0])

report = []
for c in (he, pa, pb):
    r = res[c.name]
    if c is he:
        report += A.qa(c, r, ts)
        continue
    for (a, b) in VIS[c.name]:
        m = (ts >= a - 1e-6) & (ts < b - 1e-6)
        sub = {k: (v[m] if isinstance(v, np.ndarray) and len(v) == NF else v) for k, v in r.items() if k != "T"}
        sub["T"] = {k: v[m] for k, v in r["T"].items()}
        report += [f"[{a:.2f}-{b:.2f}] " + x for x in A.qa(c, sub, ts[m])]
print("QA:", "\n".join(report) if report else "clean")


# ------------------------------------------------------------------ geometric QA (bodies + umbrella)
def capsules(r):
    segs = [("torso", r["P"], r["C"], A.R_TORSO), ("neck", r["C"], r["H"] - r["hu"] * A.HEAD_R * 0.7, A.R_NECK)]
    for sd in "LR":
        segs += [("ua" + sd, r["sho" + sd], r["elbow" + sd], A.R_UA), ("fa" + sd, r["elbow" + sd], r["hand" + sd], A.R_FA),
                 ("th" + sd, r["hip" + sd], r["knee" + sd], A.R_TH), ("sh" + sd, r["knee" + sd], r["ankle" + sd], A.R_SH)]
    return segs


def seg_dist(p, a, b):
    ab = b - a
    u = np.clip(np.sum((p - a) * ab, -1) / np.maximum(np.sum(ab * ab, -1), 1e-9), 0, 1)
    return np.linalg.norm(p - (a + ab * u[..., None]), axis=-1)


def seg_seg(a0, a1, b0, b1, n=9):
    """approx min distance between segments (sampled)"""
    best = np.full(len(a0), 1e9)
    for u in np.linspace(0, 1, n):
        best = np.minimum(best, seg_dist(a0 + (a1 - a0) * u, b0, b1))
    return best


def visible_mask(nm):
    if nm == "he":
        return np.ones(NF, bool)
    m = np.zeros(NF, bool)
    for a, b in VIS[nm]:
        m |= (ts >= a) & (ts < b)
    return m


geo = []
can_local = U.canopy_points()
shaft_local = np.array([[0, 0, z] for z in np.linspace(-0.1, U.APEX, 12)])
umb_frames = {}
for rig, nm in ((uA, "him"), (uB, "she")):
    loc, x, d = rig.frames(res[nm], ts)
    umb_frames[nm] = (loc, x, d)
    vm = visible_mask(nm)
    can = U.world_points(can_local, loc, x, d)                  # (F, N, 3)
    shf = U.world_points(shaft_local, loc, x, d)
    for on in ("he", "him", "she"):
        if on != "he" and on != nm:
            continue
        ro = res[on]
        hd = np.linalg.norm(can - ro["H"][:, None, :], axis=-1).min(1)
        bad = vm & (hd < A.HEAD_R + 0.02 + (0.03 if on != "he" else 0.0))
        if bad.any():
            geo.append(f"umbrella({nm}) canopy near {on} head {hd[bad].min()*100:.1f}cm f{frames[bad][0]}-{frames[bad][-1]}")
        sd = np.linalg.norm(shf - ro["H"][:, None, :], axis=-1).min(1)
        bad = vm & (sd < A.HEAD_R + 0.03)
        if bad.any():
            geo.append(f"umbrella({nm}) shaft near {on} head {sd[bad].min()*100:.1f}cm f{frames[bad][0]}-{frames[bad][-1]}")
        for pn, a, b, rad in capsules(ro):
            if on == nm and pn in ("faR",):
                continue
            dmin = np.full(NF, 1e9)
            for k in range(0, can.shape[1], 3):
                dmin = np.minimum(dmin, seg_dist(can[:, k], a, b))
            bad = vm & (dmin < rad + 0.012)
            if bad.any():
                geo.append(f"umbrella({nm}) canopy touches {on}.{pn} {dmin[bad].min()*100:.1f}cm f{frames[bad][0]}-{frames[bad][-1]}")
# body vs body (sitter vs passer A) and self head vs own limbs
for on, other in (("he", "him"),):
    vm = visible_mask(other)
    ca, cb = capsules(res[on]), capsules(res[other])
    for pn, a0, a1, ra in ca + [("head", res[on]["H"], res[on]["H"], A.HEAD_R)]:
        for qn, b0, b1, rb in cb + [("head", res[other]["H"], res[other]["H"], A.HEAD_R)]:
            dd = seg_seg(a0, a1, b0, b1)
            bad = vm & (dd < ra + rb + 0.005)
            if bad.any():
                geo.append(f"{on}.{pn} touches {other}.{qn} {(dd[bad].min()-ra-rb)*100:.1f}cm f{frames[bad][0]}-{frames[bad][-1]}")
for on in ("he", "him", "she"):
    vm = visible_mask(on)
    r = res[on]
    for pn, a, b, rad in capsules(r):
        if pn in ("neck", "torso"):
            continue
        dd = seg_dist(r["H"], a, b)
        bad = vm & (dd < A.HEAD_R + rad + 0.004)
        if bad.any():
            geo.append(f"{on} head touches own {pn} {(dd[bad].min()-A.HEAD_R-rad)*100:.1f}cm f{frames[bad][0]}-{frames[bad][-1]}")
    # hands vs own thighs / other hand overlap is fine (clasp); forearm vs thigh
    for sd in "LR":
        for th in "LR":
            dd = seg_seg(r["elbow" + sd], r["hand" + sd], r["hip" + th], r["knee" + th])
            dh = seg_dist(r["hand" + sd], r["hip" + th], r["knee" + th]) - (A.R_HAND - A.R_FA)
            dd = np.minimum(dd, dh)
            bad = vm & (dd < A.R_FA + A.R_TH - 0.012)
            if bad.any():
                geo.append(f"{on} forearm{sd} into thigh{th} {(dd[bad].min()-A.R_FA-A.R_TH)*100:.1f}cm f{frames[bad][0]}-{frames[bad][-1]}")
print("GEO QA:", "\n  ".join([""] + geo) if geo else "clean")

def frame_report():
    """project heads / umbrella into each shot camera (Blender pinhole, sensor fit auto, 720x1280)"""
    SHOT_LIST = None
    ns = {"CUT": CUT, "D": D, "S_X": S_X, "P_X": P_X, "PEL_Y": PEL_Y, "W_Y": W_Y, "DUR": DUR, "X_STOP": X_STOP,
          "STAND_P": STAND_P, "T_GROOVE": T_GROOVE, "SIT_HEAD0": SIT_HEAD0, "T_GAP": T_GAP, "np": np, "fr": fr, "tb": tb}
    exec(open(os.path.join(HERE, "v3_shots.py")).read(), ns)
    SL = ns["SHOT_LIST"]
    for k, (nm, t0, (cn, loc, tgt, lens, fs, focus), push) in enumerate(SL):
        t1 = SL[k + 1][1] if k + 1 < len(SL) else DUR
        loc, tgt = np.array(loc, float), np.array(tgt, float)
        fw = (tgt - loc) / np.linalg.norm(tgt - loc)
        rt = np.cross(fw, [0, 0, 1.0]); rt /= np.linalg.norm(rt)
        upv = np.cross(rt, fw)
        tv = 18.0 / lens; th = tv * 720 / 1280
        print(f"-- {nm} {t0:.2f}-{t1:.2f} lens {lens}")
        for t in (t0 + 0.05, (t0 + t1) / 2, t1 - 0.05):
            i = min(int(round(t * FPS)), NF - 1)
            out = []
            for on in ("he", "him", "she"):
                if not visible_mask(on)[i]:
                    continue
                Hh = res[on]["H"][i]; d = Hh - loc
                z = d @ fw
                x = 0.5 + (d @ rt) / z / (2 * th); y = 0.5 - (d @ upv) / z / (2 * tv)
                rad = A.HEAD_R / z / (2 * tv)
                fp = 0.5 - ((res[on]["ankleL"][i] - loc) @ upv) / ((res[on]["ankleL"][i] - loc) @ fw) / (2 * tv)
                out.append(f"{on}:({x:.2f},{y:.2f}) r{rad:.3f} foot_y{fp:.2f}")
            for nm2 in ("him", "she"):
                if visible_mask(nm2)[i]:
                    l_, x_, d_ = umb_frames[nm2]
                    ap = l_[i] + d_[i] * U.APEX
                    dd = ap - loc; z = dd @ fw
                    out.append(f"apex_{nm2}:({0.5 + (dd @ rt) / z / (2 * th):.2f},{0.5 - (dd @ upv) / z / (2 * tv):.2f})")
            print(f"   t={t:5.2f} " + "  ".join(out))


if "frames-check" in sys.argv:
    frame_report()
    sys.exit(0)

# ------------------------------------------------------------------ build scene
reset()
sb, objs = S.build_street(x_offset=X0)
world = S.sky("blend")
moon = S.moon(strength=0.45, color=(0.42, 0.62, 1.0))
sc = S.render_setup(spp=16)
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, NF

bodies = {
    "he": C.Body("he", grey=C.COLD, white=C.WARM),
    "him": C.Body("him", cap=True, grey=C.COLD, white=C.WARM),
    "she": C.Body("she", cap=True, grey=C.COLD, white=C.WARM),
}
for nm, b in bodies.items():
    b.bake(res[nm], frames)
umbs = {}
for nm, rig, tag in (("him", uA, "him_umb"), ("she", uB, "she_umb")):
    ob = U.build_umbrella(tag, collection("Char_" + nm))
    rig.bake(ob, res[nm], ts, frames)
    umbs[nm] = ob


def F(t):
    return int(round(t * FPS)) + 1


# visibility of the two passer-by rigs (hidden rigs teleport between days)
def vis_keys(nm):
    keys = [(1, False)]
    for a, b in VIS[nm]:
        keys += [(F(a), True), (F(b), False)]
    return [(f, v) for f, v in keys if f >= 1]


def park_hidden(ob, vk, visible):
    """Hide a rig without keying hide_render (keyed hide_render overrides the renderer's own hiding of
    characters in the background plate and leaves a ghost).  Hidden frames: 1/10000 scale, tucked inside
    the sitter's torso, so nothing shows, nothing casts a shadow and the crop border stays tight."""
    act = ob.animation_data.action
    rh_ = res["he"]
    spot = rh_["P"] + rh_["sp"] * 0.2
    hid = ~visible
    for i in range(3):
        fc = C.ensure_fcurve(act, ob, "location", index=i)
        co = np.empty(2 * len(fc.keyframe_points), np.float32)
        fc.keyframe_points.foreach_get("co", co)
        assert len(co) == 2 * NF
        co[1::2][hid] = spot[hid, i]
        fc.keyframe_points.foreach_set("co", co)
        fc.update()
    for f, v in vk:
        ob.scale = (1, 1, 1) if v else (1e-4, 1e-4, 1e-4)
        ob.keyframe_insert("scale", frame=f)
    for i in range(3):
        for k in C.ensure_fcurve(act, ob, "scale", index=i).keyframe_points:
            k.interpolation = 'CONSTANT'


for nm in ("him", "she"):
    vk = vis_keys(nm)
    visible = np.zeros(NF, bool)
    for f, v in vk:
        visible[frames >= f] = v
    for ob in list(bodies[nm].objs.values()) + [umbs[nm]]:
        park_hidden(ob, vk, visible)

# ------------------------------------------------------------------ materials over time
b = bodies
b["he"].key_material(F(0), alive=0.04, glow=0.0, heart=0.0)
b["he"].key_material(F(T_IGNITE), alive=0.04, glow=0.0, heart=0.0)
b["he"].key_material(F(T_IGNITE + 0.3), alive=0.05, glow=0.04, heart=40.0)     # first beat of the heart
b["he"].key_material(F(CUT[104]) - 1, alive=0.10, glow=0.08, heart=30.0)
b["he"].key_material(F(CUT[104]), alive=0.85, glow=0.36, heart=26.0)      # the warmth arrives across the cut (no lilac in-betweens)
b["he"].key_material(F(21.4), alive=1.0, glow=0.5, heart=26.0)
b["he"].key_material(F(T_GAP - 0.05), alive=1.0, glow=0.5, heart=26.0)
b["he"].key_material(F(T_GAP + 0.12), alive=1.0, glow=0.62, heart=48.0)        # flare on the gap
b["he"].key_material(F(T_GAP + 0.7), alive=1.0, glow=0.52, heart=28.0)
for nm in ("him", "she"):
    b[nm].key_material(F(0), alive=1.0, glow=0.5, heart=26.0)

glow_lights = []


def energy_vis(ld, keys, nm):
    """keyed energy, forced to 0 while the rig is hidden"""
    for tt, e in keys:
        ld.energy = e
        ld.keyframe_insert("energy", frame=F(tt))
    if nm == "he":
        return
    vk = vis_keys(nm)
    cur = None
    for f, v in vk:
        tt = (f - 1) / FPS
        e = float(np.interp(tt, [k[0] for k in keys], [k[1] for k in keys])) if v else 0.0
        if f > 1:
            ld.energy = ld.energy  # keep
            prev_e = 0.0 if v else float(np.interp((f - 2) / FPS, [k[0] for k in keys], [k[1] for k in keys]))
            ld.energy = prev_e
            ld.keyframe_insert("energy", frame=f - 1)
        ld.energy = e
        ld.keyframe_insert("energy", frame=f)


for nm, keys, hkeys in (("he", [(0, 0), (T_IGNITE, 0), (CUT[104] - 1 / FPS, 3), (CUT[104], 16), (21.4, 26), (DUR, 26)],
                         [(0, 0), (T_IGNITE, 0), (T_IGNITE + 0.3, 7), (T_IGNITE + 2.2, 5), (T_GAP, 5), (T_GAP + 0.12, 9), (T_GAP + 0.7, 5.5), (DUR, 5.5)]),
                        ("him", [(0, 26), (DUR, 26)], [(0, 5), (DUR, 5)]),
                        ("she", [(0, 26), (DUR, 26)], [(0, 5), (DUR, 5)])):
    r = res[nm]
    ld = bpy.data.lights.new("glow_" + nm, "POINT")
    ld.color = (1.0, 0.80, 0.56)
    ld.shadow_soft_size = 0.25
    lo = bpy.data.objects.new("glow_" + nm, ld)
    collection("Char_" + nm).objects.link(lo)
    gpos = r["P"] + r["sp"] * 0.35 + r["fb"] * 0.25
    C.key_object(lo, frames, gpos, np.tile([1.0, 0, 0, 0], (NF, 1)))
    energy_vis(ld, keys, nm)
    glow_lights.append(lo)
    hd = bpy.data.lights.new("heartL_" + nm, "POINT")
    hd.color = (1.0, 0.08, 0.1)
    hd.shadow_soft_size = 0.05
    ho = bpy.data.objects.new("heartL_" + nm, hd)
    collection("Char_" + nm).objects.link(ho)
    hpos = r["P"] + r["sp"] * (A.LS * 0.7) + r["fb"] * 0.2
    C.key_object(ho, frames, hpos, np.tile([1.0, 0, 0, 0], (NF, 1)))
    energy_vis(hd, hkeys, nm)
    glow_lights.append(ho)

# ------------------------------------------------------------------ lighting over time (night -> dawn)
L = [o for o in bpy.data.collections["SetLights"].objects if o.type == 'LIGHT' and o.name != "moon"]
for o in L:
    e = o.data.energy
    o.data.keyframe_insert("energy", frame=F(T_SUN0))
    o.data.energy = e * 0.35
    o.data.keyframe_insert("energy", frame=F(T_SUN1))
sun_o = S.sun_light([(F(T_SUN0), 0.0), (F(T_SUN1), S.SUN_ENERGY)])
moon.data.keyframe_insert("energy", frame=F(T_SUN0))
moon.data.energy = 0.0
moon.data.keyframe_insert("energy", frame=F(T_SUN1))
S.key_sunmix(world, F(T_SUN0), F(T_SUN1))


# ------------------------------------------------------------------ cameras / shots
def cam(name, loc, tgt, lens, focus=None, fstop=2.0):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    co = bpy.data.objects.new(name, cd)
    sc.collection.objects.link(co)
    co.location = loc
    look_at(co, tgt)
    cd.dof.use_dof = True
    cd.dof.focus_distance = focus if focus else (Vector(tgt) - Vector(loc)).length
    cd.dof.aperture_fstop = fstop
    cd.clip_start = 0.05
    return co


exec(open(os.path.join(HERE, "v3_shots.py")).read())   # SHOT_LIST (shared with the framing checker)

REC = ["set_ground", "set_stoop", "set_iron"]
SHOTS = []
for k, (nm, t0, (cn, loc, tgt, lens, fs, focus), push) in enumerate(SHOT_LIST):
    SHOTS.append(dict(name=nm, t0=round(t0, 4), cam=cam(cn, loc, tgt, lens, focus=focus, fstop=fs), push=push,
                      receivers=REC))
for k in range(len(SHOTS)):
    SHOTS[k]["t1"] = SHOTS[k + 1]["t0"] if k + 1 < len(SHOTS) else DUR
print("cuts:", [(x["name"], round(x["t0"], 3)) for x in SHOTS])
for s in SHOTS:
    m = sc.timeline_markers.new(s["name"], frame=F(s["t0"]))
    m.camera = s["cam"]
sc.camera = SHOTS[0]["cam"]

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "v3.blend"))
chars = sorted(o.name for nm in bodies for o in bodies[nm].objs.values()) + sorted(o.name for o in umbs.values())
meta = dict(fps=FPS, dur=DUR, nf=NF, sun=[T_SUN0, T_SUN1],
            shots=[{k: (v.name if k == "cam" else v) for k, v in s.items()} for s in SHOTS],
            chars=chars,
            glow=[o.name for o in glow_lights],
            events=[(c.name,) + e for c in (he, pa, pb) for e in c.events
                    if any(a <= e[1] < bb for a, bb in VIS.get(c.name, [(0, DUR)]))],
            music=dict(offset=MUSIC_OFF, bpm=GRID["bpm"], phase=GRID["phase"], k0=K0,
                       silence=T_SIL, groove=T_GROOVE, ignite=T_IGNITE, gap=T_GAP),
            days=[{"text": d, "t": t} for d, t in DAY],
            umbrella={"A": umbs["him"].name, "B": umbs["she"].name, "over": [T_OVER1, DUR]})
json.dump(meta, open(os.path.join(OUT, "shots.json"), "w"), indent=1)
# captions / cards / grade cues live in git (episodes/v3) and are published next to the blend
import shutil
shutil.copyfile(os.path.join(HERE, "episodes", "v3", "post.json"), os.path.join(OUT, "post.json"))
print("saved", NF, "frames", DUR, "s")
