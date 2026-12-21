"""Extra motion helpers for V2 (built on anim.Character, no shared-lib edits).

turn_in_place  - pivot on the spot (or with a small drift) with real foot steps
sit / stand    - seat transitions with feet planted (generalised from V1)
key_world_hand - per-frame world IK target for a hand, blended in/out
"""
import math
import numpy as np
import anim as A


def wrap(a):
    return (a + 180.0) % 360.0 - 180.0


def turn_in_place(ch, t0, t1, yaw_to, to=None, lift=0.045, twist_lead=0.12):
    """Turn the body from its current yaw to yaw_to between t0 and t1 with 2-3
    foot steps; optionally drift the pelvis to `to` (x, y).  Planted feet never
    slide: a foot only moves while it is lifted."""
    x0, y0 = ch.T["root"].at(t0)
    x1, y1 = (x0, y0) if to is None else to
    g = ch.T["ground"].at(t0)[0]
    yaw0 = ch.T["yaw"].at(t0)[0]
    d = wrap(yaw_to - yaw0)
    lead = "L" if d > 0 else "R"
    other = "R" if lead == "L" else "L"
    moved = math.hypot(x1 - x0, y1 - y0)
    if abs(d) < 50 and moved < 0.15:
        plan = [(lead, 1.0), (other, 1.0)]
    else:
        plan = [(lead, 0.55), (other, 1.0), (lead, 1.0)]
    n = len(plan)
    T = t1 - t0
    dt = 1.0 / A.FPS
    for k, (sd, frac) in enumerate(plan):
        a = t0 + k * T / n + 0.02
        b = t0 + (k + 1) * T / n - 0.02
        yk = math.radians(yaw0 + d * frac)
        # where the pelvis will be when this foot lands
        w = A.ease(min(1.0, (b - t0) / T + 0.1))
        px, py = x0 + (x1 - x0) * w, y0 + (y1 - y0) * w
        if frac >= 1.0:
            px, py = x1, y1
        lv = np.array([-math.sin(yk), math.cos(yk)])
        off = 0.1 if sd == "L" else -0.1
        tgt = np.r_[np.array([px, py]) + lv * off, g + A.ANK]
        src = ch.T["foot" + sd].at(a).copy()
        fy0 = ch.T["fyaw" + sd].at(a)[0]
        fy1 = fy0 + wrap(math.degrees(yk) - fy0)
        tt = np.arange(a, b + 1e-6, dt)
        if tt[-1] < b - 1e-6:
            tt = np.r_[tt, b]
        uu = (tt - a) / (b - a)
        hz = A.sstep(np.clip((uu - 0.08) / 0.8, 0, 1))
        pos = src[None] + (tgt - src)[None] * hz[:, None]
        dist = np.linalg.norm(tgt[:2] - src[:2])
        pos[:, 2] += lift * min(1.0, dist / 0.2 + 0.5) * np.sin(np.pi * uu) ** 1.3
        fy = fy0 + (fy1 - fy0) * A.sstep(uu)
        for nm in ("foot" + sd, "fyaw" + sd, "fpitch" + sd):
            ch.T[nm].clear(a, b + 0.06)
        ch.T["foot" + sd].key(a - 1e-3, src)
        ch.T["foot" + sd].dense(tt, pos)
        ch.T["foot" + sd].key(b + 0.05, tgt)
        ch.T["fyaw" + sd].key(a - 1e-3, fy0)
        ch.T["fyaw" + sd].dense(tt, fy)
        ch.T["fyaw" + sd].key(b + 0.05, fy1)
        ch.T["fpitch" + sd].key(a - 1e-3, 0.0)
        ch.T["fpitch" + sd].key(b + 0.05, 0.0)
        ch.events.append(("step", float(b), sd))
    # body: yaw eased, chest leads a little, pelvis drifts
    ts = np.arange(t0, t1 + 1e-6, dt)
    u = (ts - t0) / T
    for nm in ("yaw", "root", "twist"):
        ch.T[nm].clear(t0 + 1e-4, t1 - 1e-4)
    ch.T["yaw"].key(t0, yaw0)
    ch.T["yaw"].dense(ts[1:], yaw0 + d * A.sstep(u[1:]))
    ch.T["yaw"].key(t1, yaw0 + d)
    ch.T["root"].key(t0, [x0, y0])
    ch.T["root"].dense(ts[1:], np.stack([x0 + (x1 - x0) * A.ease(u[1:]), y0 + (y1 - y0) * A.ease(u[1:])], -1))
    ch.T["root"].key(t1, [x1, y1])
    tw0 = ch.T["twist"].at(t0)[0]
    ch.T["twist"].key(t0, tw0)
    ch.T["twist"].key(t0 + T * 0.35, tw0 + d * twist_lead)
    ch.T["twist"].key(t1, 0.0)
    return yaw0 + d


def stand_at(ch, t, x, y, yaw, width=0.105):
    ch.key(t, root=[x, y], yaw=yaw, hip_h=A.STAND_H, hip_off=[0, 0, 0], side=0, twist=0)
    ch.feet_at(t, x, y, yaw, width=width)


def seated(ch, t, x, seat_y, feet_y, pel_h, yaw=-90.0, lean=10.0, hands="knees", width=0.11):
    ch.key(t, root=[x, seat_y], yaw=yaw, hip_h=pel_h, lean=lean, side=0, twist=0, hip_off=[0, 0, 0])
    ch.feet_at(t, x, feet_y, yaw, width=width)
    hand_pose(ch, t, hands)


def hand_pose(ch, t, kind):
    if kind == "knees":
        ch.key(t, handL=[0.36, 0.15, -0.36], handR=[0.36, -0.15, -0.36], wL=0, wR=0,
               elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
    elif kind == "dangle":       # forearms on thighs, hands hanging between the knees
        ch.key(t, handL=[0.40, 0.07, -0.40], handR=[0.40, -0.07, -0.40], wL=0, wR=0,
               elbowL=[-0.1, 0.8, -0.5], elbowR=[-0.1, -0.8, -0.5])
    elif kind == "hug":          # arms crossed, holding herself (cold)
        ch.key(t, handL=[0.13, -0.10, -0.17], handR=[0.15, 0.12, -0.21], wL=0, wR=0,
               elbowL=[0.2, 0.7, -0.6], elbowR=[0.2, -0.7, -0.6])
    elif kind == "rest":
        ch.key(t, handL=[0.02, 0.17, -0.56], handR=[0.02, -0.17, -0.56], wL=0, wR=0,
               elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])
    elif kind == "open":         # arms relaxed slightly away from the body (warm, light)
        ch.key(t, handL=[0.06, 0.22, -0.54], handR=[0.06, -0.22, -0.54], wL=0, wR=0,
               elbowL=[-0.35, 0.6, -0.7], elbowR=[-0.35, -0.6, -0.7])


def sit_down(ch, t, x, seat_y, feet_y, pel_h, lean=10.0, dur=0.9):
    """from standing (feet planted at feet_y) to seated; hands to the knees"""
    ch.key(t, lean=4, root=[x, feet_y + 0.02], hip_h=A.STAND_H)
    ch.key(t + dur * 0.47, lean=30, root=[x, seat_y - 0.22], hip_h=pel_h + 0.06,
           handL=[0.30, 0.18, -0.30], handR=[0.30, -0.18, -0.30])
    ch.key(t + dur, lean=lean, root=[x, seat_y], hip_h=pel_h)
    hand_pose(ch, t + dur + 0.15, "knees")


def stand_up(ch, t, x, seat_y, feet_y, pel_h, lean0=12.0, dur=1.05):
    ch.key(t, lean=lean0, root=[x, seat_y], hip_h=pel_h)
    ch.key(t + dur * 0.43, lean=36, root=[x, seat_y - 0.22], hip_h=pel_h + 0.06, head_p=-6,
           handL=[0.30, 0.18, -0.30], handR=[0.30, -0.18, -0.30], wL=0, wR=0)
    ch.key(t + dur, lean=5, root=[x, feet_y + 0.02], hip_h=A.STAND_H, head_p=0,
           handL=[0.02, 0.17, -0.56], handR=[0.02, -0.17, -0.56])


def key_world_hand(ch, side, ts, t_in0, t_in1, t_out0, t_out1, target_fn, hover_fn=None, settle=0.22):
    """Blend hand `side` ('L'/'R') onto a moving world target.
    t_in0..t_in1: blend from the local pose to a hover point (hover_fn(i), e.g.
    above the shoulder, so the hand never cuts through the other body), then
    settle onto target_fn(i) over `settle` s; hold; lift back to the hover point
    and release between t_out0..t_out1."""
    nm = "hand" + side + "w"
    hov = hover_fn if hover_fn is not None else target_fn
    for i, t in enumerate(ts):
        if t_in0 - 0.25 <= t <= t_out1 + 0.25:
            c, h = np.asarray(target_fn(i)), np.asarray(hov(i))
            if t < t_in1:
                p = h
            elif t < t_in1 + settle:
                p = h + (c - h) * A.ease((t - t_in1) / settle)
            elif t < t_out0 - settle:
                p = c
            elif t < t_out0:
                p = c + (h - c) * A.ease((t - (t_out0 - settle)) / settle)
            else:
                p = h
            ch.T[nm].key(t, p)
    ch.key(t_in0, **{"w" + side: 0.0})
    ch.key(t_in1, **{"w" + side: 1.0})
    ch.key(t_out0, **{"w" + side: 1.0})
    ch.key(t_out1, **{"w" + side: 0.0})
