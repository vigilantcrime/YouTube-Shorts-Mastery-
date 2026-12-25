# How to make one film in this style

The finished example is video 12, "How many fake friends to find a real one?": `v12_fake_friends.py` (acting, cameras), `stage_v12.py` (set, light, materials), `body_v12.py`, `props_v12.py`, `finish_v12.py` (weather, bloom, film tone), `overlay_v12.py` (words, score), `audio/mix_v12.py`, `qa_v12.py`, `deliver_v12.py`. Read `lessons.md` first: every fault in it has already been paid for once.

## The story shape

1. Frame 1 is already mid-action, with a question or claim readable within one second and a two-sided score (one side climbs, the other stays 0).
2. The viewer is sure they know how it ends.
3. The answer was in plain sight from shot 1. It is never the brightest, sharpest or most central thing before the reveal.
4. The low point: sound cuts dead, the figure is alone, the words land.
5. One small physical act turns it. The body reacts first, colour second. The second score goes 0 to 1.
6. Three flashbacks, 12 frames each, same cameras, everything dim except the answer.
7. The last frame matches frame 1, so it loops.

It must work on mute. If a beat needs words to be understood, fix the acting.

## Choosing the next story

Every film must pass all five before any modelling starts:

1. **A question everyone has asked about their own life**, short enough to read in one second. Format that has held viewers best so far: "How many ... until / to find ...?"
2. **One strong feeling**: betrayal, loyalty, regret, being unseen, a parent's sacrifice, loneliness, pride, envy, forgiveness, or time running out.
3. **A score that makes people wait**: one side climbs, the other stays at 0 until the end.
4. **A twist that was in plain sight**, so people watch again.
5. **Someone to send it to.** Finish the sentence "Send this to the person who ...". If it does not finish easily, choose another story.

Mix for each batch of six: four close to what is working (same format, new feeling and new question), one with a new question type, one with a new setting or ending. Change one main thing at a time, so the numbers can say what helped. Never tell the same story twice.

Ideas not yet made: how many favours until they say thank you; how many times he said "I'm fine"; how many people clap when you win; how many invitations until they stop asking; how many times did Dad wait up; how many friends when the money is gone; how many second chances is too many; who still calls when you have nothing to give; how many goodbyes before the last one.

Turning viewers into followers: same hero, same world and same question format every time, so it reads as a series. The caption is one line of feeling, then one short reason to follow (for example "A new question every day."), which must stay true.

Judge a film against others at the same age, in this order: left in the first 3 seconds, share of the film watched, sends and saves per view, then followers gained. High early exits: change frame 1 and the title. Good start but short watch: change the middle. Watched but not sent: change the feeling or the ending.

## The director's standard (from the user, 25 Dec 2026)

- Every shot needs a deliberate composition, movement, light, focus of attention, timing and continuity with its neighbours. If you cannot say in one line what a shot makes the viewer feel, cut it or change it.
- The picture tells the story. Never use static text, simple zooms or stock transitions in its place.
- Test before spending: stick preview, one still per shot, ten frames in a row, and only then the full render.
- Keep what has passed. Repair only the faulty frames, or only the faulty part of the picture.
- Judge the rendered frames with your eyes, not the code or the log. A clean render of an unattractive film is a failure.

## Picture

- 1080x1920, 30 fps, about 27 s (810 frames). Full Blender scene on every frame, fixed noise seed, 24 samples plus denoise.
- Blue = cold, alone. Warm cream with a glowing red heart = cared for. Metallic gold = rich, no heart glow. No grey. One accent colour belongs to one thing only.
- No faces, mouths, dialogue or narrator. Posture tells everything: small wind-up, clear pose held long enough to read, settle. Heads lead, then chest, then feet. Weight shifts before steps. Feet never slide. Hands visibly touch what they hold.
- Heads are full circles in every frame. Hands and feet never glitch.
- Words and score inside x 65-1015, y 280-1240. Score pills y 280-390, story text y 420-570 (roman line, then bold italic line), heads below y 620 when text shows. Below y 1150 keep important things left of x 850. Handle watermark as in video 12.
- No emojis, zoom effects, shake or extra text.

## Sound

- The supplied song only, cut on the beat so the last frame runs into the first. Starts on frame 1. Cuts dead at the low point (wind only), returns warm at the turn.
- Every action has a clean sound. The last three shots are 3 to 6 dB louder than the first three. The last half second is not silent. True peak at or below -1 dBTP, about -12.5 LUFS.

## Order of work

1. Write the shot list with frame numbers.
2. Stick preview, muted. Every acted moment must be readable here. Run the motion checks (copy `qa_v12.py`) until there are no real faults.
3. Render one still per shot on this machine. Fix light, materials and layout.
4. Render ten frames in a row from each shot at half size. Look for jumps, sliding, flicker.
5. Only then render all frames on the farm: put `{"render":"render_x.py","finish":"finish_x.py","spp":24,"scale":1.0,"jobs":["1:11","12:22"]}` in `farm/film.json` on a `claude/film-*` branch and push. About 11 frames per job, about 2.7 minutes per frame. Pictures come back as run artifacts `film_<n>`, kept 5 days.
6. Look at the finished frames at full size and in sequence. Re-render only what fails.
7. Assemble, run the checks, show it to one fresh viewer who knows nothing about it, fix, deliver.

## Pass or fail

1. Frame 1 shows the question, the score and an action in progress.
2. Words and score inside the limits.
3. The hidden answer is visible in every early shot and in all flashbacks, at the same place.
4. A fresh viewer understands the story and does not name the answer before the reveal.
5. The score only rises, and says exactly what the picture shows.
6. The accent colour appears nowhere else.
7. Hands, feet, heads, props and ground are clean at 100%.
8. Loudness per shot as above.
9. The last frame sits beside frame 1 like a neighbour.
10. No jumps, sliding, flicker or changing noise in ten frames in a row of every shot.

Never call a film finished if a check failed. Say which one.

## Deliver

Version A, version B (same film, different opening words), effects-only, `cover.png` (important things y 280-1240), `caption.txt`. H.264, 30 fps, AAC, under 100 MB.
Videos and the song never go into this repository.

## Render quality

The user decided on 25 Dec 2026: do not cut the light calculations. Every film uses 24 samples and the `ACCURATE` denoising prefilter. Save time elsewhere: test before a full render, and redo only faulty frames or areas.

Light must be good on a phone in daylight: under about 8% of the picture near black (below 12 of 255) and a median brightness near 50 across the film, as in video 12. The hero is always the best-lit thing, with a clear edge light against the background. Check this on the stills, before the full render.
