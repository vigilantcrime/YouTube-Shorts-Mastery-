"""Foot work of the umbrella video (v4_pass_it_on.py), importable without rebuilding that scene."""
import math
import numpy as np
import anim as A

FPS = A.FPS


def unwrap_feet(c):
    """foot yaw keys -> one continuous angle.  (walk() restarts a step from the
    wrapped heading; the interpolation then spun a planted foot by 360 deg.)"""
    for sd in "LR":
        k = c.T["fyaw" + sd].k
        tk = sorted(k)
        v = np.degrees(np.unwrap(np.radians([k[t][0] for t in tk])))
        for t, a in zip(tk, v):
            k[t] = np.array([a])


def foot_step(ch, sd, t_lift, t_land, tgt_xy, yaw, lift=0.045, sense=0):
    nm = "foot" + sd
    src = ch.T[nm].at(t_lift).copy()
    y0 = ch.T["fyaw" + sd].at(t_lift)[0]
    gz = ch.T["ground"].at(t_lift)[0]
    tgt = np.r_[tgt_xy, gz + A.ANK]
    n = max(4, int((t_land - t_lift) * FPS))
    tt = np.linspace(t_lift, t_land, n + 1)
    uu = (tt - t_lift) / (t_land - t_lift)
    hz = A.sstep(np.clip((uu - 0.06) / 0.84, 0, 1) ** 0.9)
    pos = src[None] + (tgt - src)[None] * hz[:, None]
    pos[:, 2] += lift * np.sin(np.pi * np.clip(uu, 0, 1) ** 0.8) ** 1.3
    dy = (yaw - y0 + 180) % 360 - 180
    if sense and dy * sense < -90:           # turn the same way round as the body
        dy += 360 * sense
    fy = y0 + dy * A.sstep(uu)
    for k in (nm, "fyaw" + sd, "fpitch" + sd):
        ch.T[k].clear(t_lift, t_land + 0.05)
    ch.T[nm].key(t_lift - 1e-3, src)
    ch.T[nm].dense(tt, pos)
    ch.T[nm].key(t_land + 0.05, tgt)
    ch.T["fyaw" + sd].key(t_lift - 1e-3, y0)
    ch.T["fyaw" + sd].dense(tt, fy)
    ch.T["fyaw" + sd].key(t_land + 0.05, yaw)
    ch.T["fpitch" + sd].key(t_lift - 1e-3, 0.0)
    ch.T["fpitch" + sd].key(t_land + 0.05, 0.0)
    ch.events.append(("step", float(t_land), sd))


def pivot(ch, t0, t1, yaw1, width=0.1, direction=None, maxstep=60.0):
    """turn on the spot with small stepping feet (no foot ever slides)."""
    x, y = ch.T["root"].at(t0)
    yaw0 = ch.T["yaw"].at(t0)[0]
    d = ((yaw1 - yaw0 + 180) % 360) - 180
    if direction is not None and np.sign(d) != direction and abs(d) > 1:
        d = d - 360 * np.sign(d)
    n = int(math.ceil(abs(d) / maxstep))
    n = max(n, 1)
    fr = [(k + 1) / n for k in range(n)] + [1.0]
    side = "L" if d > 0 else "R"
    dt = (t1 - t0) / (len(fr) + 0.4)
    for k, f in enumerate(fr):
        yk = yaw0 + d * f
        ya = math.radians(yk)
        lv = np.array([-math.sin(ya), math.cos(ya)])
        off = width if side == "L" else -width
        tl = t0 + k * dt
        foot_step(ch, side, tl, tl + dt * 1.25, np.array([x, y]) + lv * off, yk, sense=np.sign(d))
        side = "R" if side == "L" else "L"
    tt = np.linspace(t0, t1, 16)
    ch.T["yaw"].clear(t0 + 1e-4, t1)
    ch.T["yaw"].key(t0, yaw0)
    ch.T["yaw"].dense(tt, yaw0 + d * A.sstep((tt - t0) / (t1 - t0)))
    ch.T["yaw"].key(t1 + 0.3, yaw0 + d)
    ch.key(t0, root=[x, y]); ch.key(t1 + 0.3, root=[x, y])
