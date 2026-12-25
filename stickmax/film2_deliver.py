"""Finished pictures + words + sound -> the files to post.
python film2_deliver.py PNGDIR OUTDIR --handle @TheStickMaxTV [--cover 560]"""
import os, sys, argparse, subprocess
import numpy as np, cv2
from multiprocessing import Pool
from film2_overlay import Words, HOOK
from film2_grade import lift
from post import to709
ap = argparse.ArgumentParser(); ap.add_argument("png"); ap.add_argument("out"); ap.add_argument("--handle", default="@TheStickMaxTV"); ap.add_argument("--cover", type=int, default=505); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); W = {}


def one(q):
    f, v = q
    if v not in W:
        cv2.setNumThreads(1); W[v] = Words(a.handle, v)
    im = cv2.imread(f"{a.png}/{f:04d}.png")[..., ::-1].astype(np.float32) / 255; im = np.ascontiguousarray(lift(im)); W[v](im, f); return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8).tobytes()


def enc(out, wav, src=None):
    inp = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-"] if src is None else ["-i", src]
    v = [*to709("yuv420p"), "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "14", "-maxrate", "24M", "-bufsize", "36M"] if src is None else ["-c:v", "copy"]
    return ["ffmpeg", "-y", "-loglevel", "error", *inp, "-i", wav, "-map", "0:v", "-map", "1:a", *v, "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", "-t", "27", out]


if __name__ == "__main__":
    miss = [f for f in range(1, 811) if not os.path.exists(f"{a.png}/{f:04d}.png")]; assert not miss, miss[:20]
    os.makedirs(a.out, exist_ok=True); A = f"{a.out}/film2_A.mp4"
    with Pool(4) as p:
        for v in "AB":
            o = f"{a.out}/film2_{v}.mp4"; e = subprocess.Popen(enc(o, f"{HERE}/out/film2/mix.wav"), stdin=subprocess.PIPE)
            for b in p.imap(one, [(f, v) for f in range(1, 811)], 4):
                e.stdin.write(b)
            e.stdin.close(); assert e.wait() == 0
    subprocess.run(enc(f"{a.out}/film2_effects-only.mp4", f"{HERE}/out/film2/sfx_only.wav", A), check=True)
    im = cv2.imread(f"{a.png}/{a.cover:04d}.png")[..., ::-1].astype(np.float32) / 255; im = np.ascontiguousarray(lift(im)); w = Words(a.handle, "A"); w(im, a.cover); cv2.imwrite(f"{a.out}/cover.png", (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1])
    open(f"{a.out}/caption.txt", "w").write("They said sorry 99 times. One person just fixed it. Send this to the one who showed you.\n")
