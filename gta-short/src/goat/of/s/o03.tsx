/* 3 · THE REPOST — he films, the repost page grabs every clip and collects the likes. He presses DMCA. */
import React from 'react';
import {Chair, DESK, DeskBack, LIME, Man, Phone, Pop, RED, StoryDef, XL, XM, XR, arc, clamp01, fmt, kk, lerp, lp, MONO, P} from '../Office';

const DUR = 400, PER = 40, N = 5, C0 = 18, TW = 222, BTN = 236, PRESS = 256, HIT = 262, SWAP = 268;
const clipT = (i: number) => C0 + i * PER;
const HERO_DESK: P = [XL + 150, DESK - 12];
const RX = XR - 90;
const Clip: React.FC<{x: number; y: number; s?: number; n: number; tag?: number; removed?: number}> = ({x, y, s = 1, n, tag = 0, removed = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-40} y={-66} width={80} height={66} rx={6} fill="#1E1F24" stroke="#C9CCD2" strokeWidth={2} />
    <path d="M-8 -45 L 12 -33 L -8 -21 Z" fill="#F2F2F2" />
    <text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontSize={11} fill="#AAA">CLIP {n}</text>
    {tag > 0 && <g opacity={tag} transform="rotate(-8)"><rect x={-40} y={-74} width={80} height={18} fill="#E8202F" /><text x={0} y={-61} textAnchor="middle" fontFamily={MONO} fontSize={11} fill="#fff">@REPOST</text></g>}
    {removed > 0 && <g opacity={Math.min(1, removed * 1.4)} transform={`rotate(-14) scale(${1 + (1 - removed) * 0.6})`}><rect x={-46} y={-46} width={92} height={28} fill="#1A0507" stroke={RED} strokeWidth={3} /><text x={0} y={-26} textAnchor="middle" fontFamily={MONO} fontSize={14} fill={RED}>REMOVED</text></g>}
  </g>
);
const Scene: React.FC<{f: number}> = ({f}) => {
  // hero films: phone up, then sets the clip down
  const film = Array.from({length: N}).map((_, i) => i).find((i) => f >= clipT(i) && f < clipT(i) + PER);
  const ph = film !== undefined ? (f - clipT(film)) / PER : 1;
  const heroR: P = f >= BTN - 6 && f < HIT + 6 ? (f < PRESS - 6 ? [XL + 150, DESK - 120] : lp([XL + 150, DESK - 120], [XL + 150, DESK - 62], kk(f, PRESS - 6, PRESS))) : ph < 0.45 ? [XL + 130, 930] : lp([XL + 130, 930], HERO_DESK, kk(ph, 0.45, 0.6));
  const heroL: P = ph < 0.45 && f < TW ? [XL + 70, 950] : [XL - 20, DESK - 30];
  // reposter grabs each clip
  const grab = (i: number) => { const t = clipT(i) + PER * 0.62; return {t0: t, t1: t + 10, t2: t + 18}; };
  let repL: P = [RX - 30, DESK - 30]; let carried: {i: number; p: P} | null = null; let lean = 0;
  for (let i = 0; i < N; i++) { const g = grab(i); if (f < g.t0 - 6 || f > g.t2 + 2) continue;
    if (f < g.t0) { repL = lp([RX - 30, DESK - 30], [HERO_DESK[0] + 60, DESK - 60], kk(f, g.t0 - 6, g.t0)); lean = -12 * kk(f, g.t0 - 6, g.t0); }
    else { const p = arc(HERO_DESK, [RX, DESK - 180], kk(f, g.t0, g.t1), 70); carried = {i, p}; repL = [p[0] + 8, p[1] - 10]; lean = -12 * (1 - kk(f, g.t0, g.t1)); } }
  const pile = Array.from({length: N}).filter((_, i) => f > grab(i).t2).length;
  const removedK = kk(f, HIT, HIT + 10);
  return (
    <g>
      <Chair x={XL} /><Chair x={XR} />
      <DeskBack />
      {/* phone tripod */}
      <g><line x1={XL + 60} y1={DESK - 12} x2={XL + 90} y2={DESK - 70} stroke="#55575E" strokeWidth={4} /><line x1={XL + 120} y1={DESK - 12} x2={XL + 90} y2={DESK - 70} stroke="#55575E" strokeWidth={4} /></g>
      <Man id="feed" x={XM + 10} y={DESK - 20} s={2.6} tone="dark" look={f > HIT ? [-1, 0] : [0.6, 0.2]} face={f > HIT ? {eyes: 'wide', brow: 0.6, mouth: 'o'} : {eyes: 'happy', mouth: 'smile'}} armL={[XM - 40, DESK - 120]} armR={[XM + 40, DESK - 110]} />
      <Phone x={XM} y={DESK - 140} s={1.4} screen={f > HIT ? '#2A2B30' : '#BFD7FF'} />
      <Man id="rep" x={XR} y={DESK - 6} tone="grey" cap="#1B1B1E" shades tilt={lean} look={[-0.6, 0]} face={f > HIT ? {eyes: 'wide', brow: 0.8, mouth: 'o'} : {eyes: 'smug', mouth: 'smile'}} armL={repL} armR={f > HIT ? [XR + 60, DESK - 30] : [XR + 40, DESK - 120]} />
      <Man id="hero" x={XL} y={DESK - 6} tone="hero" look={f > TW && f < BTN ? [1, -0.6] : [0.4, 0.2]} face={f > HIT ? {eyes: 'open', brow: 0.1, mouth: 'smile'} : f > TW ? {eyes: 'open', brow: -0.8, mouth: 'flat'} : {eyes: 'open', brow: -0.2}} armL={heroL} armR={heroR} glow={f > HIT ? 'rgba(212,255,30,0.45)' : undefined} />
      {f < TW && ph < 0.55 && <Phone x={XL + 110} y={915} s={1.3} r={90} screen={RED} />}
      {/* clip on the hero's desk */}
      {Array.from({length: N}).map((_, i) => { const t = clipT(i); const g = grab(i); if (f < t + PER * 0.5 || f >= g.t0) return null; return <Clip key={i} x={HERO_DESK[0]} y={HERO_DESK[1]} n={i + 1} />; })}
      {carried && <Clip x={carried.p[0]} y={carried.p[1]} n={carried.i + 1} tag={kk(f, grab(carried.i).t1 - 2, grab(carried.i).t1 + 4)} />}
      {/* the reposter's pile */}
      {Array.from({length: pile}).map((_, i) => <Clip key={i} x={RX + 20 - i * 6} y={DESK - 12 - i * 10} s={0.9} n={i + 1} tag={1} removed={removedK} />)}
      {/* DMCA button */}
      {f >= BTN - 10 && <g transform={`translate(${XL + 150} ${DESK - 12 + 40 * (1 - kk(f, BTN - 10, BTN + 4))})`}><rect x={-46} y={-26} width={92} height={26} rx={4} fill="#2A2B30" /><ellipse cx={0} cy={-30 + (f >= PRESS && f < PRESS + 6 ? 6 : 0)} rx={36} ry={13} fill={LIME} stroke="#5E7300" strokeWidth={3} style={{filter: `drop-shadow(0 0 ${f > PRESS ? 18 : 8}px ${LIME})`}} /><text x={0} y={-6} textAnchor="middle" fontFamily={MONO} fontSize={13} fill="#D4FF1E">DMCA</text></g>}
      {/* hearts */}
      {Array.from({length: 24}).map((_, i) => { const tt = (f * 0.03 + i / 24) % 1; if (f > HIT || f < C0 + 30) return null; const to: P = [XR, 430]; const from: P = [XM, DESK - 170]; const p = arc(from, to, tt, 60);
        return <path key={i} d="M0 8 L -9 -1 A 5 5 0 0 1 0 -7 A 5 5 0 0 1 9 -1 Z" fill={RED} opacity={0.8 * (1 - tt)} transform={`translate(${p[0] + Math.sin(i) * 20} ${p[1]})`} />; })}
      {Array.from({length: 30}).map((_, i) => { const tt = clamp01((f - HIT - 4 - i * 1.4) / 26); if (tt <= 0 || tt >= 1) return null; const p = arc([XR, 430], [XL, 430], tt, 160);
        return <path key={i} d="M0 8 L -9 -1 A 5 5 0 0 1 0 -7 A 5 5 0 0 1 9 -1 Z" fill={LIME} transform={`translate(${p[0]} ${p[1] + Math.sin(i * 2) * 30}) scale(1.4)`} />; })}
      {Array.from({length: N}).map((_, i) => <Pop key={i} f={f} t={grab(i).t1 + 4} x={XR} y={606} text="+12,000" color="#F2F2F2" />)}
      <Pop f={f} t={HIT + 2} x={XL} y={606} text="CLAIMED" />
    </g>
  );
};
const repLikes = (f: number) => { const n = Array.from({length: N}).filter((_, i) => f >= clipT(i) + PER * 0.62 + 14).length; const base = n * 12000; return f < HIT ? base + (n ? Math.floor((f % 20) * 37) : 0) : lerp(base, 0, kk(f, HIT, HIT + 24)); };
const heroLikes = (f: number) => { const n = Array.from({length: N}).filter((_, i) => f >= clipT(i) + 10).length; const base = 12 + n * 2; return f < HIT ? base : lerp(base, base + 60000, kk(f, HIT + 4, HIT + 46)); };
export const O03: StoryDef = {
  id: 'the_repost', dur: DUR, title: 'Steal my content. I dare you.',
  L: (f) => ({x: XL, label: 'ORIGINAL', icon: 'heart', value: fmt(heroLikes(f)), color: f > HIT ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: 'REPOST PAGE', label2: 'REMOVED', swapAt: SWAP, icon: 'heart', value: fmt(repLikes(f)), color: f > HIT ? RED : '#F2F2F2'}),
  lamps: (f) => [1, 1 - 0.6 * kk(f, HIT + 10, HIT + 40)],
  Scene,
  sfx: [...Array.from({length: N}).flatMap((_, i) => [[clipT(i) + 2, 'shutter'], [clipT(i) + PER * 0.62, 'swipe'], [clipT(i) + PER * 0.62 + 10, 'sticker'], [clipT(i) + PER * 0.62 + 14, 'likes']] as [number, string][]),
    [TW + 4, 'pause'], [BTN - 8, 'rise'], [PRESS, 'button'], [HIT, 'stamp_hard'], [SWAP, 'glitch'], [HIT + 8, 'likes_back'], [HIT + 30, 'lamp_dim']],
};
