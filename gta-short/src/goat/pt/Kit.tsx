/* shared pieces for the act-3 worlds (world units; at the end of the pull-back 1 wu ≈ 0.86 px, visible x ±625, y −1060..+480) */
import React from 'react';
import {J, P, Pose, fk, fkFeet, fkLow, flip, kk, lerp, walkFK, KNEEL} from '../reel/rig2';
import {flatWalk, makeWalker} from '../reel/motion';
import {Outfit, Person} from './Person';
import {LIME, MONO} from './Items';

export const WARM = '#FFE3A6';
export const Glow: React.FC<{x: number; y: number; rx: number; ry: number; c?: string; o?: number}> = ({x, y, rx, ry, c = WARM, o = 0.25}) => (
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={c} opacity={o} style={{filter: `blur(${Math.max(rx, ry) * 0.35}px)`}} />
);
export const Txt: React.FC<{x: number; y: number; s: number; c?: string; a?: 'start' | 'middle' | 'end'; ls?: number; glow?: boolean; o?: number; children: React.ReactNode}> = ({x, y, s, c = '#fff', a = 'middle', ls = 0.1, glow, o = 1, children}) => (
  <text x={x} y={y} fontFamily={MONO} fontSize={s} fill={c} textAnchor={a} letterSpacing={s * ls} opacity={o} style={glow ? {filter: `drop-shadow(0 0 ${s * 0.25}px ${c}) drop-shadow(0 0 ${s * 0.6}px ${c})`} : undefined}>{children}</text>
);
/* pavement strip with kerb */
export const Street: React.FC<{x0: number; x1: number; c?: string}> = ({x0, x1, c = '#151515'}) => (
  <g><rect x={x0} y={0} width={x1 - x0} height={26} fill={c} /><rect x={x0} y={0} width={x1 - x0} height={2} fill="#2C2C2C" /><rect x={x0} y={26} width={x1 - x0} height={5} fill="#0D0D0D" /></g>
);
export const Bricks: React.FC<{x: number; y: number; w: number; h: number; c?: string; o?: number}> = ({x, y, w, h, c = '#000', o = 0.25}) => (
  <g opacity={o}>{Array.from({length: Math.floor(h / 22)}).map((_, r) => <g key={r}><line x1={x} y1={y + r * 22} x2={x + w} y2={y + r * 22} stroke={c} strokeWidth={1.2} />
    {Array.from({length: Math.floor(w / 48)}).map((__, k) => <line key={k} x1={x + k * 48 + (r % 2) * 24} y1={y + r * 22} x2={x + k * 48 + (r % 2) * 24} y2={y + r * 22 + 22} stroke={c} strokeWidth={1.2} />)}</g>)}</g>
);

/* a background character that walks between two x positions in a frame window */
export const npcWalk = (x0: number, x1: number, a: number, cadence = 11, stride = 42) => {
  const steps = flatWalk(x0, x1, 0, a, cadence, stride); const w = makeWalker(steps, [x0 - 9, 0], [x0 + 9, 0]);
  return {j: w, end: Math.max(...steps.map((s) => s.b)), face: Math.sign(x1 - x0) || 1};
};
export const Npc: React.FC<{j: J; o: Outfit; side?: number; face?: number; s?: number; opacity?: number; at?: P}> = ({j, o, side = 1, face = 1, s = 1, opacity = 1, at = [0, 0]}) => (
  <g transform={`translate(${at[0]} ${at[1]}) scale(${s})`}><Person j={j} o={o} side={side} face={face} opacity={opacity} /></g>
);
export const standJ = (x: number, p: Pose = {t: 180, h: 180, lu: 10, lf: 4, ru: -10, rf: -4, lt: 6, ls: 2, rt: -6, rs: -2}) => fkFeet(p, x, 0);
const SEAT: Pose = {t: 178, h: 180, lu: 26, lf: 78, ru: 18, rf: 70, lt: 90, ls: 6, rt: 86, rs: -2};
/* seated in profile, hip at (x, seatY); face +1 looks to +x */
export const seatJ = (x: number, seatY: number, face: number, p?: Partial<Pose>) => { const q = {...SEAT, ...p} as Pose; return fk(face > 0 ? q : flip(q), [x, seatY]); };
export const kneelJ = (x: number, face: number) => fkLow(face > 0 ? KNEEL : flip(KNEEL), x, 0);
/* running in profile (face +1 runs to +x), phase p advances with distance */
export const runJ = (x: number, p: number, face: number): J => { const w = walkFK(p); const q: Pose = {...w, t: 168, h: 172, lu: w.lu * 2.2, lf: w.lf * 2 + 60, ru: w.ru * 2.2, rf: w.rf * 2 + 60, lt: w.lt * 1.7, ls: w.ls * 1.9, rt: w.rt * 1.7, rs: w.rs * 1.9}; return fkFeet(face > 0 ? q : flip(q), x, 0); };

/* poses used after arrival */
export const CROSSED: Pose = {t: 180, h: 183, lu: -22, lf: -98, ru: 22, rf: 98, lt: 9, ls: 3, rt: -9, rs: -3};
export const SLUMP: Pose = {t: 174, h: 150, lu: 8, lf: 2, ru: -8, rf: -2, lt: 6, ls: 2, rt: -6, rs: -2};
export const ARMS_UP = (f: number): Pose => ({t: 182, h: 190, lu: 160 + 8 * Math.sin(f * 0.4), lf: 172, ru: -160 - 8 * Math.sin(f * 0.4), rf: -172, lt: 10, ls: 3, rt: -10, rs: -3});
export const HANDS_HEAD: Pose = {t: 178, h: 170, lu: 150, lf: -120, ru: -150, rf: 120, lt: 8, ls: 2, rt: -8, rs: -2};
export const POCKETS_OUT: Pose = {t: 178, h: 160, lu: 34, lf: 40, ru: -34, rf: -40, lt: 8, ls: 2, rt: -8, rs: -2};
export const SHRUG: Pose = {t: 180, h: 172, lu: 40, lf: 120, ru: -40, rf: -120, lt: 8, ls: 2, rt: -8, rs: -2};
export const front = (p: Pose, x: number) => ({j: fkFeet(p, x, 0), side: 0});
export const ease01 = kk;
export {LIME, lerp};
