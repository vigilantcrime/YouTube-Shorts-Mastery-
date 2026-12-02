/* 4 · FOLLOWERS / CUSTOMERS — a crowd that isn't real vs. a queue that pays */
import React from 'react';
import {kk, lerp} from '../../reel/rig2';
import {EnvProps, Item, HOLD, PHONE, ST, Story, keyed, num} from '../Engine';
import {Glow, LIME, Npc, Street, Txt, WARM, front, standJ, npcWalk} from '../Kit';
import {Outfit} from '../Person';
import {RED} from '../Items';

const PURGE = 300;
const BOT: Outfit = {top: 'tee', topC: '#5A5A5A', bottom: 'trousers', botC: '#3C3C3C', shoeC: '#2A2A2A'};
const BUYERS: Outfit[] = [
  {top: 'coat', topC: '#CFCFCF', inner: '#2A2A2A', bottom: 'trousers', botC: '#2B2B2B', shoeC: '#111', hair: 'bun', hairC: '#2E2E2E'},
  {top: 'puffer', topC: '#7A7A7A', inner: '#1E1E1E', bottom: 'jeans', botC: '#3E4652', shoeC: '#EEE', hat: 'beanie', hatC: '#222'},
  {top: 'shirt', topC: '#E6E6E6', bottom: 'shorts', botC: '#5A5A5A', shoeC: '#EEE', hair: 'short', hairC: '#222'},
  {top: 'hoodie', topC: '#A9A9A9', bottom: 'joggers', botC: '#2E2E2E', shoeC: '#EEE', hair: 'long', hairC: '#3A3A3A'},
];
const SALES = [306, 338, 370];
const Back: React.FC<EnvProps> = ({f}) => {
  return (
    <g>
      {/* left: an empty venue, an audience that isn't there */}
      <rect x={-470} y={-760} width={455} height={760} fill="#121214" />
      <rect x={-440} y={-700} width={395} height={210} fill="#0B0B0C" stroke="#2A2A2A" strokeWidth={4} />
      <Txt x={-242} y={-610} s={26} c="#DADADA" ls={0.14}>LIVE MEET &amp; GREET</Txt>
      <Txt x={-242} y={-566} s={18} c="#777">120K FOLLOWERS</Txt>
      <rect x={-470} y={-44} width={455} height={44} fill="#19191C" />
      {[-432, -376, -320, -112, -58].map((x, i) => {
        const t = PURGE + i * 9; const gone = kk(f, t, t + 8); if (gone >= 1) return null;
        const jit = f > t - 5 && f < t + 8 ? Math.sin(f * 7 + i) * 7 : 0;
        return <g key={i} opacity={(1 - gone) * 0.6} transform={`translate(${jit} 0)`}><Npc j={standJ(0, {t: 180, h: 180, lu: 14, lf: -150, ru: -10, rf: -4, lt: 6, ls: 2, rt: -6, rs: -2})} o={BOT} side={0} s={0.78} at={[x, -30]} /><rect x={x - 6} y={-30 - 128} width={12} height={18} rx={2} fill="#9DB7E8" opacity={0.7} /></g>;
      })}
      {f > PURGE && f < PURGE + 90 && <g opacity={kk(f, PURGE + 40, PURGE + 50) * (1 - kk(f, PURGE + 80, PURGE + 90))}><rect x={-410} y={-470} width={330} height={44} fill="#1A0507" stroke={RED} strokeWidth={3} /><Txt x={-245} y={-440} s={20} c={RED} glow>BOTS REMOVED</Txt></g>}
      <Glow x={-190} y={10} rx={150} ry={24} c="#BFD4FF" o={0.15} />
      <Street x0={-490} x1={-14} c="#141414" />
      {/* right: his stall and a real queue */}
      <rect x={14} y={-760} width={480} height={760} fill="#141416" />
      <path d="M40 -470 L 300 -470 L 320 -420 L 20 -420 Z" fill="#1A1A1A" />
      {Array.from({length: 6}).map((_, i) => <path key={i} d={`M${40 + i * 43} -470 L ${83 + i * 43} -470 L ${20 + (i + 1) * 50} -420 L ${20 + i * 50} -420 Z`} fill={i % 2 ? '#1A1A1A' : LIME} stroke="#000" strokeWidth={1.5} />)}
      <rect x={44} y={-420} width={8} height={420} fill="#3A3A3A" /><rect x={288} y={-420} width={8} height={420} fill="#3A3A3A" />
      <Txt x={170} y={-490} s={24} c={LIME} ls={0.2} glow>GOAT CO.</Txt>
      {Array.from({length: 9}).map((_, i) => <circle key={i} cx={60 + i * 28} cy={-404 + Math.sin(i) * 4} r={5} fill="#FFE9B0" style={{filter: 'drop-shadow(0 0 6px #FFE9B0)'}} />)}
      <Glow x={170} y={-200} rx={190} ry={160} o={0.22} />
      {SALES.map((t, i) => { if (f < t || f > t + 50) return null; const w = npcWalk(300, 470, t + 2, 12, 34); const k = kk(f, t + 6, t + 50); return <g key={i} opacity={1 - k}><Npc j={w.j(f)} o={BUYERS[i]} face={1} s={1 - 0.14 * k} at={[0, -22 * k]} /></g>; })}
      {BUYERS.map((o, i) => {
        const base = 330 + i * 56; const served = SALES.filter((t) => f > t + 10).length;
        const x = lerp(base, base - 56 * served, 1);
        const stepping = SALES.find((t) => f > t && f < t + 10);
        const xx = stepping ? lerp(base - 56 * SALES.filter((t) => f > t + 10).length, base - 56 * (SALES.filter((t) => f > t + 10).length + 1), kk(f, stepping, stepping + 10)) : x;
        if (i < served) return null;
        return <Npc key={i} j={standJ(xx, {t: 180, h: 182, lu: 8, lf: 4, ru: -8, rf: -4, lt: 5, ls: 2, rt: -5, rs: -2})} o={o} side={1} face={-1} />;
      })}
      <Street x0={14} x1={494} />
    </g>
  );
};
const Front: React.FC<EnvProps> = () => (
  <g>
    <rect x={34} y={-150} width={270} height={150} fill="#2E2E31" stroke="#000" strokeWidth={3} />
    <rect x={34} y={-160} width={270} height={14} fill="#3D3D41" stroke="#000" strokeWidth={2} />
    {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={50 + k * 42} y={-200} width={30} height={40} fill={k % 2 ? LIME : '#EAEAEA'} stroke="#000" strokeWidth={2} />)}
  </g>
);

export const S04: Story = {
  id: 'followers_vs_customers',
  cap: ["FOLLOWERS DON'T PAY BILLS.", 'CUSTOMERS DO.'],
  L: {
    label: 'FOLLOWERS', to: -214, fmt: num,
    o: {top: 'puffer', topC: '#CFCFCF', inner: '#1E1E1E', trimC: '#D9D9D9', bottom: 'ripped', botC: '#9AA3AD', shoeC: '#F4F4F4', hat: 'cap', hatC: '#141414'},
    pose: keyed([[0, ST], [12, PHONE], [60, {...PHONE, h: 166, t: 182}], [110, {...PHONE, lf: -168, h: 172}]]),
    items: [
      {at: 12, kind: 'phone', text: '', a: 'lW', off: [-2, -10]},
      {at: 20, kind: 'note', text: '+2,000', v: 2000, a: 'Hd', off: [-60, -36], until: 166},
      {at: 42, kind: 'note', text: '+10,000', v: 10000, a: 'Hd', off: [58, -60], until: 166},
      {at: 64, kind: 'note', text: '+25,000', v: 25000, a: 'Hd', off: [-58, -86], until: 166},
      {at: 86, kind: 'note', text: '+40,000', v: 40000, a: 'Hd', off: [58, -112], until: 166},
      {at: 108, kind: 'note', text: '+43,000', v: 43000, a: 'Hd', off: [-56, -138], until: 166},
    ],
    value: (f, base) => (f < PURGE ? base : lerp(base, 1204, kk(f, PURGE, PURGE + 70, (x) => Math.min(1, Math.max(0, x))))),
    after: (c) => ({...front({...PHONE, h: lerp(172, 150, kk(c.f, PURGE + 30, PURGE + 60))}, c.to), face: 1}),
  },
  R: {
    label: 'CUSTOMERS', to: 170, fmt: num,
    o: {top: 'tee', topC: '#DADADA', bottom: 'jeans', botC: '#3E4652', shoeC: '#EEE', hat: 'cap', hatC: '#222'},
    pose: keyed([[0, ST], [20, HOLD]]),
    items: ([
      {at: 26, kind: 'box', text: '#1', v: 1, a: 'lW', off: [-30, 8]},
      {at: 56, kind: 'box', text: '#13', v: 12, a: 'lW', off: [-30, -22]},
      {at: 84, kind: 'box', text: '#60', v: 47, a: 'lW', off: [-30, -52]},
      {at: 110, kind: 'box', text: '#180', v: 120, a: 'lW', off: [-30, -82]},
      {at: 134, kind: 'box', text: '#340', v: 160, a: 'lW', off: [-30, -112]},
    ] as Item[]).map((it) => ({...it, until: 166, good: true})),
    value: (f, base) => base + SALES.filter((t) => f > t + 4).length,
    after: (c) => ({...front({t: 180, h: 186, lu: 40, lf: -60, ru: -40, rf: 60, lt: 7, ls: 2, rt: -7, rs: -2}, c.to), face: 1}),
  },
  Back, Front,
  sfx: [[PURGE, 'glitch'], [PURGE + 40, 'error'], [SALES[0], 'till'], [SALES[1], 'till'], [SALES[2], 'till']],
};
