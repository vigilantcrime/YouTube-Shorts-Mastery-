// Reel 2 · THE LINE (regret). A queue shuffles toward a glowing door that never opens. People age as they move forward,
// each holding a red ticket. Bodies lie in front of the door. Frame 1 hook: the old man at the front collapses.
// The hero drops his ticket, glows, begs his friend to come, gets refused, and walks away into the dark. The door goes dark.
// Then it lights up again and the line keeps waiting. Loop.
import React from 'react';
import {useCurrentFrame} from 'remotion';
import {lin, Fig, Floor, Frame, Crowd, row, P, kp, kv, walk, seg, sm, eout, ein, ikArm, place, mixN, Pool, RED, V, Pose, clamp, rnd, MONO} from './kit';

export const DUR2 = 375;
export const EV2 = {collapse: 8, land: 36, look: 40, drop: 66, l1: 76, turn: 86, take: 112, refuse: 150, offer: 185, away: 208, l2: 226, dark: 232, relight: 338};
const DOORX = 872, DOORW = 132, DOORB = 1122, DOORT = 706;
const R0 = row(0);

const ageAt = (x: number) => clamp((x + 60) / 860);
const queuePose = (f: number, x: number, i: number): Pose => {
  const a = ageAt(x); const ph = f / mixN(34, 52, a) + i * 0.31;
  const w = walk(ph, mixN(0.32, 0.18, a));
  return {...w, lean: 3 + 36 * a + 2 * Math.sin(f * 0.04 + i), head: 6 + 22 * a, kneeN: w.kneeN + 22 * a, kneeF: w.kneeF + 22 * a, hipN: w.hipN + 12 * a, hipF: w.hipF + 12 * a,
    shN: 10 + 12 * a, elN: 34 - 10 * a, shF: w.shF * 0.4 + 8 * a, elF: 20};
};
const lying = (o: Partial<Pose> = {}): Pose => P({lean: 0, head: 10, hipN: 14, kneeN: 30, hipF: -4, kneeF: 12, shN: 70, elN: 30, shF: 20, elF: 10, ...o});

const hero = (f: number): Fig => {
  const glow = f < EV2.drop ? 0 : seg(f, EV2.drop, EV2.drop + 20);
  const s: Fig = {key: 'H', z: 0, x: 240 + Math.min(f, 40) * 0.3, gy: R0.gy, h: R0.h, face: 1, pose: queuePose(Math.min(f, 40), 240, 0), col: '#f2f2f2', glow, acc: {ticket: f < EV2.drop ? 1 : 0}};
  if (f >= EV2.look && f < EV2.turn) {
    s.x = 252; s.pose = kp(f, [[EV2.look, queuePose(40, 240, 0)], [52, P({head: 34, lean: 6, shN: 80, elN: 70})], [62, P({head: 38, lean: 8, shN: 84, elN: 66})], [EV2.drop, P({head: 30, shN: 60, elN: 10, lean: 4})], [78, P({head: -6, shN: 8, elN: 12, lean: 0})], [EV2.turn, P({head: -14, lean: -2})]]);
  } else if (f >= EV2.turn && f < EV2.away) {
    s.x = 252; s.face = f < 92 ? 1 : -1;
    s.pose = kp(f, [[EV2.turn, P({head: -10})], [96, P({head: 6, lean: 2})], [EV2.take, P({head: 0, lean: 10, hipN: 14, kneeN: 10, hipF: -14})], [EV2.refuse, P({head: 4, lean: -4, hipN: 22, kneeN: 14, hipF: -18})],
      [165, P({head: 16, lean: 4})], [EV2.offer, P({head: 6, lean: 6})], [200, P({head: 10, lean: 6})], [EV2.away, P({head: 26, lean: 4})]]);
  } else if (f >= EV2.away) {
    // walks away from the camera, into the dark at the back
    const t = seg(f, EV2.away, DUR2, (x) => x); const z = mixN(0, 6.2, t);
    const R = row(Math.min(z, 4)); const gy = z <= 4 ? R.gy : mixN(row(4).gy, 880, (z - 4) / 2.2); const h = z <= 4 ? R.h : mixN(row(4).h, 132, (z - 4) / 2.2);
    s.z = z; s.gy = gy; s.h = h; s.face = -1; s.x = 252 - t * 180; s.pose = walk((f - EV2.away) / 30, 0.8, {head: f < 250 ? 20 : 4});
    s.col = '#f2f2f2'; s.blur = Math.max(0, z - 2) * 0.5;
  }
  return s;
};
// the friend behind him
const friend = (f: number, H: Fig): Fig => {
  const s: Fig = {key: 'F', z: 0, x: 100 + Math.min(f, 40) * 0.3, gy: R0.gy, h: R0.h * 0.97, face: 1, pose: queuePose(f, 100, 1), col: '#e0e0e0', acc: {ticket: 1}};
  if (f >= 40) {
    s.x = 112 + kv(f, [[EV2.take, 0], [140, 26], [EV2.refuse, 30], [165, 4], [300, 4], [360, 40]]);
    s.pose = kp(f, [[40, queuePose(40, 100, 1)], [EV2.take, P({head: -4, shN: 40, elN: 50})], [140, P({lean: 14, head: -4, shN: 40, elN: 50})], [EV2.refuse, P({lean: 12, head: 6})],
      [158, P({lean: -10, head: 10, shF: -40})], [165, P({lean: -2, head: 28, shN: 30, elN: 60})], [EV2.offer, P({lean: 0, head: 34, shN: 30, elN: 60})], [200, P({lean: 0, head: 38, shN: 30, elN: 60})],
      [300, P({lean: 4, head: 30, shN: 38, elN: 55})], [318, {...P({lean: 4, head: -6, shN: 38, elN: 55}), head: -6}], [360, queuePose(360, 130, 1)]]);
    // her near hand in his hand while he pulls
    if (f >= EV2.take - 8 && f < EV2.refuse + 4) { const hp = place(H).hN; s.pose = ikArm(s, true, [hp[0] - 6, hp[1] + 2]); }
    if (f >= 158 && f < 172) s.pose = {...s.pose, head: s.pose.head + Math.sin(f * 1.1) * 14}; // shakes her head
    if (f > 300 && f < 340) s.face = 1;
  }
  return s;
};
const heroArm = (f: number, H: Fig, F: Fig): Fig => {
  if (f >= 100 && f < EV2.refuse + 4) { const fh = place(F).hN; const r = seg(f, 100, EV2.take); const sh = place(H).sh; return {...H, pose: ikArm(H, true, [mixN(sh[0] - 40, fh[0], r), mixN(sh[1] + 80, fh[1], r)])}; }
  if (f >= 172 && f < EV2.away) { const o = seg(f, 172, EV2.offer) * (1 - seg(f, 198, EV2.away)); const sh = place(H).sh; return {...H, pose: ikArm(H, true, [sh[0] - mixN(30, 120, o), sh[1] + mixN(140, 70, o)])}; }
  return H;
};

const queue = (f: number): Fig[] => {
  const out: Fig[] = [];
  const rows: [number, number[]][] = [[0, [400, 545, 680, 790]], [1, [-60, 170, 330, 480, 630, 750]], [2, [40, 240, 420, 590, 740, 840]], [3, [100, 280, 450, 610, 750]], [4, [20, 200, 370, 530, 680, 790]]];
  rows.forEach(([z, xs]) => xs.forEach((x0, i) => {
    const R = row(z); const k = z * 20 + i; const cap = 800 - (xs.length - 1 - i) * R.h * 0.42;
    const x = Math.min(x0 + f * 0.32 * (1 - ageAt(x0) * 0.5), cap);
    const isOld = z === 0 && x0 === 790;
    const s: Fig = {key: `q${k}`, z, x, gy: R.gy, h: R.h, face: 1, pose: queuePose(f, x, k), col: R.col, blur: R.blur, acc: {ticket: 1}};
    if (isOld) {
      s.x = 790; const t = seg(f, EV2.collapse, EV2.land, ein); s.rot = 84 * t; s.pose = kp(f, [[0, queuePose(0, 790, k)], [EV2.collapse, queuePose(EV2.collapse, 790, k)], [EV2.land, lying({shN: 120})]]);
      s.x = 790 + 40 * t; s.gy = R.gy + 2; if (f < EV2.collapse) s.pose = {...s.pose, lean: s.pose.lean + Math.sin(f * 0.9) * 5};
    }
    out.push(s);
  }));
  // the ones who already waited too long
  out.push({key: 'd1', z: 1, x: 850, gy: row(1).gy + 2, h: row(1).h, face: 1, rot: 88, pose: lying({shN: 140}), col: row(1).col, blur: row(1).blur, acc: {ticket: 1}});
  out.push({key: 'd2', z: 2, x: 900, gy: row(2).gy + 2, h: row(2).h, face: -1, rot: -86, pose: lying({shN: 60}), col: row(2).col, blur: row(2).blur, acc: {ticket: 1}});
  // canes for the oldest
  return out;
};

const Door: React.FC<{lit: number; f: number}> = ({lit, f}) => {
  const fl = lit * (0.92 + 0.08 * Math.sin(f * 0.7) * Math.sin(f * 0.23));
  const word = lit > 0.5 ? 'PLEASE WAIT' : 'CLOSED';
  return (
    <g>
      <path d={`M${DOORX - 10} ${DOORB} L ${DOORX + DOORW + 10} ${DOORB} L ${DOORX + DOORW + 220} 1318 L ${DOORX - 300} 1318 Z`} fill="#ffffff" opacity={0.07 * fl} />
      <rect x={DOORX - 6} y={DOORT - 6} width={DOORW + 12} height={DOORB - DOORT + 6} fill="#ffffff" opacity={0.85 * fl} filter="url(#bl8)" />
      <rect x={DOORX - 14} y={DOORT - 14} width={DOORW + 28} height={DOORB - DOORT + 14} fill="none" stroke="#3a3a3a" strokeWidth={8} />
      <rect x={DOORX} y={DOORT} width={DOORW} height={DOORB - DOORT} fill="#0a0a0a" />
      <circle cx={DOORX + DOORW - 22} cy={(DOORT + DOORB) / 2} r={6} fill="#555" />
      <g transform={`translate(${DOORX + DOORW / 2} ${DOORT - 62})`}>
        <rect x={-92} y={-24} width={184} height={46} rx={4} fill="#120000" stroke={RED} strokeWidth={2} opacity={0.9} />
        <text x={0} y={9} textAnchor="middle" fontFamily={MONO} fontSize={24} letterSpacing="0.14em" fill={RED} opacity={lit > 0.5 ? 0.95 : (Math.floor(f / 6) % 2 ? 1 : 0.8)}>{word}</text>
      </g>
    </g>
  );
};

export const Reel2: React.FC = () => {
  const f = useCurrentFrame();
  let H = hero(f); const F = friend(f, H); H = heroArm(f, H, F);
  const figs: Fig[] = [...queue(f), F, H];
  const lit = 1 - seg(f, EV2.dark, EV2.dark + 3, lin) + seg(f, EV2.relight, EV2.relight + 10) * (f > EV2.relight + 4 ? 1 : (Math.floor(f / 2) % 2));
  // the dropped ticket
  let ticket: React.ReactNode = null;
  if (f >= EV2.drop) {
    const t = seg(f, EV2.drop, 86, (x) => x); const x = mixN(318, 300, t) + Math.sin(t * 9) * 16 * (1 - t), y = mixN(1135, R0.gy - 4, t * t);
    ticket = <rect x={x - 13} y={y - (t < 1 ? 8 : 4)} width={26} height={t < 1 ? 16 : 8} rx={2} fill={RED} transform={`rotate(${t < 1 ? Math.sin(t * 12) * 40 : 6} ${x} ${y})`} />;
  }
  const hp = place(H).hip;
  return (
    <Frame f={f} dur={DUR2} cam={{x: kv(f, [[0, 40], [DUR2, -40]], (x) => x)}} lines={[{text: 'THEY WAITED FOR PERMISSION.', at: EV2.l1}, {text: 'NOBODY WAS COMING TO GIVE IT.', at: EV2.l2}]}>
      <Floor />
      <Door lit={lit} f={f} />
      <Pool x={hp[0]} y={H.gy} w={150 * H.h / 300} o={H.glow ?? 0} lime />
      <Crowd figs={figs} f={f} />
      {ticket}
    </Frame>
  );
};
