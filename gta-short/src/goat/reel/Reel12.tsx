/* GOAT OF UGC — Reel 12 "The Spotlight" (clout leeches). One continuous shot, 26 s.
   A spotlight falls on him. People crowd into it and shove him to its edge, then out into the dark, and pose in his beam.
   He walks away into the darkness — and the spotlight swings off them and follows him. It widens into a huge lime stage under his feet. */
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {BlurFig, Figure, J, Look, P, PROUD_P, Pose, STAND, clamp01, ease, fkFeet, flip, kk, lerp, mixJ, mixPose, walkFK} from './rig2';
import {Step, flatWalk, makeWalker} from './motion';
import {Burst, Cam, Caption, Frame, Glow, LIME, Overlays, Stage, camKeys, mixC, shake} from './world';

export const R12_DUR = 780;
const SHOVES = [70, 104, 150, 196];
const PUSHX = [540, 610, 680, 770, 850];
const LEAVE = 262, LEAVE_X = 1380;

/* ---------- hero ---------- */
const heroSteps: Step[] = (() => {
  const s: Step[] = []; let foot: 'L' | 'R' = 'R';
  SHOVES.forEach((t, i) => { const x = PUSHX[i + 1]; s.push({foot, a: t + 2, b: t + 12, to: [x + (foot === 'R' ? 10 : -10), 0]}); foot = foot === 'L' ? 'R' : 'L'; s.push({foot, a: t + 8, b: t + 18, to: [x + (foot === 'R' ? 10 : -10), 0]}); foot = foot === 'L' ? 'R' : 'L'; });
  flatWalk(PUSHX[4], LEAVE_X, 0, LEAVE, 12, 72, foot).forEach((st) => s.push(st));
  return s;
})();
const heroWalk = makeWalker(heroSteps, [530, 0], [550, 0], {
  face: (f) => (f < LEAVE - 6 ? -1 : 1),
  th: (f) => { const hit = SHOVES.find((t) => f > t && f < t + 14); return hit ? {t: 180 + 14 * Math.sin(((f - hit) / 14) * Math.PI), h: 192} : f > 200 && f < LEAVE ? {h: 168} : null; },
});
const hero = (f: number): J => {
  if (f < 470) return heroWalk(f);
  return fkFeet(mixPose(STAND, {...PROUD_P, lu: 80, ru: -80, lf: 100, rf: -100, h: 194}, kk(f, 470, 494)), heroWalk(469).H[0], 0);
};
const heroX = (f: number) => hero(f).H[0];

/* ---------- the clout crowd ---------- */
const SPOT = [470, 520, 585, 650];
const FROM = [-260, -200, 1360, 1420];
const PUSH: Pose = {t: 168, h: 176, lu: 80, lf: 86, ru: 76, rf: 82, lt: 24, ls: 0, rt: -18, rs: -10};
const CHEER = (f: number, k: number): Pose => { const s = Math.sin(f * 0.35 + k); return {t: 180, h: 188 + 4 * s, lu: 150 + 18 * s, lf: 168 + 10 * s, ru: -150 - 18 * s, rf: -168 - 10 * s, lt: 8, ls: 3, rt: -8, rs: -3}; };
const crowdMember = (i: number, f: number): J => {
  const arrive = 20 + i * 8; const sp = SPOT[i];
  const w = makeWalker(flatWalk(FROM[i], sp, 0, arrive - 30, 9, 90), [FROM[i] - 10, 0], [FROM[i] + 10, 0]);
  if (f < arrive + 30) return w(f);
  const shove = SHOVES.find((t) => f > t - 8 && f < t + 10);
  if (shove !== undefined && f < 210 && i === SHOVES.indexOf(shove) % 4) return mixJ(w(arrive + 30), fkFeet(PUSH, sp + 20, 0), Math.sin(clamp01((f - shove + 8) / 18) * Math.PI));
  if (f < 210) return fkFeet(i < 2 ? {...STAND, h: 172} : flip({...STAND, h: 172}), sp, 0);
  if (f < 300) return fkFeet(CHEER(f, i * 1.3), sp, 0);
  if (f < 360) return fkFeet(mixPose(CHEER(300, i * 1.3), {...STAND, h: 206 + 6 * Math.sin(f * 0.2 + i)}, kk(f, 300, 320)), sp, 0);
  // try to follow the light, give up
  const tx = sp + 50 + i * 12; const k = kk(f, 360 + i * 6, 430 + i * 6, (x) => x);
  if (k < 1) return fkFeet(walkFK(f * 0.35 + i), lerp(sp, tx, k), 0);
  return fkFeet({...STAND, h: 160 + 4 * Math.sin(f * 0.05 + i)}, tx, 0);
};

/* ---------- the light ---------- */
const lightX = (f: number) => (f < 300 ? 540 : lerp(540, heroX(f), ease(clamp01((f - 300) / 110))));
const lightW = (f: number) => 170 + 380 * kk(f, 440, 600);
const inLight = (x: number, f: number) => clamp01(1 - (Math.abs(x - lightX(f)) - lightW(f) * 0.6) / 120);

/* ---------- camera ---------- */
const kf = camKeys([[0, {x: 560, y: -270, z: 1.4, r: 0}], [200, {x: 660, y: -260, z: 1.3, r: 0}], [LEAVE, {x: 720, y: -260, z: 1.22, r: 0}], [420, {x: 1080, y: -300, z: 1.0, r: 0}], [600, {x: 1060, y: -360, z: 0.82, r: 0}], [780, {x: 1060, y: -370, z: 0.8, r: 0}]]);
const camAt = (f: number): Cam => { let c = kf(f); SHOVES.forEach((t) => { c = shake(c, f, t + 4, 8, 6); }); return c; };

const SpotBeam: React.FC<{f: number}> = ({f}) => {
  const x = lightX(f), w = lightW(f); const lime = kk(f, 420, 520);
  const col = lime > 0.5 ? LIME : '#FFF7D6';
  return (
    <g>
      <g transform={`translate(${lerp(540, x, 0.8)} -1500)`}><rect x={-60} y={-40} width={120} height={80} rx={14} fill="#2A2A2E" stroke="#666" strokeWidth={4} /><ellipse cx={0} cy={40} rx={50} ry={14} fill={col} style={{filter: `drop-shadow(0 0 20px ${col})`}} /></g>
      <polygon points={`${lerp(540, x, 0.8) - 46},-1460 ${lerp(540, x, 0.8) + 46},-1460 ${x + w},0 ${x - w},0`} fill={col} opacity={0.1 + 0.04 * lime} style={{filter: 'blur(8px)'}} />
      <ellipse cx={x} cy={4} rx={w} ry={w * 0.12} fill={col} opacity={0.4} style={{filter: 'blur(5px)'}} />
      {lime > 0 && Array.from({length: 13}).map((_, i) => <line key={i} x1={x} y1={0} x2={x + (i - 6) * 320} y2={900} stroke={LIME} strokeOpacity={0.22 * lime} strokeWidth={2} />)}
      {lime > 0 && <rect x={x - w * 1.4} y={0} width={w * 2.8} height={5} fill={LIME} opacity={0.6 * lime} />}
    </g>
  );
};

const look = (x: number, f: number, base: string, red: boolean): Look => {
  const L = inLight(x, f); const c = Math.round(lerp(90, 246, L));
  return {color: `rgb(${c},${c},${Math.round(c * 0.97)})`, glow: L > 0.3 ? (red ? 'rgba(255,45,58,0.3)' : 'rgba(255,255,255,0.55)') : undefined, glowR: 8, eyes: red ? 1 : 0, opacity: base ? 1 : 1};
};
const CAPS: [number, number, string][] = [
  [14, 160, 'THEY CROWDED INTO HIS LIGHT.'],
  [170, 300, 'THEN PUSHED HIM OUT OF IT.'],
  [310, 450, 'BUT THE LIGHT\nWAS NEVER THEIRS.'],
  [470, 626, 'IT FOLLOWS\nTHE ONE WHO MADE IT.'],
  [640, 760, 'BE THE SOURCE.'],
];
export const R12_CAPS = CAPS;

export const GoatReel12: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const c = camAt(f); const hx = heroX(f);
  return (
    <Frame>
      <Stage cam={c} fade={1 - kk(f, 758, 774)} mark={900} tint={f > 480 ? '#161A08' : '#141416'} reflect={<><Figure j={hero(f)} look={look(hx, f, 'h', false)} />{SPOT.map((_, i) => <Figure key={i} j={crowdMember(i, f)} look={look(crowdMember(i, f).H[0], f, 'c', true)} />)}</>}>
        <SpotBeam f={f} />
        <Glow x={lightX(f)} y={-260} rx={260 + lightW(f) * 0.5} ry={380} o={0.1 + 0.1 * kk(f, 440, 560)} blur={70} />
        {SPOT.map((_, i) => <BlurFig key={i} at={(ff) => crowdMember(i, ff)} f={f} look={look(crowdMember(i, f).H[0], f, 'c', true)} />)}
        <BlurFig at={hero} f={f} look={look(hx, f, 'h', false)} />
        <Burst f={f} t={470} x={hx} y={-200} n={28} spread={2.5} dur={28} />
      </Stage>
      <Caption f={f} caps={CAPS} good={/^(LIGHT\.?|SOURCE\.|MADE|FOLLOWS)$/} bad={/^(CROWDED|PUSHED|THEIRS\.)$/} />
      <Overlays f={f} endAt={760} />
    </Frame>
  );
};
