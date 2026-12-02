/* GOAT OF UGC — Instagram brand kit primitives (1080×1350 carousel slides).
   System: acid lime + ink checkerboard. Proof decks live on ink, offer decks on lime.
   The 9 covers share ONE snake-shaped growth road that runs through the whole 3×3 profile grid. */
import React from 'react';
import {Img, staticFile} from 'remotion';

export const SW = 1080, SH = 1350;
export const LIME = '#D4FF1E', INK = '#0B0B0C', PAPER = '#F3F1EA', RED = '#FF3B2F';
export type Theme = 'ink' | 'lime';
export const TH = {
  ink: {bg: INK, fg: PAPER, acc: LIME, sub: '#B9B9B2', line: 'rgba(243,241,234,0.14)', card: '#151517', on: INK},
  lime: {bg: LIME, fg: INK, acc: INK, sub: '#2B3000', line: 'rgba(11,11,12,0.16)', card: '#C3EE10', on: LIME},
};
export const ThemeCtx = React.createContext(TH.ink);
export const useTh = () => React.useContext(ThemeCtx);
export const img = (p: string) => staticFile(`g/${p}`);

/* ---------- the mark: goat head + swept horns (pure geometry, 200×200 box) ---------- */
export const Mark: React.FC<{size: number; fg?: string; cut?: string}> = ({size, fg = INK, cut = LIME}) => (
  <svg width={size} height={size} viewBox="0 0 200 200">
    {/* horns */}
    <path d="M86 70 C 74 40, 58 22, 30 8 C 52 30, 62 52, 70 80 Z" fill={fg} />
    <path d="M114 70 C 126 40, 142 22, 170 8 C 148 30, 138 52, 130 80 Z" fill={fg} />
    {/* ears */}
    <path d="M70 86 L 22 92 L 64 108 Z" fill={fg} />
    <path d="M130 86 L 178 92 L 136 108 Z" fill={fg} />
    {/* head: wide brow tapering to a long snout */}
    <path d="M66 70 L 134 70 L 140 96 L 122 150 L 112 166 L 88 166 L 78 150 L 60 96 Z" fill={fg} />
    {/* beard */}
    <path d="M88 160 L 112 160 L 100 196 Z" fill={fg} />
    {/* eyes: slanted slits cut out */}
    <rect x={74} y={102} width={20} height={9} rx={4.5} fill={cut} />
    <rect x={106} y={102} width={20} height={9} rx={4.5} fill={cut} />
    {/* nostrils */}
    <rect x={91} y={150} width={6} height={8} rx={2} fill={cut} />
    <rect x={103} y={150} width={6} height={8} rx={2} fill={cut} />
  </svg>
);

/* ---------- film grain + dot field ---------- */
export const Grain: React.FC<{o?: number}> = ({o = 0.13}) => (
  <svg width={SW} height={SH} style={{position: 'absolute', inset: 0, mixBlendMode: 'overlay', opacity: o, pointerEvents: 'none'}}>
    <filter id="gr"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
    <rect width="100%" height="100%" filter="url(#gr)" />
  </svg>
);
export const Dots: React.FC = () => {
  const t = useTh();
  return (
    <svg width={SW} height={SH} style={{position: 'absolute', inset: 0}}>
      {Array.from({length: 12}).map((_, i) => Array.from({length: 15}).map((__, j) => <path key={i + ':' + j} d={`M${60 + i * 87} ${50 + j * 90}h10m-5 -5v10`} stroke={t.line} strokeWidth={2} />))}
    </svg>
  );
};

/* ---------- type ---------- */
export const Kick: React.FC<{children: React.ReactNode; inv?: boolean; style?: React.CSSProperties}> = ({children, inv, style}) => {
  const t = useTh();
  return <div style={{display: 'inline-block', fontFamily: 'Mono', fontSize: 25, letterSpacing: '0.16em', padding: '9px 16px 8px', background: inv ? 'transparent' : t.acc, color: inv ? t.acc : t.bg, border: `3px solid ${t.acc}`, textTransform: 'uppercase', ...style}}>{children}</div>;
};
export const Title: React.FC<{children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({children, size = 128, style}) => {
  const t = useTh();
  return <div style={{fontFamily: 'Anton', fontSize: size, lineHeight: 1.0, textTransform: 'uppercase', color: t.fg, letterSpacing: '0.005em', ...style}}>{children}</div>;
};
export const Hi: React.FC<{children: React.ReactNode; red?: boolean}> = ({children, red}) => {
  const t = useTh();
  const c = red ? RED : t.acc;
  return <span style={{backgroundImage: `linear-gradient(to bottom, transparent 12%, ${c} 12%, ${c} 87%, transparent 87%)`, color: red ? '#fff' : t.bg, padding: '0 0.1em', boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>{children}</span>;
};
export const Body: React.FC<{children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({children, size = 40, style}) => {
  const t = useTh();
  return <div style={{fontFamily: 'In5', fontSize: size, lineHeight: 1.32, color: t.fg, opacity: 0.86, ...style}}>{children}</div>;
};
export const Mono: React.FC<{children: React.ReactNode; size?: number; style?: React.CSSProperties}> = ({children, size = 24, style}) => {
  const t = useTh();
  return <div style={{fontFamily: 'Mono', fontSize: size, letterSpacing: '0.14em', textTransform: 'uppercase', color: t.fg, opacity: 0.7, ...style}}>{children}</div>;
};

/* ---------- slide chrome ---------- */
export const Chrome: React.FC<{tag: string; i: number; n: number; last?: boolean}> = ({tag, i, n, last}) => {
  const t = useTh();
  return (
    <>
      <div style={{position: 'absolute', left: 64, right: 64, top: 46, height: 64, display: 'flex', alignItems: 'center', gap: 16}}>
        <div style={{width: 56, height: 56, borderRadius: 28, background: t.acc, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Mark size={46} fg={t.bg} cut={t.acc} /></div>
        <div style={{fontFamily: 'Anton', fontSize: 34, color: t.fg, letterSpacing: '0.04em'}}>GOAT OF UGC</div>
        <div style={{flex: 1}} />
        {i > 1 ? <div style={{fontFamily: 'Mono', fontSize: 22, letterSpacing: '0.16em', color: t.fg, opacity: 0.7}}>{tag}</div> : null}
        {i > 1 ? <div style={{fontFamily: 'Mono', fontSize: 22, padding: '6px 12px', border: `2px solid ${t.fg}`, color: t.fg, borderRadius: 20}}>{String(i).padStart(2, '0')}/{String(n).padStart(2, '0')}</div> : null}
      </div>
      <div style={{position: 'absolute', left: 64, right: 64, bottom: 52, height: 40, display: 'flex', alignItems: 'center', gap: 10}}>
        {Array.from({length: n}).map((_, k) => <div key={k} style={{width: k + 1 === i ? 64 : 22, height: 8, borderRadius: 4, background: k + 1 <= i ? t.acc : t.line}} />)}
        <div style={{flex: 1}} />
        <div style={{fontFamily: 'Mono', fontSize: 24, letterSpacing: '0.16em', color: t.fg}}>{last ? '@GOATOFUGC' : 'SWIPE  →'}</div>
      </div>
    </>
  );
};

/* ---------- the deck thread: a chart line that runs seamlessly from slide 2 to the last slide ---------- */
const jag = (k: number) => { const x = Math.sin(k * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
export const Thread: React.FC<{i: number; n: number; seed: number}> = ({i, n, seed}) => {
  const t = useTh();
  if (i < 2) return null;
  const pts: [number, number][] = [];
  const total = (n - 1) * SW;
  for (let x = 0; x <= total + 1; x += 90) pts.push([x, 1196 - (x / total) * 60 + (jag(x + seed) - 0.5) * 34]);
  const off = (i - 2) * SW;
  const d = pts.map(([x, y], k) => `${k ? 'L' : 'M'}${(x - off).toFixed(1)} ${y.toFixed(1)}`).join('');
  return (
    <svg width={SW} height={SH} style={{position: 'absolute', inset: 0}}>
      <path d={d} fill="none" stroke={t.acc} strokeWidth={4} strokeLinejoin="round" opacity={0.55} />
      <circle cx={SW / 2} cy={pts[Math.round((off + SW / 2) / 90)]?.[1] ?? 1190} r={9} fill={t.acc} />
    </svg>
  );
};

/* ---------- the GRID ROAD (global coords over the 3×3 profile grid; tile = 3:4 visible crop) ---------- */
export const TW = 1012, TH_ = 1350, CROP = 34;
const roadPts = (() => {
  const P: [number, number][] = [];
  const run = (x0: number, x1: number, y0: number, rise: number, sd: number) => {
    const n = Math.round(Math.abs(x1 - x0) / 110);
    for (let k = 0; k <= n; k++) { const f = k / n; const j = k === 0 || k === n ? 0 : (jag(k * 7 + sd) - 0.5) * 70; P.push([x0 + (x1 - x0) * f, y0 - rise * f + j]); }
  };
  run(90, 2904, 2 * 1350 + 1170, 150, 1); // bottom row → right
  run(2904, 90 + 40, 1350 + 1150, 140, 2); // middle row ← left (vertical joins happen by the jump)
  run(130, 2934, 1150, 150, 3); // top row → right, ends at the arrow
  return P;
})();
export const roadD = (() => {
  // fix the vertical joins: insert corner points so the snake turns cleanly
  const P = roadPts; let d = `M${P[0][0]} ${P[0][1]}`;
  for (let k = 1; k < P.length; k++) {
    const [x, y] = P[k], [px, py] = P[k - 1];
    if (Math.abs(y - py) > 400) d += `L${px} ${y + (py > y ? 0 : 0)}`; // vertical climb at the column edge
    d += `L${x} ${y}`;
  }
  return d;
})();
export const ROAD_END = roadPts[roadPts.length - 1];
export const ROAD_START = roadPts[0];
export const Road: React.FC<{c: number; r: number}> = ({c, r}) => {
  const t = useTh();
  const [ex, ey] = ROAD_END, [sx, sy] = ROAD_START;
  return (
    <svg width={SW} height={SH} style={{position: 'absolute', inset: 0}}>
      <g transform={`translate(${CROP - c * TW} ${-r * TH_})`}>
        <path d={roadD} fill="none" stroke={t.acc} strokeWidth={30} strokeLinejoin="round" strokeLinecap="round" opacity={0.18} />
        <path d={roadD} fill="none" stroke={t.acc} strokeWidth={10} strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={sx} cy={sy} r={26} fill={t.acc} /><circle cx={sx} cy={sy} r={11} fill={t.bg} />
        <g transform={`translate(${ex} ${ey})`}><path d="M-6 -34 L 46 0 L -6 34 Z" fill={t.acc} /></g>
      </g>
    </svg>
  );
};

/* ---------- media ---------- */
export const Phone: React.FC<{src: string; w: number; h: number; pos?: string; style?: React.CSSProperties; rot?: number}> = ({src, w, h, pos = 'top', style, rot = 0}) => (
  <div style={{position: 'absolute', width: w, height: h, borderRadius: w * 0.11, background: '#050505', padding: w * 0.035, boxShadow: '0 40px 80px rgba(0,0,0,0.45), 0 0 0 3px rgba(255,255,255,0.12)', transform: `rotate(${rot}deg)`, ...style}}>
    <div style={{width: '100%', height: '100%', borderRadius: w * 0.08, overflow: 'hidden', position: 'relative', background: '#111'}}>
      <Img src={img(src)} style={{width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos}} />
      <div style={{position: 'absolute', top: w * 0.03, left: '50%', width: w * 0.3, height: w * 0.075, marginLeft: -w * 0.15, borderRadius: 99, background: '#000'}} />
    </div>
  </div>
);
export const Shot: React.FC<{src: string; w: number; h?: number; style?: React.CSSProperties; rot?: number; pos?: string}> = ({src, w, h, style, rot = 0, pos = 'top'}) => (
  <div style={{position: 'absolute', width: w, height: h, borderRadius: 26, overflow: 'hidden', boxShadow: '0 30px 70px rgba(0,0,0,0.5), 0 0 0 3px rgba(255,255,255,0.14)', transform: `rotate(${rot}deg)`, background: '#000', ...style}}>
    <Img src={img(src)} style={{width: '100%', height: h ? '100%' : 'auto', display: 'block', objectFit: 'cover', objectPosition: pos}} />
  </div>
);
export const Stamp: React.FC<{text: string; sub?: string; style?: React.CSSProperties; color?: string; rot?: number}> = ({text, sub, style, color, rot = -12}) => {
  const t = useTh(); const c = color ?? t.acc;
  return (
    <div style={{position: 'absolute', padding: '12px 22px 10px', border: `5px solid ${c}`, borderRadius: 14, transform: `rotate(${rot}deg)`, color: c, textAlign: 'center', background: 'rgba(0,0,0,0.0)', ...style}}>
      <div style={{fontFamily: 'Anton', fontSize: 46, letterSpacing: '0.06em', lineHeight: 1}}>{text}</div>
      {sub ? <div style={{fontFamily: 'Mono', fontSize: 18, letterSpacing: '0.2em', marginTop: 4}}>{sub}</div> : null}
    </div>
  );
};
/* rows of numbered steps / bullets */
export const Steps: React.FC<{items: [string, string][]; top: number; gap?: number; num?: boolean}> = ({items, top, gap = 34, num = true}) => {
  const t = useTh();
  return (
    <div style={{position: 'absolute', left: 72, right: 72, top, display: 'flex', flexDirection: 'column', gap}}>
      {items.map(([h, b], k) => (
        <div key={k} style={{display: 'flex', gap: 28, alignItems: 'flex-start', borderTop: `3px solid ${t.line}`, paddingTop: gap * 0.75}}>
          <div style={{fontFamily: 'Anton', fontSize: 74, lineHeight: 0.9, color: t.acc, width: 104, flexShrink: 0, WebkitTextStroke: num ? undefined : '0'}}>{num ? String(k + 1).padStart(2, '0') : '✕'}</div>
          <div><div style={{fontFamily: 'Anton', fontSize: 52, lineHeight: 1, color: t.fg, textTransform: 'uppercase'}}>{h}</div>
            {b ? <div style={{fontFamily: 'In5', fontSize: 33, lineHeight: 1.3, color: t.fg, opacity: 0.8, marginTop: 10}}>{b}</div> : null}</div>
        </div>
      ))}
    </div>
  );
};
export const Checks: React.FC<{items: string[]; top: number; mark?: string; markColor?: string; size?: number}> = ({items, top, mark = '✓', markColor, size = 44}) => {
  const t = useTh();
  return (
    <div style={{position: 'absolute', left: 72, right: 72, top, display: 'flex', flexDirection: 'column', gap: 22}}>
      {items.map((s, k) => (
        <div key={k} style={{display: 'flex', alignItems: 'center', gap: 26, padding: '22px 28px', background: t.card, borderRadius: 20}}>
          <div style={{width: 60, height: 60, borderRadius: 30, background: markColor ?? t.acc, color: markColor ? '#fff' : t.bg, fontFamily: 'UIBold', fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0}}>{mark}</div>
          <div style={{fontFamily: 'UIBold', fontSize: size, lineHeight: 1.15, color: t.fg}}>{s}</div>
        </div>
      ))}
    </div>
  );
};
export const StatGrid: React.FC<{items: [string, string][]; top: number}> = ({items, top}) => {
  const t = useTh();
  return (
    <div style={{position: 'absolute', left: 72, right: 72, top, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22}}>
      {items.map(([v, l], k) => (
        <div key={k} style={{background: t.card, borderRadius: 24, padding: '34px 34px 30px', border: `3px solid ${k === 0 ? t.acc : 'transparent'}`}}>
          <div style={{fontFamily: 'Anton', fontSize: 124, lineHeight: 0.95, color: k === 0 ? t.acc : t.fg}}>{v}</div>
          <div style={{fontFamily: 'Mono', fontSize: 24, letterSpacing: '0.14em', color: t.fg, opacity: 0.75, marginTop: 12, textTransform: 'uppercase'}}>{l}</div>
        </div>
      ))}
    </div>
  );
};
/* CTA block: chat bubble with the DM keyword */
export const Cta: React.FC<{line: React.ReactNode; word: string; note?: string}> = ({line, word, note}) => {
  const t = useTh();
  return (
    <>
      <div style={{position: 'absolute', left: 72, right: 72, top: 190}}><Title size={136}>{line}</Title></div>
      <div style={{position: 'absolute', left: 72, top: 690, fontFamily: 'Mono', fontSize: 26, letterSpacing: '0.18em', color: t.fg, opacity: 0.75}}>SEND US ONE WORD</div>
      <div style={{position: 'absolute', left: 72, top: 740, padding: '26px 46px 22px', background: t.acc, borderRadius: '44px 44px 44px 8px', fontFamily: 'Anton', fontSize: 150, lineHeight: 1, color: t.bg, letterSpacing: '0.02em'}}>“{word}”</div>
      <div style={{position: 'absolute', left: 72, top: 990, display: 'flex', gap: 18, alignItems: 'center'}}>
        <div style={{width: 86, height: 86, borderRadius: 43, background: t.acc, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Mark size={72} fg={t.bg} cut={t.acc} /></div>
        <div><div style={{fontFamily: 'UIBold', fontSize: 36, color: t.fg}}>@goatofugc</div><div style={{fontFamily: 'In5', fontSize: 28, color: t.fg, opacity: 0.75}}>{note ?? 'DMs open. Save this post for later.'}</div></div>
      </div>
    </>
  );
};
