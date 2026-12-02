/* GOAT OF UGC — Reel 2 v2 "Leeches wait for you to fall" (1080×1920, 30 fps, 31 s).
   ONE continuous shot in one world: a 700K tower collapses under him → he lands, gets up, builds a floating
   staircase from 0 to 100K block by block while the friends laugh and walk off → the 100K block cracks, he hangs
   by his fingertips and the friends come back as leeches hanging off his legs → he kicks them into the void,
   climbs back, a door of light opens: £70,000 → he turns and puts a finger to his lips.
   Feet/hands are planted with IK, falls are ballistic, figures get sub-frame motion blur, the camera never cuts. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {Mark} from '../kit';
import {BlurFig, CROUCH, FLAIL, Figure, HANG, J, KNEEL, LEG, LIE, LOOK_DOWN, Look, P, PULLUP, SHUSH, STAND, clamp01, ease, fk, fkFeet, fkHang, fkLow, flip, hangSwing, ik, kk, laugh, lerp, lp, mixJ, mixPose, moveJ, pointAt, rotJ, sm, walkFK} from './rig2';

export const R2_DUR = 930;
const W = 1080, H = 1920, LIME = '#D4FF1E', RED = '#FF2D3A';
const FPS = 30, G = 1050; // px/s²

/* ---------------- world layout ---------------- */
const BW = 210, BT = 62, BX = [700, 850, 1000, 860, 720, 580, 440, 300], LABEL = ['0', '1K', '5K', '10K', '25K', '50K', '75K', '100K'];
const TOP = (i: number) => -80 - i * 115;
const BWi = (i: number) => (i === 7 ? 360 : BW);
const ARRIVE = [214, 285, 322, 392, 419, 446, 473, 500]; // frame the lead foot lands on block i
const TOWER_H = 125, TOWER_N = 9, TOWER_TOP = -TOWER_H * TOWER_N;
const EDGE: P = [190, TOP(7)]; // broken edge he hangs from
const DOOR_X = 400;

/* ---------------- hero: footstep plan (IK phases) ---------------- */
type Step = {foot: 'L' | 'R'; a: number; b: number; to: P};
const STEPS: Step[] = (() => {
  const s: Step[] = [];
  s.push({foot: 'R', a: 200, b: 212, to: [612, 0]});
  s.push({foot: 'L', a: 210, b: 224, to: [668, TOP(0)]});
  s.push({foot: 'R', a: 222, b: 236, to: [708, TOP(0)]});
  let lead: 'L' | 'R' = 'L';
  for (let i = 1; i < 8; i++) {
    const d = Math.sign(BX[i] - BX[i - 1]); const t = ARRIVE[i];
    s.push({foot: lead, a: t - 13, b: t, to: [BX[i] - d * (i === 7 ? 0 : 34), TOP(i)]});
    s.push({foot: lead === 'L' ? 'R' : 'L', a: t - 2, b: t + 11, to: [BX[i] + d * (i === 7 ? -40 : 6), TOP(i)]});
    lead = lead === 'L' ? 'R' : 'L';
  }
  s.push({foot: 'L', a: 716, b: 728, to: [262, TOP(7)]}); s.push({foot: 'R', a: 726, b: 738, to: [304, TOP(7)]});
  s.push({foot: 'L', a: 790, b: 802, to: [344, TOP(7)]}); s.push({foot: 'R', a: 800, b: 812, to: [372, TOP(7)]});
  return s;
})();
const footAt = (foot: 'L' | 'R', f: number, start: P, from: number): P => {
  let pos = start;
  for (const st of STEPS) {
    if (st.foot !== foot || st.b <= from) continue;
    if (f >= st.b) { pos = st.to; continue; }
    if (f > st.a) { const k = ease((f - st.a) / (st.b - st.a)); const lift = 34 + Math.max(0, pos[1] - st.to[1]) * 0.6; const p = lp(pos, st.to, k); return [p[0], p[1] - Math.sin(k * Math.PI) * lift]; }
    break;
  }
  return pos;
};
const heroIK = (f: number, startL: P, startR: P, from: number): J => {
  const lF = footAt('L', f, startL, from), rF = footAt('R', f, startR, from);
  const mid = lp(lF, rF, 0.5);
  const nxt = STEPS.find((st) => st.b > f && st.b > from); const face = nxt ? (Math.abs(nxt.to[0] - mid[0]) < 4 ? 1 : Math.sign(nxt.to[0] - mid[0])) : 1;
  let hy = mid[1] - LEG * 0.9; for (const ft of [lF, rF]) { const dx = ft[0] - mid[0]; hy = Math.max(hy, ft[1] - Math.sqrt(Math.max(1, (LEG * 0.985) ** 2 - dx * dx))); }
  const moving = STEPS.some((st) => st.b > from && f > st.a && f < st.b);
  const hip: P = [mid[0] + face * 6, hy + (moving ? -4 : Math.sin(f * 0.12) * 1.5)];
  const sw = clamp01(Math.abs(lF[0] - rF[0]) / 90) * (lF[0] - rF[0] > 0 ? 1 : -1);
  const S: P = [hip[0], hip[1] - 78];
  return ik({hip, t: 180 - face * (moving ? 9 : 3), h: 180 - face * (moving ? 6 : 2), lF, rF, face,
    lW: [S[0] - sw * 30 + face * 8, S[1] + 88], rW: [S[0] + sw * 30 + face * 8, S[1] + 88]});
};
const FALL_T0 = 46, FALL_T1 = 92;
const HIP0: P = [540, TOWER_TOP - LEG - 4];
const fallHip = (f: number): P => { const t = (f - FALL_T0) / FPS; const T1 = (FALL_T1 - FALL_T0) / FPS; const yEnd = -34; const g = 2 * (yEnd - HIP0[1]) / (T1 * T1); return [lerp(540, 512, clamp01(t / T1)), HIP0[1] + 0.5 * g * t * t]; };

/* hanging chain (hero + leeches) */
const hangHero = (f: number): J => {
  const kick = f > 646 && f < 670 ? Math.sin(((f - 646) / 24) * Math.PI) : 0;
  const p = hangSwing(f, 0); const pk = {...p, rt: p.rt - 75 * kick, rs: p.rs - 40 * kick, lt: p.lt + 10 * kick};
  return fkHang(pk, [EDGE[0] - 4, EDGE[1]]);
};
const ikA = (ff: number) => heroIK(ff, [553, 0], [569, 0], 0);
const ikB = (ff: number) => heroIK(ff, [EDGE[0] + 20, TOP(7)], [EDGE[0] + 44, TOP(7)], 700);
const hero = (f: number): J => {
  if (f < FALL_T0) { const look = kk(f, 26, 40); return fkFeet(mixPose({...STAND, h: 180 + Math.sin(f * 0.1) * 2}, LOOK_DOWN, look), 540, TOWER_TOP); }
  if (f < FALL_T1) {
    const hip = fallHip(f); const rot = -(f - FALL_T0) * 2.4; const air = moveJ(rotJ(fk(FLAIL(f), [0, 0]), [0, 0], rot), hip[0], hip[1]);
    if (f > FALL_T1 - 5) return mixJ(air, fkLow(LIE, 512, 0), kk(f, FALL_T1 - 5, FALL_T1));
    return air;
  }
  if (f < 124) { const b = f < 100 ? Math.sin(((f - FALL_T1) / 8) * Math.PI) * 10 : 0; return moveJ(fkLow({...LIE, h: LIE.h + Math.sin(f * 0.1) * 2}, 512, 0), 0, -b); }
  if (f < 154) return mixJ(fkLow(LIE, 512, 0), fkFeet(KNEEL, 545, 0), kk(f, 124, 154));
  if (f < 186) return mixJ(fkFeet(KNEEL, 545, 0), fkFeet(STAND, 561, 0), kk(f, 154, 186));
  if (f < 206) return mixJ(fkFeet({...STAND, h: 172}, 561, 0), ikA(f), kk(f, 194, 206));
  if (f < 528) return ikA(f);
  const top = ikA(527);
  if (f < 542) { const k = kk(f, 528, 542); return rotJ(moveJ(top, -k * 40, 0), top.lF, -k * 20); }
  if (f < 556) { const k = kk(f, 542, 556, sm); const air = moveJ(fk(FLAIL(f), [0, 0]), lerp(top.H[0] - 60, EDGE[0], k), lerp(top.H[1], EDGE[1] + 200, k)); return mixJ(air, hangHero(f), k); }
  if (f < 670) return hangHero(f);
  const edgeTop: P = [EDGE[0] + 30, TOP(7)];
  const pu2 = moveJ(fkHang(PULLUP, [EDGE[0] + 6, EDGE[1] + 6]), 0, -95);
  if (f < 690) return mixJ(hangHero(669), pu2, kk(f, 670, 690));
  if (f < 704) return mixJ(pu2, fkFeet(CROUCH, edgeTop[0] + 6, edgeTop[1]), kk(f, 690, 704));
  if (f < 716) return mixJ(fkFeet(CROUCH, edgeTop[0] + 6, edgeTop[1]), ikB(716), kk(f, 704, 716));
  if (f < 834) return ikB(f);
  const end = ikB(833); const fs = fkFeet(flip(STAND), end.H[0], TOP(7));
  if (f < 846) return mixJ(end, fs, kk(f, 834, 846));
  return mixJ(fs, fkFeet(flip(SHUSH), end.H[0], TOP(7)), kk(f, 850, 866));
};
const heroFinger = (f: number) => kk(f, 856, 868);

/* leeches: the friends come back, hanging off each other below him */
const LEECH_IN = [574, 592, 610];
const leech = (i: number, f: number): {j: J; vis: number} | null => {
  const t0 = LEECH_IN[i]; if (f < t0 - 16) return null;
  const anchor = (ff: number): P => {
    if (i === 0) return hangHero(ff).lF; if (i === 1) return hangHero(ff).rF;
    const pj = leech(0, ff)?.j; return pj ? lp(pj.lF, pj.rF, 0.5) : [EDGE[0], EDGE[1] + 600];
  };
  const DROP = 656 + i * 3;
  const swing = (ff: number) => 13 * Math.sin(ff * 0.17 + i * 2.1) + (i === 0 ? -8 : i === 1 ? 8 : 0);
  const hangAt = (ff: number, a: P) => { const j0 = fkHang(hangSwing(ff, i * 1.7 + 1), [a[0], a[1] + 6]); return rotJ(j0, a, swing(ff)); };
  if (f < t0) {
    const k = (f - (t0 - 16)) / 16; const target = anchor(t0); const from: P = [target[0] + (i === 1 ? 190 : -190), -40];
    const pos = lp(from, target, ease(k)); const j = fkHang({...HANG, lt: 30, ls: -30, rt: -20, rs: 30}, [pos[0], pos[1] - Math.sin(k * Math.PI) * 120]);
    return {j, vis: clamp01(k * 2)};
  }
  if (f < DROP) return {j: hangAt(f, anchor(f)), vis: 1};
  const a0 = anchor(DROP); const t = (f - DROP) / FPS; const spin = (i % 2 ? 1 : -1) * (f - DROP) * (6 + i * 1.5);
  const j0 = hangAt(DROP, a0); const j1 = mixJ(j0, moveJ(fk(FLAIL(f + i * 9), [0, 0]), j0.H[0], j0.H[1]), clamp01((f - DROP) / 6));
  const c = j1.H; const j = moveJ(rotJ(j1, c, spin), (i - 1) * 70 * t, 0.5 * G * t * t + 30 * t);
  const low = Math.max(j.H[1], j.Hd[1], j.lF[1], j.rF[1]); if (low > -10) { const lift = low + 10; return {j: moveJ(j, 0, -lift), vis: clamp01(1 - (f - DROP - 20) / 10)}; }
  return {j, vis: 1};
};

/* friends on the ground: they become the leeches later */
const FRIENDS: [number, number, number][] = [[300, 0.8, 1], [410, 0.86, 1], [930, 0.86, -1], [1040, 0.8, -1]];
const friend = (i: number, f: number): {j: J; o: number; s: number} | null => {
  const [x0, s, side] = FRIENDS[i]; if (f < 130 || f > 400) return null;
  const leave = kk(f, 300 + i * 6, 392 + i * 4, (x) => x);
  const dirAway = x0 < 700 ? -1 : 1; const x = x0 + dirAway * leave * 620;
  let pose = f < 300 + i * 6 ? (Math.floor(f / 40 + i) % 2 ? laugh(f + i * 11) : pointAt(f + i * 7)) : walkFK(f * 0.32 + i);
  const faceRight = f < 300 + i * 6 ? side > 0 : dirAway > 0; if (!faceRight) pose = flip(pose);
  const j0 = fkFeet(pose, 0, 0); const j = {} as J;
  (Object.keys(j0) as (keyof J)[]).forEach((key) => { j[key] = [x + j0[key][0] * s, -(1 - s) * 60 + j0[key][1] * s]; });
  return {j, o: clamp01((f - 130) / 20) * (1 - clamp01((leave - 0.6) / 0.4)), s};
};
const TAUNTS: [number, string, number][] = [[214, 'BROKE', 1], [236, 'FLOP', 2], [258, 'GET A JOB', 0], [280, 'NOBODY WATCHES', 3]];

/* ---------------- camera (never cuts) ---------------- */
type Cam = {x: number; y: number; z: number; r: number};
const KF: [number, Cam][] = [[0, {x: 540, y: -760, z: 0.84, r: 0}], [44, {x: 540, y: -900, z: 1.0, r: 0}], [96, {x: 528, y: -150, z: 1.6, r: 0}], [130, {x: 556, y: -150, z: 1.66, r: 0}], [200, {x: 620, y: -175, z: 1.5, r: 0}], [262, {x: 690, y: -250, z: 1.3, r: 0}], [330, {x: 770, y: -380, z: 1.25, r: 0}]];
const kfAt = (f: number): Cam => {
  if (f <= KF[0][0]) return KF[0][1];
  for (let i = 0; i < KF.length - 1; i++) { const [a, A] = KF[i], [b, B] = KF[i + 1]; if (f <= b) { const k = ease((f - a) / (b - a)); return {x: lerp(A.x, B.x, k), y: lerp(A.y, B.y, k), z: lerp(A.z, B.z, k), r: lerp(A.r, B.r, k)}; } }
  return KF[KF.length - 1][1];
};
const mixC = (a: Cam, b: Cam, k: number): Cam => ({x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), r: lerp(a.r, b.r, k)});
const camAt = (f: number): Cam => {
  const h = hero(f); let c = kfAt(f);
  if (f > FALL_T0 - 4 && f < 100) { const w = sm((f - (FALL_T0 - 4)) / 10) * (1 - sm((f - 92) / 8)); c = mixC(c, {x: lerp(540, h.H[0], 0.6), y: h.H[1] - 150, z: lerp(1.0, 1.5, clamp01((f - FALL_T0) / 46)), r: -6 * Math.sin(clamp01((f - FALL_T0) / 46) * Math.PI)}, w); }
  if (f >= 340) { const hf = hero(Math.min(f, 527)); c = mixC(c, {x: lerp(560, hf.H[0], 0.62), y: hf.H[1] - 10, z: 1.28, r: 0}, sm((f - 340) / 40)); }
  if (f >= 520) c = mixC(c, {x: EDGE[0] + 90, y: EDGE[1] + 300, z: 1.08, r: 0}, sm((f - 520) / 40));
  if (f >= 690) c = mixC(c, {x: lerp(330, 300, clamp01((f - 760) / 170)), y: lerp(-1030, -1070, clamp01((f - 760) / 170)), z: 1.32, r: 0}, sm((f - 690) / 50));
  if (f >= 92 && f < 110) { const a = (1 - (f - 92) / 18) * 16; c = {...c, x: c.x + Math.sin(f * 2.1) * a, y: c.y + Math.cos(f * 2.7) * a}; }
  if (f >= 656 && f < 668) { const a = (1 - (f - 656) / 12) * 8; c = {...c, x: c.x + Math.sin(f * 2.3) * a}; }
  return c;
};

/* ---------------- set pieces ---------------- */
const Block: React.FC<{i: number; f: number}> = ({i, f}) => {
  const t = ARRIVE[i] - 14; const k = clamp01((f - t) / 12); if (k <= 0) return null;
  const w = BWi(i), x = BX[i] - w / 2, y = TOP(i); const isTop = i === 7;
  const red = isTop && f >= 528 && f < 700 ? 1 : 0; const crack = isTop ? clamp01((f - 530) / 10) * (f < 700 ? 1 : 0) : 0;
  const cut = isTop && f >= 540 && f < 700 ? 70 : 0;
  const col = red ? RED : LIME; const glow = i === 7 && f < 528 ? 18 : 8;
  return (
    <g opacity={k} transform={`translate(0 ${(1 - k) * 30})`} style={{filter: `drop-shadow(0 0 ${glow}px ${col})`}}>
      <polygon points={`${x + cut},${y} ${x + w},${y} ${x + w + 20},${y - 16} ${x + cut + 20},${y - 16}`} fill={col} opacity={0.85} />
      <rect x={x + cut} y={y} width={w - cut} height={BT} fill={red ? '#1A0507' : '#10140A'} stroke={col} strokeWidth={3} />
      <polygon points={`${x + w},${y} ${x + w + 20},${y - 16} ${x + w + 20},${y + BT - 16} ${x + w},${y + BT}`} fill={red ? '#40080D' : '#2A3409'} />
      <text x={x + cut + (w - cut) / 2} y={y + BT / 2 + 15} textAnchor="middle" fontFamily="Anton" fontSize={red ? 30 : 40} letterSpacing="0.04em" fill={col}>{red ? 'DEMONETISED' : LABEL[i]}</text>
      {crack > 0 && <path d={`M${x + 160} ${y} l -14 22 l 18 14 l -20 26 M${x + 160} ${y + 22} l -40 8 M${x + 250} ${y} l 10 30 l -14 32`} stroke="#fff" strokeWidth={3} fill="none" opacity={crack} />}
    </g>
  );
};
const BrokenPiece: React.FC<{f: number}> = ({f}) => {
  if (f < 540 || f > 600) return null; const t = (f - 540) / FPS;
  const x = BX[7] - 180, y = TOP(7) + 0.5 * G * t * t;
  return <g transform={`translate(${x - 60 * t} ${y}) rotate(${-t * 90} 35 30)`} opacity={1 - (f - 540) / 60} style={{filter: `drop-shadow(0 0 8px ${RED})`}}><rect x={0} y={0} width={70} height={BT} fill="#1A0507" stroke={RED} strokeWidth={3} /></g>;
};
const Tower: React.FC<{f: number}> = ({f}) => {
  if (f > 110) return null;
  const crack = clamp01((f - 24) / 18); const brk = f - 44;
  const pieces: React.ReactNode[] = [];
  for (let b = 0; b < TOWER_N; b++) {
    const y = -TOWER_H * (b + 1); const isTop = b === TOWER_N - 1;
    for (let h = 0; h < 2; h++) {
      const x = 540 - 150 + h * 150; let tx = 0, ty = 0, rr = 0, o = 1;
      if (brk > 0) { const dly = (TOWER_N - 1 - b) * 1.2; const t = Math.max(0, brk - dly) / FPS; const sd = Math.sin(b * 7.3 + h * 3.1); tx = (h ? 1 : -1) * (60 + 90 * Math.abs(sd)) * t; ty = -80 * t + 0.5 * 900 * t * t; rr = (h ? 1 : -1) * (40 + 60 * Math.abs(sd)) * t; o = clamp01(1 - t / 0.9); }
      pieces.push(
        <g key={b + ':' + h} transform={`translate(${tx} ${ty}) rotate(${rr} ${x + 75} ${y + TOWER_H / 2})`} opacity={o}>
          <rect x={x} y={y} width={150} height={TOWER_H - 6} fill={brk > 0 ? '#2A1114' : '#E8E8E2'} stroke={crack > 0.5 ? RED : '#9A9A94'} strokeWidth={2} />
          {!isTop && <rect x={x + 18} y={y + 52} width={114} height={12} rx={6} fill="#C9C9C3" opacity={brk > 0 ? 0 : 1} />}
        </g>,
      );
    }
  }
  return (
    <g>
      {pieces}
      <text x={540} y={TOWER_TOP + 84} textAnchor="middle" fontFamily="Anton" fontSize={70} fill={crack > 0.5 ? RED : '#0B0B0C'} opacity={brk > 0 ? clamp01(1 - brk / 6) : 1}>700K</text>
      {crack > 0 && brk < 0 && <path d={`M540 ${TOWER_TOP} l -20 60 l 30 50 l -40 90 l 25 70 l -30 120 l 20 100 l -25 140 l 30 160 l -20 200`} stroke={RED} strokeWidth={5} fill="none" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - crack} style={{filter: `drop-shadow(0 0 10px ${RED})`}} />}
    </g>
  );
};
const Door: React.FC<{f: number}> = ({f}) => {
  const o = kk(f, 748, 782); if (o <= 0) return null;
  const y1 = TOP(7), h = 260, w = 132; const amt = Math.round(lerp(0, 70000, kk(f, 772, 818)));
  return (
    <g>
      {Array.from({length: 9}).map((_, i) => { const a = (-80 + i * 20 + Math.sin(f * 0.02 + i) * 3) * Math.PI / 180; const cx = DOOR_X, cy = y1 - h / 2; return <polygon key={i} points={`${cx},${cy} ${cx + Math.sin(a) * 1400 - 40},${cy - Math.cos(a) * 1400} ${cx + Math.sin(a) * 1400 + 40},${cy - Math.cos(a) * 1400}`} fill={LIME} opacity={0.05 * o} />; })}
      <ellipse cx={DOOR_X} cy={y1 - h / 2} rx={260 * o} ry={340 * o} fill={LIME} opacity={0.18} style={{filter: 'blur(40px)'}} />
      <rect x={DOOR_X - (w / 2) * o} y={y1 - h} width={w * o} height={h} fill="url(#doorG)" style={{filter: `drop-shadow(0 0 30px ${LIME})`}} />
      <rect x={DOOR_X - w / 2 - 8} y={y1 - h - 8} width={w + 16} height={h + 8} fill="none" stroke="#fff" strokeOpacity={0.5 * o} strokeWidth={4} />
      <polygon points={`${DOOR_X - w / 2},${y1} ${DOOR_X + w / 2},${y1} ${DOOR_X + w / 2 + 160},${y1 + 4} ${DOOR_X - w / 2 - 160},${y1 + 4}`} fill={LIME} opacity={0.4 * o} style={{filter: 'blur(4px)'}} />
      <text x={DOOR_X} y={y1 - h - 70} textAnchor="middle" fontFamily="Anton" fontSize={118} fill={LIME} opacity={kk(f, 768, 780)} style={{filter: `drop-shadow(0 0 22px ${LIME})`}}>£{amt.toLocaleString('en-GB')}</text>
      <text x={DOOR_X} y={y1 - h - 30} textAnchor="middle" fontFamily="Mono" fontSize={24} letterSpacing="0.3em" fill="#fff" opacity={kk(f, 800, 815) * 0.8}>ONE DEAL</text>
    </g>
  );
};
const Sparks: React.FC<{f: number}> = ({f}) => (
  <g>{ARRIVE.map((t, i) => { const lf = f - t; if (lf < 0 || lf > 22) return null; return <g key={i}>{Array.from({length: 10}).map((_, k) => { const a = (k / 10) * Math.PI + Math.PI; const d = lf * (5 + (k % 3) * 2); return <circle key={k} cx={BX[i] + Math.cos(a) * d * 1.6} cy={TOP(i) + Math.sin(a) * d * 0.7 + lf * lf * 0.12} r={3.4 * (1 - lf / 22)} fill={LIME} />; })}</g>; })}</g>
);
const Dust: React.FC<{f: number}> = ({f}) => {
  const lf = f - FALL_T1; if (lf < 0 || lf > 40) return null;
  return <g>{Array.from({length: 18}).map((_, k) => { const s = k % 2 ? 1 : -1; const d = Math.sqrt(lf) * (14 + (k % 5) * 8); return <circle key={k} cx={512 + s * d * 2.2} cy={-8 - Math.sin((k / 18) * Math.PI) * d * 0.5} r={10 + (k % 4) * 6} fill="#BFBFBA" opacity={0.28 * (1 - lf / 40)} style={{filter: 'blur(6px)'}} />; })}</g>;
};
const FAR = Array.from({length: 22}).map((_, i) => { const a = Math.sin(i * 12.9898) * 43758.5453; const r = a - Math.floor(a); const b = Math.sin(i * 78.233) * 12345.678; const r2 = b - Math.floor(b); return [-300 + r * 1700, -1700 + r2 * 1700, 50 + ((i * 37) % 90), 0.2 + ((i * 13) % 10) / 30] as const; });

/* ---------------- frame ---------------- */
const HERO_LOOK: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const FRIEND_LOOK = (o: number): Look => ({color: '#8E8E8A', glow: 'rgba(255,45,58,0.25)', glowR: 6, eyes: 1, opacity: o});
const LEECH_LOOK = (o: number): Look => ({color: '#A2A2A8', glow: 'rgba(255,45,58,0.3)', glowR: 7, eyes: 1, opacity: o});
const World: React.FC<{f: number}> = ({f}) => {
  const c = camAt(f); const sil = kk(f, 760, 800);
  const heroLook: Look = sil > 0.5 ? {color: '#0B0B0C', outline: LIME, glow: LIME, glowR: 12, finger: heroFinger(f)} : HERO_LOOK;
  const fade = 1 - kk(f, 884, 904);
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#141416" /><stop offset="1" stopColor="#000" /></linearGradient>
        <linearGradient id="doorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFFFFF" /><stop offset="1" stopColor={LIME} /></linearGradient>
        <clipPath id="below"><rect x={-4000} y={0} width={9000} height={4000} /></clipPath>
      </defs>
      <g opacity={fade} transform={`translate(540 1150) rotate(${c.r}) scale(${c.z}) translate(${-c.x} ${-c.y})`}>
        <g transform={`translate(${c.x * 0.6} ${c.y * 0.6})`}>{FAR.map(([x, y, w, o], i) => <rect key={i} x={x} y={y} width={w} height={w * 0.28} fill="#151517" stroke="#26262A" strokeWidth={2} opacity={o} />)}</g>
        <rect x={-3000} y={0} width={7000} height={3000} fill="url(#gnd)" />
        <line x1={-3000} y1={0} x2={4000} y2={0} stroke="#fff" strokeOpacity={0.2} strokeWidth={2} />
        <text x={700} y={300} textAnchor="middle" fontFamily="Mono" fontSize={22} letterSpacing="0.5em" fill="#fff" opacity={0.1}>GOATOFUGC</text>
        <g clipPath="url(#below)"><g transform="scale(1 -1)" opacity={0.16} style={{filter: 'blur(3px)'}}>
          {f < 400 && <Figure j={hero(f)} look={HERO_LOOK} />}
          {[0, 1, 2, 3].map((i) => { const fr = friend(i, f); return fr ? <Figure key={i} j={fr.j} look={FRIEND_LOOK(fr.o)} s={fr.s} /> : null; })}
        </g></g>
        <Tower f={f} />
        {BX.map((_, i) => <Block key={i} i={i} f={f} />)}
        <BrokenPiece f={f} />
        <Sparks f={f} />
        <Door f={f} />
        {[0, 1, 2, 3].map((i) => { const fr = friend(i, f); return fr ? <Figure key={i} j={fr.j} look={FRIEND_LOOK(fr.o)} s={fr.s} /> : null; })}
        {TAUNTS.map(([t, txt, fi], i) => {
          const lf = f - t; if (lf < 0 || lf > 70) return null; const fr = friend(fi, t); if (!fr) return null;
          const [x, y] = fr.j.Hd;
          return <text key={i} x={x + (fi < 2 ? -30 : 30)} y={y - 50 - lf * 2.2} textAnchor="middle" fontFamily="Anton" fontSize={txt.length > 8 ? 40 : 54} letterSpacing="0.04em" fill={RED} opacity={clamp01(lf / 6) * clamp01((70 - lf) / 30)} style={{filter: `blur(${Math.max(0, lf - 40) / 8}px) drop-shadow(0 0 10px ${RED})`}}>{txt}</text>;
        })}
        {f > 552 && f < 700 && [[-60, 0], [80, 60], [260, 20], [400, 90], [-160, 120], [180, 160]].map(([dx, dy], i) => <g key={i} opacity={clamp01((f - 552 - i * 3) / 10) * clamp01((690 - f) / 20)} style={{filter: `drop-shadow(0 0 8px ${RED})`}}><ellipse cx={EDGE[0] + dx - 9} cy={EDGE[1] + 640 + dy} rx={5} ry={3} fill={RED} /><ellipse cx={EDGE[0] + dx + 9} cy={EDGE[1] + 640 + dy} rx={5} ry={3} fill={RED} /></g>)}
        {[2, 1, 0].map((i) => { const l = leech(i, f); return l ? <BlurFig key={i} at={(ff) => leech(i, ff)?.j ?? l.j} f={f} look={LEECH_LOOK(l.vis)} /> : null; })}
        <Dust f={f} />
        <BlurFig at={hero} f={f} look={heroLook} />
      </g>
    </svg>
  );
};

/* ---------------- captions ---------------- */
const CAPS: [number, number, string][] = [
  [10, 118, 'HE LOST A 700K PAGE.'],
  [128, 250, 'SO HE STARTED AGAIN.\nFROM ZERO.'],
  [258, 372, 'THEY CALLED HIM BROKE.\nTHEN THEY LEFT.'],
  [380, 512, 'HE KEPT BUILDING.\n100,000 SUBSCRIBERS.'],
  [520, 640, 'THE DAY HE GOT DEMONETISED,\nTHEY CAME BACK.'],
  [646, 740, 'LEECHES WAIT FOR YOU TO FALL.'],
  [748, 840, 'ONE DEAL. £70,000.'],
  [848, 900, 'HE NEVER SAID A WORD.'],
];
const GOOD = /^(700K|AGAIN\.|ZERO\.|BUILDING\.|100,000|SUBSCRIBERS\.|£70,000\.|DEAL\.|WORD\.)$/;
const BAD = /^(LOST|BROKE\.|LEFT\.|DEMONETISED,|BACK\.|LEECHES|FALL\.)$/;
const Caption: React.FC<{f: number}> = ({f}) => {
  const c = CAPS.find(([a, b]) => f >= a && f < b); if (!c) return null;
  const [a, b, text] = c; const shown = text.slice(0, Math.floor((f - a) * 1.8));
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top: 430, textAlign: 'center', fontFamily: 'Mono', fontSize: 40, lineHeight: 1.5, letterSpacing: '0.15em', color: '#fff', opacity: clamp01((b - f) / 8), textShadow: '0 0 18px rgba(255,255,255,0.35), 0 2px 0 #000'}}>
      {shown.split('\n').map((line, i) => <div key={i}>{line.split(' ').map((w, j) => <span key={j} style={{color: GOOD.test(w) ? LIME : BAD.test(w) ? RED : '#fff'}}>{w} </span>)}</div>)}
    </div>
  );
};

export const GoatReel2: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const endK = kk(f, 900, 914);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #0B0B0D 0%, #000 75%)', overflow: 'hidden'}}>
      <World f={f} />
      <Caption f={f} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, transparent 52%, rgba(0,0,0,0.75) 100%)', pointerEvents: 'none'}} />
      <svg width={W} height={H} style={{position: 'absolute', inset: 0, mixBlendMode: 'overlay', opacity: 0.08, pointerEvents: 'none'}}>
        <filter id="gr"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 7} /></filter>
        <rect width="100%" height="100%" filter="url(#gr)" />
      </svg>
      {endK > 0 && (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 22, opacity: endK}}>
          <div style={{width: 150, height: 150, borderRadius: 75, background: LIME, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 60px rgba(212,255,30,0.5)', transform: `scale(${0.9 + 0.1 * endK})`}}><Mark size={124} /></div>
          <div style={{fontFamily: 'Mono', fontSize: 32, letterSpacing: '0.32em', color: '#fff'}}>@GOATOFUGC</div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
