/* GOAT OF UGC — Reel 8 "Fair Weather" (fair-weather friends). One continuous shot, 26.7 s.
   Lime sun, a small hill, a crowd celebrating around him. A red storm rolls in; they run. He leans into the wind and walks
   uphill alone through red rain and lightning. The storm breaks, a bigger sun rises behind him on a far higher summit,
   and the crowd runs back but slides down the slope they can't climb. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, FLAIL, Figure, J, Look, P, PROUD_P, STAND, clamp01, ease, fk, fkFeet, flip, kk, lerp, mixJ, mixPose, moveJ, rotJ, sm, walkFK} from './rig2';
import {Step, makeWalker} from './motion';
import {Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, mixC, shake, W, H} from './world';

export const R8_DUR = 800;
const ground = (x: number) => -130 * Math.exp(-(((x - 420) / 260) ** 2)) - 920 * sm((x - 900) / 1000);
const slope = (x: number) => (ground(x + 2) - ground(x - 2)) / 4;
const STORM0 = 150, STORM1 = 540;
const storm = (f: number) => kk(f, STORM0, 210) * (1 - kk(f, STORM1 - 20, STORM1 + 60));
const FLASH = [232, 292, 384, 452];

/* ---------- hero ---------- */
const CHEER = (f: number, k: number) => { const s = Math.sin(f * 0.35 + k); return {t: 180, h: 188 + 4 * s, lu: 150 + 18 * s, lf: 168 + 10 * s, ru: -150 - 18 * s, rf: -168 - 10 * s, lt: 8, ls: 3, rt: -8, rs: -3}; };
const BRACE = (f: number) => ({t: 160 + 3 * Math.sin(f * 0.4), h: 150, lu: 70, lf: 110, ru: 50, rf: 100, lt: 30, ls: 0, rt: -24, rs: -14});
const terrainSteps = (x0: number, x1: number, a: number, cad: number, stride: number): Step[] => {
  const n = Math.ceil((x1 - x0) / stride); const s: Step[] = []; let foot: 'L' | 'R' = 'R';
  for (let i = 1; i <= n; i++) { const x = Math.min(x1, x0 + stride * i); s.push({foot, a: a + (i - 1) * cad, b: a + (i - 1) * cad + cad + 2, to: [x, ground(x)]}); foot = foot === 'L' ? 'R' : 'L'; }
  s.push({foot, a: a + (n - 1) * cad + cad - 2, b: a + n * cad + 4, to: [x1 + 18, ground(x1 + 18)]}); return s;
};
const WALK0 = 318, SUMMIT = 1880;
const heroWalk = makeWalker(terrainSteps(430, SUMMIT, WALK0, 10, 72), [415, ground(415)], [440, ground(440)], {
  th: (f) => { const st = storm(f); const sl = slope(heroX(f)); return {t: 180 - 10 - 14 * st + sl * 12, h: 170 - 20 * st}; },
  arms: (f, S, face) => storm(f) > 0.3 ? [[S[0] + face * 30, S[1] + 50], [S[0] + face * 46, S[1] + 30]] : null,
});
const heroX = (f: number) => lerp(430, SUMMIT, clamp01((f - WALK0) / 200));
const hero = (f: number): J => {
  const top = ground(425);
  if (f < STORM0 + 20) return fkFeet(CHEER(f, 0), 425, top);
  if (f < WALK0 - 10) return mixJ(fkFeet(CHEER(STORM0 + 20, 0), 425, top), fkFeet(BRACE(f), 425, top), kk(f, STORM0 + 20, STORM0 + 50));
  if (f < WALK0 + 6) return mixJ(fkFeet(BRACE(f), 425, top), heroWalk(WALK0 + 6), kk(f, WALK0 - 10, WALK0 + 6));
  if (f < 560) return heroWalk(f);
  const end = heroWalk(559);
  return mixJ(end, fkFeet(mixPose(STAND, {...PROUD_P, h: 196}, kk(f, 580, 610)), SUMMIT, ground(SUMMIT)), kk(f, 560, 580));
};

/* ---------- crowd ---------- */
const CROWD = [210, 290, 350, 500, 570, 640];
const crowd = (i: number, f: number): J => {
  const x0 = CROWD[i]; const run0 = 196 + i * 5;
  if (f < run0) return fkFeet(CHEER(f, i * 1.3), x0, ground(x0));
  if (f < 330) { const x = x0 - (f - run0) * 11; return fkFeet(flip({...walkFK(f * 0.6 + i), t: 166}), x, ground(x)); }
  // they come back and try the slope
  const back0 = 600 + i * 10; if (f < back0) return fkFeet(STAND, -2000, 0);
  const tryX = 1150 + i * 40;
  if (f < back0 + 40) { const x = lerp(700, tryX, (f - back0) / 40); return fkFeet({...walkFK(f * 0.6 + i), t: 166}, x, ground(x)); }
  if (f < back0 + 70) { const k = (f - back0 - 40) / 30; const x = tryX + 90 * Math.sin(k * Math.PI * 0.5); return fkFeet({...walkFK(f * 0.8 + i), t: 160}, x, ground(x)); }
  const k = clamp01((f - back0 - 70) / 24); const x = lerp(tryX + 90, 1000 + i * 30, ease(k)); const j = fkFeet(FLAIL(f + i * 5), 0, 0);
  return moveJ(rotJ(j, [0, 0], -30 * (1 - k) - 70 * k), x, ground(x) - 40 * (1 - k));
};

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 440, y: -380, z: 1.25, r: 0}], [STORM0, {x: 440, y: -360, z: 1.3, r: 0}], [WALK0, {x: 470, y: -330, z: 1.35, r: 0}]]);
const camAt = (f: number): Cam => {
  let c = kf(f);
  if (f > WALK0 - 20) { const h = hero(Math.min(f, 600)); c = mixC(c, {x: h.H[0] + 60, y: h.H[1] - 120, z: 1.25, r: 0}, ease((f - WALK0 + 20) / 40)); }
  if (f > 520) c = mixC(c, {x: SUMMIT - 80, y: ground(SUMMIT) - 260, z: 1.0, r: 0}, ease((f - 520) / 70));
  if (f > 640) c = mixC(c, {x: 1420, y: -620, z: 0.6, r: 0}, ease((f - 640) / 60));
  FLASH.forEach((t) => { c = shake(c, f, t, 8, 6); });
  return c;
};

/* ---------- sky ---------- */
const Terrain: React.FC<{f: number}> = ({f}) => {
  const pts: string[] = []; for (let x = -1200; x <= 3400; x += 40) pts.push(`${x},${ground(x)}`);
  const lit = 1 - storm(f) * 0.8;
  return (
    <g>
      <polygon points={`-1200,3000 ${pts.join(' ')} 3400,3000`} fill="#0E0F10" />
      <polyline points={pts.join(' ')} fill="none" stroke={storm(f) > 0.5 ? '#6A3A3E' : LIME} strokeOpacity={0.35 + 0.4 * lit} strokeWidth={4} style={{filter: lit > 0.5 ? `drop-shadow(0 0 8px ${LIME})` : undefined}} />
    </g>
  );
};
const Suns: React.FC<{f: number}> = ({f}) => {
  const s1 = 1 - storm(f) * 0.95; const r2 = kk(f, STORM1 - 10, 660);
  return (
    <g>
      <g opacity={f < 400 ? s1 : 0}><Glow x={680} y={-700} rx={360} ry={360} o={0.3} blur={70} /><circle cx={680} cy={-700} r={160} fill={LIME} style={{filter: `drop-shadow(0 0 40px ${LIME})`}} /></g>
      {r2 > 0 && <g opacity={r2}><Glow x={SUMMIT + 40} y={lerp(-600, -1300, r2)} rx={900} ry={900} o={0.3} blur={90} /><circle cx={SUMMIT + 40} cy={lerp(-600, -1300, r2)} r={420} fill={LIME} style={{filter: `drop-shadow(0 0 60px ${LIME})`}} /></g>}
    </g>
  );
};
const Clouds: React.FC<{f: number}> = ({f}) => {
  const s = storm(f); if (s <= 0) return null;
  return <g opacity={s}>{Array.from({length: 14}).map((_, i) => { const x = 2600 - (f - STORM0) * (9 + (i % 3) * 2) + i * 260 - (f > STORM1 - 20 ? (f - STORM1 + 20) * 30 : 0); const y = -1300 + (i % 4) * 140; return <g key={i}><ellipse cx={x} cy={y} rx={380} ry={150} fill="#1C1214" /><ellipse cx={x + 60} cy={y + 60} rx={300} ry={90} fill={RED} opacity={0.12} style={{filter: 'blur(30px)'}} /></g>; })}</g>;
};
const Rain: React.FC<{f: number}> = ({f}) => {
  const s = storm(f); if (s <= 0.02) return null;
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: s}}>
      {Array.from({length: 140}).map((_, i) => { const x = ((i * 97 + f * 23) % 1500) - 200; const y = ((i * 211 + f * 70) % 2100) - 100; return <line key={i} x1={x} y1={y} x2={x - 22} y2={y + 60} stroke={i % 5 ? '#B9565D' : RED} strokeOpacity={0.45} strokeWidth={2} />; })}
    </svg>
  );
};
const Lightning: React.FC<{f: number}> = ({f}) => {
  const t = FLASH.find((x) => f >= x && f < x + 6); if (t === undefined) return null; const k = 1 - (f - t) / 6;
  return <AbsoluteFill style={{background: '#FFD7DA', opacity: 0.32 * k, mixBlendMode: 'screen'}} />;
};

const HERO_LOOK = (f: number): Look => { const fl = FLASH.some((t) => f >= t && f < t + 4); return fl ? {color: '#0B0B0C', outline: '#FFD7DA', glow: '#FFD7DA', glowR: 14} : {color: '#F6F6F0', glow: storm(f) > 0.5 ? 'rgba(255,255,255,0.4)' : 'rgba(212,255,30,0.55)', glowR: 10}; };
const CROWD_LOOK = (f: number): Look => ({color: f < 200 ? '#C9C9C3' : '#8E8E8A', glow: f < 200 ? 'rgba(212,255,30,0.3)' : 'rgba(255,45,58,0.25)', glowR: 6, eyes: kk(f, 190, 210)});
const CAPS: [number, number, string][] = [
  [14, 150, 'WHEN IT WAS SUNNY,\nEVERYONE WAS THERE.'],
  [176, 316, 'THE STORM CAME.\nTHEY RAN.'],
  [330, 508, 'HE WALKED THROUGH IT ALONE.'],
  [530, 646, 'THE SUN CAME BACK BIGGER.'],
  [656, 776, 'NOW THEY WANT THE VIEW.'],
];
export const R8_CAPS = CAPS;

export const GoatReel8: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const s = storm(f);
  return (
    <Frame>
      <AbsoluteFill style={{background: `linear-gradient(to bottom, rgba(${Math.round(lerp(30, 40, s))},${Math.round(lerp(36, 10, s))},${Math.round(lerp(8, 14, s))},1) 0%, #000 70%)`}} />
      <Stage cam={c} fade={1 - kk(f, 778, 794)} ground={false} far={false}>
        <Suns f={f} />
        <Clouds f={f} />
        <Terrain f={f} />
        {CROWD.map((_, i) => <BlurFig key={i} at={(ff) => crowd(i, ff)} f={f} look={CROWD_LOOK(f)} />)}
        <BlurFig at={hero} f={f} look={HERO_LOOK(f)} />
      </Stage>
      <Rain f={f} />
      <Lightning f={f} />
      <Caption f={f} caps={CAPS} good={/^(SUNNY,|BIGGER\.|ALONE\.|VIEW\.|SUN)$/} bad={/^(STORM|RAN\.)$/} backdrop />
      <Overlays f={f} endAt={780} />
    </Frame>
  );
};
