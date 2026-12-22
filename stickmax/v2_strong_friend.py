"""Video 2 - CHECK ON YOUR STRONG FRIEND.

Max glows.  Three cold, lifeless strangers come to him one by one and he gives
each of them his light (counter: HEARTS LIT 1-2-3).  Alone, his own light
flickers out on the stoop in the rain.  The first one he helped comes back,
sits beside him and puts a hand on his shoulder: his heart re-ignites.

usage: python v2_strong_friend.py          -> out/v2/v2.blend + shots.json
"""
import sys, os, json, math, shutil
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
T_WORDS = [bt(58), bt(59), bt(60)]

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
KAI_X = 8.45
MAX_SEAT_X = 9.22                              # Max right, Ava comes from the left and sits at his side
AVA_SEAT_X = 8.58
# meeting spots
M = np.array([7.40, 1.30])                     # Max, between the bus stop and the stoop
V = M + 0.63 * np.array([-0.55, -0.30]) / math.hypot(0.55, 0.30)   # visitor in front of him
YAW_MV = math.degrees(math.atan2(*(V - M)[::-1]))         # Max -> visitor  (-151.4)
YAW_MO = YAW_MV + 18.0                        # Max stands a little open to the camera, head turned to them
YAW_VM = math.degrees(math.atan2(*(M - V)[::-1]))         # visitor -> Max  (28.6)
KAI_STAND = np.array([KAI_X, ST_FEET_Y + 0.02])
Q = KAI_STAND + 0.56 * np.array([-0.2, -0.62]) / math.hypot(0.2, 0.62)
YAW_QK = math.degrees(math.atan2(*(KAI_STAND - Q)[::-1]))  # 72.1
YAW_KQ = math.degrees(math.atan2(*(Q - KAI_STAND)[::-1]))  # -107.9
EXIT_L = [(2.90, 0.42)]           # leaving to the left, in front of the shelter
RETURN = [(2.90, 0.42), (5.60, 0.80), (7.0, 1.02), (AVA_SEAT_X + 0.02, 1.27)]

# ------------------------------------------------------------------ characters
mx = A.Character("max", *M, YAW_MO, ground=g, dur=DUR)
ava = A.Character("ava", *V, YAW_VM, ground=g, dur=DUR)
leo = A.Character("leo", LEO_X, B_PEL_Y, -90.0, ground=g, dur=DUR)
kai = A.Character("kai", KAI_X, ST_PEL_Y, -90.0, ground=g, dur=DUR)
CH = (mx, ava, leo, kai)


def look(ch, t, target, extra_p=0.0, k=1.0, **kw):
    a, p = A.look_angles(ch, t, target)
    ch.key(t, head_y=np.clip(a * k, -80, 80), head_p=np.clip(p + extra_p, -20, 45), **kw)


# ---------------- AVA: cold, arms crossed, in front of Max
stand_at(ava, 0.0, *V, YAW_VM - 360.0)       # same direction; keeps every later turn the short way round
hand_pose(ava, 0.0, "hug")
ava.key(0.0, lean=12, head_p=30, head_y=-4)
ava.key(3.6, lean=12, head_p=30, head_y=-4)
A.add_shiver(ava, 0.0, 2.9, amp=1.0, seed=21)
# ignition: she lifts her head to him, arms open
ava.key(4.15, lean=3, head_p=2, head_y=0)
hand_pose(ava, 2.95, "hug")
ava.key(3.28, handL=[0.24, 0.10, -0.30], handR=[0.24, -0.10, -0.30], elbowL=[-0.1, 0.7, -0.6], elbowR=[-0.1, -0.7, -0.6])
hand_pose(ava, 3.68, "open")
ava.key(4.55, head_p=0)
# turns away and leaves to the left (glowing)
hand_pose(ava, 4.6, "rest")
ava.key(4.55, lean=3)
y_ex = math.degrees(math.atan2(EXIT_L[0][1] - V[1], EXIT_L[0][0] - V[0]))
turn_in_place(ava, 4.55, 5.1, y_ex)
ava.key(5.1, head_y=0, head_p=0)
ava.walk(5.1, 8.4, [tuple(V)] + EXIT_L, first="L", lift=0.10, step=0.56)

# ---------------- LEO: cold on the bus-stop bench, gets up, comes to Max
seated(leo, 0.0, LEO_X, B_PEL_Y, B_FEET_Y, B_PEL_H, lean=17, hands="hug")
leo.key(0.0, head_p=28, head_y=4)
seated(leo, 4.95, LEO_X, B_PEL_Y, B_FEET_Y, B_PEL_H, lean=17, hands="hug")
leo.key(4.95, head_p=28, head_y=4)
A.add_shiver(leo, 0.0, 5.0, amp=0.9, seed=31)
leo.key(5.2, head_p=6, head_y=30)                       # looks toward the light
stand_up(leo, 5.2, LEO_X, B_PEL_Y, B_FEET_Y, B_PEL_H, lean0=17)
leo.key(6.25, head_p=0, head_y=20)
leo.hold(6.25, 6.3, "root", "hip_h", "lean")
leo.walk(6.3, 8.72, [(LEO_X, B_FEET_Y + 0.02), (4.92, 0.98), (5.75, 0.74), tuple(V)],
         first="R", end_yaw=YAW_VM, lift=0.10, arm_swing=12.0, step=0.52)
leo.key(8.72, head_y=0, head_p=4)
leo.key(9.2, head_p=8)
leo.key(9.7, head_p=-2, lean=2)                           # lifts his head after the ignition
hand_pose(leo, 10.25, "rest")
leo.key(10.6, lean=2, head_y=-14, head_p=0)               # watches Max go to the next one
leo.key(12.2, lean=3, head_y=-10, head_p=0)
y_ex2 = math.degrees(math.atan2(EXIT_L[0][1] - V[1], EXIT_L[0][0] - V[0]))
turn_in_place(leo, 12.3, 12.95, y_ex2)
leo.key(12.95, head_y=0)
leo.walk(13.0, 16.3, [tuple(V)] + [(5.50, 0.62), (3.2, 0.5)], first="R", lift=0.10)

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
kai_exit = [(7.60, 1.38), (5.95, 0.98), (5.3, 0.72), (4.5, 0.66)]
y_ex3 = math.degrees(math.atan2(kai_exit[0][1] - KAI_STAND[1], kai_exit[0][0] - KAI_STAND[0]))
turn_in_place(kai, 14.0, 14.55, y_ex3)
kai.walk(14.6, 18.0, [tuple(KAI_STAND)] + kai_exit, first="L", lift=0.10, step=0.56)

# ---------------- MAX
stand_at(mx, 0.0, *M, YAW_MO)
hand_pose(mx, 0.0, "rest")
mx.key(0.0, lean=4, head_p=16, head_y=-14)
mx.key(2.3, head_p=18)
mx.key(3.1, lean=9, head_p=22, head_y=-14)                 # leans in, hand on her shoulder
mx.key(4.35, lean=9, head_p=8)                  # she looks up: he looks at her face
mx.key(4.7, lean=4, head_p=8, head_y=-14)
mx.key(5.7, head_y=-24, head_p=6)              # follows her leaving...
mx.key(6.4, head_y=-42, head_p=6)              # ...then sees Leo get up in the shelter
mx.key(7.4, head_y=-34, head_p=8)
mx.key(8.5, head_y=-14, head_p=14)
mx.key(8.9, lean=8, head_p=20)
mx.key(9.6, lean=6, head_p=10, head_y=-12)
hand_pose(mx, 10.25, "rest")
mx.key(10.1, lean=4)
# goes to Kai on the stoop
y_walk = math.degrees(math.atan2(1.12 - M[1], 7.78 - M[0]))
turn_in_place(mx, 10.1, 10.85, y_walk)
mx.walk(10.9, 12.15, [tuple(M), (7.78, 1.12), tuple(Q)], first="L", lift=0.10, arm_swing=16.0)
turn_in_place(mx, 12.2, 12.75, YAW_QK)
mx.key(12.75, lean=10, head_p=10, head_y=0)
mx.key(13.4, lean=10, head_p=6)
mx.key(13.9, lean=4, head_p=4)
# alone: Kai walks off behind him; Max turns to the empty street and his light flickers
y_alone = -42.0
hand_pose(mx, 14.12, "rest")
turn_in_place(mx, 14.1, 15.0, y_alone)
mx.key(14.55, head_y=20, head_p=2)
mx.key(15.0, lean=4, head_y=0, head_p=4)
mx.key(15.55, lean=7, head_p=26)               # looks down at his own chest
mx.key(16.5, lean=8, head_p=28)
hand_pose(mx, 16.4, "rest")
# goes to the stoop, turns around, sits down
SIT_TURN = (9.16, 1.24)
turn_in_place(mx, 16.42, 16.75, math.degrees(math.atan2(SIT_TURN[1] - Q[1], SIT_TURN[0] - Q[0])))
mx.walk(16.75, 17.80, [tuple(Q), SIT_TURN], first="L", lift=0.08, arm_swing=8.0, step=0.62)
mx.key(17.6, lean=6, head_y=0, head_p=22)
turn_in_place(mx, 17.85, 18.38, -90.0, to=(MAX_SEAT_X, ST_FEET_Y + 0.02))
hand_pose(mx, 18.38, "rest")
sit_down(mx, 18.4, MAX_SEAT_X, ST_PEL_Y, ST_FEET_Y, ST_PEL_H, lean=14)
mx.key(19.4, head_p=26, head_y=0)
hand_pose(mx, 19.8, "knees")
mx.key(20.5, lean=20, head_p=34)
hand_pose(mx, 21.2, "dangle")
mx.key(22.5, lean=23, head_p=40)
mx.key(24.6, lean=24, head_p=42)
A.add_shiver(mx, 21.0, 26.3, amp=0.6, seed=51)
# comforted: he straightens, lifts his head, turns to her
mx.key(26.1, lean=23, head_p=40, head_y=0)
mx.key(26.9, lean=12, head_p=6, head_y=-30)
mx.key(27.6, lean=9, head_p=2, head_y=-44)
hand_pose(mx, 26.3, "dangle")
hand_pose(mx, 27.3, "knees")
mx.key(29.0, head_y=-42, head_p=4)
mx.key(DUR, head_y=-40, head_p=4)

# ---------------- AVA comes back (hidden while off screen), sits beside him
ava.key(18.7, head_y=0, head_p=0)
ava.walk(18.9, 23.75, RETURN, first="R", lift=0.10)
ava.key(22.6, head_y=0, head_p=4)
ava.key(23.5, head_y=30, head_p=16)            # sees him
hand_pose(ava, 23.8, "rest")
turn_in_place(ava, 23.8, 24.5, -90.0, to=(AVA_SEAT_X, ST_FEET_Y + 0.02))
ava.key(24.5, head_y=35, head_p=14)
hand_pose(ava, 24.53, "rest")
sit_down(ava, 24.55, AVA_SEAT_X, ST_PEL_Y, ST_FEET_Y, ST_PEL_H, lean=10)
ava.key(25.4, side=7, head_y=45, head_p=12)
ava.key(26.2, side=9)
ava.key(27.4, side=6, head_y=40, head_p=8)
ava.key(DUR, side=6, head_y=38, head_p=8)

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
# Max's left hand on Ava's right shoulder (facing each other, street side)
key_world_hand(mx, "L", ts, 2.35, 2.9, 4.15, 4.7, lambda i: sho_top(rA, "R", i, -0.01),
               lambda i: sho_hover(rA, "R", rM, i))
mx.key(2.45, elbowL=[-0.2, 0.7, -0.5])
mx.key(4.65, elbowL=[-0.35, 0.6, -0.7])


# Max and Leo hold hands (two pairs) between them at waist height
def hold_pt(i, side):
    a, b = rM["S"][i], rL["S"][i]
    mid = (a + b) / 2 + np.array([0, 0, -0.42])
    axis = b - a; axis[2] = 0; axis /= np.linalg.norm(axis)
    lat = np.cross([0, 0, 1.0], axis)              # Max's left
    s = 1.0 if side == "maxL" else -1.0
    return mid + lat * 0.14 * s, axis


for side_m, side_l, s in (("L", "R", "maxL"), ("R", "L", "maxR")):
    key_world_hand(mx, side_m, ts, 8.65, 9.1, 9.75, 10.25, lambda i, s=s: hold_pt(i, s)[0] - hold_pt(i, s)[1] * 0.045)
    key_world_hand(leo, side_l, ts, 8.7, 9.1, 9.75, 10.25, lambda i, s=s: hold_pt(i, s)[0] + hold_pt(i, s)[1] * 0.045)
# Max's hands on Kai's shoulders
key_world_hand(mx, "L", ts, 12.45, 12.95, 13.6, 14.1, lambda i: sho_top(rK, "R", i, -0.01),
               lambda i: sho_hover(rK, "R", rM, i))
key_world_hand(mx, "R", ts, 12.45, 12.95, 13.6, 14.1, lambda i: sho_top(rK, "L", i, -0.01),
               lambda i: sho_hover(rK, "L", rM, i))
mx.key(12.7, elbowL=[-0.3, 0.8, -0.4], elbowR=[-0.3, -0.8, -0.4])
mx.key(13.95, elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
# Ava's left hand on Max's right shoulder (twist)
key_world_hand(ava, "L", ts, 25.15, 25.85, DUR + 1, DUR + 2, lambda i: sho_top(rM, "R", i, 0.0),
               lambda i: sho_hover(rM, "R", rA, i, up=0.05, back=0.05))
ava.key(25.2, elbowL=[-0.2, 0.75, -0.55])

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
contact(rM, "handL", rA, "shoR", A.R_UA + A.R_HAND, 3.15, 3.92, "max hand on ava shoulder")
contact(rM, "handL", rK, "shoR", A.R_UA + A.R_HAND, 13.19, 13.36, "max L hand on kai")
contact(rM, "handR", rK, "shoL", A.R_UA + A.R_HAND, 13.19, 13.36, "max R hand on kai")
contact(rA, "handL", rM, "shoR", A.R_UA + A.R_HAND, 26.1, DUR - 0.05, "ava hand on max")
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

def sc_lights():
    """point lights of the street lamps"""
    return [o for o in bpy.data.objects if o.type == 'LIGHT' and o.name.startswith("L")
            and abs(o.location.y - 0.65) < 1e-3 and o.location.z > 4.0]


# ------------------------------------------------------------------ build scene
reset()
sb, objs = S.build_street(bus_stop_x=BUS_X, x_offset=4.0)
LAMP_DX = 3.6
objs["lamp"].location.x += LAMP_DX
for o in sc_lights():
    o.location.x += LAMP_DX
bpy.context.view_layer.update()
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


# Hide the ones who walked off screen (and slivers behind the set); every change
# sits exactly on a cut.  Done with scale ~0 at Max's position (no hide_render keys:
# the render passes toggle hide_render themselves, and the render border stays tight).
HIDE = {"ava": [(bt(14), bt(49))], "leo": [(bt(5), bt(10)), (bt(26), DUR + 1)],
        "kai": [(bt(5), bt(22)), (bt(35), DUR + 1)]}
SHOWN = {nm: np.ones(NF, bool) for nm in bodies}
for nm, wins in HIDE.items():
    for t0, t1 in wins:
        SHOWN[nm][F(t0) - 1:min(F(t1) - 1, NF)] = False


def all_fcurves(ad):
    return [fc for layer in ad.action.layers for strip in layer.strips for cb in strip.channelbags for fc in cb.fcurves]


for nm in HIDE:
    vis = SHOWN[nm]
    flips = [0] + [i for i in range(1, NF) if vis[i] != vis[i - 1]]
    for o in bodies[nm].objs.values():
        for fc in all_fcurves(o.animation_data):
            if fc.data_path == "location":
                co = np.empty(2 * NF, np.float32)
                fc.keyframe_points.foreach_get("co", co)
                co[1::2][~vis] = res["max"]["P"][~vis, fc.array_index]
                fc.keyframe_points.foreach_set("co", co)
                fc.update()
        s0 = Vector(o.scale)
        for i in flips:
            o.scale = s0 if vis[i] else s0 * 1e-4
            o.keyframe_insert("scale", frame=i + 1)
        for fc in all_fcurves(o.animation_data):
            if fc.data_path == "scale":
                for k in fc.keyframe_points:
                    k.interpolation = 'CONSTANT'

# ------------------------------------------------------------------ life: materials + glow lights over time
# (t, alive, glow, heart)
LIFE = {
    "max": [(0, 1.0, 0.55, 28), (T_IGN["ava"] + 1.0, 1.0, 0.50, 26), (T_IGN["leo"] + 1.0, 1.0, 0.44, 23),
            (T_IGN["kai"] + 1.0, 1.0, 0.40, 20), (bt(31), 1.0, 0.38, 19),
            # flicker in the 2nd kick hole (beats 31-32)
            (bt(31) + 0.10, 0.97, 0.10, 5), (bt(31) + 0.22, 1.0, 0.36, 18), (bt(31) + 0.40, 0.96, 0.07, 4),
            (bt(31) + 0.55, 1.0, 0.33, 17), (bt(33), 1.0, 0.30, 16),
            (19.0, 0.97, 0.24, 14), (21.0, 0.92, 0.17, 11), (bt(47), 0.88, 0.14, 9),
            # dies in the 3rd hole (beats 47-48): stays warm until the end, then goes cold at once
            (bt(47) + 0.10, 0.80, 0.03, 2), (bt(47) + 0.22, 0.86, 0.13, 10), (T_DARK - 0.10, 0.75, 0.03, 3),
            (T_DARK, 0.45, 0.0, 0.0), (T_DARK + 0.30, 0.04, 0.0, 0.0),
            (T_REIGN - 0.02, 0.04, 0.0, 0.0), (T_REIGN, 0.12, 0.06, 40), (T_REIGN + 0.20, 0.60, 0.30, 36),
            (T_REIGN + 0.47, 1.0, 0.52, 32), (T_REIGN + 1.0, 1.0, 0.55, 28)],
    "him": [],
}
for nm in ("ava", "leo", "kai"):
    ti = T_IGN[nm]
    LIFE[nm] = [(0, 0.04, 0.0, 0), (ti - 0.02, 0.04, 0.0, 0), (ti, 0.12, 0.06, 36), (ti + 0.20, 0.60, 0.28, 34),
                (ti + 0.45, 1.0, 0.50, 30), (ti + 1.0, 1.0, 0.50, 28)]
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
    K = np.array(keys, float)
    for dat, col, gain in ((ld, 2, 30.0 / 0.55), (hd, 3, 6.0 / 28.0)):       # dense: 0 while hidden
        e = np.interp((frames - 1) / FPS, K[:, 0], K[:, col]) * gain * SHOWN[nm]
        dat.energy = 0.0
        dat.keyframe_insert("energy", frame=1)
        fc = next(f for f in all_fcurves(dat.animation_data) if f.data_path == "energy")
        fc.keyframe_points.clear()
        fc.keyframe_points.add(NF)
        co = np.empty(2 * NF, np.float32); co[0::2] = frames; co[1::2] = e
        fc.keyframe_points.foreach_set("co", co)
        fc.keyframe_points.foreach_set("interpolation", np.full(NF, 1, np.int32))
        fc.update()
    glow_lights += [lo, ho]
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


def frame_cam(loc, subjects, t0, t1, top=0.2, side_m=1.6, bottom=0.15, lens_rng=(16, 100)):
    """Aim + lens so the tallest head tops out `top` (fraction) below the upper edge,
    every head keeps side_m head radii to the sides and the subjects' `low` points
    stay `bottom` (fraction of the frame height) above the bottom edge.  subjects: [(name, low, ta, tb)]"""
    L = np.asarray(loc, float)
    tops, lows, sides = [], [], []
    for nm, low, ta, tb in subjects:
        ta, tb = max(ta, t0), min(tb, t1)
        r = res[nm]
        idx = np.arange(int(ta * FPS), min(int(tb * FPS), NF - 1) + 1, 2)
        H = r["H"][idx]
        tops.append(H + np.array([0, 0, A.HEAD_R * 1.15]))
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
    k, kt = 1 - 2 * bottom, 1 - 2 * top
    lo_, hi_ = e_bot, e_top
    for _ in range(60):
        pmid = (lo_ + hi_) / 2
        f = math.tan(e_top - pmid) / kt + math.tan(e_bot - pmid) / k
        if f > 0:
            lo_ = pmid
        else:
            hi_ = pmid
    pitch = (lo_ + hi_) / 2
    tanV = math.tan(e_top - pitch) / kt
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
        pitch = e_top - math.atan(tanV * kt)
    lens = float(np.clip(18.0 / tanV, *lens_rng))
    tgt = L + np.array([math.cos(pitch) * fwd_h[0], math.cos(pitch) * fwd_h[1], math.sin(pitch)]) * 3.0
    return tuple(tgt), lens


def dolly(az, z, lens, subjects, t0, t1, **kw):
    """Camera on the ray `az` (deg) from the subjects' centre at height z, at the
    distance where the framing needs exactly `lens` mm (no wide-angle stretch)."""
    ctr = np.mean([res[nm]["H"][int(max(a, t0) * FPS):min(int(min(b, t1) * FPS), NF - 1) + 1].mean(0)
                   for nm, _, a, b in subjects], axis=0)
    d = np.array([math.cos(math.radians(az)), math.sin(math.radians(az))])
    lo, hi = 0.9, 9.0
    for _ in range(40):
        D = (lo + hi) / 2
        loc = (ctr[0] + d[0] * D, ctr[1] + d[1] * D, z)
        tgt, ln = frame_cam(loc, subjects, t0, t1, **kw)
        lo, hi = (D, hi) if ln < lens else (lo, D)
    return loc, tgt, ln


exec(open(os.path.join(HERE, "v2_cams.py")).read())      # SHOT_LIST (iterated with v2_frame.py)

# receivers: set pieces within reach of a visible character's light/shadow during the shot
from mathutils.bvhtree import BVHTree
dg = bpy.context.evaluated_depsgraph_get()
REC = ("set_bench", "set_shelter", "set_stoop", "set_iron", "set_advert")
SET_BVH = {}
for on in REC:
    o = sc.objects.get(on)
    if o:
        SET_BVH[on] = BVHTree.FromPolygons([o.matrix_world @ v.co for v in o.data.vertices], [tuple(p.vertices) for p in o.data.polygons])


def auto_receivers(t0, t1, reach=1.5):
    rec = ["set_ground"]
    i0, i1 = int(t0 * FPS), min(int(t1 * FPS), NF - 1)
    pts = [res[nm][k][i] for nm in bodies if SHOWN[nm][i0 + 1] for k in ("P", "H", "ankleL", "handL", "handR")
           for i in range(i0, i1 + 1, 6)]
    for on, tr in SET_BVH.items():
        if any(tr.find_nearest(Vector(p), reach)[0] is not None for p in pts):
            rec.append(on)
    return rec


SHOTS = []
_t0s = [on_beat(x[1]) for x in SHOT_LIST] + [DUR]
for k, (nm, t0, az, z, lens, subj, kw, fs, push) in enumerate(SHOT_LIST):
    ta, tb = _t0s[k], _t0s[k + 1]
    loc, tgt, ln = dolly(az, z, lens, subj, ta, tb, **kw)
    print(f"  {nm}: cam ({loc[0]:.2f},{loc[1]:.2f},{loc[2]:.2f}) {ln:.0f}mm")
    fnm = kw_focus.get(nm, subj[0][0])                    # focus on the main subject
    foc = float(np.linalg.norm(res[fnm]["C"][int((ta + tb) / 2 * FPS)] - np.array(loc)))
    SHOTS.append(dict(name=nm, t0=round(ta, 4), cam=cam(f"c{k + 1:02d}", loc, tgt, round(ln, 2), focus=foc, fstop=fs),
                      push=push, receivers=auto_receivers(ta, tb)))
for k in range(len(SHOTS)):
    SHOTS[k]["t1"] = SHOTS[k + 1]["t0"] if k + 1 < len(SHOTS) else DUR
print("cuts:", [(x["name"], round(x["t0"], 3)) for x in SHOTS])
for s in SHOTS:
    m = sc.timeline_markers.new(s["name"], frame=F(s["t0"]))
    m.camera = s["cam"]
sc.camera = SHOTS[0]["cam"]

# The stock renderer recognises characters by the prefixes he/she/him: save under those
# names (Kai = him_<part>.kai); the original name is kept in the "v2name" property.
CAST = {"max": "he", "ava": "she", "leo": "him", "kai": "him"}
for nm, b in bodies.items():
    for o in b.objs.values():
        o["v2name"] = o.name
        o.name = CAST[nm] + o.name[len(nm):] + (".kai" if nm == "kai" else "")

bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "v2.blend"))
meta = dict(fps=FPS, dur=DUR, nf=NF, sun=[DUR + 1, DUR + 2],
            shots=[{k: (v.name if k == "cam" else v) for k, v in s.items()} for s in SHOTS],
            chars=sorted(o.name for nm in bodies for o in bodies[nm].objs.values()),
            glow=[o.name for o in glow_lights], life=LIFE,
            events=[(c.name,) + e for c in CH for e in c.events],
            music=dict(offset=MUSIC_OFF, bpm=GRID["bpm"], phase=GRID["phase"], beat=BEAT,
                       ignitions=T_IGN, dark=T_DARK, reignite=T_REIGN, holes=HOLES, words=T_WORDS))
json.dump(meta, open(os.path.join(OUT, "shots.json"), "w"), indent=1)
shutil.copyfile(os.path.join(HERE, "episodes", "v2", "post.json"), os.path.join(OUT, "post.json"))
print("saved", NF, "frames", round(DUR, 3), "s")
