"""The same gentle lift for every frame: shadows and middle tones up on brightness, colour kept, highlights and true black left alone."""
import numpy as np, cv2


def lift(x, gamma=.82, toe=.010):
    """x: rgb 0..1 float; one factor per pixel, so hue and saturation stay"""
    L = np.maximum(x @ np.array((.2126, .7152, .0722), np.float32), 1e-5); Ls = cv2.GaussianBlur(L, (0, 0), 1.2); Ls = np.where(np.abs(Ls - L) < .02, Ls, L)      # read brightness a little softly, so grain is not lifted
    t = np.clip((Ls - .45) / .40, 0, 1); w = 1 - t * t * (3 - 2 * t); k = (np.maximum(Ls, toe) ** (gamma - 1) - 1) * w * (Ls / (Ls + toe)) + 1
    m = np.maximum(x.max(-1), 1e-5); k = np.minimum(k, np.maximum(1, (m + (1 - m) * .55) / m)); return x * k[..., None]
