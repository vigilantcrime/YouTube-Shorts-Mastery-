/* GOAT "night shift" engine (reverse-engineered from the 3-room cutaway format, rebuilt in GOAT style).
   1080×1920, 30 fps, 20.5 s. Header (moon, analog clock, time, two-line title) → three stacked rooms (low / middle / hero)
   with bank counters and pop-ups → "5 YEARS LATER" flip of the hero room to lime → 7 AM: the other two wake, a cash tower
   rockets up through their floors, they collapse → blurred end card with two lines. Silent: the owner adds music. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {textW, useFonts} from '../../vc/kit';
import {CJ, Chibi, Face, LIE_PHONE, Look, P, PHONE_STAND, Pose, SIT_DESK, SIT_EDGE, STAND, cfk, clamp01, ease, flipP, kk, lerp, mixPose, withArm} from './Chibi';

export const NIGHT_DUR = 615;
const W = 1080, LIME = '#D4FF1E', RED = '#FF3B4E', OUT = '#121214';
const T = {L2: 58, WIN1: 186, YEARS: 252, FLIP: 288, A3L2: 326, DAWN: 405, A4L2: 420, BUB: 430, TW0: 432, TW1: 528, FALL: 466, END_GHOST: 538, END: 570};
const ROOM_Y = [228, 506, 784], RH = 272, FLOOR = 248;

export type Story = {
  t1: [string, string]; t3: [string, string]; t4: [string, string]; end: [string, string];
  rooms: [string, string, string]; win1: string; board: [string, string];
  low: string[]; lowBank: string; mid: number[]; win: string[]; bank: number[]; final: number;
  bubbles: [string, string]; sign: string; prop?: 'laptop' | 'ring' | 'mic' | 'charts';
};

/* ---------- helpers ---------- */
const money = (n: number) => '£' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const clockMin = (f: number) => { // minutes after 11:00 PM
  if (f < T.YEARS) return lerp(0, 315, f / T.YEARS);
  if (f < T.FLIP) return lerp(315, 315 + 24 * 60 * 3, ease((f - T.YEARS) / (T.FLIP - T.YEARS)));
  if (f < T.DAWN) return lerp(150, 315, (f - T.FLIP) / (T.DAWN - T.FLIP));
  return 480;
};
const timeLabel = (m: number) => { const tot = (23 * 60 + Math.round(m / 15) * 15) % 1440; const h = Math.floor(tot / 60), mm = tot % 60; const h12 = h % 12 === 0 ? 12 : h % 12; return `${h12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const Txt: React.FC<{x: number; y: number; s: number; c: string; children: React.ReactNode; anchor?: 'start' | 'middle' | 'end'; o?: number; font?: string; ls?: number}> = ({x, y, s, c, children, anchor = 'middle', o = 1, font = 'HeroBlack', ls = 0}) => (
  <text x={x} y={y} fontFamily={font} fontSize={s} fill={c} textAnchor={anchor} opacity={o} letterSpacing={ls} stroke={OUT} strokeWidth={s * 0.09} paintOrder="stroke" strokeLinejoin="round">{children}</text>
);
const Pill: React.FC<{x: number; y: number; text: string; good: boolean; o: number; s?: number}> = ({x, y, text, good, o, s = 1}) => {
  const w = textW(text, 'HeroBlack', 24, 0.5) + 44; const c = good ? LIME : RED;
  return <g opacity={o} transform={`translate(${x} ${y}) scale(${s})`} style={{filter: `drop-shadow(0 0 10px ${c})`}}><rect x={-w / 2} y={-22} width={w} height={44} rx={22} fill={good ? '#0F1606' : '#1E0709'} stroke={c} strokeWidth={3} /><text x={0} y={9} textAnchor="middle" fontFamily="HeroBlack" fontSize={24} fill={c} letterSpacing={0.5}>{text}</text></g>;
};
const pulse = (f: number, t0: number, dur = 46) => { const lf = f - t0; if (lf < 0 || lf > dur) return 0; return clamp01(lf / 6) * clamp01((dur - lf) / 10); };

/* ---------- header ---------- */
const Header: React.FC<{f: number; s: Story}> = ({f, s}) => {
  const dawn = kk(f, T.DAWN, T.DAWN + 16);
  const set = f < T.YEARS ? 0 : f < T.FLIP + 4 ? 1 : f < T.DAWN ? 2 : 3;
  const lines: [string, string][] = [s.t1, ['5 YEARS LATER...', ''], s.t3, s.t4];
  const start = [0, T.YEARS, T.FLIP + 4, T.DAWN][set]; const l2at = [T.L2, 9999, T.A3L2, T.A4L2][set];
  const next = [T.YEARS, T.FLIP + 4, T.DAWN, 99999][set];
  const out = clamp01((next - f) / 6);
  const o1 = clamp01((f - start) / 8) * out, o2 = clamp01((f - l2at) / 8) * out;
  const m = clockMin(f); const ang = (m % 60) * 6, hang = (((23 * 60 + m) / 60) % 12) * 30;
  const ring = f > T.DAWN && f < T.DAWN + 30 ? Math.sin(f * 2.4) * 6 : 0;
  return (
    <g>
      <defs><linearGradient id="hdr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={dawn > 0.5 ? '#3B2A22' : '#0E0D1C'} /><stop offset="1" stopColor={dawn > 0.5 ? '#6E4A36' : '#1C1A34'} /></linearGradient></defs>
      <rect x={0} y={0} width={W} height={ROOM_Y[0]} fill="#0E0D1C" />
      <rect x={0} y={0} width={W} height={ROOM_Y[0]} fill="url(#hdr)" opacity={1} />
      {Array.from({length: 46}).map((_, i) => { const x = (i * 137) % 1060 + 10, y = (i * 59) % 200 + 10; return <circle key={i} cx={x} cy={y} r={i % 7 ? 1.4 : 2.2} fill="#fff" opacity={(0.25 + 0.35 * Math.abs(Math.sin(f * 0.05 + i))) * (1 - dawn * 0.7)} />; })}
      <g transform="translate(86 82)" opacity={1 - dawn * 0.35}><circle r={46} fill="#F7F1D8" opacity={0.08} /><circle r={34} fill="#F3E9C6" /><circle cx={12} cy={-8} r={30} fill={dawn > 0.5 ? '#4A3429' : '#14132A'} /></g>
      <g transform={`translate(988 74) rotate(${ring})`}><circle r={40} fill="#F4F4F0" stroke={OUT} strokeWidth={4} /><line x1={0} y1={0} x2={Math.sin(hang * Math.PI / 180) * 20} y2={-Math.cos(hang * Math.PI / 180) * 20} stroke={OUT} strokeWidth={5} strokeLinecap="round" /><line x1={0} y1={0} x2={Math.sin(ang * Math.PI / 180) * 30} y2={-Math.cos(ang * Math.PI / 180) * 30} stroke={OUT} strokeWidth={3.5} strokeLinecap="round" /><circle r={4} fill={OUT} /></g>
      <text x={988} y={140} textAnchor="middle" fontFamily="Mono" fontSize={18} fill="#fff" opacity={f > T.YEARS && f < T.FLIP ? 0.3 : 0.9}>{timeLabel(m)}</text>
      <Txt x={540} y={set === 1 ? 140 : 122} s={set === 1 ? 52 : 44} c={set === 1 ? '#D8D6E6' : '#FFFFFF'} o={o1}>{lines[set][0]}</Txt>
      {lines[set][1] && <Txt x={540} y={176} s={42} c={LIME} o={o2}>{lines[set][1]}</Txt>}
      <rect x={0} y={ROOM_Y[0] - 6} width={W} height={6} fill="#1A1830" />
    </g>
  );
};

/* ---------- room shell ---------- */
const towerTop = (f: number) => { const k = kk(f, T.TW0, T.TW1); const baseY = ROOM_Y[2] + FLOOR - 28 * 1.85 - 40; return lerp(baseY - 40, ROOM_Y[0] + 30, k); };
const covered = (f: number, room: number) => (f < T.TW0 - 2 ? 0 : clamp01((ROOM_Y[room] + RH + 30 - towerTop(f)) / 50));
type Theme = {wall: string; plank: string; trim: string; label: string};
const Shell: React.FC<{th: Theme; children?: React.ReactNode; f: number; glow?: number; cover?: number}> = ({th, children, f, glow = 0, cover = 0}) => (
  <g>
    <rect x={0} y={0} width={W} height={RH} fill={th.wall} />
    {Array.from({length: 19}).map((_, i) => <rect key={i} x={i * 60} y={0} width={3} height={RH} fill={th.plank} opacity={0.5} />)}
    {[200, 560, 910].map((x) => <g key={x}><circle cx={x} cy={14} r={5} fill="#FFE9B0" /><ellipse cx={x} cy={40} rx={60} ry={30} fill="#FFE9B0" opacity={0.05} /></g>)}
    <rect x={0} y={0} width={W} height={5} fill={th.trim} style={{filter: `drop-shadow(0 0 8px ${th.trim})`}} />
    <rect x={0} y={FLOOR} width={W} height={RH - FLOOR} fill="#0C0C10" />
    <rect x={0} y={FLOOR} width={W} height={4} fill={th.trim} opacity={0.9} style={{filter: `drop-shadow(0 0 8px ${th.trim})`}} />
    {glow > 0 && <rect x={0} y={0} width={W} height={RH} fill={LIME} opacity={0.06 * glow} />}
    {children}
    <Txt x={1040} y={52} s={32} c="#fff" anchor="end" o={1 - cover}>{th.label}</Txt>
  </g>
);
const Bed: React.FC<{blanket?: string; cover?: boolean; gold?: boolean}> = ({blanket = '#888', cover = true, gold}) => (
  <g>
    <rect x={56} y={150} width={14} height={98} rx={4} fill={gold ? LIME : '#2E221D'} stroke={OUT} strokeWidth={3} />
    <rect x={62} y={212} width={300} height={30} rx={6} fill="#2E221D" stroke={OUT} strokeWidth={3} />
    <rect x={350} y={196} width={12} height={52} rx={4} fill={gold ? LIME : '#2E221D'} stroke={OUT} strokeWidth={3} />
    <rect x={70} y={190} width={282} height={26} rx={10} fill="#F2F1EC" stroke={OUT} strokeWidth={3} />
    <ellipse cx={116} cy={186} rx={36} ry={14} fill="#FFFFFF" stroke={OUT} strokeWidth={3} />
    {cover && <path d="M150 178 q 4 -26 30 -28 h 150 q 22 0 22 26 v 18 h -202 z" fill={blanket} stroke={OUT} strokeWidth={3.5} />}
  </g>
);
const Stand: React.FC<{glow?: string}> = ({glow}) => <g><rect x={384} y={194} width={56} height={54} rx={6} fill="#1E1E24" stroke={OUT} strokeWidth={3} />{glow && <rect x={392} y={178} width={40} height={18} rx={4} fill={glow} style={{filter: `drop-shadow(0 0 10px ${glow})`}} />}</g>;
const Bag: React.FC<{x: number; y: number; s: number; cash: number}> = ({x, y, s, cash}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-22 -26 q 0 -10 -8 -16 h 60 q -8 6 -8 16 z" fill="#C79A5B" stroke={OUT} strokeWidth={3 / s + 1} />
    <path d="M-30 -24 q -18 10 -18 36 q 0 24 48 24 q 48 0 48 -24 q 0 -26 -18 -36 z" fill="#D6A867" stroke={OUT} strokeWidth={3 / s + 1} />
    <text x={0} y={16} textAnchor="middle" fontFamily="HeroBlack" fontSize={26} fill="#8A5E2A">£</text>
    {Array.from({length: Math.min(6, Math.round(cash))}).map((_, i) => <rect key={i} x={-26 + i * 9} y={-44 - (i % 2) * 6} width={16} height={22} rx={2} fill="#9CD12A" stroke={OUT} strokeWidth={2} transform={`rotate(${(i - 3) * 8} ${-18 + i * 9} -34)`} />)}
  </g>
);
const BankBlock: React.FC<{v: string; c: string; bag: number; cash: number; o?: number}> = ({v, c, bag, cash, o = 1}) => (
  <g opacity={o}>
    <text x={870} y={104} textAnchor="middle" fontFamily="Mono" fontSize={15} fill="#fff" opacity={0.85} letterSpacing={1}>BANK ACCOUNT</text>
    <Txt x={870} y={140} s={32} c={c}>{v}</Txt>
    <Bag x={870} y={FLOOR - 28 * bag} s={bag} cash={cash} />
  </g>
);
const Zz: React.FC<{f: number; x: number; y: number; rise?: number}> = ({f, x, y, rise = 50}) => <g>{[0, 1, 2].map((i) => { const k = ((f * 0.02 + i / 3) % 1); return <text key={i} x={x + k * 26} y={y - k * rise} fontFamily="HeroBlack" fontSize={14 + k * 14} fill="#fff" opacity={Math.sin(k * Math.PI) * 0.85}>z</text>; })}</g>;

/* ---------- people ---------- */
const LOW: Look = {top: '#80828C', pants: '#4A4C55', shoes: '#2A2A30', hair: 'messy', hairColor: '#2E2E34'};
const MID: Look = {top: '#B4B6BD', pants: '#3C3E46', shoes: '#2A2A30', hair: 'none'};
const HERO: Look = {top: '#18181C', pants: '#18181C', shoes: LIME, stripe: LIME, scarf: LIME, hair: 'horns', hairColor: '#111'};
const sleeper = (look: Look, face: Face, f: number, lit?: string) => <Chibi j={cfk(STAND, [-500, -500])} look={look} face={face} hidden="body" />;
const HeadOnPillow: React.FC<{look: Look; face: Face; lit?: string; f: number}> = ({look, face, lit, f}) => {
  const j = cfk({...STAND, h: -100 + Math.sin(f * 0.05) * 2}, [168, 178]);
  return <Chibi j={{...j, Hd: [112, 164]}} look={look} face={face} facing={-1} lit={lit} hidden="body" />;
};
const Phone: React.FC<{p: P; glow: string; rot?: number}> = ({p, glow, rot = 0}) => <g transform={`translate(${p[0]} ${p[1]}) rotate(${rot})`}><rect x={-10} y={-18} width={20} height={34} rx={4} fill="#111" stroke={OUT} strokeWidth={2} /><rect x={-7} y={-14} width={14} height={25} rx={2} fill={glow} style={{filter: `drop-shadow(0 0 10px ${glow})`}} /></g>;
const scrollHue = (f: number) => ['#FF5A7A', '#5AB8FF', '#FFD25A', '#8AFF8A', '#C77DFF'][Math.floor(f / 18) % 5];

const LowRoom: React.FC<{f: number; s: Story}> = ({f, s}) => {
  const up = kk(f, T.DAWN + 4, T.DAWN + 14), fall = kk(f, T.FALL, T.FALL + 14);
  const hue = scrollHue(f);
  let person: React.ReactNode;
  if (up < 0.5) {
    const sw = Math.sin(f * 0.6) * 2;
    person = <g><HeadOnPillow look={LOW} face="tired" lit={hue} f={f} /><ellipse cx={116} cy={150} rx={34} ry={24} fill={hue} opacity={0.22} style={{filter: 'blur(6px)'}} /><path d={`M156 182 L 184 ${142 + sw} L 146 ${122 + sw}`} stroke={OUT} strokeWidth={20} fill="none" strokeLinecap="round" strokeLinejoin="round" /><path d={`M156 182 L 184 ${142 + sw} L 146 ${122 + sw}`} stroke={LOW.top} strokeWidth={14} fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx={146} cy={122 + sw} r={7.5} fill="#F3F2EE" stroke={OUT} strokeWidth={3} /><Phone p={[132, 118 + sw]} glow={hue} rot={-70} />{[0, 1, 2].map((i) => { const k = (f * 0.025 + i / 3) % 1; return <text key={i} x={140 + i * 10} y={96 - k * 50} fontSize={18} opacity={Math.sin(k * Math.PI)} fill={['#FF5A7A', '#5AB8FF', '#FFD25A'][i]}>♥</text>; })}</g>;
  } else if (fall < 0.5) {
    const j = cfk(flipP(PHONE_STAND), [500, FLOOR - 70]); const jj = withArm(j, 'r', [j.Hd[0] - 30, j.Hd[1] + 10], 1);
    person = <g><Chibi j={jj} look={LOW} face="shock" facing={-1} /><Phone p={[jj.rW[0] - 4, jj.rW[1] - 10]} glow={LIME} /></g>;
  } else {
    const j = cfk(LIE_PHONE, [260, 182]); person = <g><Chibi j={j} look={LOW} face="shock" facing={-1} /><Phone p={[j.rW[0], j.rW[1] - 14]} glow={LIME} rot={180} /></g>;
  }
  return (
    <Shell th={{wall: '#3A1420', plank: '#2A0E16', trim: RED, label: s.rooms[0]}} f={f} cover={covered(f, 0)}>
      <Bed blanket={up < 0.5 ? '#C8455A' : '#C8455A'} cover={up < 0.5} />
      <Stand />
      {person}
      {s.low.map((txt, i) => <Pill key={i} x={410} y={88} text={txt} good={false} o={up < 0.5 ? pulse(f, 18 + i * 52) : 0} />)}
      <BankBlock v={s.lowBank} c={RED} bag={0.8} cash={0} o={1 - covered(f, 0)} />
      {up >= 0.5 && fall < 0.5 && <Bubble x={420} y={78} text={s.bubbles[0]} o={clamp01((f - T.BUB) / 6)} />}
    </Shell>
  );
};
const Bubble: React.FC<{x: number; y: number; text: string; o: number}> = ({x, y, text, o}) => { const w = textW(text, 'HeroBlack', 30) + 44; return <g opacity={o} transform={`translate(${x} ${y}) scale(${0.7 + 0.3 * o})`}><rect x={-w / 2} y={-28} width={w} height={56} rx={16} fill="#fff" stroke={OUT} strokeWidth={4} /><path d="M10 26 l 16 22 l 6 -24 z" fill="#fff" stroke={OUT} strokeWidth={4} strokeLinejoin="round" /><rect x={8} y={20} width={26} height={10} fill="#fff" /><text x={0} y={11} textAnchor="middle" fontFamily="HeroBlack" fontSize={30} fill={OUT}>{text}</text></g>; };
const MidRoom: React.FC<{f: number; s: Story}> = ({f, s}) => {
  const up = kk(f, T.DAWN + 8, T.DAWN + 18), fall = kk(f, T.FALL + 6, T.FALL + 20);
  const mi = s.mid.length; const v = s.mid[Math.min(mi - 1, Math.floor((Math.min(f, T.DAWN) / T.DAWN) * mi))];
  let person: React.ReactNode;
  if (up < 0.5) person = <g><HeadOnPillow look={MID} face="sleep" f={f} /><Zz f={f} x={92} y={128} /></g>;
  else if (fall < 0.5) { const j = cfk(flipP(PHONE_STAND), [500, FLOOR - 70]); const jj = withArm(j, 'r', [j.Hd[0] - 30, j.Hd[1] + 10], 1); person = <g><Chibi j={jj} look={MID} face="shock" facing={-1} /><Phone p={[jj.rW[0] - 4, jj.rW[1] - 10]} glow={LIME} /></g>; }
  else { const j = cfk(LIE_PHONE, [260, 182]); person = <g><Chibi j={j} look={MID} face="shock" facing={-1} /><Phone p={[j.rW[0], j.rW[1] - 14]} glow={LIME} rot={180} /></g>; }
  return (
    <Shell th={{wall: '#2A2C33', plank: '#1F2127', trim: '#AEB4C2', label: s.rooms[1]}} f={f} cover={covered(f, 1)}>
      <Bed blanket="#8D93A3" cover={up < 0.5} />
      <Stand />
      {person}
      <BankBlock v={money(v)} c="#FFFFFF" bag={1} cash={2} o={1 - covered(f, 1)} />
      {up >= 0.5 && fall < 0.5 && <Bubble x={420} y={78} text={s.bubbles[1]} o={clamp01((f - T.BUB - 8) / 6)} />}
    </Shell>
  );
};

/* ---------- hero room ---------- */
const heroNight = (f: number, prop: string = 'laptop'): CJ => {
  const base = cfk({...SIT_DESK, h: 168 + 2 * Math.sin(f * 0.1)}, [196, 196]);
  const key: P = [300, 178];
  const sip = kk(f, 40, 52) * (1 - kk(f, 76, 88)); const stretch = kk(f, 148, 158) * (1 - kk(f, 172, 182)); const pump = kk(f, T.WIN1 + 2, T.WIN1 + 10) * (1 - kk(f, T.WIN1 + 30, T.WIN1 + 40));
  const tap = (k: number) => [key[0] + 10 * k + Math.sin(f * 1.7 + k) * 4, key[1] - Math.abs(Math.sin(f * 1.3 + k * 2)) * 6] as P;
  let j = withArm(base, 'l', tap(-1), -1); j = withArm(j, 'r', tap(1), -1);
  if (sip > 0) j = withArm(j, 'r', [lerp(tap(1)[0], j.Hd[0] + 22, sip), lerp(tap(1)[1], j.Hd[1] + 16, sip)], -1);
  if (stretch > 0) { j = withArm(j, 'l', [lerp(tap(-1)[0], j.S[0] - 20, stretch), lerp(tap(-1)[1], j.S[1] - 52, stretch)], -1); j = withArm(j, 'r', [lerp(tap(1)[0], j.S[0] + 20, stretch), lerp(tap(1)[1], j.S[1] - 52, stretch)], 1); }
  if (prop === 'mic' && sip <= 0 && stretch <= 0) { j = withArm(j, 'r', [j.Hd[0] + 30, j.Hd[1] + 22 + Math.sin(f * 0.5) * 3], -1); j = withArm(j, 'l', [j.S[0] - 10 + Math.sin(f * 0.4) * 10, j.S[1] + 34], -1); j = {...j, Hd: [j.Hd[0] + Math.sin(f * 0.5) * 3, j.Hd[1] + Math.abs(Math.sin(f * 0.5)) * 3]}; }
  if (prop === 'ring' && sip <= 0 && stretch <= 0) { const g = Math.sin(f * 0.35); j = withArm(j, 'r', [j.S[0] + 40 + g * 12, j.S[1] + 6 - g * 14], -1); j = withArm(j, 'l', [j.S[0] + 26 - g * 8, j.S[1] + 26 + g * 6], -1); }
  if (pump > 0) j = withArm(j, 'r', [lerp(tap(1)[0], j.S[0] + 30, pump), lerp(tap(1)[1], j.S[1] - 50, pump)], 1);
  return j;
};
const HeroRoom: React.FC<{f: number; s: Story}> = ({f, s}) => {
  const flip = kk(f, T.FLIP - 6, T.FLIP + 6); const lit = f >= T.FLIP;
  const win1 = pulse(f, T.WIN1, 60);
  const night = (
    <Shell th={{wall: '#121A28', plank: '#0D1320', trim: '#7F98FF', label: s.rooms[2]}} f={f}>
      <ellipse cx={330} cy={150} rx={130} ry={90} fill="#BFD4FF" opacity={0.12 + 0.03 * Math.sin(f * 0.3)} style={{filter: 'blur(14px)'}} />
      {win1 > 0 && <ellipse cx={330} cy={150} rx={170} ry={110} fill={LIME} opacity={0.35 * win1} style={{filter: 'blur(18px)'}} />}
      {(!s.prop || s.prop === 'laptop') && <g><rect x={370} y={62} width={196} height={76} rx={6} fill="#EDE6D2" stroke={OUT} strokeWidth={3} /><circle cx={386} cy={76} r={6} fill="#E0B000" /><text x={468} y={94} textAnchor="middle" fontFamily="Mono" fontSize={22} fill={OUT}>{s.board[0]}</text><text x={468} y={122} textAnchor="middle" fontFamily="Mono" fontSize={14} fill="#444">{s.board[1]}</text></g>}
      {s.prop !== 'ring' && [[586, 66, LIME], [618, 66, '#9FD3FF'], [586, 96, '#FF9AB0']].map(([x, y, c], i) => <rect key={i} x={x as number} y={y as number} width={26} height={26} fill={c as string} stroke={OUT} strokeWidth={2} />)}
      <g><rect x={120} y={200} width={64} height={12} rx={4} fill="#2B2B33" stroke={OUT} strokeWidth={3} /><rect x={118} y={128} width={12} height={84} rx={4} fill="#2B2B33" stroke={OUT} strokeWidth={3} /><rect x={150} y={212} width={8} height={36} fill="#2B2B33" /></g>
      <g><rect x={230} y={182} width={370} height={12} rx={3} fill="#3A2C24" stroke={OUT} strokeWidth={3} /><rect x={250} y={194} width={10} height={54} fill="#3A2C24" /><rect x={570} y={194} width={10} height={54} fill="#3A2C24" /></g>
      <g><rect x={270} y={176} width={70} height={8} rx={2} fill="#C9CCD4" stroke={OUT} strokeWidth={2} /><path d="M340 182 L 376 112" stroke="#C9CCD4" strokeWidth={9} strokeLinecap="round" /><path d="M340 182 L 376 112" stroke={win1 > 0.3 ? LIME : '#D8E4FF'} strokeWidth={4} strokeLinecap="round" style={{filter: `drop-shadow(0 0 10px ${win1 > 0.3 ? LIME : '#BFD4FF'})`}} /></g>
      {[430, 462, 494].map((x, i) => <g key={x}><rect x={x} y={160} width={22} height={22} rx={3} fill="#F2F1EC" stroke={OUT} strokeWidth={2.5} /><rect x={x} y={166} width={22} height={6} fill="#C46A3A" />{i === 2 && <path d={`M${x + 8} 156 q 4 -10 0 -18 M${x + 14} 156 q 4 -10 0 -18`} stroke="#fff" strokeOpacity={0.4} strokeWidth={2} fill="none" />}</g>)}
      {s.prop === 'mic' && <g><path d="M430 182 v-48" stroke="#2B2B33" strokeWidth={6} /><path d="M430 134 l -150 -36" stroke="#2B2B33" strokeWidth={5} /><rect x={262} y={86} width={22} height={36} rx={11} fill="#3A3A44" stroke={OUT} strokeWidth={3} /><path d="M196 96 q 30 -40 60 0" stroke="#111" strokeWidth={6} fill="none" /><rect x={680} y={72} width={70} height={100} rx={8} fill="#1C1C24" stroke={OUT} strokeWidth={3} /><circle cx={715} cy={102} r={18} fill="#2E2E38" stroke={LIME} strokeWidth={2} opacity={0.8 + 0.2 * Math.sin(f * 0.5)} /><circle cx={715} cy={148} r={12} fill="#2E2E38" stroke={LIME} strokeWidth={2} /></g>}
      {s.prop === 'ring' && <g><path d="M596 182 v-38" stroke="#2B2B33" strokeWidth={5} /><circle cx={596} cy={106} r={38} fill="none" stroke="#FFF6D8" strokeWidth={9} style={{filter: 'drop-shadow(0 0 16px #FFF6D8)'}} /><rect x={586} y={91} width={20} height={32} rx={4} fill="#111" stroke={OUT} strokeWidth={2} /><circle cx={596} cy={100} r={4} fill="#FF3B4E" opacity={Math.sin(f * 0.3) > 0 ? 1 : 0.2} /><ellipse cx={330} cy={150} rx={170} ry={100} fill="#FFF6D8" opacity={0.08} style={{filter: 'blur(14px)'}} />{[[648, 152], [680, 160], [712, 152]].map(([x, y], i) => <rect key={i} x={x} y={y} width={26} height={30} rx={3} fill={['#F3D3E0', '#D8F0FF', '#FFE6B0'][i]} stroke={OUT} strokeWidth={2.5} />)}<rect x={630} y={182} width={120} height={10} rx={3} fill="#3A2C24" stroke={OUT} strokeWidth={3} /><rect x={736} y={192} width={8} height={56} fill="#3A2C24" /></g>}
      {s.prop === 'charts' && <g><rect x={430} y={70} width={150} height={100} rx={6} fill="#0B0F14" stroke="#C9CCD4" strokeWidth={4} />{Array.from({length: 9}).map((_, i) => { const up = i % 3 !== 1; const h = 10 + ((i * 37) % 30); const y = 150 - i * 7 - h; return <g key={i}><line x1={446 + i * 15} y1={y - 6} x2={446 + i * 15} y2={y + h + 6} stroke={up ? LIME : RED} strokeWidth={2} /><rect x={442 + i * 15} y={y} width={8} height={h} fill={up ? LIME : RED} /></g>; })}<rect x={500} y={170} width={10} height={12} fill="#C9CCD4" /></g>}
      <Chibi j={heroNight(f, s.prop ?? 'laptop')} look={HERO} face={win1 > 0.2 ? 'smile' : f > 140 && f < 186 ? 'tired' : 'focus'} facing={1} lit={win1 > 0.2 ? 'rgba(212,255,30,0.6)' : 'rgba(191,212,255,0.35)'} />
      <Pill x={470} y={40} text={s.win1} good o={win1} s={1.05} />
      <BankBlock v={money(f > T.WIN1 + 4 ? (s.win1.match(/\+£([\d,]+)/)?.[1] ? Number(s.win1.match(/\+£([\d,]+)/)![1].replace(/,/g, '')) : 0) : 0)} c={f > T.WIN1 + 4 && /\+£/.test(s.win1) ? LIME : '#FFFFFF'} bag={0.8} cash={f > T.WIN1 + 4 && /\+£/.test(s.win1) ? 1 : 0} />
    </Shell>
  );
  const bankAt = (ff: number) => { const b = s.bank; const k = clamp01((ff - T.FLIP) / (T.DAWN - T.FLIP)); const i = Math.min(b.length - 2, Math.floor(k * (b.length - 1))); const kk2 = k * (b.length - 1) - i; return lerp(b[i], b[i + 1], kk2); };
  const tower = kk(f, T.TW0, T.TW1);
  const bankV = Math.round((f < T.TW0 ? bankAt(f) : lerp(s.bank[s.bank.length - 1], s.final, tower)) / 100) * 100;
  const bag = lerp(1.15, 1.85, clamp01((f - T.FLIP) / 110));
  const sit = kk(f, T.FALL, T.FALL + 16);
  const heroDay = cfk(mixPose(SIT_EDGE, {...SIT_EDGE, ru: 60, rf: 160, h: 176}, 1), [340, 194]);
  const heroDayJ = withArm(heroDay, 'r', [heroDay.Hd[0] + 30, heroDay.Hd[1] + 14], 1);
  const success = (
    <Shell th={{wall: '#16220A', plank: '#101A06', trim: LIME, label: s.rooms[2]}} f={f} glow={1} cover={covered(f, 2)}>
      {Array.from({length: 16}).map((_, i) => { const x = (i * 71) % 1040 + 20, y = 30 + ((i * 47 + f * (0.6 + (i % 3) * 0.3)) % 210); return <text key={i} x={x} y={RH - y} fontFamily="HeroBlack" fontSize={i % 2 ? 18 : 12} fill={i % 3 ? LIME : '#FFE27A'} opacity={0.5 + 0.4 * Math.sin(f * 0.2 + i)}>{i % 2 ? '+' : '•'}</text>; })}
      <Txt x={28} y={104} s={Math.min(50, Math.floor(50 * 236 / textW(s.sign, 'HeroBlack', 50)))} c={LIME} anchor="start">{s.sign}</Txt>
      <Bed blanket={LIME} cover={sit < 0.5} gold />
      <Stand glow={LIME} />
      {sit < 0.5 ? <g><HeadOnPillow look={HERO} face="sleep" f={f} /><Zz f={f} x={160} y={168} rise={34} /></g> : <g><Chibi j={heroDayJ} look={HERO} face="smug" facing={1} /><Phone p={[heroDayJ.rW[0] + 4, heroDayJ.rW[1] - 10]} glow={LIME} /></g>}
      {s.win.map((txt, i) => <Pill key={i} x={490} y={92 + (i % 2) * 34} text={txt} good o={pulse(f, T.FLIP + 14 + i * 30, 40)} s={0.95} />)}
      <g>
        <text x={736} y={176} textAnchor="end" fontFamily="Mono" fontSize={15} fill="#fff" opacity={f >= T.TW0 - 2 ? 0 : 0.85} letterSpacing={1}>BANK ACCOUNT</text>
        {tower <= 0 && <Txt x={736} y={214} s={38} c={LIME} anchor="end">{money(bankV)}</Txt>}
        <Bag x={870} y={FLOOR - 28 * bag} s={bag} cash={6} />
      </g>
    </Shell>
  );
  return (
    <g>
      {f < T.FLIP + 6 && night}
      {f >= T.FLIP - 6 && <g opacity={flip}>{success}</g>}
      {f > T.FLIP - 8 && f < T.FLIP + 10 && <rect x={0} y={0} width={W} height={RH} fill={LIME} opacity={0.6 * (1 - Math.abs(f - T.FLIP) / 10)} />}
      {lit ? null : null}
    </g>
  );
};

/* ---------- cash tower (spans floors) ---------- */
const Tower: React.FC<{f: number; s: Story}> = ({f, s}) => {
  const k = kk(f, T.TW0, T.TW1); if (f < T.TW0 - 2) return null;
  const baseY = ROOM_Y[2] + FLOOR - 28 * 1.85 - 40; const topY = lerp(baseY - 40, ROOM_Y[0] + 30, k);
  const n = Math.max(1, Math.floor((baseY - topY) / 17));
  const v = Math.round(lerp(s.bank[s.bank.length - 1], s.final, k) / 100) * 100;
  return (
    <g clipPath="url(#bldg)">
      <defs><clipPath id="bldg"><rect x={0} y={ROOM_Y[0]} width={W} height={ROOM_Y[2] + RH - ROOM_Y[0]} /></clipPath></defs>
      {Array.from({length: n}).map((_, i) => <g key={i}><rect x={812 + (i % 3) * 2 - 2} y={baseY - (i + 1) * 17} width={116} height={15} rx={3} fill={i % 2 ? '#9CD12A' : '#B5E636'} stroke={OUT} strokeWidth={2.5} /><rect x={858} y={baseY - (i + 1) * 17 + 3} width={24} height={9} rx={4} fill="#6E9A10" /></g>)}
      {Array.from({length: 10}).map((_, i) => { const t = ((f * 0.05 + i * 0.1) % 1); return <rect key={i} x={830 + Math.sin(i * 3 + f * 0.1) * 60} y={topY - 20 - t * 70} width={22} height={12} rx={2} fill="#B5E636" stroke={OUT} strokeWidth={2} transform={`rotate(${f * 6 + i * 40} ${840 + Math.sin(i * 3) * 60} ${topY - 20 - t * 70})`} opacity={1 - t} />; })}
      <Txt x={790} y={topY + 18} s={40} c={LIME} anchor="end">{money(v)}</Txt>
    </g>
  );
};

/* ---------- floor below the building ---------- */
const Ground: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect x={0} y={1056} width={W} height={864} fill="#0D0C18" />
    <rect x={0} y={1056} width={W} height={16} fill="#06060C" />
    {Array.from({length: 23}).map((_, i) => <line key={i} x1={540} y1={1072} x2={540 + (i - 11) * 230} y2={1920} stroke={LIME} strokeOpacity={0.07} strokeWidth={2} />)}
    {[1100, 1150, 1225, 1330, 1480, 1690, 1920].map((y) => <line key={y} x1={0} y1={y} x2={W} y2={y} stroke={LIME} strokeOpacity={0.07} strokeWidth={2} />)}
    <text x={540} y={1840} textAnchor="middle" fontFamily="Mono" fontSize={20} letterSpacing={8} fill="#fff" opacity={0.18}>@GOATOFUGC</text>
  </g>
);

export const NightScene: React.FC<{s: Story; f: number}> = ({s, f}) => (
  <svg width={W} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
    <Ground f={f} />
    <Header f={f} s={s} />
    <g transform={`translate(0 ${ROOM_Y[0]})`}><LowRoom f={f} s={s} /></g>
    <g transform={`translate(0 ${ROOM_Y[1]})`}><MidRoom f={f} s={s} /></g>
    <g transform={`translate(0 ${ROOM_Y[2]})`}><HeroRoom f={f} s={s} /></g>
    <Tower f={f} s={s} />
    {f > T.END_GHOST && <Txt x={400} y={ROOM_Y[1] + 96} s={s.end[0].length > 30 ? 32 : 38} c="#fff" o={0.55 * clamp01((f - T.END_GHOST) / 10)}>{s.end[0]}</Txt>}
  </svg>
);

export const NightReel: React.FC<{s: Story}> = ({s}) => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const endK = kk(f, T.END, T.END + 12);
  const sceneF = Math.min(f, T.END + 12);
  return (
    <AbsoluteFill style={{background: '#0D0C18'}}>
      <div style={{position: 'absolute', inset: 0, filter: endK > 0 ? `blur(${16 * endK}px) brightness(${1 - 0.6 * endK})` : undefined}}><NightScene s={s} f={sceneF} /></div>
      {endK > 0 && (
        <AbsoluteFill style={{opacity: endK}}>
          <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 26% at 50% 47%, rgba(212,255,30,0.28) 0%, rgba(13,12,24,0.0) 100%)'}} />
          <div style={{position: 'absolute', left: 60, right: 60, top: 820, textAlign: 'center', fontFamily: 'HeroBlack', fontSize: 54, lineHeight: 1.35, color: '#fff', textShadow: '0 3px 0 #000, 0 0 24px rgba(0,0,0,0.6)'}}>
            <div style={{opacity: clamp01((f - T.END - 4) / 10)}}>{s.end[0]}</div>
            <div style={{color: LIME, opacity: clamp01((f - T.END - 18) / 10)}}>{s.end[1]}</div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
