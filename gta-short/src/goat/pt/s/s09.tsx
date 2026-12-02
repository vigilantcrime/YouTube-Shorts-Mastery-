/* 9 · TALKS ABOUT IT / SHIPS IT — announcements earn £0, launches earn money */
import React from 'react';
import {kk, lerp, mixJ} from '../../reel/rig2';
import {mixPose as _mp} from '../../reel/rig2';
import {EnvProps, Item, PHONE, POCKETS, ST, Story, keyed, COCKY, WIDE, HOLD} from '../Engine';
import {CROSSED, Glow, LIME, Npc, SHRUG, Txt, front, seatJ, standJ} from '../Kit';
import {Outfit, widen} from '../Person';

const SOLD = 300, SAG = 318;
const FANS: Outfit[] = [
  {top: 'puffer', topC: '#8A8A8A', inner: '#1E1E1E', bottom: 'jeans', botC: '#3E4652', shoeC: '#EEE', hat: 'beanie', hatC: '#222'},
  {top: 'coat', topC: '#CFCFCF', inner: '#222', bottom: 'trousers', botC: '#2B2B2B', shoeC: '#111', hair: 'long', hairC: '#2E2E2E'},
  {top: 'hoodie', topC: '#5A5A5A', bottom: 'joggers', botC: '#2E2E2E', shoeC: '#EEE', hat: 'cap', hatC: '#111'},
  {top: 'tee', topC: '#E6E6E6', bottom: 'shorts', botC: '#4A4A4A', shoeC: '#EEE', hair: 'bun', hairC: '#2E2E2E'},
];
const Back: React.FC<EnvProps> = ({f}) => {
  const sag = kk(f, SAG, SAG + 16, (x) => { const t = Math.min(1, Math.max(0, x)); return 1 - Math.pow(1 - t, 3) * Math.cos(t * 9) ; });
  return (
    <g>
      {/* left: a garage of stock that never launched */}
      <rect x={-470} y={-560} width={455} height={560} fill="#1E1E21" />
      <rect x={-440} y={-470} width={395} height={470} fill="#0D0D0F" stroke="#333" strokeWidth={6} />
      {Array.from({length: 4}).map((_, i) => <rect key={i} x={-440} y={-470 + i * 12} width={395} height={8} fill="#2B2B2E" />)}
      {[[-420, 0], [-374, 0], [-328, 0], [-420, -46], [-374, -46], [-397, -92], [-130, 0], [-84, 0], [-107, -46], [-274, 0]].map(([x, y], i) => <g key={i}><rect x={x} y={y - 46} width={44} height={46} fill="#5B5750" stroke="#000" strokeWidth={2} /><rect x={x + 18} y={y - 46} width={8} height={46} fill="#4A463F" /><rect x={x + 2} y={y - 46} width={40} height={3} fill="#77736B" opacity={0.6} /></g>)}
      <g transform={`translate(-400 -380) rotate(${16 * sag})`}><rect x={0} y={0} width={300} height={48} fill="#E9E5DA" stroke="#000" strokeWidth={2} /><Txt x={150} y={33} s={26} c="#555" ls={0.16}>COMING SOON</Txt></g>
      <circle cx={-400} cy={-380} r={4} fill="#888" />
      <Glow x={-250} y={-500} rx={60} ry={20} c="#F2F2F2" o={0.3} /><rect x={-256} y={-470} width={12} height={8} fill="#F2F2F2" />
      <rect x={-470} y={0} width={455} height={30} fill="#141416" />
      {/* right: launch night */}
      <rect x={14} y={-760} width={480} height={760} fill="#141416" />
      <rect x={50} y={-650} width={410} height={300} fill="#060606" stroke="#3A3A3A" strokeWidth={6} />
      <rect x={60} y={-640} width={390} height={280} fill="#11140A" />
      <g transform="translate(160 -500)"><path d="M-46 -56 L -16 -66 Q 0 -54 16 -66 L 46 -56 L 64 -10 L 44 -2 L 40 -30 L 40 60 L -40 60 L -40 -30 L -44 -2 L -64 -10 Z" fill="#E9E9E9" stroke="#000" strokeWidth={3} /><Txt x={0} y={18} s={14} c="#111">GOAT</Txt></g>
      <Txt x={340} y={-540} s={40} c="#F2F2F2" ls={0.12}>DROP 02</Txt>
      <Txt x={340} y={-500} s={18} c="#9A9A9A">LIVE NOW</Txt>
      {f > SOLD && <g transform={`translate(330 -440) rotate(-8) scale(${lerp(1.8, 1, kk(f, SOLD, SOLD + 6))})`} opacity={kk(f, SOLD, SOLD + 4)}><rect x={-110} y={-30} width={220} height={60} fill="none" stroke={LIME} strokeWidth={6} /><Txt x={0} y={14} s={38} c={LIME} glow>SOLD OUT</Txt></g>}
      <Glow x={255} y={-500} rx={240} ry={170} c={LIME} o={f > SOLD ? 0.12 : 0.05} />
      {FANS.map((o, i) => { const x = [70, 130, 360, 430][i]; const up = f > SOLD + 4 ? 1 : 0.3; const b = Math.sin(f * 0.5 + i * 2) * (f > SOLD ? 4 : 1);
        const j = standJ(x, {t: 180, h: 186, lu: 12, lf: 6, ru: -150 + 20 * (1 - up), rf: -170 + b * 2, lt: 7, ls: 2, rt: -7, rs: -2}); const h = widen(j, o, 0).rW;
        return <g key={i}><Npc j={j} o={o} side={0} /><rect x={h[0] - 7} y={h[1] - 26} width={14} height={22} rx={3} fill="#9DB7E8" stroke="#000" strokeWidth={1.5} /></g>; })}
      <rect x={14} y={0} width={480} height={30} fill="#141416" />
    </g>
  );
};

export const S09: Story = {
  id: 'talks_vs_ships',
  cap: ['TALKING ABOUT IT PAYS £0.', 'SHIPPING IT PAYS.'],
  L: {
    label: 'TALKS ABOUT IT', to: -250,
    o: {top: 'puffer', topC: '#E2E2E2', inner: '#1E1E1E', trimC: '#CFCFCF', bottom: 'joggers', botC: '#4A4A4A', shoeC: '#F4F4F4', hat: 'beanie', hatC: '#2A2A2A'},
    pose: keyed([[0, ST], [14, WIDE], [42, COCKY], [70, SHRUG], [98, WIDE], [126, {...COCKY, ru: -100, rf: -150}], [150, SHRUG]]),
    items: [
      {at: 16, kind: 'bubble', text: 'STARTING A BRAND', a: 'Hd', off: [0, -32], until: 42},
      {at: 44, kind: 'bubble', text: 'NEW YEAR, NEW ME', a: 'Hd', off: [0, -32], until: 70},
      {at: 72, kind: 'bubble', text: 'DROPPING SOON', a: 'Hd', off: [0, -32], until: 98},
      {at: 100, kind: 'bubble', text: 'WATCH THIS SPACE', a: 'Hd', off: [0, -32], until: 126},
      {at: 128, kind: 'bubble', text: 'BIG THINGS COMING', a: 'Hd', off: [0, -32], until: 164},
    ],
    after: (c) => { const k = kk(c.f, c.arrive + 2, c.arrive + 16); return {j: k <= 0 ? standJ(c.to) : mixJ(standJ(c.to), seatJ(c.to, -66, 1, {t: 170, h: 150, lu: 24, lf: 150, ru: 16, rf: 140}), k), side: 1, face: 1}; },
  },
  R: {
    label: 'SHIPS IT', to: 245,
    o: {top: 'tee', topC: '#D2D2D2', bottom: 'jeans', botC: '#3E4652', shoeC: '#EEE', hat: 'cap', hatC: '#161616'},
    pose: keyed([[0, POCKETS], [24, HOLD], [70, PHONE], [110, HOLD], [140, POCKETS]]),
    items: ([
      {at: 30, kind: 'note', text: 'ORDER +£35', v: 35, a: 'Hd', off: [-58, -40]},
      {at: 62, kind: 'note', text: 'ORDER +£60', v: 60, a: 'Hd', off: [60, -66]},
      {at: 94, kind: 'card', text: '+£900', sub: 'RESTOCK SOLD', v: 900, a: 'Hd', off: [-56, -96]},
      {at: 126, kind: 'card', text: '+£2,400', sub: 'DROP 01', v: 2400, a: 'Hd', off: [58, -124]},
    ] as Item[]).map((it) => ({...it, good: true, until: 166})),
    value: (f, base) => base + (f > SOLD + 2 ? 6800 * kk(f, SOLD + 2, SOLD + 40) : 0),
    after: (c) => ({...front(_mp(POCKETS, CROSSED, kk(c.f, c.arrive + 6, c.arrive + 20)), c.to), face: 1}),
  },
  Back,
  sfx: [[SOLD, 'stamp'], [SOLD + 6, 'cheer'], [SAG, 'sag']],
};
