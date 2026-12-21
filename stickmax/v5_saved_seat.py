"""Video 5 - HE SAVED HER SEAT FOR 50 YEARS.  Builds the scene, animates
everything, bakes it into out/v5/v5.blend and writes shots.json.

usage: python v5_saved_seat.py
Story: every morning an old man keeps the bus-stop seat beside him with her
folded red scarf.  YEAR 1 -> YEAR 23 -> YEAR 49 (he ages, a cane appears).
YEAR 50: a little girl takes the scarf, wraps it round her neck and sits in
the saved seat.  "She never came.  So her granddaughter did."
"""
import sys, os, json, math, time
import numpy as np
import bpy
from mathutils import Vector, Quaternion
from scipy.interpolate import PchipInterpolator
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from bl import *
import set3d as S, anim as A, char3d as C, props_v5 as PV

OUT = os.path.join(HERE, "out", "v5")
os.makedirs(OUT, exist_ok=True)
FPS = A.FPS
DT = 1.0 / FPS
DUR = 30.75
ts = np.arange(0, DUR, DT)
NF = len(ts)
frames = np.arange(NF) + 1
g = S.SW


def F(t):
    return int(round(t * FPS)) + 1


def fr_t(t):
    """time of the first frame of a cut at t (frame-exact)."""
    return round(t * FPS) / FPS


# ------------------------------------------------------------------ layout (bus stop at x=4, as V1)
BX, BY = 4.0, 1.2 + 1.4 - 0.45
SEAT_Z = g + 0.42
PEL_Y = BY + 0.03
PEL_H = SEAT_Z + 0.085 - g
FEET_Y = BY - 0.47
STAND_Y = FEET_Y + 0.02
YAW = -90.0
HE_X = 4.30                    # his place on the bench
SEAT2_X = 3.75                 # the saved seat (his right)
CANE_TIP = np.array([HE_X + 0.30, STAND_Y - 0.07, g])

# ------------------------------------------------------------------ music (Electro Souls from loop time 96.0)
GRID = json.load(open(os.path.join(HERE, "audio", "grid.json")))
BEAT = 60.0 / GRID["bpm"]
MUSIC_OFF = 96.0
B0 = (GRID["phase"] - MUSIC_OFF) % BEAT


def beat(k):
    return B0 + k * BEAT


# cuts on beats: melodic hook | fade+silence (YEAR 1) | sweeps | silence | groove (YEAR 50) ...
CUT_BEATS = [("s01_hook", None), ("s02_y1", 6), ("s03_y1sit", 11), ("s04_y23", 16), ("s05_y49", 22),
             ("s06_y49sit", 27), ("s07_y50", 33), ("s08_pick", 39), ("s09_sit", 45), ("s10_flare", 49),
             ("s11_end", 57)]
CUT = {nm: (0.0 if k is None else fr_t(beat(k))) for nm, k in CUT_BEATS}
T2, T3, T4, T5, T6, T7, T8, T9, T10, T11 = (CUT[n] for n, _ in CUT_BEATS[1:])
T_TWIST = [beat(49), beat(51), beat(53)]          # "So her" / "granddaughter" / "did."
SUN_SHOTS = {"s01_hook", "s04_y23", "s07_y50", "s08_pick", "s09_sit", "s10_flare", "s11_end"}


def shot_at(t):
    return [n for n, _ in CUT_BEATS if CUT[n] <= t + 1e-6][-1]


def is_sun(t):
    return shot_at(t) in SUN_SHOTS


# ------------------------------------------------------------------ authoring helpers
def jump(ch, tc, **state):
    """hard state change at a cut: every track holds its old value until the
    frame before tc, the new state starts at tc."""
    for n, tr in ch.T.items():
        if tr.k:
            tr.key(tc - DT, tr.at(tc - DT))
    ch.key(tc, **state)


def full(ch, t, root, yaw, hip_h, lean, feet, head=(0, 0, 0), handL=(0.02, 0.17, -0.56),
         handR=(0.02, -0.17, -0.56), wL=0.0, wR=0.0, side=0.0, twist=0.0,
         elbowL=(-0.35, 0.6, -0.7), elbowR=(-0.35, -0.6, -0.7), jumpcut=False):
    st = dict(root=list(root), yaw=yaw, hip_h=hip_h, lean=lean, side=side, twist=twist, hip_off=[0, 0, 0],
              head_p=head[0], head_y=head[1], head_r=head[2], handL=list(handL), handR=list(handR),
              wL=wL, wR=wR, elbowL=list(elbowL), elbowR=list(elbowR))
    if feet is not None:
        fx, fy, fyaw, w = feet
        ya = math.radians(fyaw)
        l = np.array([-math.sin(ya), math.cos(ya)])
        st.update(footL=np.r_[np.array([fx, fy]) + l * w, g + A.ANK],
                  footR=np.r_[np.array([fx, fy]) - l * w, g + A.ANK], fyawL=fyaw, fyawR=fyaw,
                  fpitchL=0.0, fpitchR=0.0)
    if jumpcut:
        jump(ch, t, **st)
    else:
        ch.key(t, **st)


def offset_track(ch, name, t0, t1, delta, idx=None):
    tr = ch.T[name]
    for t in list(tr.k):
        if t0 - 1e-6 <= t <= t1 + 1e-6:
            v = tr.k[t].copy()
            if idx is None:
                v = v + delta
            else:
                v[idx] = delta
            tr.k[t] = v


def set_track(ch, name, t0, t1, idx, val):
    offset_track(ch, name, t0, t1, val, idx=idx)


# ------------------------------------------------------------------ characters
he = A.Character("he", HE_X, PEL_Y, YAW, ground=g, dur=DUR)
KS = 0.62                                       # the granddaughter: 0.62 x scale (~1.15 m)
KO = PV.Scaled(KS, SEAT2_X, STAND_Y, g)
kid = A.Character("she", *KO.v2((1.6, 0.92)), 0.0, ground=g, dur=DUR)
c1 = A.Character("c1", 2.2, 0.80, 0.0, ground=g, dur=DUR)
c2 = A.Character("c2", 6.6, 0.40, 180.0, ground=g, dur=DUR)

# --- the scarf on the seat (lying, its folded end towards him)
SEAT_ROT = math.radians(180 + 4)
SEATC = np.array([SEAT2_X, BY - 0.03, SEAT_Z + PV.FOLD_T / 2 + 0.0015])
Q_SEAT = np.array(Quaternion((0, 0, 1), SEAT_ROT)[:])
RX = np.array([math.cos(SEAT_ROT), math.sin(SEAT_ROT), 0.0])   # scarf local +x in world
REST = SEATC - RX * 0.15 + np.array([0, 0, 0.073])             # his hand resting on its folded end
STROKE = RX * 0.13                                              # one stroke along the scarf


def seat_pose_he(t, lean=15.0, side=-8.0, head=(12, -30, 0), on_scarf=True, cane=True, jumpcut=False):
    full(he, t, root=[HE_X, PEL_Y], yaw=YAW, hip_h=PEL_H, lean=lean, side=side,
         feet=(HE_X, STAND_Y, YAW, 0.1), head=head,
         handL=(0.36, 0.15, -0.36), handR=(0.36, -0.15, -0.36),
         wL=1.0 if cane else 0.0, wR=1.0 if on_scarf else 0.0, jumpcut=jumpcut)
    if on_scarf:
        he.T["handRw"].key(t, REST)


# =========================== HOOK (Year 50 morning, sunrise) =====================
seat_pose_he(0.0)
he.T["handRw"].key(0.9, REST + STROKE * 0.25)
he.T["handRw"].key(1.7, REST)
he.T["handRw"].key(2.5, REST + STROKE * 0.45)                   # a last slow stroke into the silence
he.T["handRw"].key(T2 - DT, REST + STROKE * 0.15)
he.key(1.2, head_p=13, head_y=-33)
he.key(2.6, head_p=17, head_y=-36, head_r=-4)

# =========================== YEAR 1 (rain night) =================================
P1 = [(0.9, 0.82), (2.9, 0.95), (3.85, 1.55), (HE_X, STAND_Y)]
full(he, T2, root=P1[0], yaw=0.0, hip_h=A.STAND_H, lean=3.0, feet=(P1[0][0], P1[0][1], 0.0, 0.1),
     head=(-2, 0, 0), handR=(0.03, -0.22, -0.55), wL=0.0, wR=0.0, jumpcut=True)
he.T["handRw"].key(T2, REST)
T1_ARR = 6.10
he.walk(T2 + DT, T1_ARR, P1, first="R", end_yaw=YAW, lift=0.10, lean=4.0, arm_swing=16.0, settle=0.12)
set_track(he, "handR", T2, T1_ARR + 0.12, 1, -0.225)            # carry: hand out from the thigh
he.key(T2 + 0.4, head_p=-2, head_y=0)
he.key(4.6, head_p=0, head_y=12)                                # glances at the shelter (his left)
he.key(5.5, head_p=4, head_y=-6)
# sit down (young: brisk)
TS0 = T1_ARR + 0.12
he.key(TS0, lean=4, root=[HE_X, STAND_Y], hip_h=A.STAND_H)
he.key(TS0 + 0.40, lean=30, root=[HE_X, PEL_Y - 0.22], hip_h=PEL_H + 0.06)
he.key(TS0 + 0.82, lean=9, root=[HE_X, PEL_Y], hip_h=PEL_H)
he.key(TS0 + 0.30, handR=[0.22, -0.24, -0.42], head_p=10, head_y=-20)
he.key(TS0 + 0.75, handR=[0.30, -0.24, -0.32])
# place the scarf on the seat beside him, smooth it, look down the street for her
PL1 = (TS0 + 0.80, TS0 + 1.25)                                  # blend window (world)
he.key(PL1[0], wR=0.0, side=0)
he.key(PL1[0] + 0.12, wR=1.0)
he.key(PL1[1], side=-10, head_p=24, head_y=-34)
he.T["handRw"].key(PL1[1] + 0.12, REST)
he.T["handRw"].key(PL1[1] + 0.45, REST + STROKE)
he.T["handRw"].key(T4 - 0.15, REST + STROKE * 0.2)
he.key(T4 - 0.45, head_p=2, head_y=-74)

# =========================== YEAR 23 (sunrise) ====================================
seat_pose_he(T4, lean=12, side=-8, head=(8, -30, 0), cane=False, jumpcut=True)
he.T["handRw"].key(T4 + 0.5, REST)
he.T["handRw"].key(T4 + 0.95, REST + STROKE)
he.T["handRw"].key(T4 + 1.4, REST + STROKE * 0.1)
he.T["handRw"].key(T4 + 1.85, REST + STROKE * 0.9)
he.T["handRw"].key(T4 + 2.3, REST + STROKE * 0.2)
he.key(T4 + 1.2, head_p=12, head_y=-32)
he.key(T4 + 1.9, head_p=0, head_y=-78)                           # still looking for her
he.key(T5 - 0.2, head_p=6, head_y=-76)

# =========================== YEAR 49 (rain night, cane) ===========================
P49 = [(2.75, 0.88), (3.55, 1.0), (4.05, 1.55), (HE_X, STAND_Y)]
H49 = A.STAND_H - 0.025
full(he, T5, root=P49[0], yaw=0.0, hip_h=H49, lean=16.0, feet=(P49[0][0], P49[0][1], 0.0, 0.1),
     head=(-8, 0, 0), handR=(0.04, -0.225, -0.53), wL=1.0, wR=0.0, jumpcut=True)
T49_ARR = 13.25
he.walk(T5 + DT, T49_ARR, P49, first="R", step=0.40, lift=0.05, lean=6.0, arm_swing=5.0,
        end_yaw=YAW, settle=0.12)
offset_track(he, "lean", T5 + DT, T49_ARR + 0.12, 12.0)          # stooped all the way
set_track(he, "handR", T5, T49_ARR + 0.12, 1, -0.225)
he.key(T5 + 0.5, head_p=-8, head_y=0)
he.key(12.4, head_p=-4, head_y=-10)
# sits down carefully: knees bend first, weight on the cane, then lowers
TS1 = T49_ARR + 0.12
he.key(TS1, lean=18, root=[HE_X, STAND_Y], hip_h=H49, head_p=-2, head_y=-8)
he.key(TS1 + 0.50, lean=30, root=[HE_X, PEL_Y - 0.12], hip_h=PEL_H + 0.24)
he.key(TS1 + 1.00, lean=36, root=[HE_X, PEL_Y - 0.21], hip_h=PEL_H + 0.07, head_p=6)
he.key(TS1 + 1.45, lean=16, root=[HE_X, PEL_Y], hip_h=PEL_H, head_p=14, head_y=-24)
he.key(TS1 + 0.5, handR=[0.20, -0.25, -0.44])
he.key(TS1 + 1.3, handR=[0.30, -0.24, -0.30])
PL49 = (TS1 + 1.45, TS1 + 1.95)
he.key(PL49[0], wR=0.0, side=0)
he.key(PL49[0] + 0.12, wR=1.0)
he.key(PL49[1], side=-9, head_p=24, head_y=-34)
he.T["handRw"].key(PL49[1] + 0.10, REST)
he.T["handRw"].key(PL49[1] + 0.50, REST + STROKE * 0.8)
he.T["handRw"].key(T7 - 0.10, REST + STROKE * 0.3)
he.key(T7 - 0.25, head_p=32, head_y=-30, lean=19)               # head bows in the silence

# =========================== YEAR 50 (sunrise): the granddaughter =================
seat_pose_he(T7, head=(12, -30, 0), jumpcut=True)
he.key(T7 + 0.7, head_p=4, head_y=-62)                           # hears small steps
he.key(T7 + 1.4, head_p=2, head_y=-72)
he.key(17.6, head_p=10, head_y=-64)
he.key(18.3, wR=1.0)
he.key(18.75, wR=0.0, side=-3)
he.key(19.2, head_p=16, head_y=-58)
he.key(20.4, head_p=6, head_y=-56)
# seated together: he looks down at her, his hand comes to rest on her head
he.key(T9, head_p=18, head_y=-50, side=-4)
HAND_ON = (22.15, 22.9)
he.key(HAND_ON[0], wR=0.0)
he.key(HAND_ON[1], wR=1.0, side=-7, head_p=26, head_y=-46)
he.key(24.4, head_r=-7)
he.key(30.7, head_p=27, head_y=-44)

# ------------------------------------------------------------------ the granddaughter (virtual space)
KW = lambda p: KO.v2(p)
kid.key(0.0, footL=np.r_[KW((1.6, 0.92 + 0.062)), g + A.ANK], footR=np.r_[KW((1.6, 0.92 - 0.062)), g + A.ANK])
PK = [(1.6, 0.92), (2.9, 1.0), (SEAT2_X, 1.70)]
kid.key(T7, head_p=0, head_y=0)
TK_ARR = 17.95
kid.walk(T7 + 0.05, TK_ARR, [tuple(KW(p)) for p in PK], first="L", step=0.60, lift=0.12, lean=4.0,
         arm_swing=26.0, end_yaw=90.0, settle=0.2)
kid.key(16.6, head_p=-4, head_y=-30)                             # sees him
kid.key(17.6, head_p=24, head_y=-8)                              # sees the scarf
# pick it up
TG = 19.25
KR = KO.v2((SEAT2_X, 1.70))
kid.key(TK_ARR + 0.2, lean=4, hip_h=A.STAND_H, root=list(KR))
kid.key(18.75, lean=14, head_p=30, head_y=0)
kid.key(TG - 0.05, lean=40, hip_h=A.STAND_H - 0.05, head_p=26)
kid.key(TG + 0.25, lean=36)
kid.key(TG + 0.75, lean=8, hip_h=A.STAND_H, head_p=14)
kid.key(20.4, head_p=-6, head_y=-34)                             # looks up at him
kid.key(21.2, head_p=-10, head_y=-40)
kid.key(18.7, wL=0.0, wR=0.0, elbowL=[-0.2, 0.7, -0.6], elbowR=[-0.2, -0.7, -0.6])
kid.key(19.0, wL=1.0, wR=1.0)
# seated in the saved seat, wearing it; leans against him, feet swinging
KSEAT_HIP = (SEAT_Z - g) / KS + 0.085
KSR = KO.v2((SEAT2_X, PEL_Y - 0.06))
full(kid, T9, root=KSR, yaw=YAW, hip_h=KSEAT_HIP, lean=6, feet=None, head=(4, 34, 0),
     handL=(0.30, 0.12, -0.32), handR=(0.30, -0.12, -0.32), wL=0.0, wR=0.0, jumpcut=True)
kid.key(T9 + 0.25, head_p=0, head_y=36)
kid.key(22.3, side=16, head_r=-14, head_y=26, head_p=6, lean=8)
kid.key(23.1, side=19, head_r=-18, head_y=18, head_p=10)
kid.key(30.7, side=19, head_r=-19, head_y=16, head_p=12)
# dangling feet: ankles on the arc around the knee (thigh rests level on the seat)
yk = math.radians(YAW)
fk = np.array([math.cos(yk), math.sin(yk)]); lk = np.array([-math.sin(yk), math.cos(yk)])
hip_z = g + KSEAT_HIP
for sd in "LR":                                                  # hold planted feet until the cut
    kid.T["foot" + sd].key(T9 - DT, kid.T["foot" + sd].at(T9 - DT))
    kid.T["fyaw" + sd].key(T9 - DT, kid.T["fyaw" + sd].at(T9 - DT))
    kid.T["fpitch" + sd].key(T9 - DT, 0.0)
for k, tt in enumerate(np.arange(T9, DUR + 0.2, 0.15)):
    amp = 14.0 * (0.4 + 0.6 * A.sstep((tt - T9) / 0.8)) * (1 - 0.6 * A.sstep((tt - 26.0) / 3.0))
    for sd, sg, ph in (("L", 1, 0.0), ("R", -1, math.pi)):
        a = math.radians(amp * math.sin(2 * math.pi * (tt - T9) / 1.35 + ph))
        knee = np.r_[np.asarray(KSR) + fk * A.TH + lk * (A.HIP_W * sg), hip_z]
        ank = knee + np.r_[fk * (A.SH * math.sin(a)), -A.SH * math.cos(a)]
        kid.T["foot" + sd].key(tt, ank)
        kid.T["fyaw" + sd].key(tt, YAW)
        kid.T["fpitch" + sd].key(tt, 20.0)

# ------------------------------------------------------------------ commuters (YEAR 23)
c1.feet_at(0.0, 2.2, 0.80, 0.0)
c2.feet_at(0.0, 6.6, 0.40, 180.0)
c1.walk(7.70, 11.0, [(2.2, 0.80), (6.8, 0.80)], first="R", lean=4.0, arm_swing=22.0)
c2.walk(7.66, 10.9, [(6.6, 0.40), (1.9, 0.40)], first="L", lean=5.0, arm_swing=20.0)
c1.key(7.7, head_y=0, head_p=-4); c1.key(8.8, head_y=6, head_p=0)
c2.key(7.7, head_y=0, head_p=8); c2.key(9.0, head_y=-4, head_p=10)


# ------------------------------------------------------------------ evaluate
def eval_all():
    r = {"he": he.evaluate(ts), "c1": c1.evaluate(ts), "c2": c2.evaluate(ts)}
    rk_v = kid.evaluate(ts)
    return r, rk_v


res, rk_v = eval_all()
rk = KO.world_res(rk_v)
rH = res["he"]

# ------------------------------------------------------------------ cane (hook, Year 49 walk, Year 50)
cane_vis = (ts < T2 - 1e-6) | (ts >= T5 - 1e-6)
tip = np.tile(CANE_TIP, (NF, 1)).astype(float)
TS1 = T49_ARR + 0.12
walk49 = (ts >= T5 - 1e-6) & (ts <= TS1 + 1e-6)
fR = rH["T"]["footR"]
fy = np.radians(rH["T"]["fyawR"][:, 0])
off_f, off_l = 0.07, 0.40
tip_w = np.c_[fR[:, 0] + off_f * np.cos(fy) - off_l * np.sin(fy),
              fR[:, 1] + off_f * np.sin(fy) + off_l * np.cos(fy),
              g + (fR[:, 2] - (g + A.ANK)) * 1.15]
tip[walk49] = tip_w[walk49]
tip[ts > TS1] = tip_w[np.searchsorted(ts, TS1)]
# natural left-hand place: standing/walking vs seated (blend by pelvis height)
sit_w = np.clip((A.STAND_H - (rH["P"][:, 2] - g)) / (A.STAND_H - PEL_H), 0, 1)
nat_stand = np.array([0.16, 0.24, -0.40]); nat_sit = np.array([0.30, 0.20, -0.30])
nat = nat_stand[None] * (1 - sit_w[:, None]) + nat_sit[None] * sit_w[:, None]
hnat = rH["S"] + rH["fb"] * nat[:, :1] + rH["lb"] * nat[:, 1:2] + rH["sp"] * nat[:, 2:3]
handle = tip + C.unit3(hnat - tip) * PV.LC
for i in np.where(cane_vis)[0]:
    he.T["handLw"].key(ts[i], handle[i])
cane_taps = [e[1] for e in he.events if e[0] == "step" and e[2] == "R" and T5 <= e[1] <= TS1 + 0.2]


# ------------------------------------------------------------------ folded scarf: carry / place / pick up
def hang_pose(r, i):
    d = C.unit3(r["handR"][i] - r["elbowR"][i])
    c = r["handR"][i] + d * 0.15
    q = PV.frames_to_quats(d[None], r["lb"][i][None])[0]
    return c, q


fold_pos = np.tile(SEATC, (NF, 1)).astype(float)
fold_q = np.tile(Q_SEAT, (NF, 1)).astype(float)
carry = ((ts >= T2 - 1e-6) & (ts < PL1[0])) | ((ts >= T5 - 1e-6) & (ts < PL49[0]))
GRIP_HANG = np.array([-0.15, 0.0, 0.0]); GRIP_LIE = np.array([-0.15, 0.0, 0.073])
place_win = [(a, b) for (a, b) in (PL1, PL49)]


def place_pose(r, i, a, b):
    w = float(A.ease((ts[i] - a) / (b - a)))
    c0, q0 = hang_pose(r, i)
    c = c0 * (1 - w) + SEATC * w
    q = PV.quat_slerp([q0], [Q_SEAT], [w])[0]
    grip = GRIP_HANG * (1 - w) + GRIP_LIE * w
    return c, q, c + PV.quat_rotate(q[None], grip[None])[0]


for (a, b) in place_win:
    for i in np.where((ts >= a) & (ts <= b))[0]:
        he.T["handRw"].key(ts[i], place_pose(rH, i, a, b)[2])
    he.T["handRw"].key(b + DT, REST)

# the granddaughter's pick-up path (world), grips at both ends
i_ch = int((TG + 0.75) * FPS)
i_nk = int(20.75 * FPS)
chest_c = rk["C"][i_ch] + rk["fb"][i_ch] * 0.14 - rk["sp"][i_ch] * 0.07
neck_c = rk["C"][i_nk] + rk["fb"][i_nk] * 0.13 + rk["sp"][i_nk] * 0.02
q_chest = PV.frames_to_quats(RX[None], -rk["fb"][i_ch][None])[0]
pick_path = [(TG, SEATC, Q_SEAT), (TG + 0.32, SEATC + np.array([0, -0.03, 0.08]), Q_SEAT),
             (TG + 0.80, chest_c, q_chest), (20.75, neck_c, q_chest), (T9, neck_c, q_chest)]
pp_t = np.array([p[0] for p in pick_path])
pp_f = PchipInterpolator(pp_t, np.array([p[1] for p in pick_path]), axis=0)
GRIP_KL = np.array([0.165, 0.0, 0.02]); GRIP_KR = np.array([-0.165, 0.0, 0.02])
kid_grip = {}
for i in range(NF):
    t = ts[i]
    if TG <= t < T9:
        k = min(int(np.searchsorted(pp_t, t, side="right") - 1), len(pick_path) - 2)
        u = float(A.ease((t - pp_t[k]) / (pp_t[k + 1] - pp_t[k])))
        q = PV.quat_slerp([pick_path[k][2]], [pick_path[k + 1][2]], [u])[0]
        c = pp_f(t)
        fold_pos[i], fold_q[i] = c, q
        kid_grip[i] = (c + PV.quat_rotate(q[None], GRIP_KL[None])[0], c + PV.quat_rotate(q[None], GRIP_KR[None])[0])
gl0 = SEATC + PV.quat_rotate(Q_SEAT[None], GRIP_KL[None])[0]
gr0 = SEATC + PV.quat_rotate(Q_SEAT[None], GRIP_KR[None])[0]
for tt, dz in ((18.7, 0.16), (19.0, 0.07), (TG - DT, 0.0)):
    kid.T["handLw"].key(tt, KO.v3(gl0 + [0, -0.02, dz]))
    kid.T["handRw"].key(tt, KO.v3(gr0 + [0, -0.02, dz]))
for i, (gl, gr) in kid_grip.items():
    kid.T["handLw"].key(ts[i], KO.v3(gl))
    kid.T["handRw"].key(ts[i], KO.v3(gr))

# ------------------------------------------------------------------ pass 2: his hand on her head
res, rk_v = eval_all()
rk = KO.world_res(rk_v)
RK_HEAD = A.HEAD_R * KS
for i in range(NF):
    t = ts[i]
    if HAND_ON[0] - 0.3 <= t <= DUR:
        hh = rk["H"][i] + np.array([0.02, 0.0, RK_HEAD + A.R_HAND - 0.006])
        he.T["handRw"].key(t, hh)
res, rk_v = eval_all()
rk = KO.world_res(rk_v)
rH = res["he"]
for i in range(NF):
    if carry[i]:
        fold_pos[i], fold_q[i] = hang_pose(rH, i)
    for (a, b) in place_win:
        if a <= ts[i] <= b:
            c, q, _ = place_pose(rH, i, a, b)
            fold_pos[i], fold_q[i] = c, q


# ------------------------------------------------------------------ motion QA (per shot window: cuts are jumps)
def slice_res(r, m):
    out = {}
    for k, v in r.items():
        if isinstance(v, dict):
            out[k] = slice_res(v, m)
        elif isinstance(v, np.ndarray) and v.shape[:1] == (NF,):
            out[k] = v[m]
        else:
            out[k] = v
    return out


report = []
cut_list = [CUT[n] for n, _ in CUT_BEATS] + [DUR]
vis_win = {"he": (0, DUR), "she": (T7, DUR), "c1": (T4, T5), "c2": (T4, T5)}
for ch, r in ((he, res["he"]), (kid, rk_v), (c1, res["c1"]), (c2, res["c2"])):
    for a, b in zip(cut_list[:-1], cut_list[1:]):
        va, vb = vis_win[ch.name]
        a2, b2 = max(a, va), min(b, vb)
        if b2 - a2 < 2 * DT:
            continue
        m = (ts >= a2 - 1e-6) & (ts < b2 - 1e-6)
        report += A.qa(ch, slice_res(r, m), ts[m])
print("QA:", "\n".join(report) if report else "clean")

# ------------------------------------------------------------------ build scene
reset()
sb, objs = S.build_street(bus_stop_x=4.0, x_offset=4.0)
world = S.sky("blend")
moon = S.moon(strength=0.45, color=(0.42, 0.62, 1.0))
sc = S.render_setup(spp=16)
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, NF

he_b = C.Body("he", cap=True, grey=C.COLD, white=(0.95, 0.76, 0.55))
kid_b = C.Body("she", bun=True, grey=C.COLD, white=(1.0, 0.83, 0.74))
c1_b = C.Body("him", grey=C.COLD, white=(0.62, 0.95, 0.86))
c1_b.mat.name = "body_him_a"; c1_b.hmat.name = "heart_him_a"
c2_b = C.Body("him", grey=C.COLD, white=(1.0, 0.62, 0.64))
c2_b.mat.name = "body_him_b"
for b_, ec in ((he_b, (1.0, 0.66, 0.36)), (kid_b, (1.0, 0.62, 0.52)), (c1_b, (0.35, 1.0, 0.78)),
               (c2_b, (1.0, 0.42, 0.50))):
    nd = b_.mat.node_tree.nodes.get("emit_col")
    if nd is not None:
        nd.inputs[7].default_value = (*ec, 1)
    else:
        b_.mat.node_tree.nodes["bsdf"].inputs["Emission Color"].default_value = (*ec, 1)
cm = bpy.data.materials.get("capmat")
if cm:   # warm tweed flat cap
    bs = [n for n in cm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]
    bs.inputs["Base Color"].default_value = (0.20, 0.085, 0.035, 1)
    bs.inputs["Sheen Weight"].default_value = 0.6
hm = bpy.data.materials.get("hair")
if hm:
    bs = [n for n in hm.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]
    bs.inputs["Base Color"].default_value = (0.05, 0.022, 0.012, 1)

he_b.bake(res["he"], frames)
kid_b.bake(KO.local_res(rk_v), frames)
KO.parent(kid_b, "she_scale")
c1_b.bake(res["c1"], frames)
c2_b.bake(res["c2"], frames)

kid_b.set_visible(list(kid_b.objs), [(1, False), (F(T7), True)])
for b_ in (c1_b, c2_b):
    b_.set_visible(list(b_.objs), [(1, False), (F(T4), True), (F(T5), False)])

# cane
cane, crook = PV.make_cane(he_b.coll)
cq = C.quat_track(handle - tip, rH["l"])
C.key_object(cane, frames, tip, cq)
C.key_object(crook, frames, tip, cq)
PV.key_visibility([cane, crook], [(1, True), (F(T2), False), (F(T5), True)])

# folded scarf
fold = PV.make_folded_scarf(he_b.coll)
C.key_object(fold, frames, fold_pos, fold_q)
PV.key_visibility([fold], [(1, True), (F(T9), False)])

# worn scarf on the granddaughter (wrap keyed to her neck, tails simulated)
wrap = PV.make_wrap(kid_b.coll)
nk_c = rk["C"] + rk["sp"] * 0.03
wq = PV.frames_to_quats(rk["fb"], rk["sp"])
C.key_object(wrap, frames, nk_c, wq)
WR = 0.068


def tail_anchor(i):
    kn = nk_c[i] + rk["fb"][i] * (WR + 0.012) - rk["lb"][i] * 0.028 - rk["sp"][i] * 0.03
    d = -rk["sp"][i] * 0.75 + rk["fb"][i] * 0.25
    d = d / np.linalg.norm(d)
    out = []
    for s_ in (1, -1):
        p0 = kn + rk["lb"][i] * 0.016 * s_
        out.append((p0, p0 + d * 0.032))
    return out


def tail_colliders(i):
    caps = [(rk["P"][i], rk["C"][i], A.R_TORSO * KS + 0.008),
            (rk["C"][i], rk["H"][i] - rk["hu"][i] * RK_HEAD * 0.7, A.R_NECK * KS + 0.006)]
    for sd in "LR":
        caps.append((rk["hip" + sd][i], rk["knee" + sd][i], A.R_TH * KS + 0.007))
        caps.append((rk["knee" + sd][i], rk["ankle" + sd][i], A.R_SH * KS + 0.007))
        caps.append((rk["sho" + sd][i], rk["elbow" + sd][i], A.R_UA * KS + 0.006))
        caps.append((rk["elbow" + sd][i], rk["hand" + sd][i], A.R_FA * KS + 0.006))
    return caps


BENCH_BOX = [(np.array([3.0, BY - 0.25, SEAT_Z - 0.04]), np.array([5.0, BY + 0.25, SEAT_Z + 0.006]))]
i9 = F(T9) - 1
tsk = ts[i9:]
t0s = time.time()
tails = PV.sim_chains(lambda j: tail_anchor(i9 + j), tsk, 9, 0.032,
                      lambda j: tail_colliders(i9 + j), BENCH_BOX,
                      lambda t: np.array([0.25 * math.sin(t * 1.3), -0.35 + 0.2 * math.sin(t * 0.7), 0.0]),
                      pre=40)
print("tail sim", round(time.time() - t0s, 1), "s")
fv = []
for j in range(len(tsk)):
    i = i9 + j
    vs = [PV.ribbon_verts(tails[j, c], np.tile(rk["lb"][i], (9, 1)), 0.068, 0.012) for c in range(2)]
    fv.append(np.concatenate(vs, 0))
faces = PV.ribbon_faces(9, 0) + PV.ribbon_faces(9, 36)
tails_ob = PV.make_shape_animated("scarf_tails", kid_b.coll, C.scarf_material(), fv, faces, F(T9))
PV.key_visibility([wrap, tails_ob], [(1, False), (F(T9), True)])


# ------------------------------------------------------------------ materials over time
def stepped(seq):
    """[(t, (alive, glow, heart), is_cut), ...] -> keys with hard steps at cuts."""
    out, prev = [], None
    for t, v, cut in seq:
        if cut and prev is not None:
            out.append((t - DT, *prev))
        out.append((t, *v))
        prev = v
    return out


def mat_keys(body, keys):
    for t, al, gl, ht in keys:
        body.key_material(F(t), alive=al, glow=gl, heart=ht)


HE_KEYS = [(0.0, (0.88, 0.30, 12.0), False), (T2, (1.0, 0.62, 30.0), True), (T4, (0.96, 0.46, 21.0), True),
           (T5, (0.90, 0.34, 15.0), True), (13.9, (0.90, 0.34, 15.0), False), (15.5, (0.84, 0.15, 7.0), False),
           (T7, (0.88, 0.30, 12.0), True), (T10 - DT, (0.88, 0.30, 12.0), False),
           (T10, (1.0, 0.70, 62.0), False), (T10 + 0.6, (1.0, 0.60, 34.0), False), (DUR, (1.0, 0.60, 32.0), False)]
HE_ST = stepped(HE_KEYS)
mat_keys(he_b, HE_ST)
mat_keys(kid_b, [(0.0, 1.0, 0.5, 22.0), (T10 - DT, 1.0, 0.5, 22.0), (T10 + 0.15, 1.0, 0.56, 40.0),
                 (T10 + 0.8, 1.0, 0.52, 26.0)])
for b_ in (c1_b, c2_b):
    mat_keys(b_, [(0.0, 1.0, 0.45, 18.0)])

glow_lights = []
glow_he = [(t, gl * 50.0) for (t, al, gl, ht) in HE_ST]
heart_he = [(t, ht * 0.2) for (t, al, gl, ht) in HE_ST]
glow_kid = [(0.0, 0.0), (T7 - DT, 0.0), (T7, 22.0), (T10, 22.0), (T10 + 0.15, 26.0), (T10 + 0.8, 23.0)]
heart_kid = [(0.0, 0.0), (T7 - DT, 0.0), (T7, 4.4), (T10, 4.4), (T10 + 0.15, 8.0), (T10 + 0.8, 5.2)]
for nm, r, gk, hk, gcol, b_, sc_ in (("he", rH, glow_he, heart_he, (1.0, 0.74, 0.46), he_b, 1.0),
                                     ("she", rk, glow_kid, heart_kid, (1.0, 0.70, 0.58), kid_b, KS)):
    ld = bpy.data.lights.new("glow_" + nm, "POINT")
    ld.color = gcol
    ld.shadow_soft_size = 0.25
    lo = bpy.data.objects.new("glow_" + nm, ld)
    b_.coll.objects.link(lo)
    gpos = r["P"] + r["sp"] * 0.35 * sc_ + r["fb"] * 0.25 * sc_
    C.key_object(lo, frames, gpos, np.tile([1.0, 0, 0, 0], (NF, 1)))
    for tt, e in gk:
        ld.energy = e
        ld.keyframe_insert("energy", frame=F(tt))
    glow_lights.append(lo)
    hd = bpy.data.lights.new("heartL_" + nm, "POINT")
    hd.color = (1.0, 0.08, 0.1)
    hd.shadow_soft_size = 0.05
    ho = bpy.data.objects.new("heartL_" + nm, hd)
    b_.coll.objects.link(ho)
    hpos = r["P"] + r["sp"] * (A.LS * 0.7 * sc_) + r["fb"] * 0.2 * sc_
    C.key_object(ho, frames, hpos, np.tile([1.0, 0, 0, 0], (NF, 1)))
    for tt, e in hk:
        hd.energy = e
        hd.keyframe_insert("energy", frame=F(tt))
    glow_lights.append(ho)

# ------------------------------------------------------------------ light states: sunrise shots vs rain-night shots
trans, prev = [], is_sun(0.0)
for n, _ in CUT_BEATS[1:]:
    s_ = is_sun(CUT[n])
    if s_ != prev:
        trans.append((CUT[n], s_))
    prev = s_


def key_steps(owner, attr, v_sun, v_storm):
    st = is_sun(0.0)
    setattr(owner, attr, v_sun if st else v_storm)
    owner.keyframe_insert(attr, frame=1)
    for tc, to_sun in trans:
        setattr(owner, attr, v_sun if st else v_storm)
        owner.keyframe_insert(attr, frame=F(tc) - 1)
        setattr(owner, attr, v_sun if to_sun else v_storm)
        owner.keyframe_insert(attr, frame=F(tc))
        st = to_sun


L = [o for o in bpy.data.collections["SetLights"].objects if o.type == 'LIGHT' and o.name != "moon"]
for o in L:
    e = o.data.energy
    key_steps(o.data, "energy", e * 0.35, e)
sun_keys = [(1, S.SUN_ENERGY if is_sun(0.0) else 0.0)]
for tc, to_sun in trans:
    sun_keys += [(F(tc) - 1, 0.0 if to_sun else S.SUN_ENERGY), (F(tc), S.SUN_ENERGY if to_sun else 0.0)]
S.sun_light(sun_keys)
key_steps(moon.data, "energy", 0.0, 0.45)
key_steps(world.node_tree.nodes["sunmix"].outputs[0], "default_value", 1.0, 0.0)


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


BUS = ["set_ground", "set_bench", "set_shelter", "set_advert"]
NEAR_STOOP = BUS + ["set_stoop", "set_iron"]
HOOK_CAM = ((3.72, 0.12, 1.02), (4.02, 2.1, 0.98), 30, 2.2)
SHOT_LIST = [
    ("s01_hook", HOOK_CAM, 1.06, BUS),
    ("s02_y1", ((2.2, -1.9, 1.45), (2.75, 1.2, 1.12), 24, 4.0), 1.04, NEAR_STOOP),
    ("s03_y1sit", ((3.35, 0.30, 1.18), (4.05, 2.1, 0.95), 32, 2.4), 1.04, BUS),
    ("s04_y23", ((3.95, -1.35, 1.12), (4.05, 2.1, 1.0), 35, 2.8), 1.05, BUS),
    ("s05_y49", ((4.9, -1.1, 1.35), (3.45, 1.2, 1.05), 28, 3.2), 1.04, BUS),
    ("s06_y49sit", ((5.05, 0.45, 1.2), (4.05, 2.05, 0.95), 34, 2.4), 1.05, BUS),
    ("s07_y50", ((2.7, -1.7, 1.3), (3.5, 1.6, 1.0), 26, 3.6), 1.04, NEAR_STOOP),
    ("s08_pick", ((2.75, 1.55, 0.95), (3.9, 2.0, 0.85), 32, 2.2), 1.05, BUS),
    ("s09_sit", ((3.9, 0.55, 1.0), (4.0, 2.15, 0.98), 34, 2.4), 1.04, BUS),
    ("s10_flare", ((4.05, 0.95, 1.12), (4.05, 2.15, 1.05), 38, 2.0), 1.06, BUS),
    ("s11_end", ((HOOK_CAM[0][0], HOOK_CAM[0][1] - 0.35, HOOK_CAM[0][2] + 0.05), HOOK_CAM[1], 28, 2.6), 1.07, BUS),
]
SHOTS = []
for k, (nm, (loc, tgt, lens, fs), push, rec) in enumerate(SHOT_LIST):
    SHOTS.append(dict(name=nm, t0=round(CUT[nm], 4), cam=cam("c_" + nm, loc, tgt, lens, fstop=fs), push=push,
                      receivers=rec))
for k in range(len(SHOTS)):
    SHOTS[k]["t1"] = SHOTS[k + 1]["t0"] if k + 1 < len(SHOTS) else DUR
print("cuts:", [(x["name"], round(x["t0"], 3)) for x in SHOTS])
for s in SHOTS:
    m = sc.timeline_markers.new(s["name"], frame=F(s["t0"]))
    m.camera = s["cam"]
sc.camera = SHOTS[0]["cam"]
sc.frame_set(1)

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "v5.blend"))
events = [(c.name,) + e for c in (he, c1, c2) for e in c.events]
events += [("she",) + e for e in kid.events]
events += [("he", "cane", float(t), "L") for t in cane_taps]
events += [("he", "cloth", 0.9, "R"), ("he", "cloth", 2.5, "R"), ("he", "cloth", float(PL1[0] + 0.2), "R"),
           ("he", "cloth", float(PL1[1] + 0.4), "R"), ("he", "cloth", float(T4 + 0.9), "R"),
           ("he", "cloth", float(PL49[0] + 0.2), "R"), ("he", "cloth", float(PL49[1] + 0.45), "R"),
           ("she", "cloth", float(TG), "R"), ("she", "cloth", float(T9 + 0.05), "R")]
events = [e for e in events if not (e[0] in ("c1", "c2") and not (T4 <= e[2] < T5))]
events = [e for e in events if not (e[0] == "she" and e[1] == "step" and e[2] < T7)]
events.sort(key=lambda e: e[2])
meta = dict(fps=FPS, dur=DUR, nf=NF, sun=[T5 - DT, T7],
            states=[dict(name=s["name"], sun=is_sun(s["t0"])) for s in SHOTS],
            shots=[{k: (v.name if k == "cam" else v) for k, v in s.items()} for s in SHOTS],
            chars=sorted(o.name for b_ in (he_b, kid_b, c1_b, c2_b) for o in b_.objs.values())
            + sorted(o.name for o in (cane, crook, fold, wrap, tails_ob)),
            glow=[o.name for o in glow_lights],
            events=events,
            music=dict(offset=MUSIC_OFF, bpm=GRID["bpm"], phase=GRID["phase"], beat0=B0,
                       silence=[[3.3, 5.2], [13.9, 15.55]], groove=beat(33), twist=T_TWIST,
                       cards=[T2, T4, T5, T7], flare=T10))
json.dump(meta, open(os.path.join(OUT, "shots.json"), "w"), indent=1)
np.savez_compressed(os.path.join(OUT, "anim_cache.npz"), ts=ts,
                    **{f"he_{k}": v for k, v in rH.items() if isinstance(v, np.ndarray)},
                    **{f"kid_{k}": v for k, v in rk.items() if isinstance(v, np.ndarray)},
                    **{f"c1_{k}": v for k, v in res["c1"].items() if isinstance(v, np.ndarray)},
                    **{f"c2_{k}": v for k, v in res["c2"].items() if isinstance(v, np.ndarray)},
                    fold_pos=fold_pos, fold_q=fold_q, tip=tip, handle=handle, nk_c=nk_c,
                    tails=tails, i9=i9)
print("saved", NF, "frames")
