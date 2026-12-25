"""Finished pictures + words + sound -> the files to post.
python film5_deliver.py PNGDIR OUTDIR --handle @TheStickMaxTV [--cover 560]"""
import os, sys, argparse, subprocess
import numpy as np, cv2
from multiprocessing import Pool
from film5_words import Words
from post import to709
from film5_grade import lift, kerb
import film5_watched as V5
ap = argparse.ArgumentParser(); ap.add_argument("png"); ap.add_argument("out"); ap.add_argument("--handle", default="@TheStickMaxTV"); ap.add_argument("--cover", type=int, default=300); a = ap.parse_args()
HERE = os.path.dirname(os.path.abspath(__file__)); W = {}


def one(q):
    f, v = q
    if v not in W:
        cv2.setNumThreads(1); W[v] = Words(a.handle, v)
    im = cv2.imread(f"{a.png}/{f:04d}.png")[..., ::-1].astype(np.float32) / 255; im = np.ascontiguousarray(lift(kerb(im, f, V5))); W[v](im, f); return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8).tobytes()


def enc(out, wav, src=None):
    inp = ["-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-"] if src is None else ["-i", src]
    v = [*to709("yuv420p"), "-c:v", "libx264", "-profile:v", "high", "-preset", "slow", "-crf", "14", "-maxrate", "24M", "-bufsize", "36M"] if src is None else ["-c:v", "copy"]
    return ["ffmpeg", "-y", "-loglevel", "error", *inp, "-i", wav, "-map", "0:v", "-map", "1:a", *v, "-c:a", "aac", "-b:a", "320k", "-ar", "48000", "-movflags", "+faststart", "-t", "27", out]


if __name__ == "__main__":
    miss = [f for f in range(1, 811) if not os.path.exists(f"{a.png}/{f:04d}.png")]; assert not miss, miss[:20]
    os.makedirs(a.out, exist_ok=True); A = f"{a.out}/film5_A.mp4"
    with Pool(4) as p:
        for v in "AB":
            o = f"{a.out}/film5_{v}.mp4"; e = subprocess.Popen(enc(o, f"{HERE}/out/film5/mix.wav"), stdin=subprocess.PIPE)
            for b in p.imap(one, [(f, v) for f in range(1, 811)], 4):
                e.stdin.write(b)
            e.stdin.close(); assert e.wait() == 0
    subprocess.run(enc(f"{a.out}/film5_effects-only.mp4", f"{HERE}/out/film5/sfx_only.wav", A), check=True)
    im = cv2.imread(f"{a.png}/{a.cover:04d}.png")[..., ::-1].astype(np.float32) / 255; im = np.ascontiguousarray(lift(im)); w = Words(a.handle, "A"); w(im, a.cover); cv2.imwrite(f"{a.out}/cover.png", (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)[..., ::-1])
    open(f"{a.out}/caption.txt", "w").write("99 people watched. The one with nothing helped. Send this to someone who would stop. Follow for the next question.\n")
