/* GOAT OF UGC — Reel 11 "Masks" (fake friends). One continuous shot, 26 s.
   Friends in white smiling masks clap him through. Every time his back is turned, the masks slip and red eyes show; when he glances
   back they snap into place. A tall mirror shows him the truth: knives behind his back. He walks into a wall of lime light; they
   follow, and in the light their masks melt and fall, leaving them exposed in the dark. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, Figure, J, Look, P, Pose, STAND, clamp01, ease, fkFeet, flip, kk, lerp, lp, mixJ, mixPose} from './rig2';
import {Step, flatWalk, makeWalker} from './motion';
import {Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, mixC} from './world';

export const R11_DUR = 780;
const FR = [140, 270, 400];
const MIRROR = 930, LIGHT = 1240;
const GLANCE: [number, number] = [206, 232];

/* ---------- hero ---------- */
const heroSteps: Step[] = [...flatWalk(-160, 560, 0, 0, 13, 72), ...flatWalk(560, MIRROR - 70, 0, 262, 13, 72, 'L'), ...flatWalk(MIRROR - 70, 1540, 0, 432, 12, 80)];
const heroWalk = makeWalker(heroSteps, [-170, 0], [-150, 0], {
  face: (f) => (f > GLANCE[0] && f < GLANCE[1]) || (f > 402 && f < 428) ? -1 : f > 330 && f < 402 ? 1 : null,
  th: (f) => (f > 340 && f < 400 ? {h: 168} : null),
});
const hero = (f: number): J => heroWalk(f);
const backTurned = (f: number) => !((f > GLANCE[0] - 2 && f < GLANCE[1] + 2) || (f > 400 && f < 430));

/* ---------- friends ---------- */
const CLAP = (f: number): Pose => { const s = (Math.sin(f * 0.75) + 1) / 2; return {t: 180, h: 186, lu: 60 + 40 * s, lf: 115 + 20 * s, ru: 140 - 40 * s, rf: 245 - 20 * s, lt: 8, ls: 3, rt: -8, rs: -3}; };
const SNEER = (f: number, k: number): Pose => ({t: 172 + 2 * Math.sin(f * 0.1 + k), h: 158, lu: 20, lf: 10, ru: 40, rf: 120, lt: 8, ls: 3, rt: -8, rs: -3});
const SHIELD: Pose = {t: 192, h: 200, lu: 150, lf: 70, ru: 140, rf: 60, lt: 14, ls: 4, rt: -10, rs: -6};
const followAt = (i: number) => 440 + i * 6;
const friend = (i: number, f: number): J => {
  const x0 = FR[i];
  const hx = hero(f).H[0];
  const facing = hx > x0 ? 1 : -1;
  if (f < followAt(i)) {
    const near = Math.abs(hx - x0) < 120 && f < 200;
    const p = near ? CLAP(f + i * 5) : backTurned(f) && hx > x0 + 60 ? SNEER(f, i) : {...STAND, h: 182};
    return fkFeet(facing > 0 ? p : flip(p), x0, 0);
  }
  const target = LIGHT - 140 + i * 50;
  const w = makeWalker(flatWalk(x0, target, 0, followAt(i), 11, 80), [x0 - 10, 0], [x0 + 10, 0]);
  const melt = meltK(i, f);
  if (melt <= 0) return w(f);
  const end = w(f); return mixJ(end, fkFeet(flip(SHIELD), end.H[0] - 60 * melt, 0), kk(f, meltT(i), meltT(i) + 14));
};
const meltT = (i: number) => 560 + i * 10;
const meltK = (i: number, f: number) => kk(f, meltT(i), meltT(i) + 30);
/* how far the mask has slipped (0 = on, 1 = off the face) */
const slip = (i: number, f: number) => {
  const hx = hero(f).H[0]; const passed = hx > FR[i] + 60;
  if (f >= followAt(i)) return f > 520 ? 0 : 0;
  if (!passed || !backTurned(f)) return 0;
  return 0.75;
};

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 160, y: -250, z: 1.3, r: 0}], [180, {x: 420, y: -250, z: 1.25, r: 0}], [300, {x: 700, y: -270, z: 1.25, r: 0}], [400, {x: 760, y: -270, z: 1.15, r: 0}], [520, {x: 1080, y: -280, z: 1.05, r: 0}], [620, {x: 1160, y: -300, z: 0.95, r: 0}], [780, {x: 1200, y: -310, z: 0.92, r: 0}]]);
const camAt = (f: number): Cam => kf(f);

/* ---------- pieces ---------- */
const Mask: React.FC<{j: J; slipK: number; melt: number; id: number; f: number}> = ({j, slipK, melt, id, f}) => {
  const [hx, hy] = j.Hd; const up = Math.atan2(j.Hd[1] - j.N[1], j.Hd[0] - j.N[0]) * 180 / Math.PI + 90;
  const s = ease(slipK); const drop = melt > 0 ? Math.max(0, (f - meltT(id) - 18) / 30) : 0;
  return (
    <g transform={`translate(${hx} ${hy + 30 * s + 300 * drop * drop}) rotate(${up + 22 * s + 60 * drop})`} opacity={1 - clamp01(drop * 1.2)}>
      <g transform={`scale(1 ${1 + 1.2 * melt})`}>
        <ellipse cx={0} cy={0} rx={30} ry={35} fill="#F3F3EC" stroke="#9A9A94" strokeWidth={2} />
        {melt > 0 && <path d="M-26 12 q 4 30 8 6 q 6 34 10 4 q 6 40 12 2 q 6 30 10 0" fill="#F3F3EC" />}
        <path d="M-17 -8 q 6 -8 12 0 M5 -8 q 6 -8 12 0" stroke="#111" strokeWidth={3} fill="none" />
        <path d="M-16 8 q 16 18 32 0" stroke="#111" strokeWidth={3.4} fill="none" />
        <circle cx={-20} cy={6} r={4} fill="#FF9AA0" opacity={0.6} /><circle cx={20} cy={6} r={4} fill="#FF9AA0" opacity={0.6} />
      </g>
    </g>
  );
};
const Mirror: React.FC<{f: number}> = ({f}) => {
  const see = kk(f, 330, 352) * (1 - kk(f, 404, 420));
  return (
    <g>
      <rect x={MIRROR - 70} y={-560} width={140} height={560} fill="#0D1014" stroke="#C9D3DF" strokeWidth={6} />
      <rect x={MIRROR - 64} y={-554} width={128} height={548} fill="rgba(180,210,240,0.06)" />
      <line x1={MIRROR - 40} y1={-520} x2={MIRROR - 10} y2={-420} stroke="#fff" strokeOpacity={0.25} strokeWidth={3} />
      <g opacity={see} clipPath="url(#mclip)">
        {[0, 1, 2].map((i) => { const x = MIRROR - 36 + i * 36; const j = fkFeet(SNEER(f, i), 0, 0); const sc = 0.6; const jj = {} as J; (Object.keys(j) as (keyof J)[]).forEach((k) => { jj[k] = [x + j[k][0] * sc, -30 + j[k][1] * sc]; }); return <g key={i}><Figure j={jj} look={{color: '#8E8E8A', eyes: 1, glow: 'rgba(255,45,58,0.5)', glowR: 6}} s={sc} /><line x1={jj.rW[0]} y1={jj.rW[1]} x2={jj.rW[0] + 4} y2={jj.rW[1] - 24} stroke={RED} strokeWidth={4} style={{filter: `drop-shadow(0 0 6px ${RED})`}} /></g>; })}
      </g>
      <defs><clipPath id="mclip"><rect x={MIRROR - 64} y={-554} width={128} height={548} /></clipPath></defs>
    </g>
  );
};
const LightWall: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect x={LIGHT} y={-1600} width={2600} height={1600} fill={LIME} opacity={0.05} />
    <rect x={LIGHT - 40} y={-1600} width={80} height={1600} fill={LIME} opacity={0.18} style={{filter: 'blur(20px)'}} />
    <rect x={LIGHT - 4} y={-1600} width={8} height={1600} fill={LIME} opacity={0.55} style={{filter: `drop-shadow(0 0 16px ${LIME})`}} />
    <rect x={LIGHT} y={0} width={2600} height={6} fill={LIME} opacity={0.5} />
    {Array.from({length: 10}).map((_, i) => <line key={i} x1={LIGHT} y1={0} x2={LIGHT + i * 260} y2={900} stroke={LIME} strokeOpacity={0.15} strokeWidth={2} />)}
    <Glow x={LIGHT + 300} y={-300} rx={500} ry={600} o={0.12 + 0.05 * Math.sin(f * 0.05)} blur={90} />
  </g>
);

const HERO_LOOK: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const friendLook = (i: number, f: number): Look => ({color: '#A9A9A4', glow: slip(i, f) > 0 || meltK(i, f) > 0 ? 'rgba(255,45,58,0.35)' : 'rgba(255,255,255,0.2)', glowR: 7, eyes: 1});
const CAPS: [number, number, string][] = [
  [14, 150, 'EVERYONE SMILED.'],
  [160, 310, 'NOT EVERY SMILE\nIS HAPPY FOR YOU.'],
  [326, 450, 'THEN HE SAW\nTHE REFLECTION.'],
  [480, 620, 'IN THE LIGHT,\nMASKS FALL OFF.'],
  [636, 760, 'WALK WHERE FAKES\nCAN\'T FOLLOW.'],
];
export const R11_CAPS = CAPS;

export const GoatReel11: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 758, 774)} mark={700} reflect={<><Figure j={hero(f)} look={HERO_LOOK} />{FR.map((_, i) => <Figure key={i} j={friend(i, f)} look={friendLook(i, f)} />)}</>}>
        <LightWall f={f} />
        <Mirror f={f} />
        {FR.map((_, i) => { const j = friend(i, f); return <g key={i}><BlurFig at={(ff) => friend(i, ff)} f={f} look={friendLook(i, f)} /><Mask j={j} slipK={slip(i, f)} melt={meltK(i, f)} id={i} f={f} /></g>; })}
        <BlurFig at={hero} f={f} look={HERO_LOOK} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(LIGHT,|REFLECTION\.|WALK|FOLLOW\.)$/} bad={/^(SMILE|FAKES|MASKS)$/} />
      <Overlays f={f} endAt={760} />
    </Frame>
  );
};
