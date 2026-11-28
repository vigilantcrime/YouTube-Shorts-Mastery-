# VIGILANT CRIME — "THE GOLD TRAIL" (Brink's-Mat, 1983)
### Master production brief: format, research, storyboard and build instructions

**Inputs used**
- Reference video: Google Drive file `1GOZAq5tOmQbIMiKdkoyB1vkJmRolQU_b`. 12:50 (770.5 s), 640×360, 30 fps. It's a GTA 6 "every gang" map-storytelling video. I analysed it with automatic cut detection, contact sheets at 8-second and 2-second intervals across all 12:50, frame-accurate sheets at 0.25–0.5 s for two sequences, a word-timed transcript (speech model), EBU R128 loudness and an audio transient scan.
- Script: ElevenLabs voiceover `Big_eleven_v4.mp3`, 6:16 (376 s), 979 words (about 156 wpm). It was transcribed with word timings, and every timecode below comes from those timings.

**Limits, stated plainly**
- I couldn't listen to the audio like a person. The sound design notes come from measurements, not listening.
- Wikipedia and the Wikimedia API are blocked from this server (HTTP 429 / DNS). Fact checks used web search results, and image licences come from each file's Commons or Geograph page as returned by search. **Re-open every file page before download** to confirm the licence and author.

---

## 1. Reference reverse-engineering report

### 1.1 The measured numbers

| Metric | Reference | What it means |
|---|---|---|
| Length / words | 770 s / 3,090 words | **241 wpm**: very dense narration, no pauses |
| Hard cuts | 24 in 12:50 (25 shots). Median shot 15.2 s, longest 156 s | Almost the whole video is **one continuous virtual camera** moving over a single stage. Hard cuts happen only when it drops into full-screen footage. |
| Visual changes | A new element at least every 2 s (every 2-second sample in the 0:00–1:00 sheet differs) | The picture changes about every 2 s, even when there's no cut |
| Element entry | Cards 0.25–0.5 s (slide + fade). Chips and badges 0.25 s (scale-pop). Map plane about 0.3–0.5 s (rises out of the void) | Snappy entries, never slow fades |
| Loudness | −12.1 LUFS integrated, **LRA 2.0 LU** | Narration is heavily compressed and always on top |
| SFX | High-frequency transients line up with the big events only: map reveal (≈22.9 s), cut to footage (41.9 s), rolling year counter (62.7–64.5 s), "DEPORTED" stamp (76.2 s). The 0.25 s chip pops at 17.0–17.5 s have no measurable hit. | Restrained: one hit per *major* beat, small pops stay quiet |

### 1.2 The stage (the core trick)
Everything lives on **one dark violet void** with a faint perspective grid and star dust. The map, document cards, photo cards, counters and diagrams are all objects on that stage. The camera travels between them instead of cutting, so 12 minutes feel like one unbroken investigation. Full-screen footage is the only thing that cuts in and out of the stage.

### 1.3 Timecoded breakdown

| Time | What happens visually | Length | Trigger for the change | What the viewer learns | How Vigilant Crime adapts it |
|---|---|---|---|---|---|
| 0:00–0:02 | Dim, moody cold-open footage | 2 s | First sentence starts | Mood before facts | A 2 s dark establishing frame of the trading estate before the first fact |
| 0:02–0:04 | Two rolling digit tiles "1 3" with a "DAYS LEFT" chip and date pill | 2 s | The spoken number "thirteen days" | Stakes and urgency as a number | Rolling tiles for **06:40 → 26·11·1983**, our cold-open timestamp |
| 0:04–0:09 | A fan of tilted screenshot cards. A browser-window card holds a grid of shots with "NEW" tags. | 5 s | "posted a bunch of new screenshots" | Where the evidence comes from | The "source window": every claim's source opens in an in-world document window (court record, newspaper, official page) |
| 0:10 | Full-frame still, lower-third name in big gradient type, small "RETURNING GANG" chip | 2 s | Gang name spoken | Who this is | Lower-third name plate: **ROLE · NAME · OUTCOME** (e.g. "INSIDE MAN · ANTHONY BLACK · 6 YEARS") |
| 0:12–0:15 | Magazine object tilts in 3D, then opens to an article page | 3 s | "Edge magazine posted" | Second source | A newspaper or court record shown as a physical object that tilts and opens, not a flat slide |
| 0:16.0–0:20 | **Spotlight vignette** isolates one group inside a still. A label chip pins to it. At 0:17.0 a photo card slides in from the right (0.5 s). At 0:17.5 a circular mini-map badge pops with a place label (0.25 s). | 4 s | "the biker club that basically runs Ambrosia" (the place is named → the map badge appears) | Who, plus where they're from | **Spotlight + mini-map badge** whenever a person is tied to a place (Noye → Kent, Wilson → Marbella) |
| 0:20–0:22.5 | Cut to a tighter crop of the same image. A hand-drawn ellipse draws on in about 0.25 s. | 2.5 s | "a handoff" | Points to the detail that matters | Marker ellipse on exactly the spoken object (a gold bar, a vault, a signature) |
| 0:22.5–0:30 | **Tilted isometric map** rises from the void. Portrait-pin marker A, then marker B, then a curved line drawn A→B, then "?" nodes pop in. | 7.5 s | "from a whole other part of the map" | Geography *is* the argument | The map is our spine: every move between places is a camera travel across it, never a cut |
| 0:30–0:34 | A grid of "?" cards flips to reveal thumbnails | 4 s | "every gang and every faction" | The roadmap (chapters) | Chapter roadmap: **THE RAID → THE INSIDE MAN → THE SMELTER → THE MONEY → THE CURSE → THE VERDICT** |
| 0:34–0:40 | Donut gauge "3% subscribed / 97%" with subscribe pill | 6 s | Subscribe line | Call to action woven into the visuals | **Don't copy this.** It reads as a gaming channel. Our call to action stays at the end. |
| 0:40 | "#1" chapter card with photo | 2 s | "gang number one" | Chapter boundary | Chapter plate: case number plus chapter title |
| 0:48–0:53 | An older map from a previous game, landmark marker, turf circle, "REAL-LIFE INSPIRATION" tag | 5 s | "they had the block next to…" | Context and history | "Then and now": the estate in 1983 versus today (a real photo, labelled with its date) |
| 0:56–1:00 | Zoom box on a detail, leader line to a magnified inset | 4 s | "tattoos… on their faces" | Evidence detail | Magnifier inset for document details: dates, sums, signatures |
| 1:02–1:04 | **Rolling year counter** 2026 → 2017 → 1986 → 1980 → "1980s" over a darkened still | 2 s | "in the 1980s" | Time travel | Year counter for every date jump (1983 → 1984 → 1985 → 1986 → 1990 …) |
| 1:04.5–1:18 | Dark outline vector map on the grid. Label "LOS ANGELES" (1:05.5). A dotted route draws to a second place (1:08.5) with a caption chip on the line. A shield icon pulses (1:10.5). A plane icon travels the arc (1:13–1:15). A red **stamp "DEPORTED"** slams down with a wobble at 1:15.5. | 13.5 s | Each new clause of the sentence adds one element | Cause → movement → consequence | Our money trail (London → Zurich / Liechtenstein) and conviction stamps (GUILTY · NOT GUILTY · 25 YEARS) |
| 1:20–1:36 | Side-by-side cards "IN-GAME ↔ REAL LIFE" joined by a link icon. An arrow and highlight connect the matching words. | 16 s | "their name is tied to…" | Comparison | **Claim ↔ record** pairs: what was said versus what the court found |
| 1:44–2:40 | The **same image** revisited about 6 times, each time with a different callout (chip, ring, inset, "HAND-OFF?" tag) | 56 s | Each new observation | Deep reading of one piece of evidence | Re-use one strong archive image several times with new annotations instead of hunting for new pictures |
| 2:56–3:12 | A chapter "book" opens. An official quote card gets a **highlighter sweep** on the key phrase. Then a ledger paper card. | 16 s | Quoting the publisher | An authoritative source quoted directly | Highlighter sweep on exact court or official wording |
| 3:20–3:36 | Footage with an inset patch close-up. Timeline bar "1982 ←→ TODAY 40+ YEARS". | 16 s | "started in 1982" | Duration | A "Years since" bar: 1983 → 2026 = 43 years |
| 3:44–4:00 | Rank checklist with red ✕ marks, then an org chart | 16 s | "the club has ranks" | Structure | The six-man crew chart: two filled (convicted), four as silhouettes "NEVER CONVICTED" |
| 4:16–4:24 | World map with dots, "22 COUNTRIES" counter. A state silhouette with a location tag. | 8 s | Numbers and places | Scale | The global zoom-out: London → Zurich / Liechtenstein → Hong Kong (the gold's intended destination) |
| 4:40–4:48 | Relationship diagram with a "VS · RIVALS" badge | 8 s | "rivals" | Relationships | Link diagram: Black —brother-in-law— Robinson; Noye —handled— gold |
| 5:20–5:36 | Tilted map with **photo pins** joined by curved lines | 16 s | "sightings… across the map" | A pattern across places | **The Curse map**: one pin per death, each with year and place, drawn in date order |
| 7:12 | Two icon figures "A VS B" with flags | 8 s | Comparison | Sides | Not needed |
| 10:08 | Horizontal timeline with nodes and a moving playhead | 8 s | A sequence of steps | Order of events | The raid timeline 06:40 → 08:40 ("less than two hours") |
| 10:48 | **Redacted dossier card** "NAME: ███ · STATUS: NOT REVEALED" | 4 s | An unknown identity | Honest uncertainty | Our standard for the four never-convicted robbers: redacted bars, **never** a guessed name |
| 12:32 | Org tree of "?" slots with a "SPECULATION – NOT CONFIRMED" chip | 8 s | Speculation | Where fact ends | A "NOT PROVEN" chip on every curse death the script says isn't proven |
| 12:40–12:50 | Film strip of shots, comment card, end card | 10 s | Outro | Comment prompt | The end question "Who had the rest of the gold?" plus a comment card |

### 1.4 The formula underneath
1. **One noun, one object.** Every person, place, number or document the narrator names appears on screen within 0.25–0.5 s of the word, then gets out of the way.
2. **One stage, one camera.** Use a continuous camera on a single dark stage. Cut only into or out of real footage.
3. **The map is the argument.** Movement between places is shown as travel, connections as drawn lines, and consequences as stamps.
4. **Small, consistent UI grammar:** chips (labels), cards (photos and documents), pins (places), lines (links), stamps (verdicts), counters (numbers and years), spotlight (focus), magnifier (detail).
5. **Mine the evidence.** Return to the same strong image with new annotations.
6. **Pacing:** a visual event every 2–3 s and big structural beats every 15–60 s (map, chapter, footage).
7. **Sound:** compressed, dominant narration. SFX only on major beats; small pops are silent or nearly so.
8. **Retention:** an open question in the first 30 s, a chapter roadmap, rolling counters (numbers move), and a comment question at the end.

---

## 2. Script analysis and visual opportunities

### 2.1 Entities
- **Places:**
  - Heathrow International Trading Estate (Unit 7), next to Heathrow Airport
  - Hong Kong (the gold's intended destination)
  - The Old Bailey (sentencing)
  - Kent (Noye: his home, and where he handled the gold)
  - Switzerland and Liechtenstein (bank accounts)
  - London Docklands (property; see 2.3)
  - M25 near Swanley, Kent (Stephen Cameron killing)
  - Marbella, Spain (Charlie Wilson)
  - London (Urquhart: Marylebone High Street; Francis: Bermondsey; Perry: not specified)
  - Essex (Palmer)
  - Bank of England (rescue of Johnson Matthey Bankers)
- **People:**
  - The six robbers (two convicted at the robbery trial: Brian Robinson and Micky McAvoy)
  - Anthony Black, the inside man (Robinson's brother-in-law)
  - Kenneth Noye, the smelter
  - Michael Relton, the solicitor who laundered money
  - DC John Fordham, the officer killed
  - Charlie Wilson, Donald Urquhart, Brian Perry, George Francis and John Palmer (the curse deaths)
  - Stephen Cameron, the M25 victim (the script doesn't name him; a name card is optional)
- **Objects:**
  - Nearly 7,000 gold bars (3 tonnes)
  - Platinum, diamonds and travellers' cheques
  - Copied keys
  - The vault and its combinations
  - Petrol and a lit match (threat only: never shown)
  - The getaway van
  - Recast gold mixed with copper coins
  - Jewellery
  - A safe-deposit box
- **Turning points:**
  1. The vault holds gold, not cash
  2. Black confesses
  3. The gold can't be sold as bars
  4. Noye recasts it
  5. DC Fordham is killed
  6. Noye is acquitted, then convicted of handling
  7. The deaths begin
  8. Johnson Matthey Bankers collapses
  9. 43 years on, the gold is still missing

### 2.2 Visual opportunities (best ones)
- **The Gold Trail:** a thin gold line that follows the bullion through the whole film. Vault → van → (unknown) → smelter → market → jewellery. Where the facts run out, the line breaks into a dotted "?" segment. This is the format's signature.
- **The Crew Board:** six slots. Two get filled with "25 YEARS" stamps, and four stay redacted silhouettes marked "NEVER CONVICTED".
- **The Curse Map:** five dated pins, drawn in order, with a "NOT ALL PROVEN" chip that matches the script's own caveat.
- **Money map:** London → Switzerland / Liechtenstein arcs, labelled "accounts", never "routes".
- **Counters:** £26M (1983) and the "hundreds of millions today" line, 6,800 bars, 3 t, 25 yrs, 14 yrs, 43 years.

### 2.3 Fact check of the script (fix before production; nothing was changed silently)

| Time | Script says | Finding | Action |
|---|---|---|---|
| 0:29 and 2:33 | "Two men went to prison for it" | Robinson and McAvoy got 25 years each (Dec 1984), but **Anthony Black was also jailed (6 years)**. | Re-record as "two of the robbers went to prison", or "three men went to prison, two of them robbers" |
| 5:28 | "Anthony Black was later ordered by the High Court to repay the full £26M" | **Not supported.** Sources attribute a repayment order of £27,488,299 (Jan 1995) to **McAvoy**, and one source names another man. Nothing found against Black. | **Must fix** (accuracy and defamation risk). Re-record or cut. |
| 5:21 | "Insurers have clawed back around £25M" | One source: about **£16M recovered by 1995** (including £3M from Noye). No later total found. | Re-word as "millions" or find a dated source |
| 4:50 | Palmer "cleared of handling the gold back in 1987" | Acquittal confirmed. **The year wasn't confirmed** in the sources found. | Verify the year or drop it |
| 1:58 | "the gold price had already jumped" | Not found in sources. | Verify or cut |
| 1:08 | Target was "Spanish pesetas" (about £1M cash) | About £1M in cash is widely reported. The **currency wasn't confirmed** here. | Verify |
| 3:23 | "Invested in property in London's Docklands" | Investing in London property is confirmed (Relton, £7.5M via Switzerland and Liechtenstein). "Docklands" specifically **wasn't confirmed** here. | Verify before pinning Docklands on the map |
| 3:52 | "Stabbed him ten times" | Sources give 10, 11 or 12. | Keep "ten" only with a named source, or say "repeatedly" |
| 4:09 | Noye 14 years (1986) | Most sources say 14, one says 13. | OK |
| 0:00 | 06:40, Unit 7 | Wikipedia (via search) gives 06:40, Unit 7. One newspaper says 06:30. | OK, keep a source note |
| Confirmed | Gold owned by Johnson Matthey Bankers and due for Hong Kong; 6,800 bars and 3 t; Robinson/McAvoy 25 yrs (Dec 1984); Fordham killed 26 Jan 1985 and Noye acquitted (self-defence); Relton 12 yrs (1988); Wilson (Marbella, 1990); Urquhart (Jan 1993, Marylebone High St); Perry (2001); Francis (14 May 2003, Bermondsey); Palmer (June 2015, Essex); Johnson Matthey Bankers rescued by the Bank of England (30 Sep 1984); Noye's M25 killing of Stephen Cameron (19 May 1996, near Swanley), life sentence in 2000 | — | — |

---

## 3. Verified visual asset research and source register

**Rule:** a real item gets an **ARCHIVE** tag plus a source line on screen. Anything we build gets **RECONSTRUCTION** or **ILLUSTRATIVE**. Nothing in the "not cleared" rows is used until a licence is in hand.

### 3.1 Cleared or clearable (Creative Commons / public domain)

| ID | Asset | Source | Licence | Credit line (on screen and in the description) | Use |
|---|---|---|---|---|---|
| A1 | *Heathrow International Trading Estate from the air* (24 Nov 2014) | Wikimedia Commons file `Heathrow_International_Trading_Estate_from_the_air_-_geograph.org.uk_-_4396984.jpg` (from Geograph) | **CC BY-SA 2.0** | "Photo: Thomas Nugent / Geograph · CC BY-SA 2.0" | ARCHIVE card "THE ESTATE TODAY (2014)". Only 640×423, so show it as a small card, never full-screen. |
| A2 | Stacked gold bars | Commons `Gold_bullion_bars.jpg` (from Pixabay) | **CC0** | Optional: "Image: Pixabay (CC0)" | ILLUSTRATIVE "Gold bullion (not the stolen bars)" |
| A3 | Four 400 oz bars | Commons `400-oz-Gold-Bars-AB-01.jpg` | **CC BY-SA 4.0** | Author from the file page + "CC BY-SA 4.0" | ILLUSTRATIVE scale card "a standard bar" |
| A4 | Liquid gold poured into a bar mould (Gold Reef City demonstration) | Commons `Pouring_Liquid_Gold.jpg` | **CC BY 2.0** | Author from the file page + "CC BY 2.0" | ILLUSTRATIVE for "melted the gold down and recast it" |
| A5 | Gold bar at the Swiss Money Museum, Zürich | Commons `Bullion_Gold_bar_at_Swiss_Money_Museum_(Ank_Kumar,_Infosys).jpg` | **CC BY-SA 4.0** | "Photo: Ank Kumar · CC BY-SA 4.0" | Optional ILLUSTRATIVE on the Switzerland beat |
| A6 | Airliner over Hounslow street lights | Geograph photo 665080 | **CC BY-SA 2.0** | "Photo: Chris Downer / Geograph · CC BY-SA 2.0" | ARCHIVE atmosphere, "next to the runways" |
| A7 | Old hangars at Heathrow | Geograph photo 354258 | **CC BY-SA 2.0** | "Photo: Stephen Williams / Geograph · CC BY-SA 2.0" | Optional context |
| A8 | Map data | OpenStreetMap | **ODbL** | "Map data © OpenStreetMap contributors" (on screen during map shots) | Base for every map shot, restyled in brand colours |
| A9 | Bank of England building | Commons category "Bank of England building": **pick one CC BY/BY-SA file and record its author** | To be selected | Per the file | ARCHIVE card on the Johnson Matthey Bankers rescue beat |

A note on CC BY-SA: the share-alike condition attaches to adaptations of the photo itself. Show these photos unaltered inside our card frame, and keep the credit on screen while each one is visible.

### 3.2 Not cleared (no free licence found): licence first, or use the fallback

| Item | Where to licence | Fallback until licensed |
|---|---|---|
| Photos of Noye, McAvoy, Robinson, Black and Relton (custody or press photos) | PA Images, Alamy, Getty Images (editorial licence), or a Met Police archive request | **Dossier card with no face:** role, name, verified outcome, with a silhouette or redaction bars |
| Photo of DC John Fordham | Met Police or PA (editorial) | A respectful name card: "DC JOHN FORDHAM · METROPOLITAN POLICE · 1985". No dramatisation. |
| Photos of Wilson, Urquhart, Perry, Francis and Palmer | Editorial agencies as above | A date-and-place pin on the Curse Map with the name only |
| 1983–86 newspaper front pages ("crime of the century") | Each publisher's syndication service, or a British Newspaper Archive licence | A typographic **headline card**: short quoted phrase plus publication and date, after checking the exact wording. Never a reproduction of the page design. |
| Court records | 1983–86 trial papers aren't online. Search The National Archives "Find Case Law" for later appeals (Open Justice Licence). | Show only judgments actually found and read, with a citation. **Never** a mock-up presented as real. |
| Johnson Matthey Bankers office / company materials | The company's press office | A typographic card. The JM logo isn't used. |
| BBC drama *The Gold* | Not available (copyright) | Not used |

---

## 4. Map and geographical storytelling plan

**Base:** OpenStreetMap data restyled in brand colours (see §7.1) and laid as a **tilted 3D plane** (camera pitch 35–55°). It rises out of the dark stage the first time and stays the spine of the film. Coastlines and roads use thin lines with no labels except ours.

**Precision rule:** a place is pinned only at the precision the sources support:
- **Site level:** the Heathrow International Trading Estate (use the estate, not a guessed unit footprint), Old Bailey, Marylebone High Street, Bermondsey, Bank of England, and the M25 near Swanley.
- **Town level:** Marbella.
- **County level:** Kent (Noye) and Essex (Palmer).
- **Country level:** Switzerland, Liechtenstein, Hong Kong.
- **No pin:** Brian Perry (place not verified), the smelter's location and the getaway route. **No getaway route is ever drawn.**

| Map move | Narration anchor | Camera | Elements |
|---|---|---|---|
| M1 Cold open | 0:00 "six forty…" | Black → the map plane fades up at night, 40° pitch, slow push over Heathrow | Rolling time tiles 06:40 · 26 NOV 1983; pin: Heathrow International Trading Estate |
| M2 Warehouse | 0:43 "the Heathrow International Trading Estate" | Drift from the runways to the estate, then push in | Estate outline glows, chip "UNIT 7 · BRINK'S-MAT" (text only) |
| M3 Destination | 1:03 "waiting to be flown to Hong Kong" | Fast zoom-out to the globe, dashed arc London → Hong Kong, then back | Arc labelled "PLANNED · NEVER FLEW" |
| M4 Old Bailey | 2:25 "in December 84…" | Glide from Heathrow east to central London | Pin "OLD BAILEY · DEC 1984", two "25 YEARS" stamps |
| M5 Kent | 2:51 "a businessman from Kent" | Glide south-east to Kent (county outline) | Mini-map badge on Noye's dossier card |
| M6 Money | 3:22 "Switzerland and Liechtenstein" | Zoom out to Europe, two arcs London → Switzerland and London → Liechtenstein | Arcs labelled "BANK ACCOUNTS", plus Relton's "12 YEARS" stamp |
| M7 Docklands | 3:27 "property in London's Docklands" | **Only if verified.** Otherwise a typographic "LONDON PROPERTY" card | — |
| M8 Kent night | 3:36 "police were watching…" | Back to the Kent county outline at night, pitch to 55°. No house pin unless verified. | Date tiles 26 · 01 · 1985 |
| M9 M25 | 4:18 "a road rage attack… on the M25" | Kent outline → M25 ring highlight → zone near Swanley | Pin "M25 · NEAR SWANLEY · 1996" |
| M10 Curse Map | 4:31–5:00 | Zoom out to the UK and Spain, then each pin draws in date order with a red ring | Marbella 1990 · Marylebone 1993 · [Perry 2001: card only] · Bermondsey 2003 · Essex 2015 |
| M11 The bank | 5:09 "even the bank…" | Glide into the City of London | Pin "BANK OF ENGLAND · 30 SEP 1984" |
| M12 Final | 5:50 "somewhere out there…" | Pull back from Heathrow to all of the UK. The Gold Trail line dissolves into hundreds of faint gold specks. | "≈ HALF STILL MISSING" |

---

## 5. Exactly three cinematic renders

Every render carries a permanent top-left tag: **"RECONSTRUCTION · ILLUSTRATIVE"**. No real faces, no company logos, no weapons or violence shown.

**Generation settings** (owner's hard rule): Higgsfield, **Seedance 2.5, 720p, 20 s, unlimited ON (`use_unlim: true`)**, one video per request. **Tell the owner before each generation. If unlimited is refused, stop and spend no credits.** Use 4–7 s of each result, upscaled to the master resolution.

**A note on the brief's "bank" subject:** the crime didn't happen at a bank. The gold belonged to Johnson Matthey *Bankers* and was stolen from Brink's-Mat's **warehouse**. Render 1 is therefore the warehouse, the true scene. The bank (Johnson Matthey Bankers / Bank of England) is covered with an archive photo (A9).

### R1 — "Unit 7, 06:40" (used at 0:43–0:50)
> Cinematic wide establishing shot, pre-dawn November 1983, a low grey 1980s industrial warehouse on a trading estate beside an international airport. Wet tarmac reflecting sodium-orange street lights, a chain-link fence, a plain unbranded roller door marked only "7". Light mist. A distant passenger jet's landing lights pass low overhead, runway lights on the horizon. A slow dolly forward at walking height, 35mm anamorphic, shallow depth of field, cold blue-grey grade with warm sodium highlights, film grain, no people, no logos, no text other than the number 7, photorealistic, documentary realism.

### R2 — "Three tonnes" (used at 1:44–1:50)
> Photorealistic macro-to-wide shot inside a 1980s bullion vault: steel shelving stacked with thousands of identical rectangular gold bars, each with a generic "999.9 FINE GOLD" stamp and serial digits, no company marks. A single overhead light rakes across the bars, creating deep gold highlights and black shadows. A slow sideways track along the stack, then a gentle pull-back revealing the scale of the room. Dust motes in the light beam. 50mm, shallow depth of field, rich gold against cold steel-blue shadows, film grain, no people, documentary realism.

### R3 — "The smelter" (used at 2:56–3:04)
> Photorealistic close-up in a small industrial workshop at night: a crucible tilts and pours glowing molten gold into a plain rectangular mould, sparks and heat shimmer, a pile of old copper coins in a steel tray at the edge of frame. Orange furnace glow against a dark blue-black room, slow push-in, 85mm, shallow depth of field, slight haze, film grain, no faces, no hands in close-up, no logos, documentary realism.

---

## 6. Full timecoded editing storyboard

Timecodes come from the voiceover's word timings. Durations run to the next anchor. Music is an original bed throughout (see §7.2, step 7). The mix is −14 LUFS, true peak −1 dBTP.

**S01 · 0:00–0:07.7 · "Six forty in the morning, November 26, '83. A warehouse next to Heathrow Airport."**
- **Visual:** black → night map plane (M1)
- **Text:** rolling tiles 06:40, then 26 · 11 · 1983. Pin "HEATHROW INTERNATIONAL TRADING ESTATE" on "warehouse" (4.9 s).
- **Camera:** slow push, pitch 40°
- **SFX:** low drone swell; a single tick per digit roll; jet pass at 5 s
- **Music:** a sparse pulse starts
- **Transition:** continuous push

**S02 · 0:07.7–0:13.8 · "Six armed men walk inside, expecting to steal around a million pounds in foreign cash."**
- **Visual:** Crew Board (6 silhouettes) slides in left of the pin
- **Text:** chip "6 MEN" at 7.7 s; counter "≈ £1M CASH" at 9.9 s
- **Card label:** ILLUSTRATIVE (no faces)
- **SFX:** soft card whoosh
- **Transition:** the board slides off as the camera dives into the pin

**S03 · 0:13.8–0:24.1 · "Then they open the vault and find something else. Gold. Nearly 7,000 bars of it. Three tons. They take all of it."**
- **Visual:** a vault-door iris wipe at 13.8 s (graphic). Then the gold photo card A2 (ILLUSTRATIVE) at 17.4 s.
- **Text:** counters "6,800 BARS" (17.4 s) and "3 TONNES" (21 s). The Gold Trail line starts at the pin (22.2 s).
- **SFX:** a heavy metal clunk on "vault"; a low hit on "Gold"
- **Music:** drops out for 0.5 s on "Gold", then returns
- **Transition:** pull back to the map

**S04 · 0:24.1–0:31.5 · "Worth £26 million then, hundreds of millions in today's money. Two men went to prison for it…"** (fix the wording, see §2.3)
- **Text:**
  - Counter "£26,000,000 · 1983" rolls
  - Secondary chip "HUNDREDS OF MILLIONS TODAY"
  - Two of the Crew Board slots flash a red "PRISON" tag (after re-record: "TWO ROBBERS")
- **SFX:** counter ticks; stamp thud
- **Transition:** cut on the line end

**S05 · 0:31.5–0:40.2 · "Most of the gold has never been found, and over the next thirty years, man after man connected to this robbery would end up dead."**
- **Visual:** the Gold Trail line frays into a dotted "?" segment (31.5 s). Then a fast preview of the Curse Map: five red rings blink across the UK and Spain (33.9 s), with no names yet.
- **Text:** chip "NEVER FOUND"
- **SFX:** a rising tone, then a cut to silence
- **Transition:** a hard black frame (4 frames)

**S06 · 0:40.2–0:43.0 · "This is the Brink's-Mat robbery."**
- **Visual:** title plate in Anton, "THE BRINK'S-MAT ROBBERY", with "CASE VC-0XX" in Mono. Then the chapter roadmap (6 chips).
- **SFX:** a big impact plus tail
- **Music:** main theme hit
- **Transition:** the title slides up and reveals R1

**S07 · 0:43.0–0:50.4 · "The Heathrow International Trading Estate didn't look like much. Rows of grey warehouses next to the runways…"**
- **Visual:** **R1 render** (RECONSTRUCTION tag) for 4 s, then cut to the map (M2): the estate outline glows. Card A1 (ARCHIVE, "THE ESTATE TODAY (2014)") and card A6 (ARCHIVE).
- **Text:** credit lines on screen
- **SFX:** distant jet, wind
- **Transition:** camera push into the estate

**S08 · 0:50.4–1:01.0 · "…but Unit 7 belonged to Brink's-Mat, a security company that stored valuables… That weekend it was holding gold bullion…"**
- **Text:**
  - Chip "UNIT 7 · BRINK'S-MAT (SECURITY COMPANY)"
  - Label "STORED VALUABLES IN TRANSIT" (text only, no logo)
  - Chip "GOLD BULLION" at 58.1 s (the gold line glows)
- **SFX:** a light tick per chip

**S09 · 1:01.0–1:05.8 · "…owned by a bank called Johnson Matthey, waiting to be flown to Hong Kong."**
- **Visual:** owner card "JOHNSON MATTHEY BANKERS" (typographic) at 61 s. M3 globe zoom with dashed arc to Hong Kong at 63.5 s, chip "PLANNED · NEVER FLEW".
- **SFX:** a whoosh out, a whoosh back

**S10 · 1:05.8–1:14.8 · "The gang didn't know about the gold. Their target was a shipment of [currency]. What they did have was a man on the inside."**
- **Visual:** the "≈ £1M CASH" counter returns with a red ✕ through "TARGET". At 71.6 s a spotlight vignette falls on one Crew Board slot labelled "INSIDE MAN".
- **SFX:** a soft riser

**S11 · 1:14.8–1:29.6 · "His name was Anthony Black… gave the gang copies of the keys… one of the robbers was his own brother-in-law, Brian Robinson."**
- **Visual:**
  - Dossier card "ANTHONY BLACK · SECURITY GUARD · INSIDE MAN" (no-face fallback unless licensed) at 74.8 s
  - Key icons duplicate ×3 at 79.7 s
  - Link line Black → Robinson card, labelled "BROTHER-IN-LAW", at 84.8 s
- **SFX:** key jingle (subtle)

**S12 · 1:29.6–1:43.7 · "That morning the gang got inside, tied up the guards and demanded the combinations… to make them talk the robbers poured petrol over them and threatened them with a lit match. The vault opened."**
- **Visual:** a horizontal **raid timeline** with nodes "06:40 INSIDE → GUARDS TIED → COMBINATIONS → VAULT OPEN", the playhead moving with the narration.
- **Text:** at 96 s, a single text card "THREAT: PETROL AND A LIT MATCH". **No visual depiction of the threat.**
- **SFX:** a low heartbeat under 96–103 s; a vault clunk at 103.7 s

**S13 · 1:43.7–1:56.4 · "Inside were three tons of gold. On top of that: platinum, diamonds, travellers' cheques. They loaded it into a van…"**
- **Visual:** **R2 render** (RECONSTRUCTION) at 103.7–109 s. Then three icon chips "PLATINUM · DIAMONDS · TRAVELLERS' CHEQUES" (108.4 s). A van icon departs the pin at 112.7 s, with **no route drawn**: it fades into the dark.
- **SFX:** chip pops (quiet); van engine fade

**S14 · 1:56.4–2:03.0 · "The whole thing took less than two hours. By the time the news broke… The press called it the crime of the century."**
- **Visual:** the timeline completes "< 2 HOURS" (116.4 s). Headline card "'CRIME OF THE CENTURY'" (typographic, quoted, with publication and date once verified) at 123 s.
- **SFX:** typewriter tick, press flash
- Gold-price line held pending verification

**S15 · 2:03.0–2:25.0 · "Police looked at the obvious question… one of them, Anthony Black, didn't hold up. He confessed and named names, including… Brian Robinson and a man called Micky McAvoy."**
- **Visual:**
  - Black's dossier returns with a stamp "CONFESSED" (133.8 s)
  - Lines shoot out to Robinson and McAvoy cards on "named names" (138.3 s)
  - Crew Board slots 1–2 light up
- **SFX:** stamp, line zips

**S16 · 2:25.0–2:36.1 · "In December '84, Robinson and McAvoy were each sentenced to 25 years… But here's the thing: two men went to prison, there were six robbers, and the gold was gone."**
- **Visual:** M4 Old Bailey pin. "25 YEARS" stamps ×2 (145 s). At 152.6 s the camera returns to the Crew Board: 4 silhouettes get the stamp "NEVER CONVICTED". The gold line is still dotted.
- **SFX:** two stamp thuds; a low drone

**S17 · 2:36.1–2:51.5 · "So who had it? You can't walk into a shop with a gold bar stamped with a serial number… unless you change what it is."**
- **Visual:** card A3 (ILLUSTRATIVE "a standard bar"). A magnifier inset on the stamp area with the label "SERIAL NUMBER = TRACEABLE" (160.7 s). At 165 s, the counter "3,000 kg" with an ✕ "UNSELLABLE AS BARS".
- **SFX:** magnifier whoosh

**S18 · 2:51.5–3:03.6 · "That's where a businessman from Kent called Kenneth Noye came in. Noye melted the gold down and recast it. He mixed in copper coins…"**
- **Visual:** dossier "KENNETH NOYE · KENT" with the M5 mini-map badge (171.5 s). **R3 render** (RECONSTRUCTION) 175.7–181 s. Then card A4 (ILLUSTRATIVE) with a "+ COPPER COINS" chip (179 s).
- **SFX:** furnace roar (low); coin clinks

**S19 · 3:03.6–3:19.3 · "Then it went back into the market, looking like ordinary gold… if you own gold jewellery bought in Britain after '83, there's a chance some of it is Brink's-Mat gold."**
- **Visual:** a flow diagram (not a map): BAR → MELT → RECAST → MARKET → JEWELLERY. The Gold Trail line runs through it and ends in a ring icon.
- **Text:** chip "OFTEN SAID — NOT PROVABLE"
- **SFX:** a soft sparkle on the ring

**S20 · 3:19.3–3:35.9 · "The money that came back… moved through bank accounts in Switzerland and Liechtenstein and invested in property in London… A solicitor, Michael Relton, was jailed for 12 years…"**
- **Visual:** M6 Europe arcs labelled "BANK ACCOUNTS" (202.5 s); London property card (206.8 s; Docklands pin only if verified); dossier "MICHAEL RELTON · SOLICITOR" with a "12 YEARS" stamp (210.3 s); optional A5.
- **SFX:** two arc zips; stamp

**S21 · 3:35.9–3:52.4 · "In January '85 police were watching Kenneth Noye's house in Kent. One of the officers… DC John Fordham… Noye stabbed him ten times. DC Fordham died."**
- **Visual:** M8 Kent at night, date tiles 26 · 01 · 1985. Name card "DC JOHN FORDHAM · METROPOLITAN POLICE" at 221.4 s, respectful and static. On "stabbed": **no graphic.** The screen holds on the name card and slowly dims.
- **Music:** pulls back to a single sustained note. **No SFX.**

**S22 · 3:52.4–4:18.4 · "At trial Noye said he'd acted in self-defence. The jury believed him… not guilty of murder… In '86 he was convicted of conspiring to handle the Brink's-Mat gold and sentenced to 14 years. Years later… convicted of murder… for a completely different killing…"**
- **Visual:**
  - Claim ↔ verdict pair: "CLAIM: SELF-DEFENCE" ↔ stamp "NOT GUILTY (MURDER) · 1985" (234.5–242 s)
  - Stamp "GUILTY · HANDLING · 14 YEARS · 1986" (246 s)
  - Year counter rolls to 1996 (252 s)
- **SFX:** gavel-free; stamps only

**S23 · 4:18.4–4:22.7 · "…a road rage attack on a young man on the M25."**
- **Visual:** M9 pin "M25 · NEAR SWANLEY · 19 MAY 1996". Card: "Convicted of murder · 2000 · life sentence".
- **SFX:** distant traffic bed, very low

**S24 · 4:22.7–5:09.0 · "This is where the story turns dark…"** through "…the Brink's-Mat curse."
- **Visual:** **The Curse Map** (M10). Each pin draws in on its name with a red ring and date chip:
  - Wilson, Marbella 1990 (271.4 s)
  - Urquhart, London 1993 (277.8 s)
  - Perry, 2001 (282 s): card only, no pin
  - Francis, Bermondsey 2003 (285 s)
  - Palmer, Essex 2015, with chip "CLEARED OF HANDLING [year]" (288.3 s)
- **Text:** at 298.6 s, chip "NOT EVERY DEATH PROVEN LINKED". At 306.8 s, the title "THE BRINK'S-MAT CURSE" (Anton, red) stamps over the map.
- **SFX:** a dull low hit per pin (5); a stamp on the title

**S25 · 5:09.0–5:18.0 · "Even the bank didn't survive. Johnson Matthey's banking arm collapsed less than a year after the robbery and had to be rescued by the Bank of England."**
- **Visual:** M11 pin, card A9 (ARCHIVE, Bank of England building), chip "RESCUED · 30 SEP 1984"
- **SFX:** paper slide

**S26 · 5:18.0–5:50.5 · "Forty-three years later, here's what we know…"** (insurers and High Court lines **fixed per §2.3**) "…about half… melted, recast… four of the six men… were never convicted."
- **Visual:** a "1983 ← 43 YEARS → 2026" bar (318 s). The recovered-money counter (only the verified figure). A pie "≈ HALF THOUGHT RECAST & SOLD" (338.3 s). Back to the Crew Board: four "NEVER CONVICTED" stamps pulse (344.9 s).
- **SFX:** counter ticks; low drone

**S27 · 5:50.5–6:09.9 · "So somewhere out there — in rings, chains, maybe in a safe deposit box — is gold that was stolen… It made some people rich, sent some to prison, and for others it was the last thing they ever touched."**
- **Visual:** M12: pull back from Heathrow. The Gold Trail dissolves into thousands of faint gold specks spread over the UK.
- **Text:** three chips that appear and stay: "RICH" (363 s) · "PRISON" (364.9 s) · "DEAD" (366.8 s), the last in red
- **Music:** theme resolves

**S28 · 6:09.9–6:16.0 · "Check your jewellery box. Let me know in the comments: who do you think had the rest of the gold?"**
- **Visual:** a comment card with the question "WHO HAD THE REST OF THE GOLD?" and the Vigilant Crime end plate
- **SFX:** a soft tick per word, end sting

---

## 7. Production instructions (ready to execute)

### 7.1 Brand and creative direction: "CASE MAP" (Phase 6)

This is our identity. It isn't GTA's.
- **Stage:** a near-black navy void (`#050B1A` → `#0a1a3a`) with a fine **survey grid** and Ordnance-Survey-style contour lines, not stars and not violet.
- **Map style:**
  - Land `#0F213F`, water `#08142A`, roads in hairline `#2F7BFF` at 35% opacity
  - Our pins and labels only
  - **The Gold Trail line is the one gold element (`#D4A84A`)**, used only for the bullion's path
- **Accents:**
  - Police blue `#2F7BFF` (places and records)
  - Evidence red `#FF2E4A` (crimes, verdicts, deaths)
  - Gold `#D4A84A` (the gold only)
  - Text `#F3EFE6`
- **Typography** (the approved Vigilant Crime long-form set already in `src/vc/kit.tsx`):
  - **Anton:** chapter titles and stamps
  - **Inter Display Black:** names and numbers
  - **Inter 400/500:** body text in cards
  - **Mono 700:** case chips, dates, coordinates, source lines
- **Persistent chrome:**
  - Top left: `● CASE VC-0XX · BRINK'S-MAT · 26.11.1983`
  - Top right: chapter name
  - Bottom right: the source line for the asset on screen
- **Card grammar:**
  - 12 px radius, 1 px `#2F7BFF` hairline, a soft shadow, slight 3D tilt (rotateY −6°)
  - Every card carries a tag: **ARCHIVE** (blue), **RECONSTRUCTION** (amber) or **ILLUSTRATIVE** (grey)
- **Stamps:** rubber-stamp texture, Anton, red. Values: GUILTY · NOT GUILTY · 25 YEARS · 14 YEARS · 12 YEARS · NEVER CONVICTED · NOT PROVEN.
- **What we keep from the reference:** a continuous camera, the map as spine, chips, pins, lines, counters, spotlight and magnifier.
- **What we drop:**
  - Violet and pink neon
  - Game logos and footage
  - The subscribe donut
  - The 241 wpm density. Our narration runs at 156 wpm, so expect a visual event every 3–4 s, not every 2 s.

---

### 7.2 Build steps

1. **Fix the script first** (§2.3). Re-record these lines in ElevenLabs with the same voice settings:
   - 0:29 and 2:33 "two men went to prison"
   - 5:21 the insurers figure
   - 5:28 the High Court line
   - Confirm or cut: 1:08 currency, 1:58 gold price, 3:23 Docklands, 4:50 the 1987 year

   Then re-run word alignment (`tools/danny/asr.py`, same model) so every anchor in §6 moves with the new audio.
2. **Licences:** download A1–A8 from their file pages, saving each page's licence block as a PDF next to the file in `public/bm/assets/`. Select A9. Request editorial quotes for any suspect or press photos you want. Until they're licensed, the no-face dossier cards in §3.2 are used.
3. **Map:**
   - Export OSM extracts (Greater London + Kent + Essex, plus country outlines for Spain, Switzerland, Liechtenstein and Hong Kong at low detail) to GeoJSON
   - Project to Web Mercator and draw as a textured plane in three.js (`src/vc` engine, 4K master)
   - Pins are placed from published coordinates only, at the precision rule in §4
4. **Engine:** reuse the Vigilant Crime long-form engine (`src/vc/kit.tsx`: camera rig, cards, stamps, counters, fonts). New components:
   - `CaseMap` (tilted OSM plane + pins/arcs)
   - `GoldTrail` (spline that turns dotted where the facts stop)
   - `CrewBoard`
   - `Dossier` (no-face mode)
   - `SourceLine`
   - `TagChip` (ARCHIVE / RECONSTRUCTION / ILLUSTRATIVE)
   - `CurseMap`
5. **Renders:** generate R1–R3 under the Higgsfield rule (one at a time, **notify the owner first**, Seedance 2.5 / 720p / 20 s / unlimited ON, no credits). Keep the best 4–7 s and upscale. Each sits inside a frame carrying the RECONSTRUCTION tag.
6. **Timing:** drive every element from the re-aligned word timings using the anchor-phrase helper (`mkA` in `src/vc/kit.tsx`). Element entries 6–10 frames. Exits on the next anchor. A minimum of 2 s on screen for any readable card.
7. **Sound:**
   - Original synthesised bed (as in the previous Vigilant Crime long-form): low pulse in Chapters 1–2, sparse in 3, near-silent in S21, theme on the title and the end
   - Ducked 8 dB under the voice
   - SFX only on stamps, vault clunk, counters (quiet ticks), map arcs, the title impact and curse pins
   - Final mix −14 LUFS integrated, −1 dBTP
8. **Render:** 3840×2160, 30 fps, HEVC Main10 master. 1080p delivery copy under 400 MiB. SRT captions from the final alignment.
9. **QA before upload:**
   - Every card shows the correct tag and source line
   - No face appears without a licence
   - No pin is more precise than its source
   - The description carries the full credits list (§3.1) plus "Map data © OpenStreetMap contributors"
10. **Description disclaimer:** "Reconstructions and illustrative images are labelled on screen. Not every death described has been proven to be connected to the robbery."
