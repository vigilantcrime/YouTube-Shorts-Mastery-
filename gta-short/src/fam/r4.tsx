// 4 · THE UMBRELLA: she holds the red umbrella over him in the rain for years; at the end he holds it over her.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, P, kp, kv, seg, KNEEL, Pool, R0, L, place, ikArm, mixN, aged, Bun, RED, rnd, hexMix, standers, V} from './kit';
export const DUR4 = 390;
export const EV4 = {l1: 60, age: 110, grown: 230, sink: 236, wake: 250, swap: 250, l2: 262};
export const Reel4: React.FC = () => {
  const f = useCurrentFrame(); const E = EV4; const a = seg(f, E.age, E.grown);
  const wet = seg(f, 20, E.grown);
  const mom: Fig = {key: 'm', z: 0, x: 440, gy: R0.gy, h: 290, face: 1, col: hexMix('#ececec', '#8f99a3', wet * 0.7), pose: aged(P({head: -6}), a)};
  if (f >= E.sink) mom.pose = kp(f, [[E.sink, aged(P({head: -6}), 1)], [E.sink + 24, KNEEL({lean: 34, head: 26, shN: 10, elN: 20, shF: 6, elF: 20})]]);
  const kh = kv(f, [[E.age, 140], [E.grown, 300]]);
  const kid: Fig = {key: 'k', z: 0, x: kv(f, [[E.age, 590], [E.grown, 620]]), gy: R0.gy, h: kh, face: -1, col: '#f2f2f2', pose: P({head: kv(f, [[E.sink, -14], [E.sink + 20, 20]])})};
  const kTop = place(kid).head[1] - 0.09 * kh;
  // canopy centre: over the kid while she holds it, over her after he takes it
  const over: V = [mixN(kid.x - 10, 470, seg(f, E.swap, E.swap + 30)), mixN(kTop - 70, place({...mom}).head[1] - 90, seg(f, E.swap, E.swap + 30))];
  const tilt = f < E.swap ? 16 : -14 * seg(f, E.swap, E.swap + 30);
  const pole: V = [over[0] + Math.sin((tilt * Math.PI) / 180) * 150, over[1] + 150];
  if (f < E.swap) { mom.pose = ikArm(mom, true, [pole[0] - 6, pole[1]]); if (f > E.sink) mom.pose = {...mom.pose}; }
  else { const t = seg(f, E.swap, E.swap + 20); kid.pose = ikArm(kid, false, [mixN(place(kid).sh[0], pole[0], t), mixN(place(kid).sh[1] + 100, pole[1], t)]); kid.glow = seg(f, E.wake, E.wake + 18); }
  const cw = 230;
  const drops = Array.from({length: 120}, (_, i) => { const sp = 34 + rnd(i) * 10; const y = ((rnd(i + 7) * 2400 + f * sp) % 1500) + 100; const x = rnd(i + 3) * 1200 - 60 - (y - 100) * 0.08;
    const under = Math.abs(x - over[0]) < cw / 2 && y > over[1]; return under ? null : <line key={i} x1={x} y1={y} x2={x - 3} y2={y + 34} stroke="#9aa3ad" strokeWidth={2} opacity={0.35 + 0.3 * rnd(i + 1)} />; });
  return (
    <Frame f={f} dur={DUR4} cam={{y: kv(f, [[0, 70], [DUR4, -20]], L)}} lines={[{text: 'SHE STOOD IN THE RAIN', at: E.l1}, {text: 'SO YOU NEVER GOT WET.', at: E.l2}]}>
      <Floor mark={false} />
      <Pool x={kid.x} y={R0.gy} w={150} o={kid.glow ?? 0} />
      <Crowd figs={[...standers(f, 4, [2, 3, 4], 5, {head: 26, shN: 8, elN: 14, shF: -6, elF: 14}), mom, kid]} f={f} />
      <Bun s={mom} />
      <g transform={`rotate(${tilt} ${over[0]} ${over[1]})`}>
        <line x1={over[0]} y1={over[1]} x2={over[0]} y2={over[1] + 150} stroke="#bdbdbd" strokeWidth={6} />
        <path d={`M${over[0] - cw / 2} ${over[1]} Q${over[0]} ${over[1] - 130} ${over[0] + cw / 2} ${over[1]} Q${over[0] + cw / 4} ${over[1] - 16} ${over[0]} ${over[1]} Q${over[0] - cw / 4} ${over[1] - 16} ${over[0] - cw / 2} ${over[1]} Z`} fill={RED} />
      </g>
      {drops}
    </Frame>
  );
};
