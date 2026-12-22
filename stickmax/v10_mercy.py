"""Video 10 - THE BEST REVENGE IS MERCY.  Shoved off a bridge, he swings from plank to plank
while his rival kicks every one away.  He makes it.  Then the last plank breaks under the
rival, and the hand that has to hold him is the one he stamped on.
usage: python v10_mercy.py [--sheet out.jpg t0 t1 step]   -> out/v10/"""
import sys
from trial import *

b = lambda k: k * BEAT
PX = [-1.30, -0.80, -0.30, 0.20, 0.70]; EDGE = 1.10
KICK = [b(8), b(12), b(16), b(20)]
T_STAMP, T_CRACK, T_BREAK, T_SAVE, T_CHOICE = b(24), b(32), b(36), b(38), b(48)
YB, YH, YR = -0.47, -0.73, -0.20                       # his hands on the near edge of the planks, his body in front of them
hx = PX[:4]
# ------------------------------------------------------------------ hero: hand over hand
def path(t_a, t_b, arch):
    x = np.full(NF, hx[0]); z = np.zeros(NF)
    for i in range(3):
        t0, d = KICK[i] + t_a, t_b - t_a; x = x + (hx[i + 1] - hx[i]) * ramp(t0, d); u = np.clip((ts - t0) / d, 0, 1); z = z + arch * np.sin(np.pi * u)
    return np.stack([x, np.full(NF, YB), 0.025 + z], -1)
swing = sum((ts >= t) * -17 * np.exp(-np.maximum(ts - t - 0.1, 0) / 0.55) * np.sin(np.clip(ts - t, 0, 9) * 6.4) for t in [0.5] + KICK[:3])
thud = sum(np.exp(-np.maximum(ts - t, 0) / 0.12) * (ts >= t) for t in [k - 2 * BEAT for k in KICK] + [k - BEAT for k in KICK])
mid = path(-0.06, 0.30, -0.10) + Z * (-0.02 * thud)[:, None]
# side-on, his body in front of the planks, head well behind his arms: the whole head stays a clean circle
sw = swing + 4 * np.sin(2 * math.pi * 0.53 * ts)
bars = hang(mid, 16, None, half=0.10, sway=sw, kick=[(0, 0.2), (1.5, 0.08), (3.7, 0.08), (3.9, 0.26), (5, 0.08), (5.7, 0.26), (6.8, 0.08), (7.6, 0.26), (8.8, 0.10)], rate=1.07, head_p=[(0, -10), (1.0, -26), (3.6, -24), (4.2, -14), (5.0, -24), (9.3, -22)])
bars["handRw"] = path(-0.12, 0.22, 0.09) + X * 0.05 - Y * 0.06; bars["handLw"] = path(0.04, 0.36, 0.09) - X * 0.03 + Y * 0.05
th = np.radians(sw); off = np.stack([-0.25 * np.cos(th) - 0.40 * np.sin(th), np.full(NF, YH - YB), 0.25 * np.sin(th) - 0.40 * np.cos(th)], -1)
new = mid + off + frame(16, sw)["sp"] * (0.06 - A.LS); d = new - bars["P"]
for k in ("P", "footL", "footR"):
    bars[k] = bars[k] + d
rim = np.array([EDGE - 0.055, YH, 0.03])
ledge = hang(rim, 0, None, half=0.16, sway=[(9.9, 24), (10.35, -14), (10.8, 8), (11.2, 0), (12.3, 0), (12.7, -4)], kick=[(9.8, 0.3), (11, 0.08)], rate=1.07, head_p=-30.0)
one = hang(rim - Y * 0.16, 0, "R", sway=[(11.25, 0), (11.5, 18), (11.95, -13), (12.4, 7), (12.8, 0)], kick=[(11.2, 0.1), (11.5, 0.28), (12.5, 0.1)], rate=1.07, free=(0.0, 0.34, -0.30), head_p=-24.0)
T_F = KICK[3]
fly = air(arc(T_F - 0.02, bars["P"], T_F + 0.52, ledge["P"], 0.22), 0, legs=([(9.3, (0.1, -0.7)), (9.65, (0.42, -0.42)), (9.95, (0.2, -0.65))], [(9.3, (-0.1, -0.7)), (9.65, (-0.32, -0.55)), (9.95, (-0.1, -0.7))]), lean=14, handL=(0.40, 0.14, 0.40), handR=(0.40, -0.14, 0.40), head_p=-20.0)
P0 = np.array([-1.66, YH, 0.86])
thrown = air(arc(-0.12, P0, 0.52, bars["P"], 0.16), 0, legs=([(0, (0.46, -0.50)), (0.5, (0.2, -0.7))], [(0, (0.30, -0.64)), (0.5, (-0.05, -0.75))]), lean=[(0, -44), (0.5, 4)], handL=[(0, (0.50, 0.24, 0.10)), (0.45, (0.30, 0.16, 0.48))], handR=[(0, (0.46, -0.30, 0.22)), (0.45, (0.30, -0.16, 0.48))], head_p=10.0)
climb = mantle(rim, 0, 12.75, 1.35)
X1 = rim[0] + 0.42
stare = turns(X1 + K((14.9, 0.0), (15.3, 0.0)), YH, 0, [(0, 0), (14.15, 180)], lean=[(14.1, 6), (14.8, 14), (15.0, 14), (15.2, 2), (16.9, 4), (17.1, 16)], head_p=[(14.2, 10), (14.8, 0), (15.1, 18), (16.7, 14)],
              handR=[(14.2, (0.02, -0.18, -0.52)), (14.75, (-0.06, -0.26, 0.10)), (15.2, (-0.05, -0.28, 0.05)), (16.0, (0.06, -0.2, -0.45))], handL=[(14.2, (0.02, 0.18, -0.52)), (14.75, (0.34, 0.12, -0.10)), (15.2, (0.30, 0.14, -0.16)), (16.0, (0.04, 0.2, -0.50))], elbowR=(-0.9, -0.6, 0.1))
E2 = np.array([EDGE - 0.055, YR, 0.03])
slip = K((T_SAVE, 0.0), (T_SAVE + 0.22, -0.10), (20.55, -0.08), (20.75, -0.22), (T_CHOICE, -0.22), (T_CHOICE + 0.3, -0.14), (23.0, -0.14), (24.55, 0.27))
hz = -4.9 * 0.55 * np.clip(ts - 17.5, 0, T_SAVE - 17.5) ** 2
hold = E2 + np.stack([K((17.5, 0.0), (T_SAVE, -0.10), (22.9, -0.10), (24.55, 0.0)), np.zeros(NF), hz + slip], -1)
save = dive((EDGE, YR + 0.03, 0), 180, T_SAVE, hold, up=22.9, rise=1.6, spread=0.05, handL=[(T_SAVE, (0.02, 0.24, 0.10)), (20.4, (0.02, 0.24, 0.10)), (22.3, (0.10, 0.22, 0.20))], wL=[(T_SAVE + 0.1, 0.0), (T_CHOICE - 0.25, 0.0), (T_CHOICE, 1.0)], head_y=[(18.9, 0), (19.4, 24), (20.2, -24), (20.9, 0)])
over = stand(EDGE + K((24.4, 1.10), (25.2, 1.32)), YR + 0.03, 0, 180, lean=[(24.4, 40), (25.2, 6), (26.7, 6), (27.5, 24)], handR=[(24.8, (0.05, -0.18, -0.52)), (26.7, (0.05, -0.18, -0.52)), (27.4, (0.44, -0.10, -0.32))], handL=(0.03, 0.18, -0.54), head_p=[(25, 10), (27.5, 20)])
hero = blend(thrown, (0.36, 0.20, bars), (T_F - 0.04, 0.12, fly), (T_F + 0.42, 0.14, ledge), (T_STAMP - 0.02, 0.14, one), (12.35, 0.30, ledge), (12.75, 0.12, climb), (14.02, 0.22, stare), (T_SAVE - 0.55, 0.42, save), (24.5, 0.6, over))
S = Scene("v10", [(0.0, Cam((-0.20, -10.2, 1.75), (-0.20, 0.0, -0.22), 41.5), 1.0), (17.2, Cam((0.55, -9.6, 1.9), (1.26, 0.0, -0.14), 62), 1.03), (53 * BEAT, Cam((EDGE + 0.30, -9.6, 2.0), (EDGE + 0.72, 0.0, 0.66), 62), 1.05)])

# ------------------------------------------------------------------ rival: walks backwards, kicking every plank away
def feet(track, first):                                    # [(t, dur, (x, z), lift)]
    x, z = np.full(NF, first[0]), np.full(NF, first[1])
    for t, d, (nx, nz), lf in track:
        w = ramp(t, d); u = np.clip((ts - t) / d, 0, 1); x = x + (nx - x) * w; z = z + (nz - z) * w + lf * np.sin(np.pi * u) ** 1.2
    return np.stack([x, np.full(NF, YR), z + A.ANK], -1)
kick = lambda T, p: [(T - 2 * BEAT - 0.42, 0.24, (p + 0.12, 0.46), 0), (T - 2 * BEAT - 0.14, 0.14, (p, 0.0), 0), (T - BEAT - 0.30, 0.18, (p + 0.10, 0.36), 0), (T - BEAT - 0.10, 0.10, (p, 0.0), 0), (T - 0.34, 0.20, (p + 0.12, 0.56), 0), (T - 0.12, 0.12, (p, 0.0), 0), (T + 0.02, 0.10, (p + 0.05, -0.12), 0)]
R_ = feet(kick(KICK[0], PX[0]) + [(KICK[0] + 0.2, 0.45, (PX[2] + 0.05, 0.0), 0.25)] + kick(KICK[2], PX[2]) + [(KICK[2] + 0.2, 0.45, (PX[4] + 0.02, 0.0), 0.25)], (PX[1] - 0.12, 0.0))
L_ = feet(kick(KICK[1], PX[1]) + [(KICK[1] + 0.2, 0.45, (PX[3] + 0.05, 0.0), 0.25)] + kick(KICK[3], PX[3]) + [(KICK[3] + 0.2, 0.45, (PX[4] - 0.10, 0.0), 0.25),
          (T_STAMP - 0.50, 0.28, (EDGE - 0.12, 0.52), 0), (T_STAMP - 0.14, 0.14, (EDGE + 0.02, 0.05), 0), (T_STAMP + 0.45, 0.35, (PX[4] - 0.10, 0.0), 0.12)], (PX[1] + 0.05, 0.0))
L_[:, 1] += K((T_STAMP - 0.50, 0.0), (T_STAMP - 0.16, YH + 0.14 - YR), (T_STAMP + 0.45, YH + 0.14 - YR), (T_STAMP + 0.80, 0.0))      # onto his fingers
sup = K((0, PX[1] - 0.02), (0.6, PX[1] + 0.06), (KICK[0] + 0.15, PX[1] + 0.08), (KICK[0] + 0.7, PX[2] + 0.08), (KICK[1] + 0.15, PX[2] + 0.08), (KICK[1] + 0.7, PX[3] + 0.08), (KICK[2] + 0.15, PX[3] + 0.08), (KICK[2] + 0.7, PX[4] + 0.04), (KICK[3] + 0.15, PX[4] + 0.04), (KICK[3] + 0.8, PX[4]), (T_STAMP - 0.4, PX[4] - 0.05), (T_STAMP + 0.8, PX[4] - 0.04))
yw = K((0, 180), (KICK[3] + 0.35, 180), (KICK[3] + 0.85, 0))
ha = 4 * np.sin(ts * 2 * math.pi * 2.13)                    # laughing
lau = K((0.7, 0.0), (1.0, 1.0), (2.4, 1.0), (2.7, 0.0), (4.4, 0.0), (4.55, 1), (4.7, 0), (12.0, 0), (12.1, 0))
riv = Clip(P=np.stack([sup, np.full(NF, YR), np.full(NF, A.STAND_H - 0.05)], -1), yaw=yw, fyawL=yw, fyawR=yw, gr=1.0, footL=L_, footR=R_,
           lean=K((0, 26), (0.5, 8), (0.9, -10), (2.4, -10), (2.8, 6), (KICK[0], 12), (4.4, 4), (KICK[1], 12), (6.2, 4), (KICK[2], 12), (8.1, 4), (KICK[3], 12), (10.1, 4), (10.7, 4), (T_STAMP, 14), (12.2, -8), (13.0, -6), (14.1, -6), (14.5, -14), (16.7, -12)) + ha * lau,
           head_p=K((0, 0), (0.9, -22), (2.4, -18), (3.0, 26), (9.4, 26), (10.2, 30), (12.2, 26), (13.8, -4), (15.05, 0), (15.3, 34), (16.6, 30)),
           handL=[(0, (0.54, 0.10, 0.02)), (0.35, (0.50, 0.12, 0.0)), (0.9, (0.18, -0.04, -0.34)), (2.4, (0.18, -0.04, -0.34)), (3.0, (0.06, 0.34, -0.36)), (9.6, (0.06, 0.40, -0.30)), (12.4, (0.05, 0.2, -0.48)), (13.6, (0.05, 0.2, -0.48)), (14.4, (0.40, 0.20, 0.12)), (15.0, (0.40, 0.20, 0.14)), (15.2, (0.08, 0.52, 0.06)), (16.8, (0.10, 0.52, 0.12))],
           handR=[(0, (0.54, -0.10, 0.02)), (0.35, (0.50, -0.12, 0.0)), (0.9, (0.40, -0.12, -0.24)), (2.4, (0.44, -0.10, -0.22)), (3.0, (0.06, -0.34, -0.36)), (9.6, (0.06, -0.40, -0.30)), (12.4, (0.05, -0.2, -0.48)), (13.6, (0.05, -0.2, -0.48)), (14.4, (0.42, -0.20, 0.10)), (15.0, (0.42, -0.20, 0.12)), (15.2, (0.08, -0.52, 0.10)), (16.8, (0.10, -0.52, 0.04))],
           side=K((15.0, 0), (15.2, 6), (15.7, -6), (16.2, 5), (16.7, -4), (17, 0)))
dn = -4.9 * np.clip(ts - T_BREAK, 0, 0.12) ** 2
clingR = hang(E2, 0, "R", sway=[(17, 26), (17.3, 10), (17.5, 0)], kick=0.25, rate=1.6, free=(0.30, 0.22, 0.34), head_p=-20.0)
hung = hang(hold, 0, "R", sway=[(17.5, 0), (T_SAVE + 0.15, -14), (18.4, 11), (18.9, -7), (19.4, 5), (20.6, 3), (20.95, -10), (21.5, 6), (22.2, -2), (22.7, -8), (23.3, 5), (24.4, 0)], kick=[(17, 0.25), (19, 0.12), (20.6, 0.10), (20.8, 0.28), (22, 0.12), (24, 0.06)], rate=1.07, head_p=-28.0,
             handL=[(17.4, (0.30, 0.22, 0.30)), (18.4, (0.10, 0.30, -0.36)), (20.6, (0.10, 0.30, -0.36)), (20.85, (0.34, 0.14, 0.42)), (22.0, (0.30, 0.16, 0.36))])
two = hang(E2, 0, None, half=0.16, kick=0.05); up2 = mantle(E2, 0, 24.75, 1.3)
sorry = kneel(E2[0] + 0.50, YR, 0, 0, lean=[(25.9, 40), (26.6, 24), (28.3, 12)], h=0.46, back=0.55, head_p=[(26, 30), (27.3, 34), (28.2, -8)], handL=(0.20, 0.10, -0.46), handR=(0.20, -0.10, -0.46))
drop_ = air(arc(T_BREAK - 0.02, riv["P"], 17.18, clingR["P"], 0.02), 0, legs=([(16.8, (0.1, -0.8)), (17.1, (0.3, -0.6))], [(16.8, (-0.1, -0.8)), (17.1, (-0.2, -0.7))]), lean=16, handL=(0.40, 0.2, 0.36), handR=(0.44, -0.12, 0.36))
riv = blend(riv, (T_BREAK - 0.03, 0.14, drop_), (17.02, 0.18, clingR), (17.40, 0.10, hung), (24.45, 0.28, two), (24.75, 0.10, up2), (25.95, 0.50, sorry))
riv["gr"][ts > T_BREAK - 0.04] = 0
brace(hero, -1, EDGE + 0.16, 9.8, 13.6); brace(riv, -1, EDGE + 0.16, T_BREAK, 25.6)
hero = S.add(Actor("mc_max", hero, glow=0.95, light=40.0))
riv = S.add(Actor("mc_riv", riv, tint=(0.62, 0.10, 1.0), glow=0.80, light=26.0))
late = ts > 26.5; hero.clip["handRw"][late] = (riv["C"] + [0.02, -0.07, 0.10])[late]; hero.clip["wR"][late] = ramp(27.0, 0.45)[late]; hero.solve()
S.grip("mc_max", "R", bars["handRw"], 0.62, T_F - 0.1, 0.03); S.grip("mc_max", "L", bars["handLw"], 0.62, T_F - 0.1, 0.03); S.grip("mc_riv", "R", hold, 17.55, 24.3, 0.03); S.grip("mc_max", "R", hold + [0, 0, 0.05], T_SAVE + 0.05, 24.3, 0.04)

# ------------------------------------------------------------------ the bridge and the roof
rng = np.random.default_rng(4)
def plank(i, x, rel, vis0=0):
    sh = sum(np.exp(-np.maximum(ts - t, 0) / 0.10) * (ts >= t) * np.sin((ts - t) * 60) for t in ([KICK[i] - 2 * BEAT, KICK[i] - BEAT] if i < 4 else [T_CRACK, T_CRACK + 2 * BEAT, T_CRACK + 3 * BEAT])) * 0.02
    S.add(Piece(f"plank{i}", [((0, 0, -0.037), (0.36, 1.02, 0.07), "wood"), ((0, -0.46, -0.080), (0.30, 0.05, 0.03), "pole"), ((0, 0.46, -0.080), (0.30, 0.05, 0.03), "pole")], None, rel, path=np.stack([np.full(NF, x), 0 * ts, sh], -1),
                v=(rng.uniform(-0.6, -0.1), rng.uniform(-0.3, 0.1), -1.2), axis=(0.3, -1, 0.1), spin=rng.uniform(3, 6), vis=(0, rel + 1.6), shake=0.0, bevel=0.012))
    for r_ in rocks(f"plank{i}", (x, 0, -0.03), rel, rng, 6, "wood", 0.2, (0.02, 0.06), 2.2):
        S.add(r_)
for i in range(4):
    plank(i, PX[i], KICK[i])
plank(4, PX[4], T_BREAK)
def cable(n, p, q, r=0.028, rel=None):
    p, q = np.array(p, float), np.array(q, float); d = q - p; L_ = np.linalg.norm(d); a_ = -math.atan2(d[2], d[0])
    S.add(Piece(n, [((0, 0, 0), (L_, r, r), "cable")], (p + q) / 2, rel, v=(-0.5, -0.4, 0.0), axis=(0, 1, 0), spin=-1.1 if rel else 0.0, vis=(0, DUR if rel is None else rel + 1.8), shake=0.0, rot0=a_, bevel=0.008))
for j, y in enumerate((-0.49, 0.49)):
    xs = [-4.6, -2.9, -1.55, -0.3, EDGE + 0.05]; zs = [1.62, 1.22, 1.03, 0.94, 1.05]
    if y > 0:                                            # the side towards the camera has lost its hand rope
        for k in range(4):
            cable(f"hand{j}{k}", (xs[k], y, zs[k]), (xs[k + 1], y, zs[k + 1]))
    cable(f"foot{j}", (-4.6, y, 0.34), (-1.55, y, -0.085), 0.034, T_BREAK + 0.04 if y < 0 else None); cable(f"foot{j}b", (-1.55, y, -0.085), (EDGE, y, -0.085), 0.034, T_BREAK if y < 0 else None)
    if y > 0:
        S.add(Piece(f"hang{j}", [((x, y, 0.46), (0.018, 0.018, 1.02), "cable") for x in (-1.55, -1.05, -0.55, -0.05, 0.45, 0.94)] + [((EDGE + 0.10, y * 1.12, 0.62), (0.13, 0.13, 1.30), "trim"), ((EDGE + 0.10, y * 1.12, 1.33), (0.17, 0.17, 0.17), "b_amber")], (0, 0, 0), bevel=0.0))
D0, D1 = -0.85, 3.0; ym, dy = (D0 + D1) / 2, D1 - D0; xm, w = EDGE + 0.16 + 1.9, 3.8
bx = [((xm, ym, -36.1), (w, dy, 72.0), "wall"), ((xm - 0.08, ym, -0.09), (w + 0.16, dy + 0.16, 0.18), "trim"), ((xm - 0.04, ym, -0.24), (w + 0.08, dy + 0.08, 0.06), "trim")]
for r in range(4):
    z = -1.05 - 1.35 * r; bx.append(((xm, ym, z - 0.62), (w + 0.06, dy + 0.06, 0.05), "trim"))
    for q, x in enumerate(np.arange(EDGE + 0.62, EDGE + 3.5, 0.72)):
        k_ = "win_w win_d win_c win_w win_p win_d win_w win_w win_c win_d win_w win_p win_w".split()[(r * 5 + q) % 13]
        bx += [((x, D0 - 0.004, z), (0.46, 0.03, 0.80), k_), ((x, D0 - 0.022, z), (0.030, 0.03, 0.80), "trim"), ((x, D0 - 0.022, z + 0.08), (0.46, 0.03, 0.030), "trim"), ((x, D0 - 0.03, z - 0.43), (0.56, 0.07, 0.05), "trim"), ((x, D0 - 0.03, z + 0.42), (0.52, 0.05, 0.05), "trim")]
bx += [((EDGE + 2.5, 2.3, 1.2), (1.5, 0.9, 2.4), "wall"), ((EDGE + 2.5, 2.3, 2.43), (1.6, 1.0, 0.08), "trim"), ((EDGE + 2.3, 1.842, 1.0), (0.62, 0.02, 1.9), "win_w"), ((EDGE + 1.1, 2.5, 1.7), (0.07, 0.07, 3.4), "pole"), ((EDGE + 1.1, 2.5, 3.45), (0.16, 0.16, 0.16), "beacon")]
S.add(Piece("roof", bx, (0, 0, 0), bevel=0.012))
S.events += [("whoosh", 0.05, 1.0), ("grab", 0.52, 1.0)] + [("thud", t - d * BEAT, 0.8) for t in KICK for d in (2, 1)] + [("snap", t, 1.0) for t in KICK] + [("whoosh", t + 0.05, 0.5) for t in KICK] + [("grab", T_F + 0.52, 1.0), ("thud", T_STAMP, 1.0), ("crack", T_CRACK, 1.0), ("crack", T_CRACK + 2 * BEAT, 0.8), ("snap", T_BREAK, 1.0), ("grab", 17.2, 0.8), ("slip", 17.5, 0.8), ("grab", T_SAVE, 1.0), ("slip", 20.6, 1.0), ("grab", T_CHOICE, 1.0), ("ignite", T_CHOICE, 1.0)]
S.clear("mc_max", ["roof"], (-1, 0, 0), [(T_F + 0.1, 12.85, 1), (12.8, 13.4, 0)]); S.clear("mc_riv", ["roof"], (-1, 0, 0), [(T_BREAK + 0.05, 24.8, 1), (24.7, 25.4, 0)])
S.check(inside=[("mc_max", 0.0, DUR), ("mc_riv", 0, DUR)])
if "--sheet" in sys.argv:
    k = sys.argv.index("--sheet"); S.sheet(sys.argv[k + 1], np.arange(*map(float, sys.argv[k + 2:k + 5]))); sys.exit()


def gust(t, n):
    k = np.arange(n)
    return np.array([-2.0 + 3.4 * float(np.clip((t - 23.9) / 1.2, 0, 1)), -0.7, 0.4]) * (1 + 0.35 * math.sin(2.1 * t) + 0.2 * math.sin(5.3 * t + 1)) + 0.5 * np.stack([np.sin(t * 7 + 0.5 * k), np.cos(t * 5 + 0.4 * k), np.sin(t * 6 + 0.6 * k + 1)], -1)


if __name__ == "__main__" and "--qa" not in sys.argv:
    S.ropes.append(scarf(hero, gust, others=[riv], side=-1.0, tail=22))
    import trial_build as TB
    story = dict(title="The Best Revenge Is Mercy", question="Revenge or mercy?", counter=dict(label="PLANKS LEFT", keys=[[0, "5"], [KICK[0], "4"], [KICK[1], "3"], [KICK[2], "2"], [KICK[3], "1"], [T_BREAK, "0"]], end=17.2),
                 choice=["PULL", "DROP", 18.4, T_CHOICE],
                 say=[["mc_riv", "HA HA HA!", 0.8, 2.6], ["mc_riv", "Too slow!", 6.1, 7.3], ["mc_riv", "Going down?", 10.2, 11.2], ["mc_riv", "W-wait\u2026", 14.4, 15.6], ["mc_riv", "HELP ME!", 17.0, 18.3], ["mc_riv", "Please\u2026", 20.9, 22.3], ["mc_riv", "\u2026Why?", 26.0, 27.2]],
                 last=["Be the one", "who pulls."], last_t=27.3, name="The Best Revenge Is Mercy")
    TB.build(S, sun=(22.6, 26.4), alive={"mc_max": [(0, 1.0), (3.7, 0.95), (7.5, 0.8), (11.2, 0.8), (11.4, 0.3), (12.5, 0.3), (14.0, 0.8), (T_SAVE, 0.8), (19.5, 0.35), (20.6, 0.10), (T_CHOICE - 0.05, 0.10), (T_CHOICE + 0.12, 0.8), (24.0, 1.0), (DUR, 1.0)], "mc_riv": [(0, 1.0), (T_BREAK, 1.0), (17.6, 0.35), (T_CHOICE, 0.2), (24.5, 0.6), (27.4, 0.6), (28.0, 1.0), (DUR, 1.0)]},
             story=story, music=dict(parts=[[0, 0.0]]), lightning=[T_STAMP, T_BREAK], shake=KICK + [T_STAMP, T_BREAK, T_SAVE], city_seed=21)
