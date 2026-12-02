/* GOAT OF UGC — Reel 13 "The Pit" (they tried to bury him). One continuous shot, 17.5 s.
   They laugh, shove him into a pit and shovel insults on him. Every load becomes a layer; he shakes it off and steps up.
   The pit fills, the pile keeps rising past them, he takes the lime trophy, and every word they threw turns lime under his feet. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, CROUCH, FLAIL, Figure, J, Look, P, Pose, STAND, clamp01, ease, fkFeet, flip, kk, laugh, lerp, mixJ, mixPose, rotJ, moveJ, armTo, walkFK} from './rig2';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, shake} from './world';

export const R13_DUR = 525;
const PX0 = 560, PX1 = 760, CX = 660, PD = 760; // the pit
const SHOVE = 46, LAND = 82, LOAD0 = 110, EVERY = 12, N_PIT = 16, N_MOUND = 6, N = N_PIT + N_MOUND;
const GRAB = 392, LIMEUP = 404;
const TROPHY: P = [CX, -590];
const WORDS = ['LOL', 'LOSER', 'QUIT', 'FLOP', 'NO TALENT', 'CRINGE', 'WHO ARE YOU?', 'FAKE', 'GIVE UP', 'NOBODY CARES', 'BROKE', 'JOKE', 'TOO LATE', 'STAY DOWN',
  'WEIRDO', 'NEVER', 'FRAUD', 'LUCKY', 'HAHA', 'GET A JOB', 'SIT DOWN', 'BYE'];
const LT = PD / N_PIT; // layer thickness in the pit
const landT = (i: number) => LOAD0 + i * EVERY;
const layerTop = (n: number) => (n <= N_PIT ? PD - n * LT : -(n - N_PIT) * 48); // surface after n layers
const nAt = (f: number) => Array.from({length: N}).filter((_, i) => f >= landT(i)).length;
const moundW = (k: number) => 200 + (N_MOUND - k) * 34; // bottom width of mound layer k (0 = lowest)

/* ---------- crowd ---------- */
const CROWD = [150, 218, 286, 354, 456];
const crowdX = (k: number, f: number) => (k === 4 ? lerp(456, 424, kk(f, SHOVE + 16, SHOVE + 40)) : CROWD[k]);
const SCOOP: Pose = {t: 158, h: 150, lu: 42, lf: 70, ru: 54, rf: 82, lt: 24, ls: -6, rt: -22, rs: -12};
const FLING: Pose = {t: 186, h: 198, lu: 126, lf: 150, ru: 138, rf: 160, lt: 10, ls: 0, rt: -14, rs: -6};
const HOLD_SH: Pose = {...STAND, h: 176, lu: 30, lf: 60, ru: 40, rf: 70};
const PUSH: Pose = {t: 166, h: 172, lu: 82, lf: 86, ru: 78, rf: 84, lt: 26, ls: 0, rt: -20, rs: -10};
const thrower = (i: number) => (i < N_PIT ? 4 - (i % 3) : i % 5);
const crowdJ = (k: number, f: number): J => {
  const x = crowdX(k, f);
  if (k === 4 && f > SHOVE + 14 && f < SHOVE + 42) return fkFeet(flip(walkFK((f - SHOVE) * 0.45)), x, 0);
  if (f < SHOVE + 14) {
    if (k === 4 && f > SHOVE - 8) return fkFeet(mixPose(HOLD_SH, PUSH, Math.sin(clamp01((f - SHOVE + 8) / 20) * Math.PI)), x, 0);
    return fkFeet(laugh(f + k * 7), x, 0);
  }
  const mine = Array.from({length: N}).map((_, i) => i).filter((i) => thrower(i) === k);
  const i = mine.find((q) => f > landT(q) - 14 && f < landT(q) + 4);
  if (i !== undefined) { const t = landT(i); const p = f < t - 6 ? mixPose(HOLD_SH, SCOOP, kk(f, t - 14, t - 8)) : mixPose(SCOOP, FLING, kk(f, t - 8, t - 3)); return fkFeet(p, x, 0); }
  if (f > GRAB + 6) return fkFeet(mixPose(HOLD_SH, {...STAND, h: 206, lu: 20, lf: 10, ru: 30, rf: 20}, kk(f, GRAB + 6, GRAB + 24)), x, 0); // they look up, shovels drop
  return fkFeet({...HOLD_SH, h: 176 + 6 * Math.sin(f * 0.2 + k)}, x, 0);
};
const shovelAt = (j: J, f: number, k: number) => {
  const dx = j.rW[0] - j.rE[0], dy = j.rW[1] - j.rE[1]; const l = Math.hypot(dx, dy) || 1; const ux = dx / l, uy = dy / l;
  const drop = f > GRAB + 10 ? kk(f, GRAB + 10 + k * 3, GRAB + 30 + k * 3) : 0;
  if (drop >= 1) return <g transform={`translate(${j.H[0] + 20} -6) rotate(${84 + k * 3})`}><line x1={0} y1={0} x2={0} y2={-90} stroke="#7A6A55" strokeWidth={6} /><rect x={-14} y={-118} width={28} height={30} rx={6} fill="#AEB3BA" /></g>;
  const throwing = Array.from({length: N}).some((_, i) => thrower(i) === k && f > landT(i) - 14 && f < landT(i) + 4) ; if (k === 4 && f > SHOVE - 14 && f < SHOVE + 40) { const x = crowdX(4, f) - 34; return <g><line x1={x - 6} y1={-118} x2={x + 4} y2={-30} stroke="#7A6A55" strokeWidth={6} strokeLinecap="round" /><rect x={x - 10} y={-32} width={28} height={30} rx={7} fill="#AEB3BA" stroke="#5E636A" strokeWidth={2} /></g>; }
  if (!throwing) { const hx = j.rW[0], hy = j.rW[1]; const bx = hx + 10, by = -6; // resting upright, blade on the ground
    return <g><line x1={hx - 2} y1={hy - 34} x2={bx} y2={by - 26} stroke="#7A6A55" strokeWidth={6} strokeLinecap="round" /><rect x={bx - 14} y={by - 30} width={28} height={30} rx={7} fill="#AEB3BA" stroke="#5E636A" strokeWidth={2} /></g>; }
  const tip: P = [j.rW[0] + ux * 70, j.rW[1] + uy * 70];
  return <g opacity={1}><line x1={j.rW[0] - ux * 40} y1={j.rW[1] - uy * 40} x2={tip[0]} y2={tip[1]} stroke="#7A6A55" strokeWidth={6} strokeLinecap="round" /><g transform={`translate(${tip[0]} ${tip[1]}) rotate(${Math.atan2(uy, ux) * 180 / Math.PI - 90})`}><rect x={-15} y={-4} width={30} height={32} rx={7} fill="#AEB3BA" stroke="#5E636A" strokeWidth={2} /></g></g>;
};

/* ---------- hero ---------- */
const SHIELD: Pose = {t: 176, h: 160, lu: 150, lf: -96, ru: -150, rf: 96, lt: 22, ls: -14, rt: -22, rs: 14};
const REACH: Pose = {...STAND, h: 202, ru: 176, rf: 180, lu: 20, lf: 10};
const TROPHY_UP: Pose = {t: 182, h: 196, lu: 30, lf: 20, ru: 178, rf: 182, lt: 10, ls: 3, rt: -10, rs: -3};
const fallPath = (f: number): P => { const k = clamp01((f - SHOVE - 4) / (LAND - SHOVE - 4)); return [lerp(560, CX, k), lerp(-150, PD - 150, k * k) - Math.sin(k * Math.PI) * 60]; };
const hero = (f: number): J => {
  if (f < SHOVE + 4) return fkFeet(mixPose(flip({...STAND, h: 186}), flip({...STAND, h: 206}), kk(f, 10, 30) * (1 - kk(f, 34, 44))), 548, 0);
  if (f < LAND) { const [x, y] = fallPath(f); const j = fkFeet(FLAIL(f), 0, 0); return rotJ(moveJ(j, x - j.H[0], y - j.H[1]), [x, y], (f - SHOVE) * 9); }
  const n = nAt(f); const surf = layerTop(n);
  if (f < LOAD0 - 10) return fkFeet(mixPose(CROUCH, STAND, kk(f, LAND + 6, LAND + 22)), CX, PD);
  if (f >= GRAB - 12) {
    const top = layerTop(N);
    if (f < GRAB) return armTo(fkFeet(mixPose(STAND, REACH, kk(f, GRAB - 12, GRAB - 2)), CX, top), 'r', lerpP(fkFeet(STAND, CX, top).rW, [TROPHY[0] + 4, TROPHY[1] + 30], kk(f, GRAB - 12, GRAB - 1)), 1);
    return fkFeet(mixPose(REACH, TROPHY_UP, kk(f, GRAB, GRAB + 14)), CX, top);
  }
  // shield while the next load comes, hop up when it lands
  const next = landT(Math.min(n, N - 1)); const last = n > 0 ? landT(n - 1) : -99;
  const hop = kk(f, last + 1, last + 8); const prevSurf = layerTop(Math.max(0, n - 1));
  const y = n > 0 && f < last + 8 ? lerp(prevSurf, surf, hop) - Math.sin(hop * Math.PI) * 26 : surf;
  const shield = n < N ? kk(f, next - 9, next - 3) * (1 - kk(f, next + 1, next + 6)) : 0;
  return fkFeet(mixPose({...STAND, h: 190 + 6 * Math.sin(f * 0.3)}, SHIELD, shield * 0.85), CX, y);
};
const lerpP = (a: P, b: P, k: number): P => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];

/* ---------- the pit, the layers, the clumps ---------- */
const Pit: React.FC<{f: number}> = ({f}) => {
  const n = nAt(f); const lime = (i: number) => kk(f, LIMEUP + i * 2, LIMEUP + i * 2 + 10);
  return (
    <g>
      <rect x={PX0} y={0} width={PX1 - PX0} height={PD + 8} fill="#070709" />
      {Array.from({length: 17}).map((_, r) => <line key={r} x1={PX0} y1={r * 46} x2={PX1} y2={r * 46} stroke="#1C1C22" strokeWidth={2} />)}
      <rect x={PX0 - 6} y={0} width={6} height={PD + 8} fill="#2A2A30" /><rect x={PX1} y={0} width={6} height={PD + 8} fill="#2A2A30" />
      <rect x={PX0 - 6} y={PD + 4} width={PX1 - PX0 + 12} height={6} fill="#2A2A30" />
      {Array.from({length: Math.min(n, N_PIT)}).map((_, i) => {
        const y0 = PD - (i + 1) * LT; const lk = lime(i);
        return <g key={i}><path d={`M${PX0} ${y0 + LT} L ${PX0} ${y0 + 4} Q ${CX - 50} ${y0 - 3 + (i % 2) * 5} ${CX} ${y0 + 3} Q ${CX + 50} ${y0 + 8 - (i % 2) * 5} ${PX1} ${y0 + 2} L ${PX1} ${y0 + LT} Z`} fill={lk > 0 ? mixHex(i % 2 ? '#2B2522' : '#241F1C', '#2E3A0E', lk) : i % 2 ? '#2B2522' : '#241F1C'} />
          <text x={CX} y={y0 + LT * 0.66} textAnchor="middle" fontFamily="Mono" fontSize={17} letterSpacing="0.2em" fill={lk > 0.5 ? LIME : RED} opacity={0.85} style={lk > 0.5 ? {filter: `drop-shadow(0 0 6px ${LIME})`} : undefined}>{WORDS[i]}</text></g>;
      })}
    </g>
  );
};
const Mound: React.FC<{f: number}> = ({f}) => {
  const n = nAt(f);
  return (
    <g>
      {Array.from({length: Math.max(0, n - N_PIT)}).map((_, k) => {
        const i = N_PIT + k; const lk = kk(f, LIMEUP + i * 2, LIMEUP + i * 2 + 10);
        const wb = moundW(k), wt = moundW(k + 1); const yb = -k * 48, yt = -(k + 1) * 48;
        const c = k % 2 ? '#2B2522' : '#241F1C';
        return <g key={k}><path d={`M${CX - wb / 2} ${yb} L ${CX - wt / 2} ${yt + 3} Q ${CX} ${yt - 4} ${CX + wt / 2} ${yt + 3} L ${CX + wb / 2} ${yb} Z`} fill={lk > 0 ? mixHex(c, '#2E3A0E', lk) : c} stroke="#000" strokeOpacity={0.4} strokeWidth={1.5} />
          <text x={CX} y={yb - 16} textAnchor="middle" fontFamily="Mono" fontSize={17} letterSpacing="0.2em" fill={lk > 0.5 ? LIME : RED} opacity={0.85}>{WORDS[i]}</text></g>;
      })}
    </g>
  );
};
const Clumps: React.FC<{f: number}> = ({f}) => (
  <g>
    {Array.from({length: N}).map((_, i) => {
      const t = landT(i); if (f < t - 7 || f >= t) return null;
      const k = (f - (t - 7)) / 7; const from: P = [crowdX(thrower(i), f) + 70, -200]; const to: P = [CX + ((i * 37) % 60) - 30, layerTop(i) - 10];
      const x = lerp(from[0], to[0], k), y = lerp(from[1], to[1], k) - Math.sin(k * Math.PI) * 140;
      return <g key={i} transform={`translate(${x} ${y}) rotate(${f * 25})`}>{[[-12, -4, 15], [6, -10, 12], [10, 6, 13], [-4, 9, 11]].map(([dx, dy, r], q) => <circle key={q} cx={dx} cy={dy} r={r} fill={q % 2 ? '#2B2522' : '#3A322C'} />)}<text y={4} textAnchor="middle" fontFamily="Mono" fontSize={12} fill={RED}>{WORDS[i].split(' ')[0]}</text></g>;
    })}
    {Array.from({length: N}).map((_, i) => { const t = landT(i); if (f < t || f > t + 10) return null; const lf = f - t; return <g key={`d${i}`}>{Array.from({length: 7}).map((__, q) => <circle key={q} cx={CX - 70 + q * 23 + lf * (q - 3) * 2} cy={layerTop(i + 1) - lf * 3 + lf * lf * 0.5} r={4} fill="#3A322C" opacity={1 - lf / 10} />)}</g>; })}
  </g>
);
const mixHex = (a: string, b: string, k: number) => { const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], k))).join(',')})`; };
const Trophy: React.FC<{f: number; at: P}> = ({f, at}) => (
  <g transform={`translate(${at[0]} ${at[1]})`}>
    <Glow x={0} y={0} rx={90} ry={90} o={0.25 + 0.1 * Math.sin(f * 0.15)} blur={30} />
    {Array.from({length: 10}).map((_, i) => <line key={i} x1={0} y1={0} x2={Math.cos(i * 0.628 + f * 0.01) * 120} y2={Math.sin(i * 0.628 + f * 0.01) * 120} stroke={LIME} strokeOpacity={0.12} strokeWidth={3} />)}
    <path d="M-26 -34 L 26 -34 Q 26 6 4 12 L 4 24 L 16 30 L -16 30 L -4 24 L -4 12 Q -26 6 -26 -34 Z" fill={LIME} stroke="#5E7300" strokeWidth={2.5} style={{filter: `drop-shadow(0 0 12px ${LIME})`}} />
    <path d="M-26 -28 Q -44 -26 -38 -10 Q -34 -2 -22 0" fill="none" stroke={LIME} strokeWidth={4} /><path d="M26 -28 Q 44 -26 38 -10 Q 34 -2 22 0" fill="none" stroke={LIME} strokeWidth={4} />
    <rect x={-20} y={30} width={40} height={8} rx={2} fill="#5E7300" />
  </g>
);

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 430, y: -260, z: 1.15, r: 0}], [SHOVE, {x: 470, y: -250, z: 1.2, r: 0}], [LAND, {x: 640, y: 560, z: 1.3, r: -2.5}], [LOAD0, {x: 650, y: 520, z: 1.3, r: 0}],
  [landT(9), {x: 620, y: 140, z: 1.12, r: 0}], [landT(16), {x: 560, y: -220, z: 1.0, r: 0}], [GRAB, {x: 560, y: -420, z: 0.98, r: 0}], [GRAB + 50, {x: 560, y: -300, z: 0.62, r: 0}], [R13_DUR, {x: 560, y: -280, z: 0.58, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  if (f > LOAD0 - 8 && f < landT(16) + 10) { const hy = hero(f).Hd[1] + 60; c = {...c, y: lerp(c.y, hy, 0.55)}; }
  c = shake(c, f, LAND, 10, 12); c = shake(c, f, SHOVE + 2, 6, 5);
  for (let i = 0; i < N; i++) c = shake(c, f, landT(i), 4, 2.5);
  return c;
};

const HERO: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const heroLook = (f: number): Look => (f > GRAB ? {color: '#F6F6F0', glow: `rgba(212,255,30,${0.4 + 0.3 * kk(f, GRAB, GRAB + 20)})`, glowR: 16} : HERO);
const CROWD_LOOK: Look = {color: '#9A9A96', eyes: 1, glow: 'rgba(255,45,58,0.25)', glowR: 7};
const CAPS: [number, number, string][] = [
  [6, 58, 'THEY LAUGHED AT THE DREAM.'],
  [276, 382, 'THEY TRIED TO BURY HIM.\nEVERY WORD BECAME A STEP.'],
  [424, 500, 'THANKS FOR THE LIFT.'],
];
export const R13_CAPS = CAPS;

export const __probe = {camAt, hero, crowdJ, CROWD, extra: (f: number) => [TROPHY]};
export const GoatReel13: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const hj = hero(f);
  const trophy: P = f < GRAB ? [TROPHY[0], TROPHY[1] + Math.sin(f * 0.07) * 8] : [hj.rW[0] - 4, hj.rW[1] - 34];
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 498, 512)} mark={300} reflect={<>{CROWD.map((_, k) => <Figure key={k} j={crowdJ(k, f)} look={CROWD_LOOK} />)}</>}>
        <Pit f={f} />
        <Mound f={f} />
        {nAt(f) > N_PIT - 1 && <rect x={PX0 - 6} y={-2} width={PX1 - PX0 + 12} height={4} fill="#2B2522" />}
        {f > GRAB && <Glow x={CX} y={layerTop(N) - 200} rx={500} ry={420} o={0.12 * kk(f, GRAB, GRAB + 30)} blur={80} />}
        {CROWD.map((_, k) => { const j = crowdJ(k, f); return <g key={k}><BlurFig at={(ff) => crowdJ(k, ff)} f={f} look={CROWD_LOOK} />{shovelAt(j, f, k)}</g>; })}
        <Clumps f={f} />
        <BlurFig at={hero} f={f} look={heroLook(f)} />
        <Trophy f={f} at={trophy} />
        <Burst f={f} t={GRAB} x={trophy[0]} y={trophy[1]} n={28} spread={2.4} dur={30} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(STEP\.|LIFT\.|DREAM\.)$/} bad={/^(LAUGHED|BURY)$/} />
      <Overlays f={f} endAt={500} />
    </Frame>
  );
};
