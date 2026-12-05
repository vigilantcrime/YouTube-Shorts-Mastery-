// 2 · THE PHONE: mother across the table reaches for him; he scrolls; she fades; the chair is empty when he looks up.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, kp, kv, seg, SIT, Pool, R0, L, greyA, standers, place, ikArm, aged, Bun, Phone, mixN, V, Q} from './kit';
export const DUR2 = 390;
export const EV2 = {l1: 70, reach: 60, back: 120, l2: 270, fade: 268, gone: 312, look: 318, drop: 332, wake: 334};
const Chair: React.FC<{x: number; seat: number; face: number}> = ({x, seat, face}) => (
  <g stroke="#6a6a6a" strokeWidth={9} strokeLinecap="round" fill="none"><path d={`M${x - face * 70} ${seat} H${x + face * 40} M${x - face * 62} ${seat} V${R0.gy} M${x + face * 34} ${seat} V${R0.gy} M${x - face * 70} ${seat} V${seat - 150}`} /></g>
);
export const Reel2: React.FC = () => {
  const f = useCurrentFrame(); const E = EV2; const a = seg(f, 130, E.fade);
  const mom: Fig = {key: 'm', z: 0, x: 300, gy: R0.gy, h: 290, face: 1, col: greyA(a), op: 1 - seg(f, E.fade, E.gone), pose: aged(SIT({head: 6}), a * 0.8)};
  if (f >= E.reach - 10 && f < E.back + 30) { const t = seg(f, E.reach - 10, E.reach + 20) * (1 - seg(f, E.back, E.back + 30)); const sh = place(mom).sh; mom.pose = ikArm(mom, true, [mixN(sh[0] + 40, 560, t), mixN(sh[1] + 120, 1118, t)]); }
  const son: Fig = {key: 's', z: 0, x: 780, gy: R0.gy, h: 290, face: -1, col: '#f2f2f2', pose: kp(f, [[0, SIT({head: 30, lean: 14, shN: 44, elN: 92, shF: 34, elF: 96})], [E.look - 6, SIT({head: 30, lean: 14, shN: 44, elN: 92, shF: 34, elF: 96})], [E.look + 6, SIT({head: -4, lean: 2, shN: 44, elN: 92, shF: 34, elF: 96})], [E.drop, SIT({head: 0, lean: 0, shN: 10, elN: 20, shF: 6, elF: 20})]])};
  son.pose = {...son.pose, elN: son.pose.elN + (f < E.look ? Math.sin(f * 0.5) * 3 : 0)};
  if (f > 345) { const t = seg(f, 345, 380); const sh = place(son).sh; son.pose = ikArm(son, true, [mixN(sh[0] - 20, 470, t), mixN(sh[1] + 120, 1110, t)]); }
  son.glow = seg(f, E.wake, E.wake + 18);
  const hand = place(son).hN; const dt = seg(f, E.drop, E.drop + 14, Q);
  const phoneAt: V = f < E.drop ? hand : [hand[0] + 30 * dt, mixN(hand[1], R0.gy - 6, dt)];
  const seatM = place(mom).hip[1] + 26, seatS = place(son).hip[1] + 26;
  return (
    <Frame f={f} dur={DUR2} cam={{r: kv(f, [[0, 0.8], [DUR2, -1.2]], L)}} lines={[{text: 'SHE WAS RIGHT THERE.', at: E.l1}, {text: 'YOU WERE ON YOUR PHONE.', at: E.l2}]}>
      <Floor mark={false} />
      <Chair x={300} seat={seatM} face={1} /><Chair x={780} seat={seatS} face={-1} />
      <Pool x={780} y={R0.gy} w={150} o={son.glow ?? 0} />
      <Crowd figs={[...standers(f, 2), mom, son]} f={f} />
      <Bun s={mom} />
      <Phone at={phoneAt} h={290} rot={f < E.drop ? -10 : 80 * dt} />
      <g><rect x={390} y={1108} width={300} height={16} rx={4} fill="#8a8a8a" /><path d="M410 1124 V1272 M670 1124 V1272" stroke="#5e5e5e" strokeWidth={10} /></g>
    </Frame>
  );
};
