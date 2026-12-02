/* Items that pop onto the two characters (world units). Palette: greys + RED (cost) + LIME (asset). */
import React from 'react';
import {textW} from '../../vc/kit';
import {OUT} from './Person';

export const RED = '#E8202F', LIME = '#D4FF1E', PAPER = '#F1EFEA';
export const MONO = 'PTMono';
export type ItemKind = 'tag' | 'bag' | 'bill' | 'slip' | 'pass' | 'cert' | 'card' | 'bubble' | 'badge' | 'note' | 'chain' | 'watch' | 'box' | 'jar' | 'phone' | 'camera' | 'mic' | 'lamp' | 'food' | 'cup' | 'envelope';

const tw = (t: string, px: number) => textW(t, MONO, px, px * 0.08);
export const T: React.FC<{x: number; y: number; s: number; c: string; a?: 'start' | 'middle' | 'end'; children: React.ReactNode; w?: number}> = ({x, y, s, c, a = 'middle', children, w}) => (
  <text x={x} y={y} fontFamily={MONO} fontSize={s} fill={c} textAnchor={a} letterSpacing={s * 0.08}>{children}</text>
);

/* every item is drawn around (0,0) = its hang/anchor point, then translated/rotated by the engine */
export const ItemArt: React.FC<{kind: ItemKind; text: string; sub?: string; good?: boolean; n?: number; f: number}> = ({kind, text, sub, good, n = 0, f}) => {
  const acc = good ? LIME : RED; const ink = good ? '#111' : '#fff';
  switch (kind) {
    case 'tag': { const w = tw(text, 9) + 14; return (
      <g><line x1={0} y1={0} x2={2} y2={7} stroke="#DDD" strokeWidth={1} />
        <path d={`M0 7 L ${w} 7 L ${w} 20 L 0 20 L -5 13.5 Z`} fill={acc} stroke={OUT} strokeWidth={1.4} strokeLinejoin="round" />
        <circle cx={1} cy={13.5} r={1.8} fill={OUT} /><T x={w / 2 + 2} y={17} s={9} c={ink}>{text}</T></g>); }
    case 'bag': { const w = Math.max(30, tw(text, 7.5) + 10); return (
      <g><path d={`M${-w / 2 + 7} 10 Q ${-w / 2 + 7} -2 0 -2 Q ${w / 2 - 7} -2 ${w / 2 - 7} 10`} fill="none" stroke={OUT} strokeWidth={2.4} />
        <path d={`M${-w / 2} 8 L ${w / 2} 8 L ${w / 2 + 3} 44 L ${-w / 2 - 3} 44 Z`} fill={good ? '#2A2A2A' : PAPER} stroke={OUT} strokeWidth={2} strokeLinejoin="round" />
        <rect x={-w / 2 + 3} y={30} width={w - 6} height={10} rx={2} fill={acc} /><T x={0} y={38} s={7.5} c={ink}>{text}</T>
        {sub && <T x={0} y={22} s={6} c={good ? LIME : '#777'}>{sub}</T>}</g>); }
    case 'bill': { const w = Math.max(44, tw(text, 7) + 12); return (
      <g><rect x={-w / 2} y={-14} width={w} height={28} rx={1.5} fill={PAPER} stroke={OUT} strokeWidth={1.4} />
        <T x={0} y={-4} s={6} c="#666">{sub ?? 'BILL'}</T><line x1={-w / 2 + 5} y1={0} x2={w / 2 - 5} y2={0} stroke="#CCC" strokeWidth={0.8} /><T x={0} y={10} s={7.5} c={acc === LIME ? '#4E6B00' : RED}>{text}</T></g>); }
    case 'slip': { const w = Math.max(30, tw(text, 6.5) + 10); const lost = sub === 'LOST' && f > 12; return (
      <g><path d={`M${-w / 2} -22 L ${w / 2} -22 L ${w / 2} 22 L ${w / 4} 19 L 0 22 L ${-w / 4} 19 L ${-w / 2} 22 Z`} fill={PAPER} stroke={OUT} strokeWidth={1.2} />
        {[-14, -9, -4].map((y) => <line key={y} x1={-w / 2 + 4} y1={y} x2={w / 2 - 4 - (y + 14)} y2={y} stroke="#BBB" strokeWidth={1.2} />)}
        <T x={0} y={8} s={6.5} c="#222">{text}</T>{lost && <g transform="rotate(-14) translate(0 14)"><rect x={-13} y={-6} width={26} height={10} fill="none" stroke={RED} strokeWidth={1.4} /><T x={0} y={2} s={6} c={RED}>LOST</T></g>}</g>); }
    case 'pass': { const w = Math.max(56, tw(text, 6.5) + 26); return (
      <g><rect x={-w / 2} y={-12} width={w} height={24} rx={2.5} fill={PAPER} stroke={OUT} strokeWidth={1.4} />
        <line x1={w / 2 - 14} y1={-11} x2={w / 2 - 14} y2={11} stroke="#999" strokeWidth={0.9} strokeDasharray="2 2" />
        <path d={`M${-w / 2 + 6} -4 l 6 2 l 4 -4 l 1.5 0.6 l -2.5 5 l 5 1.8 l 1.5 -1.4 l 1.2 0.4 l -1.2 2.6 l -2.8 0.2 l -12 -4 Z`} fill="#555" />
        <T x={-w / 2 + 22} y={-1} s={6} c="#555" a="start">{sub ?? 'BOARDING'}</T><T x={-w / 2 + 22} y={8} s={6.5} c={acc === LIME ? '#4E6B00' : RED} a="start">{text}</T></g>); }
    case 'cert': { const w = Math.max(50, tw(text, 6.5) + 14); return (
      <g><rect x={-w / 2} y={-17} width={w} height={34} fill="#EFE9DA" stroke={OUT} strokeWidth={1.4} /><rect x={-w / 2 + 3} y={-14} width={w - 6} height={28} fill="none" stroke="#B9A97E" strokeWidth={0.9} />
        <T x={0} y={-5} s={5.5} c="#7D6B3E">{sub ?? 'CERTIFICATE'}</T><T x={0} y={6} s={6.5} c="#222">{text}</T><circle cx={w / 2 - 8} cy={11} r={4.5} fill={RED} stroke={OUT} strokeWidth={0.8} /></g>); }
    case 'card': { const w = Math.max(48, tw(text, 7.5) + 14); return (
      <g><rect x={-w / 2} y={-13} width={w} height={26} rx={5} fill="#141414" stroke={acc} strokeWidth={1.6} />
        <T x={0} y={-2} s={6} c="#9A9A9A">{sub ?? ''}</T><T x={0} y={9} s={7.5} c={acc}>{text}</T></g>); }
    case 'bubble': { const w = tw(text, 8) + 16; return (
      <g><path d={`M${-w / 2} -26 L ${w / 2} -26 L ${w / 2} -6 L 8 -6 L 0 2 L -4 -6 L ${-w / 2} -6 Z`} fill="#fff" stroke={OUT} strokeWidth={1.6} strokeLinejoin="round" /><T x={0} y={-13} s={8} c="#111">{text}</T></g>); }
    case 'badge': { const w = tw(text, 7.5) + 16; return (
      <g><rect x={-w / 2} y={-8} width={w} height={16} rx={8} fill="#111" stroke={LIME} strokeWidth={1.6} /><circle cx={-w / 2 + 8} cy={0} r={3} fill={LIME} /><T x={4} y={3} s={7.5} c={LIME}>{text}</T></g>); }
    case 'note': { const w = tw(text, 7.5) + 26; return (
      <g><rect x={-w / 2} y={-10} width={w} height={20} rx={10} fill="#F4F4F4" stroke={OUT} strokeWidth={1.3} /><circle cx={-w / 2 + 10} cy={0} r={5.5} fill={good ? LIME : RED} /><path d="M-3 -0.5 a 2 2 0 0 1 3 -1.8 a 2 2 0 0 1 3 1.8 L 0 3 Z" transform={`translate(${-w / 2 + 10} 0)`} fill={good ? '#111' : '#fff'} /><T x={7} y={3} s={7.5} c="#111">{text}</T></g>); }
    case 'chain': return (
      <g><path d="M-17 -6 Q 0 26 17 -6" fill="none" stroke="#E9E9E9" strokeWidth={3.2} strokeDasharray="2.2 1.4" /><path d="M-13 -6 Q 0 34 13 -6" fill="none" stroke="#CFCFCF" strokeWidth={2.4} strokeDasharray="2 1.4" />
        <circle cx={0} cy={16} r={5.5} fill="#F2F2F2" stroke={OUT} strokeWidth={1.4} /><T x={0} y={18.5} s={6} c="#111">£</T></g>);
    case 'watch': return <g><rect x={-7} y={-6} width={14} height={12} rx={3} fill="#E6E6E6" stroke={OUT} strokeWidth={1.4} /><rect x={-4.5} y={-3.5} width={9} height={7} rx={1.5} fill="#1A1A1A" /><line x1={0} y1={0} x2={2.4} y2={-1.6} stroke="#fff" strokeWidth={0.9} /></g>;
    case 'box': return (
      <g><rect x={-20} y={-34 - n * 0} width={40} height={30} fill="#CFCAC0" stroke={OUT} strokeWidth={1.6} /><line x1={-20} y1={-26} x2={20} y2={-26} stroke="#A8A196" strokeWidth={1} />
        <rect x={-4} y={-34} width={8} height={30} fill={good ? LIME : '#B8B1A5'} opacity={0.85} /><T x={0} y={-11} s={6} c="#333">{text}</T></g>);
    case 'jar': { const fill = Math.min(1, n); return (
      <g><rect x={-15} y={-38} width={30} height={6} rx={2} fill="#8E8E8E" stroke={OUT} strokeWidth={1.4} />
        <path d="M-14 -32 L 14 -32 Q 17 -30 17 -24 L 17 2 Q 17 6 13 6 L -13 6 Q -17 6 -17 2 L -17 -24 Q -17 -30 -14 -32 Z" fill="rgba(220,235,255,0.12)" stroke="#DDE6EE" strokeWidth={1.8} />
        <clipPath id="jarclip"><path d="M-16 -31 L 16 -31 L 16 5 L -16 5 Z" /></clipPath>
        <g clipPath="url(#jarclip)">{Array.from({length: Math.round(fill * 14)}).map((_, i) => <ellipse key={i} cx={-10 + (i % 4) * 6.6} cy={2 - Math.floor(i / 4) * 5} rx={3.6} ry={1.8} fill={LIME} stroke="#5E7300" strokeWidth={0.8} />)}</g></g>); }
    case 'phone': return <g><rect x={-6} y={-11} width={12} height={22} rx={2.5} fill="#111" stroke={OUT} strokeWidth={1.2} /><rect x={-4.5} y={-9} width={9} height={17} rx={1.5} fill={good ? LIME : '#BFD7FF'} opacity={0.9} /></g>;
    case 'camera': return <g><rect x={-14} y={-9} width={28} height={19} rx={3} fill="#1E1E1E" stroke={OUT} strokeWidth={1.4} /><rect x={-9} y={-13} width={10} height={5} rx={1.5} fill="#1E1E1E" /><circle cx={2} cy={0.5} r={6.5} fill="#2E2E2E" stroke="#888" strokeWidth={1.4} /><circle cx={2} cy={0.5} r={2.6} fill={LIME} opacity={0.8} /></g>;
    case 'mic': return <g><rect x={-1.5} y={-2} width={3} height={22} fill="#333" /><rect x={-5} y={-16} width={10} height={16} rx={5} fill="#3A3A3A" stroke={OUT} strokeWidth={1.3} />{[-12, -8, -4].map((y) => <line key={y} x1={-4} y1={y} x2={4} y2={y} stroke="#777" strokeWidth={0.8} />)}</g>;
    case 'lamp': return <g><rect x={-11} y={-11} width={22} height={22} rx={3} fill="#F7F3E2" stroke={OUT} strokeWidth={1.4} style={{filter: 'drop-shadow(0 0 6px #FFF3C4)'}} /><line x1={0} y1={11} x2={0} y2={30} stroke="#555" strokeWidth={2} /></g>;
    case 'food': { const w = Math.max(26, tw(text, 6) + 8); return (
      <g><path d={`M${-w / 2 + 3} -2 L ${w / 2 - 3} -2 L ${w / 2} 30 L ${-w / 2} 30 Z`} fill="#B9AE9C" stroke={OUT} strokeWidth={1.6} strokeLinejoin="round" /><path d={`M${-w / 2 + 3} -2 l 4 -5 l 4 5 l 4 -5 l 4 5 l 4 -5 l 4 5`} fill="none" stroke={OUT} strokeWidth={1} />
        <rect x={-w / 2 + 2} y={14} width={w - 4} height={10} rx={1.5} fill={RED} /><T x={0} y={21.5} s={6} c="#fff">{text}</T></g>); }
    case 'cup': return <g><path d="M-8 -14 L 8 -14 L 6 12 L -6 12 Z" fill="#EDEDED" stroke={OUT} strokeWidth={1.4} /><rect x={-9} y={-17} width={18} height={4} rx={1.5} fill="#CFCFCF" stroke={OUT} strokeWidth={1.1} /><line x1={2} y1={-17} x2={6} y2={-28} stroke={RED} strokeWidth={2} /><rect x={-6} y={-4} width={12} height={7} fill={RED} /><T x={0} y={2} s={5} c="#fff">{text}</T></g>;
    case 'envelope': return <g><rect x={-14} y={-9} width={28} height={18} rx={1.5} fill={PAPER} stroke={OUT} strokeWidth={1.3} /><path d="M-14 -9 L 0 2 L 14 -9" fill="none" stroke={OUT} strokeWidth={1.2} />{text && <T x={0} y={20} s={6.5} c={good ? LIME : '#BBB'}>{text}</T>}</g>;
  }
  return null;
};

/* a 4-point sparkle */
export const Sparkle: React.FC<{x: number; y: number; k: number; c?: string}> = ({x, y, k, c = '#fff'}) => {
  if (k <= 0 || k >= 1) return null; const s = Math.sin(k * Math.PI) * 9;
  return <path d={`M${x} ${y - s} Q ${x + s * 0.16} ${y - s * 0.16} ${x + s} ${y} Q ${x + s * 0.16} ${y + s * 0.16} ${x} ${y + s} Q ${x - s * 0.16} ${y + s * 0.16} ${x - s} ${y} Q ${x - s * 0.16} ${y - s * 0.16} ${x} ${y - s} Z`} fill={c} opacity={0.95} style={{filter: `drop-shadow(0 0 4px ${c})`}} />;
};
