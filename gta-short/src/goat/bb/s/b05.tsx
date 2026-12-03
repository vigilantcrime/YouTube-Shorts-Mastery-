/* B05 · THE ROCKET — bright sky world with a GOALS cloud floating overhead. 100 people pile into the GET RICH QUICK rocket.
   You lays lime bricks, one step at a time, Bro moaning behind. The rocket loops, stalls and nose-dives. The stairs reach the cloud. SLOW-BUILD ending. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Burst3, Counters, Crowd, EndCard, Frame, Inst, M, Overlay2D, Scene3, Shot, Sign, Sun, V3, Vignette, YOU, assertViral, camAt, clamp01, kk, lerp, lv, outBack, pickOnScreen, rnd, useBBFonts, walkPose} from '../kit';

const DUR = 600, SAY1 = 86, SAY2 = 114, SAY3 = 142, BUILD0 = 150, LAUNCH = 240, TW = 330, CRASH = 380, TOP = 452, END = 488;
const AX: V3 = [-3.5, 0, -1], R = 1.5, NS = 55, STEP = 5.2;
const RP: V3 = [3.6, 0, -1.2];
const stepPos = (n: number): V3 => { const a = n * 0.42; return [AX[0] + Math.cos(a) * R, 0.11 + n * 0.22, AX[2] + Math.sin(a) * R]; };
const stepRy = (n: number) => -n * 0.42;
const built = (f: number) => clamp01((f - BUILD0) / (NS * STEP)) * NS;
const CLOUD: V3 = [AX[0], 12.2, AX[2]];
const rocketY = (f: number) => (f < LAUNCH ? 0 : f < TW ? 13 * ((f - LAUNCH) / (TW - LAUNCH)) ** 2 : f < TW + 30 ? 13 + Math.sin(((f - TW) / 30) * Math.PI) * 2.4 : Math.max(0, 13 - 13 * ((f - TW - 30) / (CRASH - TW - 30)) ** 2));
const rocketRx = (f: number) => (f < TW ? 0 : f < TW + 30 ? ((f - TW) / 30) * Math.PI * 1.1 : Math.PI);
const crowdStart = Array.from({length: 100}).map((_, i) => [6.2 + (i % 10) * 0.62 + (rnd(i) - 0.5) * 0.2, 0, 1.4 + Math.floor(i / 10) * 0.62 + (rnd(i + 3) - 0.5) * 0.2] as V3);
const boardT = (i: number) => 30 + i * 1.6 + rnd(i) * 10;
const boarder = (i: number, f: number) => { const t0 = boardT(i), t1 = t0 + 48; if (f < t0) return {p: crowdStart[i], vis: true, walk: false}; if (f > t1) return {p: RP, vis: false, walk: false};
  return {p: lv(crowdStart[i], [RP[0] + 0.9, 0, RP[2] + 1.0], kk(f, t0, t1, (x) => clamp01(x))), vis: true, walk: true}; };
const sprawl = (i: number): V3 => { const a = rnd(i * 7) * Math.PI * 2, r = 1.4 + rnd(i * 3) * 3.2; return [RP[0] + Math.cos(a) * r, 0, RP[2] + Math.sin(a) * r]; };
const onStep = (f: number, lag: number, start: V3): V3 => {
  const n = built(f) - lag; if (f < BUILD0 + 18) return start;
  if (f < BUILD0 + 44) { const q = stepPos(Math.max(0, Math.min(NS - 1, built(BUILD0 + 44) - lag))); return lv(start, [q[0], q[1] + 0.1, q[2]], kk(f, BUILD0 + 18, BUILD0 + 44)); }
  if (n < 0) return start;
  if (f >= TOP) return lag < 3 ? [CLOUD[0] + 0.45, CLOUD[1] + 0.1, CLOUD[2] + 0.5] : [CLOUD[0] - 0.35, CLOUD[1] + 0.1, CLOUD[2] + 0.35];
  const k = Math.min(NS - 1, n); const a = Math.floor(k), b = Math.min(NS - 1, a + 1); const p = lv(stepPos(a), stepPos(b), k - a); return [p[0], p[1] + 0.1, p[2]];
};
const YOU0: V3 = [-1.4, 0, 1.4], BRO0: V3 = [-2.15, 0, 1.6];
const shots: Shot[] = [
  {t: 0, pos: [11, 7.5, 17], look: [-2.8, 11.6, -1.2], fov: 52, kind: 'tilt'},
  {t: 76, pos: [11, 4.2, 17], look: [1.2, 1.6, 0.5], fov: 50, kind: 'tilt'},
  {t: 84, pos: [0.4, 1.35, 5.2], look: [-1.8, 0.85, 1.4], fov: 40, kind: 'close'},
  {t: 196, pos: [-0.2, 2.2, 5.6], look: [-2.6, 1.6, 0.6], fov: 42, kind: 'close'},
  {t: 200, pos: [RP[0] + Math.sin(0.9) * 7.5, 2.6, RP[2] + Math.cos(0.9) * 7.5], look: [RP[0], 2.4, RP[2]], fov: 44, kind: 'orbit'},
  {t: 220, pos: [RP[0] + Math.sin(0.2) * 7.2, 2.4, RP[2] + Math.cos(0.2) * 7.2], look: [RP[0], 2.4, RP[2]], fov: 44, kind: 'orbit'},
  {t: LAUNCH, pos: [RP[0] + Math.sin(-0.5) * 7.0, 2.2, RP[2] + Math.cos(-0.5) * 7.0], look: [RP[0], 2.6, RP[2]], fov: 44, kind: 'orbit'},
  {t: 285, pos: [11, 4.5, 9], look: [RP[0], 5.5, RP[2]], fov: 48, kind: 'crane'},
  {t: TW, pos: [12, 12, 10], look: [RP[0], 13, RP[2]], fov: 48, kind: 'crane'},
  {t: TW + 2, pos: [19, 10, 19], look: [1, 10, -1], fov: 52, roll: 0.16, kind: 'roll'},
  {t: CRASH + 22, pos: [16, 7, 16], look: [1.5, 3.5, -1], fov: 50, roll: -0.1, kind: 'roll'},
  {t: CRASH + 24, pos: [4.0, 11.5, 8.0], look: [AX[0], 9.6, AX[2]], fov: 44, kind: 'track'},
  {t: TOP + 6, pos: [3.6, 16.2, 7.6], look: [AX[0], 12.6, AX[2]], fov: 44, kind: 'track'},
  {t: END, pos: [3.2, 17.4, 7.2], look: [AX[0] + 1.2, 12.0, AX[2] + 0.6], fov: 46, kind: 'crane'},
  {t: DUR, pos: [4.0, 19, 8.5], look: [AX[0] + 2.5, 9, AX[2] + 1], fov: 50, kind: 'crane'},
];
export const SPEC = assertViral({
  id: 'b05_rocket', dur: DUR, world: 'bright sky, meadow launch pad, floating GOALS cloud', ending: 'the fast way crashes, the slow stairs arrive',
  hook: {counters: true, motionFrom0: true, question: 'why build stairs next to a rocket?'}, duo: {you: true, bro: true}, bubbles: 7, shots,
  twistAt: TW, uiBreak: true, crowdReact: 3, end: {line: 'QUICK IS SLOW\nWHEN YOU FALL.', cta: "TAG WHO'S STILL BUILDING.", at: END},
});

const Rocket: React.FC<{f: number}> = ({f}) => {
  const y = rocketY(f), rx = rocketRx(f); const crashed = f >= CRASH; const fly = f >= LAUNCH - 6 && f < CRASH;
  const W = <M c="#F4F1E8" r={0.35} />, Rd = <M c="#E2394B" r={0.4} />;
  return (
    <group position={crashed ? [RP[0], 0.95, RP[2]] : [RP[0], y + 6.3 * (1 - Math.cos(rx)) / 2, RP[2]]} rotation={crashed ? [0.2, 0.6, Math.PI / 2 + 0.25] : [rx, 0, f < LAUNCH && f > LAUNCH - 30 ? Math.sin(f * 2.1) * 0.01 : 0]}>
      <group position={[0, 0.6, 0]}>
        <mesh position={[0, 2.4, 0]} castShadow>{<cylinderGeometry args={[0.85, 0.95, 4.2, 40]} />}{W}</mesh>
        <mesh position={[0, 5.15, 0]} castShadow><coneGeometry args={[0.85, 1.4, 40]} />{Rd}</mesh>
        {[0, 1, 2, 3].map((k) => <mesh key={k} position={[Math.sin(k * Math.PI / 2) * 0.95, 0.7, Math.cos(k * Math.PI / 2) * 0.95]} rotation={[0, k * Math.PI / 2, 0]} castShadow><boxGeometry args={[0.08, 1.4, 0.8]} />{Rd}</mesh>)}
        {[3.4, 2.4].map((yy) => <mesh key={yy} position={[0, yy, 0.86]}><circleGeometry args={[0.22, 24]} /><M c="#7FD3FF" r={0.15} m={0.3} e={0.25} /></mesh>)}
        <Sign text="GET RICH QUICK" p={[0, 1.45, 0.97]} w={1.5} h={0.32} bg="#E2394B" fg="#FFFFFF" />
        <mesh position={[0.9, 0.55, 1.0]}><boxGeometry args={[0.02, 0.9, 0.5]} /><M c="#2A2A30" /></mesh>
        {fly && <mesh position={[0, -0.5 - Math.sin(f) * 0.15, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[0.55, 1.8 + Math.sin(f * 1.7) * 0.3, 24]} /><meshBasicMaterial color={f > TW + 20 ? '#FF6A3A' : '#FFC24A'} transparent opacity={f > TW + 10 && f % 6 < 3 ? 0.2 : 0.9} /></mesh>}
      </group>
    </group>
  );
};
const Cloud: React.FC<{p: V3; s?: number; seed?: number}> = ({p, s = 1, seed = 1}) => <group position={p} scale={[s, s * 0.7, s]}>{Array.from({length: 7}).map((_, i) => <mesh key={i} position={[(rnd(i + seed) - 0.5) * 2.6, (rnd(i * 3 + seed) - 0.3) * 0.7, (rnd(i * 5 + seed) - 0.5) * 1.8]}><sphereGeometry args={[0.7 + rnd(i * 7 + seed) * 0.6, 24, 16]} /><M c="#FFFFFF" r={0.9} /></mesh>)}</group>;

export const B05: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame();
  const brickGeo = useMemo(() => () => new THREE.BoxGeometry(0.95, 0.2, 0.48), []);
  const puffGeo = useMemo(() => () => new THREE.SphereGeometry(0.5, 14, 10), []);
  if (!ok) return null;
  const c = camAt(f, shots, [[LAUNCH, 30, 0.08], [CRASH, 20, 0.3]], new Set([84, 200, TW + 2, CRASH + 24]));
  const nb = built(f); const steps = Array.from({length: Math.ceil(nb)}).map((_, n) => { const pop = outBack(clamp01((nb - n) * 1.2)); const p = stepPos(n); return {p: [p[0], p[1] - (1 - pop) * 0.4, p[2]] as V3, r: [0, stepRy(n), 0] as V3, s: Math.max(0.01, pop)}; });
  const board = crowdStart.map((_, i) => boarder(i, f)).map((b, i) => (b.vis && f < LAUNCH ? {p: b.p, ry: b.walk ? Math.atan2(RP[0] - crowdStart[i][0], RP[2] - crowdStart[i][2]) : -1.2, ...(b.walk ? walkPose(f + i * 9) : {})} : null)).filter(Boolean) as {p: V3; ry: number}[];
  const dazed = f >= CRASH + 4 ? Array.from({length: 60}).map((_, i) => { const k = clamp01((f - CRASH - 4 - rnd(i) * 10) / 14); const p = lv([RP[0], 1.2, RP[2]], sprawl(i), k);
    return {p: [p[0], p[1] + Math.sin(k * Math.PI) * 1.4, p[2]] as V3, ry: rnd(i) * 6, lean: k >= 1 ? (i % 3 === 0 ? 0 : 1.45) : k * 4, roll: k >= 1 ? Math.sin(f * 0.15 + i) * 0.15 : 0}; }) : [];
  const trail = f >= LAUNCH ? Array.from({length: 26}).map((_, j) => { const ft = f - j * 3; if (ft < LAUNCH) return null; const y = rocketY(ft); const age = j * 3;
    return {p: [RP[0] + Math.sin(j * 1.7) * 0.25 * (age / 20), Math.max(0.3, y + (ft > TW + 30 ? 6.5 : -0.2)), RP[2] + Math.cos(j * 2.3) * 0.25 * (age / 20)] as V3, s: 0.5 + age * 0.04}; }).filter(Boolean) as {p: V3; s: number}[] : [];
  const pad = f >= LAUNCH - 4 && f < LAUNCH + 60 ? Array.from({length: 30}).map((_, i) => { const k = clamp01((f - LAUNCH + 4) / 50); const a = (i / 30) * Math.PI * 2; return {p: [RP[0] + Math.cos(a) * (1 + k * 4), 0.3 + rnd(i) * 0.4, RP[2] + Math.sin(a) * (1 + k * 4)] as V3, s: 1 + k * 1.6}; }) : [];
  const you = onStep(f, 2, YOU0), bro = onStep(f, 4.5, BRO0);
  const climbing = f >= BUILD0 + 18 && f < TOP; const nYou = Math.max(0, Math.min(NS - 1, nb - 2)), nBro = Math.max(0, Math.min(NS - 1, nb - 4.5));
  const youRy = f < BUILD0 + 18 ? (f < SAY1 - 6 ? -0.4 : -0.7) : f >= TOP ? 0.5 : stepRy(nYou) - Math.PI / 2;
  const broRy = f < BUILD0 + 18 ? (f < SAY1 - 6 ? -0.4 : 0.6) : f >= TOP ? 0.3 : stepRy(nBro) - Math.PI / 2;
  const alt = f < LAUNCH ? 0 : f < CRASH ? Math.round(rocketY(f) * 770) : 0;
  const countdown = Math.max(0, Math.ceil((LAUNCH - f) / 24));
  const picks = pickOnScreen(camAt(CRASH + 60, shots), Array.from({length: 60}).map((_, i) => sprawl(i)), 3, [160, 700, 920, 1500]);
  const reactAt = (i: number): V3 => { const p = sprawl(i); return [p[0], 1.1, p[2]]; };
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#8ED0FF" fog={['#BFE6FF', 30, 90]} env={0.55} exp={1.0}>
        <ambientLight intensity={0.6} color="#EAF6FF" />
        <Sun pos={[12, 26, 14]} i={2.6} c="#FFF6E6" size={22} target={[0, 4, -1]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><circleGeometry args={[60, 64]} /><M c="#7CC46A" r={0.95} /></mesh>
        <mesh position={[RP[0], 0.04, RP[2]]} receiveShadow><cylinderGeometry args={[2.0, 2.2, 0.12, 40]} /><M c="#8C9098" r={0.7} /></mesh>
        <mesh position={[RP[0], 0.11, RP[2]]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.5, 1.65, 40]} /><M c="#FFD84A" e={0.3} /></mesh>
        {[[-14, 9, -18, 2.2], [12, 15, -22, 2.8], [18, 6, -6, 1.8], [-18, 14, -4, 2.4], [6, 19, -30, 3.2], [-8, 5, -26, 2]].map(([x, y, z, s], i) => <Cloud key={i} p={[x, y, z]} s={s} seed={i * 11} />)}
        <Cloud p={[CLOUD[0], CLOUD[1] - 1.45, CLOUD[2]]} s={1.6} seed={77} />
        <mesh position={[CLOUD[0], CLOUD[1] - 0.05, CLOUD[2]]} receiveShadow><cylinderGeometry args={[1.9, 1.7, 0.3, 40]} /><M c="#FFFFFF" r={0.9} /></mesh>
        <Sign text="GOALS" p={[CLOUD[0], CLOUD[1] + 1.6, CLOUD[2] - 1.2]} w={2.2} h={0.75} bg="#141414" fg="#D4FF1E" glow={0.4} />
        {[-0.8, 0.8].map((x) => <mesh key={x} position={[CLOUD[0] + x, CLOUD[1] + 0.7, CLOUD[2] - 1.25]}><cylinderGeometry args={[0.04, 0.04, 1.4, 8]} /><M c="#333" /></mesh>)}
        {f >= TOP + 16 && <group position={[CLOUD[0] + 1.1, CLOUD[1], CLOUD[2] + 0.2]} scale={[1, outBack(kk(f, TOP + 16, TOP + 28, (x) => clamp01(x))), 1]}><mesh position={[0, 0.8, 0]}><cylinderGeometry args={[0.03, 0.03, 1.6, 8]} /><M c="#EEE" /></mesh><mesh position={[0.3, 1.38, 0]} rotation={[0, 0, Math.sin(f * 0.3) * 0.08]}><boxGeometry args={[0.6, 0.36, 0.02]} /><M c="#D4FF1E" e={0.2} /></mesh></group>}
        <Inst id="bricks" geo={brickGeo} c="#C9EE2C" items={steps} max={60} r={0.5} />
        <Rocket f={f} />
        <Inst id="smoke" geo={puffGeo} c="#E9ECF0" items={[...trail, ...pad]} max={64} r={0.95} shadow={false} />
        <Crowd members={board} color="#2B2D3A" />
        <Crowd members={dazed} color="#2B2D3A" />
        <Bean look={YOU} pose={{p: you, ry: youRy, ...(climbing ? walkPose(f, 0.8) : {}),
          face: f >= TOP ? {eyes: 'happy', mouth: 'grin'} : f > SAY2 && f < SAY3 ? {eyes: 'open', brow: -0.4, mouth: 'smile'} : {eyes: 'open', brow: 0.1},
          armR: climbing && f % 10 < 5 ? [0.3, 0.75, 0.42] : f >= TOP + 10 ? [0.42, 1.0, 0.05] : undefined, armL: f >= TOP + 10 ? [-0.42, 1.0, 0.05] : undefined}} />
        <Bean look={BRO} pose={{p: bro, ry: broRy, ...(climbing ? walkPose(f + 5, 0.8) : {}),
          face: f >= TOP ? {eyes: 'happy', mouth: 'grin'} : f > CRASH ? {eyes: 'wide', brow: 0.7, mouth: 'o'} : f > SAY3 ? {eyes: 'closed', brow: -0.6, mouth: 'frown'} : {eyes: 'open', mouth: 'grin'},
          armR: f > SAY1 - 4 && f < SAY2 ? [0.3, 1.05, 0.3] : f >= TOP + 16 ? [0.55, 0.9, 0.1] : undefined}} />
        <Burst3 f={f} t0={CRASH} at={[RP[0], 0.5, RP[2]]} n={80} c={['#FF8A3A', '#FFD84A', '#5A5A60', '#F4F1E8']} speed={0.12} up={0.25} g={0.012} dur={60} box size={0.14} />
        <Burst3 f={f} t0={TOP + 2} at={[CLOUD[0], CLOUD[1] + 0.6, CLOUD[2]]} n={60} c={['#D4FF1E', '#FFFFFF', '#FFD84A']} speed={0.05} up={0.12} g={0.004} dur={70} box size={0.08} seed={4} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[{label: 'ROCKET', value: f < LAUNCH ? `T-${countdown}` : `${alt.toLocaleString('en-GB')}m`, x: 290, color: f > TW ? '#FF5A5A' : undefined, glitch: kk(f, TW, TW + 40, (x) => x), crack: kk(f, CRASH, CRASH + 30, (x) => clamp01(x))},
        {label: 'STAIRS', value: `${Math.floor(nb)}`, x: 790, color: nb > 0 ? '#D4FF1E' : undefined}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 60, to: 200, who: () => [you[0], you[1] - 0.05, you[2] + 0.45], text: 'YOU'}, {from: 60, to: 200, who: () => [bro[0], bro[1] - 0.05, bro[2] + 0.45], text: 'BRO', color: '#D4FF1E'}]}
        bubbles={[
          {from: 40, to: 80, who: () => { const b = boarder(12, f); return [b.p[0], 1.45, b.p[2]]; }, text: 'SEE YA, LOSERS!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: SAY1, to: SAY2, who: () => [bro[0], bro[1] + 1.5, bro[2]], text: "ROCKET'S FASTER, BRO."},
          {from: SAY2, to: SAY3, who: () => [you[0], you[1] + 1.5, you[2]], text: "STAIRS DON'T FALL."},
          {from: SAY3, to: 186, who: () => [bro[0], bro[1] + 1.5, bro[2]], text: '...FINE.'},
          {from: 290, to: TW, who: () => [you[0], you[1] + 1.4, you[2]], text: 'STEP 30.'},
          {from: CRASH + 30, to: TOP - 6, who: () => reactAt(picks[0] ?? 3), text: 'OW.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: CRASH + 42, to: TOP - 6, who: () => reactAt(picks[1] ?? 20), text: 'MY BACK.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: CRASH + 54, to: TOP - 6, who: () => reactAt(picks[2] ?? 40), text: 'AGAIN?', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TOP + 8, to: END, who: () => [bro[0], bro[1] + 1.45, bro[2]], text: 'WE ACTUALLY MADE IT.'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B05_SFX: [number, string][] = [[0, 'amb_meadow'], [30, 'crowd_walk'], [40, 'react'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], ...Array.from({length: NS}).map((_, n) => [BUILD0 + n * STEP, 'brick'] as [number, string]),
  ...[216, 192, 168].map((t) => [t, 'beep'] as [number, string]), [LAUNCH, 'launch'], [290, 'bubble'], [TW, 'sputter'], [TW + 12, 'alarm'], [TW + 30, 'fall_whistle'], [CRASH, 'explosion'], [CRASH + 2, 'ui_crack'],
  [CRASH + 30, 'react'], [CRASH + 42, 'react'], [CRASH + 54, 'react'], [TOP, 'fanfare'], [TOP + 2, 'confetti'], [TOP + 8, 'bubble'], [TOP + 16, 'flag'], [END, 'end_hit']];
export const B05_META = {dur: DUR, title: 'Everyone took the rocket. We built stairs.', end: SPEC.end};
