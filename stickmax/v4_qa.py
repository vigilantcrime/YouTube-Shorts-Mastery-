"""V4 scene QA: runs the stock qa_scene.py rules on V4's six characters
(objects are he_<name>_<part>) plus an exact umbrella-vs-set check and a list
of who is visible in every shot.

usage: python v4_qa.py out/v4/v4.blend [step] [--strict]
"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, "qa_scene.py")).read()


def sub(a, b):
    global src
    assert a in src, "qa_scene.py changed, update v4_qa.py: " + a
    src = src.replace(a, b)


# he_max_head -> character "max", part "head"; the umbrella is checked below
sub('cn = o.name.split("_")[0]', 'cn = o.name.split("_")[1] if o.name.startswith("he_") else ""')
sub('if cn not in ("he", "she", "him", "scarf"):', 'if cn == "":')
sub('cn, pn = name.split("_", 1)', '_, cn, pn = name.split("_", 2)')
src = src.replace('cn == "she"', 'cn in ("ana", "dee")').replace('cn == "him"', 'cn == "ben"')    # bun / cap headroom
exec(compile(src, "qa_scene.py", "exec"), globals())

# ---- umbrella (every third mesh vertex) against the set
umb = [o for o in sc.objects if o.name.startswith("scarf_umb")]
ucol = {}
for f in range(1, meta["nf"] + 1, step):
    sc.frame_set(f)
    for o in umb:
        mw = np.array(o.matrix_world)
        co_ = np.empty(len(o.data.vertices) * 3)
        o.data.vertices.foreach_get("co", co_)
        W = co_.reshape(-1, 3)[::3] @ mw[:3, :3].T + mw[:3, 3]
        lo_, hi_ = W.min(0) - 0.02, W.max(0) + 0.02
        for nm, t in bvh.items():
            lo, hi = aabb[nm]
            if (lo_ > hi).any() or (hi_ < lo).any():
                continue
            near = W[((W > lo - 0.02) & (W < hi + 0.02)).all(1)]
            for p in near:
                h = t.find_nearest(Vector(p), 0.02)
                if h[0] is not None:
                    ucol.setdefault((o.name, nm), []).append(f)
                    break
print("\n== UMBRELLA within 2 cm of the set ==")
for k, fr in sorted(ucol.items()):
    print("  %-18s %-16s %s" % (*k, rng(fr)))

# ---- who is in frame per shot (heads), head size as % of the frame height
print("\n== HEADS IN FRAME ==")
for s in meta["shots"]:
    cam = bpy.data.objects[s["cam"]]
    fa, fb = int(round(s["t0"] * fps)) + 1, int(round(s["t1"] * fps))
    seen = {}
    for f in range(fa, fb + 1, 6):
        sc.frame_set(f)
        for n in ("max", "ana", "ben", "cal", "dee", "eli"):
            v = w2c(sc, cam, bpy.data.objects[f"he_{n}_head"].matrix_world.translation)
            if 0 < v.x < 1 and 0 < v.y < 1 and v.z > 0:
                seen.setdefault(n, []).append(0.4 / (v.z * 2 * 18.0 / cam.data.lens) * 100)
    print("  %-11s" % s["name"], "  ".join(f"{n} {np.mean(q):.0f}%x{len(q)}" for n, q in seen.items()))
print("\nV4 SCENE QA:", "clean" if not (occl or coll or cut or ucol) else "issues")
