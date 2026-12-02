/* GOAT OF UGC — Reel 15 "The Lighthouse" (they threw stones). One continuous shot, 18 s.
   They throw stones at him, each one an insult. He catches every stone and builds with it, standing on each course as it lands.
   The last, biggest stone — "YOU'LL NEVER SHINE" — cracks open into a lime light. It becomes the lamp of his lighthouse,
   and the beam swings down onto them. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, CROUCH, Figure, J, Look, P, Pose, STAND, armTo, clamp01, fkFeet, flip, kk, laugh, lerp, mixJ, mixPose} from './rig2';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, shake} from './world';

export const R15_DUR = 540;
const HX = 700, CH = 52, NC = 12, T0 = 44, EVERY = 22;
const FT = 330, FCATCH = 342, CRACK = 360, SET = 378, HOUSE = 384, BEAM = 400;
const WORDS = ['NOBODY', 'LOSER', 'FRAUD', 'JOKE', 'BROKE', 'CLOWN', 'FLOP', 'FAKE', 'WEIRDO', 'NO TALENT', 'QUIT', 'LOL'];
const catchT = (i: number) => T0 + i * EVERY;
const placeT = (i: number) => catchT(i) + 10;
const nAt = (f: number) => Array.from({length: NC}).filter((_, i) => f >= placeT(i)).length;
const topY = (n: number) => -n * CH;
const courseW = (k: number) => (k === NC - 1 ? 300 : 220 - k * 5);
const TOPY = topY(NC);
const LAMP: P = [HX - 84, TOPY - 46];

/* ---------- crowd ---------- */
const CROWD = [110, 190, 270, 350, 425];
const WIND: Pose = {t: 186, h: 186, lu: 30, lf: 40, ru: -150, rf: -120, lt: 14, ls: 2, rt: -22, rs: -8};
const THROW: Pose = {t: 168, h: 176, lu: 20, lf: 30, ru: 110, rf: 100, lt: 26, ls: -4, rt: -18, rs: -10};
const SHADE: Pose = {t: 174, h: 160, lu: 20, lf: 10, ru: 150, rf: -110, lt: 8, ls: 2, rt: -8, rs: -2};
const thrower = (i: number) => (i * 3) % 5;
const crowdJ = (k: number, f: number): J => {
  const x = CROWD[k];
  if (f >= BEAM + 34 + k * 4) return fkFeet(mixPose({...STAND, h: 196}, SHADE, kk(f, BEAM + 34 + k * 4, BEAM + 46 + k * 4)), x, 0);
  if (f >= BEAM) return fkFeet(mixPose(STAND, {...STAND, h: 204}, kk(f, BEAM, BEAM + 12)), x, 0);
  const tt = [...Array.from({length: NC}).map((_, i) => (thrower(i) === k ? catchT(i) : -999)), k === 2 ? FCATCH : -999];
  const t = tt.find((q) => f > q - 26 && f < q + 4);
  if (t !== undefined) { const lead = t === FCATCH ? 30 : 16; return fkFeet(f < t - lead ? mixPose(STAND, WIND, kk(f, t - lead - 10, t - lead)) : mixPose(WIND, THROW, kk(f, t - lead, t - lead + 5)), x, 0); }
  if (f < T0 - 10) return fkFeet(laugh(f + k * 5), x, 0);
  return fkFeet({...STAND, h: 182 + 4 * Math.sin(f * 0.2 + k), ru: -16, rf: -40}, x, 0);
};

/* ---------- hero ---------- */
const READY: Pose = {t: 182, h: 168, lu: 70, lf: 110, ru: -70, rf: -110, lt: 16, ls: -6, rt: -16, rs: 6};
const LIFT: Pose = {t: 182, h: 196, lu: 160, lf: 200, ru: -160, rf: -200, lt: 12, ls: -2, rt: -12, rs: 2};
const SLAM: Pose = {t: 160, h: 150, lu: 24, lf: 10, ru: -24, rf: -10, lt: 70, ls: -40, rt: -70, rs: 40};
const IDLE = (f: number): Pose => ({...STAND, h: 172 + 3 * Math.sin(f * 0.15), lu: 14, lf: 8, ru: -14, rf: -8});
const hero = (f: number): J => {
  if (f >= HOUSE) return armTo(fkFeet(mixPose(IDLE(f), {...STAND, h: 186}, kk(f, BEAM, BEAM + 20)), HX + 30, TOPY), 'r', [LAMP[0] + 30, LAMP[1] + 20], -1);
  if (f >= CRACK) { // hold the light, then set it down on the gallery
    const k = kk(f, CRACK + 4, SET); const b = fkFeet(mixPose(LIFT, {...CROUCH, h: 170}, k), lerp(HX, HX + 30, k), TOPY);
    return k > 0 ? armTo(armTo(b, 'l', [lerp(b.lW[0], LAMP[0] + 16, k), lerp(b.lW[1], LAMP[1] + 4, k)], -1), 'r', [lerp(b.rW[0], LAMP[0] + 6, k), lerp(b.rW[1], LAMP[1], k)], -1) : b;
  }
  if (f >= FCATCH - 10) return fkFeet(f < FCATCH ? mixPose(IDLE(f), READY, kk(f, FCATCH - 10, FCATCH - 2)) : f < FCATCH + 8 ? mixPose(READY, {...SLAM, lu: 70, lf: 110, ru: -70, rf: -110}, kk(f, FCATCH, FCATCH + 6)) : mixPose({...SLAM, lu: 70, lf: 110, ru: -70, rf: -110}, LIFT, kk(f, FCATCH + 8, CRACK - 2)), HX, TOPY);
  const n = nAt(f);
  for (let i = 0; i < NC; i++) {
    const t = catchT(i); const base = topY(i);
    if (f >= t - 10 && f < t) return fkFeet(mixPose(IDLE(f), READY, kk(f, t - 10, t - 3)), HX, base);
    if (f >= t && f < t + 6) return fkFeet(mixPose(READY, LIFT, kk(f, t, t + 5)), HX, base);
    if (f >= t + 6 && f < t + 10) return fkFeet(mixPose(LIFT, SLAM, kk(f, t + 6, t + 9)), HX, base);
    if (f >= t + 10 && f < t + 18) { const h = kk(f, t + 10, t + 18); return fkFeet(mixPose(SLAM, IDLE(f), h), HX, lerp(base, topY(i + 1), h) - Math.sin(h * Math.PI) * 34); }
  }
  return fkFeet(IDLE(f), HX, topY(n));
};

/* ---------- stones ---------- */
const Stone: React.FC<{w: number; h: number; word: string; lit?: number; s?: number}> = ({w, h, word, lit = 0, s = 1}) => (
  <g transform={`scale(${s})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill="#55565C" stroke={lit > 0 ? LIME : '#2A2B30'} strokeOpacity={lit > 0 ? 0.5 + 0.5 * lit : 1} strokeWidth={3} />
    <path d={`M${-w / 2 + 10} ${-h / 2 + 8} Q ${-w / 4} ${-h / 2 + 4} ${-w / 8} ${-h / 2 + 10}`} stroke="#7A7B82" strokeWidth={3} fill="none" />
    <circle cx={w / 2 - 16} cy={h / 4} r={3} fill="#3E3F45" /><circle cx={-w / 3} cy={h / 5} r={2.5} fill="#3E3F45" />
    <text x={0} y={6} textAnchor="middle" fontFamily="Mono" fontSize={Math.min(18, (w - 20) / Math.max(4, word.length) * 1.6)} letterSpacing="0.15em" fill={RED}>{word}</text>
  </g>
);
const Tower: React.FC<{f: number}> = ({f}) => {
  const n = nAt(f); const lit = kk(f, BEAM, BEAM + 30);
  return (
    <g>
      {Array.from({length: n}).map((_, k) => { const w = courseW(k); const y = topY(k) - CH / 2; const land = kk(f, placeT(k), placeT(k) + 4);
        return <g key={k} transform={`translate(${HX} ${y + (1 - land) * -16})`}><Stone w={w} h={CH - 4} word={WORDS[k]} lit={lit} /></g>; })}
    </g>
  );
};
const Flying: React.FC<{f: number; hj: J}> = ({f, hj}) => {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < NC; i++) {
    const t = catchT(i); const k = thrower(i);
    if (f >= t - 16 && f < t) { const q = (f - (t - 16)) / 16; const from: P = [CROWD[k] + 30, -250]; const to: P = [HX - 10, topY(i) - 160];
      out.push(<g key={i} transform={`translate(${lerp(from[0], to[0], q)} ${lerp(from[1], to[1], q) - Math.sin(q * Math.PI) * 220}) rotate(${f * 20})`}><Stone w={86} h={40} word={WORDS[i]} /></g>); }
    if (f >= t && f < t + 10) { const m: P = [(hj.lW[0] + hj.rW[0]) / 2, (hj.lW[1] + hj.rW[1]) / 2 - 10]; out.push(<g key={`h${i}`} transform={`translate(${m[0]} ${m[1]})`}><Stone w={lerp(86, courseW(i), kk(f, t + 4, t + 10))} h={lerp(40, CH - 4, kk(f, t + 4, t + 10))} word={WORDS[i]} /></g>); }
  }
  // the big one
  if (f >= FT && f < FCATCH) { const q = (f - FT) / (FCATCH - FT); const from: P = [CROWD[2] + 30, -260]; const to: P = [HX, TOPY - 170];
    out.push(<g key="big" transform={`translate(${lerp(from[0], to[0], q)} ${lerp(from[1], to[1], q) - Math.sin(q * Math.PI) * 300}) rotate(${f * 14})`}><Stone w={170} h={70} word="YOU'LL NEVER SHINE" /></g>); }
  if (f >= FCATCH && f < CRACK) { const m: P = [(hj.lW[0] + hj.rW[0]) / 2, (hj.lW[1] + hj.rW[1]) / 2 - 20]; const shake = f > CRACK - 8 ? Math.sin(f * 3) * 3 : 0;
    out.push(<g key="bigh" transform={`translate(${m[0] + shake} ${m[1]})`}><Stone w={170} h={70} word="YOU'LL NEVER SHINE" />{f > CRACK - 8 && <path d="M-4 -35 L 6 -12 L -6 4 L 8 20 L 0 35" stroke={LIME} strokeWidth={3} fill="none" style={{filter: `drop-shadow(0 0 6px ${LIME})`}} />}</g>); }
  if (f >= CRACK && f < CRACK + 40) { const lf = f - CRACK; const m: P = [HX, TOPY - 230];
    [-1, 1].forEach((d) => out.push(<g key={`half${d}`} transform={`translate(${m[0] + d * (20 + lf * 5)} ${m[1] + lf * lf * 0.9 - lf * 6}) rotate(${d * lf * 9})`} opacity={1 - lf / 40}><rect x={d < 0 ? -85 : 0} y={-35} width={85} height={70} rx={12} fill="#55565C" stroke="#2A2B30" strokeWidth={3} /></g>)); }
  return <g>{out}</g>;
};
const Light: React.FC<{f: number; hj: J}> = ({f, hj}) => {
  if (f < CRACK) return null;
  const at: P = f < SET ? [(hj.lW[0] + hj.rW[0]) / 2, (hj.lW[1] + hj.rW[1]) / 2 - 18] : LAMP;
  const pulse = 1 + 0.08 * Math.sin(f * 0.4);
  return <g transform={`translate(${at[0]} ${at[1]})`}><Glow x={0} y={0} rx={120} ry={120} o={0.35} blur={30} /><circle r={22 * pulse} fill={LIME} style={{filter: `drop-shadow(0 0 18px ${LIME}) drop-shadow(0 0 40px ${LIME})`}} /><circle r={9} fill="#F6FFD0" /></g>;
};
const House: React.FC<{f: number}> = ({f}) => {
  if (f < HOUSE) return null; const k = kk(f, HOUSE, HOUSE + 14);
  const [x, y] = LAMP;
  return (
    <g>
      {[-40, 40].map((d) => <rect key={d} x={x + d - 4} y={y + 30 - 92 * k} width={8} height={92 * k} fill="#9EA3AA" />)}
      <rect x={x - 40} y={y - 62} width={80} height={92} fill="#D4FF1E" opacity={0.06 * k} stroke="#9EA3AA" strokeOpacity={k} strokeWidth={2} />
      <path d={`M${x - 52} ${y - 62} L ${x} ${y - 62 - 46 * k} L ${x + 52} ${y - 62} Z`} fill="#2E3036" stroke="#9EA3AA" strokeWidth={3} opacity={kk(f, HOUSE + 8, HOUSE + 16)} transform={`translate(0 ${-30 * (1 - kk(f, HOUSE + 8, HOUSE + 16))})`} />
      <rect x={x - 150} y={y + 30} width={300} height={6} fill="#9EA3AA" opacity={k} />
      {Array.from({length: 9}).map((_, i) => <rect key={i} x={x - 146 + i * 36} y={y + 2} width={4} height={28} fill="#9EA3AA" opacity={k} />)}
      <rect x={x - 150} y={y} width={300} height={4} fill="#9EA3AA" opacity={k} />
    </g>
  );
};
const beamAng = (f: number) => lerp(-196, -133, kk(f, BEAM + 6, BEAM + 46)); // degrees, 180 = pointing left
const Beam: React.FC<{f: number}> = ({f}) => {
  if (f < BEAM) return null; const on = kk(f, BEAM, BEAM + 6); const a = beamAng(f) * Math.PI / 180; const L = 1500; const sp = 0.16;
  const p1: P = [LAMP[0] + Math.cos(a - sp) * L, LAMP[1] - Math.sin(a - sp) * L], p2: P = [LAMP[0] + Math.cos(a + sp) * L, LAMP[1] - Math.sin(a + sp) * L];
  return (
    <g opacity={on}>
      <defs><radialGradient id="bm" cx={LAMP[0]} cy={LAMP[1]} r={L} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={LIME} stopOpacity={0.55} /><stop offset="1" stopColor={LIME} stopOpacity={0.03} /></radialGradient></defs>
      <polygon points={`${LAMP[0]},${LAMP[1]} ${p1[0]},${p1[1]} ${p2[0]},${p2[1]}`} fill="url(#bm)" style={{filter: 'blur(6px)'}} />
      <line x1={LAMP[0]} y1={LAMP[1]} x2={LAMP[0] + Math.cos(a) * L} y2={LAMP[1] - Math.sin(a) * L} stroke={LIME} strokeOpacity={0.35} strokeWidth={6} style={{filter: 'blur(3px)'}} />
    </g>
  );
};
const inBeam = (x: number, y: number, f: number) => {
  if (f < BEAM) return 0; const a = Math.atan2(-(y - LAMP[1]), x - LAMP[0]) * 180 / Math.PI; let d = a - beamAng(f); while (d > 180) d -= 360; while (d < -180) d += 360; return clamp01(1 - (Math.abs(d) - 6) / 6);
};

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 430, y: -220, z: 1.32, r: 0}], [T0, {x: 450, y: -250, z: 1.22, r: 0}], [catchT(6), {x: 540, y: -430, z: 0.96, r: 0}], [catchT(11), {x: 560, y: -560, z: 0.82, r: 0}],
  [FCATCH, {x: 640, y: -760, z: 0.92, r: 2}], [SET, {x: 700, y: -800, z: 1.05, r: 2.5}], [BEAM + 10, {x: 640, y: -680, z: 0.9, r: 0.5}], [BEAM + 70, {x: 470, y: -400, z: 0.76, r: 0}], [R15_DUR, {x: 470, y: -400, z: 0.74, r: 0}]]);
const camAt = (f: number): Cam => { let c = kf(f); for (let i = 0; i < NC; i++) c = shake(c, f, placeT(i), 5, 3); c = shake(c, f, CRACK, 10, 8); c = shake(c, f, FCATCH, 8, 5); return c; };

const HERO: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const heroLook = (f: number): Look => (f > CRACK ? {color: '#F6F6F0', glow: `rgba(212,255,30,${0.4 + 0.3 * kk(f, CRACK, CRACK + 20)})`, glowR: 16} : HERO);
const crowdLook = (k: number, f: number): Look => { const L = inBeam(CROWD[k], -150, f); const c = Math.round(lerp(169, 235, L)); return {color: `rgb(${c},${c},${Math.round(lerp(164, 200, L))})`, eyes: 1 - L * 0.7, glow: L > 0.3 ? 'rgba(212,255,30,0.5)' : 'rgba(255,45,58,0.25)', glowR: 8}; };
const CAPS: [number, number, string][] = [
  [8, 96, 'THEY THREW STONES.'],
  [110, 214, 'HE CAUGHT EVERY ONE.'],
  [228, 322, 'AND BUILT WITH THEM.'],
  [430, 506, 'NOW THEY HAVE\nTO LOOK UP.'],
];
export const R15_CAPS = CAPS;

export const __probe = {camAt, hero, crowdJ, CROWD, extra: (f: number) => (f >= CRACK ? [LAMP] : [])};
export const GoatReel15: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const hj = hero(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 506, 520)} mark={420} reflect={<>{CROWD.map((_, k) => <Figure key={k} j={crowdJ(k, f)} look={crowdLook(k, f)} />)}</>}>
        <Beam f={f} />
        <Tower f={f} />
        <House f={f} />
        {CROWD.map((_, k) => { const j = crowdJ(k, f); const holding = f < BEAM && !Array.from({length: NC}).some((__, i) => thrower(i) === k && f > catchT(i) - 16 && f < catchT(i) + 30) && !(k === 2 && f > FT - 2 && f < FT + 40);
          return <g key={k}><BlurFig at={(ff) => crowdJ(k, ff)} f={f} look={crowdLook(k, f)} />{holding && <g transform={`translate(${j.rW[0]} ${j.rW[1] + 6})`}><rect x={-14} y={-8} width={28} height={18} rx={6} fill="#55565C" stroke="#2A2B30" strokeWidth={2} /></g>}
            {f > BEAM + 34 + k * 4 && f < BEAM + 76 + k * 4 && <g transform={`translate(${CROWD[k] + 16} ${lerp(-110, -12, kk(f, BEAM + 34 + k * 4, BEAM + 46 + k * 4, (x) => Math.min(1, Math.max(0, x)) ** 2))}) rotate(${(f - BEAM) * 6})`}><rect x={-14} y={-8} width={28} height={18} rx={6} fill="#55565C" stroke="#2A2B30" strokeWidth={2} /></g>}
            {f >= BEAM + 76 + k * 4 && <rect x={CROWD[k] + 2} y={-18} width={28} height={18} rx={6} fill="#55565C" stroke="#2A2B30" strokeWidth={2} />}</g>; })}
        <BlurFig at={hero} f={f} look={heroLook(f)} />
        <Flying f={f} hj={hj} />
        <Light f={f} hj={hj} />
        <Burst f={f} t={CRACK} x={HX} y={TOPY - 230} n={30} spread={2.6} dur={30} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(BUILT|UP\.|CAUGHT)$/} bad={/^(STONES\.|THREW)$/} />
      <Overlays f={f} endAt={508} />
    </Frame>
  );
};
