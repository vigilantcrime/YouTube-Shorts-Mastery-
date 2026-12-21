"""Video 2 - CHECK ON YOUR STRONG FRIEND.

Max glows.  Three cold, lifeless strangers come to him one by one and he gives
each of them his light (counter: HEARTS LIT 1-2-3).  Alone, his own light
flickers out on the stoop in the rain.  The first one he helped comes back,
sits beside him and puts a hand on his shoulder: his heart re-ignites.

usage: python v2_strong_friend.py          -> out/v2/v2.blend + shots.json
"""
import sys, os, json, math, time
import numpy as np
import bpy
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from bl import *
import set3d as S, anim as A, char3d as C
from v2_moves import (wrap, turn_in_place, stand_at, seated, hand_pose, sit_down, stand_up,
                      key_world_hand)

OUT = os.path.join(HERE, "out", "v2")
os.makedirs(OUT, exist_ok=True)
FPS = A.FPS

# ------------------------------------------------------------------ music (Electro Souls loop 0..30 s, 128 BPM)
GRID = json.load(open(os.path.join(HERE, "audio", "grid.json")))
BEAT = 60.0 / GRID["bpm"]                      # 0.46875 s
MUSIC_OFF = GRID["phase"]                      # beat 0 of the loop lands on video t = 0
NBEATS = 64                                    # 16 bars: the loop restarts on the downbeat
DUR = NBEATS * BEAT                            # 30.0 s
ts = np.arange(0, DUR, 1 / FPS)
NF = len(ts)
frames = np.arange(NF) + 1
g = S.SW


def bt(k):
    """video time of beat k"""
    return k * BEAT


def on_beat(t):
    return round(t / BEAT) * BEAT


# the kick drops out for 2 beats every 7.5 s: beats 15-16, 31-32, 47-48 (and 63: the loop end)
HOLES = [(bt(15), bt(17)), (bt(31), bt(33)), (bt(47), bt(49))]
T_IGN = {"ava": bt(8), "leo": bt(20), "kai": bt(28)}     # 3.75, 9.375, 13.125
T_DARK = bt(48)                                          # 22.5: his heart goes black (in the 3rd hole)
T_REIGN = bt(56)                                         # 26.25: bar downbeat, his heart re-ignites
T_WORDS = [bt(57), bt(58), bt(60)]

# ------------------------------------------------------------------ layout (x_offset = 4: bus stop at x = 4)
BUS_X = 4.0
BENCH_SEAT_Z = g + 0.40 + 0.02
B_PEL_Y, B_FEET_Y = 1.2 + 1.4 - 0.45 + 0.03, 1.2 + 1.4 - 0.45 - 0.47      # 2.18, 1.68
B_PEL_H = BENCH_SEAT_Z + 0.085 - g
LEO_X = 4.55
# stoop of house [4,10]: door x = 8.86, 2nd step top z = SW + 2*rise, tread y 2.1..2.4
XD = 8.86
RISE = (S.FLOOR0 - S.SW) / 8
ST_SEAT_Z = S.SW + 2 * RISE + 0.02
ST_PEL_Y, ST_FEET_Y = 2.25, 1.58
ST_PEL_H = ST_SEAT_Z + 0.085 - g
KAI_X = MAX_SEAT_X = 8.45
AVA_SEAT_X = 9.12
LAMP = (7.0, 0.65)
# meeting spots
M = np.array([6.60, 1.40])                     # Max under the lamp
V = M + 0.6 * np.array([-0.55, -0.30]) / math.hypot(0.55, 0.30)   # visitor in front of him
YAW_MV = math.degrees(math.atan2(*(V - M)[::-1]))         # Max -> visitor  (-151.4)
YAW_VM = math.degrees(math.atan2(*(M - V)[::-1]))         # visitor -> Max  (28.6)
KAI_STAND = np.array([KAI_X, ST_FEET_Y + 0.02])
Q = KAI_STAND + 0.56 * np.array([-0.2, -0.62]) / math.hypot(0.2, 0.62)
YAW_QK = math.degrees(math.atan2(*(KAI_STAND - Q)[::-1]))  # 72.1
YAW_KQ = math.degrees(math.atan2(*(Q - KAI_STAND)[::-1]))  # -107.9
EXIT_L = [(5.50, 0.62), (1.30, 0.52)]           # leaving to the left, in front of the shelter
RETURN = [(1.30, 0.52), (3.0, 0.60), (5.60, 0.80), (7.0, 1.08), (8.0, 1.18), (AVA_SEAT_X + 0.05, 1.27)]

# ------------------------------------------------------------------ characters
mx = A.Character("max", *M, YAW_MV, ground=g, dur=DUR)
ava = A.Character("ava", *V, YAW_VM, ground=g, dur=DUR)
leo = A.Character("leo", LEO_X, B_PEL_Y, -90.0, ground=g, dur=DUR)
kai = A.Character("kai", KAI_X, ST_PEL_Y, -90.0, ground=g, dur=DUR)
CH = (mx, ava, leo, kai)


def look(ch, t, target, extra_p=0.0, k=1.0, **kw):
    a, p = A.look_angles(ch, t, target)
    ch.key(t, head_y=np.clip(a * k, -80, 80), head_p=np.clip(p + extra_p, -20, 45), **kw)


# ---------------- AVA: cold, arms crossed, in front of Max
stand_at(ava, 0.0, *V, YAW_VM)
hand_pose(ava, 0.0, "hug")
ava.key(0.0, lean=12, head_p=30, head_y=-4)
ava.key(3.6, lean=12, head_p=30, head_y=-4)
A.add_shiver(ava, 0.0, 3.85, amp=1.0, seed=21)
# ignition: she lifts her head to him, arms open
ava.key(4.15, lean=3, head_p=2, head_y=0)
hand_pose(ava, 3.75, "hug")
hand_pose(ava, 4.35, "open")
ava.key(4.55, head_p=0)
# turns away and leaves to the left (glowing)
hand_pose(ava, 4.6, "rest")
ava.key(4.6, lean=3)
y_ex = math.degrees(math.atan2(EXIT_L[0][1] - V[1], EXIT_L[0][0] - V[0]))
turn_in_place(ava, 4.65, 5.35, y_ex)
ava.key(5.35, head_y=0, head_p=0)
ava.walk(5.4, 8.75, [tuple(V)] + EXIT_L, first="L", lift=0.10)

# ---------------- LEO: cold on the bus-stop bench, gets up, comes to Max
seated(leo, 0.0, LEO_X, B_PEL_Y, B_FEET_Y, B_PEL_H, lean=17, hands="hug")
leo.key(0.0, head_p=28, head_y=4)
seated(leo, 5.2, LEO_X, B_PEL_Y, B_FEET_Y, B_PEL_H, lean=17, hands="hug")
leo.key(5.2, head_p=28, head_y=4)
A.add_shiver(leo, 0.0, 5.6, amp=0.9, seed=31)
leo.key(5.55, head_p=6, head_y=30)                       # looks toward the light
stand_up(leo, 5.6, LEO_X, B_PEL_Y, B_FEET_Y, B_PEL_H, lean0=17)
leo.key(6.65, head_p=0, head_y=20)
leo.hold(6.65, 6.75, "root", "hip_h", "lean")
leo.walk(6.8, 8.55, [(LEO_X, B_FEET_Y + 0.02), (4.88, 0.98), (5.52, 0.74), tuple(V)],
         first="R", end_yaw=YAW_VM, lift=0.10, arm_swing=12.0)
leo.key(8.55, head_y=0, head_p=4)
leo.key(9.2, head_p=8)
leo.key(9.7, head_p=-2, lean=2)                           # lifts his head after the ignition
hand_pose(leo, 10.15, "rest")
y_ex2 = math.degrees(math.atan2(EXIT_L[0][1] - V[1], EXIT_L[0][0] - V[0]))
turn_in_place(leo, 10.2, 10.95, y_ex2)
leo.walk(11.0, 14.4, [tuple(V)] + [(5.50, 0.62), (1.0, 0.46)], first="R", lift=0.10)

# ---------------- KAI: cold on the stoop, gets up when Max comes over
seated(kai, 0.0, KAI_X, ST_PEL_Y, ST_FEET_Y, ST_PEL_H, lean=20, hands="dangle")
kai.key(0.0, head_p=36, head_y=-6)
seated(kai, 9.6, KAI_X, ST_PEL_Y, ST_FEET_Y, ST_PEL_H, lean=20, hands="dangle")
kai.key(9.6, head_p=36, head_y=-6)
A.add_shiver(kai, 0.0, 10.0, amp=0.8, seed=41)
kai.key(10.0, head_p=10, head_y=-35)                      # looks at Max coming
stand_up(kai, 10.1, KAI_X, ST_PEL_Y, ST_FEET_Y, ST_PEL_H, lean0=20)
kai.key(11.15, head_p=4, head_y=-30)
kai.hold(11.15, 11.6, "root", "hip_h", "lean")
turn_in_place(kai, 11.6, 12.15, YAW_KQ)
kai.key(12.2, head_y=0, head_p=10, lean=6)
kai.key(13.0, head_p=12)
kai.key(13.55, head_p=-4, lean=2)
hand_pose(kai, 12.2, "rest")
hand_pose(kai, 13.6, "open")
hand_pose(kai, 13.95, "rest")
kai_exit = [(9.40, 1.25), (12.6, 1.10)]
y_ex3 = math.degrees(math.atan2(kai_exit[0][1] - KAI_STAND[1], kai_exit[0][0] - KAI_STAND[0]))
turn_in_place(kai, 14.0, 14.55, y_ex3)
kai.walk(14.6, 17.1, [tuple(KAI_STAND)] + kai_exit, first="L", lift=0.10)

# ---------------- MAX
stand_at(mx, 0.0, *M, YAW_MV)
hand_pose(mx, 0.0, "rest")
mx.key(0.0, lean=4, head_p=16, head_y=0)
mx.key(2.3, head_p=18)
mx.key(3.1, lean=9, head_p=22)                 # leans in, hand on her shoulder
mx.key(4.1, lean=6, head_p=8)                  # she looks up: he looks at her face
mx.key(4.7, lean=4, head_p=8)
mx.key(5.6, head_y=-30, head_p=6)              # follows her leaving...
mx.key(6.2, head_y=58, head_p=6)               # ...then sees Leo get up in the shelter
mx.key(7.4, head_y=40, head_p=8)
mx.key(8.4, head_y=0, head_p=14)
mx.key(8.9, lean=8, head_p=20)
mx.key(9.6, lean=6, head_p=10)
hand_pose(mx, 9.95, "rest")
mx.key(9.95, lean=4)
# goes to Kai on the stoop
y_walk = math.degrees(math.atan2(1.12 - M[1], 7.5 - M[0]))
turn_in_place(mx, 10.1, 10.85, y_walk)
mx.walk(10.9, 12.15, [tuple(M), (7.5, 1.12), tuple(Q)], first="L", lift=0.10, arm_swing=16.0)
turn_in_place(mx, 12.2, 12.75, YAW_QK)
mx.key(12.75, lean=10, head_p=10, head_y=0)
mx.key(13.4, lean=10, head_p=6)
mx.key(13.9, lean=4, head_p=4)
# alone: watches Kai walk away; the first flicker in the kick hole
mx.key(14.6, head_y=-60, head_p=4)
mx.key(15.6, head_y=-70, head_p=10, lean=8)
mx.key(16.2, head_y=-20, head_p=24, lean=8)
mx.key(16.3, lean=4)
# to the stoop, turns around, sits where Kai sat
SIT_TURN = np.array([MAX_SEAT_X, 1.28])
mx.walk(16.35, 17.0, [tuple(Q), tuple(SIT_TURN)], first="R", lift=0.08, arm_swing=8.0)
mx.key(17.0, head_y=0, head_p=20)
turn_in_place(mx, 17.05, 18.05, -90.0, to=(MAX_SEAT_X, ST_FEET_Y + 0.02))
sit_down(mx, 18.1, MAX_SEAT_X, ST_PEL_Y, ST_FEET_Y, ST_PEL_H, lean=14)
mx.key(19.3, head_p=26, head_y=0)
hand_pose(mx, 19.6, "knees")
mx.key(20.5, lean=20, head_p=34)
hand_pose(mx, 21.2, "dangle")
mx.key(22.5, lean=23, head_p=40)
mx.key(24.6, lean=24, head_p=42)
A.add_shiver(mx, 21.0, 26.3, amp=0.6, seed=51)
# comforted: he straightens, lifts his head, turns to her
mx.key(26.1, lean=23, head_p=40, head_y=0)
mx.key(26.9, lean=12, head_p=6, head_y=30)
mx.key(27.6, lean=9, head_p=2, head_y=44)
hand_pose(mx, 26.3, "dangle")
hand_pose(mx, 27.3, "knees")
mx.key(29.0, head_y=42, head_p=4)
mx.key(DUR, head_y=40, head_p=4)

# ---------------- AVA comes back (hidden while off screen), sits beside him
ava.key(17.6, head_y=0, head_p=0)
ava.walk(17.7, 23.35, RETURN, first="R", lift=0.10)
ava.key(23.0, head_y=-40, head_p=16)            # sees him
turn_in_place(ava, 23.4, 24.1, -90.0, to=(AVA_SEAT_X, ST_FEET_Y + 0.02))
ava.key(24.1, head_y=-35, head_p=14)
sit_down(ava, 24.15, AVA_SEAT_X, ST_PEL_Y, ST_FEET_Y, ST_PEL_H, lean=10)
ava.key(25.1, side=-9, head_y=-45, head_p=12)
ava.key(26.0, side=-9)
ava.key(27.4, side=-6, head_y=-40, head_p=8)
ava.key(DUR, side=-6, head_y=-38, head_p=8)

# ------------------------------------------------------------------ evaluate pass 1
res = {c.name: c.evaluate(ts) for c in CH}


def sho_top(r, side, i, push=0.0):
    """hand-centre target resting on the outer shoulder cap (clear of torso top and head)"""
    out = r["lb"][i] if side == "L" else -r["lb"][i]
    return r["sho" + side][i] + r["sp"][i] * 0.102 + out * 0.05 + r["fb"][i] * push


def sho_hover(r_to, side, r_from, i, up=0.05, back=0.11, side_out=0.10):
    """approach point: outside the shoulder, pulled back toward the toucher"""
    tp = sho_top(r_to, side, i)
    out = r_to["lb"][i] if side == "L" else -r_to["lb"][i]
    d = r_from["S"][i] - tp; d[2] = 0; d /= max(np.linalg.norm(d), 1e-6)
    return tp + np.array([0, 0, up]) + d * back + out * side_out


rM, rA, rL, rK = res["max"], res["ava"], res["leo"], res["kai"]
# Max's right hand on Ava's left shoulder (facing each other)
key_world_hand(mx, "R", ts, 2.35, 2.85, 4.45, 4.8, lambda i: sho_top(rA, "L", i, -0.01),
               lambda i: sho_hover(rA, "L", rM, i))
mx.key(2.45, elbowR=[-0.2, -0.7, -0.5])
mx.key(4.75, elbowR=[-0.35, -0.6, -0.7])


# Max and Leo hold hands (two pairs) between them at waist height
def hold_pt(i, side):
    a, b = rM["S"][i], rL["S"][i]
    mid = (a + b) / 2 + np.array([0, 0, -0.42])
    axis = b - a; axis[2] = 0; axis /= np.linalg.norm(axis)
    lat = np.cross([0, 0, 1.0], axis)              # Max's left
    s = 1.0 if side == "maxL" else -1.0
    return mid + lat * 0.14 * s, axis


for side_m, side_l, s in (("L", "R", "maxL"), ("R", "L", "maxR")):
    key_world_hand(mx, side_m, ts, 8.55, 8.95, 9.85, 10.2, lambda i, s=s: hold_pt(i, s)[0] - hold_pt(i, s)[1] * 0.045)
    key_world_hand(leo, side_l, ts, 8.6, 8.95, 9.85, 10.15, lambda i, s=s: hold_pt(i, s)[0] + hold_pt(i, s)[1] * 0.045)
# Max's hands on Kai's shoulders
key_world_hand(mx, "L", ts, 12.6, 12.95, 13.75, 14.05, lambda i: sho_top(rK, "R", i, -0.01),
               lambda i: sho_hover(rK, "R", rM, i))
key_world_hand(mx, "R", ts, 12.6, 12.95, 13.75, 14.05, lambda i: sho_top(rK, "L", i, -0.01),
               lambda i: sho_hover(rK, "L", rM, i))
mx.key(12.7, elbowL=[-0.3, 0.8, -0.4], elbowR=[-0.3, -0.8, -0.4])
mx.key(13.95, elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
# Ava's right hand on Max's left shoulder (twist)
key_world_hand(ava, "R", ts, 25.15, 25.65, DUR + 1, DUR + 2, lambda i: sho_top(rM, "L", i, 0.0),
               lambda i: sho_hover(rM, "L", rA, i))
ava.key(25.2, elbowR=[-0.2, -0.75, -0.55])

res = {c.name: c.evaluate(ts) for c in CH}
report = []
for c in CH:
    report += A.qa(c, res[c.name], ts)


# contact sanity: hands touching shoulders/hands, never sinking in
def contact(r1, part1, r2, part2, rr, t0, t1, label, pad=0.6):
    """settled contact during t0..t1 (no gap), and no penetration +-pad around it"""
    i0, i1 = int(t0 * FPS), int(t1 * FPS)
    j0, j1 = max(0, int((t0 - pad) * FPS)), min(NF, int((t1 + pad) * FPS))
    d = np.linalg.norm(r1[part1][j0:j1] - r2[part2][j0:j1], axis=1)
    if d.min() < rr - 0.016:
        report.append(f"{label}: penetrates {100 * (rr - d.min()):.1f}cm at t={ts[j0 + int(d.argmin())]:.2f}")
    d = np.linalg.norm(r1[part1][i0:i1] - r2[part2][i0:i1], axis=1)
    if d.max() > rr + 0.03:
        report.append(f"{label}: gap {100 * (d.max() - rr):.1f}cm")


rM, rA, rL, rK = res["max"], res["ava"], res["leo"], res["kai"]
contact(rM, "handR", rA, "shoL", A.R_UA + A.R_HAND, 3.1, 4.2, "max hand on ava shoulder")
contact(rM, "handL", rK, "shoR", A.R_UA + A.R_HAND, 13.2, 13.5, "max L hand on kai")
contact(rM, "handR", rK, "shoL", A.R_UA + A.R_HAND, 13.2, 13.5, "max R hand on kai")
contact(rA, "handR", rM, "shoL", A.R_UA + A.R_HAND, 25.9, DUR - 0.05, "ava hand on max")
# hands must not enter the other body (torso/neck/upper arms/head), any time
def body_clear(r_h, sides, r_b, label, t0, t1):
    i0, i1 = int(t0 * FPS), int(t1 * FPS)
    for sd in sides:
        h = r_h["hand" + sd][i0:i1]
        for a, b, rad in (("P", "C", A.R_TORSO), ("C", "H", A.R_NECK), ("shoL", "elbowL", A.R_UA),
                          ("shoR", "elbowR", A.R_UA), ("H", "H", A.HEAD_R)):
            pa, pb = r_b[a][i0:i1], r_b[b][i0:i1]
            ab = pb - pa
            u = np.clip(np.sum((h - pa) * ab, 1) / np.maximum(np.sum(ab * ab, 1), 1e-9), 0, 1)
            dd = np.linalg.norm(h - (pa + ab * u[:, None]), axis=1)
            pen = rad + A.R_HAND - 0.014 - dd
            if pen.max() > 0.004:
                report.append(f"{label} hand{sd} into {a}-{b} {100*pen.max():.1f}cm at t={ts[i0 + int(pen.argmax())]:.2f}")
body_clear(rM, "LR", rA, "max->ava", 0, 6)
body_clear(rM, "LR", rL, "max->leo", 7, 11)
body_clear(rL, "LR", rM, "leo->max", 7, 11)
body_clear(rM, "LR", rK, "max->kai", 11, 15)
body_clear(rA, "LR", rM, "ava->max", 23, DUR)
print("QA:", "\n".join(report) if report else "clean")

# ------------------------------------------------------------------ build scene
reset()
sb, objs = S.build_street(bus_stop_x=BUS_X, x_offset=4.0)
world = S.sky("storm")
moon = S.moon(strength=0.45, color=(0.42, 0.62, 1.0))
sc = S.render_setup(spp=16)
sc.render.fps = FPS
sc.frame_start, sc.frame_end = 1, NF

bodies = {
    "max": C.Body("max", grey=C.COLD, white=C.WARM),
    "ava": C.Body("ava", bun=True, grey=C.COLD, white=C.WARM),
    "leo": C.Body("leo", cap=True, grey=C.COLD, white=C.WARM),
    "kai": C.Body("kai", grey=C.COLD, white=C.WARM),
}
for nm, b in bodies.items():
    b.bake(res[nm], frames)


def F(t):
    return int(round(t * FPS)) + 1


# hide the ones who walked off screen (so they never pop up in a wide shot)
def hide_between(nm, t0, t1):
    parts = list(bodies[nm].objs)
    bodies[nm].set_visible(parts, [(F(t0) - 1, True), (F(t0), False), (F(t1) - 1, False), (F(t1), True)])


hide_between("ava", 8.8, 17.65)
hide_between("leo", 14.45, DUR + 1)
hide_between("kai", 17.15, DUR + 1)

# ------------------------------------------------------------------ life: materials + glow lights over time
# (t, alive, glow, heart)
LIFE = {
    "max": [(0, 1.0, 0.55, 28), (T_IGN["ava"] + 1.0, 1.0, 0.50, 26), (T_IGN["leo"] + 1.0, 1.0, 0.44, 23),
            (T_IGN["kai"] + 1.0, 1.0, 0.38, 20), (bt(31), 1.0, 0.36, 19),
            # flicker in the 2nd kick hole (beats 31-32)
            (bt(31) + 0.10, 0.92, 0.10, 6), (bt(31) + 0.22, 0.98, 0.33, 17), (bt(31) + 0.40, 0.90, 0.06, 4),
            (bt(31) + 0.55, 0.96, 0.30, 15), (bt(33), 0.95, 0.27, 14),
            (19.0, 0.80, 0.20, 12), (21.0, 0.45, 0.10, 9), (bt(47), 0.35, 0.07, 8),
            # dies in the 3rd hole (beats 47-48)
            (bt(47) + 0.10, 0.30, 0.02, 2), (bt(47) + 0.24, 0.30, 0.06, 10), (T_DARK - 0.06, 0.2, 0.02, 3),
            (T_DARK, 0.12, 0.0, 0.0), (T_DARK + 0.5, 0.04, 0.0, 0.0),
            (T_REIGN - 0.02, 0.04, 0.0, 0.0), (T_REIGN, 0.10, 0.06, 40), (T_REIGN + 0.35, 0.35, 0.18, 34),
            (T_REIGN + 1.5, 1.0, 0.55, 28)],
    "him": [],
}
for nm in ("ava", "leo", "kai"):
    ti = T_IGN[nm]
    LIFE[nm] = [(0, 0.04, 0.0, 0), (ti - 0.02, 0.04, 0.0, 0), (ti, 0.10, 0.06, 36), (ti + 0.35, 0.30, 0.15, 34),
                (ti + 1.4, 1.0, 0.50, 28)]
LIFE.pop("him")

glow_lights = []
for nm, keys in LIFE.items():
    b = bodies[nm]
    for t, al, gl, ht in keys:
        b.key_material(F(t), alive=al, glow=gl, heart=ht)
    r = res[nm]
    ld = bpy.data.lights.new("glow_" + nm, "POINT")
    ld.color = (1.0, 0.80, 0.56)
    ld.shadow_soft_size = 0.25
    lo = bpy.data.objects.new("glow_" + nm, ld)
    collection("Char_" + nm).objects.link(lo)
    C.key_object(lo, frames, r["P"] + r["sp"] * 0.35 + r["fb"] * 0.25, np.tile([1.0, 0, 0, 0], (NF, 1)))
    hd = bpy.data.lights.new("heartL_" + nm, "POINT")
    hd.color = (1.0, 0.08, 0.1)
    hd.shadow_soft_size = 0.05
    ho = bpy.data.objects.new("heartL_" + nm, hd)
    collection("Char_" + nm).objects.link(ho)
    C.key_object(ho, frames, r["P"] + r["sp"] * (A.LS * 0.7) + r["fb"] * 0.2, np.tile([1.0, 0, 0, 0], (NF, 1)))
    for t, al, gl, ht in keys:
        ld.energy = 30.0 * gl / 0.55
        ld.keyframe_insert("energy", frame=F(t))
        hd.energy = 6.0 * ht / 28.0
        hd.keyframe_insert("energy", frame=F(t))
    glow_lights += [lo, ho]
    # hidden characters' lights off too
for nm, (t0, t1) in (("ava", (8.8, 17.65)), ("leo", (14.45, DUR + 1)), ("kai", (17.15, DUR + 1))):
    for pre in ("glow_", "heartL_"):
        o = bpy.data.objects[pre + nm]
        o.hide_render = False; o.keyframe_insert("hide_render", frame=F(t0) - 1)
        o.hide_render = True; o.keyframe_insert("hide_render", frame=F(t0))
        if t1 < DUR:
            o.keyframe_insert("hide_render", frame=F(t1) - 1)
            o.hide_render = False; o.keyframe_insert("hide_render", frame=F(t1))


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


def P_(nm, t, part="C"):
    return tuple(res[nm][part][min(int(t * FPS), NF - 1)])


LOW = {"ankle": lambda r: np.minimum(r["ankleL"], r["ankleR"]) - np.array([0, 0, 0.08]),
       "knee": lambda r: (r["kneeL"] + r["kneeR"]) / 2 - np.array([0, 0, 0.05]),
       "P": lambda r: r["P"] - np.array([0, 0, 0.12]),
       "chest": lambda r: r["C"] - np.array([0, 0, 0.18])}


def frame_cam(loc, subjects, t0, t1, top_m=1.75, side_m=1.75, bottom=0.10, lens_rng=(16, 85)):
    """Aim + lens so every subject head keeps >= top_m/side_m head radii from the
    frame edges and the subject's `low` point sits at `bottom` (fraction of the
    frame height above the bottom edge).  subjects: [(name, low, ta, tb)]"""
    L = np.asarray(loc, float)
    tops, lows, sides = [], [], []
    for nm, low, ta, tb in subjects:
        ta, tb = max(ta, t0), min(tb, t1)
        r = res[nm]
        idx = np.arange(int(ta * FPS), min(int(tb * FPS), NF - 1) + 1, 2)
        H = r["H"][idx]
        tops.append(H + np.array([0, 0, A.HEAD_R * top_m]))
        sides.append(H)
        if low:
            lows.append(LOW[low](r)[idx])
    tops, sides = np.concatenate(tops), np.concatenate(sides)
    lows = np.concatenate(lows) if lows else sides - np.array([0, 0, 0.5])
    allp = np.concatenate([tops, lows, sides])
    # yaw: centre of the horizontal angular extent
    az = np.unwrap(np.arctan2(allp[:, 1] - L[1], allp[:, 0] - L[0]))
    yaw = (az.min() + az.max()) / 2
    fwd_h = np.array([math.cos(yaw), math.sin(yaw), 0]); right = np.array([math.sin(yaw), -math.cos(yaw), 0])

    def el(P):   # elevation angle seen from L, in the vertical plane of the aim
        d = P - L
        return np.arctan2(d[:, 2], d @ fwd_h)

    def az_t(P, pitch):
        d = P - L
        fz = np.array([math.cos(pitch) * fwd_h[0], math.cos(pitch) * fwd_h[1], math.sin(pitch)])
        return (d @ right) / (d @ fz)

    e_top = el(tops).max()
    e_bot = el(lows).min()
    k = 1 - 2 * bottom
    lo_, hi_ = e_bot, e_top
    for _ in range(60):
        pmid = (lo_ + hi_) / 2
        f = math.tan(e_top - pmid) + math.tan(e_bot - pmid) / k
        if f > 0:
            lo_ = pmid
        else:
            hi_ = pmid
    pitch = (lo_ + hi_) / 2
    tanV = math.tan(e_top - pitch)
    # horizontal fit (heads keep side_m radii)
    for _ in range(30):
        tanH = tanV * 9 / 16
        dist = np.linalg.norm(sides - L, axis=1)
        x = az_t(sides, pitch)
        need = (np.abs(x) + A.HEAD_R * side_m / dist).max()
        if need <= tanH * 1.0001:
            break
        tanV = need * 16 / 9
        # keep the head-room: re-aim so the top stays at the edge
        pitch = e_top - math.atan(tanV)
    lens = float(np.clip(18.0 / tanV, *lens_rng))
    tgt = L + np.array([math.cos(pitch) * fwd_h[0], math.cos(pitch) * fwd_h[1], math.sin(pitch)]) * 3.0
    return tuple(tgt), lens


exec(open(os.path.join(HERE, "v2_cams.py")).read())      # SHOT_LIST (iterated with v2_frame.py)

# receivers: set pieces within reach of a visible character's light/shadow during the shot
dg = bpy.context.evaluated_depsgraph_get()
SET_AABB = {}
for o in sc.objects:
    if o.type == 'MESH' and o.name.startswith("set_") and o.name != "set_ground":
        bb = np.array([o.matrix_world @ Vector(c) for c in o.bound_box])
        SET_AABB[o.name] = (bb.min(0), bb.max(0))


def auto_receivers(t0, t1, reach=1.3):
    rec = {"set_ground"}
    i0, i1 = int(t0 * FPS), min(int(t1 * FPS), NF - 1)
    for nm in bodies:
        r = res[nm]
        pts = np.concatenate([r[k][i0:i1 + 1:3] for k in ("P", "H", "ankleL", "ankleR", "handL", "handR")])
        for on, (lo, hi) in SET_AABB.items():
            if on in rec:
                continue
            d = np.maximum(np.maximum(lo - pts, pts - hi), 0)
            if np.linalg.norm(d, axis=1).min() < reach:
                rec.add(on)
    keep = ("set_ground", "set_bench", "set_shelter", "set_stoop", "set_iron", "set_lamp", "set_advert")
    return sorted(x for x in rec if x in keep)


SHOTS = []
_t0s = [on_beat(x[1]) for x in SHOT_LIST] + [DUR]
for k, (nm, t0, (cn, loc, tgt, lens, fs), push, rec) in enumerate(SHOT_LIST):
    if rec is None:
        rec = auto_receivers(_t0s[k], _t0s[k + 1])
    if isinstance(tgt, list):              # auto framing from the subjects
        tgt, lens0 = frame_cam(loc, tgt, _t0s[k], _t0s[k + 1], **(lens or {}))
        lens = round(lens0, 1)
    focus = None
    SHOTS.append(dict(name=nm, t0=round(on_beat(t0), 4), cam=cam(cn, loc, tgt, lens, fstop=fs),
                      push=push, receivers=rec))
for k in range(len(SHOTS)):
    SHOTS[k]["t1"] = SHOTS[k + 1]["t0"] if k + 1 < len(SHOTS) else DUR
print("cuts:", [(x["name"], round(x["t0"], 3)) for x in SHOTS])
for s in SHOTS:
    m = sc.timeline_markers.new(s["name"], frame=F(s["t0"]))
    m.camera = s["cam"]
sc.camera = SHOTS[0]["cam"]

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "v2.blend"))
meta = dict(fps=FPS, dur=DUR, nf=NF, sun=[DUR + 1, DUR + 2],
            shots=[{k: (v.name if k == "cam" else v) for k, v in s.items()} for s in SHOTS],
            chars=sorted(o.name for nm in bodies for o in bodies[nm].objs.values()),
            glow=[o.name for o in glow_lights],
            events=[(c.name,) + e for c in CH for e in c.events],
            music=dict(offset=MUSIC_OFF, bpm=GRID["bpm"], phase=GRID["phase"], beat=BEAT,
                       ignitions=T_IGN, dark=T_DARK, reignite=T_REIGN, holes=HOLES, words=T_WORDS))
json.dump(meta, open(os.path.join(OUT, "shots.json"), "w"), indent=1)
print("saved", NF, "frames", round(DUR, 3), "s")
