// 3 · THE BRIEFCASE: Dad walks the treadmill with a red case; his boy keeps tugging, grows up, takes a case and walks off.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, P, kp, kv, walk, seg, Pool, R0, L, commuters, place, ikArm, mixN, Case, V, Q} from './kit';
export const DUR3 = 390;
export const EV3 = {tug1: 40, l1: 70, grow1: 100, tug2: 160, grow2: 205, l2: 250, leave: 262, stop: 300, drop: 318, wake: 320};
export const Reel3: React.FC = () => {
  const f = useCurrentFrame(); const E = EV3;
  const dad: Fig = {key: 'd', z: 0, x: 640, gy: R0.gy, h: 300, face: -1, col: '#e6e6e6', pose: f < E.stop ? walk(f / 28, 0.6, {head: 10}) : kp(f, [[E.stop, walk(E.stop / 28, 0.6, {head: 10})], [E.stop + 12, P({head: 4})], [E.drop, P({head: 0, lean: -2})]])};
  if (f > E.drop + 4) { const t = seg(f, E.drop + 4, E.drop + 36); const sh = place(dad).sh; dad.pose = ikArm(dad, true, [mixN(sh[0] - 20, sh[0] - 170, t), mixN(sh[1] + 120, sh[1] + 30, t)]); }
  dad.glow = seg(f, E.wake, E.wake + 18);
  const h = kv(f, [[E.grow1, 150], [E.grow1 + 40, 220], [E.grow2, 220], [E.grow2 + 45, 296]]);
  const kid: Fig = {key: 'k', z: 0, x: 450, gy: R0.gy, h, face: 1, col: '#f2f2f2', pose: P({head: kv(f, [[E.grow2 + 40, -10], [E.leave - 4, 24]])})};
  for (const t0 of [E.tug1, E.tug2]) if (f >= t0 && f < t0 + 52) {
    const r = seg(f, t0, t0 + 12) * (1 - seg(f, t0 + 40, t0 + 52)); const dh = place(dad).hip; const sh = place(kid).sh;
    kid.pose = ikArm({...kid, pose: {...kid.pose, lean: -4 * r}}, true, [mixN(sh[0] + 20, dh[0] - 10, r) + Math.sin(f * 0.9) * 8 * r, mixN(sh[1] + 110, dh[1] - 10, r)]);
  }
  if (f >= E.leave) { const t = f - E.leave; kid.face = -1; kid.x = 450 - Math.max(0, t - 8) * 2.6; kid.pose = t < 8 ? P({head: 10}) : walk((t - 8) / 28, 0.65, {head: 8}); }
  const dh = place(dad).hN; const kh = place(kid).hN; const dt = seg(f, E.drop, E.drop + 12, Q);
  const caseAt: V = f < E.drop ? dh : [dh[0], mixN(dh[1], R0.gy - 36, dt)];
  return (
    <Frame f={f} dur={DUR3} cam={{y: kv(f, [[0, -40], [DUR3, 30]], L)}} lines={[{text: 'HE WORKED FOR THEIR FUTURE.', at: E.l1}, {text: 'AND MISSED THEIR CHILDHOOD.', at: E.l2}]}>
      <Floor mark={false} />
      {Array.from({length: 14}, (_, i) => { const y = 1290 + ((i * 40 + f * 2.2) % 560) * 0; const x = ((i * 90 - f * 2.4) % 1260 + 1260) % 1260 - 90; return <line key={i} x1={x} y1={1286} x2={x + 40} y2={1286} stroke="#3c3c3c" strokeWidth={3} opacity={y ? 0.8 : 0.8} />; })}
      <Pool x={640} y={R0.gy} w={150} o={dad.glow ?? 0} />
      <Crowd figs={[...commuters(f, {dir: -1, seed: 3, inPlace: true}), dad, kid]} f={f} />
      <Case at={caseAt} h={300} rot={f < E.drop ? 0 : 8 * dt} />
      <Case at={kh} h={kid.h} o={seg(f, E.leave + 6, E.leave + 14)} />
    </Frame>
  );
};
