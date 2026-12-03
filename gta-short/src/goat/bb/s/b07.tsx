/* B07 · THE WAVE — sunset beach. A giant wave labelled TREND and 120 surfers paddling for it.
   You spots a small lime wave nobody wants: NICHE. The TREND closes out on everyone; the duo ride theirs forever. WIPEOUT ending. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Burst3, Counters, Crowd, EndCard, Frame, Inst, M, Overlay2D, Scene3, Shot, Sign, Sun, V3, Vignette, Water, YOU, assertViral, camAt, clamp01, kk, lerp, lv, pickOnScreen, rnd, useBBFonts, walkPose} from '../kit';

const DUR = 600, SAY1 = 90, SAY2 = 118, SAY3 = 146, SAY4 = 174, PADDLE = 204, RIDE = 262, TW = 340, END = 490;
const BW: V3 = [-3, 0, -12];                 // big wave base
const NW: V3 = [9, 0, -6];                   // niche wave base
const surfers = Array.from({length: 120}).map((_, i) => ({x: -14 + (i % 30) * 0.8 + (rnd(i) - 0.5) * 0.3, z: -9.6 - Math.floor(i / 30) * 0.55 + (rnd(i + 4) - 0.5) * 0.2, start: [-14 + rnd(i * 3) * 22, 0, -1 - rnd(i * 5) * 6] as V3}));
const surferAt = (i: number, f: number) => {
  const s = surfers[i]; const base: V3 = [s.x, 0, s.z];
  if (f < 150) { const k = clamp01(f / 150 + rnd(i) * 0.1); const p = lv(s.start, base, k); return {p: [p[0], -0.32, p[2]] as V3, lean: 1.45, roll: 0, ry: Math.PI, board: true}; }
  if (f < TW) { const up = kk(f, 160 + rnd(i) * 30, 186 + rnd(i) * 30); const surge = kk(f, RIDE, TW) * 0.8; return {p: [s.x + Math.sin(f * 0.05 + i) * 0.1, lerp(-0.32, 0.18 + surge, up), s.z + surge * 0.6] as V3, lean: lerp(1.45, -0.15, up), roll: Math.sin(f * 0.12 + i) * 0.08 * up, ry: Math.PI / 2, board: true}; }
  const k = clamp01((f - TW - rnd(i) * 10) / 26); const land: V3 = [s.x + (rnd(i * 9) - 0.5) * 3, -0.42, s.z + 3 + rnd(i * 13) * 6];
  const p = lv([s.x, 1.0, s.z + 0.5], land, k); return {p: [p[0], p[1] + Math.sin(k * Math.PI) * 2.6 + (k >= 1 ? Math.sin(f * 0.13 + i) * 0.05 : 0), p[2]] as V3, lean: k * 6 + i, roll: k * 4, ry: rnd(i) * 6, board: false};
};
const duoX = (f: number, lag = 0) => (f < RIDE ? NW[0] - 1.5 : lerp(NW[0] - 1.5, NW[0] + 9.5, kk(f - lag, RIDE, DUR, (x) => clamp01(x))));
const duoPos = (f: number, side: number): V3 => {
  const beach: V3 = [6.2 + side * 0.36, 0.2, 7];
  if (f < PADDLE) return beach;
  const line: V3 = [duoX(f, side > 0 ? 6 : 0) - (side > 0 ? 1.1 : 0), 0, NW[2] + 0.55];
  if (f < RIDE) { const k = kk(f, PADDLE, RIDE - 6, (x) => clamp01(x)); const p = lv(beach, [line[0], 0, line[2] + 0.2], k); return [p[0], k > 0.1 ? -0.3 : 0.2, p[2]]; }
  return [line[0], 0.42 + Math.sin(f * 0.1 + side) * 0.05, line[2]];
};
const shots: Shot[] = [
  {t: 0, pos: [-18, 5.0, 1.5], look: [-3, 2.2, -9], fov: 52, kind: 'track'},
  {t: 84, pos: [-15, 3.4, -2.0], look: [-2, 2.4, -10], fov: 52, kind: 'track'},
  {t: 86, pos: [7.4, 1.35, 10.4], look: [6.4, 1.0, 7], fov: 40, kind: 'close'},
  {t: 198, pos: [7.9, 1.6, 11.0], look: [6.4, 1.1, 6.6], fov: 42, kind: 'close'},
  {t: 200, pos: [15, 3.2, 5], look: [2, 1.6, -8], fov: 50, kind: 'side'},
  {t: TW - 2, pos: [16, 3.6, 7.5], look: [1, 1.8, -8], fov: 50, kind: 'side'},
  {t: TW, pos: [-3, 21, -1], look: [-3, 0, -8.5], fov: 50, kind: 'overhead'},
  {t: 392, pos: [-3.5, 24, 0], look: [-3, 0, -7], fov: 50, kind: 'overhead'},
  {t: 394, pos: [duoX(394) - 2.6, 0.75, NW[2] + 3.2], look: [duoX(394) - 0.4, 0.95, NW[2] + 0.5], fov: 44, roll: 0.22, kind: 'roll'},
  {t: 450, pos: [duoX(450) - 2.2, 0.85, NW[2] + 2.9], look: [duoX(450) - 0.4, 0.95, NW[2] + 0.5], fov: 44, roll: -0.16, kind: 'roll'},
  {t: 452, pos: [duoX(452) + 6, 2.2, 6], look: [duoX(452) - 1, 0.8, NW[2]], fov: 46, kind: 'crane'},
  {t: DUR, pos: [duoX(DUR) + 7, 6.5, 9], look: [duoX(DUR) - 6, 0.4, NW[2] - 1], fov: 50, kind: 'crane'},
];
export const SPEC = assertViral({
  id: 'b07_wave', dur: DUR, world: 'sunset beach, giant curling wave', ending: 'the trend closes out on everyone, the niche rides on',
  hook: {counters: true, motionFrom0: true, question: '120 on one wave?'}, duo: {you: true, bro: true}, bubbles: 7, shots,
  twistAt: TW, uiBreak: true, crowdReact: 3, end: {line: 'CROWDED WAVES\nCLOSE OUT.', cta: 'TAG YOUR LINEUP.', at: END},
});

/* a curling wave: an open tube section, its lip curling towards the beach (+z) */
const Curl: React.FC<{p: V3; len: number; r: number; c: string; foam?: boolean; rise: number; crash: number; label?: string; f: number}> = ({p, len, r, c, rise, crash, label, f}) => {
  const geo = useMemo(() => new THREE.CylinderGeometry(r, r, len, 48, 1, true, Math.PI * 0.12, Math.PI * 1.38).rotateZ(Math.PI / 2), [r, len]);
  const back = useMemo(() => new THREE.CylinderGeometry(r * 2.2, r * 2.2, len, 32, 1, true, Math.PI * 0.5, Math.PI * 0.5).rotateZ(Math.PI / 2), [r, len]);
  const lipA = Math.PI * 0.12;
  return (
    <group position={p} scale={[1, Math.max(0.05, rise), Math.max(0.05, rise)]}>
      <group position={[0, 0, -r]} rotation={[crash * 1.25, 0, 0]}>
        <group position={[0, r, 0]}>
          <mesh geometry={geo} castShadow receiveShadow><meshStandardMaterial color={c} roughness={0.2} metalness={0.05} side={THREE.DoubleSide} transparent opacity={0.94} /></mesh>
          <mesh position={[0, Math.sin(lipA) * r, Math.cos(lipA) * r]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[r * 0.13, r * 0.13, len, 16]} /><M c="#FFFFFF" r={0.9} /></mesh>
        </group>
      </group>
      <mesh geometry={back} position={[0, -r * 0.2, -r * 1.0]} receiveShadow><meshStandardMaterial color={c} roughness={0.3} side={THREE.DoubleSide} /></mesh>
      {label && crash < 0.3 && <Sign text={label} p={[0, r * 2.15, -r * 1.0]} w={r * 1.9} h={r * 0.5} bg="#0F2A3A" fg="#FFFFFF" glow={0.6} />}
      {void f}
    </group>
  );
};
const Palm: React.FC<{p: V3; s?: number; lean?: number}> = ({p, s = 1, lean = 0.2}) => (
  <group position={p} scale={[s, s, s]} rotation={[0, 0, lean]}>
    {[0, 1, 2, 3, 4].map((k) => <mesh key={k} position={[k * k * 0.03, 0.5 + k * 0.9, 0]} rotation={[0, 0, -k * 0.06]} castShadow><cylinderGeometry args={[0.14 - k * 0.015, 0.16 - k * 0.015, 0.95, 10]} /><M c="#8A5E3A" r={0.9} /></mesh>)}
    {Array.from({length: 7}).map((_, k) => <mesh key={`l${k}`} position={[0.5, 4.6, 0]} rotation={[0, (k / 7) * Math.PI * 2, 0.9]} castShadow><coneGeometry args={[0.28, 2.0, 4]} /><M c="#3E7A3A" r={0.8} /></mesh>)}
  </group>
);

export const B07: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame();
  const boardGeo = useMemo(() => () => new THREE.CapsuleGeometry(0.12, 0.85, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.3, 1), []);
  if (!ok) return null;
  const c = camAt(f, shots, [[TW, 20, 0.3]], new Set([86, 200, TW, 394, 452]));
  const S = surfers.map((_, i) => surferAt(i, f));
  const crowd = S.map((s, i) => ({p: s.p, ry: s.ry, lean: s.lean, roll: s.roll, ...(f < 150 ? {bob: Math.sin(f * 0.2 + i) * 0.03} : {})}));
  const boards = S.filter((s) => s.board).map((s) => ({p: [s.p[0], s.p[1] - (s.lean > 1 ? 0.02 : 0.05), s.p[2]] as V3, r: [0, s.ry === Math.PI ? Math.PI / 2 : 0, 0] as V3}));
  const flying = f >= TW ? surfers.map((s, i) => { const k = clamp01((f - TW - rnd(i + 2) * 8) / 30); return {p: [s.x + (rnd(i * 4) - 0.5) * 4, -0.3 + Math.sin(k * Math.PI) * 3.4, s.z + 1 + k * 7] as V3, r: [k * 9 + i, k * 5, 0] as V3}; }) : [];
  const rise = f < 150 ? 0.75 : lerp(0.75, 1.25, kk(f, 150, TW - 10)); const crash = kk(f, TW - 4, TW + 16, (x) => clamp01(x) ** 1.6);
  const bigVis = f < TW + 40 ? 1 : 1 - kk(f, TW + 40, TW + 90);
  const you = duoPos(f, -1), bro = duoPos(f, 1); const riding = f >= RIDE;
  const onTrend = f < TW ? Math.round(120 * kk(f, 20, 190)) : 0;
  const picks = pickOnScreen(camAt(TW + 30, shots), S.map((_, i) => surferAt(i, TW + 40).p), 3, [160, 620, 920, 1500]);
  const reactAt = (i: number): V3 => { const p = surferAt(i, f).p; return [p[0], p[1] + 0.9, p[2]]; };
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#F49A7A" fog={['#F5A88A', 28, 80]} env={0.4} exp={1.0}>
        <ambientLight intensity={0.65} color="#FFD0C0" />
        <Sun pos={[-20, 9, -30]} i={2.8} c="#FFAA70" size={30} target={[0, 0, -4]} />
        <directionalLight position={[12, 10, 14]} intensity={0.7} color="#B7C6FF" />
        <mesh position={[-14, 5, -70]}><sphereGeometry args={[6, 32, 24]} /><meshBasicMaterial color="#FFE09A" fog={false} /></mesh>
        <group position={[0, -0.15, -8]}><Water f={f} size={110} seg={90} c="#2F7F98" amp={0.12} speed={1.4} r={0.35} /></group>
        <mesh position={[0, -0.1, 22]} receiveShadow><boxGeometry args={[100, 0.5, 30]} /><M c="#F0C994" r={0.95} /></mesh>
        <mesh position={[0, 0.03, 7.1]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[100, 0.5]} /><M c="#FFFFFF" r={0.9} o={0.85} /></mesh>
        {[[-9, 0.15, 11, 1.1, 0.25], [-4, 0.15, 13, 0.9, -0.2], [12, 0.15, 10, 1.2, -0.25], [17, 0.15, 13, 1.0, 0.15]].map(([x, y, z, s, l], i) => <Palm key={i} p={[x, y, z]} s={s} lean={l} />)}
        <group scale={[1, 1, 1]} visible={bigVis > 0.02}><Curl p={BW} len={30} r={3.4} c="#2B8FA8" rise={rise * bigVis} crash={crash} label="TREND" f={f} /></group>
        <Curl p={[NW[0] + 4, 0, NW[2]]} len={16} r={0.75} c="#9FE04E" rise={1} crash={0} label="NICHE" f={f} />
        <Crowd members={crowd} color="#2A2330" />
        <Inst id="boards" geo={boardGeo} c="#F4F1E8" items={boards} max={130} r={0.4} />
        <Inst id="flyboards" geo={boardGeo} c="#E8E2D2" items={flying} max={130} r={0.4} />
        <Bean look={YOU} pose={{p: you, ry: f < PADDLE ? (f > SAY1 - 8 ? 0.25 : Math.PI) : riding ? Math.PI / 2 + 0.25 : Math.PI, lean: f >= PADDLE && f < RIDE ? 1.45 : riding ? -0.12 : 0, ...(f < PADDLE && f > SAY4 ? walkPose(f) : {}),
          face: riding ? {eyes: 'happy', mouth: 'grin'} : f > SAY2 && f < SAY4 ? {eyes: 'open', brow: -0.3, mouth: 'smile'} : {eyes: 'open'},
          armL: riding ? [-0.55, 0.75, 0] : f > SAY3 - 4 && f < SAY4 ? [-0.25, 1.05, 0.35] : undefined, armR: riding ? [0.55, 0.75, 0] : undefined}} />
        <Bean look={BRO} pose={{p: bro, ry: f < PADDLE ? (f > SAY1 - 8 ? -0.25 : Math.PI) : riding ? Math.PI / 2 + 0.25 : Math.PI, lean: f >= PADDLE && f < RIDE ? 1.45 : riding ? -0.12 : 0, ...(f < PADDLE && f > SAY4 ? walkPose(f + 5) : {}),
          face: f > TW ? {eyes: 'happy', mouth: 'grin'} : riding ? {eyes: 'wide', brow: 0.5, mouth: 'o'} : f > SAY4 ? {eyes: 'open', brow: -0.6, mouth: 'frown'} : {eyes: 'happy', mouth: 'grin'},
          armL: riding ? [-0.55, 0.8, 0] : f > SAY1 && f < SAY2 ? [-0.3, 1.1, 0.2] : undefined, armR: riding ? [0.55, 0.8, 0] : f > SAY1 && f < SAY2 ? [0.3, 1.1, 0.2] : undefined}} />
        {f >= PADDLE && <Inst id="duoboards" geo={boardGeo} c="#D4FF1E" items={[you, bro].map((p) => ({p: [p[0], p[1] - 0.04, p[2]] as V3, r: [0, riding ? 0.25 : Math.PI / 2, 0] as V3}))} max={2} r={0.4} />}
        {f < PADDLE && <Inst id="beachboards" geo={boardGeo} c="#D4FF1E" items={[[5.5, 0.75, 7.2], [7.6, 0.75, 7.2]].map((p) => ({p: p as V3, r: [0, 0, Math.PI / 2 - 0.15] as V3}))} max={2} r={0.4} />}
        <Burst3 f={f} t0={TW + 2} at={[BW[0], 0.3, BW[2] + 1]} n={120} c={['#FFFFFF', '#E6FBFF', '#BFEFF7']} speed={0.16} up={0.3} g={0.012} dur={70} size={0.22} />
        <Burst3 f={f} t0={TW + 10} at={[BW[0] - 6, 0.3, BW[2] + 1.5]} n={70} c={['#FFFFFF', '#E6FBFF']} speed={0.12} up={0.24} g={0.012} dur={60} size={0.18} seed={5} />
        <Burst3 f={f} t0={TW + 10} at={[BW[0] + 7, 0.3, BW[2] + 1.5]} n={70} c={['#FFFFFF', '#E6FBFF']} speed={0.12} up={0.24} g={0.012} dur={60} size={0.18} seed={8} />
        {riding && <Burst3 f={f} t0={f - (f % 24)} at={[you[0] - 0.4, 0.2, you[2]]} n={10} c="#FFFFFF" speed={0.03} up={0.06} g={0.006} dur={24} size={0.08} seed={f % 24} />}
      </Scene3>
      <Vignette />
      <Counters f={f} items={[{label: 'ON THE TREND', value: f < TW + 20 ? `${onTrend}` : 'WIPEOUT', x: 290, color: f >= TW ? '#FF5A5A' : undefined, glitch: kk(f, TW, TW + 20, (x) => x), crack: kk(f, TW + 60, TW + 100, (x) => clamp01(x)) * 0.5},
        {label: 'OWN WAVE', value: f >= RIDE ? '2' : '0', x: 790, color: f >= RIDE ? '#D4FF1E' : undefined}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 86, to: 200, who: () => [you[0], you[1] - 0.05, you[2] + 0.45], text: 'YOU'}, {from: 86, to: 200, who: () => [bro[0], bro[1] - 0.05, bro[2] + 0.45], text: 'BRO', color: '#D4FF1E'}]}
        bubbles={[
          {from: 30, to: 76, who: () => reactAt(44), text: 'IT\'S PUMPING!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: SAY1, to: SAY2, who: () => [bro[0], 1.6, bro[2]], text: 'BIG WAVE, BRO!'},
          {from: SAY2, to: SAY3, who: () => [you[0], 1.6, you[2]], text: 'TOO CROWDED.'},
          {from: SAY3, to: SAY4, who: () => [you[0], 1.6, you[2]], text: 'TAKE THAT ONE.'},
          {from: SAY4, to: PADDLE, who: () => [bro[0], 1.6, bro[2]], text: "IT'S TINY."},
          {from: 290, to: TW, who: () => [bro[0], bro[1] + 1.45, bro[2]], text: "...OH IT'S CLEAN."},
          {from: TW + 18, to: 392, who: () => reactAt(picks[0] ?? 10), text: 'WIPEOUT!!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 28, to: 392, who: () => reactAt(picks[1] ?? 50), text: 'MY BOARD!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 38, to: 392, who: () => reactAt(picks[2] ?? 90), text: 'WHO ARE THEY??', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 410, to: 450, who: () => [you[0], you[1] + 1.45, you[2]], text: 'ALL OURS.'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B07_SFX: [number, string][] = [[0, 'amb_beach'], [0, 'surf_rumble'], [30, 'react'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [SAY4, 'bubble'], [PADDLE, 'paddle'], [RIDE, 'whoosh'], [290, 'bubble'],
  [TW - 30, 'wave_build'], [TW, 'wave_crash'], [TW + 4, 'ui_crack'], [TW + 6, 'glitch'], [TW + 18, 'react'], [TW + 28, 'react'], [TW + 38, 'react'], [394, 'whip'], [410, 'bubble'], [452, 'whoosh'], [END, 'end_hit']];
export const B07_META = {dur: DUR, title: 'Everyone chased the trend. We took the small wave.', end: SPEC.end};
