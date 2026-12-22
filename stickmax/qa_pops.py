"""Visible-jump detector on the final blend.  For every keyed character part and prop it tracks real
surface points (limb axis ends; bounding corners for feet, heads, props) and reports any point whose
frame-to-frame velocity changes by more than ACC metres in one frame (a pop), ignoring cuts.
python3 qa_pops.py out/v5/v5.blend [ACC=0.10]"""
import sys, os, json, bpy, numpy as np
blend = sys.argv[1]; ACC = float(sys.argv[2]) if len(sys.argv) > 2 else 0.10
bpy.ops.wm.open_mainfile(filepath=os.path.abspath(blend))
m = json.load(open(os.path.join(os.path.dirname(blend), "shots.json"))); fps, nf = m["fps"], m["nf"]
cuts = {int(round(s["t0"] * fps)) + 1 for s in m["shots"]}
name = lambda f: [s["name"] for s in m["shots"] if round(s["t0"] * fps) < f][-1]
def curves(ad):
    return [fc for l in ad.action.layers for st in l.strips for cb in st.channelbags for fc in cb.fcurves] if ad and ad.action else []
AXIAL = ("torso", "neck", "uaL", "uaR", "faL", "faR", "thL", "thR", "shL", "shR", "handL", "handR")
fr = np.arange(1, nf + 1, dtype=float); bad = {}; n = 0
for o in bpy.data.objects:
    if o.type not in ("MESH", "CURVE"): continue
    C = {(fc.data_path, fc.array_index): fc for fc in curves(o.animation_data)}
    if ("location", 0) not in C or ("rotation_quaternion", 0) not in C: continue
    n += 1
    ev = lambda fc: np.array([fc.evaluate(f) for f in fr])
    L = np.stack([ev(C[("location", i)]) for i in range(3)], -1)
    Q = np.stack([ev(C[("rotation_quaternion", i)]) for i in range(4)], -1); Q /= np.linalg.norm(Q, axis=1, keepdims=True)
    hid = ev(C[("hide_render", 0)]) > 0.5 if ("hide_render", 0) in C else np.full(nf, o.hide_render)
    bb = np.array([c[:] for c in o.bound_box])
    part = o.name.split(".")[0].split("_")[-1]
    pts = np.array([[0, 0, bb[:, 2].min()], [0, 0, bb[:, 2].max()]]) if part in AXIAL else bb
    w, v = Q[:, None, :1], Q[:, None, 1:]; p = pts[None]
    t = 2 * np.cross(v, np.broadcast_to(p, (nf,) + pts.shape)); X = L[:, None] + p + w * t + np.cross(np.broadcast_to(v, t.shape), t)
    a = np.linalg.norm(X[2:] - 2 * X[1:-1] + X[:-2], axis=-1).max(1)
    for i in np.where(a > ACC)[0]:
        f = i + 2                                   # centre frame
        if hid[i] or hid[i + 1] or hid[i + 2] or f in cuts or f + 1 in cuts: continue
        bad.setdefault((name(f), o.name), []).append((f, a[i]))
for (s, o), v in sorted(bad.items(), key=lambda k: k[1][0][0]):
    f = [x[0] for x in v]; print(f"POP {s:14s} {o:20s} f{min(f)}-{max(f)} x{len(f)} worst {max(x[1] for x in v)*100:.0f} cm")
print(f"{blend}: {n} parts, {len(bad)} pop groups"); sys.exit(bool(bad))
