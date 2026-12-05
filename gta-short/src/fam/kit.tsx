// "Family" series: Neuron Visuals format (black void, glossy floor, rows in depth, one red accent, glowing hero,
// two typed mono lines, one continuous shot). Built on the GOAT nv engine; no watermark.
import React from 'react';
import {Fig, row, walk, rnd, place, mixN, P, hexMix, RED, Pose, clamp, V} from '../goat/nv/kit';
export * from '../goat/nv/kit';
export const R0 = row(0);
export const L = (x: number) => clamp(x);
export const Q = (x: number) => clamp(x) * clamp(x);
/** age 0..1: stoops, bends knees, drops the head */
export const aged = (p: Pose, a: number): Pose => ({...p, lean: p.lean + 22 * a, head: p.head + 14 * a, kneeN: p.kneeN + 14 * a, kneeF: p.kneeF + 14 * a, hipN: p.hipN + 7 * a, hipF: p.hipF + 7 * a});
export const greyA = (a: number, c = '#ececec') => hexMix(c, '#7c7c7c', clamp(a) * 0.6);
/** background rows of people with red cases */
export const commuters = (f: number, o: {dir?: number; sp?: number; seed?: number; zs?: number[]; xa?: number; xb?: number; n?: number; inPlace?: boolean; head?: number} = {}): Fig[] => {
  const {dir = 1, sp = 1.1, seed = 0, zs = [2, 3, 4], xa = -220, xb = 1300, n = 6, inPlace = false, head = 12} = o; const span = xb - xa; const out: Fig[] = [];
  zs.forEach((z) => { const R = row(z); for (let i = 0; i < n; i++) {
    const k = seed * 100 + z * 10 + i; const v = sp * (0.85 + 0.3 * rnd(k));
    let x = ((i / n) * span + rnd(k + 3) * (span / n) * 0.6 + (inPlace ? 0 : f * v * dir)) % span; if (x < 0) x += span;
    const op = clamp(x / 70) * clamp((span - x) / 70);
    out.push({key: `c${k}`, z, x: xa + x, gy: R.gy, h: R.h, face: dir, op, pose: walk(f / (24 + 6 * rnd(k + 5)) + rnd(k + 1) * 3, 0.75, {head}), col: R.col, blur: R.blur, acc: {ticket: 1}});
  } });
  return out;
};
/** still rows (heads down, swaying) */
export const standers = (f: number, seed = 0, zs = [2, 3, 4], n = 5, o: Partial<Pose> = {}): Fig[] => {
  const out: Fig[] = [];
  zs.forEach((z) => { const R = row(z); for (let i = 0; i < n; i++) { const k = seed * 100 + z * 10 + i;
    out.push({key: `s${k}`, z, x: 40 + (i + rnd(k) * 0.6) * (1000 / n), gy: R.gy, h: R.h, face: rnd(k + 2) > 0.5 ? 1 : -1, col: R.col, blur: R.blur,
      pose: P({head: 30, lean: 8 + 3 * Math.sin(f * 0.05 + k), shN: 40, elN: 90, shF: 30, elF: 95, ...o}), acc: {ticket: 1}}); } });
  return out;
};
/** piggyback rider on carrier c */
export const ride = (c: Fig, h: number, key: string, o: Partial<Fig> = {}): Fig => {
  const J = place(c);
  return {key, z: (c.z ?? 0) + 0.5, x: mixN(J.hip[0], J.sh[0], 0.5) - c.face * c.h * 0.1, gy: c.gy, hy: mixN(J.hip[1], J.sh[1], 0.6), h, face: c.face, refl: false,
    pose: P({lean: 18, head: 6, hipN: 80, kneeN: 70, hipF: 74, kneeF: 80, shN: 104, elN: 50, shF: 96, elF: 56}), col: c.col, ...o};
};
/** hair bun so the mothers read at a glance */
export const Bun: React.FC<{s: Fig}> = ({s}) => {
  const J = place(s); const a = (J.ang * Math.PI) / 180; const dx = -s.face * J.r * 0.85, dy = -J.r * 0.5;
  return <circle cx={J.head[0] + dx * Math.cos(a) - dy * Math.sin(a)} cy={J.head[1] + dx * Math.sin(a) + dy * Math.cos(a)} r={J.r * 0.52} fill={s.col ?? '#e6e6e6'} opacity={s.op ?? 1} filter={s.blur ? `url(#bl${Math.round(s.blur * 2)})` : undefined} />;
};
/** red case hanging from a hand */
export const Case: React.FC<{at: V; h: number; o?: number; rot?: number}> = ({at, h, o = 1, rot = 0}) => {
  const w = h * 0.17, hh = h * 0.12;
  return <g opacity={o} transform={`translate(${at[0]} ${at[1]}) rotate(${rot})`}><path d={`M${-w * 0.2} 0 v${-hh * 0.0} M${-w * 0.2} ${hh * 0.25} V0 H${w * 0.2} V${hh * 0.25}`} stroke={RED} strokeWidth={h * 0.012} fill="none" /><rect x={-w / 2} y={hh * 0.25} width={w} height={hh} rx={h * 0.012} fill={RED} /></g>;
};
export const Phone: React.FC<{at: V; h: number; o?: number; rot?: number}> = ({at, h, o = 1, rot = 0}) => (
  <g opacity={o} transform={`translate(${at[0]} ${at[1]}) rotate(${rot})`}><rect x={-h * 0.05} y={-h * 0.07} width={h * 0.1} height={h * 0.14} rx={4} fill={RED} filter="url(#bl10)" opacity={0.7} /><rect x={-h * 0.03} y={-h * 0.05} width={h * 0.06} height={h * 0.1} rx={3} fill={RED} /></g>
);
