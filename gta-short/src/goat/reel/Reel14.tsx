/* GOAT OF UGC — Reel 14 "The Flood" (they tried to drown him). One continuous shot, 17.3 s.
   He is trapped in a glass tank. From a scaffold, they pour their words in to sink him. Every pour drops a word-plank;
   the planks become a raft and the rising flood lifts him to the rim. It overflows onto their scaffold and washes them off;
   he steps out onto a lime ledge above them. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, FLAIL, Figure, J, LIE, Look, P, Pose, STAND, clamp01, fkFeet, fkLow, flip, kk, laugh, lerp, mixJ, mixPose, moveJ, rotJ} from './rig2';
import {flatWalk, makeWalker} from './motion';
import {Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, shake} from './world';

export const R14_DUR = 520;
const TX0 = 560, TX1 = 820, TOP = -900, MID = (TX0 + TX1) / 2;
const POUR0 = 46, EVERY = 17, NP = 16, SPILL = POUR0 + NP * EVERY + 6; // 324
const OUT = SPILL + 12;
const WORDS = ['SINK', 'LOSER', 'DROWN', 'WASHED UP', 'FLOP', 'NOBODY', 'DONE', 'CLOWN', 'OVERRATED', 'FAKE', 'QUIT', 'BROKE', 'ZERO', 'HAS-BEEN', 'LUCKY', "IT'S OVER"];
const pourT = (i: number) => POUR0 + i * EVERY;
const level = (f: number) => lerp(-4, TOP + 22, Math.pow(kk(f, POUR0 + 6, SPILL, (x) => Math.min(1, Math.max(0, x))), 0.85));
const RAFT_ON = 92;
const raftTop = (f: number) => level(f) - 12 + Math.sin(f * 0.18) * 3;

/* ---------- crowd on the scaffold ---------- */
const DECK = TOP; const CROWD = [250, 330, 410, 490];
const POURP: Pose = {t: 170, h: 152, lu: 70, lf: 100, ru: 96, rf: 116, lt: 14, ls: 2, rt: -14, rs: -4};
const HOLDC: Pose = {...STAND, h: 168, ru: 24, rf: 20};
const SLIP0 = (k: number) => SPILL + 6 + k * 5;
const landAt = (k: number) => SLIP0(k) + Math.max(4, (CROWD[k] - 150) / 14) + 26;
const crowdJ = (k: number, f: number): J => {
  const x = CROWD[k];
  if (f >= SLIP0(k)) {
    const t = f - SLIP0(k); const slideT = Math.max(4, (x - 150) / 14); const T = 26; const restX = 30 + k * 36;
    if (t < slideT) { const px = lerp(x, 150, t / slideT); const j = fkFeet({t: 200, h: 210, lu: 120, lf: 150, ru: -100, rf: -140, lt: 50, ls: 20, rt: -40, rs: -10}, px, DECK); return j; }
    if (t < slideT + T) { const kx = (t - slideT) / T; const px = lerp(150, restX, kx), py = lerp(DECK - 110, -60, kx * kx) - Math.sin(kx * Math.PI) * 50; const j = fkFeet(FLAIL(f + k * 9), 0, 0); return rotJ(moveJ(j, px - j.H[0], py - j.H[1]), [px, py], -(t - slideT) * (7 + k)); }
    return fkLow(LIE, restX, 0);
  }
  if (f >= SPILL - 2) return fkFeet(mixPose(HOLDC, {t: 196, h: 200, lu: 120, lf: 160, ru: -110, rf: -150, lt: 30, ls: -10, rt: -24, rs: 6}, kk(f, SPILL - 2, SPILL + 8)), x, DECK);
  if (f < POUR0 - 4) return fkFeet(laugh(f + k * 6), x, DECK);
  const i = Array.from({length: NP}).map((_, q) => q).find((q) => q % 4 === k && f > pourT(q) - 10 && f < pourT(q) + 10);
  if (i !== undefined) return fkFeet(mixPose(HOLDC, POURP, Math.sin(clamp01((f - pourT(i) + 10) / 20) * Math.PI)), x, DECK);
  return fkFeet({...HOLDC, h: 166 + 5 * Math.sin(f * 0.17 + k)}, x, DECK);
};
const Can: React.FC<{j: J; tilt: number; gone?: number}> = ({j, tilt, gone = 0}) => (
  <g transform={`translate(${j.rW[0]} ${j.rW[1] + 4}) rotate(${tilt * 95})`} opacity={1 - gone}>
    <rect x={-13} y={0} width={26} height={34} rx={4} fill="#8E1A22" stroke="#2A0A0D" strokeWidth={2} />
    <rect x={-9} y={-6} width={14} height={7} rx={2} fill="#6A1218" /><rect x={9} y={2} width={8} height={6} fill="#6A1218" />
    <path d="M-6 12 L 6 22 M6 12 L -6 22" stroke="#C9343F" strokeWidth={2} />
  </g>
);

/* ---------- hero ---------- */
const BAL = (f: number): Pose => { const s = Math.sin(f * 0.18); return {t: 180 + 3 * s, h: 196, lu: 58 + 8 * s, lf: 70, ru: -58 + 8 * s, rf: -70, lt: 16, ls: -10, rt: -16, rs: 10}; };
const outWalk = makeWalker(flatWalk(MID, 930, TOP, OUT, 10, 44), [MID - 9, TOP], [MID + 9, TOP]);
const hero = (f: number): J => {
  if (f < RAFT_ON - 10) return fkFeet(mixPose({...STAND, h: 204}, {...STAND, h: 200, lu: 30, lf: 40, ru: -30, rf: -40}, kk(f, 40, 70)), MID, 0);
  if (f < RAFT_ON) { const k = kk(f, RAFT_ON - 10, RAFT_ON); return fkFeet(BAL(f), MID, lerp(0, raftTop(f), k) - Math.sin(k * Math.PI) * 30); }
  if (f < OUT) return fkFeet(BAL(f), MID, raftTop(f));
  const w = outWalk(f);
  if (f < OUT + 70) return mixJ(fkFeet(BAL(OUT), MID, raftTop(OUT)), w, kk(f, OUT, OUT + 8));
  return mixJ(w, fkFeet({...STAND, h: 160, lu: 14, lf: 6, ru: -14, rf: -6}, 930, TOP), kk(f, OUT + 70, OUT + 90));
};

/* ---------- tank, flood, planks, spill ---------- */
const Tank: React.FC<{f: number; back?: boolean}> = ({f, back}) => back ? (
  <g>
    <rect x={TX0} y={TOP} width={TX1 - TX0} height={-TOP} fill="rgba(180,205,235,0.035)" />
    {Array.from({length: 10}).map((_, i) => <line key={i} x1={TX0} y1={TOP + i * 90} x2={TX1} y2={TOP + i * 90} stroke="#A9C3E0" strokeOpacity={0.05} strokeWidth={2} />)}
  </g>
) : (
  <g>
    <rect x={TX0 - 5} y={TOP - 6} width={6} height={-TOP + 6} fill="#BFD6EE" opacity={0.55} style={{filter: 'drop-shadow(0 0 6px #BFD6EE)'}} />
    <rect x={TX1 - 1} y={TOP - 6} width={6} height={-TOP + 6} fill="#BFD6EE" opacity={0.55} style={{filter: 'drop-shadow(0 0 6px #BFD6EE)'}} />
    <rect x={TX0 + 14} y={TOP + 30} width={8} height={-TOP - 80} fill="#fff" opacity={0.08} />
    <rect x={TX0 - 12} y={-14} width={TX1 - TX0 + 24} height={14} fill="#2A2C31" />
    <rect x={TX0 - 12} y={TOP - 14} width={TX1 - TX0 + 24} height={10} fill="#3A3D44" />
  </g>
);
const Water: React.FC<{f: number}> = ({f}) => {
  const y = level(f); if (y > -2) return null;
  const wave = Array.from({length: 14}).map((_, i) => { const x = TX0 + (i / 13) * (TX1 - TX0); return `${i ? 'L' : 'M'}${x.toFixed(1)} ${(y + Math.sin(f * 0.25 + i * 0.9) * 4).toFixed(1)}`; }).join(' ');
  return (
    <g>
      <path d={`${wave} L ${TX1} 0 L ${TX0} 0 Z`} fill="#4A0E15" opacity={0.78} />
      <path d={wave} fill="none" stroke="#FF5A66" strokeOpacity={0.55} strokeWidth={3} />
      {Array.from({length: 9}).map((_, i) => { const by = ((f * (2 + (i % 3)) + i * 97) % Math.max(40, -y)); return <circle key={i} cx={TX0 + 20 + (i * 29) % 220} cy={-by} r={3 + (i % 3)} fill="none" stroke="#FF8A92" strokeOpacity={0.35} strokeWidth={1.5} />; })}
    </g>
  );
};
const plankX = (i: number) => TX0 + 10 + (i % 2) * 124;
const Planks: React.FC<{f: number}> = ({f}) => {
  const y = level(f); const landed = Array.from({length: NP}).map((_, i) => i).filter((i) => f >= pourT(i) + 8);
  return (
    <g>
      {landed.map((i) => {
        const depth = Math.floor((landed.length - 1 - i) / 2); const sunk = Math.min(depth, 4);
        const py = (f >= OUT + 4 ? lerp(y, y, 1) : y) - 14 + sunk * 30 + Math.sin(f * 0.18 + i) * 2.5;
        const drop = kk(f, pourT(i) + 2, pourT(i) + 8); const yy = drop < 1 ? lerp(TOP - 60, py, drop) : py;
        if (depth > 4) return null;
        return <g key={i} transform={`translate(${plankX(i)} ${yy}) rotate(${Math.sin(f * 0.13 + i * 2) * 3})`} opacity={1 - depth * 0.18}>
          <rect x={0} y={-4} width={118} height={30} rx={5} fill="#3B3430" stroke="#1A1513" strokeWidth={2} />
          <line x1={6} y1={2} x2={112} y2={2} stroke="#4A423C" strokeWidth={1.5} />
          <text x={59} y={17} textAnchor="middle" fontFamily="Mono" fontSize={WORDS[i].length > 8 ? 14 : 17} letterSpacing="0.1em" fill={RED}>{WORDS[i]}</text>
        </g>;
      })}
    </g>
  );
};
const Streams: React.FC<{f: number}> = ({f}) => (
  <g>
    {Array.from({length: NP}).map((_, i) => {
      if (f < pourT(i) - 2 || f > pourT(i) + 9) return null; const k = i % 4; const sx = CROWD[k] + 46, sy = DECK - 150;
      const ex = TX0 + 16 + (i % 3) * 14, ey = Math.max(level(f), TOP + 10);
      const o = Math.sin(clamp01((f - pourT(i) + 2) / 11) * Math.PI);
      return <g key={i} opacity={o}><path d={`M${sx} ${sy} Q ${(sx + ex) / 2 + 30} ${sy - 50} ${ex} ${ey}`} fill="none" stroke="#7A1620" strokeWidth={12} strokeLinecap="round" /><path d={`M${sx} ${sy} Q ${(sx + ex) / 2 + 30} ${sy - 50} ${ex} ${ey}`} fill="none" stroke="#FF5A66" strokeOpacity={0.5} strokeWidth={3} strokeDasharray="10 14" strokeDashoffset={-f * 6} /></g>;
    })}
  </g>
);
const Spill: React.FC<{f: number}> = ({f}) => {
  if (f < SPILL) return null; const k = kk(f, SPILL, SPILL + 14); const fade = 1 - kk(f, SPILL + 80, SPILL + 120);
  return (
    <g opacity={fade}>
      <path d={`M${TX0} ${TOP - 6} Q ${TX0 - 30} ${TOP - 10} ${TX0 - 60} ${TOP} L ${lerp(TX0 - 60, 160, k)} ${TOP} L ${lerp(TX0 - 60, 160, k)} ${TOP + 10} L ${TX0} ${TOP + 10} Z`} fill="#4A0E15" opacity={0.85} />
      <rect x={lerp(TX0 - 60, 140, k)} y={TOP} width={22} height={lerp(0, -TOP, kk(f, SPILL + 8, SPILL + 40))} fill="#4A0E15" opacity={0.75} />
      {Array.from({length: 18}).map((_, i) => { const t = ((f - SPILL) * 3 + i * 23) % 120; return <circle key={i} cx={lerp(TX0 - 40, 170, (i * 37 % 100) / 100) + Math.sin(i) * 10} cy={TOP - 10 + t * 0.4 - (t < 20 ? t : 20)} r={4} fill="#FF5A66" opacity={0.5 * (1 - t / 120)} />; })}
      {f > SPILL + 30 && <ellipse cx={180} cy={4} rx={lerp(20, 240, kk(f, SPILL + 30, SPILL + 80))} ry={10} fill="#4A0E15" opacity={0.7} />}
    </g>
  );
};
const Scaffold: React.FC = () => (
  <g>
    <rect x={160} y={DECK} width={TX0 - 174} height={16} fill="#2E3036" stroke="#1A1B1F" strokeWidth={2} />
    {[176, 300, 420, TX0 - 30].map((x) => <rect key={x} x={x} y={DECK + 16} width={10} height={-DECK - 16} fill="#24262B" />)}
    {[0, 1, 2, 3].map((r) => <g key={r}><line x1={176} y1={DECK + 16 + r * 220} x2={TX0 - 20} y2={DECK + 236 + r * 220} stroke="#24262B" strokeWidth={6} /><line x1={TX0 - 20} y1={DECK + 16 + r * 220} x2={176} y2={DECK + 236 + r * 220} stroke="#24262B" strokeWidth={6} /></g>)}
    <line x1={160} y1={DECK - 90} x2={TX0 - 14} y2={DECK - 90} stroke="#2E3036" strokeWidth={5} />
  </g>
);
const Ledge: React.FC<{f: number}> = ({f}) => (
  <g>
    <rect x={TX1 + 14} y={TOP} width={420} height={26} fill="#1A2206" stroke={LIME} strokeWidth={3} style={{filter: `drop-shadow(0 0 ${10 + 8 * kk(f, OUT, OUT + 40)}px ${LIME})`}} />
    <rect x={TX1 + 14} y={TOP + 26} width={420} height={6} fill={LIME} opacity={0.25} />
    <Glow x={TX1 + 220} y={TOP - 160} rx={300} ry={220} o={0.08 + 0.1 * kk(f, OUT, OUT + 40)} blur={70} />
  </g>
);

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 560, y: -470, z: 0.82, r: 0}], [POUR0, {x: 640, y: -430, z: 0.86, r: 0}], [RAFT_ON, {x: 690, y: -170, z: 1.3, r: 0}],
  [SPILL - 30, {x: 690, y: -760, z: 1.12, r: 0}], [SPILL + 10, {x: 560, y: -720, z: 0.92, r: 0}], [SPILL + 70, {x: 520, y: -460, z: 0.8, r: 0}], [R14_DUR, {x: 640, y: -520, z: 0.74, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  if (f > RAFT_ON && f < SPILL - 20) c = {...c, y: lerp(c.y, raftTop(f) - 200, 0.65), r: Math.sin(f * 0.09) * 0.8};
  c = shake(c, f, SPILL, 14, 7);
  [0, 1, 2, 3].forEach((k) => { c = shake(c, f, Math.round(landAt(k)), 6, 4); });
  return c;
};

const HERO: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const heroLook = (f: number): Look => (f > OUT ? {color: '#F6F6F0', glow: `rgba(212,255,30,${0.35 + 0.3 * kk(f, OUT, OUT + 30)})`, glowR: 14} : HERO);
const CROWD_LOOK: Look = {color: '#A9A9A4', eyes: 1, glow: 'rgba(255,45,58,0.25)', glowR: 7};
const CAPS: [number, number, string][] = [
  [6, 64, 'THEY WANTED HIM UNDER.'],
  [168, 222, 'SO THEY POURED IT ON.\nEVERY WORD.'],
  [228, 318, 'HE FLOATED ON\nALL OF IT.'],
  [400, 486, 'IT ALWAYS COMES\nBACK ON THEM.'],
];
export const R14_CAPS = CAPS;

export const __probe = {camAt, hero, crowdJ, CROWD, extra: (f: number) => []};
export const GoatReel14: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 486, 500)} mark={700} reflect={f < RAFT_ON ? <Figure j={hero(f)} look={HERO} /> : null}>
        <Ledge f={f} />
        <Scaffold />
        <Tank f={f} back />
        <BlurFig at={hero} f={f} look={heroLook(f)} />
        <Water f={f} />
        <Planks f={f} />
        <Tank f={f} />
        <Streams f={f} />
        <Spill f={f} />
        {CROWD.map((_, k) => { const j = crowdJ(k, f); const pour = Array.from({length: NP}).some((__, q) => q % 4 === k && f > pourT(q) - 10 && f < pourT(q) + 10);
          const tilt = pour ? Math.sin(clamp01((f - pourT(Array.from({length: NP}).map((__, q) => q).find((q) => q % 4 === k && f > pourT(q) - 10 && f < pourT(q) + 10)!) + 10) / 20) * Math.PI) : 0;
          return <g key={k}><BlurFig at={(ff) => crowdJ(k, ff)} f={f} look={CROWD_LOOK} /><Can j={j} tilt={tilt} gone={kk(f, SLIP0(k) + 4, SLIP0(k) + 14)} /></g>; })}
      </Stage>
      <Caption f={f} caps={CAPS} top={180} good={/^(FLOATED|ALL|IT\.)$/} bad={/^(UNDER\.|POURED|WORD\.|THEM\.)$/} />
      <Overlays f={f} endAt={488} />
    </Frame>
  );
};
