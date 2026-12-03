/* B03 · DOOR NUMBER 3 — a TV game-show stage under sweeping spotlights. Host: "PICK A DOOR!" 158 people rush door 1.
   Bro: "Door 3." Door 1 opens: one free pen. Door 3 opens: a golden GOAT and a jackpot. REVEAL ending. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, BeanLook, Burst3, Counters, Crowd, EndCard, Frame, Inst, M, Overlay2D, Scene3, Shot, Sign, Spot, Sun, V3, Vignette, YOU, assertViral, camAt, clamp01, faceTo, kk, lerp, lv, outBack, pickOnScreen, rnd, useBBFonts, walkPose} from '../kit';

const DUR = 600, RUSH = 70, SAY1 = 156, SAY2 = 184, SAY3 = 210, WALK = 236, ARR = 300, OPEN1 = 306, TW = 360, END = 486;
const DX = [-3.2, 0, 3.2], DZ = -4.05, DW = 2.0, DH = 3.4;
const HOST: BeanLook = {body: '#7B4BD6', hood: '#7B4BD6', face: '#E2D8C8', cap: '#151515', shades: true};
const crowdStart = Array.from({length: 158}).map((_, i) => { const gx = i % 16, gz = Math.floor(i / 16); return [-5.2 + gx * 0.66 + (rnd(i) - 0.5) * 0.25, 0, 1.0 + gz * 0.62 + (rnd(i + 2) - 0.5) * 0.2] as V3; })
  .map((p) => (p[0] > 1.5 && p[2] > 2.3 && p[2] < 3.7 ? [p[0], 0, p[2] + 4.6] as V3 : p));
const crowdEnd = crowdStart.map((_, i) => { const a = rnd(i * 3) * Math.PI * 2, r = Math.sqrt(rnd(i * 5 + 1)); return [-3.0 + Math.cos(a) * r * 3.0, 0, -0.6 + Math.sin(a) * r * 2.5] as V3; });
const crowdAt = (i: number, f: number): V3 => { const k = kk(f, RUSH + rnd(i) * 40, RUSH + 46 + rnd(i) * 40); const p = lv(crowdStart[i], crowdEnd[i], k); const push = kk(f, OPEN1, OPEN1 + 20) * 0.35; return [p[0], 0, p[2] - push]; };
const youP = (f: number): V3 => lv([2.0, 0, 3.0], [2.85, 0, -2.55], kk(f, WALK, ARR, (x) => clamp01(x)));
const broP = (f: number): V3 => lv([2.72, 0, 3.0], [3.6, 0, -2.6], kk(f, WALK - 4, ARR - 4, (x) => clamp01(x)));
const shots: Shot[] = [
  {t: 0, pos: [-5.6, 4.8, 10.5], look: [-4.4, 1.4, -2], fov: 46, kind: 'crane'},
  {t: RUSH, pos: [-0.6, 2.8, 9.0], look: [-0.8, 1.4, -2.5], fov: 46, kind: 'crane'},
  {t: RUSH + 6, pos: [8.6, 0.95, 6.2], look: [-2.5, 0.9, -1.2], fov: 44, kind: 'low'},
  {t: 146, pos: [8.0, 0.9, 3.4], look: [-2.8, 1.0, -1.6], fov: 44, kind: 'low'},
  {t: 152, pos: [2.36 + Math.sin(0.55) * 3.1, 1.35, 3.0 + Math.cos(0.55) * 3.1], look: [2.36, 0.85, 3.0], fov: 40, kind: 'close'},
  {t: 190, pos: [2.36 + Math.sin(0.05) * 2.9, 1.3, 3.0 + Math.cos(0.05) * 2.9], look: [2.36, 0.85, 3.0], fov: 40, kind: 'orbit'},
  {t: 228, pos: [2.36 + Math.sin(-0.5) * 3.0, 1.35, 3.0 + Math.cos(-0.5) * 3.0], look: [2.36, 0.85, 3.0], fov: 40, kind: 'orbit'},
  {t: WALK, pos: [0.4, 17, 2.2], look: [0.4, 0, -0.2], fov: 48, kind: 'topdown'},
  {t: ARR, pos: [0.6, 15, 2.0], look: [0.6, 0, -0.4], fov: 48, kind: 'topdown'},
  {t: ARR + 2, pos: [-2.4, 2.5, 4.0], look: [-3.2, 1.5, -4.8], fov: 42, kind: 'wide'},
  {t: TW - 2, pos: [-2.7, 2.3, 3.0], look: [-3.2, 1.4, -4.8], fov: 40, kind: 'wide'},
  {t: TW, pos: [6.0, 0.7, 1.6], look: [3.2, 1.9, -4.2], fov: 44, roll: 0.28, kind: 'roll'},
  {t: 410, pos: [5.0, 1.3, 0.6], look: [3.2, 1.6, -4.2], fov: 44, roll: -0.08, kind: 'roll'},
  {t: 416, pos: [3.25, 1.5, -5.75], look: [3.2, 0.85, -2.5], fov: 50, kind: 'pov'},
  {t: END - 6, pos: [3.25, 1.45, -5.45], look: [3.2, 0.85, -2.5], fov: 50, kind: 'pov'},
  {t: END, pos: [0, 5, 11], look: [0, 1.5, -3], fov: 46, kind: 'crane'},
  {t: DUR, pos: [0, 7, 13], look: [0, 1.5, -3], fov: 46, kind: 'crane'},
];
export const SPEC = assertViral({
  id: 'b03_door3', dur: DUR, world: 'TV game-show stage, spotlights', ending: 'the door nobody picked was the jackpot',
  hook: {counters: true, motionFrom0: true, question: 'which door would you pick?'}, duo: {you: true, bro: true}, bubbles: 7, shots,
  twistAt: TW, uiBreak: true, crowdReact: 4, end: {line: 'THE CROWDED DOOR\nIS RARELY THE PRIZE.', cta: 'TAG WHO ALWAYS PICKS DIFFERENT.', at: END},
});

const Goat: React.FC<{p: V3; s?: number; ry?: number}> = ({p, s = 1, ry = 0}) => {
  const G = <M c="#F0B92A" r={0.22} m={1} e={0.12} ec="#FFB000" />;
  return (
    <group position={p} scale={[s, s, s]} rotation={[0, ry, 0]}>
      <mesh position={[0, 0.85, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.3, 0.6, 8, 20]} />{G}</mesh>
      {[[-0.17, 0.36], [0.17, 0.36], [-0.17, -0.36], [0.17, -0.36]].map(([x, z], i) => <mesh key={i} position={[x, 0.38, z]} castShadow><cylinderGeometry args={[0.06, 0.05, 0.75, 12]} />{G}</mesh>)}
      <mesh position={[0, 1.25, 0.5]} rotation={[0.6, 0, 0]} castShadow><cylinderGeometry args={[0.13, 0.17, 0.5, 14]} />{G}</mesh>
      <mesh position={[0, 1.5, 0.72]} scale={[0.75, 0.8, 1.15]} castShadow><sphereGeometry args={[0.2, 24, 18]} />{G}</mesh>
      {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.12, 1.72, 0.6]} rotation={[0, sd * 0.4, sd * 0.2]} castShadow><torusGeometry args={[0.15, 0.04, 10, 24, Math.PI * 1.2]} />{G}</mesh>)}
      {[-1, 1].map((sd) => <mesh key={`e${sd}`} position={[sd * 0.2, 1.58, 0.62]} rotation={[0, 0, sd * 1.2]}><coneGeometry args={[0.05, 0.16, 10]} />{G}</mesh>)}
      <mesh position={[0, 1.27, 0.86]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.05, 0.18, 10]} />{G}</mesh>
      <mesh position={[0, 1.05, -0.62]} rotation={[-0.8, 0, 0]}><coneGeometry args={[0.05, 0.2, 10]} />{G}</mesh>
    </group>
  );
};
const bulbRing = (x: number) => { const out: V3[] = []; for (let y = 0.15; y <= DH + 0.05; y += 0.3) { out.push([x - DW / 2 - 0.16, y, DZ + 0.08], [x + DW / 2 + 0.16, y, DZ + 0.08]); } for (let xx = -DW / 2 - 0.16; xx <= DW / 2 + 0.17; xx += 0.3) out.push([x + xx, DH + 0.16, DZ + 0.08]); return out; };
const Door: React.FC<{x: number; open: number; c: string}> = ({x, open, c}) => (
  <group position={[x - DW / 2, 0, DZ]} rotation={[0, -1.85 * open, 0]}>
    <mesh position={[DW / 2, DH / 2, 0]} castShadow receiveShadow><boxGeometry args={[DW, DH, 0.12]} /><M c={c} r={0.35} m={0.2} /></mesh>
    <mesh position={[DW - 0.2, DH / 2, 0.09]}><sphereGeometry args={[0.07, 16, 12]} /><M c="#E8C24A" r={0.2} m={1} /></mesh>
  </group>
);
/* open-fronted room (no +z face, so a camera inside can look out through the door) */
const Room: React.FC<{x: number; c: string; e?: number}> = ({x, c, e = 0}) => {
  const mats = useMemo(() => Array.from({length: 6}).map((_, i) => new THREE.MeshStandardMaterial({color: c, roughness: 0.6, side: THREE.BackSide, visible: i !== 4})), [c]);
  mats.forEach((m) => { m.emissive.set(e ? c : '#000'); m.emissiveIntensity = e; });
  return <mesh position={[x, DH / 2 + 0.2, DZ - 1.65]} material={mats}><boxGeometry args={[DW + 0.8, DH + 0.4, 3.2]} /></mesh>;
};

export const B03: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame();
  const bulbGeo = useMemo(() => () => new THREE.SphereGeometry(0.055, 10, 8), []);
  if (!ok) return null;
  const c = camAt(f, shots, [[TW, 14, 0.12]], new Set([RUSH + 6, 152, WALK, ARR + 2, TW, 416, END]));
  const crowd = crowdStart.map((_, i) => { const p = crowdAt(i, f); const moving = f > RUSH + rnd(i) * 40 && f < RUSH + 46 + rnd(i) * 40;
    const look = f > TW + 6 ? faceTo(p, [3.2, 0, -4]) : moving ? faceTo(crowdStart[i], crowdEnd[i]) : Math.PI;
    return {p, ry: look, ...(moving ? walkPose(f + i * 7) : f > OPEN1 + 10 && f < TW ? {bob: Math.abs(Math.sin(f * 0.5 + i)) * 0.05} : {})}; });
  const you = youP(f), bro = broP(f);
  const walking = f >= WALK - 4 && f < ARR; const talk = f < WALK - 4;
  const youRy = talk ? (f > SAY1 - 10 ? 0.35 : Math.PI) : Math.PI; const broRy = talk ? (f > SAY1 - 10 ? -0.35 : Math.PI) : Math.PI;
  const votes1 = Math.round(158 * kk(f, RUSH, RUSH + 90)); const votes3 = f >= SAY3 + 6 ? 2 : 0;
  const open1 = kk(f, OPEN1, OPEN1 + 18), open3 = outBack(kk(f, TW, TW + 16, (x) => clamp01(x)));
  const glow = kk(f, TW, TW + 12);
  const chase = (i: number) => (Math.floor(f / 3) + i) % 3 === 0;
  const b1 = bulbRing(DX[0]), b2 = bulbRing(DX[1]), b3 = bulbRing(DX[2]);
  const on = [...b1.filter((_, i) => chase(i)), ...b2.filter((_, i) => chase(i + 1)), ...(f >= TW ? b3 : b3.filter((_, i) => i % 7 === 0 && Math.sin(f * 1.7 + i) > 0.6))];
  const off = [...b1.filter((_, i) => !chase(i)), ...b2.filter((_, i) => !chase(i + 1)), ...(f >= TW ? [] : b3.filter((_, i) => !(i % 7 === 0 && Math.sin(f * 1.7 + i) > 0.6)))];
  const sweep = (k: number): V3 => [Math.sin(f * 0.035 + k * 2.1) * 6, 0, -1 + Math.cos(f * 0.05 + k) * 3];
  const picks = pickOnScreen(camAt(TW + 30, shots), crowd.map((m) => m.p), 3, [120, 560, 760, 1500]);
  const picksB = pickOnScreen(camAt(OPEN1 + 14, shots), crowd.map((m) => m.p), 1, [200, 600, 880, 1400]);
  const reactAt = (i: number): V3 => { const p = crowdAt(i, f); return [p[0], 1.45, p[2]]; };
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#07060C" fog={['#07060C', 18, 40]} env={0.25} exp={1.05}>
        <ambientLight intensity={0.22} color="#B9A8FF" />
        <Sun pos={[2, 14, 10]} i={0.7} c="#E9E2FF" size={14} />
        {[0, 1, 2].map((k) => <Spot key={k} pos={[(k - 1) * 5, 10, 6]} to={f < TW ? sweep(k) : [3.2, 0, -3.0]} angle={0.22} pen={0.5} i={f < TW ? 55 : 90} c={['#FFE2F4', '#DDE6FF', '#FFF2C8'][k]} shadow={k === 1} />)}
        <Spot pos={[-3.2, 6, 2]} to={[-3.2, 0, -5.6]} angle={0.3} i={open1 * 40} c="#FFFFFF" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><M c="#15121D" r={0.22} m={0.3} /></mesh>
        <mesh position={[0, 0.02, 6.6]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[16, 0.08]} /><M c="#D4FF1E" e={1.4} /></mesh>
        {/* back wall with three openings */}
        {[[-6.1, 3.8], [-1.6, 1.2], [1.6, 1.2], [6.1, 3.8]].map(([x, w], i) => <mesh key={i} position={[x, 3, DZ - 0.06]} receiveShadow><boxGeometry args={[w, 6, 0.1]} /><M c="#231C33" r={0.7} /></mesh>)}
        <mesh position={[0, DH + 1.3, DZ - 0.06]}><boxGeometry args={[16, 2.6, 0.1]} /><M c="#231C33" r={0.7} /></mesh>
        <Room x={DX[0]} c="#3A3442" /><Room x={DX[1]} c="#24202E" /><Room x={DX[2]} c="#FFC94A" e={glow * (f >= 416 && f < END ? 0.25 : 0.8)} />
        <Door x={DX[0]} open={open1} c="#E0346E" /><Door x={DX[1]} open={0} c="#3C67E3" /><Door x={DX[2]} open={open3} c="#6A6670" />
        {DX.map((x, i) => <Sign key={i} text={`${i + 1}`} p={[x, DH + 0.95, DZ + 0.02]} w={1.1} h={1.1} bg={['#2B0E1C', '#0E1530', '#151418'][i]} fg={i === 2 && f < TW ? '#77737C' : ['#FF5C93', '#7FA3FF', '#FFD84A'][i]} font="BBSerif" glow={i === 2 && f < TW ? 0.1 : 0.9} />)}
        <Sign text="★ POPULAR ★" p={[DX[0], DH + 1.85, DZ + 0.03]} w={2.2} h={0.42} bg="#E0346E" fg="#FFFFFF" glow={0.8} />
        <Inst id="bulbs-on" geo={bulbGeo} c="#FFE9A8" items={on.map((p) => ({p}))} max={240} e={2.2} shadow={false} />
        <Inst id="bulbs-off" geo={bulbGeo} c="#3A3640" items={off.map((p) => ({p}))} max={240} shadow={false} />
        {/* door 1 prize: one pen */}
        <mesh position={[DX[0], 0.5, DZ - 2.2]} castShadow><cylinderGeometry args={[0.3, 0.3, 1, 20]} /><M c="#EDEDED" r={0.4} /></mesh>
        <mesh position={[DX[0], 1.02, DZ - 2.2]} rotation={[0, 0.4, Math.PI / 2]}><cylinderGeometry args={[0.015, 0.015, 0.22, 10]} /><M c="#2D59D6" r={0.3} /></mesh>
        {open1 > 0.3 && <Sign text="1 FREE PEN" p={[DX[0], 2.6, DZ - 3.2]} w={1.8} h={0.45} bg="#EDEDED" fg="#222" />}
        {/* door 3 prize: the golden GOAT */}
        <mesh position={[DX[2], 0.3, DZ - 2.0]} castShadow receiveShadow><boxGeometry args={[1.5, 0.6, 1.1]} /><M c="#2A2016" r={0.4} /></mesh>
        {(f < 416 || f >= END) && <Goat p={[DX[2], 0.6, DZ - 2.0]} s={1.05} ry={0.5} />}
        {f >= TW && <Sign text="JACKPOT" p={[DX[2], 3.1, DZ - 3.22]} w={2.0} h={0.5} bg="#1A1206" fg="#FFD84A" glow={1.2} />}
        {f >= TW && <pointLight position={[DX[2], 2.2, DZ - 1.0]} intensity={glow * 30} distance={14} decay={1.4} color="#FFC24A" />}
        {f >= TW && (f < 416 || f >= END) && <mesh position={[DX[2], 1.6, DZ + 2.6]} rotation={[-Math.PI / 2, 0, 0]}><coneGeometry args={[2.4, 5.6, 32, 1, true]} /><meshBasicMaterial color="#FFD066" transparent opacity={0.12 * glow} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} /></mesh>}
        {/* host podium */}
        <mesh position={[-6.3, 0.3, 3.4]} receiveShadow castShadow><cylinderGeometry args={[1.1, 1.2, 0.6, 32]} /><M c="#2A2140" r={0.4} /></mesh>
        <mesh position={[-6.0, 0.88, 3.95]} castShadow><boxGeometry args={[0.7, 0.56, 0.3]} /><M c="#7B4BD6" r={0.4} /></mesh>
        <Bean look={HOST} pose={{p: [-6.3, 0.6, 3.3], ry: f > TW + 50 ? 0.9 : 0.5, face: f > TW ? {eyes: 'wide', brow: 0.5, mouth: 'o'} : {eyes: 'open', mouth: 'grin'}, armR: f < 70 || (f > TW + 56 && f < TW + 90) ? [0.35, 1.05, 0.2] : [0.25, 0.62, 0.32]}} />
        <Crowd members={crowd} color="#2C2836" />
        <Bean look={YOU} pose={{p: you, ry: youRy, ...(walking ? walkPose(f) : {}), look: f > SAY2 - 4 && f < SAY3 ? -0.3 : 0,
          face: f > TW ? {eyes: 'wide', brow: 0.7, mouth: 'o'} : f > SAY2 && f < SAY3 + 10 ? {eyes: 'open', brow: 0.5, mouth: 'frown'} : {eyes: 'open'},
          armL: f > TW + 30 ? [-0.42, 1.0, 0.1] : undefined, armR: f > TW + 30 ? [0.42, 1.0, 0.1] : undefined}} />
        <Bean look={BRO} pose={{p: bro, ry: broRy, ...(walking ? walkPose(f + 4) : {}), look: f > SAY1 && f < SAY2 ? 0.25 : 0,
          face: f > TW ? {eyes: 'happy', mouth: 'grin'} : f > SAY1 ? {eyes: 'open', brow: -0.5, mouth: 'smile'} : {eyes: 'open'},
          armR: f > SAY1 - 4 && f < SAY2 ? [0.2, 1.15, 0.25] : f > SAY3 && f < WALK ? [0.3, 1.1, 0.1] : f > TW + 20 ? [0.45, 1.0, 0.05] : undefined, armL: f > TW + 20 ? [-0.45, 1.0, 0.05] : undefined}} />
        <Burst3 f={f} t0={TW + 4} at={[DX[2], 2.4, DZ + 0.4]} n={90} c={['#FFD84A', '#D4FF1E', '#FF5C93', '#7FA3FF', '#FFFFFF']} speed={0.07} up={0.12} g={0.004} dur={110} box size={0.09} />
        <Burst3 f={f} t0={TW + 40} at={[DX[2] - 1.2, 3.2, DZ + 0.3]} n={60} c={['#FFD84A', '#FFFFFF']} speed={0.06} up={0.1} g={0.003} dur={100} box size={0.08} seed={5} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[{label: 'DOOR 1', value: `${votes1}`, x: 290, color: f >= OPEN1 + 10 ? '#FF6A74' : undefined, crack: kk(f, TW + 6, TW + 40, (x) => clamp01(x))}, {label: 'DOOR 3', value: `${votes3}`, x: 790, color: votes3 ? '#D4FF1E' : '#8A8690'}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 152, to: WALK, who: () => [you[0], -0.05, you[2] + 0.45], text: 'YOU'}, {from: 152, to: WALK, who: () => [bro[0], -0.05, bro[2] + 0.45], text: 'BRO', color: '#D4FF1E'},
          {from: 0, to: RUSH, who: () => [-6.3, 0.6, 4.3], text: 'HOST', color: '#B79BFF'}]}
        bubbles={[
          {from: 12, to: 66, who: () => [-6.3, 2.1, 3.3], text: 'PICK A DOOR!'},
          {from: 96, to: 140, who: () => reactAt(40), text: 'DOOR 1!!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 112, to: 146, who: () => reactAt(100), text: 'FOLLOW US!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: SAY1, to: SAY2, who: () => [bro[0], 1.5, bro[2]], text: 'DOOR 3.'},
          {from: SAY2, to: SAY3, who: () => [you[0], 1.5, you[2]], text: 'NOBODY PICKS 3.'},
          {from: SAY3, to: WALK, who: () => [bro[0], 1.5, bro[2]], text: 'EXACTLY.'},
          {from: OPEN1 + 14, to: TW, who: () => reactAt(picksB[0] ?? 12), text: 'ONE PEN??', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 20, to: 410, who: () => reactAt(picks[0] ?? 30), text: 'WAIT WHAT.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 32, to: 410, who: () => reactAt(picks[1] ?? 80), text: 'CAN WE SWITCH?', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 44, to: 410, who: () => reactAt(picks[2] ?? 120), text: 'NO WAY.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 426, to: END, who: () => [bro[0], 1.45, bro[2]], text: 'TOLD YOU.'},
          {from: 446, to: END, who: () => [you[0], 1.45, you[2]], text: 'WE OWN A GOAT.'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B03_SFX: [number, string][] = [[0, 'amb_studio'], [4, 'drumroll'], [12, 'bubble'], [RUSH, 'crowd_rush'], [96, 'react'], [112, 'react'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [SAY3 + 6, 'ui_tick'],
  [WALK, 'steps'], [WALK + 4, 'crowd_laugh'], [OPEN1, 'door_creak'], [OPEN1 + 12, 'sad_horn'], [OPEN1 + 14, 'react'], [TW - 20, 'drumroll'], [TW, 'door_slam_open'], [TW + 2, 'fanfare'], [TW + 4, 'confetti'], [TW + 6, 'ui_crack'],
  [TW + 20, 'gasp'], [TW + 32, 'react'], [TW + 44, 'react'], [TW + 40, 'confetti'], [416, 'whip'], [426, 'bubble'], [446, 'bubble'], [END, 'end_hit']];
export const B03_META = {dur: DUR, title: 'Everyone picked door 1. Bro picked door 3.', end: SPEC.end};
