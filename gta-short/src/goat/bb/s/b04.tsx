/* B04 · THE HYPE SHIP — open ocean at a violet dusk. Bro parties on the HYPE COIN cruise ship (+900%).
   You float beside it on a tiny SAVINGS raft (+4%). A dolly-zoom reveals the iceberg: REALITY. Bro swims to the raft. SPLIT-DUO ending. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Burst3, Counters, Crowd, EndCard, Frame, M, Overlay2D, Scene3, Shot, Sign, Sun, V3, Vignette, Water, YOU, assertViral, camAt, clamp01, kk, lerp, lv, pickOnScreen, rnd, useBBFonts, walkPose} from '../kit';

const DUR = 600, SAY1 = 92, SAY2 = 120, SAY3 = 148, SAY4 = 176, SAY5 = 212, SEE = 300, TW = 350, SWIM = 372, CLIMB = 440, END = 488;
const SX = 1.5, RX = -5.2;
const sz = (f: number) => 3 - Math.min(f, TW) * 0.07;           // ship z (stops at the crash)
const rz = (f: number) => 3 - f * 0.04;                          // raft z (slow and steady)
const ICE: V3 = [1.0, 0, -29.0];
const sink = (f: number) => kk(f, TW + 12, TW + 120, (x) => clamp01(x) ** 1.4);
const pitch = (f: number) => (f < TW ? Math.sin(f * 0.06) * 0.025 : -0.42 * kk(f, TW, TW + 40) - 0.08 * sink(f));
const heave = (f: number) => (f < TW ? Math.sin(f * 0.09) * 0.08 : -3.6 * sink(f));
const ship = (f: number, l: V3): V3 => { const a = pitch(f); const y = l[1] * Math.cos(a) - l[2] * Math.sin(a), z = l[1] * Math.sin(a) + l[2] * Math.cos(a); return [SX + l[0], heave(f) + y, sz(f) + z]; };
const deck = Array.from({length: 70}).map((_, i) => [-1.15 + (i % 7) * 0.38 + (rnd(i) - 0.5) * 0.12, 1.4, -2.0 + Math.floor(i / 7) * 0.32 + (rnd(i + 1) - 0.5) * 0.08] as V3);
const fallT = (i: number) => TW + 4 + rnd(i * 3) * 46;
const inWater = (i: number): V3 => { const a = rnd(i * 7) * Math.PI * 2, r = 2.2 + rnd(i * 11) * 4.5; return [SX + Math.cos(a) * r * 0.8, -0.5, sz(TW) - 2 + Math.sin(a) * r]; };
const BOW: V3 = [0, 1.4, -3.9];
const raftY = (f: number) => 0.12 + Math.sin(f * 0.11) * 0.05;
const broW = (f: number): V3 => {
  if (f < TW + 4) return ship(f, BOW);
  const w0 = ship(TW + 4, BOW), w1: V3 = [SX - 3.6, -0.5, sz(TW) + 0.8];
  if (f < TW + 22) { const k = (f - TW - 4) / 18; const p = lv(w0, w1, k); return [p[0], p[1] + Math.sin(k * Math.PI) * 1.6, p[2]]; }
  const side: V3 = [RX + 1.05, -0.48, rz(CLIMB)];
  if (f < CLIMB) return lv(w1, side, kk(f, SWIM, CLIMB - 4, (x) => clamp01(x)));
  return lv([RX + 1.05, -0.48, rz(f)], [RX + 0.42, raftY(f), rz(f)], kk(f, CLIMB, CLIMB + 14));
};
const shots: Shot[] = [
  {t: 0, pos: [-17, 4.2, 1.5], look: [-1.2, 1.0, 2.0], fov: 44, kind: 'side'},
  {t: 86, pos: [-16, 3.4, -1.6], look: [-1.2, 1.0, -1.3], fov: 44, kind: 'side'},
  {t: 88, pos: [RX - 3.0, 0.55, rz(88) + 2.8], look: [SX, 1.8, sz(88) - 3.6], fov: 46, kind: 'low'},
  {t: 140, pos: [RX - 3.2, 0.6, rz(140) + 2.2], look: [SX, 1.9, sz(140) - 3.8], fov: 46, kind: 'low'},
  {t: 146, pos: [RX + 2.3, 1.3, rz(146) - 2.9], look: [RX, 0.95, rz(146)], fov: 40, kind: 'close'},
  {t: 200, pos: [RX + 2.6, 1.35, rz(200) - 3.3], look: [RX, 0.95, rz(200)], fov: 40, kind: 'close'},
  {t: 206, pos: [-5.5, 2.4, sz(206) + 4.5], look: [SX, 2.0, sz(206) - 2.5], fov: 44, kind: 'crane'},
  {t: 290, pos: [-3.5, 10.5, sz(290) + 9.0], look: [SX, 0.5, sz(290) - 12], fov: 44, kind: 'crane'},
  {t: 292, pos: [SX + 0.3, 3.1, sz(292) - 2.8], look: [ICE[0], 2.2, ICE[2]], fov: 66, kind: 'dolly'},
  {t: TW - 2, pos: [SX + 0.3, 3.9, sz(TW) + 2.0], look: [ICE[0], 2.4, ICE[2]], fov: 27, kind: 'dolly'},
  {t: TW, pos: [-9, 17, sz(TW) + 10], look: [-1.6, 0, sz(TW) + 1], fov: 46, kind: 'overhead'},
  {t: 426, pos: [-10, 19, sz(TW) + 13], look: [-2.0, 0, sz(TW) + 3], fov: 46, kind: 'overhead'},
  {t: 428, pos: [-2.2, 1.2, rz(428) + 2.6], look: [RX + 0.4, 0.75, rz(428)], fov: 42, kind: 'close'},
  {t: DUR, pos: [-2.0, 1.6, rz(DUR) + 3.4], look: [RX + 0.4, 0.75, rz(DUR)], fov: 42, kind: 'close'},
];
export const SPEC = assertViral({
  id: 'b04_hypeship', dur: DUR, world: 'open ocean at violet dusk, iceberg', ending: 'the duo split; the hype sinks, bro swims to the slow raft',
  hook: {counters: true, motionFrom0: true, question: '+900% or +4%?'}, duo: {you: true, bro: true}, bubbles: 7, shots,
  twistAt: TW, uiBreak: true, crowdReact: 3, end: {line: "SLOW MONEY\nDOESN'T SINK.", cta: 'TAG THE BRO WHO BOUGHT THE TOP.', at: END},
});

const hullGeo = () => { const s = new THREE.Shape(); s.moveTo(-1.5, -4.2); s.lineTo(1.5, -4.2); s.lineTo(1.5, 2.6); s.quadraticCurveTo(1.4, 4.2, 0, 4.9); s.quadraticCurveTo(-1.4, 4.2, -1.5, 2.6); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {depth: 1.4, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3, curveSegments: 24}); g.rotateX(-Math.PI / 2); g.translate(0, -0.1, 0); return g; };
const Ship: React.FC<{f: number; crew: {p: V3; bob?: number; ry?: number}[]}> = ({f, crew}) => {
  const geo = useMemo(hullGeo, []);
  return (
    <group position={[SX, heave(f), sz(f)]} rotation={[pitch(f), 0, 0]}>
      <mesh geometry={geo} castShadow receiveShadow><M c="#D7365B" r={0.35} m={0.3} /></mesh>
      <mesh position={[0, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[3.02, 0.12]} /><M c="#F4F1E8" /></mesh>
      <mesh position={[0, 1.36, 0.35]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[2.9, 6.6]} /><M c="#E9E2D6" r={0.7} /></mesh>
      <mesh position={[0, 1.9, 2.4]} castShadow><boxGeometry args={[2.5, 1.0, 2.6]} /><M c="#F4F1E8" r={0.5} /></mesh>
      {[-1.26, 1.26].map((x) => <mesh key={x} position={[x, 1.95, 2.4]}><boxGeometry args={[0.02, 0.3, 2.2]} /><M c="#7FD3FF" e={0.6} /></mesh>)}
      {[-0.55, 0.55].map((x) => <mesh key={x} position={[x, 2.9, 3.3]} castShadow><cylinderGeometry args={[0.26, 0.32, 1.0, 20]} /><M c="#1C1A22" r={0.4} /></mesh>)}
      <Sign text="HYPE COIN" sub="TO THE MOON" p={[-1.27, 1.9, 2.4]} w={2.2} h={0.9} ry={-Math.PI / 2} bg="#140E1E" fg="#FF5C93" glow={0.9} />
      <Sign text="HYPE COIN" sub="TO THE MOON" p={[1.27, 1.9, 2.4]} w={2.2} h={0.9} ry={Math.PI / 2} bg="#140E1E" fg="#FF5C93" glow={0.9} />
      {Array.from({length: 14}).map((_, i) => <mesh key={i} position={[(i % 2 ? 1 : -1) * 1.42, 1.65, -2.6 + Math.floor(i / 2) * 0.75]}><sphereGeometry args={[0.06, 10, 8]} /><M c={['#FF5C93', '#7FA3FF', '#FFD84A'][i % 3]} e={(Math.floor(f / 4) + i) % 3 === 0 ? 2.5 : 0.4} /></mesh>)}
      <Crowd members={crew} color="#2D2638" />
      {f < TW + 4 && <Bean look={BRO} pose={{p: BOW, ry: f < SAY5 + 30 ? -Math.PI / 2 + 0.25 : Math.PI, ...(f < SAY1 ? walkPose(f) : {bob: Math.abs(Math.sin(f * 0.3)) * 0.06}), look: f > 326 ? Math.PI * 0.85 : 0,
        face: f > 326 ? {eyes: 'wide', brow: 0.8, mouth: 'o'} : {eyes: 'happy', mouth: 'grin'}, armR: f > SAY3 - 6 && f < SAY4 ? [0.25, 1.15, 0.2] : f > 230 && f < 320 ? [0.4, 1.05, 0.0] : undefined, armL: f > 230 && f < 320 ? [-0.4, 1.05, 0.0] : undefined}} />}
    </group>
  );
};
const Raft: React.FC<{f: number}> = ({f}) => (
  <group position={[RX, raftY(f) - 0.12, rz(f)]} rotation={[Math.sin(f * 0.08) * 0.04, 0, Math.sin(f * 0.07) * 0.05]}>
    {[-0.45, -0.15, 0.15, 0.45].map((z, i) => <mesh key={i} position={[0, 0.06, z]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow><cylinderGeometry args={[0.13, 0.13, 1.7, 14]} /><M c={['#9A6A3C', '#8E5F33', '#A4723F', '#93653A'][i]} r={0.85} /></mesh>)}
    <mesh position={[-0.6, 0.9, 0]} castShadow><cylinderGeometry args={[0.03, 0.03, 1.7, 8]} /><M c="#6E4826" /></mesh>
    <Sign text="SAVINGS" p={[-0.6, 1.25, 0.03]} w={0.95} h={0.5} ry={Math.PI / 2} bg="#F4F1E8" fg="#1B1B1B" />
    <Sign text="SAVINGS" p={[-0.6, 1.25, -0.03]} w={0.95} h={0.5} ry={-Math.PI / 2} bg="#F4F1E8" fg="#1B1B1B" />
  </group>
);
const Berg: React.FC = () => {
  const geo = useMemo(() => new THREE.IcosahedronGeometry(1, 1), []);
  return (<group position={ICE}>
    <mesh geometry={geo} scale={[4.6, 5.4, 3.6]} position={[0, 1.2, 0]} castShadow receiveShadow><meshStandardMaterial color="#D9F1FF" roughness={0.35} flatShading /></mesh>
    <mesh geometry={geo} scale={[2.4, 3.2, 2.2]} position={[3.2, 0.6, 1.4]} castShadow><meshStandardMaterial color="#C3E6FA" roughness={0.35} flatShading /></mesh>
    <Sign text="REALITY" p={[0, 3.2, 3.62]} w={3.4} h={0.9} bg="#0E1A2A" fg="#FF5A5A" glow={0.7} />
  </group>);
};

export const B04: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame(); if (!ok) return null;
  const c = camAt(f, shots, [[TW, 18, 0.25], [TW + 20, 10, 0.1]], new Set([88, 146, 206, 292, TW, 428]));
  const crew = deck.map((p, i) => (f < fallT(i) ? {p, ry: f < 230 ? -Math.PI / 2 + (rnd(i) - 0.5) : Math.PI + (rnd(i) - 0.5) * 0.6, bob: Math.abs(Math.sin(f * 0.32 + i)) * 0.1} : {p: [0, -50, 0] as V3}));
  const swimmers = deck.map((p, i) => { if (f < fallT(i)) return null; const k = clamp01((f - fallT(i)) / 16); const a = ship(fallT(i), p), b = inWater(i); const q = lv(a, b, k);
    return {p: [q[0], q[1] + Math.sin(k * Math.PI) * 1.2 + (k >= 1 ? Math.sin(f * 0.15 + i) * 0.06 : 0), q[2]] as V3, ry: rnd(i) * 6, roll: k < 1 ? k * 2 : Math.sin(f * 0.1 + i) * 0.2}; }).filter(Boolean) as {p: V3; ry: number; roll: number}[];
  const bro = broW(f); const you: V3 = [RX + (f > CLIMB ? -0.3 : 0), raftY(f), rz(f)];
  const hype = f < TW ? 12 + 888 * kk(f, 0, TW - 10, (x) => clamp01(x) ** 1.6) : lerp(900, -99, kk(f, TW, TW + 26)); const sav = 4.1 * f / DUR;
  const picks = pickOnScreen(camAt(TW + 40, shots), deck.map((_, i) => inWater(i)), 3, [160, 600, 920, 1500]);
  const reactAt = (i: number): V3 => { const p = inWater(i); return [p[0], 0.5, p[2]]; };
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#2A1D40" fog={['#3B2A55', 22, 75]} env={0.35} exp={1.05}>
        <ambientLight intensity={0.55} color="#B7A2E8" />
        <Sun pos={[9, 7, -40]} i={2.4} c="#FF9E74" size={26} target={[0, 0, -8]} />
        <directionalLight position={[-8, 12, 10]} intensity={0.8} color="#9DB7FF" />
        <mesh position={[8, 4, -70]}><sphereGeometry args={[5, 32, 24]} /><meshBasicMaterial color="#FFB27A" fog={false} /></mesh>
        <group position={[-2, 0, sz(Math.min(f, TW)) - 4]}><Water f={f} size={130} seg={96} c="#3B4F86" amp={0.16} speed={1.2} r={0.42} /></group>
        <Berg />
        <Ship f={f} crew={crew} />
        <Crowd members={swimmers} color="#2D2638" />
        <Raft f={f} />
        <Bean look={YOU} pose={{p: you, ry: f < 206 ? Math.PI / 2 - 0.15 : f > CLIMB ? 0.5 : Math.PI / 2, look: f > TW && f < CLIMB ? 0.4 : 0,
          face: f > CLIMB + 10 ? {eyes: 'open', mouth: 'smile', brow: -0.2} : f > TW ? {eyes: 'wide', brow: 0.6, mouth: 'o'} : f > SAY2 && f < SAY3 ? {eyes: 'closed', mouth: 'smile'} : {eyes: 'open', brow: 0.1},
          armR: f > CLIMB - 10 && f < CLIMB + 14 ? [0.35, 0.5, 0.45] : undefined}} />
        {f >= TW + 4 && <Bean look={BRO} pose={{p: bro, ry: f < CLIMB ? Math.atan2(RX - bro[0], rz(f) - bro[2]) : 0.9, roll: f < TW + 22 ? (f - TW) * 0.3 : 0, squash: f < CLIMB && f > TW + 22 ? 0 : 0,
          face: f > CLIMB + 14 ? {eyes: 'open', brow: 0.6, mouth: 'smile'} : {eyes: 'wide', brow: 0.7, mouth: 'o'}, armL: f > SWIM && f < CLIMB ? [-0.4, 0.6 + Math.sin(f * 0.5) * 0.2, 0.3] : undefined, armR: f > SWIM && f < CLIMB ? [0.4, 0.6 - Math.sin(f * 0.5) * 0.2, 0.3] : undefined}} />}
        <Burst3 f={f} t0={TW} at={ship(TW, [0, 0.4, -4.6])} n={70} c={['#FFFFFF', '#CFE9FF', '#9CC9F0']} speed={0.08} up={0.2} g={0.01} dur={50} />
        <Burst3 f={f} t0={TW + 2} at={ship(TW, [0, 1.2, -4.4])} n={36} c={'#E8F7FF'} box speed={0.1} up={0.12} g={0.012} dur={44} seed={9} size={0.16} />
        <Burst3 f={f} t0={TW + 20} at={[SX - 3.6, -0.2, sz(TW) + 0.8]} n={30} c={['#FFFFFF', '#CFE9FF']} speed={0.05} up={0.12} g={0.01} dur={34} seed={3} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[{label: 'HYPE COIN', value: `${hype >= 0 ? '+' : ''}${Math.round(hype)}%`, x: 290, color: f >= TW ? '#FF5A5A' : undefined, glitch: kk(f, TW, TW + 30, (x) => x), crack: kk(f, TW + 34, TW + 70, (x) => clamp01(x)) * 0.5},
        {label: 'SAVINGS', value: `+${sav.toFixed(1)}%`, x: 790, color: f > TW ? '#D4FF1E' : undefined}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 20, to: TW, who: () => [you[0], you[1] - 0.05, you[2] + 0.5], text: 'YOU'}, {from: 20, to: TW, who: () => { const b = ship(f, BOW); return [b[0], b[1] - 0.05, b[2] + 0.5]; }, text: 'BRO', color: '#D4FF1E'}]}
        bubbles={[
          {from: SAY1, to: SAY2, who: () => { const b = ship(f, BOW); return [b[0], b[1] + 1.5, b[2]]; }, text: 'GET ON, BRO!!'},
          {from: SAY2, to: SAY3, who: () => [you[0], you[1] + 1.5, you[2]], text: "I'M GOOD."},
          {from: SAY3, to: SAY4, who: () => { const b = ship(f, BOW); return [b[0], b[1] + 1.5, b[2]]; }, text: '+900%, BRO!'},
          {from: SAY4, to: SAY5 - 4, who: () => [you[0], you[1] + 1.5, you[2]], text: '4% IS FINE.'},
          {from: SAY5, to: 262, who: () => { const b = ship(f, BOW); return [b[0], b[1] + 1.5, b[2]]; }, text: 'ENJOY BEING POOR.'},
          {from: SEE, to: TW, who: () => { const b = ship(f, BOW); return [b[0], b[1] + 1.4, b[2]]; }, text: '...IS THAT A DIP?'},
          {from: TW + 26, to: 424, who: () => reactAt(picks[0] ?? 10), text: 'SELL!!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 38, to: 424, who: () => reactAt(picks[1] ?? 50), text: 'HOLD!!!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 50, to: 424, who: () => reactAt(picks[2] ?? 90), text: 'IT WAS A RUG.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 432, to: 462, who: () => [bro[0], bro[1] + 1.3, bro[2]], text: 'ROOM FOR ONE MORE?'},
          {from: 462, to: END, who: () => [you[0], you[1] + 1.5, you[2]], text: '4% EACH.'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B04_SFX: [number, string][] = [[0, 'amb_ocean'], [0, 'party'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [SAY4, 'bubble'], [SAY5, 'bubble'], [292, 'dolly_zoom'], [SEE, 'bubble'], [TW - 6, 'horn'],
  [TW, 'crash'], [TW + 2, 'glitch'], [TW + 8, 'creak_big'], [TW + 20, 'splash'], ...Array.from({length: 10}).map((_, i) => [TW + 10 + i * 5, 'splash_small'] as [number, string]), [TW + 34, 'ui_crack'],
  [TW + 26, 'react'], [TW + 38, 'react'], [TW + 50, 'react'], [SWIM, 'swim'], [428, 'whip'], [432, 'bubble'], [CLIMB, 'splash_small'], [462, 'bubble'], [END, 'end_hit']];
export const B04_META = {dur: DUR, title: 'Bro bought the hype ship. I stayed on the raft.', end: SPEC.end};
