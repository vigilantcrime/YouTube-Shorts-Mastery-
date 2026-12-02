/* GOAT "night shift" format — chibi character rig (big round head, hoodie body, thick outlined limbs).
   FK angles use the same convention as the stick rig: dir(a) = (sin a, cos a); 0 = down, 90 = right, 180 = up. */
import React from 'react';

export type P = [number, number];
export const CL = {torso: 46, head: 32, ua: 26, fa: 24, th: 30, sh: 34, limb: 17, body: 42};
const d2r = Math.PI / 180;
const dir = (a: number): P => [Math.sin(a * d2r), Math.cos(a * d2r)];
const add = (p: P, a: number, l: number): P => { const [dx, dy] = dir(a); return [p[0] + dx * l, p[1] + dy * l]; };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const kk = (f: number, a: number, b: number) => ease((f - a) / (b - a));

export type Pose = {t: number; h: number; lu: number; lf: number; ru: number; rf: number; lt: number; ls: number; rt: number; rs: number};
export type CJ = {H: P; N: P; Hd: P; S: P; lE: P; lW: P; rE: P; rW: P; lK: P; lF: P; rK: P; rF: P};
export const cfk = (p: Pose, hip: P): CJ => {
  const H = hip, N = add(H, p.t, CL.torso), S = add(H, p.t, CL.torso * 0.86), Hd = add(N, p.h, CL.head + 2);
  const lE = add(S, p.lu, CL.ua), lW = add(lE, p.lf, CL.fa), rE = add(S, p.ru, CL.ua), rW = add(rE, p.rf, CL.fa);
  const lK = add(H, p.lt, CL.th), lF = add(lK, p.ls, CL.sh), rK = add(H, p.rt, CL.th), rF = add(rK, p.rs, CL.sh);
  return {H, N, Hd, S, lE, lW, rE, rW, lK, lF, rK, rF};
};
export const mixPose = (a: Pose, b: Pose, k: number): Pose => { const o = {} as Pose; (Object.keys(a) as (keyof Pose)[]).forEach((key) => { o[key] = lerp(a[key], b[key], k); }); return o; };
export const flipP = (p: Pose): Pose => ({t: -p.t, h: -p.h, lu: -p.lu, lf: -p.lf, ru: -p.ru, rf: -p.rf, lt: -p.lt, ls: -p.ls, rt: -p.rt, rs: -p.rs});
/* two-bone solve for an arm from the shoulder to a target */
export const armIK = (S: P, T: P, hintX: number): [P, P] => {
  const l1 = CL.ua, l2 = CL.fa; const dx = T[0] - S[0], dy = T[1] - S[1]; let d = Math.hypot(dx, dy); const ux = dx / (d || 1), uy = dy / (d || 1);
  d = Math.min(d, l1 + l2 - 0.01); const W: P = [S[0] + ux * d, S[1] + uy * d];
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d); const h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); let px = -uy, py = ux; if (px * hintX + py * 0.5 < 0) { px = -px; py = -py; }
  return [[S[0] + ux * x + px * h, S[1] + uy * x + py * h], W];
};
export const withArm = (j: CJ, side: 'l' | 'r', T: P, hint = -1): CJ => { const [E, W] = armIK(j.S, T, hint); return side === 'l' ? {...j, lE: E, lW: W} : {...j, rE: E, rW: W}; };

/* ---------- looks ---------- */
export type Face = 'sleep' | 'calm' | 'focus' | 'shock' | 'smile' | 'tired' | 'smug';
export type Look = {top: string; pants: string; shoes: string; stripe?: string; scarf?: string; hair?: 'horns' | 'messy' | 'none'; hairColor?: string; skin?: string};
const OUT = '#121214';
const Limb: React.FC<{pts: P[]; c: string; w: number}> = ({pts, c, w}) => {
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
  return <><path d={d} fill="none" stroke={OUT} strokeWidth={w + 6} strokeLinecap="round" strokeLinejoin="round" /><path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" /></>;
};
export const Head: React.FC<{c: P; face: Face; facing: number; look: Look; tilt?: number; lit?: string}> = ({c, face, facing, look, tilt = 0, lit}) => {
  const r = CL.head; const ex = facing * 7; const skin = look.skin ?? '#F3F2EE';
  return (
    <g transform={`translate(${c[0]} ${c[1]}) rotate(${tilt})`}>
      <circle r={r} fill={skin} stroke={OUT} strokeWidth={3.5} />
      {lit && <circle r={r - 2} fill={lit} opacity={0.45} />}
      {look.hair === 'horns' && <g fill={look.hairColor ?? '#121214'} stroke={OUT} strokeWidth={2}><path d={`M${-14 + ex * 0.3} ${-r + 6} C ${-22 + ex * 0.3} ${-r - 10}, ${-30 + ex * 0.3} ${-r - 14}, ${-34 + ex * 0.3} ${-r - 22} C ${-20 + ex * 0.3} ${-r - 16}, ${-10 + ex * 0.3} ${-r - 8}, ${-4 + ex * 0.3} ${-r + 2} Z`} /><path d={`M${8 + ex * 0.3} ${-r + 4} C ${14 + ex * 0.3} ${-r - 10}, ${22 + ex * 0.3} ${-r - 16}, ${28 + ex * 0.3} ${-r - 24} C ${20 + ex * 0.3} ${-r - 12}, ${14 + ex * 0.3} ${-r - 4}, ${14 + ex * 0.3} ${-r + 6} Z`} /><path d={`M${-r + 4} ${-8} C ${-r + 4} ${-r + 2}, ${r - 4} ${-r + 2}, ${r - 4} ${-8} C ${r * 0.4} ${-r + 10}, ${-r * 0.4} ${-r + 10}, ${-r + 4} ${-8} Z`} /></g>}
      {look.hair === 'messy' && <path d={`M${-r + 2} ${-6} C ${-r} ${-r - 6}, ${r} ${-r - 6}, ${r - 2} ${-6} L ${r * 0.5} ${-r + 12} L ${r * 0.1} ${-r + 6} L ${-r * 0.3} ${-r + 12} Z`} fill={look.hairColor ?? '#3A3A40'} stroke={OUT} strokeWidth={2} />}
      {face === 'sleep' && <><path d={`M${ex - 15} 2 q 6 5 12 0 M${ex + 3} 2 q 6 5 12 0`} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" /><path d={`M${ex - 4} 14 q 4 2 8 0`} stroke={OUT} strokeWidth={2.4} fill="none" /></>}
      {face === 'calm' && <><circle cx={ex - 9} cy={0} r={3.6} fill={OUT} /><circle cx={ex + 9} cy={0} r={3.6} fill={OUT} /><path d={`M${ex - 5} 13 h10`} stroke={OUT} strokeWidth={2.6} strokeLinecap="round" /></>}
      {face === 'focus' && <><path d={`M${ex - 15} -9 l 10 4 M${ex + 15} -9 l -10 4`} stroke={OUT} strokeWidth={3} strokeLinecap="round" /><circle cx={ex - 9} cy={1} r={3.4} fill={OUT} /><circle cx={ex + 9} cy={1} r={3.4} fill={OUT} /><path d={`M${ex - 5} 14 h10`} stroke={OUT} strokeWidth={2.6} strokeLinecap="round" /></>}
      {face === 'tired' && <><path d={`M${ex - 14} 0 h10 M${ex + 4} 0 h10`} stroke={OUT} strokeWidth={3} strokeLinecap="round" /><path d={`M${ex - 4} 14 q 4 -3 8 0`} stroke={OUT} strokeWidth={2.4} fill="none" /></>}
      {face === 'shock' && <><circle cx={ex - 10} cy={-1} r={7} fill="#fff" stroke={OUT} strokeWidth={2.4} /><circle cx={ex + 10} cy={-1} r={7} fill="#fff" stroke={OUT} strokeWidth={2.4} /><circle cx={ex - 9} cy={0} r={2.6} fill={OUT} /><circle cx={ex + 11} cy={0} r={2.6} fill={OUT} /><ellipse cx={ex} cy={16} rx={5} ry={6} fill={OUT} /></>}
      {face === 'smile' && <><path d={`M${ex - 14} 0 q 5 -6 10 0 M${ex + 4} 0 q 5 -6 10 0`} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" /><path d={`M${ex - 8} 11 q 8 9 16 0`} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" /></>}
      {face === 'smug' && <><path d={`M${ex - 15} -8 l 10 2 M${ex + 15} -8 l -10 2`} stroke={OUT} strokeWidth={3} strokeLinecap="round" /><path d={`M${ex - 14} 1 h8 M${ex + 6} 1 h8`} stroke={OUT} strokeWidth={3.4} strokeLinecap="round" /><path d={`M${ex - 6} 13 q 8 5 14 -2`} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" /></>}
    </g>
  );
};
export const Chibi: React.FC<{j: CJ; look: Look; face: Face; facing?: number; lit?: string; hidden?: 'legs' | 'body'}> = ({j, look, face, facing = 1, lit, hidden}) => {
  const tilt = Math.atan2(j.Hd[0] - j.N[0], -(j.Hd[1] - j.N[1])) * 180 / Math.PI * 0.6;
  return (
    <g>
      {hidden !== 'body' && hidden !== 'legs' && <>
        <Limb pts={[j.H, j.lK, j.lF]} c={look.pants} w={CL.limb + 5} />
        <Limb pts={[j.H, j.rK, j.rF]} c={look.pants} w={CL.limb + 5} />
        {[j.lF, j.rF].map((p, i) => <ellipse key={i} cx={p[0] + facing * 6} cy={p[1] + 2} rx={12} ry={7} fill={look.shoes} stroke={OUT} strokeWidth={3} />)}
      </>}
      {hidden !== 'body' && <>
        <Limb pts={[j.S, j.lE, j.lW]} c={look.top} w={CL.limb} />
        <Limb pts={[j.H, j.N]} c={look.top} w={CL.body} />
        {look.stripe && <path d={`M${j.H[0] + facing * 8} ${j.H[1]} L ${j.N[0] + facing * 8} ${j.N[1] + 6}`} stroke={look.stripe} strokeWidth={4} strokeLinecap="round" />}
        <Limb pts={[j.S, j.rE, j.rW]} c={look.top} w={CL.limb} />
        {look.stripe && <path d={`M${j.S[0]} ${j.S[1]} L ${j.rE[0]} ${j.rE[1]} L ${j.rW[0]} ${j.rW[1]}`} stroke={look.stripe} strokeWidth={3} fill="none" strokeLinecap="round" opacity={0.9} />}
        {[j.lW, j.rW].map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={7.5} fill={look.skin ?? '#F3F2EE'} stroke={OUT} strokeWidth={3} />)}
        {look.scarf && <path d={`M${j.N[0] - 16} ${j.N[1] + 4} q 16 10 32 0 M${j.N[0] - facing * 6} ${j.N[1] + 8} l ${-facing * 10} 26`} stroke={look.scarf} strokeWidth={9} fill="none" strokeLinecap="round" />}
      </>}
      <Head c={j.Hd} face={face} facing={facing} look={look} tilt={tilt} lit={lit} />
    </g>
  );
};

/* ---------- poses ---------- */
export const STAND: Pose = {t: 180, h: 180, lu: 14, lf: 6, ru: -14, rf: -6, lt: 6, ls: 2, rt: -6, rs: -2};
export const SIT_DESK: Pose = {t: 172, h: 168, lu: 60, lf: 100, ru: 50, rf: 96, lt: 92, ls: 2, rt: 86, rs: -4};
export const SIT_EDGE: Pose = {t: 178, h: 174, lu: 30, lf: 140, ru: 40, rf: 150, lt: 92, ls: 4, rt: 84, rs: -4};
export const PHONE_STAND: Pose = {t: 182, h: 168, lu: 10, lf: 4, ru: 60, rf: 160, lt: 7, ls: 2, rt: -7, rs: -2};
export const LIE_PHONE: Pose = {t: -96, h: -100, lu: -150, lf: -160, ru: 170, rf: 180, lt: 88, ls: 92, rt: 92, rs: 96};
