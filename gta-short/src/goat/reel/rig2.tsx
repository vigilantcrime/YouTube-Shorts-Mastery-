/* GOAT reels v2 rig: joints-based glowing figure. Poses come from FK (angles) or IK (planted feet/hands),
   and any two joint sets can be blended, so transitions between actions are continuous.
   Angle convention: dir(a) = (sin a, cos a) → 0 = down, 90 = right (+x), 180 = up, -90 = left. */
import React from 'react';

export type P = [number, number];
export type J = {H: P; N: P; Hd: P; S: P; lE: P; lW: P; rE: P; rW: P; lK: P; lF: P; rK: P; rF: P};
export const LEN = {torso: 92, neck: 22, head: 25, ua: 48, fa: 46, th: 60, sh: 58, stroke: 15};
export const LEG = LEN.th + LEN.sh;
const d2r = Math.PI / 180;
export const dir = (a: number): P => [Math.sin(a * d2r), Math.cos(a * d2r)];
const add = (p: P, a: number, l: number): P => { const [dx, dy] = dir(a); return [p[0] + dx * l, p[1] + dy * l]; };
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const sm = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
export const ease = (x: number) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const kk = (f: number, a: number, b: number, e = ease) => e((f - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lp = (a: P, b: P, k: number): P => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/* ---------- FK ---------- */
export type Pose = {t: number; h: number; lu: number; lf: number; ru: number; rf: number; lt: number; ls: number; rt: number; rs: number};
export const fk = (p: Pose, hip: P, rot = 0): J => {
  const H = hip; const R = (a: number) => a + rot;
  const N = add(H, R(p.t), LEN.torso), S = add(H, R(p.t), LEN.torso * 0.84), Hd = add(N, R(p.h), LEN.neck + LEN.head * 0.6);
  const lE = add(S, R(p.lu), LEN.ua), lW = add(lE, R(p.lf), LEN.fa), rE = add(S, R(p.ru), LEN.ua), rW = add(rE, R(p.rf), LEN.fa);
  const lK = add(H, R(p.lt), LEN.th), lF = add(lK, R(p.ls), LEN.sh), rK = add(H, R(p.rt), LEN.th), rF = add(rK, R(p.rs), LEN.sh);
  return {H, N, Hd, S, lE, lW, rE, rW, lK, lF, rK, rF};
};
export const mixPose = (a: Pose, b: Pose, k: number): Pose => { const o = {} as Pose; (Object.keys(a) as (keyof Pose)[]).forEach((key) => { o[key] = lerp(a[key], b[key], k); }); return o; };
export const mixJ = (a: J, b: J, k: number): J => { const o = {} as J; (Object.keys(a) as (keyof J)[]).forEach((key) => { o[key] = lp(a[key], b[key], k); }); return o; };
export const moveJ = (j: J, dx: number, dy: number): J => { const o = {} as J; (Object.keys(j) as (keyof J)[]).forEach((key) => { o[key] = [j[key][0] + dx, j[key][1] + dy]; }); return o; };
export const rotJ = (j: J, c: P, deg: number): J => {
  const a = deg * d2r, cs = Math.cos(a), sn = Math.sin(a); const o = {} as J;
  (Object.keys(j) as (keyof J)[]).forEach((key) => { const x = j[key][0] - c[0], y = j[key][1] - c[1]; o[key] = [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs]; });
  return o;
};
/* hang a FK pose from a hand anchor (midpoint of both wrists) */
export const fkHang = (p: Pose, anchor: P, rot = 0): J => { const j = fk(p, [0, 0], rot); const m = lp(j.lW, j.rW, 0.5); return moveJ(j, anchor[0] - m[0], anchor[1] - m[1]); };
export const fkFeet = (p: Pose, groundX: number, groundY: number): J => { const j = fk(p, [0, 0]); const low = Math.max(j.lF[1], j.rF[1], j.lK[1], j.rK[1]) + LEN.stroke / 2; return moveJ(j, groundX, groundY - low); };
export const fkLow = (p: Pose, groundX: number, groundY: number): J => { // lowest point of any joint on the ground (lying, sitting)
  const j = fk(p, [0, 0]); const low = Math.max(...(Object.values(j) as P[]).map((q) => q[1])) + LEN.stroke / 2; return moveJ(j, groundX, groundY - low);
};

/* ---------- IK ---------- */
const bend = (a: P, b: P, l1: number, l2: number, hintX: number, hintY = 0): P => {
  const dx = b[0] - a[0], dy = b[1] - a[1]; let d = Math.hypot(dx, dy); const ux = dx / (d || 1), uy = dy / (d || 1); d = Math.min(d, l1 + l2 - 0.01);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d); const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let px = -uy, py = ux; if (px * hintX + py * hintY < 0) { px = -px; py = -py; }
  return [a[0] + ux * x + px * h, a[1] + uy * x + py * h];
};
const reach = (a: P, b: P, l: number): P => { const dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy); if (d <= l) return b; return [a[0] + dx / d * l, a[1] + dy / d * l]; };
export const ik = (o: {hip: P; t: number; h: number; lF: P; rF: P; lW: P; rW: P; face: number}): J => {
  const H = o.hip; const N = add(H, o.t, LEN.torso), S = add(H, o.t, LEN.torso * 0.84), Hd = add(N, o.h, LEN.neck + LEN.head * 0.6);
  const lF = reach(H, o.lF, LEG - 0.5), rF = reach(H, o.rF, LEG - 0.5);
  const lK = bend(H, lF, LEN.th, LEN.sh, o.face, -0.2), rK = bend(H, rF, LEN.th, LEN.sh, o.face, -0.2);
  const lW = reach(S, o.lW, LEN.ua + LEN.fa - 0.5), rW = reach(S, o.rW, LEN.ua + LEN.fa - 0.5);
  const lE = bend(S, lW, LEN.ua, LEN.fa, -o.face, 0.4), rE = bend(S, rW, LEN.ua, LEN.fa, -o.face, 0.4);
  return {H, N, Hd, S, lE, lW, rE, rW, lK, lF, rK, rF};
};

/* ---------- draw ---------- */
export type Look = {color: string; glow?: string; glowR?: number; eyes?: number; eyeColor?: string; horns?: number; hornColor?: string; finger?: number; opacity?: number; outline?: string};
const path = (pts: P[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('');
export const Figure: React.FC<{j: J; look: Look; s?: number}> = ({j, look, s = 1}) => {
  const sw = LEN.stroke * s; const c = look.color;
  const lineP = {fill: 'none', stroke: c, strokeWidth: sw, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const};
  const hr = LEN.head * s; const [hx, hy] = j.Hd;
  const up = Math.atan2(j.Hd[1] - j.N[1], j.Hd[0] - j.N[0]) * 180 / Math.PI + 90; // head orientation
  return (
    <g opacity={look.opacity ?? 1} style={{filter: look.glow ? `drop-shadow(0 0 ${look.glowR ?? 10}px ${look.glow})` : undefined}}>
      {look.outline && <g><path d={path([j.lF, j.lK, j.H, j.rK, j.rF])} {...lineP} stroke={look.outline} strokeWidth={sw + 6} /><path d={path([j.H, j.N])} {...lineP} stroke={look.outline} strokeWidth={sw + 6} /><path d={path([j.lW, j.lE, j.S, j.rE, j.rW])} {...lineP} stroke={look.outline} strokeWidth={sw + 6} /><circle cx={hx} cy={hy} r={hr + 3} fill={look.outline} /></g>}
      <path d={path([j.lF, j.lK, j.H, j.rK, j.rF])} {...lineP} />
      <path d={path([j.H, j.N])} {...lineP} />
      <path d={path([j.lW, j.lE, j.S, j.rE, j.rW])} {...lineP} />
      <circle cx={hx} cy={hy} r={hr} fill={c} />
      {look.finger ? <path d={`M${j.rW[0]} ${j.rW[1]} l1 ${-22 * look.finger * s}`} {...lineP} strokeWidth={sw * 0.62} /> : null}
      {look.eyes ? (
        <g transform={`translate(${hx} ${hy}) rotate(${up})`} style={{filter: `drop-shadow(0 0 6px ${look.eyeColor ?? '#FF2D3A'}) drop-shadow(0 0 14px ${look.eyeColor ?? '#FF2D3A'})`}} opacity={look.eyes}>
          <ellipse cx={-8 * s} cy={-2 * s} rx={5 * s} ry={3.2 * s * look.eyes} fill={look.eyeColor ?? '#FF2D3A'} />
          <ellipse cx={8 * s} cy={-2 * s} rx={5 * s} ry={3.2 * s * look.eyes} fill={look.eyeColor ?? '#FF2D3A'} />
        </g>
      ) : null}
      {look.horns ? (
        <g transform={`translate(${hx} ${hy}) rotate(${up})`} opacity={look.horns} style={{filter: `drop-shadow(0 0 8px ${look.hornColor ?? '#D4FF1E'})`}}>
          <path d="M-10 -18 C -18 -38, -30 -46, -42 -50 C -31 -40, -24 -29, -20 -14 Z" fill={look.hornColor ?? '#D4FF1E'} transform={`scale(${s})`} />
          <path d="M10 -18 C 18 -38, 30 -46, 42 -50 C 31 -40, 24 -29, 20 -14 Z" fill={look.hornColor ?? '#D4FF1E'} transform={`scale(${s})`} />
        </g>
      ) : null}
    </g>
  );
};
/* motion-blurred figure: draws sub-frame samples */
export const BlurFig: React.FC<{at: (f: number) => J; f: number; look: Look; samples?: number; span?: number}> = ({at, f, look, samples = 4, span = 0.9}) => {
  const now = at(f); const prev = at(f - span); const v = Math.hypot(now.H[0] - prev.H[0], now.H[1] - prev.H[1]) + Math.hypot(now.Hd[0] - prev.Hd[0], now.Hd[1] - prev.Hd[1]);
  if (v < 6) return <Figure j={now} look={look} />;
  return (
    <g>
      {Array.from({length: samples}).map((_, i) => { const k = (i + 1) / samples; return <Figure key={i} j={at(f - span * k)} look={{...look, opacity: (look.opacity ?? 1) * 0.22 * (1 - k * 0.6), glow: undefined}} />; })}
      <Figure j={now} look={look} />
    </g>
  );
};

/* ---------- pose library ---------- */
export const STAND: Pose = {t: 180, h: 180, lu: 10, lf: 4, ru: -10, rf: -4, lt: 6, ls: 2, rt: -6, rs: -2};
export const LOOK_DOWN: Pose = {t: 176, h: 160, lu: 12, lf: 6, ru: -8, rf: -2, lt: 6, ls: 2, rt: -6, rs: -2};
export const FLAIL = (f: number): Pose => { const s = Math.sin(f * 0.55), c = Math.cos(f * 0.47); return {t: 180 + 10 * s, h: 190 + 12 * c, lu: 150 + 40 * s, lf: 190 + 40 * c, ru: -150 - 40 * c, rf: -190 - 30 * s, lt: 30 + 25 * c, ls: -10 + 30 * s, rt: -25 - 25 * s, rs: 15 - 30 * c}; };
export const LIE: Pose = {t: -92, h: -96, lu: -150, lf: -170, ru: 30, rf: 75, lt: 96, ls: 88, rt: 84, rs: 100};
export const KNEEL: Pose = {t: 168, h: 150, lu: 30, lf: 20, ru: 50, rf: 10, lt: 85, ls: 2, rt: -8, rs: -95};
export const HANG: Pose = {t: 180, h: 182, lu: 172, lf: 178, ru: 188, rf: 182, lt: 4, ls: -2, rt: -6, rs: 2};
export const hangSwing = (f: number, k = 0): Pose => { const s = Math.sin(f * 0.22 + k), c = Math.cos(f * 0.31 + k); return {t: 180 + 3 * s, h: 184 + 5 * c, lu: 172 + 3 * s, lf: 178, ru: 188 + 3 * s, rf: 182, lt: 4 + 14 * s, ls: -2 + 10 * c, rt: -6 - 12 * c, rs: 2 - 10 * s}; };
export const PULLUP: Pose = {t: 170, h: 160, lu: 30, lf: 150, ru: 40, rf: 160, lt: 40, ls: -10, rt: 10, rs: -20};
export const CROUCH: Pose = {t: 160, h: 165, lu: 40, lf: 20, ru: 60, rf: 30, lt: 115, ls: 5, rt: 95, rs: -5};
export const SHUSH: Pose = {t: 180, h: 182, lu: 8, lf: 3, ru: 100, rf: 224, lt: 6, ls: 2, rt: -6, rs: -2};
export const laugh = (f: number): Pose => { const s = Math.sin(f * 0.85); return {t: 196 + 4 * s, h: 208 + 6 * s, lu: 30, lf: 150 + 8 * s, ru: 100, rf: 98, lt: 6, ls: 2, rt: -10, rs: -6}; };
export const pointAt = (f: number): Pose => { const s = Math.sin(f * 0.6); return {t: 184 + 2 * s, h: 190 + 3 * s, lu: 20, lf: 10, ru: 96, rf: 94, lt: 6, ls: 2, rt: -8, rs: -4}; };
export const walkFK = (p: number): Pose => { const s = Math.sin(p), c = Math.cos(p); return {t: 176, h: 178, lu: -22 * s, lf: -22 * s + 14, ru: 22 * s, rf: 22 * s + 14, lt: 26 * s, ls: 26 * s - 18 * Math.max(0, c), rt: -26 * s, rs: -26 * s - 18 * Math.max(0, -c)}; };
export const flip = (p: Pose): Pose => ({t: -p.t, h: -p.h, lu: -p.lu, lf: -p.lf, ru: -p.ru, rf: -p.rf, lt: -p.lt, ls: -p.ls, rt: -p.rt, rs: -p.rs});
export const PROUD_P: Pose = {t: 180, h: 186, lu: 24, lf: 16, ru: -24, rf: -16, lt: 9, ls: 4, rt: -9, rs: -4};

/* re-solve one arm of an existing pose to reach a target (keeps the rest of the body) */
export const armTo = (j: J, side: 'l' | 'r', target: P, hint = -1): J => {
  const W = reach(j.S, target, LEN.ua + LEN.fa - 0.5); const E = bend(j.S, W, LEN.ua, LEN.fa, hint, 0.4);
  return side === 'l' ? {...j, lE: E, lW: W} : {...j, rE: E, rW: W};
};
