/* GOAT OF UGC — Reel 4 "The Knife" (traitors). One continuous shot, 26.7 s.
   Two brothers walk arm in arm; he carries a lime orb (his idea). The brother stabs him in the back, grabs the orb and runs.
   In the thief's hands the orb flickers and dies to a grey rock. He stands, presses his palms together and makes a bigger one,
   which rises like a sun and lights the whole floor. The thief is left in the dark holding a stone. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, CROUCH, Figure, J, KNEEL, Look, P, STAND, clamp01, ease, fkFeet, flip, ik, kk, lerp, lp, mixJ, mixPose} from './rig2';
import {Step, flatWalk, makeWalker} from './motion';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, mixC, shake} from './world';

export const R4_DUR = 800;
const CONTACT = 188;

/* ---------- hero ---------- */
const heroSteps = flatWalk(100, 600, 0, 0, 14, 62);
const orbHeld = (S: P, f: number): P => { const lift = kk(f, 122, 146); return [S[0] + lerp(42, 50, lift), S[1] + lerp(40, -18, lift)]; };
const heroWalk = makeWalker(heroSteps, [90, 0], [110, 0], {
  arms: (f, S) => [[S[0] - 10, S[1] + 88], orbHeld(S, f)],
  th: (f) => {
    if (f < CONTACT) return {h: lerp(180, 160, kk(f, 122, 146))};
    const k = kk(f, CONTACT, CONTACT + 10); return {t: lerp(180, 196, k), h: lerp(160, 214, k), dy: -6 * k};
  },
});
const HX = 600;
const heroKneel = fkFeet({...KNEEL, h: 140, ru: 20, rf: 10, lu: 60, lf: 40}, HX + 8, 0);
const handsAt = (f: number, hip: P): [P, P] => {
  const S: P = [hip[0], hip[1] - 78]; const c: P = [S[0] + 34, S[1] + 26];
  const together = kk(f, 430, 452); const spread = kk(f, 474, 540); const up = kk(f, 540, 590);
  const gap = lerp(lerp(70, 6, together), 120, spread);
  const cy = lerp(c[1], S[1] - 110, up);
  return [[c[0] - gap / 2 + 10, cy + 4 - 10 * spread], [c[0] + gap / 2 + 10, cy - 4 - 10 * spread]];
};
const heroStand = (f: number): J => {
  const hip: P = [HX + 6, -LEGH];
  const [lW, rW] = handsAt(f, hip);
  return ik({hip, t: 178 - 4 * kk(f, 540, 590), h: lerp(176, 196, kk(f, 540, 600)), lF: [HX - 14, 0], rF: [HX + 22, 0], face: 1, lW, rW});
};
const LEGH = 116;
const hero = (f: number): J => {
  if (f < CONTACT + 12) return heroWalk(f);
  if (f < 236) return mixJ(heroWalk(CONTACT + 12), heroKneel, kk(f, CONTACT + 12, 236));
  if (f < 332) return heroKneel;
  if (f < 392) return mixJ(heroKneel, heroStand(392), kk(f, 332, 392));
  return heroStand(f);
};
const wound = (f: number): {p: P; o: number; col: string} | null => {
  if (f < CONTACT) return null; const j = hero(f); const p = lp(j.H, j.S, 0.55);
  return {p: [p[0] - 9, p[1]], o: 1, col: f < 400 ? RED : LIME};
};

/* ---------- brother ---------- */
const bSteps: Step[] = [...flatWalk(40, 540, 0, 2, 14, 62), {foot: 'L', a: 130, b: 142, to: [500, 0]}, {foot: 'R', a: 140, b: 152, to: [520, 0]}];
const knifeHand = (f: number, S: P): P => {
  const hb = hero(Math.min(f, CONTACT)); const back = lp(hb.H, hb.S, 0.55);
  if (f < 130) { const hs = heroWalk(f).S; return [hs[0] + 18, hs[1] - 4]; }
  if (f < 158) return lp([S[0] + 20, S[1] - 4], [S[0] - 40, S[1] + 62], kk(f, 130, 152));
  if (f < 180) return lp([S[0] - 40, S[1] + 62], [S[0] + 6, S[1] - 78], kk(f, 160, 178));
  if (f < CONTACT + 2) return lp([S[0] + 6, S[1] - 78], [back[0] - 16, back[1] + 4], kk(f, 180, CONTACT, (x) => x * x));
  return lp([back[0] - 16, back[1] + 4], [S[0] + 30, S[1] + 40], kk(f, CONTACT + 10, CONTACT + 26));
};
const broWalk = makeWalker(bSteps, [30, 0], [50, 0], {
  face: () => 1,
  arms: (f, S) => [[S[0] - 8, S[1] + 88], knifeHand(f, S)],
  th: (f) => (f > 158 && f < CONTACT + 6 ? {t: lerp(176, 168, kk(f, 160, CONTACT)), h: 172} : null),
});
const ORB_DROP = 204, ORB_STOP = 240, GRAB = 252, RUN0 = 262;
const orbGround = (f: number): P => { // the dropped orb: fall, bounce, roll toward the brother
  const h0 = orbHeld(heroWalk(ORB_DROP).S, ORB_DROP); const t = (f - ORB_DROP) / 30;
  const yfall = Math.min(0 - 30, h0[1] + 0.5 * 1500 * t * t); const bounce = f > ORB_DROP + 10 ? Math.abs(Math.sin((f - ORB_DROP - 10) / 8 * Math.PI)) * 40 * Math.exp(-(f - ORB_DROP - 10) / 10) : 0;
  return [lerp(h0[0], 548, kk(f, ORB_DROP, ORB_STOP, (x) => 1 - (1 - x) * (1 - x))), yfall - bounce];
};
const runSteps = flatWalk(520, -260, 0, RUN0, 8, 92, 'L');
const broRun = makeWalker(runSteps, [500, 0], [520, 0], {
  arms: (f, S, face) => { const up = kk(f, 330, 350); return [[S[0] + face * 20, S[1] + lerp(70, -86, up)], [S[0] + face * 10, S[1] - 86]]; },
  th: (f) => (f > 340 ? {h: lerp(182, 150, kk(f, 380, 420)), t: 180} : null),
});
const broCrouch = fkFeet(flip(CROUCH), 560, 0);
const brother = (f: number): J => {
  if (f < 222) return broWalk(f);
  if (f < GRAB) return mixJ(broWalk(222), broCrouch, kk(f, 222, GRAB));
  if (f < RUN0 + 4) return mixJ(broCrouch, broRun(RUN0 + 4), kk(f, GRAB, RUN0 + 4));
  return broRun(f);
};
const orbPos = (f: number): P => {
  if (f < ORB_DROP) return orbHeld(heroWalk(f).S, f);
  if (f < GRAB) return orbGround(f);
  const j = brother(f); return lp(j.lW, j.rW, 0.5);
};
const orbLife = (f: number) => { if (f < 300) return 1; const k = kk(f, 300, 344); const flick = f < 344 ? (Math.sin(f * 1.7) > 0.3 ? 0.4 : 1) : 1; return (1 - k) * flick; };

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 170, y: -190, z: 1.5, r: 0}], [126, {x: 560, y: -200, z: 1.55, r: 0}], [CONTACT, {x: 560, y: -210, z: 1.8, r: -2}], [236, {x: 560, y: -170, z: 1.45, r: 0}], [270, {x: 430, y: -200, z: 1.2, r: 0}], [340, {x: 20, y: -230, z: 1.05, r: 0}], [400, {x: 560, y: -220, z: 1.5, r: 0}], [470, {x: 600, y: -260, z: 1.45, r: 0}], [600, {x: 520, y: -420, z: 1.05, r: 0}], [700, {x: 300, y: -380, z: 0.82, r: 0}], [800, {x: 300, y: -400, z: 0.8, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  if (f < 126) { const h = heroWalk(f); c = {...c, x: h.H[0] - 20}; }
  if (f > 262 && f < 400) { const b = brother(Math.min(f, 350)); const w = ease((f - 262) / 24) * (1 - ease((f - 352) / 40)); c = mixC(c, {x: b.H[0] + 140, y: -230, z: 1.35, r: 0}, w); }
  c = shake(c, f, CONTACT, 10, 12);
  return c;
};

/* ---------- pieces ---------- */
const Orb: React.FC<{p: P; r: number; life: number; id: string}> = ({p, r, life, id}) => (
  <g>
    <defs><radialGradient id={id}><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.45" stopColor={LIME} /><stop offset="1" stopColor="#5A7200" /></radialGradient></defs>
    {life > 0.02 && <circle cx={p[0]} cy={p[1]} r={r * 3} fill={LIME} opacity={0.12 * life} style={{filter: 'blur(18px)'}} />}
    <circle cx={p[0]} cy={p[1]} r={r} fill="#6E6E6A" />
    <circle cx={p[0]} cy={p[1]} r={r} fill={`url(#${id})`} opacity={life} style={{filter: life > 0.1 ? `drop-shadow(0 0 ${14 * life}px ${LIME})` : undefined}} />
    {life < 0.5 && <path d={`M${p[0] - r * 0.6} ${p[1] - r * 0.2} l ${r * 0.5} ${r * 0.2} l ${r * 0.3} ${-r * 0.4} M${p[0]} ${p[1] + r * 0.1} l ${r * 0.2} ${r * 0.5}`} stroke="#3A3A38" strokeWidth={2} fill="none" opacity={1 - life * 2} />}
  </g>
);
const Knife: React.FC<{f: number}> = ({f}) => {
  if (f < 150 || f > 330) return null; const j = brother(f); const d = [j.rW[0] - j.rE[0], j.rW[1] - j.rE[1]]; const L = Math.hypot(d[0], d[1]) || 1; const u = [d[0] / L, d[1] / L];
  const tip: P = [j.rW[0] + u[0] * 54, j.rW[1] + u[1] * 54]; const glint = f > 152 && f < 160 ? 1 : 0;
  return <g style={{filter: `drop-shadow(0 0 ${8 + glint * 16}px ${RED})`}}><line x1={j.rW[0]} y1={j.rW[1]} x2={tip[0]} y2={tip[1]} stroke={RED} strokeWidth={7} strokeLinecap="round" />{glint ? <circle cx={tip[0]} cy={tip[1]} r={10} fill="#fff" /> : null}</g>;
};
const NewOrb: React.FC<{f: number}> = ({f}) => {
  const born = kk(f, 452, 470); if (born <= 0) return null;
  const j = hero(f); const c = lp(j.lW, j.rW, 0.5);
  const r = lerp(6, 58, kk(f, 452, 540)) + lerp(0, 110, kk(f, 560, 660));
  const rise = kk(f, 580, 680); const p: P = [lerp(c[0], 560, rise), lerp(c[1], -760, rise)];
  return (
    <g>
      {Array.from({length: 12}).map((_, i) => { const a = (i / 12) * Math.PI * 2 + f * 0.004; const o = 0.06 * kk(f, 520, 600); return <polygon key={i} points={`${p[0]},${p[1]} ${p[0] + Math.cos(a - 0.05) * 2200},${p[1] + Math.sin(a - 0.05) * 2200} ${p[0] + Math.cos(a + 0.05) * 2200},${p[1] + Math.sin(a + 0.05) * 2200}`} fill={LIME} opacity={o} />; })}
      <Orb p={p} r={r} life={born} id="neworb" />
    </g>
  );
};
const LimeFloor: React.FC<{f: number}> = ({f}) => {
  const k = kk(f, 600, 690); if (k <= 0) return null; const R = 2200 * k;
  return <g opacity={0.9}>{Array.from({length: 17}).map((_, i) => <line key={i} x1={560} y1={0} x2={560 + (i - 8) * 260} y2={900} stroke={LIME} strokeOpacity={0.25} strokeWidth={2} />)}{[60, 150, 280, 460, 700].map((y) => <line key={y} x1={560 - R} y1={y} x2={560 + R} y2={y} stroke={LIME} strokeOpacity={0.2} strokeWidth={2} />)}<rect x={560 - R} y={0} width={2 * R} height={4} fill={LIME} opacity={0.6} /></g>;
};

const HERO_LOOK: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const BRO_LOOK = (f: number): Look => ({color: f < 150 ? '#D8D8D2' : '#9A9A96', glow: f < 150 ? 'rgba(255,255,255,0.3)' : 'rgba(255,45,58,0.3)', glowR: 7, eyes: kk(f, 150, 160)});
const CAPS: [number, number, string][] = [
  [12, 122, 'HE TRUSTED HIM LIKE FAMILY.'],
  [150, 250, 'TRAITORS ARE NEVER STRANGERS.'],
  [262, 352, 'HE STOLE THE IDEA.'],
  [372, 520, 'BUT NOT THE MIND\nTHAT MADE IT.'],
  [610, 770, 'THEY TOOK ONE.\nHE MADE ANOTHER.'],
];
export const R4_CAPS = CAPS;

export const GoatReel4: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const w = wound(f); const dark = kk(f, 330, 350) * (1 - kk(f, 600, 680) * 0.6);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 772, 790)} mark={420} tint={f > 640 ? '#161A08' : '#141416'} reflect={<><Figure j={hero(f)} look={HERO_LOOK} /><Figure j={brother(f)} look={BRO_LOOK(f)} /></>}>
        <Glow x={560} y={-300} rx={600} ry={500} o={0.22 * kk(f, 520, 680)} blur={80} />
        <LimeFloor f={f} />
        <BlurFig at={brother} f={f} look={{...BRO_LOOK(f), opacity: 1 - 0.55 * dark}} />
        <Knife f={f} />
        <BlurFig at={hero} f={f} look={HERO_LOOK} />
        {w && <g style={{filter: `drop-shadow(0 0 10px ${w.col})`}}><path d={`M${w.p[0] - 6} ${w.p[1] - 16} l 8 10 l -6 8 l 8 12`} stroke={w.col} strokeWidth={5} fill="none" opacity={f < 400 ? 1 : 1 - kk(f, 440, 500)} /></g>}
        {f < 360 && <Orb p={orbPos(f)} r={20} life={orbLife(f)} id="orb1" />}
        {f >= 360 && <Orb p={orbPos(359)} r={20} life={0} id="orb1" />}
        <NewOrb f={f} />
        <Burst f={f} t={CONTACT} x={hero(CONTACT).S[0] - 6} y={hero(CONTACT).S[1] + 30} color={RED} n={16} />
        <Burst f={f} t={452} x={hero(452).rW[0]} y={hero(452).rW[1]} n={18} spread={1.4} />
      </Stage>
      {f >= CONTACT && f < CONTACT + 4 && <div style={{position: 'absolute', inset: 0, background: RED, opacity: 0.18 * (1 - (f - CONTACT) / 4)}} />}
      <Caption f={f} caps={CAPS} good={/^(MIND|MADE|ANOTHER\.|FAMILY\.)$/} bad={/^(TRAITORS|STOLE|STRANGERS\.|TOOK)$/} />
      <Overlays f={f} endAt={776} />
    </Frame>
  );
};
