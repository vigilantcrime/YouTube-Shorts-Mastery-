/* GOAT OF UGC — Reel 10 "The Bridge" (traitors who cut the rope). One continuous shot, 26.7 s.
   A rope bridge across a chasm to a higher lime cliff. His friend holds the anchor rope. Halfway across, the friend cuts it:
   the bridge swings down and slams against the far cliff with him hanging on. The bridge is now a ladder. He climbs it,
   pulls himself onto the lime summit, and the gap behind him widens with the traitor stuck on the other side. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, CROUCH, Figure, J, Look, P, PROUD_P, PULLUP, STAND, clamp01, dir, ease, fkFeet, fkHang, flip, hangSwing, ik, kk, lerp, lp, mixJ, mixPose, moveJ, rotJ, sm} from './rig2';
import {Step, flatWalk, makeWalker} from './motion';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, mixC, shake} from './world';

export const R10_DUR = 800;
const A: P = [200, 0], B: P = [1000, -300];
const L = Math.hypot(B[0] - A[0], B[1] - A[1]) * 1.06;
const CUT = 230, NPL = 16;
const gap = (f: number) => 520 * kk(f, 610, 760);
/* bridge point at s = distance from B (0..L) */
const swingA = (f: number) => {
  const a0 = Math.atan2(A[0] - B[0], A[1] - B[1]) * 180 / Math.PI; // angle of A seen from B (dir convention)
  const t = (f - CUT) / 30; return a0 * Math.exp(-t * 2.4) * Math.cos(t * 4.2);
};
const bridgePt = (s: number, f: number): P => {
  const u = 1 - s / L; // 0 at A, 1 at B
  const sag: P = [lerp(A[0], B[0], u), lerp(A[1], B[1], u) + 150 * 4 * u * (1 - u)];
  if (f < CUT) { const wob = f > 70 && f < CUT ? Math.sin(f * 0.2) * 6 * 4 * u * (1 - u) : 0; return [sag[0], sag[1] + wob]; }
  const a = swingA(f); const d = dir(a); const hang: P = [B[0] + d[0] * s, B[1] + d[1] * s];
  const p: P = [Math.min(hang[0], B[0] - 14), hang[1]]; // can't pass through the cliff face
  return lp(sag, p, kk(f, CUT, CUT + 6));
};

/* ---------- hero ---------- */
const sOfX = (x: number) => (1 - (x - A[0]) / (B[0] - A[0])) * L;
const bridgeSteps: Step[] = (() => {
  const s: Step[] = [...flatWalk(70, 170, 0, 20, 12, 60)]; let foot: 'L' | 'R' = s[s.length - 1].foot === 'L' ? 'R' : 'L';
  for (let i = 1; i <= 10; i++) { const x = 170 + i * 45; s.push({foot, a: 70 + (i - 1) * 15, b: 70 + (i - 1) * 15 + 17, to: bridgePt(sOfX(x), 70)}); foot = foot === 'L' ? 'R' : 'L'; }
  return s;
})();
const heroWalk = makeWalker(bridgeSteps, [60, 0], [80, 0], {arms: (f, S, face) => (f > 70 ? [[S[0] + 10, S[1] + 40 - 30], [S[0] + 30, S[1] + 30 - 30]] : null)});
const GRIP_S = sOfX(640);
const hangAt = (f: number, s: number): J => { const g = bridgePt(s, f); return rotJ(fkHang(hangSwing(f), [g[0] - 4, g[1]]), g, -swingA(f) * 0.3); };
/* ladder climb against the cliff face (x ≈ B.x - 14), facing right */
const stepQ = (x: number) => Math.floor(x) + sm((x - Math.floor(x) - 0.68) / 0.32);
const CLIMB0 = 330, CLIMB1 = 520;
const climbS = (f: number) => lerp(GRIP_S, 60, ease((f - CLIMB0) / (CLIMB1 - CLIMB0)));
const climb = (f: number): J => {
  const sH = climbS(f) + 150; // hip below the grip
  const plank = (off: number, base: number) => { const s = Math.max(0, (stepQ(base / 56 + off) - off) * 56); return bridgePt(s, f); };
  const hip: P = [B[0] - 70, bridgePt(sH, f)[1]];
  const lW = plank(0, climbS(f)), rW = plank(0.5, climbS(f)), lF = plank(0, sH + 90), rF = plank(0.5, sH + 90);
  return ik({hip, t: 166, h: 160, lF: [lF[0] - 10, lF[1]], rF: [rF[0] - 10, rF[1]], lW: [lW[0] - 6, lW[1]], rW: [rW[0] - 6, rW[1]], face: 1});
};
const top = fkFeet(CROUCH, B[0] + 40, B[1]);
const summitWalk = makeWalker(flatWalk(B[0] + 46, 1240, B[1], 600, 11, 70), [B[0] + 36, B[1]], [B[0] + 56, B[1]]);
const hero = (f: number): J => {
  if (f < CUT) return heroWalk(f);
  if (f < CUT + 10) return mixJ(heroWalk(CUT), hangAt(f, GRIP_S), kk(f, CUT, CUT + 10));
  if (f < CLIMB0 - 10) return hangAt(f, GRIP_S);
  if (f < CLIMB0) return mixJ(hangAt(f, GRIP_S), climb(CLIMB0), kk(f, CLIMB0 - 10, CLIMB0));
  if (f < CLIMB1) return climb(f);
  const pu = moveJ(fkHang(PULLUP, [B[0] + 6, B[1] + 6]), 0, -95);
  if (f < 540) return mixJ(climb(CLIMB1), pu, kk(f, CLIMB1, 540));
  if (f < 556) return mixJ(pu, top, kk(f, 540, 556));
  if (f < 572) return mixJ(top, fkFeet(STAND, B[0] + 46, B[1]), kk(f, 556, 572));
  if (f < 600) return fkFeet(mixPose(flip(STAND), {...flip(STAND), h: -172}, kk(f, 576, 592)), B[0] + 46, B[1]);
  if (f < 690) return summitWalk(f);
  return fkFeet(mixPose(STAND, {...PROUD_P, h: 192}, kk(f, 690, 712)), summitWalk(689).H[0], B[1]);
};

/* ---------- traitor ---------- */
const traitor = (f: number): J => {
  const x = A[0] - 34 - gap(f); const base = fkFeet(STAND, x, 0);
  const rope: P = [A[0] - 6 - gap(f), -40];
  if (f < 196) return ik({hip: base.H, t: 178, h: 172, lF: base.lF, rF: base.rF, lW: [rope[0] - 8, rope[1] + 6], rW: [rope[0] + 2, rope[1]], face: 1});
  if (f < CUT + 4) { const raise = kk(f, 196, 214), slash = kk(f, 218, CUT); const knife: P = lp(lp([base.S[0] + 10, base.S[1] + 40], [base.S[0] + 20, base.S[1] - 80], raise), [rope[0] + 30, rope[1] + 30], slash); return ik({hip: base.H, t: 174, h: 160, lF: base.lF, rF: base.rF, lW: [rope[0] - 8, rope[1] + 6], rW: knife, face: 1}); }
  const look = f > 600 ? 1 : 0;
  return ik({hip: base.H, t: 180, h: lerp(168, 194, look), lF: base.lF, rF: base.rF, lW: [base.S[0] - 20, base.S[1] + 80], rW: [base.S[0] + 26, base.S[1] + 60], face: 1});
};

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 260, y: -210, z: 1.35, r: 0}], [70, {x: 330, y: -190, z: 1.2, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f); const h = hero(Math.min(f, 700));
  if (f > 60) c = mixC(c, {x: h.H[0] - 40, y: h.H[1] - 120, z: 1.12, r: 0}, ease((f - 60) / 30));
  if (f > CUT) c = mixC(c, {x: lerp(h.H[0], B[0], 0.4) - 60, y: h.H[1] - 160, z: 1.05, r: 0}, 1);
  if (f > CLIMB0 - 20) c = mixC(c, {x: B[0] - 80, y: h.H[1] - 140, z: 1.25, r: 0}, ease((f - CLIMB0 + 20) / 30));
  if (f > 600) c = mixC(c, {x: 470, y: -330, z: 0.58, r: 0}, ease((f - 600) / 70));
  c = shake(c, f, CUT, 10, 10); c = shake(c, f, CUT + 20, 10, 14);
  return c;
};

/* ---------- pieces ---------- */
const Cliffs: React.FC<{f: number}> = ({f}) => {
  const g = gap(f); const lit = kk(f, 556, 620);
  const left = `-3000,0 ${A[0] + 10 - g},0 ${A[0] + 30 - g},90 ${A[0] - 10 - g},300 ${A[0] + 40 - g},620 ${A[0] - 20 - g},1000 ${A[0] + 20 - g},1600 -3000,1600`;
  const right = `${B[0]},${B[1]} 4000,${B[1]} 4000,1600 ${B[0] + 20},1600 ${B[0] - 10},1100 ${B[0] + 30},700 ${B[0] - 6},300 ${B[0] + 24},0 ${B[0] - 4},-200`;
  return (
    <g>
      <polygon points={left} fill="#0F0F11" stroke="#56565A" strokeWidth={3} />
      <polygon points={right} fill="#10130A" stroke={LIME} strokeOpacity={0.25 + 0.5 * lit} strokeWidth={4} style={{filter: lit > 0 ? `drop-shadow(0 0 ${12 * lit}px ${LIME})` : undefined}} />
      <rect x={A[0] - 20 - g} y={-80} width={14} height={80} fill="#8A8A86" />
      <rect x={B[0] + 4} y={B[1] - 80} width={14} height={80} fill={LIME} opacity={0.8} />
    </g>
  );
};
const Bridge: React.FC<{f: number}> = ({f}) => {
  const pts = Array.from({length: 41}).map((_, i) => bridgePt((i / 40) * L, f));
  const ropeL = f < CUT ? `M${A[0] - gap(f)} ${-60} L ${pts[40][0]} ${pts[40][1] - 50}` : '';
  return (
    <g>
      <polyline points={pts.map((p) => `${p[0]},${p[1] - 50}`).join(' ')} fill="none" stroke="#B9A98A" strokeWidth={4} />
      <polyline points={pts.map((p) => `${p[0]},${p[1]}`).join(' ')} fill="none" stroke="#B9A98A" strokeWidth={4} />
      {Array.from({length: NPL}).map((_, i) => { const s = ((i + 0.5) / NPL) * L; const p = bridgePt(s, f), q = bridgePt(s + 12, f); const a = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI; return <g key={i} transform={`translate(${p[0]} ${p[1]}) rotate(${a})`}><rect x={-22} y={-4} width={44} height={10} rx={2} fill="#D8CBB0" /><line x1={0} y1={0} x2={0} y2={-50} stroke="#B9A98A" strokeWidth={2} transform={`rotate(${-a})`} /></g>; })}
      {ropeL && <path d={ropeL} stroke="#B9A98A" strokeWidth={4} fill="none" />}
      {f >= CUT && f < CUT + 80 && (() => { const t = (f - CUT) / 30; const end: P = [A[0] + 10 - gap(f), -40 + Math.min(500, 0.5 * 900 * t * t)]; return <path d={`M${A[0] - 6 - gap(f)} -40 Q ${A[0] + 30} ${end[1] / 2} ${end[0] + 20} ${end[1]}`} stroke="#B9A98A" strokeWidth={4} fill="none" opacity={1 - t / 2.6} />; })()}
    </g>
  );
};
const Knife: React.FC<{f: number}> = ({f}) => {
  if (f < 196 || f > 330) return null; const j = traitor(f); const d = [j.rW[0] - j.rE[0], j.rW[1] - j.rE[1]]; const n = Math.hypot(d[0], d[1]) || 1;
  return <line x1={j.rW[0]} y1={j.rW[1]} x2={j.rW[0] + d[0] / n * 50} y2={j.rW[1] + d[1] / n * 50} stroke={RED} strokeWidth={7} strokeLinecap="round" style={{filter: `drop-shadow(0 0 10px ${RED})`}} />;
};

const HERO_LOOK: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const TRAITOR_LOOK = (f: number): Look => ({color: f < 196 ? '#D2D2CC' : '#8E8E8A', glow: f < 196 ? 'rgba(255,255,255,0.3)' : 'rgba(255,45,58,0.3)', glowR: 7, eyes: kk(f, 196, 206)});
const CAPS: [number, number, string][] = [
  [14, 196, 'HE TRUSTED HIM WITH THE ROPE.'],
  [212, 316, 'HALFWAY ACROSS,\nHE CUT IT.'],
  [336, 510, 'SO HE CLIMBED IT.'],
  [606, 776, 'THEY CUT THE ROPE.\nTHEY STAYED BEHIND.'],
];
export const R10_CAPS = CAPS;

export const GoatReel10: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 778, 794)} ground={false}>
        <Glow x={B[0] + 600} y={B[1] - 300} rx={900} ry={500} o={0.06 + 0.12 * kk(f, 556, 640)} blur={120} />
        <Cliffs f={f} />
        <Bridge f={f} />
        <BlurFig at={traitor} f={f} look={TRAITOR_LOOK(f)} />
        <Knife f={f} />
        <BlurFig at={hero} f={f} look={HERO_LOOK} />
        <Burst f={f} t={CUT} x={A[0] + 4} y={-40} color={RED} n={16} />
        <Burst f={f} t={CUT + 20} x={B[0] - 10} y={B[1] + 300} color="#D8CBB0" n={14} />
        <Burst f={f} t={560} x={B[0] + 60} y={B[1]} n={24} spread={2} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(CLIMBED|TRUSTED)$/} bad={/^(CUT|BEHIND\.)$/} />
      <Overlays f={f} endAt={780} />
    </Frame>
  );
};
