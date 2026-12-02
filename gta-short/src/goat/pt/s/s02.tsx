/* 2 · LEASED / OWNED — a car on finance vs. a van that starts a business */
import React from 'react';
import {kk, lerp, mixPose} from '../../reel/rig2';
import {EnvProps, Item, HOLD, POCKETS, ST, Story, keyed} from '../Engine';
import {CROSSED, Glow, HANDS_HEAD, LIME, Npc, Street, Txt, WARM, front, npcWalk} from '../Kit';
import {RED} from '../Items';

const TOW0 = 286, HOOK = 318, LIFT = 334, AWAY = 350;
const Car: React.FC<{x: number; tilt: number}> = ({x, tilt}) => (
  <g transform={`translate(${x} 0) rotate(${tilt} 130 -10)`}>
    <path d="M-130 -18 Q -128 -44 -96 -50 L -50 -54 Q -16 -92 34 -92 Q 76 -92 104 -58 L 126 -52 Q 138 -46 136 -20 L 136 -14 L -130 -14 Z" fill="#E9E9E9" stroke="#0B0B0B" strokeWidth={3} strokeLinejoin="round" />
    <path d="M-36 -56 Q -8 -84 30 -84 Q 62 -84 84 -58 Z" fill="#20242B" stroke="#0B0B0B" strokeWidth={2} />
    <line x1={24} y1={-84} x2={22} y2={-56} stroke="#0B0B0B" strokeWidth={2.4} />
    <rect x={-128} y={-40} width={10} height={8} rx={2} fill={RED} style={{filter: `drop-shadow(0 0 6px ${RED})`}} />
    <rect x={122} y={-44} width={12} height={7} rx={2} fill="#FFF6D8" />
    {[-82, 86].map((cx) => <g key={cx}><circle cx={cx} cy={-12} r={22} fill="#111" stroke="#0B0B0B" strokeWidth={2} /><circle cx={cx} cy={-12} r={13} fill="#9A9A9A" /><circle cx={cx} cy={-12} r={4} fill="#333" /></g>)}
  </g>
);
const Truck: React.FC<{x: number}> = ({x}) => (
  <g transform={`translate(${x} 0)`}>
    <rect x={-150} y={-120} width={92} height={92} rx={8} fill="#3B3B3B" stroke="#0B0B0B" strokeWidth={3} />
    <rect x={-138} y={-110} width={44} height={36} rx={3} fill="#1A1E24" />
    <rect x={-60} y={-46} width={200} height={20} fill="#2C2C2C" stroke="#0B0B0B" strokeWidth={3} />
    <path d="M110 -46 L 150 -96 L 162 -92 L 128 -46 Z" fill="#555" stroke="#0B0B0B" strokeWidth={2} />
    <rect x={-150} y={-132} width={36} height={10} rx={3} fill="#FFB020" style={{filter: 'drop-shadow(0 0 10px #FFB020)'}} opacity={0.6 + 0.4 * Math.sin(x * 0.2)} />
    {[-112, 30, 104].map((cx) => <g key={cx}><circle cx={cx} cy={-14} r={20} fill="#111" stroke="#0B0B0B" strokeWidth={2} /><circle cx={cx} cy={-14} r={9} fill="#666" /></g>)}
  </g>
);
const Van: React.FC<{x: number; s?: number; lights?: number}> = ({x, s = 1, lights = 0}) => (
  <g transform={`translate(${x} 0) scale(${s})`}>
    <path d="M-110 -20 L -110 -150 Q -110 -160 -100 -160 L 60 -160 Q 76 -160 86 -140 L 112 -90 L 116 -20 Z" fill="#EFEFEF" stroke="#0B0B0B" strokeWidth={3} strokeLinejoin="round" />
    <path d="M66 -150 L 102 -94 L 66 -94 Z" fill="#1E232A" />
    <rect x={-110} y={-82} width={226} height={14} fill={LIME} />
    <text x={-26} y={-108} fontFamily="PTMono" fontSize={30} letterSpacing={3} fill="#111" textAnchor="middle">GOAT</text>
    <rect x={106} y={-60} width={10} height={10} rx={2} fill="#FFF6D8" opacity={0.6 + 0.4 * lights} style={{filter: lights ? 'drop-shadow(0 0 10px #FFF6D8)' : undefined}} />
    {[-64, 70].map((cx) => <g key={cx}><circle cx={cx} cy={-18} r={21} fill="#111" stroke="#0B0B0B" strokeWidth={2} /><circle cx={cx} cy={-18} r={9} fill="#888" /></g>)}
  </g>
);
const Back: React.FC<EnvProps> = ({f}) => {
  const tx = f < TOW0 ? -760 : f < HOOK ? lerp(-760, -330, kk(f, TOW0, HOOK - 4)) : f < AWAY ? -330 : lerp(-330, -1100, kk(f, AWAY, AWAY + 60, (x) => Math.min(1, Math.max(0, x)) ** 2));
  const carX = f < AWAY ? -250 : -250 + (tx + 330);
  const tilt = f < LIFT ? 0 : -9 * kk(f, LIFT, LIFT + 12);
  const w = npcWalk(250, 170, 300, 12, 36);
  const box = f > 300 && f < w.end;
  return (
    <g>
      {/* left: a car park at night, one lamp */}
      <rect x={-470} y={-760} width={455} height={760} fill="#0C0C0E" />
      <rect x={-440} y={-330} width={160} height={70} fill="#1A1A1D" stroke="#2A2A2A" strokeWidth={3} /><Txt x={-360} y={-302} s={16} c="#777">PAY &amp; DISPLAY</Txt><Txt x={-360} y={-278} s={13} c="#555">£4.20 / HR</Txt>
      <rect x={-366} y={-260} width={10} height={260} fill="#2A2A2A" />
      <rect x={-44} y={-620} width={10} height={620} fill="#2E2E2E" /><path d="M-40 -620 L -150 -620 L -150 -606" fill="none" stroke="#2E2E2E" strokeWidth={9} />
      <ellipse cx={-150} cy={-598} rx={20} ry={8} fill="#FFF3D0" style={{filter: 'drop-shadow(0 0 12px #FFF3D0)'}} />
      <polygon points="-170,-598 -130,-598 -40,0 -300,0" fill="#FFF3D0" opacity={0.07} />
      <Glow x={-170} y={10} rx={170} ry={26} c="#FFF3D0" o={0.25} />
      {[-440, -300, -160].map((x) => <rect key={x} x={x} y={20} width={90} height={4} fill="#3A3A3A" />)}
      <Car x={carX} tilt={tilt} />
      {f > HOOK - 4 && f < AWAY + 70 && <line x1={tx + 150} y1={-94} x2={carX + 128} y2={-30} stroke="#888" strokeWidth={3} strokeDasharray="5 3" />}
      <Truck x={tx} />
      {f > LIFT && f < AWAY + 40 && <g opacity={1 - kk(f, AWAY + 20, AWAY + 40)}><rect x={-440} y={-470} width={190} height={46} fill="#1A0507" stroke={RED} strokeWidth={3} /><Txt x={-345} y={-438} s={22} c={RED} glow>REPOSSESSED</Txt></g>}
      <Street x0={-490} x1={-14} c="#121212" />
      {/* right: his depot */}
      <rect x={14} y={-560} width={480} height={560} fill="#232326" />
      <rect x={260} y={-470} width={200} height={300} fill={WARM} opacity={0.9} />
      {Array.from({length: 13}).map((_, i) => <line key={i} x1={260} y1={-470 + i * 10} x2={460} y2={-470 + i * 10} stroke="#B89E70" strokeWidth={2} />)}
      <rect x={250} y={-480} width={220} height={12} fill="#3A3A3A" />
      <Txt x={150} y={-500} s={30} c={LIME} ls={0.2} glow>GOAT LOGISTICS</Txt>
      {[[290, 0.92, 0], [360, 0.92, 0]].map(([x], i) => <g key={i}><rect x={300 + i * 60} y={-160} width={44} height={40} fill="#CFCAC0" stroke="#000" strokeWidth={2} /></g>)}
      <Glow x={340} y={10} rx={220} ry={30} o={0.32} />
      <Van x={170} s={0.92} lights={f > 340 ? Math.max(0, Math.sin((f - 340) * 0.5)) : 0} />
      <Street x0={14} x1={494} />
      {f > 300 && f < w.end + 2 && <Npc j={w.j(f)} o={{top: 'tee', topC: '#D9D9D9', bottom: 'joggers', botC: '#4A4A4A', shoeC: '#EEE', hat: 'cap', hatC: '#222'}} face={-1} s={0.92} at={[0, 0]} />}
      {box && <rect x={w.j(f).rW[0] * 0.92 - 18} y={w.j(f).rW[1] * 0.92 - 30} width={36} height={30} fill="#CFCAC0" stroke="#000" strokeWidth={2} />}
    </g>
  );
};

export const S02: Story = {
  id: 'leased_vs_owned',
  cap: ['ONE BOUGHT A CAR.', 'ONE BOUGHT A BUSINESS.'],
  L: {
    label: 'LEASED', to: -150,
    o: {top: 'track', topC: '#EDEDED', trimC: '#2B2B2B', bottom: 'joggers', botC: '#D2D2D2', shoeC: '#F4F4F4', hat: 'cap', hatC: '#161616'},
    pose: keyed([[0, ST], [14, HOLD], [80, {...HOLD, h: 168}], [130, {...HOLD, h: 160, t: 177}]]),
    items: ([
      {at: 16, kind: 'bill', text: '£499/MO', sub: 'LEASE', v: 499, a: 'lW', off: [-4, -4], rot: -4},
      {at: 34, kind: 'bill', text: '£240/MO', sub: 'INSURANCE', v: 240, a: 'lW', off: [-2, -16], rot: 5},
      {at: 52, kind: 'bill', text: '£180/MO', sub: 'FUEL', v: 180, a: 'lW', off: [-6, -28], rot: -7},
      {at: 70, kind: 'bill', text: '£1,800', sub: 'WRAP', v: 1800, a: 'lW', off: [-1, -40], rot: 3},
      {at: 88, kind: 'bill', text: '£650', sub: 'ALLOYS', v: 650, a: 'lW', off: [-5, -52], rot: -5},
      {at: 106, kind: 'bill', text: '£320', sub: 'TINTS', v: 320, a: 'lW', off: [-2, -64], rot: 6},
      {at: 124, kind: 'bill', text: '£95/MO', sub: 'PARKING', v: 95, a: 'lW', off: [-6, -76], rot: -3},
    ] as Item[]).map((it) => ({...it, kind: 'bill' as const, until: 168})),
    after: (c) => {
      const k = kk(c.f, 330, 344);
      return {...front(mixPose({...POCKETS, h: 168}, HANDS_HEAD, k), c.to), face: -1};
    },
  },
  R: {
    label: 'OWNED', to: 372,
    o: {top: 'bomber', topC: '#6A6A6A', trimC: '#2A2A2A', bottom: 'jeans', botC: '#3E4652', shoeC: '#E9E9E9', hair: 'short', hairC: '#1A1A1A'},
    items: [
      {at: 40, kind: 'card', text: '£3,000', sub: 'USED VAN', v: 3000, a: 'chest', off: [0, 6], rot: -4, good: true},
      {at: 100, kind: 'tag', text: '£90 LOGO', v: 90, a: 'lW', off: [4, 4], rot: 14, good: true},
    ],
    after: (c) => ({...front(mixPose(POCKETS, CROSSED, kk(c.f, c.arrive + 6, c.arrive + 20)), c.to), face: 1}),
  },
  Back,
  sfx: [[TOW0, 'truck'], [HOOK, 'chain'], [LIFT, 'lift'], [AWAY, 'truckoff'], [300, 'steps'], [340, 'vanbeep']],
};
