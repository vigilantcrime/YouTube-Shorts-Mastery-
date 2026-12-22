import os, sys
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from render3d import despeck


def test_single_dots_go_and_light_and_figures_stay():
    yy, xx = np.mgrid[0:120, 0:160]
    glow = 0.3 * np.exp(-((xx - 80) ** 2 + (yy - 60) ** 2) / 900.0)
    d = np.repeat(glow[..., None], 3, 2).astype(np.float32); clean = d.copy()
    a = np.zeros((120, 160), np.float32); a[40:80, 70:90] = 1; d[40:80, 70:90] = 0.9
    d[20:23, 30:33] -= 0.4; d[100:103, 120:123] += 0.5
    r = despeck(d, a)
    assert np.abs(r[18:25, 28:35] - clean[18:25, 28:35]).max() < 0.02
    assert np.abs(r[98:105, 118:125] - clean[98:105, 118:125]).max() < 0.02
    assert np.allclose(r[40:80, 70:90], 0.9)


def test_a_shadow_edge_is_kept():
    d = np.zeros((120, 160, 3), np.float32); d[60:] = -0.3
    assert np.allclose(despeck(d, np.zeros((120, 160), np.float32)), d)
