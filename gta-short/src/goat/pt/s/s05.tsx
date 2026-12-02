/* 5 · GAMBLES / INVESTS — betting slips vs. a jar that becomes a tree */
import React from 'react';
import {clamp01, kk, lerp, mixJ} from '../../reel/rig2';
import {mixPose as _mp} from '../../reel/rig2';
import {EnvProps, HOLD, Item, ST, Story, keyed, COCKY} from '../Engine';
import {Glow, HANDS_HEAD, LIME, POCKETS_OUT, Street, Txt, front, kneelJ} from '../Kit';
import {RED, PAPER} from '../Items';

const PLANT0 = 268, GROW0 = 290, GROW1 = 380;
const Tree: React.FC<{f: number}> = ({f}) => {
  const g = kk(f, GROW0, GROW1, (x) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 2.2); });
  if (f < PLANT0) return null;
  const h = 440 * g; const x = 272;
  const blobs: [number, number, number][] = [[0, -1, 120], [-90, -0.86, 86], [92, -0.88, 90], [-40, -1.12, 92], [50, -1.14, 86], [-140, -0.72, 60], [140, -0.74, 62]];
  return (
    <g>
      {f < GROW0 + 6 && <g opacity={1 - kk(f, GROW0, GROW0 + 6)}><ellipse cx={x} cy={-4} rx={18} ry={6} fill="#3A2E22" /><ellipse cx={x} cy={-8} rx={6} ry={3} fill={LIME} /></g>}
      <path d={`M${x - 10 - 14 * g} 0 Q ${x - 6} ${-h * 0.5} ${x - 4} ${-h} L ${x + 4} ${-h} Q ${x + 6} ${-h * 0.5} ${x + 10 + 14 * g} 0 Z`} fill="#3B3025" stroke="#000" strokeWidth={2} />
      {g > 0.25 && [[-1, 0.62], [1, 0.7], [-1, 0.82]].map(([d, t], i) => <path key={i} d={`M${x} ${-h * t} Q ${x + d * 40 * g} ${-h * t - 30 * g} ${x + d * 90 * g} ${-h * t - 50 * g}`} fill="none" stroke="#3B3025" strokeWidth={8 * g} strokeLinecap="round" />)}
      {blobs.map(([dx, dy, r], i) => { const k = kk(g, 0.25 + i * 0.07, 0.6 + i * 0.06, (q) => clamp01(q)); if (k <= 0) return null; return <circle key={i} cx={x + dx * g} cy={dy * h - 10} r={r * k * g} fill={i % 2 ? '#7E9E12' : '#A6CF16'} stroke="#000" strokeWidth={2} opacity={0.96} />; })}
      {g > 0.7 && Array.from({length: 12}).map((_, i) => { const a = i * 2.39; const rr = 40 + (i * 37) % 90; const tw = 0.5 + 0.5 * Math.sin(f * 0.25 + i); return <g key={i} transform={`translate(${x + Math.cos(a) * rr} ${-h * 0.98 + Math.sin(a) * rr * 0.55})`} opacity={kk(g, 0.7, 0.9) * (0.6 + 0.4 * tw)}><circle r={7} fill={LIME} stroke="#5E7300" strokeWidth={1.5} /><text y={3} textAnchor="middle" fontFamily="PTMono" fontSize={9} fill="#334">£</text></g>; })}
      {g > 0.4 && <Glow x={x} y={-h * 0.95} rx={180 * g} ry={120 * g} c={LIME} o={0.08} />}
    </g>
  );
};
const Back: React.FC<EnvProps> = ({f}) => (
  <g>
    {/* left: the bookies */}
    <rect x={-470} y={-560} width={455} height={560} fill="#151517" />
    <rect x={-440} y={-520} width={395} height={86} fill="#0D0D0E" stroke="#333" strokeWidth={3} />
    <Txt x={-242} y={-462} s={52} c={RED} ls={0.3} glow o={f % 37 < 3 ? 0.35 : 1}>BET</Txt>
    <rect x={-430} y={-390} width={160} height={250} fill="#251416" stroke="#333" strokeWidth={5} />
    {Array.from({length: 9}).map((_, i) => <rect key={i} x={-430} y={-390 + i * 14} width={160} height={7} fill="#3A3A3A" />)}
    <rect x={-250} y={-330} width={170} height={330} fill="#1D1012" stroke="#333" strokeWidth={5} />
    <Glow x={-165} y={-160} rx={80} ry={140} c={RED} o={0.12} />
    <Txt x={-165} y={-350} s={14} c="#777">ODDS ON NOW</Txt>
    {/* slips blowing down the street */}
    {Array.from({length: 7}).map((_, i) => { const t = ((f * 0.9 + i * 47) % 260) / 260; const x = lerp(-20, -520, t); const y = -20 - 60 * Math.abs(Math.sin(t * 9 + i)) - i * 6; return <g key={i} transform={`translate(${x} ${y}) rotate(${f * (4 + i) + i * 40})`}><rect x={-9} y={-12} width={18} height={24} fill={PAPER} stroke="#000" strokeWidth={1} opacity={0.85} />{i % 2 === 0 && <rect x={-7} y={-2} width={14} height={6} fill="none" stroke={RED} strokeWidth={1.2} />}</g>; })}
    <Street x0={-490} x1={-14} />
    {/* right: an open hill at dusk */}
    <rect x={14} y={-760} width={480} height={760} fill="url(#dusk)" />
    <defs><linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0E1016" /><stop offset="0.7" stopColor="#262A33" /><stop offset="1" stopColor="#3B3A36" /></linearGradient></defs>
    <circle cx={400} cy={-160} r={46} fill="#F3E3B8" opacity={0.85} style={{filter: 'drop-shadow(0 0 30px #F3E3B8)'}} />
    <path d="M14 -40 Q 160 -110 300 -70 Q 420 -40 494 -60 L 494 0 L 14 0 Z" fill="#1C2014" />
    <path d="M14 -10 Q 200 -40 494 -16 L 494 0 L 14 0 Z" fill="#232A16" />
    <Tree f={f} />
    {f > GROW0 + 30 && <g opacity={kk(f, GROW0 + 30, GROW0 + 40)}><Txt x={250} y={-700} s={18} c="#C8C8C8">£50 A MONTH · 20 YEARS</Txt></g>}
    <rect x={14} y={0} width={480} height={30} fill="#141611" />
  </g>
);

export const S05: Story = {
  id: 'gambles_vs_invests',
  cap: ['LUCK COSTS YOU EVERY WEEK.', 'TIME PAYS YOU EVERY YEAR.'],
  L: {
    label: 'GAMBLES', to: -200,
    o: {top: 'track', topC: '#C9C9C9', trimC: '#F2F2F2', bottom: 'joggers', botC: '#5A5A5A', shoeC: '#F4F4F4', hat: 'cap', hatC: '#151515'},
    pose: keyed([[0, ST], [14, {...COCKY, ru: -150, rf: -170}], [44, ST], [70, HANDS_HEAD], [100, {...ST, h: 160}], [124, {...COCKY, ru: -150, rf: -170}], [146, HANDS_HEAD]]),
    items: [
      {at: 16, kind: 'slip', text: 'ACCA £20', sub: 'LOST', v: 20, a: 'chest', off: [-14, 0], rot: -10},
      {at: 38, kind: 'slip', text: 'SPINS £50', sub: 'LOST', v: 50, a: 'belly', off: [16, 6], rot: 12},
      {at: 60, kind: 'slip', text: 'IN-PLAY £80', sub: 'LOST', v: 80, a: 'lK', off: [6, -4], rot: 8},
      {at: 82, kind: 'slip', text: 'CASINO £200', sub: 'LOST', v: 200, a: 'chest', off: [20, -28], rot: 18},
      {at: 104, kind: 'slip', text: 'CHASE £400', sub: 'LOST', v: 400, a: 'rK', off: [-6, 4], rot: -14},
      {at: 126, kind: 'slip', text: 'CHASE £720', sub: 'LOST', v: 720, a: 'chest', off: [-26, 30], rot: -20},
    ],
    after: (c) => ({...front(_mp(ST, POCKETS_OUT, kk(c.f, c.arrive + 8, c.arrive + 22)), c.to), face: 1}),
  },
  R: {
    label: 'INVESTS', to: 190,
    o: {top: 'shirt', topC: '#D2D2D2', bottom: 'trousers', botC: '#333', shoeC: '#1C1C1C', hair: 'short', hairC: '#1A1A1A'},
    pose: keyed([[0, ST], [14, HOLD]]),
    items: ([
      {at: 18, kind: 'jar', text: '', a: 'lW', off: [-28, 2]},
      {at: 30, kind: 'tag', text: '+£50', v: 50, a: 'lW', off: [-6, -48], rot: 8},
      {at: 66, kind: 'tag', text: '+£50', v: 50, a: 'lW', off: [-6, -48], rot: -6},
      {at: 102, kind: 'tag', text: '+£50', v: 50, a: 'lW', off: [-6, -48], rot: 10},
      {at: 138, kind: 'tag', text: '+£50', v: 50, a: 'lW', off: [-6, -48], rot: -8},
    ] as Item[]).map((it, i) => ({...it, good: true, until: i ? it.at + 20 : 166, n: i ? undefined : (f: number) => [30, 66, 102, 138].filter((t) => f > t + 6).length / 4 * 0.9})),
    value: (f, base) => (f < GROW0 ? base : lerp(base, 96400, kk(f, GROW0, GROW1 + 10, (x) => Math.pow(Math.min(1, Math.max(0, x)), 2.6)))),
    after: (c) => {
      const k = kk(c.f, GROW0 - 8, GROW0 + 10);
      const kn = kneelJ(c.to + 40, 1), up = front({t: 180, h: 192, lu: 12, lf: 6, ru: -12, rf: -6, lt: 7, ls: 2, rt: -7, rs: -2}, c.to + 8).j;
      return {j: k <= 0 ? kn : mixJ(kn, up, k), side: 1 - k, face: 1};
    },
  },
  Back,
  sfx: [[PLANT0, 'dig'], [GROW0, 'grow'], [GROW0 + 60, 'coins']],
};
