/* 6 · 5 PM — he leaves at five; his side business pays on the empty desk while the other one stays till eleven for a mug. */
import React from 'react';
import {Chair, Clock, DESK, DeskBack, Doc, LIME, Laptop, Man, Mug, Phone, Pop, RED, StoryDef, XL, XM, XR, arc, fmt, kk, lerp, lp, typeHands, P} from '../Office';

const DUR = 400, FIVE = 40, CLOSE = 46, UP = 56, GONE = 130, MUG = 300, SWAP = 320, SLUMP = 332;
const PINGS = Array.from({length: 9}).map((_, i) => 140 + i * 24);
const FOLDERS = Array.from({length: 8}).map((_, i) => 74 + i * 26);
const mins = (f: number) => (f < FIVE ? lerp(16 * 60 + 58, 17 * 60, f / FIVE) : lerp(17 * 60, 23 * 60, kk(f, FIVE, 330, (x) => Math.max(0, Math.min(1, x)))));
const Scene: React.FC<{f: number}> = ({f}) => {
  const standK = kk(f, UP, UP + 10); const walkK = kk(f, UP + 8, GONE, (x) => Math.max(0, Math.min(1, x)));
  const hx = lerp(XL, -220, walkK), hy = lerp(DESK - 6, DESK - 70, standK);
  const heroArms: [P, P] = f < FIVE ? typeHands(f, XL + 30) : f < UP ? [[XL - 20, DESK - 30], [XL + 60, DESK - 40]] : f < UP + 14 ? [[hx - 60, hy + 10], [hx + 40, 640]] : [[hx - 70, hy + 10], [hx + 60, hy + 20]];
  // boss drops folders on the right desk
  const fi = FOLDERS.findIndex((t) => f >= t - 14 && f < t + 4);
  const fP: P = fi >= 0 ? arc([XM + 40, DESK - 160], [XR - 100, DESK - 12 - fi * 10], kk(f, FOLDERS[fi] - 12, FOLDERS[fi]), 50) : [0, 0];
  const mugP: P = f >= MUG - 14 ? arc([XM + 50, DESK - 150], [XR - 110, DESK - 12 - FOLDERS.length * 10], kk(f, MUG - 14, MUG), 40) : [0, 0];
  const bossR: P | 'hip' = fi >= 0 ? [fP[0] - 10, fP[1] - 30] : f >= MUG - 16 && f < MUG + 4 ? [mugP[0] - 20, mugP[1] - 30] : 'hip';
  const stacked = FOLDERS.filter((t) => f >= t).length;
  const slump = kk(f, SLUMP, SLUMP + 14);
  const lateArms: [P, P] = slump > 0 ? [[XR - 90, DESK - 30], [XR + 70, DESK - 30]] : typeHands(f + 7, XR - 10);
  return (
    <g>
      <Clock x={XM} y={420} mins={mins(f)} />
      <Chair x={XL} /><Chair x={XR} />
      <DeskBack />
      <Laptop x={XL + 30} y={DESK - 12} s={0.9} open={1 - kk(f, CLOSE, CLOSE + 8) * 0.98} />
      <Laptop x={XR - 10} y={DESK - 12} s={0.9} screen={f > 200 ? '#8FA9D6' : '#BFD7FF'} />
      {/* his phone, left on the desk, keeps paying */}
      <Phone x={XL + 130} y={DESK - 40} s={1.1} r={80} screen={PINGS.some((t) => f >= t && f < t + 10) ? LIME : '#2A2B30'} />
      <Man id="boss" x={XM + 20} y={DESK - 20} s={2.7} tone="boss" tie look={f > FIVE && f < GONE ? [-1, 0] : [1, 0.2]} face={f > FIVE && f < GONE ? {eyes: 'half', brow: -0.7, mouth: 'frown'} : {eyes: 'open', mouth: 'smile'}} armL="hip" armR={bossR} />
      <Man id="late" x={XR} y={DESK - 6} tone="grey" tilt={-slump * 8} head={slump * 30} look={slump > 0 ? [0, 1] : [-0.2, 0.6]} face={slump > 0 ? {eyes: 'closed', brow: 0.8, mouth: 'frown'} : f > 200 ? {eyes: 'half', brow: 0.6, mouth: 'flat'} : {eyes: 'open', brow: 0.2}} armL={lateArms[0]} armR={lateArms[1]} />
      {f > 220 && <g opacity={kk(f, 220, 240)}><circle cx={XR + 40} cy={760} r={5} fill="#9ED0FF" /></g>}
      <Man id="hero" x={hx} y={hy} tone="hero" look={f > CLOSE && f < UP + 10 ? [1, -0.3] : [0.4, 0.4]} face={{eyes: 'open', brow: 0.1, mouth: f > CLOSE ? 'smile' : 'flat'}} armL={heroArms[0]} armR={heroArms[1]} legs={f > UP + 6} walk={f > UP + 8 ? (f - UP) * 0.5 : undefined} />
      {Array.from({length: stacked}).map((_, q) => <Doc key={q} x={XR - 100} y={DESK - 56 - q * 10} s={0.95} r={90} title="URGENT" />)}
      {fi >= 0 && <Doc x={fP[0]} y={fP[1] - 44} s={0.95} r={90} title="URGENT" />}
      {f >= MUG - 14 && <Mug x={mugP[0]} y={mugP[1]} s={1.1} text="THANKS!" />}
      {PINGS.map((t, i) => <Pop key={i} f={f} t={t} x={XL} y={606} text={`+£${[180, 240, 310, 290, 420, 260, 350, 500, 450][i]}`} />)}
      {FOLDERS.map((t, i) => <Pop key={i} f={f} t={t} x={XR} y={606} text="+3H" color="#3A3A3E" ink="#DDD" />)}
    </g>
  );
};
const PAY = [180, 240, 310, 290, 420, 260, 350, 500, 450];
const heroGot = (f: number) => PINGS.reduce((a, t, i) => a + (f >= t ? PAY[i] : 0), 0);
const hours = (f: number) => 40 + FOLDERS.filter((t) => f >= t).length * 3;
export const O06: StoryDef = {
  id: 'five_pm', dur: DUR, title: 'Overtime builds his dream. 5 PM builds yours.',
  L: (f) => ({x: XL, label: 'LEAVES AT 5', icon: 'none', value: fmt(heroGot(f), true), color: f > PINGS[0] ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: 'STAYS LATE', label2: 'BURNT OUT', swapAt: SWAP, icon: 'clock', value: `${hours(f)}H`, color: f > SWAP ? RED : '#F2F2F2'}),
  lamps: (f) => [1, 1 - 0.55 * kk(f, SWAP, SWAP + 40)],
  Scene,
  sfx: [[4, 'typing'], [FIVE, 'clock_chime'], [CLOSE, 'laptop_close'], [UP, 'chair'], [UP + 12, 'steps'], [GONE - 16, 'door'], ...FOLDERS.map((t) => [t, 'folder'] as [number, string]),
    ...PINGS.map((t) => [t, 'ping'] as [number, string]), [90, 'typing_late'], [MUG, 'mug'], [SWAP, 'glitch'], [SLUMP + 8, 'thud_soft'], [SWAP + 10, 'lamp_dim']],
};
