// 10 · THE APPLE: every meal she slides her red apple to him and says she isn't hungry; grown, he notices and slides one back.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, kp, kv, seg, KNEEL, Pool, R0, L, place, mixN, Bun, RED, ikArm, aged, greyA, standers} from './kit';
export const DUR10 = 390;
export const EV10 = {p1: 30, l1: 60, p2: 110, p3: 190, l2: 232, meal4: 240, look: 262, wake: 264, back: 284, smile: 322};
const MX = 450, KX = 630, AY = R0.gy - 16;
const Apple: React.FC<{x: number; y: number; o: number; s?: number}> = ({x, y, o, s = 1}) => o > 0.01 ? (
  <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`}><circle r={17} fill={RED} /><path d="M0 -16 q2 -8 8 -11" stroke="#7a5a3a" strokeWidth={3} fill="none" /><ellipse cx={-6} cy={-6} rx={4} ry={6} fill="#ff8a8a" opacity={0.5} /></g>
) : null;
export const Reel10: React.FC = () => {
  const f = useCurrentFrame(); const E = EV10; const a = seg(f, 20, E.meal4);
  const mom: Fig = {key: 'm', z: 0, x: 330, gy: R0.gy, h: mixN(290, 270, a), face: 1, col: greyA(a), pose: aged(KNEEL({lean: 6, head: 8}), a * 0.7)};
  const kid: Fig = {key: 'k', z: 0, x: 760, gy: R0.gy, h: kv(f, [[E.p1, 150], [E.meal4, 290]]), face: -1, col: '#f2f2f2', pose: KNEEL({lean: 8, head: 16})};
  const apples: React.ReactNode[] = [];
  let momTarget: [number, number] | null = null, kidTarget: [number, number] | null = null;
  [E.p1, E.p2, E.p3].forEach((p, i) => {
    const appear = seg(f, p - 14, p - 4); const slide = seg(f, p + 6, p + 30); const eatK = 1 - seg(f, p + 44, p + 60); const eatM = 1 - seg(f, p + 4, p + 20);
    if (f > p + 70) return;
    apples.push(<Apple key={`k${i}`} x={KX} y={AY} o={appear * eatK} />);
    apples.push(<Apple key={`m${i}`} x={mixN(MX, KX - 40, slide)} y={AY} o={appear * (f < p + 44 ? 1 : eatM * 0 + (1 - seg(f, p + 54, p + 66)))} />);
    if (f > p && f < p + 38) momTarget = [mixN(MX, KX - 40, slide) - 14, AY - 10];
  });
  // the last meal: he notices her empty side and slides his apple back
  if (f >= E.meal4 - 14) { const slide = seg(f, E.back, E.back + 26); apples.push(<Apple key="k4" x={mixN(KX, MX + 20, slide)} y={AY} o={seg(f, E.meal4 - 14, E.meal4 - 4)} />); if (f > E.back - 8 && f < E.back + 40) kidTarget = [mixN(KX, MX + 20, slide) + 14, AY - 10]; }
  if (momTarget) mom.pose = ikArm(mom, true, momTarget);
  kid.pose = kp(f, [[E.look - 10, KNEEL({lean: 8, head: 16})], [E.look + 4, KNEEL({lean: 14, head: 40})], [E.smile, KNEEL({lean: 12, head: 20})]]);
  if (kidTarget) kid.pose = ikArm(kid, true, kidTarget);
  if (f > E.smile) mom.pose = {...mom.pose, head: mom.pose.head - 22 * seg(f, E.smile, E.smile + 14)};
  kid.glow = seg(f, E.wake, E.wake + 18);
  return (
    <Frame f={f} dur={DUR10} cam={{y: kv(f, [[0, 30], [DUR10, -30]], L), x: kv(f, [[0, -20], [DUR10, 20]], L)}} lines={[{text: 'SHE ALWAYS SAID SHE WASN\'T HUNGRY.', at: E.l1}, {text: 'SHE WAS.', at: E.l2}]}>
      <Floor mark={false} />
      <Pool x={760} y={R0.gy} w={140} o={kid.glow ?? 0} />
      <Crowd figs={[...standers(f, 10, [3, 4], 5, {head: 24, shN: 8, elN: 14, shF: -6, elF: 14}), mom, kid]} f={f} />
      <Bun s={mom} />
      <ellipse cx={MX} cy={R0.gy - 2} rx={44} ry={9} fill="#8f8f8f" /><ellipse cx={KX} cy={R0.gy - 2} rx={44} ry={9} fill="#8f8f8f" />
      {apples}
    </Frame>
  );
};
