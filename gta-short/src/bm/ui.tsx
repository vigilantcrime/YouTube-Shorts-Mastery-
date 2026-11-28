/* CASE MAP interface kit: chips, pins, cards, dossiers, stamps, counters, tiles, arcs, chrome. */
import React from 'react';
import {Easing, interpolate, Img, staticFile} from 'remotion';
import {BM, hexA} from './map';

export const FONT = {display: 'Anton', hero: 'HeroBlack', ui: 'In5', uiR: 'In4', uiB: 'UIBold', mono: 'Mono'};
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const rp = (t: number, a: number, b: number, x = 0, y = 1, e: (v: number) => number = Easing.out(Easing.cubic)) => interpolate(t, [a, b], [x, y], {...cl, easing: e});
export const inOut = (t: number, t0: number, t1: number, fin = 0.3, fout = 0.3) => Math.min(rp(t, t0, t0 + fin), 1 - rp(t, t1 - fout, t1, 0, 1, Easing.in(Easing.cubic)));
export const pop = (t: number, t0: number) => { if (t < t0) return 0; const x = t - t0; return 1 - Math.exp(-9 * x) * Math.cos(13 * x); };

/* ---------- chip ---------- */
export type CV = 'blue' | 'red' | 'gold' | 'dark' | 'ink';
const chipCol: Record<CV, [string, string, string]> = {
  blue: ['rgba(10,26,58,0.92)', BM.blue, BM.ink], red: ['rgba(60,6,16,0.92)', BM.red, '#FFD6DC'], gold: ['rgba(40,30,8,0.92)', BM.gold, BM.goldHi],
  dark: ['rgba(5,11,26,0.88)', 'rgba(143,193,255,0.35)', BM.ink], ink: [BM.ink, BM.ink, BM.void],
};
export const Chip: React.FC<{text: string; v?: CV; size?: number; mono?: boolean; sub?: string; dot?: boolean; style?: React.CSSProperties}> = ({text, v = 'dark', size = 22, mono = true, sub, dot, style}) => {
  const [bg, bd, fg] = chipCol[v];
  return (
    <div style={{display: 'inline-flex', flexDirection: 'column', gap: 4, padding: `${size * 0.42}px ${size * 0.7}px`, background: bg, border: `1.5px solid ${bd}`, borderRadius: 8,
      boxShadow: `0 8px 24px rgba(0,0,0,0.45), 0 0 18px ${hexA(v === 'ink' ? '#ffffff' : bd.startsWith('#') ? bd : '#2F7BFF', 0.18)}`, whiteSpace: 'nowrap', ...style}}>
      <div style={{display: 'flex', alignItems: 'center', gap: size * 0.45, fontFamily: mono ? FONT.mono : FONT.uiB, fontSize: size, letterSpacing: mono ? '0.14em' : '0.02em', color: fg, lineHeight: 1}}>
        {dot && <span style={{width: size * 0.42, height: size * 0.42, borderRadius: 99, background: bd}} />}{text}
      </div>
      {sub && <div style={{fontFamily: FONT.uiR, fontSize: size * 0.72, color: BM.mute, letterSpacing: '0.02em', lineHeight: 1.1}}>{sub}</div>}
    </div>
  );
};

/* ---------- entry wrapper ---------- */
export const Enter: React.FC<{t: number; t0: number; t1?: number; x: number; y: number; from?: 'up' | 'down' | 'left' | 'right' | 'pop' | 'none'; anchor?: 'c' | 'tl' | 'bl' | 'bc' | 'tc'; z?: number; tilt?: number; children: React.ReactNode}> =
  ({t, t0, t1 = 1e9, x, y, from = 'up', anchor = 'c', z = 1, tilt = 0, children}) => {
    if (t < t0 - 0.05 || t > t1 + 0.05) return null;
    const k = rp(t, t0, t0 + 0.38, 0, 1, Easing.out(Easing.back(1.25))); const o = inOut(t, t0, t1, 0.22, 0.28);
    const d = (1 - k) * 46;
    const dx = from === 'left' ? -d : from === 'right' ? d : 0, dy = from === 'up' ? d : from === 'down' ? -d : 0;
    const s = from === 'pop' ? 0.6 + 0.4 * k : 0.94 + 0.06 * k;
    const tr = anchor === 'c' ? 'translate(-50%,-50%)' : anchor === 'tl' ? '' : anchor === 'bl' ? 'translate(0,-100%)' : anchor === 'bc' ? 'translate(-50%,-100%)' : 'translate(-50%,0)';
    return <div style={{position: 'absolute', left: x, top: y, transform: `${tr} translate(${dx}px,${dy}px) perspective(1400px) rotateY(${tilt}deg) scale(${s * z})`, opacity: o, transformOrigin: 'center'}}>{children}</div>;
  };

/* ---------- map pin with leader line and label ---------- */
export const Pin: React.FC<{t: number; t0: number; t1?: number; x: number; y: number; k?: number; label?: string; sub?: string; v?: CV; color?: string; lead?: number; side?: 1 | -1; area?: number}> =
  ({t, t0, t1 = 1e9, x, y, k = 1, label, sub, v = 'blue', color = BM.blue, lead = 120, side = 1, area = 0}) => {
    if (t < t0 || t > t1 + 0.4) return null;
    const a = inOut(t, t0, t1, 0.25, 0.35); const p = pop(t, t0); const ph = ((t - t0) % 1.6) / 1.6;
    const lk = rp(t, t0 + 0.12, t0 + 0.45); const lx = x + side * lead * 0.42 * lk, ly = y - lead * lk;
    return (
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, opacity: a, pointerEvents: 'none'}}>
        <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible'}}>
          {area > 0 && <ellipse cx={x} cy={y} rx={area * k} ry={area * k * 0.62} fill={hexA(color, 0.12)} stroke={color} strokeWidth={2} strokeDasharray="6 6" />}
          <ellipse cx={x} cy={y} rx={(14 + 46 * ph) * k} ry={(14 + 46 * ph) * k * 0.62} fill="none" stroke={color} strokeWidth={2} opacity={1 - ph} />
          <ellipse cx={x} cy={y} rx={9 * k * p} ry={9 * k * p * 0.62} fill={color} />
          <circle cx={x} cy={y} r={4.5 * p} fill="#fff" />
          {label && <line x1={x} y1={y} x2={lx} y2={ly} stroke={color} strokeWidth={2} opacity={lk} />}
          {label && <circle cx={lx} cy={ly} r={3.5} fill={color} opacity={lk} />}
        </svg>
        {label && lk > 0.05 && <div style={{position: 'absolute', left: lx, top: ly, transform: `translate(${side > 0 ? 8 : -8}px,-50%) translateX(${side > 0 ? '0' : '-100%'}) scale(${0.85 + 0.15 * lk})`, transformOrigin: side > 0 ? 'left center' : 'right center', opacity: lk}}>
          <Chip text={label} sub={sub} v={v} size={21} dot />
        </div>}
      </div>
    );
  };

/* ---------- card + tags + source line ---------- */
export type Tag = 'ARCHIVE' | 'RECONSTRUCTION' | 'ILLUSTRATIVE' | 'RECORD' | 'MAP';
const tagCol: Record<Tag, string> = {ARCHIVE: BM.blue, RECONSTRUCTION: BM.amber, ILLUSTRATIVE: '#9AA3B5', RECORD: BM.blue, MAP: BM.blue};
export const TagChip: React.FC<{tag: Tag; size?: number}> = ({tag, size = 15}) => (
  <div style={{display: 'inline-flex', alignItems: 'center', gap: 8, padding: '5px 10px', borderRadius: 5, background: 'rgba(5,11,26,0.85)', border: `1.5px solid ${tagCol[tag]}`,
    fontFamily: FONT.mono, fontSize: size, letterSpacing: '0.2em', color: tagCol[tag]}}><span style={{width: 7, height: 7, borderRadius: 9, background: tagCol[tag]}} />{tag}</div>
);
export const Card: React.FC<{w: number; h?: number; tag?: Tag; title?: string; src?: string; children?: React.ReactNode; accent?: string; pad?: number}> =
  ({w, h, tag, title, src, children, accent = BM.blue, pad = 22}) => (
    <div style={{width: w, height: h, position: 'relative', background: 'linear-gradient(160deg, rgba(16,34,68,0.96), rgba(6,14,32,0.96))', borderRadius: 14,
      border: `1.5px solid ${hexA(accent, 0.7)}`, boxShadow: `0 30px 80px rgba(0,0,0,0.6), 0 0 40px ${hexA(accent, 0.15)}`, padding: pad, boxSizing: 'border-box', overflow: 'hidden'}}>
      {(tag || title) && <div style={{display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14}}>
        {tag && <TagChip tag={tag} />}{title && <div style={{fontFamily: FONT.mono, fontSize: 17, letterSpacing: '0.2em', color: BM.mute}}>{title}</div>}
      </div>}
      {children}
      {src && <div style={{position: 'absolute', left: pad, right: pad, bottom: 12, fontFamily: FONT.mono, fontSize: 13, color: 'rgba(200,210,230,0.65)', letterSpacing: '0.04em', whiteSpace: 'nowrap', overflow: 'hidden'}}>{src}</div>}
    </div>
  );
export const Photo: React.FC<{file: string; w: number; h: number; t: number; t0: number; pos?: string; zoom?: [number, number]}> = ({file, w, h, t, t0, pos = 'center', zoom = [1.0, 1.08]}) => (
  <div style={{width: w, height: h, borderRadius: 8, overflow: 'hidden', position: 'relative', background: '#000'}}>
    <Img src={staticFile(file)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, transform: `scale(${zoom[0] + (zoom[1] - zoom[0]) * rp(t, t0, t0 + 6, 0, 1, (v) => v)})`}} />
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(5,11,26,0) 60%, rgba(5,11,26,0.45))'}} />
  </div>
);

/* ---------- dossier (no photo: the face is not shown without a licence) ---------- */
export const Silhouette: React.FC<{size?: number; color?: string}> = ({size = 120, color = 'rgba(143,193,255,0.35)'}) => (
  <svg width={size} height={size * 1.15} viewBox="0 0 100 115">
    <rect x={0} y={0} width={100} height={115} rx={8} fill="rgba(5,11,26,0.9)" stroke="rgba(143,193,255,0.25)" />
    <circle cx={50} cy={42} r={20} fill={color} /><path d="M14 112 Q16 72 50 70 Q84 72 86 112 Z" fill={color} />
    {[0, 1, 2, 3, 4, 5].map((i) => <line key={i} x1={6} y1={10 + i * 18} x2={94} y2={10 + i * 18} stroke="rgba(143,193,255,0.06)" />)}
  </svg>
);
export const Dossier: React.FC<{name: string; role: string; lines?: string[]; id?: string; w?: number; accent?: string}> = ({name, role, lines = [], id, w = 560, accent = BM.blue}) => (
  <Card w={w} tag="RECORD" title={id} accent={accent}>
    <div style={{display: 'flex', gap: 22, alignItems: 'flex-start'}}>
      <Silhouette size={118} />
      <div style={{flex: 1, minWidth: 0}}>
        <div style={{fontFamily: FONT.mono, fontSize: 16, letterSpacing: '0.22em', color: accent}}>{role}</div>
        <div style={{fontFamily: FONT.hero, fontSize: 44, color: BM.ink, lineHeight: 1.05, marginTop: 6, whiteSpace: 'nowrap'}}>{name}</div>
        {lines.map((l, i) => <div key={i} style={{fontFamily: FONT.ui, fontSize: 21, color: '#C8D2E6', marginTop: i ? 4 : 12, lineHeight: 1.25}}>{l}</div>)}
      </div>
    </div>
  </Card>
);

/* ---------- stamp ---------- */
export const Stamp: React.FC<{t: number; t0: number; text: string; sub?: string; color?: string; size?: number; rot?: number}> = ({t, t0, text, sub, color = BM.red, size = 64, rot = -7}) => {
  if (t < t0) return null;
  const k = rp(t, t0, t0 + 0.16, 0, 1, Easing.in(Easing.quad)); const s = 1.9 - 0.9 * k; const wob = t - t0 < 0.5 ? Math.sin((t - t0) * 40) * 2 * (1 - (t - t0) / 0.5) : 0;
  return (
    <div style={{display: 'inline-block', transform: `rotate(${rot + wob}deg) scale(${s})`, opacity: Math.min(1, k * 1.3), padding: `${size * 0.14}px ${size * 0.32}px`, border: `${Math.max(3, size * 0.07)}px solid ${color}`,
      borderRadius: 8, color, fontFamily: FONT.display, fontSize: size, lineHeight: 1, letterSpacing: '0.04em', textAlign: 'center', background: hexA(color, 0.07),
      maskImage: 'radial-gradient(circle at 30% 40%, #000 60%, rgba(0,0,0,0.78) 100%)', whiteSpace: 'nowrap'}}>
      {text}{sub && <div style={{fontFamily: FONT.mono, fontSize: size * 0.28, letterSpacing: '0.2em', marginTop: size * 0.08}}>{sub}</div>}
    </div>
  );
};

/* ---------- counter + rolling tiles ---------- */
export const Count: React.FC<{t: number; t0: number; dur?: number; to: number; from?: number; fmt: (v: number) => string; size?: number; color?: string; font?: string}> =
  ({t, t0, dur = 1.1, to, from = 0, fmt, size = 120, color = BM.ink, font = FONT.hero}) => {
    const v = from + (to - from) * rp(t, t0, t0 + dur, 0, 1, Easing.out(Easing.cubic));
    return <div style={{fontFamily: font, fontSize: size, color, lineHeight: 1, fontVariantNumeric: 'tabular-nums', textShadow: `0 0 40px ${hexA(color.startsWith('#') ? color : '#ffffff', 0.25)}`, whiteSpace: 'nowrap'}}>{fmt(v)}</div>;
  };
export const gbp = (v: number) => '£' + Math.round(v).toLocaleString('en-GB');
export const Tiles: React.FC<{t: number; t0: number; text: string; size?: number; color?: string; stagger?: number}> = ({t, t0, text, size = 74, color = BM.ink, stagger = 0.06}) => (
  <div style={{display: 'flex', gap: size * 0.1}}>
    {text.split('').map((ch, i) => {
      const isD = /[0-9]/.test(ch); const tt = t0 + i * stagger; const roll = rp(t, tt, tt + 0.55);
      const shown = !isD || roll >= 1 ? ch : String(Math.floor((roll * 23 + i * 3) % 10));
      const blank = ch === ' ' || ch === '·' || ch === ':' || ch === '/';
      return <div key={i} style={{width: blank ? size * 0.34 : size * 0.66, height: size * 1.08, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: 8,
        background: blank ? 'transparent' : 'linear-gradient(180deg,#122a52 0 49%,#0b1d3d 51%)', border: blank ? 'none' : '1.5px solid rgba(143,193,255,0.35)',
        fontFamily: FONT.hero, fontSize: size * 0.78, color, opacity: t < tt ? 0 : 1, boxShadow: blank ? 'none' : '0 10px 26px rgba(0,0,0,0.5)'}}>{shown}</div>;
    })}
  </div>
);

/* ---------- arcs between screen points (drawn on) ---------- */
export const Arc: React.FC<{t: number; t0: number; t1?: number; a: [number, number]; b: [number, number]; color?: string; lift?: number; dash?: boolean; label?: string; dur?: number; plane?: boolean}> =
  ({t, t0, t1 = 1e9, a, b, color = BM.blue, lift = 0.35, dash = false, label, dur = 1.2, plane = false}) => {
    if (t < t0 || t > t1 + 0.4) return null;
    const k = rp(t, t0, t0 + dur, 0, 1, Easing.inOut(Easing.cubic)); const o = inOut(t, t0, t1, 0.2, 0.35);
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * lift;
    const d = `M${a[0]},${a[1]} Q${mx},${my} ${b[0]},${b[1]}`;
    const q = (u: number) => [(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * mx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * my + u * u * b[1]];
    const [px, py] = q(k); const [qx, qy] = q(Math.max(0, k - 0.01)); const ang = Math.atan2(py - qy, px - qx) * 180 / Math.PI;
    const [lx, ly] = q(0.5);
    return (
      <div style={{position: 'absolute', inset: 0, opacity: o}}>
        <svg width={1920} height={1080} style={{position: 'absolute', overflow: 'visible'}}>
          <path d={d} fill="none" stroke={color} strokeWidth={6} opacity={0.18} pathLength={1} strokeDasharray={`${k} 1`} />
          <path d={d} fill="none" stroke={color} strokeWidth={2.5} pathLength={1} strokeDasharray={dash ? '0.012 0.01' : `${k} 1`} style={dash ? {clipPath: undefined} : undefined} opacity={dash ? (k > 0.02 ? 1 : 0) : 1} />
          {dash && <path d={d} fill="none" stroke={BM.void} strokeWidth={4} pathLength={1} strokeDasharray={`0 ${k} 1`} />}
          {k < 1 && <g transform={`translate(${px},${py}) rotate(${ang})`}>{plane ? <path d="M-14,-4 L6,-4 L14,0 L6,4 L-14,4 Z M-4,-4 L-10,-14 L-4,-14 L4,-4 Z M-4,4 L-10,14 L-4,14 L4,4 Z" fill="#fff" /> : <circle r={6} fill="#fff" />}</g>}
        </svg>
        {label && k > 0.55 && <div style={{position: 'absolute', left: lx, top: ly, transform: 'translate(-50%,-140%)', opacity: rp(k, 0.55, 0.8)}}><Chip text={label} v="dark" size={18} /></div>}
      </div>
    );
  };

/* ---------- persistent chrome ---------- */
export const Chrome: React.FC<{t: number; chapter?: string; src?: string; a?: number}> = ({t, chapter, src, a = 1}) => (
  <div style={{position: 'absolute', inset: 0, opacity: a, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', left: 56, top: 44, display: 'flex', alignItems: 'center', gap: 14, fontFamily: FONT.mono, fontSize: 19, letterSpacing: '0.24em', color: 'rgba(243,239,230,0.82)'}}>
      <span style={{width: 11, height: 11, borderRadius: 9, background: BM.red, opacity: Math.floor(t * 1.6) % 2 ? 1 : 0.35, boxShadow: `0 0 10px ${BM.red}`}} />
      CASE VC-007 · BRINK'S-MAT · 26.11.1983
    </div>
    {chapter && <div style={{position: 'absolute', right: 56, top: 40, fontFamily: FONT.display, fontSize: 30, letterSpacing: '0.06em', color: BM.ink}}>
      <span style={{fontFamily: FONT.mono, fontSize: 16, letterSpacing: '0.26em', color: BM.gold, marginRight: 14, verticalAlign: 'middle'}}>FILE</span>{chapter}</div>}
    {src && <div style={{position: 'absolute', right: 56, bottom: 34, fontFamily: FONT.mono, fontSize: 14, letterSpacing: '0.06em', color: 'rgba(200,210,230,0.62)'}}>{src}</div>}
  </div>
);

/* ---------- vignette + grain ---------- */
export const Finish: React.FC<{t: number}> = ({t}) => (
  <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
    <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 75% at 50% 52%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
    <div style={{position: 'absolute', inset: 0, opacity: 0.09, mixBlendMode: 'overlay', backgroundImage: `url(${staticFile('bm/grain.png')})`, backgroundSize: '512px 512px',
      backgroundPosition: `${(Math.floor(t * 24) * 137) % 512}px ${(Math.floor(t * 24) * 251) % 512}px`}} />
  </div>
);
