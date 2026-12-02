/* GOAT OF UGC — Reel 9 "The Table" (people who use you, then forget you). One continuous shot, 26.7 s.
   He carries a tray of glowing plates down a long table and feeds every guest. When he finally sits, one of them yanks the
   chair away and they laugh. Only one quiet figure from the dark brings him a plate. He walks away with that one;
   a far bigger lime table builds itself plank by plank. The old guests end up pressed against a glass wall, outside. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, Figure, J, Look, P, Pose, STAND, clamp01, ease, fk, fkFeet, fkLow, flip, kk, lerp, lp, mixJ, mixPose, moveJ} from './rig2';
import {Step, flatWalk, makeWalker} from './motion';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, Puff, RED, Stage, camKeys, mixC, shake} from './world';

export const R9_DUR = 800;
const TT = -108, T0 = 240, T1 = 860; // old table top & span
const GUEST = [330, 480, 630, 780];
const SERVE = [52, 92, 132, 172];
const SEAT_Y = -70;
const SIT: Pose = {t: 178, h: 180, lu: 30, lf: 80, ru: 20, rf: 70, lt: 88, ls: 0, rt: 84, rs: -4};
const eat = (f: number, k: number): Pose => { const s = Math.max(0, Math.sin(f * 0.18 + k)); return {...SIT, lf: 80 + 90 * s, h: 176 + 6 * s}; };
const laughSit = (f: number, k: number): Pose => { const s = Math.sin(f * 0.8 + k); return {...SIT, t: 194 + 4 * s, h: 208 + 6 * s, ru: 96, rf: 92, lu: 30, lf: 140}; };

/* ---------- hero ---------- */
const heroSteps: Step[] = (() => {
  const s: Step[] = []; let x = 130; let foot: 'L' | 'R' = 'R';
  const leg = (x1: number, a: number) => { const w = flatWalk(x, x1, 0, a, 8, 70, foot); w.forEach((st) => s.push(st)); foot = w[w.length - 1].foot === 'L' ? 'R' : 'L'; x = x1; };
  leg(GUEST[0] - 66, 14); leg(GUEST[1] - 66, SERVE[0] + 12); leg(GUEST[2] - 66, SERVE[1] + 12); leg(GUEST[3] - 66, SERVE[2] + 12); leg(T1 + 60, SERVE[3] + 12);
  return s;
})();
const plateLeft = (f: number) => 4 - SERVE.filter((t) => f >= t).length;
const tray = (f: number, S: P, face: number): [P, P] => {
  const srv = SERVE.find((t) => f > t - 10 && f < t + 8);
  if (srv !== undefined) { const k = Math.sin(clamp01((f - srv + 10) / 18) * Math.PI); return [[S[0] + 40 + 30 * k, S[1] + 40 + 34 * k], [S[0] + 52 + 30 * k, S[1] + 40 + 34 * k]]; }
  return [[S[0] + face * 34, S[1] + 40], [S[0] + face * 50, S[1] + 40]];
};
const serveWalk = makeWalker(heroSteps, [120, 0], [140, 0], {arms: (f, S, face) => (f < 210 ? tray(f, S, face) : null), face: () => 1});
const CHAIR_X = T1 + 70;
const SITTING = 252, YANK = 258, FLOOR = 272;
const floorSit = (x: number) => fkLow({t: 166, h: 150, lu: -40, lf: -10, ru: 30, rf: 40, lt: 82, ls: 20, rt: 78, rs: 6}, x, 0);
const heroJ = (f: number): J => {
  if (f < 236) return serveWalk(f);
  const st = fkFeet(flip(STAND), T1 + 66, 0);
  if (f < SITTING) return mixJ(serveWalk(235), fkFeet(flip({...STAND, h: 170}), T1 + 66, 0), kk(f, 236, 250));
  if (f < FLOOR) { const k = kk(f, SITTING, FLOOR, (x) => x * x); return mixJ(fkFeet(flip(STAND), T1 + 66, 0), floorSit(T1 + 70), k); }
  if (f < 372) return floorSit(T1 + 70);
  if (f < 400) return mixJ(floorSit(T1 + 70), st, kk(f, 372, 400));
  return walkAway(f);
};
const walkAway = makeWalker(flatWalk(T1 + 66, 1560, 0, 404, 10, 80), [T1 + 56, 0], [T1 + 76, 0], {arms: (f, S, face) => [[S[0] + face * 34, S[1] + 40], [S[0] + face * 46, S[1] + 40]]});
const NEW_SEAT_X = 1600;
const hero = (f: number): J => {
  if (f < 520) return heroJ(f);
  const w = walkAway(519);
  if (f < 560) return w;
  const sit = fk(SIT, [NEW_SEAT_X, SEAT_Y - 6]);
  if (f < 590) return mixJ(w, sit, kk(f, 560, 590));
  const toast = kk(f, 690, 710);
  return fk({...SIT, ru: lerp(20, 150, toast), rf: lerp(70, 170, toast)}, [NEW_SEAT_X, SEAT_Y - 6]);
};

/* ---------- the loyal one ---------- */
const LOYAL0 = 1090;
const loyalIn = makeWalker(flatWalk(LOYAL0, T1 + 130, 0, 324, 10, 70, 'L'), [LOYAL0 + 10, 0], [LOYAL0 - 10, 0], {arms: (f, S, face) => (f < 372 ? [[S[0] + face * 40, S[1] + 36], [S[0] + face * 52, S[1] + 36]] : null)});
const loyalOut = makeWalker(flatWalk(T1 + 130, 1700, 0, 412, 10, 80), [T1 + 120, 0], [T1 + 140, 0]);
const loyal = (f: number): J => {
  if (f < 324) return fkFeet(flip({...STAND, h: 168 + 4 * Math.sin(f * 0.05)}), LOYAL0, 0);
  if (f < 404) return loyalIn(f);
  if (f < 540) return loyalOut(f);
  const sit = fk(flip(SIT), [NEW_SEAT_X + 160, SEAT_Y - 6]);
  if (f < 580) return mixJ(loyalOut(539), sit, kk(f, 540, 580));
  const toast = kk(f, 692, 712);
  return fk(flip({...SIT, ru: lerp(20, 150, toast), rf: lerp(70, 170, toast)}), [NEW_SEAT_X + 160, SEAT_Y - 6]);
};

/* ---------- guests ---------- */
const GLASS_X = 1200;
const guest = (i: number, f: number): J => {
  const x = GUEST[i];
  if (f < 600) {
    const served = f > SERVE[i] + 6; const laughing = f > FLOOR && f < 340;
    if (i === 3 && f > YANK - 8 && f < YANK + 10) return fk({...SIT, ru: 100 + 40 * kk(f, YANK - 8, YANK), rf: 100}, [x, SEAT_Y]);
    const p = laughing ? laughSit(f, i) : served ? eat(f, i) : {...SIT, h: 172 + 4 * Math.sin(f * 0.07 + i)};
    if (f < 560) return fk(p, [x, SEAT_Y]);
    return mixJ(fk(p, [x, SEAT_Y]), fkFeet(STAND, x, 0), kk(f, 560, 600));
  }
  // they walk to the glass and press against it
  const w = makeWalker(flatWalk(x, GLASS_X - 40 - (3 - i) * 46, 0, 600 + i * 6, 9, 80), [x - 10, 0], [x + 10, 0], {arms: (ff, S, face) => (ff > 660 + i * 6 ? [[GLASS_X - 22 - (3 - i) * 46 + 30, S[1] - 20 + 8 * Math.sin(ff * 0.5 + i)], [GLASS_X - 22 - (3 - i) * 46 + 34, S[1] + 10]] : null)});
  return w(f);
};

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 470, y: -270, z: 1.25, r: 0}], [200, {x: 720, y: -260, z: 1.3, r: 0}], [FLOOR, {x: 860, y: -210, z: 1.5, r: 0}], [380, {x: 930, y: -230, z: 1.35, r: 0}], [450, {x: 1250, y: -260, z: 1.1, r: 0}], [560, {x: 1620, y: -300, z: 1.05, r: 0}], [650, {x: 1560, y: -330, z: 0.9, r: 0}], [800, {x: 1560, y: -340, z: 0.88, r: 0}]]);
const camAt = (f: number): Cam => { let c = kf(f); if (f < 200) c = {...c, x: lerp(c.x, hero(f).H[0] + 60, 0.5)}; return shake(c, f, FLOOR, 12, 12); };

/* ---------- pieces ---------- */
const Plate: React.FC<{x: number; y: number; life: number}> = ({x, y, life}) => (
  <g><ellipse cx={x} cy={y} rx={30} ry={8} fill="#2A2A2A" /><ellipse cx={x} cy={y - 3} rx={22 * life} ry={6 * life} fill={LIME} opacity={life} style={{filter: life > 0.1 ? `drop-shadow(0 0 8px ${LIME})` : undefined}} /></g>
);
const Chair: React.FC<{x: number; color?: string; facing?: number}> = ({x, color = '#8A8A86', facing = 1}) => (
  <path d={`M${x - 26} ${SEAT_Y} h52 M${x - 22} ${SEAT_Y} v70 M${x + 22} ${SEAT_Y} v70 M${x - facing * 26} ${SEAT_Y} v-80`} stroke={color} strokeWidth={7} strokeLinecap="round" fill="none" />
);
const OldTable: React.FC = () => (
  <g>
    <rect x={T0} y={TT} width={T1 - T0} height={16} fill="#B9B9B3" />
    {[T0 + 20, T1 - 20].map((x) => <line key={x} x1={x} y1={TT + 16} x2={x} y2={0} stroke="#B9B9B3" strokeWidth={10} />)}
  </g>
);
const NewTable: React.FC<{f: number}> = ({f}) => {
  const x0 = 1420, x1 = 2120, n = 8, pw = (x1 - x0) / n;
  return (
    <g>
      <Glow x={1770} y={-300} rx={600} ry={260} o={0.16 * kk(f, 450, 560)} />
      {Array.from({length: n}).map((_, i) => { const t = 452 + i * 9; const k = kk(f, t, t + 14); if (k <= 0) return null; const dx = (1 - k) * (i % 2 ? 260 : -260), dy = (1 - k) * -300, r = (1 - k) * (i % 2 ? 40 : -40);
        return <g key={i} transform={`translate(${dx} ${dy}) rotate(${r} ${x0 + i * pw + pw / 2} ${TT})`} style={{filter: `drop-shadow(0 0 8px ${LIME})`}}><rect x={x0 + i * pw + 2} y={TT} width={pw - 4} height={16} fill={LIME} /></g>; })}
      {[x0 + 30, x1 - 30, (x0 + x1) / 2].map((x, i) => { const k = kk(f, 530 + i * 4, 548 + i * 4); return <line key={x} x1={x} y1={TT + 16} x2={x} y2={TT + 16 + (-TT - 16) * k} stroke={LIME} strokeWidth={10} />; })}
      {[NEW_SEAT_X, NEW_SEAT_X + 160, 1800, 1960].map((x, i) => kk(f, 540 + i * 5, 556 + i * 5) > 0 ? <g key={x} opacity={kk(f, 540 + i * 5, 556 + i * 5)} style={{filter: `drop-shadow(0 0 6px ${LIME})`}}><Chair x={x} color={LIME} facing={i % 2 ? -1 : 1} /></g> : null)}
      {[1520, 1660, 1800, 1940, 2060].map((x, i) => kk(f, 570 + i * 6, 584 + i * 6) > 0 ? <Plate key={x} x={x} y={TT - 4} life={kk(f, 570 + i * 6, 584 + i * 6)} /> : null)}
    </g>
  );
};
const Glass: React.FC<{f: number}> = ({f}) => {
  const k = kk(f, 590, 620); if (k <= 0) return null;
  return <g opacity={k}><rect x={GLASS_X - 6} y={-560} width={12} height={560} fill="rgba(200,230,255,0.12)" stroke="#CFE3FF" strokeOpacity={0.5} strokeWidth={3} /><line x1={GLASS_X - 2} y1={-540} x2={GLASS_X - 2} y2={-40} stroke="#fff" strokeOpacity={0.25} strokeWidth={2} /></g>;
};

const HERO_LOOK: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const LOYAL_LOOK: Look = {color: '#F0F0E8', glow: 'rgba(212,255,30,0.45)', glowR: 9};
const GUEST_LOOK: Look = {color: '#9A9A96', glow: 'rgba(255,45,58,0.25)', glowR: 6, eyes: 1};
const CAPS: [number, number, string][] = [
  [14, 226, 'HE FED EVERYONE.'],
  [236, 340, 'WHEN HE WAS HUNGRY,\nTHERE WAS NO SEAT.'],
  [350, 430, 'ONLY ONE BROUGHT HIM A PLATE.'],
  [440, 590, 'SO HE BUILT HIS OWN TABLE.'],
  [606, 776, 'REMEMBER WHO FED YOU.'],
];
export const R9_CAPS = CAPS;

export const GoatReel9: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const h = hero(f);
  const chairX = f < YANK ? CHAIR_X : CHAIR_X + 140 * kk(f, YANK, YANK + 10);
  const trayP = f < 210 ? lp(h.lW, h.rW, 0.5) : null;
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 778, 794)} mark={900} reflect={<><Figure j={h} look={HERO_LOOK} /><Figure j={loyal(f)} look={LOYAL_LOOK} /></>}>
        <g><rect x={30} y={-150} width={120} height={150} fill="#1A1A1C" stroke="#55555A" strokeWidth={4} /><ellipse cx={90} cy={-160} rx={40} ry={12} fill={LIME} opacity={0.8} style={{filter: `drop-shadow(0 0 12px ${LIME})`}} /></g>
        {GUEST.map((x, i) => <Chair key={x} x={x} />)}
        {GUEST.map((_, i) => <BlurFig key={i} at={(ff) => guest(i, ff)} f={f} look={GUEST_LOOK} />)}
        <OldTable />
        {GUEST.map((x, i) => f > SERVE[i] ? <Plate key={x} x={x + 30} y={TT - 4} life={1 - kk(f, SERVE[i] + 8, SERVE[i] + 70)} /> : null)}
        <Chair x={chairX} facing={-1} />
        <NewTable f={f} />
        <Glass f={f} />
        <BlurFig at={loyal} f={f} look={f < 330 ? {color: '#9C9C96', opacity: 0.55} : LOYAL_LOOK} />
        <BlurFig at={hero} f={f} look={HERO_LOOK} />
        {trayP && <g><rect x={trayP[0] - 50} y={trayP[1] - 6} width={100} height={8} rx={3} fill="#C9C9C3" />{Array.from({length: plateLeft(f)}).map((_, k) => <Plate key={k} x={trayP[0]} y={trayP[1] - 10 - k * 8} life={1} />)}</g>}
        {f > 340 && f < 400 && (() => { const lj = loyal(f); const p = f < 372 ? lp(lj.lW, lj.rW, 0.5) : lp(h.lW, h.rW, 0.5); return <Plate x={p[0]} y={p[1] - 6} life={1} />; })()}
        <Puff f={f} t={FLOOR} x={T1 + 70} y={0} />
        <Burst f={f} t={556} x={1770} y={TT} n={20} spread={2} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(FED|OWN|TABLE\.|ONE|PLATE\.)$/} bad={/^(HUNGRY,|NO|SEAT\.)$/} />
      <Overlays f={f} endAt={780} />
    </Frame>
  );
};
