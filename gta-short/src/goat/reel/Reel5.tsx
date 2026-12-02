/* GOAT OF UGC — Reel 5 "The Bucket" (crabs in a bucket). One continuous shot, 26.7 s.
   A giant steel bucket full of red-eyed figures. He climbs the inside wall; twice they grab his ankles and drag him back.
   The third time he kicks free, rolls over the rim, drops outside and walks into open lime light while hands reach up
   from inside and can't reach. The camera pulls out until the bucket is a small dark object in a huge lit world. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, CROUCH, FLAIL, Figure, J, KNEEL, LIE, Look, P, PULLUP, STAND, clamp01, ease, fk, fkFeet, fkHang, fkLow, flip, ik, kk, laugh, lerp, mixJ, mixPose, moveJ, rotJ, sm} from './rig2';
import {flatWalk, makeWalker} from './motion';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, Puff, RED, Stage, camKeys, mixC, shake} from './world';

export const R5_DUR = 800;
const RIM = -700;
const xw = (h: number) => 240 - 90 * (h / 700); // inner left wall x at height h (h ≥ 0 up)

/* ---------- climbing rig ---------- */
const stepQ = (x: number) => Math.floor(x) + sm((x - Math.floor(x) - 0.68) / 0.32);
const climb = (hh: number, kickL = 0): J => {
  const hip: P = [xw(hh) + 64, -hh];
  const hand = (off: number) => { const h = Math.min(700, (stepQ((hh + 150) / 70 + off) - off) * 70); return [xw(h) + 8, -h] as P; };
  const foot = (off: number) => { const h = Math.max(0, (stepQ((hh - 60) / 70 + off) - off) * 70); return [xw(h) + 10, -h] as P; };
  let lF = foot(0), rF = foot(0.5); if (kickL > 0) lF = [lF[0] + 70 * kickL, lF[1] + 60 * kickL];
  return ik({hip, t: 194, h: 204, lF, rF, lW: hand(0.5), rW: hand(0), face: -1});
};
type Seg = [number, number, number, number]; // f0, f1, hh0, hh1
const CLIMBS: Seg[] = [[60, 150, 118, 270], [235, 320, 118, 430], [400, 470, 118, 560], [486, 520, 560, 640]];
const hhAt = (f: number) => { for (const [a, b, h0, h1] of CLIMBS) if (f >= a && f <= b) return lerp(h0, h1, ease((f - a) / (b - a))); return 118; };
const fallFrom = (f: number, t0: number, hh0: number, x1: number): J => {
  const k = clamp01((f - t0) / 18); const air = moveJ(rotJ(fk(FLAIL(f), [0, 0]), [0, 0], k * 70), lerp(xw(hh0) + 64, x1, k), lerp(-hh0, -40, k * k));
  return f < t0 + 14 ? air : mixJ(air, fkLow(LIE, x1, 0), kk(f, t0 + 14, t0 + 18));
};
const getUp = (f: number, t0: number, x: number, dur = 36): J => {
  if (f < t0 + dur * 0.45) return mixJ(fkLow(LIE, x, 0), fkFeet(KNEEL, x + 20, 0), kk(f, t0, t0 + dur * 0.45));
  return mixJ(fkFeet(KNEEL, x + 20, 0), fkFeet(flip(STAND), x + 30, 0), kk(f, t0 + dur * 0.45, t0 + dur));
};
const toWall = (f: number, t0: number, t1: number, x0: number): J => mixJ(fkFeet(flip(STAND), x0, 0), climb(118), kk(f, t0, t1));
const walkIn = makeWalker(flatWalk(430, 330, 0, 4, 13, 50), [440, 0], [420, 0]);
const rimCrouch = fkFeet(flip(CROUCH), xw(700) + 10, RIM);
const rimStand = (f: number) => fkFeet({...flip(STAND), lu: -70 + 8 * Math.sin(f * 0.3), ru: 70 + 8 * Math.sin(f * 0.3 + 1), lf: -80, rf: 80}, xw(700) + 6, RIM);
const outWalk = makeWalker(flatWalk(-60, -560, 0, 640, 12, 72, 'L'), [-50, 0], [-70, 0], {lean: 0.6});
const hero = (f: number): J => {
  if (f < 40) return walkIn(f);
  if (f < 60) return mixJ(walkIn(40), climb(118), kk(f, 40, 60));
  if (f < 150) return climb(hhAt(f));
  if (f < 158) return climb(270 - 20 * kk(f, 150, 158));
  if (f < 176) return fallFrom(f, 158, 250, 330);
  if (f < 212) return getUp(f, 176, 330);
  if (f < 235) return toWall(f, 212, 235, 360);
  if (f < 320) return climb(hhAt(f));
  if (f < 330) return climb(430 - 24 * kk(f, 320, 330));
  if (f < 350) return fallFrom(f, 330, 406, 350);
  if (f < 382) return getUp(f, 350, 350, 32);
  if (f < 400) return toWall(f, 382, 400, 380);
  if (f < 474) return climb(hhAt(f));
  if (f < 486) return climb(560, Math.sin(((f - 474) / 12) * Math.PI));
  if (f < 520) return climb(hhAt(f));
  if (f < 548) { const pu = moveJ(fkHang(flip(PULLUP), [xw(700) + 4, RIM + 6]), 0, -95); return f < 534 ? mixJ(climb(640), pu, kk(f, 520, 534)) : mixJ(pu, rimCrouch, kk(f, 534, 548)); }
  if (f < 600) return mixJ(rimCrouch, rimStand(f), kk(f, 548, 560));
  if (f < 622) { const k = (f - 600) / 22; const p: P = [lerp(xw(700), -60, k), lerp(RIM, 0, k * k) - Math.sin(k * Math.PI) * 120]; const j = fkFeet(flip({...STAND, lu: -120, ru: 120, lt: 30, ls: -20, rt: -10, rs: 20}), 0, 0); return moveJ(j, p[0], p[1]); }
  if (f < 640) return mixJ(fkFeet(flip(CROUCH), -60, 0), outWalk(640), kk(f, 630, 640));
  return outWalk(f);
};

/* ---------- the crowd ---------- */
const CROWD = [300, 365, 430, 495, 560, 625, 690, 760];
const BACK = [400, 470, 540, 610, 680, 750];
const REACH_UP = (f: number, k: number) => { const s = Math.sin(f * 0.4 + k); return {t: 182 + 3 * s, h: 196, lu: 165 + 10 * s, lf: 172, ru: -165 - 10 * s, rf: -172, lt: 7, ls: 2, rt: -7, rs: -2}; };
const climbing = (f: number) => CLIMBS.some(([a, b]) => f > a - 10 && f < b + 6) || (f > 520 && f < 720);
const grabWin: [number, number, number, number][] = [[0, 138, 176, 0], [1, 300, 350, 90], [0, 452, 486, 140]]; // who, from, to, jump
const crowd = (i: number, f: number): J => {
  const x = CROWD[i];
  for (const [who, a, b, jump] of grabWin) {
    if (who === i && f > a && f < b) {
      const h = hero(f); const ank = h.lF; const jf = kk(f, a, a + 10) * (1 - kk(f, b - 14, b));
      const base = fkFeet(STAND, x, 0); const hip: P = [lerp(base.H[0], ank[0] + 50, kk(f, a, a + 10)), base.H[1] - jump * jf];
      const feet: P[] = [[hip[0] - 14, Math.min(0, -jump * jf + 0)], [hip[0] + 10, Math.min(0, -jump * jf)]];
      if (i === 0 && a === 452 && f > 478) { const k = (f - 478) / 8; return moveJ(rotJ(fk(FLAIL(f), [0, 0]), [0, 0], -k * 40), lerp(hip[0], x, clamp01(k)), lerp(hip[1], -60, clamp01(k))); }
      return ik({hip, t: 186, h: 200, lF: feet[0], rF: feet[1], lW: [ank[0] + 6, ank[1] + 8], rW: [ank[0] - 4, ank[1] + 14], face: -1});
    }
  }
  const look = f > 540 ? 1 : 0;
  const base = climbing(f) ? REACH_UP(f, i) : [158, 176, 330, 350].some((t) => f > t && f < t + 40) ? laugh(f + i * 7) : {...STAND, h: 168 + 6 * Math.sin(f * 0.06 + i)};
  const p = flip(base); const jumpUp = look ? Math.max(0, Math.sin(f * 0.25 + i * 1.3)) * 40 : 0;
  return moveJ(fkFeet(p, x, 0), 0, -jumpUp);
};

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 500, y: -430, z: 1.12, r: 0}], [60, {x: 450, y: -440, z: 1.18, r: 0}], [240, {x: 440, y: -450, z: 1.15, r: 0}], [400, {x: 420, y: -470, z: 1.12, r: 0}], [520, {x: 300, y: -520, z: 1.18, r: 0}], [600, {x: 240, y: -520, z: 1.05, r: 0}], [660, {x: -80, y: -320, z: 0.85, r: 0}], [800, {x: -380, y: -420, z: 0.4, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  if (f > 60 && f < 520) { const h = hero(f); c = mixC(c, {...c, y: lerp(c.y, h.H[1] - 60, 0.3)}, 1); }
  c = shake(c, f, 176, 10, 8); c = shake(c, f, 350, 10, 8); c = shake(c, f, 480, 8, 6); c = shake(c, f, 622, 12, 10);
  return c;
};

/* ---------- the bucket and the world ---------- */
const Bucket: React.FC<{front?: boolean}> = ({front}) => front ? (
  <g>
    <polygon points={`240,0 840,0 930,${RIM} 150,${RIM}`} fill="rgba(190,200,210,0.05)" stroke="#9AA3AD" strokeWidth={6} />
    <path d={`M150 ${RIM} A 390 42 0 0 0 930 ${RIM}`} fill="none" stroke="#D6DCE2" strokeWidth={12} />
    <path d={`M240 0 A 300 32 0 0 0 840 0`} fill="none" stroke="#7D858E" strokeWidth={6} />
    {[0.25, 0.75].map((k) => <line key={k} x1={lerp(240, 150, k)} y1={RIM * k} x2={lerp(840, 930, k)} y2={RIM * k} stroke="#9AA3AD" strokeOpacity={0.25} strokeWidth={4} />)}
  </g>
) : (
  <g>
    <defs><linearGradient id="steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#202428" /><stop offset="0.5" stopColor="#2E3439" /><stop offset="1" stopColor="#181B1E" /></linearGradient></defs>
    <path d={`M150 ${RIM} C 150 ${RIM - 250}, 930 ${RIM - 250}, 930 ${RIM}`} fill="none" stroke="#6E767E" strokeWidth={10} />
    <polygon points={`240,0 840,0 930,${RIM} 150,${RIM}`} fill="url(#steel)" />
    <path d={`M150 ${RIM} A 390 42 0 0 1 930 ${RIM}`} fill="none" stroke="#5E666E" strokeWidth={10} />
    <ellipse cx={540} cy={0} rx={300} ry={32} fill="#111316" />
  </g>
);
const Outside: React.FC<{f: number}> = ({f}) => {
  const k = kk(f, 560, 760); if (k <= 0) return null;
  return (
    <g opacity={k}>
      <Glow x={-1500} y={-300} rx={1400} ry={700} o={0.35} blur={120} />
      {Array.from({length: 22}).map((_, i) => <line key={i} x1={-300} y1={0} x2={-300 + (i - 16) * 380} y2={1600} stroke={LIME} strokeOpacity={0.2} strokeWidth={3} />)}
      {[80, 200, 400, 700, 1100].map((y) => <line key={y} x1={-4000} y1={y} x2={0} y2={y} stroke={LIME} strokeOpacity={0.18} strokeWidth={3} />)}
      {[[-1300, 900, 160], [-2000, 1400, 220], [-2600, 700, 140], [-900, 500, 90]].map(([x, h, w], i) => <g key={i} opacity={0.5}><rect x={x} y={-h} width={w} height={h} fill="#10140A" stroke={LIME} strokeWidth={4} style={{filter: `drop-shadow(0 0 14px ${LIME})`}} /></g>)}
    </g>
  );
};

const HERO_LOOK: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const CROWD_LOOK: Look = {color: '#8E8E8A', glow: 'rgba(255,45,58,0.25)', glowR: 6, eyes: 1};
const CAPS: [number, number, string][] = [
  [14, 146, 'HE TRIED TO CLIMB OUT.'],
  [160, 360, 'EVERY TIME,\nTHEY PULLED HIM BACK.'],
  [384, 520, 'THE THIRD TIME,\nHE KICKED.'],
  [548, 680, 'CRABS IN A BUCKET\nHATE THE ONE WHO CLIMBS.'],
  [690, 780, 'CLIMB ANYWAY.'],
];
export const R5_CAPS = CAPS;

export const GoatReel5: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const inside = f < 534;
  const rimGlow = kk(f, 540, 570);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 778, 794)} mark={-300} tint={f > 600 ? '#151908' : '#141416'} reflect={<>{f > 600 && <Figure j={hero(f)} look={HERO_LOOK} />}</>}>
        <Outside f={f} />
        <Bucket />
        {BACK.map((x, i) => <g key={'b' + i} transform={`translate(${x} -46) scale(0.78) translate(${-x} 0)`}><Figure j={crowd(i % 8, f + 17 * (i + 1))} look={{...CROWD_LOOK, color: '#5E5E5B', opacity: 0.9}} /></g>)}
        {CROWD.map((_, i) => <BlurFig key={i} at={(ff) => crowd(i, ff)} f={f} look={CROWD_LOOK} />)}
        {inside && <BlurFig at={hero} f={f} look={HERO_LOOK} />}
        <Bucket front />
        <Glow x={xw(700)} y={RIM - 80} rx={200} ry={160} o={0.3 * rimGlow * (1 - kk(f, 600, 640))} />
        {!inside && <BlurFig at={hero} f={f} look={HERO_LOOK} />}
        <Burst f={f} t={480} x={hero(480).lF[0]} y={hero(480).lF[1]} color={RED} n={14} />
        <Puff f={f} t={176} x={330} y={0} /><Puff f={f} t={350} x={350} y={0} /><Puff f={f} t={622} x={-60} y={0} size={1.4} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(KICKED\.|CLIMBS\.|CLIMB|ANYWAY\.|OUT\.)$/} bad={/^(PULLED|BACK\.|CRABS|HATE)$/} />
      <Overlays f={f} endAt={780} />
    </Frame>
  );
};
