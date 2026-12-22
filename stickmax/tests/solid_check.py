"""solid_check.py <script> [min_cm]: parts of figures that go inside props (head, trunk, arms, legs)"""
import sys, runpy, numpy as np, io, contextlib
sys.path.insert(0, "."); scr = sys.argv[1]; lim = float(sys.argv[2] if len(sys.argv) > 2 else 4) / 100
sys.argv = [scr, "--qa"]
import anim as A
with contextlib.redirect_stdout(io.StringIO()) as o: S = runpy.run_path(scr)["S"]
print(scr, o.getvalue().strip().replace("\n", " | ")[:600])
from trial import ts, NF
def rot(q, v):                      # inverse rotation of v by unit quats q (w,x,y,z)
    w, u = q[:, :1], -q[:, 1:]; t = 2 * np.cross(u, v); return v + w * t + np.cross(u, t)
SEG = [("head", "H", "H", A.HEAD_R), ("trunk", "P", "C", A.R_TORSO)] + [(n + s, a + s, b + s, r) for s in "LR" for n, a, b, r in (("uparm", "sho", "elbow", A.R_UA), ("forearm", "elbow", "hand", A.R_FA), ("thigh", "hip", "knee", A.R_TH), ("shin", "knee", "ankle", A.R_SH))]
for ac in S.actors:
    for nm, a, b, r in SEG:
        if a not in ac.res: a = {"shoL": "shL", "shoR": "shR"}.get(a, a)
        if a not in ac.res: continue
        worst = np.zeros(NF); who = np.full(NF, "", object)
        ks = [0] if a == b else ([0, .25, .5, .75] if "arm" in nm else [0, .25, .5, .75, .95])
        for p in S.pieces:
            if p.rock: continue
            m = (ts >= max(p.vis[0], ac.vis[0])) & (ts <= min(p.vis[1], ac.vis[1]))
            if not m.any(): continue
            for c, s, mat in p.boxes:
                c, h = np.array(c), np.array(s) / 2
                for k in ks:
                    x = ac[a] * (1 - k) + ac[b] * k; q = rot(p.quat, x - p.loc) - c; d = np.abs(q) - h
                    dist = np.linalg.norm(np.maximum(d, 0), axis=1) + np.minimum(d.max(1), 0); pen = np.where(m, r * ac.s - dist, 0)
                    u = pen > worst; worst[u] = pen[u]; who[u] = p.name
        on = worst > lim; i = 0
        while i < NF:
            if on[i]:
                j = i
                while j + 1 < NF and on[j + 1: j + 6].any(): j += 1
                k = i + int(worst[i:j + 1].argmax()); print(f"  {ac.name:8s} {nm:9s} f{i + 1:3d}-{j + 1:3d}  max {worst[k] * 100:4.0f} cm at f{k + 1} in {who[k]}"); i = j
            i += 1
