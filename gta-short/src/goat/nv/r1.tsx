// Reel 1 · THE BUCKET (betrayal). A pit full of red-collared people. Anyone who climbs is pulled back by the people below.
// Frame 1 hook: a climber already on the wall gets yanked down. The hero rips off his collar, glows, climbs, gets his fingers on the
// lip… and a hanging chain of the people he loves drags him back in. They put the collar back on him. The glow dies. Loop.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, row, P, kp, kv, walk, run, seg, sm, eout, ein, ikArm, restHip, place, mixN, jag, path, Pool, RED, W, V, Pose, clamp, rnd} from './kit';

export const DUR1 = 375;
const WALL = 770, LIP = 560;
export const EV1 = {c0yank: 22, c0land: 44, rip: 64, l1: 76, run: 92, jump: 112, grabA: 165, grabB: 195, grabC: 212, lip: 205, l2: 222, yank: 228, land: 252, collarOn: 300, glowOff: 300, climb2: 318};

const R0 = row(0), R1 = row(1), R2 = row(2), R3 = row(3);
const idle = (f: number, i: number, up = -18): Pose => P({head: up + 5 * Math.sin(f * 0.045 + i * 1.7), lean: 2 + 2 * Math.sin(f * 0.03 + i), shN: 6 + 5 * Math.sin(f * 0.05 + i), shF: -6 + 4 * Math.sin(f * 0.04 + i * 2)});
const climbPose = (c: number, o: Partial<Pose> = {}): Pose => {
  const a = c * 2 * Math.PI, s = Math.sin(a);
  return P({lean: 10, head: -25, shN: 168 + 14 * s, elN: 12 + 10 * Math.max(0, -s), shF: 168 - 14 * s, elF: 12 + 10 * Math.max(0, s), hipN: 62 + 26 * s, kneeN: 95 + 15 * s, hipF: 62 - 26 * s, kneeF: 95 - 15 * s, ...o});
};
const lying = (o: Partial<Pose> = {}): Pose => P({lean: 0, head: 6, hipN: 10, kneeN: 30, hipF: -6, kneeF: 8, shN: 40, elN: 20, shF: -20, elF: 10, ...o});

const hero = (f: number): Fig => {
  const base: Fig = {key: 'H', z: 0, x: 360, gy: R0.gy, h: R0.h, face: 1, pose: idle(f, 0), col: '#f2f2f2'};
  const glow = f < EV1.rip ? 0 : f < EV1.glowOff ? seg(f, EV1.rip, EV1.rip + 20) * (1 + 0.15 * Math.sin(f * 0.4) * seg(f, 205, 215)) : 1 - seg(f, EV1.glowOff, EV1.glowOff + 22);
  const acc = {collar: f < EV1.rip + 1 || f >= EV1.collarOn ? 1 : 0};
  let s: Fig = {...base, glow, acc};
  if (f < 92) {
    s.pose = kp(f, [[0, idle(f, 0, -22)], [54, idle(f, 0, -22)], [60, P({head: 8, shN: 130, elN: 120, shF: 125, elF: 125, lean: 4})], [64, P({head: 10, shN: 140, elN: 110, shF: 135, elF: 115, lean: 6})],
      [70, P({head: -12, shN: 70, elN: 10, shF: -60, elF: 10, lean: -8, hipN: 10, kneeN: 14})], [80, P({head: -5, shN: 20, elN: 20, shF: -10, elF: 15, lean: 0})], [88, P({head: -30, lean: 2})]]);
  } else if (f < EV1.jump) {
    const t = seg(f, 92, EV1.jump, (x) => x); s.x = mixN(360, 650, sm(t) * 0.3 + t * 0.7); s.pose = run((f - 92) / 13, 1, {head: -20});
  } else if (f < 124) {
    const t = seg(f, EV1.jump, 124, eout); s.x = mixN(650, 722, t); s.hy = mixN(restHip({...s, pose: run(1.5)}), 1000, t) - Math.sin(t * Math.PI) * 30;
    s.pose = kp(f, [[EV1.jump, run(1.5)], [118, P({lean: 18, head: -30, shN: 175, shF: 160, hipN: 50, kneeN: 30, hipF: -10, kneeF: 70})], [124, climbPose(0)]]);
  } else if (f < EV1.yank) {
    // climb slows as the chain grows: free → one hanger → two → three
    const hy = kv(f, [[124, 1000], [165, 905], [195, 855], [205, 812], [EV1.yank, 806]], (x) => x);
    const c = kv(f, [[124, 0], [165, 1.6], [195, 2.3], [205, 2.6]], (x) => x);
    const tr = f > 205 ? Math.sin(f * 2.1) * 3 : 0;
    s.x = 722 + tr * 0.5; s.hy = hy + tr; s.pose = climbPose(c);
    if (f >= 198) { const reach = seg(f, 198, 206); s.pose = ikArm({...s}, true, [mixN(place(s).hN[0], WALL + 26, reach), mixN(place(s).hN[1], LIP + 4, reach)]); }
    if (f > 214) s.pose = {...s.pose, head: -40, hipF: 20 + 8 * Math.sin(f * 1.3), kneeF: 50};
  } else if (f < EV1.land) {
    const t = (f - EV1.yank) / (EV1.land - EV1.yank);
    const ly: Fig = {...s, x: 640, rot: -95, pose: lying()};
    s.x = mixN(722, 640, eout(t)); s.rot = -95 * sm(t); s.pose = kp(f, [[EV1.yank, climbPose(2.6, {shN: 175})], [238, P({lean: -10, shN: 160, shF: 140, hipN: 40, kneeN: 60, hipF: 10, kneeF: 30, head: -20})], [EV1.land, lying()]]);
    s.hy = Math.min(806 + 820 * ein(t), restHip(ly));
  } else {
    const sitT = seg(f, 322, 352), upT = seg(f, 352, 372);
    const bounce = f < 262 ? Math.sin((f - EV1.land) / 10 * Math.PI) * 10 * (1 - (f - EV1.land) / 10) : 0;
    s.x = 640; s.rot = mixN(-95, 0, sitT * 0.8 + upT * 0.2);
    s.pose = kp(f, [[EV1.land, lying()], [322, lying({head: 0})], [352, P({lean: 30, head: 30, hipN: 85, kneeN: 95, hipF: 80, kneeF: 100, shN: 30, elN: 40, shF: 20, elF: 30})], [372, P({lean: 10, head: 25, hipN: 30, kneeN: 50, hipF: 20, kneeF: 40})]]);
    s.hy = undefined; s.gy = R0.gy + 2 - bounce;
  }
  return s;
};

// A: hangs off the hero's ankle
const chainA = (f: number, H: Fig): Fig => {
  let s: Fig = {key: 'A', z: 0, x: 560, gy: R0.gy, h: R0.h, face: 1, pose: idle(f, 3), col: R0.col, acc: {collar: 1}};
  if (f >= 140 && f < 160) { s.x = mixN(560, 700, seg(f, 140, 160, (x) => x)); s.pose = walk((f - 140) / 18, 1.1, {head: -30}); }
  else if (f >= 160 && f < EV1.yank) {
    s.x = 700; const foot = place(H).fN; const stand = restHip({...s, pose: P({head: -35})});
    const reachT = seg(f, 160, EV1.grabA);
    const hang = foot[1] + 0.62 * s.h; // hip y needed to hold the foot with straight arms
    if (f >= EV1.grabA && hang < stand) { s.hy = hang; s.x = foot[0] - 8; s.pose = P({lean: 4, head: -40, hipN: 15 + 20 * Math.sin(f * 0.5), kneeN: 30 + 20 * Math.sin(f * 0.5 + 1), hipF: -10 + 20 * Math.sin(f * 0.5 + 2), kneeF: 40}); }
    else s.pose = P({head: -35, lean: 6});
    const tgt: V = [mixN(place(s).sh[0] + 30, foot[0] - 4, reachT), mixN(place(s).sh[1] - 60, foot[1], reachT)];
    s.pose = ikArm(s, true, tgt); s.pose = ikArm(s, false, [tgt[0] - 6, tgt[1] + 6]);
    s.refl = s.hy === undefined;
  } else if (f >= EV1.yank) {
    const t = seg(f, EV1.yank, 248);
    s.x = mixN(700, 540, eout(t)); s.rot = -92 * t; s.pose = kp(f, [[EV1.yank, P({shN: 175, shF: 170, head: -30})], [248, lying({shN: 150, shF: 120})]]);
    s.gy = R0.gy; if (t < 1) s.hy = mixN(restHip({...s, rot: 0, pose: P()}) - 40, restHip(s), ein(t));
    if (f > 300) { const u = seg(f, 300, 330); s.rot = mixN(-92, 0, u); s.pose = lerpLying(u); s.hy = undefined; }
  }
  return s;
};
const lerpLying = (u: number) => kp(u * 10, [[0, lying({shN: 150, shF: 120})], [5, P({lean: 30, hipN: 85, kneeN: 95, hipF: 80, kneeF: 100})], [10, idle(0, 3, -20)]]);

// B: grabs A around the waist and leans back
const chainB = (f: number, A: Fig): Fig => {
  let s: Fig = {key: 'B', z: 0, x: 90, gy: R0.gy, h: R0.h, face: 1, pose: idle(f, 5), col: R0.col, acc: {collar: 1}};
  if (f >= 172 && f < EV1.grabB) { s.x = mixN(90, 600, seg(f, 172, EV1.grabB, (x) => x)); s.pose = run((f - 172) / 12, 0.9, {head: -25}); }
  else if (f >= EV1.grabB && f < EV1.yank) {
    s.x = 606; const lean = kv(f, [[EV1.grabB, 0], [215, -14], [EV1.yank, -22]]);
    s.pose = P({lean, head: -30, hipN: 30, kneeN: 30, hipF: -25, kneeF: 10});
    const ah = place(A).hip; s.pose = ikArm(s, true, [ah[0] - 4, ah[1] + 8]); s.pose = ikArm(s, false, [ah[0] - 14, ah[1] - 4]);
  } else if (f >= EV1.yank) {
    const t = seg(f, EV1.yank, 246); s.x = mixN(606, 470, eout(t)); s.rot = -18 * sm(t) * (1 - seg(f, 296, 326));
    s.pose = kp(f, [[EV1.yank, P({lean: -22, shN: 90, shF: 80})], [246, P({lean: -10, head: 15, hipN: 88, kneeN: 70, hipF: 80, kneeF: 90, shN: -30, elN: 20, shF: -40, elF: 20})], [296, P({lean: 0, head: 25, hipN: 88, kneeN: 70, hipF: 80, kneeF: 90, shN: 10, shF: -10})], [326, idle(f, 5, 10)]]);
  }
  return s;
};
// C (second row): grabs B
const chainC = (f: number, B: Fig): Fig => {
  let s: Fig = {key: 'C', z: 1, x: 380, gy: R1.gy, h: R1.h, face: 1, pose: idle(f, 7), col: R1.col, blur: R1.blur, acc: {collar: 1}};
  if (f >= 198 && f < EV1.grabC) { s.x = mixN(380, 500, seg(f, 198, EV1.grabC, (x) => x)); s.pose = run((f - 198) / 12, 0.8, {head: -10}); }
  else if (f >= EV1.grabC && f < EV1.yank + 4) {
    s.x = 500; s.pose = P({lean: kv(f, [[EV1.grabC, 0], [EV1.yank, -20]]), head: -20, hipN: 28, kneeN: 30, hipF: -25, kneeF: 10});
    const bh = place(B).hip; s.pose = ikArm(s, true, [bh[0] - 10, bh[1] - 8]); s.pose = ikArm(s, false, [bh[0] - 20, bh[1] - 16]);
  } else if (f >= EV1.yank + 4) {
    const t = seg(f, EV1.yank + 4, 250); s.x = mixN(500, 430, eout(t)); s.pose = kp(f, [[EV1.yank + 4, P({lean: -20, shN: 80, shF: 70})], [244, P({lean: -16, hipN: 30, kneeN: 30, hipF: -30, kneeF: 20, shN: -20, shF: -30})], [290, idle(f, 7, 10)]]);
  }
  return s;
};

// D: picks the collar up off the floor and puts it back on him
const COL_FLOOR: V = [452, R0.gy - 4];
const giverD = (f: number, H: Fig): {s: Fig; hand?: V} => {
  let s: Fig = {key: 'D', z: 0, x: 200, gy: R0.gy, h: R0.h, face: 1, pose: idle(f, 9), col: R0.col, acc: {collar: 1}};
  if (f >= 255 && f < 272) { s.x = mixN(200, 400, seg(f, 255, 272, (x) => x)); s.pose = walk((f - 255) / 17, 1, {head: 10}); return {s}; }
  if (f >= 272 && f < 284) { s.x = 400; s.pose = kp(f, [[272, P({head: 10})], [279, P({lean: 62, head: 10, hipN: 30, kneeN: 40, hipF: -10, kneeF: 20})], [284, P({lean: 40, head: 10, hipN: 20, kneeN: 30})]]); s.pose = ikArm(s, true, f < 279 ? mixN2(place(s).hN, COL_FLOOR, seg(f, 272, 279)) : place(s).hN); return {s, hand: f >= 279 ? place(s).hN : undefined}; }
  if (f >= 284) {
    const neck = place(H).neck; const t = seg(f, 284, 298);
    s.x = mixN(400, 418, t); s.pose = kp(f, [[284, P({lean: 40, head: 10})], [298, P({lean: 55, head: 20, hipN: 70, kneeN: 120, hipF: 60, kneeF: 110})], [340, P({lean: 50, head: 25, hipN: 70, kneeN: 120, hipF: 60, kneeF: 110})], [372, P({lean: 8, head: 10})]]);
    const tgt = f < 300 ? mixN2([place(s).sh[0] + 60, place(s).sh[1] + 30], neck, seg(f, 288, 300)) : [neck[0] - 6, neck[1] + 4] as V;
    s.pose = ikArm(s, true, f < 330 ? tgt : mixN2(tgt, [place(s).sh[0] + 30, place(s).sh[1] + 80], seg(f, 330, 350)));
    return {s, hand: f < 300 ? place(s).hN : undefined};
  }
  return {s};
};
const mixN2 = (a: V, b: V, t: number): V => [mixN(a[0], b[0], t), mixN(a[1], b[1], t)];

// status quo climber + the grabber below him (second row)
const climber0 = (f: number): Fig[] => {
  const C: Fig = {key: 'c0', z: 1, x: 728, gy: R1.gy, h: R1.h, face: 1, pose: climbPose(f / 30), col: R1.col, blur: R1.blur, acc: {collar: 1}};
  const G: Fig = {key: 'g1', z: 1, x: 686, gy: R1.gy, h: R1.h, face: 1, pose: P({head: -40}), col: R1.col, blur: R1.blur, acc: {collar: 1}};
  if (f < EV1.c0yank) { C.hy = 905 - f * 0.6; C.pose = climbPose(f / 22); C.pose = {...C.pose, hipN: 20 + 15 * Math.sin(f * 0.7), kneeN: 40}; const ft = place(C).fN; G.pose = ikArm(G, true, ft); G.pose = ikArm({...G}, false, [ft[0] - 4, ft[1] + 6]); G.pose = {...G.pose, lean: -6 - f * 0.4}; }
  else if (f < EV1.c0land) {
    const t = seg(f, EV1.c0yank, EV1.c0land, (x) => x); C.x = mixN(728, 600, eout(t)); C.rot = -95 * sm(t); C.pose = kp(f, [[EV1.c0yank, climbPose(1)], [EV1.c0land, lying()]]);
    C.hy = Math.min(892 + 700 * ein(t), restHip({...C, x: 600, rot: -95, pose: lying()})); G.x = mixN(686, 650, eout(t)); G.pose = P({lean: -18 * (1 - t), head: -10, shN: 60 * (1 - t), shF: 50 * (1 - t)});
  } else {
    const u = seg(f, 90, 130); C.x = 600; C.rot = mixN(-95, 0, u); C.pose = lerpLying(u); G.x = 650; G.pose = idle(f, 11, -10);
  }
  return [C, G];
};
// the next climber at the back starts up the wall as the reel loops
const climber2 = (f: number): Fig | null => {
  if (f < EV1.climb2) return null; const t = seg(f, EV1.climb2, DUR1, (x) => x);
  const s: Fig = {key: 'c2', z: 2, x: mixN(560, 734, Math.min(1, t * 2.2)), gy: R2.gy, h: R2.h, face: 1, pose: walk(f / 16, 1, {head: -25}), col: R2.col, blur: R2.blur, acc: {collar: 1}};
  if (t > 0.45) { s.x = 734; s.hy = mixN(restHip(s) - 30, 930, (t - 0.45) / 0.55); s.pose = climbPose((f - 300) / 24); s.refl = false; }
  return s;
};

const crowdBack = (f: number, H: Fig): Fig[] => {
  const out: Fig[] = [];
  const watch = (i: number) => f > 150 && f < 240 ? -38 : -18 + (i % 3) * 4;
  const reachUp = (i: number) => (f > 175 && f < 232 && i % 2 === 0) ? seg(f, 175 + i * 2, 190 + i * 2) : 0;
  const rows: [typeof R1, number[]][] = [[R1, [40, 200]], [R2, [0, 150, 300, 450, 620]], [R3, [70, 210, 350, 490, 630]], [row(4), [20, 140, 260, 380, 500, 610, 700]]];
  rows.forEach(([R, xs], ri) => xs.forEach((x, i) => {
    const k = ri * 10 + i; const p = idle(f, k, watch(k)); const r = reachUp(k);
    if (r) { p.shN = mixN(p.shN, 165, r); p.elN = mixN(p.elN, 10, r); }
    out.push({key: `b${k}`, z: R.z, x: x + (H.x > 600 && f > 150 ? 6 : 0), gy: R.gy, h: R.h, face: (k % 4 === 3 && f < 150) ? -1 : 1, pose: p, col: R.col, blur: R.blur, acc: {collar: 1}});
  }));
  return out;
};

const Wall: React.FC = () => {
  const j = jag(WALL, LIP, 1990, 21, 7, 24);
  return (
    <g>
      <defs>
        <linearGradient id="wallG" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#2a2a2a" /><stop offset="35%" stopColor="#1a1a1a" /><stop offset="100%" stopColor="#0c0c0c" /></linearGradient>
        <radialGradient id="sky" cx="0.5" cy="1" r="0.8"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" /><stop offset="100%" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
        <linearGradient id="litTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.10" /><stop offset="100%" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
        <linearGradient id="shaft" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.09" /><stop offset="100%" stopColor="#ffffff" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx={WALL + 260} cy={LIP - 30} rx={460} ry={150} fill="#ffffff" opacity={0.13} filter="url(#soft)" />
      <path d={`M${WALL + 30} ${LIP} L ${WALL + 330} ${LIP} L ${WALL + 120} ${LIP + 700} L ${WALL - 200} ${LIP + 700} Z`} fill="url(#shaft)" />
      <path d={path([[1400, LIP], [WALL + 8, LIP], ...j, [1400, 1990]], true)} fill="url(#wallG)" />
      <rect x={WALL + 4} y={LIP} width={640} height={340} fill="url(#litTop)" />
      <path d={path(j)} stroke="#5b5b5b" strokeWidth={2} fill="none" opacity={0.7} />
      <line x1={WALL + 6} y1={LIP} x2={1400} y2={LIP} stroke="#d8d8d8" strokeWidth={3} />
      {Array.from({length: 9}, (_, i) => <path key={i} d={`M${WALL + 6} ${LIP + 90 + i * 85 + rnd(i) * 30} l ${18 + rnd(i + 3) * 30} ${8}`} stroke="#333" strokeWidth={3} />)}
    </g>
  );
};

export const Reel1: React.FC = () => {
  const f = useCurrentFrame();
  const H = hero(f); const A = chainA(f, H); const B = chainB(f, A); const C = chainC(f, B); const {s: D, hand} = giverD(f, H);
  const figs: Fig[] = [...crowdBack(f, H), ...climber0(f), A, B, C, D, H];
  const c2 = climber2(f); if (c2) figs.push(c2);
  // the collar: on his neck → flung → floor → D's hand → back on his neck
  let collar: React.ReactNode = null;
  if (f > EV1.rip && f < EV1.collarOn) {
    let p: V = COL_FLOOR, flat = 1, rot = 0;
    if (f < 84) { const t = (f - EV1.rip) / (84 - EV1.rip); const n0 = [436, 990]; p = [mixN(n0[0], COL_FLOOR[0], t), mixN(n0[1], COL_FLOOR[1], t * t) - Math.sin(t * Math.PI) * 70]; flat = mixN(0.5, 1, t); rot = t * 540; }
    else if (hand) { p = hand; flat = 0.6; rot = 20; }
    collar = <ellipse cx={p[0]} cy={p[1]} rx={19} ry={19 * (1 - flat * 0.72)} transform={`rotate(${rot} ${p[0]} ${p[1]})`} fill="none" stroke={RED} strokeWidth={7} />;
  }
  const camY = kv(f, [[118, 0], [205, 175], [EV1.yank, 185], [EV1.land, 0]], (x) => x < 0 ? 0 : x);
  const shake = f >= EV1.land && f < EV1.land + 8 ? Math.sin(f * 3) * 6 * (1 - (f - EV1.land) / 8) : 0;
  const hp = place(H).hip;
  return (
    <Frame f={f} dur={DUR1} cam={{y: camY + shake}} lines={[{text: 'NOT EVERYONE WANTS YOU OUT.', at: EV1.l1}, {text: 'SOME NEED YOU STUCK WITH THEM.', at: EV1.l2}]}>
      <Floor x1={WALL} />
      <Wall />
      <Pool x={hp[0]} y={R0.gy} w={170} o={(H.glow ?? 0) * clamp(1 - (R0.gy - hp[1] - 150) / 400)} lime />
      <Crowd figs={figs} f={f} />
      {collar}
    </Frame>
  );
};
