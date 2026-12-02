/* 6 · SCROLLED / SKILLED — the same 2,190 hours; one joins the queue, one is behind the desk */
import React from 'react';
import {kk, lerp, mixJ} from '../../reel/rig2';
import {EnvProps, Item, PHONE, ST, Story, keyed, num, POCKETS} from '../Engine';
import {Glow, LIME, Npc, Street, Txt, WARM, front, npcWalk, seatJ, standJ} from '../Kit';
import {Outfit} from '../Person';

const IN = 292, SHUF = 300;
const APP: Outfit = {top: 'suit', topC: '#4E4E52', trimC: '#1E1E1E', inner: '#DADADA', bottom: 'trousers', botC: '#3A3A3E', shoeC: '#111', hair: 'short', hairC: '#1C1C1C'};
const QX = [-96, -156, -216, -276, -336];
const hrs = (v: number) => `${num(v)} H`;
const walkIn = npcWalk(QX[0], 136, IN, 10, 40);
const queueJ = (i: number, f: number) => {
  if (i === 0) {
    if (f < IN) return {j: standJ(QX[0], {t: 180, h: 178, lu: 20, lf: -70, ru: -10, rf: -4, lt: 5, ls: 2, rt: -5, rs: -2}), side: 1};
    const k = kk(f, walkIn.end - 2, walkIn.end + 10);
    return {j: k <= 0 ? walkIn.j(f) : mixJ(walkIn.j(f), seatJ(140, -112, 1), k), side: 1};
  }
  const w = npcWalk(QX[i], QX[i] + 60, SHUF + i * 4, 10, 30);
  return {j: f < SHUF + i * 4 ? standJ(QX[i], {t: 180, h: 178, lu: 20, lf: -70, ru: -10, rf: -4, lt: 5, ls: 2, rt: -5, rs: -2}) : w.j(f), side: 1};
};
const Back: React.FC<EnvProps> = ({f}) => (
  <g>
    {/* left: the corridor queue */}
    <rect x={-470} y={-620} width={452} height={620} fill="#1A1B1E" />
    <rect x={-470} y={-110} width={452} height={8} fill="#26272B" />
    {[-400, -220].map((x) => <g key={x}><rect x={x} y={-600} width={120} height={20} fill="#D9E2EC" opacity={0.5} style={{filter: 'drop-shadow(0 0 12px #D9E2EC)'}} /><polygon points={`${x},-580 ${x + 120},-580 ${x + 180},0 ${x - 60},0`} fill="#D9E2EC" opacity={0.035} /></g>)}
    <rect x={-72} y={-330} width={66} height={330} fill="#0E0E10" stroke="#3A3A3A" strokeWidth={5} />
    <rect x={-150} y={-392} width={136} height={34} fill="#0E0E10" stroke="#444" strokeWidth={2} /><Txt x={-82} y={-369} s={16} c="#CCCCCC">INTERVIEWS</Txt>
    <Txt x={-300} y={-420} s={15} c="#555">1 POSITION · 214 APPLICANTS</Txt>
    {QX.map((_, i) => { const q = queueJ(i, f); return i === 0 && f > walkIn.end + 10 ? null : <Npc key={i} j={q.j} o={APP} side={q.side} face={1} />; })}
    {QX.map((x, i) => <rect key={i} x={queueJ(i, f).j.lW[0] - 8} y={queueJ(i, f).j.lW[1] - 22} width={16} height={22} fill="#EEE" stroke="#000" strokeWidth={1.2} opacity={i === 0 && f > walkIn.end ? 0 : 1} />)}
    <Street x0={-490} x1={-10} c="#141416" />
    {/* right: his office */}
    <rect x={-6} y={-640} width={500} height={640} fill="#2B2722" />
    <rect x={-6} y={-640} width={500} height={640} fill={WARM} opacity={0.08} />
    <rect x={40} y={-560} width={180} height={210} fill="#0F131A" stroke="#3B342B" strokeWidth={6} />
    {Array.from({length: 14}).map((_, i) => <rect key={i} x={52 + (i * 37) % 150} y={-540 + ((i * 53) % 170)} width={6} height={6} fill="#FFE3A6" opacity={0.7} />)}
    <rect x={270} y={-560} width={170} height={70} fill="#151515" stroke="#3B342B" strokeWidth={3} /><Txt x={355} y={-528} s={22} c={LIME} glow>GOAT CO.</Txt><Txt x={355} y={-504} s={13} c="#BBB">WE'RE HIRING</Txt>
    <Glow x={330} y={-300} rx={200} ry={200} o={0.16} />
    {/* visitor chair + his chair */}
    <g><rect x={112} y={-118} width={58} height={10} fill="#3A3330" stroke="#000" strokeWidth={2} /><rect x={112} y={-210} width={10} height={100} fill="#3A3330" stroke="#000" strokeWidth={2} /><rect x={116} y={-108} width={6} height={108} fill="#2A2522" /><rect x={160} y={-108} width={6} height={108} fill="#2A2522" /></g>
    <g><rect x={316} y={-118} width={58} height={10} fill="#1F1F1F" stroke="#000" strokeWidth={2} /><rect x={364} y={-230} width={12} height={122} fill="#1F1F1F" stroke="#000" strokeWidth={2} /><rect x={341} y={-108} width={6} height={108} fill="#1A1A1A" /></g>
    {f > walkIn.end + 6 && <Npc j={seatJ(140, -112, 1)} o={APP} side={1} face={1} />}
    <rect x={-6} y={0} width={500} height={30} fill="#1F1B17" />
  </g>
);
const Front: React.FC<EnvProps> = ({f}) => (
  <g>
    <rect x={206} y={-128} width={190} height={14} fill="#4A3E33" stroke="#000" strokeWidth={2.5} />
    <rect x={214} y={-114} width={174} height={114} fill="#3A3029" stroke="#000" strokeWidth={2.5} />
    <path d="M300 -128 L 290 -168 L 340 -168 L 330 -128 Z" fill="#222" stroke="#000" strokeWidth={2} />
    <rect x={292} y={-166} width={46} height={34} fill={LIME} opacity={0.85} transform="skewX(-8)" />
    <rect x={226} y={-146} width={40} height={18} fill="#EEE" stroke="#000" strokeWidth={1.5} />
    {f > walkIn.end + 20 && <g opacity={kk(f, walkIn.end + 20, walkIn.end + 28)}><rect x={188} y={-230} width={70} height={28} rx={14} fill="#111" stroke={LIME} strokeWidth={2} /><Txt x={223} y={-210} s={14} c={LIME}>HIRED</Txt></g>}
  </g>
);

export const S06: Story = {
  id: 'scrolled_vs_skilled',
  cap: ['SAME HOURS.', 'DIFFERENT SIDE OF THE DESK.'],
  L: {
    label: 'SCROLLED', to: -396, fmt: hrs,
    o: {top: 'hoodie', topC: '#D6D6D6', bottom: 'joggers', botC: '#8A8A8A', shoeC: '#EFEFEF', hat: 'beanie', hatC: '#3A3A3A'},
    pose: keyed([[0, ST], [10, PHONE], [60, {...PHONE, h: 150, t: 174}], [120, {...PHONE, h: 140, t: 170}]]),
    items: ([
      {at: 10, kind: 'phone', text: '', a: 'lW', off: [-2, -10]},
      {at: 22, kind: 'card', text: '3H / DAY', sub: 'REELS', v: 1095, a: 'Hd', off: [-62, -40], rot: -6},
      {at: 62, kind: 'card', text: '2H / DAY', sub: 'GAMES', v: 730, a: 'Hd', off: [64, -70], rot: 6},
      {at: 102, kind: 'card', text: '1H / DAY', sub: 'GOSSIP', v: 365, a: 'Hd', off: [-60, -100], rot: -4},
    ] as Item[]).map((it, i) => ({...it, until: i ? 166 : 400})),
    after: (c) => {
      const w = npcWalk(c.to, c.to + 60, SHUF + 22, 10, 30);
      return {j: c.f < SHUF + 22 ? mixJ(standJ(c.to, {...PHONE, h: 150}), standJ(c.to, {...PHONE, h: 150}), 1) : w.j(c.f), side: 1, face: 1};
    },
  },
  R: {
    label: 'SKILLED', to: 336, fmt: hrs,
    o: {top: 'shirt', topC: '#F0F0F0', bottom: 'trousers', botC: '#2A2A2A', shoeC: '#151515', hair: 'short', hairC: '#1A1A1A'},
    pose: keyed([[0, POCKETS], [40, ST], [80, POCKETS]]),
    items: ([
      {at: 24, kind: 'badge', text: 'EDITING', v: 730, a: 'chest', off: [0, -6]},
      {at: 58, kind: 'badge', text: 'SALES', v: 730, a: 'chest', off: [0, 14]},
      {at: 92, kind: 'badge', text: 'AI TOOLS', v: 365, a: 'chest', off: [0, 34]},
      {at: 126, kind: 'badge', text: 'COPY', v: 365, a: 'chest', off: [0, 54]},
    ] as Item[]).map((it) => ({...it, good: true, until: 166})),
    after: (c) => {
      const k = kk(c.f, c.arrive + 4, c.arrive + 18);
      return {j: k <= 0 ? standJ(c.to) : mixJ(standJ(c.to), seatJ(c.to + 8, -112, -1), k), side: 1, face: -1};
    },
  },
  Back, Front,
  sfx: [[IN, 'door'], [SHUF, 'shuffle'], [walkIn.end + 6, 'chair'], [walkIn.end + 20, 'ding']],
};
