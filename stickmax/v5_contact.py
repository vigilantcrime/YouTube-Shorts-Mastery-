"""Prop/body and body/body penetration check for V5 (numpy, from anim_cache.npz)."""
import os, numpy as np, anim as A
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out", "v5")
z = np.load(os.path.join(D, "anim_cache.npz")); ts = z["ts"]; NF = len(ts); KS = 0.62
def caps(p, s):
    g = lambda k: z[f"{p}_{k}"]
    c = {"torso": (g("P"), g("C"), A.R_TORSO*s), "head": (g("H"), g("H"), A.HEAD_R*s), "neck": (g("C"), g("H"), A.R_NECK*s)}
    for d in "LR":
        c["ua"+d] = (g("sho"+d), g("elbow"+d), A.R_UA*s); c["fa"+d] = (g("elbow"+d), g("hand"+d), A.R_FA*s)
        c["th"+d] = (g("hip"+d), g("knee"+d), A.R_TH*s); c["sh"+d] = (g("knee"+d), g("ankle"+d), A.R_SH*s)
        c["hand"+d] = (g("hand"+d), g("hand"+d), A.R_HAND*s)
    return c
def pts(a, b, n=9): return a[:, None] + (b - a)[:, None] * np.linspace(0, 1, n)[None, :, None]
def d_seg(p, a, b):                    # p (F,n,3) vs segments (F,3)
    ab = (b - a)[:, None]; u = np.clip(((p - a[:, None]) * ab).sum(-1) / np.maximum((ab ** 2).sum(-1), 1e-9), 0, 1)
    return np.linalg.norm(p - a[:, None] - ab * u[..., None], axis=-1)
he, kid, c1, c2 = caps("he", 1), caps("kid", KS), caps("c1", 1), caps("c2", 1)
def report(name, depth, m, tol=0.006):
    bad = m & (depth > tol)
    if bad.any(): i = np.where(bad)[0]; print(f"  {name:28s} f{i[0]+1}-{i[-1]+1} x{len(i)} max {100*depth[bad].max():.1f} cm @f{i[np.argmax(depth[i])]+1}")
m_kid = ts >= 15.83; m_seat = ts >= 21.43; T2, T5 = 3.166, 10.666
print("he vs she");
for a, (p, q, r) in he.items():
    for b, (p2, q2, r2) in kid.items():
        if (a, b) == ("handR", "head"): continue
        report(f"he {a} / she {b}", r + r2 - d_seg(pts(p, q), p2, q2).min(1), m_kid)
print("he self (arms vs head/torso/legs)")
for n, cc, m in (("he", he, ts >= 0), ("she", kid, m_kid)):
    for a in ("handL", "handR", "faL", "faR"):
        for b in ("head", "torso", "thL", "thR"):
            p, q, r = cc[a]; p2, q2, r2 = cc[b]
            report(f"{n} {a} / {b}", r + r2 - d_seg(pts(p, q), p2, q2).min(1), m, 0.02)
print("commuters"); m = (ts >= 7.866) & (ts < T5)
for a, (p, q, r) in c1.items():
    for b, (p2, q2, r2) in list(c2.items()): report(f"c1 {a} / c2 {b}", r + r2 - d_seg(pts(p, q), p2, q2).min(1), m)
print("cane"); m = (ts < T2) | (ts >= T5)
cp = pts(z["tip"], z["handle"], 25)
for n, cc in (("he", he), ("she", kid)):
    for b, (p2, q2, r2) in cc.items():
        if n == "he" and b in ("handL", "faL"): continue
        report(f"cane / {n} {b}", r2 + 0.0115 - d_seg(cp, p2, q2).min(1), m & (m_kid if n == "she" else True))
s = np.abs(np.diff(z["tip"], axis=0)).max(1); on = np.abs(z["tip"][:-1, 2] - 0.15) < 0.002
sl = on & (np.abs(z["tip"][1:, 2] - 0.15) < 0.002) & (s > 0.002) & m[:-1] & m[1:] & (np.abs(ts[:-1] - T5) > .05)
print("  cane tip slide frames:", (np.where(sl)[0] + 1)[:20], "grip err max cm", 100 * np.linalg.norm(z["he_handL"] - z["handle"], axis=1)[m].max())
print("folded scarf")                 # box samples
gx, gy, gz = np.meshgrid(np.linspace(-.17, .17, 9), np.linspace(-.08, .08, 5), [-.021, .021]); L = np.stack([gx, gy, gz], -1).reshape(-1, 3)
q = z["fold_q"]; w, v = q[:, None, :1], q[:, None, 1:]; t = 2 * np.cross(np.broadcast_to(v, (NF, len(L), 3)), L[None]); W = L[None] + w * t + np.cross(np.broadcast_to(v, (NF, len(L), 3)), t) + z["fold_pos"][:, None]
for n, cc in (("he", he), ("she", kid)):
    for b, (p2, q2, r2) in cc.items():
        report(f"fold / {n} {b}", r2 - d_seg(W, p2, q2).min(1), (ts < 21.43) & (m_kid if n == "she" else True) & ~(np.zeros(NF, bool)), 0.012)
inb = (W[..., 1] > 1.92) & (W[..., 1] < 2.38) & (W[..., 0] > 3) & (W[..., 0] < 5) & (W[..., 2] > .53)
dep = np.where(inb, 0.57 - W[..., 2], 0).max(1); report("fold / bench top", dep, ts < 21.43, 0.002)
tl = z["tails"]; i9 = int(z["i9"]); F = tl.shape[0]; P = np.concatenate([np.repeat(tl[:1], i9, 0), tl]).reshape(NF, -1, 3)[:NF]
print("tails")
for n, cc in (("he", he), ("she", kid)):
    for b, (p2, q2, r2) in cc.items():
        if b == "neck": continue
        report(f"tail / {n} {b}", r2 + 0.004 - d_seg(P, p2, q2).min(1), m_seat)
v = np.linalg.norm(np.diff(tl, axis=0), axis=-1).max((1, 2)); print("  tail max speed cm/frame", round(100 * v.max(), 2), "@f", i9 + int(v.argmax()) + 1)
d = he["faR"][2] + kid["head"][2] - d_seg(pts(*he["faR"][:2]), kid["head"][0], kid["head"][1]).min(1)
print("faR/she head cm:", {f: round(100 * d[f - 1], 1) for f in (670, 675, 680, 685, 690, 696, 702, 720, 760, 800, 860, 920)})
print("reach", {f: round(float(z["he_armreachR"][f-1]), 2) for f in (675, 680, 685, 690, 702, 800, 920)})
