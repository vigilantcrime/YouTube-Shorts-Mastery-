/* 1 · SPENDS IT / BUILDS IT — shopping bags vs. owning the shop */
import React from 'react';
import {kk, lerp} from '../../reel/rig2';
import {mixPose as _mp} from '../../reel/rig2';
import {ARMS_LOW, EnvProps, POCKETS, PHONE, ST, Story, WAVE, keyed} from '../Engine';
import {Bricks, CROSSED, Glow, LIME, Npc, SLUMP, Street, Txt, WARM, front, npcWalk} from '../Kit';
import {Outfit} from '../Person';
import {RED} from '../Items';

const CUST: Outfit[] = [
  {top: 'coat', topC: '#BDBDBD', inner: '#222', bottom: 'trousers', botC: '#2E2E2E', shoeC: '#1C1C1C', hair: 'long', hairC: '#3A3A3A'},
  {top: 'tee', topC: '#E8E8E8', bottom: 'jeans', botC: '#6E7884', shoeC: '#F0F0F0', hat: 'beanie', hatC: '#3B3B3B'},
];
const Back: React.FC<EnvProps> = ({f}) => {
  const c1 = npcWalk(245, 640, 300, 10, 44), c2 = npcWalk(245, 640, 346, 10, 44);
  const bag = (j: ReturnType<typeof c1.j>) => <g transform={`translate(${j.rW[0]} ${j.rW[1]})`}><rect x={-13} y={6} width={26} height={30} fill="#1A1A1A" stroke={LIME} strokeWidth={2.2} /><path d="M-7 6 Q 0 -4 7 6" fill="none" stroke={LIME} strokeWidth={2} /></g>;
  return (
    <g>
      {/* left: a cramped rented flat */}
      <rect x={-470} y={-570} width={452} height={570} fill="#18181A" />
      <Bricks x={-470} y={-570} w={452} h={570} o={0.35} />
      <rect x={-476} y={-586} width={464} height={16} fill="#0F0F10" />
      {[-430, -250].map((x) => <g key={x}><rect x={x} y={-510} width={110} height={130} fill="#101217" stroke="#2A2A2A" strokeWidth={5} /><line x1={x + 55} y1={-510} x2={x + 55} y2={-380} stroke="#2A2A2A" strokeWidth={4} /></g>)}
      <rect x={-440} y={-290} width={140} height={160} fill="#1B1E24" stroke="#2A2A2A" strokeWidth={5} />
      {[[-430, -134, 34], [-394, -134, 30], [-362, -134, 36], [-414, -170, 28], [-380, -174, 32]].map(([x, y, w], i) => <g key={i} opacity={0.6}><rect x={x} y={y - 38} width={w} height={38} fill="#C9C6BE" stroke="#000" strokeWidth={2} /><rect x={x + 3} y={y - 14} width={w - 6} height={8} fill={RED} /></g>)}
      <rect x={-278} y={-306} width={106} height={306} fill="#0B0B0B" stroke="#2A2A2A" strokeWidth={5} />
      <circle cx={-225} cy={-326} r={6} fill="#8C7B58" /><Glow x={-225} y={-300} rx={60} ry={40} c="#8C7B58" o={0.28} />
      <Txt x={-100} y={-316} s={15} c="#666">FLAT 2B</Txt>
      <Street x0={-490} x1={-16} />
      {/* right: his shop */}
      <rect x={16} y={-690} width={470} height={690} fill="#26262A" />
      <rect x={36} y={-650} width={430} height={86} fill="#0E0E0F" stroke="#3A3A3A" strokeWidth={4} />
      <Txt x={251} y={-590} s={44} c={LIME} ls={0.18} glow>GOAT CO.</Txt>
      {[36, 304].map((x) => <g key={x}><rect x={x} y={-520} width={162} height={420} fill={WARM} opacity={0.93} />
        {[-430, -330, -230].map((y) => <rect key={y} x={x + 12} y={y} width={138} height={7} fill="#B79E6E" />)}
        {[0, 1, 2, 3].map((k) => <rect key={k} x={x + 18 + k * 33} y={-462} width={22} height={30} fill={k % 2 ? '#2A2A2A' : '#F4F4F4'} stroke="#000" strokeWidth={2} />)}
        {[0, 1, 2, 3].map((k) => <rect key={k} x={x + 16 + k * 33} y={-362} width={26} height={30} fill={k % 2 ? LIME : '#E9E9E9'} stroke="#000" strokeWidth={2} />)}</g>)}
      <rect x={198} y={-520} width={106} height={520} fill="#FFF4D6" stroke="#3A3A3A" strokeWidth={5} />
      <Txt x={251} y={-478} s={14} c="#3A3A3A">OPEN</Txt>
      <Glow x={251} y={22} rx={260} ry={44} o={0.38} />
      <Street x0={16} x1={490} />
      {/* customers walk out with his bags, behind him */}
      {f > 300 && f < c1.end + 4 && <g><Npc j={c1.j(f)} o={CUST[0]} face={1} />{bag(c1.j(f))}</g>}
      {f > 346 && f < c2.end + 4 && <g><Npc j={c2.j(f)} o={CUST[1]} face={1} />{bag(c2.j(f))}</g>}
    </g>
  );
};

export const S01: Story = {
  id: 'spends_vs_builds',
  cap: ["SHOPPING BAGS ARE SOMEONE'S PROFIT.", 'BE THE SHOP.'],
  L: {
    label: 'SPENDS IT', to: -225,
    o: {top: 'bomber', topC: '#EFEFEF', trimC: '#2B2B2B', bottom: 'ripped', botC: '#8F9AA6', shoeC: '#F4F4F4', shades: true, hair: 'short', hairC: '#1F1F1F'},
    pose: keyed([[0, ST], [16, ARMS_LOW], [64, {...ARMS_LOW, h: 190, t: 183}], [104, {...ARMS_LOW, lu: 30, ru: -30, h: 176}], [140, {...ARMS_LOW, h: 188}]]),
    items: [
      {at: 16, kind: 'bag', text: '£180', v: 180, a: 'lW', off: [2, 0]},
      {at: 34, kind: 'bag', text: '£420', v: 420, a: 'rW', off: [-2, 0]},
      {at: 52, kind: 'bag', text: '£95', v: 95, a: 'lE', off: [6, 2], rot: -6},
      {at: 70, kind: 'bag', text: '£1,250', v: 1250, a: 'rE', off: [-8, 2], rot: 6},
      {at: 88, kind: 'tag', text: '£310', v: 310, a: 'Hd', off: [16, -4], rot: 18},
      {at: 106, kind: 'bag', text: '£640', v: 640, a: 'lW', off: [16, 8], rot: -8},
      {at: 124, kind: 'tag', text: '£260', v: 260, a: 'rF', off: [-6, -8], rot: -24},
    ],
    after: (c) => ({...front(_mp(ARMS_LOW, {...SLUMP, lu: 20, ru: -20, lf: 10, rf: -10}, kk(c.f, c.arrive + 10, c.arrive + 30)), c.to), face: 1}),
  },
  R: {
    label: 'BUILDS IT', to: 360,
    o: {top: 'hoodie', topC: '#8C8C8C', bottom: 'trousers', botC: '#3F3F3F', shoeC: '#2A2A2A', hair: 'short', hairC: '#1F1F1F'},
    pose: keyed([[0, WAVE], [26, POCKETS], [70, PHONE], [108, POCKETS]]),
    items: [
      {at: 46, kind: 'tag', text: '£10 DOMAIN', v: 10, a: 'chest', off: [12, -6], rot: 12, good: true},
      {at: 98, kind: 'bag', text: '£400', sub: 'LAPTOP', v: 400, a: 'rW', off: [-2, 0], good: true},
    ],
    after: (c) => ({...front(_mp(POCKETS, CROSSED, kk(c.f, c.arrive + 6, c.arrive + 20)), c.to), face: 1}),
  },
  Back,
  sfx: [[300, 'door'], [346, 'door'], [310, 'till'], [356, 'till']],
};
