/* GOAT OF UGC — the 9 carousels (7 slides each, 1080×1350).
   Grid (newest top-left):   A deck9 future | B deck8 AI      | C deck7 system
                             D deck6 IG     | E deck5 GOATS   | F deck4 Spotify
                             G deck3 UGC    | H deck2 YouTube | I deck1 leeches
   Lime = offers, ink = proof → checkerboard. One snake road runs G→H→I→F→E→D→A→B→C. */
import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {Body, Checks, Chrome, Cta, Dots, Grain, Hi, INK, Kick, LIME, Mark, Mono, PAPER, Phone, RED, Road, SH, SW, Shot, Stamp, StatGrid, Steps, TH, Theme, ThemeCtx, Thread, Title, img, useTh} from './kit';

type Deck = {key: string; theme: Theme; tag: string; tile: [number, number]; slides: React.FC[]};

const Abs: React.FC<{x?: number; y: number; w?: number; children: React.ReactNode; style?: React.CSSProperties}> = ({x = 72, y, w = SW - 144, children, style}) => <div style={{position: 'absolute', left: x, top: y, width: w, ...style}}>{children}</div>;
const Big: React.FC<{v: string; size?: number; style?: React.CSSProperties}> = ({v, size = 400, style}) => {
  const t = useTh();
  return <div style={{fontFamily: 'Anton', fontSize: size, lineHeight: 0.86, color: t.acc, letterSpacing: '-0.01em', ...style}}>{v}</div>;
};
const Lesson: React.FC<{n: string; kick: string; title: React.ReactNode; body: string; foot?: string}> = ({n, kick, title, body, foot}) => {
  const t = useTh();
  return (
    <>
      <div style={{position: 'absolute', right: 40, top: 120, fontFamily: 'Anton', fontSize: 560, lineHeight: 0.8, color: 'transparent', WebkitTextStroke: `4px ${t.acc}`, opacity: 0.5}}>{n}</div>
      <Abs y={190}><Kick>{kick}</Kick></Abs>
      <Abs y={300}><Title size={132}>{title}</Title></Abs>
      <Abs y={760}><Body size={42}>{body}</Body></Abs>
      {foot ? <Abs y={1080}><Mono size={22}>{foot}</Mono></Abs> : null}
    </>
  );
};
const Profile: React.FC<{handle: string; flag: string; color?: string}> = ({handle, flag, color = RED}) => {
  const t = useTh();
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 20, padding: '20px 24px', background: t.card, borderRadius: 22, position: 'relative'}}>
      <div style={{width: 74, height: 74, borderRadius: 37, background: '#888', overflow: 'hidden'}}><Img src={img('ugc_5.0.jpg')} style={{width: '100%', filter: 'grayscale(1) blur(3px)'}} /></div>
      <div style={{flex: 1}}><div style={{fontFamily: 'UIBold', fontSize: 34, color: t.fg}}>{handle}</div><div style={{fontFamily: 'In5', fontSize: 24, color: t.fg, opacity: 0.6}}>reposted your video</div></div>
      <div style={{fontFamily: 'Anton', fontSize: 34, color: '#fff', background: color, padding: '6px 16px 4px', borderRadius: 8, transform: 'rotate(-4deg)'}}>{flag}</div>
    </div>
  );
};

/* =====================================================================================  D1  LEECHES (tile I) */
const d1: Deck = {key: 'leeches', theme: 'lime', tag: 'BRAND PROTECTION', tile: [2, 2], slides: [
  () => (<>
    <Abs y={150}><Kick>Brand protection</Kick></Abs>
    <Abs y={232}><Title size={262} style={{letterSpacing: '-0.01em'}}>LEECHES</Title></Abs>
    <Abs y={500} w={720}><Title size={76}>are reposting <Hi>your</Hi> content right now.</Title></Abs>
    <Abs y={770} w={660} style={{display: 'flex', flexDirection: 'column', gap: 14}}>
      <Profile handle="yourname.clips" flag="COPY" />
      <Profile handle="yourname_daily" flag="COPY" />
    </Abs>
  </>),
  () => (<>
    <Abs y={170}><Kick>The problem</Kick></Abs>
    <Abs y={260}><Title size={150}>Your video.<br /><Hi red>Their views.</Hi></Title></Abs>
    <Abs y={600}><Body>Leech pages rip your clips, crop out your watermark and post them as their own. You did the work. They farm the reach.</Body></Abs>
    <Abs y={870} style={{display: 'flex', flexDirection: 'column', gap: 14}}>
      <Profile handle="your.name.fanpage" flag="STOLEN" />
    </Abs>
  </>),
  () => (<>
    <Abs y={170}><Kick>What it costs you</Kick></Abs>
    <Abs y={260}><Title size={118}>Every copy<br />takes a cut.</Title></Abs>
    <Checks top={540} mark="✕" markColor={RED} size={38} items={['Views split across fake pages', 'Fans confused by copycat accounts', 'Scams run in your name', 'Your original looks like the duplicate']} />
  </>),
  () => {
    const t = useTh();
    const L = ['> scanning for reuploads of your content', '> match found: repost of your video', '> checking against your original ...  OK', '> DMCA notice sent to the platform', '> status: TAKEN DOWN'];
    return (<>
      <Abs y={170}><Kick>Meet the bot</Kick></Abs>
      <Abs y={260}><Title size={122}>Our DMCA bot<br /><Hi>hunts leeches</Hi><br />for you.</Title></Abs>
      <Abs y={690} style={{background: INK, borderRadius: 28, padding: '34px 36px', boxShadow: '0 30px 60px rgba(0,0,0,0.3)'}}>
        <div style={{display: 'flex', gap: 10, marginBottom: 22}}>{[RED, '#FFB800', LIME].map((c) => <div key={c} style={{width: 18, height: 18, borderRadius: 9, background: c}} />)}</div>
        {L.map((s, k) => <div key={k} style={{fontFamily: 'Mono', fontSize: 27, lineHeight: 1.7, color: k === L.length - 1 ? LIME : PAPER, opacity: k === L.length - 1 ? 1 : 0.85}}>{s}</div>)}
      </Abs>
      <Abs y={1110}><Mono size={18} style={{color: t.fg}}>Illustration of the workflow</Mono></Abs>
    </>);
  },
  () => (<>
    <Abs y={170}><Kick>How it works</Kick></Abs>
    <Abs y={260}><Title size={120}>Scan. Match.<br />Take it down.</Title></Abs>
    <Steps top={520} gap={22} items={[['Scan', 'Watches for reuploads of your videos and photos.'], ['Match', 'Every hit is checked against your originals.'], ['File', 'A copyright takedown goes to the platform.'], ['Log', 'You see every case and where it stands.']]} />
  </>),
  () => (<>
    <Abs y={170}><Kick>Who needs this</Kick></Abs>
    <Abs y={260}><Title size={116}>If you're worth<br />copying, you're<br /><Hi>worth protecting.</Hi></Title></Abs>
    <Checks top={690} size={36} items={['Creators getting reposted', 'Artists with leaked songs', 'Brands with copied ads', 'Influencers with fake fan pages']} />
  </>),
  () => <Cta line={<>Protect<br />your work.</>} word="SHIELD" />,
]};

/* =====================================================================================  D2  YOUTUBE (tile H) */
const d2: Deck = {key: 'youtube', theme: 'ink', tag: 'PROOF · YOUTUBE', tile: [1, 2], slides: [
  () => (<>
    <Abs y={150}><Kick>YouTube · Vigilant Crime</Kick></Abs>
    <Abs y={250}><Big v="103K" size={430} /></Abs>
    <Abs y={640}><Title size={84}>subscribers.<br />The 100K goal: <Hi>done.</Hi></Title></Abs>
    <Stamp text="RECEIPTS" sub="INSIDE · SWIPE" style={{left: 640, top: 860}} />
  </>),
  () => (<>
    <Abs y={170}><Kick>The receipt</Kick></Abs>
    <Abs y={260}><Title size={112}>102,991 subscribers.<br /><Hi>All time.</Hi></Title></Abs>
    <Shot src="yt.jpg" w={936} style={{left: 72, top: 560}} rot={-1.5} />
    <Stamp text="VERIFIED" sub="CHANNEL ANALYTICS" style={{left: 650, top: 1000}} rot={-8} />
  </>),
  () => (<>
    <Abs y={170}><Kick>All-time numbers</Kick></Abs>
    <Abs y={260}><Title size={120}>Half a billion<br />views later.</Title></Abs>
    <StatGrid top={540} items={[['550.1M', 'views'], ['9.6M', 'likes'], ['579K', 'comments'], ['458.2K', 'shares']]} />
  </>),
  () => <Lesson n="01" kick="What worked" title={<>Own one<br /><Hi>lane.</Hi></>} body="Real crime told through gaming. One lane, done again and again, until the channel means something." />,
  () => <Lesson n="02" kick="What worked" title={<>Packaging<br /><Hi>first.</Hi></>} body="The title and thumbnail come before the edit. If nobody would click it, it doesn't get made." />,
  () => <Lesson n="03" kick="What worked" title={<>Win the<br /><Hi>first second.</Hi></>} body="The opening answers ‘why should I watch?’ instantly. Every cut, caption and sound is there to stop the swipe." />,
  () => <Cta line={<>Want this for<br />your channel?</>} word="YOUTUBE" />,
]};

/* =====================================================================================  D3  UGC (tile G) */
const d3: Deck = {key: 'ugc', theme: 'lime', tag: 'UGC PROMOTIONS', tile: [0, 2], slides: [
  () => (<>
    <Abs y={150}><Kick>UGC promotions</Kick></Abs>
    <Abs y={236} w={560}><Title size={178}>UGC<br />that<br /><Hi>sells.</Hi></Title></Abs>
    <Abs y={830} w={480}><Body size={36} style={{fontFamily: 'UIBold', opacity: 1}}>Your product. Her voice. Zero filming.</Body></Abs>
    <Phone src="ugc_4.1.jpg" w={400} h={720} style={{left: 600, top: 190}} rot={5} />
    <Stamp text="AI CREATOR" style={{left: 610, top: 950}} rot={-6} color={INK} />
  </>),
  () => (<>
    <Abs y={170}><Kick>What is UGC?</Kick></Abs>
    <Abs y={260}><Title size={112}>Ads that look<br />like <Hi>content.</Hi></Title></Abs>
    <Abs y={540} w={470}><Body size={36}>Short videos of a person talking to camera about your product. They feel native in the feed, so people actually watch them.</Body></Abs>
    <Phone src="ugc_0.6.jpg" w={360} h={640} style={{left: 640, top: 520}} rot={4} />
  </>),
  () => {
    const F: [string, string, string][] = [['ugc_2.2.jpg', '0–3s', 'Hook'], ['ugc_5.0.jpg', '3–10s', 'Problem'], ['ugc_9.3.jpg', '10–20s', 'Product'], ['ugc_14.2.jpg', '20–30s', 'Call to action']];
    const t = useTh();
    return (<>
      <Abs y={170}><Kick>Anatomy of a UGC ad</Kick></Abs>
      <Abs y={260}><Title size={112}>30 seconds.<br /><Hi>4 jobs.</Hi></Title></Abs>
      <Abs y={540} style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 16}}>
        {F.map(([s, tc, l], k) => (
          <div key={k}>
            <div style={{height: 400, borderRadius: 20, overflow: 'hidden', border: `4px solid ${INK}`}}><Img src={img(s)} style={{width: '100%', height: '100%', objectFit: 'cover'}} /></div>
            <div style={{fontFamily: 'Mono', fontSize: 22, color: t.fg, marginTop: 14, letterSpacing: '0.1em'}}>{tc}</div>
            <div style={{fontFamily: 'Anton', fontSize: 40, color: t.fg, textTransform: 'uppercase', lineHeight: 1}}>{l}</div>
          </div>
        ))}
      </Abs>
      <Abs y={1110}><Mono size={18}>Frames from our AI-generated example creator</Mono></Abs>
    </>);
  },
  () => (<>
    <Abs y={170}><Kick>Why brands use it</Kick></Abs>
    <Abs y={260}><Title size={120}>Cheaper to make.<br /><Hi>Easier to test.</Hi></Title></Abs>
    <Checks top={560} size={36} items={['Feels like content, not an ad', 'Test 10 hooks for the price of 1 shoot', 'No shipping product, no reshoots', 'Built for TikTok, Reels and Shorts']} />
  </>),
  () => (<>
    <Abs y={170}><Kick>What you get</Kick></Abs>
    <Abs y={260}><Title size={120}>Done for you.<br />Start to finish.</Title></Abs>
    <Checks top={540} size={34} items={['A script written for your product', 'A creator matched to your audience', '9:16 edit with captions', 'Several hook variations', 'Files ready to post or run as ads']} />
  </>),
  () => (<>
    <Abs y={170}><Kick>How it works</Kick></Abs>
    <Abs y={260}><Title size={120}>Brief to post<br />in 4 steps.</Title></Abs>
    <Steps top={520} gap={20} items={[['Brief', 'Tell us the product and who buys it.'], ['Script', 'We write hooks that stop the scroll.'], ['Create', 'We produce the creator videos.'], ['Post', 'Run them organically or as paid ads.']]} />
  </>),
  () => <Cta line={<>Let your product<br />do the talking.</>} word="UGC" />,
]};

/* =====================================================================================  D4  SPOTIFY (tile F) */
const d4: Deck = {key: 'spotify', theme: 'ink', tag: 'PROOF · SPOTIFY', tile: [2, 1], slides: [
  () => (<>
    <Abs y={150}><Kick>Spotify · Masked rapper</Kick></Abs>
    <Abs y={250}><Big v="736K" size={430} /></Abs>
    <Abs y={640} w={720}><Title size={92}>streams.<br />3 songs. <Hi>No face.</Hi></Title></Abs>
  </>),
  () => (<>
    <Abs y={170}><Kick>The receipt</Kick></Abs>
    <Abs y={260}><Title size={112}>736,457 streams<br />from <Hi>3 songs.</Hi></Title></Abs>
    <Shot src="spotify.jpg" w={936} style={{left: 72, top: 560}} rot={1.2} />
    <Stamp text="VERIFIED" sub="SPOTIFY · POPULAR" style={{left: 640, top: 1010}} rot={-7} />
  </>),
  () => {
    const t = useTh();
    const B: [string, number][] = [['Benefits', 347156], ['Coldest', 249858], ['Masked Up', 139443]];
    return (<>
      <Abs y={170}><Kick>Song by song</Kick></Abs>
      <Abs y={260}><Title size={120}>Every track<br /><Hi>pulled weight.</Hi></Title></Abs>
      <Abs y={560} style={{display: 'flex', flexDirection: 'column', gap: 40}}>
        {B.map(([n, v]) => (
          <div key={n}>
            <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: 'Anton', fontSize: 52, color: t.fg, textTransform: 'uppercase'}}><span>{n}</span><span style={{color: t.acc}}>{v.toLocaleString('en-GB')}</span></div>
            <div style={{height: 34, borderRadius: 17, background: t.card, marginTop: 12}}><div style={{width: `${(v / 347156) * 100}%`, height: '100%', borderRadius: 17, background: t.acc}} /></div>
          </div>
        ))}
      </Abs>
    </>);
  },
  () => <Lesson n="01" kick="What worked" title={<>The mask is<br />the <Hi>logo.</Hi></>} body="No face means mystery. Mystery makes people search, share and talk. The mask turned into the brand." />,
  () => <Lesson n="02" kick="What worked" title={<>Every song<br />gets a <Hi>hook clip.</Hi></>} body="The catchiest ten seconds gets cut for short-form, so the song already feels familiar when people press play." />,
  () => <Lesson n="03" kick="What worked" title={<>Pages push.<br /><Hi>Algorithm follows.</Hi></>} body="Clips seeded across music pages start the first wave. Saves and replays tell Spotify the song deserves more." />,
  () => <Cta line={<>Got music?<br />Let's push it.</>} word="STREAMS" />,
]};

/* =====================================================================================  D5  WE BUILD GOATS (tile E, centre) */
const d5: Deck = {key: 'goats', theme: 'lime', tag: 'WHO WE ARE', tile: [1, 1], slides: [
  () => (<>
    <div style={{position: 'absolute', left: 285, top: 110}}><Mark size={510} fg={INK} cut={LIME} /></div>
    <Abs y={630} style={{textAlign: 'center'}}><Title size={176}>We build<br /><Hi>GOATs.</Hi></Title></Abs>
  </>),
  () => (<>
    <Abs y={170}><Kick>Day 0</Kick></Abs>
    <Abs y={260} w={520}><Title size={110}>This page<br />started at<br /><Hi>zero.</Hi><br />Like you.</Title></Abs>
    <Abs y={800} w={470}><Body size={34}>Every account we've grown started with an empty profile. Follow and watch this one grow too.</Body></Abs>
    <Phone src="day0.jpg" w={380} h={720} style={{left: 630, top: 250}} rot={4} />
  </>),
  () => (<>
    <Abs y={170}><Kick>The receipts</Kick></Abs>
    <Abs y={260}><Title size={120}>We've done it.<br /><Hi>Four times.</Hi></Title></Abs>
    <StatGrid top={540} items={[['103K', 'YouTube subscribers'], ['736K', 'Spotify streams'], ['694K', 'Instagram followers'], ['20M', 'TikTok views in 60 days']]} />
  </>),
  () => (<>
    <Abs y={170}><Kick>What we do</Kick></Abs>
    <Abs y={260}><Title size={120}>Four things.<br />Done properly.</Title></Abs>
    <Steps top={520} gap={20} items={[['Grow', 'Strategy, content and distribution.'], ['Create', 'UGC ads and AI creators.'], ['Protect', 'Our DMCA bot takes down leeches.'], ['Push', 'Music, launches and brands.']]} />
  </>),
  () => {
    const t = useTh();
    const W: [string, string][] = [['Creators', 'stuck at the same numbers'], ['Artists', 'with songs nobody has heard yet'], ['Brands', 'that need content that sells'], ['Founders', 'who want an audience they own']];
    return (<>
      <Abs y={170}><Kick>Who it's for</Kick></Abs>
      <Abs y={260}><Title size={120}>Anyone with<br />a <Hi>next level.</Hi></Title></Abs>
      <Abs y={540} style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20}}>
        {W.map(([h, b]) => <div key={h} style={{background: INK, borderRadius: 24, padding: '34px 30px', minHeight: 230}}><div style={{fontFamily: 'Anton', fontSize: 64, color: LIME, textTransform: 'uppercase', lineHeight: 1}}>{h}</div><div style={{fontFamily: 'In5', fontSize: 31, color: PAPER, marginTop: 14, lineHeight: 1.3}}>{b}</div></div>)}
      </Abs>
      {t ? null : null}
    </>);
  },
  () => (<>
    <Abs y={170}><Kick>The rules we play by</Kick></Abs>
    <Abs y={260}><Title size={120}>No shortcuts.<br /><Hi>No fakes.</Hi></Title></Abs>
    <Checks top={560} size={36} items={['No bought followers. Ever.', 'No promises of overnight fame', 'Real content, real data', 'Every result tracked and shared']} />
  </>),
  () => <Cta line={<>Follow for<br />the playbook.</>} word="GOAT" note="DMs open. Turn on post notifications." />,
]};

/* =====================================================================================  D6  INSTAGRAM (tile D) */
const d6: Deck = {key: 'instagram', theme: 'ink', tag: 'PROOF · INSTAGRAM', tile: [0, 1], slides: [
  () => (<>
    <Abs y={150} x={250} w={760}><Kick>Instagram · @ukdrillings</Kick></Abs>
    <Abs y={240} x={250} w={760}><Title size={120} style={{color: '#8C8C86'}}>900 →</Title></Abs>
    <Abs y={360} x={230} w={800}><Big v="694K" size={400} /></Abs>
    <Abs y={730} x={250} w={760}><Title size={74}>followers. The <Hi>biggest UK drill page</Hi> on Instagram.</Title></Abs>
  </>),
  () => {
    const t = useTh();
    const S: [string, string, string, number][] = [['ig900.jpg', '900', 'The start', 0], ['ig4502.jpg', '4,502', 'May 2018', 0], ['ig694.jpg', '694K', '2023', 0]];
    return (<>
      <Abs y={170}><Kick>The receipts</Kick></Abs>
      <Abs y={260}><Title size={112}>900 to 694K.<br /><Hi>Screenshots.</Hi></Title></Abs>
      <Abs y={540} style={{display: 'flex', gap: 18}}>
        {S.map(([s, v, l], k) => (
          <div key={k} style={{flex: 1}}>
            <div style={{height: 400, borderRadius: 20, overflow: 'hidden', border: `3px solid ${k === 2 ? LIME : 'rgba(255,255,255,0.18)'}`}}><Img src={img(s)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: k === 2 ? 'top' : 'center'}} /></div>
            <div style={{fontFamily: 'Anton', fontSize: 64, color: k === 2 ? t.acc : t.fg, marginTop: 14, lineHeight: 1}}>{v}</div>
            <div style={{fontFamily: 'Mono', fontSize: 22, color: t.fg, opacity: 0.7, letterSpacing: '0.12em', textTransform: 'uppercase'}}>{l}</div>
          </div>
        ))}
      </Abs>
      <Abs y={1050} style={{display: 'flex', gap: 16, alignItems: 'flex-start', padding: '18px 22px', borderRadius: 16, border: `2px solid ${t.line}`, background: '#151517'}}>
        <div style={{fontFamily: 'Mono', fontSize: 22, color: '#0B0B0C', background: t.acc, padding: '4px 10px', flexShrink: 0}}>NOTE</div>
        <div style={{fontFamily: 'In5', fontSize: 26, lineHeight: 1.3, color: t.fg}}>The 694K screenshot was taken in 2023, before we lost access to the account in a hack.</div>
      </Abs>
    </>);
  },
  () => (<>
    <Abs y={170}><Kick>30 days · 2023</Kick></Abs>
    <Abs y={270}><Big v="6.8M" size={360} /></Abs>
    <Abs y={600}><Title size={92}>accounts reached<br />in <Hi>30 days.</Hi></Title></Abs>
    <Shot src="igdash.jpg" w={936} style={{left: 72, top: 870}} rot={-1} />
  </>),
  () => <Lesson n="01" kick="What worked" title={<>Be the place,<br />not the <Hi>person.</Hi></>} body="A page that owns a whole scene beats a personal account. People follow for the scene: news, music and memes in one place." />,
  () => <Lesson n="02" kick="What worked" title={<>Post like<br />a <Hi>newsroom.</Hi></>} body="1,895 posts. Daily updates, first to the story. Volume plus speed is what nobody can copy." />,
  () => <Lesson n="03" kick="What worked" title={<>Turn reach<br />into <Hi>income.</Hi></>} body="Promos, features and collabs. A big page is a distribution channel: rent it out, or use it for your own launches." />,
  () => <Cta line={<>Want a page<br />like this?</>} word="PAGE" />,
]};

/* =====================================================================================  D7  THE GOAT SYSTEM (tile C) */
const SYS: [string, string, string[]][] = [
  ['Audit', 'We pull your numbers and find what already works, what is dead weight, and where your ceiling is.', ['Content review', 'Competitor scan', 'Growth gaps']],
  ['Angle', 'We find the hook nobody else owns: a character, a format or a niche you can be first in.', ['Positioning', 'Persona: masked, faceless or AI', 'Series formats']],
  ['Engine', 'Scripts, edits, UGC and AI creators. More output without dropping quality.', ['Weekly content plan', 'Editing and captions', 'UGC variations']],
  ['Distribution', 'We post where the attention is: Shorts, Reels, TikTok and partner pages.', ['Cross-posting', 'Page network pushes', 'Timing and testing']],
  ['Protect & scale', 'Our DMCA bot clears out leeches. Then we double down on what the data says works.', ['Takedowns', 'Monthly reports', 'Scale the winners']],
];
const SysSlide: React.FC<{k: number}> = ({k}) => {
  const t = useTh();
  const [h, b, bl] = SYS[k];
  return (<>
    <div style={{position: 'absolute', right: 30, top: 150, fontFamily: 'Anton', fontSize: 600, lineHeight: 0.8, color: 'transparent', WebkitTextStroke: `5px ${INK}`, opacity: 0.35}}>{k + 1}</div>
    <Abs y={170}><Kick>Step {k + 1} of 5</Kick></Abs>
    <Abs y={270}><Title size={k === 4 ? 140 : 168}>{h}</Title></Abs>
    <Abs y={480} w={800}><Body size={42} style={{fontFamily: 'UIBold', opacity: 1}}>{b}</Body></Abs>
    <Abs y={800} style={{display: 'flex', gap: 14, flexWrap: 'wrap'}}>
      {bl.map((s) => <div key={s} style={{padding: '18px 26px', background: INK, color: LIME, borderRadius: 40, fontFamily: 'UIBold', fontSize: 32}}>{s}</div>)}
    </Abs>
    <Abs y={990} style={{display: 'flex', gap: 12}}>{SYS.map((_, j) => <div key={j} style={{flex: 1, height: 14, borderRadius: 7, background: j <= k ? INK : 'rgba(11,11,12,0.18)'}} />)}</Abs>
    {t ? null : null}
  </>);
};
const d7: Deck = {key: 'system', theme: 'lime', tag: 'HOW WE GROW YOU', tile: [2, 0], slides: [
  () => (<>
    <Abs y={150}><Kick>How we grow you</Kick></Abs>
    <Abs y={240}><Title size={190}>The<br />GOAT<br /><Hi>system.</Hi></Title></Abs>
    <Abs y={880} w={640}><Body size={36} style={{fontFamily: 'UIBold', opacity: 1}}>5 steps we run on every account we grow.</Body></Abs>
  </>),
  () => <SysSlide k={0} />, () => <SysSlide k={1} />, () => <SysSlide k={2} />, () => <SysSlide k={3} />, () => <SysSlide k={4} />,
  () => <Cta line={<>Run the system<br />on your page.</>} word="SYSTEM" />,
]};

/* =====================================================================================  D8  AI INFLUENCER (tile B) */
const d8: Deck = {key: 'ai', theme: 'ink', tag: 'PROOF · TIKTOK', tile: [1, 0], slides: [
  () => (<>
    <Abs y={150}><Kick>TikTok · AI influencer</Kick></Abs>
    <Abs y={250}><Big v="20M" size={460} /></Abs>
    <Abs y={670}><Title size={84}>views in 60 days.<br /><Hi>He isn't real.</Hi></Title></Abs>
  </>),
  () => (<>
    <Abs y={170}><Kick>The receipts</Kick></Abs>
    <Abs y={260} w={500}><Title size={104}>13.2K<br />followers.<br /><Hi>20M views.</Hi></Title></Abs>
    <Phone src="ttprof.jpg" w={380} h={740} style={{left: 620, top: 190}} rot={4} />
    <Shot src="ttmetrics.jpg" w={560} style={{left: 72, top: 720}} rot={-3} />
    <Stamp text="VERIFIED" sub="TIKTOK ANALYTICS" style={{left: 660, top: 1010}} rot={-8} />
  </>),
  () => (<>
    <Abs y={170}><Kick>Oct 2 – Nov 30</Kick></Abs>
    <Abs y={260}><Title size={120}>60 days.<br /><Hi>One character.</Hi></Title></Abs>
    <StatGrid top={540} items={[['20M', 'post views'], ['827.6K', 'likes'], ['488.4K', 'profile views'], ['30.7K', 'comments']]} />
  </>),
  () => (<>
    <Abs y={170}><Kick>Meet Zaydoon</Kick></Abs>
    <Abs y={260}><Title size={100}>Built with AI.<br />Written to be<br /><Hi>quoted.</Hi></Title></Abs>
    <Abs y={600} style={{background: '#151517', borderRadius: 28, padding: '40px 42px', border: '3px solid rgba(255,255,255,0.12)'}}>
      <div style={{fontFamily: 'UIBold', fontSize: 40, color: PAPER}}>Zaydoon Kablawi 🇬🇧 <span style={{opacity: 0.6, fontFamily: 'In5'}}>(comedy character)</span></div>
      <div style={{fontFamily: 'In5', fontSize: 40, lineHeight: 1.45, color: PAPER, marginTop: 14}}>Entrepreneur. Intellectual. Audi pending.<br /><span style={{color: LIME}}>17 businesses. 0 explanations.</span></div>
    </Abs>
    <Abs y={950}><Body size={34}>A UK comedy persona with a voice people repeat in the comments. Clearly labelled as a character.</Body></Abs>
  </>),
  () => <Lesson n="01" kick="What worked" title={<>Character<br />beats <Hi>face.</Hi></>} body="An AI influencer never gets tired, never has an off day and posts every day. People follow the personality." />,
  () => (<>
    <Abs y={170}><Kick>We can build yours</Kick></Abs>
    <Abs y={260}><Title size={120}>Your own<br /><Hi>AI influencer.</Hi></Title></Abs>
    <Checks top={560} size={36} items={['A mascot for your brand', 'A faceless creator for your niche', 'A UGC spokesperson for your ads', 'A comedy page that sells your product']} />
  </>),
  () => <Cta line={<>Build your<br />AI influencer.</>} word="AI" />,
]};

/* =====================================================================================  D9  YOUR FUTURE (tile A) */
const d9: Deck = {key: 'future', theme: 'lime', tag: 'WORK WITH US', tile: [0, 0], slides: [
  () => (<>
    <Abs y={150} x={250} w={760}><Kick>Work with us</Kick></Abs>
    <Abs y={236} x={250} w={780}><Title size={150}>Where will<br />you be in<br /><Hi>12 months?</Hi></Title></Abs>
    <Abs y={760} x={250} w={720}><Body size={38} style={{fontFamily: 'UIBold', opacity: 1}}>Same numbers, or the next level. Swipe to see how we push your future.</Body></Abs>
  </>),
  () => {
    const t = useTh();
    const A = ['Posting and hoping', 'No real plan', 'Copycats stealing views', 'Guessing what works'];
    const B = ['A system that compounds', 'Content made for you', 'Leeches taken down', 'Decisions from data'];
    return (<>
      <Abs y={170}><Kick>Today vs with us</Kick></Abs>
      <Abs y={260}><Title size={120}>Same effort.<br /><Hi>New results.</Hi></Title></Abs>
      <Abs y={540} style={{display: 'flex', gap: 18}}>
        {[A, B].map((L, k) => (
          <div key={k} style={{flex: 1, background: k ? INK : 'rgba(11,11,12,0.08)', borderRadius: 26, padding: '30px 28px'}}>
            <div style={{fontFamily: 'Anton', fontSize: 52, color: k ? LIME : t.fg, textTransform: 'uppercase', opacity: k ? 1 : 0.55}}>{k ? 'With us' : 'Today'}</div>
            {L.map((s) => <div key={s} style={{fontFamily: 'UIBold', fontSize: 31, lineHeight: 1.25, color: k ? PAPER : t.fg, opacity: k ? 1 : 0.55, marginTop: 22, textDecoration: k ? 'none' : 'line-through'}}>{s}</div>)}
          </div>
        ))}
      </Abs>
    </>);
  },
  () => (<>
    <Abs y={170}><Kick>Services</Kick></Abs>
    <Abs y={260}><Title size={120}>Pick your<br />weapon.</Title></Abs>
    <Steps top={510} gap={16} items={[['Growth management', 'YouTube, TikTok and Instagram.'], ['UGC & AI creator ads', ''], ['AI influencer builds', ''], ['Music & release pushes', ''], ['Brand protection', 'Our DMCA bot vs the leeches.']]} />
  </>),
  () => (<>
    <Abs y={170}><Kick>How to start</Kick></Abs>
    <Abs y={260}><Title size={120}>One DM.<br /><Hi>That's it.</Hi></Title></Abs>
    <Steps top={520} gap={20} items={[['DM “GOAT”', 'Tell us where you are now.'], ['Quick call', 'Your goals and your numbers.'], ['Your plan', 'What we would do, step by step.'], ['Launch', 'We build. You see weekly reports.']]} />
  </>),
  () => (<>
    <Abs y={170}><Kick>What we need from you</Kick></Abs>
    <Abs y={260}><Title size={120}>We do the work.<br />You bring <Hi>this.</Hi></Title></Abs>
    <Checks top={560} size={36} items={['A clear goal', 'Access to your analytics', "Honesty about what's worked", 'Commitment for 90 days']} />
  </>),
  () => (<>
    <Abs y={170}><Kick>What we won't do</Kick></Abs>
    <Abs y={260}><Title size={120}>Trust is<br />the <Hi>product.</Hi></Title></Abs>
    <Checks top={560} size={36} mark="✕" markColor={RED} items={['Sell you bought followers', 'Promise overnight fame', 'Use bots for fake engagement', "Take you on if we can't help"]} />
  </>),
  () => <Cta line={<>Your future<br />starts with<br />one DM.</>} word="GOAT" />,
]};

export const DECKS: Deck[] = [d1, d2, d3, d4, d5, d6, d7, d8, d9];
export const N_PER = 7;

export const Slide: React.FC<{d: number; i: number; noRoad?: boolean}> = ({d, i, noRoad}) => {
  const deck = DECKS[d]; const t = TH[deck.theme]; const S = deck.slides[i];
  return (
    <ThemeCtx.Provider value={t}>
      <AbsoluteFill style={{background: t.bg, overflow: 'hidden', width: SW, height: SH}}>
        <Dots />
        {i === 0 && !noRoad ? <Road c={deck.tile[0]} r={deck.tile[1]} /> : null}
        <Thread i={i + 1} n={deck.slides.length} seed={d * 17} />
        <S />
        <Chrome tag={deck.tag} i={i + 1} n={deck.slides.length} last={i === deck.slides.length - 1} />
        <Grain />
      </AbsoluteFill>
    </ThemeCtx.Provider>
  );
};
