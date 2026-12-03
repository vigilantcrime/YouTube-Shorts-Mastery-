/* B06 · THE MONSTER — a crooked mansion in a graveyard on a stormy night. A giant clawed shadow fills the upstairs window.
   Lightning: 140 people run to the COMFORT ZONE town. You (the brave one this time) walks in. Lights on: the monster is a cat. FEAR-WAS-TINY ending. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Burst3, Counters, Crowd, EndCard, Frame, M, Overlay2D, Scene3, Shot, Sign, Sun, V3, Vignette, YOU, assertViral, camAt, clamp01, faceTo, kk, lerp, lv, pickOnScreen, rnd, textTex, toWorld, useBBFonts, walkPose} from '../kit';

const DUR = 600, BOLT = 60, SAY1 = 128, SAY2 = 156, SAY3 = 184, SAY4 = 210, WALK = 232, DOOR = 288, INSIDE = 312, TW = 340, OUT = 372, BACK = 404, END = 488;
const HZ = -7, FRONT = HZ + 2.05, WIN: V3 = [1.45, 3.0, FRONT + 0.02];
const TOWN: V3 = [12, 0, 12];
const crowdStart = Array.from({length: 140}).map((_, i) => { const a = rnd(i * 3) * Math.PI * 2, r = 0.9 + Math.sqrt(rnd(i * 5)) * 3.6; const p: V3 = [Math.cos(a) * r * 1.1, 0, Math.max(-0.6, 1.2 + Math.sin(a) * r * 0.8)]; return p; })
  .map((p) => (Math.abs(p[0]) < 1.0 && p[2] < 0.2 ? [p[0] + (p[0] < 0 ? -1.4 : 1.4), 0, p[2]] as V3 : p));
const townSpot = (i: number): V3 => [TOWN[0] - 3 + rnd(i * 7) * 7, 0, TOWN[2] - 3 + rnd(i * 11) * 6];
const gateSpot = (i: number): V3 => [-3.2 + (i % 14) * 0.48 + (rnd(i) - 0.5) * 0.2, 0, -0.9 + Math.floor(i / 14) * 0.42];
const runT = (i: number) => BOLT + 2 + rnd(i) * 22;
const backT = (i: number) => BACK + rnd(i + 9) * 30;
const crowdAt = (i: number, f: number) => {
  if (f < runT(i)) return {p: crowdStart[i], ry: Math.PI, run: false};
  if (f < backT(i)) { const k = clamp01((f - runT(i)) / 70); return {p: lv(crowdStart[i], townSpot(i), k), ry: k < 1 ? faceTo(crowdStart[i], townSpot(i)) : f > TW + 20 ? faceTo(townSpot(i), [0, 0, HZ]) : -2.4, run: k < 1}; }
  const k = clamp01((f - backT(i)) / 56); return {p: lv(townSpot(i), gateSpot(i), k), ry: faceTo(townSpot(i), gateSpot(i)), run: k < 1};
};
const youP = (f: number): V3 => (f < WALK ? [-0.38, 0, -1.25] : f < OUT ? lv([-0.38, 0, -1.25], [-0.3, 0, FRONT - 0.9], kk(f, WALK, INSIDE, (x) => clamp01(x))) : lv([-0.3, 0, FRONT - 0.6], [-0.45, 0, FRONT + 0.9], kk(f, OUT, OUT + 26)));
const broP = (f: number): V3 => (f < WALK + 10 ? [0.4, 0, -1.25] : f < OUT ? lv([0.4, 0, -1.25], [0.3, 0, FRONT - 0.9], kk(f, WALK + 10, INSIDE + 4, (x) => clamp01(x))) : lv([0.3, 0, FRONT - 0.6], [0.45, 0, FRONT + 0.9], kk(f, OUT + 4, OUT + 30)));
const shots: Shot[] = [
  {t: 0, pos: [-2.2, 2.0, 8.2], look: [0.9, 2.7, HZ], fov: 50, roll: -0.1, kind: 'low'},
  {t: BOLT - 2, pos: [-1.6, 1.8, 6.8], look: [1.0, 2.8, HZ], fov: 48, roll: -0.06, kind: 'low'},
  {t: BOLT, pos: [7.5, 3.6, 7.5], look: [-0.5, 1.8, -3.5], fov: 50, kind: 'side'},
  {t: 118, pos: [9.5, 4.4, 9.5], look: [2.5, 1.2, 1.5], fov: 50, kind: 'side'},
  ...[0.75, 0.2, -0.35, -0.7].map((a, i) => ({t: 120 + i * 36, pos: [Math.sin(a) * 3.1, 1.3, -1.25 + Math.cos(a) * 3.1] as V3, look: [0, 0.85, -1.25] as V3, fov: 40, kind: (i ? 'orbit' : 'close') as Shot['kind']})),
  {t: WALK, pos: [0.25, 1.7, 1.6], look: [0, 1.6, HZ], fov: 44, kind: 'track'},
  {t: DOOR, pos: [0.15, 1.5, -1.9], look: [0, 1.4, HZ], fov: 44, kind: 'track'},
  {t: DOOR + 14, pos: [2.7, 0.7, -2.3], look: [0, 1.2, FRONT], fov: 46, kind: 'tilt'},
  {t: TW - 2, pos: [2.7, 0.7, -2.3], look: [WIN[0], WIN[1], FRONT], fov: 46, kind: 'tilt'},
  {t: TW, pos: [WIN[0] + 0.2, WIN[1] - 0.1, FRONT + 2.2], look: [WIN[0], WIN[1] - 0.25, FRONT], fov: 40, kind: 'close'},
  {t: OUT - 2, pos: [WIN[0] + 0.4, WIN[1] + 0.1, FRONT + 2.6], look: [WIN[0], WIN[1] - 0.25, FRONT], fov: 40, kind: 'close'},
  {t: OUT, pos: [17, 3.2, 22], look: [6, 1.6, 4], fov: 46, kind: 'crane'},
  {t: 440, pos: [18, 7.5, 24], look: [4, 1.2, 1], fov: 48, kind: 'crane'},
  {t: 442, pos: [2.3, 1.3, FRONT + 2.5], look: [0, 0.95, FRONT + 0.9], fov: 44, kind: 'dolly'},
  {t: DUR, pos: [2.9, 1.55, FRONT + 2.9], look: [0, 0.95, FRONT + 0.9], fov: 44, kind: 'dolly'},
];
export const SPEC = assertViral({
  id: 'b06_monster', dur: DUR, world: 'graveyard mansion on a stormy night', ending: 'the monster was a cat; the fear was tiny',
  hook: {counters: true, motionFrom0: true, question: 'would you go in?'}, duo: {you: true, bro: true}, bubbles: 7, shots,
  twistAt: TW, uiBreak: true, crowdReact: 4, end: {line: 'MOST MONSTERS ARE\nSMALLER UP CLOSE.', cta: "TAG WHO'D GO IN WITH YOU.", at: END},
});

const monsterTex = () => textTex('monster-shadow', 512, 512, (g) => {
  g.clearRect(0, 0, 512, 512); g.fillStyle = '#000';
  g.beginPath(); g.ellipse(256, 300, 130, 170, 0, 0, Math.PI * 2); g.fill();
  g.beginPath(); g.ellipse(256, 150, 95, 85, 0, 0, Math.PI * 2); g.fill();
  [[-1, 0], [1, 0]].forEach(([s]) => { g.beginPath(); g.moveTo(256 + s * 50, 90); g.quadraticCurveTo(256 + s * 120, 30, 256 + s * 70, -10); g.quadraticCurveTo(256 + s * 80, 50, 256 + s * 30, 100); g.fill(); });
  [[-1], [1]].forEach(([s]) => { g.beginPath(); g.moveTo(256 + s * 110, 250); g.quadraticCurveTo(256 + s * 230, 200, 256 + s * 240, 120); for (let k = 0; k < 4; k++) { g.lineTo(256 + s * (250 - k * 12), 80 + k * 6); g.lineTo(256 + s * (232 - k * 12), 118); } g.quadraticCurveTo(256 + s * 200, 260, 256 + s * 120, 330); g.fill(); });
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; [[-1], [1]].forEach(([s]) => { g.beginPath(); g.ellipse(256 + s * 38, 150, 16, 9, s * 0.4, 0, Math.PI * 2); g.fill(); });
});
const Cat: React.FC<{p: V3; s?: number; ry?: number; f: number}> = ({p, s = 1, ry = 0, f}) => (
  <group position={p} scale={[s, s, s]} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.22, -0.05]} scale={[0.8, 0.9, 1.15]} castShadow><sphereGeometry args={[0.2, 24, 18]} /><M c="#9A9AA2" r={0.7} /></mesh>
    <mesh position={[0, 0.48, 0.12]} castShadow><sphereGeometry args={[0.15, 24, 18]} /><M c="#A6A6AE" r={0.7} /></mesh>
    {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.08, 0.62, 0.1]} rotation={[0, 0, -sd * 0.3]}><coneGeometry args={[0.05, 0.1, 10]} /><M c="#A6A6AE" /></mesh>)}
    {[-1, 1].map((sd) => <mesh key={`e${sd}`} position={[sd * 0.055, 0.5, 0.255]} scale={[1, 1.3, 0.5]}><sphereGeometry args={[0.022, 12, 8]} /><M c="#111" r={0.2} /></mesh>)}
    <mesh position={[0, 0.455, 0.27]}><sphereGeometry args={[0.014, 8, 6]} /><M c="#E58A9A" /></mesh>
    <mesh position={[0, 0.36, 0.1]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.1, 0.018, 8, 20]} /><M c="#D4FF1E" e={0.3} /></mesh>
    <mesh position={[0.12, 0.25, -0.28]} rotation={[0.4, 0.3, Math.sin(f * 0.15) * 0.4]}><torusGeometry args={[0.16, 0.03, 8, 16, Math.PI]} /><M c="#9A9AA2" /></mesh>
  </group>
);
const House: React.FC<{f: number; lit: number; monster: number}> = ({f, lit, monster}) => {
  const wall = <M c="#3B3448" r={0.85} />, trim = <M c="#211C2A" r={0.8} />;
  const flick = 0.6 + 0.4 * Math.abs(Math.sin(f * 0.9) * Math.sin(f * 0.37));
  return (
    <group>
      {/* front wall around the door and the upstairs window */}
      {[[-1.9, 1.1, 2.2, 2.2], [1.9, 1.1, 2.2, 2.2], [0, 1.75, 1.6, 0.9]].map(([x, y, w, h], i) => <mesh key={i} position={[x, y, FRONT]} castShadow receiveShadow><boxGeometry args={[w, h, 0.12]} />{wall}</mesh>)}
      {[[-1.15, 3.2, 3.7, 2.0], [2.55, 3.2, 0.9, 2.0], [WIN[0], 4.05, 1.3, 0.3], [WIN[0], 2.27, 1.3, 0.55]].map(([x, y, w, h], i) => <mesh key={`u${i}`} position={[x, y, FRONT]} castShadow><boxGeometry args={[w, h, 0.12]} />{wall}</mesh>)}
      <mesh position={[0, 2.1, HZ - 0.15]} castShadow receiveShadow><boxGeometry args={[6.0, 4.2, 3.7]} />{wall}</mesh>
      <mesh position={[0, 5.2, HZ]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[4.4, 2.2, 4]} />{trim}</mesh>
      <mesh position={[-2.2, 5.0, HZ + 0.6]} castShadow><cylinderGeometry args={[0.7, 0.7, 2.4, 20]} />{wall}</mesh>
      <mesh position={[-2.2, 6.9, HZ + 0.6]} castShadow><coneGeometry args={[0.95, 1.6, 20]} />{trim}</mesh>
      {/* window glow + the shadow */}
      <mesh position={[WIN[0], WIN[1] + 0.1, FRONT - 0.04]}><planeGeometry args={[1.4, 1.5]} /><meshBasicMaterial color={lit > 0 ? '#FFE2A0' : '#FF9A3A'} toneMapped={false} /></mesh>
      {monster > 0.01 && <mesh position={[WIN[0], WIN[1] + 0.05, FRONT - 0.02]} scale={[monster, monster, 1]}><planeGeometry args={[1.25, 1.25]} /><meshBasicMaterial map={monsterTex()} transparent opacity={0.92 * flick} depthWrite={false} /></mesh>}
      {lit === 0 && <><mesh position={[WIN[0], WIN[1] + 0.1, FRONT + 0.03]}><boxGeometry args={[0.05, 1.3, 0.04]} />{trim}</mesh>
      <mesh position={[WIN[0], WIN[1] + 0.1, FRONT + 0.03]}><boxGeometry args={[1.2, 0.05, 0.04]} />{trim}</mesh></>}
      <mesh position={[WIN[0], WIN[1] - 0.58, FRONT + 0.14]} castShadow><boxGeometry args={[1.5, 0.08, 0.32]} />{trim}</mesh>
      {[-1.9, 1.9].map((x) => <mesh key={x} position={[x, 1.2, FRONT + 0.07]}><boxGeometry args={[0.9, 1.0, 0.03]} /><meshBasicMaterial color={lit > 0 ? '#FFD27A' : '#14111C'} toneMapped={false} /></mesh>)}
      {lit === 0 && [-1.9, 1.9].flatMap((x) => [-0.2, 0.2].map((d) => <mesh key={`${x}${d}`} position={[x, 1.2 + d, FRONT + 0.1]} rotation={[0, 0, d * 0.6]}><boxGeometry args={[1.05, 0.1, 0.04]} /><M c="#5A4632" /></mesh>))}
      {lit > 0 && <pointLight position={[WIN[0], WIN[1], FRONT - 0.8]} intensity={lit * 14} distance={9} color="#FFC870" />}
      <mesh position={[0, 2.35, FRONT + 0.08]}><boxGeometry args={[1.3, 0.1, 0.1]} />{trim}</mesh>
    </group>
  );
};
const Door: React.FC<{open: number}> = ({open}) => (
  <group position={[-0.62, 0, FRONT]} rotation={[0, 1.5 * open, 0]}>
    <mesh position={[0.62, 1.15, 0]} castShadow><boxGeometry args={[1.24, 2.3, 0.08]} /><M c="#4A2A1E" r={0.8} /></mesh>
  </group>
);

export const B06: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame(); if (!ok) return null;
  const c = camAt(f, shots, [[BOLT, 14, 0.15], [200, 8, 0.06]], new Set([BOLT, 120, WALK, DOOR + 14, TW, OUT, 442]));
  const strikes = [BOLT, BOLT + 6, 200, 318]; const flash = Math.max(...strikes.map((t) => (f >= t && f < t + 8 ? 1 - (f - t) / 8 : 0)));
  const crowd = crowdStart.map((_, i) => { const a = crowdAt(i, f); return {p: a.p, ry: a.ry, ...(a.run ? {...walkPose(f * 1.6 + i * 7), lean: 0.2} : {bob: f > TW + 20 && f < backT(i) ? Math.abs(Math.sin(f * 0.4 + i)) * 0.08 : 0})}; });
  const you = youP(f), bro = broP(f); const hide = f >= INSIDE && f < OUT;
  const lit = f >= TW ? kk(f, TW, TW + 10) : 0;
  const monster = f < TW ? (f < BOLT ? 0.9 + Math.sin(f * 0.1) * 0.05 : 0.9 + 0.35 * kk(f, BOLT, BOLT + 6) * (1 - kk(f, BOLT + 30, BOLT + 60)) + (f > 316 ? 0.25 * kk(f, 316, TW) : 0)) : 1 - kk(f, TW, TW + 8);
  const ranAway = Math.round(140 * kk(f, BOLT + 2, BOLT + 100)); const wentIn = f >= INSIDE ? 2 : 0;
  const catP: V3 = f < OUT ? [WIN[0], WIN[1] - 0.54, FRONT + 0.12] : toWorld(bro, 0, [0.05, 0.62, 0.32]);
  const picks = pickOnScreen(camAt(TW + 70, shots), crowdStart.map((_, i) => townSpot(i)), 2, [300, 700, 980, 1500]);
  const picksG = pickOnScreen(camAt(470, shots), crowdStart.map((_, i) => gateSpot(i)), 2, [150, 560, 930, 1400]);
  const reactT = (i: number): V3 => { const a = crowdAt(i, f); return [a.p[0], 1.45, a.p[2]]; };
  const gateClose = kk(f, BACK - 10, BACK + 6);
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#0A0F24" fog={['#0E1430', 16, 46]} env={0.18} exp={1.1}>
        <ambientLight intensity={0.8 + flash * 2.2} color="#8EA2FF" />
        <Sun pos={[-8, 14, 9]} i={1.6 + flash * 3} c="#B4C2FF" size={24} target={[3, 0, 0]} />
        <mesh position={[-9, 15, -30]}><sphereGeometry args={[2.2, 32, 24]} /><meshBasicMaterial color="#F2EFD8" fog={false} /></mesh>
        {flash > 0.05 && <group position={[6 - (f > 150 ? 12 : 0), 9, -16]}>{Array.from({length: 7}).map((_, i) => <mesh key={i} position={[Math.sin(i * 2.3) * 0.6, -i * 1.4, 0]} rotation={[0, 0, Math.sin(i * 1.7) * 0.6]}><boxGeometry args={[0.08, 1.6, 0.08]} /><meshBasicMaterial color="#EEF2FF" fog={false} /></mesh>)}</group>}
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[120, 120]} /><M c="#232A2C" r={0.95} /></mesh>
        <mesh position={[0, 0.01, -1.9]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[1.4, 6]} /><M c="#3A3A3E" r={0.9} /></mesh>
        <House f={f} lit={lit} monster={monster} />
        <Door open={kk(f, DOOR, DOOR + 16) * (1 - kk(f, INSIDE + 6, INSIDE + 16)) + kk(f, OUT - 8, OUT + 4)} />
        {lit > 0 && <mesh position={[0, 1.15, FRONT - 0.03]}><planeGeometry args={[1.24, 2.3]} /><meshBasicMaterial color="#FFD58A" toneMapped={false} /></mesh>}
        {/* fence + gate */}
        {Array.from({length: 26}).map((_, i) => { const x = -6.5 + i * 0.52; if (Math.abs(x) < 0.7) return null; return <mesh key={i} position={[x, 0.6, -1.9]} castShadow><boxGeometry args={[0.06, 1.2, 0.06]} /><M c="#15161A" r={0.5} m={0.6} /></mesh>; })}
        {[-1, 1].map((sd) => <group key={sd} position={[sd * 0.7, 0, -1.9]} rotation={[0, sd * (1 - gateClose) * 1.4, 0]}>{Array.from({length: 4}).map((_, k) => <mesh key={k} position={[-sd * (0.12 + k * 0.17), 0.7, 0]} castShadow><boxGeometry args={[0.05, 1.4, 0.05]} /><M c="#15161A" m={0.6} r={0.5} /></mesh>)}</group>)}
        <Sign text={f < TW + 50 ? 'SCARY' : 'SOLD'} p={[0, 2.25, -1.9]} w={1.7} h={0.42} bg={f < TW + 50 ? '#140C12' : '#D4FF1E'} fg={f < TW + 50 ? '#FF4A4A' : '#111'} glow={0.5} />
        {[-0.75, 0.75].map((x) => <mesh key={x} position={[x, 1.2, -1.9]}><boxGeometry args={[0.1, 2.4, 0.1]} /><M c="#15161A" /></mesh>)}
        {/* graves + dead trees */}
        {Array.from({length: 14}).map((_, i) => { const x = (i % 2 ? 1 : -1) * (2.2 + rnd(i) * 3.6), z = -4.4 + rnd(i + 5) * 9; if (Math.abs(x) < 2.0) return null;
          return <group key={i} position={[x, 0, z]} rotation={[0, (rnd(i + 2) - 0.5) * 0.6, (rnd(i + 7) - 0.5) * 0.2]}><mesh position={[0, 0.38, 0]} castShadow><boxGeometry args={[0.46, 0.76, 0.12]} /><M c="#5B5E66" r={0.9} /></mesh><mesh position={[0, 0.76, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.23, 0.23, 0.12, 20, 1, false, 0, Math.PI]} /><M c="#5B5E66" r={0.9} /></mesh></group>; })}
        {[[-5.5, -3], [5.8, -4.5], [-6.8, 2.5]].map(([x, z], i) => <group key={i} position={[x, 0, z]}><mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[0.1, 0.18, 2.8, 8]} /><M c="#1A1614" /></mesh>
          {[0.6, 1.1, 1.6].map((y, k) => <mesh key={k} position={[Math.sin(k * 2 + i) * 0.4, 1.4 + y * 0.6, 0]} rotation={[0, 0, (k % 2 ? 1 : -1) * 0.9]} castShadow><cylinderGeometry args={[0.04, 0.07, 1.1, 6]} /><M c="#1A1614" /></mesh>)}</group>)}
        {/* the comfort zone */}
        {Array.from({length: 7}).map((_, i) => { const p: V3 = [TOWN[0] - 4 + (i % 4) * 2.6 + rnd(i) * 0.6, 0, TOWN[2] + 3.5 + Math.floor(i / 4) * 2.6]; return <group key={i} position={p}><mesh position={[0, 0.6, 0]} castShadow><boxGeometry args={[1.5, 1.2, 1.4]} /><M c="#C9B9A0" /></mesh><mesh position={[0, 1.55, 0]} rotation={[0, Math.PI / 4, 0]}><coneGeometry args={[1.15, 0.8, 4]} /><M c="#7A3B32" /></mesh><mesh position={[0, 0.6, -0.71]}><planeGeometry args={[0.4, 0.4]} /><meshBasicMaterial color="#FFCF7A" side={THREE.DoubleSide} /></mesh></group>; })}
        <Sign text="COMFORT ZONE" p={[TOWN[0] - 1, 1.6, TOWN[2] + 1.2]} w={2.6} h={0.5} ry={-2.4} bg="#F4F1E8" fg="#2A2A2A" />
        <Crowd members={crowd} color="#1F1C28" />
        {!hide && <Bean look={YOU} pose={{p: you, ry: f < WALK ? (f > SAY1 - 8 ? -0.3 : Math.PI) : f < OUT ? Math.PI : 0.15, ...(f >= WALK && f < INSIDE ? walkPose(f, 0.7) : {}),
          face: f >= OUT ? {eyes: 'happy', mouth: 'grin'} : f > SAY2 && f < SAY4 + 10 ? {eyes: 'open', brow: -0.5, mouth: 'smile'} : {eyes: 'open', brow: -0.2}}} />}
        {!hide && <Bean look={BRO} pose={{p: bro, ry: f < WALK ? (f > SAY1 - 8 ? 0.35 : Math.PI) : f < OUT ? Math.PI : -0.15, ...(f >= WALK + 10 && f < INSIDE ? walkPose(f + 4, 0.6) : {bob: f < WALK && f > BOLT ? Math.abs(Math.sin(f * 1.3)) * 0.03 : 0}),
          face: f >= OUT ? {eyes: 'happy', mouth: 'smile'} : {eyes: 'wide', brow: 0.8, mouth: f > SAY1 && f < SAY2 ? 'o' : 'frown'},
          armL: f >= OUT ? [-0.12, 0.62, 0.36] : f < WALK && f > BOLT ? [-0.15, 0.55, 0.3] : undefined, armR: f >= OUT ? [0.18, 0.62, 0.36] : f < WALK && f > BOLT ? [0.15, 0.55, 0.3] : undefined}} />}
        {f >= TW - 2 && <Cat p={catP} s={f < OUT ? 0.9 : 0.75} ry={0} f={f} />}
        <Burst3 f={f} t0={TW + 52} at={[0, 2.5, -1.9]} n={40} c={['#D4FF1E', '#FFFFFF']} speed={0.04} up={0.08} g={0.004} dur={40} box size={0.07} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[{label: 'RAN AWAY', value: f > TW + 24 ? 'FROM A CAT' : `${ranAway}`, x: 290, color: f > TW + 24 ? '#FF6A5A' : undefined, glitch: kk(f, TW + 8, TW + 26, (x) => x)},
        {label: 'WENT IN', value: `${wentIn}`, x: 790, color: wentIn ? '#D4FF1E' : undefined}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 120, to: WALK, who: () => [you[0], -0.05, you[2] + 0.45], text: 'YOU'}, {from: 120, to: WALK, who: () => [bro[0], -0.05, bro[2] + 0.45], text: 'BRO', color: '#D4FF1E'}]}
        bubbles={[
          {from: BOLT + 8, to: 110, who: () => reactT(20), text: 'NOPE.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: BOLT + 18, to: 116, who: () => reactT(77), text: 'RUN!!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: SAY1, to: SAY2, who: () => [bro[0], 1.5, bro[2]], text: "WE'RE GOING IN??"},
          {from: SAY2, to: SAY3, who: () => [you[0], 1.5, you[2]], text: 'EVERYONE RAN.'},
          {from: SAY3, to: SAY4, who: () => [bro[0], 1.5, bro[2]], text: "...THAT'S WHY?"},
          {from: SAY4, to: WALK + 4, who: () => [you[0], 1.5, you[2]], text: "THAT'S WHY."},
          {from: TW + 12, to: OUT - 2, who: () => [catP[0], catP[1] + 0.75, catP[2]], text: 'MEOW.'},
          {from: OUT + 14, to: 430, who: () => reactT(picks[0] ?? 5), text: '...A CAT?', color: '#2A2B30', ink: '#F2F2F2'},
          {from: OUT + 28, to: 436, who: () => reactT(picks[1] ?? 60), text: 'WE RAN FROM A CAT?', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 452, to: END, who: () => reactT(picksG[0] ?? 3), text: 'LET US IN!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 462, to: END, who: () => [bro[0], 1.5, bro[2]], text: 'HOUSE IS OURS, BRO.'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B06_SFX: [number, string][] = [[0, 'amb_night'], [0, 'rain'], [10, 'growl'], [BOLT, 'thunder'], [BOLT + 2, 'scream'], [BOLT + 4, 'crowd_run'], [BOLT + 8, 'react'], [BOLT + 18, 'react'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [SAY4, 'bubble'], [200, 'thunder'],
  [WALK, 'steps'], [DOOR, 'door_creak'], [INSIDE, 'ui_tick'], [318, 'thunder'], [316, 'growl'], [TW, 'lights_on'], [TW + 8, 'glitch'], [TW + 12, 'meow'], [OUT - 8, 'door_creak'], [OUT + 14, 'react'], [OUT + 28, 'react'], [BACK - 10, 'gate_slam'], [BACK, 'crowd_run'], [TW + 52, 'sign_flip'], [452, 'react'], [462, 'bubble'], [END, 'end_hit']];
export const B06_META = {dur: DUR, title: 'Everyone ran from the monster. We went in.', end: SPEC.end};
