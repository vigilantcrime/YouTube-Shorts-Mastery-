# NewRich "Rat race → New Rich" reel: frame-exact reverse-engineer

Source: Instagram reel by NewRich (5 Dec 2026). 720×1280, 30 fps, 2,017 frames = **67.233 s** (audio 67.358 s), H.264 + AAC 44.1 kHz stereo, −14.1 LUFS integrated, LRA 10.8.
1 frame = 33.33 ms. Times below are `ms (frame)`. Cuts were found by frame-difference analysis; brightness and music were measured, not guessed.

## 1 · The formula in one line
Two named stick men (**BRO**, **YOU**) → trapped in a money loop → one notices an exit → both walk out → choose a path → labelled obstacles knock them down → they arrive battered → a crowd welcomes them → brand line. **No voiceover, no captions.** The only text is world signs, the BRO/YOU tags and the brand line at the end. A music bed carries the whole story.

## 2 · Look
- **Characters:** sphere heads (off-white, dot eyes, tiny brows), boxy grey suits, thin grey cylinder limbs, black pill shoes, red tie. All extras are identical, so the two tags are the only way to tell BRO and YOU apart.
- **Tags:** white rounded pills with a down-pointer, "BRO" and "YOU" in black condensed caps. They float about 0.4 head-heights above each head and track it in 3D. Pop-in takes about 100 ms.
- **Grade:** Act 1 is cold grey-blue (frame luma about 75/255). Act 2 is wet brown-grey with rain (about 80–100). Act 3 is warm peach sunset (120–175). The brightness climbs the whole way: a light arc = the emotional arc.
- **Render:** flat-shaded toon 3D with soft contact shadows, light fog on depth, and no motion blur.

## 3 · Shot list (ms / frame)
| # | In → out | Shot | Camera | Story / on-screen |
|---|---|---|---|---|
| 1 | 0 (f0) → 3,633 (f109) | Rat-race hall: rows of hamster wheels, suited men running, green LED **SALARY** tickers ($2,230.69, $3,195.12…) counting up 1 cent about every 330 ms | High ¾ establishing, slow crane down + truck right | Exit door with red **ENTRY AT OWN RISK** sign far left (seeded at 0 ms) |
| 1b | 3,667 (f110) → 5,367 (f161) | Same take: fast push into the wheel rows (frame diff jumps to 24, then sits at about 11 per frame, i.e. a high-speed move) | Rush-in | **BRO** and **YOU** tags pop at about 3,900 ms in adjacent wheels |
| 2 | 5,400 (f162) → 6,667 (f200) | Insert: one ticker, **$3,195.14 → .16 SALARY** | Worm's-eye up at the board, slight drift | "Pennies." The joke is the slow count |
| 3 | 6,700 (f201) → 8,733 (f262) | Wheels medium | Slow truck | YOU looks at BRO; BRO's eyes dart around |
| 3b | 8,767 (f263) → 9,500 (f285) | Whip pan left (diff 21) | Whip | Lands on the exit door: **ENTRY AT OWN RISK**, red glow |
| 3c | 9,500 → 10,467 | Over-the-shoulder | Locked | YOU steps out of his wheel, looks at the door |
| 4 | 10,500 (f315) → 10,800 | Reverse | Cut | YOU standing, BRO still in his wheel behind |
| 4b | 10,833 → 11,300 | Whip to door, then back (12,433 → 12,833) | Whip ×2 | Looks between BRO and the door |
| 4c | 12,833 → 17,800 (f534) | Medium two-shot | Slow arc | 13,000: BRO climbs out. 14,000: they face off. 15,000–16,000: handshake. 16,500–17,000: **both rip their red ties off**. 17,500: ties on the floor |
| 5 | 17,833 (f535) → 19,433 | Behind them, wide | Follow | Walk to the door; ties left on the floor |
| 6 | 19,467 (f584) → 20,433 | Low, closer | Push | Sign fills the top third |
| 7 | 20,467 (f614) → 22,300 | Door opens, light floods out | Push into light | **White-out**: luma 97 → 236 peaks at 22,300 |
| 8 | 22,300 → 23,667 (f710) | Through the white: outside, rain, a lone door frame standing in the middle of nowhere | Fade from white | Tiny pair in the doorway |
| 9 | 23,700 (f711) → 26,533 | Frontal, rain | **Dolly back** as they walk toward camera | **25,400: MUSIC DROP** (−28 dB → −17 dB, bass appears). 26,000: a sweat/rain drip on the head |
| 10 | 26,567 (f797) → 27,967 | Behind them: four staircases under a storm cloud, signs **OPPORTUNITY 2 / 3** | Slight push at 27,233 | The choice |
| 11 | 28,000 (f840) → 31,600 | Truck right past the signs: **OPPORTUNITY 1** (cream) 28,000 · **2** (navy) 28,800 · **3** (bronze) 29,600 · **4** (slate) 30,400 | Lateral truck, one sign per 2 beats | Signs land on the beat |
| 12 | 31,633 (f949) → 35,000 | From the base: four stairs rising into the cloud | Slow tilt up | Scale and fear |
| 13 | 35,000 → 35,700 | **Fade to black** (luma 5) | — | Breath |
| 14 | 35,700 → 39,567 | From black, rise up the stairs to the top: a sunset city, palms, then a plaza of black-suited rich men, cars and a fountain (luma 175) | Crane up and over the top | The dream, shown before it is earned |
| 15 | 39,600 (f1188) → 42,400 | Hard cut back to the rain: BRO/YOU face to face, handshake | Locked medium (40,967 reframe) | Commitment |
| 16 | 42,433 (f1273) → 43,467 | Side view on the stairs: YOU leading | Side | Climb |
| 17 | 43,500 (f1305) → 45,667 | **DEBT** boulder rolls in and hits YOU about 44,000; he is down, and up again by 45,000 | Side, higher | Obstacle 1 |
| 18 | 45,700 (f1371) → 48,167 | **SETBACKS** boulder takes BRO out about 47,000 | High side | Obstacle 2 |
| 19 | 48,200 (f1446) → 51,333 | High from behind, fog: **HATERS** rock bounces down and hits YOU about 49,000; up by 50,500 | High rear | Obstacle 3 |
| 20 | 51,367 (f1541) → 55,033 | Two stairs, the sunset city now visible ahead: two **GIVE UP** boulders shatter on impact about 52,500; debris; they crawl, then stand, bruised and bloodied | Frontal from above | Obstacle 4. The world warms (luma 102 → 120) |
| 21 | 55,067 (f1652) → 57,600 | Flash-cut to the top landing, peach light, fog | Rising | Arrival |
| 22 | 57,633 (f1729) → 58,467 | Frontal: they haul over the top, beaten up | Low frontal | — |
| 23 | 58,500 (f1755) → 62,000 | Facing camera, a crowd of black suits behind them; **"Welcome to (New Rich)"** in gold, confetti | Slow arc | **Brand line** at about 59,000 |
| 24 | 62,033 (f1861) → 63,033 | Side, close: walking past, confetti | Truck | — |
| 25 | 63,067 (f1892) → 66,300 | Behind them into the plaza; fountain, red and yellow sports cars, the crowd parts | Crane up and back | Fade to black from 66,300 to 67,233 |

## 4 · Sound (measured)
- **About 143.5 BPM** (beat ≈ 418 ms), one licensed-style trap/phonk instrumental, no SFX layer at all (no footsteps, impacts, doors or rain).
- 0 → 25,400 ms: thin, high-register intro at about −28 dB short-term, with almost no bass (bass/high ratio 0.2–0.3).
- **25,400 ms drop**: the 808 comes in (−17 dB, bass/high ratio up to 7.3). After that, heavy sub hits every 2 bars at about 26.5, 31.0, 37.4, 44.0, 50.6, 52.0, 57.0, 63.0 and 64.5 s. The obstacle impacts land on or near these hits.
- Integrated −14.1 LUFS.

## 5 · What it does well (keep)
1. Two named characters → "tag your bro" comments and shares.
2. A universal metaphor read in one second (money wheel / stairs).
3. The light grades from grey to gold: the emotional arc is legible with the sound off.
4. Obstacles are labelled with real-life words (DEBT, SETBACKS, HATERS, GIVE UP).
5. Cuts land on beats after the drop.

## 6 · Where it leaks (fix = the "100× better" brief)
1. **Hook is slow**: 3.6 s of establishing before anything happens, and no question on frame 1.
2. **Drop arrives late** (25.4 s = 38%). A third of the video plays on a −28 dB intro.
3. **Dead air**: the 3.4 s tilt (31.6–35.0) plus the 0.7 s black plus a 3.9 s flash-forward. About 8 s with no character action.
4. **No sound design.** Every impact, door and step is silent. Most of the "feel" is left on the table.
5. **No turn**: BRO and YOU never need each other. They get hit separately and recover separately, so the friendship is only a label.
6. **Payoff is generic** (a crowd plus a brand line), and the brand text is small and low contrast.
7. **Glitchy limbs**: arm IK pops during the handshake (about 15.0 s), and shoes slide on the stairs.
8. 720p source, soft text, no motion blur on the 3.67 s rush-in (it judders).
