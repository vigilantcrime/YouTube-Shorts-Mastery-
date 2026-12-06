/* STEP OFF: the NewRich "rat race → the top" reel, rebuilt on the reference's own beats (see PLAN2.md, second by second).
   Small, readable sets: one wheel hall → one door → one rainy plain → one staircase → one rooftop welcome.
   1344 frames = 44.8 s at 30 fps, 150 BPM grid (1 beat = 12 frames). Every text object is clip-checked (debug prop). */
import React, {useMemo} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import * as THREE from 'three';
import {Scene3, Cam, V3, M, Sign, Inst, project, lerp, lv, clamp01, outE, rnd, textTex, toWorld, W, H} from '../goat/bb/kit';
import {Suit, FigS, Pose, P, STAND, pelvisY, walkP, runP, climbP, SITP, CROUCH, FALLEN, mixP, keyP, Extras, Extra, Look, suitPoints} from './kit';

export const SO_DUR = 1344;
const k01 = (f: number, a: number, b: number) => clamp01((f - a) / Math.max(1e-6, b - a));
const sm = (x: number) => { const t = clamp01(x); return t * t * (3 - 2 * t); };
const kv = (f: number, ks: [number, V3][], e = sm): V3 => { if (f <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [a, A] = ks[i], [b, B] = ks[i + 1]; if (f <= b) return lv(A, B, e((f - a) / Math.max(1, b - a))); } return ks[ks.length - 1][1]; };
const kn = (f: number, ks: [number, number][], e = sm) => kv(f, ks.map(([t, n]) => [t, [n, 0, 0] as V3]), e)[0];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const DISP = 'NRDisplay', MONO = 'NRMono';
const GOLD = '#FFC83D';

/* ---------------- looks (the reference: identical grey suits, red ties) ---------------- */
const TIE = '#D3222B';
const YOU_L: Look = {suit: '#5F636B', tie: TIE, shirt: '#F4F2EC'};
const BRO_L: Look = {suit: '#5F636B', tie: TIE, shirt: '#F4F2EC'};
type Who = 'you' | 'bro';
type Hero = {fig: FigS; head: V3};
const heroOf = (look: Look, p0: V3, pose: Pose, ry: number, face: FigS['face'], extra: Partial<FigS> = {}): Hero => {
  /* shoes stay level with the floor unless a pose sets its own ankles (then the sole sits exactly at the pelvisY foot line) */
  const lvl = !extra.ank; const p: V3 = lvl ? [p0[0], p0[1] + 0.013, p0[2]] : p0;
  const fig: FigS = {look, pose, p, ry, face, ...extra, ank: extra.ank ?? [pose.hipL - pose.kneeL, pose.hipR - pose.kneeR]}; const py = extra.ground === false ? 0.95 : pelvisY(pose);
  const lean = pose.lean * Math.PI / 180; const fwd = Math.sin(lean) * 0.86;
  if (fig.sq || pose.headP) { const c = suitPoints(fig).slice(-1)[0].c; return {fig, head: [c.x, c.y, c.z]}; } // a landing squash or a head tilt moves the drawn head: tags and bubbles follow it
  return {fig, head: [p[0] + Math.sin(ry) * fwd, p[1] + py + Math.cos(lean) * 0.86, p[2] + Math.cos(ry) * fwd]};
};

/* ======================= SET 1 · THE WHEEL HALL (f 0–575) ======================= */
const AX = 1.6, RR = 1.35, RUNG_Y = AX - RR + 0.035;
const COLS = [-5.6, -4, -2.4, -0.8, 0.8, 2.4, 4, 5.6], ROWS = [0, -3.4, -6.8];
const YOU_W = 4, BRO_W = 3; // column index of YOU's / BRO's wheel (front row)
const WALL_X = -7.2, DOOR_Z = 2.2;
const tickVal = (i: number, f: number, row = 0) => { if (i === YOU_W && row === 0) return 319514 + Math.floor((f - 132) / 18); const b = [223069, 184033, 319512, 0, 0, 264051, 223084, 199877][i % 8] || 241090 + i * 731; return b + row * 31157 + Math.floor((f + i * 7) / 30); };
const fmt = (c: number) => '$' + Math.floor(c / 100).toLocaleString('en-US') + '.' + String(c % 100).padStart(2, '0');
const tickTex = (txt: string) => textTex(`tk|${txt}`, 256, 96, (g) => { g.fillStyle = '#070A08'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#39F27A'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `52px ${MONO}`; g.fillText(txt, 128, 40); g.font = `17px ${MONO}`; g.globalAlpha = 0.75; g.fillText('SALARY', 128, 80); });
const blankTex = () => textTex('tk|chart', 256, 96, (g) => { g.fillStyle = '#070A08'; g.fillRect(0, 0, 256, 96); g.strokeStyle = 'rgba(57,242,122,0.22)'; g.lineWidth = 1; for (let y = 22; y < 90; y += 22) { g.beginPath(); g.moveTo(14, y); g.lineTo(242, y); g.stroke(); }
  g.strokeStyle = '#39F27A'; g.lineWidth = 5; g.lineJoin = 'round'; g.beginPath(); [70, 64, 68, 58, 60, 50, 54, 44, 46, 38, 40, 30].forEach((y, i) => (i ? g.lineTo(14 + i * 20.7, y) : g.moveTo(14, y))); g.stroke(); });
/* true when a text's 4 corners are partly on screen */
const cropped = (c: Cam, pts: V3[]) => { const pr = pts.map((q) => project(c, q)); if (pr.some((q) => !q[2])) return false; const m = 36; const inn = pr.filter(([x, y]) => x >= m && x <= W - m && y >= m && y <= H - m).length; return inn > 0 && inn < 4; };
const TK_Y = (row: number) => AX + RR + 0.5 + row * 0.5;
const wheelAng = (f: number, i: number, row: number) => { const me = row === 0 && (i === YOU_W || i === BRO_W);
  if (!me) return f * 0.055 + i * 0.7 + row;
  if (i === YOU_W) return f < 180 ? f * 0.055 : 180 * 0.055 + 0.055 * 24 / 2 * sm(k01(f, 180, 204)) * 0.9; // spins down when YOU stops
  return f < 336 ? f * 0.055 + 0.3 : 336 * 0.055 + 0.3 + 0.6 * sm(k01(f, 336, 366)); };
const AIR = (m: boolean) => P(m ? {hipL: 10, hipR: 30, kneeL: 30, kneeR: 50, shL: -30, shR: -30} : {hipL: 30, hipR: 10, kneeL: 50, kneeR: 30, shL: -30, shR: -30});
/* take-off and landing blend through the crouch */
const airPose = (t: number, m: boolean) => (t < 0.35 ? mixP(CROUCH, AIR(m), sm(t / 0.35)) : t > 0.7 ? mixP(AIR(m), CROUCH, sm((t - 0.7) / 0.3)) : AIR(m));
const youHall = (f: number): Hero => {
  const base: V3 = [COLS[YOU_W], RUNG_Y, 0];
  if (f < 288) {
    const pose = f < 180 ? runP(f / 13) : mixP(runP(180 / 13), P({headY: 0}), sm(k01(f, 180, 204)));
    const hy = kn(f, [[190, 0], [204, -38], [216, -38], [228, -72], [276, -72], [287, -40]]);
    return heroOf(YOU_L, base, {...pose, headY: hy}, 0, {brow: 0.3, mouth: f > 204 ? 'flat' : 'none', eyeX: f > 196 ? -1 : 0});
  }
  if (f < 336) { // hop out of the wheel, turn to BRO
    if (f < 300) return heroOf(YOU_L, base, mixP(STAND, CROUCH, sm(k01(f, 292, 300))), 0, {brow: 0.3});
    if (f < 312) { const t = k01(f, 300, 312); const p = lv(base, [COLS[YOU_W], 0, 1.5], t); p[1] += Math.sin(Math.PI * t) * 0.45; return heroOf(YOU_L, p, airPose(t, false), 0, {wide: 0.4}); }
    const pose = mixP(CROUCH, STAND, sm(k01(f, 312, 320))); const ry = kn(f, [[318, 0], [334, -2.33]]);
    return heroOf(YOU_L, [COLS[YOU_W], 0, 1.5], pose, ry, {brow: 0.1}, {sq: f < 316 ? 0.12 * (1 - k01(f, 312, 316)) : 0});
  }
  if (f < 384) { const wave = f >= 338 && f < 368; const w = sm(k01(f, 336, 343)) * (1 - sm(k01(f, 360, 368))); const pose = mixP(STAND, P({shR: 150, elR: 20, aoR: 20 + 18 * Math.sin(f * 0.7)}), w);
    return heroOf(YOU_L, [COLS[YOU_W], 0, 1.5], pose, -2.33, {mouth: wave ? 'o' : 'smile'}); }
  if (f < 432) { const t = k01(f, 410, 430); const p = lv([COLS[YOU_W], 0, 1.5], [0.45, 0, 1.7], sm(t)); const ry = kn(f, [[410, -2.33], [430, -Math.PI / 2]]);
    return heroOf(YOU_L, p, walkP((f - 410) / 14, {}, 0.6 * sm(k01(f, 410, 414)) * (1 - sm(k01(f, 424, 431)))), ry, {mouth: 'smile'}); }
  if (f < 528) return heroOf(YOU_L, [0.45, 0, 1.7], tieArms(f, 'R'), -Math.PI / 2, tieFace(f), {tieOff: f >= 481});
  const x = -4.4 - 0.065 * (f - 528);
  return heroOf(YOU_L, [x, 0, 1.75], walkP((f - 528) / 16), -Math.PI / 2, {brow: 0.3}, {tieOff: true});
};
const broHall = (f: number): Hero => {
  const base: V3 = [COLS[BRO_W], RUNG_Y, 0];
  if (f < 384) {
    const run = runP(f / 13 + 0.37); const pose = f < 336 ? run : mixP(run, STAND, sm(k01(f, 336, 366)));
    const hy = kn(f, [[360, 0], [368, 47], [372, 0]]); const hp = kn(f, [[370, 0], [378, -28]]);
    const dart = f >= 196 && f < 244 ? (Math.sin(f * 0.55) > 0 ? 1 : -1) : f >= 368 && f < 372 ? 1 : 0;
    return heroOf(BRO_L, base, {...pose, headY: hy, headP: hp}, 0, {brow: 0.3, eyeX: dart, wide: f >= 196 && f < 244 ? 0.4 : 0});
  }
  if (f < 396) return heroOf(BRO_L, base, mixP(P({headY: 47}), CROUCH, sm(k01(f, 390, 396))), 0, {brow: 0.2});
  if (f < 408) { const t = k01(f, 396, 408); const p = lv(base, [COLS[BRO_W], 0, 1.5], t); p[1] += Math.sin(Math.PI * t) * 0.45; return heroOf(BRO_L, p, airPose(t, true), 0, {wide: 0.4}); }
  if (f < 432) { const t = k01(f, 412, 430); const p = lv([COLS[BRO_W], 0, 1.5], [-0.45, 0, 1.7], sm(t)); const ry = kn(f, [[412, 0], [430, Math.PI / 2]]);
    return heroOf(BRO_L, p, f < 412 ? mixP(CROUCH, STAND, sm(k01(f, 408, 412))) : walkP((f - 412) / 14, {}, 0.6 * sm(k01(f, 412, 416)) * (1 - sm(k01(f, 424, 431)))), ry, {mouth: 'smile'}); }
  if (f < 528) return heroOf(BRO_L, [-0.45, 0, 1.7], tieArms(f, 'L'), Math.PI / 2, tieFace(f), {tieOff: f >= 481});
  const x = -4.4 - 0.065 * (f - 528);
  return heroOf(BRO_L, [x, 0, 2.65], walkP((f - 528) / 16 + 0.5), -Math.PI / 2, {brow: 0.3}, {tieOff: true});
};
/* handshake (432–456) → hand to the knot (466–480) → rip (480–488) → look down at the ties → at each other */
const tieArms = (f: number, s: 'R' | 'L'): Pose => {
  const A = (sh: number, el: number, ao: number) => (s === 'R' ? P({shR: sh, elR: el, aoR: ao}) : P({shL: sh, elL: el, aoL: ao}));
  const pump = f >= 436 && f < 454 ? Math.sin((f - 436) / 18 * Math.PI * 6) * 7 : 0;
  const shake = {...A(52 + pump, 18, -10)};
  /* reach for the knot: the upper arm swings back first so the hand rises up the shirt front, never out toward the other man */
  type T3 = [number, number, number]; const path = (K: T3[], U: number[], u: number) => { let j = 0; while (j < K.length - 2 && u > U[j + 1]) j++; const v = (u - U[j]) / (U[j + 1] - U[j]); return A(...(K[j].map((x, i) => lerp(x, K[j + 1][i], v)) as T3)); };
  const KN: T3[] = [[4, 10, 6], [-25, 70, -15], [-20, 110, -45], [5, 135, -55]];
  /* the rip: up and out to the side (+z), so the two hands never cross in front */
  const RIP: T3[] = [[5, 135, -55], [20, 140, 30], [50, 110, 70], [85, 10, 75]];
  const pose = f >= 462 && f <= 480 ? path(KN, [0, 0.35, 0.7, 1], sm(k01(f, 462, 471)))
    : f > 480 && f <= 485 ? path(RIP, [0, 0.3, 0.6, 1], 1 - (1 - k01(f, 480, 485)) ** 2)
    : f > 485 && f < 500 ? path([RIP[3], [30, 10, 75], [10, 10, 60], [4, 10, 6]], [0, 0.35, 0.65, 1], sm(k01(f, 485, 500))) // arm drops at the side, not across the front
    : keyP(f, [[432, STAND], [436, shake], [454, shake], [462, STAND]]);
  const hp = kn(f, [[496, 0], [502, 32], [512, 32], [518, 0]]);
  return {...pose, headP: hp, headY: f >= 518 ? 0 : 0};
};
const tieFace = (f: number): FigS['face'] => (f < 462 ? {mouth: 'smile'} : f < 480 ? {brow: 0.5, mouth: 'flat'} : f < 496 ? {wide: 0.6, mouth: 'o'} : f < 518 ? {eyeY: -1, mouth: 'flat'} : {mouth: 'smile'});
/* the two ripped ties: fly out to +z, land flat on the floor */
const tieFly = (f: number, who: Who): {p: V3; r: V3} | null => {
  if (f < 481) return null; const x0 = who === 'you' ? 0.45 : -0.45; const t = (f - 481) / 30;
  const vx = who === 'you' ? 0.35 : -0.35, vz = 2.4, vy = 2.1; let y = 1.3 + vy * t - 4.9 * t * t;
  const land = y <= 0.012; const tl = land ? (vy + Math.sqrt(vy * vy + 4 * 4.9 * 1.288)) / 9.8 : t;
  y = Math.max(0.012, y); const p: V3 = [x0 + vx * tl, y, 1.86 + vz * tl];
  /* the tumble is written backwards from the landed pose and slows to rest on touchdown, so the tie never flips in one frame */
  const R: V3 = [-Math.PI / 2, 0, who === 'you' ? 0.7 : -0.5]; const tlnd = (vy + Math.sqrt(vy * vy + 4 * 4.9 * 1.288)) / 9.8, x = Math.max(0, tlnd - t), g = x * x / (x + 0.12);
  return {p, r: [R[0] - 9 * g, R[1] - 4 * g, R[2] - 6 * g]};
};
const Hall: React.FC<{f: number; c: Cam}> = ({f, c}) => {
  const you = youHall(f), bro = broHall(f);
  const rungs = useMemo(() => Array.from({length: 26}).map((_, k) => (k / 26) * Math.PI * 2), []);
  const rungItems: {p: V3; s: V3; r: V3}[] = []; const spokeItems: {p: V3; s: V3; r: V3}[] = []; const extras: Extra[] = [];
  ROWS.forEach((z, row) => COLS.forEach((x, i) => {
    const a = wheelAng(f, i, row);
    const gate = row === 0 ? (i === YOU_W ? sm(k01(f, 290, 299)) : i === BRO_W ? sm(k01(f, 386, 395)) : 0) : 0;
    rungs.forEach((r0) => { const q = r0 + a; const qq = Math.atan2(Math.sin(q), Math.cos(q)); const g = gate * (qq > -1.4 && qq < 0.95 ? 1 : 0);
      rungItems.push({p: [x + 0.55 * g, AX + Math.sin(q) * RR, z + Math.cos(q) * RR], s: [Math.max(0.001, 1.1 * (1 - g)), 0.04, 0.04], r: [0, 0, 0]}); });
    for (let k = 0; k < 6; k++) { const q = a + k * Math.PI / 3; [-0.55, 0.55].forEach((dx) => spokeItems.push({p: [x + dx, AX + Math.sin(q) * RR / 2, z + Math.cos(q) * RR / 2], s: [0.03, 0.03, RR], r: [-q, 0, 0]})); }
    if (!(row === 0 && (i === YOU_W || i === BRO_W))) { const ph = f / 13 * Math.PI * 2 + i * 1.3 + row; extras.push({p: [x, RUNG_Y, z], leg: Math.sin(ph) * 0.55, arm: -Math.sin(ph) * 0.5, bob: Math.abs(Math.sin(ph)) * 0.04, lean: 0}); }
  }));
  const open = sm(k01(f, 538, 552));
  const ties = (['you', 'bro'] as Who[]).map((w) => tieFly(f, w)).filter((x): x is {p: V3; r: V3} => !!x);
  return (<>
    <hemisphereLight args={['#C9D4E6', '#3A3F47', 1.1]} />
    <directionalLight position={[3, 9, 6]} intensity={1.6} color="#E8EEF8" castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-10} shadow-camera-right={10} shadow-camera-top={10} shadow-camera-bottom={-10} shadow-bias={-0.0004} />
    {/* floor, walls, ceiling */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[40, 40]} /><M c="#4E535A" r={0.85} /></mesh>
    {[1.25, -1.9, -5.2].map((z) => <mesh key={z} position={[0, 0.004, z]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[14.4, 0.06]} /><M c="#D8B43A" r={0.6} /></mesh>)}
    <mesh position={[0, 3.5, -9.6]}><boxGeometry args={[16, 7, 0.2]} /><M c="#3D4148" r={0.9} /></mesh>
    <mesh position={[WALL_X - 0.1, 3.5, -2]} ><boxGeometry args={[0.2, 7, 24]} /><M c="#43474E" r={0.9} /></mesh>
    <mesh position={[7.4, 3.5, -2]}><boxGeometry args={[0.2, 7, 24]} /><M c="#43474E" r={0.9} /></mesh>
    <mesh position={[0, 7, -2]}><boxGeometry args={[16, 0.2, 24]} /><M c="#2A2D32" r={0.9} /></mesh>
    {[-6, -2.6, 0.8, 4.2].map((z) => [-4, 0, 4].map((x) => <mesh key={`${x}${z}`} position={[x, 6.86, z]}><boxGeometry args={[2.6, 0.06, 0.22]} /><meshBasicMaterial color="#F4F8FF" toneMapped={false} /></mesh>))}
    {/* wheels: rims + stands static, rungs/spokes rotate */}
    {ROWS.map((z) => COLS.map((x) => <group key={`${x}${z}`}>
      {[-0.55, 0.55].map((dx) => <mesh key={dx} position={[x + dx, AX, z]} rotation={[0, Math.PI / 2, 0]}><torusGeometry args={[RR, 0.035, 8, 48]} /><M c="#B9BEC6" m={0.7} r={0.35} /></mesh>)}
      {[-0.63, 0.63].map((dx) => <mesh key={dx} position={[x + dx, AX, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.06, 0.06, 0.18, 10]} /><M c="#8D939B" m={0.6} r={0.4} /></mesh>)}
      {[-0.66, 0.66].map((dx) => [-1, 1].map((sd) => <mesh key={`${dx}${sd}`} position={[x + dx, AX / 2, z + sd * 0.45]} rotation={[sd * 0.5, 0, 0]}><boxGeometry args={[0.05, AX * 1.1, 0.05]} /><M c="#6E747C" m={0.5} r={0.5} /></mesh>))}
      {/* salary ticker */}
      {(() => { const row = ROWS.indexOf(z), y = TK_Y(row), hero = row === 0 && x === COLS[YOU_W]; const insert = (f >= 132 && f < 180 && !hero) || (f >= 72 && row > 0); // from the boom-down on, front screens, wheels and posts cross the back rows' numbers: show their charts instead
        return (<><mesh position={[x, (AX + RR + y - 0.22) / 2, z]}><boxGeometry args={[0.04, y - 0.22 - (AX + RR), 0.04]} /><M c="#6E747C" m={0.5} r={0.5} /></mesh>
        <mesh position={[x, y, z]}><boxGeometry args={[1.22, 0.44, 0.08]} /><M c="#0A0C0B" r={0.5} /></mesh>
        <mesh position={[x, y, z + 0.041]}><planeGeometry args={[1.18, 0.4]} /><meshBasicMaterial map={insert || cropped(c, signCorners([x, y, z + 0.05], 1.18, 0.4, 'z')) ? blankTex() : tickTex(fmt(tickVal(COLS.indexOf(x), f, row)))} toneMapped={false} /></mesh></>); })()}
    </group>))}
    <Inst id="rungs" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#C9CDD3" m={0.6} r={0.35} items={rungItems} max={700} />
    <Inst id="spokes" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#AEB3BA" m={0.6} r={0.35} items={spokeItems} max={320} shadow={false} />
    <Extras items={extras} suit="#5F636B" tie={TIE} max={30} />
    {/* the door on the left wall, red sign above */}
    <group position={[WALL_X, 0, DOOR_Z]}>
      <mesh position={[0.02, 1.2, 0]}><boxGeometry args={[0.06, 2.5, 1.5]} /><M c="#2B2E33" /></mesh>
      <mesh position={[0.053, 1.15, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[1.25, 2.3]} /><meshBasicMaterial color={new THREE.Color('#1C1E22').lerp(new THREE.Color('#FFF6E2'), sm(k01(f, 540, 556)))} toneMapped={false} /></mesh>
      <group position={[0.08, 0, 0.62]} rotation={[0, -open * 1.9, 0]}><mesh position={[0, 1.15, -0.62]}><boxGeometry args={[0.05, 2.3, 1.24]} /><M c="#C7B79A" r={0.6} /></mesh>
        <mesh position={[0.04, 1.1, -1.1]}><sphereGeometry args={[0.04, 10, 8]} /><M c="#D9C27A" m={0.8} r={0.3} /></mesh></group>
      <Sign text="EXIT AT OWN RISK" p={[0.12, 2.8, 0]} ry={Math.PI / 2} w={1.9} h={0.42} bg="#C21F26" fg="#FFFFFF" font={DISP} glow={0.9} />
      <pointLight position={[1.0, 2.8, 0]} intensity={4} distance={5} color="#FF3B30" />
      <pointLight position={[-0.6, 1.4, 0]} intensity={open * 30} distance={12} color="#FFF3D8" />
    </group>
    {ties.map((t, i) => <group key={i} position={t.p} rotation={t.r}><mesh><boxGeometry args={[0.07, 0.42, 0.014]} /><M c={TIE} r={0.5} /></mesh><mesh position={[0, 0.23, 0]}><boxGeometry args={[0.05, 0.05, 0.02]} /><M c={TIE} r={0.5} /></mesh></group>)}
    <Suit s={you.fig} /><Suit s={bro.fig} />
  </>);
};

/* ======================= SET 2 · OUTSIDE IN THE RAIN (f 576–719) ======================= */
const outZ = (f: number) => (f < 584 ? -0.4 : -0.4 + 0.042 * (f - 584));
const outHero = (who: Who, f: number): Hero => {
  const x = who === 'you' ? 0.45 : -0.45; const z = outZ(f); const walking = f >= 584;
  const pose = walkP((f - 584) / 16 + (who === 'bro' ? 0.5 : 0), {headY: kn(f, [[698, 0], [704, who === 'you' ? -25 : 25], [710, who === 'you' ? -25 : 25], [716, 0]])}, walking ? sm(k01(f, 584, 594)) : 0);
  return heroOf(who === 'you' ? YOU_L : BRO_L, [x, 0, z], pose, 0, {brow: 0.3, mouth: f >= 700 ? 'smile' : 'flat'}, {tieOff: true});
};
const Dome: React.FC<{k: string; stops: [number, string][]}> = ({k, stops}) => <mesh><sphereGeometry args={[380, 32, 24]} /><meshBasicMaterial map={textTex(k, 16, 512, (g) => { const gr = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, 16, 512); })} side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>;
const Rain: React.FC<{f: number; c: V3; eye: V3; n?: number}> = ({f, c, eye, n = 650}) => {
  const items = Array.from({length: n}).map((_, i) => ({p: [c[0] + (rnd(i) - 0.5) * 16, c[1] + 7 - ((f * 0.62 + rnd(i + 3) * 14) % 14), c[2] + (rnd(i + 1) - 0.5) * 16] as V3, s: [0.012, 0.5, 0.012] as V3, r: [0, 0, 0.12] as V3})).filter((it) => Math.hypot(it.p[0] - eye[0], it.p[1] - eye[1], it.p[2] - eye[2]) > 2.6);
  return <Inst id="rain" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#C8D0DA" r={0.3} e={0.25} items={items} max={n} shadow={false} />;
};
const Outside: React.FC<{f: number; c: Cam}> = ({f, c}) => {
  const you = outHero('you', f), bro = outHero('bro', f);
  return (<>
    <Dome k="so-rain" stops={[[0, '#2C3038'], [0.45, '#575C66'], [0.5, '#6A6F78'], [1, '#3A3D42']]} />
    <hemisphereLight args={['#AEB6C2', '#2E3136', 1.0]} />
    <directionalLight position={[-4, 8, 6]} intensity={1.2} color="#DCE3EE" castShadow shadow-mapSize-width={1024} shadow-mapSize-height={1024} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300]} /><M c="#45484D" r={0.35} m={0.15} /></mesh>
    {/* the lone door frame they came out of */}
    <group position={[0, 0, -0.9]}>
      {[-0.7, 0.7].map((x) => <mesh key={x} position={[x, 1.25, 0]} castShadow><boxGeometry args={[0.14, 2.5, 0.18]} /><M c="#2E3135" /></mesh>)}
      <mesh position={[0, 2.55, 0]} castShadow><boxGeometry args={[1.54, 0.14, 0.18]} /><M c="#2E3135" /></mesh>
      <mesh position={[0, 1.2, -0.02]}><planeGeometry args={[1.26, 2.4]} /><meshBasicMaterial color="#FFF4DE" toneMapped={false} /></mesh>
      <pointLight position={[0, 1.4, 0.8]} intensity={10} distance={7} color="#FFE9C4" />
    </group>
    <Rain f={f} c={c.look} eye={c.pos} />
    <Suit s={you.fig} /><Suit s={bro.fig} />
  </>);
};

/* ======================= SET 3 · THE STAIRCASE (f 720–1199) ======================= */
const RISE = 0.2, RUN = 0.3, NST = 62, TOP_Y = NST * RISE, TOP_Z = -NST * RUN;
const stairP = (s: number, x: number): V3 => {
  if (s <= -0.5) return [x, 0, -s * RUN];
  if (s >= NST) return [x, TOP_Y, -s * RUN];
  const y = s < 0.5 ? RISE * (s + 0.5) : RISE * s + 0.1; return [x, Math.min(TOP_Y, y), -s * RUN];
};
/* stair surface height under world z (stepped, exactly the tread boxes) */
const tread = (z: number) => { const s = -z / RUN; if (s < 0) return 0; if (s >= NST) return TOP_Y; return (Math.floor(s) + 1) * RISE; };
const ALPHA = Math.atan2(RISE, RUN); // stair slope
/* the line through the step nosings: what a sitting, lying or crawling body rests on */
const nosing = (z: number) => { const s = -z / RUN; return s < 0 ? Math.max(0, RISE * (s + 1)) : s >= NST ? TOP_Y : Math.min(TOP_Y, RISE * (s + 1)); };
const FSIT = P({lean: 6, hipL: 148, hipR: 138, kneeL: 44, kneeR: 34, shL: 52, shR: 46, elL: 62, elR: 58, aoL: 16, aoR: 16, headP: 8}); // sat down hard: torso upright, legs up the steps
const FALLP = P({lean: -14, hipL: 140, hipR: 126, kneeL: 40, kneeR: 30, shL: 150, shR: 122, elL: 22, elR: 40, aoL: 22, aoR: 30, headP: -14}); // thrown onto their backsides, arms flung up
const CRAWLP = (c: number) => P({lean: 84, hipL: 25 - c * 10, hipR: 25 + c * 10, kneeL: 112, kneeR: 112, shL: 84 + c * 12, shR: 84 - c * 12, elL: 50, elR: 50, headP: -50}); // hands and knees, torso along the slope
/* climbing legs: each shoe plants level on a real tread and swings two treads up over the nosing (two-bone IK) */
const SOLE = 0.083, HIPH = 0.76;
const treadTop = (i: number) => (i < 0 ? 0 : Math.min((i + 1) * RISE, TOP_Y));
const cycleFoot = (s: number, off: number): [number, number] => { const u = (s - off) / 2, k = Math.floor(u), fr = u - k, i0 = 2 * k + off;
  if (fr < 0.6) return [i0 + 0.3, treadTop(i0) + SOLE];
  const e = (fr - 0.6) / 0.4, y0 = treadTop(i0) + SOLE, y1 = treadTop(i0 + 2) + SOLE;
  return [i0 + 0.3 + 2 * sm(e), y0 + (y1 - y0) * sm(Math.min(1, e * 1.7)) + 0.1 * Math.sin(Math.PI * e)]; };
const legIK = (F: number, D: number): [number, number] => { const d = Math.max(0.2, Math.min(0.895, Math.hypot(F, D))); const ph = Math.atan2(F, D), b = Math.acos(d / 0.9);
  return [(ph + b) / D2R, (2 * b) / D2R]; };
const D2R = Math.PI / 180;
type StairMode = 'climb' | 'walk' | 'stand' | 'down' | 'help' | 'pull' | 'shield' | 'brace' | 'crawl' | 'turn' | 'look';
type SH = {s: number; m: StairMode; ry: number; t?: number};
const climbV = 0.06;
const stairState = (who: Who, f: number): SH => {
  const me = who === 'you';
  if (f < 768) { const s = kn(f, [[720, -4.5], [744, -2]]); return {s, m: f < 744 ? 'walk' : 'look', ry: Math.PI}; }
  if (f < 864) { // D1 · DEBT hits YOU at 816, BRO pulls him up
    if (me) { if (f < 816) return {s: 4.6 + climbV * (f - 768), m: 'climb', ry: Math.PI};
      const sh = 4.6 + climbV * 48; if (f < 848) return {s: sh - 2.4 * outE(k01(f, 816, 826)), m: 'down', ry: Math.PI, t: f - 816};
      if (f < 862) return {s: sh - 2.4, m: 'pull', ry: Math.PI, t: f - 848}; return {s: sh - 2.4 + climbV * (f - 862), m: 'climb', ry: Math.PI}; }
    if (f < 816) return {s: 4 + climbV * (f - 768), m: 'climb', ry: Math.PI};
    const sb = 4 + climbV * 48; if (f < 836) return {s: lerp(sb, 6.4, sm(k01(f, 822, 836))), m: f < 822 ? 'stand' : 'turn', ry: kn(f, [[818, Math.PI], [830, 0.15]]), t: f - 816};
    if (f < 862) return {s: 6.4, m: 'help', ry: 0.15, t: f - 836}; return {s: 6.4 + climbV * (f - 862), m: 'climb', ry: kn(f, [[862, 0.15], [870, Math.PI]])};
  }
  if (f < 960) { // D2 · SETBACKS hits BRO at 912, YOU pulls him up
    if (!me) { if (f < 912) return {s: 14 + climbV * (f - 864), m: 'climb', ry: Math.PI};
      const sh = 14 + climbV * 48; if (f < 942) return {s: sh - 2.4 * outE(k01(f, 912, 922)), m: 'down', ry: Math.PI, t: f - 912};
      if (f < 956) return {s: sh - 2.4, m: 'pull', ry: Math.PI, t: f - 942}; return {s: sh - 2.4 + climbV * (f - 956), m: 'climb', ry: Math.PI}; }
    if (f < 912) return {s: 14.6 + climbV * (f - 864), m: 'climb', ry: Math.PI};
    const sb = 14.6 + climbV * 48; if (f < 932) return {s: lerp(sb, 16.4, sm(k01(f, 918, 932))), m: f < 918 ? 'stand' : 'turn', ry: kn(f, [[914, Math.PI], [926, -0.15]]), t: f - 912};
    if (f < 956) return {s: 16.4, m: 'help', ry: -0.15, t: f - 932}; return {s: 16.4 + climbV * (f - 956), m: 'climb', ry: kn(f, [[956, -0.15], [964, -Math.PI]])};
  }
  if (f < 1056) return {s: (me ? 24.4 : 24) + 0.045 * (f - 960), m: 'shield', ry: Math.PI}; // D3 · HATERS
  if (f < 1152) { // D4 · GIVE UP: stop, brace together, smashed back, crawl, stand
    const b = me ? 34.4 : 34; if (f < 1070) return {s: b + 0.05 * (f - 1056), m: 'climb', ry: Math.PI};
    const s0 = b + 0.7; if (f < 1092) return {s: s0, m: 'brace', ry: Math.PI, t: f - 1070};
    const s1 = s0 - 1.6 * outE(k01(f, 1092, 1100)); if (f < 1104) return {s: s1, m: 'down', ry: Math.PI, t: f - 1092};
    if (f < 1128) return {s: s0 - 1.6 + 0.6 * sm(k01(f, 1104, 1127)), m: 'crawl', ry: Math.PI, t: f - 1104};
    if (f < 1140) return {s: s0 - 1.0, m: 'pull', ry: Math.PI, t: f - 1128}; return {s: s0 - 1.0 + climbV * (f - 1140), m: 'climb', ry: Math.PI};
  }
  // E1 · over the top
  const s = f < 1182 ? lerp(me ? 58.8 : 58.4, NST, k01(f, 1152, 1182)) : NST + 2.5 * k01(f, 1182, 1199);
  return {s, m: f < 1182 ? 'climb' : 'walk', ry: Math.PI};
};
const battered = (f: number) => (f >= 1092 ? 1 : f >= 912 ? 0.55 : f >= 816 ? 0.3 : 0);
/* contact solve: in every non-cyclic stair moment the lowest body point rests exactly on the stepped treads (no sinking, no hovering);
   the offset is max-filtered then averaged over neighbouring frames so it never pops */
/* how much a body rests on the step edges (sitting, lying, crawling) rather than standing on the treads */
const lyingW = (who: Who, f: number) => { const st = stairState(who, f); const t = st.t ?? 0;
  if (st.m === 'down') return sm(t / 9); if (st.m === 'crawl') return 1; if (st.m === 'pull') return f >= 1128 ? 1 - sm(t / 12) : 1; return 0; };
const GROUNDED: StairMode[] = ['stand', 'turn', 'down', 'help', 'pull', 'brace', 'crawl', 'look'];
const oCache = new Map<string, number>();
const contactRaw = (who: Who, f: number) => { const key = who + f; const hit = oCache.get(key); if (hit !== undefined) return hit;
  let o = 0; if (f >= 720 && f < 1200 && GROUNDED.length) { const h = stairBlend(who, f); o = -Infinity;
    const wl = lyingW(who, f); const pts = suitPoints(h.fig);
    pts.forEach((q, i) => { const shoe = i % 5 >= 2 && i < 10; o = Math.max(o, (shoe ? tread(q.c.z) : lerp(tread(q.c.z), nosing(q.c.z), wl)) - (q.c.y - q.r)); }); 
    if (LYING.includes(stairState(who, f).m)) o = Math.max(0, o); } // lying bodies are already rested exactly (and eased) in stairRaw: only fix what a cross-fade pushes in
  oCache.set(key, o); return o; };
const coneOff = (who: Who, f: number, sh: Shot) => { let m = -Infinity; for (let k = -8; k <= 8; k++) if (shotAt(f + k) === sh) m = Math.max(m, contactRaw(who, f + k) - (k > 0 ? 0.2 : 0.15) * Math.abs(k)); return m; };
const contactOff = (who: Who, f: number) => { const sh = shotAt(f); let a = 0, w = 0; for (let j = -2; j <= 2; j++) if (shotAt(f + j) === sh) { const q = 3 - Math.abs(j); a += q * coneOff(who, f + j, sh); w += q; } return Math.max(a / w, contactRaw(who, f)); }; // never below the treads; rises ≤8 cm, settles ≤15 cm a frame
const stairHero = (who: Who, f: number): Hero => { const h = stairBlend(who, f); const o = contactOff(who, f); const fig = {...h.fig, p: add(h.fig.p, [0, o, 0])};
  const pts = suitPoints(fig), hc = pts[pts.length - 1].c; return {fig, head: [hc.x, hc.y, hc.z]}; };
const ankOf = (g: FigS): [number, number] => g.ank ?? [(-g.pose.hipL + g.pose.kneeL) * 0.4, (-g.pose.hipR + g.pose.kneeR) * 0.4];
const ankBlend = (a: FigS, b: FigS, u: number): [number, number] | undefined => { if (!a.ank && !b.ank) return undefined; const x = ankOf(a), y = ankOf(b); return [lerp(x[0], y[0], u), lerp(x[1], y[1], u)]; };
const stairBlend = (who: Who, f: number): Hero => {
  const raw = stairRaw(who, f); const m = stairState(who, f).m; const sh = shotAt(f);
  for (let k = 1; k <= 14; k++) { const g = f - k; if (shotAt(g) !== sh) break; const pm = stairState(who, g).m; const win = pm === 'pull' ? 14 : 8; if (pm !== m) { if (k > win || m === 'down' || (m === 'pull' && pm === 'crawl') || (m === 'crawl' && pm === 'down')) break;
    const prev = stairRaw(who, g).fig; const u = sm(k / (win + 1)); const {look, face, pose: _a, p: _b, ry: _c, ...rest} = raw.fig; void _a; void _b; void _c;
    return heroOf(look, lv(prev.p, raw.fig.p, u), mixP(prev.pose, raw.fig.pose, u), lerp(prev.ry ?? 0, raw.fig.ry ?? 0, u), face, {...rest, rx: lerp(prev.rx ?? 0, raw.fig.rx ?? 0, u), ank: ankBlend(prev, raw.fig, u)}); } }
  return raw;
};
const SEATC = 0.1; // hip joint height above the step edges when sat
/* where each ankle is planted (stair index, height) for the stair modes that use leg IK; stand, help and brace finish the step so both feet are down */
const footAt = (st: SH, off: number): [number, number] => {
  const sRef = st.s - Math.floor(st.s) < 0.2 ? st.s : st.m === 'help' ? Math.floor(st.s) + 0.1 : Math.ceil(st.s) + 0.1;
  const plant = st.m === 'brace' || st.m === 'stand' || st.m === 'help';
  return cycleFoot(plant ? lerp(st.s, sRef, sm((st.t ?? 0) / 8)) : st.s, off); };
const LYING: StairMode[] = ['down', 'pull', 'crawl'];
const gCache = new Map<string, [number, number]>();
/* lifts that put the un-grounded body on the steps: [body on the step edges (continuous), extra the shoes need to stand on the treads (steps of one riser)] */
const groundO = (who: Who, f: number): [number, number] => { const key = who + f; const c = gCache.get(key); if (c) return c;
  const h0 = stairRaw(who, f, false); const wl = lyingW(who, f); let ob = -Infinity, ox = -Infinity;
  suitPoints(h0.fig).forEach((q, i) => { const y = q.c.y - q.r; if (i % 5 >= 2 && i < 10) ox = Math.max(ox, tread(q.c.z) - y);
    else { ob = Math.max(ob, nosing(q.c.z) - y); ox = Math.max(ox, lerp(tread(q.c.z), nosing(q.c.z), wl) - y); } });
  const r: [number, number] = [ob, ox - ob]; gCache.set(key, r); return r; };
const stairRaw = (who: Who, f: number, grounded = true): Hero => {
  const st = stairState(who, f); const x = who === 'you' ? 0.45 : -0.45; const ph = f / 14 + (who === 'bro' ? 0.5 : 0);
  const p = stairP(st.s, x); const t = st.t ?? 0; const helpArm = who === 'bro' ? 'R' : 'L';
  let pose: Pose = STAND; let face: FigS['face'] = {brow: 0.35, mouth: 'flat'}; let rx = 0;
  switch (st.m) {
    case 'walk': pose = walkP(ph); break;
    case 'look': pose = P({headP: kn(f, [[746, 0], [756, -34]])}); face = {wide: 0.5, mouth: 'o'}; break;
    case 'climb': pose = climbP(ph); break;
    case 'stand': pose = P({headY: who === 'you' ? -30 : 30}); face = {wide: 0.6, mouth: 'o'}; break;
    case 'turn': pose = walkP(ph, {}, 0.5); face = {brow: 0.5, mouth: 'flat'}; break;
    case 'down': pose = mixP(stairRaw(who, f - t - 1).fig.pose, f >= 1092 ? FALLP : FSIT, sm(t / 9)); /* legs come up after the drop */ face = {blink: 0.6, mouth: 'frown'}; break;
    case 'help': { const reach = helpArm === 'R' ? P({lean: 34, shR: 75, elR: 8, aoR: -8, headP: 24}) : P({lean: 34, shL: 75, elL: 8, aoL: -8, headP: 24}); pose = mixP(STAND, reach, sm(t / 8)); face = {brow: -0.2, mouth: 'flat'}; break; }
    case 'pull': if (f >= 1128) { const u = sm(t / 12); pose = mixP(CRAWLP(0), P({shR: 70, shL: 30, elR: 10}), u); rx = ALPHA * (1 - u); } else { pose = mixP(FSIT, P({...FSIT, shR: 70, shL: 30, elR: 10}), sm(t / 12)); } face = {mouth: 'smile'}; break;
    case 'shield': pose = climbP(ph, {shL: 155, shR: 155, elL: 110, elR: 110, aoL: 18, aoR: 18, headP: 4}, 0.6); face = {blink: 0.5, mouth: 'frown'};
      if (who === 'you' && f >= 998 && f < 1012) pose = {...pose, side: 14 * sm(k01(f, 998, 1002)) * (1 - sm(k01(f, 1002, 1012)))}; break;
    case 'brace': pose = mixP(climbP(ph), P({lean: 26, hipL: 34, hipR: 8, kneeL: 50, kneeR: 20, shL: who === 'you' ? 60 : 10, shR: who === 'you' ? 10 : 60, aoL: who === 'you' ? -40 : 6, aoR: who === 'you' ? 6 : -40, elL: 30, elR: 30}), sm(t / 8)); face = {wide: 0.8, mouth: 'o'}; break;
    case 'crawl': pose = CRAWLP(Math.sin(t * 0.5) * (1 - sm(k01(t, 16, 23)))); rx = ALPHA; face = {blink: 0.4, mouth: 'flat'}; break;
  }
  let ank: [number, number] | undefined; let pp = p;
  if (st.m === 'crawl' && t < 10) { const pv = stairRaw(who, f - t - 1, false).fig, u = sm((t + 1) / 11); // roll forward off the backside onto hands and knees
    const ca: [number, number] = [(-pose.hipL + pose.kneeL) * 0.4, (-pose.hipR + pose.kneeR) * 0.4];
    pose = mixP(pv.pose, pose, u); rx = lerp(pv.rx ?? 0, rx, u); pp = lv(pv.p, p, u); ank = [lerp(ankOf(pv)[0], ca[0], u), lerp(ankOf(pv)[1], ca[1], u)]; }
  if (st.m === 'down' || (st.m === 'pull' && f < 1128)) { // sat on a step edge, both feet planted flat on the treads above
    const down = st.m === 'down'; let L = 0; if (!down) while (stairState(who, f - t + L).m === 'pull') L++;
    const stA = down ? stairState(who, f - t - 1) : stairState(who, f - t + L); // the standing stance it comes from (hit) or goes to (hauled up)
    const u = down ? 0 : k01(t, 2, L), uB = sm(u); // getting up: hip and feet travel together, so the foot passes well in front of the hip
    const w = down ? sm(t / 9) : 1 - uB; // how far sat
    const sEnd = down ? stairState(who, f - t + 11).s : st.s, yh = lerp(RISE * st.s + 0.1 + HIPH, nosing(-st.s * RUN) + SEATC, w);
    const lift = (k: number) => 0.2 * sm(Math.min(k, 1 - k) / 0.14); // the foot lifts clear of the step edges on its way
    const leg = (off: number, ds: number) => { const i = Math.floor(sEnd + ds), a = footAt(stA, off), b: [number, number] = [i + 0.45, treadTop(i) + SOLE];
      let fs: number, fy: number;
      if (down) { fs = lerp(a[0], b[0], w); fy = lerp(a[1], b[1], w) + lift(w); }
      else { fs = lerp(b[0], a[0], uB); fy = lerp(b[1], a[1], uB) + 0.3 * lift(uB); }
      return legIK((fs - st.s) * RUN, yh - fy); };
    const [hL, kL] = leg(0, 2.4), [hR, kR] = leg(1, 1.9);
    if (!down) pose = mixP(pose, stairRaw(who, f - t + L).fig.pose, sm(u));
    pose = {...pose, hipL: hL, kneeL: kL, hipR: hR, kneeR: kR, outL: 0.06 * w, outR: 0.06 * w}; ank = [hL - kL, hR - kR]; pp = [p[0], yh - pelvisY(pose), p[2]]; }
  if (st.m === 'climb' || st.m === 'shield' || st.m === 'turn' || st.m === 'brace' || st.m === 'stand' || st.m === 'help') {
    const yh = (st.s <= -0.5 ? 0 : st.s >= NST ? TOP_Y : RISE * st.s + 0.1) + HIPH; const fz = Math.cos(st.ry), fi = Math.floor(st.s);
    void fi; const [sL, yL] = footAt(st, 0), [sR, yR] = footAt(st, 1);
    const [hL, kL] = legIK((st.s - sL) * RUN * fz, yh - yL), [hR, kR] = legIK((st.s - sR) * RUN * fz, yh - yR);
    pose = {...pose, hipL: hL, kneeL: kL, hipR: hR, kneeR: kR, outL: 0, outR: 0}; ank = [hL - kL, hR - kR]; pp = [p[0], yh - pelvisY(pose), p[2]];
  }
  if (st.m === 'walk') ank = [pose.hipL - pose.kneeL, pose.hipR - pose.kneeR]; // shoes stay flat on the floor
  const look = {...(who === 'you' ? YOU_L : BRO_L), dust: battered(f) * 0.8, plaster: f >= 1092 ? 1 : 0};
  if (grounded && LYING.includes(st.m)) { // rest on the support surface: exact contact, with the one-riser steps of the treads eased over a few frames
    const sh = shotAt(f); let e = -Infinity;
    for (let k = -6; k <= 6; k++) { const g = f + k; if (shotAt(g) !== sh || !LYING.includes(stairState(who, g).m)) continue; e = Math.max(e, groundO(who, g)[0] + groundO(who, g)[1] - (k > 0 ? 0.05 : 0.08) * Math.abs(k)); }
    pp = [pp[0], pp[1] + Math.max(0, e), pp[2]]; } // only ever lifts: the posed path already lands on the steps, and a lifted foot must stay lifted
  return heroOf(look, pp, pose, st.ry, f >= 1182 ? {mouth: 'smile', blink: 0.2} : face, {tieOff: true, rx, ank});
};
/* boulders: lane x, radius, s at impact, impact frame, speed (steps/frame), label */
type Boulder = {label: string; x: number; R: number; hitS: number; hitF: number; v: number; from: number; to: number; deflect: number; lat?: number; arc?: number};
const BOULDERS: Boulder[] = [
  {label: 'DEBT', x: 0.45, R: 0.7, hitS: 4.6 + climbV * 48 + 2.9, hitF: 816, v: 0.36, from: 784, to: 864, deflect: 2.6, lat: 12, arc: 1.25},
  {label: 'SETBACKS', x: -0.45, R: 0.8, hitS: 14 + climbV * 48 + 3.3, hitF: 912, v: 0.36, from: 880, to: 960, deflect: -2.6},
  {label: 'GIVE UP', x: 0, R: 1.3, hitS: 34.7 + 3.9, hitF: 1092, v: 0.3, from: 1060, to: 1092, deflect: 0},
];
const bPos = (b: Boulder, f: number): V3 => { const s = b.hitS + b.v * (b.hitF - f); const L = b.lat ?? 20, A = b.arc ?? 1.8; const after = f > b.hitF ? k01(f, b.hitF, b.hitF + L) : 0;
  const p = stairP(Math.max(-2, s), b.x + b.deflect * sm(after)); const g = b.deflect !== 0 ? Math.max(0, f - b.hitF - 0.8 * L) ** 2 * 0.035 : 0;
  return [p[0], p[1] + b.R + Math.abs(Math.sin(f * 0.45)) * 0.2 + Math.sin(Math.PI * Math.min(1, after * 1.2)) * A - g, p[2]]; };
const HOP = 2.6;
const HATERS = Array.from({length: 9}).map((_, i) => ({x: (rnd(i * 3) - 0.5) * 2.6, R: 0.16 + rnd(i * 5) * 0.12, start: 966 + i * 7, v: 0.32 + rnd(i * 7) * 0.08}));
// each rock kicks off a step just above the pair and sails over their heads (the arms-up shield), landing below them and rolling on at the camera
const haterPos = (h: typeof HATERS[0], f: number): V3 => { const s = 24 + 0.045 * (f - 960) + 9 - h.v * (f - h.start); const p = stairP(s, h.x); const d = (s - (24.2 + 0.045 * (f - 960))) / 6, hop = Math.abs(d) < 1 ? HOP * (1 - d * d) : 0;
  return [p[0], p[1] + h.R + hop + Math.abs(Math.sin(f * 0.6 + h.x * 3)) * 0.35, p[2]]; };
/* GIVE UP debris: pieces start spread over the boulder's volume and burst out sideways, clear of the climbers just below and
   high over the rails, then drop off the sides of the flight out of frame; anything still over the flight lands on its tread */
const SHARDS = Array.from({length: 22}).map((_, i) => { const sx = i % 2 ? 1 : -1, hx = sx * (0.75 + rnd(i * 11) * 0.25), e = 0.2 + rnd(i * 19) * 0.5, hz = 0.1 + rnd(i * 31) * 0.3, n = Math.hypot(hx, e, hz), d: V3 = [hx / n, e / n, hz / n], sp = 2.6 + rnd(i * 13) * 1.6;
  return {d, v: [d[0] * sp, 2.4 + rnd(i) * 1.6, d[2] * sp * 0.6] as V3, s: 0.2 + rnd(i * 17) * 0.26, w: [4 + rnd(i * 23) * 4, 2 + rnd(i * 29) * 3, i] as V3}; });
const shards = (f: number) => { if (f < 1092) return []; const c = bPos(BOULDERS[2], 1092), R = BOULDERS[2].R;
  return SHARDS.map((h) => { const o: V3 = [c[0] + h.d[0] * R * 0.55, c[1] + h.d[1] * R * 0.55, c[2] + h.d[2] * R * 0.55]; let p = o, tl = (f - 1092) / 30;
    for (let k = 1; k <= f - 1092; k++) { const t = k / 30; const q: V3 = [o[0] + h.v[0] * t, o[1] + h.v[1] * t - 4.9 * t * t, o[2] + h.v[2] * t]; const fl = (Math.abs(q[0]) < 1.7 ? tread(q[2]) : 0) + h.s * 0.75; if (q[1] <= fl && h.v[1] - 9.8 * t < 0) { p = [q[0], fl, q[2]]; tl = t; break; } p = q; }
    return {p, s: h.s, r: [h.w[0] * tl, h.w[1] * tl, h.w[2]] as V3}; }); };
const Stairs: React.FC<{f: number; c: Cam}> = ({f, c}) => {
  const you = f >= 1200 ? topState('you', f) : stairHero('you', f), bro = f >= 1200 ? topState('bro', f) : stairHero('bro', f); // the plaza beat draws the same choreography the tags and bubble follow
  const warm = sm(k01(f, 1092, 1150)); const top = f >= 1152;
  const steps = useMemo(() => Array.from({length: NST}).map((_, i) => ({p: [0, (i + 0.5) * RISE, -(i + 0.5) * RUN] as V3, s: [3.4, RISE, RUN] as V3})), []);
  const body = useMemo(() => Array.from({length: NST}).map((_, i) => ({p: [0, i * RISE * 0.5, -(i + 0.5) * RUN] as V3, s: [3.36, i * RISE, RUN] as V3})), []);
  const dark = useMemo(() => Array.from({length: 190}).map((_, i) => { const a = rnd(i) * Math.PI * 2, r = 1 + Math.sqrt(rnd(i + 1)) * 30, R0 = 1.2 + rnd(i + 3) * 1.0; return {p: [Math.sin(a) * r, 11.0 + rnd(i + 2) * 1.2, -14 + Math.cos(a) * r * 0.7] as V3, s: [R0 * 1.3, R0 * 0.62, R0] as V3}; }).filter((it) => !(Math.abs(it.p[0]) < 4.5 && it.p[2] > -15)), []);
  const white = useMemo(() => Array.from({length: 60}).map((_, i) => { const a = rnd(i + 40) * Math.PI * 2, r = 3 + rnd(i + 41) * 40; const p: V3 = [Math.sin(a) * r, 10.9 + rnd(i + 42) * 0.4, -12 + Math.cos(a) * r * 0.8]; return {p, s: [3.5 + rnd(i + 43) * 3, 0.9, 3 + rnd(i + 44) * 2] as V3}; }).filter((it) => Math.abs(it.p[0]) > 2.6 || it.p[2] > -15 || it.p[2] < -20), []);
  return (<>
    <Dome k={top ? 'so-dusk' : 'so-storm'} stops={top ? [[0, '#6F7BB0'], [0.32, '#E3A27E'], [0.48, '#FFD6A4'], [0.52, '#F6CFAA'], [1, '#E4C3A4']] : [[0, '#3A3F48'], [0.45, '#5E636D'], [0.5, '#6B7079'], [1, '#3A3D42']]} />
    <hemisphereLight args={[top ? '#FFE0C2' : '#B2BAC6', top ? '#B88A6A' : '#2E3136', top ? 1.0 : 0.95]} />
    <directionalLight position={top ? [-6, 22, -40] : [8, 16, 8]} intensity={top ? 2.6 : 1.3} color={top ? '#FFD2A0' : new THREE.Color('#DCE3EE').lerp(new THREE.Color('#FFD6A8'), warm)} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-camera-left={-12} shadow-camera-right={12} shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-far={120} shadow-bias={-0.0004} />
    {top && <directionalLight position={[3, 15, -10]} intensity={1.1} color="#FFE6CC" />}
    {!top && warm > 0 && <spotLight position={[0, 16, -10]} angle={0.45} penumbra={0.8} intensity={warm * 120} distance={0} decay={1.4} color="#FFC98A" />}
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[300, 300]} /><M c="#45484D" r={0.35} m={0.15} /></mesh>
    <Inst id="steps" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#9A9690" r={0.8} items={steps} max={NST} />
    <Inst id="stbody" geo={() => new THREE.BoxGeometry(1, 1, 1)} c="#6C6964" r={0.9} items={body} max={NST} />
    {f < 1200 && [-1.72, 1.72].map((x) => <group key={x}>
      <mesh position={[x, TOP_Y / 2 + 0.95, TOP_Z / 2]} rotation={[Math.atan2(RISE, RUN), 0, 0]}><boxGeometry args={[0.06, 0.06, Math.hypot(TOP_Y, TOP_Z)]} /><M c="#D8B43A" m={0.6} r={0.35} /></mesh>
      {Array.from({length: 16}).map((_, i) => { const s = i * 4; const p = stairP(s, x); return <mesh key={i} position={[x, p[1] + 0.48, p[2]]}><boxGeometry args={[0.04, 0.95, 0.04]} /><M c="#BFA03A" m={0.5} r={0.4} /></mesh>; })}
    </group>)}
    {/* sign arch at the foot */}
    <group position={[0, 0, 0.35]}>
      {f < 768 && [-1.85, 1.85].map((x) => <mesh key={x} position={[x, 1.4, 0]} castShadow><boxGeometry args={[0.12, 2.8, 0.12]} /><M c="#2E3135" /></mesh>)}
      {f < 768 && <Sign text="THE TOP ↑" p={[0, 2.62, 0.07]} w={1.5} h={0.42} bg="#F2EEE4" fg="#1B1B1B" font={DISP} glow={0.25} />}
    </group>
    {/* top plateau */}
    <mesh position={[0, TOP_Y - 0.15, TOP_Z - 20]} receiveShadow><boxGeometry args={[24, 0.3, 40]} /><M c="#E2CBA6" r={0.8} /></mesh>
    {!top && <Inst id="cloudD" geo={() => new THREE.SphereGeometry(1, 28, 18)} c="#5A5F68" r={1} items={dark} max={190} shadow={false} />}
    <Inst id="cloudW" geo={() => new THREE.SphereGeometry(1, 16, 10)} c={top ? '#FBEDE0' : '#5E636C'} r={1} e={top ? 0.15 : 0} items={white} max={60} shadow={false} />
    {top && <TopWorld f={f} />}
    {/* obstacles */}
    {BOULDERS.map((b, i) => (f >= b.from && f < b.to + 40 && !(i === 2 && f >= b.hitF)) && <mesh key={i} position={bPos(b, f)} rotation={[-(b.hitS + b.v * (b.hitF - f)) * 0.5, 0, 0]} castShadow><icosahedronGeometry args={[b.R, 1]} /><meshStandardMaterial color="#6F655C" roughness={0.95} flatShading /></mesh>)}
    {f >= 960 && f < 1056 && HATERS.map((h, i) => f >= h.start && <mesh key={i} position={haterPos(h, f)} rotation={[f * 0.3, i, 0]} castShadow><icosahedronGeometry args={[h.R, 0]} /><meshStandardMaterial color="#5E5751" roughness={0.95} flatShading /></mesh>)}
    {shards(f).map((s, i) => <mesh key={i} position={s.p} rotation={s.r} castShadow><icosahedronGeometry args={[s.s, 0]} /><meshStandardMaterial color="#6F655C" roughness={0.95} flatShading /></mesh>)}
    {f < 1092 && <Rain f={f} c={c.look} eye={c.pos} />}
    <Suit s={you.fig} /><Suit s={bro.fig} />
  </>);
};

/* ======================= SET 4 · THE TOP (f 1152–1343) ======================= */
const topState = (who: Who, f: number): Hero => {
  const x = who === 'you' ? 0.45 : -0.45; const me = who === 'you';
  const look = {...(me ? YOU_L : BRO_L), dust: 0.8, plaster: 1};
  const z = kn(f, [[1200, TOP_Z - 0.75], [1250, TOP_Z - 3.0]], (t) => t);
  const walking = f < 1250; let pose: Pose = walking ? walkP((f - 1200) / 16 + (me ? 0 : 0.5)) : STAND;
  if (!walking) { const hy = kn(f, [[1252, 0], [1258, me ? -40 : 40], [1290, me ? -40 : 40], [1298, 0]]);
    const arm = keyP(f, [[1262, STAND], [1270, P({shR: 62, elR: 8, aoR: 34, shL: 62, elL: 8, aoL: 34})], [1282, P({shR: 62, elR: 8, aoR: 34, shL: 62, elL: 8, aoL: 34})], [1290, STAND], [1300, STAND], [1308, P({shR: 165, shL: 165, elR: 10, elL: 10, aoR: 20, aoL: 20})]]);
    pose = me ? {...STAND, shR: arm.shR, elR: arm.elR, aoR: arm.aoR, headY: hy} : {...STAND, shL: arm.shL, elL: arm.elL, aoL: arm.aoL, headY: hy};
    if (f >= 1300) pose = {...pose, ...P({shR: arm.shR, shL: arm.shL, elR: arm.elR, elL: arm.elL, aoR: arm.aoR, aoL: arm.aoL, headY: 0})}; }
  return heroOf(look, [x, TOP_Y, z], pose, Math.PI, {mouth: 'smile', blink: f > 1272 && f < 1278 ? 1 : 0}, {tieOff: true});
};
const CROWD: Extra[] = (() => { const a: Extra[] = []; for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1, k = Math.floor(i / 2); a.push({p: [sd * (2.2 + (k % 2) * 0.9), TOP_Y, TOP_Z - 5.5 - Math.floor(k / 2) * 1.7 - (k % 2) * 0.4], ry: -sd * 1.25}); }
  for (let i = 0; i < 5; i++) a.push({p: [-1.6 + i * 0.8, TOP_Y, TOP_Z - 13.5], ry: 0}); return a; })();
const winTex = () => textTex('so-win', 128, 256, (g) => { g.fillStyle = '#E9D3B2'; g.fillRect(0, 0, 128, 256); for (let y = 10; y < 250; y += 18) for (let x = 10; x < 120; x += 20) { g.fillStyle = (x * 7 + y * 3) % 5 === 0 ? '#F7C873' : '#5E6A82'; g.fillRect(x, y, 10, 11); } });
const TopWorld: React.FC<{f: number}> = ({f}) => {
  const towers = useMemo(() => Array.from({length: 11}).map((_, i) => ({x: (i - 5) * 7.5 + (rnd(i) - 0.5) * 2, z: TOP_Z - 50 - rnd(i + 1) * 30, h: 12 + rnd(i + 2) * 20, w: 4 + rnd(i + 3) * 2.5})), []);
  const crowd = CROWD.map((c, i) => ({...c, arm: f >= 1200 ? 0.5 + 0.35 * Math.sin(f * 1.3 + i) : 0}));
  const conf = f >= 1206 ? Array.from({length: 140}).map((_, i) => ({p: [(rnd(i) - 0.5) * 12, TOP_Y + 7 - ((f - 1206) * 0.06 + rnd(i + 1) * 7) % 7, TOP_Z - 2 - rnd(i + 2) * 12] as V3, s: [0.07, 0.11, 0.01] as V3, r: [f * 0.2 + i, f * 0.13, i] as V3})) : [];
  return (<>
    {towers.map((t, i) => <mesh key={i} position={[t.x, TOP_Y + t.h / 2 - 2, t.z]}><boxGeometry args={[t.w, t.h, t.w]} /><meshStandardMaterial map={winTex()} roughness={0.8} /></mesh>)}
    {[-4.8, 4.8, -6.4, 6.4].map((x, i) => <group key={i} position={[x, TOP_Y, TOP_Z - 6 - (i > 1 ? 6 : 0)]}>
      <mesh position={[0, 2, 0]} rotation={[0, 0, 0.08]}><cylinderGeometry args={[0.1, 0.16, 4, 8]} /><M c="#8A6A48" /></mesh>
      {Array.from({length: 6}).map((_, k) => <mesh key={k} position={[Math.cos(k) * 0.7, 4.0, Math.sin(k) * 0.7]} rotation={[Math.sin(k) * 0.6, k, Math.cos(k) * 0.6]}><boxGeometry args={[1.6, 0.05, 0.35]} /><M c="#3F7A4A" /></mesh>)}
    </group>)}
    <Extras items={crowd} suit="#17181B" tie={GOLD} max={40} />
    {conf.length > 0 && <Inst id="conf" geo={() => new THREE.BoxGeometry(1, 1, 1)} c={GOLD} r={0.4} e={0.2} items={conf} max={140} shadow={false} />}
  </>);
};

/* ======================= camera: 20 shots, every move used once ======================= */
type Set = 'hall' | 'out' | 'stairs';
type Shot = {a: number; b: number; set: Set; move: string; cam: (f: number) => Cam};
const mid = (f: number, h: number): V3 => { const a = stairP(stairState('you', f).s, 0.45), b = stairP(stairState('bro', f).s, -0.45); return [0, (a[1] + b[1]) / 2 + h, (a[2] + b[2]) / 2]; };
const sLin = (s0: number, v: number, f: number, f0: number) => s0 + v * (f - f0);
export const SHOTS: Shot[] = [
  {a: 0, b: 72, set: 'hall', move: 'diagonal crane-truck', cam: (f) => { const t = sm(k01(f, 0, 71)); return {pos: lv([-3.4, 5.4, 9.8], [-1.3, 4.3, 8.8], t), look: lv([0.4, 1.9, -2], [0.8, 2.0, -1.4], t), fov: 50}; }},
  {a: 72, b: 132, set: 'hall', move: 'boom down', cam: (f) => { const t = sm(k01(f, 72, 131)); return {pos: lv([0, 5.0, 6.6], [0, 2.5, 6.3], t), look: lv([0, 2.7, 0], [0, 2.0, 0], t), fov: 50}; }},
  {a: 132, b: 180, set: 'hall', move: "worm's-eye slide", cam: (f) => { const t = sm(k01(f, 132, 179)); return {pos: lv([0.45, 2.2, 2.7], [1.15, 2.15, 2.6], t), look: [0.8, 3.42, 0], fov: 50}; }},
  {a: 180, b: 288, set: 'hall', move: 'whip pan', cam: (f) => { const w = k01(f, 228, 240); const e = w * w * (3 - 2 * w); const settle = sm(k01(f, 240, 287));
    const over = f >= 240 ? Math.sin(Math.PI * k01(f, 240, 256)) * 0.35 * (1 - k01(f, 240, 256)) : 0; const creep = sm(k01(f, 240, 287)) * 0.5;
    return {pos: lv([0.3, 1.9, 4.6], [0.0, 1.95, 4.7], settle), look: add(lv([0, 1.75, 0], [WALL_X, 2.3, DOOR_Z], e), [0, 0.05 * creep, -over + creep]), fov: 44}; }},
  {a: 288, b: 336, set: 'hall', move: 'lateral truck', cam: (f) => { const t = sm(k01(f, 288, 335)); return {pos: lv([3.4, 1.7, 4.4], [2.4, 1.6, 4.6], t), look: lv([0.7, 1.3, 0.6], [0.4, 1.3, 0.9], t), fov: 46}; }},
  {a: 336, b: 384, set: 'hall', move: 'pan YOU → BRO', cam: (f) => { const t = sm(k01(f, 360, 376)); return {pos: [2.2, 1.85, 4.6], look: lv([0.2, 1.65, 1.0], [-0.8, 1.9, 0], t), fov: 50}; }},
  {a: 384, b: 432, set: 'hall', move: 'pedestal up', cam: (f) => { const t = sm(k01(f, 384, 431)); return {pos: lv([0.0, 0.6, 6.2], [0.0, 1.75, 6.4], t), look: lv([-0.1, 1.15, 1.2], [0, 1.45, 1.5], t), fov: 54}; }},
  {a: 432, b: 480, set: 'hall', move: 'half orbit', cam: (f) => { const a = lerp(0.55, -0.35, sm(k01(f, 432, 479))); return {pos: [Math.sin(a) * 3.7, 1.65, 1.7 + Math.cos(a) * 3.7], look: [0, 1.35, 1.7], fov: 46}; }},
  {a: 480, b: 528, set: 'hall', move: 'overhead top-down', cam: (f) => { const r = lerp(0, 0.35, sm(k01(f, 480, 527))); return {pos: [0, 5.6, 2.7], look: [0, 0, 2.05], fov: 50, roll: r}; }},
  {a: 528, b: 576, set: 'hall', move: 'steadicam follow', cam: (f) => { const x = Math.max(-6.2, -4.4 - 0.065 * (f - 528)); return {pos: [x + 3.2, 1.75 + Math.sin(f * 0.5) * 0.02, 2.2], look: [x - 4, 1.55, 2.2], fov: 50}; }},
  {a: 576, b: 624, set: 'out', move: 'lens zoom-out', cam: (f) => { const t = sm(k01(f, 576, 623)); return {pos: [5.5, 4.6, 15.5], look: [0, 1.1, 0.4], fov: lerp(22, 34, t)}; }},
  {a: 624, b: 720, set: 'out', move: 'reverse dolly', cam: (f) => { const z = outZ(f); const d = lerp(3.9, 3.5, k01(f, 624, 719)); return {pos: [0, 1.5, z + d], look: [0, 1.45, z], fov: 50}; }},
  {a: 720, b: 768, set: 'stairs', move: 'tilt up', cam: (f) => { const t = sm(k01(f, 728, 766)); return {pos: [0.6, 1.2, 5.2], look: lv([0, 1.9, 1.0], [0, 10.5, -14], t), fov: 50}; }},
  {a: 768, b: 864, set: 'stairs', move: 'parallel diagonal track', cam: (f) => { const p = stairP(kn(f, [[768, 5.2], [816, 6.8], [840, 6.0]]), 0); return {pos: [6.0, p[1] + 1.7, p[2] + 3.4], look: [0, p[1] + 1.15, p[2] + kn(f, [[816, -0.9], [840, 0.1]])], fov: 46}; }},
  {a: 864, b: 960, set: 'stairs', move: 'high rear + Dutch roll', cam: (f) => { const s = kn(f, [[864, 14.3], [912, 16.2]]); const lo = kn(f, [[912, 3.0], [930, 0.6]]); const p = stairP(s - 12.5 - (3.0 - lo) * 0.5, 1.3), l = stairP(s + lo, 0); return {pos: [p[0], p[1] + 5.4, p[2]], look: [l[0], l[1] + 1.2, l[2]], fov: 50, roll: lerp(0, -0.14, sm(k01(f, 864, 959)))}; }},
  {a: 960, b: 1056, set: 'stairs', move: 'frontal crane up', cam: (f) => { const s = sLin(24.2, 0.04, f, 960); const p = stairP(s + 10, 0), l = stairP(s, 0); return {pos: [p[0], p[1] + lerp(1.2, 1.9, sm(k01(f, 960, 1055))), p[2]], look: [l[0], l[1] + 1.15, l[2]], fov: 50}; }},
  {a: 1056, b: 1152, set: 'stairs', move: 'dolly zoom', cam: (f) => { const t = sm(k01(f, 1056, 1092)); const d = lerp(6.0, 9.5, t); const fov = 2 * Math.atan(Math.tan(25 * Math.PI / 180) * 6.0 / d) * 180 / Math.PI; const p = stairP(36.4, 0);
    const sh = f >= 1092 && f < 1104 ? (1 - (f - 1092) / 12) * 0.18 : 0; return {pos: [-d * 0.36, p[1] + 1.4 + Math.sin(f * 2.3) * sh, p[2] - 0.3 + d * 0.93 + Math.cos(f * 2.9) * sh], look: [0, p[1] + 1.1, p[2] - 0.3], fov}; }},
  {a: 1152, b: 1200, set: 'stairs', move: 'jib rise over the lip', cam: (f) => { const t = sm(k01(f, 1152, 1199)); return {pos: [0.3, lerp(TOP_Y + 0.25, TOP_Y + 1.3, t), TOP_Z - 4.4], look: [0, lerp(TOP_Y + 0.6, TOP_Y + 1.05, t), TOP_Z + 0.6], fov: 48}; }},
  {a: 1200, b: 1296, set: 'stairs', move: 'crane up and back', cam: (f) => { const t = sm(k01(f, 1200, 1295)); return {pos: lv([0.6, TOP_Y + 2.1, TOP_Z + 3.4], [0, TOP_Y + 4.6, TOP_Z + 6.6], t), look: lv([0, TOP_Y + 1.3, TOP_Z - 8], [0, TOP_Y + 2.0, TOP_Z - 12], t), fov: 50}; }},
  {a: 1296, b: 1344, set: 'stairs', move: 'helix rise', cam: (f) => { const t = sm(k01(f, 1296, 1343)); const a = lerp(0.25, 1.2, t), r = lerp(8, 13, t); return {pos: [Math.sin(a) * r, TOP_Y + lerp(4.5, 10, t), TOP_Z - 5 + Math.cos(a) * r], look: [0, TOP_Y + 1.2, TOP_Z - 6], fov: 50}; }},
];
const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
const heroAt = (who: Who, f: number): Hero => { const s = shotAt(f).set; if (s === 'hall') return who === 'you' ? youHall(f) : broHall(f); if (s === 'out') return outHero(who, f); return f >= 1200 ? topState(who, f) : stairHero(who, f); };

/* ---- every 3D text object, for the clip check: name + 4 world corners ---- */
const signCorners = (c: V3, w: number, h: number, ax: 'x' | 'z'): V3[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => (ax === 'x' ? [c[0], c[1] + v * h / 2, c[2] + u * w / 2] : [c[0] + u * w / 2, c[1] + v * h / 2, c[2]]) as V3);
const texts3D = (f: number): {name: string; pts: V3[]}[] => {
  const s = shotAt(f).set;
  if (s === 'hall') return [{name: 'EXIT sign', pts: signCorners([WALL_X + 0.12, 2.8, DOOR_Z], 1.9, 0.42, 'x')}];
  if (s === 'stairs' && f < 768) return [{name: 'THE TOP sign', pts: signCorners([0, 2.62, 0.43], 1.5, 0.42, 'z')}];
  return [];
};
/* a text is "clipped" when it is readable (> 24 px tall) and some, not all, of its corners are on screen */
export const clipList = (f: number, c: Cam) => texts3D(f).filter((t) => { const pr = t.pts.map((p) => project(c, p)); const front = pr.filter((q) => q[2]); if (front.length < 4) return false;
  const inn = pr.filter(([x, y]) => x >= 0 && x <= W && y >= 0 && y <= H).length; const hpx = Math.abs(pr[2][1] - pr[1][1]); return inn > 0 && inn < 4 && hpx > 24; }).map((t) => t.name);

/* ======================= 2D overlay ======================= */
const SAFE = {l: 60, r: W - 60, t: 230, b: H - 330};
const TAG_OFF = new Set([0, 2, 8, 9, 12, 19]); // establishing, ticker insert, overhead, steadicam and tilt-up from behind (tags would crowd the EXIT / THE TOP signs), helix
type Bub = {who: Who; from: number; to: number; text: string};
const BUBS: Bub[] = [{who: 'you', from: 340, to: 364, text: 'you coming?'}, {who: 'bro', from: 1204, to: 1232, text: 'we made it.'}];
type Lab = {from: number; to: number; text: string; at: (f: number) => V3};
const LABS: Lab[] = [
  {from: 794, to: 828, text: 'DEBT', at: (f) => bPos(BOULDERS[0], f)},
  {from: 890, to: 924, text: 'SETBACKS', at: (f) => add(bPos(BOULDERS[1], f), [0, BOULDERS[1].R * 0.8, 0])},
  {from: 972, to: 1016, text: 'HATERS', at: (f) => { const a = heroAt('you', f).head, b = heroAt('bro', f).head; return [0, Math.max(a[1], b[1]) + 0.68, (a[2] + b[2]) / 2]; }}, // centred above both heads, clear of their arms and tags
  {from: 1068, to: 1094, text: 'GIVE UP', at: (f) => bPos(BOULDERS[2], f)},
];
const pill = (cx: number, w: number) => Math.max(SAFE.l + w / 2, Math.min(SAFE.r - w / 2, cx));
/* tags as placed on frame f (hidden behind bubbles / labels / safe area) */
const tagsAt = (f: number) => { const c = shotAt(f).cam(f); const si = SHOTS.indexOf(shotAt(f));
  const tags = TAG_OFF.has(si) || (f >= 556 && f < 590) ? [] : (['bro', 'you'] as Who[]).map((w) => { const h = heroAt(w, f).head; const [x, y, ok] = project(c, [h[0], h[1] + 0.34, h[2]]); return {w, x, y, ok}; })
    .filter((t) => t.ok && t.x > SAFE.l && t.x < SAFE.r && t.y > SAFE.t && t.y < SAFE.b && !BUBS.some((b) => b.who === t.w && f >= b.from && f < b.to));
  if (tags.length === 2 && Math.abs(tags[0].x - tags[1].x) < 148 && Math.abs(tags[0].y - tags[1].y) < 60) { const m = (tags[0].x + tags[1].x) / 2; const l = tags[0].x < tags[1].x ? 0 : 1; tags[l].x = m - 74; tags[1 - l].x = m + 74; }
  for (const t of tags) { const o = heroAt(t.w === 'you' ? 'bro' : 'you', f).head; const [hx, hy, hok] = project(c, o); const [, ht] = project(c, [o[0], o[1] + 0.2, o[2]]);
    const r = Math.abs(hy - ht) + 6; const oy = Math.min(t.y, hy + r) - Math.max(t.y - 50, hy - r); // a tag never sits on the other man's face: slide it clear sideways
    if (hok && oy > 0) { const need = r + 58 - Math.abs(t.x - hx); if (need > 0) t.x += Math.sign(t.x - hx || 1) * need * Math.min(1, oy / 24); } }
  const labBoxes = LABS.filter((l) => f >= l.from && f < l.to).map((l) => { const [x0, y0, ok] = project(c, l.at(f)); const w = l.text.length * 44 + 40; return ok ? {x: pill(x0, w), y: Math.max(SAFE.t + 40, Math.min(SAFE.b - 40, y0)), w} : null; }).filter((b): b is {x: number; y: number; w: number} => !!b);
  for (let i = tags.length - 1; i >= 0; i--) if (labBoxes.some((b) => Math.abs(tags[i].x - b.x) < b.w / 2 + 70 && Math.abs(tags[i].y - 34 - b.y) < 80)) tags.splice(i, 1);
  return tags; };
/* tag positions eased over a few frames so a running man's head bob doesn't shake his tag */
const tagCache = new Map<number, ReturnType<typeof tagsAt>>(); const tagsC = (f: number) => { let t = tagCache.get(f); if (!t) { t = tagsAt(f); tagCache.set(f, t); } return t; };
const tagsSmooth = (f: number) => { const sh = shotAt(f); return tagsC(f).map((t) => { let x = 0, y = 0, w = 0;
  for (let k = -3; k <= 3; k++) { const g = f + k; if (g < sh.a || g >= sh.b) continue; const u = tagsC(g).find((q) => q.w === t.w); if (!u) continue; const q = 4 - Math.abs(k); x += q * u.x; y += q * u.y; w += q; }
  x /= w; y /= w; const s = clamp01((Math.hypot(x - t.x, y - t.y) - 8) / 16); // averaging only removes jitter: on a real fast move (a hop, a fall) the tag stays on the head
  return {...t, x: lerp(x, t.x, s), y: lerp(y, t.y, s)}; }); };
/* a tag that is about to be hidden, or that would only show for a moment, fades instead of blinking */
const tagAlpha = (w: Who, f: number) => { const sh = shotAt(f); const on = (g: number) => tagsAt(g).some((t) => t.w === w);
  if (!on(f)) return 0; let a = f, b = f; while (a - 1 >= sh.a && f - a < 12 && on(a - 1)) a--; while (b + 1 < sh.b && b - f < 12 && on(b + 1)) b++;
  const atStart = a === sh.a, atEnd = b === sh.b - 1; if (!atStart && !atEnd && b - a < 10) return 0;
  return Math.min(1, atStart ? 1 : (f - a + 1) / 5, atEnd ? 1 : (b - f + 1) / 5); };
const Overlay: React.FC<{f: number; c: Cam; debug?: boolean}> = ({f, c, debug}) => {
  const si = SHOTS.indexOf(shotAt(f));
  const tags = tagsSmooth(f).map((t) => ({...t, o: tagAlpha(t.w, f)})).filter((t) => t.o > 0.01); void si;
  const cut = SHOTS.find((s) => s.a === f) ? 0 : 1;
  return (<AbsoluteFill style={{pointerEvents: 'none'}}>
    {tags.map((t) => { const w = 136; const sc = cut; void sc;
      return <div key={t.w} style={{position: 'absolute', left: pill(t.x, w) - w / 2, top: t.y - 52, width: w, textAlign: 'center', opacity: t.o}}>
        <span style={{display: 'inline-block', fontFamily: DISP, fontSize: 34, letterSpacing: '0.05em', padding: '5px 18px 3px', borderRadius: 999, background: '#FFFFFF', color: '#111', boxShadow: '0 0 0 2px rgba(17,17,17,0.5), 0 4px 12px rgba(0,0,0,0.35)'}}>{t.w.toUpperCase()}</span>
        <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '8px solid transparent', borderRight: '8px solid transparent', borderTop: '10px solid #FFFFFF'}} /></div>; })}
    {BUBS.map((b, i) => { if (f < b.from || f >= b.to) return null; const h = heroAt(b.who, f).head; const [x0, y0, ok] = project(c, [h[0], h[1] + 0.34, h[2]]); if (!ok) return null;
      const w = b.text.length * 30 + 64; const x = pill(x0, w); const y = Math.max(SAFE.t + 90, Math.min(SAFE.b, y0 - 64)); const lf = f - b.from; const o = Math.min(1, (b.to - f) / 4);
      return <div key={i} style={{position: 'absolute', left: x - w / 2, width: w, top: y - 90, textAlign: 'center', opacity: o, transform: `scale(${0.8 + 0.2 * outE(lf / 4)})`, transformOrigin: '50% 100%'}}>
        <span style={{display: 'inline-block', fontFamily: MONO, fontSize: 50, padding: '12px 26px', borderRadius: 20, background: '#FFFFFF', color: '#111', boxShadow: '0 8px 24px rgba(0,0,0,0.4)', whiteSpace: 'nowrap'}}>{b.text}</span>
        <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: '15px solid #FFFFFF'}} /></div>; })}
    {LABS.map((l, i) => { if (f < l.from || f >= l.to) return null; const [x0, y0, ok] = project(c, l.at(f)); if (!ok) return null; const w = l.text.length * 44 + 40;
      if (x0 < SAFE.l - 40 || x0 > SAFE.r + 40 || y0 < SAFE.t - 40 || y0 > SAFE.b + 200) return null;
      const x = pill(x0, w), y = Math.max(SAFE.t + 40, Math.min(SAFE.b - 40, y0)); const lf = f - l.from;
      const o = Math.min(1, lf / 2, (l.to - f) / 3) * clamp01(1 - (Math.max(Math.abs(x - x0), Math.abs(y - y0)) - 30) / 80); // a label held inside the safe area while its rock is still off-frame fades, never sits on empty stairs
      return <div key={i} style={{position: 'absolute', left: x - w / 2, width: w, top: y - 40, textAlign: 'center', opacity: o, transform: `scale(${0.7 + 0.3 * outE(lf / 4)})`}}>
        <span style={{fontFamily: DISP, fontSize: 72, color: '#FFFFFF', WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', letterSpacing: '0.02em', whiteSpace: 'nowrap'}}>{l.text}</span></div>; })}
    {/* hook, readable on frame 0 */}
    {f < 72 && <div style={{position: 'absolute', top: SAFE.t + 20, left: SAFE.l, right: W - SAFE.r, textAlign: 'center', opacity: Math.min(1, (72 - f) / 6)}}>
      <div style={{fontFamily: DISP, fontSize: 84, lineHeight: 1.05, color: '#FFFFFF', WebkitTextStroke: '8px #111', paintOrder: 'stroke fill'}}>SAME WHEEL.</div>
      {f >= 12 && <div style={{fontFamily: DISP, fontSize: 84, lineHeight: 1.05, color: GOLD, WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', transform: `scale(${0.8 + 0.2 * outE((f - 12) / 4)})`}}>SAME SALARY.</div>}</div>}
    {/* end line */}
    {f >= 1240 && <div style={{position: 'absolute', top: SAFE.t + 40, left: SAFE.l, right: W - SAFE.r, textAlign: 'center'}}>
      <div style={{fontFamily: DISP, fontSize: 80, lineHeight: 1.06, color: '#FFFFFF', WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', transform: `scale(${0.8 + 0.2 * outE((f - 1240) / 4)})`}}>TAG THE BRO</div>
      {f >= 1252 && <div style={{fontFamily: DISP, fontSize: 80, lineHeight: 1.06, color: GOLD, WebkitTextStroke: '8px #111', paintOrder: 'stroke fill', transform: `scale(${0.8 + 0.2 * outE((f - 1252) / 4)})`}}>YOU'D CLIMB WITH.</div>}</div>}
    <AbsoluteFill style={{background: '#FFF8EA', opacity: f >= 556 && f < 592 ? (f < 576 ? sm(k01(f, 556, 575)) : 1 - k01(f, 576, 591)) : 0}} />
    <AbsoluteFill style={{background: '#000', opacity: f >= 1316 ? k01(f, 1316, 1343) : 0}} />
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 60%, rgba(0,0,0,0.35) 100%)'}} />
    {debug && (() => { const cl = clipList(f, c); return cl.length ? <div style={{position: 'absolute', left: 0, top: 0, width: 200, height: 60, background: '#FF0000', color: '#fff', fontSize: 14}}>{cl.join(', ')}</div> : null; })()}
  </AbsoluteFill>);
};

/* ======================= composition ======================= */
const useFonts = () => {
  const [h] = React.useState(() => delayRender('so-fonts')); const [ok, setOk] = React.useState(false);
  React.useEffect(() => { Promise.all([new FontFace(DISP, `url(${staticFile('InterDisplay-Black.otf')})`).load(), new FontFace(MONO, `url(${staticFile('Inter-Bold.otf')})`).load()])
    .then((fs) => { fs.forEach((x) => document.fonts.add(x)); setOk(true); continueRender(h); }); }, [h]);
  return ok;
};
export const StepOff: React.FC<{debug?: boolean}> = ({debug}) => {
  const f = useCurrentFrame(); const ok = useFonts(); const shot = shotAt(f); const c = shot.cam(f);
  if (!ok) return null;
  const top = f >= 1152;
  const bg = shot.set === 'hall' ? '#2A2D32' : top ? '#F3C9A6' : '#4A4E56';
  const fog: [string, number, number] | undefined = shot.set === 'hall' ? ['#33373D', 12, 34] : top ? ['#F2CDB0', 40, 140] : ['#5A5E66', 14, 70];
  return (<AbsoluteFill style={{background: '#000'}}>
    <Scene3 c={c} bg={bg} fog={fog} env={0.35} exp={shot.set === 'hall' ? 1.15 : top ? 1.0 : 1.1}>
      {shot.set === 'hall' && <Hall f={f} c={c} />}{shot.set === 'out' && <Outside f={f} c={c} />}{shot.set === 'stairs' && <Stairs f={f} c={c} />}
    </Scene3>
    <Overlay f={f} c={c} debug={debug} />
  </AbsoluteFill>);
};
void toWorld; void M;
export const __dbg = {shards, HATERS, haterPos, LABS, SAFE, project, pill, heroAt: (w: 'you' | 'bro', f: number) => heroAt(w, f), shotAt: (f: number) => shotAt(f), SHOTS, tread, suitPoints, tagAlpha, tagsAt, tagsSmooth, contactRaw, stairState, nosing, groundO, stairRaw};
