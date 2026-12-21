import OpenEXR, numpy as np
def read(path):
    out = {}
    with OpenEXR.File(path) as f:
        for p in f.parts:
            for k, ch in p.channels.items():
                out[k.split(".")[-1]] = np.asarray(ch.pixels, np.float32)
    return out
