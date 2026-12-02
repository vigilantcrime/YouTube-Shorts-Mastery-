/* 3 · WEARS IT / USES IT — jewellery vs. camera gear */
import React from 'react';
import {armTo} from '../../reel/rig2';
import {kk, lerp} from '../../reel/rig2';
import {EnvProps, Item, POCKETS, ST, Story, keyed, COCKY, CAP, FLEX, WRIST, WIDE, HOLD} from '../Engine';
import {Bricks, Glow, LIME, Npc, Street, Txt, WARM, front, standJ} from '../Kit';
import {RED} from '../Items';

const HAND = 318, SOLD = 334;
const Back: React.FC<EnvProps> = ({f}) => {
  const clap = f > 300 && f < 312 ? 1 : 0;
  return (
    <g>
      {/* left: pawn shop */}
      <rect x={-470} y={-600} width={455} height={600} fill="#1B1A19" />
      <Bricks x={-470} y={-600} w={455} h={600} o={0.4} />
      <rect x={-440} y={-560} width={395} height={70} fill="#0E0E0E" stroke="#333" strokeWidth={3} />
      <Txt x={-242} y={-514} s={34} c={RED} ls={0.16} glow>WE BUY GOLD</Txt>
      <rect x={-430} y={-430} width={190} height={200} fill="#3A3424" opacity={0.85} />
      {Array.from({length: 8}).map((_, i) => <rect key={i} x={-426 + i * 24} y={-430} width={5} height={200} fill="#111" />)}
      <rect x={-430} y={-430} width={190} height={200} fill="none" stroke="#333" strokeWidth={5} />
      {[[-400, -300], [-350, -320], [-300, -296]].map(([x, y], i) => <g key={i} opacity={0.75}><path d={`M${x - 12} ${y} Q ${x} ${y + 18} ${x + 12} ${y}`} fill="none" stroke="#D9C27A" strokeWidth={3} strokeDasharray="2 1.5" /></g>)}
      <rect x={-210} y={-300} width={130} height={100} fill="#2E2A20" stroke="#333" strokeWidth={5} />
      <rect x={-206} y={-252} width={122} height={8} fill="#555" />
      <Txt x={-145} y={-312} s={14} c="#777">CASH NOW</Txt>
      <Glow x={-145} y={-240} rx={90} ry={50} c="#C9B27A" o={0.18} />
      {f > HAND - 10 && f < SOLD + 30 && <g transform={`translate(${lerp(-150, -170, kk(f, HAND - 10, HAND))} -232)`}><circle r={10} fill="#EFEFEF" stroke="#000" strokeWidth={2} /></g>}
      {f > SOLD && <g opacity={kk(f, SOLD, SOLD + 6)}><rect x={-205} y={-276} width={112} height={26} rx={4} fill="#141414" stroke={RED} strokeWidth={2} /><Txt x={-149} y={-257} s={15} c={RED}>PAID £1,900</Txt></g>}
      <Street x0={-490} x1={-14} />
      {/* right: his film set */}
      <rect x={14} y={-700} width={480} height={700} fill="#1E1E20" />
      <rect x={40} y={-640} width={420} height={500} fill="#2A2A2D" />
      <rect x={40} y={-170} width={420} height={170} fill="#323236" />
      <Glow x={140} y={-360} rx={150} ry={210} o={0.28} />
      <rect x={90} y={-330} width={110} height={70} fill="#EDEDED" stroke="#000" strokeWidth={2} />
      <Txt x={145} y={-290} s={16} c="#111">GOAT</Txt>
      {[[60, -540], [300, -560]].map(([x, y], i) => <g key={i}><rect x={x + 26} y={y + 60} width={6} height={-y - 60} fill="#444" /><path d={`M${x} ${y} L ${x + 60} ${y} L ${x + 50} ${y + 60} L ${x + 10} ${y + 60} Z`} fill="#F7F3E2" stroke="#000" strokeWidth={2} style={{filter: 'drop-shadow(0 0 16px #FFF3C4)'}} /></g>)}
      <rect x={340} y={-380} width={120} height={80} fill="#111" stroke="#555" strokeWidth={4} />
      <rect x={348} y={-372} width={104} height={64} fill="#1C2410" />
      <circle cx={362} cy={-360} r={5} fill={RED} opacity={Math.sin(f * 0.3) > 0 ? 1 : 0.2} /><Txt x={404} y={-354} s={13} c={LIME}>REC</Txt>
      <Txt x={400} y={-322} s={12} c={LIME}>00:{String(Math.floor(f / 30) % 60).padStart(2, '0')}:{String(f % 30).padStart(2, '0')}</Txt>
      <rect x={396} y={-300} width={8} height={300} fill="#444" />
      <Npc j={standJ(150, {t: 180, h: 182, lu: 30, lf: -60, ru: -30, rf: 60, lt: 6, ls: 2, rt: -6, rs: -2})} o={{top: 'coat', topC: '#D7D7D7', inner: '#222', bottom: 'trousers', botC: '#2B2B2B', shoeC: '#111', hair: 'long', hairC: '#3A3A3A'}} side={0} />
      <g transform="translate(108 -218)"><rect x={-24} y={-18} width={48} height={36} rx={3} fill="#E6E6E6" stroke="#000" strokeWidth={2} /><rect x={-16} y={-8} width={32} height={10} fill={LIME} /></g>
      <g transform={`translate(240 -160)`}><path d={`M-40 0 L 0 0 L 0 -26 L -40 -26 Z`} fill="#111" stroke="#666" strokeWidth={2} /><path d={`M-40 -26 L 0 -26 L ${clap ? -4 : 0} ${clap ? -30 : -46} L -40 -40 Z`} fill="#111" stroke="#EEE" strokeWidth={2} /></g>
      <Glow x={260} y={10} rx={240} ry={30} o={0.3} />
      {f > 300 && <g opacity={kk(f, 300, 308)} transform={`translate(400 ${-430 - 10 * kk(f, 300, 320)})`}><rect x={-62} y={-16} width={124} height={32} rx={16} fill="#111" stroke={LIME} strokeWidth={2.5} /><Txt x={0} y={7} s={17} c={LIME}>+£4,000 SHOOT</Txt></g>}
      <Street x0={14} x1={494} c="#191919" />
    </g>
  );
};
const Front: React.FC<EnvProps> = ({f}) => (
  <g>
    {/* the camera on its tripod, in front of him */}
    <g transform="translate(318 0)">
      <path d="M0 -150 L -34 0 M0 -150 L 34 0 M0 -150 L 0 0" stroke="#3A3A3A" strokeWidth={5} />
      <rect x={-40} y={-196} width={80} height={46} rx={5} fill="#1E1E1E" stroke="#000" strokeWidth={2} />
      <rect x={-74} y={-186} width={36} height={26} rx={4} fill="#2B2B2B" stroke="#000" strokeWidth={2} />
      <circle cx={-80} cy={-173} r={11} fill="#333" stroke="#888" strokeWidth={2} />
      <circle cx={30} cy={-186} r={4} fill={RED} opacity={Math.sin(f * 0.3) > 0 ? 1 : 0.3} />
    </g>
  </g>
);

export const S03: Story = {
  id: 'wears_vs_uses',
  cap: ['HE WORE HIS MONEY.', 'HE PUT HIS TO WORK.'],
  L: {
    label: 'WEARS IT', to: -180,
    o: {top: 'shirt', topC: '#F1F1F1', bottom: 'trousers', botC: '#2C2C2C', shoeC: '#F4F4F4', shades: true, hair: 'short', hairC: '#151515'},
    pose: keyed([[0, ST], [14, COCKY], [40, CAP], [62, FLEX], [86, WRIST], [112, WIDE], [138, COCKY]]),
    items: [
      {at: 16, kind: 'chain', text: '', a: 'N', off: [0, 8]},
      {at: 18, kind: 'tag', text: '£2,400', v: 2400, a: 'chest', off: [16, -2], rot: 20},
      {at: 44, kind: 'chain', text: '', a: 'N', off: [0, 16]},
      {at: 46, kind: 'tag', text: '£3,100', v: 3100, a: 'chest', off: [-30, 10], rot: -18},
      {at: 72, kind: 'watch', text: '', a: 'lW', off: [0, -9]},
      {at: 74, kind: 'tag', text: '£6,500', v: 6500, a: 'lW', off: [6, -2], rot: 30},
      {at: 98, kind: 'tag', text: '£900 RINGS', v: 900, a: 'rW', off: [-6, 4], rot: -22},
      {at: 120, kind: 'tag', text: '£1,200 GRILLZ', v: 1200, a: 'Hd', off: [14, 4], rot: 10},
    ],
    value: (f, base) => (f < SOLD ? base : lerp(base, 1900, kk(f, SOLD, SOLD + 16))),
    after: (c, j) => {
      const reach = kk(c.f, HAND - 14, HAND) * (1 - kk(c.f, SOLD + 4, SOLD + 16));
      const b = front({...POCKETS, h: 176}, c.to).j;
      return {j: reach > 0 ? armTo(b, 'l', [lerp(b.lW[0], -170, reach), lerp(b.lW[1], -232, reach)], 1) : b, side: 0, face: 1};
    },
  },
  R: {
    label: 'USES IT', to: 360,
    o: {top: 'bomber', topC: '#5C5C5C', trimC: '#2A2A2A', bottom: 'jeans', botC: '#3E4652', shoeC: '#1E1E1E', hat: 'beanie', hatC: '#2A2A2A'},
    pose: keyed([[0, POCKETS], [36, HOLD], [90, {...HOLD, h: 170}], [130, HOLD]]),
    items: ([
      {at: 40, kind: 'camera', text: '', a: 'lW', off: [-2, -6]},
      {at: 42, kind: 'tag', text: '£450 CAMERA', v: 450, a: 'lW', off: [14, 6], rot: 16, good: true},
      {at: 82, kind: 'mic', text: '', a: 'rE', off: [-10, 10], rot: -8},
      {at: 84, kind: 'tag', text: '£120', v: 120, a: 'rE', off: [-22, 0], rot: -20, good: true},
      {at: 118, kind: 'lamp', text: '', a: 'rF', off: [-34, -30]},
      {at: 120, kind: 'tag', text: '£60', v: 60, a: 'rF', off: [-50, -40], rot: -12, good: true},
    ] as Item[]).map((it) => ({...it, until: 166})),
    value: (f, base) => base + (f < 300 ? 0 : 4000 * kk(f, 300, 330)),
    after: (c) => ({...front({...POCKETS, lu: 30, lf: -40, h: 186}, c.to), face: -1}),
  },
  Back, Front,
  sfx: [[300, 'clap'], [HAND, 'hand'], [SOLD, 'till'], [304, 'shutter']],
};
