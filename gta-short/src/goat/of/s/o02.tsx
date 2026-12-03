/* 2 · THE RAISE — the new hire gets £6,000 rises; six years of loyalty gets £300 and a pat. He hands in his notice and walks into £52,000. */
import React from 'react';
import {Bubble, Chair, DESK, DeskBack, Envelope, LIME, Laptop, Man, Pop, RED, StoryDef, XL, XM, XR, arc, fmt, kk, lerp, lp, typeHands, P} from '../Office';

const DUR = 400, G1 = 44, T1 = 96, G2 = 150, PAT = 200, NOTICE = 236, READ = 256, OFFER = 270, NO = 286, SWAP = 300, UP = 304, GONE = 380;
const BOSS: P = [XM + 20, DESK - 20];
const Scene: React.FC<{f: number}> = ({f}) => {
  // boss hand path (screen-left arm reaches the hero, screen-right arm reaches the new hire)
  let bR: P | 'hip' = 'hip', bL: P | 'hip' = 'hip'; const env: React.ReactNode[] = [];
  const give = (t: number, to: P, text: string, lime: boolean, key: string, side: 'L' | 'R') => {
    if (f < t - 18 || f > t + 8) return; const from: P = [BOSS[0] + (side === 'R' ? 40 : -40), DESK - 30];
    const k = kk(f, t - 18, t - 2); const p = f < t ? arc(from, to, k, 60) : to;
    if (side === 'R') bR = [p[0] - 10, p[1] + 10]; else bL = [p[0] + 10, p[1] + 10];
    env.push(<Envelope key={key} x={p[0]} y={p[1]} s={0.8} text={text} lime={lime} />);
  };
  give(G1, [XR - 120, DESK - 120], '£6,000', true, 'g1', 'R');
  give(T1, [XL + 120, DESK - 120], '£300', false, 't1', 'L');
  give(G2, [XR - 120, DESK - 120], '£6,000', true, 'g2', 'R');
  if (f > PAT - 16 && f < PAT + 14) bL = lp([BOSS[0] - 60, DESK - 140], [XL + 30, 700], kk(f, PAT - 16, PAT - 4)) as P;
  // hero
  const sliding = f >= NOTICE - 14 && f < NOTICE + 6; const notice: P = sliding ? lp([XL + 80, DESK - 20], [XM - 70, DESK - 20], kk(f, NOTICE - 8, NOTICE + 4)) : f >= NOTICE + 6 && f < READ ? [XM - 70, DESK - 20] : [XM - 30, DESK - 190];
  if (f >= READ - 4 && f < OFFER) bL = lp([BOSS[0] - 60, DESK - 40], [XM - 30, DESK - 160], kk(f, READ - 4, READ + 4)) as P;
  const offerP: P = f >= OFFER ? arc([XM - 20, DESK - 160], [XL + 140, DESK - 30], kk(f, OFFER, OFFER + 12), 50) : [0, 0];
  if (f >= OFFER && f < OFFER + 16) bL = [offerP[0] + 10, offerP[1] + 10];
  const shake = f > NO && f < NO + 16 ? Math.sin((f - NO) * 0.9) * 14 : 0;
  const standK = kk(f, UP, UP + 12); const walkK = kk(f, UP + 10, GONE, (x) => Math.max(0, Math.min(1, x)));
  const hx = lerp(XL, -220, walkK); const hy = lerp(DESK - 6, DESK - 70, standK);
  const heroArms: [P, P] = f < NOTICE - 14 ? typeHands(f, XL + 30) : sliding ? [[XL - 10, DESK - 30], notice] : f > UP ? [[hx - 70, hy + 10], [hx + 60, hy + 20]] : [[XL - 30, DESK - 28], [XL + 70, DESK - 28]];
  const heroFace = f > SWAP ? {eyes: 'open' as const, brow: 0.1, mouth: 'smile' as const} : f > T1 ? {eyes: 'half' as const, brow: -0.5, mouth: 'flat' as const} : {eyes: 'open' as const, brow: -0.2};
  const hireFace = {eyes: 'happy' as const, mouth: 'grin' as const};
  const bossFace = f > READ ? {eyes: 'wide' as const, brow: 0.7, mouth: 'o' as const} : {eyes: 'open' as const, brow: 0.2, mouth: 'smile' as const};
  const bossLook: P = f > UP + 10 ? [-1, 0] : f > NOTICE ? [-0.7, 0.3] : f > 120 && f < 210 ? [-0.6, 0] : [0.4, 0];
  return (
    <g>
      <Chair x={XL} /><Chair x={XR} />
      <DeskBack />
      {f < UP + 6 && <Laptop x={XL + 30} y={DESK - 12} s={0.9} open={1 - kk(f, UP - 4, UP + 6)} />}
      <Man id="boss" x={BOSS[0]} y={BOSS[1]} s={2.7} tone="boss" tie look={bossLook} face={bossFace} armL={bL} armR={bR} />
      <Man id="hire" x={XR} y={DESK - 6} tone="grey" lanyard="NEW" look={f > UP + 10 ? [-1, 0] : [0, 0]} face={f > UP + 10 ? {eyes: 'wide', mouth: 'o'} : hireFace} armL={[XR - 90, DESK - 40]} armR="desk" />
      <Man id="hero" x={hx} y={hy} tone="hero" head={shake} look={f > SWAP ? [-1, 0] : [0.5, 0.3]} face={heroFace} armL={heroArms[0]} armR={heroArms[1]} legs={f > UP + 8} walk={f > UP + 10 ? (f - UP) * 0.5 : undefined} glow={f > SWAP ? 'rgba(212,255,30,0.4)' : undefined} />
      {env}
      {(f >= NOTICE - 14 && f < READ + 14) && <Envelope x={notice[0]} y={notice[1]} s={0.8} text="NOTICE" />}
      {f >= OFFER && f < UP + 8 && <Envelope x={offerP[0]} y={offerP[1]} s={0.95} text="£38,000?" />}
      {f > NO && f < NO + 26 && <Bubble x={XL + 10} y={660} text="NO THANKS." o={Math.min(1, (f - NO) / 5)} />}
      {f > PAT - 4 && f < PAT + 30 && <Bubble x={XM - 40} y={590} text="GREAT WORK!" o={Math.min(1, (f - PAT + 4) / 5)} side={-1} />}
      <Pop f={f} t={G1} x={XR} y={606} text="+£6,000" /><Pop f={f} t={T1} x={XL} y={606} text="+£300" color="#3A3A3E" ink="#DDD" /><Pop f={f} t={G2} x={XR} y={606} text="+£6,000" />
    </g>
  );
};
const heroPay = (f: number) => (f >= SWAP + 4 ? lerp(29300, 52000, kk(f, SWAP + 4, SWAP + 20)) : f >= T1 ? 29300 : 29000);
const hirePay = (f: number) => 28000 + (f >= G1 ? 6000 : 0) + (f >= G2 ? 6000 : 0);
export const O02: StoryDef = {
  id: 'the_raise', dur: DUR, title: 'The fastest way to get a raise is to quit.',
  L: (f) => ({x: XL, label: 'LOYAL · 6 YRS', label2: 'NEW JOB', swapAt: SWAP, icon: 'none', value: fmt(heroPay(f), true), color: f > SWAP ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: 'NEW HIRE', icon: 'none', value: fmt(hirePay(f), true), color: '#F2F2F2'}),
  lamps: (f) => [1 - 0.75 * kk(f, GONE - 20, GONE), 1],
  Scene,
  sfx: [[6, 'typing'], [G1 - 16, 'paper'], [G1, 'kaching'], [T1 - 16, 'paper'], [T1, 'sad'], [G2 - 16, 'paper'], [G2, 'kaching'], [PAT, 'pat'], [NOTICE, 'paper'], [READ, 'shock'], [OFFER, 'paper'], [NO, 'no'], [SWAP, 'glitch'], [SWAP + 6, 'kaching'], [UP, 'chair'], [UP + 14, 'steps'], [GONE - 10, 'door'], [GONE - 20, 'lamp_dim']],
};
