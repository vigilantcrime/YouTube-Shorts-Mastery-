/* GOAT OF UGC — Reel 18 "The Rope" (they tried to drag him down). One continuous shot, 17.3 s.
   A tug of war: they grab the rope to drag him down. But the rope runs up a mast and over a pulley — every heave
   hoists him higher, their words riding the rope over the top. He steps onto a lime balcony and unclips;
   the rope goes slack and they all go down on their backs. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, FLAIL, Figure, HANG, J, LIE, Look, P, PROUD_P, Pose, STAND, clamp01, fkFeet, fkHang, fkLow, flip, hangSwing, kk, laugh, lerp, mixJ, mixPose, moveJ, rotJ} from './rig2';
import {Cam, Caption, Frame, Glow, LIME, Overlays, RED, Stage, camKeys, shake} from './world';

export const R18_DUR = 520;
const PX = 760, PTOP = -1060, WR = 26, BOT = -150; // mast, top pulley, bottom pulley height
const HEAVE0 = 60, EVERY = 22, NH = 12, RISE = 75; // 12 heaves × 75 = 900
const STEPOFF = HEAVE0 + NH * EVERY + 8, UNCLIP = STEPOFF + 22, SLACK = UNCLIP + 4;
const BAL = {x0: 812, x1: 1140, y: -900};
const WORDS = ['DOWN', 'STAY DOWN', 'LOSER', 'NOBODY', 'FLOP', 'BROKE', 'FALL', 'CLOWN', 'NEVER', 'QUIT', 'ZERO', 'LOL'];

const risen = (f: number) => Array.from({length: NH}).reduce((a: number, _, i) => a + RISE * kk(f, HEAVE0 + i * EVERY, HEAVE0 + i * EVERY + 10, (x) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 3); }), 0);

/* ---------- crowd ---------- */
const CROWD = [250, 330, 410, 490];
const pullPose = (f: number, k: number): Pose => {
  const i = Math.floor((f - HEAVE0) / EVERY); const ph = ((f - HEAVE0) % EVERY) / EVERY; const p = f < HEAVE0 || i >= NH ? 0.3 : ph;
  const back = p < 0.45 ? kk(p, 0, 0.45) : 1 - kk(p, 0.45, 1);
  return {t: lerp(194, 208, back), h: lerp(176, 188, back), lu: lerp(100, 60, back) + k, lf: lerp(96, 70, back), ru: lerp(92, 54, back), rf: lerp(90, 66, back), lt: lerp(24, 36, back), ls: -6, rt: lerp(-8, 4, back), rs: -14};
};
const crowdJ = (k: number, f: number): J => {
  const x = CROWD[k];
  if (f >= SLACK) { // the rope gives; they go over backwards
    const t = f - SLACK - k * 2; const fall = kk(t, 0, 16); const start = fkFeet(pullPose(SLACK, k), x, 0);
    if (fall < 1) { const j = rotJ(start, [x - 20, 0], -fall * 80); return moveJ(j, -fall * 30, 0); }
    return fkLow(flip(LIE), x - 120, 0);
  }
  if (f < 30) return fkFeet(laugh(f + k * 6), x, 0);
  if (f < HEAVE0) return fkFeet(mixPose(laugh(f + k * 6), pullPose(HEAVE0, k), kk(f, 30, 48)), x, 0);
  return fkFeet(pullPose(f, k), x, 0);
};
const handMid = (j: J): P => [(j.lW[0] + j.rW[0]) / 2, (j.lW[1] + j.rW[1]) / 2];

/* ---------- hero ---------- */
const hangD = (() => { const j = fkHang(HANG, [0, 0]); return j.H[1]; })(); // wrists → hip
const harnessY = (f: number) => -92 - risen(f);
const CLIP: Pose = {...STAND, h: 160, lu: 30, lf: -70, ru: -30, rf: 70};
const hero = (f: number): J => {
  const hx = PX + 40;
  if (f < 34) return fkFeet({...STAND, h: 176}, hx + 20, 0);
  if (f < HEAVE0) return fkFeet(mixPose({...STAND, h: 176}, CLIP, kk(f, 34, 46)), hx + 20, 0);
  if (f < STEPOFF) { const hy = harnessY(f); const g: P = [hx, hy - hangD]; const hang = fkHang(hangSwing(f, 1.2), g); const k = kk(f, HEAVE0, HEAVE0 + 8); return mixJ(fkFeet(CLIP, hx + 20, 0), hang, k); }
  const top = fkHang(hangSwing(STEPOFF, 1.2), [hx, harnessY(STEPOFF) - hangD]);
  const on = fkFeet(mixPose({...STAND, h: 170, lu: 30, lf: -60, ru: -30, rf: 60}, {...PROUD_P, h: 160}, kk(f, UNCLIP + 10, UNCLIP + 30)), 900, BAL.y);
  return mixJ(top, on, kk(f, STEPOFF, STEPOFF + 14));
};

/* ---------- rope ---------- */
const ropePath = (f: number, hj: J, front: P): P[] => {
  const harness: P = f < STEPOFF + 14 ? [hj.H[0] - 10, hj.H[1]] : [900, BAL.y - 92];
  return [harness, [PX + WR, PTOP], [PX - WR, PTOP], [PX - WR, BOT], [PX - WR - 10, BOT + 20], front];
};
const along = (pts: P[], d: number): P | null => { let rem = d; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (rem <= l) { const k = rem / l; return [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; } rem -= l; } return null; };
const Rope: React.FC<{f: number; hj: J}> = ({f, hj}) => {
  const hands = CROWD.map((_, k) => handMid(crowdJ(k, f))).sort((a, b) => b[0] - a[0]);
  const slack = f >= SLACK;
  if (slack) { // the freed end whips over the pulley and drops in a heap at their feet
    const t = kk(f, SLACK, SLACK + 24); const endY = lerp(BAL.y - 92, PTOP - 20, kk(f, SLACK, SLACK + 8)); const endX = lerp(900, PX + WR, kk(f, SLACK, SLACK + 8));
    const drop = kk(f, SLACK + 8, SLACK + 30);
    const pts: P[] = drop <= 0 ? [[endX, endY], [PX + WR, PTOP], [PX - WR, PTOP], [PX - WR, BOT], hands[0]] : [[PX - WR, lerp(PTOP, BOT, drop)], [PX - WR, BOT], [lerp(PX - WR - 40, 560, drop), lerp(BOT + 20, -8, drop)], [lerp(hands[0][0], 420, drop), lerp(hands[0][1], -6, drop)], [220, -6]];
    return <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="#C9B48A" strokeWidth={6} strokeLinejoin="round" opacity={1 - 0.3 * t} />;
  }
  const front = hands[0];
  const pts = ropePath(f, hj, front);
  const back: P[] = [...hands.slice(1), [200, -40], [170, -6]];
  const pulled = risen(f);
  return (
    <g>
      <polyline points={[...pts, ...back].map((p) => p.join(',')).join(' ')} fill="none" stroke="#C9B48A" strokeWidth={6} strokeLinejoin="round" />
      <polyline points={[...pts, ...back].map((p) => p.join(',')).join(' ')} fill="none" stroke="#8C7A55" strokeWidth={2} strokeDasharray="6 8" strokeDashoffset={pulled} />
      {WORDS.map((w, j) => { const d = 200 + j * 150; const p = along([...pts, ...back], d); if (!p) return null;
        return <g key={j} transform={`translate(${p[0]} ${p[1]})`}><line x1={0} y1={0} x2={0} y2={20} stroke="#C9B48A" strokeWidth={2} /><rect x={-38 - w.length * 2.5} y={20} width={76 + w.length * 5} height={26} rx={4} fill="#1A0507" stroke={RED} strokeWidth={1.8} /><text x={0} y={39} textAnchor="middle" fontFamily="Mono" fontSize={15} letterSpacing="0.08em" fill={RED}>{w}</text></g>; })}
    </g>
  );
};
/* rope tags must ride the rope: we draw them along the path measured from the harness, which moves up as he rises —
   so the words travel up, over the pulley and down towards the crowd as they pull. */
const Mast: React.FC<{f: number}> = ({f}) => {
  const spin = risen(f) / WR * 57.3;
  return (
    <g>
      <rect x={PX - 9} y={PTOP + 14} width={18} height={-PTOP - 14} fill="#2E3036" stroke="#1A1B1F" strokeWidth={2} />
      {Array.from({length: 10}).map((_, i) => <line key={i} x1={PX - 9} y1={-100 * i - 60} x2={PX + 9} y2={-100 * i - 110} stroke="#1A1B1F" strokeWidth={2} />)}
      {[[PX, PTOP, WR], [PX - WR + 6, BOT + 6, 14]].map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${i ? -spin * 1.8 : spin})`}><circle r={r} fill="#3A3D44" stroke="#9EA3AA" strokeWidth={3} /><line x1={-r} y1={0} x2={r} y2={0} stroke="#9EA3AA" strokeWidth={2} /><line x1={0} y1={-r} x2={0} y2={r} stroke="#9EA3AA" strokeWidth={2} /></g>)}
      <rect x={PX - 50} y={-14} width={100} height={14} fill="#2E3036" />
    </g>
  );
};
const Balcony: React.FC<{f: number}> = ({f}) => {
  const lit = kk(f, STEPOFF, STEPOFF + 30);
  return (
    <g>
      <rect x={BAL.x0} y={BAL.y} width={BAL.x1 - BAL.x0} height={26} fill="#1A2206" stroke={LIME} strokeWidth={3} style={{filter: `drop-shadow(0 0 ${10 + 12 * lit}px ${LIME})`}} />
      <line x1={BAL.x0 + 40} y1={BAL.y - 70} x2={BAL.x1} y2={BAL.y - 70} stroke={LIME} strokeOpacity={0.7} strokeWidth={4} />
      {Array.from({length: 9}).map((_, i) => <line key={i} x1={BAL.x0 + 40 + i * 37} y1={BAL.y - 70} x2={BAL.x0 + 40 + i * 37} y2={BAL.y} stroke={LIME} strokeOpacity={0.5} strokeWidth={3} />)}
      <rect x={BAL.x1 - 14} y={BAL.y + 26} width={14} height={-BAL.y - 26} fill="#22252A" />
      <Glow x={(BAL.x0 + BAL.x1) / 2} y={BAL.y - 160} rx={300} ry={200} o={0.07 + 0.11 * lit} blur={70} />
    </g>
  );
};

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 600, y: -280, z: 1.08, r: 0}], [HEAVE0, {x: 620, y: -320, z: 1.0, r: 0}], [HEAVE0 + 6 * EVERY, {x: 680, y: -560, z: 0.86, r: 0}], [STEPOFF, {x: 720, y: -640, z: 0.86, r: 0}],
  [UNCLIP, {x: 760, y: -760, z: 0.95, r: 0}], [SLACK + 26, {x: 560, y: -360, z: 1.0, r: 0}], [SLACK + 80, {x: 680, y: -560, z: 0.8, r: 0}], [R18_DUR, {x: 680, y: -560, z: 0.78, r: 0}]]);
const camAt = (f: number): Cam => { let c = kf(f); for (let i = 0; i < NH; i++) c = shake(c, f, HEAVE0 + i * EVERY + 2, 6, 3.5); c = shake(c, f, SLACK + 14, 10, 8); return c; };

const HERO: Look = {color: '#F6F6F0', glow: 'rgba(255,255,255,0.55)', glowR: 10};
const heroLook = (f: number): Look => (f > STEPOFF ? {color: '#F6F6F0', glow: `rgba(212,255,30,${0.35 + 0.3 * kk(f, STEPOFF, STEPOFF + 30)})`, glowR: 14} : HERO);
const CROWD_LOOK: Look = {color: '#A9A9A4', eyes: 1, glow: 'rgba(255,45,58,0.25)', glowR: 7};
const CAPS: [number, number, string][] = [
  [6, 56, 'THEY WANTED TO\nDRAG HIM DOWN.'],
  [100, 196, 'SO THEY PULLED.\nHARDER.'],
  [212, 318, 'EVERY PULL\nRAISED HIM.'],
  [412, 496, 'LET THEM PULL.'],
];
export const R18_CAPS = CAPS;
export const __probe = {camAt, hero, crowdJ, CROWD, extra: (f: number) => [] as P[]};

export const GoatReel18: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const hj = hero(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 496, 510)} mark={420} reflect={<>{CROWD.map((_, k) => <Figure key={k} j={crowdJ(k, f)} look={CROWD_LOOK} />)}{f < HEAVE0 + 20 && <Figure j={hj} look={HERO} />}</>}>
        <Balcony f={f} />
        <Mast f={f} />
        {CROWD.map((_, k) => <BlurFig key={k} at={(ff) => crowdJ(k, ff)} f={f} look={CROWD_LOOK} />)}
        <Rope f={f} hj={hj} />
        <BlurFig at={hero} f={f} look={heroLook(f)} />
      </Stage>
      <div style={{position: 'absolute', left: 0, top: 0, width: 560, height: 1920}}><Caption f={f} caps={CAPS} good={/^(RAISED|HIM\.|PULL\.)$/} bad={/^(DRAG|DOWN\.|PULLED\.)$/} /></div>
      <Overlays f={f} endAt={498} />
    </Frame>
  );
};
