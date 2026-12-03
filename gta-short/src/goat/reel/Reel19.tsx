/* GOAT OF UGC — Reel 19 "The Weight" (they piled on the pressure). One continuous shot, 17.3 s.
   They put a bar across his shoulders and load it, plate after plate — DOUBT, DEBT, HATE, PRESSURE. He sinks lower with every one,
   and through a glass panel in the floor you see what he's standing on: a giant spring, crushed tighter each time.
   When it can't take any more, it fires. The pressure they piled on launches him onto a lime platform; their plates rain back down on them. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, CROUCH, Figure, J, Look, P, PROUD_P, Pose, STAND, clamp01, fkFeet, flip, kk, laugh, lerp, mixJ, mixPose} from './rig2';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, shake} from './world';

export const R19_DUR = 520;
const HX = 700, P0 = 56, EVERY = 24, NP = 8, SINK = 15; // plates land at P0 + i*EVERY
const LAUNCH = P0 + NP * EVERY + 34, FLY = 60, LANDT = LAUNCH + FLY; // 282, 342
const PLAT = {x0: 1180, x1: 1440, y: -900}; const LANDX = 1300;
const PLATES = ['DOUBT', 'DEBT', 'HATE', 'STRESS', 'SHAME', 'FEAR', 'NO', 'PRESSURE'];
const plateT = (i: number) => P0 + i * EVERY;
const nOn = (f: number) => Array.from({length: NP}).filter((_, i) => f >= plateT(i)).length;
const squeeze = (f: number) => Array.from({length: NP}).reduce((a: number, _, i) => a + kk(f, plateT(i), plateT(i) + 10, (x) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.15; }), 0) / NP; // 0..1
const sink = (f: number) => (f < LAUNCH ? squeeze(f) * NP * SINK : lerp(NP * SINK, -16, kk(f, LAUNCH, LAUNCH + 4)) + (f > LAUNCH + 4 ? 16 * kk(f, LAUNCH + 4, LAUNCH + 14) : 0));

/* ---------- crowd (loaders on both sides) ---------- */
const CROWD = [330, 410, 990, 1070];
const side = (k: number) => (k < 2 ? 1 : -1); // facing
const loader = (i: number) => (i % 2 === 0 ? (i / 2) % 2 : 2 + ((i - 1) / 2) % 2);
const CARRY: Pose = {t: 176, h: 172, lu: 60, lf: 120, ru: 70, rf: 130, lt: 12, ls: 2, rt: -12, rs: -4};
const PUSH: Pose = {t: 170, h: 176, lu: 84, lf: 92, ru: 88, rf: 96, lt: 24, ls: -2, rt: -16, rs: -8};
const COWER: Pose = {t: 172, h: 152, lu: 150, lf: -96, ru: -150, rf: 96, lt: 30, ls: -20, rt: -30, rs: 20};
const LOOKUP: Pose = {...STAND, h: 208, lu: 26, lf: 30, ru: -26, rf: -30};
const crowdJ = (k: number, f: number): J => {
  const x = CROWD[k]; const s = side(k); const fp = (p: Pose) => (s > 0 ? p : flip(p));
  if (f >= LAUNCH + 14) { const c = kk(f, LAUNCH + 14, LAUNCH + 22) * (1 - kk(f, LANDT + 8, LANDT + 24)); return fkFeet(mixPose(mixPose(STAND, LOOKUP, kk(f, LANDT + 8, LANDT + 24)), COWER, c), x, 0); }
  const mine = Array.from({length: NP}).map((_, i) => i).filter((i) => loader(i) === k);
  const i = mine.find((q) => f > plateT(q) - 22 && f < plateT(q) + 6);
  if (i !== undefined) { const t = plateT(i); return fkFeet(fp(f < t - 6 ? CARRY : mixPose(CARRY, PUSH, kk(f, t - 6, t))), x, 0); }
  if (f < 40) return fkFeet(fp(laugh(f + k * 6)), x, 0);
  return fkFeet(fp(mixPose({...STAND, h: 182}, laugh(f + k * 6), 0.45 + 0.2 * Math.sin(f * 0.1 + k))), x, 0);
};

/* ---------- hero ---------- */
const squat = (q: number, f: number): Pose => ({t: 180, h: lerp(176, 150, Math.min(1, q * 1.3)), lu: 74, lf: 172, ru: -74, rf: -172, lt: lerp(8, 64, q), ls: lerp(2, -30, q), rt: -lerp(8, 64, q), rs: -lerp(2, -30, q)});
const RISE: Pose = {t: 180, h: 200, lu: 168, lf: 178, ru: -168, rf: -178, lt: 4, ls: 2, rt: -4, rs: -2};
const flight = (f: number): P => { const u = clamp01((f - LAUNCH - 2) / (FLY - 2)); const a: P = [HX, sink(LAUNCH)], c: P = [1000, -2140], b: P = [LANDX, PLAT.y]; return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]]; };
const hero = (f: number): J => {
  if (f < LAUNCH) { const q = squeeze(f); const up = kk(f, LAUNCH - 22, LAUNCH - 4); const p = squat(q, f); return fkFeet({...p, h: lerp(p.h, 200, up)}, HX, sink(f)); }
  if (f < LANDT) { const [x, y] = flight(f); return fkFeet(mixPose(squat(1, f), RISE, kk(f, LAUNCH, LAUNCH + 6)), x, y); }
  if (f < LANDT + 14) return fkFeet(mixPose(RISE, CROUCH, kk(f, LANDT, LANDT + 6)), LANDX, PLAT.y);
  return fkFeet(mixPose(CROUCH, {...PROUD_P, h: 160}, kk(f, LANDT + 14, LANDT + 34)), LANDX, PLAT.y);
};

/* ---------- bar, plates ---------- */
const plateX = (i: number, j: J) => { const left = i % 2 === 0; const n = Math.floor(i / 2); return left ? j.S[0] - 172 - n * 26 : j.S[0] + 172 + n * 26; };
const Plate: React.FC<{word: string; s?: number; n?: number}> = ({word, s = 1, n = 0}) => (
  <g transform={`scale(${s})`}>
    <ellipse cx={0} cy={0} rx={15} ry={56} fill="#2A2B30" stroke="#55575E" strokeWidth={3} />
    <ellipse cx={-2} cy={0} rx={6} ry={46} fill="#1E1F23" />
    <line x1={0} y1={-56} x2={0} y2={-74 - n * 34} stroke="#888" strokeWidth={1.5} />
    <rect x={-26 - word.length * 6} y={-102 - n * 34} width={52 + word.length * 12} height={28} rx={5} fill="#1A0507" stroke={RED} strokeWidth={1.8} />
    <text x={0} y={-82 - n * 34} textAnchor="middle" fontFamily="Mono" fontSize={17} letterSpacing="0.06em" fill={RED}>{word}</text>
  </g>
);
const Bar: React.FC<{f: number; hj: J}> = ({f, hj}) => {
  const y = (hj.lW[1] + hj.rW[1]) / 2 + 4; const x = hj.S[0];
  if (f >= LAUNCH) { // the bar slips off and drops back onto the plate; plates fly outwards
    const t = f - LAUNCH; const by = lerp(-160 + sink(LAUNCH), -40, kk(t, 0, 16, (q) => clamp01(q) ** 2));
    return (
      <g>
        <g transform={`translate(${HX} ${by}) rotate(${t * 2})`} opacity={1 - kk(f, LANDT + 30, LANDT + 50)}><line x1={-200} y1={0} x2={200} y2={0} stroke="#C9CCD2" strokeWidth={9} strokeLinecap="round" /></g>
        {PLATES.map((w, i) => { const left = i % 2 === 0; const n = Math.floor(i / 2); const x0 = HX + (left ? -1 : 1) * (172 + n * 26), y0 = -160 + sink(LAUNCH); const vx = (left ? -1 : 1) * (5 + n * 2.2 + i * 0.4), vy = -16 - n * 3;
          const land = 18 + n * 4 + i; const tt = Math.min(t, land); const px = x0 + vx * tt, py = Math.min(-56, y0 + vy * tt + 0.9 * tt * tt);
          return <g key={i} transform={`translate(${px} ${py}) rotate(${t < land ? t * (left ? -14 : 14) : (left ? -84 : 84)})`}><Plate word={w} n={Math.floor(i / 2)} /></g>; })}
      </g>
    );
  }
  return (
    <g>
      <line x1={x - 280} y1={y} x2={x + 280} y2={y} stroke="#C9CCD2" strokeWidth={9} strokeLinecap="round" />
      {PLATES.map((w, i) => { const t = plateT(i); if (f < t - 22) return null;
        if (f < t) { const k = loader(i); const lj = crowdJ(k, f); const m: P = [(lj.lW[0] + lj.rW[0]) / 2, (lj.lW[1] + lj.rW[1]) / 2]; const q = kk(f, t - 6, t); const tgt: P = [plateX(i, hj), y];
          return <g key={i} transform={`translate(${lerp(m[0], tgt[0], q)} ${lerp(m[1] - 10, tgt[1], q)})`}><Plate word={w} n={Math.floor(i / 2)} /></g>; }
        const bounce = Math.exp(-(f - t) / 4) * Math.sin((f - t) * 1.6) * 5;
        return <g key={i} transform={`translate(${plateX(i, hj)} ${y + bounce})`}><Plate word={w} n={Math.floor(i / 2)} /></g>; })}
    </g>
  );
};

/* ---------- spring under a glass floor panel ---------- */
const Spring: React.FC<{f: number}> = ({f}) => {
  const top = sink(f) + 14, bot = 330; const n = 8; const glow = kk(f, LAUNCH - 24, LAUNCH) * (1 - kk(f, LAUNCH + 20, LAUNCH + 60));
  const pts = Array.from({length: n * 2 + 1}).map((_, i) => [HX + (i === 0 || i === n * 2 ? 0 : i % 2 ? -70 : 70), lerp(top, bot, i / (n * 2))]);
  return (
    <g>
      <rect x={HX - 110} y={0} width={220} height={350} fill="#0A0C10" stroke="#2E3138" strokeWidth={4} />
      <rect x={HX - 110} y={0} width={220} height={350} fill="#AFC8E8" opacity={0.04} />
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={glow > 0 ? LIME : '#9EA3AA'} strokeWidth={10} strokeLinejoin="round" style={glow > 0 ? {filter: `drop-shadow(0 0 ${14 * glow}px ${LIME})`} : undefined} />
      <rect x={HX - 90} y={bot} width={180} height={14} fill="#3A3D44" />
      <rect x={HX - 86} y={sink(f) - 2} width={172} height={16} rx={3} fill="#55585F" stroke="#2A2B30" strokeWidth={2} />
      <line x1={HX - 110} y1={2} x2={HX + 110} y2={2} stroke="#fff" strokeOpacity={0.25} strokeWidth={2} />
    </g>
  );
};
const Platform: React.FC<{f: number}> = ({f}) => {
  const lit = kk(f, LANDT, LANDT + 30);
  return (
    <g>
      <rect x={PLAT.x0} y={PLAT.y} width={PLAT.x1 - PLAT.x0} height={28} fill="#1A2206" stroke={LIME} strokeWidth={3} style={{filter: `drop-shadow(0 0 ${10 + 12 * lit}px ${LIME})`}} />
      <rect x={PLAT.x1 - 40} y={PLAT.y + 28} width={14} height={-PLAT.y - 28} fill="#22252A" /><rect x={PLAT.x0 + 26} y={PLAT.y + 28} width={14} height={-PLAT.y - 28} fill="#22252A" />
      <Glow x={(PLAT.x0 + PLAT.x1) / 2} y={PLAT.y - 160} rx={300} ry={200} o={0.07 + 0.11 * lit} blur={70} />
    </g>
  );
};

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 700, y: -320, z: 1.02, r: 0}], [P0, {x: 700, y: -290, z: 1.05, r: 0}], [LAUNCH - 4, {x: 700, y: -150, z: 1.22, r: 0}], [LAUNCH + 26, {x: 830, y: -1050, z: 0.86, r: 0}],
  [LANDT, {x: 960, y: -930, z: 0.92, r: 0}], [LANDT + 50, {x: 860, y: -560, z: 0.64, r: 0}], [R19_DUR, {x: 860, y: -560, z: 0.62, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  for (let i = 0; i < NP; i++) c = shake(c, f, plateT(i), 6, 4);
  if (f > LAUNCH - 24 && f < LAUNCH) c = {...c, x: c.x + Math.sin(f * 3.1) * 2.5, y: c.y + Math.cos(f * 2.7) * 2.5};
  c = shake(c, f, LAUNCH, 10, 14); c = shake(c, f, LANDT, 8, 6);
  return c;
};

const HERO: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const heroLook = (f: number): Look => (f > LAUNCH ? {color: '#F6F6F0', glow: `rgba(212,255,30,${0.4 + 0.3 * kk(f, LAUNCH, LAUNCH + 20)})`, glowR: 16} : HERO);
const CROWD_LOOK: Look = {color: '#A9A9A4', eyes: 1, glow: 'rgba(255,45,58,0.25)', glowR: 7};
const CAPS: [number, number, string][] = [
  [6, 58, 'THEY PILED IT ON.'],
  [110, 200, 'EVERY WEIGHT\nPUSHED HIM DOWN.'],
  [212, 268, 'OR SO THEY THOUGHT.'],
  [404, 494, 'PRESSURE IS\nWHAT LAUNCHED HIM.'],
];
export const R19_CAPS = CAPS;
export const __probe = {camAt, hero, crowdJ, CROWD, extra: (f: number) => [] as P[]};

export const GoatReel19: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const hj = hero(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 494, 508)} mark={300} reflect={<>{CROWD.map((_, k) => <Figure key={k} j={crowdJ(k, f)} look={CROWD_LOOK} />)}</>}>
        <Platform f={f} />
        <Spring f={f} />
        {CROWD.map((_, k) => <BlurFig key={k} at={(ff) => crowdJ(k, ff)} f={f} look={CROWD_LOOK} />)}
        <BlurFig at={hero} f={f} look={heroLook(f)} />
        <Bar f={f} hj={hj} />
        <Burst f={f} t={LAUNCH} x={HX} y={-20} n={30} spread={2.6} dur={26} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(LAUNCHED|HIM\.|THOUGHT\.)$/} bad={/^(PILED|DOWN\.|WEIGHT)$/} />
      <Overlays f={f} endAt={496} />
    </Frame>
  );
};
