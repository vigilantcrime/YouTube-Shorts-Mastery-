// 8 · THE LANTERN: she lights his way through the dark; he walks into the red city; her lantern burns out while she waits.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, P, kp, kv, walk, seg, SIT, R0, L, place, mixN, Bun, RED, ikArm, row, commuters, greyA} from './kit';
export const DUR8 = 390;
export const EV8 = {l1: 70, go: 150, gone: 262, dim: 240, l2: 250, sit: 270, out: 352};
export const Reel8: React.FC = () => {
  const f = useCurrentFrame(); const E = EV8;
  const momX = kv(f, [[0, 120], [E.go, 380]], L);
  const mom: Fig = {key: 'm', z: 0, x: momX, gy: R0.gy, h: 285, face: 1, col: greyA(seg(f, E.go, E.out)), pose: f < E.go ? walk(f / 34, 0.4, {head: 4}) : kp(f, [[E.go, walk(E.go / 34, 0.4)], [E.go + 12, P({head: 0})], [E.sit, P({head: 6})], [E.sit + 30, SIT({head: 24, lean: 10})]])};
  const lampR = (): [number, number] => { const sh = place(mom).sh; const out = f < E.go ? 0.3 : seg(f, E.go + 10, E.go + 40) * (1 - seg(f, E.sit, E.sit + 30) * 0.6); return [sh[0] + mixN(80, 190, out), sh[1] + mixN(50, -10, out)]; };
  const lamp = lampR(); mom.pose = ikArm(mom, true, lamp);
  const kh = kv(f, [[50, 150], [E.go, 290]]);
  const zz = kv(f, [[E.go, 0], [E.gone, 3]]); const R = row(zz);
  const son: Fig = {key: 's', z: zz, x: f < E.go ? momX + 130 : kv(f, [[E.go, 510], [E.gone, 930]], L), gy: R.gy, h: kh * (R.h / 300), face: 1, col: '#f2f2f2', blur: R.blur, pose: walk(f / (f < E.go ? 34 : 26), 0.5, {head: 2})};
  if (f >= E.gone) son.op = 1 - seg(f, E.gone, E.gone + 20);
  const lb = (1 - seg(f, E.dim, E.out)) * (0.9 + 0.1 * Math.sin(f * 0.8) * Math.sin(f * 0.27));
  return (
    <Frame f={f} dur={DUR8} cam={{x: kv(f, [[0, 80], [E.go, 0], [DUR8, -60]])}} lines={[{text: 'SHE LIT YOUR WAY FOR YEARS.', at: E.l1}, {text: 'DON\'T LET HER WAIT IN THE DARK.', at: E.l2}]}>
      <defs>
        <radialGradient id="lampD" gradientUnits="userSpaceOnUse" cx={lamp[0]} cy={lamp[1]} r={mixN(120, 560, lb)}><stop offset="0" stopColor="#000" stopOpacity={0} /><stop offset="0.6" stopColor="#000" stopOpacity={0.55} /><stop offset="1" stopColor="#000" stopOpacity={0.9} /></radialGradient>
      </defs>
      <Floor mark={false} />
      <ellipse cx={1000} cy={980} rx={320} ry={200} fill={RED} opacity={0.3} filter="url(#bl16)" />
      <Crowd figs={[...commuters(f, {dir: 1, sp: 0.8, seed: 8, zs: [3, 4], xa: 760, xb: 1400, n: 4}), mom, son]} f={f} />
      <Bun s={mom} />
      <rect x={-300} y={0} width={1700} height={1920} fill="url(#lampD)" />
      <ellipse cx={1000} cy={980} rx={260} ry={160} fill={RED} opacity={0.18} filter="url(#bl16)" />
      <g opacity={0.25 + 0.75 * lb}><circle cx={lamp[0]} cy={lamp[1] + 24} r={44} fill="#ffcf7a" opacity={0.5 * lb} filter="url(#bl16)" />
        <rect x={lamp[0] - 14} y={lamp[1] + 6} width={28} height={40} rx={6} fill={lb > 0.05 ? '#ffd88a' : '#444'} stroke="#555" strokeWidth={3} /></g>
    </Frame>
  );
};
