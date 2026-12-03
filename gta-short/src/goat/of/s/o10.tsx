/* 10 · CHARGE MORE — thirty £50 jobs or one £1,500 job: same money. Then the £50 one changes his price too. */
import React from 'react';
import {Chair, DESK, DeskBack, Doc, LIME, Laptop, Man, Pop, RED, StoryDef, Sweat, XL, XM, XR, arc, fmt, kk, lerp, lp, typeHands, P} from '../Office';

const DUR = 400, J0 = 14, JPER = 8, NJ = 30, ONE_IN = 30, ONE_OUT = 126, LOOK = 270, SWAP = 288, RELAX = 300, CONF = 320;
const jobT = (i: number) => J0 + i * JPER;
const Scene: React.FC<{f: number}> = ({f}) => {
  const i = Math.min(NJ - 1, Math.max(0, Math.floor((f - J0) / JPER))); const t = jobT(i);
  const flying = f < jobT(NJ - 1) + 6 && f >= J0;
  const cardP: P = arc([XM + 60, DESK - 140], [XR - 100, DESK - 30], kk(f, t, t + 6), 40);
  const bossR: P | 'hip' = flying ? [cardP[0] - 10, cardP[1] - 20] : f > CONF ? [XM + 80, DESK - 150] : 'hip';
  const oneP: P = f < ONE_IN ? arc([XM - 60, DESK - 140], [XL + 110, DESK - 30], kk(f, ONE_IN - 12, ONE_IN), 50) : f < ONE_OUT ? [XL + 110, DESK - 30] : arc([XL + 110, DESK - 30], [XM - 60, DESK - 150], kk(f, ONE_OUT, ONE_OUT + 10), 50);
  const bossL: P | 'hip' = (f >= ONE_IN - 12 && f < ONE_IN + 2) || (f >= ONE_OUT && f < ONE_OUT + 12) ? [oneP[0] + 10, oneP[1] - 20] : 'hip';
  const relaxedHero = f > ONE_OUT + 20;
  const heroArms: [P, P] | ['relax', 'relax'] = relaxedHero ? ['relax', 'relax'] : f > ONE_IN + 4 && f < ONE_OUT - 4 ? typeHands(f, XL + 30) : [[XL - 10, DESK - 30], [XL + 90, DESK - 30]];
  const relaxedR = f > RELAX; const tired = f > 120 && !relaxedR;
  const stack = Math.min(NJ, Array.from({length: NJ}).filter((_, k) => f >= jobT(k) + 6).length);
  return (
    <g>
      <Chair x={XL} tilt={relaxedHero ? -3 : 0} /><Chair x={XR} tilt={relaxedR ? 3 : 0} />
      <DeskBack />
      <Laptop x={XL + 30} y={DESK - 12} s={0.9} open={relaxedHero ? 1 - kk(f, ONE_OUT + 14, ONE_OUT + 24) * 0.98 : 1} />
      <Laptop x={XR - 10} y={DESK - 12} s={0.9} open={relaxedR ? 1 - kk(f, RELAX, RELAX + 10) * 0.98 : 1} />
      <Man id="client" x={XM + 20} y={DESK - 20} s={2.7} tone="boss" tie look={f > SWAP ? [lerp(-1, 1, (Math.floor(f / 10) % 2)), 0] : flying ? [1, 0.3] : [-1, 0.3]} face={f > SWAP ? {eyes: 'wide', brow: 0.8, mouth: 'o'} : {eyes: 'open', mouth: 'smile'}} armL={bossL} armR={bossR} />
      <Man id="cheap" x={XR} y={DESK - 6} tone="grey" tilt={relaxedR ? 3 : 0} look={f > LOOK && f < RELAX ? [-1, -0.3] : [-0.2, 0.7]} face={relaxedR ? {eyes: 'closed', mouth: 'smile'} : tired ? {eyes: 'half', brow: 0.7, mouth: 'frown'} : {eyes: 'open', brow: 0.2, mouth: 'flat'}}
        armL={relaxedR ? 'relax' : f < jobT(NJ - 1) + 8 ? typeHands(f * 1.6, XR - 10)[0] : [XR - 70, DESK - 30]} armR={relaxedR ? 'relax' : f < jobT(NJ - 1) + 8 ? typeHands(f * 1.6, XR - 10)[1] : [XR + 60, DESK - 30]} />
      {tired && <Sweat x={XR + 50} y={760} f={f} />}
      <Man id="hero" x={XL} y={DESK - 6} tone="hero" tilt={relaxedHero ? -3 : 0} look={relaxedHero ? [0, 0] : [0.3, 0.6]} face={relaxedHero ? {eyes: 'closed', mouth: 'smile'} : {eyes: 'open', brow: -0.2}} armL={heroArms[0]} armR={heroArms[1]} glow={f > ONE_OUT ? 'rgba(212,255,30,0.4)' : undefined} />
      {/* job cards */}
      {flying && <Doc x={cardP[0]} y={cardP[1] - 30} s={0.6} title="£50" />}
      {Array.from({length: Math.min(stack, 14)}).map((_, k) => <Doc key={k} x={XR - 100 + (k % 2) * 8} y={DESK - 40 - k * 7} s={0.6} r={90} title="£50" />)}
      {f >= ONE_IN - 12 && f < ONE_OUT + 10 && <Doc x={oneP[0]} y={oneP[1] - 30} s={0.75} title="£1,500" />}
      {f > CONF && <Doc x={XM + 80} y={DESK - 190} s={0.6} title="£50?" />}
      {Array.from({length: NJ}).map((_, k) => k % 3 === 0 ? <Pop key={k} f={f} t={jobT(k) + 6} x={XR} y={606} text="+£50" color="#3A3A3E" ink="#DDD" dur={18} /> : null)}
      <Pop f={f} t={ONE_OUT + 4} x={XL} y={606} text="+£1,500" />
    </g>
  );
};
const cheap = (f: number) => Array.from({length: NJ}).filter((_, k) => f >= jobT(k) + 6).length * 50;
export const O10: StoryDef = {
  id: 'charge_more', dur: DUR, title: 'Charge more. Work less.',
  L: (f) => ({x: XL, label: '£1,500 / JOB', icon: 'none', value: fmt(f >= ONE_OUT + 4 ? 1500 : 0, true), color: f > ONE_OUT ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: '£50 / JOB', label2: '£1,500 / JOB', swapAt: SWAP, icon: 'none', value: fmt(cheap(f), true), color: f > SWAP ? LIME : '#F2F2F2'}),
  lamps: () => [1, 1],
  Scene,
  sfx: [...Array.from({length: NJ}).map((_, k) => [jobT(k) + 6, 'card'] as [number, string]), [J0, 'typing_fast'], [ONE_IN, 'paper'], [ONE_IN + 6, 'typing'], [ONE_OUT, 'paper'], [ONE_OUT + 4, 'kaching'], [ONE_OUT + 18, 'laptop_close'], [ONE_OUT + 22, 'sigh'],
    [LOOK, 'pause'], [SWAP, 'glitch'], [RELAX, 'laptop_close'], [RELAX + 4, 'sigh'], [CONF, 'shock']],
};
