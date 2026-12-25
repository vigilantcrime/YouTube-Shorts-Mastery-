"""One gentle lift of shadows and midtones, the same for every frame: brightness curve only, hue and highlights kept."""
import numpy as np, cv2
G, CAP = .80, 1.95


def lift(x, g=G):
    """x: float RGB 0-1 (display values)"""
    L = np.maximum((x * np.array((.2126, .7152, .0722), np.float32)).sum(-1), 1e-4); S = np.maximum(cv2.GaussianBlur(L, (0, 0), 1.6), 1e-4)       # gain from a slightly smoothed brightness, so grain is not amplified on its own
    k = np.minimum(S ** (g - 1), CAP); w = np.clip((S - .55) / .35, 0, 1); w = w * w * (3 - 2 * w); k = k * (1 - w) + w
    gr = np.clip((x[..., 1] - 1.25 * np.maximum(x[..., 0], x[..., 2])) / (.25 * L + .02), 0, 1); k = 1 + (k - 1) * (1 - .85 * cv2.GaussianBlur(gr.astype(np.float32), (0, 0), 1.2))      # green is only ever the umbrella: it stays as it was
    mx = np.maximum(x.max(-1), 1e-4); k = np.minimum(k, np.maximum(1, (.97 / mx)))                      # no channel is pushed into clipping
    return np.clip(x * k[..., None], 0, 1).astype(np.float32)


def kerb(x, f, V):
    """low-point shot: the lit edge of the kerb is a thin stepped line; smooth that line only, never paper or feet"""
    u = 7
    a, b = V.RANGE[u]
    if not a <= f <= b: return x
    sh = V.unit(u); m = np.zeros(x.shape[:2], np.uint8)
    for y, z in EDGES:
        P = [V.project(sh, f - a, np.array([q, y, z]))[:2] for q in np.linspace(1.5, 6.5, 40)]; cv2.polylines(m, [np.round(P).astype(np.int32)], False, 255, 13, cv2.LINE_AA)
    L = x @ np.array((.2126, .7152, .0722), np.float32); br = cv2.dilate((L > .34).astype(np.float32), np.ones((9, 9))); w = cv2.GaussianBlur(m.astype(np.float32) / 255 * (1 - br), (0, 0), 1.5)[..., None]
    return x * (1 - w) + cv2.GaussianBlur(x, (0, 0), 2.6) * w


EDGES = ((.262, .162),)
