"""THE LOOP — a StickMax short.

A grey crowd walks on a giant treadmill in the rain, eyes on their phones:
everyone is running, nobody is moving. The red-scarf guy's phone dies, he
looks up, steps off, his heart re-ignites, he climbs out of the storm into
the sunrise. One more person in the crowd looks up.
"""
import math
import numpy as np
import skia
import cv2
from engine import *

DUR = 40.0
FPS = 60
T_CYC, V_BELT = 1.2, 1.0
S_BELT = V_BELT * 0.6 * T_CYC
BELT = dict(x0=-95.0, x1=5.2, z0=4.4, z1=31.0)
Z_FRONT, HERO_GZ = 5.0, 3.6
S0, RUN, RISE, NSTEP = 7.0, 0.56, 0.38, 18
STZ0, STZ1 = 3.0, 6.2
TOP_Y = -1 + NSTEP * RISE
LAND_X0 = S0 + NSTEP * RUN
LAND_X1 = LAND_X0 + 5.0
SUN_DIR = np.array([0.30, 0.10, 1.0]); SUN_DIR /= np.linalg.norm(SUN_DIR)
LIGHTNING = [(2.6, 0.0), (10.2, 0.75), (13.8, 0.25), (26.4, 0.6)]

def step_x(k):
    return S0 - 0.3 if k <= 0 else S0 + (k - 0.45) * RUN

def step_y(k):
    return -1 + max(0, min(k, NSTEP)) * RISE

def g_belt(x):
    return 0.0

def g_ground(x):
    if x < S0:
        return -1.0
    k = int((x - S0) // RUN) + 1
    return -1 + min(k, NSTEP) * RISE

# ------------------------------------------------------------ timings
def flash(t):
    f = 0.0
    for tl, _ in LIGHTNING:
        d = t - tl
        if 0 <= d < 0.9:
            f += math.exp(-d * 7) + 0.6 * math.exp(-max(d - 0.12, 0) * 9) * (d > 0.12)
    return min(f, 1.4)

def sunrise(t):
    if t >= 36.0:
        return 0.42
    return win(t, 30.4, 33.2)

def rain_amt(t):
    if t >= 36.0:
        return 0.55
    return 1 - win(t, 30.6, 32.4)

def rays(t):
    if t >= 36.0:
        return 0.55 + 0.25 * win(t, 37.0, 39.0)
    return (0.30 * win(t, 11.7, 12.6) + 1.2 * win(t, 12.1, 12.8) * (1 - win(t, 13.2, 13.5)) + 0.15 * win(t, 16, 19) + 0.25 * win(t, 22, 30)
            + 0.5 * win(t, 30.5, 32.5))

# ------------------------------------------------------------ hero
def stand_phone():
    a, hy = walk(np.array(0.3), 0.2, lift=0.0, arms="phone", head=30, lean=5)
    return a, float(hy)

def walk_free(phi, s, head=-4, lean=4, swing=26):
    a, hy = walk(np.array(phi), s, arms="swing", head=head, lean=lean, swing=swing)
    return a, float(hy)

def snapped(ang, x, g, z=None):
    J = fk(ang, np.array([0.0, 0.0]))
    Jw = J.copy(); Jw[:, 0] += x
    return float(ground_offset(Jw, g))

def climb_events():
    ev = []
    t0, dt = 21.6, 4.2 / 9
    for j in range(1, 10):
        tl = t0 + (j - 1) * dt
        ev.append((tl, tl + 0.95 * dt, j % 2, j))
    t0, dt = 27.9, 0.25
    for j in range(6, NSTEP + 1):
        tl = t0 + (j - 6) * dt
        ev.append((tl, tl + 1.25 * dt, j % 2, j))
    # two strides onto the landing
    tl = t0 + (NSTEP + 1 - 6) * dt
    ev.append((tl, tl + 0.35, (NSTEP + 1) % 2, NSTEP + 1))
    ev.append((tl + 0.3, tl + 0.7, (NSTEP + 2) % 2, NSTEP + 2))
    return ev

EVENTS = climb_events()

def foot_target(k):
    if k <= NSTEP:
        return np.array([step_x(k), step_y(k)])
    return np.array([LAND_X0 + 0.35 + (k - NSTEP - 1) * 0.5, TOP_Y])

def feet_at(t, phase2):
    if not phase2:
        pos = {1: np.array([S0 - 0.28, -1.0]), 0: np.array([S0 - 0.62, -1.0])}
        evs = [e for e in EVENTS if e[0] < 25.9]
    else:
        pos = {1: np.array([step_x(6) - 0.05, step_y(6)]), 0: np.array([step_x(5) - 0.1, step_y(5)])}
        evs = [e for e in EVENTS if e[0] >= 27.0]
    for tl, td, f, k in evs:
        tgt = foot_target(k)
        if t >= td:
            pos[f] = tgt
        elif t > tl:
            u = (t - tl) / (td - tl)
            a = pos[f]
            e = sstep(u)
            x = lerp(a[0], tgt[0], e)
            y = lerp(a[1], tgt[1], sstep(min(1, u * 1.35))) + (0.10 + 0.25 * abs(tgt[1] - a[1])) * math.sin(math.pi * u)
            pos[f] = np.array([x, y])
            break
    return pos

def climb_pose(t, phase2):
    def raw(tt):
        p = feet_at(tt, phase2)
        fx = (p[0][0] + p[1][0]) / 2
        ys = sorted([p[0][1], p[1][1]])
        return p, np.array([fx + 0.13, 0.42 * ys[0] + 0.58 * ys[1] + 0.71])
    samples = [raw(t - d)[1] for d in np.linspace(0, 0.16, 5)]
    pel = np.mean(samples, 0)
    p, _ = raw(t)
    lean = 26 if phase2 else 15
    ang = np.zeros(10)
    ang[0] = 90 - lean
    ang[1] = ang[0] + 12
    for f, i in ((0, 6), (1, 8)):
        rel = p[f] - pel
        rel[1] = rel[1] + LIMB_W * 0.5
        t1, t2 = leg_ik(np.zeros(2), rel)
        ang[i], ang[i + 1] = float(t1), float(t2)
    dt = 0.25 if phase2 else 4.2 / 9
    t0 = 27.9 if phase2 else 21.6
    ph = (t - t0) / dt
    amp = 48 if phase2 else 30
    a_n = amp * math.cos(math.pi * ph)
    ang[4] = -90 - lean + a_n; ang[5] = ang[4] + 25 + 0.6 * max(a_n, 0)
    ang[2] = -90 - lean - a_n; ang[3] = ang[2] + 25 + 0.6 * max(-a_n, 0)
    return ang, pel

V_H = (S0 - 0.35 - 0.7) / 5.4
S_H = V_H * 0.72

def P_(**k):
    return pose(**k)

def ik_pose(pel, near_foot, far_foot, lean, head, sh_n, el_n, sh_f, el_f, far_knee=None):
    """legs solved by IK so feet/knee plant exactly on the stairs."""
    a = pose(lean=lean, head=head, sh_f=sh_f, el_f=el_f, sh_n=sh_n, el_n=el_n)
    pel = np.asarray(pel, float)
    t1, t2 = leg_ik(np.zeros(2), np.asarray(near_foot, float) + np.array([0, LIMB_W / 2]) - pel)
    a[8], a[9] = float(t1), float(t2)
    if far_knee is not None:       # kneeling: thigh to the knee, shin lies back on the tread
        d = np.asarray(far_knee, float) + np.array([0, LIMB_W / 2]) - pel
        a[6] = math.degrees(math.atan2(d[1], d[0])); a[7] = 182.0
    else:
        t1, t2 = leg_ik(np.zeros(2), np.asarray(far_foot, float) + np.array([0, LIMB_W / 2]) - pel)
        a[6], a[7] = float(t1), float(t2)
    return a

def hero_raw(t):
    """-> ang(10), pelvis world (x,y), z"""
    z = Z_FRONT
    if t < 10.2:
        a, hy = walk(np.array(t / T_CYC), S_BELT, arms="phone", head=32, lean=6)
        a = a.copy()
        if t > 9.6:
            a[1] += 5 * math.sin(t * 47) * (1 - win(t, 10.0, 10.2))
        return a, np.array([0.0, hy]), z
    if t < 10.8:
        a0, hy0 = walk(np.array(10.2 / T_CYC), S_BELT, arms="phone", head=32, lean=6)
        a1, hy1 = stand_phone()
        u = win(t, 10.2, 10.42)
        a = lerp(a0, a1, u); hy = lerp(hy0, hy1, u)
        return a, np.array([-(t - 10.2) * V_BELT * 0.9, float(hy)]), z
    if t < 11.5:
        a1, _ = stand_phone()
        kf = [(10.8, a1),
              (10.95, P_(lean=30, head=-12, sh_f=125, el_f=25, sh_n=85, el_n=35, hip_f=-25, kn_f=20, hip_n=42, kn_n=35)),
              (11.22, P_(lean=12, head=-2, sh_f=55, el_f=35, sh_n=-35, el_n=25, hip_f=-8, kn_f=12, hip_n=24, kn_n=18)),
              (11.5, walk_free(0.0, S_BELT, head=-2, swing=12)[0])]
        a = keys(t, kf)
        x = float(keys(t, [(10.8, [-0.54]), (11.0, [-0.28]), (11.5, [-0.25])], ease_out)[0])
        return a, np.array([x, snapped(a, x, g_belt)]), z
    if t < 12.9:
        hd = float(keys(t, [(11.5, [-2]), (11.85, [-2]), (12.45, [-40])])[0])
        a, hy = walk_free((t - 11.5) / T_CYC, S_BELT, head=hd, lean=2, swing=12)
        return a, np.array([-0.25, hy]), z
    crouch = P_(lean=30, head=-18, sh_f=-55, el_f=25, sh_n=-60, el_n=25, hip_f=78, kn_f=112, hip_n=72, kn_n=108)
    if t < 13.25:
        a0, _ = walk_free((12.9 - 11.5) / T_CYC, S_BELT, head=-40, lean=2, swing=12)
        a = keys(t, [(12.9, a0), (13.25, crouch)])
        return a, np.array([-0.25, snapped(a, -0.25, g_belt)]), z
    land = P_(lean=38, head=10, sh_f=55, el_f=10, sh_n=62, el_n=12, hip_f=85, kn_f=125, hip_n=80, kn_n=120)
    if t < 13.8:
        air = P_(lean=8, head=-15, sh_f=150, el_f=15, sh_n=160, el_n=20, hip_f=-12, kn_f=25, hip_n=35, kn_n=55)
        a = keys(t, [(13.25, crouch), (13.42, air), (13.7, land)])
        u = (t - 13.25) / 0.55
        y0 = snapped(crouch, -0.25, g_belt); y1 = snapped(land, 0.55, g_ground)
        x = lerp(-0.25, 0.55, u)
        zz = lerp(Z_FRONT, HERO_GZ, sstep(u))
        y = lerp(y0, y1, u) + 0.55 * 4 * u * (1 - u)
        return a, np.array([x, y]), zz
    z = HERO_GZ
    fours = P_(lean=74, head=28, sh_f=72, el_f=4, sh_n=76, el_n=2, hip_f=6, kn_f=96, hip_n=-4, kn_n=90)
    kneel = P_(lean=14, head=8, sh_f=30, el_f=45, sh_n=55, el_n=60, hip_f=-6, kn_f=96, hip_n=86, kn_n=86)
    rise = P_(lean=10, head=-4, sh_f=8, el_f=15, sh_n=-12, el_n=15, hip_f=8, kn_f=22, hip_n=30, kn_n=38)
    stand = walk_free(0.0, S_H)[0]
    if t < 16.2:
        br = 2.5 * math.sin(t * 7.5) * (1 - win(t, 15.0, 15.2))
        kf = [(13.8, land), (14.05, fours), (15.05, fours + np.array([-br] + [0] * 9)),
              (15.5, kneel), (15.9, rise), (16.2, stand)]
        a = keys(t, kf)
        a = a + np.array([br, br * 0.5, 0, 0, 0, 0, 0, 0, 0, 0])
        x = float(keys(t, [(13.8, [0.55]), (14.05, [0.62]), (15.5, [0.66]), (16.2, [0.7])])[0])
        return a, np.array([x, snapped(a, x, g_ground)]), z
    if t < 21.6:
        tt = t - 16.2
        a, hy = walk_free(tt / T_CYC, S_H, head=-6, lean=5, swing=28)
        # gentle acceleration from rest
        acc = 0.5
        d = V_H * (tt - acc / 2) if tt > acc else V_H * tt * tt / (2 * acc)
        return a, np.array([0.7 + d + V_H * acc / 2, -1.0 + hy]), z
    if t < 25.8:
        a, p = climb_pose(t, False)
        return a, p, z
    slipA = P_(lean=-28, head=-22, sh_f=150, el_f=30, sh_n=120, el_n=40, hip_f=20, kn_f=35, hip_n=75, kn_n=5)
    slipB = P_(lean=-10, head=-10, sh_f=165, el_f=20, sh_n=140, el_n=20, hip_f=60, kn_f=40, hip_n=82, kn_n=20, rot=-75)
    lie = P_(lean=0, head=-18, sh_f=150, el_f=20, sh_n=172, el_n=10, hip_f=72, kn_f=78, hip_n=52, kn_n=42, rot=-118)
    sit = P_(lean=-6, head=6, sh_f=40, el_f=30, sh_n=62, el_n=40, hip_f=86, kn_f=96, hip_n=80, kn_n=88, rot=-18)
    kneel2 = P_(lean=22, head=2, sh_f=30, el_f=40, sh_n=52, el_n=60, hip_f=-6, kn_f=96, hip_n=86, kn_n=86)
    launch = P_(lean=26, head=-12, sh_f=-35, el_f=30, sh_n=45, el_n=40, hip_f=0, kn_f=12, hip_n=62, kn_n=72)
    if t < 27.9:
        a0, p0 = climb_pose(25.8, False)
        if t < 26.9:
            br = 3 * math.sin(t * 6) * win(t, 26.4, 26.6)
            kf = [(25.8, a0), (25.95, slipA), (26.15, slipB), (26.4, lie), (26.9, lie)]
            a = keys(t, kf) + br * (t > 26.4)
            x = float(keys(t, [(25.8, [p0[0]]), (25.95, [p0[0] - 0.1]), (26.15, [step_x(7.2)]),
                               (26.4, [step_x(5.2)]), (26.9, [step_x(5.1)])])[0])
            y = snapped(a, x, g_ground)
            if t < 25.95:
                y = lerp(p0[1], y, win(t, 25.8, 25.95))
            return a, np.array([x, y]), z
        # kneel on step 5 (front foot on step 6) -> push up -> launch
        f6 = np.array([step_x(6) - 0.05, step_y(6)])
        kp = np.array([step_x(5) + 0.12, step_y(5) + 0.47])
        kneel = ik_pose(kp, f6, None, 18, 4, 55, 65, 20, 30, far_knee=(step_x(5) + 0.02, step_y(5)))
        sp = np.array([step_x(5.6), step_y(6) + 0.62])
        stand = ik_pose(sp, f6, (step_x(5) - 0.1, step_y(5)), 24, -8, 40, 40, -30, 30)
        lie_x = step_x(5.1); lie_y = snapped(lie, lie_x, g_ground)
        sp0 = np.array([step_x(5) - 0.08, step_y(5) + 0.1])
        sitk = ik_pose(sp0, f6, (step_x(6) - 0.25, step_y(6)), -12, 6, -35, 25, -45, 20)
        if t < 27.2:
            u = ease(win(t, 26.9, 27.2))
            a = lerp(lie, sitk, u); p = lerp(np.array([lie_x, lie_y]), sp0, u)
        elif t < 27.5:
            u = ease(win(t, 27.2, 27.5))
            a = lerp(sitk, kneel, u); p = lerp(sp0, kp, u)
            p[1] += 0.12 * math.sin(math.pi * u)
        else:
            u = ease(win(t, 27.5, 27.9))
            a = lerp(kneel, stand, u); p = lerp(kp, sp, u)
        return a, p, z
    if t < 31.6:
        a, p = climb_pose(t, True)
        return a, p, z
    # at the top: stand, breathe, open arms toward the sunrise
    a0, p0 = climb_pose(31.6, True)
    standT = P_(lean=-2, head=-10, sh_f=6, el_f=12, sh_n=-4, el_n=12, hip_f=4, kn_f=6, hip_n=-2, kn_n=4)
    openA = P_(lean=-6, head=-16, sh_f=48, el_f=6, sh_n=34, el_n=8, hip_f=4, kn_f=4, hip_n=-3, kn_n=3)
    br = 1.5 * math.sin(t * 3)
    a = keys(t, [(31.6, a0), (32.1, standT), (33.0, standT), (34.0, openA)])
    a = a + np.array([br, br, br, br, -br, -br, 0, 0, 0, 0])
    x = p0[0] + 0.15 * win(t, 31.6, 32.1)
    return a, np.array([x, snapped(a, x, g_ground)]), z

BLENDS = [(10.2, 0.0), (11.5, 0.22), (12.9, 0.0), (16.2, 0.25), (21.6, 0.35), (25.8, 0.0), (27.9, 0.15), (31.6, 0.0)]

def hero_pose(t):
    a, p, z = hero_raw(t)
    for tb, d in BLENDS:
        if d > 0 and tb <= t < tb + d:
            a0, p0, z0 = hero_raw(tb - 1e-4)
            u = ease((t - tb) / d)
            a = lerp(a0, a, u); p = lerp(p0, p, u)
    return a, p, z

def hero_look(t):
    """appearance params"""
    ign = win(t, 15.35, 15.7)
    flick = 1.0
    if 15.35 < t < 15.95:
        flick = 0.55 + 0.45 * (math.sin(t * 61) > -0.2)
    hg = ign * flick
    if 25.9 < t < 27.9:
        hg *= lerp(1.0, 0.28, win(t, 25.9, 26.4)) if t < 27.4 else lerp(0.28, 1.25, win(t, 27.4, 27.9))
    elif t >= 27.9:
        hg *= 1.25
    white = win(t, 15.6, 23.0) * 0.85 + 0.15 * win(t, 27.6, 31.0)
    body = lerp(np.array([0.42, 0.44, 0.50]), np.array([0.97, 0.97, 1.0]), white)
    outline = lerp(np.array([0.07, 0.075, 0.1]), np.array([0.22, 0.26, 0.38]), white)
    gl = 0.5 * win(t, 16, 22) * (1 - win(t, 30.5, 32))
    if 25.9 < t < 27.6:
        gl *= 0.4
    phone = 1.0 if t < 10.95 else 0.0
    pglow = 1.0 if t < 9.6 else (0.0 if t > 10.2 else float((math.sin(t * 90) > 0.2) * 0.9))
    face = pglow * (t < 10.2)
    return dict(body=body, outline=outline, glow=gl, heart_glow=min(hg, 1.25), phone=phone,
                phone_glow=pglow, face_glow=face * 0.9)

def scarf_tails(t, speed, wind=0.8):
    tails = []
    for ti in range(2):
        n, L = 11, (0.95 if ti == 0 else 0.78)
        pts = [(0.0, 0.0)]
        x = y = 0.0
        w = min(1.0, wind + speed * 0.4)
        base = math.radians(lerp(255, 186, w) + ti * 14)
        for j in range(1, n):
            amp = math.radians(14 + 18 * w) * (j / n)
            th = base + amp * math.sin(t * (9.0 + 3 * ti) - 0.85 * j + ti * 1.7) \
                 + 0.25 * amp * math.sin(t * 17.0 - 1.7 * j)
            x += L / n * math.cos(th); y += L / n * math.sin(th)
            pts.append((x - 0.06, y))
        tails.append(pts)
    return dict(tails=tails)

def hero_figure(t):
    a, p, z = hero_pose(t)
    J = fk(a, np.zeros(2))
    lk = hero_look(t)
    sp = abs((hero_pose(t + 0.02)[1][0] - p[0]) / 0.02)
    if t < 10.2 or 11.5 < t < 12.9:
        sp = max(sp, 1.0)
    return Figure(J, p[0], p[1], z, body=lk["body"], outline=lk["outline"], glow=lk["glow"],
                  heart="h", heart_glow=lk["heart_glow"], phone=lk["phone"], phone_glow=lk["phone_glow"],
                  face_glow=lk["face_glow"], scarf=scarf_tails(t, sp), id=-1)

def phone_obj(t):
    """the dropped phone (world pos, angle) or None"""
    if t < 10.95 or t > 16:
        return None
    a, p, z = hero_pose(10.95)
    J = fk(a, np.zeros(2))
    h0 = np.array([p[0] + J[6, 0], p[1] + J[6, 1]])
    d = t - 10.95
    vx, vy = 0.9, 1.4
    tland = (vy + math.sqrt(vy * vy + 2 * 9.8 * (h0[1] - 0.04))) / 9.8
    if d < tland:
        return np.array([h0[0] + vx * d, h0[1] + vy * d - 4.9 * d * d, z]), d * 900
    xl = h0[0] + vx * tland
    return np.array([xl - (d - tland) * V_BELT, 0.04, z]), tland * 900

# ------------------------------------------------------------ crowd
def build_crowd():
    rng = np.random.default_rng(42)
    xs, zs, sc, sh, jit, ht = [], [], [], [], [], []
    for r in range(24):
        z = Z_FRONT + r * 0.95 + rng.uniform(-0.08, 0.08)
        off = (r % 2) * 0.6 + rng.uniform(-0.15, 0.15)
        for c in range(-80, 6):
            x = c * 1.2 + off + (rng.uniform(-0.12, 0.12) if r else 0)
            if x > BELT["x1"] - 0.4:
                continue
            if r == 0 and c == 0:
                continue     # the hero's slot
            xs.append(x); zs.append(z)
            sc.append(rng.uniform(0.93, 1.05) if r else rng.uniform(0.97, 1.03))
            sh.append(rng.uniform(0.85, 1.12)); jit.append(rng.uniform(-0.035, 0.035))
            ht.append(rng.uniform(26, 38))
    return dict(x=np.array(xs), z=np.array(zs), s=np.array(sc), shade=np.array(sh),
                jit=np.array(jit), head=np.array(ht))

CROWD = build_crowd()
WAKER = int(np.argmin(np.abs(CROWD["x"] - 1.2) + np.abs(CROWD["z"] - Z_FRONT) * 10))

def crowd_figures(t, cam):
    C = CROWD
    # cull by screen
    pel = np.stack([C["x"], np.full_like(C["x"], 0.9), C["z"]], -1)
    s, z = cam.proj(pel)
    k = cam.F / np.maximum(z, 1e-3)
    vis = (z > NEAR + 0.3) & (s[:, 0] > -1.2 * k - 40) & (s[:, 0] < W + 1.2 * k + 40) & \
          (s[:, 1] > -1.5 * k - 40) & (s[:, 1] < H + 1.5 * k + 40)
    idx = np.nonzero(vis)[0]
    if len(idx) == 0:
        return []
    phi = t / T_CYC + C["jit"][idx]
    d = 0.010 * np.abs(C["x"][idx] - 0.6) + 0.025 * (C["z"][idx] - Z_FRONT)
    lift = np.array([win(t, 14.0 + di, 14.3 + di) * (1 - win(t, 15.9 + di * 0.6, 16.5 + di * 0.6)) for di in d])
    head = lerp(C["head"][idx], -6.0, lift)
    pl = 0.55 * lift
    pglow = 1 - 0.6 * lift
    warm = np.zeros(len(idx)); hg = np.zeros(len(idx))
    w = np.nonzero(idx == WAKER)[0]
    if len(w) and t > 36.0:
        i = w[0]
        pl[i] = 0.95 * win(t, 36.5, 37.3)
        head[i] = lerp(C["head"][WAKER], -34, win(t, 37.0, 38.2))
        pglow[i] = 1 - win(t, 36.6, 37.2)
        warm[i] = 0.55 * win(t, 37.2, 39.0)
        fl = 0.5 + 0.5 * (math.sin(t * 40) > 0) if t < 39.0 else 1.0
        hg[i] = 0.7 * win(t, 38.3, 39.0) * fl
    ang, hy = walk(phi, S_BELT, arms="phone", head=head, lean=6, phone_lower=pl)
    J = fk(ang, np.stack([np.zeros(len(idx)), hy], -1))
    figs = []
    for n, i in enumerate(idx):
        g = 0.36 * C["shade"][i]
        body = np.array([g, g * 1.04, g * 1.2])
        if warm[n] > 0:
            body = lerp(body, np.array([0.62, 0.58, 0.56]), warm[n] * 0.6)
        figs.append(Figure(J[n], C["x"][i], 0.0, C["z"][i], body=body, glow=0.0,
                           heart="h" if C["z"][i] < 9 else None, heart_glow=hg[n],
                           phone=1.0, phone_glow=pglow[n], face_glow=pglow[n] * 0.85,
                           scale=C["s"][i], warm=warm[n], id=int(i)))
    return figs

# ------------------------------------------------------------ cameras
def smooth_hero(t, span=0.5, n=7):
    return np.mean([hero_pose(t - d)[1] for d in np.linspace(0, span, n)], 0)

def track_cam(t):
    hx = smooth_hero(t, 0.6)[0]
    r = ease(win(t, 19.6, 21.6))
    return Cam((hx + lerp(0.25, 1.1, r), lerp(0.15, 0.9, r), lerp(-1.5, -5.4, r)),
               pitch=lerp(7, 13, r), vfov=lerp(52, 56, r))

def climb_cam(t):
    hp = smooth_hero(min(t, 31.6), 0.45, 7)
    return np.array([hp[0] + 0.7, hp[1] + 0.75, -2.2])

def camera(t):
    if t < 8.4:
        a = ease(win(t, 0, 4.6))
        b = ease(win(t, 4.2, 8.4))
        x = lerp(-7.5, -2.2, a) + lerp(0, 3.4, b)
        y = lerp(1.35, 1.2, a) + lerp(0, 8.0, b)
        z = lerp(-1.0, 1.4, a) + lerp(0, -15.5, b)
        pitch = lerp(3, 0, a) + lerp(0, -21, b)
        return Cam((x, y, z), yaw=lerp(0, 4, b), pitch=pitch, vfov=lerp(50, 56, b))
    if t < 12.0:
        hx = smooth_hero(t, 0.6)[0]
        u = (t - 8.4) / 3.6
        return Cam((hx * 0.7 + 0.2, 1.3, lerp(0.5, 1.15, ease(u))), pitch=-2, vfov=50)
    if t < 13.2:
        u = ease((t - 12.0) / 1.2)
        return Cam((-0.15, lerp(1.3, 1.5, u), lerp(1.15, 0.9, u)), yaw=lerp(0, 11, u), pitch=lerp(0, 17, u), vfov=50)
    if t < 16.2:
        u = (t - 13.2) / 3.0
        sh = 0.05 * math.exp(-max(t - 13.8, 0) * 6) * (t > 13.8) * math.sin(t * 90)
        return Cam((lerp(0.9, 0.75, u) + sh, lerp(0.05, -0.1, ease(u)) + sh, lerp(-2.0, -0.8, ease(u))),
                   pitch=lerp(9, 8, u), vfov=54)
    if t < 21.6:
        return track_cam(t)
    if t < 31.2:
        sh = 0.0
        if 25.9 < t < 27.0:
            sh = 0.07 * math.exp(-max(t - 26.4, 0) * 5) * math.sin(t * 70)
        c0 = track_cam(21.6)
        r = ease(win(t, 21.6, 22.8))
        p = lerp(c0.pos, climb_cam(t), r)
        w = ease(win(t, 25.75, 26.2)) * (1 - ease(win(t, 27.9, 28.6)))
        if w > 0:
            p = lerp(p, np.array([step_x(5.6) + 0.1, step_y(5.6) + 0.55, -3.0]), w)
        return Cam((p[0] + sh, p[1] + sh * 0.7, p[2]), pitch=lerp(13, 1, r), vfov=lerp(56, 52, r))
    if t < 36.0:
        hp = hero_pose(32.5)[1]
        u = ease(win(t, 32.4, 36.0))
        c0 = np.array([hp[0] - 1.5, hp[1] + 0.35, -1.0])
        c1 = np.array([10.5, hp[1] + 3.0, -31.0])
        c = lerp(c0, c1, u)
        return Cam(c, yaw=lerp(14, 0, u), pitch=lerp(3, -6, u), vfov=lerp(50, 58, u))
    u = (t - 36.0) / 4.0
    fx = CROWD["x"][WAKER]
    return Cam((fx + 0.3, lerp(1.45, 1.5, u), lerp(1.3, 1.85, ease(u))), pitch=lerp(2, 5, u), vfov=50)

# ------------------------------------------------------------ palette
def fog_color(t):
    sr = sunrise(t)
    return lerp(np.array([0.085, 0.095, 0.145]), np.array([0.42, 0.30, 0.27]), sr * 0.8)

# ------------------------------------------------------------ sky
def sky_rows(cam, t, ys, glows):
    T = tex("clouds")
    th, tw = T.shape
    hh = cam.horizon - ys                      # px above horizon (rows)
    row = np.clip((1500 - hh * 0.75).astype(int), 0, th - 1)
    kdeg = cam.F * math.pi / 180
    ox = tw / 2 - W / 2 + cam.yaw * kdeg * 0.5 + t * 9 + cam.pos[0] * 3
    cols = (ox + np.arange(W)).astype(int) % tw
    c = T[row][:, cols]
    sr = sunrise(t)
    fl = flash(t)
    v = np.clip(hh / 1500.0, 0, 1)[:, None, None]
    top = lerp(np.array([0.012, 0.016, 0.03]), np.array([0.10, 0.08, 0.16]), sr)
    hor = lerp(np.array([0.07, 0.08, 0.125]), np.array([0.98, 0.58, 0.28]), sr)
    base = lerp(hor, top, v ** 0.7)
    band = np.exp(-(np.clip(hh, -50, None) / 220.0) ** 2)[:, None, None]
    base = base + band * lerp(np.array([0.10, 0.12, 0.21]), np.array([0.5, 0.3, 0.12]), sr)
    light = lerp(np.array([0.24, 0.28, 0.40]), np.array([0.95, 0.58, 0.40]), sr)
    light = light * (0.75 + 0.5 * (1 - v)) + fl * np.array([0.45, 0.5, 0.75])
    Y = ys[:, None].astype(np.float32)
    X = np.arange(W, dtype=np.float32)[None, :]
    add = np.zeros(c.shape + (3,), np.float32)
    for (gx, gy, r, col, a) in glows:
        g = np.exp(-(((X - gx) ** 2 + (Y - gy) ** 2) / (r * r)))
        add += g[..., None] * (np.array(col, np.float32) * a)
    cc = c[..., None]
    out = base * (1 - 0.8 * cc) + cc * (light + add * 2.2) + add * 0.3
    # lit cloud underside darker when sunrise
    return out.astype(np.float32)

def sky_glows(cam, t):
    g = []
    sr = sunrise(t)
    c = cam.cam(cam.pos + SUN_DIR * 1000)
    if c[2] > 0:
        s, _ = cam.scr(c[None])
        sx, sy = s[0]
        g.append((sx, sy, 650, (1.0, 0.62, 0.32), 0.12 + 0.42 * sr + 0.15 * rays(t)))
        g.append((sx, sy, 260, (1.0, 0.85, 0.6), 0.5 * sr))
        brk = win(t, 12.1, 12.9) * (1 - win(t, 13.2, 13.4))
        if brk > 0:
            g.append((sx, sy, 520, (1.0, 0.8, 0.5), 1.6 * brk))
    # cold blue storm glow + magenta haze like the channel look
    g.append((W * 0.25, cam.horizon - 500, 700, (0.25, 0.35, 0.8), 0.25 * (1 - sr)))
    g.append((W * 0.75, cam.horizon - 320, 600, (0.75, 0.25, 0.55), 0.18 * (1 - sr)))
    return g

# ------------------------------------------------------------ city
def build_city():
    rng = np.random.default_rng(5)
    b = []
    x = -400.0
    while x < 400:
        w = rng.uniform(2.5, 8)
        h = rng.uniform(4, 16) * (2.2 if rng.random() < 0.15 else 1.0)
        b.append((x, w, h, rng.integers(1 << 30), rng.uniform(0, 1)))
        x += w + rng.uniform(-2, 3)
    return b

CITY = build_city()
CITY_Z = 260.0

def draw_city(cv, cam, t, fogc, M=lambda P: P, mirror=False):
    sr = sunrise(t)
    col = lerp(np.array([0.022, 0.026, 0.045]), np.array([0.16, 0.09, 0.09]), sr)
    for (x, w, h, seed, ant) in CITY:
        for layer, (zz, k, hm) in enumerate(((CITY_Z * 1.4, 0.55, 1.25), (CITY_Z, 0.0, 1.0))):
            pts = [(x + layer * 7, -1, zz), (x + w + layer * 7, -1, zz), (x + w + layer * 7, -1 + h * hm, zz),
                   (x + layer * 7, -1 + h * hm, zz)]
            pts = [M(np.array(p, float)) for p in pts]
            path = poly_path(cam, pts)
            if path is None:
                continue
            b = path.getBounds()
            if b.right() < 0 or b.left() > W:
                continue
            cc = lerp(col, fogc, k + 0.15)
            cv.drawPath(path, fill_paint(cc))
            if layer == 1 and not mirror:
                # windows
                rng = np.random.default_rng(seed)
                n = int(w * h / 12)
                for _ in range(n):
                    wx = x + rng.uniform(0.5, w - 0.5); wy = -1 + rng.uniform(1, h - 1)
                    s, z = cam.proj(np.array([wx, wy, CITY_Z]))
                    if 0 <= s[0] < W and 0 <= s[1] < H:
                        warm = rng.random() < 0.6
                        cc2 = (0.9, 0.65, 0.35) if warm else (0.55, 0.7, 1.0)
                        cv.drawRect(skia.Rect(s[0], s[1], s[0] + 2.2, s[1] + 2.6), fill_paint(cc2, 0.35 * (1 - sr * 0.7)))
                if ant > 0.6:
                    s, _ = cam.proj(np.array([x + w / 2, -1 + h + 0.3, CITY_Z]))
                    if 0 <= s[0] < W and 0 <= s[1] < H:
                        on = (math.sin(t * 3 + seed % 7) > 0)
                        cv.drawCircle(s[0], s[1], 2.6, fill_paint((1.0, 0.15, 0.2), 0.9 if on else 0.25))
                        if on:
                            glow(cv, s[0], s[1], 14, (1.0, 0.1, 0.15), 0.35)

# ------------------------------------------------------------ belt + stairs
def draw_belt(cv, cam, t, fogc, M=lambda P: P, mirror=False, add=None):
    x0, x1, z0, z1 = BELT["x0"], BELT["x1"], BELT["z0"], BELT["z1"]
    dark = 0.6 if mirror else 1.0
    top = np.array([0.075, 0.08, 0.10]) * dark
    # top face in depth strips (fog)
    if cam.pos[1] > 0 or mirror:
        zs = np.linspace(z0, z1, 14)
        for za, zb in zip(zs[:-1], zs[1:]):
            c, _ = fog_mix(top, (za + zb) / 2 - cam.pos[2], fogc, k=24)
            p = poly_path(cam, [M(np.array(q)) for q in ((x0, 0, za), (x1, 0, za), (x1, 0, zb), (x0, 0, zb))])
            if p:
                cv.drawPath(p, fill_paint(c))
        if not mirror:
            # moving slats
            off = (t * V_BELT) % 0.7
            xs = np.arange(math.floor((cam.pos[0] - 45) / 0.7) * 0.7, x1, 0.7) - off
            for xx in xs:
                if xx < x0:
                    continue
                for za, zb, a in ((z0, z0 + 3, 0.9), (z0 + 3, z0 + 9, 0.6), (z0 + 9, z1, 0.35)):
                    r = seg_screen(cam, M(np.array([xx, 0.0, za])), M(np.array([xx, 0.0, zb])))
                    if r is None:
                        continue
                    s, zz = r
                    c, _ = fog_mix(np.array([0.13, 0.14, 0.18]), zz.mean(), fogc, k=24)
                    cv.drawLine(*s[0], *s[1], stroke_paint(c, max(1.0, 0.03 * cam.F / zz.mean()), a))
    # front face
    front = np.array([0.03, 0.033, 0.045]) * dark
    p = poly_path(cam, [M(np.array(q)) for q in ((x0, -1, z0), (x1, -1, z0), (x1, 0, z0), (x0, 0, z0))])
    if p:
        cv.drawPath(p, fill_paint(front))
    if cam.pos[0] > x1:
        p = poly_path(cam, [M(np.array(q)) for q in ((x1, -1, z0), (x1, -1, z1), (x1, 0, z1), (x1, 0, z0))])
        if p:
            cv.drawPath(p, fill_paint(front * 0.8))
    # edge light + LEDs
    r = seg_screen(cam, M(np.array([max(x0, cam.pos[0] - 60), 0, z0])), M(np.array([x1, 0, z0])))
    if r:
        s, _ = r
        cv.drawLine(*s[0], *s[1], stroke_paint((0.32, 0.36, 0.48), 2.2, 0.5 if mirror else 0.9))
    off = (t * V_BELT) % 1.6
    for xx in np.arange(math.floor((cam.pos[0] - 30) / 1.6) * 1.6, x1 - 0.3, 1.6) - off:
        if xx < x0:
            continue
        a = M(np.array([xx + 0.09, -0.42, z0])); b = M(np.array([xx, -0.5, z0])); c = M(np.array([xx + 0.09, -0.58, z0]))
        sa, za = cam.proj(np.array([a, b, c]))
        if za.min() < NEAR or sa[1, 0] < -20 or sa[1, 0] > W + 20:
            continue
        p = skia.Path(); p.moveTo(*sa[0]); p.lineTo(*sa[1]); p.lineTo(*sa[2])
        k = cam.F / za[1]
        cv.drawPath(p, stroke_paint((1.0, 0.22, 0.28), max(1.0, 0.018 * k), 0.3 if mirror else 0.55))
        if add is not None and not mirror:
            add.append((sa[1, 0], sa[1, 1], 0.25 * k, (1.0, 0.15, 0.2), 0.12))

def draw_stairs(cv, cam, t, fogc, M=lambda P: P, mirror=False):
    sr = sunrise(t)
    dark = 0.6 if mirror else 1.0
    tread = np.array([0.11, 0.115, 0.14]) * dark
    riser = np.array([0.065, 0.07, 0.085]) * dark
    front = np.array([0.04, 0.043, 0.056]) * dark
    warm = np.array([1.0, 0.72, 0.45])
    for k in range(1, NSTEP + 2):
        xa = S0 + (k - 1) * RUN
        xb = S0 + k * RUN if k <= NSTEP else LAND_X1
        ya, yb = -1 + (k - 1) * RISE, -1 + min(k, NSTEP) * RISE
        if cam.pos[0] < xa:
            p = poly_path(cam, [M(np.array(q)) for q in ((xa, ya, STZ0), (xa, yb, STZ0), (xa, yb, STZ1), (xa, ya, STZ1))])
            if p:
                c, _ = fog_mix(riser, cam.pos[2] * -1 + STZ0, fogc)
                cv.drawPath(p, fill_paint(c))
        if cam.pos[1] > yb or mirror:
            p = poly_path(cam, [M(np.array(q)) for q in ((xa, yb, STZ0), (xb, yb, STZ0), (xb, yb, STZ1), (xa, yb, STZ1))])
            if p:
                lit = (k / NSTEP) * (0.25 + 0.6 * sr)
                c, _ = fog_mix(lerp(tread, tread + warm * 0.25, lit), STZ0 - cam.pos[2], fogc)
                cv.drawPath(p, fill_paint(c))
    # front profile
    pts = [(S0, -1, STZ0)]
    for k in range(1, NSTEP + 1):
        pts += [(S0 + (k - 1) * RUN, -1 + k * RISE, STZ0), (S0 + k * RUN, -1 + k * RISE, STZ0)]
    pts += [(LAND_X1, TOP_Y, STZ0), (LAND_X1, -1, STZ0)]
    p = poly_path(cam, [M(np.array(q, float)) for q in pts])
    if p:
        c, _ = fog_mix(front, STZ0 - cam.pos[2], fogc)
        cv.drawPath(p, fill_paint(c))
    if mirror:
        return
    # nosing highlights
    for k in range(1, NSTEP + 1):
        xa = S0 + (k - 1) * RUN; xb = S0 + k * RUN; yb = -1 + k * RISE
        r = seg_screen(cam, np.array([xa, yb, STZ0]), np.array([xb, yb, STZ0]))
        if r:
            s, zz = r
            lit = (k / NSTEP)
            col = lerp(np.array([0.35, 0.4, 0.55]), warm, min(1, lit * (0.4 + sr)))
            cv.drawLine(*s[0], *s[1], stroke_paint(col, max(1.2, 0.02 * cam.F / zz.mean()), 0.75))
    r = seg_screen(cam, np.array([LAND_X0, TOP_Y, STZ0]), np.array([LAND_X1, TOP_Y, STZ0]))
    if r:
        s, zz = r
        cv.drawLine(*s[0], *s[1], stroke_paint(lerp(np.array([0.4, 0.45, 0.6]), warm, 0.5 + 0.5 * sr), 2.0, 0.8))

# ------------------------------------------------------------ rain
RAIN = np.random.default_rng(9).random((1700, 4))

def draw_rain(cv, cam, t, amount):
    if amount <= 0.01:
        return
    n = int(len(RAIN) * amount)
    R = RAIN[:n]
    span = np.array([26.0, 22.0, 30.0])
    base = cam.pos + cam.f * 1.0
    X = cam.pos[0] - 13 + np.mod(R[:, 0] * span[0] - cam.pos[0], span[0])
    Z = cam.pos[2] + 0.8 + np.mod(R[:, 2] * span[2] - cam.pos[2], span[2])
    Y = cam.pos[1] + 11 - np.mod(R[:, 1] * span[1] + t * 15.0, span[1])
    vel = np.array([-1.6, -15.0, 0.0]) * 0.022
    A = np.stack([X, Y, Z], -1)
    sa, za = cam.proj(A)
    sb, zb = cam.proj(A + vel)
    ok = (za > 0.6) & (zb > 0.6)
    paths = [skia.Path() for _ in range(3)]
    for i in np.nonzero(ok)[0]:
        b = 0 if za[i] < 4 else (1 if za[i] < 10 else 2)
        if not (-10 < sa[i, 0] < W + 10):
            continue
        paths[b].moveTo(*sa[i]); paths[b].lineTo(*sb[i])
    col = (0.72, 0.80, 0.95)
    for b, (w, a) in enumerate(((2.6, 0.22), (1.6, 0.28), (1.0, 0.22))):
        cv.drawPath(paths[b], stroke_paint(col, w, a * min(1, amount * 1.2)))

def draw_splashes(cv, cam, t, amount):
    if amount <= 0.05:
        return
    n = int(70 * amount)
    rate = 1 / 0.16
    slot = math.floor(t * rate)
    for i in range(n):
        for sl in (slot, slot - 1):
            h1, h2 = hash01(i, sl, 1), hash01(i, sl, 2)
            age = t - (sl + hash01(i, sl, 3)) / rate
            if not (0 <= age < 0.2):
                continue
            x = cam.pos[0] - 6 + h1 * 12
            z = cam.pos[2] + 1.5 + h2 * 10
            y = 0.0 if (BELT["z0"] <= z <= BELT["z1"] and x < BELT["x1"]) else -1.0
            if y == -1.0 and STZ0 <= z <= STZ1 and x > S0:
                y = g_ground(x)
            r = 0.04 + age * 0.5
            c = cam.cam(np.array([[x - r, y, z], [x + r, y, z], [x, y, z - r], [x, y, z + r]]))
            if c[:, 2].min() < NEAR:
                continue
            s, _ = cam.scr(c)
            rect = skia.Rect(s[0, 0], min(s[2, 1], s[3, 1]), s[1, 0], max(s[2, 1], s[3, 1]))
            cv.drawOval(rect, stroke_paint((0.7, 0.8, 0.95), 1.3, 0.45 * (1 - age / 0.2)))

def draw_bolt(cv, cam, t):
    for tl, xf in LIGHTNING:
        d = t - tl
        if 0 <= d < 0.22:
            rng = np.random.default_rng(int(tl * 100))
            x = W * (0.15 + 0.7 * xf + 0.1 * rng.random()); y = -20
            yend = cam.horizon - 150
            p = skia.Path(); p.moveTo(x, y)
            while y < yend:
                x += rng.uniform(-50, 50); y += rng.uniform(25, 70)
                p.lineTo(x, y)
            a = 1.0 if (d < 0.06 or 0.1 < d < 0.15) else 0.25
            cv.drawPath(p, stroke_paint((0.85, 0.9, 1.0), 3.2, a))
            cv.drawPath(p, stroke_paint((0.5, 0.6, 1.0), 12, 0.25 * a, skia.BlendMode.kPlus))

def draw_rays(cv, cam, t, amt):
    if amt <= 0.01:
        return
    c = cam.cam(cam.pos + SUN_DIR * 1000)
    if c[2] > 0:
        s, _ = cam.scr(c[None]); sx, sy = s[0]
    else:
        sx, sy = W * 1.3, -300
    sr = sunrise(t)
    toward = math.atan2(H * 0.62 - sy, W * 0.45 - sx)
    L = math.hypot(max(sx, W - sx), max(sy, H - sy)) * 1.25
    col = lerp(np.array([1.0, 0.8, 0.55]), np.array([1.0, 0.72, 0.42]), sr)
    for i in range(9):
        ang = toward + math.radians((i - 4) * 7.5 + 2.5 * math.sin(t * 0.4 + i))
        wdt = math.radians(1.6 + 1.6 * hash01(i, 3))
        p = skia.Path(); p.moveTo(sx, sy)
        p.lineTo(sx + L * math.cos(ang - wdt), sy + L * math.sin(ang - wdt))
        p.lineTo(sx + L * math.cos(ang + wdt), sy + L * math.sin(ang + wdt)); p.close()
        a = amt * (0.05 + 0.05 * hash01(i, 7)) * (0.6 + 0.4 * math.sin(t * 0.7 + i * 2))
        sh = skia.GradientShader.MakeRadial((sx, sy), L, [C4(col, a), C4(col, a * 0.55), C4(col, a * 0.22),
                                                          C4(col, a * 0.06), C4(col, 0)], [0, 0.25, 0.5, 0.75, 1])
        pp = skia.Paint(AntiAlias=True, Shader=sh); pp.setBlendMode(skia.BlendMode.kPlus)
        pp.setMaskFilter(skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 18))
        cv.drawPath(p, pp)

# ------------------------------------------------------------ text
FONT_R = skia.Typeface.MakeFromFile(f"{HERE}/fonts/LibreBaskerville%5Bwght%5D.ttf")
FONT_I = skia.Typeface.MakeFromFile(f"{HERE}/fonts/LibreBaskerville-Italic%5Bwght%5D.ttf")

def _weighted(tf, wght):
    try:
        tag = skia.FourByteTag.Make('w', 'g', 'h', 't') if hasattr(skia, "FourByteTag") else None
        coord = skia.FontArguments.VariationPosition.Coordinate(tag, float(wght))
        vp = skia.FontArguments.VariationPosition(skia.FontArguments.VariationPosition.Coordinates([coord]))
        fa = skia.FontArguments(); fa.setVariationDesignPosition(vp)
        return tf.makeClone(fa)
    except Exception:
        return tf

FONT_IB = _weighted(FONT_I, 700)

def draw_text_line(cv, text, tf, size, y, rgb, alpha, rise=0.0):
    if alpha <= 0.003:
        return
    font = skia.Font(tf, size)
    font.setSubpixel(True)
    w = font.measureText(text)
    x = (W - w) / 2
    blob = skia.TextBlob.MakeFromString(text, font)
    sh = skia.Paint(AntiAlias=True, Color4f=C4((0, 0, 0), 0.8 * alpha),
                    MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, size * 0.12))
    cv.drawTextBlob(blob, x, y + rise + size * 0.05, sh)
    cv.drawTextBlob(blob, x, y + rise, skia.Paint(AntiAlias=True, Color4f=C4(rgb, alpha)))

TEXTS = [
    # text, font, size, y, color, t_in, t_out
    ("Everyone is running.", "r", 58, 318, (0.96, 0.96, 0.98), 0.35, 99),
    ("Nobody is moving.", "ib", 74, 410, (1.0, 1.0, 1.0), 5.6, 99),
    ("Step off the loop.", "i", 60, 500, (1.0, 0.80, 0.42), 37.6, 99),
]

def draw_texts(cv, t):
    for text, f, size, y, col, t0, t1 in TEXTS:
        a = win(t, t0, t0 + 0.55) * (1 - win(t, t1, t1 + 0.4))
        tf = {"r": FONT_R, "i": FONT_I, "ib": FONT_IB}[f]
        draw_text_line(cv, text, tf, size, y, col, a, rise=(1 - ease_out(win(t, t0, t0 + 0.7))) * 18)
