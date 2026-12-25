"""raw pieces of a frame -> one small file: python film2_patch_pack.py RAW OUT --frames all"""
import sys, os, numpy as np
from stage_v12 import read_exr
raw, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); F = {}
for p in sorted(os.listdir(raw)):
    if p[0].isdigit() and p.endswith(".exr"): F.setdefault(p[:4], []).append(p)
for f, ps in F.items():
    d = {}
    for k, p in enumerate(ps):
        x, z = read_exr(f"{raw}/{p}"); d[f"c{k}"] = x.astype(np.float16); d[f"z{k}"] = z.astype(np.float32)
    np.savez_compressed(f"{out}/{f}.npz", **d)
