# Lessons: "How many fake friends to find a real one?"

## What went wrong, and what fixed it

| Problem | Cause | Fix |
|---|---|---|
| Dark smear on the pavement | A mirror-flat puddle patch reflected the black shelter roof | Pavement evenly wet, no mirror patch |
| Pink balls on the pavement | Lights inside the hearts showed up in reflections | Heart lights hidden from reflections |
| The real friend was noticed too early | He sat in clear view beside the main man | Cameras moved so he is mostly hidden behind the main man or the crowd |
| The single coin could not be read in the jar | It lay flat, edge to the camera | It leans on the back of the glass, face to the camera, with a soft glow |
| Time-lapse crowd covered the main man | People passed in front | Everyone passes behind him |
| Time-lapse crowd smeared into torn gold shapes | Very long motion blur on people moving at 8x speed | Shutter cut from 0.9 to 0.24 of a frame |
| Time-lapse fade looked grey | Straight blend from warm to blue | Cold climbs from feet and hands, heart goes last |
| Flashbacks looked grey | Colour removed | Midnight-blue tint, friend kept lit |
| "Thank you." sat on their heads | The camera was still tilting | Words start at frame 657 |
| Arms jerked when people turned to leave | Swing began on one frame | Swing eases in |
| The laugh could not be read on mute | Smoothing for the arms also flattened it | Hand on belly, whole chest rocks; smoothing starts only after the laugh |
| His hands lit up in one frame | Glow started at full strength | Glow fades in over about five frames |
| Dark speck on a leg | Sliver triangles in the body mesh | Mesh relaxed before rendering |

## Settings to reuse

- 1080x1920, 30 fps, 810 frames, full scene rendered on every frame, fixed noise seed, 24 samples plus denoise.
- Words are added after rendering, so text changes never need a new render.
- Score pills at y 280-390, story text at y 420-570, heads below y 620.
- `python qa_v12.py` before any render: sliding feet, jerks, bodies passing through each other, score order.
- Render farm: list the frames in `farm/v12.json` and push. Only changed frames are rendered again.
- Sound: music and effects at about -12.5 LUFS, true peak under -1 dBTP, near silence in shot 5 before the coin.

## Next time

- Judge every action as a muted stick preview first. If it cannot be read there, it will not be read when finished.
- Look at ten frames in a row of every shot before the full render, not after.
- Re-check acted moments after any smoothing.
