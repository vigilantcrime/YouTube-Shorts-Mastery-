/* B01 · THE SHORTCUT — snowy mountain. Everyone walks the long road round the frozen lake. Bro: "SHORTCUT!" Across the ice. It cracks. FAIL ending. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Burst3, Counters, Crowd, EndCard, Frame, M, Overlay2D, Ribbon, Scene3, Shot, Sun, V3, Vignette, YOU, assertViral, camAt, clamp01, kk, lerp, lv, rnd, useBBFonts, walkPose, textTex, pickOnScreen} from '../kit';

const DUR = 600, ARRIVE = 70, SAY1 = 82, SAY2 = 112, SAY3 = 142, GO = 176, ON = 186, MID = 256, CRACK0 = 280, BREAK = 332, DROP = 344, END = 480;
const ROAD: V3[] = [[2.2, 0, 13.5], [2.4, 0, 6], [4.2, 0, 1], [6.4, 0, -5], [4.8, 0, -12], [0.6, 0, -16.5], [-2.6, 0, -23]];
const roadCurve = new THREE.CatmullRomCurve3(ROAD.map((p) => new THREE.Vector3(...p)));
const LAKE: V3 = [-1.6, 0, -5.2], LR = 4.6;
const JUNC: V3 = [-1.4, 0, 3.4], ICE: V3 = [-1.8, 0, -2.6];
const crowdAt = (i: number, f: number) => {
  const t = (rnd(i) + f * 0.0011) % 1; const p = roadCurve.getPoint(t); const d = roadCurve.getTangent(t); const lane = (rnd(i * 7) - 0.5) * 1.6;
  const n = new THREE.Vector3(-d.z, 0, d.x).normalize(); return {p: [p.x + n.x * lane, 0, p.z + n.z * lane] as V3, ry: Math.atan2(d.x, d.z)};
};
const duoPos = (f: number, side: number): V3 => {
  const start: V3 = [JUNC[0] + side * 0.42 - 0.6, 0, 9];
  if (f < ARRIVE) return lv(start, [JUNC[0] + side * 0.42, 0, JUNC[2]], kk(f, 0, ARRIVE, (x) => x));
  if (f < GO) return [JUNC[0] + side * 0.42, 0, JUNC[2]];
  const slide = kk(f, GO, MID, (x) => clamp01(x)); const p = lv([JUNC[0] + side * 0.42, 0, JUNC[2]], [ICE[0] + side * 0.42, 0, ICE[2]], slide);
  if (f < DROP) return p;
  return [p[0], lerp(0, -0.95, kk(f, DROP, DROP + 10, (x) => clamp01(x) ** 2)) + (f > DROP + 10 ? Math.sin(f * 0.25 + side) * 0.05 : 0), p[2]];
};
const shots: Shot[] = [
  {t: 0, pos: [4, 21, 12], look: [0.5, 0, -3], fov: 42, kind: 'overhead'},
  {t: ARRIVE, pos: [4, 21, 12], look: [0.5, 0, -3], fov: 42, kind: 'overhead'},
  {t: 104, pos: [1.4, 2.4, -1.4], look: [-1.3, 0.75, 3.4], fov: 40, kind: 'wide'},
  {t: 160, pos: [0.9, 1.8, -2.2], look: [-1.3, 0.75, 3.4], fov: 40, kind: 'wide'},
  {t: 176, pos: [0.7, 1.7, -2.6], look: [-1.3, 0.75, 3.0], fov: 40, kind: 'wide'},
  {t: 228, pos: [0.4, 1.3, -5.6], look: [-1.5, 0.7, -0.8], fov: 40, kind: 'track'},
  {t: 262, pos: [-0.6, 1.2, -6.9], look: [-1.8, 0.8, -2.6], fov: 36, kind: 'close'},
  {t: BREAK - 2, pos: [-0.9, 1.05, -6.6], look: [-1.8, 0.65, -2.6], fov: 36, kind: 'close'},
  {t: BREAK + 18, pos: [-9.5, 11, 3.5], look: [0.6, 0, -4.2], fov: 46, kind: 'crane'},
  {t: DUR, pos: [-10.5, 12.5, 4.5], look: [0.8, 0, -4.6], fov: 46, kind: 'crane'},
];
export const SPEC = assertViral({
  id: 'b01_shortcut', dur: DUR, world: 'frozen lake, snow pines, night sky', ending: 'the shortcut collapses under them', hook: {counters: true, motionFrom0: true, question: 'why is one path empty?'}, duo: {you: true, bro: true}, bubbles: 6, shots,
  twistAt: BREAK, uiBreak: true, crowdReact: 3, end: {line: 'THE SHORTCUT IS WHY\nIT TOOK SO LONG.', cta: 'TAG THE BRO WITH THE SHORTCUTS.', at: END},
});

const crackTex = () => textTex('ice-cracks', 1024, 1024, (g) => {
  g.clearRect(0, 0, 1024, 1024); g.strokeStyle = 'rgba(30,60,90,0.9)'; g.lineWidth = 5;
  for (let k = 0; k < 14; k++) { g.beginPath(); let x = 512, y = 512; g.moveTo(x, y); const a0 = (k / 14) * Math.PI * 2; for (let s = 0; s < 9; s++) { const a = a0 + (rnd(k * 9 + s) - 0.5) * 0.9; x += Math.cos(a) * 52; y += Math.sin(a) * 52; g.lineTo(x, y); } g.stroke(); }
});
const Ice: React.FC<{f: number}> = ({f}) => {
  const shards = useMemo(() => { const out: {geo: THREE.ShapeGeometry; c: V3; ax: V3; seed: number}[] = []; const rings = [0, 1.6, 3.1, LR];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 10 + r * 4; k++) { const n = 10 + r * 4; const a0 = (k / n) * Math.PI * 2 + r * 0.3, a1 = ((k + 1) / n) * Math.PI * 2 + r * 0.3; const r0 = rings[r], r1 = rings[r + 1];
      const sh = new THREE.Shape(); sh.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); sh.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1); sh.absarc(0, 0, r1, a0, a1, false); sh.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0); if (r0 > 0) sh.absarc(0, 0, r0, a1, a0, true);
      const am = (a0 + a1) / 2, rm = (r0 + r1) / 2; out.push({geo: new THREE.ShapeGeometry(sh, 16), c: [Math.cos(am) * rm, 0, Math.sin(am) * rm], ax: [Math.sin(am), 0, -Math.cos(am)], seed: out.length}); }
    return out; }, []);
  const broken = f >= BREAK; const crack = kk(f, CRACK0, BREAK);
  return (
    <group position={LAKE}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6, 0]}><circleGeometry args={[LR + 0.2, 64]} /><M c="#0B2A40" r={0.15} /></mesh>
      {!broken ? <>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow><circleGeometry args={[LR, 96]} /><meshStandardMaterial color="#BFE4F4" roughness={0.08} metalness={0.05} /></mesh>
        {crack > 0 && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[ICE[0] - LAKE[0], 0.02, ICE[2] - LAKE[2]]}><planeGeometry args={[2.6 * crack + 0.4, 2.6 * crack + 0.4]} /><meshBasicMaterial map={crackTex()} transparent opacity={Math.min(1, crack * 1.5)} depthWrite={false} /></mesh>}
      </> : shards.map((s) => { const lf = f - BREAK; const d = Math.hypot(s.c[0] - (ICE[0] - LAKE[0]), s.c[2] - (ICE[2] - LAKE[2])); const k = clamp01((lf - d * 2) / 30);
        return <group key={s.seed} position={[0, -k * (0.35 + rnd(s.seed) * 0.5), 0]}><group position={s.c} rotation={[s.ax[0] * k * (0.12 + rnd(s.seed) * 0.25), 0, s.ax[2] * k * (0.12 + rnd(s.seed) * 0.25)]}><mesh geometry={s.geo} rotation={[-Math.PI / 2, 0, 0]} position={[-s.c[0], 0.012, -s.c[2]]} castShadow receiveShadow><meshStandardMaterial color="#C6E8F6" roughness={0.1} side={THREE.DoubleSide} /></mesh></group></group>; })}
    </group>
  );
};
const Pines: React.FC = () => <group>{Array.from({length: 40}).map((_, i) => { const a = rnd(i) * Math.PI * 2, r = 9 + rnd(i + 9) * 8.5; const p: V3 = [Math.cos(a) * r + 2, 0, Math.sin(a) * r - 6]; const s = 0.8 + rnd(i * 3) * 1.4;
  return <group key={i} position={p} scale={[s, s, s]}><mesh position={[0, 1.1, 0]} castShadow><coneGeometry args={[0.7, 1.8, 24]} /><M c="#2E3E3A" r={0.8} /></mesh><mesh position={[0, 1.7, 0]}><coneGeometry args={[0.42, 0.7, 24]} /><M c="#F2F5F8" r={0.9} /></mesh></group>; })}</group>;

export const B01: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame(); if (!ok) return null;
  const c = camAt(f, shots, [[BREAK, 12, 0.22], [DROP + 6, 8, 0.12]], new Set([BREAK + 18]));
  const fc = Math.min(f, BREAK + 8); const watch = kk(f, BREAK + 4, BREAK + 20);
  const crowd = Array.from({length: 170}).map((_, i) => { const a = crowdAt(i, fc); const toIce = Math.atan2(ICE[0] - a.p[0], ICE[2] - a.p[2]); return {p: a.p, ry: lerp(a.ry, toIce, watch), ...(watch < 1 ? walkPose(f + i * 13) : {bob: Math.abs(Math.sin(f * 0.35 + i)) * 0.06})}; });
  const you = duoPos(f, -1), bro = duoPos(f, 1);
  const walking = f < ARRIVE || (f >= GO && f < MID);
  const sliding = f >= GO + 30 && f < BREAK;
  const youPose = {p: you, ry: f < ARRIVE ? Math.PI : f < GO ? Math.PI * 0.86 : Math.PI * 1.04, ...(walking ? walkPose(f) : {}), face: f >= DROP ? {eyes: 'wide' as const, brow: 0.6, mouth: 'frown' as const} : f > 286 ? {eyes: 'wide' as const, brow: 0.7, mouth: 'o' as const} : f > SAY2 && f < GO ? {eyes: 'open' as const, brow: 0.5, mouth: 'o' as const} : {eyes: 'open' as const}, look: f > 286 && f < BREAK ? 0.3 : 0,
    armL: f >= DROP ? [-0.4, 0.95, 0.1] as V3 : undefined, armR: f >= DROP ? [0.4, 0.95, 0.1] as V3 : undefined};
  const broPose = {p: bro, ry: f < ARRIVE ? Math.PI : f < GO ? Math.PI * 1.16 : Math.PI * 0.97, ...(walking ? walkPose(f + 5) : {}), roll: sliding ? Math.sin(f * 0.2) * 0.12 : undefined,
    face: f >= DROP ? {eyes: 'x' as const, mouth: 'o' as const} : sliding ? {eyes: 'happy' as const, mouth: 'grin' as const} : f > SAY1 ? {eyes: 'happy' as const, mouth: 'grin' as const} : {eyes: 'open' as const},
    armR: f >= SAY1 && f < GO ? [0.15, 1.05, -0.5] as V3 : sliding ? [0.55, 0.75, 0] as V3 : f >= DROP ? [0.4, 1.0, 0.1] as V3 : undefined,
    armL: sliding ? [-0.55, 0.75, 0] as V3 : f >= DROP ? [-0.4, 1.0, 0.1] as V3 : undefined};
  const left = 214 + Math.floor(f * 0.12); const right = f >= ON ? 2 : 0;
  const crackK = kk(f, DROP, DROP + 30, (x) => clamp01(x)) * 0.99 + (f >= DROP ? 0.01 : 0);
  const reactAt = (i: number): V3 => { const a = crowdAt(i, fc); return [a.p[0], 1.5, a.p[2]]; };
  const picks = pickOnScreen(camAt(420, shots), Array.from({length: 170}).map((_, i) => crowdAt(i, BREAK + 8).p), 3, [200, 560, 880, 1400]);
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#0A0F1E" fog={['#0A0F1E', 30, 60]} env={0.4} exp={0.95}>
        <ambientLight intensity={0.35} color="#DDE8FF" />
        <Sun pos={[-9, 18, 10]} i={2.7} c="#FFF6EA" size={24} />
        <mesh position={[0.5, -0.5, -5]} receiveShadow><cylinderGeometry args={[19, 18.4, 1, 96]} /><M c="#DFE6EC" r={0.95} /></mesh>
        <Ribbon pts={ROAD} w={2.4} c="#BFC4CA" y={0.008} />
        <Ribbon pts={[JUNC, [-0.5, 0, 0.6], ICE]} w={0.9} c="#D9DEE3" y={0.01} />
        <Ice f={f} />
        <Pines />
        <Crowd members={crowd} color="#24252B" />
        <Bean look={YOU} pose={youPose} />
        <Bean look={BRO} pose={broPose} />
        <Burst3 f={f} t0={DROP} at={[ICE[0], 0, ICE[2]]} n={50} c={['#FFFFFF', '#BFE4F4', '#7FB7D8']} speed={0.05} up={0.14} g={0.01} dur={40} />
        <Burst3 f={f} t0={BREAK} at={[ICE[0], 0, ICE[2]]} n={30} c={'#DFF2FA'} box speed={0.09} up={0.1} g={0.012} dur={40} seed={7} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[{label: 'THE LONG WAY', value: `${left}`, x: 290}, {label: 'SHORTCUT', value: `${right}`, x: 790, color: f >= ON && f < DROP ? '#D4FF1E' : undefined, crack: crackK}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 20, to: BREAK, who: () => [you[0], -0.05, you[2] + 0.45], text: 'YOU'}, {from: 20, to: BREAK, who: () => [bro[0], -0.05, bro[2] + 0.45], text: 'BRO', color: '#D4FF1E'}]}
        bubbles={[
          {from: SAY1, to: SAY2, who: () => [bro[0], 1.5, bro[2]], text: 'SHORTCUT!'},
          {from: SAY2, to: SAY3, who: () => [you[0], 1.5, you[2]], text: 'ON THE ICE?'},
          {from: SAY3, to: GO + 6, who: () => [bro[0], 1.5, bro[2]], text: 'TRUST ME, BRO.'},
          {from: 240, to: 286, who: () => [bro[0], f > 262 ? 1.2 : 1.45, bro[2]], text: 'SO EASY!!'},
          {from: 290, to: BREAK, who: () => [you[0], 1.2, you[2]], text: '...BRO?'},
          {from: 380, to: 470, who: () => reactAt(picks[0] ?? 31), text: 'LMAO.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 398, to: 470, who: () => reactAt(picks[1] ?? 77), text: 'EVERY TIME.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 416, to: 470, who: () => reactAt(picks[2] ?? 120), text: 'CALLED IT.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 440, to: END, who: () => [bro[0], 0.75, bro[2]], text: '...WARM THOUGH.'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B01_SFX: [number, string][] = [[0, 'amb_snow'], [0, 'crowd_walk'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [ON, 'ui_tick'], [GO + 4, 'ice_step'], [240, 'bubble'], [CRACK0, 'ice_creak'], [290, 'bubble'], [BREAK, 'ice_break'], [DROP, 'splash'], [DROP + 4, 'ui_crack'], [380, 'laugh'], [398, 'react'], [416, 'react'], [440, 'bubble'], [END, 'end_hit']];
export const B01_META = {dur: DUR, title: 'Everyone took the long way. Bro found a shortcut.', end: SPEC.end};
