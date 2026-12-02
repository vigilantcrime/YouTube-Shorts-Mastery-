/* Locomotion: footstep-planned IK walker (feet planted, hip derived from feet, arms swing), plus FK helpers. */
import {J, LEG, P, clamp01, ease, ik, lp} from './rig2';

export type Step = {foot: 'L' | 'R'; a: number; b: number; to: P};
export const footAt = (steps: Step[], foot: 'L' | 'R', f: number, start: P): P => {
  let pos = start;
  for (const st of steps) {
    if (st.foot !== foot) continue;
    if (f >= st.b) { pos = st.to; continue; }
    if (f > st.a) { const k = ease((f - st.a) / (st.b - st.a)); const lift = 30 + Math.max(0, pos[1] - st.to[1]) * 0.6; const p = lp(pos, st.to, k); return [p[0], p[1] - Math.sin(k * Math.PI) * lift]; }
    break;
  }
  return pos;
};
export type WalkOpts = {arms?: (f: number, S: P, face: number) => [P, P] | null; face?: (f: number) => number | null; lean?: number; th?: (f: number, face: number) => {t?: number; h?: number; dy?: number} | null};
export const makeWalker = (steps: Step[], startL: P, startR: P, o: WalkOpts = {}) => (f: number): J => {
  const lF = footAt(steps, 'L', f, startL), rF = footAt(steps, 'R', f, startR);
  const mid = lp(lF, rF, 0.5);
  const nxt = steps.find((st) => st.b > f);
  let face = nxt ? (Math.abs(nxt.to[0] - mid[0]) < 4 ? 0 : Math.sign(nxt.to[0] - mid[0])) : 0;
  if (!face) { const prev = [...steps].reverse().find((st) => st.b <= f); face = prev ? (prev.to[0] >= mid[0] - 30 ? 1 : -1) : 1; }
  const of = o.face?.(f); if (of) face = of;
  let hy = mid[1] - LEG * 0.9; for (const ft of [lF, rF]) { const dx = ft[0] - mid[0]; hy = Math.max(hy, ft[1] - Math.sqrt(Math.max(1, (LEG * 0.985) ** 2 - dx * dx))); }
  const moving = steps.some((st) => f > st.a && f < st.b);
  const hip: P = [mid[0] + face * 6, hy + (moving ? -4 : Math.sin(f * 0.12) * 1.5)];
  const sw = clamp01(Math.abs(lF[0] - rF[0]) / 90) * (lF[0] - rF[0] > 0 ? 1 : -1);
  const S: P = [hip[0], hip[1] - 78];
  const arms = o.arms?.(f, S, face) ?? [[S[0] - sw * 30 + face * 8, S[1] + 88], [S[0] + sw * 30 + face * 8, S[1] + 88]] as [P, P];
  const lean = o.lean ?? 1; const ov = o.th?.(f, face) ?? {};
  if (ov.dy) hip[1] += ov.dy;
  return ik({hip, t: ov.t ?? 180 - face * (moving ? 9 : 3) * lean, h: ov.h ?? 180 - face * (moving ? 6 : 2) * lean, lF, rF, face, lW: arms[0], rW: arms[1]});
};
/* walk on flat ground from x0 to x1 starting at frame a with given cadence; returns steps (alternating feet) */
export const flatWalk = (x0: number, x1: number, y: number, a: number, cadence = 12, stride = 70, first: 'L' | 'R' = 'R'): Step[] => {
  const d = Math.sign(x1 - x0); const n = Math.max(1, Math.ceil(Math.abs(x1 - x0) / stride)); const s: Step[] = []; let foot = first;
  for (let i = 1; i <= n; i++) {
    const x = i === n ? x1 + (foot === 'L' ? -1 : 1) * 10 * d : x0 + d * stride * i;
    s.push({foot, a: a + (i - 1) * cadence, b: a + (i - 1) * cadence + cadence + 2, to: [x, y]}); foot = foot === 'L' ? 'R' : 'L';
  }
  // bring the other foot alongside
  s.push({foot, a: a + (n - 1) * cadence + cadence - 2, b: a + n * cadence + 4, to: [x1 - (foot === 'L' ? 1 : -1) * 10 * d, y]});
  return s;
};
