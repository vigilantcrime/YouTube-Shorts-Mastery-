"""Video 1 - THE SCARF.  Builds the scene, animates everything, bakes it into
a .blend and writes shots.json for the renderer.

usage: python v1_scarf.py [preview]
"""
import sys, os, json, math, time, shutil
import numpy as np
import bpy
from mathutils import Vector
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bl import *
import set3d as S, anim as A, char3d as C

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "v1")
os.makedirs(OUT, exist_ok=True)
FPS = A.FPS
DUR = 31.0
ts = np.arange(0, DUR, 1 / FPS)
NF = len(ts)
frames = np.arange(NF) + 1
g = S.SW

# ------------------------------------------------------------------ layout
BX, BY = 4.0, 2.6 - 0.45 + 1.2 - 1.2      # bench centre (bus stop at x=4, y=1.2)
BY = 1.2 + 1.4 - 0.45
SEAT_Z = g + 0.40 + 0.02             # bus-stop bench seat top
SHE_X, HE_X = BX - 0.45, BX + 0.45
PEL_Y = BY + 0.03
PEL_H = SEAT_Z + 0.085 - g          # pelvis height over ground when seated
FEET_Y = BY - 0.47
YAW = -90.0                          # facing the street (-y)
HIM_X, HIM_Y = -2.1, 1.15

T_SUN0, T_SUN1 = 16.0, 19.0          # storm -> sunrise
T_IGNITE = 13.15

# ------------------------------------------------------------------ music sync (Electro Souls, 128 BPM)
GRID = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio", "grid.json")))
BEAT = 60.0 / GRID["bpm"]
SONG_LAST_HIT = GRID["phase"] + 144 * BEAT      # end of the snare roll, then silence
SONG_DROP = GRID["phase"] + 152 * BEAT          # the drop (beat 152)
T_SILENCE = 24.75                               # hands about to meet
MUSIC_OFF = SONG_LAST_HIT - T_SILENCE           # song time (rel. loop start) at video t = 0
T_DROP = SONG_DROP - MUSIC_OFF                  # ~28.5 s
T_STUT = [GRID["phase"] + k * BEAT - MUSIC_OFF for k in (149, 150, 151)]


def on_beat(t):
    """snap a video time to the nearest beat of the song"""
    b0 = (GRID["phase"] - MUSIC_OFF) % BEAT
    return b0 + round((t - b0) / BEAT) * BEAT


def seated(ch, t, x, lean=10.0, hands="knees"):
    ch.key(t, root=[x, PEL_Y], yaw=YAW, hip_h=PEL_H, lean=lean, side=0, twist=0, hip_off=[0, 0, 0])
    ch.feet_at(t, x, FEET_Y, YAW, width=0.11)
    if hands == "knees":
        ch.key(t, handL=[0.36, 0.15, -0.36], handR=[0.36, -0.15, -0.36], wL=0, wR=0)
    elif hands == "hug":
        ch.key(t, handL=[0.13, -0.10, -0.17], handR=[0.15, 0.12, -0.21], wL=0, wR=0,
               elbowL=[0.2, 0.7, -0.6], elbowR=[0.2, -0.7, -0.6])


# ------------------------------------------------------------------ characters
she = A.Character("she", SHE_X, PEL_Y, YAW, ground=g, dur=DUR)
he = A.Character("he", HE_X, PEL_Y, YAW, ground=g, dur=DUR)
him = A.Character("him", HIM_X, HIM_Y, 0.0, ground=g, dur=DUR)

# --- SHE: cold, hugging herself, head down
seated(she, 0.0, SHE_X, lean=16, hands="hug")
she.key(0.0, head_p=24, head_y=6)
seated(she, 11.0, SHE_X, lean=16, hands="hug")
she.key(11.0, head_p=24, head_y=6)
A.add_shiver(she, 0.0, 13.3, amp=1.0, seed=3)
# warmth arrives: uncurl, lift head, look at him
she.key(11.2, head_p=24, head_y=6, lean=16)
she.key(11.95, head_p=38, head_y=4, lean=26)      # curls in: she never sees it coming
she.key(12.8, head_p=36, head_y=0, lean=24)
she.key(13.45, head_p=0, head_y=-30, lean=10)     # ...and then she looks up
she.key(14.2, head_p=-2, head_y=34, head_r=-10, lean=6,
        handL=[0.30, 0.14, -0.36], handR=[0.30, -0.14, -0.36], elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
she.key(15.2, head_p=0, head_y=34, head_r=-12)
she.key(16.4, head_y=20, head_r=-4, head_p=2)
# stands up (feet planted), turns to the left, looks towards him
she.key(17.0, lean=12, root=[SHE_X, PEL_Y], hip_h=PEL_H)
she.key(17.45, lean=36, root=[SHE_X, PEL_Y - 0.22], hip_h=PEL_H + 0.06, head_p=-8,
        handL=[0.30, 0.18, -0.30], handR=[0.30, -0.18, -0.30])
she.key(18.05, lean=6, root=[SHE_X, FEET_Y + 0.02], hip_h=A.STAND_H, head_p=0, head_y=0,
        handL=[0.02, 0.17, -0.56], handR=[0.02, -0.17, -0.56])
she.key(18.6, head_y=45)
she.hold(18.05, 18.6, "root", "hip_h", "lean")
# out through the open front of the shelter (side glass at x = BX-1.6), then left to him
she.walk(19.4, 24.4, [(SHE_X, FEET_Y + 0.02), (SHE_X - 0.2, 1.08), (SHE_X - 1.2, 0.86),
                      (HIM_X + 2.2, 0.95), (HIM_X + 0.78, HIM_Y + 0.02)],
         first="L", end_yaw=180.0, lift=0.10)
she.key(19.4, head_y=0)
she.key(25.2, head_y=-8, head_r=8, head_p=4)
she.key(26.4, head_y=-12, head_r=10, head_p=6)

# --- HE: warm, looks at her, gives the scarf
seated(he, 0.0, HE_X, lean=8, hands="knees")
he.key(0.0, head_y=0, head_p=4)
he.key(1.6, head_y=0, head_p=4)
he.key(2.4, head_y=-48, head_p=8)          # looks at her (she is on his right... -> negative yaw)
he.key(5.9, head_y=-50, head_p=8)
he.key(6.9, head_y=-12, head_p=34)         # looks down at his scarf
he.key(7.6, head_y=-10, head_p=30, handL=[0.36, 0.15, -0.36], handR=[0.36, -0.15, -0.36])
he.key(8.2, head_p=26, lean=8)
he.key(8.9, head_p=44, head_y=-4, lean=22)
he.key(9.5, head_p=46, head_y=-4, lean=26)
he.key(9.95, head_p=8, head_y=-20, lean=12)
he.key(10.15, head_y=-30, head_p=4, lean=8, root=[HE_X, PEL_Y], hip_h=PEL_H, twist=0)
# stands up with the scarf in his hands (feet planted)
he.key(10.55, lean=32, root=[HE_X, PEL_Y - 0.22], hip_h=PEL_H + 0.06)
he.key(10.98, lean=4, root=[HE_X, FEET_Y + 0.02], hip_h=A.STAND_H)
# one step to stand in front of her, facing her
STEP_X, STEP_Y = SHE_X + 0.44, FEET_Y + 0.02
FACE = math.degrees(math.atan2(PEL_Y - STEP_Y, SHE_X - STEP_X))
he.walk(10.98, 11.95, [(HE_X, FEET_Y + 0.02), (STEP_X, STEP_Y)], first="R", end_yaw=FACE,
        lift=0.07, arm_swing=0.0, settle=0.2)
he.key(12.05, head_p=20, head_y=0)
he.key(12.75, head_p=30)
he.key(13.16, lean=26, head_p=28)
he.key(13.46, lean=3, head_p=12)
# steps back to the bench facing her, then sits down again
# body turned toward the street while stepping back (knees bend away from the
# bench), head stays on her
he.walk(13.7, 14.6, [(STEP_X, STEP_Y), (HE_X, FEET_Y + 0.02)], first="L", face=-165.0, end_yaw=YAW,
        lift=0.06, arm_swing=6.0, settle=0.2)
he.key(13.7, head_y=0, head_p=12)
he.key(14.15, head_y=-48, head_p=8)
he.key(14.65, lean=4, root=[HE_X, FEET_Y + 0.02], hip_h=A.STAND_H, head_y=-30, head_p=6)
he.key(15.05, lean=30, root=[HE_X, PEL_Y - 0.22], hip_h=PEL_H + 0.06)
he.key(15.5, lean=8, root=[HE_X, PEL_Y], hip_h=PEL_H, head_y=-44, head_p=4, head_r=6,
       handL=[0.36, 0.15, -0.36], handR=[0.36, -0.15, -0.36], wL=0, wR=0)
he.key(16.5, head_y=-44, head_p=4)
he.key(18.2, head_y=-30, head_p=-10)       # watches her stand
he.key(20.5, head_y=-64, head_p=0)
he.key(24.8, head_y=-84, head_p=2)
he.key(26.2, head_y=-84, head_p=4)
he.key(T_STUT[0], head_y=-80, head_p=6, lean=8)
he.key(T_STUT[1] - 0.06, head_y=-78, head_p=8, lean=8)
he.key(T_STUT[1] + 0.24, head_y=-36, head_p=16, lean=12)     # turns away on the stutter...
he.key(T_STUT[2] + 0.20, head_y=-10, head_p=24, lean=16)
he.key(T_DROP - 0.03, head_y=-9, head_p=25, lean=17)
he.key(T_DROP + 0.36, head_y=-3, head_p=44, head_r=0, lean=37)   # ...and folds on the drop
he.key(T_DROP + 0.75, head_y=-3, head_p=48, lean=39)
he.key(31.0, head_y=-3, head_p=50, lean=40)
A.add_shiver(he, 27.0, 31.0, amp=0.55, seed=12)

# --- HIM: waits under the lamp, waves, puts an arm around her
him.key(0.0, head_y=0)
him.feet_at(0.0, HIM_X, HIM_Y, 0.0, width=0.11)
him.key(19.0, head_y=8, head_p=-2)
him.key(19.6, handR=[0.02, -0.17, -0.56])
him.key(20.05, handR=[0.12, -0.43, 0.41], elbowR=[0.0, -0.8, -0.6])
for k, tt in enumerate(np.arange(20.25, 21.75, 0.30)):
    him.key(tt, handR=[0.12, -0.50, 0.355] if k % 2 == 0 else [0.12, -0.355, 0.455])
him.key(22.0, handR=[0.02, -0.17, -0.56], elbowR=[-0.35, -0.6, -0.7])

# ------------------------------------------------------------------ evaluate pass 1
res = {c.name: c.evaluate(ts) for c in (she, he, him)}


def neck_frame(r, i):
    return r["C"][i] + r["sp"][i] * 0.065, r["fb"][i], r["sp"][i]


# ------------------------------------------------------------------ scarf: cloth choreography
# One continuous knitted scarf (cloth.py): node 0 = tip on his LEFT, node 48 =
# tip on his RIGHT, node 24 = behind his neck.  His left hand takes node GL,
# his right hand node GR (where the scarf crosses his chest).
import cloth as CL
SC_N, SC_L = 49, 1.5
SEG = SC_L / (SC_N - 1)
MID = SC_N // 2
GL, GR = MID - 12, MID + 12     # taken on the chest: 0.75 m of slack passes around a head
T_GRIP = 8.45                  # hands close on the scarf
T_REL = 13.1                   # lets go on her (heart ignites at T_IGNITE)
SC_R = 0.012                   # node radius (half thickness + skin margin)


def grip_w(t):
    """pin weight of both grips: closes at T_GRIP, opens at T_REL"""
    return float(A.sstep((t - (T_GRIP - 0.06)) / 0.2)) * (1.0 - float(A.sstep((t - T_REL) / 0.05)))


def bframe(r, i):
    """body frame at frame i: origin S (shoulder centre), axes fb, lb, sp"""
    return r["S"][i], r["fb"][i], r["lb"][i], r["sp"][i]


def to_world(r, i, loc):
    o, f_, l_, u_ = bframe(r, i)
    loc = np.asarray(loc, float)
    return o + f_ * loc[..., :1] + l_ * loc[..., 1:2] + u_ * loc[..., 2:3]


def to_local(r, i, p):
    o, f_, l_, u_ = bframe(r, i)
    d = np.asarray(p, float) - o
    return np.stack([d @ f_, d @ l_, d @ u_], -1)


def build_colliders(res):
    """spheres / capsules of every body, every frame (surface radii)"""
    sph, cap, mus, muc = [], [], [], []
    for nm in ("he", "she", "him"):
        r = res[nm]
        Hn = r["H"] - r["hu"] * A.HEAD_R * 0.7
        sph += [np.c_[r["H"], np.full(NF, A.HEAD_R)]]; mus.append(0.06)
        for sd in "LR":
            rr = np.full(NF, A.R_HAND)
            if nm == "he":
                rr = rr * (1.0 - np.array([grip_w(t) for t in ts]))
            sph += [np.c_[r["hand" + sd], rr]]; mus.append(0.45)
        if nm == "she":
            sph += [np.c_[r["H"] - r["hf"] * 0.17 + r["hu"] * 0.08, np.full(NF, 0.085)]]; mus.append(0.2)
        if nm == "him":
            sph += [np.c_[r["H"] + r["hu"] * 0.08, np.full(NF, 0.215)]]; mus.append(0.2)
        hp = r["P"] + r["sp"] * (A.LS * 0.76 - 0.06)
        segs = [(r["P"], r["C"], A.R_TORSO, 0.35), (r["C"], Hn, A.R_NECK, 0.3)]
        for th_, zl, zh in ((-0.25, 0.0, 0.03), (0.25, -0.035, 0.02), (0.75, 0.0, 0.03)):   # the heart, wrapped on the chest
            c0 = hp + (r["fb"] * math.cos(th_) + r["lb"] * math.sin(th_)) * A.R_TORSO
            segs.append((c0 + r["sp"] * zl, c0 + r["sp"] * zh, 0.024, 0.35))
        gw = np.array([grip_w(t) for t in ts])[:, None] if nm == "he" else 0.0
        for sd in "LR":
            fa_dir = r["hand" + sd] - r["elbow" + sd]
            fa_dir = fa_dir / np.linalg.norm(fa_dir, axis=1, keepdims=True)
            fa_end = r["hand" + sd] - fa_dir * (0.09 * gw)      # a gripping fist swallows the cloth
            segs += [(r["sho" + sd], r["elbow" + sd], A.R_UA * (1 - gw), 0.35), (r["elbow" + sd], fa_end, A.R_FA * (1 - gw), 0.35),
                     (r["hip" + sd], r["knee" + sd], A.R_TH, 0.35), (r["knee" + sd], r["ankle" + sd], A.R_SH, 0.35)]
        for a_, b_, rr, mu in segs:
            cap.append(np.c_[a_, b_, np.broadcast_to(np.ravel(rr), NF)]); muc.append(mu)
    sph = np.stack(sph, 1); cap = np.stack(cap, 1)
    return sph, cap, np.array(mus), np.array(muc)


SPH, CAP, MU_S, MU_C = None, None, None, None
BOXES = np.array([
    [BX - 1.0, BY - 0.23, SEAT_Z - 0.06, BX + 1.0, BY + 0.23, SEAT_Z],             # bench seat
    [BX - 1.0, BY + 0.265, g + 0.40 + 0.13, BX + 1.0, BY + 0.295, g + 0.40 + 0.37],  # bench back
    [BX - 1.6, 2.585, g, BX + 1.6, 2.615, g + 2.2],                                 # shelter back glass
    [BX - 1.615, 1.2, g + 0.3, BX - 1.585, 2.6, g + 2.2],                           # side glass
] + [[BX + sx - 0.035, sy - 0.035, g, BX + sx + 0.035, sy + 0.035, g + 2.3]
     for sx in (-1.6, 1.6) for sy in (1.2, 2.6)])


def make_coll(res):
    sph, cap, mus, muc = build_colliders(res)
    global MU_SC, MU_CC
    MU_SC, MU_CC = mus, muc
    return CL.Colliders(sph, cap, mus, muc, BOXES, ground=g), sph, cap


def wind(t, N):
    storm = 1 - A.sstep((t - T_SUN0) / (T_SUN1 - T_SUN0))
    k = 0.35 + 1.25 * storm
    j = np.arange(N)
    gust = 1 + 0.55 * np.sin(2 * np.pi * 0.45 * t - 0.22 * j) + 0.3 * np.sin(2 * np.pi * 1.3 * t - 0.5 * j + 1.7)
    w = np.zeros((N, 3))
    w[:, 0] = k * 0.92 * gust
    w[:, 1] = -k * 0.35 * gust
    w[:, 2] = k * 0.25 * np.sin(2 * np.pi * 2.1 * t - 0.7 * j)
    return w


def worn_polyline(r, i, ring=0.125, z0=0.035, ring_deg=104.0, side_l=0.168, side_r=0.118):
    """Draped open scarf on a body at frame i: around the back of the neck,
    over the collarbones, both ends hanging down the chest.  The left end falls
    to the side so the glowing heart stays in the open."""
    C_ = r["C"][i]; f_, l_, u_ = r["fb"][i], r["lb"][i], r["sp"][i]

    def half(sg, side):
        P_ = [C_ + u_ * z0 + (-f_ * math.cos(a) + l_ * (sg * math.sin(a))) * ring
              for a in np.linspace(0, math.radians(ring_deg), 24)]
        P_.append(C_ + f_ * (A.R_TORSO * 0.75) + l_ * (sg * (ring + side) / 2) + u_ * (z0 - 0.03))
        P_ += [C_ + f_ * (A.R_TORSO + 0.03) + l_ * (sg * side) - u_ * (0.04 + 0.03 * k) for k in range(1, 30)]
        P_ = np.array(P_)
        sl = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P_, axis=0), axis=1))]
        q = np.linspace(0, SC_L / 2, MID + 1)
        return np.stack([np.interp(q, sl, P_[:, c]) for c in range(3)], -1)

    return np.concatenate([half(1.0, side_l)[::-1], half(-1.0, side_r)[1:]], 0)       # node 0 = left tip


rH, rS = res["he"], res["she"]
COLL0, _, _ = make_coll(res)
X_init = worn_polyline(rH, 0)
_dm = np.abs(np.arange(SC_N) - MID)
Xs, _ = CL.simulate(ts[:2], X_init, COLL0, lambda i: [], lambda i: None, lambda t, N: np.zeros((N, 3)), SEG,
                    r_node=SC_R, preroll=75, stop=1,
                    pre_springs=(np.arange(SC_N), X_init, np.where(_dm <= 9, 0.02, 0.0)))
TPL_HE = to_local(rH, 0, Xs[0])            # worn shape in his body frame
def _grip(p):
    return p + np.array([0.075, 0.0, 0.0])


GRIP_L, GRIP_R = _grip(TPL_HE[GL]), _grip(TPL_HE[GR])
print("worn template: grips", np.round(GRIP_L, 3), np.round(GRIP_R, 3))

# ---- his hands: reach the scarf, lift it over his head, carry it (body-local keys)
def hands(t, l, r_=None, **kw):
    r_ = [l[0], -l[1], l[2]] if r_ is None else r_
    he.key(t, handL=list(l), handR=list(r_), **kw)


# the step to her (anim.walk) dense-keys hands and lean: the carry and the reach override them
for _nm in ("handL", "handR"):
    he.T[_nm].clear(10.95, 12.20)
he.T["lean"].clear(11.96, 12.20)
he.key(12.3, lean=27)
he.key(12.72, lean=28)
hands(7.95, [0.30, 0.16, -0.20])
hands(8.2, list(GRIP_L + [0.05, 0.03, 0.0]), list(GRIP_R + [0.05, -0.03, 0.0]),
      elbowL=[0.3, 0.6, -0.7], elbowR=[0.3, -0.6, -0.7])
hands(T_GRIP, list(GRIP_L), list(GRIP_R))
# up beside the head (hands spread wider than the head), over the crown, down in front
hands(8.78, [0.13, 0.265, 0.22], elbowL=[0.0, 1.0, -0.4], elbowR=[0.0, -1.0, -0.4])
hands(9.05, [0.06, 0.255, 0.42], elbowL=[-0.05, 1.0, 0.0], elbowR=[-0.05, -1.0, 0.0])
hands(9.3, [0.10, 0.20, 0.553])
hands(9.55, [0.27, 0.19, 0.50])
hands(9.8, [0.36, 0.18, 0.25], elbowL=[-0.3, 0.8, -0.5], elbowR=[-0.3, -0.8, -0.5])
hands(10.3, [0.31, 0.17, -0.02])
hands(10.7, [0.30, 0.18, -0.02])
hands(11.3, [0.31, 0.18, 0.02])
hands(11.7, [0.30, 0.18, 0.06])

# ---- placing it on her: world targets relative to her (she sits still)
def her_pt(t, loc_c):
    i = min(int(round(t * FPS)), NF - 1)
    C_ = rS["C"][i]; f_, l_, u_ = rS["fb"][i], rS["lb"][i], rS["sp"][i]
    return C_ + f_ * loc_c[0] + l_ * loc_c[1] + u_ * loc_c[2]


# her frame: (fwd, left, up) from her chest top C.  His LEFT hand is on her RIGHT.
H_UP = A.NECK
def her_top(t, fwd_, left, up_):
    """world point relative to her head centre, level axes"""
    i = min(int(round(t * FPS)), NF - 1)
    return rS["H"][i] + np.array([left, -fwd_, up_])


PLACE = [(12.0, her_top(12.0, 0.30, -0.17, 0.46), her_top(12.0, 0.30, 0.17, 0.46)),       # high, in front of her
         (12.2, her_top(12.2, 0.15, -0.175, 0.50), her_top(12.2, 0.15, 0.175, 0.50)),     # the slack swings over her
         (12.42, her_top(12.42, 0.0, -0.21, 0.28), her_top(12.42, 0.0, 0.21, 0.28)),      # an open loop behind her head
         (12.64, her_top(12.64, 0.02, -0.27, 0.0), her_top(12.64, 0.02, 0.27, 0.0)),      # down past her ears
         (12.86, her_pt(12.86, [0.15, -0.12, -0.04]), her_pt(12.86, [0.15, 0.12, -0.04])),  # on her collarbones
         (12.99, her_pt(12.99, [0.15, -0.12, -0.05]), her_pt(12.99, [0.12, 0.14, 0.13])),   # his right hand lifts its end...
         (T_REL, her_pt(T_REL, [0.15, -0.12, -0.06]), her_pt(T_REL, [-0.10, 0.14, 0.09]))]  # ...over her left shoulder
T_W0, T_W1 = 11.7, 11.95
iw0 = int(round(T_W0 * FPS))
wl0 = to_world(rH, iw0, he.T["handL"].at(T_W0))
wr0 = to_world(rH, iw0, he.T["handR"].at(T_W0))
he.T["handLw"].key(T_W0, wl0); he.T["handRw"].key(T_W0, wr0)
for tt, lpos, rpos in PLACE:
    he.T["handLw"].key(tt, lpos)
    he.T["handRw"].key(tt, rpos)
he.key(T_W0, wL=0, wR=0)
he.key(T_W1, wL=1, wR=1)
he.key(T_REL + 0.04, wL=1, wR=1)
he.key(T_REL + 0.35, wL=0, wR=0)
he.T["handLw"].key(T_REL + 0.35, her_pt(T_REL, [0.2, -0.13, -0.12]))
he.T["handRw"].key(T_REL + 0.35, her_pt(T_REL, [0.12, 0.2, -0.05]))
hands(12.2, [0.30, 0.17, 0.06], elbowL=[-0.2, 0.8, -0.3], elbowR=[-0.2, -0.8, -0.3])
hands(T_REL + 0.35, [0.22, 0.2, -0.30], elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
hands(13.75, [0.02, 0.17, -0.56])




# she arrives; his left hand takes her right hand
rS, rM = res["she"], res["him"]
T_HOLD = 24.9
for i in range(NF):
    t = ts[i]
    if t >= T_HOLD - 0.6:
        m = (rS["shoR"][i] + rM["shoL"][i]) / 2 + np.array([0, 0, -0.36])
        m = m + (rS["lb"][i] * -0.04)
        him.T["handLw"].key(t, m + np.array([0.03, 0, 0]))
        she.T["handRw"].key(t, m - np.array([0.03, 0, 0]))
him.key(T_HOLD - 0.9, wL=0, handL=[0.02, 0.17, -0.56])
him.key(T_HOLD - 0.2, wL=1)
she.key(T_HOLD - 0.6, wR=0)
she.key(T_HOLD, wR=1)
him.key(T_HOLD, head_y=0, head_p=4)
him.key(26.0, head_y=4, head_p=6, head_r=-4)
# the drop: his face goes into his hands (they rest ON the head, elbows on the knees)
_r = he.evaluate(ts)
for i in range(int((T_DROP - 0.1) * FPS), NF):
    for sd, sg in (("L", 1.0), ("R", -1.0)):
        d_ = _r["hf"][i] * 0.80 + _r["lb"][i] * (0.40 * sg) - _r["hu"][i] * 0.30
        he.T[f"hand{sd}w"].key(ts[i], _r["H"][i] + d_ / np.linalg.norm(d_) * (A.HEAD_R + A.R_HAND + 0.002))
he.key(T_DROP - 0.04, wL=0, wR=0, handL=[0.36, 0.15, -0.36], handR=[0.36, -0.15, -0.36],
       elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
he.key(T_DROP + 0.36, wL=1, wR=1, elbowL=[0.25, 0.35, -1.0], elbowR=[0.25, -0.35, -1.0])
res = {c.name: c.evaluate(ts) for c in (she, he, him)}

report = []
for c in (she, he, him):
    report += A.qa(c, res[c.name], ts)
print("QA:", "\n".join(report) if report else "clean")

# ------------------------------------------------------------------ scarf: simulate on the final motion
rH, rS = res["he"], res["she"]
COLL, SPH, CAP = make_coll(res)
iR = int(round(T_REL * FPS))
dmid = np.abs(np.arange(SC_N) - MID)
K_HE = np.where(dmid <= 10, 0.05, np.where(dmid <= 18, 0.02, 0.006))   # neck firm, hanging parts loose, tips looser
ALL = np.arange(SC_N)


def pins(i):
    w = grip_w(ts[i])
    if w <= 0:
        return []
    return [(GL, rH["handL"][i], w), (GR, rH["handR"][i], w)]


GUIDE = np.arange(GL + 1, GR)


def springs_he(i):
    t = ts[i]
    kg = float(A.sstep((t - 11.75) / 0.25) * (1 - A.sstep((t - 12.72) / 0.2)))
    if kg > 0:                       # he shapes the slack: hanging -> open loop behind her head
        hl, hr = rH["handL"][i], rH["handR"][i]
        ax = (hr - hl) / 2; a_ = np.linalg.norm(ax)
        b_ = math.sqrt(max(2 * (SEG * (GR - GL) / math.pi) ** 2 - a_ ** 2, 0.01))
        q = 0.5 * math.pi * float(A.sstep((t - 11.98) / 0.36))
        d_ = np.array([0.0, math.sin(q), -math.cos(q)])      # +y = behind her
        th = math.pi * (GUIDE - GL) / (GR - GL)
        T_ = (hl + hr) / 2 - ax * np.cos(th)[:, None] + d_ * (b_ * np.sin(th))[:, None]
        return GUIDE, T_, 0.10 * kg
    k = 1.0 - float(A.sstep((t - (T_GRIP - 0.1)) / 0.3))
    if k <= 0:
        return None
    return ALL, to_world(rH, i, TPL_HE), K_HE * k


t0 = time.time()
WIN = [float(v) for v in os.environ["SCARF_WIN"].split(",")] if os.environ.get("SCARF_WIN") else None
F0_ = int(WIN[0] * FPS) if WIN else 0
F1_ = int(WIN[1] * FPS) if WIN else NF
XA, _, stA = CL.simulate(ts, to_world(rH, F0_, TPL_HE), COLL, pins, springs_he, wind, SEG, r_node=SC_R, drag=4.0,
                         start=F0_, stop=iR + 1, state=True)


def she_polyline(r, i):
    """How it lies on her: one end down her right front, round the back of the
    neck, and the other end thrown back over her left shoulder (heart stays free)."""
    P_ = [(0.118, -0.135, -0.60), (0.118, -0.132, -0.30), (0.125, -0.125, -0.08), (0.095, -0.118, 0.045), (0.0, -0.120, 0.085),
          (-0.085, -0.085, 0.10), (-0.118, 0.0, 0.10), (-0.085, 0.085, 0.10), (0.0, 0.125, 0.088), (0.085, 0.105, 0.055),
          (0.128, 0.135, 0.02), (0.095, 0.185, 0.055), (0.0, 0.185, 0.095), (-0.09, 0.165, 0.06), (-0.125, 0.150, -0.04),
          (-0.128, 0.145, -0.25), (-0.128, 0.140, -0.60)]
    P_ = CL.catmull(np.array(P_, float)[None], 8)[0]
    s_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P_, axis=0), axis=1))]
    m_ = s_[np.argmin(np.abs(P_[:, 1]) + 10 * (P_[:, 0] > 0))]         # back of the neck = node MID
    q = np.clip(m_ + (np.arange(SC_N) - MID) * SEG, 0, s_[-1])
    loc = np.stack([np.interp(q, s_, P_[:, c]) for c in range(3)], -1)
    C_ = r["C"][i]
    return C_ + r["fb"][i] * loc[:, :1] + r["lb"][i] * loc[:, 1:2] + r["sp"][i] * loc[:, 2:]


iT = int(round(14.6 * FPS))                  # relax the shape on her body, no wind
X0_ = she_polyline(rS, iT)
Xt, _ = CL.simulate(ts[iT:iT + 2], X0_, CL.Colliders(SPH[iT:iT + 2], CAP[iT:iT + 2], MU_SC, MU_CC, BOXES, ground=g),
                    lambda i: [], lambda i: None, lambda t, N: np.zeros((N, 3)), SEG, r_node=SC_R, preroll=60, stop=1,
                    pre_springs=(ALL, X0_, np.where((ALL >= 12) & (ALL <= 40), 0.05, 0.0)))
TPL_SHE = to_local(rS, iT, Xt[0])
# neck firm; the front end stays beside the heart, the end behind her flies in the wind
K_SHE = np.where((ALL >= 14) & (ALL <= 38), 0.04, np.where(ALL <= 13, 0.012 + 0.018 * ALL / 13, np.where(ALL <= 42, 0.006, 0.0)))


def springs_she(i):
    k = float(A.sstep((ts[i] - T_REL + 0.1) / 0.6))
    return ALL, to_world(rS, i, TPL_SHE), K_SHE * k


XB, _ = CL.simulate(ts, stA[0], COLL, pins, springs_she, wind, SEG, r_node=SC_R, drag=4.0, start=iR + 1, stop=F1_, Xp0=stA[1])
SCX = XA.copy()
SCX[iR + 1:] = XB[iR + 1:]
SCX = CL.smooth_time(SCX, 1.3, [(k, h, np.array([grip_w(t) for t in ts])) for k, h in ((GL, rH["handL"]), (GR, rH["handR"]))])
if WIN:
    w_ = slice(F0_, F1_)
    bc_ = lambda f: (SPH[F0_ + f], CAP[F0_ + f])
    C_w = CL.catmull(SCX[w_], 2)
    V_w = CL.ribbon(C_w, CL.band_frames(C_w, bc_, np.tile([0.0, 0, 1], (C_w.shape[1], 1))), 0.08, 0.009, 12, bc_)
    np.savez(os.path.join(OUT, "scarf_win.npz"), X=SCX, V=V_w, pen=CL.penetration(V_w, bc_), f0=F0_, f1=F1_, SPH=SPH, CAP=CAP,
             hL=rH["handL"], hR=rH["handR"], rl=rH["armreachL"], rr=rH["armreachR"])
    sys.exit()
print("scarf sim", round(time.time() - t0, 1), "s")


def body_coll(f):
    return SPH[f], CAP[f]


# strand vs bodies (centre line must stay outside by its radius)
pen_n = np.zeros(NF)
for f in range(NF):
    _, dc_ = CL._closest_out(SCX[f], SPH[f], CAP[f])
    pen_n[f] = max(0.0, SC_R * 0.5 - dc_.min())
t1 = time.time()
SC_C = CL.catmull(SCX, 2)
SC_NB = CL.band_frames(SC_C, body_coll, np.tile([0.0, 0, 1], (SC_C.shape[1], 1)))
SC_V = CL.ribbon(SC_C, SC_NB, 0.08, 0.009, 12, body_coll)
pen_v = CL.penetration(SC_V, body_coll)
print("scarf skin", round(time.time() - t1, 1), "s | strand max pen %.1f mm (f%d) | skin max pen %.1f mm (f%d)"
      % (pen_n.max() * 1000, pen_n.argmax() + 1, pen_v.max() * 1000, pen_v.argmax() + 1))
st_ = np.linalg.norm(np.diff(SCX, axis=1), axis=2)
print("scarf stretch: max %.1f%%  | length %.2f..%.2f m" % ((st_.max() / SEG - 1) * 100, st_.sum(1).min(), st_.sum(1).max()))
np.savez_compressed(os.path.join(OUT, "scarf_debug.npz"), X=SCX, C=SC_C, V=SC_V, SPH=SPH, CAP=CAP, pen_v=pen_v,
                    **{f"{nm}_{k}": res[nm][k] for nm in ("he", "she", "him")
                       for k in ("H", "C", "S", "P", "fb", "lb", "sp", "hf", "hu", "handL", "handR", "armreachL", "armreachR")})

# ------------------------------------------------------------------ build scene
reset()
sb, objs = S.build_street(bus_stop_x=4.0, x_offset=4.0)
world = S.sky("blend")
moon = S.moon(strength=0.45, color=(0.42, 0.62, 1.0))
sc = S.render_setup(spp=16)
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, NF

bodies = {
    "she": C.Body("she", bun=True),
    "he": C.Body("he"),
    "him": C.Body("him", cap=True),
}
for nm, b in bodies.items():
    b.bake(res[nm], frames)

scarf = C.ClothScarf("scarf")
scarf.bake(frames, SC_V, SC_L)

# ------------------------------------------------------------------ materials over time
def F(t):
    return int(round(t * FPS)) + 1


b = bodies
b["he"].key_material(F(0), alive=1.0, glow=0.55, heart=28.0)
b["he"].key_material(F(12.0), alive=1.0, glow=0.55, heart=28.0)
b["he"].key_material(F(13.5), alive=0.92, glow=0.35, heart=18.0)
b["he"].key_material(F(23.0), alive=0.9, glow=0.3, heart=14.0)
b["he"].key_material(F(T_HOLD), alive=0.88, glow=0.28, heart=12.0)
b["he"].key_material(F(T_DROP - 0.1), alive=0.55, glow=0.08, heart=5.0)
b["he"].key_material(F(T_DROP), alive=0.5, glow=0.06, heart=46.0)      # last flare
b["he"].key_material(F(T_DROP + 0.17), alive=0.3, glow=0.0, heart=0.0)  # black
b["he"].key_material(F(T_DROP + 0.8), alive=0.04, glow=0.0, heart=0.0)  # drained: cold blue
b["he"].key_material(F(31), alive=0.04, glow=0.0, heart=0.0)
b["she"].key_material(F(0), alive=0.0, glow=0.0, heart=0.0)
b["she"].key_material(F(T_IGNITE), alive=0.0, glow=0.0, heart=0.0)
b["she"].key_material(F(T_IGNITE + 0.35), alive=0.15, glow=0.08, heart=34.0)
b["she"].key_material(F(T_IGNITE + 1.4), alive=1.0, glow=0.55, heart=30.0)
b["him"].key_material(F(0), alive=1.0, glow=0.5, heart=26.0)

# glow lights (real light spill on the wet ground)
glow_lights = []
for nm, keys in (("he", [(0, 30), (12.0, 30), (13.5, 18), (23, 15), (T_HOLD, 14), (T_DROP - 0.1, 5), (T_DROP + 0.17, 0)]),
                 ("she", [(0, 0), (T_IGNITE, 0), (T_IGNITE + 1.4, 30)]),
                 ("him", [(0, 26)])):
    ld = bpy.data.lights.new("glow_" + nm, "POINT")
    ld.color = (1.0, 0.80, 0.56)
    ld.shadow_soft_size = 0.25
    lo = bpy.data.objects.new("glow_" + nm, ld)
    collection("Char_" + nm).objects.link(lo)
    r = res[nm]
    gpos = r["P"] + r["sp"] * 0.35 + r["fb"] * 0.25
    C.key_object(lo, frames, gpos, np.tile([1.0, 0, 0, 0], (NF, 1)))
    for tt, e in keys:
        ld.energy = e
        ld.keyframe_insert("energy", frame=F(tt))
    glow_lights.append(lo)
    # heart light (red)
    hd = bpy.data.lights.new("heartL_" + nm, "POINT")
    hd.color = (1.0, 0.08, 0.1)
    hd.shadow_soft_size = 0.05
    ho = bpy.data.objects.new("heartL_" + nm, hd)
    collection("Char_" + nm).objects.link(ho)
    hpos = r["P"] + r["sp"] * (A.LS * 0.7) + r["fb"] * 0.2
    C.key_object(ho, frames, hpos, np.tile([1.0, 0, 0, 0], (NF, 1)))
    hk = {"he": [(0, 6), (12, 6), (13.5, 3.5), (23, 3), (T_HOLD, 2.6), (T_DROP - 0.1, 1.2), (T_DROP, 9.0), (T_DROP + 0.17, 0)], "she": [(0, 0), (T_IGNITE, 0), (T_IGNITE + 0.35, 7), (T_IGNITE + 1.4, 6)],
          "him": [(0, 5)]}[nm]
    for tt, e in hk:
        hd.energy = e
        hd.keyframe_insert("energy", frame=F(tt))
    glow_lights.append(ho)

# ------------------------------------------------------------------ lighting over time (storm -> sunrise)
L = [o for o in bpy.data.collections["SetLights"].objects if o.type == 'LIGHT' and o.name != "moon"]
for o in L:
    e = o.data.energy
    o.data.keyframe_insert("energy", frame=F(T_SUN0))
    o.data.energy = e * 0.35
    o.data.keyframe_insert("energy", frame=F(T_SUN1))
sun_o = S.sun_light([(F(T_SUN0), 0.0), (F(T_SUN1), S.SUN_ENERGY)])
moon.data.keyframe_insert("energy", frame=F(T_SUN0))
moon.data.energy = 0.0; moon.data.keyframe_insert("energy", frame=F(T_SUN1))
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


def chest(nm, t):
    i = min(int(t * FPS), NF - 1)
    return tuple(res[nm]["C"][i])


SHOT_LIST = [
    # name, t0, camera, lens, f-stop, push (2D zoom 1->x)
    ("s01_wide", 0.0, ("c01", (4.0, -2.1, 1.45), (4.0, 2.2, 1.12), 33, 4.0), 1.06),
    ("s02_her", 3.3, ("c02", (2.7, -0.3, 0.95), (SHE_X, PEL_Y, 1.05), 48, 2.0), 1.05),
    ("s03_him", 5.8, ("c03", (5.5, -0.2, 1.05), (HE_X, PEL_Y, 1.08), 48, 2.0), 1.05),
    ("s04_lift", 8.3, ("c04", (4.9, 0.25, 1.35), (HE_X, PEL_Y, 1.42), 33, 2.2), 1.04),
    ("s05_place", 10.4, ("c05", (4.02, -1.0, 1.35), (4.02, 2.18, 1.32), 30, 2.4), 1.05),
    ("s06_glow", 13.4, ("c06", (2.7, 0.55, 1.15), (3.55, PEL_Y, 1.22), 46, 1.8), 1.05),
    ("s07_dawn", 16.0, ("c07", (3.65, -2.4, 1.45), (3.9, 2.2, 1.22), 33, 4.0), 1.05),
    ("s08_him", 19.4, ("c08", (0.55, 0.55, 1.45), (HIM_X, HIM_Y, 1.3), 40, 2.2), 1.04),
    ("s09_leave", 21.8, ("c09", (-3.3, 0.0, 1.62), (-1.52, 0.907, 1.45), 20, 5.0), 1.04),
    # the silence: her hand finds his
    ("s09b_hold", T_SILENCE - 0.15, ("c09b", (-1.72, -1.65, 1.32), (-1.72, 1.16, 1.2), 36, 2.4), 1.05),
    # first stutter hit: cut to him alone
    ("s10_alone", T_STUT[0], ("c10", (2.75, 0.5, 1.15), (4.4, 1.75, 0.95), 34, 2.0), 1.08),
]
SHOTS = []
for k, (nm, t0, (cn, loc, tgt, lens, fs), push) in enumerate(SHOT_LIST):
    t0 = 0.0 if k == 0 else (t0 if nm in ("s10_alone",) else on_beat(t0))
    SHOTS.append(dict(name=nm, t0=round(t0, 4), cam=cam(cn, loc, tgt, lens, fstop=fs), push=push))
for k in range(len(SHOTS)):
    SHOTS[k]["t1"] = SHOTS[k + 1]["t0"] if k + 1 < len(SHOTS) else DUR
print("cuts:", [(x["name"], round(x["t0"], 2)) for x in SHOTS])

# keep the .blend usable: bind cameras with markers
for s in SHOTS:
    m = sc.timeline_markers.new(s["name"], frame=F(s["t0"]))
    m.camera = s["cam"]
sc.camera = SHOTS[0]["cam"]

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "v1_scarf.blend"))
meta = dict(fps=FPS, dur=DUR, nf=NF, sun=[T_SUN0, T_SUN1],
            shots=[{k: (v.name if k == "cam" else v) for k, v in s.items()} for s in SHOTS],
            chars=sorted(o.name for nm in bodies for o in bodies[nm].objs.values()) + sorted(o.name for o in scarf.objects()),
            glow=[o.name for o in glow_lights],
            events=[(c.name,) + e for c in (she, he, him) for e in c.events],
            music=dict(offset=MUSIC_OFF, bpm=GRID["bpm"], phase=GRID["phase"], drop=T_DROP,
                       silence=T_SILENCE, stutter=T_STUT, hold=T_HOLD))
json.dump(meta, open(os.path.join(OUT, "shots.json"), "w"), indent=1)
post_source = os.path.join(os.path.dirname(os.path.abspath(__file__)), "episodes", "v1", "post.json")
post_target = os.path.join(OUT, "post.json")
if not os.path.exists(post_target):
    shutil.copyfile(post_source, post_target)
print("saved", NF, "frames")
