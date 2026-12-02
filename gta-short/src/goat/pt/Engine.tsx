/* GOAT split-screen series engine (reverse-engineered from the "price tag" format, rebuilt for GOAT OF UGC).
   Act 1: two spotlit columns, items pop onto both characters while their counters run.
   Act 2: both turn and walk off, the camera pulls back, and each arrives where his choices lead (a lit world per side).
   Act 3: the counters lock (red / lime), a two-line mono message types on, the payoff plays out, fade. */
import React from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {J, P, Pose, clamp01, fkFeet, kk, lerp, mixJ, mixPose} from '../reel/rig2';
import {flatWalk, makeWalker} from '../reel/motion';
import {Outfit, Person, widen} from './Person';
import {ItemArt, ItemKind, LIME, MONO, RED, Sparkle} from './Items';

export const PT = {DUR: 420, CAM0: 164, CAM1: 252, WALK: 168, ENV0: 186, ENV1: 238, COLOR: 246, CAP1: 248, CAP2: 290, OUT0: 402, OUT1: 418};
export const W = 1080, H = 1920, Z0 = 2.4, Z1 = 1.2, GY0 = 1350, GY1 = 1500, COLX = 112.5;
export type Anchor = keyof J | 'chest' | 'belly';
export type Item = {at: number; kind: ItemKind; text: string; sub?: string; v?: number; a: Anchor; off?: P; rot?: number; good?: boolean; until?: number; n?: (f: number) => number};
export type Ctx = {f: number; arrive: number; x0: number; to: number};
export type Side = {
  label: string; o: Outfit; items: Item[]; to: number;
  pose?: (f: number) => Pose;
  after?: (c: Ctx, j: J) => {j: J; side?: number; face?: number} | null;
  value?: (f: number, base: number) => number; fmt?: (v: number) => string; endC?: string;
};
export type EnvProps = {f: number; vis: number; jl: J; jr: J};
export type Story = {id: string; L: Side; R: Side; cap: [string, string]; Back: React.FC<EnvProps>; Front?: React.FC<EnvProps>; sfx?: [number, string][]};

/* ---------- pose library (front view; 'l' limbs sit on screen-right) ---------- */
export const ST: Pose = {t: 180, h: 180, lu: 12, lf: 6, ru: -12, rf: -6, lt: 7, ls: 2, rt: -7, rs: -2};
export const COCKY: Pose = {t: 183, h: 186, lu: 22, lf: 12, ru: -24, rf: -14, lt: 11, ls: 4, rt: -9, rs: -3};
export const CAP: Pose = {t: 182, h: 174, lu: 14, lf: 8, ru: -150, rf: 128, lt: 8, ls: 2, rt: -8, rs: -2};
export const COLLAR: Pose = {t: 181, h: 188, lu: 40, lf: -150, ru: -40, rf: 150, lt: 8, ls: 2, rt: -8, rs: -2};
export const FLEX: Pose = {t: 180, h: 182, lu: 86, lf: 168, ru: -86, rf: -168, lt: 12, ls: 3, rt: -12, rs: -3};
export const WRIST: Pose = {t: 178, h: 158, lu: 22, lf: -96, ru: -14, rf: -6, lt: 8, ls: 2, rt: -8, rs: -2};
export const WIDE: Pose = {t: 181, h: 184, lu: 50, lf: 64, ru: -50, rf: -64, lt: 13, ls: 4, rt: -13, rs: -4};
export const POCKETS: Pose = {t: 180, h: 180, lu: 9, lf: -16, ru: -9, rf: 16, lt: 6, ls: 2, rt: -6, rs: -2};
export const WAVE = (f: number): Pose => ({t: 180, h: 182, lu: 12, lf: 6, ru: -150, rf: -175 + 16 * Math.sin(f * 0.5), lt: 7, ls: 2, rt: -7, rs: -2});
export const PHONE: Pose = {t: 178, h: 160, lu: 18, lf: -150, ru: -12, rf: -6, lt: 7, ls: 2, rt: -7, rs: -2};
export const HOLD: Pose = {t: 180, h: 176, lu: 14, lf: -92, ru: -14, rf: 92, lt: 8, ls: 2, rt: -8, rs: -2}; // carrying in front, hands meet at the middle
export const ARMS_LOW: Pose = {t: 180, h: 180, lu: 22, lf: 14, ru: -22, rf: -14, lt: 8, ls: 2, rt: -8, rs: -2}; // arms out a bit (bags)
export const keyed = (keys: [number, Pose | ((f: number) => Pose)][], blend = 10) => (f: number): Pose => {
  const at = (i: number) => { const p = keys[i][1]; return typeof p === 'function' ? p(f) : p; };
  let i = 0; while (i + 1 < keys.length && f >= keys[i + 1][0]) i++;
  if (i === 0) return breathe(at(0), f);
  return breathe(mixPose(at(i - 1), at(i), kk(f, keys[i][0], keys[i][0] + blend)), f);
};
const breathe = (p: Pose, f: number): Pose => ({...p, t: p.t + Math.sin(f * 0.09) * 0.8, h: p.h + Math.sin(f * 0.07 + 1) * 1.2});
const SHOW = keyed([[0, ST], [16, CAP], [40, COLLAR], [64, FLEX], [88, WRIST], [112, WIDE], [138, COCKY]]);
const CALM = keyed([[0, WAVE], [26, POCKETS], [70, PHONE], [108, POCKETS]]);

/* ---------- figure over time ---------- */
const anchorPt = (j: J, a: Anchor): P => a === 'chest' ? [j.S[0] * 0.75 + j.H[0] * 0.25, j.S[1] * 0.75 + j.H[1] * 0.25] : a === 'belly' ? [j.S[0] * 0.35 + j.H[0] * 0.65, j.S[1] * 0.35 + j.H[1] * 0.65] : j[a];
export const sideFig = (s: Side, left: boolean) => {
  const x0 = left ? -COLX : COLX;
  const steps = flatWalk(x0, s.to, 0, PT.WALK, 10, 44);
  const arrive = Math.max(...steps.map((q) => q.b));
  const walker = makeWalker(steps, [x0 - 9, 0], [x0 + 9, 0]);
  const face = Math.sign(s.to - x0) || 1;
  const pose = s.pose ?? (left ? SHOW : CALM);
  return {x0, arrive, face, at: (f: number): {j: J; side: number; face: number} => {
    const fkJ = fkFeet(pose(Math.min(f, PT.WALK)), x0, 0);
    const k = kk(f, PT.WALK - 6, PT.WALK + 6);
    let j = k <= 0 ? fkJ : mixJ(fkJ, walker(f), k);
    let side = k, fc = face;
    if (s.after && f >= arrive - 4) {
      const r = s.after({f, arrive, x0, to: s.to}, walker(f));
      if (r) { const m = kk(f, arrive - 4, arrive + 6); j = mixJ(j, r.j, m); if (r.side !== undefined) side = lerp(side, r.side, m); if (r.face) fc = m > 0.5 ? r.face : fc; }
    }
    return {j, side, face: fc};
  }};
};

const ItemsOn: React.FC<{items: Item[]; j: J; f: number; walking: number}> = ({items, j, f, walking}) => (
  <g>
    {items.map((it, i) => {
      if (f < it.at || (it.until !== undefined && f > it.until + 8)) return null;
      const lf = f - it.at; const k = clamp01(lf / 7);
      const pop = k < 1 ? 1 + Math.sin(k * Math.PI) * 0.35 - (1 - k) * 0.6 : 1;
      const out = it.until !== undefined ? 1 - clamp01((f - it.until) / 8) : 1;
      const [ax, ay] = anchorPt(j, it.a); const [ox, oy] = it.off ?? [0, 0];
      const sway = 14 * Math.exp(-lf / 9) * Math.sin(lf * 0.7) + walking * 7 * Math.sin(f * 0.55 + i);
      return (
        <g key={i} opacity={out}>
          <g transform={`translate(${ax + ox} ${ay + oy}) rotate(${(it.rot ?? 0) + sway}) scale(${Math.max(0.01, pop)})`}>
            <ItemArt kind={it.kind} text={it.text} sub={it.sub} good={it.good} n={it.n ? it.n(f) : 0} f={lf} />
          </g>
          <Sparkle x={ax + ox + 10} y={ay + oy - 6} k={lf / 12} c={it.good ? LIME : '#fff'} />
        </g>
      );
    })}
  </g>
);

const money = (v: number) => '£' + Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const num = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const sideValue = (s: Side, f: number) => { const base = s.items.reduce((a, it) => a + (it.v ?? 0) * clamp01((f - it.at - 1) / 9), 0); return s.value ? s.value(f, base) : base; };
const bump = (s: Side, f: number) => s.items.reduce((a, it) => a + (it.v ? Math.max(0, 1 - Math.abs(f - it.at - 6) / 6) : 0), 0);

/* ---------- the act-1 stage (spotlit columns) ---------- */
const Spot: React.FC<{cx: number; o: number}> = ({cx, o}) => (
  <g opacity={o}>
    <polygon points={`${cx - 34},-620 ${cx + 34},-620 ${cx + 104},0 ${cx - 104},0`} fill="url(#cone)" />
    <ellipse cx={cx} cy={6} rx={104} ry={17} fill="url(#pool)" />
    <g clipPath={`url(#floor${cx > 0 ? 'R' : 'L'})`} opacity={0.5}>{[3, 9, 16, 24, 33].map((y, i) => <line key={y} x1={cx - 110} y1={y} x2={cx + 110} y2={y} stroke="#9A9A9A" strokeWidth={0.6 + i * 0.1} />)}</g>
    <defs><clipPath id={`floor${cx > 0 ? 'R' : 'L'}`}><ellipse cx={cx} cy={8} rx={96} ry={22} /></clipPath></defs>
  </g>
);

const usePtFont = () => {
  const [h] = React.useState(() => delayRender('pt-font')); const [ok, setOk] = React.useState(false);
  React.useEffect(() => { new FontFace(MONO, `url(${staticFile('pt/sharetech.woff2')})`).load().then((x) => { document.fonts.add(x); setOk(true); continueRender(h); }); }, [h]);
  return ok;
};

export const PTReel: React.FC<{s: Story}> = ({s}) => {
  const ok1 = useFonts(); const ok2 = usePtFont(); const f = useCurrentFrame();
  if (!ok1 || !ok2) return null;
  const camK = kk(f, PT.CAM0, PT.CAM1, (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3));
  const z = Z0 * Math.pow(Z1 / Z0, camK); const gy = lerp(GY0, GY1, camK);
  const L = sideFig(s.L, true), R = sideFig(s.R, false);
  const l = L.at(f), r = R.at(f);
  const vis = kk(f, PT.ENV0, PT.ENV1); const spot = 1 - kk(f, PT.CAM0 + 6, PT.ENV1 - 10);
  const walkL = clamp01(Math.min(f - PT.WALK, L.arrive - f) / 6), walkR = clamp01(Math.min(f - PT.WALK, R.arrive - f) / 6);
  const lockK = kk(f, PT.COLOR, PT.COLOR + 10);
  const typed = (txt: string, a: number) => txt.slice(0, Math.max(0, Math.floor((f - a) * 1.5)));
  const fade = Math.max(1 - clamp01(f / 8), kk(f, PT.OUT0, PT.OUT1));
  const counter = (sd: Side, x: number, endC: string) => {
    const v = sideValue(sd, f); const b = Math.min(1, bump(sd, f));
    const c = lockK > 0 ? endC : '#F2F2F2';
    return (
      <g>
        <text x={x} y={300} textAnchor="middle" fontFamily={MONO} fontSize={30} letterSpacing={7} fill="#D8D8D8" stroke="#D8D8D8" strokeWidth={0.6}>{sd.label}</text>
        <text x={x} y={374} textAnchor="middle" fontFamily={MONO} fontSize={62} letterSpacing={3} fill={c} stroke={c} strokeWidth={1.3} transform={`translate(${x} 352) scale(${1 + 0.07 * b}) translate(${-x} -352)`} style={lockK > 0 ? {filter: `drop-shadow(0 0 ${10 * lockK}px ${endC}66)`} : undefined}>{(sd.fmt ?? money)(v)}</text>
      </g>
    );
  };
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <defs>
          <linearGradient id="cone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity={0.02} /><stop offset="1" stopColor="#fff" stopOpacity={0.13} /></linearGradient>
          <radialGradient id="pool"><stop offset="0" stopColor="#fff" stopOpacity={0.42} /><stop offset="0.6" stopColor="#fff" stopOpacity={0.12} /><stop offset="1" stopColor="#fff" stopOpacity={0} /></radialGradient>
          <radialGradient id="vig" cx="0.5" cy="0.55" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity={0} /><stop offset="1" stopColor="#000" stopOpacity={0.75} /></radialGradient>
        </defs>
        <g transform={`translate(${W / 2} ${gy}) scale(${z})`}>
          <g opacity={vis}><s.Back f={f} vis={vis} jl={l.j} jr={r.j} /></g>
          <Spot cx={-COLX} o={spot} /><Spot cx={COLX} o={spot} />
          <line x1={0} y1={-640} x2={0} y2={40} stroke="#2C2C2C" strokeWidth={2.2 / z * 2.4} opacity={spot} />
          <ellipse cx={l.j.H[0]} cy={4} rx={44} ry={7} fill="#000" opacity={0.45 * vis} /><ellipse cx={r.j.H[0]} cy={4} rx={44} ry={7} fill="#000" opacity={0.45 * vis} />
          <Person j={l.j} o={s.L.o} side={l.side} face={l.face} />
          <ItemsOn items={s.L.items} j={widen(l.j, s.L.o, l.side)} f={f} walking={walkL} />
          <Person j={r.j} o={s.R.o} side={r.side} face={r.face} />
          <ItemsOn items={s.R.items} j={widen(r.j, s.R.o, r.side)} f={f} walking={walkR} />
          {s.Front && <g opacity={vis}><s.Front f={f} vis={vis} jl={l.j} jr={r.j} /></g>}
        </g>
        <rect x={0} y={0} width={W} height={H} fill="url(#vig)" />
        <rect x={0} y={0} width={W} height={560} fill="url(#topfade)" opacity={0} />
        {counter(s.L, 270, s.L.endC ?? RED)}
        {counter(s.R, 810, s.R.endC ?? LIME)}
        <text x={W / 2} y={452} textAnchor="middle" fontFamily={MONO} fontSize={31} letterSpacing={3.4} fill="#F2F2F2">{typed(s.cap[0], PT.CAP1)}</text>
        <text x={W / 2} y={498} textAnchor="middle" fontFamily={MONO} fontSize={31} letterSpacing={3.4} fill={LIME}>{typed(s.cap[1], PT.CAP2)}</text>
        <text x={W / 2} y={1648} textAnchor="middle" fontFamily={MONO} fontSize={17} letterSpacing={9} fill="#fff" opacity={0.2}>@GOATOFUGC</text>
        <rect x={0} y={0} width={W} height={H} fill="#000" opacity={fade} />
      </svg>
    </AbsoluteFill>
  );
};
