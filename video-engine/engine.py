"""StickMax 2.5D stick-figure engine.

Perspective camera, chunky outlined stick figures (FK/IK), and a
storm-night environment with wet reflective ground, rain, city skyline,
bloom and grading. Everything is a pure function of time, so any frame
can be rendered independently (parallel rendering).
"""
import math, os
import numpy as np
import skia
import cv2

W, H = 1080, 1920
HERE = os.path.dirname(os.path.abspath(__file__))

# ----------------------------------------------------------------- utils
def clamp(x, a=0.0, b=1.0):
    return np.minimum(np.maximum(x, a), b)

def sstep(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)

def ease(x):  # smoother step
    x = clamp(x)
    return x * x * x * (x * (x * 6 - 15) + 10)

def ease_out(x):
    x = clamp(x)
    return 1 - (1 - x) ** 3

def ease_in(x):
    x = clamp(x)
    return x ** 3

def lerp(a, b, t):
    return a + (b - a) * t

def win(t, a, b):
    """0 before a, ramps 0..1 across [a,b], 1 after."""
    return sstep((t - a) / (b - a)) if b > a else float(t >= a)

def keys(t, kf, fn=ease):
    """Piecewise interpolation of numpy-able values: kf=[(t,v),...]."""
    if t <= kf[0][0]:
        return np.array(kf[0][1], dtype=float)
    for (t0, v0), (t1, v1) in zip(kf[:-1], kf[1:]):
        if t <= t1:
            u = fn((t - t0) / max(t1 - t0, 1e-9))
            return lerp(np.array(v0, float), np.array(v1, float), u)
    return np.array(kf[-1][1], dtype=float)

def hash01(*a):
    v = math.sin(sum(x * k for x, k in zip(a, (12.9898, 78.233, 37.719, 4.581)))) * 43758.5453
    return v - math.floor(v)

# ---------------------------------------------------------------- camera
class Cam:
    def __init__(self, pos, yaw=0.0, pitch=0.0, vfov=50.0, roll=0.0):
        self.pos = np.array(pos, float)
        self.yaw, self.pitch, self.vfov, self.roll = yaw, pitch, vfov, roll
        y, p = math.radians(yaw), math.radians(pitch)
        self.F = (H / 2) / math.tan(math.radians(vfov) / 2)
        self.f = np.array([math.sin(y) * math.cos(p), math.sin(p), math.cos(y) * math.cos(p)])
        self.r = np.array([math.cos(y), 0.0, -math.sin(y)])
        self.u = np.cross(self.f, self.r)
        self.horizon = H / 2 + self.F * math.tan(p)
        self.cr, self.sr = math.cos(math.radians(roll)), math.sin(math.radians(roll))

    def cam(self, P):
        d = np.asarray(P, float) - self.pos
        return np.stack([d @ self.r, d @ self.u, d @ self.f], -1)

    def scr(self, c):
        z = np.maximum(c[..., 2], 1e-4)
        x = self.F * c[..., 0] / z
        y = self.F * c[..., 1] / z
        if self.roll:
            x, y = x * self.cr - y * self.sr, x * self.sr + y * self.cr
        return np.stack([W / 2 + x, H / 2 - y], -1), z

    def proj(self, P):
        return self.scr(self.cam(P))

NEAR = 0.15

def clip_poly(c):
    """Sutherland–Hodgman clip of camera-space polygon against z>NEAR."""
    out = []
    n = len(c)
    for i in range(n):
        a, b = c[i], c[(i + 1) % n]
        ina, inb = a[2] > NEAR, b[2] > NEAR
        if ina:
            out.append(a)
        if ina != inb:
            t = (NEAR - a[2]) / (b[2] - a[2])
            out.append(a + (b - a) * t)
    return np.array(out) if out else None

def poly_path(cam, pts):
    c = clip_poly(cam.cam(np.array(pts, float)))
    if c is None or len(c) < 3:
        return None
    s, _ = cam.scr(c)
    p = skia.Path()
    p.moveTo(*s[0])
    for q in s[1:]:
        p.lineTo(*q)
    p.close()
    return p

def seg_screen(cam, a, b):
    c = cam.cam(np.array([a, b], float))
    if c[0, 2] <= NEAR and c[1, 2] <= NEAR:
        return None
    if c[0, 2] <= NEAR:
        c[0] = c[0] + (c[1] - c[0]) * (NEAR - c[0, 2]) / (c[1, 2] - c[0, 2])
    if c[1, 2] <= NEAR:
        c[1] = c[1] + (c[0] - c[1]) * (NEAR - c[1, 2]) / (c[0, 2] - c[1, 2])
    s, z = cam.scr(c)
    return s, z

def C4(rgb, a=1.0):
    return skia.Color4f(float(rgb[0]), float(rgb[1]), float(rgb[2]), float(a))

def fill_paint(rgb, a=1.0, blend=None):
    p = skia.Paint(AntiAlias=True, Color4f=C4(rgb, a))
    if blend is not None:
        p.setBlendMode(blend)
    return p

def stroke_paint(rgb, w, a=1.0, blend=None):
    p = skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=float(w),
                   StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join,
                   Color4f=C4(rgb, a))
    if blend is not None:
        p.setBlendMode(blend)
    return p

def glow(canvas, x, y, r, rgb, a):
    """Additive soft radial glow in screen space."""
    if r < 0.5 or a <= 0.002:
        return
    sh = skia.GradientShader.MakeRadial(
        (float(x), float(y)), float(r),
        [C4(rgb, a), C4(rgb, a * 0.35), C4(rgb, 0.0)], [0.0, 0.35, 1.0])
    p = skia.Paint(AntiAlias=True, Shader=sh)
    p.setBlendMode(skia.BlendMode.kPlus)
    canvas.drawCircle(float(x), float(y), float(r), p)

# --------------------------------------------------------------- figures
# segment lengths (world units, figure ~1.8 tall)
LS, UA, FA, TH, SH = 0.50, 0.29, 0.27, 0.42, 0.42
HEAD_R, NECK = 0.20, 0.27
LIMB_W, TORSO_W, OUTL = 0.135, 0.17, 0.034
IDX = dict(P=0, C=1, HD=2, EF=3, HF=4, EN=5, HN=6, KF=7, FF=8, KN=9, FN=10, S=11)

def ddir(a):
    a = np.radians(a)
    return np.stack([np.cos(a), np.sin(a)], -1)

def fk(ang, pel):
    """ang (...,10) absolute segment angles in degrees (0=+x facing, 90=up);
    pel (...,2) pelvis. Returns (...,12,2) joints."""
    ang = np.asarray(ang, float)
    P = np.asarray(pel, float) + np.zeros(ang.shape[:-1] + (2,))
    C = P + LS * ddir(ang[..., 0])
    S = C - 0.07 * ddir(ang[..., 0])
    Hd = C + NECK * ddir(ang[..., 1])
    Ef = S + UA * ddir(ang[..., 2]); Hf = Ef + FA * ddir(ang[..., 3])
    En = S + UA * ddir(ang[..., 4]); Hn = En + FA * ddir(ang[..., 5])
    Kf = P + TH * ddir(ang[..., 6]); Ff = Kf + SH * ddir(ang[..., 7])
    Kn = P + TH * ddir(ang[..., 8]); Fn = Kn + SH * ddir(ang[..., 9])
    return np.stack([P, C, Hd, Ef, Hf, En, Hn, Kf, Ff, Kn, Fn, S], -2)

def pose(lean=0, head=0, sh_f=0, el_f=0, sh_n=0, el_n=0, hip_f=0, kn_f=0, hip_n=0, kn_n=0, rot=0):
    """Intuitive pose -> absolute angles. lean>0 forward; head>0 looks down;
    sh = arm swing forward from hanging; el = elbow bend forward;
    hip = thigh forward from hanging; kn = knee bend; rot = whole-body pitch fwd."""
    spine = 90 - lean
    hd = spine - head
    uaf = -90 - lean + sh_f; faf = uaf + el_f
    uan = -90 - lean + sh_n; fan = uan + el_n
    thf = -90 + hip_f; shf = thf - kn_f
    thn = -90 + hip_n; shn = thn - kn_n
    return np.array([spine, hd, uaf, faf, uan, fan, thf, shf, thn, shn], float) - rot

def _ik(root, tgt, a, b, sign):
    d = tgt - root
    L = np.linalg.norm(d, axis=-1)
    L = np.clip(L, 1e-4, a + b - 1e-3)
    base = np.degrees(np.arctan2(d[..., 1], d[..., 0]))
    cosA = np.clip((a * a + L * L - b * b) / (2 * a * L), -1, 1)
    A = np.degrees(np.arccos(cosA))
    t1 = base + sign * A
    j = root + a * ddir(t1)
    end = root + d / np.maximum(np.linalg.norm(d, axis=-1, keepdims=True), 1e-6) * L[..., None]
    e = end - j
    t2 = np.degrees(np.arctan2(e[..., 1], e[..., 0]))
    return t1, t2

def leg_ik(hip, foot):
    return _ik(hip, foot, TH, SH, +1)      # knee forward

def arm_ik(sh, hand):
    return _ik(sh, hand, UA, FA, -1)       # elbow back/down

def foot_cycle(phi, s, lift, duty=0.6):
    phi = np.mod(phi, 1.0)
    st = phi < duty
    u_st = phi / duty
    u_sw = (phi - duty) / (1 - duty)
    e = sstep(u_sw)
    x = np.where(st, s / 2 - u_st * s, -s / 2 + e * s)
    y = np.where(st, 0.0, lift * np.sin(np.pi * np.clip(u_sw, 0, 1)) ** 1.2)
    return x, y

def walk(phi, s, *, hipH=0.80, lift=0.16, lean=5.0, head=0.0, arms="swing",
         swing=24.0, phone_lower=0.0):
    """Gait angles for phase array phi (cycle = 2 steps). Pelvis at (0,0);
    returns (angles (...,10), pelvis_y_offset (...))."""
    phi = np.asarray(phi, float)
    bob = -0.022 * np.cos(4 * np.pi * phi)
    hy = hipH + bob
    ang = np.zeros(phi.shape + (10,))
    lean = np.broadcast_to(np.asarray(lean, float), phi.shape)
    head = np.broadcast_to(np.asarray(head, float), phi.shape)
    ang[..., 0] = 90 - lean
    ang[..., 1] = ang[..., 0] - head
    hip = np.zeros(phi.shape + (2,))
    for leg, ph in ((1, phi), (0, phi + 0.5)):   # 1 = near, 0 = far
        fx, fy = foot_cycle(ph, s, lift)
        tgt = np.stack([fx, fy - hy], -1)
        t1, t2 = leg_ik(hip, tgt)
        if leg:
            ang[..., 8], ang[..., 9] = t1, t2
        else:
            ang[..., 6], ang[..., 7] = t1, t2
    S = (LS - 0.07) * ddir(ang[..., 0])
    if arms == "phone":
        pl = np.broadcast_to(np.asarray(phone_lower, float), phi.shape)[..., None]
        hn = S + lerp(np.array([0.25, -0.13]), np.array([0.06, -0.50]), pl)
        hf = S + lerp(np.array([0.23, -0.10]), np.array([0.02, -0.50]), pl)
        hn = hn + np.stack([np.zeros_like(bob), -bob * 0.5], -1)
        ang[..., 4], ang[..., 5] = arm_ik(S, hn)
        ang[..., 2], ang[..., 3] = arm_ik(S, hf)
    else:
        sw = np.asarray(swing, float)
        a_n = -sw * np.cos(2 * np.pi * phi)
        ang[..., 4] = -90 - lean + a_n
        ang[..., 5] = ang[..., 4] + 18 + 0.5 * np.maximum(a_n, 0)
        ang[..., 2] = -90 - lean - a_n
        ang[..., 3] = ang[..., 2] + 18 + 0.5 * np.maximum(-a_n, 0)
    return ang, hy

def ground_offset(J, gfun, pad=True):
    """Vertical shift so that the figure rests on gfun(x). J (12,2) world xy."""
    pads = np.full(12, LIMB_W * 0.5)
    pads[IDX["HD"]] = HEAD_R
    pads[IDX["P"]] = TORSO_W * 0.5
    pads[IDX["C"]] = TORSO_W * 0.5
    g = np.array([gfun(x) for x in J[:, 0]])
    return np.max(g - (J[:, 1] - (pads if pad else 0)))

# heart shape (unit, centred)
def heart_path(cx, cy, s):
    p = skia.Path()
    p.moveTo(cx, cy + 0.32 * s)
    p.cubicTo(cx - 0.05 * s, cy + 0.26 * s, cx - 0.52 * s, cy + 0.02 * s, cx - 0.5 * s, cy - 0.2 * s)
    p.cubicTo(cx - 0.48 * s, cy - 0.45 * s, cx - 0.12 * s, cy - 0.5 * s, cx, cy - 0.22 * s)
    p.cubicTo(cx + 0.12 * s, cy - 0.5 * s, cx + 0.48 * s, cy - 0.45 * s, cx + 0.5 * s, cy - 0.2 * s)
    p.cubicTo(cx + 0.52 * s, cy + 0.02 * s, cx + 0.05 * s, cy + 0.26 * s, cx, cy + 0.32 * s)
    p.close()
    return p

class Figure:
    __slots__ = ("J", "x", "y", "z", "face", "body", "outline", "glow", "heart",
                 "heart_glow", "phone", "phone_glow", "scarf", "face_glow", "scale",
                 "warm", "id")

    def __init__(self, J, x, y, z, face=1, body=(0.36, 0.38, 0.44), outline=(0.07, 0.075, 0.1),
                 glow=0.0, heart=None, heart_glow=0.0, phone=0.0, phone_glow=0.0,
                 scarf=None, face_glow=0.0, scale=1.0, warm=0.0, id=0):
        self.J, self.x, self.y, self.z = J, x, y, z
        self.face, self.body, self.outline = face, body, outline
        self.glow, self.heart, self.heart_glow = glow, heart, heart_glow
        self.phone, self.phone_glow, self.scarf = phone, phone_glow, scarf
        self.face_glow, self.scale, self.warm, self.id = face_glow, scale, warm, id

    def world(self, mirror=False):
        j = self.J * self.scale
        X = self.x + self.face * j[:, 0]
        Y = self.y + j[:, 1]
        if mirror:
            Y = -2.0 - Y
        return np.stack([X, Y, np.full_like(X, self.z)], -1)


SCARF_RED = np.array([0.86, 0.06, 0.10])
PHONE_CYAN = np.array([0.45, 0.80, 1.0])
HEART_RED = np.array([1.0, 0.10, 0.16])


def fog_mix(rgb, dist, fogc, k=26.0, start=4.0):
    f = 1 - math.exp(-max(dist - start, 0) / k)
    return lerp(np.asarray(rgb, float), np.asarray(fogc, float), min(f, 0.92)), f


def draw_figure(cv, cam, fg, fogc, mirror=False, simple_px=7.0, add=None):
    """Draw one chunky outlined stick figure. add: list collecting additive glows."""
    Pw = fg.world(mirror)
    s2, z = cam.proj(Pw)
    if np.any(z < NEAR):
        return
    zc = z[0]
    k = cam.F / zc * fg.scale              # px per world unit
    xs, ys = s2[:, 0], s2[:, 1]
    if xs.max() < -60 or xs.min() > W + 60 or ys.max() < -60 or ys.min() > H + 60:
        return
    body, fogf = fog_mix(fg.body, zc, fogc)
    outl, _ = fog_mix(fg.outline, zc, fogc)
    far = body * 0.70 + outl * 0.30 * 0 if True else body
    far = lerp(body * 0.72, np.asarray(fogc), fogf * 0.5)
    P = lambda n: s2[IDX[n]]

    if k < simple_px:   # tiny figure: single thin path
        p = skia.Path()
        for a, b in (("P", "C"), ("S", "EF"), ("EF", "HF"), ("S", "EN"), ("EN", "HN"),
                     ("P", "KF"), ("KF", "FF"), ("P", "KN"), ("KN", "FN")):
            p.moveTo(*P(a)); p.lineTo(*P(b))
        cv.drawPath(p, stroke_paint(body, max(LIMB_W * k, 0.7)))
        cv.drawCircle(*P("HD"), max(HEAD_R * k, 0.8), fill_paint(body))
        if fg.face_glow > 0 and add is not None and not mirror:
            hx, hy = P("HD")
            add.append((hx + fg.face * HEAD_R * k * 0.8, hy + HEAD_R * k * 0.6, max(k * 0.5, 2.5),
                        PHONE_CYAN, 0.16 * fg.face_glow * (1 - fogf * 0.7)))
        return

    lw, tw, ow = LIMB_W * k, TORSO_W * k, OUTL * k
    hr = HEAD_R * k

    def limb(chain, col, width):
        p = skia.Path()
        p.moveTo(*P(chain[0]))
        for n in chain[1:]:
            p.lineTo(*P(n))
        cv.drawPath(p, stroke_paint(outl, width + 2 * ow))
        cv.drawPath(p, stroke_paint(col, width))

    # far limbs
    limb(("S", "EF", "HF"), far, lw)
    limb(("P", "KF", "FF"), far, lw)
    # scarf tails behind body
    if fg.scarf is not None:
        draw_scarf(cv, cam, fg, mirror, k, fogc, behind=True)
    # torso
    limb(("P", "C"), body, tw)
    # head with shading
    hx, hy = P("HD")
    cv.drawCircle(hx, hy, hr + ow, fill_paint(outl))
    hl = lerp(body, np.ones(3), 0.25)
    sh = skia.GradientShader.MakeRadial((hx - 0.35 * hr * fg.face, hy - 0.4 * hr), hr * 1.5,
                                        [C4(hl), C4(body), C4(body * 0.78)], [0, 0.55, 1])
    cv.drawCircle(hx, hy, hr, skia.Paint(AntiAlias=True, Shader=sh))
    # near leg + arm
    limb(("P", "KN", "FN"), body, lw)
    if fg.scarf is not None:
        draw_scarf(cv, cam, fg, mirror, k, fogc, behind=False)
    # heart on chest
    if fg.heart is not None:
        c = Pw[IDX["P"]] + (Pw[IDX["C"]] - Pw[IDX["P"]]) * 0.78
        c = c + np.array([fg.face * 0.035, 0, 0])
        cs, _ = cam.proj(c)
        hs = 0.2 * k
        hp = heart_path(cs[0], cs[1], hs)
        col = lerp(np.array([0.05, 0.05, 0.07]), HEART_RED, fg.heart_glow)
        if fg.heart_glow > 0.05:
            cv.drawPath(hp, fill_paint(col * 0.6))
            hp2 = heart_path(cs[0] - hs * 0.04, cs[1] - hs * 0.06, hs * 0.86)
            g = skia.GradientShader.MakeRadial((cs[0] - hs * 0.15, cs[1] - hs * 0.2), hs * 0.7,
                                               [C4(lerp(col, np.ones(3), 0.55)), C4(col)], [0, 1])
            cv.drawPath(hp2, skia.Paint(AntiAlias=True, Shader=g))
            if add is not None:
                a = fg.heart_glow * (0.5 if mirror else 1.0)
                add.append((cs[0], cs[1], hs * 2.6, HEART_RED, 0.6 * a))
                add.append((cs[0], cs[1], hs * 7.0, np.array([1.0, 0.2, 0.35]), 0.15 * a))
        else:
            cv.drawPath(hp, fill_paint(col))
    limb(("S", "EN", "HN"), body, lw)
    # phone
    if fg.phone > 0.01:
        hn = Pw[IDX["HN"]]
        ps, _ = cam.proj(hn + np.array([fg.face * 0.03, 0.03, -0.01]))
        pw_, ph_ = 0.07 * k, 0.12 * k
        cv.save()
        cv.translate(ps[0], ps[1])
        cv.rotate(-25 * fg.face)
        cv.drawRoundRect(skia.Rect(-pw_ / 2, -ph_ / 2, pw_ / 2, ph_ / 2), pw_ * 0.2, pw_ * 0.2,
                         fill_paint((0.02, 0.02, 0.03), fg.phone))
        if fg.phone_glow > 0:
            cv.drawRoundRect(skia.Rect(-pw_ / 2 + 1, -ph_ / 2 + 1, pw_ / 2 - 1, ph_ / 2 - 1),
                             pw_ * 0.15, pw_ * 0.15,
                             fill_paint(lerp(np.array([0.05, 0.05, 0.06]), PHONE_CYAN, fg.phone_glow),
                                        fg.phone))
        cv.restore()
        if add is not None and fg.phone_glow > 0 and not mirror:
            add.append((ps[0], ps[1], 0.32 * k, PHONE_CYAN, 0.09 * fg.phone_glow * (1 - fogf)))
    if fg.face_glow > 0 and not mirror:
        # cyan screen light on the lower face
        p = skia.Path()
        p.addCircle(hx, hy, hr)
        cv.save()
        cv.clipPath(p, doAntiAlias=True)
        g = skia.GradientShader.MakeRadial((hx + fg.face * hr * 0.9, hy + hr * 0.9), hr * 1.3,
                                           [C4(PHONE_CYAN, 0.45 * fg.face_glow), C4(PHONE_CYAN, 0.0)], [0, 1])
        gp = skia.Paint(AntiAlias=True, Shader=g)
        gp.setBlendMode(skia.BlendMode.kPlus)
        cv.drawCircle(hx, hy, hr, gp)
        cv.restore()
    if fg.warm > 0 and not mirror:
        p = skia.Path(); p.addCircle(hx, hy, hr)
        cv.save(); cv.clipPath(p, doAntiAlias=True)
        g = skia.GradientShader.MakeRadial((hx + hr * 0.6, hy - hr * 0.6), hr * 1.6,
                                           [C4((1.0, 0.7, 0.35), 0.8 * fg.warm), C4((1.0, 0.6, 0.3), 0)], [0, 1])
        gp = skia.Paint(AntiAlias=True, Shader=g); gp.setBlendMode(skia.BlendMode.kPlus)
        cv.drawCircle(hx, hy, hr, gp); cv.restore()
    if fg.glow > 0 and add is not None:
        a = fg.glow * (0.4 if mirror else 1.0)
        add.append((hx, hy, hr * 4, np.array([0.8, 0.85, 1.0]), 0.12 * a))
        c = s2[IDX["P"]] * 0.5 + s2[IDX["C"]] * 0.5
        add.append((c[0], c[1], hr * 7, np.array([0.7, 0.75, 1.0]), 0.07 * a))


def draw_scarf(cv, cam, fg, mirror, k, fogc, behind):
    """fg.scarf = dict(tails=[(N,2) local pts relative to neck], wrap=True)."""
    Pw = fg.world(mirror)
    neck = Pw[IDX["C"]] + (Pw[IDX["HD"]] - Pw[IDX["C"]]) * 0.32
    red, _ = fog_mix(SCARF_RED, cam.cam(neck)[2], fogc)
    dark = red * 0.55
    if behind:
        for ti, tail in enumerate(fg.scarf["tails"]):
            pts = []
            for (dx, dy) in tail:
                q = neck + np.array([fg.face * dx * fg.scale, (-dy if mirror else dy) * fg.scale, 0.0])
                pts.append(q)
            s, _ = cam.proj(np.array(pts))
            n = len(s)
            # ribbon polygon with taper
            w0 = 0.095 * k
            left, right = [], []
            for i in range(n):
                a = s[max(i - 1, 0)]; b = s[min(i + 1, n - 1)]
                d = b - a; L = math.hypot(*d) + 1e-6
                nx, ny = -d[1] / L, d[0] / L
                w = w0 * (1 - 0.55 * i / (n - 1)) * (0.8 if ti else 1.0)
                left.append((s[i][0] + nx * w / 2, s[i][1] + ny * w / 2))
                right.append((s[i][0] - nx * w / 2, s[i][1] - ny * w / 2))
            p = skia.Path()
            p.moveTo(*left[0])
            for q in left[1:]:
                p.lineTo(*q)
            for q in reversed(right):
                p.lineTo(*q)
            p.close()
            cv.drawPath(p, stroke_paint(dark * 0.6, 0.02 * k))
            cv.drawPath(p, fill_paint(red * (0.82 if ti else 1.0)))
    else:
        # band around the neck, just under the head
        hd = Pw[IDX["HD"]]
        c = Pw[IDX["C"]]
        pv = Pw[IDX["P"]]
        ax = (c - pv) / (np.linalg.norm(c - pv) + 1e-6)
        perp = np.array([ax[1], -ax[0], 0.0])
        m = c + (hd - c) * 0.12 - ax * 0.01
        a = m + perp * 0.14; b = m - perp * 0.14
        s, _ = cam.proj(np.array([a, b]))
        cv.drawPath(_capsule(s[0], s[1]), stroke_paint(dark * 0.6, 0.13 * k))
        cv.drawPath(_capsule(s[0], s[1]), stroke_paint(red, 0.095 * k))
        cv.drawLine(*(s[0] * 0.8 + s[1] * 0.2), *(s[0] * 0.2 + s[1] * 0.8),
                    stroke_paint(lerp(red, np.ones(3), 0.35), 0.022 * k, 0.55))


def _capsule(a, b):
    p = skia.Path()
    p.moveTo(*a)
    p.lineTo(*b)
    return p


# ------------------------------------------------------------ textures
def fbm(h, w, seed, octaves=6, base=4):
    rng = np.random.default_rng(seed)
    out = np.zeros((h, w), np.float32)
    amp, tot = 1.0, 0.0
    for o in range(octaves):
        n = base * 2 ** o
        g = rng.random((max(2, int(n * h / w)) + 1, n + 1)).astype(np.float32)
        out += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        tot += amp
        amp *= 0.5
    out /= tot
    return out

_TEX = {}

def tex(name):
    if name in _TEX:
        return _TEX[name]
    cache = os.path.join(HERE, ".cache")
    os.makedirs(cache, exist_ok=True)
    fn = os.path.join(cache, name + ".npy")
    if os.path.exists(fn):
        _TEX[name] = np.load(fn)
        return _TEX[name]
    if name == "clouds":
        a = fbm(1800, 3200, 7, octaves=7, base=3)
        b = fbm(1800, 3200, 11, octaves=5, base=6)
        c = np.clip((a - 0.38) * 2.6, 0, 1) ** 1.3
        c = c * (0.65 + 0.35 * b)
        t = c.astype(np.float32)
    elif name == "ripple":
        t = fbm(512, 512, 3, octaves=4, base=8).astype(np.float32)
    _TEX[name] = t
    np.save(fn, t)
    return t
