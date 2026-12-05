// 9 · THE BRIDGE: Dad lies across the chasm so his boy can cross; the boy joins the red crowd and never looks back; Dad slips.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, P, kp, kv, walk, seg, KNEEL, PRONE, tumble, Pool, R0, L, place, commuters, Case} from './kit';
export const DUR9 = 390;
export const EV9 = {kneel: 40, lie: 62, wake: 62, l1: 90, cross: 110, over: 200, grow: 250, l2: 270, try: 282, fall: 302, gone: 345};
const G0 = 430, G1 = 650;
export const Reel9: React.FC = () => {
  const f = useCurrentFrame(); const E = EV9;
  const stand: Fig = {key: 'd', z: 0, x: kv(f, [[0, 160], [E.kneel, 380]], L), gy: R0.gy, h: 300, face: 1, col: '#ececec', pose: walk(f / 30, 0.55)};
  const kneel: Fig = {...stand, x: 380, pose: KNEEL({lean: 30, head: 0, shN: 40, shF: 30})};
  const lie: Fig = {...stand, x: 488, hy: R0.gy + 6, rot: 90, refl: false, pose: PRONE({head: kv(f, [[E.try, -8], [E.try + 8, -36], [E.fall, -20]]), shN: 170 + (f > E.try && f < E.fall ? Math.sin(f * 1.6) * 6 : 0), shF: 162})};
  let dad: Fig = f < E.kneel ? stand : f < E.kneel + 10 ? {...kneel, pose: kp(f, [[E.kneel, stand.pose], [E.kneel + 10, kneel.pose]])} : f < E.lie ? tumble(kneel, lie, seg(f, E.kneel + 10, E.lie), 10) : lie;
  if (f >= E.fall) dad = {...lie, hy: R0.gy + 6 + Math.pow(seg(f, E.fall, E.gone, L), 2) * 700, rot: 90 + 70 * seg(f, E.fall, E.gone), op: 1 - seg(f, E.fall + 20, E.gone), mblur: 6 * seg(f, E.fall, E.fall + 10)};
  dad.glow = seg(f, E.wake, E.wake + 18) * (1 - seg(f, E.fall, E.gone));
  const kh = kv(f, [[E.over, 160], [E.grow, 290]]);
  const kx = f < E.cross ? kv(f, [[0, 40], [E.kneel, 250], [E.cross, 330]], L) : kv(f, [[E.cross, 330], [E.over, 730], [E.grow, 760], [DUR9, 1180]], L);
  const onBack = kx > G0 - 40 && kx < G1 + 30;
  const kid: Fig = {key: 'k', z: 0, x: kx, gy: R0.gy - (onBack ? 22 * Math.sin(Math.PI * (kx - G0 + 40) / (G1 - G0 + 70)) + 8 : 0), h: kh, face: 1, col: '#f2f2f2', refl: !onBack,
    pose: (f > E.cross - 10 && f < E.over) || f > E.grow - 6 || f < E.kneel ? walk(f / 24, 0.55, {head: f > E.grow ? -4 : 6}) : P({head: 20})};
  return (
    <Frame f={f} dur={DUR9} cam={{y: kv(f, [[0, 0], [E.fall, 0], [E.gone, -70]])}} lines={[{text: 'SOME PARENTS BECOME THE BRIDGE.', at: E.l1}, {text: 'NEVER FORGET WHO YOU WALKED ON.', at: E.l2}]}>
      <Floor mark={false} x1={G0} jagR />
      <Floor mark={false} x0={G1} jagL />
      <Pool x={place(dad).hip[0]} y={R0.gy} w={150} o={(dad.glow ?? 0) * 0.6} />
      <Crowd figs={[...commuters(f, {dir: 1, sp: 1.2, seed: 9, xa: 660, xb: 1320, n: 3, zs: [1, 2, 3, 4]}), dad, kid]} f={f} />
      <Case at={place(kid).hN} h={kh} o={seg(f, E.grow - 20, E.grow)} />
    </Frame>
  );
};
