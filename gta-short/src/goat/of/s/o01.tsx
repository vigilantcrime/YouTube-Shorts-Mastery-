/* 1 · THE CUT — every box he packs pays him £1 and the owner £20. Then he opens his own laptop. */
import React from 'react';
import {Box, Chair, DESK, DeskBack, Laptop, LIME, Man, Pop, RED, StoryDef, XL, XM, XR, arc, clamp01, fmt, kk, lerp, lp, Bin, Coin, P} from '../Office';

const DUR = 400, PER = 26, N = 9, S0 = 30, TW = 250, SWAP = 272, SHOCK = 300;
const stampT = (i: number) => S0 + i * PER;
const PAYS = [292, 312, 332, 352, 372];
const done = (f: number) => Array.from({length: N}).filter((_, i) => f >= stampT(i) + 2).length;
const BX = 380, BY = DESK - 12, STX = 452;
const heroGot = (f: number) => done(f) + PAYS.filter((t) => f >= t).length * 40;
const ownerGot = (f: number) => done(f) * 20;

const Scene: React.FC<{f: number}> = ({f}) => {
  const n = done(f);
  // stamp arm
  let stampH: P = [BX + 6, DESK - 150];
  const cyc = Array.from({length: N}).map((_, i) => i).find((i) => f >= stampT(i) - 8 && f < stampT(i) + 8);
  if (cyc !== undefined && f < TW) { const t = stampT(cyc); stampH = f < t ? lp([BX + 6, DESK - 170], [BX + 6, DESK - 88], kk(f, t - 6, t, (x) => clamp01(x) ** 2)) : lp([BX + 6, DESK - 88], [BX + 6, DESK - 170], kk(f, t + 1, t + 8)); }
  const typing = f > 280; const quit = kk(f, 256, 270);
  const heroR: P = typing ? [lerp(300, 330, 0.5 + 0.5 * Math.sin(f * 1.3)), DESK - 40 - Math.abs(Math.sin(f * 1.7)) * 10] : lp(stampH, [300, DESK - 30], quit);
  const heroL: P = typing ? [lerp(230, 262, 0.5 + 0.5 * Math.sin(f * 1.1 + 1)), DESK - 40 - Math.abs(Math.sin(f * 1.5 + 2)) * 10] : [300, DESK - 26];
  const look: P = f > TW && f < 268 ? [0.6, -1] : typing ? [0.3, 0.6] : [0.5, 0.7];
  const heroFace = f > TW && f < 268 ? {eyes: 'open' as const, brow: -0.6, mouth: 'flat' as const} : typing ? {eyes: 'open' as const, brow: -0.2, mouth: 'smile' as const} : {eyes: 'open' as const, brow: -0.3};
  // manager feeding boxes
  let mgrL: P = [STX + 10, DESK - 120]; let carry: {i: number; p: P} | null = null;
  for (let i = 0; i < N + 1; i++) {
    const t = stampT(i) - 12; if (f < t - 10 || f >= t + 6) continue; if (i >= N && f >= TW) continue;
    const top: P = [STX, DESK - 12 - (N - i) * 50];
    if (f < t - 4) mgrL = lp([STX + 10, DESK - 120], [STX + 4, top[1] - 40], kk(f, t - 10, t - 4));
    else { const k = kk(f, t - 4, t + 2); const p = arc(top, [BX, BY], k, 70); carry = {i, p}; mgrL = [p[0] + 4, p[1] - 44]; }
  }
  const mgrLook: P = f > SHOCK - 10 ? [-1, 0] : [-0.6, 0.4];
  const mgrFace = f > SHOCK - 10 ? {eyes: 'wide' as const, brow: 0.6, mouth: 'o' as const} : {eyes: 'half' as const, brow: -0.4, mouth: 'flat' as const};
  // owner
  const up = kk(f, SHOCK, SHOCK + 10);
  return (
    <g>
      <Chair x={XL} /><Chair x={XR} tilt={3} />
      <DeskBack />
      {/* stack beside the manager */}
      {Array.from({length: N + 1}).map((_, i) => { const fed = Array.from({length: N + 1}).filter((__, q) => f >= stampT(q) - 16).length; if (i < fed) return null; return <Box key={i} x={STX} y={DESK - 12 - (N - i) * 50} s={0.9} />; })}
      <Man id="mgr" x={XM + 20} y={DESK - 20} s={2.7} tone="boss" tie look={mgrLook} face={mgrFace} armL={mgrL} armR="hip" />
      <Man id="hero" x={XL} y={DESK - 6} tone="hero" look={look} face={heroFace} armL={heroL} armR={heroR} glow={f > SWAP ? 'rgba(212,255,30,0.35)' : undefined} />
      <Man id="own" x={XR} y={DESK - 6} tone="grey" shades tilt={lerp(4, 0, up)} look={[0, 0]} face={up > 0.5 ? {eyes: 'wide', brow: 0.7, mouth: 'o'} : {eyes: 'smug', brow: 0.1, mouth: 'smile'}} armL={up > 0.5 ? [XR - 70, DESK - 30] : 'relax'} armR={up > 0.5 ? [XR + 70, DESK - 30] : 'relax'} />
      {/* current box on the hero's desk */}
      {Array.from({length: N}).map((_, i) => { const t = stampT(i); if (f < t - 6 || f >= t + 6) return null; return <Box key={i} x={BX} y={BY} stamped={f >= t ? 1 : 0} />; })}
      {carry && <Box x={carry.p[0]} y={carry.p[1]} />}
      {f >= TW && f < 276 && <Box x={BX} y={BY} s={1} />}
      {/* stamp */}
      {(f < 268) && <g transform={`translate(${heroR[0]} ${heroR[1] + 18})`}><rect x={-10} y={-34} width={20} height={26} rx={4} fill="#3A2A20" /><rect x={-20} y={-10} width={40} height={14} rx={3} fill={RED} /></g>}
      {f >= 260 && <Laptop x={292} y={DESK - 12} s={0.95} open={kk(f, 262, 276)} screen={LIME} text={f > 280 ? 'GOAT CO.' : ''} />}
      {Array.from({length: N}).map((_, i) => <g key={i}><Pop f={f} t={stampT(i)} x={XL} y={606} text="+£1" color="#3A3A3E" ink="#DDD" /><Pop f={f} t={stampT(i)} x={XR} y={606} text="+£20" color="#F2F2F2" /></g>)}
      {PAYS.map((t, i) => <Pop key={i} f={f} t={t} x={XL} y={606} text="+£40" />)}
    </g>
  );
};
const Bins: React.FC<{f: number}> = ({f}) => (
  <g>
    <Bin x={XL}>{Array.from({length: N}).map((_, i) => { const t = stampT(i) + 6; if (f < t) return null; const land: P = [XL - 50 + (i % 3) * 50, 1530 - Math.floor(i / 3) * 50]; const k = kk(f, t, t + 10, (x) => clamp01(x) ** 2);
      return <Box key={i} x={lerp(BX, land[0], k)} y={lerp(BY, land[1], k)} s={0.8} r={k < 1 ? k * 40 : 0} stamped={1} />; })}</Bin>
    <Bin x={XR}>{Array.from({length: Math.min(36, done(f) * 4)}).map((_, i) => <Coin key={i} x={XR - 70 + (i % 6) * 28} y={1515 - Math.floor(i / 6) * 22} s={0.85} />)}</Bin>
  </g>
);

export const O01: StoryDef = {
  id: 'the_cut', dur: DUR, title: 'Every box you pack makes someone else rich.',
  L: (f) => ({x: XL, label: 'YOU', label2: 'OWNER', swapAt: SWAP, icon: 'none', value: fmt(heroGot(f), true), color: f > SWAP ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: 'OWNER', icon: 'none', value: fmt(ownerGot(f), true), color: f > SHOCK ? RED : '#F2F2F2'}),
  lamps: (f) => [1, 1 - 0.5 * kk(f, SHOCK + 20, SHOCK + 50)],
  Scene, Bins,
  sfx: [
    ...Array.from({length: N}).flatMap((_, i) => [[stampT(i), 'stamp'], [stampT(i) - 4 - 12, 'slide'], [stampT(i) + 14, 'drop'], [stampT(i) + 1, 'coin_small'], [stampT(i) + 3, 'coin_big']] as [number, string][]),
    [TW + 4, 'pause'], [264, 'laptop'], [SWAP, 'glitch'], [282, 'typing'], ...PAYS.map((t) => [t, 'kaching'] as [number, string]), [SHOCK, 'shock'], [SHOCK + 20, 'lamp_dim'],
  ],
};
