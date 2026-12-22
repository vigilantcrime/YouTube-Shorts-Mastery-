# Release plan: the five life-or-death Shorts

Title shapes come from Shorts that already passed 9 million views; the stories, figures and
pictures are our own. The videos carry no words: the action tells the story, and the title and
pinned comment ask the question.

| Order | Title (use as written) | Shape it is built from | Pinned comment |
|---|---|---|---|
| 1 | **Don't Carry Everyone** | "Don't Follow the Crowd" | Who carries you when you're tired? |
| 2 | **Ego Never Says Sorry** | "Discipline Doesn't Negotiate" | Who says sorry first in your house? |
| 3 | **Who Lets Go First?** | "Who Escapes First?" | Who did you think would let go first? |
| 4 | **The Best Revenge Is Mercy** | "The Best Revenge Is Success" | Would you have pulled him up? Be honest. |
| 5 | **Everyone Ran. Except Her.** | "Everyone Got Picked. Except Him" | Who came back for you? |

One a day at the hour your viewers are online (YouTube Studio, Audience tab). Description: the
pinned question, then `#shorts #stickman #animation`.

## The first two days (YouTube Studio, Analytics, that Short)
YouTube publishes no pass mark, so compare each Short with your own last ten:
- **Viewed vs swiped away** shows whether the first second works.
- **Average percentage viewed** shows whether the middle holds.
- **Shares** show whether the ending works.

## If it underperforms
- **More swipes than your usual Short**: the first second isn't landing. Start on a later, more dangerous moment and upload that as a new Short.
- **Few swipes but people leave in the middle**: look for the second they leave at and cut the bar before it; never cut the turn.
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
