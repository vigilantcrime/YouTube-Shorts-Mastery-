"""Character motion system (pure numpy, Z-up, metres).

Every controller is a keyed track sampled with monotone cubic interpolation
(no overshoot, like Blender's auto-clamped Bezier).  Feet and hands are IK
targets in world space; knees/elbows come from an exact analytic two-bone
solver with pole vectors, so planted feet never slide and limbs never
stretch.  An automatic hip drop keeps every leg inside its reach.
"""
import math
import numpy as np
from scipy.interpolate import PchipInterpolator

FPS = 30

# proportions (figure ~1.85 m)
LS = 0.52            # pelvis -> chest
NECK = 0.25          # chest -> head centre
HEAD_R = 0.2
UA, FA = 0.30, 0.28  # upper arm, forearm
TH, SH = 0.44, 0.43  # thigh, shin
ANK = 0.065          # ankle height above ground
HIP_W = 0.085
SHO_W = 0.11
STAND_H = ANK + (TH + SH) * 0.985   # pelvis height when standing straight
R_TORSO, R_NECK, R_UA, R_FA, R_HAND = 0.088, 0.055, 0.06, 0.054, 0.064
R_TH, R_SH = 0.07, 0.062


def sstep(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def ease(x):
    x = np.clip(x, 0, 1)
    return x * x * x * (x * (6 * x - 15) + 10)


def unit(v):
    n = np.linalg.norm(v, axis=-1, keepdims=True)
    return v / np.maximum(n, 1e-9)


class Track:
    """Keyed channel (scalar or vector).  Keys at times (s)."""

    def __init__(self, default):
        self.default = np.atleast_1d(np.asarray(default, float))
        self.k = {}

    def key(self, t, v):
        self.k[round(float(t), 5)] = np.atleast_1d(np.asarray(v, float))
        return self

    def dense(self, ts, vs):
        for t, v in zip(ts, vs):
            self.key(t, v)

    def clear(self, t0, t1):
        for t in [t for t in self.k if t0 <= t <= t1]:
            del self.k[t]

    def sample(self, ts):
        ts = np.asarray(ts, float)
        if not self.k:
            return np.broadcast_to(self.default, ts.shape + self.default.shape).copy()
        tk = np.array(sorted(self.k))
        vk = np.array([self.k[t] for t in tk])
        if len(tk) == 1:
            return np.broadcast_to(vk[0], ts.shape + vk[0].shape).copy()
        f = PchipInterpolator(tk, vk, axis=0, extrapolate=False)
        out = f(np.clip(ts, tk[0], tk[-1]))
        return out

    def at(self, t):
        return self.sample(np.array([t]))[0]


def rot_axis(v, axis, ang):
    """Rodrigues rotation of vectors v (...,3) about unit axis (...,3) by ang (rad)."""
    c, s = np.cos(ang)[..., None], np.sin(ang)[..., None]
    return v * c + np.cross(axis, v) * s + axis * np.sum(axis * v, -1, keepdims=True) * (1 - c)


def two_bone(root, tgt, a, b, pole):
    """Exact 2-bone IK. Returns (joint, end, reach_ratio)."""
    d = tgt - root
    L = np.linalg.norm(d, axis=-1)
    ratio = L / (a + b)
    Lc = np.clip(L, abs(a - b) + 1e-4, a + b - 1e-5)
    dh = unit(d)
    p = pole - np.sum(pole * dh, -1, keepdims=True) * dh
    p = unit(p)
    cosA = np.clip((a * a + Lc * Lc - b * b) / (2 * a * Lc), -1, 1)
    sinA = np.sqrt(1 - cosA ** 2)
    joint = root + a * (cosA[..., None] * dh + sinA[..., None] * p)
    end = root + dh * Lc[..., None]
    return joint, end, ratio


class Character:
    def __init__(self, name, x, y, yaw_deg, ground=0.15, dur=30.0):
        self.name = name
        self.dur = dur
        g = ground
        yaw = math.radians(yaw_deg)
        f = np.array([math.cos(yaw), math.sin(yaw), 0])
        l = np.array([-math.sin(yaw), math.cos(yaw), 0])
        self.T = dict(
            root=Track([x, y]),                    # pelvis ground position
            yaw=Track(yaw_deg),                    # heading (deg)
            ground=Track(g),                       # ground height under pelvis
            hip_h=Track(STAND_H),                  # pelvis height over ground
            hip_off=Track([0, 0, 0]),              # pelvis offset (fwd, left, up) in heading frame
            lean=Track(2.0),                       # spine pitch fwd (deg)
            side=Track(0.0),                       # spine roll (deg, + = toward left)
            twist=Track(0.0),                      # chest yaw rel. heading (deg)
            head_p=Track(0.0), head_y=Track(0.0), head_r=Track(0.0),   # deg; p + = look down
            footL=Track(np.r_[[x, y] + l[:2] * 0.1, g + ANK]),
            footR=Track(np.r_[[x, y] - l[:2] * 0.1, g + ANK]),
            fyawL=Track(yaw_deg), fyawR=Track(yaw_deg),
            fpitchL=Track(0.0), fpitchR=Track(0.0),
            handL=Track([0.02, 0.17, -0.56]),     # local (fwd,left,up) from shoulder centre
            handR=Track([0.02, -0.17, -0.56]),
            handLw=Track([0, 0, 0]), handRw=Track([0, 0, 0]),   # world targets
            wL=Track(0.0), wR=Track(0.0),         # 0 = local, 1 = world
            elbowL=Track([-0.35, 0.6, -0.7]), elbowR=Track([-0.35, -0.6, -0.7]),  # pole (fwd,left,up)
            breathe=Track(1.0),
        )
        self.events = []

    # ------------------------------------------------------------ authoring
    def key(self, t, **kw):
        for k, v in kw.items():
            self.T[k].key(t, v)
        return self

    def hold(self, t0, t1, *names):
        for n in names:
            v = self.T[n].at(t0)
            self.T[n].key(t0, v)
            self.T[n].key(t1, v)

    def feet_at(self, t, x, y, yaw_deg, width=0.1, g=None):
        g = self.T["ground"].at(t)[0] if g is None else g
        yaw = math.radians(yaw_deg)
        l = np.array([-math.sin(yaw), math.cos(yaw)])
        self.key(t, footL=np.r_[np.array([x, y]) + l * width, g + ANK],
                 footR=np.r_[np.array([x, y]) - l * width, g + ANK], fyawL=yaw_deg, fyawR=yaw_deg)

    def walk(self, t0, t1, pts, step=0.62, lift=0.11, first="R", g=None, settle=0.35,
             arm_swing=22.0, lean=5.0, path_yaw=True, end_yaw=None, speed_curve=None, face=None):
        """Walk along polyline pts [(x,y),...] from t0 to t1, landing feet together."""
        pts = np.asarray(pts, float)
        seg = np.diff(pts, axis=0)
        sl = np.linalg.norm(seg, axis=1)
        cum = np.r_[0, np.cumsum(sl)]
        D = cum[-1]
        # smooth the polyline corners for heading
        def P(s):
            s = np.clip(s, 0, D)
            i = np.clip(np.searchsorted(cum, s, side="right") - 1, 0, len(sl) - 1)
            u = (s - cum[i]) / sl[i]
            return pts[i] + seg[i] * u[..., None]

        def heading(s, w=0.35):
            if face is not None:
                return np.full(np.shape(s), float(face))
            a = P(s - w); b = P(s + w)
            d = b - a
            return np.degrees(np.arctan2(d[..., 1], d[..., 0]))

        g = self.T["ground"].at(t0)[0] if g is None else g
        N = max(1, int(round(D / step)))
        L = D / N
        T = t1 - t0
        # progress s(t): ease in/out
        dt = 1 / FPS
        ts = np.arange(t0, t1 + 1e-6, dt)
        u = (ts - t0) / T
        acc = min(0.25, 0.9 / max(T, 0.1))
        prof = np.where(u < acc, u * u / (2 * acc * (1 - acc)),
                        np.where(u > 1 - acc, 1 - (1 - u) ** 2 / (2 * acc * (1 - acc)),
                                 (u - acc / 2) / (1 - acc)))
        if speed_curve is not None:
            prof = speed_curve(u)
        s_t = prof * D
        inv = lambda s: np.interp(s, s_t, ts)
        # step plan: plants s_i, i = 1..N, then closing step at D
        plants = []
        side = first
        for i in range(1, N + 1):
            plants.append((side, i * L, inv(i * L - L * 0.5) if i > 1 else inv(L * 0.42)))
            side = "L" if side == "R" else "R"
        plants.append((side, D, t1 - settle * 0.5))
        h0 = self.T["hip_h"].at(t0)[0]
        # feet trajectories
        cur = {"L": self.T["footL"].at(t0).copy(), "R": self.T["footR"].at(t0).copy()}
        cury = {"L": self.T["fyawL"].at(t0)[0], "R": self.T["fyawR"].at(t0)[0]}
        last_land = t0
        for k, (sd, s, tl) in enumerate(plants):
            yawd = heading(np.array(s))[()] if path_yaw else cury[sd]
            # both feet that finish at the end point take the final facing
            # (otherwise a sidestep walk leaves the feet crossed)
            if end_yaw is not None and (k == len(plants) - 1 or s >= D - 1e-6):
                yawd = end_yaw
            ya = math.radians(yawd)
            lv = np.array([-math.sin(ya), math.cos(ya)])
            off = 0.1 if sd == "L" else -0.1
            tgt = np.r_[P(np.array(s)) + lv * off, g + ANK]
            lift_t = last_land + (0.06 if k > 0 else 0.02)
            if k == 0:
                lift_t = t0 + 0.02
            land_t = max(tl, lift_t + 0.22)
            src = cur[sd]
            n = max(3, int((land_t - lift_t) * FPS))
            tt = np.linspace(lift_t, land_t, n + 1)
            uu = (tt - lift_t) / (land_t - lift_t)
            # heel-off: lift ~2 cm before travelling, touch down vertically
            hz = sstep(np.clip((uu - 0.06) / 0.84, 0, 1) ** 0.9)
            pos = src[None] + (tgt - src)[None] * hz[:, None]
            dist = np.linalg.norm(tgt[:2] - src[:2])
            h = lift * min(1.0, dist / 0.5 + 0.25) * np.sin(np.pi * np.clip(uu, 0, 1) ** 0.8) ** 1.3
            pos[:, 2] += h
            fy = cury[sd] + ((yawd - cury[sd] + 180) % 360 - 180) * sstep(uu)
            fp = -18 * np.exp(-((uu - 0.12) / 0.12) ** 2) * min(1, dist / 0.4) + 12 * np.exp(-((uu - 0.9) / 0.1) ** 2) * min(1, dist / 0.4)
            nm = "footL" if sd == "L" else "footR"
            self.T[nm].clear(lift_t, land_t)
            self.T["fyaw" + sd].clear(lift_t, land_t)
            self.T["fpitch" + sd].clear(lift_t, land_t)
            self.T[nm].dense(tt, pos)
            self.T["fyaw" + sd].dense(tt, fy)
            self.T["fpitch" + sd].dense(tt, fp)
            self.T[nm].key(land_t + 0.05, tgt)
            self.T["fpitch" + sd].key(land_t + 0.05, 0.0)
            cur[sd] = tgt
            cury[sd] = float(np.atleast_1d(fy)[-1])      # unwrapped: a planted foot never spins the long way round
            last_land = land_t
        lands = np.array([p[2] for p in plants])
        # pelvis / root / heading / bob / sway
        root = P(s_t)
        for nm in ("root", "yaw", "hip_h", "hip_off", "lean", "handL", "handR", "twist", "side"):
            self.T[nm].clear(t0 + 1e-4, t1 - 1e-4)
        yaws = heading(s_t)
        if end_yaw is not None:
            w = sstep((ts - (t1 - 0.5)) / 0.5)
            yaws = yaws + ((end_yaw - yaws + 180) % 360 - 180) * w
        yaws = np.unwrap(np.radians(yaws))
        yaws = np.degrees(yaws)
        start_y = self.T["yaw"].at(t0)[0]
        yaws = yaws + np.round((start_y - yaws[0]) / 360) * 360
        # blend in heading from start
        w0 = sstep((ts - t0) / 0.35)
        yaws = start_y + (yaws - start_y) * w0
        speed = np.gradient(s_t, ts)
        vel = np.clip(speed / 1.2, 0, 1.2)
        # phase between landings (0 at landing)
        ph = np.zeros_like(ts)
        for i in range(len(lands)):
            a = lands[i - 1] if i > 0 else t0
            b = lands[i]
            m = (ts >= a) & (ts < b)
            ph[m] = (ts[m] - a) / max(b - a, 1e-3)
        bob = -0.03 * np.cos(2 * np.pi * ph) * vel - 0.035 * vel
        # which foot is stance -> sway sign
        stance_side = np.ones_like(ts)
        for i, (sd, s, tl) in enumerate(plants):
            stance_side[ts >= tl] = 1 if sd == "L" else -1
        sway = 0.018 * stance_side * np.sin(np.pi * ph) * vel
        self.T["root"].dense(ts, root)
        self.T["yaw"].dense(ts, yaws)
        self.T["hip_h"].dense(ts, h0 + bob)
        self.T["hip_off"].dense(ts, np.stack([0.02 * vel, sway, np.zeros_like(ts)], -1))
        self.T["lean"].dense(ts, 2 + (lean - 2) * vel)
        self.T["side"].dense(ts, -2.0 * stance_side * np.sin(np.pi * ph) * vel)
        # arm swing: continuous gait phase, opposite arm to the swinging leg
        phi = np.interp(ts, np.r_[t0, lands], np.arange(len(lands) + 1))
        s1 = 1.0 if plants[0][0] == "R" else -1.0
        sw = s1 * np.cos(np.pi * (phi - 1)) * np.clip(vel, 0, 1)
        self.T["twist"].dense(ts, -5 * sw)
        for nm, sgn, lat in (("handL", 1, 0.17), ("handR", -1, -0.17)):
            ang = np.radians(arm_swing) * sw * sgn
            r = 0.56 - 0.07 * np.maximum(np.sin(ang), 0)
            hand = np.stack([0.03 + r * np.sin(ang), np.full_like(ts, lat), -r * np.cos(ang)], -1)
            self.T[nm].dense(ts, hand)
        # keep end values steady
        for nm in ("root", "yaw", "hip_h", "hip_off", "lean", "handL", "handR", "twist", "side"):
            self.T[nm].key(t1 + settle, self.T[nm].at(t1))
        self.events += [("step", float(tl), sd) for sd, s, tl in plants]
        return t1

    # ------------------------------------------------------------ evaluation
    def evaluate(self, ts):
        T = {k: v.sample(ts) for k, v in self.T.items()}
        n = len(ts)
        yaw = np.radians(T["yaw"][:, 0])
        f = np.stack([np.cos(yaw), np.sin(yaw), np.zeros(n)], -1)
        l = np.stack([-np.sin(yaw), np.cos(yaw), np.zeros(n)], -1)
        u = np.tile([0.0, 0, 1], (n, 1))
        ho = T["hip_off"]
        # idle breathing + micro sway (moving hold)
        br = T["breathe"][:, 0]
        bph = 2 * np.pi * ts / 3.6
        breath = np.sin(bph) * br
        P = np.c_[T["root"], T["ground"][:, 0] + T["hip_h"][:, 0]] + f * ho[:, :1] + l * ho[:, 1:2] + u * ho[:, 2:3]
        P[:, 2] += 0.004 * breath
        res = self._solve(ts, T, P, f, l, u, breath)
        # automatic hip drop to keep legs in reach
        need = np.zeros(n)
        for side in ("L", "R"):
            hip = res["hip" + side]
            F = T["foot" + side]
            d = F - hip
            horiz = np.linalg.norm(d[:, :2], axis=1)
            Lmax = (TH + SH) * 0.992
            dz_ok = np.sqrt(np.maximum(Lmax ** 2 - horiz ** 2, 0))
            cur = hip[:, 2] - F[:, 2]
            need = np.maximum(need, cur - dz_ok)
        if need.max() > 1e-6:
            from scipy.ndimage import maximum_filter1d, gaussian_filter1d
            nd = gaussian_filter1d(maximum_filter1d(need, 7), 1.5)
            nd = np.maximum(nd, need)
            P = P.copy()
            P[:, 2] -= nd
            res = self._solve(ts, T, P, f, l, u, breath)
        self._calm_joints(res)
        res["T"] = T
        res["f"], res["l"] = f, l
        return res

    @staticmethod
    def _calm_joints(res, limit=0.045, sigma=2.2):
        """Elbows/knees whose swivel snaps (pole vector crossing the limb) are eased
        round over several frames.  Hands, feet and limb lengths stay exact: the joint
        only moves on its own circle about the root-tip axis."""
        from scipy.ndimage import gaussian_filter1d, maximum_filter1d
        for sd in "LR":
            for rt, jt, tip, a in (("sho", "elbow", "hand", UA), ("hip", "knee", "ankle", TH)):
                R0, J, E = res[rt + sd], res[jt + sd].copy(), res[tip + sd]
                if len(J) < 9:
                    continue
                dh = unit(E - R0)
                along = np.sum((J - R0) * dh, -1, keepdims=True)
                C0 = R0 + dh * along
                h = np.linalg.norm(J - C0, axis=-1, keepdims=True)
                p = unit(J - C0)
                for _ in range(6):
                    K = C0 + p * h - R0
                    acc = np.zeros(len(K)); acc[1:-1] = np.linalg.norm(K[2:] - 2 * K[1:-1] + K[:-2], axis=1)
                    hot = acc > limit
                    if not hot.any():
                        break
                    w = gaussian_filter1d(maximum_filter1d(hot.astype(float), 9), 1.5)[:, None]
                    q = gaussian_filter1d(p, sigma, axis=0)
                    q = q - np.sum(q * dh, -1, keepdims=True) * dh
                    ok = np.linalg.norm(q, axis=-1, keepdims=True) > 0.05
                    p = unit(np.where(ok, p * (1 - w) + unit(q) * w, p))
                    p = unit(p - np.sum(p * dh, -1, keepdims=True) * dh)
                res[jt + sd] = C0 + p * h

    def _solve(self, ts, T, P, f, l, u, breath):
        n = len(ts)
        lean = np.radians(T["lean"][:, 0]) + np.radians(0.6) * breath
        side = np.radians(T["side"][:, 0])
        tw = np.radians(T["twist"][:, 0])
        sp = rot_axis(u, l, lean)            # pitch forward about left axis
        sp = rot_axis(sp, f, -side)
        fb = rot_axis(f, u, tw)              # chest forward (twisted)
        fb = unit(fb - np.sum(fb * sp, -1, keepdims=True) * sp)
        lb = np.cross(sp, fb)
        C = P + sp * LS
        S = C - sp * 0.06
        # head
        hp, hy, hr = (np.radians(T[k][:, 0]) for k in ("head_p", "head_y", "head_r"))
        hu = rot_axis(sp, lb, hp * 0.35)
        hf = rot_axis(fb, sp, hy)
        hf = rot_axis(hf, lb, hp)
        hu = rot_axis(hu, unit(hf), -hr)
        H = C + unit(hu) * NECK
        # legs
        lp = np.cross(u, l)   # level forward from pelvis heading
        res = {}
        for sd, sg in (("L", 1), ("R", -1)):
            hip = P + l * (HIP_W * sg)
            F = T["foot" + sd]
            fy = np.radians(T["fyaw" + sd][:, 0])
            ff = np.stack([np.cos(fy), np.sin(fy), np.zeros(n)], -1)
            pole = unit(ff * 0.7 + f * 0.6 + l * (0.12 * sg + T["ko" + sd][:, :1] if "ko" + sd in T else 0.12 * sg))
            K, Fe, rr = two_bone(hip, F, TH, SH, pole)
            res["hip" + sd], res["knee" + sd], res["ankle" + sd], res["legreach" + sd] = hip, K, Fe, rr
            res["ffwd" + sd] = ff
            # arms
            sh = S + lb * (SHO_W * sg)
            loc = T["hand" + sd]
            hand_local = S + fb * loc[:, :1] + lb * loc[:, 1:2] + sp * loc[:, 2:3]
            w = np.clip(T["w" + sd][:, :1], 0, 1)
            tgt = hand_local * (1 - w) + T["hand" + sd + "w"] * w
            ep = T["elbow" + sd]
            pole_a = unit(fb * ep[:, :1] + lb * ep[:, 1:2] + sp * ep[:, 2:3])
            E, Hn, ar = two_bone(sh, tgt, UA, FA, pole_a)
            res["sho" + sd], res["elbow" + sd], res["hand" + sd], res["armreach" + sd] = sh, E, Hn, ar
            res["handtgt" + sd] = tgt
        res.update(P=P, C=C, S=S, H=H, sp=sp, fb=fb, lb=lb, hf=unit(hf), hu=unit(hu))
        return res


def qa(ch, res, ts, ground_fn=None):
    """Glitch report: foot slide while planted, ground penetration, reach."""
    rep = []
    for sd in ("L", "R"):
        A = res["ankle" + sd]
        tgt = res["T"]["foot" + sd]
        err = np.linalg.norm(A - tgt, axis=1)
        if err.max() > 1e-3:
            i = int(err.argmax())
            rep.append(f"{ch.name} foot{sd} misses target by {err.max()*100:.1f}cm at t={ts[i]:.2f}")
        g = res["T"]["ground"][:, 0] if ground_fn is None else ground_fn(A[:, 0], A[:, 1])
        pen = (g + ANK - 0.002) - A[:, 2]
        if pen.max() > 0.002:
            i = int(pen.argmax())
            rep.append(f"{ch.name} foot{sd} below ground {pen.max()*100:.1f}cm at t={ts[i]:.2f}")
        planted = A[:, 2] < (g + ANK + 0.003)
        v = np.r_[0, np.linalg.norm(np.diff(A[:, :2], axis=0), axis=1)]
        slide = planted & np.r_[False, planted[:-1]] & (v > 0.002)
        if slide.any():
            i = int(np.argmax(v * slide))
            rep.append(f"{ch.name} foot{sd} slides {v[i]*100:.1f}cm/frame while planted at t={ts[i]:.2f}")
        hr = res["armreach" + sd]
        if hr.max() > 1.0:
            i = int(hr.argmax())
            rep.append(f"{ch.name} hand{sd} out of reach ({hr.max():.2f}) at t={ts[i]:.2f}")
    return rep


# ------------------------------------------------------------------ helpers
def noise1(ts, seed, freq):
    """Smooth band-limited noise in [-1, 1]."""
    rng = np.random.default_rng(seed)
    out = np.zeros_like(ts)
    for k in range(4):
        f = freq * (1.0 + 0.7 * k) * rng.uniform(0.8, 1.2)
        out += np.sin(2 * np.pi * f * ts + rng.uniform(0, 6.28)) / (k + 1)
    return out / 1.8


def look_angles(ch, t, target):
    """head yaw (deg, + = to the left) and pitch (deg, + = down) to look at a world point."""
    x, y = ch.T["root"].at(t)
    z = ch.T["ground"].at(t)[0] + ch.T["hip_h"].at(t)[0] + LS + NECK * 0.9
    yaw = ch.T["yaw"].at(t)[0]
    d = np.asarray(target, float) - np.array([x, y, z])
    a = math.degrees(math.atan2(d[1], d[0])) - yaw
    a = (a + 180) % 360 - 180
    p = -math.degrees(math.atan2(d[2], math.hypot(d[0], d[1])))
    return a, p


def add_shiver(ch, t0, t1, amp=1.0, seed=0, ramp=0.4):
    ts = np.arange(t0, t1, 1 / FPS)
    env = amp * np.clip(np.minimum(ts - t0, t1 - ts) / ramp, 0, 1)
    n1, n2, n3 = (noise1(ts, seed + i, 4.6) for i in range(3))   # above ~5 Hz it reads as jitter at 30 fps
    for nm, scale in (("side", 1.6), ("head_r", 2.2)):
        base = ch.T[nm].sample(ts)[:, 0]
        ch.T[nm].dense(ts, base + scale * n1 * env)
    base = ch.T["hip_off"].sample(ts)
    ch.T["hip_off"].dense(ts, base + np.stack([0 * n1, 0.004 * n2, 0.003 * n3], -1) * env[:, None])
    for nm, s in (("handL", 1), ("handR", -1)):
        base = ch.T[nm].sample(ts)
        ch.T[nm].dense(ts, base + np.stack([0.006 * n2, 0.004 * n3 * s, 0.006 * n1], -1) * env[:, None])
