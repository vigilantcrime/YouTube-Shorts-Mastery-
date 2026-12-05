// 6 · THE SEESAW: red money drops onto his end; every brick lifts her further away until she drifts into the dark.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, P, kp, kv, seg, KNEEL, Pool, R0, L, place, mixN, Bun, RED, eout, ikArm, Q} from './kit';
export const DUR6 = 390;
export const EV6 = {b1: 30, l1: 70, b2: 80, b3: 130, b4: 180, b5: 220, l2: 236, rise: 250, gone: 300, turn: 306, fall: 324, wake: 326};
const PX = 540, PY = 1086, HALF = 410;
export const Reel6: React.FC = () => {
  const f = useCurrentFrame(); const E = EV6; const drops = [E.b1, E.b2, E.b3, E.b4, E.b5];
  const landed = drops.map((d) => seg(f, d + 12, d + 30, eout));
  const ang = landed.reduce((s, v) => s + v * 5.2, 0);
  const A = (ang * Math.PI) / 180; const pt = (d: number) => [PX + d * Math.cos(A), PY + d * Math.sin(A)] as [number, number];
  const [mx, my] = pt(-290), [sx, sy] = pt(250);
  const up = seg(f, E.rise, E.gone);
  const mom: Fig = {key: 'm', z: 0, x: mx - up * 40, gy: my - 8, h: 285, face: 1, col: '#e4e4e4', op: 1 - up, refl: false, pose: P({head: -10, lean: 4})};
  { const sh = place(mom).sh; mom.pose = ikArm(mom, true, [sh[0] + 110, sh[1] + 30 + Math.sin(f * 0.1) * 8]); }
  if (up > 0) { const hip = place(mom).hip; mom.hy = hip[1] - up * 160; }
  const son: Fig = {key: 's', z: 0, x: sx, gy: sy - 8, h: 300, face: 1, col: '#f2f2f2', refl: false, pose: P({head: 28, lean: 8})};
  if (f >= E.turn) { son.face = -1; son.pose = kp(f, [[E.turn, P({head: 10})], [E.fall - 6, P({head: -10})], [E.fall + 14, KNEEL({lean: 24, head: 30})]]); }
  son.glow = seg(f, E.wake, E.wake + 18);
  const bricks: React.ReactNode[] = [];
  drops.forEach((d, i) => { if (f < d) return; const t = seg(f, d, d + 14, Q); const [bx, by] = pt(350); const stackY = by - 12 - i * 26;
    bricks.push(<rect key={i} x={bx - 34} y={mixN(-200, stackY - 12, t)} width={68} height={24} rx={3} fill={RED} transform={`rotate(${t >= 1 ? ang : 20 * (1 - t)} ${bx} ${mixN(-200, stackY, t)})`} />); });
  return (
    <Frame f={f} dur={DUR6} cam={{x: kv(f, [[0, -50], [DUR6, 40]], L)}} lines={[{text: 'THE MORE MONEY HE STACKED,', at: E.l1}, {text: 'THE FURTHER AWAY SHE GOT.', at: E.l2}]}>
      <Floor mark={false} />
      <path d={`M${PX} ${PY + 6} L${PX - 70} ${R0.gy} L${PX + 70} ${R0.gy} Z`} fill="#4a4a4a" />
      <Pool x={sx} y={sy} w={150} o={son.glow ?? 0} />
      <Crowd figs={[mom, son]} f={f} />
      <Bun s={mom} />
      <line x1={pt(-HALF)[0]} y1={pt(-HALF)[1]} x2={pt(HALF)[0]} y2={pt(HALF)[1]} stroke="#9a9a9a" strokeWidth={16} strokeLinecap="round" />
      {bricks}
    </Frame>
  );
};
