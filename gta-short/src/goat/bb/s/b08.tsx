/* B08 · THE MAZE — a hedge maze at midday. Hundreds march in closed rings following EXIT signs that only point round the loop.
   You asks who wrote the rules, climbs a crate and walks out over the top of the hedges. The board at the gate: MAZE RULES — blank. */
import React, {useMemo} from 'react';
import {useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {BRO, Bean, Box, Counters, Crowd, EndCard, Frame, Inst, LIME, M, Overlay2D, Scene3, Shot, Sign, Sun, V3, Vignette, YOU, assertViral, camAt, clamp01, ease, kk, lerp, lv, pickOnScreen, rnd, textTex, useBBFonts, walkPose} from '../kit';

const DUR = 600, SAY1 = 90, SAY2 = 118, SAY3 = 146, SAY4 = 172, TW = 350, END = 490;
const RINGS = [3.6, 6.4, 9.2, 12.0], HT = 1.8, TH = 0.9;
const LANES = [{h: 5.0, dir: 1}, {h: 7.8, dir: -1}, {h: 10.6, dir: 1}];
const BOARD: V3 = [3.4, 1.5, 15.2];

/* a point on a closed square loop of half-size h (corners (h,h) → (-h,h) → (-h,-h) → (h,-h)) and its heading */
const sq = (h: number, t: number): [V3, number] => {
  const u = (((t % 1) + 1) % 1) * 4; const s = Math.floor(u) % 4, k = u - Math.floor(u);
  const C: [number, number][] = [[h, h], [-h, h], [-h, -h], [h, -h]]; const a = C[s], b = C[(s + 1) % 4];
  return [[lerp(a[0], b[0], k), 0, lerp(a[1], b[1], k)], Math.atan2(b[0] - a[0], b[1] - a[1])];
};
const walkers = LANES.flatMap((L, li) => [-0.42, 0.42].flatMap((off) => {
  const n = Math.floor((8 * (L.h + off)) / 1.15);
  return Array.from({length: n}).map((_, j) => ({h: L.h + off, dir: L.dir, ph: j / n + (off > 0 ? 0.5 / n : 0) + (rnd(li * 1000 + j + (off > 0 ? 500 : 0)) - 0.5) * 0.004, sp: 0.072 * (0.94 + rnd(j * 7 + li) * 0.12)}));
}));
const walkerAt = (i: number, f: number) => { const w = walkers[i]; const [p, hd] = sq(w.h, w.ph + (w.dir * f * w.sp) / (8 * w.h)); return {p, ry: w.dir > 0 ? hd : hd + Math.PI}; };

/* hop path: legs of [t0, t1, to, arc] — arc 0 walks (eased), arc > 0 jumps (linear across, sine up) */
type Leg = [number, number, V3, number];
const hop = (f: number, start: V3, legs: Leg[]): {p: V3; air: boolean; land: number; walking: boolean} => {
  let p = start, land = 1e9;
  for (const [a, b, to, arc] of legs) {
    if (f < a) return {p, air: false, land: f - land, walking: false};
    if (f < b) { const k = (f - a) / (b - a); if (!arc) return {p: lv(p, to, ease(k)), air: false, land: 1e9, walking: true}; const q = lv(p, to, k); return {p: [q[0], lerp(p[1], to[1], k) + Math.sin(k * Math.PI) * arc, q[2]], air: true, land: 1e9, walking: false}; }
    p = to; land = b;
  }
  return {p, air: false, land: f - land, walking: false};
};
const route = (x: number, lag: number, away: V3): Leg[] => [
  [196 + lag, 214 + lag, [x, 0, 2.05], 0], [218 + lag, 228 + lag, [x, 0.9, 2.6], 0.45], [234 + lag, 246 + lag, [x, HT, 3.6], 0.5],
  [258 + lag, 276 + lag, [x, HT, 6.4], 1.3], [286 + lag, 304 + lag, [x, HT, 9.2], 1.3], [314 + lag, 332 + lag, [x, HT, 12.0], 1.3],
  [338 + lag, 350 + lag, [x, 0, 13.9], 0.6], [412 + lag * 0.5, 520, away, 0],
];
const youAt = (f: number) => hop(f, [-0.45, 0, 0.2], route(-0.3, 0, [-7.5, 0, 16.4]));
const broAt = (f: number) => hop(f, [0.45, 0, 0.2], route(0.4, 16, [-6.6, 0, 17.1]));

const shots: Shot[] = [
  {t: 0, pos: [0, 54, 0.9], look: [0, 0, 0], fov: 46, roll: 0, kind: 'topdown'},
  {t: 84, pos: [0, 23, 0.5], look: [0, 0, 0], fov: 46, roll: 0.75, kind: 'topdown'},
  {t: 86, pos: [0.7, 0.3, 3.1], look: [0, 1.2, -0.6], fov: 54, kind: 'low'},
  {t: 144, pos: [0.45, 0.34, 2.8], look: [0, 1.25, -0.6], fov: 54, kind: 'low'},
  {t: 146, pos: [-0.95, 1.05, 1.75], look: [-0.38, 0.98, 0.2], fov: 36, kind: 'close'},
  {t: 196, pos: [-1.05, 1.1, 1.95], look: [-0.38, 0.95, 0.4], fov: 36, kind: 'close'},
  ...Array.from({length: 26}).map((_, k): Shot => { const t = 198 + k * 6; const a = youAt(t).p, b = broAt(t).p; const z = (a[2] + b[2]) / 2, y = (a[1] + b[1]) / 2;
    return {t, pos: [-4.4 - k * 0.01, 3.2 + y * 0.5, z - 2.4], look: [0.05, y + 0.75, z + 0.5], fov: 50, kind: 'track'}; }),
  {t: TW, pos: [-3.1, 1.5, 15.2], look: [-0.4, 1.0, 13.2], fov: 42, kind: 'whip'},
  {t: TW + 8, pos: [-3.1, 1.5, 15.2], look: BOARD, fov: 42, kind: 'whip'},
  {t: TW + 12, pos: [-3.1, 1.5, 15.2], look: BOARD, fov: 42, kind: 'dolly'},
  {t: 404, pos: [0.4, 1.5, 15.2], look: BOARD, fov: 80, kind: 'dolly'},
  {t: 406, pos: [7.5, 1.8, 19.5], look: [1, 1.2, 13], fov: 50, kind: 'crane'},
  {t: END, pos: [10, 22, 27], look: [-1, 0, 4], fov: 50, kind: 'crane'},
  {t: DUR, pos: [11, 28, 30], look: [-1, 0, 2], fov: 50, kind: 'crane'},
];
export const SPEC = assertViral({
  id: 'b08_maze', dur: DUR, world: 'hedge maze at midday, closed rings', ending: 'they walk out over the walls; the rules board is blank',
  hook: {counters: true, motionFrom0: true, question: '1.2M steps and still no exit?'}, duo: {you: true, bro: true}, bubbles: 7, shots,
  twistAt: TW, uiBreak: true, crowdReact: 5, end: {line: 'THE RULES WERE\nNEVER WRITTEN DOWN.', cta: 'TAG WHO THINKS OUTSIDE THE MAZE.', at: END},
});

const Board: React.FC = () => {
  const t = textTex('b08board', 1024, 860, (g) => {
    g.fillStyle = '#F3EBD6'; g.fillRect(0, 0, 1024, 860); g.strokeStyle = '#5A3E22'; g.lineWidth = 26; g.strokeRect(13, 13, 998, 834);
    g.fillStyle = '#1C1C1C'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '128px BBSerif'; g.fillText('MAZE RULES', 512, 150);
    g.fillRect(150, 236, 724, 8); g.textAlign = 'left'; g.font = '84px BBMono';
    ['1.', '2.', '3.'].forEach((n, i) => { const y = 360 + i * 150; g.fillText(n, 150, y); g.fillStyle = '#9A8E76'; g.fillRect(270, y + 30, 600, 6); g.fillStyle = '#1C1C1C'; });
    g.textAlign = 'center'; g.font = '44px BBMono'; g.fillStyle = '#8A7E66'; g.fillText('(nobody ever wrote any)', 512, 800);
  });
  return (
    <group position={BOARD} rotation={[0, -Math.PI / 2, 0]}>
      <mesh castShadow><boxGeometry args={[2.5, 2.1, 0.1]} /><M c="#6B4A2A" r={0.9} /></mesh>
      <mesh position={[0, 0, 0.056]}><planeGeometry args={[2.4, 2.0]} /><meshStandardMaterial map={t} roughness={0.85} /></mesh>
      {[-1.0, 1.0].map((x) => <mesh key={x} position={[x, -1.05, -0.02]} castShadow><boxGeometry args={[0.14, 1.2, 0.14]} /><M c="#5A3E22" r={0.9} /></mesh>)}
    </group>
  );
};
const Hedges: React.FC = () => (
  <>
    {RINGS.map((h) => [0, 1, 2, 3].map((s) => {
      const ns = s % 2 === 0; const z = s === 0 ? h : s === 2 ? -h : 0; const x = s === 1 ? -h : s === 3 ? h : 0;
      const len = ns ? 2 * h + TH : 2 * h - TH;
      return (
        <group key={`${h}-${s}`}>
          <Box p={[x, HT / 2, z]} s={ns ? [len, HT, TH] : [TH, HT, len]} c="#2E6A2C" r={0.95} />
          <Box p={[x, HT + 0.03, z]} s={ns ? [len + 0.06, 0.06, TH + 0.06] : [TH + 0.06, 0.06, len + 0.06]} c="#4A9442" r={0.9} />
        </group>
      );
    }))}
  </>
);
/* EXIT signs on the outer wall of every corridor, arrows pointing the way the loop goes */
const signs = LANES.flatMap((L) => [0, 1, 2, 3].map((s) => {
  const N: V3 = [[0, 0, 1], [-1, 0, 0], [0, 0, -1], [1, 0, 0]][s] as V3; const mv: V3 = ([[-1, 0, 0], [0, 0, -1], [1, 0, 0], [0, 0, 1]][s] as V3).map((v) => v * L.dir) as V3;
  const right: V3 = [-N[2], 0, N[0]]; // viewer looks along +N: right = N × up
  const along: V3 = [[0.3, 0, 0], [0, 0, 0.3], [-0.3, 0, 0], [0, 0, -0.3]][s] as V3; const d = L.h + 0.93;
  return {p: [N[0] * d + along[0] * L.h, 1.2, N[2] * d + along[2] * L.h] as V3, ry: Math.atan2(-N[0], -N[2]), text: mv[0] * right[0] + mv[2] * right[2] > 0 ? 'EXIT >>' : '<< EXIT'};
}));
const chevrons = LANES.flatMap((L) => { const n = Math.floor((8 * L.h) / 2.6); return Array.from({length: n}).map((_, j) => { const [p, hd] = sq(L.h, j / n); return {p: [p[0], 0.025, p[2]] as V3, r: [0, L.dir > 0 ? hd : hd + Math.PI, 0] as V3}; }); });

export const B08: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame();
  const chevGeo = useMemo(() => () => { const s = new THREE.Shape(); s.moveTo(-0.45, 0.25); s.lineTo(0, -0.25); s.lineTo(0.45, 0.25); s.lineTo(0.45, 0.02); s.lineTo(0, -0.48); s.lineTo(-0.45, 0.02); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }, []);
  const treeGeo = useMemo(() => () => new THREE.SphereGeometry(0.9, 18, 14), []);
  if (!ok) return null;
  const c = camAt(f, shots, [], new Set([86, 146, 198, TW, 406]));
  const crowd = walkers.map((_, i) => { const w = walkerAt(i, f); return {p: w.p, ry: w.ry, ...walkPose(f + i * 3, 1.1)}; });
  const Y = youAt(f), B = broAt(f);
  const squash = (h: ReturnType<typeof hop>) => (h.land >= 0 && h.land < 7 ? 0.28 * (1 - h.land / 7) : 0);
  const outside = f >= TW;
  const faceRy = (h: ReturnType<typeof hop>, lag: number) => (f >= 412 + lag ? -Math.PI / 2 + 0.25 : f >= TW + lag - 2 ? Math.PI / 2 : 0);
  const theirSteps = Math.floor(1204330 + f * 1733);
  const ourSteps = Math.round(lerp(0, 9, kk(f, 196, 250, (x) => clamp01(x)))) + [276, 304, 332, 350].filter((t) => f >= t).length;
  const picks = pickOnScreen(camAt(450, shots), walkers.map((_, i) => walkerAt(i, 450).p), 3, [170, 560, 910, 1450]);
  const hookPick = pickOnScreen(camAt(30, shots), walkers.map((_, i) => walkerAt(i, 30).p), 1, [220, 700, 860, 1300]);
  const trackPick = pickOnScreen(camAt(290, shots), walkers.map((_, i) => walkerAt(i, 290).p), 2, [140, 700, 940, 1600]);
  const at = (i: number, dy = 1.0): (() => V3) => () => { const p = walkerAt(i, f).p; return [p[0], p[1] + dy, p[2]]; };
  const above = (h: ReturnType<typeof hop>, dy = 1.45): (() => V3) => () => [h.p[0], h.p[1] + dy, h.p[2]];
  const armsUp = (h: ReturnType<typeof hop>) => (h.air ? {armL: [-0.6, 0.85, 0] as V3, armR: [0.6, 0.85, 0] as V3} : {});
  return (
    <Frame fadeOut={kk(f, DUR - 14, DUR)}>
      <Scene3 c={c} bg="#8DCDF4" fog={['#CDEBFA', 45, 130]} env={0.45} exp={1.0}>
        <ambientLight intensity={0.75} color="#EAF4FF" />
        <Sun pos={[14, 26, 10]} i={2.7} c="#FFF3DA" size={24} target={[0, 0, 2]} />
        <directionalLight position={[-12, 8, -10]} intensity={0.45} color="#BFD8FF" />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[220, 220]} /><M c="#7DB24A" r={0.95} /></mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} receiveShadow><planeGeometry args={[25.8, 25.8]} /><M c="#DCCFAE" r={0.95} /></mesh>
        <Hedges />
        {signs.map((s, i) => <Sign key={i} text={s.text} p={s.p} w={1.25} h={0.4} ry={s.ry} bg="#C4232B" fg="#FFFFFF" glow={0.25} />)}
        <Sign text="EXIT >>" p={[0, 1.3, -3.13]} w={1.9} h={0.6} bg="#C4232B" fg="#FFFFFF" glow={0.25} />
        <Inst id="chev" geo={chevGeo} c="#FFFFFF" items={chevrons} max={80} r={0.8} shadow={false} />
        <Box p={[0.05, 0.45, 2.6]} s={[1.7, 0.9, 0.9]} c={LIME} r={0.6} />
        <Board />
        <Inst id="topiary" geo={treeGeo} c="#3C7F36" items={[[-16, 1.3, 15], [16, 1.3, 14], [-15, 1.3, -16], [15, 1.3, -15], [-21, 1.6, 2], [21, 1.6, -2], [8, 1.2, 21], [-9, 1.2, 22]].map((p, i) => ({p: p as V3, s: 1 + rnd(i) * 0.6}))} max={10} r={0.95} />
        <Inst id="trunks" geo={() => new THREE.CylinderGeometry(0.15, 0.2, 1, 8)} c="#6B4A2A" items={[[-16, 0.4, 15], [16, 0.4, 14], [-15, 0.4, -16], [15, 0.4, -15], [-21, 0.4, 2], [21, 0.4, -2], [8, 0.4, 21], [-9, 0.4, 22]].map((p) => ({p: p as V3}))} max={10} r={0.9} />
        <Crowd members={crowd} color="#2A2B30" />
        <Bean look={YOU} pose={{p: Y.p, ry: faceRy(Y, 0), squash: squash(Y), ...(Y.walking ? walkPose(f) : {}), ...armsUp(Y),
          face: outside ? {eyes: 'happy', mouth: 'smile'} : f > SAY2 && f < 196 ? {eyes: 'open', brow: -0.35, mouth: 'none'} : {eyes: 'open'},
          ...(f > SAY4 - 4 && f < 196 ? {armR: [0.35, 1.0, 0.3] as V3} : {})}} />
        <Bean look={BRO} pose={{p: B.p, ry: faceRy(B, 16), squash: squash(B), ...(B.walking ? walkPose(f + 5) : {}), ...armsUp(B),
          face: f >= 380 ? {eyes: 'wide', brow: 0.5, mouth: 'o'} : B.air ? {eyes: 'wide', mouth: 'o'} : f >= 234 && f < 256 ? {eyes: 'open', brow: 0.6, mouth: 'frown'} : {eyes: 'happy', mouth: 'grin'},
          ...(f > SAY1 - 4 && f < SAY2 ? {armR: [0.25, 1.15, -0.4] as V3} : {})}} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[
        {label: 'THEIR STEPS', value: f < TW + 16 ? `${(theirSteps / 1e6).toFixed(3)}M` : 'LOST', x: 290, color: f >= TW ? '#FF5A5A' : undefined, glitch: kk(f, TW, TW + 16, (x) => x), crack: kk(f, TW + 70, TW + 110, (x) => clamp01(x)) * 0.5},
        {label: 'OUR STEPS', value: f >= TW + 16 ? 'OUT' : `${ourSteps}`, x: 790, color: f >= TW ? LIME : undefined}]} o={1 - kk(f, END - 10, END)} />
      <Overlay2D f={f} c={c}
        tags={[{from: 86, to: 146, who: () => [Y.p[0], Y.p[1] - 0.05, Y.p[2] + 0.45], text: 'YOU'}, {from: 86, to: 146, who: () => [B.p[0], B.p[1] - 0.05, B.p[2] + 0.45], text: 'BRO', color: LIME}]}
        bubbles={[
          {from: 6, to: 78, who: at(hookPick[0] ?? 3, 1.2), text: "EXIT'S THIS WAY!", color: '#2A2B30', ink: '#F2F2F2'},
          {from: SAY1, to: SAY2, who: above(B), text: 'FOLLOW THE SIGNS!'},
          {from: SAY2, to: SAY3, who: above(Y), text: 'THEY GO IN CIRCLES.'},
          {from: SAY3, to: SAY4, who: above(B), text: 'THOSE ARE THE RULES.'},
          {from: SAY4, to: 197, who: above(Y), text: 'WHO WROTE THEM?'},
          {from: 236, to: 258, who: above(B), text: 'WE CAN\'T DO THAT!'},
          {from: 262, to: 304, who: at(trackPick[0] ?? 20, 1.3), text: 'GET DOWN!!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 300, to: 340, who: at(trackPick[1] ?? 40, 1.3), text: 'IS THAT ALLOWED??', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 374, to: 404, who: () => [BOARD[0], BOARD[1] - 1.25, BOARD[2]], text: 'NOBODY WROTE THEM.'},
          {from: 420, to: 486, who: at(picks[0] ?? 60, 1.3), text: 'LAP 48...', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 432, to: 486, who: at(picks[1] ?? 120, 1.3), text: 'WAIT. NO RULES??', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 444, to: 486, who: at(picks[2] ?? 200, 1.3), text: 'THEY CHEATED!', color: '#2A2B30', ink: '#F2F2F2'},
          {from: 412, to: 452, who: above(B), text: 'WE JUST... LEFT?'},
        ]} />
      <EndCard f={f} from={END} line={SPEC.end.line} cta={SPEC.end.cta} />
    </Frame>
  );
};
export const B08_SFX: [number, string][] = [[0, 'amb_garden'], [0, 'crowd_walk'], [6, 'react'], [SAY1, 'bubble'], [SAY2, 'bubble'], [SAY3, 'bubble'], [SAY4, 'bubble'], [198, 'steps'], [218, 'hop'], [228, 'wood'], [234, 'hop'], [236, 'bubble'],
  [258, 'hop'], [262, 'react'], [276, 'land'], [286, 'hop'], [300, 'react'], [304, 'land'], [314, 'hop'], [332, 'land'], [338, 'hop'], [TW, 'whip'], [TW + 4, 'glitch'], [TW + 12, 'dolly_zoom'], [374, 'bubble'],
  [406, 'whoosh'], [412, 'bubble'], [420, 'react'], [432, 'react'], [444, 'crowd_laugh'], [TW + 70, 'ui_crack'], [END, 'end_hit']];
export const B08_META = {dur: DUR, title: 'Everyone followed the EXIT signs. We read the rules.', end: SPEC.end};
