# Release plan: 5 StickMax Shorts

## Order (one per day, 19:00 UK / 14:00 ET)
1. **V1: He gave her his scarf… she wore it to him.** Closest to the proven format: the channel's 40k-view "Through the Storm" (rain, figure coming alive, red heart, twist). Lead with what has already worked for this audience.
2. **V4: He gave away his umbrella…** Highest-energy opening (it starts on the drop) and the broadest theme ("kindness" is a huge search term). It tests whether a faster, more feed-native format grows reach.
3. **V2: He made everyone glow…** Rides the rising "strong friend" search term (+46.5%/month per vidIQ). The tag-a-friend pinned comment drives shares.
4. **V5: He saved her seat for 50 years…** The tearjerker. Posting it after three warm-ups means returning viewers are already invested in the channel.
5. **V3: Everyone walked past him… for 100 days.** The counter format. Its result tells you whether time-card escalation beats the single-night stories.

One a day keeps channel momentum, and each Short still gets its own first-day test batch. If one clearly takes off (see below), hold the next post 24 h so you don't split your returning viewers.

## The first 2 hours (YouTube Studio → Analytics → that Short)
- **Viewed vs swiped away**: aim for ≥ 70% viewed. Below 60% means the hook is the problem.
- **Average percentage viewed (APV)**: aim for ≥ 90%. Over 100% means people loop it, which is the best signal.
- **Likes ÷ views** ≥ 4%; **comments + shares** (shares matter most for emotional content).
- **Subscribers gained per 1k views**: this tells you whether the channel identity sticks.

## If it underperforms
- **Swiped away > 40%**: the first second isn't landing. Re-cut only the opening: put both hook lines on screen by 0.5 s and start on the most striking frame (glowing figure, red heart). Re-upload as a new Short after 48–72 h. Don't delete the original.
- **Viewed is fine but APV < 75%**: the middle drags. Cut 2–4 s from the slowest shots; never cut the twist.
- **Good retention, low views after 24 h**: packaging or topic. Swap to the alternative title (each v*.md lists three) and refresh the pinned comment question.
- **Claimed by Content ID and blocked anywhere**: re-upload with `sfx_only.wav` and add the song in-app via **Add sound**.

## Title A/B plan (sequential, since Shorts have no reliable built-in title test)
- Keep the recommended title for 48 h and note views at 48 h.
- If growth has flattened, switch to alternative #2 and compare views gained over the next 48 h.
- Change only one thing at a time: title, then pinned comment, never both together.
- The Shorts feed barely shows the title. Most of the gain shows up in search, the Shorts shelf and channel-page traffic. Check "Traffic source" before you judge.

## Covers
`packaging/cover.py` makes a 1080x1920 cover from any final.mp4 frame:
```
python packaging/cover.py out/v1/final.mp4 packaging/v1_cover.jpg --auto \
    --lines "He gave her his scarf." "She wore it to *him.*"
```
- Words in `*stars*` are set in gold italic.
- `--zoom 1.5 --focus x,y` crops in on the characters.
- Choose the cover frame in the YouTube app when you upload; it shows on the channel grid and in search.

## Data pulled (vidIQ, 20 credits used of 50)
- Outliers (Shorts, "emotional stick figure animation story about kindness"). Breakout titles are past-tense story sentences with an ellipsis and a time jump or reveal:
  - "She Bought Bread for a Homeless Man… Years Later, He Gave Her This" (320x)
  - "He gave her everything. Then his words broke her heart." (437k, 32x)
  - "A Kindness He Never Forgot…"
  - Average length 30–55 s. Engagement 2.5–5%.
- Keywords:
  - "strong friend": about 23.8k/mo, +46.5%.
  - "kindness": about 2.5M/mo, competition 41.
  - "emotional shorts": overall 70.
  - "you are not alone": overall 70.
  - "motivational shorts": competition 29.
- Title scores (Short):
  - "He gave her his scarf… she wore it to him 💔" = 97
  - "He made everyone glow… nobody checked on him 🥺" = 90
