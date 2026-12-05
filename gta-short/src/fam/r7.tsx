// 7 · THE LADDER: she holds the ladder while he climbs to the red light; she sinks, collapses; he looks down from the top.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, P, kp, kv, seg, KNEEL, LIE, Pool, R0, L, place, mixN, Bun, RED, ikArm, aged, greyA, tumble} from './kit';
export const DUR7 = 390;
export const EV7 = {start: 20, l1: 70, top: 228, step: 244, collapse: 236, wobble: 240, l2: 252, look: 262, wake: 264, reach: 290};
const LX = 600, TOP = 600, RUNG = 64;
const climb = (ph: number) => { const s = Math.sin(ph * 2 * Math.PI); return P({lean: 4, head: -14, shN: 150 + 18 * s, elN: 34, shF: 150 - 18 * s, elF: 34, hipN: 62 + 30 * s, kneeN: 96, hipF: 62 - 30 * s, kneeF: 96}); };
export const Reel7: React.FC = () => {
  const f = useCurrentFrame(); const E = EV7; const a = seg(f, 60, E.collapse);
  const wob = f > E.wobble ? Math.sin((f - E.wobble) * 0.5) * 4 * Math.exp(-(f - E.wobble) / 30) : 0;
  const momK: Fig = {key: 'm', z: 0, x: 500, gy: R0.gy, h: 285, face: 1, col: greyA(a), pose: f < 150 ? aged(P(), a) : kp(f, [[150, aged(P(), a)], [200, KNEEL({lean: 30, head: 20})]])};
  let mom = momK;
  if (f < E.collapse) { mom = {...momK, pose: ikArm(momK, true, [LX - 4, 1040 + a * 70])}; mom.pose = ikArm({...mom}, false, [LX - 4, 1100 + a * 80]); }
  else mom = tumble({...momK, pose: KNEEL({lean: 30, head: 20})}, {...momK, x: 470, rot: -90, pose: LIE({shN: 110})}, seg(f, E.collapse, E.collapse + 20), 10);
  const h = 260; const hy = kv(f, [[E.start, R0.gy - 0.5 * h], [E.top, TOP + 10]]);
  let son: Fig = {key: 's', z: 0.2, x: LX - 0.16 * h, gy: R0.gy, hy, h, face: 1, col: '#f2f2f2', refl: false, pose: climb(Math.max(0, f - E.start) / 34)};
  const standTop: Fig = {key: 's', z: 0.2, x: LX + 70, gy: TOP - 6, h, face: 1, col: '#f2f2f2', refl: false, pose: P({head: -6})};
  if (f >= E.top) son = f < E.step ? tumble(son, standTop, seg(f, E.top, E.step), 30) : {...standTop, face: f >= E.look ? -1 : 1, pose: kp(f, [[E.step, P({head: -6})], [E.look, P({head: 10})], [E.look + 14, P({head: 40, lean: 14})], [E.reach + 20, KNEEL({lean: 40, head: 40, shN: 60, elN: 10})]])};
  son.glow = seg(f, E.wake, E.wake + 18);
  const rungs = Array.from({length: Math.floor((R0.gy - TOP) / RUNG)}, (_, i) => TOP + 30 + i * RUNG);
  return (
    <Frame f={f} dur={DUR7} cam={{y: kv(f, [[0, -90], [E.top, 80], [DUR7, 60]])}} lines={[{text: 'SOMEONE HELD THE LADDER', at: E.l1}, {text: 'WHILE YOU CLIMBED.', at: E.l2}]}>
      <Floor mark={false} />
      <rect x={LX + 10} y={TOP - 6} width={240} height={14} fill="#7a7a7a" />
      <ellipse cx={LX + 130} cy={TOP - 40} rx={150} ry={60} fill={RED} opacity={0.3} filter="url(#bl16)" />
      <rect x={LX + 20} y={TOP - 3} width={220} height={8} fill={RED} />
      <g transform={`rotate(${wob} ${LX} ${R0.gy})`} stroke="#9a9a9a" strokeWidth={10} strokeLinecap="round">
        <line x1={LX} y1={R0.gy} x2={LX} y2={TOP} /><line x1={LX + 26} y1={R0.gy} x2={LX + 26} y2={TOP} />
        {rungs.map((y) => <line key={y} x1={LX} y1={y} x2={LX + 26} y2={y} strokeWidth={6} />)}
      </g>
      <Pool x={place(son).hip[0]} y={son.gy} w={140} o={(son.glow ?? 0) * (f > E.step ? 1 : 0)} />
      <Crowd figs={[mom, son]} f={f} />
      <Bun s={mom} />
    </Frame>
  );
};
