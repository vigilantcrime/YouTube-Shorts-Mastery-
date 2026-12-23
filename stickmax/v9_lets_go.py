"""Video 9 - WHO LETS GO FIRST?  One roof, two friends holding two friends.
REAL on the left, FAKE on the right.  FAKE takes the call, takes the cash and lets go with
plenty of strength left.  REAL is dragged over the edge and still holds on.  The one who
was dropped climbs back and catches REAL.
usage: python v9_lets_go.py [--sheet out.jpg t0 t1 step]   -> out/v9/"""
import sys
from trial import *

b = lambda k: k * BEAT
W = 0.90
Y0, EX = 0.35, 1.18                                       # depth of the action, roof edge
T_DROP, T_ARM, T_OVER, T_SLIP, T_SAVE, T_CUT = b(40), b(41.5), b(45), 24.0, b(52), 27.3
gust_ = lambda t0, a, d=0.9: a * np.exp(-np.maximum(ts - t0, 0) / d) * (ts >= t0) * np.sin((ts - t0) * 5.2)
storm = K((0, 1.0), (11.2, 1.0), (12.0, 2.6), (15, 2.4), (18.7, 2.2), (21, 1.4))
swayA = 7 * np.sin(2 * math.pi * 0.53 * ts) * storm + gust_(11.25, 14); swayB = 7 * np.sin(2 * math.pi * 0.53 * ts + 1.6) * storm + gust_(11.25, 12)

# ------------------------------------------------------------------ REAL (left, faces left)
shake = lambda a: a * (np.sin(ts * 38) * 0.6 + np.sin(ts * 53 + 1) * 0.4)
gx = -EX - 0.17 + K((0, 0.0), (7.5, 0.0), (7.8, -0.02), (15, -0.03), (15.4, -0.07), (T_OVER - 0.3, -0.09)) + swayA * 0.0022
gz = K((0, 0.03), (3.7, 0.03), (4.0, 0.0), (11.2, 0.0), (11.6, -0.05), (15.0, -0.05), (15.3, -0.13), (18.7, -0.13), (19.1, -0.19), (20.8, -0.19), (T_OVER, -0.34)) + shake(0.004)
grip = np.stack([gx, np.full(NF, Y0), gz], -1)
px = -K((0, 0.62), (3.75, 0.62), (4.0, 0.66), (11.2, 0.66), (11.6, 0.68), (15, 0.68), (15.35, 0.76), (18.8, 0.76), (19.2, 0.82), (20.6, 0.82), (T_OVER, 1.02))
hold_on = kneel(px, Y0 + 0.02, 0, 180, lean=[(0, 80), (11.2, 82), (11.7, 88), (15, 88), (15.4, 95), (19.2, 98), (T_OVER, 116)], h=[(0, 0.46), (15, 0.46), (15.4, 0.44), (20.6, 0.44), (T_OVER, 0.40)], back=0.58,
                handRw=grip, wR=1.0, handLw=(-EX + 0.03, Y0 - 0.24, 0.045), wL=1.0, elbowL=(0.2, 0.9, 0.4), elbowR=(0.3, -0.9, 0.2), head_p=[(0, 0), (4.4, 0), (7.6, -14), (8.6, -14), (9.2, 4), (18.9, 0), (19.4, -30), (20.2, -30), (20.8, 0)])
hold_on["P"][:, 0] += shake(0.003)
rim = np.array([-EX - 0.055, Y0 + 0.10, 0.03])
hz = K((T_OVER, 0.0), (23.0, 0.0), (23.15, -0.02), (T_SLIP, -0.02)) - 4.9 * np.clip(ts - T_SLIP, 0, T_SAVE - T_SLIP) ** 2 * 0.55
hold = rim + np.stack([K((T_SLIP, 0.0), (T_SAVE, -0.05), (25, -0.03), (27.0, 0.05)), np.zeros(NF), hz + K((T_SAVE, 0.0), (T_SAVE + 0.2, -0.10), (25.0, -0.06), (27.0, 0.62))], -1)
chain = hang(hold, 360, "L", sway=[(T_OVER, -20), (22.0, 16), (22.45, -11), (22.95, 8), (23.4, -5), (23.9, 3), (24.5, -7), (25, 4), (25.6, 0)], kick=0.10, rate=0.8, free=(0.02, -0.20, -0.53), head_p=-26.0, elbowR=(-0.5, -0.8, 0.0))
for k in ("P", "footL", "footR"):                         # his legs hang behind the friend he holds
    chain[k] = chain[k] + Y * 0.10
tumble = air(arc(T_OVER - 0.05, hold_on["P"], T_OVER + 0.42, chain["P"], 0.10), [(T_OVER - 0.05, 180), (T_OVER + 0.40, 360)], legs=([(21, (-0.45, -0.35)), (21.4, (-0.1, -0.7))], [(21, (-0.5, -0.30)), (21.4, (-0.3, -0.65))]), lean=[(20.98, 100), (21.13, 50), (21.35, 28), (21.55, -10)],
             handLw=rim, wL=1.0, handR=(0.10, -0.12, -0.55), handRw=grip + Z * K((T_OVER, 0.0), (T_OVER + 0.3, -0.5))[:, None], wR=[(T_OVER, 1.0), (T_OVER + 0.3, 0.0)])
for k in ("P", "footL", "footR"):                         # his head stays inside the picture as he goes over
    tumble[k] = tumble[k] + X * (0.0 * ramp(T_OVER - 0.12, 0.14) * (1 - ramp(T_OVER + 0.12, 0.25)))[:, None]
real = blend(hold_on, (T_OVER - 0.12, 0.16, tumble), (T_OVER + 0.26, 0.18, chain))
FRONT = -0.27
S = Scene("v9", [(0.0, Cam((0.0, -10.2, 1.55), (0.0, 0.0, -1.10), 47), 1.03), (T_CUT, Cam((0.0, -8.2, 1.30), (0.0, -0.2, 0.30), 56), 1.06)])

# ------------------------------------------------------------------ FAKE (right, faces right)
gB = np.stack([EX + 0.17 - swayB * 0.0022, np.full(NF, Y0), K((0, 0.03), (11.2, 0.02), (11.6, 0.0), (15, 0.0), (15.3, -0.03)) + shake(0.002)], -1)
ear, down = (0.13, -0.17, 0.30), (0.05, -0.30, -0.40)
fake = kneel(K((0, 0.60), (7.4, 0.60), (7.8, 0.66), (15.2, 0.66), (15.5, 0.68)), Y0 + 0.02, 0, 0, lean=[(0, 80), (4.0, 76), (7.5, 78), (7.8, 76), (9.6, 80), (11.5, 82), (17.6, 80), (18.2, 78)], handLw=gB, wL=[(T_DROP - 0.02, 1.0), (T_DROP + 0.05, 0.0)], elbowL=(0.3, 0.9, 0.2), elbowR=(-0.2, -0.9, -0.3),
             handR=[(0, down), (3.3, down), (3.9, (0.20, -0.22, -0.52)), (4.3, ear), (7.2, ear), (7.5, (0.3, -0.3, 0.2)), (7.9, (0.44, -0.30, 0.20)), (8.3, (0.30, -0.34, 0.30)), (8.7, (0.46, -0.28, 0.12)), (9.2, (0.16, -0.24, -0.12)), (11.2, (0.16, -0.24, -0.12)), (11.6, (0.10, -0.5, 0.1)), (12.2, (0.14, -0.24, -0.14)), (17.7, (0.14, -0.24, -0.14)), (18.2, (0.46, -0.28, 0.16)), (18.5, (0.30, -0.36, 0.30)), (18.75, (0.50, -0.2, 0.18)), (19.2, (0.24, -0.1, -0.2))],
             handL=[(18.75, (0.40, 0.16, -0.2)), (18.95, (0.48, 0.10, 0.18)), (19.3, (0.24, 0.10, -0.2))], head_p=[(0, 0), (4.0, 0), (4.4, -28), (7.2, -28), (7.8, -34), (9.4, -10), (10, 0), (12, 0), (17.5, 0), (18.0, -36), (19.4, -20)], head_y=[(4.0, 0), (4.5, -35), (7.3, -35), (7.8, 0), (9.4, 0), (15, 0), (15.6, -40), (17.2, -40), (17.8, 0)], head_r=[(4.1, 0), (4.5, 14), (7.2, 14), (7.7, 0)])
clutch = dict(handR=(0.27, 0.05, -0.22), handL=(0.25, -0.04, -0.28), elbowR=(-0.1, -0.9, -0.5), elbowL=(-0.1, 0.9, -0.5))
rise = stand(0.52, Y0 + 0.05, 0, [(19.6, 0), (20.4, 80)], lean=[(19.4, 50), (20.1, 8)], **clutch)
leave = gait([(20.1, "R", (0.52, Y0 + 0.05, 0)), (20.12, "L", (0.52, Y0 + 0.05, 0)), (20.62, "R", (0.56, 0.95, 0)), (21.09, "L", (0.60, 1.50, 0)), (21.56, "R", (0.62, 2.05, 0)), (22.03, "L", (0.62, 2.60, 0)), (22.5, "R", (0.62, 3.1, 0))], 88, run=0.0, lean=4, **clutch)
fake = blend(fake, (19.35, 0.55, rise), (20.25, 0.25, leave))
brace(real, -1, -W, T_OVER, T_CUT - 0.02)
real = S.add(Actor("lg_real", real, glow=0.95, light=36.0))
fake = S.add(Actor("lg_fake", fake, tint=(0.10, 0.80, 0.42), glow=0.70, light=20.0, vis=(0, 22.1)))

# ------------------------------------------------------------------ the two who hang
A_hold = real["handR"] - Z * 0.075
frA = hang(A_hold, 0, "R", sway=swayA * 0.7 + 6 + K((T_OVER - 0.1, 0.0), (T_OVER + 0.25, -2), (22.0, -15), (22.5, 12), (23, -8), (23.5, 4), (24.2, 0), (24.6, -9), (25.1, 6), (25.7, 0)), kick=K((0, 0.18), (3, 0.10), (11.2, 0.12), (11.6, 0.26), (14, 0.14), (T_OVER, 0.3), (24, 0.12)) * (1 - 0.6 * ramp(T_OVER - 0.4, 0.35) * (1 - ramp(22.4, 0.6))), rate=1.07, seed=0.6, reach=0.93, free=(0.18, -0.30, -0.36),
           handL=[(0, (0.30, 0.2, 0.36)), (1.4, (0.10, 0.3, -0.30)), (12, (0.10, 0.3, -0.3)), (12.6, (0.34, 0.12, 0.44)), (15, (0.3, 0.12, 0.4)), (16, (0.1, 0.3, -0.35))])
for k in ("P", "footL", "footR"):                         # in front of those legs, so his head stays whole
    frA[k] = frA[k] + (np.array([0, -0.30, 0.09]) if k == "P" else np.array([0, -0.30, 0.06])) * ramp(T_OVER - 0.45, 0.35)[:, None]
tuck = ramp(T_OVER - 0.45, 0.35)[:, None]
frA["handL"] = frA["handL"] * (1 - tuck) + np.array([0.24, 0.02, -0.30]) * tuck; frA["elbowL"] = frA["elbowL"] * (1 - tuck) + np.array([-0.3, -0.2, -0.8]) * tuck
brace(frA, -1, -W, 0, T_CUT - 0.02)
frA = S.add(Actor("lg_a", frA, tint=(0.10, 0.50, 1.0), glow=0.80, light=24.0))
B_hold = fake["handL"] - Z * 0.075
iD = int(T_DROP * FPS); arm = np.array([1.52, Y0, -2.40])
fall_u = np.clip((ts - T_DROP) / (T_ARM - T_DROP), 0, 1)
fall_p = B_hold[iD] * (1 - fall_u[:, None]) + arm * fall_u[:, None]; fall_p[:, 2] = B_hold[iD, 2] + (arm[2] - B_hold[iD, 2]) * fall_u ** 2
B_hold = np.where((ts < T_DROP)[:, None], B_hold, fall_p)
frB = hang(B_hold, 180, "L", sway=np.where(ts < T_DROP + 0.1, swayB * 0.7 + 6, swayB * 0.0 + 6) + K((T_DROP, 0.0), (T_DROP + 0.4, -22), (T_ARM + 0.1, 16), (19.9, -14), (20.35, 8), (20.7, 0)), kick=[(0, 0.18), (3, 0.10), (11.6, 0.24), (14, 0.12), (T_DROP, 0.16), (19.4, 0.3), (20.4, 0.06)], rate=1.07, seed=2.2, reach=0.94, free=(0.18, 0.30, -0.36),
           handR=[(0, (0.30, -0.2, 0.36)), (1.6, (0.10, -0.3, -0.30)), (4.4, (0.1, -0.3, -0.3)), (4.9, (0.36, -0.1, 0.42)), (5.3, (0.26, -0.28, 0.40)), (5.7, (0.36, -0.1, 0.42)), (6.5, (0.10, -0.3, -0.35)), (18.6, (0.1, -0.3, -0.35)), (18.95, (0.36, -0.2, 0.44)), (19.6, (0.34, -0.12, 0.46))])
FR = 0.29                                                 # he stays in front of the sign's bar until his shoes are on it
frB["P"], frB["footL"], frB["footR"] = (frB[k] - Y * ((FR + A.SHO_W) * ramp(T_DROP, 0.16))[:, None] for k in ("P", "footL", "footR"))
sB = K((T_ARM - 0.2, 0), (T_ARM + 0.14, 9), (T_ARM + 0.55, -11), (T_ARM + 0.95, 6), (20.5, 0)); th = np.radians(sB)
grab2 = hang(arm, 180, None, half=0.10, sway=sB, kick=[(T_ARM, 0.26), (20.3, 0.06)], rate=1.07)
d = arm + np.stack([0.25 * np.cos(th) + 0.38 * np.sin(th), np.full(NF, -FR), 0.25 * np.sin(th) - 0.38 * np.cos(th)], -1) + frame(180, sB)["sp"] * (0.06 - A.LS) - grab2["P"]
on_arm = mantle(arm, 180, 20.55, 1.0, lean=[(20.55, 0), (20.83, 14), (21.07, 44), (21.31, 40), (21.55, 6)])
ahead = K((20.55, 0.15), (20.85, 0.15), (21.07, 0.24), (21.31, 0.44), (21.55, 0.38))
for k, a, b_ in (("P", 21.04, 0.26), ("footL", 21.02, 0.14), ("footR", 21.20, 0.20)):
    grab2[k] = grab2[k] + d; on_arm[k] = on_arm[k] + X * ahead[:, None] - Y * (FR * (1 - ramp(a, b_)))[:, None]
for c in (grab2, on_arm):
    c["handLw"] = np.tile(arm + [-0.05, -0.02, 0.02], (NF, 1)); c["handRw"] = np.tile(arm + [0.09, 0.0, 0.02], (NF, 1))
rimB = np.array([EX + 0.055, Y0, 0.03])
ledge = hang(rimB, 180, None, half=0.15, sway=[(21.8, -14), (22.1, 9), (22.5, 0)], kick=0.12, rate=1.3)
hop = air(arc(21.62, on_arm["P"], 22.0, ledge["P"], 0.12), 180, handL=(0.12, 0.13, 0.56), handR=(0.12, -0.13, 0.56), lean=4, legs=((0.10, -0.80), (-0.14, -0.74)))
roof = mantle(rimB, 180, 22.18, 1.05, half=0.15)
R0 = EX + 0.055 - 0.42
dash = gait([(23.1, "L", (R0 + 0.16, Y0, 0)), (23.12, "R", (R0 - 0.08, Y0, 0)), (23.36, "L", (R0 - 0.50, Y0, 0)), (23.60, "R", (R0 - 0.98, Y0, 0)), (23.84, "L", (-0.42, Y0, 0)), (24.05, "R", (-0.60, Y0, 0))], 180, run=0.9, lean=22)
save = dive((-EX, Y0 + 0.04, 0), 180, T_SAVE - 0.05, hold, up=24.9, rise=2.0)
frB = blend(frB, (T_ARM - 0.06, 0.14, grab2), (20.55, 0.10, on_arm), (21.55, 0.12, hop), (21.92, 0.12, ledge), (22.18, 0.12, roof), (23.14, 0.16, dash), (T_SAVE - 0.42, 0.34, save))
brace(frB, 1, W, 0, 22.6)
frB = Actor("lg_b", frB, tint=(1.0, 0.42, 0.04), glow=0.80, light=24.0)
S.add(frB)
# the last picture, after the cut: three on the edge, arms over each other's shoulders
sits = [Actor(n, sit(x, FRONT + 0.14, 0, -90, side=[(27, 0), (28.6, 5 * sg)], head_r=[(27.4, 0), (28.6, 8 * sg)], head_p=[(27, 0), (28.6, 0 if sg else -8)])) for n, x, sg in (("sit_real", 0.0, 0), ("sit_a", -0.50, 1), ("sit_b", 0.50, -1))]
for j, sd, o, v in ((0, "L", 2, 0.10), (0, "R", 1, -0.10), (1, "L", 0, -0.10), (2, "R", 0, 0.10)):
    ac = sits[j]; ac.clip["hand" + sd + "w"] = sits[o]["C"] + [v, 0.10, 0.06]; ac.clip["w" + sd][:] = 1; ac.clip["elbow" + sd][:] = (-0.6, 0.6 if sd == "L" else -0.6, 0.3)
for ac in sits:
    ac.solve()
S.grip("lg_real", "R", grip, 0, T_OVER - 0.1, 0.02); S.grip("lg_real", "L", hold, T_OVER + 0.45, T_CUT - 0.1); S.grip("lg_fake", "L", gB, 0, T_DROP - 0.1)
S.grip("lg_a", "R", A_hold, 0, T_CUT - 0.1, 0.03); S.grip("lg_b", "L", B_hold, 0, T_DROP + 0.6, 0.03)

# ------------------------------------------------------------------ the roof
rng = np.random.default_rng(5); D0, D1 = -0.25, 3.3; ym, dy = (D0 + D1) / 2, D1 - D0
bx = [((0, ym, -36.1), (2 * W, dy, 72.0), "wall"), ((0, ym, -0.09), (2 * EX, dy + 0.16, 0.18), "trim"), ((0, ym, -0.24), (2 * EX - 0.08, dy + 0.08, 0.06), "trim")]
for r in range(5):
    z = -1.05 - 1.35 * r; bx.append(((0, ym, z - 0.62), (2 * W + 0.06, dy + 0.06, 0.05), "trim"))
    for q, x in enumerate((-0.56, 0.0, 0.56)):
        m = "win_d win_w win_w win_c win_d win_w win_p win_d win_w win_w win_d win_c win_d win_w win_p".split()[(r * 3 + q) % 15]
        bx += [((x, D0 - 0.004, z), (0.42, 0.03, 0.80), m), ((x, D0 - 0.022, z), (0.030, 0.03, 0.80), "trim"), ((x, D0 - 0.022, z + 0.08), (0.42, 0.03, 0.030), "trim"), ((x, D0 - 0.03, z - 0.43), (0.52, 0.07, 0.05), "trim"), ((x, D0 - 0.03, z + 0.42), (0.48, 0.05, 0.05), "trim")]
bx += [((0.62, 2.95, 1.10), (0.9, 0.7, 2.2), "wall"), ((0.62, 2.95, 2.23), (1.0, 0.8, 0.08), "trim"), ((0.62, 2.592, 0.92), (0.52, 0.02, 1.84), "win_w"), ((-0.62, 2.7, 1.6), (0.07, 0.07, 3.2), "pole"), ((-0.62, 2.7, 3.25), (0.16, 0.16, 0.16), "beacon"),
       ((1.46, Y0, -2.46), (1.14, 0.08, 0.08), "pole"), ((1.48, Y0 + 0.30, -3.02), (0.50, 0.07, 0.86), "win_p"), ((1.48, Y0 + 0.255, -3.02), (0.40, 0.02, 0.10), "nosing"), ((1.48, Y0 + 0.255, -2.80), (0.40, 0.02, 0.10), "nosing"), ((1.48, Y0 + 0.255, -3.24), (0.40, 0.02, 0.10), "nosing")]
S.add(Piece("roof", bx, (0, 0, 0), bevel=0.012))
for j in range(20):                                       # money in the wind, twice
    t0 = (7.35 if j < 9 else 17.65) + rng.uniform(0, 1.0); d = rng.uniform(1.5, 2.2); u = (ts - t0) / d; y, z0, a1 = rng.uniform(-0.3, 1.1), rng.uniform(0.9, 1.9), rng.uniform(0, 6)
    pth = np.stack([-2.6 + 5.4 * u, np.full(NF, y), z0 + 0.25 * np.sin(u * 7 + a1) - 0.5 * u], -1)
    S.add(Piece(f"bill{j}", [((0, 0, 0), (0.20, 0.09, 0.008), "cash")], None, path=pth, axis=rng.normal(0, 1, 3), rot0=a1 + ts * rng.uniform(3, 7), vis=(t0, t0 + d), bevel=0.0))
wad = fake["handR"] + [0.03, -0.05, 0.03]
S.add(Piece("wad", [((0, 0, 0), (0.22, 0.10, 0.07), "cash"), ((0, 0, 0), (0.05, 0.105, 0.075), "nosing")], None, path=wad, vis=(8.35, 22.1), bevel=0.008, rot0=0.5))
ph = np.where((ts < 3.92)[:, None], np.array([0.98, Y0 - 0.32, 0.03]) + np.stack([shake(0.006) * (ts > 2.6), 0 * ts, 0 * ts], -1), fake["handR"] + [0.0, -0.05, 0.02])
S.add(Piece("phone", [((0, 0, 0), (0.17, 0.09, 0.022), "screen")], None, 7.42, path=ph, v=(0.7, -0.4, 1.0), axis=(1, 0, 0.3), spin=9.0, vis=(0, 9.2), shake=0.0, bevel=0.006, rot0=ramp(3.9, 0.4) * 1.4))
S.events += [("ring", 2.6, 0.9), ("ring", 3.1, 0.9), ("ring", 3.6, 0.9), ("whoosh", 7.4, 0.8), ("thunder", 11.25, 1.0), ("slip", 15.05, 1.0), ("whoosh", 17.7, 0.7), ("snap", T_DROP, 1.0), ("grab", T_ARM, 1.0), ("whoosh", T_OVER, 1.0), ("grab", T_OVER + 0.35, 1.0), ("grab", 22.0, 0.5), ("slip", T_SLIP, 0.9), ("grab", T_SAVE, 1.0), ("ignite", T_SAVE, 1.0)] + [("step", t, 0.5) for t in (23.36, 23.6, 23.84)]
S.clear("lg_real", ["roof"], (-1, 0, 0), [(T_OVER + 0.12, T_CUT - 0.05, 1)], gap=0.075, only=3)
off = real["handR"] - Z * 0.075 - A_hold                   # the wall pushes him out: the friend goes with his hand
for k in ("P", "footL", "footR", "handRw"):
    frA.clip[k] = frA.clip[k] + off
A_hold += off; frA.solve()
S.clear("lg_a", ["roof"], (-1, 0, 0), [(T_OVER - 0.1, T_CUT - 0.05, 1)], gap=0.05, only=3)
S.clear("lg_b", ["roof"], (1, 0, 0), [(T_DROP + 0.05, 22.15, 1), (22.1, 22.7, 0)], gap=0.075, only=3)
import copy
CUT = int(round(T_CUT * FPS)); hang3 = [copy.copy(q) for q in (real, frA, frB)]
for ac, q in zip((real, frA, frB), sits):
    splice(ac, q, CUT)
S.check(inside=[(n, 0, DUR) for n in ("lg_real", "lg_a", "lg_b")] + [("lg_fake", 0, 22)])
if "--sheet" in sys.argv:
    k = sys.argv.index("--sheet"); S.sheet(sys.argv[k + 1], np.arange(*map(float, sys.argv[k + 2:k + 5]))); sys.exit()


def gust(t, n):
    k = np.arange(n); g = float(np.interp(t, [0, 11, 12, 20, 23, 26], [1, 1, 2.0, 1.8, 1.2, 0.8]))
    return np.array([1.9, 0.3, 0.4]) * g * (1 + 0.35 * math.sin(2.1 * t) + 0.2 * math.sin(5.3 * t + 1)) + 0.5 * np.stack([np.sin(t * 7 + 0.5 * k), np.cos(t * 5 + 0.4 * k), np.sin(t * 6 + 0.6 * k + 1)], -1)


if __name__ == "__main__" and "--qa" not in sys.argv:
    r0, r1 = scarf(hang3[0], gust, others=hang3[1:], side=1.0, tail=20), scarf(sits[0], gust, others=sits[1:], side=1.0, tail=20)
    S.ropes.append({k: (np.concatenate([v[:CUT], r1[k][CUT:]]) if isinstance(v, np.ndarray) else v) for k, v in r0.items()})
    import trial_build as TB
    story = dict(title="Who Lets Go First?", question="Who lets go first?", labels=[["lg_real", "REAL", 0, 20.9, ""], ["lg_fake", "FAKE", 0, 21.8, ""]],
                 meters=[["lg_real", [[0, 100], [3.75, 92], [7.5, 70], [11.25, 48], [15.0, 22], [18.75, 9], [T_OVER - 0.2, 2]], T_OVER - 0.1], ["lg_fake", [[0, 100], [3.75, 97], [7.5, 94], [11.25, 88], [15.0, 81], [T_DROP - 0.1, 80], [T_DROP + 0.05, 0]], 20.4]],
                 say=[["lg_a", "Let me go!", 1.2, 3.2], ["lg_fake", "Hold on\u2026 I\u2019ll take this.", 4.4, 7.0], ["lg_fake", "Ooh, money!", 8.0, 10.2], ["lg_a", "I\u2019m slipping!", 11.9, 13.4], ["lg_real", "Never.", 13.7, 15.0], ["lg_fake", "You\u2019re on your own.", 18.3, 20.2], ["lg_a", "LET GO!", 21.8, 22.9], ["lg_real", "NEVER.", 23.0, 24.0], ["lg_b", "My turn.", 24.6, 26.6]],
                 last=["Send this to the one", "who wouldn\u2019t let go."], last_t=27.35, name="Who Lets Go First?")
    TB.build(S, sun=(24.2, 27.3), alive={"lg_real": [(0, 1.0), (7.5, 0.9), (11.4, 0.62), (15.2, 0.45), (19.0, 0.32), (T_SLIP, 0.18), (T_SAVE, 0.15), (T_SAVE + 0.15, 0.6), (25.6, 1.0), (DUR, 1.0)], "lg_b": [(0, 1.0), (18.7, 1.0), (T_ARM, 0.25), (20.4, 0.35), (21.6, 1.0), (DUR, 1.0)]},
             story=story, music=dict(parts=[[0, 157.0]]), lightning=[11.25, 15.0], shake=[11.25, T_DROP, T_OVER + 0.35, T_SAVE], city_seed=12)
