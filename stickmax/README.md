# StickMax — The Scarf (v1)

31-second, 930-frame, 30 fps original episode. Scene construction and motion
QA use Blender; the finishing pass outputs a 1080 × 1920 H.264 vertical video.

## Prerequisites

Install `requirements.txt` in a Python environment supported by the pinned
Blender package. FFmpeg and ffprobe must be on PATH. The repository includes
the fonts, but excludes rendered frames, baked scenes and song.wav.

## Build and finish

From this directory:

```bash
python v1_scarf.py
python render_ep.py out/v1/v1_scarf.blend --spp 16
python audio/mix.py out/v1 --sfx-only
python post.py out/v1
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate -of json out/v1/final.mp4
```

To use the planned music, supply a cleared copy of the original beat-grid track
instead of `--sfx-only`: `python audio/mix.py out/v1 --music /path/song.wav`.
An unrelated track will not match the planned timing. SFX-only is explicit; a
missing soundtrack must never produce a silent final video by accident.

The tracked `episodes/v1/post.json` provides the caption/twist defaults on a
fresh build. Existing local post.json customizations are preserved.

## Native Blender fallback

Some Blender builds cannot load Python OpenEXR alongside their native
libraries. In this case build and render directly using Blender, then finish
with ordinary Python (OpenEXR, numpy, OpenCV, Pillow):

```bash
blender -b --factory-startup --python-exit-code 1 --python v1_scarf.py
blender -b --factory-startup --python-exit-code 1 --python render_direct.py -- out/v1/v1_scarf.blend --spp 16
python audio/mix.py out/v1 --sfx-only
python post.py out/v1
```

The direct renderer trades differential-render speed for compatibility.
Do not mix direct/hybrid frames or different sample/resolution settings in a
single final cache. Use a fresh output directory or clear/re-render the
entire affected cache when switching. For a two-frame isolated smoke check:

```bash
blender -b --factory-startup --python-exit-code 1 --python render_direct.py -- out/v1/v1_scarf.blend --frames 140,141 --spp 4 --res 180x320 --output out/v1_smoke
python post.py out/v1_smoke --frames 140,141 --no-mux
```

## Farm renders

Each worker must have a separate checkout and matching render settings.
Select consecutive shot names from `out/v1/shots.json`:

```bash
farm/render_part.sh v1 v1_scarf.py out/v1/v1_scarf.blend s01_wide,s02_her 16
```

The segment is video-only and stored in `../deliverables/v1/`. Add
`PUBLISH=1` only when you intend to commit/push the binary segment. Publishing
fails explicitly on a rebase conflict or unsuccessful push.

Run `python -m unittest discover -s tests` to check timeline selection.
The renderer's low-resolution smoke tests are not a substitute for watching
the full final short and reviewing it for frame, audio and caption quality.
