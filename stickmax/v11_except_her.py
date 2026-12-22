"""Video 11 - EVERYONE RAN. EXCEPT HER.  The road is falling.  Everyone runs away from the
hole; she runs towards it, because a child is still back there.  She throws the child across
the last gap, and the ones who ran make a human chain to catch her.
usage: python v11_except_her.py [--sheet out.jpg t0 t1 step]   -> out/v11/"""
import sys
from trial import *

b = lambda k: k * BEAT
hb = lambda k: k * BEAT / 2
YS = -0.25; KS = 0.62
T_THROW, T_LAND, T_LEAP, T_GRAB, T_SLIP, T_SAVE, T_UP = b(44.6), b(46.6), b(47.6), b(49), 24.0, b(52), 25.5
EDGE = -11.0
def leaps(c, spans):
    for t0, t1, h in spans:
        z = h * np.sin(np.pi * np.clip((ts - t0) / (t1 - t0), 0, 1)) ** 1.7
        for k in ("P", "footL", "footR"):
            c[k][:, 2] += z
    return c
side_ = lambda k: "L" if k % 2 else "R"
def steps(seq, y):
    return [(hb(k), side_(n), (x, y, 0)) for n, (k, x) in enumerate(seq)]
out = [(k, -0.8 * k) for k in range(-3, 3)] + [(4 + k, -3.5 - 0.775 * k) for k in range(0, 13)] + [(18 + k, -14.9 - 0.8 * k) for k in range(0, 7)] + [(26 + k, -21.6 - 0.75 * k) for k in range(0, 7)] + [(34 + k, -28.6 - 0.72 * k) for k in range(0, 11)] + [(45.4, -36.30), (47, -36.45)]
go = leaps(gait(steps(out, YS), 180, run=[(0, 1.0), (10.2, 1.0), (10.9, 0.2)], lean=[(0, 16), (10.0, 15), (10.8, -8), (11.2, 4)], width=0.06), [(hb(2) + 0.03, hb(4), 0.34), (hb(24) + 0.03, hb(26), 0.34), (hb(16) + 0.03, hb(18), 0.34), (hb(32) + 0.03, hb(34), 0.42)])
ret = [(60.8, -36.45), (61, -36.40), (62, -35.9)] + [(63 + k, -35.1 - 0.0 + 0.744 * k) for k in range(0, 10)] + [(74 + k, -25.9 + 0.84 * k) for k in range(0, 6)] + [(81 + k, -19.75 + 0.714 * k) for k in range(0, 7)] + [(88, -14.75), (89.2, -14.42)]
back = leaps(gait(steps(ret, YS), 0, run=[(14, 0.6), (15, 1.0), (20.2, 1.0), (20.7, 0.2)], lean=[(14, 14), (15, 22), (20.2, 20), (20.6, -4), (20.8, 6)], width=0.07), [(hb(72) + 0.03, hb(74), 0.40), (hb(79) + 0.03, hb(81), 0.34)])
for c in (back,):                                              # hands behind her, holding the child's legs
    c.set(handL=(-0.10, 0.20, -0.42), handR=(-0.10, -0.20, -0.42), elbowL=(-1.0, 0.7, 0.0), elbowR=(-1.0, -0.7, 0.0))
XK = -37.12
hug = kneel(-36.50, YS, 0, 180, lean=[(11.2, 8), (11.7, 16), (12.9, 15), (13.2, 4)], h=0.46, back=0.55, head_p=[(11.3, 6), (11.9, 16)], head_r=[(11.6, 0), (12.0, 12), (12.8, 12), (13.1, 0)])
rise = turns(-36.45, YS, 0, [(0, 180), (13.05, 0)], lean=[(13.0, 14), (13.4, 40), (13.8, 34), (14.2, 14)], head_y=[(13.0, 0), (13.3, 40), (13.7, 0)], handL=(-0.10, 0.20, -0.42), handR=(-0.10, -0.20, -0.42), elbowL=(-1.0, 0.7, 0.0), elbowR=(-1.0, -0.7, 0.0))
rise["P"][:, 2] -= K((13.0, 0.10), (13.4, 0.26), (13.75, 0.26), (14.2, 0.05))
brink = stand(-14.36, YS, 0, 0, stride=0.22, lean=[(20.6, 10), (20.75, 34), (T_THROW + 0.12, 12), (21.4, 6), (21.7, -6), (22.0, 18), (T_LEAP, 34)], head_p=[(21.0, 0), (21.55, 28), (21.95, 20), (22.1, -8)], head_y=[(21.4, 0), (21.6, -50), (21.9, -20), (22.05, 0)],
              handL=[(20.6, (-0.1, 0.2, -0.40)), (20.75, (0.10, 0.24, -0.20)), (T_THROW + 0.10, (0.44, 0.14, 0.32)), (21.4, (0.40, 0.14, 0.10)), (21.65, (0.10, 0.50, 0.05)), (22.0, (-0.30, 0.24, -0.30)), (T_LEAP, (0.30, 0.16, 0.24))], handR=[(20.6, (-0.1, -0.2, -0.40)), (20.75, (0.10, -0.24, -0.20)), (T_THROW + 0.10, (0.44, -0.14, 0.32)), (21.4, (0.40, -0.14, 0.10)), (21.65, (0.10, -0.50, 0.08)), (22.0, (-0.30, -0.24, -0.30)), (T_LEAP, (0.34, -0.16, 0.24))])
brink["P"][:, 2] -= K((20.6, 0.05), (20.75, 0.18), (T_THROW + 0.12, 0.0), (21.8, 0.02), (22.12, 0.22), (T_LEAP, 0.02))
grip0 = np.array([EDGE - 0.055, YS, 0.03])
sl = 4.9 * 0.55 * np.clip(ts - T_SLIP, 0, T_SAVE - T_SLIP) ** 2
hold = grip0 + np.stack([K((T_SLIP, 0.0), (T_SAVE, -0.10), (25.0, -0.10), (T_UP, 0.0)), np.zeros(NF), -sl + K((T_SAVE, 0.0), (T_SAVE + 0.2, -0.03), (24.9, 0.0), (T_UP, 0.21))], -1)
one = hang(hold, 0, "R", sway=[(T_GRAB, 26), (T_GRAB + 0.35, -16), (23.75, 9), (24.1, -5), (24.6, -12), (25.05, 8), (25.5, 0)], kick=[(22.9, 0.3), (23.6, 0.14), (24.6, 0.16), (25.4, 0.05)], rate=1.07, handL=[(23.0, (0.32, 0.2, 0.36)), (23.6, (0.1, 0.3, -0.3)), (T_SAVE + 0.1, (0.1, 0.3, -0.3)), (24.8, (0.05, 0.26, 0.50))])
two = hang(grip0, 0, None, half=0.16, kick=0.05); up = mantle(grip0, 0, T_UP + 0.05, 1.3)
jump = air(arc(T_LEAP, brink["P"][int(T_LEAP * FPS)], T_GRAB, one["P"], 0.62), 0, legs=([(22.3, (0.1, -0.8)), (22.6, (0.48, -0.42)), (22.95, (0.25, -0.62))], [(22.3, (-0.1, -0.8)), (22.6, (-0.44, -0.55)), (22.95, (-0.1, -0.7))]), lean=[(22.3, 34), (22.9, 20)], handL=(0.42, 0.14, 0.34), handR=[(22.3, (0.34, -0.16, 0.24)), (22.6, (0.44, -0.08, 0.34))])
XE = grip0[0] + 0.42
final = stand(XE, YS, 0, 0, lean=[(26.8, 6), (27.7, 24)], head_p=[(26.8, 0), (27.7, 24)], handL=[(27, (0.05, 0.18, -0.52)), (27.7, (0.38, 0.06, -0.34))], handR=[(27, (0.05, -0.18, -0.52)), (27.7, (0.36, -0.10, -0.32))])
final["P"][:, 2] -= K((26.8, 0.0), (27.7, 0.22))
her = blend(go, (11.15, 0.35, hug), (12.98, 0.35, rise), (14.18, 0.16, back), (20.66, 0.14, brink), (T_LEAP - 0.02, 0.14, jump), (T_GRAB - 0.16, 0.18, one), (T_UP - 0.32, 0.32, two), (T_UP + 0.05, 0.12, up), (26.75, 0.35, final))
her["gr"][(ts > T_LEAP - 0.04) & (ts < 26.7)] = 0
for t0, t1 in ((hb(k) - 0.01, hb(k + 2) + 0.04) for k in (2, 16, 24, 32, 72, 79)):
    her["gr"][(ts > t0) & (ts < t1)] = 0
cx = K((0, -0.35), (0.6, -2.4), (3.0, -10.6), (3.75, -13.2), (5.0, -17.4), (7.5, -26.6), (9.2, -32.6), (10.6, -36.2), (11.6, -36.75), (14.0, -36.4), (14.9, -34.4), (16.9, -27.4), (18.5, -21.3), (20.1, -15.3), (20.9, -12.55), (22.2, -12.35), (23.2, -11.2), (25.4, -10.6), (27.5, -10.05))
S = Scene("v11", [(0.0, Cam((-0.5, -10.2, 2.35), (0.0, 0.0, 0.30), 42.5), 1.0)], off=np.stack([gaussian_filter1d(cx, 6), 0 * cx, K((0, 0.0), (22.2, 0.0), (23.3, -0.55), (25.2, -0.45), (27.2, 0.0))], -1))
her = S.add(Actor("ex_her", her, bun=True, glow=0.95, light=40.0))

# ------------------------------------------------------------------ the child
sob = 3 * np.sin(ts * 2 * math.pi * 1.6)
face = dict(handL=(0.20, 0.06, 0.16), handR=(0.20, -0.06, 0.16), elbowL=(-0.2, 0.8, -0.6), elbowR=(-0.2, -0.8, -0.6))
cry = stand(XK, YS, 0, 0, KS, head_p=[(0, 26), (10.2, 26), (10.7, -16)], handL=[(0, face["handL"]), (10.3, face["handL"]), (10.8, (0.42, 0.16, 0.24)), (11.7, (0.42, 0.14, 0.20))], handR=[(0, face["handR"]), (10.3, face["handR"]), (10.8, (0.42, -0.16, 0.24)), (11.7, (0.42, -0.14, 0.20))])
cry["lean"] += sob * K((0, 1.0), (10.4, 1.0), (10.8, 0.0)) + 4
r = ride(her.res, KS, 1.0, up=0.44, back=0.30, lean=0.6, wob=K((13.5, 0.3), (20, 0.8)))
climb = air(arc(13.42, cry["P"], 13.95, r["P"], 0.10), 0, KS, legs=((0.25, -0.40), (0.10, -0.55)), handL=(0.42, 0.14, 0.20), handR=(0.42, -0.14, 0.20))
XL = -10.62
kid_l = stand(XL, YS + 0.10, 0, 0, KS, lean=[(T_LAND - 0.1, 10), (T_LAND + 0.1, 30), (T_LAND + 0.4, 12)])
kid_l["P"][:, 2] -= KS * K((T_LAND - 0.05, 0.05), (T_LAND + 0.08, 0.30), (T_LAND + 0.45, 0.02))
fly = air(arc(T_THROW, r["P"], T_LAND, kid_l["P"], 0.85), 0, KS, legs=([(20.9, (0.2, -0.45)), (21.3, (0.35, -0.45)), (21.8, (0.10, -0.78))], [(20.9, (0.1, -0.5)), (21.3, (0.0, -0.62)), (21.8, (-0.10, -0.78))]), lean=[(20.9, 20), (21.4, 6), (21.8, 12)], handL=[(20.9, (0.4, 0.2, 0.2)), (21.3, (0.15, 0.50, 0.25)), (21.8, (0.40, 0.24, 0.10))], handR=[(20.9, (0.4, -0.2, 0.2)), (21.3, (0.15, -0.50, 0.25)), (21.8, (0.40, -0.24, 0.10))])
XB, YB = -9.86, 0.62
walk = gait([(22.2, "L", (XL, YS + 0.10, 0)), (22.22, "R", (XL, YS + 0.10, 0)), (22.5, "L", (XL + 0.30, 0.12, 0)), (22.75, "R", (XB - 0.15, 0.45, 0)), (23.0, "L", (XB, YB, 0)), (23.2, "R", (XB, YB, 0))], [(22.2, 20), (22.5, 45)], KS, run=0.3)
worry = turns(XB, YB, 0, [(0, 45), (23.2, 190)], KS, lean=[(23, 4), (24, 12)], **face)
XF = XE + 0.60
to_her = gait([(26.7, "L", (XB, YB, 0)), (26.72, "R", (XB, YB, 0)), (27.0, "L", (XB - 0.02, 0.30, 0)), (27.25, "R", (XF + 0.06, 0.0, 0)), (27.5, "L", (XF, YS, 0)), (27.7, "R", (XF, YS, 0))], [(26.6, 250), (27.2, 230), (27.6, 180)], KS, run=0.2)
thanks = stand(XF, YS, 0, 180, KS, head_p=-22.0, handL=[(27.6, (0.05, 0.2, -0.5)), (28.2, (0.40, 0.14, 0.20))], handR=[(27.6, (0.05, -0.2, -0.5)), (28.2, (0.40, -0.14, 0.20))])
kid = blend(cry, (13.40, 0.12, climb), (13.83, 0.16, r), (T_THROW - 0.02, 0.14, fly), (T_LAND - 0.10, 0.14, kid_l), (22.2, 0.15, walk), (23.15, 0.2, worry), (26.65, 0.2, to_her), (27.65, 0.3, thanks))
kid = Actor("ex_kid", kid, KS, tint=(1.0, 0.66, 0.06), glow=0.80, light=18.0)
her.clip["handLw"] = kid["C"] + [-0.06, -0.08, 0.02]; her.clip["handRw"] = np.where((ts < 20)[:, None], kid["C"] + [-0.06, 0.08, -0.10], her.clip["handRw"])
h_ = ramp(11.55, 0.35) * (1 - ramp(12.85, 0.25)); q = ts < 14; her.clip["wL"][q] = h_[q]; her.clip["wR"][q] = h_[q]
her.solve(); S.add(kid)

# ------------------------------------------------------------------ the crowd
TINT = [(0.10, 0.50, 1.0), (1.0, 0.36, 0.05), (0.05, 0.60, 0.62), (0.80, 0.12, 0.62), (0.40, 0.75, 0.10), (0.55, 0.16, 1.0)]
ROLE = [(-10.30, 0.05), (-9.70, 0.55), (-9.35, -0.05), (-9.35, 0.95), None, None]
crowd = []
for j, (x0, y) in enumerate([(-1.7, 0.55), (0.75, 0.85), (-3.6, 1.05), (-5.4, 0.60), (-7.4, 1.00), (-9.8, 0.62)]):
    v = 3.3 + 0.12 * (j % 3); st = v * hb(1); ph = 0.37 * j % 1.0
    pl = [(hb(k + ph), side_(k + j), (x0 + st * (k + ph), y, 0)) for k in range(-3, 26)]
    c = gait(pl, 0, run=1.0, lean=16 + 2 * (j % 3), width=0.06, head_y=[(0.4, 0), (0.8, -30 if j % 2 else 0), (1.4, 0)], arms=1.1)
    vis = (0, hb(24 + ph) - 0.1)
    if ROLE[j]:
        X, Y_ = ROLE[j]; vis = (0, DUR)
        w = stand(X, Y_, 0, 180, stride=0.12, lean=[(19, 4), (20.5, 12), (21.8, 4), (22.3, 14)], handL=[(19, (0.1, 0.24, -0.45)), (20.4, (0.1, 0.24, -0.45)), (20.9, (0.42, 0.16, 0.10)), (21.7, (0.40, 0.14, -0.05)), (22.3, (0.24, 0.2, 0.2))], handR=[(19, (0.1, -0.24, -0.45)), (20.4, (0.1, -0.24, -0.45)), (20.9, (0.42, -0.16, 0.10)), (21.7, (0.40, -0.14, -0.05)), (22.3, (0.24, -0.2, 0.2))])
        JX, JY = [(-10.30, 0.92), (-9.55, 0.62), (-8.62, 0.0), (-9.05, 1.05)][j]
        joy = stand(JX, JY, 0, 180, lean=3, handL=[(26.9, (0.1, 0.24, -0.45)), (27.5 + 0.1 * j, (0.12, 0.26, 0.48))], handR=[(26.9, (0.1, -0.24, -0.45)), (27.5 + 0.1 * j, (0.12, -0.26, 0.48))], head_p=-6.0)
        joy["P"][:, 2] += 0.03 * np.sin(ts * 2 * math.pi * 2.13 + j) * ramp(27.5, 0.4) - 0.03
        seq = [(5.0, 1 / FPS, w)]
        if j == 0:                                             # catches her hand
            D = dive((EDGE, YS + 0.24, 0), 180, T_SAVE - 0.05, hold, up=24.8, rise=0.9, spread=0.05); seq += [(T_SAVE - 0.50, 0.42, D), (26.0, 0.6, joy)]
        if j == 1:                                             # holds the first one's ankles
            f_ = crowd[0]; kn = kneel(-9.12, 0.02, 0, 180, lean=[(24.0, 60), (24.4, 66), (25.2, 40)], h=0.42, handLw=f_["ankleL"] + [0.05, 0, 0.05], handRw=f_["ankleR"] + [0.05, 0, 0.05], wL=[(24.1, 0), (24.4, 1), (25.3, 1), (25.6, 0)], wR=[(24.1, 0), (24.4, 1), (25.3, 1), (25.6, 0)]); seq += [(23.75, 0.45, kn), (26.0, 0.6, joy)]
        if j == 2:                                             # and the third pulls the second
            f_ = crowd[1]; pu = stand(-8.62, 0.0, 0, 180, stride=0.45, lean=[(24, 0), (24.5, -14), (25.2, -20)], handLw=f_["C"] + [0.10, -0.10, -0.06], handRw=f_["C"] + [0.10, 0.10, -0.06], wL=[(24.2, 0), (24.5, 1), (25.4, 1), (25.7, 0)], wR=[(24.2, 0), (24.5, 1), (25.4, 1), (25.7, 0)]); seq += [(23.85, 0.45, pu), (26.0, 0.6, joy)]
        if j == 3:
            seq += [(26.4, 0.5, joy)]
        c = blend(c, *seq)
    crowd.append(S.add(Actor(f"ex_c{j}", c, tint=TINT[j], vis=vis, glow=0.70, light=14.0)))
S.grip("ex_her", "R", hold, T_GRAB + 0.04, T_UP - 0.35, 0.03); S.grip("ex_c0", "R", hold + [0, 0, 0.05], T_SAVE + 0.05, 25.3, 0.05)

# ------------------------------------------------------------------ the road
rng = np.random.default_rng(9); px = her["P"][:, 0]
t_back = lambda x: float(ts[ts > 14.3][np.argmax(px[ts > 14.3] > x)])
HALF = {2: 0.10, 20: hb(24) - 0.42}                          # the near half of the road goes first
REL = {13: 3.30, 27: 6.95, 26: hb(32) + 0.22, 12: 20.25, 11: 20.95, 14: T_LEAP + 0.10, 15: 21.15, 37: 14.55, 38: 12.2, 39: 10.3, 28: hb(72) + 0.20}
REL.update({40 + k: 9.9 - 0.55 * k for k in range(8)}); REL.update({k: t_back(-k + 0.55) + 0.10 for k in range(16, 37) if k not in REL})
for k in range(-6, 48):
    rel = REL.get(k); x = -(k + 0.5)
    seen = np.abs(x - S.off[:, 0]) < 4.2
    if rel:
        seen = seen & (ts < rel + 1.9)
    if not seen.any():
        continue
    v0, v1 = float(ts[seen][0]), float(ts[seen][-1])
    bx = [((0, 0.45, -0.16), (0.988, 2.5, 0.32), "road"), ((0, 1.62, 0.12), (0.988, 0.10, 0.24), "trim"), ((0, 1.565, 0.13), (0.988, 0.02, 0.07), "nosing"), ((0, -0.76, 0.03), (0.988, 0.08, 0.07), "nosing"), ((0, 0.38, 0.004), (0.55, 0.09, 0.014), "line")]
    if k in HALF:
        bx = [((0, 1.02, -0.16), (0.988, 1.36, 0.32), "road")] + bx[1:3]
        S.add(Piece(f"half{k:02d}", [((0, -0.24, -0.16), (0.988, 1.12, 0.32), "road"), ((0, -0.76, 0.03), (0.988, 0.08, 0.07), "nosing")], (x, 0, 0), HALF[k], v=(0.1, -0.3, 0), axis=(1, -0.5, 0.1), spin=1.5, vis=(max(v0, 0), HALF[k] + 2.0), shake=0.4))
        for r_ in rocks(f"half{k:02d}", (x, -0.4, -0.05), HALF[k], rng, 6, "road"):
            S.add(r_)
    elif k % 6 == 2:
        bx += [((0, 0.45, -35.3), (0.55, 0.9, 70.0), "road"), ((0, 0.45, -0.52), (0.8, 2.0, 0.42), "road")]
    if k % 5 == 0:
        bx += [((0, 1.70, 1.65), (0.07, 0.07, 3.3), "pole"), ((0, 1.40, 3.27), (0.06, 0.66, 0.05), "pole"), ((0, 1.13, 3.20), (0.36, 0.22, 0.07), "b_amber")]
    S.add(Piece(f"road{k + 6:02d}", bx, (x, 0, 0), rel, v=(rng.uniform(-0.3, 0.3), rng.uniform(-0.4, 0.1), 0), axis=(rng.uniform(-0.6, 0.6), rng.choice([-1, 1]), 0.1), spin=0.15 if k % 6 == 2 else rng.uniform(0.7, 2.0), vis=(v0, v1), shake=0.45))
    if rel and v0 < rel + 0.5 < v1 + 1:
        for r_ in rocks(f"road{k + 6:02d}", (x, 0.2, -0.05), rel, rng, 4, "road"):
            S.add(r_)
        S.events.append(("crack", rel, 0.6))
S.events += [("step", hb(k), 0.45) for k in list(range(1, 17)) + list(range(18, 33)) + list(range(34, 47)) + list(range(62, 73)) + list(range(74, 89))] + [("whoosh", t, 0.8) for t in (hb(2), hb(16), hb(24), hb(32), hb(72), hb(79), T_THROW, T_LEAP)] + [("land", t, 0.8) for t in (hb(4), hb(18), hb(26), hb(34), hb(74), hb(81), T_LAND)]
S.events += [("snap", T_LEAP + 0.1, 1.0), ("grab", T_GRAB, 1.0), ("slip", T_SLIP, 0.8), ("grab", T_SAVE, 1.0), ("ignite", T_SAVE, 1.0)]
S.clear("ex_her", [f"road{int(-EDGE) - 1 + 6:02d}"], (-1, 0, 0), [(T_GRAB - 0.1, 25.45, 1), (25.4, 26.1, 0)])
S.check(inside=[("ex_her", 0, DUR), ("ex_kid", 10.6, DUR), ("ex_c0", 21.2, DUR)])
if "--sheet" in sys.argv:
    k = sys.argv.index("--sheet"); S.sheet(sys.argv[k + 1], np.arange(*map(float, sys.argv[k + 2:k + 5]))); sys.exit()


def gust(t, n):
    k = np.arange(n); vx = float(np.interp(t, ts, gaussian_filter1d(np.gradient(px) * FPS, 5)))
    return np.array([-0.95 * vx - 0.5, -0.6, 0.5]) * (1 + 0.3 * math.sin(2.1 * t) + 0.2 * math.sin(5.3 * t + 1)) + 0.5 * np.stack([np.sin(t * 7 + 0.5 * k), np.cos(t * 5 + 0.4 * k), np.sin(t * 6 + 0.6 * k + 1)], -1)


if __name__ == "__main__" and "--qa" not in sys.argv:
    S.ropes.append(scarf(her, gust, others=[kid], side=-1.0, tail=22))
    import trial_build as TB
    left = lambda t: max(1, int(round(3 * abs(float(np.interp(t, [0, 11.2, 14.3, 20.6, 22.3], [40, 14, 12, 2, 0]))))))
    story = dict(title="Everyone Ran. Except Her.", question="Why is she running back?", counter=dict(label="ROAD LEFT", keys=[[round(t, 2), f"{left(t)} m"] for t in np.arange(0, 22.3, 0.5)] + [[T_LEAP + 0.1, "0 m"]], end=T_GRAB),
                 say=[["ex_c2", "RUN!", 0.25, 1.3], ["ex_c4", "Wrong way!", 1.0, 2.4], ["ex_kid", "Mum?", 10.6, 11.6], ["ex_her", "I\u2019m here.", 11.8, 13.2], ["ex_her", "Hold on tight.", 14.2, 16.2], ["ex_her", "Catch!", 20.5, 21.4], ["ex_kid", "MUM!", 22.5, 23.7], ["ex_c0", "Not today.", 24.6, 26.2]],
                 last=["Send this to the one", "who came back for you."], last_t=26.9, name="Everyone Ran. Except Her.")
    TB.build(S, sun=(24.3, 27.4), alive={"ex_her": [(0, 1.0), (T_LEAP, 0.9), (T_GRAB, 0.6), (T_SLIP, 0.25), (T_SAVE, 0.2), (T_SAVE + 0.15, 0.7), (25.6, 1.0), (DUR, 1.0)]},
             story=story, music=dict(parts=[[0, 15.0]]), lightning=[3.75, 15.0], shake=[hb(18), hb(34), hb(74), T_LEAP + 0.1, T_SAVE], city_seed=33)
