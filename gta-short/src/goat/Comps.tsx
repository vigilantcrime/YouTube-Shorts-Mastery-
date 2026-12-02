import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFonts} from '../vc/kit';
import {DECKS, N_PER, Slide} from './Decks';
import {INK, LIME, Mark, PAPER, SH, SW, TW, CROP} from './kit';

/* every slide of every deck: frame = deck*7 + slide */
export const GoatSlides: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  return <Slide d={Math.floor(f / N_PER)} i={f % N_PER} />;
};

/* logo: 0 = profile picture, 1 = lockup on ink, 2 = lockup on lime */
export const GoatLogo: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  if (f === 0) return (
    <AbsoluteFill style={{background: LIME, alignItems: 'center', justifyContent: 'center'}}>
      <div style={{marginTop: 30}}><Mark size={800} fg={INK} cut={LIME} /></div>
    </AbsoluteFill>
  );
  const bg = f === 1 ? INK : LIME, fg = f === 1 ? LIME : INK, tx = f === 1 ? PAPER : INK;
  return (
    <AbsoluteFill style={{background: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
      <div style={{width: 520, height: 520, borderRadius: 260, background: fg, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Mark size={420} fg={bg} cut={fg} /></div>
      <div style={{fontFamily: 'Anton', fontSize: 150, color: tx, letterSpacing: '0.04em', marginTop: 40, lineHeight: 1}}>GOAT <span style={{color: fg === LIME ? LIME : INK, WebkitTextStroke: f === 2 ? `3px ${INK}` : undefined}}>OF</span> UGC</div>
      <div style={{fontFamily: 'Mono', fontSize: 30, letterSpacing: '0.3em', color: tx, opacity: 0.75, marginTop: 18}}>GROWTH · UGC · PROTECTION</div>
    </AbsoluteFill>
  );
};

/* the finished profile as it will look (3:4 grid crop, newest top-left) */
const ORDER = [8, 7, 6, 5, 4, 3, 2, 1, 0]; // grid position → deck index
export const GoatGrid: React.FC = () => {
  const ok = useFonts();
  if (!ok) return null;
  const gap = 3, cw = (1080 - 2 * gap) / 3, ch = cw * 4 / 3, s = cw / TW;
  const bio = ['🐐 We grow creators, artists & brands', '📈 103K YT · 694K IG · 20M TikTok views', '🎥 UGC ads · 🛡️ DMCA leech protection', '👇 DM "GOAT" to start'];
  return (
    <AbsoluteFill style={{background: '#000', fontFamily: 'UIBold', color: '#fff'}}>
      <div style={{height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40}}>goatofugc</div>
      <div style={{display: 'flex', alignItems: 'center', padding: '10px 40px', gap: 60}}>
        <div style={{width: 190, height: 190, borderRadius: 95, background: LIME, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 5px #000, 0 0 0 9px #D4FF1E'}}><div style={{marginTop: 8}}><Mark size={170} /></div></div>
        {[['9', 'posts'], ['—', 'followers'], ['—', 'following']].map(([a, b]) => <div key={b} style={{textAlign: 'center', flex: 1}}><div style={{fontSize: 44}}>{a}</div><div style={{fontFamily: 'In5', fontSize: 30, opacity: 0.85}}>{b}</div></div>)}
      </div>
      <div style={{padding: '18px 40px 0'}}>
        <div style={{fontSize: 32}}>GOAT OF UGC | Growth & UGC Agency</div>
        {bio.map((l) => <div key={l} style={{fontFamily: 'In5', fontSize: 30, lineHeight: 1.36}}>{l}</div>)}
      </div>
      <div style={{display: 'flex', gap: 12, padding: '26px 40px 26px'}}>{['Follow', 'Message', 'Contact'].map((b, k) => <div key={b} style={{flex: 1, height: 70, borderRadius: 16, background: k === 0 ? '#0095F6' : '#262626', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28}}>{b}</div>)}</div>
      <div style={{display: 'grid', gridTemplateColumns: `repeat(3, ${cw}px)`, gap}}>
        {ORDER.map((d) => (
          <div key={d} style={{width: cw, height: ch, overflow: 'hidden', position: 'relative'}}>
            <div style={{position: 'absolute', left: -CROP * s, top: 0, width: SW, height: SH, transform: `scale(${s})`, transformOrigin: '0 0'}}><Slide d={d} i={0} /></div>
            <div style={{position: 'absolute', right: 14, top: 14, width: 34, height: 34, border: '4px solid #fff', borderRadius: 6, boxShadow: '-7px 7px 0 -3px #000, -9px 9px 0 0 #fff'}} />
          </div>
        ))}
      </div>
      {DECKS.length ? null : null}
    </AbsoluteFill>
  );
};
