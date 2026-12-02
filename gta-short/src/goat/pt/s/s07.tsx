/* 7 · EATS OUT / MEAL PREPS — takeaways on the sofa vs. breaking the finish tape */
import React from 'react';
import {kk, lerp, mixJ} from '../../reel/rig2';
import {ARMS_LOW, EnvProps, Item, HOLD, POCKETS, ST, Story, keyed} from '../Engine';
import {ARMS_UP, Glow, LIME, Street, Txt, front, runJ, seatJ, standJ} from '../Kit';
import {RED} from '../Items';
import {fkFeet} from '../../reel/rig2';

const RUN0 = 292, RUN1 = 322, TAPE = 260, POP = 300;
const mo = (v: number) => '£' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '/MO';
const runX = (f: number) => lerp(40, 344, kk(f, RUN0, RUN1, (x) => Math.min(1, Math.max(0, x))));
const Back: React.FC<EnvProps> = ({f, jr}) => {
  const broke = jr.H[0] > TAPE;
  return (
    <g>
      {/* left: sofa, TV, takeaways */}
      <rect x={-470} y={-560} width={455} height={560} fill="#1A1A1D" />
      <rect x={-430} y={-470} width={150} height={150} fill="#0D1118" stroke="#2C2C2C" strokeWidth={6} /><line x1={-355} y1={-470} x2={-355} y2={-320} stroke="#2C2C2C" strokeWidth={4} />
      <path d="M-350 -96 L -350 -190 Q -350 -204 -336 -204 L -164 -204 Q -150 -204 -150 -190 L -150 -96 Z" fill="#45454B" stroke="#000" strokeWidth={3} />
      <rect x={-372} y={-110} width={244} height={56} rx={10} fill="#3A3A40" stroke="#000" strokeWidth={3} />
      <rect x={-372} y={-150} width={34} height={96} rx={10} fill="#3A3A40" stroke="#000" strokeWidth={3} /><rect x={-162} y={-150} width={34} height={96} rx={10} fill="#3A3A40" stroke="#000" strokeWidth={3} />
      <rect x={-360} y={-54} width={10} height={54} fill="#222" /><rect x={-150} y={-54} width={10} height={54} fill="#222" />
      <rect x={-96} y={-90} width={74} height={90} fill="#2A2A2E" stroke="#000" strokeWidth={2} />
      <rect x={-92} y={-210} width={66} height={118} fill="#0A0A0A" stroke="#333" strokeWidth={4} />
      <rect x={-88} y={-206} width={58} height={110} fill="#BFD4FF" opacity={0.35 + 0.25 * Math.abs(Math.sin(f * 0.37) * Math.cos(f * 0.11))} />
      <polygon points="-92,-206 -92,-96 -330,-40 -330,-260" fill="#BFD4FF" opacity={0.05 + 0.04 * Math.abs(Math.sin(f * 0.37))} />
      {[[-420, 0, 'BURGER'], [-130, 0, 'PIZZA'], [-112, -92, 'WINGS']].map(([x, y, t], i) => <g key={i} transform={`translate(${x} ${y})`}><path d="M-16 -36 L 16 -36 L 18 0 L -18 0 Z" fill="#B9AE9C" stroke="#000" strokeWidth={1.6} /><rect x={-14} y={-20} width={28} height={9} fill={RED} /><Txt x={0} y={-13} s={6} c="#fff">{t}</Txt></g>)}
      {f > POP && <g opacity={kk(f, POP, POP + 6)} transform={`translate(-250 ${-370 - 8 * kk(f, POP, POP + 20)})`}><rect x={-150} y={-22} width={300} height={44} rx={22} fill="#F4F4F4" stroke="#000" strokeWidth={2} /><circle cx={-126} cy={0} r={11} fill={RED} /><Txt x={10} y={6} s={15} c="#111">ORDER ON ITS WAY · £18</Txt></g>}
      <rect x={-470} y={0} width={455} height={30} fill="#141416" />
      {/* right: the finish line */}
      <rect x={14} y={-760} width={480} height={760} fill="#121418" />
      {[[100, 0.6], [250, 0.5], [400, 0.55]].map(([x, o], i) => <g key={i}><rect x={x - 4} y={-760} width={8} height={300} fill="#333" /><Glow x={x} y={-460} rx={40} ry={20} c="#F4F4F4" o={o as number} /><polygon points={`${x - 20},-460 ${x + 20},-460 ${x + 120},0 ${x - 120},0`} fill="#F4F4F4" opacity={0.03} /></g>)}
      {Array.from({length: 13}).map((_, i) => { const x = 22 + i * 37; const b = Math.sin(f * 0.4 + i * 1.7) * (f > RUN0 ? 5 : 1.5); return <g key={i} transform={`translate(${x} ${-70 + b})`} opacity={0.55}><circle cx={0} cy={-34} r={13} fill="#555" /><path d="M-20 0 Q -20 -22 0 -22 Q 20 -22 20 0 Z" fill="#4A4A4A" />{f > RUN0 + 20 && i % 3 === 0 && <path d={`M${-8} -40 l -10 -24`} stroke="#555" strokeWidth={7} strokeLinecap="round" />}</g>; })}
      <rect x={14} y={-56} width={480} height={10} fill="#3A3A3A" /><rect x={14} y={-46} width={480} height={4} fill="#222" />
      <rect x={250} y={-430} width={12} height={430} fill="#2A2A2A" /><rect x={428} y={-430} width={12} height={430} fill="#2A2A2A" />
      <rect x={238} y={-470} width={214} height={56} fill="#0D0D0D" stroke={LIME} strokeWidth={3} /><Txt x={345} y={-432} s={32} c={LIME} ls={0.22} glow>FINISH</Txt>
      <rect x={270} y={-540} width={150} height={44} fill="#0D0D0D" stroke="#444" strokeWidth={2} /><Txt x={345} y={-510} s={20} c="#E8E8E8">2:58:{String(Math.min(59, 41 + Math.floor(Math.max(0, f - RUN0) / 30))).padStart(2, '0')}</Txt>
      {!broke ? <line x1={256} y1={-150} x2={434} y2={-150} stroke="#F4F4F4" strokeWidth={4} /> : <g><path d={`M256 -150 Q 270 ${-110 + Math.sin(f * 0.3) * 6} 276 -70`} fill="none" stroke="#F4F4F4" strokeWidth={4} /><path d={`M434 -150 Q 420 ${-110 + Math.cos(f * 0.3) * 6} 414 -70`} fill="none" stroke="#F4F4F4" strokeWidth={4} /></g>}
      {f > RUN1 - 4 && Array.from({length: 40}).map((_, i) => { const t = f - RUN1 + 4; const x = 250 + ((i * 53) % 190) + Math.sin(t * 0.1 + i) * 12; const y = -700 + ((t * (3 + (i % 4)) + i * 41) % 700); return <rect key={i} x={x} y={y} width={7} height={4} fill={i % 3 ? LIME : '#F4F4F4'} transform={`rotate(${t * 9 + i * 30} ${x} ${y})`} />; })}
      <rect x={14} y={0} width={480} height={30} fill="#141416" />
    </g>
  );
};

export const S07: Story = {
  id: 'eats_out_vs_preps',
  cap: ['YOUR BODY IS YOUR FIRST ASSET.', 'INVEST IN IT.'],
  L: {
    label: 'EATS OUT', to: -250, fmt: mo,
    o: {top: 'tee', topC: '#BDBDBD', bottom: 'joggers', botC: '#8A8A8A', shoeC: '#F2F2F2', hair: 'short', hairC: '#1C1C1C'},
    pose: keyed([[0, ST], [14, ARMS_LOW], [80, {...ARMS_LOW, h: 168, t: 178}]]),
    items: ([
      {at: 16, kind: 'food', text: 'BURGERS £140', v: 140, a: 'lW', off: [2, 2]},
      {at: 36, kind: 'food', text: 'PIZZA £96', v: 96, a: 'rW', off: [-2, 2]},
      {at: 56, kind: 'cup', text: '£56', v: 56, a: 'lE', off: [12, 8], rot: 6},
      {at: 76, kind: 'food', text: 'WINGS £88', v: 88, a: 'rE', off: [-12, 4], rot: -6},
      {at: 96, kind: 'cup', text: '£45', v: 45, a: 'rW', off: [-22, 30], rot: -10},
      {at: 118, kind: 'tag', text: '£60 DELIVERY FEES', v: 60, a: 'chest', off: [-30, 6], rot: -10},
    ] as Item[]).map((it) => ({...it, until: 166})),
    value: (f, base) => base + (f > POP + 4 ? 18 : 0),
    after: (c) => { const k = kk(c.f, c.arrive + 2, c.arrive + 16); return {j: k <= 0 ? standJ(c.to) : mixJ(standJ(c.to), seatJ(c.to, -112, 1, {t: 168, h: 172, lu: 30, lf: 60}), k), side: 1, face: 1}; },
  },
  R: {
    label: 'MEAL PREPS', to: 40, fmt: mo,
    o: {top: 'track', topC: '#4A4A4A', trimC: '#D4FF1E', bottom: 'joggers', botC: '#2E2E2E', shoeC: '#F2F2F2', hair: 'short', hairC: '#1A1A1A'},
    pose: keyed([[0, POCKETS], [30, ST], [60, HOLD], [120, POCKETS]]),
    items: [
      {at: 30, kind: 'bag', text: '£180', sub: 'GROCERIES', v: 180, a: 'rW', off: [-2, 0], good: true, until: 166},
      {at: 92, kind: 'card', text: '£25', sub: 'GYM', v: 25, a: 'chest', off: [0, 10], rot: -5, good: true, until: 166},
    ],
    after: (c) => {
      if (c.f < RUN0) return {j: standJ(c.to, {t: 172, h: 176, lu: 30, lf: 60, ru: -20, rf: 40, lt: 14, ls: 4, rt: -16, rs: -8}), side: 1, face: 1};
      if (c.f < RUN1 + 4) return {j: runJ(runX(c.f), (runX(c.f) - 40) / 26, 1), side: 1, face: 1};
      return {j: mixJ(runJ(runX(RUN1 + 4), (runX(RUN1 + 4) - 40) / 26, 1), fkFeet(ARMS_UP(c.f), 344, 0), kk(c.f, RUN1 + 4, RUN1 + 14)), side: 1 - kk(c.f, RUN1 + 4, RUN1 + 14), face: 1};
    },
  },
  Back,
  sfx: [[RUN0, 'run'], [314, 'tape'], [RUN1, 'cheer'], [POP, 'notif']],
};
