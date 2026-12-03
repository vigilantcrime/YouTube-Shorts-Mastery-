/* 9 · ENTRY LEVEL — "entry level, 5 years' experience required". Rejection after rejection, so he starts freelancing. HR ends up applying to him. */
import React from 'react';
import {Chair, DESK, DeskBack, Doc, LIME, Laptop, Man, Pop, RED, StoryDef, XL, XM, XR, arc, fmt, kk, lerp, lp, typeHands, MONO, P} from '../Office';

const DUR = 400, PER = 20, N = 10, A0 = 16, STOP = 222, OPEN = 236, SWAP = 252, PAYS = [270, 292, 314], HR_UP = 326, HAND = 366, SWAP2 = 352;
const appT = (i: number) => A0 + i * PER;
const Scene: React.FC<{f: number}> = ({f}) => {
  const i = Math.min(N - 1, Math.max(0, Math.floor((f - A0) / PER))); const t = appT(i);
  const docP: P = f < STOP ? (f < t + 8 ? arc([XL + 90, DESK - 30], [XM - 40, DESK - 20], kk(f, t, t + 8), 30) : f < t + 16 ? [XM - 40, DESK - 20] : arc([XM - 40, DESK - 20], [XM + 120, 1480], kk(f, t + 16, t + 20), 0)) : [0, 0];
  const stampK = kk(f, t + 10, t + 13);
  const bossL: P | 'hip' = f < STOP && f >= t + 6 && f < t + 16 ? (f < t + 10 ? lp([XM - 30, DESK - 160], [XM - 40, DESK - 60], kk(f, t + 6, t + 10)) as P : [XM - 40, DESK - 60]) : f < STOP ? [XM - 30, DESK - 160] : 'hip';
  const heroArms: [P, P] = f >= OPEN + 8 && f < HR_UP + 50 ? typeHands(f, XL + 30) : f < STOP ? (f < t + 8 ? [[XL - 10, DESK - 30], [docP[0] - 20, docP[1] - 20]] : [[XL - 10, DESK - 30], [XL + 80, DESK - 30]]) : [[XL - 10, DESK - 30], [XL + 80, DESK - 30]];
  // HR stands, walks to the hero, hands over a CV
  const hrUp = kk(f, HR_UP, HR_UP + 10); const hrWalk = kk(f, HR_UP + 8, HAND - 6, (x) => Math.max(0, Math.min(1, x)));
  const hrx = lerp(XR, XL + 230, hrWalk), hry = lerp(DESK - 6, DESK - 60, hrUp);
  const cvP: P = f >= HAND - 10 ? lp([hrx - 70, hry - 60], [XL + 120, DESK - 20], kk(f, HAND - 6, HAND + 4)) : [hrx - 70, hry - 60];
  return (
    <g>
      <Chair x={XL} /><Chair x={XR} />
      {/* the sign */}
      <g transform={`translate(${XM} 600)`}><line x1={-150} y1={-60} x2={-150} y2={-200} stroke="#3A3A3E" strokeWidth={2} /><line x1={150} y1={-60} x2={150} y2={-200} stroke="#3A3A3E" strokeWidth={2} />
        <rect x={-180} y={-62} width={360} height={104} rx={6} fill="#F2EFE6" stroke="#333" strokeWidth={2} />
        <text x={0} y={-24} textAnchor="middle" fontFamily={MONO} fontSize={26} fill="#1B1B1D" letterSpacing="0.1em">ENTRY LEVEL</text>
        <text x={0} y={16} textAnchor="middle" fontFamily={MONO} fontSize={21} fill={RED}>5 YRS EXP REQUIRED</text></g>
      <DeskBack />
      {f >= OPEN - 6 && <Laptop x={XL + 30} y={DESK - 12} s={0.9} open={kk(f, OPEN - 6, OPEN + 6)} screen={LIME} text={f > SWAP ? 'CLIENTS' : ''} />}
      <Man id="boss" x={XM + 20} y={DESK - 20} s={2.7} tone="boss" tie look={f > HR_UP ? [-0.8, 0] : [-0.6, 0.6]} face={f > HAND ? {eyes: 'wide', brow: 0.6, mouth: 'o'} : {eyes: 'half', brow: -0.4, mouth: 'flat'}} armL={bossL} armR="hip" />
      <Man id="hr" x={hrx} y={hry} tone="grey" hair lanyard="HR" look={f > HR_UP ? [-1, 0] : [-0.4, 0.2]} face={f > HR_UP ? {eyes: 'open', brow: 0.6, mouth: 'smile'} : {eyes: 'half', mouth: 'flat'}}
        armL={f > HR_UP + 4 ? [cvP[0] + 10, cvP[1] + 10] : [XR - 70, DESK - 30]} armR={f > HR_UP ? [hrx + 60, hry + 20] : [XR + 60, DESK - 30]} legs={f > HR_UP + 6} walk={f > HR_UP + 8 && f < HAND - 6 ? (f - HR_UP) * 0.5 : undefined} />
      <Man id="hero" x={XL} y={DESK - 6} tone="hero" look={f > HAND - 20 ? [1, 0] : f < STOP ? [0.6, 0.2] : [0.3, 0.6]} face={f > SWAP ? {eyes: 'open', mouth: 'smile'} : f > 120 ? {eyes: 'half', brow: -0.6, mouth: 'frown'} : {eyes: 'open', brow: 0.2, mouth: 'smile'}} armL={heroArms[0]} armR={heroArms[1]} glow={f > SWAP ? 'rgba(212,255,30,0.45)' : undefined} />
      {f < STOP && f >= t && <Doc x={docP[0]} y={docP[1] - 44} s={0.9} title="MY CV" stamp="REJECTED" stampK={stampK} />}
      {f > HR_UP + 4 && f < HAND + 30 && <Doc x={cvP[0]} y={cvP[1] - 44} s={0.9} title="CV" />}
      {Array.from({length: N}).map((_, k) => <Pop key={k} f={f} t={appT(k) + 12} x={XL} y={606} text="NO EXPERIENCE" color="#3A1014" ink="#FF6A74" />)}
      {PAYS.map((t, k) => <Pop key={k} f={f} t={t} x={XL} y={606} text={['+£400 CLIENT', '+£900 CLIENT', '+£1,500 RETAINER'][k]} />)}
    </g>
  );
};
const rej = (f: number) => Array.from({length: N}).filter((_, k) => f >= appT(k) + 12).length;
const earned = (f: number) => [400, 900, 1500].reduce((a, v, k) => a + (f >= PAYS[k] ? v : 0), 0);
export const O09: StoryDef = {
  id: 'entry_level', dur: DUR, title: "Entry level. 5 years' experience required.",
  L: (f) => (f < SWAP ? {x: XL, label: 'APPLICANT', label2: 'FREELANCER', swapAt: SWAP, icon: 'x', value: `${rej(f)}`, color: f > 60 ? RED : '#F2F2F2'} : {x: XL, label: 'APPLICANT', label2: 'FREELANCER', swapAt: SWAP, icon: 'none', value: fmt(earned(f), true), color: LIME}),
  R: (f) => ({x: XR, label: 'HR', label2: 'APPLICANT', swapAt: SWAP2, icon: 'doc', value: f > HAND ? 'SENT' : '1 ROLE', color: f > SWAP2 ? LIME : '#F2F2F2'}),
  lamps: () => [1, 1],
  Scene,
  sfx: [...Array.from({length: N}).flatMap((_, k) => [[appT(k), 'paper'], [appT(k) + 11, 'stamp'], [appT(k) + 16, 'drop']] as [number, string][]),
    [STOP, 'pause'], [OPEN - 6, 'laptop'], [OPEN + 8, 'typing'], [SWAP, 'glitch'], ...PAYS.map((t) => [t, 'kaching'] as [number, string]), [HR_UP, 'chair'], [HR_UP + 10, 'steps'], [SWAP2, 'glitch'], [HAND, 'paper'], [HAND + 4, 'shock']],
};
