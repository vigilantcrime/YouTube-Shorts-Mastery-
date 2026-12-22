"""Video 7 - DON'T CARRY EVERYONE.  He sprints up a staircase that falls away behind him.
Friend after friend jumps on his back; every one makes him slower.  At the top they step
off and leave.  The last step breaks.  Only the smallest one comes back.
usage: python v7_dont_carry.py [--sheet out.jpg t0 t1 step]   -> out/v7/"""
import sys
from trial import *

RUN, RISE = 0.36, 0.22
b = lambda k: k * BEAT
top = lambda i: np.array([(i + 0.5) * RUN, 0.0, i * RISE])          # middle of step i
# ------------------------------------------------------------------ his feet: every landing is on the beat
plan, i, sd = [(-0.30, "R", -2), (-0.02, "L", 0)], 0, "R"
for t0, t1, dt, k in ((0.5, 8, 0.5, 2), (8, 16, 0.5, 1), (16, 24, 1, 1), (24, 32, 1, 1), (32, 42, 2, 1)):
    t = t0
    while t < t1 - 1e-6:
        i += k; plan.append((b(t), sd, i)); sd = "L" if sd == "R" else "R"; t += dt
N = i + 1                                                            # first index of the landing
plan.append((b(42.0), sd, i))
EDGE = np.array([N * RUN, 0.0, N * RISE])
T_BREAK, T_GRAB, T_SLIP, T_SAVE = b(49), b(50.25), b(51.2), b(52)
hp = lambda t: np.interp(t, [p[0] for p in plan], [p[2] for p in plan])
climb = gait([(t, s_, top(k)) for t, s_, k in plan], 0.0, run=[(0, 1.0), (3.6, 1.0), (4.6, 0.75), (7.4, 0.6), (8.4, 0.25), (15, 0.1)], lift=0.15,
             lean=[(0, 17), (3.7, 17), (4.3, 24), (7.5, 24), (8.1, 31), (11.25, 32), (11.9, 40), (15, 42), (15.6, 50), (17.1, 50), (17.45, 60), (18.3, 50), (19.7, 44)],
             crouch=np.zeros(NF), head_p=[(0, -8), (8, -14), (15, -20), (19, -26)])
load = K((0, 0.0), (3.7, 0.0), (4.1, 0.05), (7.5, 0.05), (7.9, 0.10), (11.2, 0.10), (11.7, 0.15), (15, 0.15), (15.5, 0.21), (17.1, 0.21), (17.4, 0.33), (18.2, 0.22), (19.7, 0.18))
climb["P"][:, 2] -= load
last = top(N - 1)
rest = stand(last[0], 0, last[2], 0, stride=0.10, lean=[(19.5, 44), (20.6, 36), (21.9, 16), (22.6, 4)], head_p=[(20, -24), (22, -12), (22.7, -8)],
             handR=[(19.7, (0.10, -0.2, -0.45)), (22.2, (0.10, -0.2, -0.45)), (22.8, (0.42, -0.2, -0.05))])
rest["P"][:, 2] -= K((19.5, 0.16), (20.2, 0.12), (21.6, 0.03), (22.4, 0.0))
grip0 = EDGE + [0.035, -0.10, 0.02]
hold = grip0 + K((T_SLIP - 0.05, (0, 0, 0)), (T_SLIP + 0.18, (-0.13, 0, -0.17)), (T_SAVE, (-0.15, 0, -0.26)), (T_SAVE + 0.2, (-0.14, 0, -0.30)), (25.6, (-0.12, 0, -0.24)), (26.6, (0, 0, 0)))
one = hang(hold, 0, "R", sway=[(T_GRAB, -16), (23.9, 11), (24.3, -4), (24.7, -13), (25.3, 8), (26.0, -4), (26.8, 0)], kick=[(22, 0.05), (T_GRAB, 0.2), (24.2, 0.12), (25.2, 0.16), (26.6, 0.03)], rate=1.07, side=-4)
two = hang(EDGE + [0.035, 0, 0.02], 0, None, half=0.16, kick=0.05)
up = mantle(EDGE + [0, 0, 0.0], 0, 26.75, 1.45)
end = stand(EDGE[0] + 0.52, 0, EDGE[2], 0, lean=[(28, 6), (28.9, 14)], head_p=[(28, 0), (28.8, 24)], handR=[(28.2, (0.05, -0.18, -0.52)), (28.9, (0.34, -0.10, -0.36))], handL=[(28.2, (0.05, 0.18, -0.52)), (28.9, (0.36, 0.08, -0.36))])
end["P"][:, 2] -= K((28.2, 0.0), (28.9, 0.10))
hero = blend(climb, (19.55, 0.35, rest), (T_BREAK, T_GRAB - T_BREAK, one, 2), (26.25, 0.45, two), (26.75, 0.12, up), (28.2, 0.35, end))
hero["gr"][ts > T_BREAK - 0.01] = 0
S = Scene("v7", [(0.0, Cam((-1.55, -9.0, 2.35), (0.10, 0.0, 0.62), 50), 1.0)])
hero = S.add(Actor("he_max", hero, scarf=True, glow=0.95, light=42.0))

# ------------------------------------------------------------------ the friends: wait ahead, jump on, ride, step off, leave
RIDERS = [("he_kid", 0.66, 8, (1.0, 0.66, 0.06)), ("he_ana", 1.0, 16, (0.05, 0.55, 0.60)), ("he_ben", 1.0, 24, (1.0, 0.36, 0.05)), ("he_cal", 1.0, 32, (0.80, 0.12, 0.62))]
OFF_T = {"he_cal": b(42.5), "he_ben": b(43.6), "he_ana": b(44.7), "he_kid": b(45.8)}
below = hero; prev_s = 1.0; heads = []
for j, (n, s, k, tint) in enumerate(RIDERS):
    t_on = b(k); w = int(np.ceil(hp(t_on))) + (3 if j else 4); p0 = top(w) + [0, 0.42, 0]
    wave = [(t_on - 1.6 + 0.25 * q, (0.16, -0.24, 0.34 + 0.12 * (q % 2))) for q in range(6)] + [(t_on - 0.1, (0.2, -0.2, 0.3))]
    wait = stand(*p0, 180, s, handR=wave, lean=[(t_on - 0.45, 3), (t_on - 0.2, 20), (t_on, 4)])
    wait["P"][:, 2] -= s * K((t_on - 0.5, 0.0), (t_on - 0.2, 0.18), (t_on, 0.0))
    r = ride(below.res, s, prev_s, up=0.45 if j == 0 else 0.46, back=0.31 if j == 0 else 0.25, wob=K((t_on, 0.4), (15, 0.6), (17.3, 2.0), (19, 0.8)), seed=1.3 * j, lean=0.6)
    fly = 0.52 if j < 2 else 0.6
    jump = air(arc(t_on, wait["P"], t_on + fly, r["P"], 0.45), K((t_on, 180), (t_on + fly * 0.8, 0)), s, legs=((0.25, -0.42), (0.10, -0.52)), handL=(0.30, 0.20, 0.10), handR=(0.30, -0.20, 0.10))
    t_off = OFF_T[n]; fl = 0.50
    land = EDGE + [0.75 + (0.1 if j == 0 else 0), 0.18 - 0.12 * j if j else 0.10, 0]
    dist, v = 4.2, 3.0 if j else 2.6; st = 0.62 * s; q0 = land[0]; pl = [(t_off + fl - 0.02, "L", land), (t_off + fl + 0.04, "R", land)]
    q, tt, sd_ = q0, t_off + fl + 0.30, "L"
    while q < q0 + dist:
        q += st; pl.append((tt, sd_, (q, land[1], land[2]))); tt += st / v; sd_ = "R" if sd_ == "L" else "L"
    away = gait(pl, 0.0, s, run=0.8, lean=12)
    hop = air(arc(t_off, r["P"], t_off + fl, away["P"], 0.35), 0.0, s, legs=((0.28, -0.40), (0.05, -0.55)), handL=(0.18, 0.40, 0.05), handR=(0.18, -0.40, 0.05))
    seq = [(t_on, 0.10, jump), (t_on + fly - 0.12, 0.14, r), (t_off, 0.12, hop), (t_off + fl - 0.08, 0.10, away)]
    vis = (max(0, t_on - 3.0), pl[-1][0] - 0.2)
    if n == "he_kid":                                     # the first one he carried comes back
        t_b = b(47.6); back = []; q, sd_ = EDGE[0] + 3.4, "L"; G = EDGE[0] + 0.42; m = 6; te = T_SAVE - 0.10
        for z in range(m + 1):
            back.append((te - 0.9 * (1 - z / m), sd_, (q + (G - q) * z / m, -0.10, EDGE[2]))); sd_ = "R" if sd_ == "L" else "L"
        back.append((te + 0.05, sd_, (G, -0.10, EDGE[2])))
        run_b = gait(back, 180.0, s, run=0.9, lean=14)
        slide = K((T_SAVE, 0.0), (T_SAVE + 0.45, -0.16), (25.6, -0.16), (26.6, -0.02))
        px = EDGE[0] + K((23.9, 0.75), (24.3, 0.40), (24.7, 0.36), (25.6, 0.40), (26.7, 0.62))
        pull = Clip(P=np.stack([px, np.full(NF, -0.10), EDGE[2] + K((23.9, 0.40), (24.3, 0.13), (26.1, 0.13), (26.7, 0.34))], -1), yaw=180.0, lean=[(23.9, 40), (24.3, 88), (26.1, 86), (26.7, 40)], fyawL=180.0, fyawR=180.0,
                    fpitchL=-55.0, fpitchR=-55.0, head_p=-25.0, wL=1.0, wR=1.0, elbowL=(0.0, 0.9, 0.3), elbowR=(0.0, -0.9, 0.3))
        for q_, o, kx in (("L", -0.06, 0.55), ("R", 0.06, 0.50)):
            pull["foot" + q_] = pull["P"] + [0, o, 0]; pull["foot" + q_][:, 0] += K((25.9, kx), (26.7, 0.14 if q_ == "L" else -0.12)); pull["foot" + q_][:, 2] = EDGE[2] + 0.06
            pull["hand" + q_ + "w"] = hold + [0.045, -o * 0.5, 0.05]
        cheer = stand(EDGE[0] + 1.17, -0.02, EDGE[2], 180, s, lean=[(27.4, 4), (28.6, 4)], handL=[(27.6, (0.05, 0.2, -0.5)), (28.7, (0.34, 0.14, 0.16))], handR=[(27.6, (0.05, -0.2, -0.5)), (28.7, (0.34, -0.14, 0.16))], head_p=[(27, 0), (28.6, -26)])
        steps = gait([(26.7, "L", (G - 0.02 + 0.13, -0.10, EDGE[2])), (26.72, "R", (G - 0.02 - 0.13, -0.10, EDGE[2])), (27.05, "R", (G + 0.40, -0.06, EDGE[2])), (27.35, "L", (EDGE[0] + 1.17, -0.02, EDGE[2])), (27.6, "R", (EDGE[0] + 1.17, -0.02, EDGE[2]))], 180.0, s, run=0.0, lean=2)
        seq += [(22.9, 0.05, run_b), (T_SAVE - 0.34, 0.30, pull), (26.45, 0.35, steps), (27.75, 0.4, cheer)]
        vis = (vis[0], DUR)
    a = S.add(Actor(n, blend(wait, *seq), s, tint, vis=vis, glow=0.70, light=18.0))
    below, prev_s = a, s
kid = S.a("he_kid")
S.grip("he_max", "R", hold, T_GRAB, 26.2)
S.grip("he_kid", "R", hold + [0.045, -0.03, 0.05], T_SAVE, 26.0, 0.03)

# ------------------------------------------------------------------ the staircase comes down behind him
rng = np.random.default_rng(7); lag = [(0, 3.1), (3.75, 3.0), (7.5, 2.7), (11.25, 2.3), (15.0, 1.8), (19.7, 1.35), (21.5, 1.0)]
off_t = {}
for q, (t, s_, k) in enumerate(plan):
    nxt = [p[0] for p in plan[q + 1:] if p[1] == s_]
    off_t[k] = max(off_t.get(k, 0), (nxt[0] - 0.10) if nxt else T_BREAK)
tt = np.linspace(-2, 22, 2400); front = np.array([hp(t) if t > -0.3 else -2 + (t + 0.3) * 8 for t in tt]) - np.interp(tt, *zip(*lag))
for k in range(-12, N):
    rel = float(np.interp(k, np.maximum.accumulate(front) + np.arange(len(tt)) * 1e-9, tt)); rel = max(rel, off_t.get(k, -9) + 0.03) if k != N - 1 else T_BREAK
    if rel < -0.6:
        continue
    see = max(0, float(np.interp(k - 15, front, tt)) - 0.5)
    S.add(Piece(f"stp{k:02d}", [((0, 0, -0.11), (RUN + 0.02, 1.7, 0.22), "stair"), ((-RUN / 2 - 0.004, 0, -0.045), (0.022, 1.66, 0.035), "nosing")], top(k), rel, v=(rng.uniform(-0.5, 0.1), rng.uniform(-0.35, 0.25), 0),
                axis=(rng.uniform(-0.5, 0.5), -1, rng.uniform(-0.3, 0.3)), spin=rng.uniform(1.2, 3.2), vis=(see, rel + 2.0), shake=0.30 if k < N - 1 else 0.6))
    if k % 2 == 0 or k > N - 6:
        for p in rocks(f"stp{k:02d}", top(k), rel, rng, 3, "stair"):
            S.add(p)
    S.events.append(("crack" if k % 3 else "thud", rel, 0.5))
L = 7.0
S.add(Piece("landing", [((L / 2, 0, -0.17), (L, 1.9, 0.34), "stair"), ((-0.006, 0, -0.06), (0.03, 1.86, 0.05), "nosing")] + [((x, 0.80, 1.45), (0.05, 0.05, 2.9), "pole") for x in (0.9, 3.4)] , EDGE, vis=(15.5, DUR)))
S.bulbs = [(EDGE + [0.9 + 2.5 * u, 0.80, 2.85 - 1.1 * u * (1 - u)], c) for u, c in zip(np.linspace(0, 1, 11), "pink cyan amber pink cyan amber pink cyan amber pink cyan".split())]
cx = np.array([hp(t) for t in ts]); path = np.stack([(cx + 0.5) * RUN, 0 * cx, cx * RISE], -1)
path = gaussian_filter1d(path, 9, axis=0, mode="nearest")
S.off = path + K((0, (0, 0, 0)), (3, (0.0, 0, 0.0)), (15, (-0.15, 0, 0.75)), (19.5, (0.1, 0, 0.7)), (21.5, (0.55, 0, 0.25)), (24, (0.55, 0, -0.35)), (26.5, (0.55, 0, -0.30)), (28.5, (0.6, 0, 0.15)))
S.clear("he_max", ["landing"], (-1, 0, 0), [(T_BREAK + 0.15, 26.7, 1), (26.6, 27.4, 0)])
S.check(inside=[("he_max", 0, DUR), ("he_kid", 4.0, 21.5), ("he_ana", 8.0, 21.0), ("he_ben", 11.8, 20.5), ("he_cal", 15.6, 20.0), ("he_kid", 24.2, DUR)])
if "--sheet" in sys.argv:
    q = sys.argv.index("--sheet"); S.sheet(sys.argv[q + 1], np.arange(*map(float, sys.argv[q + 2:q + 5]))); sys.exit()

# ------------------------------------------------------------------ scarf, light, story, sound
def gust(t, n):
    k = np.arange(n)
    return np.array([-2.6, -0.9, 0.5]) * (1 + 0.35 * math.sin(2.1 * t) + 0.2 * math.sin(5.3 * t + 1)) + 0.5 * np.stack([np.sin(t * 7 + 0.5 * k), np.cos(t * 5 + 0.4 * k), np.sin(t * 6 + 0.6 * k + 1)], -1)


S.events += [("step", t, 0.35 if t < 3.75 else 0.5) for t, _, _ in plan if t > 0]
S.events += [("land", b(k) + (0.52 if j < 2 else 0.6), 0.8) for j, (_, _, k, _) in enumerate(RIDERS)] + [("whoosh", b(k), 0.5) for _, _, k, _ in RIDERS]
S.events += [("snap", T_BREAK, 1.0), ("grab", T_GRAB, 1.0), ("slip", T_SLIP, 0.8), ("grab", T_SAVE, 1.0), ("ignite", T_SAVE, 1.0), ("grab", 26.4, 0.6)]
story = dict(title="Don\u2019t Carry Everyone", question="How many can he carry?", counter=dict(label="CARRYING", keys=[[0, "0"], [b(8) + 0.5, "1"], [b(16) + 0.5, "2"], [b(24) + 0.55, "3"], [b(32) + 0.55, "4"], [b(42.5), "3"], [b(43.6), "2"], [b(44.7), "1"], [b(45.8), "0"]], end=T_BREAK),
             say=[["he_kid", "Can you carry me?", 3.95, 6.6], ["he_ana", "Just this once?", 7.7, 10.3], ["he_ben", "You\u2019re so strong!", 11.45, 14.0], ["he_cal", "Room for one more?", 15.3, 17.9], ["he_cal", "Bye!", 20.0, 21.0], ["he_max", "\u2026Guys?", 23.55, 24.3], ["he_kid", "I\u2019ve got you.", 24.55, 26.3]],
             last=["Send this to the one", "who carries everyone."], last_t=26.9, name="Don't Carry Everyone")
if __name__ == "__main__" and "--qa" not in sys.argv:
    S.ropes.append(scarf(hero, gust, others=[kid], side=-1.0, tail=22))
    import trial_build as TB
    TB.build(S, sun=(24.4, 27.6), alive={"he_max": [(0, 1.0), (3.9, 1.0), (4.6, 0.82), (7.7, 0.82), (8.5, 0.62), (11.5, 0.62), (12.4, 0.42), (15.4, 0.42), (16.4, 0.24), (22.9, 0.20), (23.6, 0.03), (T_SAVE, 0.03), (T_SAVE + 0.12, 0.5), (T_SAVE + 0.3, 0.3), (25.6, 1.0), (DUR, 1.0)]},
             story=story, music=dict(parts=[[0, 45.0]]), lightning=[15.0, T_BREAK], shake=[T_GRAB, T_SAVE])
