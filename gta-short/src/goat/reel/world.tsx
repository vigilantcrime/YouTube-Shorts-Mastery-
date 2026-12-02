/* GOAT reels shared world engine (the Reel 2 v2 standard): one unbroken camera over one world.
   Stage = background, parallax slabs, glossy floor + reflection, grain, vignette, caption, end mark. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Mark} from '../kit';
import {clamp01, ease, kk, lerp} from './rig2';

export const W = 1080, H = 1920, LIME = '#D4FF1E', RED = '#FF2D3A', FPS = 30;
export type Cam = {x: number; y: number; z: number; r: number};
export const mixC = (a: Cam, b: Cam, k: number): Cam => ({x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), z: lerp(a.z, b.z, k), r: lerp(a.r, b.r, k)});
export const camKeys = (KF: [number, Cam][]) => (f: number): Cam => {
  if (f <= KF[0][0]) return KF[0][1];
  for (let i = 0; i < KF.length - 1; i++) { const [a, A] = KF[i], [b, B] = KF[i + 1]; if (f <= b) return mixC(A, B, ease((f - a) / (b - a))); }
  return KF[KF.length - 1][1];
};
export const shake = (c: Cam, f: number, t0: number, dur: number, amp: number): Cam => {
  if (f < t0 || f >= t0 + dur) return c; const a = (1 - (f - t0) / dur) * amp; return {...c, x: c.x + Math.sin(f * 2.1) * a, y: c.y + Math.cos(f * 2.7) * a};
};

const FAR = Array.from({length: 26}).map((_, i) => { const a = Math.sin(i * 12.9898) * 43758.5453; const r = a - Math.floor(a); const b = Math.sin(i * 78.233) * 12345.678; const r2 = b - Math.floor(b); return [-500 + r * 2100, -2200 + r2 * 2300, 50 + ((i * 37) % 90), 0.2 + ((i * 13) % 10) / 30] as const; });

/* world-space SVG with camera. `reflect` renders mirrored under y=0 (keep it cheap). */
export const Stage: React.FC<{cam: Cam; fade?: number; ground?: boolean; mark?: number; tint?: string; reflect?: React.ReactNode; children: React.ReactNode; anchorY?: number; far?: boolean}> = ({cam: c, fade = 1, ground = true, mark = 700, tint = '#141416', reflect, children, anchorY = 1150, far = true}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0}}>
    <defs>
      <linearGradient id="gnd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tint} /><stop offset="1" stopColor="#000" /></linearGradient>
      <clipPath id="below"><rect x={-6000} y={0} width={14000} height={6000} /></clipPath>
    </defs>
    <g opacity={fade} transform={`translate(540 ${anchorY}) rotate(${c.r}) scale(${c.z}) translate(${-c.x} ${-c.y})`}>
      {far && <g transform={`translate(${c.x * 0.6} ${c.y * 0.6})`}>{FAR.map(([x, y, w, o], i) => <rect key={i} x={x} y={y} width={w} height={w * 0.28} fill="#151517" stroke="#26262A" strokeWidth={2} opacity={o} />)}</g>}
      {ground && <>
        <rect x={-5000} y={0} width={11000} height={5000} fill="url(#gnd)" />
        <line x1={-5000} y1={0} x2={6000} y2={0} stroke="#fff" strokeOpacity={0.2} strokeWidth={2} />
        <text x={mark} y={300} textAnchor="middle" fontFamily="Mono" fontSize={22} letterSpacing="0.5em" fill="#fff" opacity={0.1}>GOATOFUGC</text>
        {reflect && <g clipPath="url(#below)"><g transform="scale(1 -1)" opacity={0.16} style={{filter: 'blur(3px)'}}>{reflect}</g></g>}
      </>}
      {children}
    </g>
  </svg>
);

export type Cap = [number, number, string];
export const Caption: React.FC<{f: number; caps: Cap[]; good: RegExp; bad: RegExp; top?: number; backdrop?: boolean}> = ({f, caps, good, bad, top = 430, backdrop}) => {
  const c = caps.find(([a, b]) => f >= a && f < b); if (!c) return null;
  const [a, b, text] = c; const shown = text.slice(0, Math.floor((f - a) * 1.8));
  return (
    <div style={{position: 'absolute', left: 40, right: 40, top, textAlign: 'center', fontFamily: 'Mono', fontSize: 40, lineHeight: 1.5, letterSpacing: '0.15em', color: '#fff', opacity: clamp01((b - f) / 8), textShadow: '0 0 18px rgba(255,255,255,0.35), 0 2px 0 #000'}}>
      {shown.split('\n').map((line, i) => <div key={i}><span style={backdrop ? {background: 'rgba(0,0,0,0.72)', padding: '4px 14px', borderRadius: 10, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'} : undefined}>{line.split(' ').map((w, j) => <span key={j} style={{color: good.test(w) ? LIME : bad.test(w) ? RED : '#fff'}}>{w} </span>)}</span></div>)}
    </div>
  );
};
export const Overlays: React.FC<{f: number; endAt: number}> = ({f, endAt}) => {
  const endK = kk(f, endAt, endAt + 14);
  return (
    <>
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
    </>
  );
};
export const Frame: React.FC<{children: React.ReactNode}> = ({children}) => (
  <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #0B0B0D 0%, #000 75%)', overflow: 'hidden'}}>{children}</AbsoluteFill>
);

/* ---------- reusable effects (world space) ---------- */
export const Burst: React.FC<{f: number; t: number; x: number; y: number; color?: string; n?: number; dur?: number; spread?: number}> = ({f, t, x, y, color = LIME, n = 12, dur = 22, spread = 1}) => {
  const lf = f - t; if (lf < 0 || lf > dur) return null;
  return <g>{Array.from({length: n}).map((_, k) => { const a = (k / n) * Math.PI * 2 + k; const d = lf * (5 + (k % 3) * 2.5) * spread; return <circle key={k} cx={x + Math.cos(a) * d * 1.4} cy={y + Math.sin(a) * d * 0.8 + lf * lf * 0.15} r={3.6 * (1 - lf / dur)} fill={color} />; })}</g>;
};
export const Puff: React.FC<{f: number; t: number; x: number; y: number; dur?: number; size?: number}> = ({f, t, x, y, dur = 40, size = 1}) => {
  const lf = f - t; if (lf < 0 || lf > dur) return null;
  return <g>{Array.from({length: 16}).map((_, k) => { const s = k % 2 ? 1 : -1; const d = Math.sqrt(lf) * (12 + (k % 5) * 7) * size; return <circle key={k} cx={x + s * d * 2.1} cy={y - 8 - Math.sin((k / 16) * Math.PI) * d * 0.5} r={(9 + (k % 4) * 6) * size} fill="#BFBFBA" opacity={0.26 * (1 - lf / dur)} style={{filter: 'blur(6px)'}} />; })}</g>;
};
export const Glow: React.FC<{x: number; y: number; rx: number; ry: number; color?: string; o?: number; blur?: number}> = ({x, y, rx, ry, color = LIME, o = 0.15, blur = 50}) => <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={color} opacity={o} style={{filter: `blur(${blur}px)`}} />;
export const Slab: React.FC<{x: number; y: number; w: number; h?: number; color?: string; face?: string; side?: string; label?: string; glow?: number; o?: number; fs?: number}> = ({x, y, w, h = 62, color = LIME, face = '#10140A', side = '#2A3409', label, glow = 8, o = 1, fs = 40}) => (
  <g opacity={o} style={{filter: glow ? `drop-shadow(0 0 ${glow}px ${color})` : undefined}}>
    <polygon points={`${x},${y} ${x + w},${y} ${x + w + 20},${y - 16} ${x + 20},${y - 16}`} fill={color} opacity={0.85} />
    <rect x={x} y={y} width={w} height={h} fill={face} stroke={color} strokeWidth={3} />
    <polygon points={`${x + w},${y} ${x + w + 20},${y - 16} ${x + w + 20},${y + h - 16} ${x + w},${y + h}`} fill={side} />
    {label && <text x={x + w / 2} y={y + h / 2 + fs * 0.37} textAnchor="middle" fontFamily="Anton" fontSize={fs} letterSpacing="0.04em" fill={color}>{label}</text>}
  </g>
);
