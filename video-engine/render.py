"""Frame compositor + parallel renderer.

usage:
  python render.py still 3.0 12.5 ...        -> out/still_XXX.png
  python render.py video [start end] [jobs]  -> out/loop_video.mp4 (no audio)
"""
import os, sys, math, subprocess, time
import numpy as np
import skia, cv2
from engine import *
import story as S

OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)
GRAIN = np.random.default_rng(1).normal(0, 1, (H + 64, W + 64)).astype(np.float32)

def mirrorP(P):
    P = np.array(P, float)
    P[..., 1] = -2.0 - P[..., 1]
    return P

def to_img(arr_f):
    a = np.clip(arr_f * 255 + 0.5, 0, 255).astype(np.uint8)
    rgba = np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
    return skia.Image.fromarray(rgba, colorType=skia.kRGBA_8888_ColorType)

def snap(surface):
    return surface.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)

def render_frame(t):
    cam = S.camera(t)
    fogc = S.fog_color(t)
    sr = S.sunrise(t)
    rain = S.rain_amt(t)
    yh = cam.horizon
    hero = S.hero_figure(t)

    # ---------------- sky
    glows = S.sky_glows(cam, t)
    ys = np.arange(H, dtype=np.float32)
    sky = S.sky_rows(cam, t, ys, glows)

    # ---------------- reflection layer (mirrored world)
    ry0 = int(max(0, math.floor(yh)))
    bg = sky.copy()
    if ry0 < H:
        rows = np.arange(ry0, H, dtype=np.float32)
        sky_ref = S.sky_rows(cam, t, 2 * yh - rows, glows)
        surf = skia.Surface(W, H)
        cv = surf.getCanvas()
        cv.clear(skia.Color4f(0, 0, 0, 0))
        S.draw_city(cv, cam, t, fogc, M=mirrorP, mirror=True)
        S.draw_stairs(cv, cam, t, fogc, M=mirrorP, mirror=True)
        S.draw_belt(cv, cam, t, fogc, M=mirrorP, mirror=True)
        add = []
        if hero.z < 4.4 and hero.x < S.S0 + 0.2:    # hero on the wet ground
            draw_figure(cv, cam, hero, fogc, mirror=True, add=add)
        B = snap(surf)[ry0:].astype(np.float32) / 255.0
        a = B[..., 3:4]
        refl = sky_ref * (1 - a) + B[..., :3]
        if add:
            gs = skia.Surface(W, H); gc = gs.getCanvas(); gc.clear(skia.Color4f(0, 0, 0, 1))
            for (x, y, r_, c, al) in add:
                glow(gc, x, y, r_, c, al)
            refl = refl + snap(gs)[ry0:, :, :3].astype(np.float32) / 255.0
        # ripples + vertical smear (wet asphalt)
        hh = refl.shape[0]
        rt = tex("ripple")
        yy, xx = np.mgrid[0:hh, 0:W].astype(np.float32)
        depth = (yy + 1) / (H - ry0 + 1)
        n = rt[(yy * 0.9 + t * 40).astype(int) % 512, (xx * 0.35).astype(int) % 512] - 0.5
        mx = xx + n * (10 + 30 * depth)
        my = yy + np.sin(yy * 0.08 - t * 4) * (1.5 + 3 * depth)
        refl = cv2.remap(refl, mx, my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
        refl = cv2.blur(refl, (3, 17))
        fres = (0.30 + 0.45 * (1 - np.clip(depth, 0, 1)) ** 2.2)[..., None]
        puddle = rt[(yy * 0.25).astype(int) % 512, (xx * 0.25 + 100).astype(int) % 512]
        fres = fres * (0.65 + 0.7 * np.clip((puddle[..., None] - 0.35) * 2, 0, 1))
        gcol = lerp(np.array([0.016, 0.02, 0.03]), np.array([0.09, 0.06, 0.06]), sr)
        ground = gcol * (1 - fres) + refl * fres * lerp(np.array([0.75, 0.8, 0.95]), np.array([1, 0.9, 0.8]), sr)
        # soft horizon join
        bl = np.clip((rows - yh) / 6.0, 0, 1)[:, None, None]
        bg[ry0:] = sky[ry0:] * (1 - bl) + ground * bl

    # ---------------- main pass
    surf = skia.Surface(W, H)
    cv = surf.getCanvas()
    cv.drawImage(to_img(bg), 0, 0)
    S.draw_bolt(cv, cam, t)
    S.draw_city(cv, cam, t, fogc)
    add = []
    S.draw_rays(cv, cam, t, S.rays(t) * 0.6)
    S.draw_stairs(cv, cam, t, fogc)
    S.draw_belt(cv, cam, t, fogc, add=add)
    figs = S.crowd_figures(t, cam)
    figs.append(hero)
    depth = [cam.cam(np.array([f.x, f.y + 0.9, f.z]))[2] for f in figs]
    order = np.argsort(depth)[::-1]
    ph = S.phone_obj(t)
    for i in order:
        f = figs[i]
        if f.id == -1 and f.z < 4.4:
            # contact shadow on the ground/stairs
            J = f.world()
            for fi in (8, 10):
                gx = J[fi, 0]; gy = S.g_ground(gx)
                if J[fi, 1] - gy < 0.5:
                    c = cam.cam(np.array([[gx - 0.25, gy, f.z], [gx + 0.25, gy, f.z], [gx, gy, f.z - 0.12], [gx, gy, f.z + 0.12]]))
                    if c[:, 2].min() > NEAR:
                        s, _ = cam.scr(c)
                        r = skia.Rect(s[0, 0], min(s[2, 1], s[3, 1]) - 2, s[1, 0], max(s[2, 1], s[3, 1]) + 2)
                        p = skia.Paint(AntiAlias=True, Color4f=C4((0, 0, 0), 0.45),
                                       MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 6))
                        cv.drawOval(r, p)
        draw_figure(cv, cam, f, fogc, add=add)
    if ph is not None:
        pos, rot = ph
        s, z = cam.proj(pos)
        if z > NEAR:
            k = cam.F / z
            cv.save(); cv.translate(*s); cv.rotate(rot)
            cv.drawRoundRect(skia.Rect(-0.035 * k, -0.06 * k, 0.035 * k, 0.06 * k), 3, 3, fill_paint((0.02, 0.02, 0.03)))
            cv.drawRoundRect(skia.Rect(-0.035 * k, -0.06 * k, 0.035 * k, 0.06 * k), 3, 3, stroke_paint((0.25, 0.27, 0.32), 1.2))
            cv.restore()
    for (x, y, r, c, a) in add:
        glow(cv, x, y, r, c, a)
    S.draw_splashes(cv, cam, t, rain)
    S.draw_rain(cv, cam, t, rain)
    S.draw_rays(cv, cam, t, S.rays(t) * 0.5)

    img = snap(surf)[..., :3].astype(np.float32) / 255.0

    # ---------------- post
    fl = S.flash(t)
    img = img + fl * 0.06 * np.array([0.6, 0.7, 1.0], np.float32)
    lum = img.max(axis=2, keepdims=True)
    bright = img * np.clip((lum - 0.66) / 0.34, 0, 1)
    small = cv2.resize(bright, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    b1 = cv2.GaussianBlur(small, (0, 0), 5)
    b2 = cv2.GaussianBlur(cv2.resize(small, (W // 16, H // 16), interpolation=cv2.INTER_AREA), (0, 0), 6)
    bloom = cv2.resize(b1, (W, H)) * 0.6 + cv2.resize(b2, (W, H)) * 0.7
    img = img + bloom
    # grade
    tint = lerp(np.array([0.96, 0.98, 1.06]), np.array([1.06, 1.0, 0.92]), sr).astype(np.float32)
    img = img * tint
    img = img / (1 + 0.18 * np.maximum(img - 0.75, 0))      # soft shoulder
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    d = ((xx - W / 2) / (W * 0.62)) ** 2 + ((yy - H * 0.48) / (H * 0.6)) ** 2
    img = img * (1 - 0.42 * np.clip(d, 0, 1.6)[..., None] ** 1.3)
    # fade from black + end hold
    fade = win(t, 0.0, 0.35)
    img = img * fade
    gx, gy = int(hash01(t * 60, 1) * 60), int(hash01(t * 60, 2) * 60)
    img = img + GRAIN[gy:gy + H, gx:gx + W, None] * 0.012
    img = np.clip(img, 0, 1)

    # text on top (crisp)
    out = to_img(img)
    surf = skia.Surface(W, H)
    cv = surf.getCanvas()
    cv.drawImage(out, 0, 0)
    S.draw_texts(cv, t)
    # tiny watermark
    f = skia.Font(S.FONT_R, 24)
    txt = "@TheStickMaxTV"
    cv.drawString(txt, (W - f.measureText(txt)) / 2, H * 0.80, f,
                  skia.Paint(AntiAlias=True, Color4f=C4((1, 1, 1), 0.16)))
    return snap(surf)[..., :3]


def render_range(a, b, path):
    cmd = ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(S.FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "15",
           "-pix_fmt", "yuv420p", path]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fi in range(a, b):
        p.stdin.write(render_frame(fi / S.FPS).tobytes())
    p.stdin.close(); p.wait()


if __name__ == "__main__":
    mode = sys.argv[1]
    if mode == "still":
        for ts in sys.argv[2:]:
            t = float(ts)
            t0 = time.time()
            fr = render_frame(t)
            cv2.imwrite(os.path.join(OUT, f"still_{t:06.2f}.png"), cv2.cvtColor(fr, cv2.COLOR_RGB2BGR))
            print(t, f"{time.time()-t0:.2f}s")
    elif mode == "chunk":
        a, b, path = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
        render_range(a, b, path)
    elif mode == "video":
        t0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
        t1 = float(sys.argv[3]) if len(sys.argv) > 3 else S.DUR
        jobs = int(sys.argv[4]) if len(sys.argv) > 4 else os.cpu_count()
        fa, fb = int(round(t0 * S.FPS)), int(round(t1 * S.FPS))
        n = fb - fa
        bounds = [fa + n * i // jobs for i in range(jobs + 1)]
        procs, parts = [], []
        for i in range(jobs):
            part = os.path.join(OUT, f"part_{i:02d}.mp4")
            parts.append(part)
            procs.append(subprocess.Popen([sys.executable, __file__, "chunk", str(bounds[i]), str(bounds[i + 1]), part]))
        for p in procs:
            p.wait()
        lst = os.path.join(OUT, "parts.txt")
        with open(lst, "w") as f:
            for p in parts:
                f.write(f"file '{p}'\n")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy",
                        os.path.join(OUT, "loop_video.mp4")], check=True)
        print("done")
