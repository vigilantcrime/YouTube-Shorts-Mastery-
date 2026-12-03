/* 4 · THE SWITCH — the brand pays the influencer £5,000 for 3 sales and the UGC creator £300 for 900. Then the brand moves the money. */
import React from 'react';
import {Bag, Chair, DESK, DeskBack, LIME, Man, Phone, Pop, RED, StoryDef, XL, XM, XR, arc, fmt, kk, lerp, lp, P, MONO} from '../Office';

const DUR = 400, BIG = 40, SMALL = 84, LOOK = 236, MOVE1 = 262, MOVE2 = 290, SWAP = 300;
const UGC_SALES = Array.from({length: 9}).map((_, i) => 110 + i * 15);
const INF_SALES = [130, 190, 250];
const RING = [XR + 10, 720] as P;
const Scene: React.FC<{f: number}> = ({f}) => {
  let bL: P | 'hip' = 'hip', bR: P | 'hip' = 'hip'; const bags: React.ReactNode[] = [];
  // big bag to the influencer
  const bigOnInf = f >= BIG && f < MOVE1 + 2; const bigP: P = f < BIG ? arc([XM + 60, DESK - 30], [XR - 110, DESK - 12], kk(f, BIG - 16, BIG), 60) : f < MOVE1 ? [XR - 110, DESK - 12] : arc([XR - 110, DESK - 12], [XL + 140, DESK - 12], kk(f, MOVE1, MOVE1 + 14), 90);
  if (f > BIG - 18 && f < BIG + 2) bR = [bigP[0] - 10, bigP[1] - 70];
  if (f >= MOVE1 - 8 && f < MOVE1 + 16) bR = f < MOVE1 ? lp([XM + 80, DESK - 60], [XR - 110, DESK - 80], kk(f, MOVE1 - 8, MOVE1)) as P : [bigP[0], bigP[1] - 70];
  if (f >= MOVE1 + 6 && f < MOVE1 + 16) bL = [bigP[0] + 10, bigP[1] - 70];
  bags.push(<Bag key="big" x={bigP[0]} y={bigP[1]} s={1.15} text="£5,000" lime={f > MOVE1 + 14} />);
  // second big bag (the next campaign) also moves
  const b2: P = f < MOVE2 ? [XM + 70, DESK - 12] : arc([XM + 70, DESK - 12], [XL + 60, DESK - 12], kk(f, MOVE2, MOVE2 + 12), 80);
  if (f >= MOVE2 - 6 && f < MOVE2 + 14) bL = [b2[0], b2[1] - 70];
  bags.push(<Bag key="b2" x={b2[0]} y={b2[1]} s={1.15} text="£5,000" lime={f > MOVE2 + 12} />);
  // small bag to the UGC creator
  const smallP: P = f < SMALL ? arc([XM - 60, DESK - 30], [XL + 150, DESK - 12], kk(f, SMALL - 16, SMALL), 60) : [XL + 150, DESK - 12];
  if (f > SMALL - 18 && f < SMALL + 2) bL = [smallP[0] + 10, smallP[1] - 70];
  if (f > SMALL - 18) bags.push(<Bag key="sm" x={smallP[0]} y={smallP[1]} s={0.75} text="£300" />);
  const looking = f >= LOOK && f < MOVE1 - 8; const lk = Math.floor((f - LOOK) / 8) % 2;
  const bossLook: P = looking ? [lk ? 1 : -1, -0.8] : f > MOVE1 ? [-0.8, 0] : [0.2, 0];
  const bossFace = looking ? {eyes: 'wide' as const, brow: 0.6, mouth: 'o' as const} : f > MOVE1 ? {eyes: 'open' as const, brow: -0.3, mouth: 'smile' as const} : {eyes: 'open' as const, brow: 0.1, mouth: 'smile' as const};
  // hero films selfie
  const film = f > SMALL + 6; const bob = Math.sin(f * 0.4) * 6;
  const flash = f > BIG && f < SWAP && Math.floor(f / 18) % 3 === 0;
  return (
    <g>
      <Chair x={XL} /><Chair x={XR} />
      {/* ring light behind the influencer */}
      <g opacity={1 - kk(f, SWAP, SWAP + 10)}><line x1={RING[0]} y1={RING[1] + 120} x2={RING[0]} y2={DESK - 12} stroke="#55575E" strokeWidth={6} /><circle cx={RING[0]} cy={RING[1]} r={120} fill="none" stroke="#FFF6D8" strokeWidth={16} opacity={flash ? 1 : 0.8} style={{filter: 'drop-shadow(0 0 22px #FFF6D8)'}} /></g>
      <DeskBack />
      <Man id="brand" x={XM + 10} y={DESK - 20} s={2.7} tone="boss" tie look={bossLook} face={bossFace} armL={bL} armR={bR} head={looking ? Math.sin(f * 0.8) * 6 : 0} />
      <Man id="inf" x={XR} y={DESK - 6} tone="grey" shades look={f > MOVE1 ? [-1, 0] : [0, 0]} face={f > MOVE1 ? {eyes: 'wide', brow: 0.7, mouth: 'o'} : {eyes: 'smug', mouth: 'smile'}}
        armL={f > MOVE1 ? [XR - 80, DESK - 30] : [XR - 60, DESK - 40]} armR={f > MOVE1 ? [XR + 70, DESK - 30] : [XR + 60, 690 + Math.sin(f * 0.3) * 8]} />
      <Man id="hero" x={XL} y={DESK - 6} tone="hero" look={film ? [-0.8, -0.5] : [0.5, 0]} face={film ? {eyes: 'open', brow: 0.2, mouth: 'smile'} : {eyes: 'open'}} armL={film ? [XL - 110, 730 + bob] : 'desk'} armR={[XL + 80, DESK - 40]} glow={f > MOVE1 ? 'rgba(212,255,30,0.4)' : undefined} />
      {film && <Phone x={XL - 110} y={706 + bob} s={1.3} r={-14} screen={LIME} />}
      {bags}
      {UGC_SALES.map((t, i) => <Pop key={i} f={f} t={t} x={XL} y={606} text="+100 SALES" />)}
      {INF_SALES.map((t, i) => <Pop key={i} f={f} t={t} x={XR} y={606} text="+1 SALE" color="#3A3A3E" ink="#DDD" />)}
      {f > SWAP + 10 && [0, 1, 2].map((i) => <Pop key={i} f={f} t={SWAP + 14 + i * 22} x={XL} y={606} text="+500 SALES" />)}
    </g>
  );
};
const ugc = (f: number) => UGC_SALES.filter((t) => f >= t).length * 100 + [0, 1, 2].filter((i) => f >= SWAP + 14 + i * 22).length * 500;
const inf = (f: number) => INF_SALES.filter((t) => f >= t).length;
export const O04: StoryDef = {
  id: 'the_switch', dur: DUR, title: 'Why brands are quietly switching to UGC.',
  L: (f) => ({x: XL, label: 'UGC CREATOR', icon: 'cart', value: fmt(ugc(f)), color: f > MOVE1 ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: 'INFLUENCER', label2: 'UNBOOKED', swapAt: SWAP, icon: 'cart', value: fmt(inf(f)), color: f > SWAP ? RED : '#F2F2F2'}),
  lamps: (f) => [1, 1 - 0.6 * kk(f, SWAP, SWAP + 30)],
  Scene,
  sfx: [[BIG - 16, 'bag'], [BIG, 'thud_soft'], [SMALL - 16, 'bag'], [SMALL, 'thud_soft'], ...UGC_SALES.map((t) => [t, 'sale'] as [number, string]), ...INF_SALES.map((t) => [t, 'sale_weak'] as [number, string]),
    [BIG + 10, 'shutter'], [BIG + 64, 'shutter'], [LOOK, 'double_take'], [MOVE1, 'bag'], [MOVE1 + 14, 'thud_soft'], [MOVE2, 'bag'], [MOVE2 + 12, 'thud_soft'], [SWAP, 'glitch'], [SWAP + 2, 'power_down'],
    ...[0, 1, 2].map((i) => [SWAP + 14 + i * 22, 'kaching'] as [number, string])],
};
