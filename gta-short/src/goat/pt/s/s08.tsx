/* 8 · FLEXES IT / FUNDS IT — a week abroad on credit vs. a laptop that pays from anywhere */
import React from 'react';
import {kk, lerp, mixJ} from '../../reel/rig2';
import {EnvProps, Item, POCKETS, ST, Story, keyed, COCKY, WIDE, PHONE} from '../Engine';
import {Glow, LIME, Txt, front, seatJ, standJ} from '../Kit';
import {RED} from '../Items';

const OD = 296, OD2 = 330, PINGS = [292, 326, 360];
const PAY = [1400, 650, 2100];
const Back: React.FC<EnvProps> = ({f, jl, jr}) => (
  <g>
    {/* left: arrivals hall at night */}
    <rect x={-470} y={-660} width={455} height={660} fill="#17181B" />
    <rect x={-430} y={-620} width={220} height={54} fill="#E9EDF2" /><Txt x={-320} y={-583} s={28} c="#111" ls={0.16}>ARRIVALS</Txt>
    <rect x={-190} y={-620} width={160} height={150} fill="#0A0A0A" stroke="#333" strokeWidth={3} />
    {['DXB  LANDED', 'IBZ  LANDED', 'JMK  LANDED', 'LHR  23:58'].map((t, i) => <Txt key={i} x={-182} y={-590 + i * 32} s={15} c={i === 3 ? '#F4F4F4' : '#9A9A9A'} a="start">{t}</Txt>)}
    <rect x={-450} y={-150} width={260} height={36} rx={8} fill="#2B2C30" stroke="#000" strokeWidth={2} />
    {[-430, -380, -320, -262].map((x, i) => { const dx = ((f * 1.2 + i * 60) % 260); return <rect key={i} x={-450 + dx} y={-190} width={44} height={40} rx={5} fill={['#4A4A4A', '#6B6B6B', '#3A3A3A', '#8A8A8A'][i]} stroke="#000" strokeWidth={2} opacity={dx > 210 ? 0 : 1} />; })}
    <rect x={-450} y={-114} width={260} height={114} fill="#202125" />
    {/* his suitcase */}
    <g transform={`translate(${jl.rW[0] - 34} 0)`}><rect x={-26} y={-96} width={52} height={86} rx={6} fill="#D8D8D8" stroke="#000" strokeWidth={2.5} /><rect x={-10} y={-10} width={8} height={10} fill="#111" /><rect x={8} y={-10} width={8} height={10} fill="#111" /></g>
    <line x1={jl.rW[0]} y1={jl.rW[1]} x2={jl.rW[0] - 34} y2={-96} stroke="#555" strokeWidth={4} />
    {f > OD && <g opacity={kk(f, OD, OD + 6)} transform={`translate(-200 ${-430 - 8 * kk(f, OD, OD + 20)})`}><rect x={-170} y={-24} width={340} height={48} rx={24} fill="#1A0507" stroke={RED} strokeWidth={3} /><Txt x={0} y={7} s={18} c={RED} glow>OVERDRAFT  -£2,100</Txt></g>}
    {f > OD2 && <g opacity={kk(f, OD2, OD2 + 6)} transform={`translate(-200 ${-370 - 8 * kk(f, OD2, OD2 + 20)})`}><rect x={-140} y={-20} width={280} height={40} rx={20} fill="#F4F4F4" stroke="#000" strokeWidth={2} /><Txt x={0} y={6} s={15} c="#111">PAYDAY IN 26 DAYS</Txt></g>}
    <rect x={-470} y={0} width={455} height={30} fill="#111214" />
    {/* right: a beach at golden hour */}
    <defs><linearGradient id="sky8" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1B1A2A" /><stop offset="0.55" stopColor="#7A4E3C" /><stop offset="0.8" stopColor="#E09A55" /></linearGradient></defs>
    <rect x={14} y={-760} width={480} height={560} fill="url(#sky8)" />
    <circle cx={300} cy={-236} r={60} fill="#FFD58A" style={{filter: 'drop-shadow(0 0 40px #FFB862)'}} />
    <rect x={14} y={-220} width={480} height={110} fill="#2D3A4A" />
    {Array.from({length: 7}).map((_, i) => <rect key={i} x={240 + Math.sin(f * 0.05 + i) * 8} y={-212 + i * 14} width={120 - i * 12} height={3} fill="#FFD58A" opacity={0.5} />)}
    <rect x={14} y={-110} width={480} height={110} fill="#C7A77A" />
    <path d="M14 -110 Q 120 -100 250 -110 Q 380 -120 494 -108 L 494 -100 L 14 -100 Z" fill="#E8E2D6" opacity={0.5} />
    <g transform="translate(440 -110)"><path d="M0 0 Q -10 -180 6 -330" fill="none" stroke="#2B2015" strokeWidth={14} />{[-60, -20, 20, 60, 100].map((a, i) => <path key={i} d={`M6 -330 Q ${6 + Math.cos(a * 0.0175) * 70} ${-360 + Math.sin(a * 0.0175) * 20} ${6 + Math.cos(a * 0.0175) * 120} ${-300 + i * 8}`} fill="none" stroke="#1E1A10" strokeWidth={10} strokeLinecap="round" />)}</g>
    {/* deckchair */}
    <g><path d="M150 -110 L 250 -110 L 290 -200" fill="none" stroke="#3B2B1C" strokeWidth={6} /><path d="M150 -110 L 120 0 M250 -110 L 280 0" stroke="#3B2B1C" strokeWidth={6} /><path d="M160 -112 L 248 -112 L 286 -196" fill="none" stroke="#F4F4F4" strokeWidth={10} /></g>
    {PINGS.map((t, i) => f > t && f < t + 34 && <g key={i} opacity={kk(f, t, t + 5) * (1 - kk(f, t + 26, t + 32))} transform={`translate(${[180, 300, 230][i]} ${-330 - 24 * kk(f, t, t + 30)})`}><rect x={-78} y={-18} width={156} height={36} rx={18} fill="#111" stroke={LIME} strokeWidth={2.5} /><Txt x={0} y={7} s={17} c={LIME}>+£{PAY[i].toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}</Txt></g>)}
  </g>
);
const Front: React.FC<EnvProps> = ({f, jr}) => (
  <g opacity={kk(f, 214, 224)} transform={`translate(${jr.lW[0] * 0.5 + jr.rW[0] * 0.5} ${Math.min(jr.lW[1], jr.rW[1]) - 2})`}>
    <path d="M-30 0 L 24 0 L 30 -4 L -24 -4 Z" fill="#BDBDBD" stroke="#000" strokeWidth={1.6} />
    <path d="M-24 -4 L -36 -40 L 14 -40 L 24 -4 Z" fill="#1A1A1A" stroke="#000" strokeWidth={1.6} />
    <path d="M-20 -8 L -31 -36 L 11 -36 L 20 -8 Z" fill={LIME} opacity={0.85} />
  </g>
);

export const S08: Story = {
  id: 'flexes_vs_funds',
  cap: ['HE BOUGHT A WEEK OF FREEDOM.', 'HE BUILT A LIFE OF IT.'],
  L: {
    label: 'FLEXES IT', to: -150,
    o: {top: 'shirt', topC: '#F2F2F2', bottom: 'shorts', botC: '#BDBDBD', shoeC: '#F4F4F4', shades: true, hat: 'cap', hatC: '#EDEDED', trimC: '#111'},
    pose: keyed([[0, ST], [14, COCKY], [40, WIDE], [70, PHONE], [100, COCKY], [130, WIDE]]),
    items: [
      {at: 16, kind: 'pass', text: 'DUBAI £2,400', sub: 'BOARDING', v: 2400, a: 'chest', off: [0, -6], rot: -8},
      {at: 40, kind: 'pass', text: 'IBIZA £1,800', sub: 'BOARDING', v: 1800, a: 'belly', off: [6, 10], rot: 7},
      {at: 64, kind: 'pass', text: 'MYKONOS £1,600', sub: 'BOARDING', v: 1600, a: 'lK', off: [10, 0], rot: -6},
      {at: 88, kind: 'tag', text: '£900 VIP TABLE', v: 900, a: 'rW', off: [-4, 4], rot: -18},
      {at: 112, kind: 'tag', text: '£120 SUNBEDS', v: 120, a: 'Hd', off: [16, 2], rot: 14},
    ],
    after: (c, j) => ({j: standJ(c.to, {t: 176, h: 160, lu: 10, lf: 4, ru: -34, rf: -26, lt: 6, ls: 2, rt: -6, rs: -2}), side: 1, face: 1}),
  },
  R: {
    label: 'FUNDS IT', to: 196,
    o: {top: 'hoodie', topC: '#6B6B6B', bottom: 'shorts', botC: '#3A3A3A', shoeC: '#E9E9E9', hair: 'short', hairC: '#1A1A1A'},
    pose: keyed([[0, POCKETS], [40, ST], [100, POCKETS]]),
    items: ([
      {at: 30, kind: 'cert', text: 'COURSE £97', sub: 'SKILL', v: 97, a: 'chest', off: [0, 0], rot: -5},
      {at: 76, kind: 'tag', text: '£40 BOOKS', v: 40, a: 'lW', off: [4, 4], rot: 16, good: true},
      {at: 118, kind: 'tag', text: '£30 WIFI', v: 30, a: 'rW', off: [-4, 4], rot: -16, good: true},
    ] as Item[]).map((it) => ({...it, until: 166})),
    value: (f, base) => base + PINGS.reduce((a, t, i) => a + (f > t + 2 ? PAY[i] : 0), 0),
    after: (c) => { const k = kk(c.f, c.arrive + 2, c.arrive + 16); return {j: k <= 0 ? standJ(c.to) : mixJ(standJ(c.to), seatJ(c.to + 4, -118, 1, {t: 150, h: 160, lu: 20, lf: 80, ru: 10, rf: 76}), k), side: 1, face: 1}; },
  },
  Back, Front,
  sfx: [[OD, 'error'], [OD2, 'notif'], [PINGS[0], 'ping'], [PINGS[1], 'ping'], [PINGS[2], 'ping']],
};
