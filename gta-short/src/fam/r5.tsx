// 5 · THE DOOR: she waves from the lit doorway; he walks past with the crowd, drops the case, pushes back against them, arrives to a dark door.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, P, kp, kv, walk, run, seg, KNEEL, Pool, L, commuters, place, mixN, Bun, Case, row, V, Q} from './kit';
export const DUR5 = 390;
export const EV5 = {drop: 80, wake: 82, l1: 86, run: 104, lower: 150, fade: 190, dark: 236, arrive: 236, l2: 250, kneel: 248};
const DX = 860, DW = 130, DB = 1122, DT = 706;
export const Reel5: React.FC = () => {
  const f = useCurrentFrame(); const E = EV5; const lit = 1 - seg(f, E.fade + 20, E.dark);
  const R2 = row(2);
  const mom: Fig = {key: 'm', z: 2.2, x: DX + DW / 2, gy: DB, h: R2.h * 0.95, face: -1, col: '#dcdcdc', op: 1 - seg(f, E.fade, E.dark - 6),
    pose: f < E.lower ? P({shN: 155 + 12 * Math.sin(f * 0.22), elN: 18 + 14 * Math.sin(f * 0.22 + 1), head: -6}) : kp(f, [[E.lower, P({shN: 155, elN: 18, head: -6})], [E.lower + 25, P({shN: 6, elN: 14, head: 14, lean: 10})]])};
  const z = kv(f, [[E.run, 0], [E.arrive, 2]]); const R = row(z);
  const son: Fig = {key: 's', z, x: 0, gy: R.gy, h: R.h, face: -1, col: '#f2f2f2', pose: P()};
  if (f < E.drop) { son.x = kv(f, [[0, 720], [E.drop, 520]], L); son.pose = walk(f / 26, 0.75, {head: 10}); }
  else if (f < E.run) { son.x = 520; son.pose = kp(f, [[E.drop, walk(E.drop / 26, 0.75, {head: 10})], [E.drop + 10, P({head: -10})], [E.run, P({head: -16, lean: 6})]]); if (f > E.drop + 8) son.face = 1; }
  else if (f < E.arrive) { son.face = 1; son.x = kv(f, [[E.run, 520], [E.arrive, DX + DW / 2 - 40]], L); son.pose = run((f - E.run) / 20, 0.8, {head: -6}); }
  else { son.face = 1; son.x = DX + DW / 2 - 40; son.pose = kp(f, [[E.arrive, run(0, 0.5)], [E.kneel, P({head: -10})], [E.kneel + 26, KNEEL({lean: 20, head: 34})]]); }
  son.glow = seg(f, E.wake, E.wake + 18);
  const hp = place(son).hN; const dt = seg(f, E.drop, E.drop + 10, Q);
  const caseAt: V = [hp[0], mixN(hp[1], son.gy - 30, f < E.drop ? 0 : dt)];
  const fl = lit * (0.94 + 0.06 * Math.sin(f * 0.6) * Math.sin(f * 0.21));
  return (
    <Frame f={f} dur={DUR5} cam={{s: kv(f, [[0, 1.1], [DUR5, 1.0]]), x: 40, y: 20}} lines={[{text: 'SHE WAITED AT THE DOOR.', at: E.l1}, {text: 'UNTIL SHE COULDN\'T.', at: E.l2}]}>
      <Floor mark={false} />
      <path d={`M${DX - 10} ${DB} L${DX + DW + 10} ${DB} L${DX + DW + 160} 1318 L${DX - 260} 1318 Z`} fill="#ffd9a0" opacity={0.09 * fl} />
      <rect x={DX - 6} y={DT - 6} width={DW + 12} height={DB - DT + 6} fill="#ffe2b0" opacity={0.85 * fl} filter="url(#bl8)" />
      <rect x={DX - 14} y={DT - 14} width={DW + 28} height={DB - DT + 14} fill="none" stroke="#3a3a3a" strokeWidth={8} />
      <rect x={DX} y={DT} width={DW} height={DB - DT} fill={`rgb(${Math.round(255 * fl * 0.9)},${Math.round(220 * fl * 0.9)},${Math.round(170 * fl * 0.9)})`} />
      <Pool x={son.x} y={son.gy} w={150 * son.h / 300} o={son.glow ?? 0} />
      <Crowd figs={[...commuters(f, {dir: -1, sp: 2.2, seed: 5, zs: [1, 2, 3, 4], n: 5}), mom, son]} f={f} />
      <Bun s={mom} />
      <Case at={caseAt} h={son.h} rot={dt * 12} />
    </Frame>
  );
};
