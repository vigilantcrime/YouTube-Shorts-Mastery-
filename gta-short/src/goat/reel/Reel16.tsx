/* GOAT OF UGC — Reel 16 "The Wind" (they tried to blow him away). One continuous shot, 17.7 s.
   They wave a banner — YOU'LL NEVER FLY — then throw it at him and turn leaf blowers on him, every gust full of words.
   He opens their banner above his head; the lime side catches the wind. The harder they blow, the higher he flies,
   all the way to a lime ledge high above them. Their blowers sputter out. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, Figure, HANG, J, Look, P, PROUD_P, Pose, STAND, clamp01, fkFeet, fkHang, flip, hangSwing, kk, laugh, lerp, mixJ, mixPose, moveJ} from './rig2';
import {Cam, Caption, Frame, Glow, LIME, Overlays, Puff, RED, Stage, camKeys, shake} from './world';

export const R16_DUR = 530;
const CROWD = [110, 190, 270, 350];
const HX = 640, TOSS = 40, CATCH = 56, BLOW = 62, OPEN0 = 100, OPEN1 = 132, LIFT = 152, LAND = 356, FOLD = 376, SPUTTER = 392;
const LEDGE = {x0: 1380, x1: 1720, y: -700}; const LANDX = 1500;
const WORDS = ['GO HOME', 'LIGHTWEIGHT', 'BLOW OFF', 'LOSER', 'NOBODY', 'TOO SMALL', 'BYE', 'DREAM ON', 'FALL', 'JOKE', 'QUIT', 'NEVER'];

/* ---------- crowd ---------- */
const BANNER_UP: Pose = {t: 182, h: 190, lu: 160, lf: 176, ru: -160, rf: -176, lt: 8, ls: 2, rt: -8, rs: -2};
const BLOWP = (f: number, k: number): Pose => { const s = Math.sin(f * 0.6 + k); return {t: 172 + 2 * s, h: 168, lu: 70, lf: 96, ru: 80, rf: 100, lt: 22 + 2 * s, ls: -4, rt: -20, rs: -10}; };
const LOOKUP: Pose = {...STAND, h: 210, lu: 30, lf: 40, ru: 40, rf: 50};
const crowdJ = (k: number, f: number): J => {
  const x = CROWD[k];
  if (f < TOSS) return fkFeet(k === 0 || k === 3 ? BANNER_UP : laugh(f + k * 6), x, 0);
  if (f < BLOW) return fkFeet(mixPose(k === 0 || k === 3 ? BANNER_UP : laugh(f + k * 6), BLOWP(f, k), kk(f, TOSS + 4, BLOW)), x, 0);
  if (f < SPUTTER + k * 6) return fkFeet(BLOWP(f, k), x, 0);
  return fkFeet(mixPose(BLOWP(f, k), LOOKUP, kk(f, SPUTTER + k * 6 + 8, SPUTTER + k * 6 + 24)), x, 0);
};
const nozzle = (j: J): P => [j.rW[0] + 70, j.rW[1] - 6];
const Blower: React.FC<{j: J; f: number; k: number}> = ({j, f, k}) => {
  const dead = f > SPUTTER + k * 6; const drop = kk(f, SPUTTER + k * 6 + 8, SPUTTER + k * 6 + 24);
  const vib = dead ? 0 : Math.sin(f * 2.3 + k) * 1.2;
  return (
    <g transform={`translate(${j.rW[0]} ${j.rW[1] + vib + drop * 30}) rotate(${drop * 50})`}>
      <rect x={-26} y={-4} width={46} height={30} rx={8} fill="#8E1A22" stroke="#2A0A0D" strokeWidth={2} />
      <rect x={-18} y={-14} width={26} height={12} rx={4} fill="#5A1015" />
      <path d={`M18 6 L 74 -2 L 74 10 L 18 18 Z`} fill="#3A3D44" stroke="#1A1B1F" strokeWidth={2} />
      {!dead && <circle cx={-6} cy={10} r={3} fill={RED} style={{filter: `drop-shadow(0 0 4px ${RED})`}} />}
    </g>
  );
};

/* ---------- hero + flight ---------- */
const LEAN: Pose = {t: 194, h: 186, lu: 34, lf: -60, ru: -10, rf: 70, lt: 24, ls: 8, rt: -30, rs: -16};
const ARMS_UP: Pose = {t: 180, h: 196, lu: 168, lf: 176, ru: -168, rf: -176, lt: 12, ls: -2, rt: -12, rs: 2};
const hangD = (() => { const j = fkHang(HANG, [0, 0]); return Math.max(j.lF[1], j.rF[1]) + 8; })();
const P0: P = [HX, 0], P1: P = [1180, -1330], P2: P = [LANDX, LEDGE.y];
const flightU = (f: number) => kk(f, LIFT, LAND, (x) => { const t = clamp01(x); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; });
const feetAt = (u: number): P => [(1 - u) ** 2 * P0[0] + 2 * u * (1 - u) * P1[0] + u * u * P2[0], (1 - u) ** 2 * P0[1] + 2 * u * (1 - u) * P1[1] + u * u * P2[1]];
const grip = (f: number): P => { const [x, y] = feetAt(flightU(f)); const lift = kk(f, LIFT - 6, LIFT + 10); return [x, y - lerp(300, hangD, lift)]; };
const hero = (f: number): J => {
  if (f < CATCH) return fkFeet(mixPose({...STAND, h: 176}, {...STAND, h: 168, lu: 70, lf: 110, ru: -70, rf: -110}, kk(f, TOSS + 4, CATCH)), HX, 0);
  if (f < OPEN0) return fkFeet(mixPose({...STAND, h: 168, lu: 70, lf: 110, ru: -70, rf: -110}, LEAN, kk(f, BLOW, BLOW + 14)), HX + Math.min(1, Math.max(0, (f - BLOW) / 40)) * 18, 0);
  if (f < LIFT) return fkFeet(mixPose(LEAN, ARMS_UP, kk(f, OPEN0, OPEN1)), HX + 18, 0);
  if (f < LAND) { const g = grip(f); const hang = fkHang(hangSwing(f, 0.5), g); const stand = fkFeet(ARMS_UP, HX + 18, 0); return mixJ(stand, hang, kk(f, LIFT, LIFT + 12)); }
  const st = fkFeet(mixPose(ARMS_UP, {...PROUD_P, h: 170}, kk(f, FOLD, FOLD + 20)), LANDX, LEDGE.y);
  return mixJ(fkHang(hangSwing(LAND, 0.5), grip(LAND)), st, kk(f, LAND, LAND + 10));
};

/* ---------- banner / wing ---------- */
const Banner: React.FC<{f: number; hj: J}> = ({f, hj}) => {
  if (f < TOSS) { // held up by the two outer crowd members
    const a = crowdJ(0, f), b = crowdJ(3, f); const x0 = Math.min(a.lW[0], a.rW[0]) - 14, x1 = Math.max(b.lW[0], b.rW[0]) + 14; const y = Math.min(a.lW[1], b.rW[1]) - 10;
    return <g><rect x={x0} y={y} width={x1 - x0} height={58} fill="#EDEDED" stroke="#000" strokeWidth={2} /><text x={(x0 + x1) / 2} y={y + 38} textAnchor="middle" fontFamily="Mono" fontSize={21} letterSpacing="0.08em" fill={RED}>YOU'LL NEVER FLY</text></g>;
  }
  if (f < CATCH) { const q = (f - TOSS) / (CATCH - TOSS); const x = lerp(230, HX, q), y = lerp(-280, -170, q) - Math.sin(q * Math.PI) * 140;
    return <g transform={`translate(${x} ${y}) rotate(${q * 340}) scale(${lerp(1, 0.5, q)})`}><rect x={-120} y={-32} width={240} height={64} fill="#EDEDED" stroke="#000" strokeWidth={2} /><text x={0} y={10} textAnchor="middle" fontFamily="Mono" fontSize={26} fill={RED}>YOU'LL NEVER FLY</text></g>; }
  const open = kk(f, OPEN0, OPEN1); const fold = kk(f, FOLD, FOLD + 18);
  const m: P = [(hj.lW[0] + hj.rW[0]) / 2, (hj.lW[1] + hj.rW[1]) / 2];
  if (open <= 0) return <g transform={`translate(${m[0]} ${m[1]})`}><rect x={-44} y={-16} width={88} height={32} rx={6} fill="#EDEDED" stroke="#000" strokeWidth={2} /><text x={0} y={6} textAnchor="middle" fontFamily="Mono" fontSize={13} fill={RED}>NEVER FLY</text></g>;
  const w = lerp(90, 320, open) * (1 - 0.7 * fold), up = lerp(20, 150, open) * (1 - 0.8 * fold);
  const bank = f > LIFT && f < LAND ? Math.sin(f * 0.07) * 7 + (feetAt(flightU(f + 1))[1] - feetAt(flightU(f))[1]) * 0.6 : 0;
  const lime = kk(f, OPEN0 + 10, OPEN1); const c = lime > 0.5 ? LIME : '#EDEDED';
  return (
    <g transform={`translate(${m[0]} ${m[1]}) rotate(${bank})`}>
      <line x1={-8} y1={0} x2={-w / 2} y2={-up + 10} stroke="#CFCFCF" strokeWidth={2} /><line x1={8} y1={0} x2={w / 2} y2={-up + 10} stroke="#CFCFCF" strokeWidth={2} />
      <line x1={0} y1={0} x2={-w / 6} y2={-up} stroke="#CFCFCF" strokeWidth={1.5} /><line x1={0} y1={0} x2={w / 6} y2={-up} stroke="#CFCFCF" strokeWidth={1.5} />
      <path d={`M${-w / 2} ${-up + 14} Q 0 ${-up - 60 * open} ${w / 2} ${-up + 14} L ${w / 2 - 8} ${-up + 30} Q 0 ${-up - 38 * open} ${-w / 2 + 8} ${-up + 30} Z`} fill={c} stroke={lime > 0.5 ? '#5E7300' : '#000'} strokeWidth={2.5} style={lime > 0.5 ? {filter: `drop-shadow(0 0 ${14 * lime}px ${LIME})`} : undefined} />
      {lime > 0.5 && fold < 0.5 && <text x={0} y={-up - 6} textAnchor="middle" fontFamily="Mono" fontSize={18} letterSpacing="0.3em" fill="#1A2206" opacity={open}>GOATOFUGC</text>}
    </g>
  );
};
const Gusts: React.FC<{f: number; hj: J}> = ({f, hj}) => {
  if (f < BLOW) return null; const on = kk(f, BLOW, BLOW + 8);
  const target = f < LIFT ? [hj.Hd[0] - 20, hj.Hd[1] - 60] : [(hj.lW[0] + hj.rW[0]) / 2, (hj.lW[1] + hj.rW[1]) / 2 - 120];
  return (
    <g opacity={on}>
      {CROWD.map((_, k) => { if (f > SPUTTER + k * 6) return null; const n = nozzle(crowdJ(k, f)); return Array.from({length: 6}).map((__, q) => {
        const t = ((f * 0.045 + q / 6 + k * 0.13) % 1); const x = lerp(n[0], target[0], t), y = lerp(n[1], target[1], t) - Math.sin(t * Math.PI) * (40 + q * 8);
        return <line key={`${k}${q}`} x1={x - 60} y1={y + 6} x2={x} y2={y} stroke="#F2F2F2" strokeOpacity={0.35 * (1 - t)} strokeWidth={3} strokeLinecap="round" />; }); })}
      {WORDS.map((w, i) => { const t0 = BLOW + 6 + i * 26; const t = (f - t0) / 40; if (t < 0 || t > 1 || f > SPUTTER) return null; const k = i % 4; const n = nozzle(crowdJ(k, t0));
        const x = lerp(n[0], target[0], t), y = lerp(n[1], target[1], t) - Math.sin(t * Math.PI) * 60;
        return <text key={i} x={x} y={y} textAnchor="middle" fontFamily="Mono" fontSize={22} letterSpacing="0.12em" fill={RED} opacity={Math.min(1, t * 5) * (1 - t * t)} style={{filter: `drop-shadow(0 0 6px ${RED})`}}>{w}</text>; })}
    </g>
  );
};
const Ledge: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect x={LEDGE.x0} y={LEDGE.y} width={LEDGE.x1 - LEDGE.x0} height={30} fill="#1A2206" stroke={LIME} strokeWidth={3} style={{filter: `drop-shadow(0 0 ${10 + 10 * kk(f, LAND, LAND + 30)}px ${LIME})`}} />
    <rect x={LEDGE.x0 + 40} y={LEDGE.y + 30} width={LEDGE.x1 - LEDGE.x0 - 80} height={6} fill={LIME} opacity={0.3} />
    <Glow x={(LEDGE.x0 + LEDGE.x1) / 2} y={LEDGE.y - 150} rx={300} ry={200} o={0.07 + 0.1 * kk(f, LAND, LAND + 30)} blur={70} />
  </g>
);

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 400, y: -300, z: 1.1, r: 0}], [BLOW, {x: 420, y: -300, z: 1.05, r: 0}], [LIFT, {x: 520, y: -380, z: 0.92, r: 0}], [LAND, {x: 1120, y: -720, z: 0.74, r: 0}], [FOLD + 40, {x: 900, y: -470, z: 0.68, r: 0}], [R16_DUR, {x: 900, y: -470, z: 0.66, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  if (f > LIFT && f < LAND) { const g = grip(f); const k = Math.sin(kk(f, LIFT, LIFT + 40) * Math.PI / 2) * (1 - kk(f, LAND - 50, LAND)); c = {...c, x: lerp(c.x, g[0] - 80, 0.6 * k), y: lerp(c.y, g[1] + 120, 0.6 * k), r: Math.sin(f * 0.07) * 1.6 * k}; }
  c = shake(c, f, LAND, 8, 5);
  return c;
};

const HERO: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const heroLook = (f: number): Look => (f > OPEN1 ? {color: '#F6F6F0', glow: `rgba(212,255,30,${0.35 + 0.3 * kk(f, OPEN1, OPEN1 + 30)})`, glowR: 14} : HERO);
const CROWD_LOOK: Look = {color: '#A9A9A4', eyes: 1, glow: 'rgba(255,45,58,0.25)', glowR: 7};
const CAPS: [number, number, string][] = [
  [6, 58, "THEY SAID HE'D NEVER FLY."],
  [110, 200, 'SO THEY TRIED\nTO BLOW HIM AWAY.'],
  [220, 330, 'THE HARDER THEY BLEW,\nTHE HIGHER HE FLEW.'],
  [420, 504, 'KEEP BLOWING.'],
];
export const R16_CAPS = CAPS;
export const __probe = {camAt, hero, crowdJ, CROWD, extra: (f: number) => [] as P[]};

export const GoatReel16: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const hj = hero(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 502, 516)} mark={600} reflect={<>{CROWD.map((_, k) => <Figure key={k} j={crowdJ(k, f)} look={CROWD_LOOK} />)}{f < LIFT + 20 && <Figure j={hj} look={HERO} />}</>}>
        <Ledge f={f} />
        <Gusts f={f} hj={hj} />
        {CROWD.map((_, k) => { const j = crowdJ(k, f); return <g key={k}><BlurFig at={(ff) => crowdJ(k, ff)} f={f} look={CROWD_LOOK} />{f >= BLOW - 6 && <g opacity={kk(f, BLOW - 6, BLOW)}><Blower j={j} f={f} k={k} /></g>}</g>; })}
        {CROWD.map((_, k) => <Puff key={k} f={f} t={SPUTTER + k * 6} x={nozzle(crowdJ(k, SPUTTER + k * 6))[0]} y={nozzle(crowdJ(k, SPUTTER + k * 6))[1]} size={0.7} />)}
        <BlurFig at={hero} f={f} look={heroLook(f)} />
        <Banner f={f} hj={hj} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(FLY\.|HIGHER|FLEW\.|BLOWING\.)$/} bad={/^(NEVER|BLOW|AWAY\.)$/} />
      <Overlays f={f} endAt={504} />
    </Frame>
  );
};
