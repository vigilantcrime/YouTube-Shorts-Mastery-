/* 7 · VERSION 27 — he ships rough and improves with every sale; the perfectionist polishes one cube to v27 and nobody wants it. */
import React from 'react';
import {Bubble, Chair, Coin, Cube, DESK, DeskBack, Doc, LIME, Man, Pop, RED, StoryDef, XL, XM, XR, arc, clamp01, fmt, kk, lerp, lp, P, Bin} from '../Office';

const DUR = 400, PER = 34, N = 7, S0 = 16, OFFER = 280, NOPE = 298, SWAP = 304;
const shipT = (i: number) => S0 + i * PER;
const Scene: React.FC<{f: number}> = ({f}) => {
  const i = Math.min(N - 1, Math.max(0, Math.floor((f - S0) / PER))); const t = shipT(i); const q = i / (N - 1);
  // hero: make (0-14), hand over (14-24), get feedback (24-34)
  const make = f < t + 14; const handK = kk(f, t + 14, t + 24);
  const cubeP: P = make ? [XL + 120, DESK - 12] : arc([XL + 120, DESK - 12], [XM - 10, DESK - 150], handK, 60);
  const heroR: P = f > N * PER + S0 ? [XL + 90, DESK - 30] : make ? [XL + 120 + Math.sin(f * 1.6) * 16, DESK - 70 - Math.abs(Math.sin(f * 1.6)) * 14] : [cubeP[0] - 10, cubeP[1] - 20];
  const custHas = f >= t + 22 && f < t + PER + 6; const noteP: P = arc([XM - 30, DESK - 150], [XL + 70, DESK - 20], kk(f, t + 26, t + 34), 50);
  const done = f > S0 + N * PER;
  // perfectionist: sands one cube; version ticks
  const ver = Math.min(27, 1 + Math.floor(Math.max(0, f) / 10.2));
  const offerK = kk(f, OFFER, OFFER + 12); const withdraw = kk(f, NOPE + 14, NOPE + 30);
  const pcube: P = lp(lp([XR - 110, DESK - 12], [XM + 80, DESK - 120], offerK), [XR - 110, DESK - 12], withdraw);
  const perfR: P = offerK > 0 ? [pcube[0] - 10, pcube[1] - 20] : [XR - 110 + Math.sin(f * 1.4) * 20, DESK - 60 - Math.abs(Math.cos(f * 1.4)) * 10];
  return (
    <g>
      <Chair x={XL} /><Chair x={XR} />
      <DeskBack />
      <Man id="cust" x={XM + 10} y={DESK - 20} s={2.6} tone="dark" look={f > OFFER ? [0.8, 0] : [-0.6, 0.2]} face={{eyes: f > NOPE ? 'half' : 'open', brow: f > NOPE ? 0.2 : 0, mouth: f > NOPE ? 'flat' : 'smile'}}
        armL={custHas || done ? [XM - 40, DESK - 160] : f >= t + 24 && f < t + 34 ? [noteP[0] + 10, noteP[1]] : 'hip'} armR={f > NOPE - 4 && f < NOPE + 16 ? [XM + 70, DESK - 150 + Math.sin(f * 1.2) * 10] : 'hip'} />
      <Man id="perf" x={XR} y={DESK - 6} tone="grey" look={f > OFFER ? [-1, 0] : [-0.3, 0.7]} face={f > NOPE ? {eyes: 'wide', brow: 0.8, mouth: 'o'} : {eyes: 'half', brow: -0.5, mouth: 'flat'}} armL={perfR} armR={[XR + 60, DESK - 30]} />
      <Man id="hero" x={XL} y={DESK - 6} tone="hero" look={[0.5, 0.3]} face={{eyes: 'open', brow: 0, mouth: f > 120 ? 'smile' : 'flat'}} armL={[XL - 10, DESK - 30]} armR={heroR} glow={f > NOPE ? 'rgba(212,255,30,0.45)' : undefined} />
      {!done && <Cube x={cubeP[0]} y={cubeP[1]} q={q} />}
      {(custHas || done) && <Cube x={XM - 40} y={DESK - 150} q={done ? 1 : q} />}
      {!done && f >= t + 24 && f < t + 36 && <Doc x={noteP[0]} y={noteP[1] - 30} s={0.6} title="FEEDBACK" />}
      <Cube x={pcube[0]} y={pcube[1]} q={1} shine={1} tag={`v${ver}`} />
      {f > NOPE && f < NOPE + 30 && <Bubble x={XM + 20} y={600} text="GOT ONE ALREADY." o={Math.min(1, (f - NOPE) / 5)} side={-1} />}
      {Array.from({length: N}).map((_, k) => <Pop key={k} f={f} t={shipT(k) + 22} x={XL} y={606} text="+40 SALES" />)}
    </g>
  );
};
const Bins: React.FC<{f: number}> = ({f}) => {
  const n = Array.from({length: N}).filter((_, k) => f >= shipT(k) + 22).length;
  return <g><Bin x={XL}>{Array.from({length: n * 4}).map((_, k) => <Coin key={k} x={XL - 70 + (k % 6) * 28} y={1515 - Math.floor(k / 6) * 22} s={0.85} />)}</Bin><Bin x={XR}>{[0, 1, 2].map((k) => <Doc key={k} x={XR - 50 + k * 50} y={1490} s={0.6} r={-10 + k * 12} title={`v${3 + k * 9}`} />)}</Bin></g>;
};
const sales = (f: number) => Array.from({length: N}).filter((_, k) => f >= shipT(k) + 22).length * 40;
export const O07: StoryDef = {
  id: 'version_27', dur: DUR, title: 'Version 27 never shipped.',
  L: (f) => ({x: XL, label: 'SHIPS IT', icon: 'cart', value: fmt(sales(f)), color: f > NOPE ? LIME : '#F2F2F2'}),
  R: (f) => ({x: XR, label: 'PERFECTS IT', label2: 'TOO LATE', swapAt: SWAP, icon: 'cart', value: '0', color: f > NOPE ? RED : '#F2F2F2'}),
  lamps: (f) => [1, 1 - 0.55 * kk(f, SWAP + 10, SWAP + 40)],
  Scene, Bins,
  sfx: [...Array.from({length: N}).flatMap((_, k) => [[shipT(k) + 2, 'build'], [shipT(k) + 14, 'whoosh'], [shipT(k) + 22, 'kaching'], [shipT(k) + 28, 'paper']] as [number, string][]),
    [6, 'sanding'], [OFFER, 'whoosh'], [NOPE, 'no'], [SWAP, 'glitch'], [NOPE + 20, 'thud_soft'], [SWAP + 14, 'lamp_dim']],
};
