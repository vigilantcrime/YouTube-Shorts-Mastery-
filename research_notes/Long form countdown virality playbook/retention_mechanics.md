# Retention mechanics for long-form (8–20 min) YouTube videos, especially faceless narrated documentaries (as of Dec 2026)

> **Evidence legend (used on every bullet).** **[OFFICIAL]** = YouTube/Google documentation or a named YouTube employee. **[MEASURED]** = peer-reviewed study or lab experiment. **[DATASET]** = third-party company dataset with a stated sample but no peer review. **[REPORTED]** = a leaked internal document, or a secondhand report of what someone said. **[FOLKLORE]** = creator or vendor advice with no disclosed data.
>
> **Access caveat.** This session could not open support.google.com, tubefilter.com, pg.ucsd.edu or read.jamesst.one directly (their DNS lookups were blocked). Text attributed to those pages comes from search-engine extracts, not a direct read. Check the exact wording before quoting any of it on screen or in a script.

## 1. What YouTube itself says about the first 30 seconds, retention overall, benchmarks, satisfaction, and AVD vs AVP

### Takeaway
YouTube measures the opening as the percentage of viewers still watching at 30 seconds. It tells creators to benchmark each video against their own videos of similar length, not against a universal number. Its ranking language centres on **satisfaction**: "valued watch time" is built from 1–5-star surveys, and **average view duration (AVD)**, not average percentage viewed (APV), is the engagement signal it names. Every circulating "good retention" figure is a third-party number, including ~60–70 % still watching at 30 s and ~23–30 % APV for long-form. Large 2025–26 datasets show long-form AVD falling platform-wide.

### Cited Findings
**Official definitions and tools**
- [OFFICIAL] Studio's "Intro" key moment shows "what percentage of your audience still watched your video after the first 30 seconds." — [YouTube Help: Measure key moments for audience retention](https://support.google.com/youtube/answer/9314415?hl=en)
- [OFFICIAL] YouTube gives two fixes for a weak intro: make sure the thumbnail and title match the content, and "Modify the first 30 seconds of your video and experiment with different styles." — [YouTube Help 9314415](https://support.google.com/youtube/answer/9314415?hl=en)
- [OFFICIAL] "Typical retention" compares a video with "your 10 latest videos of similar length", and "SEE MORE" compares it with "all YouTube videos of similar length". No universal numeric benchmark is published. — [YouTube Help 9314415](https://support.google.com/youtube/answer/9314415?hl=en-GB)
- [OFFICIAL] Key moments appear only when a video is at least 60 seconds long and has at least 100 views. — [YouTube Help 9314415](https://support.google.com/youtube/answer/9314415)
- [OFFICIAL] **Spikes** are parts that more viewers are watching, rewatching or sharing; a spike can also mean a confusing part that people replayed. **Dips** are points where viewers skipped ahead or stopped watching. — [YouTube Help 9314415](https://support.google.com/youtube/answer/9314415). The four key moments (Intro, Continuous segments, Spikes, Dips) arrived with the Oct 2020 Studio redesign. — [Tubefilter, 2 Oct 2020](https://www.tubefilter.com/2020/10/02/youtube-viewer-retention-analytics-creator-insider/amp/); [Social Samosa, Dec 2020](https://www.socialsamosa.com/2020/12/youtube-analytics-now-auto-highlights-key-audience-moments)

**Official: what the recommender optimises**
- [OFFICIAL] "Valued watchtime": YouTube surveys viewers to rate a video they watched from 1 to 5 stars, and only 4- or 5-star ratings count as valued watch time. YouTube notes that not everyone fills in a survey. — [YouTube Official Blog, "On YouTube's recommendation system" (2021)](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/)
- [OFFICIAL] The current Help page on recommendations lists satisfaction surveys as a signal that helps the system understand satisfaction, not just watch time. — [YouTube Help: How YouTube recommendations work](https://support.google.com/youtube/answer/16089387?hl=en)
- [OFFICIAL] Google's recommendations explainer groups video-performance signals into three kinds:
  - appeal: CTR and in-product feedback
  - engagement: **average view duration**
  - satisfaction: likes/dislikes and in-product surveys

  So AVD, not APV, is the engagement metric it names. — [Google: How YouTube recommends videos (PDF)](https://services.google.com/fh/files/misc/how-youtube-recommends-videos.pdf?hl=en)
- [OFFICIAL, secondhand, older/undated] Creator liaison Matt Koval: "YouTube's search and discovery system loves videos that people have found satisfying, and a great way it determines that is audience retention." — quoted by [vidIQ](https://vidiq.com/blog/post/increase-audience-retention-youtube/)
- [OFFICIAL, secondhand] Todd Beaupré (YouTube Growth & Discovery) at VidCon 2022, on stage with MrBeast: make the video as long as it needs to be. — [TechCrunch, 24 Jun 2022](https://techcrunch.com/2022/06/24/mrbeast-explain-algorithm-youtube-vidcon/?source=Snapzu); [Yahoo](https://www.yahoo.com/news/mrbeast-explains-youtubes-algorithm-205044292.html)
- [OFFICIAL, secondhand] A Toptal article attributes this principle to YouTube's Rene Ritchie: videos should run as long as needed and no longer, because recommendations are tied to viewer satisfaction, not length. — [Toptal](https://www.toptal.com/creator/post/youtube-shorts-length)
- [OFFICIAL, secondhand, late 2026, unverified] A Creator Insider interview with Beaupré, reported as published on 1 Sep 2026, makes three points:
  - YouTube's goal is long-term user value: whether people come back and feel the platform delivered.
  - Long-form attention and engagement rose after the desktop redesign.
  - The system "is not basing decisions just on those initial moments", since some videos peak on day one.

  — [PPC Land](https://ppc.land/subscribers-skip-90-of-uploads-in-their-feed-youtube-director-says/). I saw this only in a search extract; a second search could not find it again.
- [OFFICIAL] YouTube's mid-roll Help page says ad slots at natural breakpoints ("a pause in audio or transition in visual") are more likely to serve "as our systems generally find higher viewer retention at these breakpoints." — [YouTube Help: Manage mid-roll ad breaks in long videos](https://support.google.com/youtube/answer/6175006?hl=en)

**Third-party benchmarks (not YouTube's, and they conflict)**
- [FOLKLORE/vendor] vidIQ gives these figures and adds that there is "no single magic number":
  - about 30 % APV is "good" for most long-form videos
  - about 60 % of viewers should still be watching past 30 s
  - about 30 % APV is a realistic target for a 6–9-min talking-head or education video

  — [vidIQ](https://vidiq.com/blog/post/increase-audience-retention-youtube/)
- [FOLKLORE/vendor] Uppbeat: keeping 70 %+ of viewers through the first 30 s is "a strong position". — [Uppbeat](https://uppbeat.io/blog/youtube-growth/youtube-analytics/youtube-audience-retention)
- [FOLKLORE/vendor] Opus: losing more than 40 % of viewers in the first 30 s means the intro needs work. — [Opus](https://www.opus.pro/blog/youtube-retention-graphs-explained)
- [DATASET, unverified] Retention Rabbit benchmark report (May 2025; "10,000+ videos, 75+ niches"). Secondary sites quote these figures; I could not find the original report.
  - platform-average retention: 23.7 %
  - share of videos above 50 % retention: 16.8 %
  - viewers gone within the first minute: over 55 %
  - videos that keep more than 65 % past minute 1 have 58 % higher AVD
  - best length band: 5–10 min, at 31.5 %
  - videos of 10+ min: about 20–25 %
  - educational how-to: 42.1 %

  — [TubeLab](https://tubelab.net/blog/youtube-audience-retention); [Stripo research](https://research.stripo.email/youtube-benchmarks); [Virvid](https://virvid.ai/blog/retention-graphs-how-to-read-youtube-analytics-2026)
- [FOLKLORE] AIR Media-Tech's definitions: APV = AVD ÷ video length × 100, which is the comparator to use across different lengths. — [AIR Media-Tech](https://air.io/en/youtube-hacks/watch-time-vs-average-view-duration)

**2025–26 large-sample context**
- [DATASET] Metricool 2026 YouTube Study: 799,718 videos from 71,177 accounts, comparing Feb 2025 with Feb 2026.

  | Metric | Change, Feb 2025 → Feb 2026 |
  |---|---|
  | Long-form views | +76 % |
  | Long-form AVD | −37 %, to about 2.5 min |
  | Shorts AVD | −67 % |
  | Long-form watch time | +11 % |
  | Long-form engagement | −45 % |

  Channels with 2,000–10,000 subscribers were the only group whose long-form AVD rose (about +13 %). — [Metricool press release](https://metricool.com/press-release-youtube-study-2026/); [Metricool newsletter](https://newsletter.metricool.com/p/still-trying-to-figure-out-youtube); [Metricool trends](https://metricool.com/youtube-trends/); [Social Media Today, 27 Jul 2026](https://www.socialmediatoday.com/press-release/20260727-metricools-2026-youtube-study-reveals-a-slow-burn-effect-more-views-less/). Tubefilter framed the result as viewers "treating long-form videos like Shorts". — [Tubefilter, 3 Aug 2026](https://www.tubefilter.com/2026/08/03/youtube-shorts-long-form-study-metricool/)
- [DATASET] Little Dot Studios whitepaper (Feb 2026; 800+ managed channels, 930M subscribers, 11.2B monthly views):
  - The average length of the most popular videos fell 21 %, from about 35 to about 28 min, between Dec 2024 and May 2025.
  - The average length of algorithm-suggested videos fell from 80 to 40 min, following what Little Dot calls a "significant" Jan 2025 algorithm update.
  - In their data, a 120-min video earned on average 100× the revenue of a 20-min video.

  — [Tubefilter, 12 Feb 2026](https://tubefilter.com/2026/02/12/little-dot-youtube-video-length-whitepaper-viewer-habits-2026); [Quasa summary](https://quasa.io/media/insights-from-little-dot-studios-2026-youtube-viewing-whitepaper-evolving-trends-in-content-and-consumption)

### Inferences
- The only official benchmark is relative: beat your own typical retention for videos of similar length. A faceless channel should track Intro (30-s) retention and the curve shape on every upload, rather than chase a universal percentage.
- YouTube names AVD as the engagement signal, and valued watch time is weighted by satisfaction. A longer video can therefore hold a lower percentage and still win: 25 % of 16 min is a 4.0-min AVD, against 3.2 min for 40 % of 8 min. That holds only if viewers rate it well; padding that lowers satisfaction undoes it.
- YouTube's intro advice (match the thumbnail and title) and MrBeast's first-minute rule (prove the thumbnail promise, §2) say the same thing: the first 30–60 s tests whether the click promise is kept.
- A 2.5-min AVD is now roughly the average long-form result in Metricool's data. For a 12-min documentary that is about 21 % APV, close to Retention Rabbit's 20–25 % band for videos of 10+ min. This mixes two datasets, so treat it as indicative only.

### Gaps
- I could not open the Help pages directly. Their exact current wording is unverified, including whether "Continuous segments" has been renamed "Top moments" (vidIQ says it has; no official page confirmed it).
- I found no YouTube-published numeric benchmark for retention at 30 s or for long-form APV. All numeric targets come from vendors that do not disclose their methods. A "70 % at 30 s good, under 65 % fix the hook" rule attributed to Adam Ivy surfaced only on an unidentified blog.
- I could not find Retention Rabbit's original report, so its figures are secondhand. Stripo also credits it with an "18 % higher one-minute retention" figure that I found nowhere else.
- I found no Creator Insider statement that directly compares AVD and APV for ranking.

## 2. What the leaked MrBeast production guide prescribes for minutes 0–1, 1–3, 3–6 and beyond, and how well it has been verified

### Takeaway
The 36-page guide "How to Succeed in MrBeast Production" leaked in Aug 2024. Its authenticity rests only on former employees, and the company declined to comment. Its prescriptions, in order:
- Minute 0–1 is the make-or-break test that the video delivers the thumbnail's promise.
- Minutes 1–3 must show, not tell.
- Planned "re-engagements" land around minute 3 and minute 6.
- Minutes 3–6 carry the most exciting but simple material.
- The video ends abruptly on a strong payoff.

MrBeast slowed his cutting in 2024 (38 → 23 cuts per minute in one comparison). His former retention strategist argues that what sets pace is how fast new information arrives, not how fast the cuts come.

### Cited Findings
**Provenance and coverage**
- [REPORTED] The guide is a 36-page internal onboarding document. Rosanna Pansino posted it on 13 Aug 2024, saying it came from a former employee and that she confirmed it with other employees (reports say four, or two). Passionfruit's Steven Asarch spoke with two former producers who say it is real. A MrBeast PR representative declined to comment. — [Passionfruit](https://passionfru.it/?p=81151); [Net Influencer](https://www.netinfluencer.com/mrbeast-productions-leaked-internal-document-rosanna-pansino/)
- [REPORTED] Coverage includes:
  - Simon Willison's annotated notes (15 Sep 2024) — [Simon Willison](https://simonwillison.net/2024/Sep/15/how-to-succeed-in-mrbeast-production/)
  - Tubefilter (17 Sep 2024) — [Tubefilter](https://www.tubefilter.com/2024/09/17/mrbeast-internal-production-guide-leaked-key-points/)
  - a piece on MrBeast seeking "obsessed" employees, syndicated on AOL — [AOL](https://www.aol.com/youtube-mrbeast-looks-obsessed-employees-090200346.html)
  - the German OMR summary — [OMR](https://omr.com/de/daily/mrbeast-doc-pdf-leak)
  - Gigazine (17 Sep 2024) — [Gigazine](https://gigazine.net/gsc_news/en/20240917-mrbeast-youtube-production)
  - a Hacker News discussion — [HN](https://news.ycombinator.com/item?id=41549649)

  According to these summaries, the document calls itself "not a rulebook", and critics point to contradictions inside it.
- [REPORTED] A PDF mirror exists for checking exact wording (not opened in this session). — [prog.sijanec.eu mirror](https://prog.sijanec.eu/dir/How-To-Succeed-At-MrBeast-Production.pdf)

**Prescriptions (wording varies between secondary summaries)**
- [REPORTED] The three metrics staff are told to care about are CTR, AVD and AVP. — [Larry Jordan](https://larryjordan.com/articles/social-media-production-tips-from-mrbeast/); [Videoguys](https://videoguys.com/blogs/news-and-sales/mrbeast-s-social-media-production-tips-how-to-optimize-your-videos-for-maximum-engagement)
- [REPORTED] **Minute 0–1:** the most important minute, because most viewers leave here. It must grab attention and show that the expectation set by the thumbnail and title will be met. — [Tubefilter](https://www.tubefilter.com/2024/09/17/mrbeast-internal-production-guide-leaked-key-points/); [Simon Willison](https://simonwillison.net/2024/Sep/15/how-to-succeed-in-mrbeast-production/)
- [REPORTED] **Minutes 1–3:** move from hype to execution: "Stop telling people what they will be watching and start showing them." — [Simon Willison](https://simonwillison.net/2024/Sep/15/how-to-succeed-in-mrbeast-production/); [Alexander Jarvis memo](https://www.alexanderjarvis.com/memo-how-to-succeed-in-mrbeast-production/)
- [REPORTED] **Around minute 3:** a planned "re-engagement", described as content that "fits the story and makes people genuinely impressed". OMR's summary says re-engagements recur about every three minutes, giving a new rule in a challenge as an example. — [OMR](https://omr.com/de/daily/mrbeast-doc-pdf-leak); [Alexander Jarvis memo](https://www.alexanderjarvis.com/memo-how-to-succeed-in-mrbeast-production/)
- [REPORTED] **Minutes 3–6:** "the next most important part of the video. This is where you plan out all the most exciting and interesting content that is also very simple." A second re-engagement lands around minute 6. — [Daniel Scrivner summary](https://www.danielscrivner.com/how-to-succeed-in-mrbeast-production-summary/); [ScriptHooks](https://scripthooks.ai/blog/mrbeast-curiosity-loops)
- [REPORTED] **Back half and ending:**
  - "The second half should be just as engaging as the first half."
  - Strong payoffs at the end of videos boost retention.
  - Endings must be abrupt "to protect retention".

  — [Daniel Scrivner summary](https://www.danielscrivner.com/how-to-succeed-in-mrbeast-production-summary/); [note.com summary](https://note.com/merry_rose9014/n/n63a61617a6bb?hl=en)
- [REPORTED] **"Wow factor":** something no other YouTuber can do, for example "100 days in the circle". — [Tubefilter](https://www.tubefilter.com/2024/09/17/mrbeast-internal-production-guide-leaked-key-points/); [Simon Willison](https://simonwillison.net/2024/Sep/15/how-to-succeed-in-mrbeast-production/)

**What happened next (pacing)**
- [REPORTED] In an X post on 3 Mar 2024, MrBeast said he had slowed his videos, leaned into story and made them longer, and that views went up. He had signalled slower pacing as early as Jan 2023. — [Tubefilter, 4 Mar 2024](https://tubefilter.com/2024/03/04/mrbeast-editing-style-number-of-cuts-per-video/); [Entrepreneur](https://entrepreneur.com/business-news/mrbeast-is-changing-his-youtube-content-getting-more-views/470693); [Sportskeeda](https://www.sportskeeda.com/esports/news-i-ve-slowed-down-mrbeast-nudges-fellow-youtubers-make-longer-videos-claims-fast-paced-content-doesn-t-work)
- [MEASURED, n = 2 videos] Tubefilter counted **38 cuts in 60 s** of an older MrBeast video and **23 cuts in 60 s** of a newer one (the "abandoned city" video). The newer shots were longer and more zoomed-out. — [Tubefilter, 4 Mar 2024](https://tubefilter.com/2024/03/04/mrbeast-editing-style-number-of-cuts-per-video/)
- [REPORTED] Gigazine, citing The Washington Post, framed this as the possible end of "retention editing": loud SFX, fast cuts, flashing effects and no pauses. — [Gigazine, 3 Apr 2024](https://gigazine.net/gsc_news/en/20240403-retention-editing-beastification-may-be-end)
- [REPORTED] Mario Joos, a former MrBeast retention strategist: "It's not the cutting speed, it's the speed at which you introduce progressive novel information." In his view, a slow pace comes from stacking non-progressive scenes, not from slow cuts. — [Vidpros](https://vidpros.com/retention-editing-what-you-can-learn-from-mario-joos/); [Vidpros Insiders ("The 70% Retention Myth")](https://vidpros.com/insiders/mario-joos-youtube-retention-secrets/)
- [REPORTED] In Nov 2025, critics called recent MrBeast content "too optimized for retention". He replied that he would take things to a new level. — [IBTimes UK](https://www.ibtimes.co.uk/mrbeast-responds-claims-hes-falling-off-after-struggling-break-221m-views-nearly-year-ago-1758841)

### Inferences
- The guide's checkpoints map onto a 10–15-min documentary as follows:
  - **0:00–1:00:** prove the promise.
  - **From 1:00:** shift to showing, not describing.
  - **About 3:00 and 6:00:** a genuine surprise. If re-engagements really recur every ~3 min, add more at about 9:00 and 12:00.
  - **3:00–6:00:** the simplest but most exciting material.
  - **End:** a hard cut right after the final payoff.
- In a countdown, a "re-engagement" would be a plot twist (an entry that breaks the pattern or a surprising reveal), not a louder edit.
- Joos's argument, together with MrBeast's 2024 slowdown, suggests that cut rate is a means, not a target. The thing to control is how much new information arrives per minute.
- This is a playbook for big-budget challenge videos with a presenter. Applying it to faceless documentaries is an extrapolation.

### Gaps
- I could not check exact wording against the PDF (one mirror was blocked; the other was not opened). A figure of "21 million of 60 million viewers lost in the first minute" circulates in summaries, but I could not tie it to a source page.
- No coverage from The Verge, Fast Company or Colin & Samir surfaced. The Business Insider-style piece appeared only through AOL syndication. An NBC News article (nbcnews.com/news/amp/rcna168610) appeared in results, but I could not see its content.
- No measured data shows that the guide's minute markers improve retention, either in general or for faceless documentaries.

## 3. What analysts and research report on hooks, open loops, re-hooks and their spacing, pattern interrupts, and visual-change cadence

### Takeaway
Measured evidence is thin and mostly comes from outside YouTube:
- **edX data (Guo et al. 2014):** engagement falls sharply after ~6 min, and fast, energetic delivery and hand-drawn visuals beat slides.
- **TV-psychology experiments:** cuts and fast pacing trigger involuntary orienting (attention), but heavy production can reduce memory of the message.
- **Film studies:** average Hollywood shot length fell to roughly 3–4 s by 2005.

Re-hook spacing rules are creator folklore with no published data: "every 60–90 s", "open loops every 2–3 min" and "a pattern interrupt every 4 s". The nearest thing to measured YouTube cadence is MrBeast's 38 → 23 cuts per minute (two videos).

### Cited Findings
**Analysts named in the brief**
- [REPORTED] Paddy Galloway's 2025 "New Rules of YouTube" episode with Colin & Samir is about packaging and ideas, not retention timing. It covers the "View Maximizer" idea and case studies on Ian Lauer Astro, Andrew Millison and Red Bull. — [Colin and Samir](https://www.colinandsamir.com/resources/the-new-rules-of-youtube-from-paddy-galloway); [edited transcript](https://thetranscriptdesk.substack.com/p/the-new-rules-of-youtube-2025-edited)
- [REPORTED] A vidIQ podcast summary says Galloway uses a five-question filter for ideas, and a retention framework adapted from five-act structure (hook → rising action → climax). It does not mention re-hook spacing. — [vidIQ episode via Rosetta](https://rosetta.to/u/vidiq/youtube-expert-reveals-his-viral-video-formula?t=396)
- [FOLKLORE] Jenny Hoyos (Shorts): hooks of about 3 s or less, visually pleasing and built on power words. She would change the whole video idea to get a stronger hook. — [Marketing Examined (secondary)](https://marketing-examined.beehiiv.com/p/jenny-hoyos-shortform-video-playbook)
- [FOLKLORE] 1of10: videos over 30 min can afford a longer hook but must still deliver value quickly. It points creators to Studio > Analytics > Audience retention. — [1of10](https://1of10.com/blog/how-to-hook-viewers-in-the-first-30-seconds-of-a-youtube-video)
- [FOLKLORE] vidIQ frames the intro as an 8-second window ("8 Ways to Hook Viewers In the First 8 Seconds"). — [vidIQ](https://vidiq.com/blog/post/youtube-video-intros/)
- [FOLKLORE] Re-hook and open-loop spacing claims from creator blogs:
  - re-hook "every 60–90 seconds" (one page concedes the timing "isn't a law")
  - tease the next part every 2–3 minutes
  - plant 2–3 open loops per video, citing the Zeigarnik effect
  - close every loop before the end
  - retention graphs often show a second, smaller cliff at 0:45–1:30, which a re-hook "is the cheapest way to flatten"

  — [OutlierKit](https://outlierkit.com/resources/youtube-hooks-and-retention/); [Faceless.so](https://faceless.so/blog/video-retention-tips-plan-hooks-pacing); [MySocial](https://mysocial.io/blog/make-youtube-script/). These claims are spread across the three pages; I did not verify which page says what.
- [FOLKLORE] "MrBeast uses pattern interrupts every 4 seconds." — [Livecounts blog](https://livecounts.io/blog/youtube/how-mrbeast-uses-pattern-interrupts-every-4-seconds)

**Measured: video engagement (edX MOOC data)**
- [MEASURED] Guo, Kim & Rubin, "How Video Production Affects Student Engagement" (ACM Learning@Scale 2014): 6.9M video-watching sessions, 862 videos, four edX courses. Shorter videos are more engaging, and engagement drops sharply after about 6 minutes ("viewers generally tune out after six minutes"). — [Paper PDF (Rochester mirror)](https://www.cs.rochester.edu/hci/pubs/pdfs/edX-MOOC-video-production-and-engagement_LAS-2014.pdf); [MIT News, 2014](https://news.mit.edu/2014/what-69-million-clicks-tell-us-about-how-fix-online-education); [UBC summary](https://blogs.ubc.ca/videolearninghub/?p=569)
- [MEASURED] The most engaging videos showed talking heads and used hand-drawn tablet sketches (Khan-style), and these beat slides. — [Paper PDF](https://www.cs.rochester.edu/hci/pubs/pdfs/edX-MOOC-video-production-and-engagement_LAS-2014.pdf)
- [MEASURED] According to a teaching guide that summarises the paper, these production differences "significantly shrink or disappear after 12 minutes". — [Delta State University guide](https://www.deltastate.edu/fordctl/wp-content/uploads/sites/71/2019/09/Viewer-Retention-in-Videos.pdf)

**Measured: cuts, pacing and attention**
- [MEASURED] Cutting, DeLong & Nothelfer, "Attention and the evolution of Hollywood film" (Psychological Science, 2010), studied shot durations in 150 films from 1935 to 2005. Shots got shorter, and the pattern of shot lengths became more 1/f-like, which the authors linked to attention. A press report puts average shot length at about 8–10 s in the 1960s and about 3–4 s by 2005. — [PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC5849648); [SBS](https://www.sbs.com.au/whats-on/article/hollywoods-secret-formula/el6oxpqmo); [Yale fractals page](https://gauss.math.yale.edu/fractals/Panorama/Literature/Film/Cutting.html)
  - A follow-up covers 295 films from 1915 to 2015. — [Cutting et al. 2018, Cognitive Research](https://rd.springer.com/content/pdf/10.1186/s41235-018-0091-x.pdf)
  - Criticism: in dialogue scenes, the length of the dialogue constrains where cuts can go. — [Cinemetrics](https://cinemetrics.uchicago.edu/article/7026830d-73a7-4b27-b8fe-41ebe823589b)
- [MEASURED] Lang, Bolls, Potter & Kawahara, "The effects of production pacing and arousing content on the information processing of television messages" (J. Broadcasting & Electronic Media 43(4):451–475, 1999). A 2005 review finds fast-paced, arousing messages "consistently" linked to attention, recall and comprehension. It also cites Lang (1999) for the point that "extensive production features may expend these cognitive resources and reduce memory for the central message". Cuts trigger orienting responses, which are involuntary. Related work: Lang et al. (1993) on related vs unrelated cuts. — [Niederdeppe et al. 2005 review (PDF)](https://www.uky.edu/~ngrant/CJT780/readings/Day%2010/Niederdeppe2005.pdf); [LC4MP overview](https://www.wikipedia.org/wiki/LC4MP)
- [MEASURED, n = 2] MrBeast videos ran at 38 vs 23 cuts per minute (§2). — [Tubefilter](https://tubefilter.com/2024/03/04/mrbeast-editing-style-number-of-cuts-per-video/)

### Inferences
- **Cadence arithmetic.** 23–38 cuts per minute means about 1.6–2.6 s per shot (MrBeast). A 3–4 s Hollywood average shot length means about 15–20 shots per minute. For a faceless documentary, one visual change every ~3–5 s (12–20 per minute) fits film norms. Going faster during dense narration risks the effect Lang describes, where production features crowd out the message.
- **Why long videos need resets.** Guo's lecture data show engagement falling after ~6 min, so an 8–20-min video needs deliberate structural resets. MrBeast's ~3-min re-engagements and the bloggers' 60–120 s re-hooks both respond to this. Only the drop itself is measured; the best spacing is not.
- **A countdown is a built-in open loop.** Number one is withheld, and each entry is a natural reset. Ten entries in 12–15 min (after a ~60 s hook and ~20 s end screen) gives one reset every ~65–90 s, which sits inside the folklore range without forcing it.
- **Faceless analogue to Guo.** A human-feeling presence, such as an energetic voice plus hand-drawn or animated annotation, probably beats static slides or stock montage. This is extrapolated from lecture data.
- **Hoyos transfers to long-form ideation.** Decide on the hook before committing to the topic; if no strong opening exists, change the idea.

### Gaps
- I found no study from Film Booth, TubeBuddy or 1of10 with numbers on re-hook spacing or cuts per minute. No Film Booth material surfaced at all, and TubeBuddy's retention post surfaced without usable content.
- I found no Paddy Galloway statement on re-hook spacing. A claim that Galloway allows a 10 s intro window and Colin & Samir 7 s appeared only on an unattributed blog.
- No study links cut frequency to retention on YouTube at scale. "Every 4 s" and "every 60–90 s" have never been measured.

## 4. Evidence that sound design, music, silence and VO pacing affect retention, and the loudness YouTube normalises to

### Takeaway
There are three solid findings:
- **Loudness:** YouTube turns loud uploads down to a reference of about −14 LUFS and does not turn quiet ones up. This is measured by third parties since 2019; YouTube has not published it.
- **Narration speed:** faster, energetic narration held edX viewers longer. The most engaging instructors spoke at about 254 wpm, and fast speakers held viewers about twice as long as those below 166 wpm.
- **Sound events:** lab studies show that voice changes and new sound events trigger involuntary attention. Repeated jingles and production effects lose their effect after about three repeats, while voice changes did not wear off.

I found no YouTube-specific controlled evidence that music changes, SFX or silence raise retention.

### Cited Findings
- [DATASET, third-party measurement] YouTube's "Stats for nerds" shows a "content loudness" value: the difference between a video's measured loudness and YouTube's reference level. A positive value means the video is turned down; a negative value means it is quieter than the reference and is not turned up. YouTube calls the feature "Loudness Equalization". — [Production Advice (Ian Shepherd)](https://productionadvice.co.uk/stats-for-nerds/)
- [DATASET] YouTube moved its reference to **−14 LUFS in 2019**. Readings on the earlier scale could differ by as much as ~3 dB. — [MeterPlugs, 18 Sep 2019](https://www.meterplugs.com/blog/2019/09/18/youtube-changes-loudness-reference-to-14-lufs.html). Worked example: a −22.2 LUFS mix reads −8.2 dB in Stats for nerds. — [Youlean](https://youlean.co/?p=30813)
- [FOLKLORE/expert] "Optimise loudness, not maximise it": avoid large positive or negative content-loudness values. — [Production Advice](https://productionadvice.co.uk/stats-for-nerds/)
- [MEASURED] Guo et al. 2014: "Videos where instructors speak fairly fast and with high enthusiasm are more engaging." The authors recommend coaching instructors to show enthusiasm and telling them they do not need to slow down. — [Paper PDF](https://www.cs.rochester.edu/hci/pubs/pdfs/edX-MOOC-video-production-and-engagement_LAS-2014.pdf)
- [MEASURED] The most engaging professors spoke at about **254 wpm**. — [MIT News, 2014](https://news.mit.edu/2014/what-69-million-clicks-tell-us-about-how-fix-online-education). Faster speaking rates (up to 254 wpm) "usually retained viewers twice as long" as slower rates (below 166 wpm). — [Delta State University summary](https://www.deltastate.edu/fordctl/wp-content/uploads/sites/71/2019/09/Viewer-Retention-in-Videos.pdf)
- [MEASURED, lab] Potter, Bolls & Lang (1997): both attentive and inattentive listeners show cardiac orienting responses to structural features of radio. — [IU ScholarWorks](https://scholarworks.iu.edu/dspace/items/807c79a7-7c93-46a1-ba38-21552663ac9d)
- [MEASURED, lab] Potter (2000): voice changes in audio messages trigger an orienting response, and orienting "failed to habituate after six occurrences in 2-minute radio dialogs". — [Journal of Cognition (2018)](https://journalofcognition.org/articles/43)
- [MEASURED, lab] Jingles and synthesized production effects produced stronger orienting on the 2nd repetition than the 1st, but orienting "significantly diminished following the third repetition". Adding a concurrent cognitive task eliminated this habituation. — [Journal of Cognition (2018)](https://journalofcognition.org/articles/43)
- [OFFICIAL] YouTube finds higher viewer retention when ad breaks fall at "a pause in audio or transition in visual". — [YouTube Help 6175006](https://support.google.com/youtube/answer/6175006?hl=en)
- [REPORTED] The "retention editing" style (loud SFX, fast cuts, flashing effects, no pauses) was framed in 2024 as possibly ending. — [Gigazine, 3 Apr 2024](https://gigazine.net/gsc_news/en/20240403-retention-editing-beastification-may-be-end)

### Inferences
- **Loudness.** Mix to about −14 LUFS integrated, with healthy dynamics. A louder mix gains nothing because it is turned down, and a quieter mix sounds weaker beside its neighbours because it is never turned up.
- **VO pacing.** The edX evidence favours brisk, energetic narration over slow "documentary" delivery. A rate of roughly 170–200 wpm sits in the faster band (above 166) without being extreme; a 12-min script at 180 wpm is about 2,160 words. This extrapolates from lecture data, and entertainment documentaries may behave differently.
- **SFX variety.** Sound events can reset attention, but the same whoosh, riser or jingle loses its pull after about three uses. Vary the sound family by section. A change of voice or tone (a quoted clip, a second voice) is a strong reset that did not wear off in lab tests.
- **Mid-roll breakpoints.** A music change at a section boundary, plus a brief audio pause, creates the kind of natural breakpoint YouTube says holds viewers through ads. Use these points as mid-roll slots in an 8–20-min video.

### Gaps
- I found no controlled study that ties music changes, SFX density or silence to YouTube retention. All such advice is folklore.
- YouTube does not publish its LUFS target; the −14 figure is third-party measurement. Some guides and forums quote −13 or "−13 to −15" LUFS without a traceable source, which may reflect the pre-2019 scale.
- I found no YouTube-specific words-per-minute study. Guo's data come from edX lectures recorded in 2012–13.

## 5. Where mid-video dips typically occur in 10–15-minute videos, what causes them, and what fixes work

### Takeaway
YouTube defines a dip as viewers skipping ahead or stopping. It says officially that retention is higher when mid-rolls fall at natural audio or visual breaks, and it has favoured such placement since 12 May 2025. Everything else about where dips "typically" occur in 10–15-min videos is vendor diagnosis: sponsor reads, off-topic detours, topic jumps without a bridge, and a loop closed with no new one opened. I found no measured distribution of when dips occur.

### Cited Findings
- [OFFICIAL] Dips are points where viewers skipped ahead or stopped watching; YouTube suggests reviewing them to see why interest was lost. — [YouTube Help 9314415](https://support.google.com/youtube/answer/9314415)
- [OFFICIAL rule, via vidIQ] Mid-roll ads require a video of at least 8 minutes. — [vidIQ: "The 8-Minute Minimum"](https://vidiq.com/es/blog/post/youtube-8-minute-mid-roll-ads)
- [OFFICIAL] YouTube announced in Feb 2025 that from 12 May 2025 it would:
  - show more mid-rolls at natural breaks and fewer mid-sentence or mid-action
  - let creators combine manual and automatic placement
  - flag slots in Studio that are unlikely to serve ads

  YouTube's rationale is that fewer interruptive breaks can keep more viewers on a video. — [YouTube Official Blog: Mid-roll ads updates explained](https://blog.youtube/creator-and-artist-stories/mid-roll-ads-updates-explained/); [TechCrunch, 25 Feb 2025](https://techcrunch.com/2025/02/25/youtube-is-working-to-make-ad-slots-less-interruptive); [Search Engine Journal](https://www.searchenginejournal.com/youtube-details-changes-coming-to-mid-roll-ads-on-may-12/540924/); [YouTube Help 6175006](https://support.google.com/youtube/answer/6175006?hl=en)
- [FOLKLORE/vendor] A sudden drop at a single timestamp usually comes from a sponsor read, an off-topic story, a "before we start" detour, or a jump between topics with no bridge. A dip followed by a quick spike means viewers skipped ahead rather than left. — [AIR Media-Tech](https://air.io/en/youtube-hacks/how-to-read-youtube-retention-graph)
- [FOLKLORE/vendor] Other diagnoses and fixes from vendor blogs:
  - sponsor segments are a known drop point, so keep them under 45 s and put them at a natural break
  - mid-video valleys come from closing a loop without opening a new one, or from losing narrative momentum
  - remind viewers what is coming
  - split long videos into 3–5-min segments to give viewers mental checkpoints

  — [Overseer OS](https://www.overseeros.com/blog/youtube-audience-retention-9-fixes-viewer-drop-off); [Autonolab](https://blog.autonolab.com/blog/2025-10-11-retention-graph-reading-diagnosing-health/); [Async](https://async.com/blog/why-videos-lose-engagement/); [Teleprompter](https://www.teleprompter.com/blog/youtube-audience-retention). These claims are spread across the four pages; I did not verify which page says what.
- [REPORTED] The MrBeast guide places re-engagements at about minutes 3 and 6 and treats minutes 3–6 as the next-most-important stretch (§2). — [Daniel Scrivner summary](https://www.danielscrivner.com/how-to-succeed-in-mrbeast-production-summary/)
- [MEASURED] In edX lectures, engagement falls sharply after about 6 min (Guo 2014, §3). — [MIT News](https://news.mit.edu/2014/what-69-million-clicks-tell-us-about-how-fix-online-education)
- [DATASET, unverified] Retention Rabbit: over 55 % of viewers leave in the first minute (§1), so most of the absolute loss happens up front. — [TubeLab](https://tubelab.net/blog/youtube-audience-retention)

### Inferences
- **Likely dip points in an 8–20-min faceless documentary:**
  - about 0:45–1:30, after the hook pays off
  - the first mid-roll
  - the 5–7-min stretch where Guo's data show engagement falling
  - any sponsor, recap or "before we continue" detour

  Schedule a planned re-engagement just before each one.
- **Mid-roll placement.** Put manual mid-roll slots exactly at section ends with an audio pause or visual transition, which YouTube says are high-retention breakpoints. Placing the break straight after a cliffhanger line, so the ad interrupts a question rather than an answer, is folklore logic, not measured.
- **Skip dips vs exit dips.** A dip followed by a spike is skipping, not leaving. In a countdown, viewers skipping to number one is a structural risk. Keep number one out of chapter titles and thumbnails, and make each entry rewarding in its own right so that watching in order pays.

### Gaps
- I found no measured data on where dips cluster in 10–15-min videos, and none on how much retention a mid-roll costs; YouTube gave no figures for the May 2025 change.
- Whether chapters reduce or increase drop-off is unresolved. I found advice that chapters help viewers stay, but no data, and nothing on chapters making skipping easier.
- I found no data on end-signalling phrases ("in conclusion", "to wrap up") causing mid-video or late drops.

## 6. How outros cause drop-off, when end screens should start, and how session continuation affects recommendation

### Takeaway
The official rules: end screens occupy the last 5–20 s of a video that is at least 25 s long, with up to four elements, and YouTube built them to keep viewers watching more video. There is no published measurement of how much a "thanks for watching" outro hurts retention. The practical consensus is that the end signal triggers exits, so the end screen should overlap the final payoff or a tease of the next video. That consensus comes from vendor blogs plus the MrBeast guide's "abrupt ending after a strong payoff". YouTube's current language rewards long-term satisfaction and viewers returning. I found no current official confirmation that "session time" is a ranking input.

### Cited Findings
- [OFFICIAL] End-screen rules:
  - they can appear only in the last 5–20 seconds
  - the video must be at least 25 s long
  - up to four elements are allowed
  - they are unavailable on Made for Kids videos
  - other interactive elements (card teasers, watermarks) are suppressed while the end screen shows

  — [YouTube Help: Add end screens to videos](https://support.google.com/youtube/answer/6388789)
- [OFFICIAL] End screens launched in 2016 as a mobile-friendly feature "to keep viewers watching more video". — [TechCrunch](https://techcrunch.com/?p=1407335)
- [FOLKLORE/vendor] End screens do not appear in the YouTube Music or YouTube Kids apps, on most mobile web browsers, or on 360° videos. — [vidIQ](https://vidiq.com/blog/post/youtube-end-screens/)
- [FOLKLORE/vendor] Some loss in the last 5–20 s is normal. A drop that starts a minute or more before the end is the one to fix. — [AIR Media-Tech](https://air.io/en/youtube-hacks/how-to-read-youtube-retention-graph)
- [FOLKLORE/vendor] TubeMilestone's view of end-screen CTR:
  - low CTR usually means viewers left before the end screen appeared, a pacing problem rather than a design one
  - 2–5 % is "typical" for moderately engaged channels
  - under 1 % usually means viewers exit before the end screen

  — [TubeMilestone](https://tubemilestone.com/blog/youtube-end-screen-ctr)
- [REPORTED] The MrBeast guide calls for strong payoffs at the end and abrupt endings "to protect retention" (§2). — [Daniel Scrivner summary](https://www.danielscrivner.com/how-to-succeed-in-mrbeast-production-summary/)
- [OFFICIAL] YouTube's stated optimisation target is valued watch time, weighted by satisfaction surveys (§1). — [YouTube Official Blog](https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/)
- [OFFICIAL, secondhand, unverified] Beaupré (2026): YouTube measures long-term value by whether people return. — [PPC Land](https://ppc.land/subscribers-skip-90-of-uploads-in-their-feed-youtube-director-says/)
- [DATASET] Long-form AVD fell 37 % in a year while views rose 76 % (Metricool 2026, §1). — [Metricool](https://metricool.com/press-release-youtube-study-2026/)

### Inferences
- **Use the final 20 s as the end-screen window.** Land the number-one payoff before it starts. Spend the window on a one-line spoken tease of a specific next video, not "thanks for watching", then hard-cut when it ends. This also fits the Roddy-format subscribe-click ending if that sits inside the window.
- **Close loops, then cut.** Because YouTube optimises for long-term satisfaction, an ending that pays off every open loop protects survey ratings, while an abrupt cut protects the curve. Doing both means closing the loops before the end-screen window and cutting immediately after.
- **Diagnose before redesigning.** If retention falls a minute or more before the end, the final act is the problem, not the end screen. Judge end-screen CTR only on viewers who actually reached it.
- **Why the hand-off matters more now.** Viewers sample more and leave sooner (Metricool 2026). That makes the end-screen hand-off to a next video more valuable, though no data quantifies its effect on recommendations.

### Gaps
- I found no official or peer-reviewed data on how much retention verbal outros or "thanks for watching" lines cost, and no official benchmark for end-screen CTR.
- I found no current YouTube statement confirming "session watch time", session starts or session ends as ranking factors. Claims about "session contribution" in 2025–26 vendor blogs go beyond what YouTube has published and remain unverified.
- Advice on outro length (one blog says keep it under 15 s; another says outros over 25 s cause drop-off) appears in vendor blogs with no data, and I could not tie it to specific pages.
