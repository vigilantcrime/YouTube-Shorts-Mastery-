/* Postcard-front illustrations (original vector art in a chromolithograph idiom).
   Each front is drawn in a 572 x 372 box (a 600 x 400 card minus its white border). */
import React from 'react';
import {C} from './kit';
import {Halftone} from './postal';

export const FW = 572, FH = 372;

/** misregistered print look: draws children twice, the second offset in a warm tint.
    cut: optional scratch strokes (path d + stroke width) removed through an inline SVG mask, so the
    print can be scratched away to show whatever is underneath (inline, not CSS mask-image, which
    some GL backends misplace on 3D-transformed cards). */
export const Print: React.FC<{children: React.ReactNode; bg: string; cut?: {d: string; w: number}}> = ({children, bg, cut}) => {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const layer = (k: number) => {
    const id = `cut${uid}${k}`;
    if (!cut) return children;
    return (
      <>
        <defs><mask id={id} maskUnits="userSpaceOnUse" x={0} y={0} width={FW} height={FH}><rect width={FW} height={FH} fill="#fff" /><path d={cut.d} stroke="#000" strokeWidth={cut.w} strokeLinecap="round" strokeLinejoin="round" fill="none" /></mask></defs>
        <g mask={`url(#${id})`}><rect width={FW} height={FH} fill={bg} />{children}</g>
      </>
    );
  };
  return (
    <div style={{position: 'absolute', inset: 0, background: cut ? undefined : bg}}>
      <svg width={FW} height={FH} viewBox={`0 0 ${FW} ${FH}`} style={{position: 'absolute', inset: 0}}>{layer(0)}</svg>
      <svg width={FW} height={FH} viewBox={`0 0 ${FW} ${FH}`} style={{position: 'absolute', inset: 0, transform: 'translate(1.6px, -1.1px)', mixBlendMode: 'multiply', opacity: 0.18}}>{layer(1)}</svg>
      <Halftone op={0.13} size={4.6} />
    </div>
  );
};

/* ---------- small reusable drawings ---------- */
export const Teapot: React.FC<{x: number; y: number; s?: number; c?: string}> = ({x, y, s = 1, c = '#F7F3EA'}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-62 4 C-62 -40 62 -40 62 4 C62 40 30 52 0 52 C-30 52 -62 40 -62 4Z" fill={c} stroke="#1E2B4A" strokeWidth={3} />
    <path d="M58 -6 C92 -14 96 -40 112 -46 L116 -40 C100 -30 98 0 60 18" fill={c} stroke="#1E2B4A" strokeWidth={3} />
    <path d="M-58 -10 C-96 -18 -98 34 -60 26" fill="none" stroke="#1E2B4A" strokeWidth={9} />
    <path d="M-58 -10 C-96 -18 -98 34 -60 26" fill="none" stroke={c} strokeWidth={4} />
    <path d="M-34 -28 C-30 -44 30 -44 34 -28Z" fill={c} stroke="#1E2B4A" strokeWidth={3} />
    <circle cx={0} cy={-46} r={7} fill={c} stroke="#1E2B4A" strokeWidth={3} />
    <path d="M-48 8 C-20 18 20 18 48 8" fill="none" stroke={C.red} strokeWidth={6} />
    <path d="M-40 22 C-14 30 14 30 40 22" fill="none" stroke="#2E6F95" strokeWidth={4} />
  </g>
);
export const Cup: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx={0} cy={30} rx={46} ry={9} fill="#F7F3EA" stroke="#1E2B4A" strokeWidth={3} />
    <path d="M-30 -8 L30 -8 C30 20 20 30 0 30 C-20 30 -30 20 -30 -8Z" fill="#F7F3EA" stroke="#1E2B4A" strokeWidth={3} />
    <ellipse cx={0} cy={-8} rx={30} ry={6} fill="#8A4B23" stroke="#1E2B4A" strokeWidth={2.5} />
    <path d="M30 0 C46 0 46 18 28 18" fill="none" stroke="#1E2B4A" strokeWidth={3} />
    <path d="M-12 -22 C-20 -34 -4 -40 -12 -54 M6 -22 C-2 -36 14 -42 6 -58" fill="none" stroke="#F7F3EA" strokeWidth={3} strokeLinecap="round" opacity={0.85} />
  </g>
);
export const Crown: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-60 20 L-66 -30 L-34 -6 L-14 -44 L0 -12 L14 -44 L34 -6 L66 -30 L60 20Z" fill="#E1B54A" stroke="#5A3B0E" strokeWidth={3} strokeLinejoin="round" />
    <rect x={-62} y={18} width={124} height={22} rx={4} fill="#C9962F" stroke="#5A3B0E" strokeWidth={3} />
    {[-40, -14, 14, 40].map((cx, i) => <circle key={i} cx={cx} cy={29} r={6} fill={i % 2 ? '#2E6F95' : C.red} stroke="#5A3B0E" strokeWidth={1.5} />)}
    {[-66, -14, 14, 66].map((cx, i) => <circle key={i} cx={cx} cy={i === 0 || i === 3 ? -34 : -48} r={6} fill="#F7F3EA" stroke="#5A3B0E" strokeWidth={2} />)}
    <path d="M0 -56 V-82 M-10 -70 H10" stroke="#5A3B0E" strokeWidth={5} strokeLinecap="round" />
  </g>
);
/** a red kiosk in the classic idiom (domed roof, glazing bars) */
export const PhoneBox: React.FC<{x: number; y: number; s?: number; lit?: number}> = ({x, y, s = 1, lit = 0}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-44 -150 Q0 -176 44 -150 L44 -138 L-44 -138Z" fill={C.red} stroke="#3B0610" strokeWidth={3} />
    <rect x={-46} y={-140} width={92} height={150} fill={C.red} stroke="#3B0610" strokeWidth={3} />
    <rect x={-38} y={-132} width={76} height={14} fill="#F7F3EA" stroke="#3B0610" strokeWidth={2} />
    <text x={0} y={-121} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={9.5} letterSpacing="1.5" fill="#1E1E1E">TELEPHONE</text>
    <rect x={-34} y={-110} width={68} height={104} fill={lit > 0 ? `rgba(255,214,140,${0.35 + lit * 0.6})` : '#9CC3DD'} stroke="#3B0610" strokeWidth={3} />
    {[0, 1, 2, 3, 4, 5, 6, 7].map((r) => <line key={`r${r}`} x1={-34} x2={34} y1={-110 + r * 13} y2={-110 + r * 13} stroke={C.red} strokeWidth={3.4} />)}
    {[-11.3, 11.3].map((cx) => <line key={cx} x1={cx} x2={cx} y1={-110} y2={-6} stroke={C.red} strokeWidth={3.4} />)}
    <rect x={-50} y={8} width={100} height={8} fill="#7A0A1C" />
  </g>
);

/* ---------- INTRO: "Greetings from Britain" (three-view card: tea / crown / kiosk) ---------- */
export const GreetingsFront: React.FC<{cut?: {d: string; w: number}}> = ({cut}) => (
  <Print bg="#F3E9D2" cut={cut}>
    <defs>
      <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6FA8D6" /><stop offset="1" stopColor="#CFE4F2" /></linearGradient>
      <linearGradient id="gvel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7A1426" /><stop offset="1" stopColor="#4A0816" /></linearGradient>
    </defs>
    {/* panel frames */}
    <rect x={14} y={14} width={172} height={250} rx={6} fill="url(#gsky)" stroke="#1E2B4A" strokeWidth={3} />
    <rect x={200} y={14} width={172} height={250} rx={6} fill="url(#gvel)" stroke="#1E2B4A" strokeWidth={3} />
    <rect x={386} y={14} width={172} height={250} rx={6} fill="url(#gsky)" stroke="#1E2B4A" strokeWidth={3} />
    {/* tea panel: table, pot, cup */}
    <rect x={14} y={196} width={172} height={68} fill="#E8D7B5" />
    <path d="M14 196 H186" stroke="#1E2B4A" strokeWidth={2} />
    {Array.from({length: 9}).map((_, i) => <rect key={i} x={14 + i * 20} y={196} width={10} height={68} fill={C.red} opacity={0.22} />)}
    <Teapot x={86} y={160} s={0.78} />
    <Cup x={150} y={176} s={0.55} />
    {/* crown panel */}
    <ellipse cx={286} cy={196} rx={66} ry={18} fill="#B01C33" stroke="#1E2B4A" strokeWidth={2} />
    <path d="M222 196 Q286 232 350 196 L350 214 Q286 250 222 214Z" fill="#8E0E22" />
    <Crown x={286} y={150} s={0.95} />
    {[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={222 + i * 26} cy={44 + (i % 2) * 14} r={1.8} fill="#F7E6B0" opacity={0.8} />)}
    {/* kiosk panel: street, kiosk, little terrace */}
    <path d="M386 170 h40 v-46 l20 -16 l20 16 v46 h20 v-60 l18 -14 l18 14 v60 h36 v94 h-172Z" fill="#B9A58A" opacity={0.6} />
    <rect x={386} y={232} width={172} height={32} fill="#7D8A93" />
    <PhoneBox x={472} y={226} s={0.92} />
    {/* banner */}
    <rect x={14} y={274} width={544} height={84} rx={6} fill="#1E2B4A" />
    <text x={286} y={306} textAnchor="middle" fontFamily="Script" fontSize={30} fill="#F3D98A">Greetings from</text>
    <text x={286} y={348} textAnchor="middle" fontFamily="CaslonD" fontSize={46} letterSpacing="10" fill="#F7F3EA">BRITAIN</text>
  </Print>
);

/* ---------- INTRO (under the scratch): the same three views, at night ---------- */
export const NightFront: React.FC = () => (
  <Print bg="#141A26">
    <defs>
      <linearGradient id="nsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0B1020" /><stop offset="1" stopColor="#25324A" /></linearGradient>
      <radialGradient id="nlamp" cx="0.5" cy="0.2" r="0.8"><stop offset="0" stopColor="#E8892A" stopOpacity="0.55" /><stop offset="1" stopColor="#E8892A" stopOpacity="0" /></radialGradient>
    </defs>
    <rect x={14} y={14} width={172} height={250} rx={6} fill="#1A1F2A" stroke="#05070C" strokeWidth={3} />
    <rect x={200} y={14} width={172} height={250} rx={6} fill="url(#nsky)" stroke="#05070C" strokeWidth={3} />
    <rect x={386} y={14} width={172} height={250} rx={6} fill="url(#nsky)" stroke="#05070C" strokeWidth={3} />
    {/* kitchen table at night: cold pot, a bill */}
    <rect x={14} y={196} width={172} height={68} fill="#2A2620" />
    <Teapot x={78} y={162} s={0.7} c="#5A5E66" />
    <rect x={112} y={180} width={62} height={34} fill="#D8D2C4" transform="rotate(-8 140 196)" />
    <rect x={112} y={180} width={62} height={9} fill="#B3121F" transform="rotate(-8 140 196)" />
    <circle cx={100} cy={40} r={22} fill="#C8D0DC" opacity={0.12} />
    {/* a tower block, a few lit windows */}
    <rect x={240} y={60} width={92} height={204} fill="#0E121B" stroke="#05070C" strokeWidth={2} />
    {Array.from({length: 7}).map((_, r) => Array.from({length: 4}).map((__, c) => (
      <rect key={`${r}-${c}`} x={248 + c * 21} y={70 + r * 27} width={13} height={15} fill={(r * 4 + c) % 7 === 3 || (r * 4 + c) % 11 === 5 ? '#E8B35A' : '#1C2333'} />
    )))}
    {/* the kiosk, unlit, a cracked pane, under a sodium lamp */}
    <rect x={386} y={14} width={172} height={250} fill="url(#nlamp)" />
    <rect x={386} y={232} width={172} height={32} fill="#1E232B" />
    <PhoneBox x={472} y={226} s={0.92} lit={0} />
    <rect x={386} y={14} width={172} height={250} fill="#0A0E18" opacity={0.45} />
    <path d="M452 150 L466 132 L470 150 L484 140" stroke="#E6E6E6" strokeWidth={1.4} fill="none" opacity={0.8} />
    {/* banner, dimmed */}
    <rect x={14} y={274} width={544} height={84} rx={6} fill="#070A12" />
    <text x={286} y={306} textAnchor="middle" fontFamily="Script" fontSize={30} fill="#6A6248">Greetings from</text>
    <text x={286} y={348} textAnchor="middle" fontFamily="CaslonD" fontSize={46} letterSpacing="10" fill="#7E8696">BRITAIN</text>
  </Print>
);

/** a plain milled coin (no portrait, no real design): seen from above, slightly tilted */
export const Coin: React.FC<{d?: number; tilt?: number}> = ({d = 150, tilt = 0.82}) => (
  <svg width={d} height={d} viewBox="-50 -50 100 100" style={{overflow: 'visible', filter: 'drop-shadow(0 6px 6px rgba(0,0,0,.45))'}}>
    <defs>
      <radialGradient id="coinG" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stopColor="#F4F1EA" /><stop offset="0.45" stopColor="#BDB8AE" /><stop offset="1" stopColor="#6E6A63" /></radialGradient>
    </defs>
    <g transform={`scale(1 ${tilt})`}>
      <ellipse cx={0} cy={4} rx={48} ry={48} fill="#55524C" />
      <circle r={48} fill="url(#coinG)" />
      {Array.from({length: 72}).map((_, i) => { const a = (i / 72) * Math.PI * 2; return <line key={i} x1={Math.cos(a) * 45.5} y1={Math.sin(a) * 45.5} x2={Math.cos(a) * 48} y2={Math.sin(a) * 48} stroke="#6A665F" strokeWidth={0.9} />; })}
      <circle r={40} fill="none" stroke="#8C877E" strokeWidth={1.6} />
      {Array.from({length: 14}).map((_, i) => { const a = (i / 14) * Math.PI * 2; return <ellipse key={i} cx={Math.cos(a) * 33} cy={Math.sin(a) * 33} rx={4.5} ry={2} transform={`rotate(${(a * 180) / Math.PI + 90} ${Math.cos(a) * 33} ${Math.sin(a) * 33})`} fill="#A39E94" />; })}
      <path d="M-22 -6 Q0 -30 22 -6" stroke="#FFFFFF" strokeWidth={3} fill="none" opacity={0.35} />
    </g>
  </svg>
);
