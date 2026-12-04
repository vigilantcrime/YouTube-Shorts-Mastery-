// Reel 4 · THE STRINGS (fear of freedom). Rows of puppets dance in perfect sync on red strings that rise into the dark.
// Frame 1 hook: a dead puppet hangs by one string, swinging. The hero fights the rhythm, snaps his strings one by one,
// collapses, fails to stand, tries again, stands shaking and walks away. The puppet behind him stops and looks up at its own strings.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, row, P, kp, kv, walk, seg, sm, eout, lin, place, mixN, Pool, RED, V, Pose, Joints, rnd} from './kit';

export const DUR4 = 375;
export const EV4 = {resist: 48, snap1: 62, snap2: 67, snap3: 72, l1: 80, try1: 92, fall1: 138, try2: 150, stand: 200, l2: 222, step: 226, look: 300, slack: 336};
const BAR_Y = 150; const R0 = row(0), R1 = row(1);

/** the synced marionette dance */
const dance = (f: number, k = 1): {p: Pose; lift: number} => {
  const a = f / 30 * 2 * Math.PI; const s = Math.sin(a), c = Math.cos(a);
  return {p: P({lean: 2, head: 10 * s * k, shN: (70 + 80 * Math.max(0, s)) * k + 10, elN: 40 - 20 * s, shF: (70 + 80 * Math.max(0, -s)) * k + 10, elF: 40 + 20 * s,
    hipN: 45 * Math.max(0, c) * k, kneeN: 75 * Math.max(0, c) * k + 4, hipF: 45 * Math.max(0, -c) * k, kneeF: 75 * Math.max(0, -c) * k + 4}), lift: 22 * Math.abs(s) * k};
};
const heap = (o: Partial<Pose> = {}): Pose => P({lean: 70, head: 40, hipN: 90, kneeN: 150, hipF: 80, kneeF: 150, shN: 10, elN: 40, shF: -10, elF: 30, ...o});

type Str = {from: V; top: V; cut?: number; slack?: number};
const puppetStrings = (J: Joints, bx: number, z: number): Str[] => {
  const head: V = [J.head[0], J.head[1] - J.r]; const by = BAR_Y + z * 26;
  return [{from: J.hN, top: [bx + 34, by]}, {from: J.hF, top: [bx - 34, by]}, {from: head, top: [bx, by - 10]}];
};

const hero = (f: number): Fig => {
  const glow = f < EV4.snap3 ? 0 : kv(f, [[EV4.snap3, 0], [EV4.snap3 + 10, 0.35], [EV4.try1, 0.35], [130, 0.55], [EV4.fall1, 0.3], [EV4.stand, 0.8], [EV4.step + 20, 1]]);
  const s: Fig = {key: 'H', z: 0, x: 420, gy: R0.gy, h: R0.h, face: 1, pose: dance(f).p, col: '#f2f2f2', glow};
  if (f < EV4.resist) { const d = dance(f); s.pose = d.p; s.hy = place(s).hip[1] - d.lift; return s; }
  if (f < EV4.snap3 + 2) {
    const d = dance(f); const jerk = Math.sin(f * 1.7) * 8;
    s.pose = kp(f, [[EV4.resist, d.p], [56, P({lean: 14, head: 30, shN: 120 + jerk, elN: 30, shF: 110 - jerk, elF: 30, hipN: 10, kneeN: 30, hipF: -10, kneeF: 20})], [EV4.snap1, P({lean: 20, head: 30, shN: 30, elN: 20, shF: 120, elF: 30, kneeN: 30})], [EV4.snap2, P({lean: 24, head: 34, shN: 20, elN: 20, shF: 10, elF: 20, kneeN: 40, kneeF: 30})], [EV4.snap3 + 2, P({lean: 30, head: 50, shN: 10, shF: 0, kneeN: 50, kneeF: 40})]]);
    return s;
  }
  if (f < EV4.try1) { s.pose = kp(f, [[EV4.snap3 + 2, P({lean: 30, head: 50, shN: 10, kneeN: 50, kneeF: 40})], [84, heap()], [EV4.try1, heap({head: 50})]], eout); return s; }
  if (f < EV4.try2) {
    const wob = Math.sin(f * 1.3) * 4 * seg(f, 115, 135);
    s.pose = kp(f, [[EV4.try1, heap()], [112, P({lean: 75, head: -10, hipN: 70, kneeN: 110, hipF: 85, kneeF: 120, shN: 75, elN: 0, shF: 85, elF: 0})], [130, P({lean: 30 + wob, head: -10, hipN: 30, kneeN: 50, hipF: 10, kneeF: 40, shN: 50, elN: 10, shF: -50, elF: 10})],
      [EV4.fall1, P({lean: 50, head: 20, hipN: 70, kneeN: 120, hipF: 40, kneeF: 100, shN: 70, shF: 60})], [EV4.try2, heap({head: 30, shN: 70, elN: 0})]]);
    return s;
  }
  if (f < EV4.step) {
    const wob = Math.sin(f * 1.1) * 5 * seg(f, 190, 205) * (1 - seg(f, 212, EV4.step));
    s.pose = kp(f, [[EV4.try2, heap({head: 30, shN: 70, elN: 0})], [172, P({lean: 60, head: -10, hipN: 70, kneeN: 110, hipF: 85, kneeF: 120, shN: 80, elN: 0, shF: 90, elF: 0})], [190, P({lean: 30, head: -6, hipN: 75, kneeN: 75, hipF: 0, kneeF: 70, shN: 40, elN: 20, shF: 60})],
      [EV4.stand, P({lean: 10 + wob, head: -4, hipN: 8, kneeN: 22, hipF: -6, kneeF: 18, shN: 70, elN: 6, shF: -60, elF: 6})], [EV4.step, P({lean: 4 + wob, head: -12, hipN: 4, kneeN: 10, hipF: -4, kneeF: 10, shN: 50, elN: 8, shF: -40, elF: 8})]]);
    return s;
  }
  // first steps, then walks away into the dark on the left
  const t = f - EV4.step; const steady = seg(f, EV4.step, 300);
  s.face = -1; s.x = 420 - kv(f, [[EV4.step, 0], [300, 170], [DUR4, 420]], lin);
  const w = walk(t / mixN(40, 30, steady), mixN(0.55, 1, steady), {head: mixN(-10, 0, steady)});
  s.pose = {...w, shN: mixN(55, w.shN, steady), shF: mixN(-45, w.shF, steady), lean: w.lean + Math.sin(f * 0.9) * 4 * (1 - steady)};
  return s;
};

// the puppet behind him who notices
const watcher = (f: number): Fig => {
  const s: Fig = {key: 'Wt', z: 1, x: 300, gy: R1.gy, h: R1.h, face: 1, pose: dance(f).p, col: R1.col, blur: R1.blur};
  const d = dance(f); const stop = seg(f, EV4.look, EV4.look + 14);
  s.pose = kp(stop, [[0, d.p], [1, P({head: f < 318 ? 10 : -38, shN: 120, elN: 40, shF: 110, elF: 40})]]);
  if (f > 318) s.pose = {...s.pose, head: kv(f, [[318, 10], [330, -40]])};
  s.hy = place({...s, hy: undefined}).hip[1] - d.lift * (1 - stop);
  if (f > 300) s.face = 1;
  return s;
};

const crowd = (f: number): {figs: Fig[]; strs: Str[][]; zs: number[]} => {
  const figs: Fig[] = []; const strs: Str[][] = []; const zs: number[] = [];
  const rows: [number, number[]][] = [[0, [130, 640, 1000]], [1, [60, 540, 790]], [2, [10, 190, 370, 550, 730, 900]], [3, [100, 270, 440, 610, 780]], [4, [20, 180, 340, 500, 660, 820, 960]]];
  rows.forEach(([z, xs]) => xs.forEach((x, i) => {
    const R = row(z); const k = z * 20 + i; 
    const d = dance(f); const s: Fig = {key: `p${k}`, z, x, gy: R.gy, h: R.h, face: 1, pose: d.p, col: R.col, blur: R.blur};
    s.hy = place(s).hip[1] - d.lift; figs.push(s); strs.push(puppetStrings(place(s), x, z)); zs.push(z);
  }));
  return {figs, strs, zs};
};
// frame-1 hook: a dead puppet hanging by one string, swinging
const hanging = (f: number): {s: Fig; strs: Str[]} => {
  const R = R0; const hand: V = [850, 640 + Math.sin(f * 0.11) * 4];
  const base: Fig = {key: 'L', z: 0, x: 0, hy: 0, gy: R.gy, h: R.h, face: 1, rot: 13 * Math.sin(f * 0.07), pose: P({lean: -6, head: 62, shN: 178, elN: 0, shF: 2, elF: 4, hipN: 16, kneeN: 34, hipF: -6, kneeF: 22}), col: R.col, blur: R.blur, refl: false};
  const J = place(base); const s = {...base, x: hand[0] - J.hN[0], hy: hand[1] - J.hN[1]};
  const J2 = place(s); const top: V = [850, BAR_Y];
  return {s, strs: [{from: J2.hN, top}, {from: J2.hF, top: [790, BAR_Y], cut: -100}, {from: [J2.head[0], J2.head[1] - J2.r], top: [820, BAR_Y - 10], cut: -100}]};
};

const StringsView: React.FC<{strs: Str[]; f: number; w: number; o: number; floorY: number; sd: number}> = ({strs, f, w, o, floorY, sd}) => (
  <g opacity={o}>{strs.map((st, i) => {
    const [x, y] = st.from; const [tx, ty] = st.top;
    if (st.cut === undefined || f < st.cut) return <line key={i} x1={x} y1={y} x2={tx} y2={ty} stroke="url(#strG)" strokeWidth={w} />;
    const t = f - st.cut; const up = Math.min(1, t / 10);
    const snapY = mixN(y, ty, 0.5); const topEnd = mixN(snapY, ty, eout(up));
    const fallT = Math.min(1, t / 14); const fx = x + (rnd(sd + i) - 0.5) * 40;
    const coil = `M${fx - 24} ${floorY} q 10 -8 18 0 t 18 0 t 18 0 t 14 -2`;
    return <g key={i}>
      {up < 1 ? <line x1={tx} y1={ty} x2={mixN(x, tx, 0.5)} y2={topEnd} stroke="url(#strG)" strokeWidth={w} /> : null}
      {fallT < 1 ? <path d={`M${x} ${y} Q ${x + Math.sin(t) * 30} ${mixN(y - 200, y, fallT)} ${x + 10} ${mixN(y - 380, floorY, fallT)}`} stroke={RED} strokeWidth={w} fill="none" /> : <path d={coil} stroke={RED} strokeWidth={w * 1.1} fill="none" />}
    </g>;
  })}</g>
);

export const Reel4: React.FC = () => {
  const f = useCurrentFrame();
  const H = hero(f); const Wt = watcher(f); const {figs, strs, zs} = crowd(f); const L = hanging(f);
  const JH = place(H); const hs = puppetStrings(JH, 420, 0);
  const heroStrs: Str[] = f < EV4.resist ? hs : [{...hs[0], cut: EV4.snap1, top: [454, BAR_Y]}, {...hs[1], cut: EV4.snap2, top: [386, BAR_Y]}, {...hs[2], cut: EV4.snap3, top: [420, BAR_Y - 10]}];
  // while he resists the strings pull taut toward the bar: keep the attach points on his body
  const Jw = place(Wt); const ws = puppetStrings(Jw, 300, 1); if (f > EV4.slack) ws[0] = {...ws[0], top: [Jw.hN[0] + 30, mixN(BAR_Y + 26, Jw.hN[1] - 40, seg(f, EV4.slack, EV4.slack + 20))]};
  const camY = kv(f, [[0, 330], [70, 0]], (x) => sm(x));
  const all = [...figs, Wt, L.s, H];
  return (
    <Frame f={f} dur={DUR4} cam={{y: camY}} lines={[{text: 'FREEDOM FEELS LIKE FALLING.', at: EV4.l1}, {text: 'AT FIRST.', at: EV4.l2}]}>
      <defs><linearGradient id="strG" gradientUnits="userSpaceOnUse" x1="0" y1="1300" x2="0" y2={BAR_Y}><stop offset="0%" stopColor={RED} stopOpacity="1" /><stop offset="55%" stopColor={RED} stopOpacity="0.85" /><stop offset="100%" stopColor={RED} stopOpacity="0.35" /></linearGradient></defs>
      {/* control bars high up in the dark */}
      {[...figs.map((s) => [s.x, s.z ?? 0]), [300, 1], [420, 0], [850, 0]].map(([x, z], i) => <g key={i} opacity={0.5 - (z as number) * 0.08}><line x1={(x as number) - 44} y1={BAR_Y + (z as number) * 26} x2={(x as number) + 44} y2={BAR_Y + (z as number) * 26} stroke="#4a4a4a" strokeWidth={8} strokeLinecap="round" /><line x1={x as number} y1={BAR_Y + (z as number) * 26 - 30} x2={x as number} y2={BAR_Y + (z as number) * 26 + 16} stroke="#4a4a4a" strokeWidth={8} strokeLinecap="round" /></g>)}
      <Floor />
      {[4, 3, 2].map((z) => <StringsView key={z} strs={strs.filter((_, i) => zs[i] === z).flat()} f={f} w={1.8} o={0.8 - z * 0.08} floorY={row(z).gy} sd={z} />)}
      <Pool x={JH.hip[0]} y={R0.gy} w={160} o={H.glow ?? 0} lime />
      <Crowd figs={all} f={f} />
      <StringsView strs={strs.filter((_, i) => zs[i] <= 1).flat()} f={f} w={2.6} o={1} floorY={R1.gy} sd={1} />
      <StringsView strs={ws} f={f} w={2.2} o={0.85} floorY={R1.gy} sd={7} />
      <StringsView strs={L.strs} f={f} w={2.8} o={1} floorY={R0.gy} sd={9} />
      <StringsView strs={heroStrs} f={f} w={2.8} o={1} floorY={R0.gy - 2} sd={4} />
    </Frame>
  );
};
