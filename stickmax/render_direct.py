"""Native Cycles alternative to differential EXR rendering.

Run inside Blender, avoiding optional OpenEXR Python bindings in Blender's
process. Use a separate --output directory for previews to protect final caches.
"""
import argparse
import json
import os
import sys
import time
import bpy

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from frame_ranges import shot_frames

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("blend")
    ap.add_argument("--shots", default="")
    ap.add_argument("--frames", default="")
    ap.add_argument("--spp", type=int, default=16)
    ap.add_argument("--res", default="720x1280")
    ap.add_argument("--output", help="Alternative episode directory for previews")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    source = os.path.dirname(os.path.abspath(args.blend))
    with open(os.path.join(source, "shots.json")) as fh:
        meta = json.load(fh)
    frames = shot_frames(meta, args.shots)
    if args.frames:
        fa, fb = map(int, args.frames.split(","))
        if not 1 <= fa <= fb <= meta["nf"]:
            ap.error("Invalid frame range")
        frames = [f for f in frames if fa <= f <= fb]
    if not frames:
        ap.error("No frames selected")
    w, h = map(int, args.res.split("x"))
    if min(w, h, args.spp) <= 0:
        ap.error("Resolution and samples must be positive")
    output = os.path.abspath(args.output or source)
    if (w, h) != (720, 1280) and output == source:
        ap.error("Use --output for lower-resolution test renders")
    lin = os.path.join(output, "lin")
    os.makedirs(lin, exist_ok=True)
    if output != source:
        import shutil
        for name in ("shots.json", "post.json", "mix.wav"):
            path = os.path.join(source, name)
            if os.path.isfile(path):
                shutil.copyfile(path, os.path.join(output, name))
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath(args.blend))
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = args.spp
    sc.cycles.device = "CPU"
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = w, h, 100
    sc.render.use_persistent_data = True
    sc.render.use_border = False
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.exposure = 0
    sc.render.film_transparent = False
    if hasattr(sc.render.image_settings, "media_type"):
        sc.render.image_settings.media_type = "IMAGE"
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.image_settings.color_depth = "16"
    sc.render.image_settings.exr_codec = "ZIP"
    # Explicit camera selection keeps shot boundaries exact even in partial jobs.
    sc.timeline_markers.clear()
    fps = float(meta["fps"])
    start = time.monotonic()
    for f in frames:
        final = os.path.join(lin, f"{f:04d}.exr")
        if os.path.isfile(final) and not args.force:
            continue
        shot = next(s for s in meta["shots"] if round(s["t0"] * fps) < f <= round(s["t1"] * fps))
        sc.frame_set(f)
        sc.camera = bpy.data.objects[shot["cam"]]
        temp = final + ".tmp.exr"
        sc.render.filepath = temp
        bpy.ops.render.render(write_still=True)
        os.replace(temp, final)
        print(f"frame {f} ({shot['name']}) in {time.monotonic() - start:.1f}s", flush=True)

if __name__ == "__main__":
    main()
