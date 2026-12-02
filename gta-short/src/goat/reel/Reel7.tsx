/* GOAT OF UGC — Reel 7 "The Copy" (copycats). One continuous shot, 26 s.
   He dances under a lime spotlight; a red-eyed copy behind him mirrors every move half a beat late, and the crowd cheers the copy.
   He breaks the rhythm: double-time, freezes, spins. The copy can't keep up, tangles and falls. The crowd turns, his light floods the floor. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, FLAIL, Figure, J, LIE, Look, P, Pose, STAND, clamp01, ease, fk, fkFeet, fkLow, flip, kk, lerp, mixJ, mixPose, moveJ, rotJ} from './rig2';
import {Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, mixC, W} from './world';

export const R7_DUR = 780;
const HX = 400, CX = 690, BREAK = 330, FALL = 440;
const D: Pose[] = [
  STAND,
  {t: 180, h: 190, lu: 150, lf: 160, ru: -150, rf: -160, lt: 10, ls: 4, rt: -10, rs: -4},
  {t: 172, h: 176, lu: 20, lf: 10, ru: 95, rf: 95, lt: 20, ls: 5, rt: -20, rs: -6},
  {t: 170, h: 165, lu: 60, lf: 20, ru: -60, rf: -20, lt: 60, ls: -10, rt: -60, rs: 10},
  {t: 182, h: 188, lu: -30, lf: -10, ru: 160, rf: 175, lt: 95, ls: 5, rt: -4, rs: -2},
  {t: 180, h: 182, lu: 60, lf: -60, ru: -60, rf: 60, lt: 8, ls: 3, rt: -8, rs: -3},
  {t: 198, h: 210, lu: -80, lf: -90, ru: 80, rf: 90, lt: 15, ls: 5, rt: -15, rs: -5},
  {t: 160, h: 150, lu: -110, lf: -120, ru: 30, rf: 60, lt: 50, ls: 0, rt: -30, rs: -30},
];
type Key = [number, number, boolean, number]; // frame, pose idx, flipped, jump
const KEYS: Key[] = (() => {
  const k: Key[] = []; const seqA = [1, 2, 3, 4, 5, 6, 2, 7, 1, 3, 4, 6, 5, 2, 1, 7, 3, 4, 6, 1, 2, 5];
  for (let i = 0; i * 15 < BREAK; i++) k.push([i * 15, seqA[i % seqA.length], false, 0]);
  const seqB: [number, number, boolean, number][] = [[BREAK, 0, false, 0], [BREAK + 6, 4, true, 60], [BREAK + 11, 7, true, 0], [BREAK + 15, 1, false, 0], [BREAK + 30, 1, false, 0], [BREAK + 33, 3, true, 0], [BREAK + 37, 6, false, 40], [BREAK + 41, 2, true, 0], [BREAK + 44, 5, false, 0], [BREAK + 62, 5, false, 0], [BREAK + 64, 7, true, 0], [BREAK + 68, 4, false, 80], [BREAK + 74, 1, true, 0], [BREAK + 79, 3, false, 0], [BREAK + 82, 2, false, 0], [BREAK + 100, 2, false, 0], [BREAK + 104, 6, true, 30], [BREAK + 110, 1, false, 0]];
  seqB.forEach((x) => k.push(x));
  for (let f = BREAK + 140; f < 780; f += 20) k.push([f, [1, 4, 2, 6][Math.floor(f / 20) % 4], Math.floor(f / 40) % 2 === 1, 0]);
  return k;
})();
const dance = (f: number): J => {
  let i = 0; while (i < KEYS.length - 1 && KEYS[i + 1][0] <= f) i++;
  const [f0, p0, fl0, j0] = KEYS[i]; const prev = KEYS[Math.max(0, i - 1)];
  const k = clamp01((f - f0) / (f >= BREAK ? 4 : 6)); const e = ease(k);
  const a = prev[2] ? flip(D[prev[1]]) : D[prev[1]], b = fl0 ? flip(D[p0]) : D[p0];
  const pose = mixPose(a, b, e); const jump = lerp(prev[3], j0, e) * Math.sin(clamp01((f - f0) / 10) * Math.PI);
  const bob = f < BREAK ? Math.abs(Math.sin((f / 15) * Math.PI)) * 6 : 0;
  return moveJ(fkFeet(pose, 0, 0), 0, -jump - bob);
};
const hero = (f: number): J => moveJ(dance(f), HX, 0);
const copy = (f: number): J => {
  if (f < BREAK) return moveJ(dance(f - 8), CX, 0);
  if (f < FALL) {
    const conf = kk(f, BREAK, FALL - 10, (x) => x); const lag = 8 + 10 * conf;
    const j = mixJ(dance(f - lag), fkFeet(FLAIL(f * 0.8), 0, 0), conf * 0.6);
    const stumble = conf > 0.7 ? Math.sin(f * 0.6) * 18 * (conf - 0.7) / 0.3 : 0;
    return moveJ(rotJ(j, [0, 0], stumble), CX + 30 * conf, 0);
  }
  const k = kk(f, FALL, FALL + 16, (x) => x * x);
  if (f < FALL + 16) return moveJ(rotJ(fkFeet(FLAIL(f), 0, 0), [0, 0], 85 * k), CX + 30 + 70 * k, -Math.sin(k * Math.PI) * 30);
  return fkLow({...LIE, h: LIE.h + Math.sin(f * 0.1) * 2}, CX + 120, 0);
};
const crowdTarget = (f: number) => (f < 120 ? 0.2 : f < FALL + 30 ? 1 : 1 - kk(f, FALL + 30, FALL + 70)); // 1 = facing the copy

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 540, y: -240, z: 1.35, r: 0}], [BREAK, {x: 540, y: -230, z: 1.3, r: 0}], [FALL, {x: 560, y: -220, z: 1.38, r: 0}], [560, {x: 480, y: -300, z: 1.08, r: 0}], [780, {x: 470, y: -320, z: 1.02, r: 0}]]);
const camAt = (f: number): Cam => { const c = kf(f); return f < BREAK ? {...c, r: Math.sin((f / 15) * Math.PI) * 1.2} : c; };

/* ---------- pieces ---------- */
const Spot: React.FC<{x: number; w: number; color: string; o: number}> = ({x, w, color, o}) => (
  <g opacity={o}>
    <polygon points={`${x - 40},-1400 ${x + 40},-1400 ${x + w},0 ${x - w},0`} fill={color} opacity={0.09} style={{filter: 'blur(6px)'}} />
    <ellipse cx={x} cy={4} rx={w} ry={w * 0.12} fill={color} opacity={0.35} style={{filter: 'blur(4px)'}} />
  </g>
);
const Crowd: React.FC<{f: number; cx: number}> = ({f, cx}) => {
  const tgt = crowdTarget(f); const cheering = f > FALL + 40 ? 1 : f > 100 && f < FALL ? 0.6 : 0.2;
  return (
    <svg width={W} height={1920} style={{position: 'absolute', inset: 0}}>
      {Array.from({length: 11}).map((_, i) => {
        const x = -40 + i * 112 + (cx - 540) * -0.25; const y = 1760 + (i % 2) * 40; const r = 54 + (i % 3) * 6;
        const toward = tgt > 0.5 ? 1 : -1; const up = Math.max(0, Math.sin(f * 0.3 + i * 1.7)) * cheering;
        const ax = x + toward * (40 + 30 * up), ay = y - 140 - 100 * up;
        return (
          <g key={i}>
            {i % 3 !== 1 && <line x1={x + toward * 20} y1={y - 20} x2={ax} y2={ay} stroke="#050505" strokeWidth={26} strokeLinecap="round" />}
            <circle cx={x} cy={y - r * 0.4} r={r} fill="#050505" />
            <rect x={x - r * 1.3} y={y} width={r * 2.6} height={300} rx={r} fill="#050505" />
            <path d={`M${x - r * 0.8} ${y - r * 1.1} A ${r} ${r} 0 0 1 ${x + r * 0.8} ${y - r * 1.1}`} stroke={tgt > 0.5 ? '#FF6A73' : LIME} strokeOpacity={0.35} strokeWidth={3} fill="none" />
          </g>
        );
      })}
    </svg>
  );
};
const HERO_LOOK: Look = {color: '#F6F6F0', glow: 'rgba(212,255,30,0.6)', glowR: 12};
const copyLook = (f: number): Look => ({color: '#A9A9A4', glow: 'rgba(255,45,58,0.35)', glowR: 8, eyes: 1, opacity: f > FALL + 40 ? 1 - 0.4 * kk(f, FALL + 40, FALL + 100) : 1});
const CAPS: [number, number, string][] = [
  [14, 186, 'THEY COPIED EVERY MOVE.'],
  [196, 326, 'AND GOT THE APPLAUSE FOR IT.'],
  [336, 476, 'SO HE CHANGED THE RHYTHM.'],
  [486, 640, 'THEY CAN COPY YOUR MOVES.\nNOT YOUR TIMING.'],
  [650, 760, 'BE IMPOSSIBLE TO FOLLOW.'],
];
export const R7_CAPS = CAPS;

export const GoatReel7: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f);
  const copyLight = kk(f, 150, 260) * (1 - kk(f, FALL, FALL + 30));
  const wide = kk(f, FALL + 40, 600);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 758, 774)} mark={540} tint={wide > 0.3 ? '#161A08' : '#141416'} reflect={<><Figure j={hero(f)} look={HERO_LOOK} /><Figure j={copy(f)} look={copyLook(f)} /></>}>
        <Spot x={HX} w={lerp(150, 1400, wide)} color={LIME} o={1} />
        <Spot x={CX} w={150} color="#FF8A90" o={copyLight} />
        <Glow x={HX} y={-200} rx={260 + 600 * wide} ry={360} o={0.12 + 0.1 * wide} />
        {wide > 0 && Array.from({length: 15}).map((_, i) => <line key={i} x1={HX} y1={0} x2={HX + (i - 7) * 300} y2={900} stroke={LIME} strokeOpacity={0.22 * wide} strokeWidth={2} />)}
        <BlurFig at={copy} f={f} look={copyLook(f)} />
        <BlurFig at={hero} f={f} look={HERO_LOOK} samples={3} span={0.7} />
        {f > FALL + 20 && (() => { const k = kk(f, FALL + 20, FALL + 30) * (1 - kk(f, 600, 640)); return <g transform={`translate(${CX + 120} -150) rotate(-10) scale(${1 + (1 - kk(f, FALL + 20, FALL + 30)) * 1.5})`} opacity={k}><rect x={-120} y={-44} width={240} height={80} rx={12} fill="none" stroke={RED} strokeWidth={7} /><text x={0} y={22} textAnchor="middle" fontFamily="Anton" fontSize={60} fill={RED} letterSpacing="0.1em">COPY</text></g>; })()}
      </Stage>
      <Crowd f={f} cx={c.x} />
      <Caption f={f} caps={CAPS} good={/^(RHYTHM\.|TIMING\.|IMPOSSIBLE)$/} bad={/^(COPIED|COPY|APPLAUSE)$/} />
      <Overlays f={f} endAt={760} />
    </Frame>
  );
};
