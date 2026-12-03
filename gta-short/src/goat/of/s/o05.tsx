/* 5 · MATE RATE — "do it for free?" His mate sells every free job to a client. Then he sends the invoice. */
import React from 'react';
import {Bag, Bubble, Chair, DESK, DeskBack, Doc, LIME, Laptop, Man, Pop, RED, StoryDef, XL, XM, XR, arc, fmt, kk, lerp, lp, typeHands, P} from '../Office';

const DUR = 400, PER = 78, N = 3, C0 = 16, INV = 262, LAND = 282, SWAP = 300, PAYBACK = 304;
const JOBS = ['LOGO', 'PROMO', 'WEBSITE'];
const cyc = (i: number) => { const t = C0 + i * PER; return {ask: t, type0: t + 12, give: t + 40, sell: t + 56, paid: t + 68}; };
const Scene: React.FC<{f: number}> = ({f}) => {
  const i = Math.min(N - 1, Math.max(0, Math.floor((f - C0) / PER))); const c = cyc(i);
  const typing = f < INV - 10 && f >= c.type0 && f < c.give - 4;
  const handing = f >= c.give - 6 && f < c.give + 8 && f < INV;
  const card: P = f < c.give ? [XL + 100, DESK - 40] : arc([XL + 120, DESK - 60], [XR - 100, DESK - 140], kk(f, c.give - 2, c.give + 8), 160);
  const sellP: P = f < c.sell ? [XR - 100, DESK - 140] : arc([XR - 100, DESK - 140], [XM + 70, DESK - 150], kk(f, c.sell, c.sell + 8), 40);
  const heroArms: [P, P] = f >= INV - 12 && f < LAND ? [[XL - 10, DESK - 30], lp([XL + 80, DESK - 90], [XL + 170, DESK - 30], kk(f, INV, INV + 8))] : typing ? typeHands(f, XL + 40) : handing ? [[XL - 10, DESK - 30], [card[0] - 10, card[1] + 10]] : [[XL - 20, DESK - 30], [XL + 80, DESK - 30]];
  const mateArms: [P, P] = f >= c.give && f < c.sell + 8 && f < INV ? [f < c.sell ? [XR - 100, DESK - 130] : [sellP[0] + 10, sellP[1] + 10], [XR + 60, DESK - 30]] : f >= LAND + 6 && f < PAYBACK + 30 ? [[XR - 90, DESK - 60], [XR + 50, DESK - 30]] : [[XR - 70, DESK - 30], [XR + 60, DESK - 30]];
  const bagP: P = f >= c.paid - 10 && f < c.paid + 4 && f < INV ? arc([XM + 60, DESK - 120], [XR - 80, DESK - 12], kk(f, c.paid - 10, c.paid), 60) : [0, 0];
  const invP: P = f < LAND ? arc([XL + 170, DESK - 30], [XR - 120, DESK - 22], kk(f, INV + 6, LAND), 120) : [XR - 120, DESK - 22];
  const bags = Math.min(N, Array.from({length: N}).filter((_, q) => f >= cyc(q).paid).length);
  return (
    <g>
      <Chair x={XL} /><Chair x={XR} />
      <DeskBack />
      <Laptop x={XL + 40} y={DESK - 12} s={0.9} screen={typing ? '#E9E9EE' : '#BFD7FF'} text={typing ? JOBS[i] : ''} open={1 - kk(f, INV - 14, INV - 4) * 0.98} />
      <Man id="client" x={XM + 20} y={DESK - 20} s={2.7} tone="boss" tie look={f > LAND ? [-1, 0] : [1, 0]} face={f > LAND ? {eyes: 'wide', brow: 0.5, mouth: 'o'} : {eyes: 'open', mouth: 'smile'}} armL={f >= c.sell - 2 && f < c.sell + 12 && f < INV ? [sellP[0] - 10, sellP[1] + 10] : 'hip'} armR={f >= c.paid - 12 && f < c.paid + 2 && f < INV ? [bagP[0] - 10, bagP[1] - 60] : 'hip'} />
      <Man id="mate" x={XR} y={DESK - 6} tone="grey" cap="#2A2A2E" look={[-0.8, 0]} face={f > LAND + 4 ? {eyes: 'wide', brow: 0.8, mouth: 'o'} : {eyes: 'happy', mouth: 'grin'}} armL={mateArms[0]} armR={mateArms[1]} />
      <Man id="hero" x={XL} y={DESK - 6} tone="hero" look={f > INV - 30 ? [1, 0] : typing ? [0.2, 0.6] : [1, 0]} face={f > INV - 30 ? {eyes: 'open', brow: -0.7, mouth: 'flat'} : f > cyc(1).ask ? {eyes: 'half', brow: -0.3, mouth: 'flat'} : {eyes: 'open', mouth: 'smile'}} armL={heroArms[0]} armR={heroArms[1]} glow={f > PAYBACK ? 'rgba(212,255,30,0.45)' : undefined} />
      {Array.from({length: N}).map((_, q) => { const cc = cyc(q); if (f < cc.ask || f > cc.ask + 26) return null; return <Bubble key={q} x={XR - 40} y={640} text={q === 2 ? 'ONE MORE FAVOUR?' : 'MATE RATE? (FREE)'} o={Math.min(1, (f - cc.ask) / 5)} side={1} />; })}
      {f >= c.give - 8 && f < c.sell + 10 && f < INV && <Doc x={f < c.sell ? card[0] : sellP[0]} y={f < c.sell ? card[1] : sellP[1]} s={0.9} title={JOBS[i]} />}
      {f >= c.paid - 10 && f < c.paid + 2 && f < INV && <Bag x={bagP[0]} y={bagP[1]} s={0.8} text="£500" />}
      {Array.from({length: f < PAYBACK ? bags : 0}).map((_, q) => <Bag key={q} x={XR - 60 + q * 50} y={DESK - 12} s={0.75} text="£500" />)}
      {f >= PAYBACK && Array.from({length: N}).map((_, q) => { const p = arc([XR - 60 + q * 50, DESK - 12], [XL + 100 + q * 46, DESK - 12], kk(f, PAYBACK + q * 6, PAYBACK + q * 6 + 14), 130); return <Bag key={q} x={p[0]} y={p[1]} s={0.75} text="£500" lime={f > PAYBACK + q * 6 + 14} />; })}
      {f >= INV - 12 && <Doc x={invP[0]} y={invP[1] - 44} s={1.05} title="INVOICE" stamp="£1,500" stampK={kk(f, INV - 8, INV)} />}
      {Array.from({length: N}).map((_, q) => <Pop key={q} f={f} t={cyc(q).paid} x={XR} y={606} text="+£500" color="#F2F2F2" />)}
      {f > c.give && f < c.give + 30 && f < INV && <Pop f={f} t={c.give} x={XL} y={606} text="+£0" color="#3A3A3E" ink="#DDD" />}
    </g>
  );
};
const mateGot = (f: number) => (f < PAYBACK ? Array.from({length: N}).filter((_, q) => f >= cyc(q).paid).length * 500 : lerp(1500, 0, kk(f, PAYBACK, PAYBACK + 26)));
const heroGot = (f: number) => lerp(0, 1500, kk(f, PAYBACK + 6, PAYBACK + 30));
export const O05: StoryDef = {
  id: 'mate_rate', dur: DUR, title: "Exposure doesn't pay rent.",
  L: (f) => ({x: XL, label: 'YOU', icon: 'none', value: fmt(heroGot(f), true), color: f > PAYBACK ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: 'YOUR MATE', label2: 'EX-MATE', swapAt: SWAP, icon: 'none', value: fmt(mateGot(f), true), color: f > PAYBACK ? RED : '#F2F2F2'}),
  lamps: (f) => [1, 1 - 0.5 * kk(f, SWAP + 10, SWAP + 40)],
  Scene,
  sfx: [...Array.from({length: N}).flatMap((_, q) => { const c = cyc(q); return [[c.ask, 'bubble'], [c.type0, 'typing'], [c.give, 'paper'], [c.sell, 'paper'], [c.paid, 'kaching']] as [number, string][]; }),
    [INV - 12, 'laptop_close'], [INV - 2, 'stamp'], [INV + 6, 'slide'], [LAND, 'slap'], [SWAP, 'glitch'], [PAYBACK, 'bag'], [PAYBACK + 14, 'kaching'], [PAYBACK + 28, 'kaching']],
};
