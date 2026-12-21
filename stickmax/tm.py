import sys, cv2, numpy as np
def load(p):
    a = cv2.imread(p, cv2.IMREAD_UNCHANGED).astype(np.float32) / 65535
    a = a[..., [2, 1, 0, 3]] if a.shape[2] == 4 else a[..., ::-1]
    rgb = a[..., :3]
    lin = np.where(rgb <= 0.04045, rgb / 12.92, ((rgb + 0.055) / 1.055) ** 2.4) * 4.0
    return lin, (a[..., 3] if a.shape[2] == 4 else None)
def tonemap(x, ex=1.0):
    x = x * ex
    y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)
    return np.clip(y, 0, 1) ** (1 / 2.2)
if __name__ == "__main__":
    outs = []
    for p in sys.argv[2:]:
        lin, _ = load(p)
        outs.append((tonemap(lin, float(sys.argv[1])) * 255).astype(np.uint8))
    im = np.hstack(outs)
    cv2.imwrite("/home/user/YouTube-Shorts-Mastery-/stickmax/out/view.jpg", im[..., ::-1], [cv2.IMWRITE_JPEG_QUALITY, 90])
