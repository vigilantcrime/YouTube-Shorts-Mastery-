/* 10 · BUYS COURSES / GETS CLIENTS — paying to hear about it vs. getting paid to do it */
import React from 'react';
import {armTo, kk, lerp, mixJ, moveJ} from '../../reel/rig2';
import {EnvProps, Item, POCKETS, ST, Story, keyed, COCKY, WIDE, PHONE, HOLD} from '../Engine';
import {Glow, LIME, Npc, Txt, WARM, seatJ, standJ} from '../Kit';
import {Outfit} from '../Person';
import {RED} from '../Items';

const VIP = 296, HANDUP = 326, PINS = [300, 342], PSLOT = [8, 7];
const AUD: Outfit[] = [
  {top: 'shirt', topC: '#9A9A9A', bottom: 'trousers', botC: '#333', shoeC: '#111', hair: 'short', hairC: '#222'},
  {top: 'hoodie', topC: '#6E6E6E', bottom: 'joggers', botC: '#333', shoeC: '#EEE', hair: 'bun', hairC: '#2A2A2A'},
  {top: 'suit', topC: '#7A7A7A', inner: '#DDD', bottom: 'trousers', botC: '#555', shoeC: '#111', hair: 'short', hairC: '#1A1A1A'},
];
const SLOTS: [number, number][] = [[70, -440], [140, -440], [210, -440], [70, -350], [140, -350], [210, -350], [70, -270], [140, -270], [210, -270]];
const Card: React.FC<{x: number; y: number; i: number; o?: number; s?: number}> = ({x, y, i, o = 1, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={o}>
    <rect x={-28} y={-30} width={56} height={60} fill="#EDEDED" stroke="#000" strokeWidth={2} />
    {i % 3 === 0 ? <circle cx={0} cy={-6} r={13} fill="#222" /> : i % 3 === 1 ? <rect x={-14} y={-20} width={28} height={28} fill="#222" transform="rotate(45 0 -6)" /> : <path d="M-14 6 L 0 -20 L 14 6 Z" fill="#222" />}
    <rect x={-18} y={14} width={36} height={6} fill={LIME} /><circle cx={0} cy={-27} r={3.5} fill={RED} />
  </g>
);
const Back: React.FC<EnvProps> = ({f}) => (
  <g>
    {/* left: the seminar hall */}
    <rect x={-470} y={-760} width={455} height={760} fill="#0F0F12" />
    <rect x={-450} y={-700} width={415} height={230} fill="#0A0A0A" stroke="#333" strokeWidth={5} />
    <rect x={-440} y={-690} width={395} height={210} fill={f > VIP ? '#1A0507' : '#16161A'} />
    {f <= VIP ? <><Txt x={-242} y={-610} s={30} c="#F2F2F2" ls={0.12}>UNLOCK YOUR</Txt><Txt x={-242} y={-560} s={40} c="#F2F2F2" ls={0.12}>7 FIGURES</Txt></>
      : <><Txt x={-242} y={-620} s={24} c="#BBB" ls={0.12}>TODAY ONLY</Txt><Txt x={-242} y={-560} s={44} c={RED} ls={0.12} glow>VIP £4,997</Txt></>}
    <polygon points="-300,-760 -180,-760 -60,-470 -420,-470" fill="#F2F2F2" opacity={0.03} />
    {AUD.concat(AUD).map((o, i) => { const x = [-430, -370, -190, -130, -70, -310][i]; if (Math.abs(x + 250) < 40) return null; const raise = f > HANDUP + 6 && i % 2 === 0 ? 1 : 0;
      return <g key={i}><Npc j={moveJ(standJ(x, {t: 180, h: 180, lu: 10, lf: 4, ru: raise ? -168 : -10, rf: raise ? -176 : -4, lt: 6, ls: 2, rt: -6, rs: -2}), 0, 78)} o={o} side={0} /></g>; })}
    {/* right: his agency */}
    <rect x={14} y={-760} width={480} height={760} fill="#28241F" />
    <rect x={14} y={-760} width={480} height={760} fill={WARM} opacity={0.07} />
    <rect x={30} y={-520} width={250} height={300} fill="#1B1814" stroke="#4A4036" strokeWidth={5} />
    <Txt x={155} y={-540} s={26} c={LIME} ls={0.22} glow>CLIENTS</Txt>
    {SLOTS.slice(0, 7).map(([x, y], i) => <Card key={i} x={x} y={y} i={i} />)}
    {PINS.map((t, k) => f > t && <Card key={k} x={SLOTS[PSLOT[k]][0]} y={SLOTS[PSLOT[k]][1]} i={PSLOT[k]} s={lerp(1.25, 1, kk(f, t, t + 6))} />)}
    {PINS.map((t, k) => f > t && f < t + 50 && <g key={k} opacity={kk(f, t, t + 6) * (1 - kk(f, t + 40, t + 50))} transform={`translate(${SLOTS[PSLOT[k]][0] + 20} ${SLOTS[PSLOT[k]][1] - 70 - 20 * kk(f, t, t + 40)})`}><rect x={-60} y={-16} width={120} height={32} rx={16} fill="#111" stroke={LIME} strokeWidth={2.5} /><Txt x={0} y={7} s={16} c={LIME}>+£2,500</Txt></g>)}
    <Glow x={250} y={-300} rx={240} ry={220} o={0.14} />
    {/* two of his team at their desks */}
    {[[380, -1], [470, -1]].slice(0, 1).map(([x, fc], i) => <g key={i}><rect x={x + 26} y={-232} width={12} height={124} fill="#1F1F1F" /><Npc j={seatJ(x + 20, -112, fc as number)} o={AUD[i + 1]} side={1} face={fc as number} /></g>)}
    <rect x={14} y={0} width={480} height={30} fill="#1F1B17" />
  </g>
);
const Front: React.FC<EnvProps> = ({f}) => (
  <g>
    {/* rows of seat backs hide the audience's legs */}
    {[-430, -370, -310, -250, -190, -130, -70].map((x) => <g key={x}><rect x={x - 26} y={-96} width={52} height={96} rx={6} fill="#26262B" stroke="#000" strokeWidth={2.5} /></g>)}
    <rect x={-470} y={-6} width={455} height={130} fill="#000" /><rect x={-470} y={-6} width={455} height={36} fill="#0C0C0E" />
    {/* his team's desk */}
    <rect x={300} y={-128} width={80} height={12} fill="#4A3E33" stroke="#000" strokeWidth={2} /><rect x={306} y={-116} width={8} height={116} fill="#3A3029" /><rect x={366} y={-116} width={8} height={116} fill="#3A3029" />
    <path d="M330 -128 L 322 -160 L 356 -160 L 352 -128 Z" fill="#222" stroke="#000" strokeWidth={1.5} /><rect x={324} y={-158} width={30} height={26} fill={LIME} opacity={0.85} transform="skewX(-6)" />
  </g>
);

export const S10: Story = {
  id: 'courses_vs_clients',
  cap: ['THEY SELL YOU THE DREAM.', 'CLIENTS PAY FOR THE WORK.'],
  L: {
    label: 'BUYS COURSES', to: -250,
    o: {top: 'suit', topC: '#C4C4C4', inner: '#F0F0F0', trimC: '#222', bottom: 'trousers', botC: '#A6A6A6', shoeC: '#111', hair: 'short', hairC: '#151515'},
    pose: keyed([[0, ST], [14, HOLD], [60, {...HOLD, h: 172}], [110, HOLD]]),
    items: ([
      {at: 16, kind: 'cert', text: 'MINDSET £997', v: 997, a: 'lW', off: [-30, -6], rot: -4},
      {at: 40, kind: 'cert', text: 'CRYPTO £497', v: 497, a: 'lW', off: [-30, -30], rot: 5},
      {at: 64, kind: 'cert', text: 'DROPSHIP £1,997', v: 1997, a: 'lW', off: [-30, -54], rot: -6},
      {at: 88, kind: 'cert', text: 'AI SECRETS £297', v: 297, a: 'lW', off: [-30, -78], rot: 4},
      {at: 112, kind: 'cert', text: 'COACHING £3,000', v: 3000, a: 'lW', off: [-30, -102], rot: -3},
    ] as Item[]).map((it) => ({...it, until: 166})),
    value: (f, base) => base + (f > HANDUP + 8 ? 4997 * kk(f, HANDUP + 8, HANDUP + 20) : 0),
    after: (c) => {
      const up = kk(c.f, HANDUP, HANDUP + 8);
      const j = moveJ(standJ(c.to, {t: 180, h: 186, lu: 10, lf: 4, ru: lerp(-10, -168, up), rf: lerp(-4, -176, up), lt: 6, ls: 2, rt: -6, rs: -2}), 0, 78 * kk(c.f, c.arrive, c.arrive + 10));
      return {j, side: 0, face: 1};
    },
  },
  R: {
    label: 'GETS CLIENTS', to: 222,
    o: {top: 'hoodie', topC: '#7A7A7A', bottom: 'jeans', botC: '#3E4652', shoeC: '#E9E9E9', hair: 'short', hairC: '#1A1A1A'},
    pose: keyed([[0, POCKETS], [16, PHONE], [70, HOLD], [120, POCKETS]]),
    items: ([
      {at: 18, kind: 'envelope', text: '50 COLD EMAILS', a: 'Hd', off: [-56, -40]},
      {at: 54, kind: 'note', text: 'REPLY: YES', a: 'Hd', off: [60, -64], good: true},
      {at: 92, kind: 'card', text: '+£800', sub: 'CLIENT 1', v: 800, a: 'Hd', off: [-56, -96], good: true},
      {at: 126, kind: 'card', text: '+£1,500', sub: 'CLIENT 2', v: 1500, a: 'Hd', off: [58, -122], good: true},
    ] as Item[]).map((it) => ({...it, until: 166})),
    value: (f, base) => base + PINS.reduce((a, t) => a + (f > t + 2 ? 2500 * kk(f, t + 2, t + 14) : 0), 0),
    after: (c) => {
      const b = standJ(c.to, {t: 180, h: 186, lu: 10, lf: 4, ru: -10, rf: -4, lt: 6, ls: 2, rt: -6, rs: -2});
      const pin = PINS.reduce((a, t) => Math.max(a, kk(c.f, t - 12, t) * (1 - kk(c.f, t + 6, t + 18))), 0);
      const k = PINS.findIndex((t) => c.f < t + 18); const target = SLOTS[PSLOT[Math.max(0, k === -1 ? 1 : k)]];
      return {j: pin > 0 ? armTo(b, 'l', [lerp(b.lW[0], target[0] + 18, pin), lerp(b.lW[1], target[1] + 10, pin)], 1) : b, side: 1, face: -1};
    },
  },
  Back, Front,
  sfx: [[VIP, 'stinger'], [HANDUP + 8, 'till_bad'], [PINS[0], 'pin'], [PINS[1], 'pin']],
};
