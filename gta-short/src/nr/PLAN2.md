# STEP OFF: second-by-second plan (rebuild on the NewRich reference's own beats)

The brief, round 2: "too big, too much universe; replicate the reference's main elements; every second accounted for; no words cut off."
**Source of truth:** `StepOff.tsx` (frame numbers below are the code's). 30 fps, 150 BPM: 1 beat = 12 f = 400 ms. 1,344 f = **44.8 s**.

**Reference elements kept, in the reference's order:**
1. Hall of hamster wheels, grey suited stick men, red ties, green **SALARY** tickers counting up a cent at a time.
2. **BRO** / **YOU** white pill tags.
3. Ticker insert.
4. YOU looks at BRO, then a whip pan to the red-signed exit door.
5. YOU steps out, then BRO; handshake; **both rip their ties off**.
6. Walk out; the door opens; white-out.
7. Outside in the rain at a lone door frame; walking toward camera; **music drop**.
8. Staircase into the storm cloud.
9. Labelled boulders: **DEBT, SETBACKS, HATERS, GIVE UP**.
10. Battered arrival at the top in a sunset city.
11. Black-suit crowd welcomes them; gold end line.

**What's tightened vs the reference (67.2 s → 44.8 s):**
- Hook text on frame 0 (the reference has 3.6 s of establishing first).
- Drop at 20.8 s (the reference's is at 25.4 s).
- The 8 s of dead air is cut (tilt, black, flash-forward).
- They *pull each other up* after every hit, where the reference has each recover alone.
- The handshake has no arm-IK pop.
- Full sound design (the reference has music only).
- Every 3D text is checked by `clipList()`; overlay text is clamped to a safe area: x 60–1020, y 230–1590.
- Tickers that the frame edge would cut show a blank screen instead of half a number.

| Time (s) | Frames | Shot / move | What the viewer sees and hears, by second |
|---|---|---|---|
| 0.0–0.9 | 0–27 | 1 · diagonal crane-truck over the hall | Frame 0: **SAME WHEEL.** already on screen. Rows of wheels, men running, green tickers. Whoosh plus a soft hit; tick-tock music box |
| 0.4 | 12 | – | **SAME SALARY.** pops in gold on the beat (blip) |
| 1.0–2.3 | 28–71 | – | Crane settles toward the front row. Both lines fade 2.2–2.4 s |
| 2.4–4.3 | 72–131 | 2 · boom down | From the tickers down to two adjacent wheels. **BRO** tag (2.6 s) on the left, **YOU** (2.8 s) on the right |
| 4.4–5.9 | 132–179 | 3 · worm's-eye slide | One ticker fills the frame: **$3,195.14 SALARY**. **.15** at 5.0 s, **.16** at 5.6 s, a blip on each cent |
| 6.0–6.8 | 180–204 | 4 · whip pan (start) | Two-shot in the wheels. YOU slows, his wheel spins down |
| 6.5–7.5 | 196–227 | – | YOU looks at BRO (6.8 s). BRO's eyes dart; he keeps running |
| 7.6–8.0 | 228–240 | – | **Whip pan** left (whoosh) |
| 8.0–9.5 | 240–287 | – | Lands on the door: red sign **EXIT AT OWN RISK** fully in frame, red glow. Low drone |
| 9.6–11.1 | 288–335 | 5 · lateral truck | 9.9 s: YOU crouches. 10.0–10.4 s: hops out of the wheel (whoosh, landing step). 10.6–11.1 s: turns to BRO |
| 11.2–12.7 | 336–383 | 6 · pan YOU → BRO | 11.3 s: YOU waves, bubble **"you coming?"** (11.3–12.1 s). 12.0–12.5 s: the camera pans to BRO, who slows (12.2 s) and glances up at his ticker (12.4 s) |
| 12.8–14.3 | 384–431 | 7 · pedestal up | 13.2–13.6 s: BRO hops out. 13.7–14.3 s: both walk to face each other |
| 14.4–15.9 | 432–479 | 8 · half orbit | 14.5–15.1 s: **handshake**, three pumps, no pop. 15.5–15.9 s: hands to the tie knots |
| 16.0–17.5 | 480–527 | 9 · overhead top-down | 16.0 s: **both ties ripped off** (cloth snap ×2). 16.0–16.7 s: the ties tumble and land flat on the floor (two soft taps at 16.7 s). 16.5–17.1 s: they look down at the ties, then smile at each other |
| 17.6–18.5 | 528–556 | 10 · steadicam follow | From behind, walking to the door. Door swings open 17.9–18.4 s (creak) |
| 18.5–19.7 | 556–591 | – | Riser; **white-out** peaks at 19.2 s (boom), clears by 19.7 s |
| 19.2–20.7 | 576–623 | 11 · lens zoom-out | Outside: rain, an empty plain, the lone glowing door frame. 19.5 s: the pair step out, tiny; tags on. Rain bed and wet footsteps |
| **20.8** | **624** | 12 · reverse dolly | **DROP**: 808, claps, phonk bell lead. Frontal walk toward camera in the rain |
| 20.8–23.9 | 624–719 | – | Walking in step; 23.3 s: they glance at each other and half-smile |
| 24.0–25.5 | 720–767 | 13 · tilt up | At the foot of the stairs, sign **THE TOP ↑** fully in frame. 24.9 s: they look up; the tilt climbs the staircase into the storm cloud (whoosh) |
| 25.6–27.1 | 768–815 | 14 · parallel diagonal track | Side view, climbing (step taps). 26.1 s: **DEBT** boulder rolls in from the right (rumble), label 26.5–27.6 s |
| 27.2 | 816 | – | DEBT hits YOU (impact); he is thrown back 2.4 steps and sits |
| 27.4–28.7 | 822–862 | – | BRO turns, steps down, reaches (27.9 s), grabs (28.3 s) and pulls YOU up (28.7 s) |
| 28.8–30.3 | 864–911 | 15 · high rear + Dutch roll | Climbing; 29.3 s: **SETBACKS** boulder comes down at BRO, label 29.7–30.8 s |
| 30.4 | 912 | – | SETBACKS hits BRO (impact) |
| 30.6–31.9 | 918–956 | – | YOU turns back, reaches (31.1 s), grab (31.5 s), pulls BRO up (31.9 s) |
| 32.0–35.1 | 960–1055 | 16 · frontal crane up | **HATERS**: nine small rocks clatter down (from 32.2 s, one every ¼ s); label steady 32.4–33.9 s. They climb with arms over their heads; 33.3 s: a rock knocks YOU sideways, he keeps going |
| 35.2–35.6 | 1056–1069 | 17 · dolly zoom | Climbing; deep rumble |
| 35.6–36.4 | 1068–1092 | – | **GIVE UP** boulder out of the cloud, label 35.6–36.5 s; the vertigo pull runs. 35.7 s: they stop; 36.0 s: they brace together |
| **36.4** | **1092** | – | **Smash**: the boulder shatters on them; the music cuts dead; they're thrown back and land. Warm light starts to break through |
| 36.8–37.6 | 1104–1128 | – | Crawling up on hands and knees; heartbeat |
| 37.6–38.0 | 1128–1140 | – | They help each other stand, then climb (riser) |
| 38.4–39.9 | 1152–1199 | 18 · jib rise over the lip | **The top**: sunset, sea of clouds. They haul over the last steps, battered (dust, plasters), and smile. Major-key lift (D–B♭–C–D) |
| 40.0–43.1 | 1200–1295 | 19 · crane up and back | Gold-tied crowd applauding (applause), the city at sunset. 40.1 s: BRO bubble **"we made it."** 40.2 s: confetti pops |
| 41.3 / 41.7 | 1240 / 1252 | – | End line **TAG THE BRO** (white) then **YOU'D CLIMB WITH.** (gold), in the sky, inside the safe area |
| 41.9–42.7 | 1258–1282 | – | They look at each other; **fist bump** at 42.5 s (hit and shimmer) |
| 43.2–44.8 | 1296–1343 | 20 · helix rise | Both raise their arms. The camera spirals up over the rooftop; fade to black 43.9–44.8 s |

## Moves (each used once)
1. Diagonal crane-truck
2. Boom down
3. Worm's-eye slide
4. Whip pan
5. Lateral truck
6. Pan
7. Pedestal up
8. Half orbit
9. Overhead top-down
10. Steadicam follow
11. Lens zoom-out
12. Reverse dolly
13. Tilt up
14. Parallel diagonal track
15. High rear with Dutch roll
16. Frontal crane up
17. Dolly zoom
18. Jib rise
19. Crane up and back
20. Helix rise

## QA run
`StepOffQA` (the same comp with `debug`) paints a red flag in the top-left corner on any frame where a readable 3D text is part-off-screen.

- Checked 90 frames, one every 0.5 s, and none were flagged.
- Contact sheets were reviewed for every half second.

## Glitch pass (frame-by-frame motion scan)
The pose and head position of both men are exported for every frame and scanned for one-frame jumps inside a shot. What was fixed:
- **Hops out of the wheels (10.0 s, 13.2 s):** the crouch, air and landing poses now blend instead of snapping.
- **Wave (11.3 s):** the arm eases up and down.
- **Walk endings (14.3 s):** the stride fades into the stand.
- **Outside (19.5 s):** the walk starts gently.
- **Side glance (23.3 s):** the head turn is eased.
- **Every stair hand-off** (hit, sit, reach, pull, climb, brace, smash, crawl, stand, walk at 27.2–39.4 s) cross-fades over 8 frames, never across a cut.
- **HATERS knock (33.3 s):** eased in and out.
- **DEBT and SETBACKS boulders:** they used to slide through the gold railing. Now they bounce up and over it (lowest point at least 1.4 m above the 0.95 m rail) and fall away under gravity.
- **Run and climb cycles:** the pelvis height uses a soft maximum of the two legs, which removes the small hitch once per stride.

Re-scan result: 0 snaps, apart from the normal peak of the climb cycle. QA stills at 36 fixed frames show none flagged.

## Forensic pass (every frame, zoomed)
Every rendered frame was pulled out and reviewed on contact sheets: full frames, plus crops centred on the two heroes. Anything suspicious was checked again at 1:1. What was found and fixed:

**Stairs (25.6–40 s)**
- The climb used a flat-ground stride: the leading foot sank up to 50 cm into the steps and the trailing foot hung in the air in front of a riser.
  - Now the legs use two-bone IK. Each shoe plants level on a real tread, two treads per stride, and swings up over the nosing.
- **Feet sinking into the treads** whenever the pair stand, turn or reach.
  - A contact solve now keeps every body point on the stepped treads. Bodies that are sitting, lying or crawling rest on the nosing line instead.
  - The solve is speed-limited so it never pops, and it never reaches across a cut.
- **Hits:** after DEBT and SETBACKS they sit down hard, torso upright, with both feet planted flat on the treads above (leg IK). Then they get pulled up over about half a second.
- **GIVE UP:** they are flung back onto their backsides with their arms up. They roll forward onto hands and knees, crawl with the torso along the slope, and ease to a stop before standing.
- **No float at the impacts.** At 27.2 s, 30.4 s and 36.4 s the pair used to rise 30–50 cm while being knocked back.
  - The fall now drives the hip down onto the step edge, and the feet swing clear of the step edges along a set path.
  - The grounding only ever lifts, and eases each one-riser step over a few frames, so nothing pre-lifts before a hit.
  - Head height now drops steadily through every hit and rises steadily through every get-up.
- **Get-up:** hip and feet travel together from the seat to the climbing stance. BRO's pull now lasts 14 frames, like YOU's.
- **Standing, turning and helping:** both feet stay planted on real treads. Bodies no longer bob 40 cm when they stop climbing.
- **Dolly zoom:** now shot from near-rear, so the two men no longer stack into one silhouette.
- **DEBT side track:** the camera eases back after the hit, so YOU never leaves the frame.
- **SETBACKS label:** lifted above BRO's head.

**Hall (0–20 s)**
- Back-row tickers that were hidden behind the front row, or cut by the frame edge, now show a small chart instead of half a number.
- **Handshake to tie rip (15.4–16.7 s):**
  - The reach for the knot used to swing both hands out until they met between the two men, like a second handshake.
  - Now the hand rises up the shirt front: at least 38 cm between the hands at every frame.
  - The rip and the arm drop go out to the side, never across the front.
- **Ripped ties:** the tumble now spins down into the landed pose, where it used to flip flat in one frame on touchdown.

**Overlay**
- A tag that would blink on for a frame or two next to a label now fades, or stays hidden.
- Tags follow each head's real position from the skeleton, so they stay correct for fallen or tilted bodies.
- A tag that would sit on the other man's face slides sideways off it, and tag positions are smoothed over 7 frames (no jitter).
- Tags have a thin dark ring, so the white **YOU** pill still reads against the glowing door.

**Everywhere**
- Shoes stay level with the floor; the toes no longer dip in.

**Checks run on the result**
- Pose-snap scan: 0 flags.
- Stair penetration: none above 2 cm on any frame from 24 s to 40 s.
- Head acceleration spikes: only at the deliberate impacts.

## Forensic pass 2 (zoomed, every frame of the stair half and the ending)

**Hall**
- Tickers on the back rows show from the boom-down onward, so no half-cut digits show behind the front screens.

**Tags and labels**
- Smoothing now eases off when a tag drifts more than 8 px from the head, so it keeps up through hops and landings (max offset 9 px).
- Tags read the drawn head (including squash and head tilt), not a separate estimate.
- No tags on the steadicam shot (EXIT sign) or the tilt-up (THE TOP sign), where they crowded the signage.
- A label held at the screen edge fades out instead of popping in over empty stairs (DEBT).
- HATERS sits centred above both heads, clear of YOU's arm and both tags.

**Stairs and ending**
- The GIVE UP debris now spreads from the boulder's whole volume and bursts sideways high over both rails, then drops off the flight. It never touches the climbers, and no piece hovers or lies in their path.
- The stair rails are hidden from the plaza shot onward (1200 on), so the rail end no longer pokes in at the frame edge.
- The HATERS rocks no longer roll through the climbers' legs (they had passed up to 23 cm into the bodies). Each now kicks off a step and sails over both heads, clearing every body part by at least 25 cm and the lens by 0.74 m.
- The plaza draws its own choreography from frame 1200 (walk to the crowd, fist bump, both arms up in the helix), the same motion the tags and the "we made it." bubble follow. Before, the tags floated among the crowd, 150–250 px above the drawn heads.
- In the fist bump and the raised hands, the hands meet knuckle to knuckle (0.12 m apart, exactly two hand radii) instead of crossing through each other.
