# StickMax video engine

Code-rendered stick-figure Shorts in the channel's look ("Through the Storm"):
chunky outlined figures, rainy night city, wet reflective ground, bloom,
red-scarf hero, glowing heart, serif captions, storm-to-sunrise grade.
Every frame is a pure function of time, rendered at 1080x1920 / 60 fps.

## Episode 1: THE LOOP (40 s)
A grey crowd marches on a giant treadmill in the rain, staring at phones.
*Everyone is running. Nobody is moving.* The red-scarf guy's phone dies, he
looks up, steps off, his heart re-ignites, he climbs out of the storm into
the sunrise. Back in the crowd, one more person looks up. *Step off the loop.*

## Files
- `engine.py` – camera/projection, FK/IK figure rig, figure + scarf + heart drawing, textures
- `story.py` – the episode: timeline, hero choreography, crowd, cameras, world, captions
- `render.py` – compositor (sky, reflections, bloom, grade) and parallel renderer
- `audio.py` – original score + sound design synced to the story's events

## Usage
```bash
pip install skia-python opencv-python-headless scipy numpy
python render.py still 9.5 26.5        # preview frames -> out/
python render.py video 0 40 4          # 4 parallel workers -> out/loop_video.mp4
python audio.py                         # -> out/mix_full.wav, out/sfx_only.wav
ffmpeg -i out/loop_video.mp4 -i out/mix_full.wav -c:v copy -c:a aac -b:a 256k -shortest out/THE_LOOP.mp4
```
To make a new episode, copy `story.py`: change the timeline, poses (`pose(...)`),
cameras (`camera(t)`), captions (`TEXTS`) and the music cues in `audio.py`.
