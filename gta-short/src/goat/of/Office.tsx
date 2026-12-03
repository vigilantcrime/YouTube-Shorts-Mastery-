/* GOAT "office satire" engine — reverse-engineered from a silent three-character desk loop.
   One locked scene (a slow breathing drift), pendant lamps, a long desk with the brand plate and wire bins,
   soft-shaded mannequins, two labels with live counters, a glitch label swap for the twist, no captions. */
import React from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';

export const W = 1080, H = 1920, LIME = '#D4FF1E', RED = '#E8202F', MONO = 'OFMono';
export const DESK = 1100; // desk top surface y
export const XL = 250, XM = 540, XR = 830;
export type P = [number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const lp = (a: P, b: P, k: number): P => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
export const ease = (x: number) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const kk = (f: number, a: number, b: number, e: (x: number) => number = ease) => e((f - a) / (b - a));
export const outE = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
/* a hop from a to b with an arc */
export const arc = (a: P, b: P, k: number, h = 80): P => { const q = clamp01(k); return [lerp(a[0], b[0], q), lerp(a[1], b[1], q) - Math.sin(q * Math.PI) * h]; };
/* keyframed value */
export const keys = (f: number, ks: [number, number][], e = ease) => {
  if (f <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) { const [a, A] = ks[i], [b, B] = ks[i + 1]; if (f <= b) return lerp(A, B, e((f - a) / Math.max(1, b - a))); }
  return ks[ks.length - 1][1];
};
export const keysP = (f: number, ks: [number, P][], e = ease): P => [keys(f, ks.map(([t, p]) => [t, p[0]]), e), keys(f, ks.map(([t, p]) => [t, p[1]]), e)];

/* ---------- mannequin ---------- */
export type Tone = 'hero' | 'grey' | 'dark' | 'boss';
const TONES: Record<Tone, [string, string, string]> = {
  hero: ['#FFFFFF', '#E9E9E6', '#B9B9B4'],
  grey: ['#C9C9CC', '#9C9CA1', '#6B6B70'],
  dark: ['#9A9AA0', '#76767C', '#4E4E54'],
  boss: ['#BDBDC1', '#8F8F95', '#626268'],
};
export type Face = {eyes?: 'open' | 'half' | 'closed' | 'wide' | 'smug' | 'happy'; brow?: number; mouth?: 'none' | 'flat' | 'smile' | 'frown' | 'o' | 'grin'};
export type Arm = P | 'relax' | 'down' | 'desk' | 'hip';
export type ManProps = {
  x: number; y: number; s?: number; tone?: Tone; tilt?: number; head?: number; look?: P; face?: Face;
  armL?: Arm; armR?: Arm; tie?: boolean; shades?: boolean; cap?: string; walk?: number; legs?: boolean; glow?: string; opacity?: number; lanyard?: string; hair?: boolean;
};
const UA = 44, FA = 42, T = 86, HR = 36, SHW = 25;
const rotv = (v: P, deg: number): P => { const a = deg * Math.PI / 180; return [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)]; };
const add = (a: P, b: P, k = 1): P => [a[0] + b[0] * k, a[1] + b[1] * k];
const ik2 = (sh: P, tgt: P, l1: number, l2: number, hint: P): [P, P] => {
  let dx = tgt[0] - sh[0], dy = tgt[1] - sh[1]; let d = Math.hypot(dx, dy) || 1; const ux = dx / d, uy = dy / d; d = Math.min(d, l1 + l2 - 0.5);
  const W2: P = [sh[0] + ux * d, sh[1] + uy * d];
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d); const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let px = -uy, py = ux; if (px * hint[0] + py * hint[1] < 0) { px = -px; py = -py; }
  return [[sh[0] + ux * x + px * h, sh[1] + uy * x + py * h], W2];
};
export const manGeo = (m: ManProps) => {
  const s = m.s ?? 2.3; const tilt = m.tilt ?? 0; const bob = m.walk !== undefined ? Math.abs(Math.sin(m.walk)) * -6 : 0;
  const hip: P = [m.x, m.y + bob];
  const neck = add(hip, rotv([0, -T * s], tilt));
  const headC = add(neck, rotv([0, -(HR + 6) * s], tilt + (m.head ?? 0) * 0.4));
  const shL = add(hip, rotv([-SHW * s, -(T - 10) * s], tilt)), shR = add(hip, rotv([SHW * s, -(T - 10) * s], tilt));
  const armPose = (a: Arm | undefined, sh: P, side: number): [P, P] => {
    const hint: P = [side, 0.5];
    if (a === undefined || a === 'down') return ik2(sh, add(sh, [side * 14 * s, 82 * s]), UA * s, FA * s, hint);
    if (a === 'desk') return ik2(sh, [sh[0] + side * 2 * s - side * 20 * s, DESK - 6], UA * s, FA * s, hint);
    if (a === 'hip') return ik2(sh, add(hip, [side * 30 * s, -16 * s]), UA * s, FA * s, [side, -0.2]);
    if (a === 'relax') return ik2(sh, add(headC, rotv([side * HR * 0.72 * s, -HR * 0.35 * s], tilt)), UA * s, FA * s, [side, -1.2]);
    return ik2(sh, a, UA * s, FA * s, hint);
  };
  // screen-left arm = 'L'
  const [eL, wL] = armPose(m.armL, shL, -1); const [eR, wR] = armPose(m.armR, shR, 1);
  return {s, hip, neck, headC, shL, shR, eL, wL, eR, wR};
};
export const Man: React.FC<ManProps & {id: string}> = (m) => {
  const g = manGeo(m); const {s} = g; const [c0, c1, c2] = TONES[m.tone ?? 'grey']; const id = m.id;
  const limb = (pts: P[], w: number, key: string) => (
    <g key={key}>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={c2} strokeWidth={w * s} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={c1} strokeWidth={w * s * 0.82} strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={pts.map((p) => [p[0] - 2 * s, p[1] - 2.5 * s].join(',')).join(' ')} fill="none" stroke={c0} strokeOpacity={0.55} strokeWidth={w * s * 0.3} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
  const legs = () => {
    if (!m.legs) return null; const ph = m.walk ?? 0; const out: React.ReactNode[] = [];
    [-1, 1].forEach((side, i) => { const sw = Math.sin(ph + i * Math.PI) * 18 * s; const hp = add(g.hip, [side * 12 * s, 0]); const knee = add(hp, [sw * 0.5, 44 * s]); const foot = add(knee, [sw, 42 * s]); out.push(limb([hp, knee, foot], 22, `lg${i}`)); });
    return out;
  };
  const f = m.face ?? {}; const eyes = f.eyes ?? 'open'; const brow = f.brow ?? 0; const [lx, ly] = m.look ?? [0, 0];
  const headTilt = (m.tilt ?? 0) + (m.head ?? 0);
  return (
    <g opacity={m.opacity ?? 1} style={m.glow ? {filter: `drop-shadow(0 0 ${14}px ${m.glow})`} : undefined}>
      <defs>
        <radialGradient id={`hd${id}`} cx="0.36" cy="0.3" r="0.75"><stop offset="0" stopColor={c0} /><stop offset="0.55" stopColor={c1} /><stop offset="1" stopColor={c2} /></radialGradient>
        <linearGradient id={`tr${id}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={c0} /><stop offset="0.5" stopColor={c1} /><stop offset="1" stopColor={c2} /></linearGradient>
      </defs>
      {legs()}
      {limb([g.shR, g.eR, g.wR], 22, 'aR0')}
      {/* torso */}
      {(() => { const up = rotv([0, -1], m.tilt ?? 0); const sd = rotv([1, 0], m.tilt ?? 0); const top = add(g.neck, up, 4 * s), bot = add(g.hip, up, -8 * s);
        const p = [add(top, sd, -27 * s), add(top, sd, 27 * s), add(bot, sd, 24 * s), add(bot, sd, -24 * s)];
        return <path d={`M${p[0].join(' ')} Q ${add(top, up, 8 * s).join(' ')} ${p[1].join(' ')} L ${p[2].join(' ')} Q ${add(bot, up, -10 * s).join(' ')} ${p[3].join(' ')} Z`} fill={`url(#tr${id})`} />; })()}
      {m.tie && (() => { const up = rotv([0, -1], m.tilt ?? 0); const sd = rotv([1, 0], m.tilt ?? 0); const a = add(g.neck, up, -2 * s); const b = add(g.neck, up, -64 * s);
        return <g><path d={`M${add(a, sd, -6 * s).join(' ')} L ${add(a, sd, 6 * s).join(' ')} L ${add(a, up, -8 * s).join(' ')} Z`} fill={RED} /><path d={`M${add(a, up, -6 * s).join(' ')} L ${add(add(b, sd, 9 * s), up, 10 * s).join(' ')} L ${b.join(' ')} L ${add(add(b, sd, -9 * s), up, 10 * s).join(' ')} Z`} fill={RED} /></g>; })()}
      {m.lanyard && (() => { const up = rotv([0, -1], m.tilt ?? 0); const sd = rotv([1, 0], m.tilt ?? 0); const a = add(g.neck, up, -2 * s); const card = add(g.neck, up, -48 * s);
        return <g><path d={`M${add(a, sd, -14 * s).join(' ')} L ${card.join(' ')} L ${add(a, sd, 14 * s).join(' ')}`} fill="none" stroke={LIME} strokeWidth={2.4 * s} /><rect x={card[0] - 16 * s} y={card[1]} width={32 * s} height={20 * s} rx={2 * s} fill="#111" stroke={LIME} strokeWidth={1.4 * s} /><text x={card[0]} y={card[1] + 13 * s} textAnchor="middle" fontFamily={MONO} fontSize={7 * s} fill={LIME}>{m.lanyard}</text></g>; })()}
      {/* head */}
      <circle cx={g.headC[0]} cy={g.headC[1]} r={HR * s} fill={`url(#hd${id})`} />
      <g transform={`translate(${g.headC[0]} ${g.headC[1]}) rotate(${headTilt}) scale(${s})`}>
        {m.hair && <path d="M-34 -10 Q -30 -40 0 -38 Q 30 -40 34 -10 Q 20 -26 0 -24 Q -20 -26 -34 -10 Z" fill="#2A2A2E" />}
        {/* brows */}
        {[-1, 1].map((sd) => <line key={sd} x1={sd * 5 + lx * 3} y1={-13 + ly * 2} x2={sd * 19 + lx * 3} y2={-13 + ly * 2} stroke="#1B1B1D" strokeWidth={2.8} strokeLinecap="round" transform={`rotate(${-sd * brow * 16} ${sd * 12 + lx * 3} ${-13 + ly * 2})`} />)}
        {/* eyes */}
        {[-1, 1].map((sd) => { const cx = sd * 12 + lx * 5, cy = 2 + ly * 4;
          if (eyes === 'closed') return <path key={sd} d={`M${cx - 6} ${cy} Q ${cx} ${cy + 4} ${cx + 6} ${cy}`} stroke="#1B1B1D" strokeWidth={2.4} fill="none" strokeLinecap="round" />;
          if (eyes === 'happy') return <path key={sd} d={`M${cx - 6} ${cy + 2} Q ${cx} ${cy - 5} ${cx + 6} ${cy + 2}`} stroke="#1B1B1D" strokeWidth={2.6} fill="none" strokeLinecap="round" />;
          const ry = eyes === 'half' || eyes === 'smug' ? 3 : eyes === 'wide' ? 7.5 : 6; const rx = eyes === 'wide' ? 5.5 : 4.4;
          return <g key={sd}><ellipse cx={cx} cy={cy + (eyes === 'half' || eyes === 'smug' ? 2 : 0)} rx={rx} ry={ry} fill="#141416" /><circle cx={cx + 1.4} cy={cy - ry * 0.4} r={1.3} fill="#fff" />
            {(eyes === 'half' || eyes === 'smug') && <line x1={cx - 6} y1={cy - 1} x2={cx + 6} y2={cy - 1} stroke="#141416" strokeWidth={2} />}</g>; })}
        {f.mouth && f.mouth !== 'none' && (() => { const y = 18 + ly * 2, x = lx * 3;
          if (f.mouth === 'smile') return <path d={`M${x - 8} ${y} Q ${x} ${y + 6} ${x + 8} ${y}`} stroke="#1B1B1D" strokeWidth={2.4} fill="none" strokeLinecap="round" />;
          if (f.mouth === 'grin') return <path d={`M${x - 10} ${y - 1} Q ${x} ${y + 10} ${x + 10} ${y - 1} Z`} fill="#1B1B1D" />;
          if (f.mouth === 'frown') return <path d={`M${x - 8} ${y + 4} Q ${x} ${y - 2} ${x + 8} ${y + 4}`} stroke="#1B1B1D" strokeWidth={2.4} fill="none" strokeLinecap="round" />;
          if (f.mouth === 'o') return <ellipse cx={x} cy={y + 1} rx={3.6} ry={4.6} fill="#1B1B1D" />;
          return <line x1={x - 6} y1={y + 1} x2={x + 6} y2={y + 1} stroke="#1B1B1D" strokeWidth={2.2} strokeLinecap="round" />; })()}
        {m.shades && <g><rect x={-22} y={-4} width={17} height={11} rx={3} fill="#0E0E10" /><rect x={5} y={-4} width={17} height={11} rx={3} fill="#0E0E10" /><line x1={-5} y1={0} x2={5} y2={0} stroke="#0E0E10" strokeWidth={2} /></g>}
        {m.cap && <g><path d="M-35 -12 A 35 30 0 0 1 35 -12 Z" fill={m.cap} /><path d="M-6 -12 L 46 -10 Q 48 -6 40 -5 L -6 -6 Z" fill={m.cap} /></g>}
      </g>
      {limb([g.shL, g.eL, g.wL], 22, 'aL0')}
      <circle cx={g.wL[0]} cy={g.wL[1]} r={11 * s} fill={c1} /><circle cx={g.wR[0]} cy={g.wR[1]} r={11 * s} fill={c1} />
    </g>
  );
};

/* ---------- set ---------- */
export const Lamp: React.FC<{x: number; on?: number}> = ({x, on = 1}) => (
  <g>
    <line x1={x} y1={0} x2={x} y2={470} stroke="#3A3A3E" strokeWidth={2} />
    <polygon points={`${x - 70},530 ${x + 70},530 ${x + 300},${DESK} ${x - 300},${DESK}`} fill="url(#cone)" opacity={on} />
    <path d={`M${x - 74} 528 Q ${x - 72} 470 ${x} 466 Q ${x + 72} 470 ${x + 74} 528 Z`} fill="#4A4A4E" stroke="#2A2A2D" strokeWidth={2} />
    <ellipse cx={x} cy={528} rx={72} ry={10} fill="#FFF1CF" opacity={0.35 + 0.65 * on} style={{filter: `drop-shadow(0 0 ${22 * on}px #FFE2A0)`}} />
    <ellipse cx={x} cy={DESK + 6} rx={250} ry={26} fill="#FFE9B8" opacity={0.12 * on} style={{filter: 'blur(18px)'}} />
  </g>
);
export const Chair: React.FC<{x: number; tilt?: number}> = ({x, tilt = 0}) => (
  <g transform={`rotate(${tilt} ${x} ${DESK})`}><rect x={x - 112} y={DESK - 400} width={224} height={360} rx={40} fill="#C9D3E0" fillOpacity={0.08} stroke="#C9D3E0" strokeOpacity={0.25} strokeWidth={3} /></g>
);
export const Bin: React.FC<{x: number; children?: React.ReactNode}> = ({x, children}) => (
  <g>
    <rect x={x - 98} y={1350} width={196} height={22} fill="none" stroke="#C9CCD2" strokeOpacity={0.7} strokeWidth={3} />
    <g clipPath={`url(#bin${x})`}>{children}</g>
    <defs><clipPath id={`bin${x}`}><rect x={x - 96} y={1300} width={192} height={236} /></clipPath></defs>
    {Array.from({length: 7}).map((_, i) => <line key={i} x1={x - 92 + i * 30.6} y1={1372} x2={x - 92 + i * 30.6} y2={1530} stroke="#C9CCD2" strokeOpacity={0.3} strokeWidth={2} />)}
    {Array.from({length: 6}).map((_, i) => <line key={i} x1={x - 92} y1={1372 + i * 31.6} x2={x + 92} y2={1372 + i * 31.6} stroke="#C9CCD2" strokeOpacity={0.3} strokeWidth={2} />)}
    <rect x={x - 92} y={1372} width={184} height={158} fill="none" stroke="#C9CCD2" strokeOpacity={0.4} strokeWidth={2} />
  </g>
);
export const DeskBack: React.FC = () => (
  <g>
    <rect x={0} y={DESK - 14} width={W} height={40} fill="url(#desktop)" />
    <rect x={0} y={DESK - 14} width={W} height={3} fill="#C8C8C4" opacity={0.6} />
  </g>
);
export const DeskFront: React.FC<{plate?: string}> = ({plate = 'GOATOFUGC'}) => (
  <g>
    <rect x={0} y={DESK + 24} width={W} height={1470 - DESK - 24} fill="url(#deskfront)" />
    <rect x={0} y={DESK + 24} width={W} height={4} fill="#000" opacity={0.4} />
    <g transform={`translate(${XM} 1246)`}>
      <rect x={-100} y={-30} width={200} height={60} rx={4} fill="#2C2C30" stroke="#4A4A50" strokeWidth={2} />
      <text x={0} y={2} textAnchor="middle" fontFamily={MONO} fontSize={22} letterSpacing="0.28em" fill="#D9D9DC">{plate}</text>
      <rect x={-46} y={12} width={92} height={3} fill={LIME} opacity={0.85} />
    </g>
  </g>
);

/* ---------- UI: labels + counters ---------- */
const GL = '!#%&*+=?@ABCDEFGHJKLMNPQRSTUVWXYZ0123456789';
export const glitchText = (a: string, b: string, k: number, seed: number) => {
  if (k <= 0) return a; if (k >= 1) return b; const n = Math.max(a.length, b.length);
  return Array.from({length: n}).map((_, i) => { const r = Math.abs(Math.sin(seed * 12.9 + i * 78.2)) ; return r < k ? (b[i] ?? '') : r < k + 0.35 ? GL[Math.floor(Math.abs(Math.sin(seed * 3.1 + i * 7.7)) * GL.length)] : (a[i] ?? ''); }).join('');
};
export type Icon = 'none' | 'box' | 'pound' | 'heart' | 'cart' | 'clock' | 'star' | 'x' | 'v' | 'doc';
export const IconArt: React.FC<{i: Icon; c: string}> = ({i, c}) => {
  switch (i) {
    case 'none': return null;
    case 'box': return <g><rect x={-12} y={-10} width={24} height={20} rx={2} fill={c} /><rect x={-3} y={-10} width={6} height={8} fill="#000" opacity={0.35} /></g>;
    case 'pound': return <text x={0} y={11} textAnchor="middle" fontFamily={MONO} fontSize={30} fill={c}>£</text>;
    case 'heart': return <path d="M0 10 L -11 -1 A 6 6 0 0 1 0 -8 A 6 6 0 0 1 11 -1 Z" fill={c} />;
    case 'cart': return <g><path d="M-14 -9 L -9 -9 L -5 6 L 10 6 L 13 -4 L -7 -4" fill="none" stroke={c} strokeWidth={3} strokeLinejoin="round" /><circle cx={-3} cy={11} r={2.6} fill={c} /><circle cx={8} cy={11} r={2.6} fill={c} /></g>;
    case 'clock': return <g><circle r={12} fill="none" stroke={c} strokeWidth={3} /><path d="M0 -7 L 0 0 L 5 4" stroke={c} strokeWidth={3} fill="none" strokeLinecap="round" /></g>;
    case 'star': return <path d="M0 -12 L 3.5 -3.7 L 12 -3.7 L 5.2 1.6 L 7.6 10.5 L 0 5.4 L -7.6 10.5 L -5.2 1.6 L -12 -3.7 L -3.5 -3.7 Z" fill={c} />;
    case 'x': return <path d="M-9 -9 L 9 9 M9 -9 L -9 9" stroke={c} strokeWidth={4} strokeLinecap="round" />;
    case 'v': return <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontSize={26} fill={c}>v</text>;
    case 'doc': return <g><path d="M-9 -12 L 5 -12 L 10 -7 L 10 12 L -9 12 Z" fill={c} /><line x1={-5} y1={-2} x2={6} y2={-2} stroke="#000" strokeWidth={2} opacity={0.5} /><line x1={-5} y1={4} x2={6} y2={4} stroke="#000" strokeWidth={2} opacity={0.5} /></g>;
  }
};
export type Side = {x: number; label: string; label2?: string; swapAt?: number; icon: Icon; value: number | string; color?: string};
export const fmt = (v: number, money = false) => (money ? '£' : '') + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const LabelCounter: React.FC<Side & {f: number; bump?: number}> = ({x, label, label2, swapAt, icon, value, color = '#F2F2F2', f, bump = 0}) => {
  const k = swapAt !== undefined && label2 ? clamp01((f - swapAt) / 12) : 0; const glitching = k > 0 && k < 1;
  const text = label2 ? glitchText(label, label2, k, Math.floor(f / 2)) : label;
  const jx = glitching ? Math.sin(f * 9.1) * 5 : 0;
  const val = typeof value === 'number' ? fmt(value) : value;
  const ic = icon !== 'none'; const w = val.length * 28 + (ic ? 50 : 0);
  return (
    <g>
      {glitching && <text x={x + jx + 4} y={283} textAnchor="middle" fontFamily={MONO} fontSize={34} letterSpacing="0.22em" fill={RED} opacity={0.6}>{text}</text>}
      {glitching && <text x={x + jx - 4} y={283} textAnchor="middle" fontFamily={MONO} fontSize={34} letterSpacing="0.22em" fill={LIME} opacity={0.6}>{text}</text>}
      <text x={x + jx} y={283} textAnchor="middle" fontFamily={MONO} fontSize={34} letterSpacing="0.22em" fill="#F2F2F2">{text}</text>
      <g transform={`translate(${x} 352) scale(${1 + 0.08 * bump})`}>
        {ic && <g transform={`translate(${-w / 2 + 16} 0) scale(1.25)`}><IconArt i={icon} c={color} /></g>}
        <text x={-w / 2 + (ic ? 50 : 0)} y={2} fontFamily={MONO} fontSize={52} letterSpacing="0.03em" fill={color} dominantBaseline="middle">{val}</text>
      </g>
    </g>
  );
};

/* ---------- props ---------- */
export const Box: React.FC<{x: number; y: number; s?: number; r?: number; stamped?: number; label?: string; lime?: boolean}> = ({x, y, s = 1, r = 0, stamped = 0, label, lime}) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-38} y={-56} width={76} height={56} rx={3} fill={lime ? '#C7E85A' : '#C9A577'} stroke={lime ? '#8FA83A' : '#9C7C52'} strokeWidth={2} />
    <rect x={-38} y={-56} width={76} height={8} fill={lime ? '#B5D445' : '#B8935F'} />
    <rect x={-6} y={-56} width={12} height={20} fill={lime ? '#A9C640' : '#B08A58'} />
    {stamped > 0 && <g opacity={stamped}><rect x={-16} y={-30} width={32} height={18} fill="none" stroke={RED} strokeWidth={3} /><line x1={-10} y1={-21} x2={10} y2={-21} stroke={RED} strokeWidth={3} /></g>}
    {label && <text x={0} y={-14} textAnchor="middle" fontFamily={MONO} fontSize={13} fill="#3A2A18">{label}</text>}
  </g>
);
export const Coin: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><ellipse cx={0} cy={0} rx={16} ry={16} fill={LIME} stroke="#8FA83A" strokeWidth={2.5} /><text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontSize={20} fill="#2E3A0E">£</text></g>
);
export const Note: React.FC<{x: number; y: number; text: string; s?: number; r?: number; color?: string; ink?: string; w?: number}> = ({x, y, text, s = 1, r = 0, color = '#F2EFE6', ink = '#1B1B1D', w}) => {
  const ww = w ?? Math.max(90, text.length * 13 + 26);
  return <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><rect x={-ww / 2} y={-22} width={ww} height={44} rx={4} fill={color} stroke="#000" strokeOpacity={0.35} strokeWidth={2} /><text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontSize={19} letterSpacing="0.06em" fill={ink}>{text}</text></g>;
};
export const Envelope: React.FC<{x: number; y: number; s?: number; r?: number; text?: string; lime?: boolean}> = ({x, y, s = 1, r = 0, text, lime}) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <rect x={-48} y={-30} width={96} height={60} rx={4} fill={lime ? '#D4FF1E' : '#F2EFE6'} stroke="#000" strokeOpacity={0.35} strokeWidth={2} />
    <path d="M-48 -30 L 0 6 L 48 -30" fill="none" stroke="#000" strokeOpacity={0.35} strokeWidth={2} />
    {text && <text x={0} y={24} textAnchor="middle" fontFamily={MONO} fontSize={15} fill="#1B1B1D">{text}</text>}
  </g>
);
export const Laptop: React.FC<{x: number; y: number; s?: number; screen?: string; open?: number; text?: string}> = ({x, y, s = 1, screen = '#BFD7FF', open = 1, text}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-70 0 L 70 0 L 78 8 L -78 8 Z" fill="#B9BBC0" stroke="#6B6D72" strokeWidth={2} />
    <g transform={`scale(1 ${Math.max(0.02, open)})`}><path d="M-62 0 L -66 -86 L 66 -86 L 62 0 Z" fill="#2A2B30" stroke="#6B6D72" strokeWidth={2} /><rect x={-58} y={-80} width={116} height={74} rx={3} fill={screen} opacity={0.92} />
      {text && <text x={0} y={-36} textAnchor="middle" fontFamily={MONO} fontSize={16} fill="#111">{text}</text>}</g>
  </g>
);
export const Phone: React.FC<{x: number; y: number; s?: number; r?: number; screen?: string}> = ({x, y, s = 1, r = 0, screen = '#BFD7FF'}) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><rect x={-14} y={-26} width={28} height={52} rx={6} fill="#111" stroke="#55575E" strokeWidth={2} /><rect x={-11} y={-21} width={22} height={40} rx={3} fill={screen} /></g>
);
export const Pop: React.FC<{x: number; y: number; t: number; f: number; text: string; color?: string; ink?: string; dur?: number; rise?: number}> = ({x, y, t, f, text, color = LIME, ink = '#111', dur = 30, rise = 50}) => {
  const lf = f - t; if (lf < 0 || lf > dur) return null; const k = lf / dur; const o = Math.min(1, lf / 4) * (1 - clamp01((lf - dur + 8) / 8));
  const w = text.length * 14 + 30;
  return <g opacity={o} transform={`translate(${x} ${y - rise * outE(k)}) scale(${0.8 + 0.2 * Math.min(1, lf / 5)})`}><rect x={-w / 2} y={-20} width={w} height={40} rx={20} fill={color} /><text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontSize={20} fill={ink}>{text}</text></g>;
};

/* ---------- frame ---------- */
const useOfFont = () => {
  const [h] = React.useState(() => delayRender('of-font')); const [ok, setOk] = React.useState(false);
  React.useEffect(() => { new FontFace(MONO, `url(${staticFile('pt/sharetech.woff2')})`).load().then((x) => { document.fonts.add(x); setOk(true); continueRender(h); }); }, [h]);
  return ok;
};
export type StoryDef = {id: string; dur: number; title: string; L: (f: number) => Side & {bump?: number}; R: (f: number) => Side & {bump?: number}; lamps?: (f: number) => [number, number];
  Back?: React.FC<{f: number}>; Scene: React.FC<{f: number}>; Bins?: React.FC<{f: number}>; plate?: string; sfx: [number, string][]};
export const OfficeReel: React.FC<{s: StoryDef}> = ({s}) => {
  const ok = useOfFont(); const f = useCurrentFrame();
  if (!ok) return null;
  const z = 1 + 0.028 * (f / s.dur); const dx = Math.sin(f / s.dur * Math.PI) * 8;
  const fade = Math.max(1 - clamp01(f / 6), clamp01((f - (s.dur - 16)) / 14));
  const [onL, onR] = s.lamps ? s.lamps(f) : [1, 1];
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF1CF" stopOpacity={0.1} /><stop offset="1" stopColor="#FFF1CF" stopOpacity={0.02} /></linearGradient>
          <linearGradient id="desktop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#A9A9A6" /><stop offset="1" stopColor="#6C6C69" /></linearGradient>
          <linearGradient id="deskfront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38383C" /><stop offset="0.6" stopColor="#242427" /><stop offset="1" stopColor="#151517" /></linearGradient>
          <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#121214" /><stop offset="1" stopColor="#000" /></linearGradient>
          <radialGradient id="vig" cx="0.5" cy="0.5" r="0.75"><stop offset="0.6" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.7} /></radialGradient>
        </defs>
        <g transform={`translate(${540 + dx} 960) scale(${z}) translate(-540 -960)`}>
          <rect x={-100} y={1470} width={1280} height={600} fill="url(#floor)" />
          <Lamp x={XL} on={onL} /><Lamp x={XR} on={onR} />
          {s.Back && <s.Back f={f} />}
          <s.Scene f={f} />
          <DeskFront plate={s.plate} />
          {s.Bins ? <s.Bins f={f} /> : <><Bin x={XL} /><Bin x={XR} /></>}
          <LabelCounter {...s.L(f)} f={f} />
          <LabelCounter {...s.R(f)} f={f} />
        </g>
        <rect x={0} y={0} width={W} height={H} fill="url(#vig)" />
        <rect x={0} y={0} width={W} height={H} fill="#000" opacity={fade} />
      </svg>
    </AbsoluteFill>
  );
};

/* ---------- more props + helpers ---------- */
export const typeHands = (f: number, cx: number, y = DESK - 36): [P, P] => [
  [cx - 36 + Math.sin(f * 1.3) * 9, y - Math.abs(Math.sin(f * 1.7)) * 10],
  [cx + 36 + Math.sin(f * 1.1 + 1) * 9, y - Math.abs(Math.sin(f * 1.5 + 2)) * 10],
];
export const Bag: React.FC<{x: number; y: number; s?: number; text?: string; lime?: boolean}> = ({x, y, s = 1, text, lime}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-34 0 Q -44 -40 -18 -58 L -24 -72 L 24 -72 L 18 -58 Q 44 -40 34 0 Z" fill={lime ? LIME : '#C9B48A'} stroke="#000" strokeOpacity={0.35} strokeWidth={2.5} />
    <rect x={-20} y={-64} width={40} height={7} rx={3} fill="#7A5E3A" />
    <text x={0} y={-18} textAnchor="middle" fontFamily={MONO} fontSize={text && text.length > 5 ? 15 : 20} fill="#2A1E10">{text ?? '£'}</text>
  </g>
);
export const Doc: React.FC<{x: number; y: number; s?: number; r?: number; title?: string; stamp?: string; stampK?: number}> = ({x, y, s = 1, r = 0, title = 'CV', stamp, stampK = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
    <path d="M-34 -44 L 22 -44 L 34 -32 L 34 44 L -34 44 Z" fill="#F2EFE6" stroke="#000" strokeOpacity={0.35} strokeWidth={2} />
    <text x={-24} y={-22} fontFamily={MONO} fontSize={15} fill="#1B1B1D">{title}</text>
    {[-6, 6, 18, 30].map((yy) => <line key={yy} x1={-24} y1={yy} x2={22} y2={yy} stroke="#9A978F" strokeWidth={2} />)}
    {stamp && stampK > 0 && <g opacity={Math.min(1, stampK * 1.5)} transform={`rotate(-16) scale(${1 + (1 - stampK) * 0.8})`}><rect x={-38} y={-14} width={76} height={28} fill="none" stroke={RED} strokeWidth={3.5} /><text x={0} y={7} textAnchor="middle" fontFamily={MONO} fontSize={stamp.length > 7 ? 12 : 16} fill={RED}>{stamp}</text></g>}
  </g>
);
export const Bubble: React.FC<{x: number; y: number; text: string; o?: number; side?: number}> = ({x, y, text, o = 1, side = 1}) => {
  const w = text.length * 14 + 34;
  return <g opacity={o} transform={`translate(${x} ${y}) scale(${0.8 + 0.2 * o})`}><rect x={-w / 2} y={-28} width={w} height={50} rx={16} fill="#F4F4F4" /><path d={`M${side * 10} 20 L ${side * 26} 42 L ${side * 30} 20 Z`} fill="#F4F4F4" /><text x={0} y={5} textAnchor="middle" fontFamily={MONO} fontSize={21} fill="#111">{text}</text></g>;
};
export const Cube: React.FC<{x: number; y: number; s?: number; q?: number; tag?: string; shine?: number}> = ({x, y, s = 1, q = 0, tag, shine = 0}) => {
  const rough = (1 - q) * 9; const c = q > 0.6 ? LIME : '#9B9BA0';
  const pts = Array.from({length: 12}).map((_, i) => { const a = (i / 12) * Math.PI * 2; const r = 34 + Math.sin(i * 2.7 + 1) * rough; return [Math.cos(a) * r * 1.0, Math.sin(a) * r * 0.9 - 34]; });
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {q > 0.95 ? <rect x={-32} y={-66} width={64} height={64} rx={8} fill={c} stroke="#5E7300" strokeWidth={2.5} /> : <path d={`M${pts.map((p) => p.join(' ')).join(' L ')} Z`} fill={c} stroke="#00000055" strokeWidth={2.5} />}
      {shine > 0 && <g opacity={shine}><rect x={-32} y={-66} width={64} height={64} rx={8} fill="#E9E9EE" stroke="#FFFFFF" strokeWidth={3} style={{filter: 'drop-shadow(0 0 10px #FFFFFF)'}} /><path d="M-18 -56 L -6 -56 L -24 -14 L -32 -14 Z" fill="#fff" opacity={0.7} /></g>}
      {tag && <g transform="translate(0 -84)"><rect x={-28} y={-15} width={56} height={26} rx={4} fill="#111" stroke="#777" strokeWidth={1.5} /><text x={0} y={4} textAnchor="middle" fontFamily={MONO} fontSize={17} fill="#EEE">{tag}</text></g>}
    </g>
  );
};
export const Mug: React.FC<{x: number; y: number; s?: number; text?: string}> = ({x, y, s = 1, text = 'THANKS'}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><rect x={-26} y={-58} width={52} height={58} rx={6} fill="#F2F2F2" stroke="#999" strokeWidth={2} /><path d="M26 -46 Q 44 -46 44 -30 Q 44 -14 26 -14" fill="none" stroke="#F2F2F2" strokeWidth={8} /><text x={0} y={-24} textAnchor="middle" fontFamily={MONO} fontSize={11} fill="#333">{text}</text></g>
);
export const Clock: React.FC<{x: number; y: number; mins: number}> = ({x, y, mins}) => {
  const h = (mins / 60) % 12, m = mins % 60;
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={58} fill="#E9E9E6" stroke="#4A4A4E" strokeWidth={6} />
      {Array.from({length: 12}).map((_, i) => <line key={i} x1={0} y1={-48} x2={0} y2={-40} stroke="#333" strokeWidth={3} transform={`rotate(${i * 30})`} />)}
      <line x1={0} y1={0} x2={0} y2={-28} stroke="#111" strokeWidth={6} strokeLinecap="round" transform={`rotate(${h * 30})`} />
      <line x1={0} y1={0} x2={0} y2={-44} stroke="#111" strokeWidth={4} strokeLinecap="round" transform={`rotate(${m * 6})`} />
      <circle r={5} fill={RED} />
    </g>
  );
};
export const Sweat: React.FC<{x: number; y: number; f: number}> = ({x, y, f}) => (
  <g>{[0, 1].map((i) => { const t = ((f * 0.06 + i * 0.5) % 1); return <path key={i} d="M0 -10 Q 7 2 0 8 Q -7 2 0 -10 Z" fill="#9ED0FF" opacity={0.9 * (1 - t)} transform={`translate(${x + i * 22} ${y + t * 40})`} />; })}</g>
);
