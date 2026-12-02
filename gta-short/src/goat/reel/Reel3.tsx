/* GOAT OF UGC — Reel 3 "The Step" (people who use you). One continuous shot, 28 s.
   He kneels and lets three friends climb off his back onto a lime platform. They never reach back down.
   He builds his own staircase the other way; the platform was lit by him, so it drains, tilts and dumps them;
   he stands far above on his own summit. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, CROUCH, FLAIL, Figure, J, LIE, Look, P, PROUD_P, PULLUP, STAND, clamp01, ease, fk, fkFeet, fkHang, fkLow, flip, hangSwing, kk, laugh, lerp, lp, mixJ, mixPose, moveJ, rotJ} from './rig2';
import {Step, flatWalk, makeWalker} from './motion';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, Puff, RED, Slab, Stage, camKeys, mixC, shake} from './world';

export const R3_DUR = 840;
const PT = -430, PX0 = 450, PX1 = 1050; // platform
const EDGE: P = [PX0, PT];
const BX = [250, 130, 10, 130, 250, 370, 490], ARR = [430, 454, 478, 502, 526, 550, 574, 600];
const TOP = (i: number) => (i < 7 ? -115 * (i + 1) : -920);
const SUMMIT_X = 650;

/* ---------- hero ---------- */
const ALLFOURS = {t: 116, h: 122, lu: 8, lf: 2, ru: -2, rf: 4, lt: 2, ls: -88, rt: -4, rs: -92};
const heroWalkIn = makeWalker(flatWalk(150, 360, 0, 4, 12, 70), [140, 0], [160, 0]);
const CLIMB_T0 = [100, 160, 220];
const onBack = (f: number) => CLIMB_T0.some((t) => f > t - 2 && f < t + 34);
const dipAt = (f: number) => { let d = 0; CLIMB_T0.forEach((t) => { d = Math.max(d, kk(f, t - 2, t + 6) * (1 - kk(f, t + 28, t + 36)) * 10 + Math.max(0, Math.sin(((f - t - 30) / 8) * Math.PI)) * (f > t + 30 && f < t + 38 ? 8 : 0)); }); return d; };
const allFours = (f: number): J => {
  const look = CLIMB_T0.some((t) => f > t - 6 && f < t + 50) ? 1 : 0;
  const j = fkLow({...ALLFOURS, h: lerp(122, 150, look)}, 365, 0); const d = dipAt(f);
  return {...j, H: [j.H[0], j.H[1] + d * 0.6], N: [j.N[0], j.N[1] + d], S: [j.S[0], j.S[1] + d], Hd: [j.Hd[0], j.Hd[1] + d], lE: [j.lE[0], j.lE[1] + d * 0.5], rE: [j.rE[0], j.rE[1] + d * 0.5]};
};
const BACK = (() => { const j = fkLow(ALLFOURS, 365, 0); return {hip: [j.H[0] + 4, j.H[1] - 10] as P, sh: [j.S[0] - 8, j.S[1] - 10] as P}; })();
const REACHUP = {...STAND, h: 202, ru: 168, rf: 174};
const heroSteps: Step[] = (() => {
  const s: Step[] = [{foot: 'R', a: 412, b: 424, to: [326, 0]}];
  let lead: 'L' | 'R' = 'L';
  for (let i = 0; i < 8; i++) {
    const t = ARR[i]; const x = i < 7 ? BX[i] : SUMMIT_X - 90; const px = i === 0 ? 400 : i < 7 ? BX[i - 1] : BX[6]; const d = Math.sign(x - px);
    s.push({foot: lead, a: t - 13, b: t, to: [x - d * 34, TOP(i)]}); s.push({foot: lead === 'L' ? 'R' : 'L', a: t - 2, b: t + 11, to: [x + d * 6, TOP(i)]});
    lead = lead === 'L' ? 'R' : 'L';
  }
  s.push({foot: lead, a: 618, b: 630, to: [SUMMIT_X - 20, TOP(7)]}); s.push({foot: lead === 'L' ? 'R' : 'L', a: 628, b: 640, to: [SUMMIT_X + 10, TOP(7)]});
  return s;
})();
const heroClimb = makeWalker(heroSteps, [392, 0], [410, 0]);
const hero = (f: number): J => {
  if (f < 60) return heroWalkIn(f);
  if (f < 86) return mixJ(heroWalkIn(60), allFours(86), kk(f, 60, 86));
  if (f < 272) return allFours(f);
  const st = fkFeet(STAND, 400, 0);
  if (f < 298) return mixJ(allFours(271), st, kk(f, 272, 298));
  if (f < 345) return fkFeet(mixPose(STAND, REACHUP, kk(f, 300, 316)), 400, 0);
  if (f < 380) return fkFeet(mixPose(REACHUP, {...STAND, h: 158}, kk(f, 345, 368)), 400, 0);
  if (f < 404) return fkFeet(mixPose({...STAND, h: 158}, flip({...STAND, h: 172}), kk(f, 386, 402)), 400, 0);
  if (f < 414) return mixJ(fkFeet(flip(STAND), 400, 0), heroClimb(414), kk(f, 404, 414));
  if (f < 660) return heroClimb(f);
  const hx = heroClimb(659).H[0];
  const p1 = STAND, p2 = {...STAND, h: 150, t: 172}, p3 = flip(PROUD_P);
  if (f < 690) return mixJ(heroClimb(659), fkFeet(p1, hx, TOP(7)), kk(f, 660, 690));
  if (f < 730) return fkFeet(mixPose(p1, p2, kk(f, 700, 716)), hx, TOP(7));
  return fkFeet(mixPose(p2, p3, kk(f, 742, 760)), hx, TOP(7));
};

/* ---------- friends ---------- */
const SPOT = [700, 800, 900], START = [60, -20, -100], WAIT = [250, 190, 130];
const tilt = (f: number) => -26 * kk(f, 636, 660);
const PIVOT: P = [PX1, PT];
const onPlat = (u: number, f: number): P => { const a = tilt(f) * Math.PI / 180; const dx = u - PIVOT[0]; return [PIVOT[0] + dx * Math.cos(a), PIVOT[1] + dx * Math.sin(a)]; };
const CHEER = (f: number, k: number) => { const s = Math.sin(f * 0.35 + k); return {t: 180, h: 188 + 4 * s, lu: 150 + 18 * s, lf: 168 + 10 * s, ru: -150 - 18 * s, rf: -168 - 10 * s, lt: 8, ls: 3, rt: -8, rs: -3}; };
const friendWalkers = [0, 1, 2].map((i) => {
  const t0 = CLIMB_T0[i];
  const s: Step[] = [...flatWalk(START[i], WAIT[i], 0, 2 + i * 4, 12, 70), ...flatWalk(WAIT[i], 300, 0, t0 - 30, 10, 60)];
  s.push({foot: 'L', a: t0, b: t0 + 12, to: BACK.hip}); s.push({foot: 'R', a: t0 + 10, b: t0 + 22, to: BACK.sh});
  return makeWalker(s, [START[i] - 10, 0], [START[i] + 10, 0]);
});
const platWalkers = [0, 1, 2].map((i) => { const a = CLIMB_T0[i] + 84; return makeWalker(flatWalk(EDGE[0] + 41, SPOT[i], PT, a, 11, 70), [EDGE[0] + 30, PT], [EDGE[0] + 52, PT]); });
const edgeLeave = (i: number) => { // frame each friend slides past the edge
  const dist = SPOT[i] - PX0; return 640 + Math.sqrt((2 * dist) / 900) * 30;
};
const friend = (i: number, f: number): {j: J; o: number} => {
  const t0 = CLIMB_T0[i]; const W1 = friendWalkers[i]; const W2 = platWalkers[i];
  const crouch = fkFeet(CROUCH, BACK.sh[0] - 14, BACK.sh[1] + 4);
  const hangJ = (ff: number) => fkHang(hangSwing(ff, i), [EDGE[0] + 6, EDGE[1] + 2]);
  const pu = moveJ(fkHang(PULLUP, [EDGE[0] + 6, EDGE[1] + 6]), 0, -95);
  const crTop = fkFeet(CROUCH, EDGE[0] + 40, PT);
  if (f < t0 + 22) return {j: W1(f), o: 1};
  if (f < t0 + 30) return {j: mixJ(W1(t0 + 22), crouch, kk(f, t0 + 22, t0 + 30)), o: 1};
  if (f < t0 + 42) { const k = kk(f, t0 + 30, t0 + 42, (x) => x); return {j: moveJ(mixJ(crouch, hangJ(f), ease(k)), 0, -Math.sin(k * Math.PI) * 40), o: 1}; }
  if (f < t0 + 48) return {j: hangJ(f), o: 1};
  if (f < t0 + 64) return {j: mixJ(hangJ(t0 + 48), pu, kk(f, t0 + 48, t0 + 64)), o: 1};
  if (f < t0 + 74) return {j: mixJ(pu, crTop, kk(f, t0 + 64, t0 + 74)), o: 1};
  if (f < t0 + 84) return {j: mixJ(crTop, W2(t0 + 84), kk(f, t0 + 74, t0 + 84)), o: 1};
  if (f < 300) return {j: W2(f), o: 1};
  const sx = SPOT[i];
  if (f < 360) return {j: mixJ(W2(299), fkFeet(flip(laugh(f + i * 9)), sx, PT), kk(f, 300, 308)), o: 1};
  if (f < 610) return {j: mixJ(fkFeet(flip(laugh(359 + i * 9)), sx, PT), fkFeet(CHEER(f, i), sx, PT), kk(f, 360, 374)), o: 1};
  // collapse: slide, fall, land
  const tE = edgeLeave(i);
  if (f < tE) {
    const k = clamp01((f - 640) / 30); const u = sx - 0.5 * 900 * (Math.max(0, f - 640) / 30) ** 2;
    const base = f < 636 ? fkFeet({...STAND, h: 172 + 10 * Math.sin(f * 0.5 + i)}, sx, PT) : fkFeet(FLAIL(f + i * 7), 0, 0);
    if (f < 636) return {j: base, o: 1};
    const p = onPlat(Math.max(u, PX0), f); const a = tilt(f);
    return {j: moveJ(rotJ(base, [0, 0], a), p[0], p[1]), o: 1 - k * 0};
  }
  const p0 = onPlat(PX0, tE); const t = (f - tE) / 30; const y = p0[1] + 0.5 * 1050 * t * t + 60 * t; const x = p0[0] - 140 * t - i * 20 * t;
  const landT = Math.sqrt(2 * (0 - p0[1]) / 1050);
  if (t < landT) { const j0 = fk(FLAIL(f + i * 11), [0, 0]); return {j: moveJ(rotJ(j0, [0, 0], -(f - tE) * 9), x, y - 60), o: 1}; }
  const lx = p0[0] - 140 * landT - i * 20 * landT; return {j: fkLow({...LIE, h: LIE.h + Math.sin(f * 0.1 + i) * 2}, lx, 0), o: 1};
};
const landFrame = (i: number) => { const tE = edgeLeave(i); const p0 = onPlat(PX0, tE); return tE + Math.sqrt(2 * (0 - p0[1]) / 1050) * 30; };

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 300, y: -300, z: 1.4, r: 0}], [60, {x: 420, y: -310, z: 1.42, r: 0}], [180, {x: 470, y: -330, z: 1.38, r: 0}], [270, {x: 520, y: -330, z: 1.32, r: 0}], [310, {x: 500, y: -300, z: 1.4, r: 0}], [390, {x: 380, y: -260, z: 1.45, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  if (f >= 404) { const h = hero(Math.min(f, 640)); c = mixC(c, {x: lerp(h.H[0], 560, 0.35), y: h.H[1] - 30, z: 1.25, r: 0}, ease((f - 404) / 40)); }
  if (f >= 620) c = mixC(c, {x: 640, y: -470, z: 0.86, r: 0}, ease((f - 620) / 36));
  if (f >= 700) c = mixC(c, {x: SUMMIT_X - 20, y: -1000, z: 1.3, r: 0}, ease((f - 700) / 60));
  c = shake(c, f, 664, 16, 10);
  return c;
};

/* ---------- set ---------- */
const Platform: React.FC<{f: number}> = ({f}) => {
  const grey = kk(f, 600, 640); const brk = f - 662; const a = tilt(f);
  const col = grey > 0.5 ? '#6A6A66' : LIME; const face = grey > 0.5 ? '#141414' : '#10140A';
  if (brk > 0) {
    return <g>{Array.from({length: 8}).map((_, k) => { const t = brk / 30; const x0 = PX0 + k * 75; const dx = (k - 4) * 30 * t; const dy = 0.5 * 900 * t * t * (0.6 + (k % 3) * 0.2); return <g key={k} transform={`translate(${dx} ${dy}) rotate(${a + (k % 2 ? 1 : -1) * t * 60} ${PIVOT[0]} ${PIVOT[1]})`} opacity={clamp01(1 - brk / 36)}><rect x={x0} y={PT} width={70} height={60} fill={face} stroke={col} strokeWidth={3} /></g>; })}</g>;
  }
  return (
    <g transform={`rotate(${a} ${PIVOT[0]} ${PIVOT[1]})`}>
      <Glow x={750} y={PT - 120} rx={340} ry={160} o={0.12 * (1 - grey)} />
      <Slab x={PX0} y={PT} w={PX1 - PX0} h={60} color={col} face={face} side={grey > 0.5 ? '#2A2A2A' : '#2A3409'} glow={grey > 0.5 ? 0 : 14} />
      {grey > 0 && <path d={`M${PX0 + 180} ${PT} l -14 24 l 18 16 l -16 20 M${PX0 + 380} ${PT} l 12 30 l -14 30`} stroke="#fff" strokeWidth={3} fill="none" opacity={kk(f, 616, 630)} />}
    </g>
  );
};
const HeroStairs: React.FC<{f: number}> = ({f}) => (
  <g>
    {BX.map((x, i) => { const k = clamp01((f - (ARR[i] - 16)) / 12); return k > 0 ? <g key={i} transform={`translate(0 ${(1 - k) * 30})`}><Slab x={x - 100} y={TOP(i)} w={200} o={k} glow={8} /></g> : null; })}
    {(() => { const k = clamp01((f - (ARR[7] - 18)) / 14); return k > 0 ? <g transform={`translate(0 ${(1 - k) * 40})`}><Slab x={SUMMIT_X - 150} y={TOP(7)} w={330} h={80} o={k} glow={16 + 8 * kk(f, 740, 780)} /></g> : null; })()}
    {ARR.map((t, i) => <Burst key={i} f={f} t={t} x={i < 7 ? BX[i] : SUMMIT_X} y={TOP(i)} n={10} />)}
  </g>
);
const Drain: React.FC<{f: number}> = ({f}) => {
  if (f < 556 || f > 650) return null; const h = hero(f); const tx = h.H[0], ty = h.H[1] - 40;
  return <g>{Array.from({length: 26}).map((_, k) => { const lf = (f - 556 - k * 3); if (lf < 0 || lf > 40) return null; const p = lf / 40; const sx = PX0 + 40 + (k * 53) % 560; const x = lerp(sx, tx, ease(p)), y = lerp(PT - 10, ty, ease(p)) - Math.sin(p * Math.PI) * 160; return <circle key={k} cx={x} cy={y} r={5 * (1 - p * 0.5)} fill={LIME} opacity={0.9} style={{filter: `drop-shadow(0 0 6px ${LIME})`}} />; })}</g>;
};
const LAUGHS: [number, string, number][] = [[306, 'HAHA', 0], [322, 'LOL', 1], [338, 'BYE', 2]];

const HERO_LOOK: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const FRIEND_LOOK: Look = {color: '#9A9A96', glow: 'rgba(255,45,58,0.25)', glowR: 6, eyes: 1};
const CAPS: [number, number, string][] = [
  [14, 142, 'THEY NEEDED A WAY UP.'],
  [150, 268, 'HE LET THEM STAND ON HIM.'],
  [278, 384, 'THEY NEVER REACHED BACK DOWN.'],
  [430, 566, 'SO HE BUILT HIS OWN WAY UP.'],
  [600, 702, 'SOME PEOPLE ONLY SEE YOU\nAS A STEP.'],
  [712, 800, 'UNTIL YOU STOP BEING ONE.'],
];
export const R3_CAPS = CAPS;

export const GoatReel3: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f);
  const fr = [0, 1, 2].map((i) => friend(i, f));
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 790, 806)} mark={420} reflect={<>{f < 420 && <Figure j={hero(f)} look={HERO_LOOK} />}{fr.map((x, i) => (x.j.H[1] > -200 ? <Figure key={i} j={x.j} look={FRIEND_LOOK} /> : null))}</>}>
        <Glow x={SUMMIT_X} y={TOP(7) - 200} rx={300} ry={320} o={0.2 * kk(f, 600, 760)} blur={70} />
        <HeroStairs f={f} />
        <Platform f={f} />
        <Drain f={f} />
        <BlurFig at={hero} f={f} look={HERO_LOOK} />
        {[2, 1, 0].map((i) => <BlurFig key={i} at={(ff) => friend(i, ff).j} f={f} look={{...FRIEND_LOOK, opacity: fr[i].o}} />)}
        {[0, 1, 2].map((i) => <Puff key={i} f={f} t={landFrame(i)} x={fr[i].j.H[0]} y={0} />)}
        {LAUGHS.map(([t, txt, i], k) => { const lf = f - t; if (lf < 0 || lf > 60) return null; const [x, y] = friend(i, t).j.Hd; return <text key={k} x={x - 30} y={y - 50 - lf * 2} textAnchor="middle" fontFamily="Anton" fontSize={50} fill={RED} opacity={clamp01(lf / 6) * clamp01((60 - lf) / 25)} style={{filter: `blur(${Math.max(0, lf - 35) / 8}px) drop-shadow(0 0 10px ${RED})`}}>{txt}</text>; })}
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(OWN|UP\.|ONE\.|BUILT)$/} bad={/^(STAND|NEVER|STEP\.|USED)$/} />
      <Overlays f={f} endAt={806} />
    </Frame>
  );
};
