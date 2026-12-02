/* GOAT OF UGC reels: glowing 2D stick-figure rig (forward kinematics, absolute segment angles).
   Angle convention: dir(a) = (sin a, cos a) in screen space → 0 = straight down, 90 = right, 180 = up, -90 = left. */
import React from 'react';

export type Pose = {t: number; h: number; lu: number; lf: number; ru: number; rf: number; lt: number; ls: number; rt: number; rs: number};
export const L = {torso: 78, neck: 30, ua: 40, fa: 38, th: 46, sh: 46, head: 21, stroke: 13};
const d2r = Math.PI / 180;
const dir = (a: number): [number, number] => [Math.sin(a * d2r), Math.cos(a * d2r)];
const add = (p: [number, number], a: number, len: number): [number, number] => { const [dx, dy] = dir(a); return [p[0] + dx * len, p[1] + dy * len]; };
export const mix = (a: Pose, b: Pose, k: number): Pose => {
  const o = {} as Pose; (Object.keys(a) as (keyof Pose)[]).forEach((key) => { o[key] = a[key] + (b[key] - a[key]) * k; }); return o;
};
export const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const k01 = (f: number, a: number, b: number) => ease((f - a) / (b - a));

/* ---------- pose library ---------- */
export const STAND: Pose = {t: 180, h: 180, lu: 12, lf: 6, ru: -12, rf: -6, lt: 7, ls: 3, rt: -7, rs: -3};
export const SIT_TYPE: Pose = {t: 166, h: 150, lu: 55, lf: 100, ru: 40, rf: 92, lt: 84, ls: -84, rt: -72, rs: 88};
export const SLUMP: Pose = {t: 152, h: 122, lu: 62, lf: 12, ru: 70, rf: 18, lt: 138, ls: 10, rt: 130, rs: 4};
export const SLUMP_REACH: Pose = {t: 168, h: 150, lu: 62, lf: 12, ru: 128, rf: 140, lt: 138, ls: 10, rt: 130, rs: 4};
export const REACH_DOWN: Pose = {t: 158, h: 140, lu: -8, lf: -14, ru: 62, rf: 48, lt: 16, ls: -4, rt: -14, rs: -8};
export const PULL: Pose = {t: 195, h: 175, lu: -10, lf: -20, ru: 70, rf: 80, lt: 22, ls: 0, rt: -20, rs: -10};
export const PROUD: Pose = {t: 180, h: 186, lu: 24, lf: 16, ru: -24, rf: -16, lt: 9, ls: 4, rt: -9, rs: -4};
export const laugh = (f: number): Pose => { const s = Math.sin(f * 0.9); return {t: 194 + 3 * s, h: 205 + 5 * s, lu: 30, lf: 150 + 8 * s, ru: 100, rf: 98, lt: 6, ls: 2, rt: -10, rs: -6}; };
export const clap = (f: number): Pose => { const s = (Math.sin(f * 0.75) + 1) / 2; return {t: 180, h: 186, lu: 60 + 40 * s, lf: 115 + 20 * s, ru: 140 - 40 * s, rf: 245 - 20 * s, lt: 8, ls: 3, rt: -8, rs: -3}; };
export const walk = (p: number): Pose => {
  const s = Math.sin(p), c = Math.cos(p);
  return {t: 176, h: 178, lu: -22 * s, lf: -22 * s + 14, ru: 22 * s, rf: 22 * s + 14, lt: 26 * s, ls: 26 * s - 18 * Math.max(0, c), rt: -26 * s, rs: -26 * s - 18 * Math.max(0, -c)};
};
export const type = (f: number): Pose => ({...SIT_TYPE, lf: SIT_TYPE.lf + 5 * Math.sin(f * 1.9), rf: SIT_TYPE.rf + 5 * Math.sin(f * 2.3 + 1)});

/* ---------- figure ---------- */
export type FigProps = {
  x: number; y: number; pose: Pose; s?: number; flip?: boolean; color?: string; glow?: number; opacity?: number;
  eye?: number;     // 0..1 red evil-eye ignition
  horns?: number;   // 0..1 lime goat horns (the supporter)
  grounded?: 'feet' | 'hip';
  finger?: number;  // 0..1 index finger raised from the right hand (shush)
};
export const FIG_RED = '#FF2D3A', FIG_LIME = '#D4FF1E';
export const Fig: React.FC<FigProps> = ({x, y, pose, s = 1, flip = false, color = '#F4F4F0', glow = 1, opacity = 1, eye = 0, horns = 0, grounded = 'feet', finger = 0}) => {
  const H: [number, number] = [0, 0];
  const N = add(H, pose.t, L.torso), Sh = add(H, pose.t, L.torso * 0.86), Hd = add(N, pose.h, L.neck);
  const lE = add(Sh, pose.lu, L.ua), lW = add(lE, pose.lf, L.fa), rE = add(Sh, pose.ru, L.ua), rW = add(rE, pose.rf, L.fa);
  const lK = add(H, pose.lt, L.th), lF = add(lK, pose.ls, L.sh), rK = add(H, pose.rt, L.th), rF = add(rK, pose.rs, L.sh);
  // ground: lowest point sits on y
  const low = grounded === 'feet' ? Math.max(lF[1], rF[1], lK[1], rK[1]) + L.stroke / 2 : Math.max(lF[1], rF[1], lK[1], rK[1], H[1]) + L.stroke / 2;
  const P = (pts: [number, number][]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  const lineProps = {fill: 'none', stroke: color, strokeWidth: L.stroke, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const hx = Hd[0], hy = Hd[1];
  const facing = Math.sin((pose.h - 180) * d2r); // head turn hint
  return (
    <g transform={`translate(${x} ${y}) scale(${(flip ? -1 : 1) * s} ${s}) translate(0 ${-low})`} opacity={opacity}
      style={{filter: glow ? `drop-shadow(0 0 ${6 * glow}px rgba(255,255,255,${0.55 * glow}))` : undefined}}>
      <path d={P([lF, lK, H, rK, rF])} {...lineProps} />
      <path d={P([H, N])} {...lineProps} />
      <path d={P([lW, lE, Sh, rE, rW])} {...lineProps} />
      <circle cx={hx} cy={hy} r={L.head} fill={color} />
      {finger > 0 && <path d={`M${rW[0]} ${rW[1]} l${2} ${-20 * finger}`} {...lineProps} strokeWidth={L.stroke * 0.7} />}
      {horns > 0 && (
        <g transform={`translate(${hx} ${hy}) rotate(${-(pose.h - 180)})`} opacity={horns} style={{filter: `drop-shadow(0 0 8px ${FIG_LIME})`}}>
          <path d="M-9 -16 C -16 -34, -26 -42, -38 -46 C -28 -36, -22 -26, -18 -12 Z" fill={FIG_LIME} />
          <path d="M9 -16 C 16 -34, 26 -42, 38 -46 C 28 -36, 22 -26, 18 -12 Z" fill={FIG_LIME} />
        </g>
      )}
      {eye > 0 && (
        <g transform={`translate(${hx + 4 + facing * 6} ${hy - 2})`} opacity={Math.min(1, eye * 1.4)} style={{filter: `drop-shadow(0 0 ${10 * eye}px ${FIG_RED})`}}>
          <path d="M-15 0 Q 0 -11 15 0 Q 0 11 -15 0 Z" fill="#0B0B0C" stroke={FIG_RED} strokeWidth={3.2} transform={`scale(1 ${0.2 + 0.8 * eye})`} />
          <circle cx={4} cy={0} r={4.6 * eye} fill={FIG_RED} />
        </g>
      )}
    </g>
  );
};
/* mirrored reflection on a glossy floor */
export const Reflect: React.FC<{floorY: number; children: React.ReactNode; o?: number}> = ({floorY, children, o = 0.16}) => (
  <g transform={`translate(0 ${2 * floorY}) scale(1 -1)`} opacity={o} style={{filter: 'blur(3px)'}}>{children}</g>
);

export const SIT_CHAIR: Pose = {t: 174, h: 160, lu: 70, lf: 98, ru: 62, rf: 94, lt: 92, ls: 2, rt: 86, rs: -4};
export const typeChair = (f: number): Pose => ({...SIT_CHAIR, lf: SIT_CHAIR.lf + 5 * Math.sin(f * 1.9), rf: SIT_CHAIR.rf + 5 * Math.sin(f * 2.3 + 1)});
export const SHUSH: Pose = {t: 180, h: 182, lu: 10, lf: 4, ru: 100, rf: 224, lt: 7, ls: 3, rt: -7, rs: -3};
export const LOOK_UP: Pose = {t: 186, h: 196, lu: 18, lf: 10, ru: -18, rf: -10, lt: 8, ls: 3, rt: -8, rs: -3};
export const reachIn = (f: number, k = 0): Pose => { const s = Math.sin(f * 0.35 + k); return {t: 166, h: 150, lu: 70 + 8 * s, lf: 78 + 10 * s, ru: 82 - 8 * s, rf: 92 - 10 * s, lt: 18, ls: 0, rt: -16, rs: -10}; };
export const point = (f: number): Pose => { const s = Math.sin(f * 0.8); return {t: 186 + 2 * s, h: 192 + 3 * s, lu: 25, lf: 140, ru: 98, rf: 96, lt: 6, ls: 2, rt: -9, rs: -5}; };
