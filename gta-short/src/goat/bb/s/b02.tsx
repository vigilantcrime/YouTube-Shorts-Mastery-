/* B02 · SELL THE SHOVELS — desert gold rush at golden hour. 148 people digging, gold found: 0.
   Bro: "Nah. We sell." A stall pops up, a queue to the horizon, a mountain of coins. WIN by supplying the rush. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Burst3, Counters, Crowd, EndCard, Frame, Inst, M, Overlay2D, Scene3, Shot, Sign, Sun, V3, Vignette, YOU, assertViral, camAt, clamp01, faceTo, kk, lerp, lv, money, outBack, pickOnScreen, rnd, textTex, toWorld, useBBFonts, walkPose} from '../kit';

const DUR = 570, SAY1 = 92, SAY2 = 120, SAY3 = 146, MOVE = 176, BUILD = 196, SELL0 = 240, HIKE = 330, TW = 360, PILE = 430, END = 486;
const STALL: V3 = [2.6, 0, 2.4];
const QPTS: V3[] = [[3.1, 0, 1.35], [4.4, 0, 1.1], [5.6, 0, 0], [6.2, 0, -2.5], [5.0, 0, -5.5], [7.5, 0, -9], [4, 0, -14], [8, 0, -20], [0, 0, -28], [6, 0, -36], [-6, 0, -44]];
const qCurve = new THREE.CatmullRomCurve3(QPTS.map((p) => new THREE.Vector3(...p)));
const QLEN = qCurve.getLength(), GAP = 0.55, QN = 250;
const sold = (f: number) => (f < SELL0 ? 0 : (Math.min(f, TW) - SELL0) / 5 + Math.max(0, f - TW) / 1.5);
const cash = (f: number) => { const s = sold(f); const a = Math.min(s, sold(HIKE)); return a * 20 + (s - a) * 50; };
const diggers = Array.from({length: 120}).map((_, i) => { const gx = i % 12, gz = Math.floor(i / 12); let x = -8.2 + gx * 1.5 + (rnd(i) - 0.5) * 0.6; if (Math.abs(x) < 0.9) x += x < 0 ? -0.9 : 0.9; return {p: [x, 0, -2.4 - gz * 1.35 + (rnd(i + 3) - 0.5) * 0.5] as V3, ry: rnd(i * 7) * Math.PI * 2}; });
const queueAt = (k: number, f: number) => {
  const slot = k - sold(f) + Math.max(0, (SELL0 - f) * 3.2);
  if (slot < 0) { const w = -slot; return {p: [3.1 + w * 0.45, 0, 1.55 + w * 0.1] as V3, ry: Math.atan2(0.45, 0.1), vis: w < 20, walk: true}; }
  const t = (slot * GAP) / QLEN; if (t > 1) return {p: [0, 0, 0] as V3, ry: 0, vis: false, walk: false};
  const p = qCurve.getPoint(t), d = qCurve.getTangent(t); const moving = f < SELL0 + 4 || (f >= SELL0 && slot < 40);
  return {p: [p.x, 0, p.z] as V3, ry: Math.atan2(-d.x, -d.z), vis: true, walk: moving};
};
const youP = (f: number): V3 => lv([-0.95, 0, 3.0], [2.15, 0, 3.05], kk(f, MOVE, BUILD + 6));
const broP = (f: number): V3 => lv([-0.25, 0, 3.0], [3.05, 0, 3.05], kk(f, MOVE + 4, BUILD + 10));
const shots: Shot[] = [
  {t: 0, pos: [0, 0.55, -13.5], look: [0, 0.6, -4], fov: 46, kind: 'low'},
  {t: 84, pos: [0, 0.75, -2.6], look: [-0.6, 0.8, 3], fov: 42, kind: 'low'},
  {t: 96, pos: [-2.9, 1.3, -0.9], look: [-0.6, 0.8, 3], fov: 40, kind: 'dolly'},
  {t: 172, pos: [1.0, 1.35, -1.2], look: [-0.5, 0.8, 3], fov: 40, kind: 'dolly'},
  {t: 186, pos: [-0.6, 2.3, -1.2], look: [2.6, 0.9, 2.6], fov: 42, kind: 'orbit'},
  {t: 214, pos: [1.0, 2.0, -1.4], look: [2.6, 0.9, 2.6], fov: 42, kind: 'orbit'},
  {t: 240, pos: [0.4, 3.4, -2.2], look: [2.5, 0.8, 2.5], fov: 42, kind: 'orbit'},
  {t: 268, pos: [-2.4, 2.4, 0.7], look: [2.8, 0.8, 2.5], fov: 40, kind: 'side'},
  {t: 296, pos: [1.7, 1.25, -1.2], look: [2.6, 0.9, 2.9], fov: 38, kind: 'close'},
  {t: TW - 2, pos: [1.9, 1.15, -0.9], look: [2.6, 0.85, 2.9], fov: 38, kind: 'close'},
  {t: TW + 4, pos: [-4, 6, 6], look: [2, 0, -6], fov: 50, kind: 'crane'},
  {t: PILE - 6, pos: [-9, 30, 12], look: [2, 0, -14], fov: 50, kind: 'crane'},
  {t: PILE, pos: [7.4, 2.2, 6.0], look: [4.6, 1.4, 3.3], fov: 42, kind: 'whip'},
  {t: DUR, pos: [8.0, 2.8, 6.6], look: [4.6, 1.5, 3.3], fov: 42, kind: 'whip'},
];
export const SPEC = assertViral({
  id: 'b02_shovels', dur: DUR, world: 'desert gold rush at golden hour', ending: 'they never dig and own the rush',
  hook: {counters: true, motionFrom0: true, question: '148 diggers, 0 gold?'}, duo: {you: true, bro: true}, bubbles: 6, shots,
  twistAt: TW, uiBreak: true, crowdReact: 3, end: {line: 'IN A GOLD RUSH,\nSELL SHOVELS.', cta: 'TAG YOUR BUSINESS PARTNER.', at: END},
});

const Shovel: React.FC<{p: V3; ry?: number; rz?: number; rx?: number; s?: number}> = ({p, ry = 0, rz = 0, rx = 0, s = 1}) => (
  <group position={p} rotation={[rx, ry, rz]} scale={[s, s, s]}>
    <mesh position={[0, 0.3, 0]} castShadow><cylinderGeometry args={[0.022, 0.022, 0.62, 10]} /><M c="#8A5A2E" r={0.7} /></mesh>
    <mesh position={[0, 0.64, 0]} castShadow><boxGeometry args={[0.12, 0.03, 0.03]} /><M c="#8A5A2E" /></mesh>
    <mesh position={[0, -0.06, 0]} scale={[1, 1.25, 0.3]} castShadow><sphereGeometry args={[0.09, 14, 10]} /><M c="#B9BDC4" r={0.3} m={0.7} /></mesh>
  </group>
);
const stripes = () => textTex('stall-stripes', 512, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#F4F1E8' : '#C9EE2C'; g.fillRect(i * 64, 0, 64, 128); } });
const Stall: React.FC<{f: number}> = ({f}) => {
  const k = outBack(kk(f, BUILD, BUILD + 16, (x) => clamp01(x))); if (f < BUILD) return null;
  return (
    <group position={STALL} scale={[1, Math.max(0.001, k), 1]}>
      <mesh position={[0, 0.27, 0]} castShadow receiveShadow><boxGeometry args={[1.9, 0.54, 0.7]} /><M c="#9A6232" r={0.8} /></mesh>
      {[[-0.92, -0.32], [0.92, -0.32], [-0.92, 0.6], [0.92, 0.6]].map(([x, z], i) => <mesh key={i} position={[x, 0.85, z]} castShadow><cylinderGeometry args={[0.035, 0.035, 1.7, 8]} /><M c="#6E4524" /></mesh>)}
      <mesh position={[0, 1.72, 0.14]} rotation={[0.18, 0, 0]} castShadow><boxGeometry args={[2.1, 0.05, 1.25]} /><meshStandardMaterial map={stripes()} roughness={0.7} /></mesh>
      <Sign text={f < HIKE ? 'SHOVELS £20' : 'SHOVELS £50'} p={[0, 1.42, -0.45]} w={1.7} h={0.36} ry={Math.PI} bg="#141414" fg={f < HIKE ? '#F4F1E8' : '#D4FF1E'} />
      {[-0.7, -0.35, 0, 0.35, 0.7].map((x, i) => <Shovel key={i} p={[x, 0.35, -0.42]} rx={-0.25} rz={(i - 2) * 0.05} />)}
    </group>
  );
};
const Mesas: React.FC = () => <group>{Array.from({length: 11}).map((_, i) => { const a = (i / 11) * Math.PI * 2 + 0.3, r = 34 + rnd(i) * 12; const h = 4 + rnd(i + 4) * 6, w = 3 + rnd(i + 8) * 4;
  return <group key={i} position={[Math.sin(a) * r, 0, Math.cos(a) * r - 8]}><mesh position={[0, h / 2, 0]} castShadow><cylinderGeometry args={[w * 0.8, w, h, 7]} /><M c="#C0643A" r={0.9} /></mesh><mesh position={[0, h + 0.15, 0]}><cylinderGeometry args={[w * 0.82, w * 0.8, 0.3, 7]} /><M c="#D98A55" r={0.9} /></mesh></group>; })}</group>;

export const B02: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame();
  const holeGeo = useMemo(() => () => new THREE.CircleGeometry(0.34, 20).rotateX(-Math.PI / 2), []);
  const moundGeo = useMemo(() => () => new THREE.SphereGeometry(0.34, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), []);
  const coinGeo = useMemo(() => () => new THREE.CylinderGeometry(0.09, 0.09, 0.025, 18), []);
  if (!ok) return null;
  const c = camAt(f, shots, [[TW, 10, 0.18]], new Set([TW + 4, PILE]));
  const dig = diggers.map((d, i) => { const ph = Math.max(0, Math.sin(f * 0.19 + i * 1.7)); return {p: d.p, ry: d.ry, lean: 0.38 * ph, bob: -0.03 * ph}; });
  const q = Array.from({length: QN}).map((_, k) => queueAt(k, f));
  const qm = q.filter((m) => m.vis).map((m, i) => ({p: m.p, ry: m.ry, ...(m.walk ? walkPose(f + i * 11) : {})}));
  const you = youP(f), bro = broP(f);
  const talk = f < MOVE; const atStall = f > BUILD + 10;
  const youRy = talk ? Math.PI + 0.25 : atStall ? Math.PI : faceTo(you, [2.15, 0, 3.05]);
  const broRy = talk ? Math.PI - 0.25 : atStall ? Math.PI : faceTo(bro, [3.05, 0, 3.05]);
  const pileN = Math.min(1, sold(f) / 105); const pileH = 0.05 + pileN * 1.35, pileR = 0.25 + pileN * 0.95; const PILEP: V3 = [4.7, 0, 3.5];
  const broOnPile = f >= PILE + 6;
  const broPos: V3 = broOnPile ? [PILEP[0] - 0.05, pileH * 0.86, PILEP[2] - 0.2] : bro;
  const holding = f >= SAY3 && f < MOVE + 6; const hand = toWorld(bro, broRy, [0.34, 1.02, 0.12]);
  const coins = Array.from({length: 10}).map((_, j) => { const n = Math.floor(sold(f)) - j; if (n < 1) return null; const t0 = SELL0 + (n <= sold(TW) ? n * 5 : (TW - SELL0) + (n - sold(TW)) * 1.5); const k = clamp01((f - t0) / 9); if (k >= 1) return null;
    const a: V3 = [3.1, 0.95, 1.5], b: V3 = [PILEP[0], pileH + 0.1, PILEP[2]]; const p = lv(a, b, k); return {p: [p[0], p[1] + Math.sin(k * Math.PI) * 0.7, p[2]] as V3, r: [k * 9, 0, k * 4] as V3}; }).filter(Boolean) as {p: V3; r: V3}[];
  const pileCoins = Array.from({length: Math.floor(pileN * 60)}).map((_, i) => { const a = rnd(i) * Math.PI * 2, rr = Math.sqrt(rnd(i + 5)) * pileR * 0.9; const h = pileH * (1 - rr / pileR) + 0.02;
    return {p: [PILEP[0] + Math.cos(a) * rr, h, PILEP[2] + Math.sin(a) * rr] as V3, r: [rnd(i + 2) * 0.8, 0, rnd(i + 3) * 0.8] as V3}; });
  const dirt = Array.from({length: 26}).map((_, i) => { const d = diggers[(i * 37) % 120]; const per = 22 + (i % 5) * 3; const k = ((f + i * 9) % per) / per; if (k > 0.6) return null; const t = k / 0.6;
    return {p: [d.p[0] + Math.sin(d.ry) * (0.3 + t * 0.9), 0.15 + Math.sin(t * Math.PI) * 0.9, d.p[2] + Math.cos(d.ry) * (0.3 + t * 0.9)] as V3, s: 0.8 + rnd(i) * 0.6}; }).filter(Boolean) as {p: V3; s: number}[];
  const picks = pickOnScreen(camAt(TW + 30, shots), q.map((m) => (m.vis ? m.p : [999, 0, 999] as V3)), 3, [160, 600, 920, 1450]);
  const reactAt = (k: number): V3 => { const m = queueAt(k, f); return [m.p[0], 1.45, m.p[2]]; };
  const goldCrack = kk(f, TW + 2, TW + 34, (x) => clamp01(x));
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#F2A35E" fog={['#F2A35E', 24, 72]} env={0.35} exp={1.0}>
        <ambientLight intensity={0.5} color="#FFD7AE" />
        <Sun pos={[-16, 7.5, -7]} i={3.1} c="#FFC88E" size={32} target={[1, 0, -4]} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[220, 220]} /><M c="#E2B074" r={0.95} /></mesh>
        {[[-14, -18, 9], [16, -24, 11], [-20, 6, 8], [18, 10, 7]].map(([x, z, r], i) => <mesh key={i} position={[x, -r * 0.75, z]} receiveShadow><sphereGeometry args={[r, 32, 16]} /><M c="#DCA86C" r={0.95} /></mesh>)}
        <Mesas />
        <Sign text="GOLD HERE!!" p={[-5.2, 2.1, -16]} w={3.6} h={1.1} bg="#7A4A22" fg="#FFD84A" />
        {[-6.8, -3.6].map((x) => <mesh key={x} position={[x, 0.9, -16.05]} castShadow><cylinderGeometry args={[0.07, 0.07, 1.8, 8]} /><M c="#5C3A1C" /></mesh>)}
        <Inst id="holes" geo={holeGeo} c="#3A2412" items={diggers.map((d) => ({p: [d.p[0] + Math.sin(d.ry) * 0.5, 0.012, d.p[2] + Math.cos(d.ry) * 0.5] as V3}))} shadow={false} r={1} />
        <Inst id="mounds" geo={moundGeo} c="#B8814B" items={diggers.map((d, i) => ({p: [d.p[0] - Math.cos(d.ry) * 0.55, 0, d.p[2] + Math.sin(d.ry) * 0.55] as V3, s: [1, 0.5 + 0.5 * clamp01(f / 400 + rnd(i) * 0.3), 1] as V3}))} r={0.95} />
        <Inst id="dirt" geo={() => new THREE.IcosahedronGeometry(0.06, 0)} c="#9C6A3A" items={dirt.map((d) => ({p: d.p, s: d.s}))} max={40} />
        <Crowd members={dig} color="#2A2522" />
        <Crowd members={qm} color="#3B2F2A" />
        <Stall f={f} />
        {f >= BUILD && <Inst id="pile" geo={coinGeo} c="#F2C230" items={pileCoins} max={80} r={0.25} m={0.85} />}
        {f >= SELL0 && <mesh position={[PILEP[0], pileH / 2, PILEP[2]]} castShadow receiveShadow><coneGeometry args={[pileR, pileH, 40]} /><M c="#E9B523" r={0.3} m={0.8} /></mesh>}
        <Inst id="flycoins" geo={coinGeo} c="#FFD84A" items={coins} max={12} r={0.2} m={0.9} e={0.15} />
        <Bean look={YOU} pose={{p: you, ry: youRy, ...(f >= MOVE && f < BUILD + 6 ? walkPose(f) : {}), look: f > SAY3 && f < MOVE ? 0.35 : 0,
          face: f > PILE ? {eyes: 'happy', mouth: 'grin'} : f > 300 ? {eyes: 'wide', brow: 0.6, mouth: 'o'} : f > SAY2 && f < SAY3 ? {eyes: 'open', brow: 0.5, mouth: 'o'} : {eyes: 'open', brow: 0.1},
          armL: f > PILE ? [-0.42, 1.0, 0.05] : undefined, armR: f > PILE ? [0.42, 1.0, 0.05] : f > SELL0 && f < TW ? [0.32, 0.62, 0.38] : undefined}} />
        <Bean look={BRO} pose={{p: broPos, ry: broOnPile ? 1.0 : broRy, ...(f >= MOVE && f < BUILD + 10 ? walkPose(f + 4) : {}), lean: broOnPile ? -0.35 : 0,
          face: f > SAY1 ? {eyes: 'happy', mouth: 'grin'} : {eyes: 'open', brow: -0.3},
          armR: holding ? [0.34, 1.02, 0.12] : broOnPile ? [0.4, 0.55, -0.3] : f > SELL0 && f < TW ? [0.3, 0.66, 0.4] : undefined, armL: broOnPile ? [-0.42, 0.95, 0.05] : f > HIKE - 12 && f < HIKE + 20 ? [-0.25, 1.1, 0.25] : undefined}} />
        {holding && <Shovel p={[hand[0], hand[1] - 0.25, hand[2]]} rz={0.15} s={1.1} />}
        <Burst3 f={f} t0={PILE + 6} at={[PILEP[0], pileH, PILEP[2]]} n={40} c={['#FFD84A', '#F2C230', '#FFFFFF']} speed={0.05} up={0.16} g={0.009} dur={50} box size={0.1} />
        <Burst3 f={f} t0={HIKE} at={[2.6, 1.6, 1.9]} n={24} c={['#D4FF1E', '#FFFFFF']} speed={0.05} up={0.08} g={0.004} dur={30} seed={4} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[{label: 'GOLD FOUND', value: '0', x: 290, color: f > TW ? '#FF6A5A' : undefined, crack: goldCrack}, {label: 'SHOVEL MONEY', value: money(cash(f)), x: 790, color: f >= SELL0 ? '#D4FF1E' : undefined}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 84, to: TW, who: () => [you[0], -0.05, you[2] - 0.45], text: 'YOU'}, {from: 84, to: TW, who: () => [broPos[0], broPos[1] - 0.05, broPos[2] - 0.45], text: 'BRO', color: '#D4FF1E'}]}
        bubbles={[
          {from: SAY1, to: SAY2, who: () => [bro[0], 1.5, bro[2]], text: "EVERYONE'S DIGGING."},
          {from: SAY2, to: SAY3, who: () => [you[0], 1.5, you[2]], text: 'SO WE DIG?'},
          {from: SAY3, to: MOVE + 4, who: () => [bro[0], 1.5, bro[2]], text: 'NAH. WE SELL.'},
          {from: 252, to: 290, who: () => reactAt(1), text: 'NEED A SHOVEL!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 300, to: HIKE, who: () => [you[0], 1.45, you[2]], text: "...IT'S WORKING?"},
          {from: HIKE - 10, to: TW, who: () => [bro[0], 1.45, bro[2]], text: 'RAISE THE PRICE.'},
          {from: TW + 14, to: PILE - 4, who: () => reactAt(picks[0] ?? 20), text: 'TAKE MY MONEY.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 28, to: PILE - 4, who: () => reactAt(picks[1] ?? 60), text: 'TWO PLEASE.', color: '#2A2B30', ink: '#F2F2F2'},
          {from: TW + 42, to: PILE - 4, who: () => reactAt(picks[2] ?? 110), text: 'HOW MUCH FOR THE TENT?', color: '#2A2B30', ink: '#F2F2F2'},
          {from: PILE + 16, to: END, who: () => [broPos[0], broPos[1] + 1.45, broPos[2]], text: 'EASY MONEY.'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B02_SFX: [number, string][] = [[0, 'amb_desert'], [0, 'digging'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [SAY3 + 2, 'shing'], [MOVE, 'steps'], [BUILD, 'pop_big'], [BUILD + 6, 'wood'],
  [SELL0 - 30, 'crowd_rush'], ...Array.from({length: 24}).map((_, i) => [SELL0 + i * 5, 'coin'] as [number, string]), [252, 'react'], [300, 'bubble'], [HIKE - 10, 'bubble'], [HIKE, 'sign_flip'],
  [TW, 'reveal'], [TW + 2, 'ui_crack'], ...Array.from({length: 40}).map((_, i) => [TW + 4 + i * 1.5, 'coin_fast'] as [number, string]), [TW + 14, 'react'], [TW + 28, 'react'], [TW + 42, 'react'], [PILE, 'whip'], [PILE + 6, 'coin_burst'], [PILE + 16, 'bubble'], [END, 'end_hit']];
export const B02_META = {dur: DUR, title: 'Everyone dug for gold. Bro sold the shovels.', end: SPEC.end};
