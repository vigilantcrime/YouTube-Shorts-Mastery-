/* B10 · THE CLIFF JUMP — a jungle gorge with a waterfall. 128 people stand on the edge waiting for "the right time".
   You and Bro jump. Time-lapse: days and nights spin past, the duo jump a thousand times, and the crowd grows old on the edge. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Box, Burst3, Counters, Crowd, EndCard, Frame, Inst, LIME, M, Overlay2D, Scene3, Shot, Sign, Sun, V3, Vignette, Water, YOU, assertViral, camAt, clamp01, kk, lerp, lv, orbit, pickOnScreen, rnd, toWorld, useBBFonts} from '../kit';

const DUR = 600, SAY1 = 90, SAY2 = 118, SAY3 = 146, SAY4 = 172, JUMP = 214, SPLASH = 250, TW = 340, TL1 = 420, END = 490;
const TOPY = 8.3, WATER = 0.2;
const mixC = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString();
const people = (() => { const out: {x: number; z: number}[] = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 16; c++) { const x = -5 + c * 0.8 + (rnd(r * 16 + c) - 0.5) * 0.25, z = -0.75 - r * 0.8 + (rnd(r * 29 + c) - 0.5) * 0.2; if (x > 2.6 && x < 5.0 && z > -1.7) continue; out.push({x, z}); }
  return out; })();
const ageAt = (i: number) => TW + 8 + rnd(i * 11) * 58;
const personAt = (i: number, f: number) => { const m = people[i]; const old = f >= ageAt(i);
  return {p: [m.x, TOPY, m.z] as V3, ry: (rnd(i) - 0.5) * 0.3, old, lean: old ? 0.38 : -0.06 + Math.sin(f * 0.05 + i) * 0.04, s: old ? 0.9 : 1}; };
const loopJump = (f: number, x: number, lag: number): V3 => { const k = (((f - TW - lag) % 24) + 24) % 24 / 24; const q = lv([x, TOPY, -0.6], [x + 0.3, -0.4, 4.2], k); return [q[0], q[1] + Math.sin(Math.min(1, k * 1.6) * Math.PI) * 1.1 * (k < 0.62 ? 1 : 0), q[2]]; };
const duoAt = (f: number, x: number, side: number): V3 => {
  if (f < JUMP) return [x, TOPY, -0.6];
  if (f < SPLASH) { const k = (f - JUMP) / (SPLASH - JUMP); const q = lv([x, TOPY, -0.6], [x + 0.3, -0.5, 4.2], k); return [q[0], q[1] + Math.sin(Math.min(1, k * 1.5) * Math.PI) * 1.0, q[2]]; }
  if (f < SPLASH + 12) return [x + 0.3, -1.1, 4.2];
  if (f >= TW + 4 && f < TL1) return loopJump(f, x, side * 6);
  return [x + 0.3 + Math.sin(f * 0.03 + side) * 0.15, -0.5 + Math.sin(f * 0.09 + side) * 0.05, 4.2 + Math.cos(f * 0.03 + side) * 0.15];
};
const youAt = (f: number) => duoAt(f, 3.4, 0), broAt = (f: number) => duoAt(f, 4.2, 1);

const shots: Shot[] = [
  ...orbit(0, 84, [1, 0, -3], 17, 9.5, 0.42, -0.08, [1.4, 6.0, -2.2], 48, 4),
  {t: 86, pos: [3.85, 9.45, 2.3], look: [3.8, 9.05, -0.6], fov: 40, kind: 'close'},
  {t: 196, pos: [3.6, 9.6, 2.0], look: [3.8, 9.1, -0.6], fov: 40, kind: 'close'},
  ...Array.from({length: 10}).map((_, k): Shot => { const t = 198 + k * 6; const a = youAt(t), b = broAt(t); const m: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    return {t, pos: [m[0] + 2.9, Math.max(1.3, m[1] + 0.9), m[2] + 2.6], look: [m[0], Math.max(0.6, m[1] + 0.5), m[2]], fov: 50, roll: k * 0.06, kind: 'roll'}; }),
  {t: 258, pos: [6.6, 0.55, 8.8], look: [3.9, 2.6, 2.8], fov: 58, kind: 'low'},
  {t: 336, pos: [7.4, 0.5, 8.4], look: [3.9, 2.8, 2.6], fov: 58, kind: 'low'},
  {t: TW, pos: [9, 2.2, 14], look: [2, 4.2, 0], fov: 54, kind: 'crane'},
  {t: 410, pos: [15, 15, 23], look: [1, 6, -2], fov: 54, kind: 'crane'},
  {t: 412, pos: [13.2, 10.2, 1.2], look: [2.6, 8.9, -2.6], fov: 38, kind: 'side'},
  {t: END, pos: [12.6, 10.4, 0.4], look: [2.2, 8.9, -2.8], fov: 38, kind: 'side'},
  {t: END + 2, pos: [1, 6, 21], look: [1, 5.5, 0], fov: 48, kind: 'wide'},
  {t: DUR, pos: [1, 6.6, 23], look: [1, 5.5, 0], fov: 48, kind: 'wide'},
];
export const SPEC = assertViral({
  id: 'b10_cliff', dur: DUR, world: 'jungle gorge with a waterfall, time-lapse sky', ending: 'the crowd grows old on the edge while the duo jump a thousand times',
  hook: {counters: true, motionFrom0: true, question: '128 people. Who jumps first?'}, duo: {you: true, bro: true}, bubbles: 8, shots,
  twistAt: TW, uiBreak: true, crowdReact: 5, end: {line: 'THE RIGHT TIME\nWAS A YEAR AGO.', cta: "TAG WHO'S STILL WAITING.", at: END},
});

const Tree: React.FC<{p: V3; s: number}> = ({p, s}) => (
  <group position={p} scale={[s, s, s]}>
    <mesh position={[0, 1.4, 0]} castShadow><cylinderGeometry args={[0.18, 0.26, 2.8, 8]} /><M c="#5A4230" r={0.9} /></mesh>
    <mesh position={[0, 3.3, 0]} castShadow><sphereGeometry args={[1.5, 18, 14]} /><M c="#2F7D3A" r={0.9} /></mesh>
    <mesh position={[0.8, 2.8, 0.4]} castShadow><sphereGeometry args={[1.0, 16, 12]} /><M c="#3B9445" r={0.9} /></mesh>
  </group>
);

export const B10: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame();
  const streakGeo = useMemo(() => () => new THREE.BoxGeometry(0.06, 0.9, 0.06), []);
  const caneGeo = useMemo(() => () => new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), []);
  const foamGeo = useMemo(() => () => new THREE.SphereGeometry(0.4, 10, 8), []);
  if (!ok) return null;
  const c = camAt(f, shots, [[SPLASH, 12, 0.08]], new Set([86, 198, 258, TW, 412, END + 2]));
  const tl = f >= TW && f < TL1; const ph = tl ? (f - TW) / 20 : 0;
  const day = tl ? 0.5 + 0.5 * Math.cos(ph * Math.PI * 2) : 1;
  const sunA = tl ? Math.PI * 0.35 + ph * Math.PI * 2 : Math.PI * 0.35;
  const bg = mixC('#0C1230', '#8DD3EE', day);
  const P = people.map((_, i) => personAt(i, f));
  const young = P.filter((p) => !p.old).map((p) => ({p: p.p, ry: p.ry, lean: p.lean}));
  const old = P.filter((p) => p.old).map((p, i) => ({p: p.p, ry: p.ry, lean: p.lean, s: p.s, bob: Math.abs(Math.sin(f * 0.08 + i)) * 0.015}));
  const canes = P.filter((p) => p.old).map((p) => ({p: toWorld(p.p, p.ry, [0.36, 0.42, 0.3]), r: [0.18, 0, -0.12] as V3}));
  const streaks = Array.from({length: 70}).map((_, i) => ({p: [-9.9 + rnd(i) * 2.8, TOPY - ((f * 0.42 + rnd(i + 3) * TOPY) % TOPY), 0.55 + rnd(i * 5) * 0.2] as V3}));
  const foam = Array.from({length: 18}).map((_, i) => ({p: [-9.8 + rnd(i) * 3, WATER + 0.05 + Math.abs(Math.sin(f * 0.2 + i)) * 0.25, 0.9 + rnd(i * 3) * 1.4] as V3, s: 0.6 + rnd(i * 7) * 0.7}));
  const Y = youAt(f), B = broAt(f); const inWater = f >= SPLASH && !(f >= TW + 4 && f < TL1);
  const days = f < TW ? 3 + Math.floor(f / 110) : f < TL1 ? Math.floor(lerp(6, 14600, kk(f, TW, TL1 - 6, (x) => clamp01(x) ** 2.2))) : 14600;
  const jumps = f < SPLASH ? 0 : f < TW ? 1 : f < TL1 ? Math.floor(lerp(1, 1204, kk(f, TW, TL1 - 6, (x) => clamp01(x) ** 2))) : 1204;
  const picks = pickOnScreen(camAt(450, shots), people.map((_, i) => personAt(i, 450).p), 3, [160, 600, 920, 1500]);
  const hookPick = pickOnScreen(camAt(40, shots), people.map((_, i) => personAt(i, 40).p), 1, [220, 700, 860, 1450]);
  const lowPick = pickOnScreen(camAt(300, shots), people.map((_, i) => personAt(i, 300).p), 2, [140, 330, 940, 1300]);
  const at = (i: number, dy = 1.35): (() => V3) => () => { const p = people[i]; return [p.x, TOPY + dy, p.z]; };
  const pov = false;
  const loopSplash = tl && f >= TW + 4 ? TW + 4 + 24 * Math.floor((f - TW - 4) / 24) + 15 : -999;
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg={bg} fog={[mixC('#141A3A', '#CFEFF0', day), 30, 95]} env={0.25 + 0.25 * day} exp={1.0}>
        <ambientLight intensity={0.35 + 0.45 * day} color={mixC('#6F7DFF', '#EAF6FF', day)} />
        <Sun pos={[Math.cos(sunA) * 30, Math.max(4, Math.sin(sunA) * 30), 12]} i={0.25 + 2.4 * day} c={mixC('#9FB0FF', '#FFF1D0', day)} size={26} target={[0, 2, -1]} />
        {tl && <mesh position={[Math.cos(sunA) * 70, Math.sin(sunA) * 70, -60]}><sphereGeometry args={[4, 20, 14]} /><meshBasicMaterial color={day > 0.5 ? '#FFE9A8' : '#DDE4FF'} fog={false} /></mesh>}
        {/* cliff + gorge */}
        <Box p={[0, TOPY / 2, -7]} s={[30, TOPY, 14]} c="#6E5A48" r={0.95} />
        <Box p={[0, TOPY + 0.12, -7]} s={[30, 0.24, 14]} c="#4D8A3A" r={0.95} />
        {[[-2, 3, 0.15, 2, 2.4, 0.9, 0.3], [5, 5.5, 0.2, 3, 2, 1, -0.2], [9, 2, 0.25, 2.6, 3, 1, 0.1], [-5, 6.2, 0.2, 2, 1.6, 0.8, 0.4], [1.5, 1.2, 0.3, 3.5, 2.2, 1.1, 0]].map(([x, y, z, w, h, d, r], i) => <Box key={i} p={[x, y, z]} s={[w, h, d]} rz={r} c="#7C6652" r={0.95} />)}
        {[-1, 1].map((sd) => <group key={sd}><Box p={[sd * 15.5, 3.6, 7]} s={[6, 7.2, 14]} c="#6A5644" r={0.95} /><Box p={[sd * 15.5, 7.3, 7]} s={[6, 0.24, 14]} c="#4D8A3A" r={0.95} /></group>)}
        {[[-12, TOPY, -4, 1.3], [-8, TOPY, -9, 1.5], [9, TOPY, -5, 1.2], [12, TOPY, -10, 1.6], [0, TOPY, -11, 1.4], [-14, 7.4, 4, 1.2], [14, 7.4, 3, 1.1], [15, 7.4, 10, 1.4], [-15, 7.4, 11, 1.3], [5, TOPY, -10, 1.2]].map(([x, y, z, s], i) => <Tree key={i} p={[x, y, z]} s={s} />)}
        {[-3.2, 0.6, 7.4, 8.6].map((x, i) => <mesh key={i} position={[x, TOPY - 1.6 - rnd(i) * 0.8, 0.32]}><cylinderGeometry args={[0.05, 0.05, 3.2 + rnd(i) * 1.6, 6]} /><M c="#3E8E3C" r={0.8} /></mesh>)}
        {/* waterfall */}
        <mesh position={[-8.5, TOPY / 2 + 0.1, 0.45]}><boxGeometry args={[3, TOPY, 0.3]} /><meshStandardMaterial color="#DDF6FF" emissive="#BFEFFF" emissiveIntensity={0.25 * day + 0.05} transparent opacity={0.78} roughness={0.2} /></mesh>
        <Inst id="streaks" geo={streakGeo} c="#FFFFFF" e={0.4} items={streaks} max={80} shadow={false} />
        <Inst id="foam" geo={foamGeo} c="#F4FCFF" items={foam} max={20} r={0.8} shadow={false} />
        <group position={[0, WATER, 8]}><Water f={f} size={34} seg={70} c="#1F8C8A" amp={0.06} speed={0.8} r={0.3} /></group>
        <Sign text="THE EDGE" p={[-3.6, TOPY + 0.75, -0.25]} w={1.6} h={0.5} ry={0.15} bg="#3A2A1C" fg="#F1E4C8" />
        <mesh position={[-3.6, TOPY + 0.3, -0.3]}><boxGeometry args={[0.1, 0.9, 0.1]} /><M c="#3A2A1C" /></mesh>
        <Crowd members={young} color="#2A2B33" />
        {old.length > 0 && <Crowd members={old} color="#5D6070" head="#E9E9E6" />}
        {canes.length > 0 && <Inst id="canes" geo={caneGeo} c="#8A6A48" items={canes} max={140} r={0.8} />}
        {!(pov && f < SPLASH) && <Bean look={YOU} pose={{p: Y, ry: inWater ? 0.45 : 0, lean: f >= JUMP && f < SPLASH ? 0.3 : 0,
          face: f >= JUMP ? {eyes: 'happy', mouth: 'grin'} : f > SAY2 ? {eyes: 'open', brow: -0.3, mouth: 'smile'} : {eyes: 'open'},
          ...(f >= JUMP && f < SPLASH || (f >= TW + 4 && f < TL1) ? {armL: [-0.6, 0.9, 0] as V3, armR: [0.6, 0.9, 0] as V3} : inWater && f > 300 && f < 330 ? {armR: [0.5, 1.0, 0.1] as V3} : {})}} />}
        <Bean look={BRO} pose={{p: B, ry: inWater ? 0.6 : 0, lean: f >= JUMP && f < SPLASH ? 0.3 : f < JUMP && f > SAY4 ? -0.12 : 0,
          face: f >= JUMP && f < SPLASH ? {eyes: 'wide', brow: 0.6, mouth: 'o'} : f >= SPLASH ? {eyes: 'happy', mouth: 'grin'} : f > SAY3 ? {eyes: 'open', brow: 0.5, mouth: 'frown'} : {eyes: 'open', mouth: 'smile'},
          ...(f >= JUMP && f < SPLASH || (f >= TW + 4 && f < TL1) ? {armL: [-0.6, 0.9, 0] as V3, armR: [0.6, 0.9, 0] as V3} : {})}} />
        <Burst3 f={f} t0={SPLASH} at={[3.9, WATER + 0.1, 4.2]} n={90} c={['#FFFFFF', '#DFF7FF', '#BFEFF7']} speed={0.1} up={0.3} g={0.014} dur={50} size={0.13} />
        {loopSplash > 0 && <Burst3 f={f} t0={loopSplash} at={[3.9, WATER + 0.1, 4.2]} n={40} c={['#FFFFFF', '#DFF7FF']} speed={0.08} up={0.24} g={0.014} dur={22} size={0.1} seed={Math.floor(loopSplash)} />}
        <Burst3 f={f} t0={TW + 8} at={[1, TOPY + 0.6, -3]} n={60} c={['#E8E8E8', '#CFCFCF']} speed={0.05} up={0.05} g={0.0} dur={60} size={0.1} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[
        {label: 'THEIR DAYS WAITING', value: f < TL1 + 10 ? days.toLocaleString('en-GB') : '40 YEARS', x: 290, color: f >= TW ? '#FF5A5A' : undefined, glitch: kk(f, TL1, TL1 + 10, (x) => x), crack: kk(f, TL1 + 30, TL1 + 70, (x) => clamp01(x)) * 0.5},
        {label: 'OUR JUMPS', value: jumps.toLocaleString('en-GB'), x: 790, color: jumps > 0 ? LIME : undefined}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 86, to: 196, who: () => [Y[0], Y[1] - 0.05, Y[2] + 0.45], text: 'YOU'}, {from: 86, to: 196, who: () => [B[0], B[1] - 0.05, B[2] + 0.45], text: 'BRO', color: LIME}]}
        bubbles={[
          {from: 8, to: 80, who: at(hookPick[0] ?? 20), text: 'NOT YET...', color: '#2A2B30', ink: '#F2F2F2'},
          {from: SAY1, to: SAY2, who: () => [B[0], B[1] + 1.5, B[2]], text: 'WAIT FOR THE RIGHT TIME.'},
          {from: SAY2, to: SAY3, who: () => [Y[0], Y[1] + 1.5, Y[2]], text: "WHEN'S THAT?"},
          {from: SAY3, to: SAY4, who: () => [B[0], B[1] + 1.5, B[2]], text: 'WHEN IT FEELS SAFE.'},
          {from: SAY4, to: 196, who: () => [Y[0], Y[1] + 1.5, Y[2]], text: 'IT NEVER WILL.'},
          {from: 270, to: 304, who: () => [B[0], B[1] + 1.3, B[2]], text: "WATER'S PERFECT!"},
          {from: 290, to: 334, who: at(lowPick[0] ?? 30, 1.2), text: 'SHOW-OFFS...', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 306, to: 334, who: at(lowPick[1] ?? 60, 1.2), text: 'TOO RISKY.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 420, to: 486, who: at(picks[0] ?? 10, 1.2), text: 'IS IT TIME YET?', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 436, to: 486, who: at(picks[1] ?? 40, 1.2), text: 'MAYBE TOMORROW.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 452, to: 486, who: at(picks[2] ?? 80, 1.2), text: 'MY KNEES...', color: '#2A2B30', ink: '#F2F2F2'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B10_SFX: [number, string][] = [[0, 'amb_jungle'], [0, 'waterfall'], [8, 'react'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [SAY4, 'bubble'], [JUMP - 6, 'whoosh'], [JUMP, 'yell'], [SPLASH, 'splash'], [270, 'bubble'],
  [290, 'react'], [306, 'react'], [TW, 'timelapse'], [TW + 8, 'tick_fast'], [TL1, 'glitch'], [TL1 + 30, 'ui_crack'], [412, 'whip'], [420, 'react'], [436, 'react'], [452, 'react'], [END, 'end_hit']];
export const B10_META = {dur: DUR, title: 'They waited for the right time. We jumped.', end: SPEC.end};
