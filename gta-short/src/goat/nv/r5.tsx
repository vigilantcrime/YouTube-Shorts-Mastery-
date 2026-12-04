// Reel 5 · THE RIVER (courage). Bodies float on their backs with red earbuds in, drifting peacefully toward a waterfall.
// Frame 1 hook: a floater slides over the edge. The hero pulls his earbuds out (rack focus lands on him), hears it, and swims
// upstream. A floater knocks him back toward the edge; he slams into the last rock and climbs onto it. He reaches for the
// floater who knocked him... and it drifts past his hand and over the falls. He stands there. The river keeps going.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, row, P, kp, kv, seg, sm, eout, ein, lin, ikArm, place, mixN, jag, path, Pool, RED, V, Pose, rnd, clamp} from './kit';

export const DUR5 = 375;
export const EV5 = {buds: 64, sit: 70, l1: 78, swim: 84, bump: 148, rock: 198, l2: 224, climb: 230, stand: 266, reach: 296, gone: 330};
const WF = 800; const ROCK: V = [752, 1186]; const R0 = row(0);
const V0 = 2.2; // front-row current, px per frame
const focusZ = (f: number) => kv(f, [[0, 2.6], [58, 2.6], [82, 0]]);
const fblur = (f: number, z: number) => Math.abs(z - focusZ(f)) * 0.95;

const floatP = (f: number, i: number): Pose => P({lean: 0, head: 6 + 4 * Math.sin(f * 0.05 + i), hipN: 10 + 6 * Math.sin(f * 0.04 + i), kneeN: 14, hipF: -4, kneeF: 8, shN: 30 + 10 * Math.sin(f * 0.03 + i), elN: 30, shF: -14, elF: 14});
const floaterAt = (f: number, x: number, z: number, i: number, sd: number): Fig => {
  const R = row(z); const bob = Math.sin(f * 0.09 + i * 1.3) * 3;
  const s: Fig = {key: `f${z}-${i}`, z, x, gy: R.gy + 10 + bob, h: R.h, face: 1, rot: -90, pose: floatP(f, i + sd), col: R.col, blur: fblur(f, z), acc: {buds: 1}};
  if (x > WF) { // over the edge
    const v = V0 * mixN(1, 0.7, z / 4); const t = (x - WF) / v; const yy = R.gy - 20 + 0.62 * t * t;
    Object.assign(s, {x: WF + (x - WF) * 0.55, hy: yy, rot: -90 + t * 4.5, pose: P({lean: 0, head: 20, shN: 150 + 30 * Math.sin(t * 0.3), elN: 20, shF: 120, hipN: 30, kneeN: 40, hipF: -10, kneeF: 30}), mblur: Math.min(12, t * 0.3), op: clamp(1 - (yy - R.gy) / 650), refl: false});
  }
  return s;
};

const hero = (f: number): Fig => {
  const glow = f < EV5.buds + 2 ? 0 : seg(f, EV5.buds + 2, EV5.buds + 22) * (f > EV5.rock && f < EV5.climb ? 1 + 0.2 * Math.sin(f * 0.8) : 1);
  const s: Fig = {key: 'H', z: 0, x: 250 + f * V0, gy: R0.gy + 10 + Math.sin(f * 0.09) * 3, h: R0.h, face: 1, rot: -90, pose: floatP(f, 0), col: '#f3f3f3', glow, blur: fblur(f, 0), acc: {buds: f < EV5.buds ? 1 : 0}};
  if (f < EV5.sit) {
    if (f >= 52) s.pose = kp(f, [[52, floatP(f, 0)], [60, P({lean: 0, head: 10, shN: 165, elN: 140, shF: 160, elF: 140, hipN: 10, kneeN: 14})], [EV5.buds, P({lean: 0, head: 0, shN: 120, elN: 30, shF: 115, elF: 30})], [EV5.sit, P({head: -10, shN: 80, elN: 20, shF: 60, elF: 20})]]);
    return s;
  }
  if (f < EV5.swim) { // sits up in the water, looks at the falls
    s.x = 250 + f * V0; s.rot = kv(f, [[EV5.sit, -90], [EV5.swim, -25]]); s.gy = R0.gy + 34;
    s.pose = P({lean: 0, head: kv(f, [[EV5.sit, -10], [80, -30]]), hipN: 80, kneeN: 20, hipF: 75, kneeF: 30, shN: 40, elN: 20, shF: -30, elF: 20}); return s;
  }
  if (f < EV5.rock) { // swims upstream: holds, gets bumped, slides toward the edge
    s.face = -1; s.rot = -90; s.gy = R0.gy + 16 + Math.sin(f * 0.4) * 4;
    s.x = kv(f, [[EV5.swim, 250 + EV5.swim * V0], [112, 452], [EV5.bump, 446], [166, 610], [EV5.rock, 700]], (x) => x < 0 ? 0 : x > 1 ? 1 : x);
    if (f >= EV5.bump && f < 166) s.x = mixN(446, 610, eout(seg(f, EV5.bump, 166, lin)));
    if (f >= 166) s.x = mixN(610, 700, seg(f, 166, EV5.rock, lin));
    const a = f * 13; const panic = f > EV5.bump ? 1.4 : 1;
    s.pose = P({lean: 0, head: -20, shN: (a * panic) % 360, elN: 25, shF: (a * panic + 180) % 360, elF: 25, hipN: 8 + 14 * Math.sin(f * 0.9), kneeN: 18, hipF: 8 - 14 * Math.sin(f * 0.9), kneeF: 18});
    return s;
  }
  if (f < EV5.climb) { // slammed into the rock, clinging, half under water
    const tr = Math.sin(f * 2.2) * 2.5; s.face = 1; s.rot = 0; s.x = 694 + tr; s.gy = R0.gy + 70; s.hy = R0.gy - 46;
    s.pose = P({lean: 18, head: -10, hipN: 30 + 10 * Math.sin(f * 0.7), kneeN: 40, hipF: -10, kneeF: 30});
    s.pose = ikArm(s, true, [ROCK[0] - 6, ROCK[1] + 6]); s.pose = ikArm({...s}, false, [ROCK[0] - 30, ROCK[1] + 14]);
    s.refl = false; return s;
  }
  // climbs onto the rock and stands on it
  s.face = 1; s.rot = 0; s.refl = false;
  if (f < EV5.stand) {
    const t = seg(f, EV5.climb, EV5.stand); s.x = mixN(694, ROCK[0], t);
    s.gy = ROCK[1]; s.hy = mixN(R0.gy - 46, ROCK[1] - 70, t);
    s.pose = kp(f, [[EV5.climb, P({lean: 18, hipN: 30, kneeN: 40})], [246, P({lean: 60, head: -10, hipN: 100, kneeN: 130, hipF: 20, kneeF: 40, shN: 60, shF: 70})], [EV5.stand, P({lean: 40, head: -10, hipN: 90, kneeN: 120, hipF: 80, kneeF: 120, shN: 40, shF: 30})]]);
    return s;
  }
  s.x = ROCK[0]; s.gy = ROCK[1];
  s.pose = kp(f, [[EV5.stand, P({lean: 40, head: -10, hipN: 90, kneeN: 120, hipF: 80, kneeF: 120, shN: 40, shF: 30})], [284, P({lean: 4, head: 6})], [EV5.reach - 4, P({lean: 4, head: 10})], [316, P({lean: 26, head: 30, hipN: 8, kneeN: 20, hipF: -20, kneeF: 10, shF: -20})], [EV5.gone + 6, P({lean: 30, head: 40, hipN: 8, kneeN: 20, hipF: -20, kneeF: 10})], [356, P({lean: 8, head: 30})]]);
  if (f >= EV5.reach - 4) s.face = f < 302 ? 1 : -1;
  return s;
};

export const Reel5: React.FC = () => {
  const f = useCurrentFrame();
  let H = hero(f);
  const figs: Fig[] = [];
  // background rows: endless drift, wrap-around
  const rows: [number, number[]][] = [[1, [-40, 380, 760]], [2, [170, 560, 930]], [3, [-20, 340, 700]], [4, [150, 520, 880]]];
  rows.forEach(([z, xs]) => xs.forEach((x0, i) => {
    const v = V0 * mixN(1, 0.7, z / 4); const span = WF + 600; const x = ((x0 + v * f) % span + span) % span - 200;
    figs.push(floaterAt(f, x, z, i, z * 7));
  }));
  // front row: the one who goes over on frame 1, the one who knocks him, one who passes later
  [[700, 0], [560, 1], [-120, 3]].forEach(([x0, i]) => figs.push(floaterAt(f, x0 + V0 * f, 0, i, 1)));
  // F1: knocks him at the bump, then drifts past the rock (his reach) and over the edge
  const f1x = 70 + V0 * f + (f > EV5.bump - 6 && f < EV5.bump + 10 ? Math.sin((f - EV5.bump + 6) / 16 * Math.PI) * 14 : 0);
  const F1 = floaterAt(f, f1x, 0, 2, 3); F1.key = 'F1';
  if (f > 250 && F1.x < WF) { F1.gy = R0.gy + 12; } // passes in front of the rock
  figs.push(F1);
  if (f >= EV5.reach && f < EV5.gone + 6) { const tgt = place(F1).hN; const sh = place(H).sh; const r = seg(f, EV5.reach, 312) ; H = {...H, pose: ikArm(H, true, [mixN(sh[0] + 40, tgt[0], r * 0.85), mixN(sh[1] + 80, Math.min(tgt[1], sh[1] + 260), r * 0.85)])}; }
  figs.push(H);
  // pulled-out earbuds: float, drift and sink
  let buds: React.ReactNode = null;
  if (f >= EV5.buds) { const t = f - EV5.buds; const x0 = 250 + EV5.buds * V0 - 120; buds = <g opacity={clamp(1 - (t - 40) / 30)}>{[0, 1].map((k) => <circle key={k} cx={x0 + k * 22 + t * V0} cy={Math.min(R0.gy + 6, R0.gy - 120 + t * t * 0.4) + Math.sin(t * 0.3 + k) * 2} r={9} fill={RED} />)}</g>; }
  const hp = place(H).hip;
  return (
    <Frame f={f} dur={DUR5} lines={[{text: 'DRIFTING FEELS LIKE REST.', at: EV5.l1}, {text: 'UNTIL YOU HEAR THE WATERFALL.', at: EV5.l2}]}>
      <Falls f={f} />
      <Floor x1={WF} jagR />
      <River f={f} />
      <Rock />
      <Pool x={hp[0]} y={f >= EV5.climb ? ROCK[1] : R0.gy} w={150} o={H.glow ?? 0} lime />
      <Crowd figs={figs} f={f} reflO={0.14} />
      <WaterLines f={f} />
      {buds}
    </Frame>
  );
};

const River: React.FC<{f: number}> = ({f}) => (
  <g>{Array.from({length: 34}, (_, i) => {
    const z = (i % 5); const R = row(z); const v = V0 * mixN(1, 0.7, z / 4) * 1.3; const y = R.gy + 26 - z * 2 + rnd(i) * 30 - 15;
    const len = 40 + rnd(i + 9) * 90; const span = WF + 200; const x = ((rnd(i + 3) * span + v * f) % span) - 100;
    return x < WF - len ? <line key={i} x1={x} y1={y} x2={x + len} y2={y} stroke="#8a8a8a" strokeWidth={2} opacity={0.18 - z * 0.02} strokeLinecap="round" /> : null;
  })}</g>
);
// water lines in front of the floaters so they sit IN the river
const WaterLines: React.FC<{f: number}> = ({f}) => (
  <g>
    <defs><linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1d1d1d" stopOpacity="0" /><stop offset="35%" stopColor="#1d1d1d" stopOpacity="0.8" /><stop offset="100%" stopColor="#1d1d1d" stopOpacity="0" /></linearGradient></defs>
    {[0, 1, 2, 3, 4].map((z) => { const R = row(z); return <rect key={z} x={-200} y={R.gy + 10 + (z === 0 ? 8 : 0)} width={WF + 200} height={z === 0 ? 40 : 26} fill="url(#wl)" />; })}
    {[0, 1, 2].map((z) => { const R = row(z); return <path key={'w' + z} d={Array.from({length: 24}, (_, k) => `${k ? 'L' : 'M'}${-200 + k * 44} ${R.gy + 16 + (z === 0 ? 8 : 0) + Math.sin(k * 1.3 + f * 0.25 * (1 - z * 0.2)) * 2}`).join(' ')} stroke="#5a5a5a" strokeWidth={2} fill="none" opacity={0.6 - z * 0.15} clipPath="url(#riverClip)" />; })}
    <clipPath id="riverClip"><rect x={-200} y={0} width={WF + 200} height={1920} /></clipPath>
  </g>
);
const Rock: React.FC = () => (
  <g>
    <path d={`M${ROCK[0] - 64} ${R0.gy + 40} L ${ROCK[0] - 52} ${ROCK[1] + 30} L ${ROCK[0] - 24} ${ROCK[1] + 2} L ${ROCK[0] + 30} ${ROCK[1] - 4} L ${ROCK[0] + 48} ${ROCK[1] + 26} L ${ROCK[0] + 52} ${R0.gy + 40} Z`} fill="#2b2b2b" stroke="#4d4d4d" strokeWidth={2} />
    <path d={`M${ROCK[0] - 24} ${ROCK[1] + 2} L ${ROCK[0] + 30} ${ROCK[1] - 4}`} stroke="#888" strokeWidth={2} />
  </g>
);
const Falls: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect x={WF} y={790} width={600} height={1200} fill="url(#fallG)" />
    <defs><linearGradient id="fallG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#1e1e1e" /><stop offset="40%" stopColor="#0e0e0e" /><stop offset="100%" stopColor="#000" /></linearGradient></defs>
    {Array.from({length: 90}, (_, i) => {
      const x = WF + 6 + rnd(i) * 260; const len = 80 + rnd(i + 5) * 220; const sp = 22 + rnd(i + 2) * 14; const span = 1300; const y = ((rnd(i + 7) * span + f * sp) % span) + 780;
      return <line key={i} x1={x + (y - 780) * 0.05} y1={y} x2={x + (y + len - 780) * 0.05} y2={y + len} stroke="#e6e6e6" strokeWidth={2 + rnd(i + 1) * 3} opacity={(0.14 + rnd(i + 4) * 0.26) * clamp(1 - (x - WF) / 320)} strokeLinecap="round" />;
    })}
    <ellipse cx={WF + 160} cy={1820} rx={320} ry={120} fill="#fff" opacity={0.08} filter="url(#soft)" />
    <path d={path(jag(WF, 800, 1318, 41, 8, 26))} stroke="#3a3a3a" strokeWidth={2} fill="none" />
    <rect x={WF - 6} y={820} width={26} height={490} fill="#ffffff" opacity={0.22} filter="url(#bl12)" />
    {Array.from({length: 5}, (_, z) => <ellipse key={z} cx={WF + 8} cy={row(z).gy + 22} rx={26 - z * 3} ry={9} fill="#fff" opacity={0.35 - z * 0.05} filter="url(#bl6)" />)}
  </g>
);
