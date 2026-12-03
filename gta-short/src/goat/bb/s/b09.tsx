/* B09 · THE TREADMILL — a rain-soaked neon street at night. 150 people sprint on a giant 9-5 treadmill after a carrot labelled PROMOTION.
   You steps off and walks down the street. The screen flips to LAYOFFS, the belt goes to MAX and flings everyone off the back —
   the carrot flies too and lands at the feet of the two who left. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Box, Counters, Crowd, EndCard, Frame, Inst, LIME, M, Overlay2D, Scene3, Shot, Sign, Sun, V3, Vignette, YOU, assertViral, camAt, clamp01, ease, kk, lerp, lv, orbit, pickOnScreen, rnd, toWorld, useBBFonts, walkPose} from '../kit';

const DUR = 600, SAY1 = 90, SAY2 = 118, SAY3 = 146, SAY4 = 172, OFF = 204, BROOFF = 246, WALK = 266, TW = 360, FLY = 392, CATCH = 422, END = 490;
const TOP = 0.65, EDGE = 5.3, CARROT: V3 = [0, 3.0, -4.4];
const runners = (() => { const out: {x: number; z: number; row: number}[] = [];
  for (let r = 0; r < 10; r++) for (let c = 0; c < 16; c++) { const x = -6.4 + c * 0.85 + (rnd(r * 16 + c) - 0.5) * 0.2, z = -3.5 + r * 0.85 + (rnd(r * 31 + c) - 0.5) * 0.2; if (x > 4.2 && z < 0.6) continue; out.push({x, z, row: r}); }
  return out; })();
const runnerAt = (i: number, f: number) => {
  const m = runners[i]; const base: V3 = [m.x, TOP, m.z];
  if (f < TW) return {p: [m.x, TOP, m.z + Math.sin(f * 0.07 + i) * 0.08] as V3, lean: 0.2, roll: 0, ry: Math.PI, run: true, k: 0};
  const tFly = TW + (EDGE - m.z) / 0.32; const L: V3 = [m.x * 0.55 + (rnd(i * 3) - 0.5) * 2.4, 0.2 + rnd(i * 5) * 0.7, 8.6 + rnd(i * 7) * 4.6];
  if (f < tFly) return {p: [m.x, TOP, m.z + (f - TW) * 0.32] as V3, lean: -0.35, roll: 0, ry: Math.PI, run: true, k: 0};
  const k = clamp01((f - tFly) / 24); const q = lv([m.x, TOP, EDGE], L, k);
  return {p: [q[0], q[1] + Math.sin(k * Math.PI) * 2.6, q[2]] as V3, lean: k < 1 ? k * 7 + rnd(i) * 2 : Math.PI / 2, roll: k < 1 ? k * 3 : (rnd(i * 9) - 0.5) * 1.2, ry: Math.PI + (rnd(i * 2) - 0.5) * 2, run: false, k};
};
void ease;
const walkX = (f: number, x0: number) => x0 + Math.max(0, f - WALK) * 0.058;
const youAt = (f: number): V3 => {
  if (f < OFF) return [6.0, TOP, -1.0];
  if (f < OFF + 14) { const k = (f - OFF) / 14; const q = lv([6.0, TOP, -1.0], [8.4, 0, -0.5], k); return [q[0], q[1] + Math.sin(k * Math.PI) * 0.5, q[2]]; }
  if (f < WALK) return [8.4, 0, -0.5];
  return [walkX(f, 8.4), 0, lerp(-0.5, -0.1, kk(f, WALK, WALK + 60))];
};
const broAt = (f: number): V3 => {
  if (f < 232) return [5.1, TOP, -1.0];
  if (f < BROOFF) return [5.1, TOP, lerp(-1.0, 1.5, kk(f, 232, BROOFF, (x) => clamp01(x)))];
  if (f < BROOFF + 16) { const k = (f - BROOFF) / 16; const q = lv([5.1, TOP, 1.5], [8.3, 0, 1.2], k); return [q[0], q[1] + Math.sin(k * Math.PI) * 0.9, q[2]]; }
  if (f < WALK + 6) return [8.3, 0, 1.2];
  return [walkX(f - 6, 8.3) - 0.2, 0, lerp(1.2, 0.9, kk(f, WALK, WALK + 60))];
};
const carrotAt = (f: number): {p: V3; r: V3} => {
  if (f < FLY) return {p: [CARROT[0] + Math.sin(f * 0.08) * 0.12, CARROT[1], CARROT[2]], r: [Math.PI + Math.sin(f * 0.08) * 0.12, 0, 0]};
  const land: V3 = [walkX(CATCH - 6, 8.3) + 1.3, 0.3, 2.3];
  if (f < CATCH) { const k = (f - FLY) / (CATCH - FLY); const q = lv(CARROT, land, k); return {p: [q[0], q[1] + Math.sin(k * Math.PI) * 7, q[2]], r: [Math.PI + k * 12, k * 4, 0]}; }
  if (f < 440) return {p: land, r: [Math.PI / 2, 0.6, 0]};
  const b = broAt(f); return {p: toWorld(b, Math.PI / 2, [0.42, 1.0, -0.1]), r: [0.35, 0, -0.9]};
};

const shots: Shot[] = [
  {t: 0, pos: [-8.6, 4.3, -5.3], look: [0.4, 2.4, -3.2], fov: 48, kind: 'tilt'},
  {t: 84, pos: [-8.8, 4.5, -5.2], look: [1.0, 1.0, 0.4], fov: 48, kind: 'tilt'},
  {t: 86, pos: [5.1, 1.55, -4.2], look: [5.55, 1.15, -1.0], fov: 42, kind: 'close'},
  {t: 198, pos: [5.9, 1.5, -4.3], look: [5.55, 1.15, -1.0], fov: 42, kind: 'close'},
  ...orbit(200, 262, [6.75, 0, 0.0], 7.0, 2.4, Math.PI * 0.98, Math.PI * 0.62, [6.75, 0.9, -0.3], 50, 4),
  ...Array.from({length: 8}).map((_, k): Shot => { const t = 264 + k * 12; const x = youAt(t)[0]; return {t, pos: [x + 3.1, 0.32, 3.0 + k * 0.05], look: [x - 0.3, 0.95, 0.3], fov: 50, kind: 'low'}; }),
  {t: TW, pos: [youAt(TW)[0] + 3.4, 1.3, 4.4], look: [youAt(TW)[0], 1.0, 0.4], fov: 46, kind: 'whip'},
  {t: TW + 8, pos: [youAt(TW)[0] + 3.4, 1.3, 4.4], look: [0, 2.2, -5], fov: 40, kind: 'whip'},
  {t: TW + 10, pos: [5.5, 1.4, 15.5], look: [0, 1.6, 3.0], fov: 52, kind: 'crane'},
  {t: CATCH - 2, pos: [10, 9.5, 21], look: [4, 1.2, 4], fov: 52, kind: 'crane'},
  {t: CATCH, pos: [broAt(CATCH)[0] + 3.0, 1.1, 4.3], look: [broAt(CATCH)[0] + 0.4, 0.8, 1.2], fov: 44, roll: 0.2, kind: 'roll'},
  {t: 480, pos: [broAt(480)[0] + 3.2, 1.4, 4.2], look: [broAt(480)[0], 1.1, 0.7], fov: 44, roll: -0.12, kind: 'roll'},
  {t: 482, pos: [34, 3.6, 5.5], look: [18, 1.0, 0.2], fov: 34, kind: 'wide'},
  {t: DUR, pos: [33, 4.4, 6.5], look: [18, 1.0, 0.2], fov: 38, kind: 'wide'},
];
export const SPEC = assertViral({
  id: 'b09_treadmill', dur: DUR, world: 'neon city street at night in the rain', ending: 'the belt flings everyone off; the carrot lands with the two who walked away',
  hook: {counters: true, motionFrom0: true, question: '4,380 km run and nobody has moved?'}, duo: {you: true, bro: true}, bubbles: 9, shots,
  twistAt: TW, uiBreak: true, crowdReact: 5, end: {line: "RUNNING ISN'T\nTHE SAME AS MOVING.", cta: "TAG WHO'S STILL ON THE TREADMILL.", at: END},
});

const Carrot: React.FC<{p: V3; r: V3; tag: boolean}> = ({p, r}) => (
  <group position={p} rotation={r}>
    <mesh castShadow position={[0, 0, 0]}><coneGeometry args={[0.42, 2.2, 20]} /><M c="#FF7A1A" r={0.6} e={0.15} /></mesh>
    {[0, 1, 2, 3].map((k) => <mesh key={k} position={[0, -1.25, 0]} rotation={[0.35, (k / 4) * Math.PI * 2, 0]}><coneGeometry args={[0.12, 0.8, 6]} /><M c="#3CB043" r={0.7} /></mesh>)}
  </group>
);

export const B09: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame();
  const dropGeo = useMemo(() => () => new THREE.BoxGeometry(0.018, 0.55, 0.018), []);
  const slatGeo = useMemo(() => () => new THREE.BoxGeometry(14, 0.03, 0.14), []);
  const winGeo = useMemo(() => () => new THREE.PlaneGeometry(0.8, 1.1), []);
  if (!ok) return null;
  const c = camAt(f, shots, [[TW + 10, 26, 0.25]], new Set([86, 200, 264, TW, TW + 10, CATCH, 482]));
  const R = runners.map((_, i) => runnerAt(i, f));
  const crowd = R.map((r, i) => ({p: r.p, ry: r.ry, lean: r.lean, roll: r.roll, ...(r.run ? {bob: Math.abs(Math.sin(f * 0.62 + i)) * 0.09} : {})}));
  const beltV = f < TW ? 0.14 : 0.14 + kk(f, TW, TW + 12) * 0.5; let belt = 0; belt = f < TW ? f * 0.14 : TW * 0.14 + (f - TW) * beltV;
  const slats = Array.from({length: 14}).map((_, j) => ({p: [0, TOP - 0.01, -5.3 + ((j * 0.8 + belt) % 10.6)] as V3}));
  const drops = Array.from({length: 520}).map((_, i) => ({p: [-12 + rnd(i) * 50, 13 - ((f * 0.55 + rnd(i + 9) * 13) % 13), -9 + rnd(i * 3) * 26] as V3, r: [0.12, 0, 0.05] as V3}));
  const Y = youAt(f), B = broAt(f); const off = f >= OFF + 14, broOff = f >= BROOFF + 16;
  const runArms = (ph: number) => ({armL: [-0.34, 0.42, Math.sin(f * 0.62 + ph) * 0.28] as V3, armR: [0.34, 0.42, -Math.sin(f * 0.62 + ph) * 0.28] as V3, bob: Math.abs(Math.sin(f * 0.62 + ph)) * 0.08});
  const car = carrotAt(f);
  const runKm = Math.floor(4380 + f * 1.9);
  const ourKm = f < OFF + 14 ? 0 : (f - OFF - 14) * 0.0011;
  const picksT = pickOnScreen(camAt(300, shots), runners.map((_, i) => runnerAt(i, 300).p), 2, [140, 600, 940, 1500]);
  const picksF = pickOnScreen(camAt(400, shots), runners.map((_, i) => runnerAt(i, 404).p), 3, [160, 560, 920, 1500]);
  const hookPick = pickOnScreen(camAt(40, shots), runners.map((_, i) => runnerAt(i, 40).p), 1, [200, 900, 880, 1450]);
  const at = (i: number, dy = 1.25): (() => V3) => () => { const p = runnerAt(i, f).p; return [p[0], p[1] + dy, p[2]]; };
  const screen = f < TW ? {t: '9-5', s: 'SPEED 6', bg: '#0E1A2E', fg: '#7FE7FF'} : {t: 'LAYOFFS', s: 'SPEED: MAX', bg: '#2A0508', fg: '#FF3B3B'};
  const neon = (i: number) => 1.1 + Math.sin(f * 0.3 + i * 2) * 0.15 + (rnd(Math.floor(f / 3) + i * 50) > 0.96 ? -0.8 : 0);
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#0A0A18" fog={['#170F2C', 20, 70]} env={0.35} exp={1.05}>
        <ambientLight intensity={0.62} color="#8C9BFF" />
        <Sun pos={[-8, 22, 14]} i={0.9} c="#AFC0FF" size={26} target={[4, 0, 2]} />
        <pointLight position={[-7, 5, -6]} intensity={60} distance={30} decay={1.6} color="#FF2E9A" />
        <pointLight position={[9, 5, -6]} intensity={60} distance={30} decay={1.6} color="#21E3FF" />
        <pointLight position={[0, 7.5, 0]} intensity={70} distance={22} decay={1.4} color="#F4F6FF" />
        <pointLight position={[18, 4, 3]} intensity={45} distance={22} decay={1.5} color={LIME} />
        <pointLight position={[30, 4, -2]} intensity={40} distance={22} decay={1.5} color="#FF2E9A" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 200]} /><meshStandardMaterial color="#17181F" roughness={0.12} metalness={0.55} /></mesh>
        {/* buildings */}
        {[[-14, 9, -14, 7, 18], [-6, 11, -15, 8, 22], [3, 8, -14, 7, 16], [11, 12, -15, 8, 24], [19, 9, -12, 7, 18], [27, 13, -12, 8, 26], [36, 10, -12, 8, 20],
          [14, 7, 10, 6, 14], [22, 9, 10, 7, 18], [31, 8, 10, 7, 16], [-8, 10, 22, 9, 20], [4, 12, 23, 9, 24]].map(([x, h, z, w, hh], i) => (
          <mesh key={i} position={[x, hh / 2, z]} castShadow receiveShadow><boxGeometry args={[w, hh, 6]} /><M c={i % 2 ? '#1B1C2E' : '#22213A'} r={0.8} /></mesh>
        ))}
        <Inst id="wins" geo={winGeo} c="#FFD27A" e={1.4} shadow={false} max={220} items={Array.from({length: 200}).map((_, i) => { const b = [[-14, -11], [-6, -12], [3, -11], [11, -12], [19, -9], [27, -9], [36, -9]][i % 7]; return {p: [b[0] - 2.6 + (Math.floor(i / 7) % 6) * 1.05, 2 + Math.floor(i / 42) * 2.6 + rnd(i) * 0.4, b[1] + 0.02] as V3}; }).filter((_, i) => rnd(i * 13) > 0.35)} />
        <Sign text="RISE & GRIND" p={[-6, 9, -11.95]} w={6} h={1.2} bg="#1A0618" fg="#FF4FB8" glow={neon(0)} />
        <Sign text="NO DAYS OFF" p={[11, 10, -11.95]} w={6} h={1.2} bg="#04161C" fg="#4FF0FF" glow={neon(1)} />
        <Sign text="HUSTLE" p={[27, 7, -8.95]} w={4.5} h={1.1} bg="#1A0618" fg="#FF4FB8" glow={neon(2)} />
        <Sign text="OPEN LATE" p={[22, 4, 6.95]} w={4.2} h={0.9} ry={Math.PI} bg="#121A04" fg={LIME} glow={neon(3)} />
        <Sign text="NOODLES" p={[31, 5, 6.95]} w={3.6} h={0.9} ry={Math.PI} bg="#04161C" fg="#4FF0FF" glow={neon(4)} />
        <Sign text="WORK HARDER" p={[-8, 8, 18.95]} w={6} h={1.2} ry={Math.PI} bg="#1A0618" fg="#FF4FB8" glow={neon(5)} />
        {/* the treadmill */}
        <Box p={[0, 0.3, 0]} s={[16, 0.6, 11]} c="#2A2C36" r={0.5} m={0.3} />
        <Box p={[0, TOP - 0.03, 0]} s={[14.2, 0.04, 10.6]} c="#0F1015" r={0.7} />
        <Inst id="slats" geo={slatGeo} c="#3A3E4C" items={slats} max={16} r={0.6} />
        {[-7.6, 7.6].map((x) => <group key={x}><Box p={[x, 1.55, 0]} s={[0.16, 0.12, 11]} c="#B8BCC8" r={0.3} m={0.7} />{[-5, 0, 5].map((z) => <Box key={z} p={[x, 1.1, z]} s={[0.12, 0.9, 0.12]} c="#8E93A0" r={0.3} m={0.7} />)}</group>)}
        <Box p={[0, 2.0, -6.1]} s={[9, 2.8, 0.7]} c="#262833" r={0.4} m={0.4} />
        <Sign text={screen.t} sub={screen.s} p={[0, 2.25, -5.74]} w={4.4} h={1.7} bg={screen.bg} fg={screen.fg} glow={1.1} />
        <Box p={[0, 3.9, -5.6]} s={[0.16, 1.2, 0.16]} c="#8E93A0" r={0.3} m={0.7} />
        <Box p={[0, 4.45, -5.0]} s={[0.12, 0.12, 1.4]} c="#8E93A0" r={0.3} m={0.7} />
        {f < FLY && <mesh position={[0, 4.15, -4.4]}><cylinderGeometry args={[0.015, 0.015, 0.6, 6]} /><M c="#DDD" /></mesh>}
        <Carrot p={car.p} r={car.r} tag={false} />
        {f < FLY && <Sign text="PROMOTION" p={[car.p[0] - 0.5, car.p[1] + 0.15, car.p[2] - 0.1]} w={1.5} h={0.4} ry={-1.45} bg="#FFF1D0" fg="#1A1A1A" glow={0.35} />}
        <Crowd members={crowd} color="#363746" />
        <Inst id="rain" geo={dropGeo} c="#AFC2F0" e={0.6} items={drops} max={520} shadow={false} />
        <Bean look={YOU} pose={{p: Y, ry: !off ? Math.PI : Math.PI / 2, lean: !off ? 0.18 : 0, ...(!off ? runArms(0) : f >= WALK ? walkPose(f) : {}),
          face: f >= TW ? {eyes: 'happy', mouth: 'smile'} : off ? {eyes: 'open', mouth: 'smile'} : f > SAY2 - 2 ? {eyes: 'open', brow: -0.35, mouth: 'o'} : {eyes: 'open', mouth: 'o'}}} />
        <Bean look={BRO} pose={{p: B, ry: !broOff ? Math.PI : Math.PI / 2, lean: f < 232 ? 0.2 : !broOff ? -0.3 : 0, roll: f >= BROOFF && !broOff ? (f - BROOFF) * 0.4 : 0, ...(f < 232 ? runArms(1.3) : f >= WALK + 6 ? walkPose(f + 5) : {}),
          face: f >= CATCH + 18 ? {eyes: 'happy', mouth: 'grin'} : f >= TW ? {eyes: 'wide', brow: 0.6, mouth: 'o'} : f >= 232 && !broOff ? {eyes: 'x', mouth: 'o'} : {eyes: 'happy', mouth: 'grin'},
          ...(f >= 440 ? {armR: [0.42, 0.95, -0.1] as V3} : {})}} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[
        {label: 'THEIR KM RUN', value: f < TW + 16 ? runKm.toLocaleString('en-GB') : 'FIRED', x: 290, color: f >= TW ? '#FF5A5A' : undefined, glitch: kk(f, TW, TW + 16, (x) => x), crack: kk(f, TW + 60, TW + 100, (x) => clamp01(x)) * 0.5},
        {label: 'OUR KM MOVED', value: ourKm.toFixed(2), x: 790, color: off ? LIME : undefined}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 86, to: 200, who: () => [Y[0], Y[1] - 0.05, Y[2] - 0.45], text: 'YOU'}, {from: 86, to: 200, who: () => [B[0], B[1] - 0.05, B[2] - 0.45], text: 'BRO', color: LIME}]}
        bubbles={[
          {from: 8, to: 80, who: at(hookPick[0] ?? 40), text: 'ALMOST THERE!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: SAY1, to: SAY2, who: () => [B[0], B[1] + 1.5, B[2]], text: 'GRIND NEVER STOPS!'},
          {from: SAY2, to: SAY3, who: () => [Y[0], Y[1] + 1.5, Y[2]], text: "WE HAVEN'T MOVED."},
          {from: SAY3, to: SAY4, who: () => [B[0], B[1] + 1.5, B[2]], text: "PROMOTION'S RIGHT THERE!"},
          {from: SAY4, to: OFF - 2, who: () => [Y[0], Y[1] + 1.5, Y[2]], text: "IT'S ON A STICK."},
          {from: 220, to: 246, who: () => [Y[0], Y[1] + 1.45, Y[2]], text: 'COMING?'},
          {from: 286, to: 318, who: () => [Y[0], 1.45, Y[2]], text: 'WALKING FEELS WEIRD.'},
          {from: 300, to: 340, who: at(picksT[0] ?? 30), text: 'QUITTERS!!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 322, to: 356, who: () => [B[0], 1.45, B[2]], text: "WE'RE... GOING PLACES?"},
          {from: 380, to: 420, who: at(picksF[0] ?? 10, 0.9), text: 'NOOO!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 388, to: 420, who: at(picksF[1] ?? 60, 0.9), text: 'I WAS LOYAL!!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 396, to: 420, who: at(picksF[2] ?? 120, 0.9), text: 'MY PROMOTION!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 444, to: 480, who: () => [B[0], 1.5, B[2]], text: 'FREE PROMOTION.'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B09_SFX: [number, string][] = [[0, 'amb_city'], [0, 'rain'], [0, 'treadmill'], [8, 'react'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [SAY4, 'bubble'], [OFF, 'hop'], [OFF + 14, 'land'], [220, 'bubble'],
  [232, 'slip'], [BROOFF, 'hop'], [BROOFF + 16, 'land'], [WALK, 'steps'], [286, 'bubble'], [300, 'react'], [322, 'bubble'], [TW, 'alarm'], [TW + 2, 'whip'], [TW + 4, 'glitch'], [TW + 10, 'motor_rev'], [TW + 30, 'crowd_scream'],
  [380, 'react'], [388, 'react'], [FLY, 'whoosh'], [396, 'react'], [CATCH, 'land'], [TW + 60, 'ui_crack'], [444, 'bubble'], [482, 'whoosh'], [END, 'end_hit']];
export const B09_META = {dur: DUR, title: 'Everyone chased the promotion. We stepped off the treadmill.', end: SPEC.end};
