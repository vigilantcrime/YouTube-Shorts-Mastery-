/* 8 · THE CREDIT — he builds, the loud one presents it and collects the stars. The third time, he posts it first. */
import React from 'react';
import {Chair, DESK, DeskBack, LIME, Man, Phone, Pop, RED, StoryDef, XL, XM, XR, arc, clamp01, fmt, kk, lerp, lp, P} from '../Office';

const DUR = 400, PER = 100, B0 = 14, SNAP = 254, POST = 266, SWAP = 280;
const SPOT: P = [XM - 70, DESK - 12];
const Block: React.FC<{x: number; y: number; lime?: boolean; k: number}> = ({x, y, lime, k}) => (
  <g transform={`translate(${x} ${y})`}><rect x={-34} y={-30} width={68} height={30} rx={3} fill={lime ? LIME : ['#E9E9EE', '#C9CCD4', '#AEB3BC'][k % 3]} stroke="#00000055" strokeWidth={2} /></g>
);
const Star: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => <path d="M0 -14 L 4 -4 L 14 -4 L 6 2 L 9 12 L 0 6 L -9 12 L -6 2 L -14 -4 L -4 -4 Z" fill="#FFD84A" stroke="#B8901A" strokeWidth={1.5} transform={`translate(${x} ${y}) scale(${s})`} />;
const Scene: React.FC<{f: number}> = ({f}) => {
  const round = Math.min(2, Math.max(0, Math.floor((f - B0) / PER))); const t = B0 + round * PER;
  const blocks = Math.min(4, Math.max(0, Math.floor((f - t) / 12)));
  const placing = f - t - blocks * 12; const lastRound = round === 2;
  const heroR: P = blocks < 4 ? lp([XL + 60, DESK - 40], [SPOT[0], SPOT[1] - 30 - blocks * 30], clamp01(placing / 10)) : lastRound && f >= SNAP - 10 ? [XL + 140, 930] : [XL + 80, DESK - 30];
  // the taker grabs the tower (rounds 0, 1)
  const grabT = t + 58, showT = t + 66, starT = t + 80;
  const taking = !lastRound && f >= grabT; const towerP: P = taking ? lp(SPOT, [XM + 120, DESK - 190], kk(f, grabT, showT)) : SPOT;
  const takerL: P = !lastRound && f >= grabT - 10 && f < t + PER - 6 ? (f < grabT ? lp([XR - 80, DESK - 30], [SPOT[0] + 40, SPOT[1] - 60], kk(f, grabT - 10, grabT)) : [towerP[0] + 20, towerP[1] - 40]) : lastRound && f >= SNAP + 20 ? lp([XR - 80, DESK - 30], [XM + 60, DESK - 120], kk(f, SNAP + 20, SNAP + 32)) : [XR - 80, DESK - 30];
  const lean = !lastRound && f >= grabT - 10 && f < showT + 4 ? -10 : lastRound && f > SNAP + 20 ? -8 : 0;
  const stars = Math.min(2, [B0 + 80, B0 + PER + 80].filter((x) => f >= x).length);
  const bossR: P | 'hip' = !lastRound && f >= starT - 12 && f < starT + 4 ? lp([XM + 60, DESK - 120], [XR - 40, 780], kk(f, starT - 12, starT)) as P : 'hip';
  const bossLook: P = !lastRound && f > grabT - 4 && f < t + PER ? [1, 0] : lastRound && f > POST + 10 ? [-1, 0] : [0, 1];
  const shown = !lastRound && f >= grabT && f < t + PER - 4;
  return (
    <g>
      <Chair x={XL} /><Chair x={XR} />
      <DeskBack />
      <Man id="boss" x={XM + 20} y={DESK - 20} s={2.7} tone="boss" tie look={bossLook} face={lastRound && f > POST + 10 ? {eyes: 'wide', brow: 0.6, mouth: 'o'} : shown ? {eyes: 'happy', mouth: 'grin'} : {eyes: 'half', brow: -0.2, mouth: 'flat'}} armL="hip" armR={bossR} />
      <Man id="taker" x={XR} y={DESK - 6} tone="grey" tilt={lean} look={[-1, 0]} face={lastRound && f > POST + 10 ? {eyes: 'wide', brow: 0.8, mouth: 'o'} : {eyes: 'smug', mouth: 'grin'}} armL={takerL} armR={[XR + 60, DESK - 30]} />
      <Man id="hero" x={XL} y={DESK - 6} tone="hero" look={shown ? [1, -0.2] : [0.5, 0.4]} face={shown ? {eyes: 'half', brow: -0.7, mouth: 'flat'} : f > POST ? {eyes: 'open', mouth: 'smile'} : {eyes: 'open', brow: -0.2}} armL={lastRound && f >= SNAP - 10 ? [XL + 80, 950] : [XL - 10, DESK - 30]} armR={heroR} glow={f > POST ? 'rgba(212,255,30,0.45)' : undefined} />
      {/* the tower */}
      {f > t && Array.from({length: lastRound ? blocks : blocks}).map((_, k) => <Block key={k} x={towerP[0]} y={towerP[1] - k * 30} k={k} lime={lastRound && f > POST} />)}
      {lastRound && f >= SNAP - 10 && <Phone x={XL + 120} y={915} s={1.4} r={90} screen={f > POST ? LIME : '#BFD7FF'} />}
      {lastRound && f >= SNAP && f < SNAP + 4 && <rect x={0} y={0} width={1080} height={1920} fill="#fff" opacity={0.25} />}
      {/* stars pinned on the taker */}
      {Array.from({length: stars}).map((_, k) => <Star key={k} x={XR - 20 + k * 34} y={960} s={1.3} />)}
      {!lastRound && f >= starT - 12 && f < starT && <Star x={(bossR as P)[0]} y={(bossR as P)[1]} s={1.3} />}
      {[B0 + 80, B0 + PER + 80].map((x, k) => <Pop key={k} f={f} t={x} x={XR} y={606} text="GREAT JOB!" color="#F2F2F2" />)}
      {[0, 1, 2, 3].map((k) => <Pop key={k} f={f} t={POST + 6 + k * 14} x={XL} y={606} text={['+1K VIEWS', '+50K VIEWS', '+300 FOLLOWS', 'DM: HIRE YOU?'][k]} />)}
      {Array.from({length: 22}).map((_, k) => { const tt = clamp01((f - POST - k * 2) / 30); if (tt <= 0 || tt >= 1) return null; const p = arc([XL + 120, 900], [XL + Math.sin(k * 3) * 160, 420], tt, 40);
        return <path key={k} d="M0 8 L -9 -1 A 5 5 0 0 1 0 -7 A 5 5 0 0 1 9 -1 Z" fill={LIME} opacity={1 - tt} transform={`translate(${p[0]} ${p[1]}) scale(1.4)`} />; })}
    </g>
  );
};
const heroCredit = (f: number) => lerp(0, 50300, kk(f, POST + 4, POST + 60, (x) => Math.max(0, Math.min(1, x)) ** 1.5));
export const O08: StoryDef = {
  id: 'the_credit', dur: DUR, title: 'Post your work, or someone else takes the credit.',
  L: (f) => ({x: XL, label: 'DOES THE WORK', label2: 'KNOWN FOR IT', swapAt: SWAP, icon: 'star', value: fmt(heroCredit(f)), color: f > POST ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: 'SPEAKS UP', icon: 'star', value: fmt([B0 + 80, B0 + PER + 80].filter((x) => f >= x).length), color: f > POST + 20 ? RED : '#F2F2F2'}),
  lamps: (f) => [1, 1 - 0.5 * kk(f, SWAP + 10, SWAP + 40)],
  Scene,
  sfx: [...[0, 1, 2].flatMap((r) => [0, 1, 2, 3].map((k) => [B0 + r * PER + k * 12 + 10, 'block'] as [number, string])),
    ...[0, 1].flatMap((r) => [[B0 + r * PER + 58, 'swipe'], [B0 + r * PER + 66, 'ta_da'], [B0 + r * PER + 80, 'ding']] as [number, string][]),
    [SNAP, 'shutter'], [POST, 'post'], [POST + 6, 'likes_back'], [SWAP, 'glitch'], [SWAP + 12, 'lamp_dim']],
};
