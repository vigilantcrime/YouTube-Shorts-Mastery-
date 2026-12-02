/* GOAT OF UGC — Reel 6 "The Battery" (energy drainers). One continuous shot, 26 s.
   He glows. Four people walk up and plug red cables into him; his light flows down the cables into them while his battery
   drops from 100% to 12% and he sinks to one knee. He reaches back and rips every cable out, one by one, then recharges
   alone until he flares brighter than at the start and lights the whole floor. They sit dim and grey. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, Figure, J, KNEEL, LIE, Look, P, PROUD_P, STAND, armTo, clamp01, ease, fkFeet, fkLow, flip, kk, lerp, lp, mixJ, mixPose, moveJ} from './rig2';
import {flatWalk, makeWalker} from './motion';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, mixC, shake} from './world';

export const R6_DUR = 780;
const HX = 540;
const PLUG = [100, 140, 180, 214], RIP = [402, 422, 442, 460];
const SPOT = [210, 330, 760, 880], SIDE = [-1, -1, 1, 1];
const battery = (f: number) => {
  if (f < 230) return 100 - 8 * kk(f, 100, 230, (x) => x);
  if (f < 390) return lerp(92, 12, kk(f, 230, 380, (x) => x));
  if (f < 500) return 12;
  return lerp(12, 100, kk(f, 500, 610));
};
const glowK = (f: number) => (f < 620 ? clamp01((battery(f) - 5) / 95) : 1 + kk(f, 610, 640) * 1.5);

/* ---------- hero ---------- */
const KNEEL_D = {...KNEEL, h: 128, t: 160, lu: 10, lf: 0, ru: 20, rf: 5};
const standJ = (f: number) => fkFeet({...STAND, lu: 22, ru: -22, lf: 14, rf: -14, h: 182 + Math.sin(f * 0.07) * 2}, HX, 0);
const plugPt = (j: J, k: number): P => { const a = [0.35, 0.65, 0.6, 0.3][k]; const p = lp(j.H, j.S, a); return [p[0] + SIDE[k] * 10, p[1]]; };
const heroBase = (f: number): J => {
  if (f < 300) return standJ(f);
  if (f < 380) return mixJ(standJ(300), fkFeet(KNEEL_D, HX + 10, 0), kk(f, 300, 380));
  if (f < 520) return fkFeet({...KNEEL_D, h: lerp(128, 150, kk(f, 392, 402))}, HX + 10, 0);
  if (f < 600) return mixJ(fkFeet(KNEEL_D, HX + 10, 0), fkFeet(STAND, HX, 0), kk(f, 540, 600));
  return fkFeet(mixPose(STAND, {...PROUD_P, lu: 70, ru: -70, lf: 90, rf: -90, h: 192}, kk(f, 600, 622)), HX, 0);
};
const hero = (f: number): J => {
  const j = heroBase(f);
  for (let k = 0; k < 4; k++) { // reach back and rip each cable
    const r = RIP[k]; if (f > r - 12 && f < r + 10) {
      const side = SIDE[k] < 0 ? 'l' : 'r'; const pp = plugPt(j, k);
      const tgt: P = f < r ? lp([j.S[0] + SIDE[k] * 30, j.S[1] + 60], pp, kk(f, r - 12, r)) : lp(pp, [pp[0] + SIDE[k] * 110, pp[1] - 70], kk(f, r, r + 6));
      return armTo(j, side, tgt, SIDE[k]);
    }
  }
  return j;
};

/* ---------- drainers ---------- */
const drainer = (k: number, f: number): {j: J; o: number} => {
  const p = PLUG[k], s = SIDE[k], start = s < 0 ? -220 : 1300, near = HX + s * 88;
  const W1 = makeWalker(flatWalk(start, near, 0, p - 62, 12, 80), [start - 10, 0], [start + 10, 0]);
  const W2 = makeWalker(flatWalk(near, SPOT[k], 0, p + 4, 13, 60), [near - 10, 0], [near + 10, 0], {face: () => -s});
  const plugAt = (ff: number) => plugPt(heroBase(ff), k);
  if (f < p - 6) return {j: W1(f), o: 1};
  if (f < p + 6) { const j = W1(f); return {j: armTo(j, s < 0 ? 'r' : 'l', plugAt(f), s), o: 1}; }
  const rip = RIP[k];
  if (f < rip) { const j = W2(f); const S = j.S; return {j: armTo(armTo(j, 'l', [S[0] - s * 30, S[1] + 34], -s), 'r', [S[0] - s * 28, S[1] + 30], -s), o: 1}; }
  // staggers back and drops to the floor, dim
  const st = fkFeet(s < 0 ? flip(STAND) : STAND, SPOT[k], 0);
  if (f < rip + 16) { const k2 = kk(f, rip, rip + 16); return {j: moveJ(mixJ(W2(rip), st, k2), s * 40 * k2, -Math.sin(k2 * Math.PI) * 30), o: 1}; }
  return {j: mixJ(moveJ(st, s * 40, 0), fkLow(s < 0 ? LIE : {...LIE, t: 92, h: 96, lu: 150, lf: 170, ru: -30, rf: -75, lt: -96, ls: -88, rt: -84, rs: -100}, SPOT[k] + s * 60, 0), kk(f, rip + 16, rip + 34)), o: 1};
};
const plugged = (k: number, f: number) => f >= PLUG[k] && f < RIP[k];

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 540, y: -250, z: 1.7, r: 0}], [70, {x: 540, y: -260, z: 1.45, r: 0}], [230, {x: 545, y: -250, z: 1.2, r: 0}], [380, {x: 545, y: -200, z: 1.32, r: 0}], [480, {x: 545, y: -210, z: 1.25, r: 0}], [600, {x: 540, y: -300, z: 1.05, r: 0}], [700, {x: 540, y: -360, z: 0.85, r: 0}], [780, {x: 540, y: -370, z: 0.84, r: 0}]]);
const camAt = (f: number): Cam => { let c = kf(f); RIP.forEach((r) => { c = shake(c, f, r, 8, 7); }); return shake(c, f, 620, 14, 12); };

/* ---------- pieces ---------- */
const Cable: React.FC<{k: number; f: number}> = ({k, f}) => {
  const p = PLUG[k]; if (f < p - 6) return null;
  const h = hero(f); const d = drainer(k, f).j; const hand = lp(d.lW, d.rW, 0.5);
  const s = SIDE[k]; const ripped = f >= RIP[k];
  const a: P = ripped ? lp(plugPt(h, k), [hand[0] + s * 40, hand[1] + 120], kk(f, RIP[k], RIP[k] + 10)) : plugPt(h, k);
  const b: P = f < p + 4 ? lp(hand, a, 0) : hand;
  const sag = 90 + 20 * Math.sin(f * 0.1 + k);
  const mid: P = [(a[0] + b[0]) / 2, Math.max(a[1], b[1]) + sag];
  const fade = ripped ? 1 - kk(f, RIP[k] + 20, RIP[k] + 50) : 1;
  const pulses = plugged(k, f) && f > p + 6 ? Array.from({length: 5}).map((_, i) => { const u = ((f - p) * 0.035 + i / 5) % 1; const q1 = lp(a, mid, u), q2 = lp(mid, b, u); return lp(q1, q2, u); }) : [];
  return (
    <g opacity={fade}>
      <path d={`M${a[0]} ${a[1]} Q ${mid[0]} ${mid[1]} ${b[0]} ${b[1]}`} fill="none" stroke="#3A0A0E" strokeWidth={10} strokeLinecap="round" />
      <path d={`M${a[0]} ${a[1]} Q ${mid[0]} ${mid[1]} ${b[0]} ${b[1]}`} fill="none" stroke={RED} strokeWidth={4} strokeLinecap="round" style={{filter: `drop-shadow(0 0 6px ${RED})`}} />
      <rect x={a[0] - 7} y={a[1] - 7} width={14} height={14} rx={3} fill={RED} />
      {pulses.map((q, i) => <circle key={i} cx={q[0]} cy={q[1]} r={6} fill={LIME} style={{filter: `drop-shadow(0 0 8px ${LIME})`}} />)}
    </g>
  );
};
const Battery: React.FC<{f: number}> = ({f}) => {
  const lv = battery(f); const h = hero(f); const x = h.Hd[0] + 70, y = h.Hd[1] - 110; const low = lv < 30;
  const col = low ? RED : LIME; const o = kk(f, 20, 40) * (1 - kk(f, 640, 660)); const blink = low && f < 500 && Math.sin(f * 0.5) < -0.2 ? 0.35 : 1;
  return (
    <g opacity={o * blink} style={{filter: `drop-shadow(0 0 8px ${col})`}}>
      <rect x={x} y={y} width={110} height={52} rx={10} fill="none" stroke={col} strokeWidth={5} />
      <rect x={x + 110} y={y + 16} width={10} height={20} rx={3} fill={col} />
      <rect x={x + 8} y={y + 8} width={94 * lv / 100} height={36} rx={5} fill={col} />
      <text x={x + 55} y={y + 92} textAnchor="middle" fontFamily="Anton" fontSize={44} fill={col}>{Math.round(lv)}%</text>
    </g>
  );
};
const Inflow: React.FC<{f: number}> = ({f}) => {
  if (f < 500 || f > 620) return null; const h = hero(f); const c = lp(h.H, h.S, 0.5);
  return <g>{Array.from({length: 40}).map((_, i) => { const lf = (f - 500 - (i % 20) * 4); if (lf < 0 || lf > 36) return null; const a = i * 2.39; const R = 700 * (1 - lf / 36); return <circle key={i} cx={c[0] + Math.cos(a) * R} cy={c[1] + Math.sin(a) * R * 0.7} r={4} fill={LIME} opacity={0.9} style={{filter: `drop-shadow(0 0 6px ${LIME})`}} />; })}</g>;
};
const LimeFloor: React.FC<{f: number}> = ({f}) => {
  const k = kk(f, 618, 700); if (k <= 0) return null; const R = 2400 * k;
  return <g>{Array.from({length: 17}).map((_, i) => <line key={i} x1={HX} y1={0} x2={HX + (i - 8) * 260} y2={900} stroke={LIME} strokeOpacity={0.25 * k} strokeWidth={2} />)}{[60, 150, 280, 460, 700].map((y) => <line key={y} x1={HX - R} y1={y} x2={HX + R} y2={y} stroke={LIME} strokeOpacity={0.2} strokeWidth={2} />)}<rect x={HX - R} y={0} width={2 * R} height={4} fill={LIME} opacity={0.6} /></g>;
};

const heroLook = (f: number): Look => { const g = glowK(f); const lo = clamp01(g); const c = Math.round(lerp(130, 246, lo)); return {color: `rgb(${c},${c},${Math.round(c * 0.97)})`, glow: g > 0.15 ? (g > 1 ? LIME : 'rgba(230,255,140,0.8)') : undefined, glowR: 4 + 18 * Math.min(2, g)}; };
const drainLook = (k: number, f: number): Look => { const lit = plugged(k, f) ? kk(f, PLUG[k] + 10, 380) : f >= RIP[k] ? 1 - kk(f, RIP[k], RIP[k] + 20) : 0; return {color: lit > 0.05 ? '#B9C98E' : '#7E7E7A', glow: lit > 0.05 ? `rgba(212,255,30,${0.5 * lit})` : 'rgba(255,45,58,0.2)', glowR: 6 + 10 * lit, eyes: 1, opacity: f >= RIP[k] + 40 ? 0.7 : 1}; };

const CAPS: [number, number, string][] = [
  [20, 160, 'EVERYONE NEEDED SOMETHING.'],
  [236, 384, 'NOBODY ASKED HOW HE WAS.'],
  [394, 490, 'SO HE UNPLUGGED.'],
  [508, 640, 'ALONE, HE RECHARGED.'],
  [650, 760, 'PROTECT YOUR ENERGY.'],
];
export const R6_CAPS = CAPS;

export const GoatReel6: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const g = glowK(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 758, 774)} mark={540} tint={f > 640 ? '#161A08' : '#141416'} reflect={<><Figure j={hero(f)} look={heroLook(f)} />{[0, 1, 2, 3].map((k) => <Figure key={k} j={drainer(k, f).j} look={drainLook(k, f)} />)}</>}>
        <Glow x={HX} y={-170} rx={220 + 90 * Math.max(0, g - 1)} ry={300 + 110 * Math.max(0, g - 1)} o={0.2 * Math.min(1.3, g)} blur={60} />
        {g > 1 && Array.from({length: 14}).map((_, i) => { const a = (i / 14) * Math.PI * 2 + f * 0.003; const o = 0.07 * Math.min(1, g - 1); return <polygon key={i} points={`${HX},-190 ${HX + Math.cos(a - 0.04) * 2400},${-190 + Math.sin(a - 0.04) * 2400} ${HX + Math.cos(a + 0.04) * 2400},${-190 + Math.sin(a + 0.04) * 2400}`} fill={LIME} opacity={o} />; })}
        <LimeFloor f={f} />
        {[0, 1, 2, 3].map((k) => <BlurFig key={k} at={(ff) => drainer(k, ff).j} f={f} look={drainLook(k, f)} />)}
        {[0, 1, 2, 3].map((k) => <Cable key={k} k={k} f={f} />)}
        <Inflow f={f} />
        <BlurFig at={hero} f={f} look={heroLook(f)} />
        <Battery f={f} />
        {RIP.map((r, k) => <Burst key={k} f={f} t={r} x={plugPt(hero(r), k)[0]} y={plugPt(hero(r), k)[1]} color={k % 2 ? RED : LIME} n={16} />)}
        <Burst f={f} t={620} x={HX} y={-200} n={30} dur={30} spread={3} />
      </Stage>
      {f >= 620 && f < 628 && <div style={{position: 'absolute', inset: 0, background: LIME, opacity: 0.25 * (1 - (f - 620) / 8)}} />}
      <Caption f={f} caps={CAPS} good={/^(UNPLUGGED\.|RECHARGED\.|ENERGY\.|PROTECT)$/} bad={/^(NEEDED|NOBODY)$/} />
      <Overlays f={f} endAt={760} />
    </Frame>
  );
};
