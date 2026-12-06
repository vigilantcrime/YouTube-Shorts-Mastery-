/* THE DOWN ESCALATOR: original reel in the reverse-engineered NewRich format. 150 BPM grid: 1 beat = 12 frames, 1 bar = 48.
   Timeline and every hit: see PLAN.md. 1440 frames = 48.000 s. */
import React, {useMemo} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Scene3, Cam, V3, M, Sign, Inst, Spot, project, lerp, lv, clamp01, ease, outE, inE, rnd, textTex, W, H} from '../goat/bb/kit';
import {Suit, FigS, Pose, P, STAND, pelvisY, walkP, runP, climbP, SITP, CROUCH, FALLEN, keyP, mixP, Extras, Extra, Block, D2R} from './kit';

export const NR_DUR = 1440;
const BEAT = 12;
const k01 = (f: number, a: number, b: number) => clamp01((f - a) / Math.max(1e-6, b - a));
const sm = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const oexp = (x: number) => { const t = clamp01(x); return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t); };
const hh = (f: number, a: number, sd = 0): V3 => [Math.sin(f * 0.31 + sd) * a + Math.sin(f * 0.83 + sd * 2) * a * 0.4, Math.cos(f * 0.27 + sd) * a * 0.8 + Math.sin(f * 1.1) * a * 0.25, Math.sin(f * 0.19 + sd * 3) * a * 0.5];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const kv = (f: number, ks: [number, V3][], e = sm): V3 => { if (f <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [a, A] = ks[i], [b, B] = ks[i + 1]; if (f <= b) return lv(A, B, e((f - a) / Math.max(1, b - a))); } return ks[ks.length - 1][1]; };
const kn = (f: number, ks: [number, number][], e = sm) => kv(f, ks.map(([t, n]) => [t, [n, 0, 0] as V3]), e)[0];

/* ---------------- looks ---------------- */
const YOU_L = {suit: '#3C4048', badge: '#D4FF1E', shirt: '#F4F2EC'};
const BRO_L = {suit: '#5A4A3E', badge: '#FF8A2B', shirt: '#F4F2EC'};
const LIME = '#D4FF1E';

/* ================= FACTORY (f 0–383) ================= */
const BELT_Y = 0.55, BELT_V = 0.025;                      // 0.75 m/s → one person (1.2 m) per bar under each press
const youSlot = (f: number) => BELT_V * (f - 12);          // YOU's slot on belt A; press at x=0 stamps him at f12
const PRESSES = [-24.6, -12.3, 0, 9.9, 22.2, 34.5];
const pressPhase = (X: number) => ((12 + Math.round(X / BELT_V)) % 48 + 48) % 48;
const pressDrop = (f: number, X: number) => { const t = ((f - pressPhase(X)) % 48 + 48) % 48; // 0 = impact frame
  if (t <= 2) return 1; if (t >= 42) return inE((t - 42) / 6); if (t <= 22) return 1 - sm((t - 2) / 20); return 0; };
const BELTS = [0, -5, -10, -15, -20, -25, -30, -35];

type Hero = {fig: FigS; head: V3};
const headOf = (p: V3, h = 2.05): V3 => [p[0], p[1] + h, p[2]];

const youFactory = (f: number): Hero => {
  let p: V3, ry = 0, pose: Pose = P({shL: 2, shR: 2}), face: FigS['face'] = {}, sq = 0, badgeOff = false;
  if (f < 252) { p = [youSlot(f), BELT_Y, 0];
    const t = f - 12; sq = t >= 0 && t < 6 ? 0.13 * (1 - t / 6) : 0; face = {blink: f >= 10 && f <= 16 ? 1 : 0, wide: f > 16 && f < 40 ? 0.6 : 0, brow: f > 16 && f < 40 ? -0.4 : 0, eyeY: f >= 204 ? 0.6 : 0};
    pose = P({shL: 2, shR: 2, headP: f >= 204 ? -6 : 0, lean: 1 + Math.sin(f * 0.05) * 1});
    if (f >= 236) pose = mixP(pose, CROUCH, sm(k01(f, 236, 252)) * 0.5);
  } else if (f < 264) { const t = k01(f, 252, 264); p = [6.0, lerp(BELT_Y, 0, t) + Math.sin(t * Math.PI) * 0.45, lerp(0, 1.25, t)]; pose = mixP(CROUCH, P({shL: 40, shR: 40, elL: 30, elR: 30}), Math.sin(t * Math.PI)); ry = 0;
  } else if (f < 312) { p = [6.0, 0, 1.25]; pose = keyP(f, [[264, CROUCH], [274, STAND], [312, STAND]]); ry = kn(f, [[280, 0], [296, Math.PI / 2]]); face = {brow: 0.3};
  } else if (f < 352) { const t = k01(f, 312, 352); p = [lerp(6.0, 8.5, t), 0, 1.25]; ry = Math.PI / 2; pose = walkP((f - 312) / 26); face = {brow: 0.3};
  } else { p = [8.5, 0, 1.25]; ry = kn(f, [[352, Math.PI / 2], [362, 0.35]]);
    pose = keyP(f, [[352, STAND], [364, P({shR: 70, elR: 120, aoR: 10, headP: 10})], [370, P({shR: 165, elR: 20, aoR: 20})], [378, P({shR: 40, elR: 20})], [384, STAND]]); badgeOff = f >= 366; face = {brow: 0.5, mouth: f > 374 ? 'smile' : 'none'}; }
  const fig: FigS = {look: YOU_L, pose, p, ry, face, sq, stamp: f >= 12 ? 1 : 0, badgeOff};
  return {fig, head: headOf(p)};
};
const broFactory = (f: number): Hero => {
  let p: V3, ry = 0, pose: Pose = P({shL: 2, shR: 2}), face: FigS['face'] = {}, badgeOff = false;
  if (f < 348) { p = [youSlot(f) + 1.2, BELT_Y, 0];
    const hy = kn(f, [[292, 0], [304, -55], [322, -55], [334, 50], [347, 50]]); pose = P({shL: 2, shR: 2, headY: hy}); face = {eyeX: hy > 20 ? 1 : hy < -20 ? -1 : 0, wide: f > 330 ? 0.7 : 0};
    if (f >= 338) pose = mixP(pose, CROUCH, sm(k01(f, 338, 348)) * 0.6);
  } else if (f < 360) { const t = k01(f, 348, 360); p = [9.6, lerp(BELT_Y, 0, t) + Math.sin(t * Math.PI) * 0.6, lerp(0, 1.35, t)]; pose = mixP(CROUCH, P({shL: 120, shR: 120, elL: 20, elR: 20, hipL: 30, kneeL: 60}), Math.sin(t * Math.PI));
  } else { p = [9.6, 0, 1.35]; ry = kn(f, [[362, 0], [370, -0.35]]);
    pose = keyP(f, [[360, CROUCH], [366, P({shL: 70, elL: 120, aoL: 10})], [372, P({shL: 165, elL: 20, aoL: 20})], [380, P({shL: 40, elL: 20})], [384, STAND]]); badgeOff = f >= 368; face = {brow: 0.4, mouth: f > 374 ? 'smile' : 'none'}; }
  return {fig: {look: BRO_L, pose, p, ry, face, stamp: 1, badgeOff}, head: headOf(p)};
};

const hazard = () => textTex('nr-hazard', 512, 64, (g) => { g.fillStyle = '#E2A21A'; g.fillRect(0, 0, 512, 64); g.fillStyle = '#121212'; for (let i = -2; i < 20; i++) { g.beginPath(); g.moveTo(i * 40, 64); g.lineTo(i * 40 + 20, 64); g.lineTo(i * 40 + 44, 0); g.lineTo(i * 40 + 24, 0); g.fill(); } });
const Factory: React.FC<{f: number}> = ({f}) => {
  const hz = useMemo(() => { const t = hazard().clone(); t.wrapS = THREE.RepeatWrapping; t.repeat.set(60, 1); t.needsUpdate = true; return t; }, []);
  const you = youFactory(f), bro = broFactory(f);
  /* extras on every belt; alternate belt directions read as one giant loop */
  const extras: Extra[] = [];
  BELTS.forEach((z, bi) => { const dir = bi % 2 ? -1 : 1; const off = dir * BELT_V * f + bi * 0.37;
    for (let n = -36; n < 36; n++) { let x = n * 1.2 + (bi === 0 ? youSlot(f) : off); if (bi !== 0) x = ((x + 43.2) % 86.4 + 86.4) % 86.4 - 43.2;
      if (bi === 0 && (n === 0 || n === 1)) continue; if (x < -40 || x > 44) continue;
      extras.push({p: [x, BELT_Y, z], ry: 0, bob: 0, arm: 0.05}); } });
  const slats: {p: V3; s: V3}[] = []; BELTS.forEach((z, bi) => { const dir = bi % 2 ? -1 : 1; for (let i = 0; i < 140; i++) { const x = ((i * 0.6 + dir * BELT_V * f) % 84 + 84) % 84 - 40; slats.push({p: [x, BELT_Y - 0.004, z], s: [0.05, 0.01, 1.5]}); } });
  const badgeFly = (from: V3, t0: number, col: string) => { if (f < t0) return null; const t = k01(f, t0, t0 + 12); const land: V3 = [from[0] + 0.5, BELT_Y + 0.01, 0];
    const pp: V3 = t < 1 ? [lerp(from[0], land[0], t), lerp(from[1], land[1], t) + Math.sin(t * Math.PI) * 0.9, lerp(from[2], land[2], t)] : [land[0] + BELT_V * (f - t0 - 12), land[1], 0];
    return <mesh position={pp} rotation={[t < 1 ? f * 0.6 : -Math.PI / 2, f * 0.3 * (t < 1 ? 1 : 0), 0]}><planeGeometry args={[0.12, 0.16]} /><M c={col} e={0.3} side={THREE.DoubleSide} /></mesh>; };
  return (<>
    <hemisphereLight args={['#9FD8D2', '#101414', 0.55]} />
    <directionalLight position={[8, 14, 10]} intensity={1.4} color="#CFF3EE" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-22} shadow-camera-right={22} shadow-camera-top={22} shadow-camera-bottom={-22} shadow-bias={-0.0004} />
    <pointLight position={[6, 3, 9]} intensity={30} distance={14} color="#E8F1FF" />
    {/* floor + walls */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[200, 120]} /><M c="#2B3233" r={0.85} /></mesh>
    <mesh position={[0, 9, 8]} rotation={[0, Math.PI, 0]}><planeGeometry args={[200, 18]} /><M c="#1E2627" r={0.9} side={THREE.DoubleSide} /></mesh>
    {/* exit door in the front wall */}
    <Spot pos={[6, 2.9, 9.6]} to={[5, 0, -2]} angle={0.5} pen={0.8} i={70} c="#DCE9FF" />
    <group position={[6, 0, 7.98]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 1.5, 0]}><planeGeometry args={[1.6, 3.0]} /><meshBasicMaterial map={skyTex('door-sky', [[0, '#9EC3F0'], [0.6, '#E9F1FA'], [0.62, '#8E8A80'], [1, '#6B675F']])} /></mesh>
      <mesh position={[0, 1.5, -0.01]}><planeGeometry args={[1.9, 3.25]} /><M c="#111" /></mesh>
      <Sign text="EXIT" sub="NO SALARY BEYOND THIS POINT" p={[0, 3.75, 0.02]} w={2.6} h={0.9} bg="#0E1312" fg="#FF4A3D" glow={1.2} font="NRDisplay" />
    </group>
    {/* dust in the door beam */}
    <Inst id="dust" geo={() => new THREE.SphereGeometry(0.012, 6, 4)} c="#FFFFFF" e={2} shadow={false} items={Array.from({length: 160}).map((_, i) => ({p: [6 + (rnd(i) - 0.5) * 2.4 + Math.sin(f * 0.02 + i) * 0.2, 0.2 + rnd(i + 9) * 3.2 + Math.sin(f * 0.015 + i * 2) * 0.15, 7.6 - rnd(i + 3) * 6] as V3}))} />
    {/* belts */}
    {BELTS.map((z) => <group key={z}>
      <mesh position={[2, BELT_Y / 2 - 0.02, z]} castShadow receiveShadow><boxGeometry args={[90, BELT_Y - 0.04, 1.6]} /><M c="#1C2022" r={0.5} m={0.3} /></mesh>
      <mesh position={[2, BELT_Y - 0.012, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[90, 1.5]} /><M c="#141617" r={0.7} /></mesh>
      {[-0.82, 0.82].map((dz) => <mesh key={dz} position={[2, BELT_Y - 0.1, z + dz]}><boxGeometry args={[90, 0.12, 0.04]} /><meshStandardMaterial map={hz} roughness={0.6} /></mesh>)}
    </group>)}
    <Inst id="slats" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#2E3437" items={slats} max={1200} shadow={false} />
    {/* presses: one gantry per press, plate slams on its beat */}
    {BELTS.slice(0, 4).map((z, bi) => PRESSES.map((X0) => { const X = bi === 0 ? X0 : X0 + bi * 3.1; const d = bi === 0 ? pressDrop(f, X) : pressDrop(f + bi * 12, X); const py = lerp(3.55, 2.62, d);
      const hit = bi === 0 && (((f - pressPhase(X)) % 48 + 48) % 48) < 14;
      return (<group key={`${bi}${X0}`} position={[X, 0, z]}>
        {[-1.05, 1.05].map((dz) => <mesh key={dz} position={[0, 2.1, dz]} castShadow><boxGeometry args={[0.22, 4.2, 0.22]} /><M c="#3D4446" m={0.5} r={0.45} /></mesh>)}
        <mesh position={[0, 4.25, 0]} castShadow><boxGeometry args={[0.5, 0.36, 2.5]} /><M c="#3D4446" m={0.5} r={0.45} /></mesh>
        <mesh position={[0, (4.1 + py) / 2, 0]}><cylinderGeometry args={[0.07, 0.07, 4.1 - py, 12]} /><M c="#9AA3A6" m={0.9} r={0.2} /></mesh>
        <mesh position={[0, py + 0.09, 0]} castShadow><boxGeometry args={[0.7, 0.18, 0.7]} /><M c="#C0281F" r={0.5} /></mesh>
        {bi === 0 && <Sign text={hit ? '+$3,195' : 'PAYDAY'} p={[0, 4.25, 1.26]} w={1.1} h={0.32} bg="#07100C" fg={hit ? '#4DFF8A' : '#2F6B48'} glow={hit ? 1.6 : 0.6} font="NRDisplay" />}
        {bi === 0 && <pointLight position={[0, 3.2, 1.0]} intensity={hit ? 6 : 0} distance={5} color="#57FF92" />}
      </group>); }))}
    {/* ceiling lamps */}
    <Inst id="lamps" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#CFFFF6" e={3} shadow={false} items={Array.from({length: 64}).map((_, i) => ({p: [-36 + (i % 16) * 5.2, 8.6, 4 - Math.floor(i / 16) * 11] as V3, s: [3.2, 0.06, 0.24] as V3}))} />
    <Extras items={extras} suit="#474C53" badge="#7D858A" />
    <Suit s={you.fig} /><Suit s={bro.fig} />
    {badgeFly([8.5 + 0.2, 1.9, 1.35], 370, YOU_L.badge)}{badgeFly([9.6 - 0.2, 1.9, 1.45], 372, BRO_L.badge)}
  </>);
};

/* ================= ESCALATOR (f 384–1055) ================= */
const SLOPE = 30 * D2R, SN = Math.sin(SLOPE), CS = Math.cos(SLOPE);
const escPos = (s: number, x: number): V3 => s < 0 ? [x, 0, -s] : [x, s * SN, -s * CS];
const vE = (f: number) => lerp(0.0333, 0.0667, sm(k01(f, 1008, 1020)));
type ES = {s: number[]; mode: string[]};
const simulate = (): {you: ES; bro: ES} => {
  const N = 1060; const you: ES = {s: [], mode: []}, bro: ES = {s: [], mode: []};
  let sy = -2.0, sb = -2.0;
  for (let f = 0; f < N; f++) {
    const v = vE(f);
    /* YOU */
    let my = 'stand';
    if (f < 436) { sy = -2.0; } else if (f < 446) { sy = lerp(-2.0, 0.2, (f - 436) / 10); my = 'walk'; } else if (f < 468) { sy = Math.max(-0.6, sy - v); my = 'carried'; }
    else if (f < 624) { sy += (f >= 480 && f < 576 ? 0.046 : 0.06) - v; my = 'climb'; } else if (f < 637) { sy -= 0.1; my = 'hit'; } else if (f < 660) { sy -= v; my = 'down'; }
    else if (f < 800) { sy += 0.06 - v; my = 'climb'; } else if (f < 864) { sy -= v; my = 'turn'; }
    else if (f < 912) { my = 'rundown'; } else if (f < 936) { sy -= v; my = 'lift'; } else { sy += (f >= 1008 ? 0.1 : 0.06) - v; my = 'duo'; }
    /* BRO */
    let mb = 'stand';
    if (f < 438) { sb = -2.0; } else if (f < 448) { sb = lerp(-2.0, 0.2, (f - 438) / 10); mb = 'walk'; } else if (f < 468) { sb = Math.max(-0.6, sb - v); mb = 'carried'; }
    else if (f < 720) { sb += (f >= 480 && f < 576 ? 0.046 : 0.06) - v; mb = 'climb'; } else if (f < 732) { sb -= 0.1; mb = 'hit'; } else if (f < 756) { sb -= v; mb = 'down'; }
    else if (f < 780) { sb += 0.06 - v; mb = 'climb'; } else if (f < 912) { sb -= v; mb = 'sit'; } else if (f < 936) { sb -= v; mb = 'lift'; } else { sb += (f >= 1008 ? 0.1 : 0.06) - v; mb = 'duo'; }
    you.s.push(sy); you.mode.push(my); bro.s.push(sb); bro.mode.push(mb);
  }
  /* YOU's run down: straight line from his s at 864 to BRO's s at 912 */
  const a = you.s[863], b = bro.s[912]; for (let f = 864; f < 912; f++) you.s[f] = lerp(a, b, sm((f - 864) / 48));
  let sy2 = b; for (let f = 912; f < N; f++) { sy2 = bro.s[f]; you.s[f] = sy2; }
  return {you, bro};
};
let SIM: ReturnType<typeof simulate> | null = null; const sim = () => SIM ?? (SIM = simulate());
const sAt = (who: 'you' | 'bro', f: number) => sim()[who].s[Math.max(0, Math.min(1059, Math.round(f)))];

const escHero = (who: 'you' | 'bro', f: number): Hero => {
  const S = sim()[who]; const i = Math.max(0, Math.min(1059, f)); const s = S.s[i], mode = S.mode[i]; const x = who === 'you' ? -0.42 : 0.42;
  const L = who === 'you' ? {...YOU_L} : {...BRO_L}; const dust = clamp01((f - 520) / 300) * 0.85; const look = {...L, dust, plaster: f > 640 && who === 'you' ? 1 : f > 735 && who === 'bro' ? 1 : 0};
  let ry = Math.PI, rx = 0, pose: Pose = STAND, face: FigS['face'] = {brow: 0.4};
  const ph = (f - 468) / 17 + (who === 'bro' ? 0.5 : 0);
  if (mode === 'stand') { pose = P({headP: -28}); face = {eyeY: 1, wide: 0.4}; }
  else if (mode === 'walk') pose = walkP((f - 436) / 22);
  else if (mode === 'carried') { pose = P({lean: -8, shL: 30, shR: 30, aoL: 30, aoR: 30, headP: -10}); face = {wide: 1, mouth: 'o'}; }
  else if (mode === 'climb') { pose = climbP(ph, {}, f >= 480 && f < 576 ? 0.7 : 1); if (f >= 480 && f < 576) pose = {...pose, shL: 70 + Math.sin(f * 0.5) * 30, shR: 70 - Math.sin(f * 0.5) * 30, elL: 30, elR: 30}; face = {brow: 0.7, mouth: 'flat'}; }
  else if (mode === 'hit') { pose = mixP(climbP(ph), FALLEN, sm(k01(f, who === 'you' ? 624 : 720, (who === 'you' ? 624 : 720) + 10))); rx = -sm(k01(f, who === 'you' ? 624 : 720, (who === 'you' ? 630 : 726))) * 1.25; face = {blink: 1, mouth: 'o'}; }
  else if (mode === 'down') { const t0 = who === 'you' ? 637 : 732, t1 = who === 'you' ? 660 : 756; const t = k01(f, t0, t1); pose = mixP(FALLEN, CROUCH, sm(t * 1.4)); pose = mixP(pose, STAND, sm((t - 0.6) / 0.4)); rx = -1.25 * (1 - sm(t * 1.6)); face = {brow: 0.8, mouth: 'frown'}; }
  else if (mode === 'sit') { pose = mixP(STAND, SITP, sm(k01(f, 780, 792))); face = {blink: 0.55, brow: -0.5, mouth: 'frown', eyeY: -1}; ry = Math.PI + sm(k01(f, 772, 786)) * Math.PI; }
  else if (mode === 'turn') { pose = STAND; ry = kn(f, [[810, Math.PI], [840, Math.PI + 2.6], [856, Math.PI * 2]]); face = {wide: 0.6, brow: -0.2}; }
  else if (mode === 'rundown') { pose = runP((f - 864) / 15, {lean: -6}); ry = 0; face = {brow: 0.9, mouth: 'flat'}; }
  else if (mode === 'lift') { const t = k01(f, 912, 936);
    if (who === 'you') { ry = 0; pose = keyP(f, [[912, P({lean: 30, shR: 40, aoR: 60, elR: 10, hipL: 30, kneeL: 50})], [924, P({lean: 10, shR: 30, aoR: 50, elR: 30})], [936, P({shR: 20})]]); face = {brow: 0.6, mouth: 'smile'}; }
    else { ry = Math.PI * 2 - sm(t) * Math.PI; pose = mixP(SITP, STAND, sm(t)); pose = {...pose, shR: lerp(110, 30, sm(t)), elR: 10}; face = {eyeY: 1, wide: 0.3}; } }
  else if (mode === 'duo') { pose = climbP((f - 936) / 15, {}, 1); pose = who === 'you' ? {...pose, shL: 12, elL: 25, aoL: 84} : {...pose, shR: 12, elR: 25, aoR: 84}; face = {brow: 0.9, mouth: f > 1020 ? 'smile' : 'flat'}; }
  /* YOU turns round to run down; facing +z = ry 0 */
  const p = escPos(s, x); if (s >= 0) p[1] += 0.04;
  return {fig: {look, pose, p, ry, rx, face, stamp: 1, badgeOff: true}, head: headOf(p, mode === 'sit' ? 1.55 : 2.05)};
};

/* obstacles */
const bills = (f: number) => { const base = sAt('you', 480) + 3; const out: {p: V3; r: V3}[] = [];
  for (let j = 0; j < 220; j++) { const t0 = 470 + rnd(j * 3) * 70; if (f < t0) continue; const s = base + 4 + rnd(j) * 10 - (f - t0) * (0.12 + rnd(j + 7) * 0.06); if (s < sAt('you', f) - 6) continue;
    const x = (rnd(j + 11) - 0.5) * 1.8; const p = escPos(s, x); out.push({p: [p[0], p[1] + 0.12 + Math.abs(Math.sin((f - t0) * 0.4 + j)) * 0.25, p[2]], r: [f * 0.2 + j, f * 0.13 + j * 2, j]}); }
  return out; };
const slabS = (f: number) => { const hitS = sAt('you', 624) + 0.5; if (f < 624) return hitS + (624 - f) * 0.34; return hitS; };
const noBlock = (k: number, f: number) => { const t0 = [684, 708, 732][k]; const xs = [-0.62, 0.42, 0.05]; if (f < t0 - 2) return null;
  const s0 = k === 1 ? sAt('bro', 720) + 0.2 * 12 : sAt('bro', t0) + 4.5; const s = s0 - (f - t0) * 0.2; const p = escPos(s, xs[k]);
  return {p: [p[0], p[1] + 0.35 + Math.abs(Math.sin((f - t0) * 0.26)) * 1.0, p[2]] as V3, r: [0.15 * Math.sin((f - t0) * 0.3), Math.PI + 0.35 * Math.sin((f - t0) * 0.17 + k), 0.1 * Math.cos((f - t0) * 0.25)] as V3}; };

const skyTex = (key: string, stops: [number, string][]) => textTex(key, 16, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); });
const Dome: React.FC<{k: string; stops: [number, string][]}> = ({k, stops}) => <mesh><sphereGeometry args={[380, 32, 24]} /><meshBasicMaterial map={skyTex(k, stops)} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>;

const Escalator: React.FC<{f: number}> = ({f}) => {
  const ph = useMemo(() => { const a: number[] = [0]; for (let i = 1; i < 1100; i++) a.push(a[i - 1] + vE(i)); return a; }, []);
  const off = ph[Math.min(1099, f)] % 0.4;
  const steps: {p: V3; s: V3}[] = []; for (let i = -2; i < 260; i++) { const s = i * 0.4 - off + 0.4; if (s < 0) continue; const p = escPos(s, 0); steps.push({p: [0, p[1] - 0.115, p[2] - 0.2], s: [2.0, 0.23, 0.4]}); }
  const you = escHero('you', f), bro = escHero('bro', f); const glow = sm(k01(f, 960, 1055));
  const scraps = Array.from({length: 90}).map((_, i) => ({p: [((i * 1.7 + f * (0.08 + rnd(i) * 0.06)) % 30) - 15, 0.2 + rnd(i + 4) * 4 + Math.sin(f * 0.1 + i) * 0.3, 6 - rnd(i + 8) * 14] as V3, r: [f * 0.2 + i, f * 0.31 + i, 0] as V3, s: [0.18, 0.24, 0.01] as V3}));
  const B = bills(f); const nb = [0, 1, 2].map((k) => noBlock(k, f));
  const slS = slabS(f); const slP = escPos(slS, -0.45); const slOff = f < 626 ? 0 : sm(k01(f, 626, 652));
  return (<>
    <Dome k="esc-sky" stops={[[0, '#2A2F55'], [0.42, '#141A33'], [0.5, '#0B1020'], [1, '#080B14']]} />
    <hemisphereLight args={['#6F84C9', '#140F0C', 0.5]} />
    <directionalLight position={[-14, 30, -30]} intensity={1.3 + glow * 1.5} color={glow > 0.5 ? '#FFD9A0' : '#B8C6FF'} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-30} shadow-camera-right={30} shadow-camera-top={30} shadow-camera-bottom={-30} shadow-camera-far={140} shadow-bias={-0.0005} />
    {[-5, 5].map((x) => <group key={x}><mesh position={[x, 3, 3]}><cylinderGeometry args={[0.07, 0.09, 6, 10]} /><M c="#222" /></mesh><mesh position={[x * 0.9, 6, 3]}><boxGeometry args={[0.8, 0.12, 0.3]} /><M c="#FFB45A" e={3} /></mesh>
      <pointLight position={[x * 0.9, 5.6, 3]} intensity={28} distance={16} decay={1.4} color="#FFA94D" /></group>)}
    {/* ground */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, 0, 10]}><planeGeometry args={[160, 60]} /><M c="#24211F" r={0.9} /></mesh>
    {/* steps + skirts + balustrades + handrails */}
    <Inst id="steps" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#6B7077" m={0.6} r={0.35} items={steps} max={300} />
    <group rotation={[SLOPE, 0, 0]}>
      {[-1.1, 1.1].map((x) => <group key={x}>
        <mesh position={[x, 0.55, -55]}><boxGeometry args={[0.05, 1.0, 110]} /><meshPhysicalMaterial color="#A9C9E8" transparent opacity={0.22} roughness={0.05} metalness={0} /></mesh>
        <mesh position={[x, 1.08, -55]} castShadow><boxGeometry args={[0.12, 0.08, 110]} /><M c="#0E0E10" r={0.4} /></mesh>
        <mesh position={[x, 0.02, -55]}><boxGeometry args={[0.06, 0.04, 110]} /><M c="#3FA9FF" e={2.4} /></mesh>
        <mesh position={[x * 1.15, -0.5, -55]}><boxGeometry args={[0.25, 1.3, 110]} /><M c="#2A2D33" m={0.6} r={0.4} /></mesh>
      </group>)}
    </group>
    {/* entrance gantry: THE WAY UP */}
    <group position={[0, 0, 0.6]}>{[-1.5, 1.5].map((x) => <mesh key={x} position={[x, 1.8, 0]} castShadow><boxGeometry args={[0.18, 3.6, 0.18]} /><M c="#1A1A1C" m={0.6} /></mesh>)}
      <Sign text="THE WAY UP ↑" p={[0, 3.75, 0.0]} w={3.4} h={0.62} bg="#F3EEDD" fg="#121212" glow={0.9} font="NRDisplay" /></group>
    {/* the promise: gold glow at the top of the cloud */}
    <mesh position={[0, 62, -110]}><sphereGeometry args={[14, 24, 16]} /><meshBasicMaterial color="#FFCF7A" transparent opacity={0.35 + glow * 0.5} fog={false} /></mesh>
    <Inst id="cloudE" geo={() => new THREE.SphereGeometry(1, 16, 12)} c="#3E4466" r={1} shadow={false} items={Array.from({length: 70}).map((_, i) => ({p: [(rnd(i) - 0.5) * 70, 40 + rnd(i + 2) * 16, -70 - rnd(i + 5) * 50] as V3, s: 5 + rnd(i + 9) * 8}))} />
    <Inst id="scraps" geo={() => new THREE.PlaneGeometry(1, 1)} c="#E9E2D0" shadow={false} items={scraps} />
    {/* BILLS avalanche */}
    {B.length > 0 && <Inst id="bills" geo={() => new THREE.BoxGeometry(0.26, 0.012, 0.17)} c="#F1ECE0" r={0.8} items={B} max={240} />}
    {/* GET A REAL JOB slab */}
    {f >= 596 && f < 660 && <group position={[slP[0] - slOff * 2.6, slP[1] + 0.55 - slOff * 2.2, slP[2]]} rotation={[SLOPE * 0.6, 0, slOff * 1.6]}>
      <Block p={[0, 0, 0]} size={[1.25, 0.7, 0.36]} word="GET A REAL JOB" bg="#F4F0E4" fg="#151515" />
      <mesh position={[0.32, -0.42, 0]} rotation={[0, 0, 0.6]}><coneGeometry args={[0.14, 0.3, 3]} /><M c="#F4F0E4" /></mesh></group>}
    {nb.map((b, k) => b && <Block key={k} p={b.p} r={b.r} size={[0.62, 0.62, 0.62]} word="NO" bg="#D7262E" fg="#FFFFFF" e={0.15} />)}
    <Suit s={you.fig} /><Suit s={bro.fig} />
    <AmbientFlash k={k01(f, 1040, 1056)} />
  </>);
};
const AmbientFlash: React.FC<{k: number}> = ({k}) => <ambientLight intensity={k * 6} color="#FFE2B0" />;

/* ================= ROOFTOP (f 1056–1439) ================= */
const ROOF_Z = -9.2;
const roofHero = (who: 'you' | 'bro', f: number): Hero => {
  const x = who === 'you' ? -0.45 : 0.45; const L = who === 'you' ? YOU_L : BRO_L; const look = {...L, dust: 0.85, plaster: 1};
  let p: V3 = [x, 0, 0], ry = Math.PI, rx = 0, pose: Pose = STAND, face: FigS['face'] = {brow: 0.2};
  if (f < 1104) { const t = k01(f, 1056, 1080); p = [x, lerp(-0.7, 0, sm(t)), lerp(9.6, 7.6, t)];
    if (f < 1080) { pose = mixP(CROUCH, P({...CROUCH, shL: 70, shR: 70}), Math.sin(f * 0.5) * 0.5 + 0.5); face = {blink: 0.3, mouth: 'o', brow: 0.6}; }
    else { const u = sm(k01(f, 1080, 1092)); pose = mixP(CROUCH, P({hipL: 0, hipR: 0, kneeL: 90, kneeR: 90, lean: -14, headP: -32, shL: 165, shR: 165, elL: 15, elR: 15, aoL: 28, aoR: 28}), u); face = {blink: u, mouth: 'smile'}; } }
  else if (f < 1200) { const t = k01(f, 1104, 1199); p = [x, 0, lerp(-1, -6.5, t)]; pose = walkP((f - 1104) / 26 + (who === 'bro' ? 0.5 : 0), {headP: -14}); face = {eyeY: 1, wide: 0.5, mouth: f > 1170 ? 'smile' : 'o'}; }
  else if (f < 1296) { const t = k01(f, 1200, 1226); p = [x, 0, lerp(-6.5, ROOF_Z + 0.55, sm(t))]; pose = t < 1 ? walkP((f - 1200) / 26) : P({headP: kn(f, [[1226, 0], [1240, 34]])}); face = {eyeY: -1, brow: 0.2}; }
  else if (f < 1344) { p = [x, 0, ROOF_Z + 0.55]; ry = kn(f, [[1296, Math.PI], [1306, who === 'you' ? Math.PI / 2 : -Math.PI / 2]]);
    const arm = keyP(f, [[1300, STAND], [1316, P({shL: 82, elL: 6, shR: 82, elR: 6})], [1326, P({shL: 82, elL: 6, shR: 82, elR: 6})], [1338, STAND]]);
    pose = who === 'you' ? {...STAND, shL: arm.shL, elL: arm.elL} : {...STAND, shR: arm.shR, elR: arm.elR}; face = {mouth: 'smile', blink: f > 1320 && f < 1326 ? 1 : 0}; }
  else { p = [x, 0, ROOF_Z + 0.55]; ry = Math.PI; pose = P({headP: -4}); face = {mouth: 'smile'}; }
  return {fig: {look, pose, p, ry, rx, face, stamp: 1, badgeOff: true}, head: headOf(p)};
};
const GLYPHS: [string, number][] = [['B', -2.55], ['R', -1.95], ['O', -1.35], ['&', -0.72], ['Y', 0.72], ['O', 1.32], ['U', 1.92], ['C', 2.66], ['O', 3.22], ['.', 3.62]];
const neonTex = (ch: string, on: boolean) => textTex(`neon|${ch}|${on}`, 256, 320, (g) => { g.clearRect(0, 0, 256, 320); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '250px NRDisplay';
  g.lineJoin = 'round'; if (on) { g.shadowColor = '#D4FF1E'; g.shadowBlur = 34; g.strokeStyle = '#EFFFB0'; g.lineWidth = 16; g.strokeText(ch, 128, 170); g.shadowBlur = 0; g.strokeStyle = '#FFFFFF'; g.lineWidth = 7; g.strokeText(ch, 128, 170); }
  else { g.strokeStyle = 'rgba(120,128,110,0.9)'; g.lineWidth = 9; g.strokeText(ch, 128, 170); } });
const Clouds: React.FC = () => {
  const items = useMemo(() => { const a: {p: V3; s: V3}[] = []; for (let i = 0; i < 900; i++) { const r = 8 + Math.pow(rnd(i), 0.6) * 260, t = rnd(i + 1) * Math.PI * 2; const x = Math.sin(t) * r, z = Math.cos(t) * r - 10;
    const sc = 3 + rnd(i + 3) * 7; if (Math.hypot(x - 0.5, z + 14.5) < 9 + sc * 1.6) continue; a.push({p: [x, -7 - rnd(i + 5) * 3, z], s: [sc * 1.6, sc * 0.55, sc * 1.3]}); } return a; }, []);
  return <Inst id="cloudsR" geo={() => new THREE.SphereGeometry(1, 18, 12)} c="#FFF1E4" r={1} e={0.22} shadow={false} items={items} max={900} />;
};
const Roof: React.FC<{f: number}> = ({f}) => {
  const you = roofHero('you', f), bro = roofHero('bro', f);
  const lit = (i: number) => f >= 1104 + i * 6 && !(f >= 1104 + i * 6 && f < 1104 + i * 6 + 2 && i % 3 === 1);
  const full = f >= 1176 && f < 1182 ? 2.2 : 1;
  const slam = (((f - 12) % 48) + 48) % 48 < 6;
  return (<>
    <Dome k="roof-sky" stops={[[0, '#3E5AA6'], [0.3, '#8C8FC4'], [0.46, '#F4B184'], [0.5, '#FFE0B8'], [0.56, '#F7D2B4'], [1, '#E8C6B0']]} />
    <hemisphereLight args={['#BFD0FF', '#F2C7A2', 0.9]} />
    <directionalLight position={[0, 10, -120]} intensity={3.2} color="#FFD7A0" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-far={200} shadow-bias={-0.0004} />
    {/* sun */}
    <mesh position={[0, 18, -360]}><sphereGeometry args={[15, 32, 24]} /><meshBasicMaterial color="#FFF2C8" fog={false} /></mesh>
    <mesh position={[0, 18, -355]}><circleGeometry args={[62, 48]} /><meshBasicMaterial map={textTex('sunglow', 256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,235,190,0.9)'); gr.addColorStop(0.35, 'rgba(255,200,140,0.35)'); gr.addColorStop(1, 'rgba(255,180,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); })} transparent depthWrite={false} fog={false} blending={THREE.AdditiveBlending} /></mesh>
    {/* deck + tower */}
    <mesh position={[0, -0.15, 0]} receiveShadow castShadow><boxGeometry args={[20, 0.3, 20]} /><M c="#B89878" r={0.75} /></mesh>
    <Inst id="planks" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#9C7C5E" r={0.8} shadow={false} items={Array.from({length: 40}).map((_, i) => ({p: [-9.75 + i * 0.5, 0.003, 0] as V3, s: [0.02, 0.005, 20] as V3}))} />
    <mesh position={[0, -60, 0]}><boxGeometry args={[19, 120, 19]} /><M c="#3B3A44" r={0.6} m={0.3} /></mesh>
    {/* parapet glass */}
    {[[0, ROOF_Z - 0.6, 0], [-10, 0, Math.PI / 2], [10, 0, Math.PI / 2]].map(([x, z, r], i) => <mesh key={i} position={[x, 0.55, z]} rotation={[0, r, 0]}><boxGeometry args={[i ? 20 : 20, 1.1, 0.05]} /><meshPhysicalMaterial color="#DDEBFF" transparent opacity={0.25} roughness={0.05} /></mesh>)}
    {/* escalator top arriving at the back edge */}
    <group position={[0, 0, 9]}><group rotation={[-SLOPE, 0, 0]}>
      <Inst id="rsteps" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#6B7077" m={0.6} r={0.35} items={Array.from({length: 40}).map((_, i) => ({p: [0, -0.12, 0.2 + i * 0.4 + ((f * 0.067) % 0.4)] as V3, s: [2.0, 0.23, 0.4] as V3}))} />
      {[-1.1, 1.1].map((x) => <mesh key={x} position={[x, 1.08, 8]}><boxGeometry args={[0.12, 0.08, 16]} /><M c="#0E0E10" /></mesh>)}</group></group>
    {/* neon sign on a steel frame at the parapet */}
    <group position={[0, 0, ROOF_Z - 0.4]}>
      {[2.55, 3.48].map((y) => <mesh key={y} position={[0.5, y, -0.06]} castShadow><boxGeometry args={[7.2, 0.07, 0.07]} /><M c="#2A2A2E" m={0.7} /></mesh>)}
      {[-3.0, 4.0].map((x) => <mesh key={x} position={[x, 1.75, -0.06]} castShadow><boxGeometry args={[0.09, 3.5, 0.09]} /><M c="#2A2A2E" m={0.7} /></mesh>)}
      {GLYPHS.map(([ch, x], i) => { const on = lit(i); return <mesh key={i} position={[x, 3.0, 0]} rotation={[0, 0, 0]}><planeGeometry args={[0.6, 0.75]} /><meshBasicMaterial map={neonTex(ch, on)} transparent depthWrite={false} toneMapped={false} color={on ? new THREE.Color(full, full, full) : '#ffffff'} side={THREE.DoubleSide} /></mesh>; })}
      <pointLight position={[0.5, 3.0, 1.2]} intensity={6 * clamp01((f - 1104) / 60) * full} distance={8} color="#D4FF1E" />
    </group>
    <Clouds />
    {/* the loop, far below, through the hole in the clouds */}
    <group position={[0, -70, -30]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[40, 40]} /><M c="#1A2324" /></mesh>
      {[-6, -3, 0, 3, 6].map((z, i) => <mesh key={z} position={[0, 0.2, z]}><boxGeometry args={[30, 0.3, 1]} /><M c="#2EE6C4" e={0.6 + (i % 2) * 0.2} /></mesh>)}
      {[-12, -6, 0, 6, 12].map((x) => [-6, 0, 6].map((z) => <mesh key={`${x}${z}`} position={[x, 0.8, z]}><boxGeometry args={[0.9, 0.9, 0.9]} /><M c={slam ? '#FF3B2F' : '#5A1714'} e={slam ? 3 : 0.3} /></mesh>))}
    </group>
    <Suit s={you.fig} /><Suit s={bro.fig} />
  </>);
};

/* ================= camera: 20 shots, every move used once ================= */
type Shot = {a: number; b: number; set: 'factory' | 'esc' | 'roof'; cam: (f: number) => Cam};
const yx = (f: number) => youSlot(f);
const escMid = (f: number, h = 1.3): V3 => { const a = escPos(sAt('you', f), -0.42), b = escPos(sAt('bro', f), 0.42); return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + h, (a[2] + b[2]) / 2]; };
export const SHOTS: Shot[] = [
  /* 1 crash zoom-out off the press impact */
  {a: 0, b: 48, set: 'factory', cam: (f) => { const t = oexp(k01(f, 13, 40)); const sh = f >= 12 && f < 19 ? (1 - (f - 12) / 7) * 0.06 : 0;
    return {pos: add(lv([yx(f) + 0.55, 2.25, 1.75], [yx(f) + 2.2, 2.1, 7.2], t), [Math.sin(f * 3.1) * sh, Math.cos(f * 2.7) * sh, 0]), look: lv([yx(f), 2.95, 0], [yx(f) + 0.4, 2.0, 0], t), fov: lerp(44, 48, t)}; }},
  /* 2 crane up and back over the whole hall */
  {a: 48, b: 144, set: 'factory', cam: (f) => { const t = sm(k01(f, 48, 143)); return {pos: lv([yx(f) + 2.2, 2.1, 7.2], [yx(f) + 3, 13, 7.0], t), look: lv([yx(f) + 0.4, 2.0, 0], [yx(f) - 3, -1, -14], t), fov: lerp(48, 44, t)}; }},
  /* 3 low track at shin height, rising onto the two of them */
  {a: 144, b: 192, set: 'factory', cam: (f) => { const t = sm(k01(f, 144, 191)); const x = lerp(yx(f) - 4.2, yx(f) + 0.6, t);
    return {pos: [x, lerp(0.72, 1.8, sm(k01(f, 160, 191))), 1.9], look: [x + lerp(1.2, 0.2, t), lerp(0.75, 2.35, sm(k01(f, 160, 191))), 0], fov: 44}; }},
  /* 4 dolly zoom on the exit */
  {a: 192, b: 240, set: 'factory', cam: (f) => { const t = sm(k01(f, 192, 239)); const pos = lv([yx(f) - 0.95, 3.05, -2.2], [yx(f) - 0.05, 2.35, 4.4], t); const door: V3 = [6, 1.7, 8];
    const d0 = Math.hypot(6 - (yx(192) - 0.95), 8 + 2.2, 1.7 - 3.05); const d = Math.hypot(door[0] - pos[0], door[1] - pos[1], door[2] - pos[2]); const fov = 2 * Math.atan(Math.tan(15 * D2R) * d0 / d) / D2R; return {pos, look: [6, 2.3, 8], fov}; }},
  /* 5 straight top-down */
  {a: 240, b: 288, set: 'factory', cam: (f) => { const t = sm(k01(f, 240, 287)); return {pos: [6.6, lerp(7.2, 5.6, t), 0.62], look: [6.6, 0, 0.55], fov: 52, roll: lerp(-0.05, 0.08, t)}; }},
  /* 6 whip pan YOU → BRO */
  {a: 288, b: 336, set: 'factory', cam: (f) => { const w = sm(k01(f, 300, 306)); const you = youFactory(f).head, bro = broFactory(f).head;
    return {pos: [7.2, 1.85, 2.4], look: lv([you[0], you[1] - 0.35, you[2]], [bro[0], bro[1] - 0.3, bro[2]], w), fov: 42}; }},
  /* 7 orbit 150° round BRO */
  {a: 336, b: 384, set: 'factory', cam: (f) => { const a = lerp(-1.0, 1.35, sm(k01(f, 336, 383))); const c: V3 = [9.3, 1.25, 0.9]; return {pos: [c[0] + Math.sin(a) * 4.4, 2.3, c[2] + Math.cos(a) * 4.4], look: c, fov: 46}; }},
  /* 8 DROP: tilt up feet → the escalator */
  {a: 384, b: 432, set: 'esc', cam: (f) => { const t = sm(k01(f, 386, 431)); return {pos: [0.9, 0.42, 5.4], look: lv([0.05, 0.25, 2.0], [0, 22, -34], t), fov: lerp(46, 54, t)}; }},
  /* 9 side truck */
  {a: 432, b: 480, set: 'esc', cam: (f) => { const m = escMid(f, 1.0); return {pos: [6.2, m[1] + 0.5, m[2] + 0.4], look: [0, m[1] + 0.25, m[2] - 0.4], fov: 42}; }},
  /* 10 POV handheld into the BILLS */
  {a: 480, b: 576, set: 'esc', cam: (f) => { const s = sAt('you', f); const p = escPos(s + 0.25, -0.42); const bump = [504, 528, 552].reduce((acc, t) => acc + (f >= t && f < t + 8 ? (1 - (f - t) / 8) * 0.07 : 0), 0);
    return {pos: add([p[0], p[1] + 1.82, p[2]], hh(f, 0.035 + bump)), look: add(escPos(s + 6, -0.2), [0, 1.6, 0]), fov: 58}; }},
  /* 11 telephoto from far above + Dutch roll on the impact */
  {a: 576, b: 672, set: 'esc', cam: (f) => { const m = escMid(f, 1.0); return {pos: [1.6, m[1] + 9.5, m[2] - 17], look: m, fov: 15, roll: kn(f, [[620, 0], [628, -0.25], [660, -0.1]])}; }},
  /* 12 parallel diagonal track outside the left balustrade */
  {a: 672, b: 768, set: 'esc', cam: (f) => { const m = escMid(f, 1.0); return {pos: [-5.6, m[1] + 1.6, m[2] + 2.2], look: [0.1, m[1] - 0.2, m[2] - 0.6], fov: 40}; }},
  /* 13 reverse dolly ahead of BRO as he slides */
  {a: 768, b: 864, set: 'esc', cam: (f) => { const s = sAt('bro', f); const back = lerp(3.0, 4.6, sm(k01(f, 768, 863))); const p = escPos(s - back, 0.2); const b = escPos(s, 0.42);
    return {pos: [p[0], p[1] + 1.35, p[2]], look: [b[0] - 0.2, b[1] + 1.25, b[2]], fov: 44}; }},
  /* 14 pedestal down with YOU as he runs down to BRO */
  {a: 864, b: 960, set: 'esc', cam: (f) => { const b = escPos(sAt('bro', 912), 0.42); const y = lerp(b[1] + 7.5, b[1] + 1.6, sm(k01(f, 864, 920)));
    const tgt = escPos(sAt('you', f), -0.42); return {pos: [4.4, y + 0.4, b[2] - 1.0], look: [lerp(tgt[0], 0, 0.3), tgt[1] + 1.1, tgt[2]], fov: 42}; }},
  /* 15 low chase behind them */
  {a: 960, b: 1056, set: 'esc', cam: (f) => { const m = escMid(f, 0); const sp = f >= 1008 ? hh(f, 0.03) : [0, 0, 0] as V3; return {pos: add([0.25, m[1] + 0.55 - 1.3 * SN, m[2] + 2.9], sp), look: [0, m[1] + 1.8 + 4 * SN, m[2] - 4], fov: lerp(48, 60, sm(k01(f, 1008, 1055)))}; }},
  /* 16 chest-mount on YOU bursting onto the roof */
  {a: 1056, b: 1104, set: 'roof', cam: (f) => { const h = roofHero('you', f).fig; const py = pelvisY(h.pose); const chest: V3 = [h.p[0], h.p[1] + py + 0.35, h.p[2]];
    const lean = h.pose.lean * D2R; const head: V3 = [h.p[0], h.p[1] + py + Math.cos(lean) * 0.86, h.p[2] - Math.sin(lean) * 0.86];
    return {pos: add(chest, [0.18, 0.1, -0.95]), look: head, fov: 58, roll: Math.sin(f * 0.4) * 0.02}; }},
  /* 17 fly-through between them and through the neon sign */
  {a: 1104, b: 1200, set: 'roof', cam: (f) => { const pos = kv(f, [[1104, [0.1, 1.7, 1.8]], [1140, [0.0, 2.35, -3.2]], [1176, [0.0, 3.0, ROOF_Z - 0.4]], [1199, [0.0, 3.5, ROOF_Z - 7]]], (x) => x);
    const look = kv(f, [[1104, [0, 2.9, ROOF_Z]], [1168, [0, 3.0, ROOF_Z - 2]], [1190, [0, 6, -120]]]); return {pos, look, fov: 50}; }},
  /* 18 tilt down from the sun to the loop below */
  {a: 1200, b: 1296, set: 'roof', cam: (f) => { const t = sm(k01(f, 1230, 1292)); return {pos: lv([0.9, 2.3, -6.4], [0.6, 2.8, -11.4], t), look: lv([0.2, 3, -120], [0.1, -70, -30], t), fov: 44}; }},
  /* 19 optical zoom on the fist bump, sun behind */
  {a: 1296, b: 1344, set: 'roof', cam: (f) => ({pos: [0.25, 1.35, -2.6], look: [0, 1.62, ROOF_Z + 0.55], fov: lerp(40, 15, sm(k01(f, 1296, 1330)))})},
  /* 20 helix ascent */
  {a: 1344, b: 1440, set: 'roof', cam: (f) => { const t = sm(k01(f, 1344, 1439)); const a = lerp(0.2, 2.2, t); const r = lerp(5, 55, t);
    return {pos: [Math.sin(a) * r, lerp(2.4, 120, Math.pow(t, 1.3)), ROOF_Z + 0.5 + Math.cos(a) * r], look: [0, lerp(1.5, 0, t), ROOF_Z + lerp(0.5, 5, t)], fov: 44}; }},
];
const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];

/* ================= 2D overlay ================= */
const MONO = 'NRMono', DISP = 'NRDisplay';
type Tag = {who: 'you' | 'bro'; from: number; to: number};
const TAGS: Tag[] = [{who: 'you', from: 156, to: 240}, {who: 'bro', from: 168, to: 240}, {who: 'you', from: 240, to: 384}, {who: 'bro', from: 288, to: 384},
  {who: 'you', from: 432, to: 576}, {who: 'bro', from: 432, to: 576}, {who: 'you', from: 672, to: 1056}, {who: 'bro', from: 672, to: 1056}, {who: 'you', from: 1200, to: 1296}, {who: 'bro', from: 1200, to: 1296}, {who: 'you', from: 1344, to: 1380}, {who: 'bro', from: 1344, to: 1380}];
type Bub = {who: 'you' | 'bro'; from: number; to: number; text: string};
const BUBS: Bub[] = [{who: 'you', from: 292, to: 334, text: 'you coming?'}, {who: 'bro', from: 456, to: 480, text: "it's going DOWN"}, {who: 'you', from: 468, to: 480, text: 'then run.'},
  {who: 'bro', from: 792, to: 860, text: "I'm done bro."}, {who: 'you', from: 924, to: 958, text: 'we came together.'}, {who: 'bro', from: 1236, to: 1292, text: "they're still down there."}];
type Lab = {from: number; to: number; text: string; at: (f: number) => V3};
const LABS: Lab[] = [
  {from: 486, to: 570, text: 'BILLS', at: (f) => add(escPos(sAt('you', f) + 5, 0), [0, 1.2, 0])},
  {from: 780, to: 860, text: 'TIRED', at: (f) => add(escPos(sAt('bro', f), 0.42), [0, 0.35, 0])},
];
const heroHead = (who: 'you' | 'bro', f: number): V3 | null => { const s = shotAt(f).set;
  if (s === 'factory') return (who === 'you' ? youFactory(f) : broFactory(f)).head; if (s === 'esc') return escHero(who, f).head; return roofHero(who, f).head; };
const typed = (txt: string, f: number, at: number, cps = 1.4) => txt.slice(0, Math.max(0, Math.floor((f - at) * cps)));
const Overlay: React.FC<{f: number; c: Cam}> = ({f, c}) => {
  const shot = shotAt(f);
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    {TAGS.map((t, i) => { if (f < t.from || f >= t.to) return null; const h = heroHead(t.who, f); if (!h) return null; const [x, y, ok] = project(c, [h[0], h[1] + 0.33, h[2]]); if (!ok || x < 40 || x > W - 40 || y < 260 || y > H - 140) return null;
      const lf = f - t.from; const sc = lf < 6 ? 0.4 + 0.6 * outE(lf / 6) + Math.sin(lf / 6 * Math.PI) * 0.12 : 1; const o = Math.min(1, (t.to - f) / 4);
      return <div key={i} style={{position: 'absolute', left: x - 70, top: y - 54, width: 140, textAlign: 'center', opacity: o, transform: `scale(${sc})`, transformOrigin: '50% 100%'}}>
        <span style={{display: 'inline-block', fontFamily: DISP, fontSize: 30, letterSpacing: '0.06em', padding: '4px 16px 2px', borderRadius: 999, background: '#FFFFFF', color: '#0D0D0D', boxShadow: '0 4px 14px rgba(0,0,0,0.35)', border: t.who === 'you' ? `3px solid ${LIME}` : '3px solid #FF8A2B'}}>{t.who.toUpperCase()}</span>
        <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '9px solid transparent', borderRight: '9px solid transparent', borderTop: '11px solid #FFFFFF'}} /></div>; })}
    {BUBS.map((b, i) => { if (f < b.from || f >= b.to) return null; const h = heroHead(b.who, f); if (!h) return null; const [x0, y0, ok] = project(c, [h[0], h[1] + 0.33, h[2]]); if (!ok) return null;
      const hw = b.text.length * 13 + 40; const x = Math.max(hw + 30, Math.min(W - hw - 30, x0)); const y = Math.max(470, Math.min(H - 300, y0 - 70)); const lf = f - b.from; const o = Math.min(1, lf / 3, (b.to - f) / 5);
      return <div key={i} style={{position: 'absolute', left: x - 320, width: 640, top: y - 96, textAlign: 'center', opacity: o, transform: `scale(${0.75 + 0.25 * outE(lf / 5)})`, transformOrigin: '50% 100%'}}>
        <span style={{display: 'inline-block', fontFamily: MONO, fontSize: 40, padding: '12px 24px', borderRadius: 20, background: '#F4F1E8', color: '#121212', boxShadow: '0 10px 28px rgba(0,0,0,0.45)', whiteSpace: 'nowrap'}}>{typed(b.text, f, b.from, 1.8) || ' '}</span>
        <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '13px solid transparent', borderRight: '13px solid transparent', borderTop: '16px solid #F4F1E8'}} /></div>; })}
    {LABS.map((l, i) => { if (f < l.from || f >= l.to || shot.set !== 'esc') return null; const [x, y, ok] = project(c, l.at(f)); if (!ok) return null; const lf = f - l.from; const o = Math.min(1, lf / 3, (l.to - f) / 4);
      return <div key={i} style={{position: 'absolute', left: Math.max(30, Math.min(W - 330, x - 150)), top: Math.max(300, Math.min(H - 260, y - 40)), width: 300, textAlign: 'center', opacity: o, transform: `rotate(-4deg) scale(${0.6 + 0.4 * outE(lf / 5)})`}}>
        <span style={{fontFamily: DISP, fontSize: 64, letterSpacing: '0.04em', color: '#FFF', background: '#D7262E', padding: '2px 22px 0', borderRadius: 10, boxShadow: '0 8px 26px rgba(0,0,0,0.5)'}}>{l.text}</span></div>; })}
    {/* hook, frame 0 */}
    {f < 144 && <div style={{position: 'absolute', top: 250, left: 60, right: 60, textAlign: 'center', opacity: Math.min(1, (144 - f) / 10)}}>
      <div style={{fontFamily: DISP, fontSize: 62, lineHeight: 1.08, color: '#FFFFFF', textShadow: '0 4px 22px rgba(0,0,0,0.85)', minHeight: 70}}>{typed('EVERY MONTH, THE SAME STAMP.', f, 2, 1.6)}</div>
      <div style={{fontFamily: DISP, fontSize: 62, lineHeight: 1.08, color: LIME, textShadow: '0 4px 22px rgba(0,0,0,0.85)', marginTop: 10}}>{typed('WOULD YOU STEP OFF?', f, 24, 1.6)}</div></div>}
    {/* end line */}
    {f >= 1356 && <div style={{position: 'absolute', top: 560, left: 70, right: 70, textAlign: 'center'}}>
      <div style={{fontFamily: DISP, fontSize: 66, lineHeight: 1.1, color: '#FFFFFF', textShadow: '0 4px 26px rgba(0,0,0,0.6)'}}>{typed("TAG THE BRO WHO'D", f, 1356, 1.5)}</div>
      <div style={{fontFamily: DISP, fontSize: 66, lineHeight: 1.1, color: LIME, textShadow: '0 4px 26px rgba(0,0,0,0.6)'}}>{typed('COME BACK DOWN FOR YOU.', f, 1378, 1.5)}</div></div>}
    {/* flashes + fades */}
    <AbsoluteFill style={{background: '#FFF8EA', opacity: f >= 1050 && f < 1070 ? (f < 1056 ? k01(f, 1050, 1056) : 1 - k01(f, 1056, 1070)) : 0}} />
    <AbsoluteFill style={{background: '#000', opacity: f >= 1416 ? k01(f, 1416, 1439) : 0}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 58%, rgba(0,0,0,0.45) 100%)'}} />
  </AbsoluteFill>);
};

/* ================= composition ================= */
const useFonts = () => {
  const [h] = React.useState(() => delayRender('nr-fonts')); const [ok, setOk] = React.useState(false);
  React.useEffect(() => { Promise.all([new FontFace(DISP, `url(${staticFile('InterDisplay-Black.otf')})`).load(), new FontFace(MONO, `url(${staticFile('Inter-Bold.otf')})`).load()])
    .then((fs) => { fs.forEach((x) => document.fonts.add(x)); setOk(true); continueRender(h); }); }, [h]);
  return ok;
};
export const DownEscalator: React.FC = () => {
  const f = useCurrentFrame(); const ok = useFonts(); const shot = shotAt(f); const c = shot.cam(f);
  if (!ok) return null;
  const bg = shot.set === 'factory' ? '#0A1214' : shot.set === 'esc' ? '#0B1020' : '#F3C9A6';
  const fog: [string, number, number] | undefined = shot.set === 'factory' ? ['#0C1517', 14, 70] : shot.set === 'esc' ? ['#0E1426', 18, 120] : undefined;
  return (<AbsoluteFill style={{background: '#000'}}>
    <Scene3 c={c} bg={bg} fog={fog} env={shot.set === 'roof' ? 0.5 : 0.3} exp={shot.set === 'roof' ? 1.0 : shot.set === 'factory' ? 1.4 : 1.25}>
      {shot.set === 'factory' && <Factory f={f} />}{shot.set === 'esc' && <Escalator f={f} />}{shot.set === 'roof' && <Roof f={f} />}
    </Scene3>
    <Overlay f={f} c={c} />
  </AbsoluteFill>);
};
void BEAT; void runP; void ease; void M;
