/* GOAT OF UGC — Reel 17 "The Arrows" (they took shots at him). One continuous shot, 17.3 s.
   Archers fire insults at him; every arrow misses and sticks in the wall behind him. He jumps, grabs them and climbs
   them like rungs to the top. Their last, biggest arrow — YOU'LL NEVER MAKE IT — lands beside him; he pulls it out
   and plants it as the pole of his lime flag. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, CROUCH, Figure, J, Look, P, Pose, STAND, armTo, clamp01, ease, fkFeet, flip, ik, kk, laugh, lerp, mixJ, mixPose} from './rig2';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, shake} from './world';

export const R17_DUR = 520;
const WX = 760, WTOP = -1100, NA = 12, HIPX = 700;
const Y = (i: number) => -(300 + 70 * i); // arrow rung heights (virtual below 0)
const landA = (i: number) => 30 + i * 20;
const C0 = 110, STEP = 22, K0 = 1, K1 = 10; // climb steps k = 1..10
const climbEnd = C0 + (K1 - K0 + 1) * STEP; // 330
const TOPT = climbEnd + 30, LOB = TOPT + 12, LOBLAND = LOB + 20, PULL = LOBLAND + 8, PLANT = PULL + 30, FLAG = PLANT + 2;
const BIGX = 930, POLEX = 880;
const WORDS = ['LOSER', 'FRAUD', 'NOBODY', 'CRINGE', 'FLOP', 'JOKE', 'FAKE', 'WEIRDO', 'TOO LATE', 'NO TALENT', 'QUIT', 'LOL'];

/* ---------- archers ---------- */
const CROWD = [100, 180, 260, 340];
const shooter = (i: number) => i % 4;
const aimDir = (k: number, tgt: P, j: J): P => { const dx = tgt[0] - j.S[0], dy = tgt[1] - j.S[1]; const l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
const shots = (k: number): [number, P][] => [...Array.from({length: NA}).map((_, i) => i).filter((i) => shooter(i) === k).map((i) => [landA(i), [WX, Y(i)] as P] as [number, P]), ...(k === 1 ? [[LOBLAND, [BIGX, WTOP - 600] as P] as [number, P]] : [])];
const archer = (k: number, f: number): {j: J; draw: number; aim: P | null} => {
  const x = CROWD[k];
  const base = f < 26 ? laugh(f + k * 6) : f > LOBLAND + 10 ? mixPose({...STAND, h: 180}, {...STAND, h: 206}, kk(f, LOBLAND + 10, LOBLAND + 26)) : {...STAND, h: 180 + 3 * Math.sin(f * 0.2 + k)};
  let j = fkFeet(base, x, 0);
  const s = shots(k).find(([t]) => f > t - 26 && f < t - 6);
  if (!s) return {j, draw: 0, aim: null};
  const [t, tgt] = s; const flight = t === LOBLAND ? 20 : 10; const rel = t - flight;
  const draw = f < rel ? kk(f, rel - 14, rel - 2) : 1 - kk(f, rel, rel + 4);
  const d = aimDir(k, tgt, j); const bow: P = [j.S[0] + d[0] * 84, j.S[1] + d[1] * 84]; const str: P = [bow[0] - d[0] * lerp(14, 76, draw), bow[1] - d[1] * lerp(14, 76, draw)];
  j = armTo(armTo(j, 'l', bow, 1), 'r', str, -1);
  return {j, draw, aim: d};
};
const crowdJ = (k: number, f: number) => archer(k, f).j;
const Bow: React.FC<{k: number; f: number}> = ({k, f}) => {
  const a = archer(k, f); const j = a.j; const d = a.aim ?? [0.35, -0.94] as P; const hand = j.lW; const px = -d[1], py = d[0];
  const t1: P = [hand[0] + px * 48 - d[0] * 8, hand[1] + py * 48 - d[1] * 8], t2: P = [hand[0] - px * 48 - d[0] * 8, hand[1] - py * 48 - d[1] * 8];
  const mid: P = a.aim ? j.rW : [hand[0] - d[0] * 10, hand[1] - d[1] * 10];
  const done = f > LOBLAND + 10 ? kk(f, LOBLAND + 10, LOBLAND + 26) : 0;
  return (
    <g opacity={1}>
      <path d={`M${t1[0]} ${t1[1]} Q ${hand[0] + d[0] * 26} ${hand[1] + d[1] * 26} ${t2[0]} ${t2[1]}`} fill="none" stroke="#7A2A2E" strokeWidth={6} strokeLinecap="round" transform={done ? `rotate(${done * 60} ${hand[0]} ${hand[1]})` : undefined} />
      {!done && <path d={`M${t1[0]} ${t1[1]} L ${mid[0]} ${mid[1]} L ${t2[0]} ${t2[1]}`} fill="none" stroke="#DDD" strokeOpacity={0.6} strokeWidth={1.5} />}
      {a.aim && a.draw > 0.05 && <line x1={j.rW[0]} y1={j.rW[1]} x2={j.rW[0] + d[0] * 110} y2={j.rW[1] + d[1] * 110} stroke="#B9AE9C" strokeWidth={4} />}
    </g>
  );
};

/* ---------- arrows ---------- */
const ArrowArt: React.FC<{len?: number; word: string; big?: boolean; stuck?: boolean}> = ({len = 130, word, big, stuck}) => (
  <g>
    <line x1={-len} y1={0} x2={0} y2={0} stroke="#B9AE9C" strokeWidth={big ? 7 : 5} />
    {!stuck && <path d={`M0 0 L -16 -7 L -16 7 Z`} fill="#C9CCD2" transform="translate(10 0)" />}
    <path d={`M${-len} 0 l -14 -10 l 22 0 z M${-len} 0 l -14 10 l 22 0 z`} fill={RED} />
    <rect x={-len * 0.58 - (big ? 92 : 50)} y={-14} width={big ? 184 : 100} height={26} rx={5} fill="#1A0507" stroke={RED} strokeWidth={1.8} />
    <text x={-len * 0.58} y={5} textAnchor="middle" fontFamily="Mono" fontSize={big ? 14 : word.length > 7 ? 12.5 : 15} letterSpacing="0.06em" fill={RED}>{word}</text>
  </g>
);
const Arrows: React.FC<{f: number}> = ({f}) => (
  <g>
    {Array.from({length: NA}).map((_, i) => {
      const t = landA(i); if (f < t - 10) return null; const k = shooter(i);
      if (f < t) { const a = archer(k, t - 11); const from = a.j.rW; const q = (f - (t - 10)) / 10; const to: P = [WX + 8, Y(i)];
        const x = lerp(from[0], to[0], q), y = lerp(from[1], to[1], q) - Math.sin(q * Math.PI) * 50; const ang = Math.atan2(to[1] - from[1] - Math.cos(q * Math.PI) * 50 * 0.9, to[0] - from[0]) * 180 / Math.PI;
        return <g key={i} transform={`translate(${x} ${y}) rotate(${ang})`}><ArrowArt word={WORDS[i]} /></g>; }
      const wob = Math.exp(-(f - t) / 5) * Math.sin((f - t) * 2.2) * 6;
      return <g key={i} transform={`translate(${WX - 2} ${Y(i)}) rotate(${-8 + wob})`}><ArrowArt word={WORDS[i]} stuck /></g>;
    })}
  </g>
);

/* ---------- hero ---------- */
const R = (i: number): number => Y(i);
const HX = 736, FX = 742;
const climbJ = (k: number, p: number): J => {
  const mh = kk(p, 0.08, 0.5), mf = kk(p, 0.5, 0.92);
  const fixedHand: P = [HX, R(k)], movingHand: P = [HX - Math.sin(mh * Math.PI) * 18, lerp(R(k - 1), R(k + 1), mh)];
  const fixedFoot: P = [FX, R(k - 3)], movingFoot: P = [FX - Math.sin(mf * Math.PI) * 24, lerp(R(k - 4), R(k - 2), mf)];
  const hipY = lerp(R(k - 3), R(k - 2), ease(p)) - 92;
  const left = k % 2 === 0;
  return ik({hip: [HIPX, hipY], t: 172, h: 196, lW: left ? movingHand : fixedHand, rW: left ? fixedHand : movingHand, lF: left ? fixedFoot : movingFoot, rF: left ? movingFoot : fixedFoot, face: 1});
};
const COWER: Pose = {t: 176, h: 150, lu: -150, lf: 100, ru: 150, rf: -100, lt: 40, ls: -20, rt: -30, rs: 14};
const hero = (f: number): J => {
  if (f < C0 - 14) { const flinch = Array.from({length: 4}).reduce((a: number, _, i) => Math.max(a, kk(f, landA(i) - 2, landA(i) + 2) * (1 - kk(f, landA(i) + 6, landA(i) + 14))), 0);
    return fkFeet(mixPose(flip({...STAND, h: 176}), flip(COWER), flinch * 0.9), HIPX, 0); }
  if (f < C0) { const st = fkFeet(mixPose(flip(STAND), flip({...CROUCH, h: 200}), kk(f, C0 - 14, C0 - 8)), HIPX, 0); const c = climbJ(K0, 0); const k = kk(f, C0 - 8, C0); const j = mixJ(st, c, k); return {...j, H: [j.H[0], j.H[1] - Math.sin(k * Math.PI) * 40]}; }
  if (f < climbEnd) { const k = K0 + Math.floor((f - C0) / STEP); const p = ((f - C0) % STEP) / STEP; return climbJ(k, p); }
  const last = climbJ(K1, 1);
  if (f < TOPT) { // mantle over the top
    const m = kk(f, climbEnd, TOPT - 8); const up = fkFeet(CROUCH, 800, WTOP); return mixJ(last, up, m);
  }
  if (f < PULL) return fkFeet(mixPose(CROUCH, {...STAND, h: 172}, kk(f, TOPT, TOPT + 12)), 800 + 40 * kk(f, TOPT, LOBLAND), WTOP);
  const b = fkFeet({...STAND, h: 176}, 840, WTOP);
  const grab = kk(f, PULL, PULL + 8); const lift = kk(f, PULL + 8, PULL + 20); const plant = kk(f, PULL + 20, PLANT);
  const hand: P = [lerp(BIGX - 6, POLEX + 4, plant), lerp(WTOP - 160, lerp(WTOP - 160 - 90 * lift, WTOP - 150, plant), grab)];
  if (f < PLANT + 6) return armTo(b, 'r', [lerp(b.rW[0], hand[0], grab), hand[1]], -1);
  return fkFeet(mixPose({...STAND, h: 176}, {t: 180, h: 190, lu: 20, lf: 10, ru: -20, rf: -10, lt: 9, ls: 3, rt: -9, rs: -3}, kk(f, PLANT + 6, PLANT + 20)), 840, WTOP);
};
const BigArrow: React.FC<{f: number; hj: J}> = ({f, hj}) => {
  if (f < LOBLAND - 20) return null;
  if (f < LOBLAND) { const a = archer(1, LOBLAND - 21); const from = a.j.rW; const q = (f - (LOBLAND - 20)) / 20; const to: P = [BIGX, WTOP + 30];
    const x = lerp(from[0], to[0], q), y = lerp(from[1], to[1], q) - Math.sin(q * Math.PI) * 700; const vy = (to[1] - from[1]) - Math.cos(q * Math.PI) * Math.PI * 700, vx = to[0] - from[0];
    return <g transform={`translate(${x} ${y}) rotate(${Math.atan2(vy, vx) * 180 / Math.PI})`}><ArrowArt len={220} word="YOU'LL NEVER MAKE IT" big /></g>; }
  let tip: P, ang: number;
  if (f < PULL + 8) { tip = [BIGX, WTOP + 30]; ang = 90; }
  else if (f < PLANT) { const lift = kk(f, PULL + 8, PULL + 20), plant = kk(f, PULL + 20, PLANT); tip = [lerp(BIGX, POLEX, plant), lerp(WTOP + 30 - 120 * lift, WTOP + 34, plant)]; ang = 90; }
  else { tip = [POLEX, WTOP + 34]; ang = 90; }
  return (
    <g>
      <g transform={`translate(${tip[0]} ${tip[1]}) rotate(${ang})`}><ArrowArt len={220} word="YOU'LL NEVER MAKE IT" big /></g>
      {f > FLAG && <Flag f={f} top={[tip[0], tip[1] - 232]} />}
    </g>
  );
};
const Flag: React.FC<{f: number; top: P}> = ({f, top}) => {
  const k = kk(f, FLAG, FLAG + 18); const w = 170 * k;
  const pts = Array.from({length: 9}).map((_, i) => { const x = (i / 8) * w; return [x, Math.sin(f * 0.3 - i * 0.7) * 8 * (i / 8)]; });
  const d = `M0 0 ${pts.map(([x, y]) => `L ${x} ${y}`).join(' ')} L ${w} ${100 + pts[8][1]} ${pts.slice().reverse().map(([x, y]) => `L ${x} ${100 + y}`).join(' ')} Z`;
  return <g transform={`translate(${top[0] + 4} ${top[1]})`}><path d={d} fill={LIME} stroke="#5E7300" strokeWidth={2.5} style={{filter: `drop-shadow(0 0 ${16 * k}px ${LIME})`}} />{k > 0.8 && <text x={w / 2} y={62 + pts[4][1]} textAnchor="middle" fontFamily="Mono" fontSize={30} letterSpacing="0.2em" fill="#1A2206">GOAT</text>}</g>;
};
const Wall: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect x={WX} y={WTOP} width={700} height={-WTOP} fill="#1C1D21" />
    {Array.from({length: 11}).map((_, r) => <line key={r} x1={WX} y1={WTOP + r * 100} x2={WX + 700} y2={WTOP + r * 100} stroke="#25262B" strokeWidth={3} />)}
    {Array.from({length: 7}).map((_, c) => <line key={c} x1={WX + c * 100} y1={WTOP} x2={WX + c * 100} y2={0} stroke="#25262B" strokeWidth={2} />)}
    <rect x={WX - 4} y={WTOP} width={8} height={-WTOP} fill="#2E3036" />
    <rect x={WX - 10} y={WTOP - 10} width={720} height={14} fill="#33353C" />
    {f > FLAG && <Glow x={POLEX + 80} y={WTOP - 260} rx={280} ry={200} o={0.12 * kk(f, FLAG, FLAG + 20)} blur={60} />}
  </g>
);

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 440, y: -330, z: 1.05, r: 0}], [C0, {x: 520, y: -420, z: 1.0, r: 0}], [climbEnd, {x: 640, y: -1000, z: 0.95, r: 0}], [TOPT, {x: 760, y: -1180, z: 0.95, r: 0}],
  [PLANT + 4, {x: 840, y: -1230, z: 1.08, r: 0}], [PLANT + 50, {x: 600, y: -640, z: 0.74, r: 0}], [R17_DUR, {x: 600, y: -640, z: 0.72, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  if (f > C0 && f < climbEnd + 10) { const hy = hero(f).H[1] - 110; const k = kk(f, C0, C0 + 30) * (1 - kk(f, climbEnd - 10, climbEnd + 10)); c = {...c, y: lerp(c.y, hy, 0.7 * k), x: lerp(c.x, 640, k)}; }
  for (let i = 0; i < NA; i++) c = shake(c, f, landA(i), 4, 3);
  c = shake(c, f, LOBLAND, 8, 6); c = shake(c, f, PLANT, 8, 6);
  return c;
};

const HERO: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const heroLook = (f: number): Look => (f > PLANT ? {color: '#F6F6F0', glow: `rgba(212,255,30,${0.35 + 0.3 * kk(f, PLANT, PLANT + 30)})`, glowR: 14} : HERO);
const CROWD_LOOK: Look = {color: '#A9A9A4', eyes: 1, glow: 'rgba(255,45,58,0.25)', glowR: 7};
const CAPS: [number, number, string][] = [
  [6, 58, 'THEY TOOK AIM AT HIM.'],
  [120, 210, 'EVERY SHOT MISSED\nAND STUCK.'],
  [226, 320, 'HE CLIMBED\nEVERY ONE.'],
  [438, 500, 'NOW IT FLIES\nHIS FLAG.'],
];
export const R17_CAPS = CAPS;
export const __probe = {camAt, hero, crowdJ, CROWD, extra: (f: number) => (f > FLAG ? [[POLEX + 90, WTOP - 180] as P] : [])};

export const GoatReel17: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const hj = hero(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 498, 512)} mark={420} reflect={<>{CROWD.map((_, k) => <Figure key={k} j={crowdJ(k, f)} look={CROWD_LOOK} />)}{f < C0 && <Figure j={hj} look={HERO} />}</>}>
        <Wall f={f} />
        <Arrows f={f} />
        {CROWD.map((_, k) => <g key={k}><BlurFig at={(ff) => crowdJ(k, ff)} f={f} look={CROWD_LOOK} /><Bow k={k} f={f} /></g>)}
        <BlurFig at={hero} f={f} look={heroLook(f)} />
        <BigArrow f={f} hj={hj} />
        <Burst f={f} t={PLANT} x={POLEX} y={WTOP} n={24} spread={2.2} dur={26} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(CLIMBED|FLAG\.|ONE\.)$/} bad={/^(AIM|MISSED|STUCK\.)$/} />
      <Overlays f={f} endAt={500} />
    </Frame>
  );
};
