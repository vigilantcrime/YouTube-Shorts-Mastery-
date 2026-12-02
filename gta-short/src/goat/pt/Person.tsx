/* GOAT split-screen series: a dressed, faceless flat character drawn over the rig2 joint set (world units, 1 wu = 2.4 px at the start). */
import React from 'react';
import {J, P} from '../reel/rig2';

export const OUT = '#0B0B0B';
export const SKIN = '#F4F4F2';
export type Outfit = {
  top: 'puffer' | 'hoodie' | 'bomber' | 'tee' | 'suit' | 'track' | 'coat' | 'shirt'; topC: string; trimC?: string; inner?: string;
  bottom: 'jeans' | 'ripped' | 'trousers' | 'joggers' | 'shorts'; botC: string; shoeC: string;
  hat?: 'cap' | 'beanie'; hatC?: string; shades?: boolean; hair?: 'bun' | 'short' | 'long'; hairC?: string;
};
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1]];
const addv = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
const norm = (v: P): P => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const pts = (p: P[]) => p.map((q, i) => `${i ? 'L' : 'M'}${q[0].toFixed(2)} ${q[1].toFixed(2)}`).join('');

const Limb: React.FC<{p: P[]; c: string; w: number}> = ({p, c, w}) => (
  <g>
    <path d={pts(p)} fill="none" stroke={OUT} strokeWidth={w + 5} strokeLinecap="round" strokeLinejoin="round" />
    <path d={pts(p)} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);

/* side: 0 = facing camera, 1 = full profile. face: +1 looks to +x, -1 to -x */
const WS = {puffer: 44, hoodie: 40, bomber: 40, tee: 36, suit: 38, track: 38, coat: 40, shirt: 37} as const;
const shoulderW = (o: Outfit, side: number) => WS[o.top] * (1 - 0.36 * side);
/* push arms and legs out to the clothes' width (front view), so limbs hang outside the body; items anchor to this too */
export const widen = (j: J, o: Outfit, side: number): J => {
  const u = norm(sub(j.N, j.H)); const p: P = [-u[1], u[0]];
  const a = (shoulderW(o, side) - 10) * (1 - side), g = 13 * (1 - side);
  return {...j, lE: addv(j.lE, p, a), lW: addv(j.lW, p, a), rE: addv(j.rE, p, -a), rW: addv(j.rW, p, -a), lK: addv(j.lK, p, g), lF: addv(j.lF, p, g), rK: addv(j.rK, p, -g), rF: addv(j.rF, p, -g)};
};
export const Person: React.FC<{j: J; o: Outfit; side?: number; face?: number; opacity?: number}> = ({j: j0, o, side = 0, face = 1, opacity = 1}) => {
  const j = widen(j0, o, side);
  const u = norm(sub(j.N, j.H)); // up along the torso
  const p: P = [-u[1], u[0]]; // perpendicular
  const prof = side > 0.5;
  const wS = shoulderW(o, side);
  const wH = (o.top === 'puffer' ? 35 : o.top === 'coat' ? 34 : 29) * (1 - 0.3 * side);
  const hem = o.top === 'coat' ? 46 : o.top === 'puffer' ? 16 : o.top === 'suit' ? 14 : 11;
  const sh = addv(j.S, u, 7);
  const torso: P[] = [addv(sh, p, wS), addv(sh, p, -wS), addv(addv(j.H, p, -wH), u, -hem), addv(addv(j.H, p, wH), u, -hem)];
  const legOff = 13 * (1 - side);
  const hipL = addv(j.H, p, legOff), hipR = addv(j.H, p, -legOff);
  const armW = o.top === 'puffer' ? 25 : o.top === 'tee' || o.top === 'shirt' ? 19 : 22;
  const legW = o.bottom === 'joggers' ? 27 : 25;
  const shA = (wS - 10) * (1 - side); const shL = addv(j.S, p, shA), shR = addv(j.S, p, -shA);
  // which arm is behind in profile: the one on the far side
  const armL = <Arm key="l" s={prof ? j.S : shL} e={j.lE} w={j.lW} o={o} armW={armW} />;
  const armR = <Arm key="r" s={prof ? j.S : shR} e={j.rE} w={j.rW} o={o} armW={armW} />;
  const back = prof ? (face > 0 ? armL : armR) : null;
  const front = prof ? (face > 0 ? armR : armL) : null;
  const legs = [
    <Leg key="l" h={prof ? j.H : hipL} k={j.lK} f={j.lF} o={o} w={legW} side={side} face={face} />,
    <Leg key="r" h={prof ? j.H : hipR} k={j.rK} f={j.rF} o={o} w={legW} side={side} face={face} />,
  ];
  const hr = 21; const [hx, hy] = j.Hd;
  const tilt = Math.atan2(j.Hd[0] - j.N[0], -(j.Hd[1] - j.N[1])) * 180 / Math.PI;
  return (
    <g opacity={opacity}>
      {o.top === 'hoodie' && !prof && <path d={`M${hx - 24} ${j.N[1] + 6} Q ${hx} ${j.N[1] - 18} ${hx + 24} ${j.N[1] + 6}`} fill={o.topC} stroke={OUT} strokeWidth={2.5} />}
      {back}
      {legs}
      <path d={pts(torso) + 'Z'} fill={o.topC} stroke={OUT} strokeWidth={2.6} strokeLinejoin="round" />
      <TopDetail o={o} torso={torso} u={u} p={p} j={j} side={side} wS={wS} hem={hem} />
      {prof ? front : [armL, armR]}
      <line x1={j.N[0]} y1={j.N[1]} x2={hx} y2={hy} stroke={OUT} strokeWidth={11} strokeLinecap="round" />
      <line x1={j.N[0]} y1={j.N[1]} x2={hx} y2={hy} stroke={SKIN} strokeWidth={7} strokeLinecap="round" />
      {o.hair === 'long' && <path d={`M${hx - 19} ${hy} Q ${hx - 22} ${hy + 30} ${hx - 12} ${hy + 34} L ${hx + 12} ${hy + 34} Q ${hx + 22} ${hy + 30} ${hx + 19} ${hy} Z`} fill={o.hairC ?? '#2B2B2B'} stroke={OUT} strokeWidth={2.4} />}
      <circle cx={hx} cy={hy} r={hr} fill={SKIN} stroke={OUT} strokeWidth={2.8} />
      <g transform={`translate(${hx} ${hy}) rotate(${tilt})`}>
        {o.hair === 'bun' && <g><circle cx={-face * 6} cy={-22} r={8} fill={o.hairC ?? '#2B2B2B'} stroke={OUT} strokeWidth={2.2} /><path d="M-19 -2 A 19 19 0 0 1 19 -2 Q 0 -12 -19 -2 Z" fill={o.hairC ?? '#2B2B2B'} stroke={OUT} strokeWidth={2.2} /></g>}
        {o.hair === 'short' && <path d="M-19 -3 A 19 19 0 0 1 19 -3 Q 2 -9 -19 -3 Z" fill={o.hairC ?? '#2B2B2B'} stroke={OUT} strokeWidth={2.2} />}
        {o.hair === 'long' && <path d="M-19 -2 A 19 19 0 0 1 19 -2 Q 0 -10 -19 -2 Z" fill={o.hairC ?? '#2B2B2B'} stroke={OUT} strokeWidth={2.2} />}
        {o.hat === 'cap' && <g>
          <path d="M-19.5 -4 A 19.5 19.5 0 0 1 19.5 -4 Z" fill={o.hatC ?? '#1A1A1A'} stroke={OUT} strokeWidth={2.4} />
          {prof ? <path d={`M${face * 4} -5 L ${face * 31} -3 Q ${face * 33} 0 ${face * 28} 1 L ${face * 2} 0 Z`} fill={o.hatC ?? '#1A1A1A'} stroke={OUT} strokeWidth={2.2} />
            : <ellipse cx={0} cy={-2} rx={24} ry={5} fill={o.hatC ?? '#1A1A1A'} stroke={OUT} strokeWidth={2.2} />}
          <circle cx={prof ? -face * 4 : 0} cy={-15} r={2.4} fill={o.trimC ?? '#EDEDED'} />
        </g>}
        {o.hat === 'beanie' && <g><path d="M-20 -1 A 20 21 0 0 1 20 -1 Z" fill={o.hatC ?? '#2A2A2A'} stroke={OUT} strokeWidth={2.4} /><rect x={-21} y={-7} width={42} height={8} rx={3} fill={o.hatC ?? '#2A2A2A'} stroke={OUT} strokeWidth={2.2} /></g>}
        {o.shades && (prof ? <rect x={face > 0 ? 4 : -19} y={-1} width={15} height={7} rx={2.5} fill="#111" />
          : <g><rect x={-15} y={-2} width={13} height={8} rx={3} fill="#111" /><rect x={2} y={-2} width={13} height={8} rx={3} fill="#111" /><line x1={-2} y1={1} x2={2} y2={1} stroke="#111" strokeWidth={2} /></g>)}
      </g>
    </g>
  );
};

const Arm: React.FC<{s: P; e: P; w: P; o: Outfit; armW: number}> = ({s, e, w, o, armW}) => {
  const short = o.top === 'tee';
  return (
    <g>
      {short ? <><Limb p={[e, w]} c={SKIN} w={15} /><Limb p={[s, e]} c={o.topC} w={armW} /></> : <Limb p={[s, e, w]} c={o.topC} w={armW} />}
      {o.top === 'puffer' && [0.35, 0.7].map((k) => { const a = k < 0.5 ? s : e, b = k < 0.5 ? e : w; const m: P = [a[0] + (b[0] - a[0]) * 0.55, a[1] + (b[1] - a[1]) * 0.55]; const d = norm(sub(b, a)); const q: P = [-d[1], d[0]];
        return <line key={k} x1={m[0] + q[0] * 8} y1={m[1] + q[1] * 8} x2={m[0] - q[0] * 8} y2={m[1] - q[1] * 8} stroke="rgba(0,0,0,0.22)" strokeWidth={1.6} />; })}
      {o.top === 'track' && <path d={pts([s, e, w])} fill="none" stroke={o.trimC ?? '#fff'} strokeWidth={2.4} strokeLinecap="round" transform="translate(2 0)" />}
      <circle cx={w[0]} cy={w[1]} r={11} fill={SKIN} stroke={OUT} strokeWidth={2.4} />
    </g>
  );
};

const Leg: React.FC<{h: P; k: P; f: P; o: Outfit; w: number; side: number; face: number}> = ({h, k, f, o, w, side, face}) => {
  const shorts = o.bottom === 'shorts';
  const prof = side > 0.5;
  const shoeL = prof ? -10 * face : -16, shoeR = prof ? 27 * face : 16;
  return (
    <g>
      {shorts ? <><Limb p={[k, f]} c={SKIN} w={17} /><Limb p={[h, [h[0] + (k[0] - h[0]) * 0.75, h[1] + (k[1] - h[1]) * 0.75]]} c={o.botC} w={w + 2} /></> : <Limb p={[h, k, f]} c={o.botC} w={w} />}
      {o.bottom === 'ripped' && !prof && [0.45, 0.85].map((t) => { const m: P = [h[0] + (k[0] - h[0]) * t, h[1] + (k[1] - h[1]) * t]; return <g key={t}><line x1={m[0] - 5} y1={m[1]} x2={m[0] + 5} y2={m[1]} stroke="#F2F2F2" strokeWidth={2.6} strokeLinecap="round" /><line x1={m[0] - 3} y1={m[1] + 5} x2={m[0] + 4} y2={m[1] + 5} stroke="#F2F2F2" strokeWidth={2} strokeLinecap="round" /></g>; })}
      {o.bottom === 'joggers' && <circle cx={f[0]} cy={f[1] - 6} r={0} />}
      <path d={`M${f[0] + Math.min(shoeL, shoeR)} ${f[1] + 9} L ${f[0] + Math.max(shoeL, shoeR)} ${f[1] + 9} Q ${f[0] + Math.max(shoeL, shoeR) + 2} ${f[1] - 1} ${f[0] + (shoeL + shoeR) / 2} ${f[1] - 3} Q ${f[0] + Math.min(shoeL, shoeR) - 2} ${f[1] - 1} ${f[0] + Math.min(shoeL, shoeR)} ${f[1] + 9} Z`} fill={o.shoeC} stroke={OUT} strokeWidth={2.4} strokeLinejoin="round" />
    </g>
  );
};

const TopDetail: React.FC<{o: Outfit; torso: P[]; u: P; p: P; j: J; side: number; wS: number; hem: number}> = ({o, torso, u, p, j, side, wS, hem}) => {
  const prof = side > 0.5;
  const along = (t: number, s: number): P => addv(addv(j.H, u, -hem + (hem + 7 + 92 * 0.84) * t), p, s);
  if (o.top === 'puffer') return (
    <g>
      {[0.22, 0.44, 0.66, 0.86].map((t) => { const a = along(t, wS * 0.98), b = along(t, -wS * 0.98); return <line key={t} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke="rgba(0,0,0,0.2)" strokeWidth={1.8} />; })}
      {!prof && <><path d={pts([along(1, 4), along(0, 3)])} stroke={o.inner ?? '#1E1E1E'} strokeWidth={6} /><path d={pts([along(1.02, -12), along(0.88, 0), along(1.02, 12)])} fill="none" stroke={o.trimC ?? '#D9D9D9'} strokeWidth={4} /></>}
    </g>
  );
  if (o.top === 'hoodie') return (
    <g>
      {!prof && <><rect x={j.H[0] - 15} y={j.H[1] - 34} width={30} height={16} rx={5} fill="rgba(0,0,0,0.12)" stroke="rgba(0,0,0,0.3)" strokeWidth={1.4} />
        <line x1={j.N[0] - 5} y1={j.N[1] + 6} x2={j.N[0] - 6} y2={j.N[1] + 24} stroke="#EEE" strokeWidth={1.8} /><line x1={j.N[0] + 5} y1={j.N[1] + 6} x2={j.N[0] + 6} y2={j.N[1] + 24} stroke="#EEE" strokeWidth={1.8} /></>}
      <path d={pts([along(1.0, wS * 0.6), along(1.06, 0), along(1.0, -wS * 0.6)])} fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth={2} />
    </g>
  );
  if (o.top === 'bomber') return <g><path d={pts([along(0.02, wS * 0.85), along(0.02, -wS * 0.85)])} stroke={o.trimC ?? '#333'} strokeWidth={6} />{!prof && <line x1={j.N[0]} y1={j.N[1] + 8} x2={j.H[0]} y2={j.H[1] + 8} stroke="rgba(0,0,0,0.3)" strokeWidth={1.6} />}</g>;
  if (o.top === 'suit' || o.top === 'coat') return !prof ? (
    <g><path d={pts([along(0.98, -14), along(0.62, 0), along(0.98, 14)])} fill={o.inner ?? '#EDEDED'} stroke={OUT} strokeWidth={2} />
      {o.top === 'suit' && <path d={pts([along(0.95, 0), along(0.64, 3), along(0.6, 0), along(0.64, -3)]) + 'Z'} fill={o.trimC ?? '#222'} />}
      <line x1={along(0.6, 0)[0]} y1={along(0.6, 0)[1]} x2={along(0, 0)[0]} y2={along(0, 0)[1]} stroke="rgba(0,0,0,0.3)" strokeWidth={1.6} /></g>
  ) : null;
  if (o.top === 'track') return <g>{!prof && <line x1={j.N[0]} y1={j.N[1] + 6} x2={j.H[0]} y2={j.H[1] + 6} stroke={o.trimC ?? '#fff'} strokeWidth={2} />}</g>;
  if (o.top === 'shirt') return <g>{!prof && <><path d={pts([along(1.0, -9), along(0.9, 0), along(1.0, 9)])} fill="none" stroke={OUT} strokeWidth={2} />{[0.75, 0.55, 0.35].map((t) => { const q = along(t, 0); return <circle key={t} cx={q[0]} cy={q[1]} r={1.6} fill="#333" />; })}</>}</g>;
  return null;
};
