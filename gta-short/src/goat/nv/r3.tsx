// Reel 3 · THE WHEEL (hope). A giant hamster wheel full of runners wearing red badges. Frame 1 hook: a runner trips and the
// wheel carries him up and drops him; he gets up and runs again. The hero tears off his badge (it rides the wheel forever),
// stops running, is thrown out, gets up, reaches back in and pulls ONE runner free against the wheel's pull.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, FigView, P, kp, kv, run, walk, seg, sm, eout, ein, lin, ikArm, place, mixN, Pool, RED, V, Pose, hexMix} from './kit';

export const DUR3 = 375;
export const EV3 = {trip: 6, tripDrop: 48, tripLand: 64, rip: 58, l1: 76, stop: 80, out: 104, land: 124, up: 150, grab: 172, l2: 222, heave: 228, yland: 250, badgeOff: 252, help: 300, trip2: 348};
const C: V = [540, 850], R = 350, OM = 1.25; // wheel centre, inner radius, degrees per frame
const th = (f: number) => f * OM;
const FRONT_H = 250, BACK_H = 205, OUT_GY = 1290;

/** a runner standing on the inside of the rim at angle phi (deg from bottom, + = right) */
const onRim = (phi: number, h: number, pose: Pose, back = false): Fig => {
  const a = phi * Math.PI / 180; const cx = C[0] + (back ? 10 : 0), cy = C[1] + (back ? -8 : 0); const rr = back ? R - 6 : R;
  const px = cx + rr * Math.sin(a), py = cy + rr * Math.cos(a);
  return {x: px - Math.sin(a) * 0.46 * h, hy: py - Math.cos(a) * 0.46 * h, gy: py, rot: -phi, h, face: 1, pose, refl: false, z: back ? 2 : 0};
};
const runP = (f: number, i: number, o: Partial<Pose> = {}) => run(f / 13 + i * 0.37, 0.95, {lean: 14, head: -4, ...o});
const lyingP = (o: Partial<Pose> = {}): Pose => P({lean: 0, head: 8, hipN: 18, kneeN: 30, hipF: -4, kneeF: 14, shN: 60, elN: 30, shF: 10, elF: 10, ...o});

const hero = (f: number): {s: Fig; inside: boolean} => {
  const glow = f < EV3.rip + 6 ? 0 : seg(f, EV3.rip + 6, EV3.rip + 24);
  const acc = {badge: f < EV3.rip + 6 ? 1 : 0, badgeSwing: Math.sin(f * 0.5)};
  if (f < EV3.stop) {
    let pose = runP(f, 0);
    if (f >= EV3.rip - 6) pose = kp(f, [[EV3.rip - 6, runP(f, 0)], [EV3.rip, {...runP(f, 0), shN: 150, elN: 100, head: 10}], [EV3.rip + 6, {...runP(f, 0), shN: 200, elN: 10, head: -20}], [EV3.stop, {...runP(f, 0), head: -10}]]);
    return {s: {...onRim(0, FRONT_H, pose), key: 'H', col: '#f4f4f4', glow, acc}, inside: true};
  }
  if (f < EV3.out) { // stops running, the wheel carries him up the left side
    const phi = -(f - EV3.stop) * OM * 1.6;
    const pose = kp(f, [[EV3.stop, P({lean: 6, head: -10, hipN: 10, hipF: -10})], [92, P({lean: -10, head: 10, shN: 90, shF: 60, hipN: 30, kneeN: 30, hipF: -20})], [EV3.out, P({lean: -30, head: 20, shN: 140, shF: 120, hipN: 50, kneeN: 40, hipF: 20, kneeF: 30})]]);
    return {s: {...onRim(phi, FRONT_H, pose), key: 'H', col: '#f4f4f4', glow, acc: {}}, inside: true};
  }
  const start = onRim(-(EV3.out - EV3.stop) * OM * 1.6, FRONT_H, P());
  if (f < EV3.land) { // thrown out of the open side, toward camera
    const t = seg(f, EV3.out, EV3.land, lin); const h = mixN(FRONT_H, 290, t);
    const ly: Fig = {x: 330, gy: OUT_GY, h: 290, face: 1, rot: -90, pose: lyingP()};
    const landHip = place(ly).hip[1];
    return {s: {key: 'H', x: mixN(start.x, 330, eout(t)), hy: mixN(start.hy!, landHip, ein(t)) - Math.sin(t * Math.PI) * 60, gy: OUT_GY, h, face: 1, rot: mixN(start.rot!, -90, eout(t)) - 200 * (1 - t) * 0, pose: kp(f, [[EV3.out, P({lean: -30, shN: 140, shF: 120, hipN: 50, kneeN: 40})], [EV3.land, lyingP()]]), col: '#f4f4f4', glow, z: -1}, inside: false};
  }
  // on the floor outside the wheel
  let s: Fig = {key: 'H', x: 330, gy: OUT_GY, h: 290, face: 1, pose: lyingP(), col: '#f4f4f4', glow, z: -1};
  if (f < EV3.up) { const u = seg(f, 136, EV3.up); s.rot = mixN(-90, 0, u); s.pose = kp(f, [[EV3.land, lyingP()], [136, lyingP({head: -10})], [EV3.up, P({lean: 20, head: -20, hipN: 40, kneeN: 60, hipF: 10, kneeF: 30})]]); return {s, inside: false}; }
  if (f < EV3.grab) { s.x = mixN(330, 404, seg(f, 156, EV3.grab)); s.pose = f < 156 ? kp(f, [[EV3.up, P({lean: 20, head: -20, hipN: 40, kneeN: 60})], [156, P({head: -24})]]) : walk((f - 156) / 18, 0.7, {head: -20}); return {s, inside: false}; }
  if (f < EV3.heave) { // braced, sliding toward the wheel as it drags the runner
    s.x = kv(f, [[EV3.grab, 404], [EV3.heave, 446]], lin) + Math.sin(f * 2.3) * 2 * seg(f, 200, 228);
    s.pose = P({lean: kv(f, [[EV3.grab, -4], [195, -18], [EV3.heave, -26]]), head: -12, hipN: 36, kneeN: 34, hipF: -26, kneeF: 8});
    return {s, inside: false};
  }
  if (f < EV3.help) { const t = seg(f, EV3.heave, 244); s.x = mixN(446, 400, eout(t)); s.pose = kp(f, [[EV3.heave, P({lean: -30, hipN: 40, kneeN: 30, hipF: -20})], [244, P({lean: -16, head: 10, hipN: 84, kneeN: 80, hipF: 78, kneeF: 92, shN: -40, shF: -30})], [276, P({lean: -8, head: 4, hipN: 84, kneeN: 80, hipF: 78, kneeF: 92, shN: -30, shF: -20})], [EV3.help, P({lean: 8, head: 10})]]); return {s, inside: false}; }
  s.x = 400; s.face = -1; s.pose = kp(f, [[EV3.help, P({lean: 10, head: 16})], [330, P({lean: 4, head: 6})], [DUR3, P({lean: 2, head: 0})]]); return {s, inside: false};
};

// Y: the runner he saves
const saved = (f: number, H: Fig): {s: Fig; inside: boolean; badge?: V} => {
  const glow = f < EV3.badgeOff ? 0 : seg(f, EV3.badgeOff + 4, 290) * 0.8;
  if (f < EV3.heave) {
    const phi = f < EV3.grab ? -15 : kv(f, [[EV3.grab, -15], [200, -26], [EV3.heave, -36]], lin);
    let s: Fig = {...onRim(phi, FRONT_H, runP(f, 3)), key: 'Y', col: '#dedede', acc: {badge: 1, badgeSwing: Math.sin(f * 0.5 + 1)}};
    if (f >= EV3.grab - 6) {
      s.pose = {...runP(f, 3, {head: 20}), lean: kv(f, [[EV3.grab, 14], [EV3.heave, -10]])};
      const hh = place(H).sh; s.pose = ikArm(s, true, [hh[0] + 40, hh[1] + 60]);
    }
    return {s, inside: true};
  }
  const start = onRim(-36, FRONT_H, P()); const t = seg(f, EV3.heave, EV3.yland, lin);
  if (f < EV3.yland) {
    const sit: Fig = {x: 286, gy: OUT_GY - 6, h: 280, face: 1, pose: P({lean: -14, hipN: 84, kneeN: 80, hipF: 78, kneeF: 92, shN: -30, shF: -40})};
    return {s: {key: 'Y', x: mixN(start.x, 286, eout(t)), hy: mixN(start.hy!, place(sit).hip[1], ein(t)) - Math.sin(t * Math.PI) * 90, gy: OUT_GY, h: mixN(FRONT_H, 280, t), face: 1, rot: mixN(36, 0, t) + Math.sin(t * Math.PI) * -60, pose: kp(f, [[EV3.heave, P({lean: -10, shN: 100, shF: 150})], [EV3.yland, sit.pose]]), col: '#dedede', acc: {badge: 1, badgeSwing: 2 * Math.sin(f)}, z: -1}, inside: false};
  }
  const s: Fig = {key: 'Y', x: 286, gy: OUT_GY - 6, h: 280, face: 1, pose: P({lean: -14, head: 0, hipN: 84, kneeN: 80, hipF: 78, kneeF: 92, shN: -30, shF: -40}), col: hexMix('#dedede', '#ffffff', glow), glow, z: -1, acc: {badge: f < EV3.badgeOff ? 1 : 0}};
  if (f >= EV3.help) {
    s.pose = kp(f, [[EV3.help, s.pose], [316, P({lean: 30, head: -10, hipN: 60, kneeN: 70, hipF: 40, kneeF: 60})], [336, P({lean: 4, head: -4})], [DUR3, P({lean: 2, head: 8})]]);
    if (f < 330) { const hh = place(H).hN; s.pose = ikArm(s, true, hh); }
  } else s.pose = {...s.pose, head: kv(f, [[EV3.yland, 20], [270, -20], [EV3.help, -30]])};
  return {s, inside: false};
};
const heroReach = (f: number, H: Fig, Y: Fig): Fig => {
  if (f >= EV3.grab - 8 && f < EV3.heave + 4) { const yh = place(Y).hN; const r = seg(f, EV3.grab - 8, EV3.grab); const sh = place(H).sh; const tgt: V = [mixN(sh[0] + 60, yh[0], r), mixN(sh[1] + 40, yh[1], r)]; let p = ikArm(H, true, tgt); p = ikArm({...H, pose: p}, false, [tgt[0] - 8, tgt[1] + 10]); return {...H, pose: p}; }
  if (f >= EV3.help && f < 330) { const sh = place(H).sh; const r = seg(f, EV3.help, 306); const p = ikArm(H, true, [mixN(sh[0] - 40, sh[0] - 120, r), mixN(sh[1] + 140, sh[1] + 90, r)]); return {...H, pose: p}; }
  return H;
};

// T: the runner who trips (status quo + loop)
const tripper = (f: number): Fig => {
  const phiRun = 16; const base = (ff: number) => ({...onRim(phiRun, FRONT_H, runP(ff, 1)), key: 'T', col: '#c4c4c4', acc: {badge: 1, badgeSwing: Math.sin(ff * 0.5 + 2)}});
  const fall = (t0: number, ff: number) => {
    const u = ff - t0;
    if (u < 0) return base(ff);
    if (u < 42) { const phi = phiRun - u * OM * 2.6; return {...onRim(phi, FRONT_H, lyingP({shN: 150 + 20 * Math.sin(u), hipN: 40})), key: 'T', col: '#c4c4c4', rot: -phi - 90 + u * 3, acc: {badge: 1}}; }
    if (u < 58) { const t = (u - 42) / 16; const top = onRim(phiRun - 42 * OM * 2.6, FRONT_H, P()); const bot = onRim(-6, FRONT_H, P());
      return {...bot, x: mixN(top.x, bot.x, t), hy: mixN(top.hy!, bot.hy! + 60, t * t), rot: mixN(-30, -100, t), pose: lyingP({shN: 170}), key: 'T', col: '#c4c4c4', acc: {badge: 1}}; }
    if (u < 90) { const t = (u - 58) / 32; return {...onRim(-6 + t * 20, FRONT_H, kp(t, [[0, lyingP()], [0.5, P({lean: 40, hipN: 70, kneeN: 90, hipF: 60, kneeF: 100})], [1, runP(ff, 1)]])), rot: mixN(80, 0, sm(t)) + 6 - t * 20, key: 'T', col: '#c4c4c4', acc: {badge: 1}}; }
    return base(ff);
  };
  return f >= EV3.trip2 ? fall(EV3.trip2, f) : fall(EV3.trip, f);
};

const Wheel: React.FC<{f: number; layer: 'back' | 'front'}> = ({f, layer}) => {
  const t = th(f); const bc: V = [C[0] + 14, C[1] - 10];
  if (layer === 'back') return (
    <g>
      <path d={`M${C[0]} ${C[1]} L ${C[0] - 250} ${OUT_GY - 70} M${C[0]} ${C[1]} L ${C[0] + 250} ${OUT_GY - 70}`} stroke="#1c1c1c" strokeWidth={22} strokeLinecap="round" />
      <circle cx={bc[0]} cy={bc[1]} r={R + 14} fill="none" stroke="#2c2c2c" strokeWidth={9} />
      {Array.from({length: 8}, (_, i) => { const a = (i * 45 - t) * Math.PI / 180; return <line key={i} x1={bc[0]} y1={bc[1]} x2={bc[0] + (R + 12) * Math.sin(a)} y2={bc[1] + (R + 12) * Math.cos(a)} stroke="#262626" strokeWidth={7} />; })}
      {Array.from({length: 40}, (_, i) => { const a = (i * 9 - t) * Math.PI / 180; const s = Math.sin(a), c = Math.cos(a); return <line key={'r' + i} x1={bc[0] + (R + 14) * s} y1={bc[1] + (R + 14) * c} x2={C[0] + (R + 14) * s} y2={C[1] + (R + 14) * c} stroke="#3e3e3e" strokeWidth={5} strokeLinecap="round" />; })}
      <circle cx={bc[0]} cy={bc[1]} r={30} fill="#333" />
    </g>
  );
  return (
    <g>
      <circle cx={C[0]} cy={C[1]} r={R + 14} fill="none" stroke="#8f8f8f" strokeWidth={10} opacity={0.92} />
      {Array.from({length: 24}, (_, i) => { const a = (i * 15 - t) * Math.PI / 180; return <circle key={i} cx={C[0] + (R + 14) * Math.sin(a)} cy={C[1] + (R + 14) * Math.cos(a)} r={4} fill="#c8c8c8" />; })}
    </g>
  );
};

export const Reel3: React.FC = () => {
  const f = useCurrentFrame();
  const {s: H0, inside: hIn} = hero(f); const {s: Y0, inside: yIn} = saved(f, H0); const H = heroReach(f, H0, Y0);
  const T = tripper(f);
  const others: Fig[] = [];
  [-31].forEach((phi, i) => others.push({...onRim(phi, FRONT_H, runP(f, 5 + i)), key: `fr${i}`, col: '#bcbcbc', acc: {badge: 1, badgeSwing: Math.sin(f * 0.5 + i)}}));
  [31].forEach((phi, i) => others.push({...onRim(phi, FRONT_H, runP(f, 7 + i)), key: `fq${i}`, col: '#bcbcbc', acc: {badge: 1, badgeSwing: Math.sin(f * 0.5 + i + 3)}}));
  [-36, -14, 10, 32].forEach((phi, i) => others.push({...onRim(phi, BACK_H, runP(f, 11 + i), true), key: `bk${i}`, col: '#7a7a7a', blur: 1.2, acc: {badge: 1, badgeSwing: Math.sin(f * 0.5 + i * 2)}}));
  const inside = [...others, T, ...(hIn ? [H] : []), ...(yIn ? [Y0] : [])];
  const outside = [...(hIn ? [] : [H]), ...(yIn ? [] : [Y0])];
  // his badge: flung onto the rim, then rides the wheel round and round
  let badge: React.ReactNode = null;
  if (f >= EV3.rip + 6) {
    const land = EV3.rip + 18; let p: V, rot = 0;
    if (f < land) { const t = (f - EV3.rip - 6) / 12; const st = place(onRim(0, FRONT_H, runP(f, 0))).sh; const a0 = (40 + (land - EV3.rip - 6) * 0) * Math.PI / 180; const end: V = [C[0] + R * Math.sin(a0), C[1] + R * Math.cos(a0)]; p = [mixN(st[0], end[0], t), mixN(st[1], end[1], t) - Math.sin(t * Math.PI) * 120]; rot = t * 500; }
    else { const a = (40 - (f - land) * OM) * Math.PI / 180; p = [C[0] + (R + 4) * Math.sin(a), C[1] + (R + 4) * Math.cos(a)]; rot = -(40 - (f - land) * OM); }
    badge = <g transform={`translate(${p[0]} ${p[1]}) rotate(${rot}) scale(1.6)`}><rect x={-9} y={-12} width={18} height={23} rx={2} fill={RED} /><rect x={-6} y={-6} width={12} height={3} fill="#fff" opacity={0.8} /></g>;
  }
  let yBadge: React.ReactNode = null;
  if (f >= EV3.badgeOff) { const t = seg(f, EV3.badgeOff, 268, lin); const x = mixN(320, 360, t), y = mixN(1130, OUT_GY - 4, t * t) - Math.sin(t * Math.PI) * 40; yBadge = <rect x={x - 12} y={y - (t < 1 ? 15 : 6)} width={24} height={t < 1 ? 30 : 10} rx={2} fill={RED} transform={`rotate(${t * 300} ${x} ${y})`} />; }
  const roll = kv(f, [[0, 0], [EV3.stop, -1.2], [EV3.grab, -1.6], [EV3.heave, -3.2], [262, 0.8], [DUR3, 0]]);
  const hp = place(H).hip; const yp = place(Y0).hip;
  return (
    <Frame f={f} dur={DUR3} cam={{r: roll, s: 1.03}} lines={[{text: "YOU CAN'T SAVE ALL OF THEM.", at: EV3.l1}, {text: 'BUT YOU CAN SAVE ONE.', at: EV3.l2}]}>
      <Floor />
      <ellipse cx={C[0]} cy={OUT_GY - 60} rx={420} ry={34} fill="#000" opacity={0.5} filter="url(#bl12)" />
      <Wheel f={f} layer="back" />
      {inside.sort((a, b) => (b.z ?? 0) - (a.z ?? 0)).map((s) => <FigView key={s.key} s={s} f={f} />)}
      {badge}
      <Wheel f={f} layer="front" />
      <Pool x={hp[0]} y={OUT_GY} w={160} o={hIn ? 0 : (H.glow ?? 0)} lime />
      <Pool x={yp[0]} y={OUT_GY} w={120} o={yIn ? 0 : (Y0.glow ?? 0) * 0.8} />
      <Crowd figs={outside} f={f} />
      {yBadge}
    </Frame>
  );
};
