/* Postal props: postcards (front = the sell, back = the truth), stamps, postmarks, envelopes, letters.
   All designs are original: no Royal Mail marks, no monarch's head, fictional letterheads. */
import React from 'react';
import {C, Paper, clamp, rnd} from './kit';

export const PC_W = 600, PC_H = 400;

/** two-sided card; flip 0 = front, 1 = back (rotates about its vertical axis) */
export const Postcard: React.FC<{front: React.ReactNode; back: React.ReactNode; flip?: number; w?: number; h?: number; gloss?: number; shadow?: number; lift?: number}> =
  ({front, back, flip = 0, w = PC_W, h = PC_H, gloss = 0, shadow = 1, lift = 0}) => {
  const ang = flip * 180;
  // light falls off as the card turns edge-on
  const shade = Math.abs(Math.sin((ang * Math.PI) / 180)) * 0.35;
  const sh = shadow * (1 + lift * 2);
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: w, height: h, transformStyle: 'preserve-3d', transform: `rotateY(${ang}deg)`}}>
      <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden'}}>
        <Paper w={w} h={h} color={C.ivory} radius={6} shadow={sh} gloss={gloss} texOp={0.55}>
          <div style={{position: 'absolute', inset: 14, overflow: 'hidden', borderRadius: 2}}>{front}</div>
          <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${shade})`}} />
        </Paper>
      </div>
      <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)'}}>
        <Paper w={w} h={h} color={C.card} radius={6} shadow={sh} texOp={0.95}>
          {back}
          <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${shade})`}} />
        </Paper>
      </div>
    </div>
  );
};

/** classic postcard back: header, divider with printed source credit, message (left), stamp + address (right) */
export const PostBack: React.FC<{w?: number; h?: number; message?: React.ReactNode; stamp?: React.ReactNode; postmark?: React.ReactNode; address?: string[]; credit?: string; ink?: string}> =
  ({w = PC_W, h = PC_H, message, stamp, postmark, address = [], credit = '', ink = C.inkBlue}) => (
  <div style={{position: 'absolute', inset: 0}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: 16, textAlign: 'center', fontFamily: 'Caslon', fontSize: 15, letterSpacing: '0.5em', color: 'rgba(40,40,45,.75)'}}>POST CARD</div>
    <div style={{position: 'absolute', left: w * 0.555, top: 52, bottom: 26, width: 1.4, background: 'rgba(40,40,45,.55)'}} />
    {credit && (
      <div style={{position: 'absolute', left: w * 0.555 - 12, top: h - 30, transformOrigin: '0 0', transform: 'rotate(-90deg)', whiteSpace: 'nowrap',
        fontFamily: 'Sans', fontSize: 9.5, letterSpacing: '0.14em', color: 'rgba(40,40,45,.62)', textTransform: 'uppercase'}}>{credit}</div>
    )}
    <div style={{position: 'absolute', left: 34, top: 60, width: w * 0.555 - 60, bottom: 28, fontFamily: 'Hand', fontSize: 31, lineHeight: 1.12, color: ink}}>{message}</div>
    <div style={{position: 'absolute', right: 26, top: 26}}>{stamp}</div>
    {postmark && <div style={{position: 'absolute', right: -118, top: 36}}>{postmark}</div>}
    {[0, 1, 2, 3].map((i) => (
      <div key={i} style={{position: 'absolute', left: w * 0.6, right: 30, top: 214 + i * 42, height: 1.2, background: 'rgba(40,40,45,.42)'}}>
        {address[i] && <div style={{position: 'absolute', left: 4, bottom: 3, fontFamily: 'Hand', fontSize: 27, color: ink, whiteSpace: 'nowrap'}}>{address[i]}</div>}
      </div>
    ))}
  </div>
);

/** perforated stamp (original design): denomination doubles as the countdown number */
export const Stamp: React.FC<{w?: number; h?: number; color?: string; value: string; caption?: string; art?: React.ReactNode; dark?: boolean}> =
  ({w = 96, h = 116, color = C.red, value, caption = 'BRITAIN', art, dark}) => {
  const r = 4.2, step = 11.5;
  const holes: React.ReactNode[] = [];
  for (let x = step / 2; x < w; x += step) { holes.push(<circle key={`t${x}`} cx={x} cy={0} r={r} />, <circle key={`b${x}`} cx={x} cy={h} r={r} />); }
  for (let y = step / 2; y < h; y += step) { holes.push(<circle key={`l${y}`} cx={0} cy={y} r={r} />, <circle key={`r${y}`} cx={w} cy={y} r={r} />); }
  const id = `stp${value}${w}`;
  return (
    <svg width={w} height={h} style={{overflow: 'visible', filter: 'drop-shadow(0 1px 1.5px rgba(0,0,0,.35))'}}>
      <defs><mask id={id}><rect width={w} height={h} fill="#fff" /><g fill="#000">{holes}</g></mask></defs>
      <g mask={`url(#${id})`}>
        <rect width={w} height={h} fill="#FBF7EE" />
        <rect x={7} y={7} width={w - 14} height={h - 14} fill={color} />
        {art}
        <text x={w / 2} y={h * 0.62} textAnchor="middle" fontFamily="CaslonD" fontSize={value.length > 2 ? 30 : 46} fill={dark ? '#1a1a1a' : '#FBF7EE'}>{value}</text>
        <text x={w / 2} y={h - 15} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={9} letterSpacing="0.18em" fill={dark ? '#1a1a1a' : '#FBF7EE'}>{caption}</text>
      </g>
    </svg>
  );
};

/** circular date postmark + wavy cancellation; ink is slightly uneven */
export const Postmark: React.FC<{place: string; date: string; size?: number; ink?: string; op?: number; seed?: number; waves?: boolean}> =
  ({place, date, size = 104, ink = '#25252c', op = 0.78, seed = 1, waves = true}) => {
  const R = size / 2, id = `pm${seed}`;
  const wave = (k: number) => { let d = `M ${R * 1.9} ${R - 22 + k * 15}`; for (let i = 0; i <= 10; i++) d += ` q 9 ${i % 2 ? 7 : -7} 18 0`; return d; };
  return (
    <svg width={size * 3} height={size} style={{overflow: 'visible', opacity: op}}>
      <defs>
        <path id={id} d={`M ${R - (R - 12)} ${R} a ${R - 12} ${R - 12} 0 1 1 ${(R - 12) * 2} 0`} />
        <filter id={`${id}f`}><feTurbulence baseFrequency="0.9" numOctaves="1" seed={seed} /><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.6" /><feComposite in="SourceGraphic" operator="in" /></filter>
      </defs>
      <g filter={`url(#${id}f)`} fill="none" stroke={ink} strokeWidth={2.4}>
        <circle cx={R} cy={R} r={R - 2} />
        <circle cx={R} cy={R} r={R * 0.52} strokeWidth={1.6} />
        <text fill={ink} stroke="none" fontFamily="Sans" fontWeight={700} fontSize={size * 0.12} letterSpacing="0.12em"><textPath href={`#${id}`} startOffset="50%" textAnchor="middle">{place.toUpperCase()}</textPath></text>
        <text x={R} y={R + size * 0.05} textAnchor="middle" fill={ink} stroke="none" fontFamily="Sans" fontWeight={700} fontSize={size * 0.12}>{date}</text>
        {waves && [0, 1, 2].map((k) => <path key={k} d={wave(k)} strokeWidth={2.2} />)}
      </g>
    </svg>
  );
};

/** brown/white envelope with typed or handwritten address and an optional window */
export const Envelope: React.FC<{w?: number; h?: number; color?: string; lines: string[]; font?: 'Type' | 'Hand' | 'Sans'; stamp?: React.ReactNode; franked?: string; window?: boolean; mark?: string; markColor?: string; shadow?: number}> =
  ({w = 520, h = 260, color = '#EDE6D6', lines, font = 'Type', stamp, franked, window: win, mark, markColor = C.red, shadow = 1}) => (
  <Paper w={w} h={h} color={color} radius={3} shadow={shadow} texOp={0.9}>
    {win && <div style={{position: 'absolute', left: 44, top: h * 0.42, width: w * 0.48, height: h * 0.36, background: 'rgba(255,255,255,.55)', border: '1px solid rgba(0,0,0,.12)', borderRadius: 3}} />}
    <div style={{position: 'absolute', left: win ? 56 : w * 0.32, top: win ? h * 0.46 : h * 0.44, fontFamily: font, fontSize: font === 'Hand' ? 30 : 19, lineHeight: font === 'Hand' ? 1.05 : 1.35, color: font === 'Hand' ? C.inkBlue : '#222'}}>
      {lines.map((l, i) => <div key={i}>{l}</div>)}
    </div>
    {stamp && <div style={{position: 'absolute', right: 22, top: 18}}>{stamp}</div>}
    {franked && <div style={{position: 'absolute', right: 20, top: 20, padding: '6px 10px', border: '2px solid rgba(180,30,40,.75)', color: 'rgba(180,30,40,.85)', fontFamily: 'Sans', fontWeight: 700, fontSize: 13, letterSpacing: '0.1em'}}>{franked}</div>}
    {mark && <div style={{position: 'absolute', left: 30, top: 24, fontFamily: 'Sans', fontWeight: 700, fontSize: 22, letterSpacing: '0.08em', color: markColor}}>{mark}</div>}
  </Paper>
);

/** typed letter (A4-ish) with a fictional letterhead; children = body */
export const Letter: React.FC<{w?: number; h?: number; head?: string; sub?: string; children?: React.ReactNode; color?: string; font?: string; size?: number; accent?: string; shadow?: number}> =
  ({w = 620, h = 860, head, sub, children, color = C.ivory, font = 'Sans', size = 19, accent = '#1E2B4A', shadow = 1}) => (
  <Paper w={w} h={h} color={color} radius={2} shadow={shadow} texOp={0.6}>
    {head && <div style={{position: 'absolute', left: 52, top: 46, right: 52, borderBottom: `3px solid ${accent}`, paddingBottom: 12}}>
      <div style={{fontFamily: 'Sans', fontWeight: 700, fontSize: 26, color: accent, letterSpacing: '0.01em'}}>{head}</div>
      {sub && <div style={{fontFamily: 'Sans', fontSize: 14, color: '#555', marginTop: 4, letterSpacing: '0.04em'}}>{sub}</div>}
    </div>}
    <div style={{position: 'absolute', left: 52, right: 52, top: head ? 150 : 52, fontFamily: font, fontSize: size, lineHeight: 1.42, color: '#1d1d1f'}}>{children}</div>
  </Paper>
);

/** handwriting that writes itself on: progress 0..1 reveals characters left→right with a soft ink edge */
export const Write: React.FC<{text: string; p: number; size?: number; color?: string; font?: string; weight?: number; lh?: number; style?: React.CSSProperties}> =
  ({text, p, size = 34, color = C.inkBlue, font = 'Hand', weight = 600, lh = 1.1, style}) => {
  const n = text.length, shown = p * n;
  return (
    <div style={{fontFamily: font, fontWeight: weight, fontSize: size, lineHeight: lh, color, whiteSpace: 'pre-wrap', ...style}}>
      {text.split('').map((ch, i) => <span key={i} style={{opacity: clamp(shown - i, 0, 1)}}>{ch}</span>)}
    </div>
  );
};

/** halftone dot overlay for printed (chromolithograph) postcard fronts */
export const Halftone: React.FC<{op?: number; size?: number; color?: string}> = ({op = 0.16, size = 5, color = '#000'}) => (
  <div style={{position: 'absolute', inset: 0, opacity: op, mixBlendMode: 'multiply', pointerEvents: 'none',
    backgroundImage: `radial-gradient(${color} 28%, rgba(0,0,0,0) 32%)`, backgroundSize: `${size}px ${size}px`}} />
);

/** scratch-card reveal mask: returns an SVG mask path covering scratched strokes up to progress p */
export const scratchPath = (p: number, w: number, h: number, seed = 3) => {
  const strokes = 9; let d = '';
  for (let s = 0; s < strokes; s++) {
    const t = clamp(p * strokes - s); if (t <= 0) break;
    const y = h * (0.12 + (s / (strokes - 1)) * 0.76) + (rnd(s, seed) - 0.5) * 30;
    const x0 = s % 2 ? w * 1.02 : -w * 0.02, x1 = s % 2 ? -w * 0.02 : w * 1.02;
    const xe = x0 + (x1 - x0) * t;
    d += `M ${x0} ${y} L ${xe} ${y + (rnd(s, seed + 1) - 0.5) * 40} `;
  }
  return d;
};
