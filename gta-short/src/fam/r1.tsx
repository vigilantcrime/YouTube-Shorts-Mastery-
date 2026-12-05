// 1 · THE PIGGYBACK: Dad carries his boy, stumbles with age; the grown son kneels and carries him.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, P, kp, kv, walk, seg, KNEEL, tumble, Pool, R0, L, greyA, commuters, ride, place} from './kit';
export const DUR1 = 390;
export const EV1 = {l1: 60, stumble: 150, kneel: 172, hop: 180, grown: 238, wake: 244, l2: 252, crouch: 262, mount: 288, up: 312, go: 326};
const carry = (ph: number) => walk(ph, 0.5, {lean: 20, head: 4, shN: -48, elN: 72, shF: -44, elF: 72});
export const Reel1: React.FC = () => {
  const f = useCurrentFrame(); const E = EV1; const a = seg(f, E.stumble - 30, E.grown);
  const dadKneel = (): Fig => ({key: 'd', z: 0, x: 500, gy: R0.gy, h: 285, face: 1, col: greyA(a), pose: KNEEL({lean: 30 + 10 * a, head: 24, shN: 30, elN: 20, shF: 20, elF: 20})});
  let dad: Fig = {key: 'd', z: 0, x: kv(f, [[0, 110], [E.stumble, 500]], L), gy: R0.gy, h: kv(f, [[E.stumble - 30, 300], [E.grown, 285]]), face: 1, col: greyA(a), pose: carry(f / 30)};
  if (f >= E.stumble) { dad.x = 500; dad.pose = kp(f, [[E.stumble, carry(E.stumble / 30)], [E.stumble + 10, {...carry(E.stumble / 30), lean: 40, head: 20}], [E.kneel, dadKneel().pose]]); }
  const sonH = kv(f, [[E.hop + 20, 165], [E.grown, 300]]);
  const standing = (x: number, pose = P({head: 10})): Fig => ({key: 'k', z: 0, x, gy: R0.gy, h: sonH, face: 1, col: '#f2f2f2', pose});
  let son: Fig;
  if (f < E.hop) son = ride(dad, 165, 'k', {col: '#f2f2f2'});
  else if (f < E.hop + 20) son = tumble(ride(dad, 165, 'k'), standing(650), seg(f, E.hop, E.hop + 20), 50);
  else if (f < E.crouch) { son = standing(650, kp(f, [[E.grown, P({head: 10})], [E.wake, P({head: 26, lean: 6})]])); if (f >= E.wake - 2 && f < E.crouch - 4) son.face = -1; }
  else if (f < E.up) son = {...standing(kv(f, [[E.crouch, 650], [E.mount - 4, 604]])), pose: kp(f, [[E.crouch, P({head: 10})], [E.mount - 4, KNEEL({lean: 36, head: -6, shN: -30, elN: 40, shF: -26, elF: 40})]])};
  else son = {...standing(kv(f, [[E.go, 604], [DUR1, 860]], L)), pose: f < E.go ? kp(f, [[E.up, KNEEL({lean: 36, head: -6, shN: -30, elN: 40, shF: -26, elF: 40})], [E.go, carry(0)]]) : carry((f - E.go) / 34)};
  son.glow = seg(f, E.wake, E.wake + 20);
  if (f >= E.kneel && f < E.mount) dad = dadKneel();
  if (f >= E.mount) dad = tumble(dadKneel(), ride(son, 270, 'd', {col: greyA(1)}), seg(f, E.mount, E.up), 30);
  const figs = [...commuters(f, {dir: -1, sp: 1.3, seed: 1}), dad, son];
  const sp = place(son);
  return (
    <Frame f={f} dur={DUR1} cam={{x: kv(f, [[0, 30], [DUR1, -30]], L)}} lines={[{text: 'HE CARRIED YOU FIRST.', at: E.l1}, {text: 'ONE DAY, YOU CARRY HIM.', at: E.l2}]}>
      <Floor mark={false} />
      <Pool x={sp.hip[0]} y={son.gy} w={150} o={son.glow ?? 0} />
      <Crowd figs={figs} f={f} />
    </Frame>
  );
};
