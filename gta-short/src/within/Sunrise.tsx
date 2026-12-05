/* "One Last Sunrise": split-screen allegory, 1080x1920, 36 s. Top: CHOSE MONEY. Bottom: CHOSE MOTHER. */
import React from 'react';
import {AbsoluteFill, useCurrentFrame, staticFile} from 'remotion';
import {P, Lt, Cam, E, G, PW, PH, Bubble, MONO, camT, clamp, kf, lerp, lp, mix, mixCam, rot, seg, toScreen, slope, rnd} from './kit';
import {CH, Chair, Mom, MOM0, momHeadAt} from './chair';
import {Son, SonFig, joints, feet, Suitcase, Bouquet, GiftBag, MemoryShadow, L as SL} from './son';
import {Look, Sky, World, Rain, Snow, BULB, wallPath} from './world';

export const SUN_DUR = 1080;
const TOP_Y = 292, BOT_Y = 1018;

/* ---------- shared helpers ---------- */
type Pl = {x: number; y: number; a: number};
const place = (cx: number): Pl => ({x: cx, y: G(cx), a: slope(cx, 76)});
const cw = (pl: Pl, p: P): P => {
  const q = rot(p, [0, 0], pl.a);
  return [q[0] + pl.x, q[1] + pl.y];
};
const wheelA = (cx: number) => ((cx - 300) / 45) * 57.2958;
const pushPose = (pl: Pl, x0: number, stride: number, still: number, extraLean = 0, o: Partial<Son> = {}): Son => {
  const g = cw(pl, CH.grip);
  const lean = 12 + Math.abs(pl.a) * 0.7 + extraLean;
  const hx = g[0] - 60 - lean * 0.55;
  const ft = feet(hx, x0, 1, stride, still);
  const hy = Math.min(G(ft.fN[0]), G(ft.fF[0])) * 0.5 + G(hx) * 0.5 - 123 - ft.bob;
  return {hip: [hx, hy], lean, head: 4, face: 1, hN: [g[0] + 4, g[1] + 1], hF: [g[0] - 2, g[1] - 1], fN: ft.fN, fF: ft.fF, liftN: ft.liftN, liftF: ft.liftF,
    handN: 'grip', handF: 'grip', outfit: 'base', eyes: 'open', mouth: 'closed', talk: 0, brow: 0, ...o};
};
const kneelPose = (pl: Pl, o: Partial<Son> = {}): Son => {
  const g = cw(pl, CH.grip);
  const hx = g[0] - 58;
  return {hip: [hx, G(hx) - 74], lean: 8, head: 8, face: 1, hN: [g[0] + 4, g[1] + 1], hF: [g[0] - 2, g[1] - 1],
    fN: [hx - 40, G(hx - 40) - 9], fF: [hx + 30, G(hx + 30) - 9], handN: 'grip', handF: 'grip', outfit: 'base', eyes: 'open', mouth: 'closed', talk: 0, brow: 0.6, ...o};
};
const mixSon = (a: Son, b: Son, t: number): Son => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {...(t < 0.5 ? a : b), hip: lp(a.hip, b.hip, t), lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t), hN: lp(a.hN, b.hN, t), hF: lp(a.hF, b.hF, t), fN: lp(a.fN, b.fN, t), fF: lp(a.fF, b.fF, t),
    liftN: lerp(a.liftN ?? 0, b.liftN ?? 0, t), liftF: lerp(a.liftF ?? 0, b.liftF ?? 0, t), talk: lerp(a.talk, b.talk, t), brow: lerp(a.brow, b.brow, t)};
};
const talkAmt = (f: number, a: number, b: number) => (f > a + 2 && f < b - 6 ? 0.35 + 0.65 * Math.abs(Math.sin(f * 0.75)) : 0);
const mixMom = (a: Mom, b: Mom, t: number): Mom => (t <= 0 ? a : t >= 1 ? b : {...(t < 0.5 ? a : b), lean: lerp(a.lean, b.lean, t), head: lerp(a.head, b.head, t), armN: lp(a.armN, b.armN, t), armF: lp(a.armF, b.armF, t), talk: lerp(a.talk, b.talk, t), tear: lerp(a.tear, b.tear, t), sick: lerp(a.sick, b.sick, t)});

const NIGHT: Look = {top: '#08101F', mid: '#132042', hor: '#33395A', stars: 1, moon: 1, bulb: 1, win: 0.85, city: 0.22, cityLit: 0.6, sun: 0, sunA: 0, sea: '#1a2440', amb: '#1E2A50', wallTint: '#56669A', poppyOpen: 0, leaves: 1, snow: 0};
const mixLook = (a: Look, b: Look, t: number): Look => {
  const o = {...a} as Record<string, number | string>;
  (Object.keys(a) as (keyof Look)[]).forEach((k) => {
    const va = a[k], vb = b[k];
    o[k] = typeof va === 'number' ? lerp(va, vb as number, t) : mix(va as string, vb as string, t);
  });
  return o as unknown as Look;
};
const nightLt = (from: P, k = 0.9): Lt => {
  const dx = BULB[0] - from[0], dy = BULB[1] - from[1], d = Math.hypot(dx, dy) || 1;
  return {L: [dx / d, dy / d], key: '#FFC98A', shade: '#151B38', k, rim: '#FFD7A0', rimA: 0.85};
};
const lerpLt = (a: Lt, b: Lt, t: number): Lt => {
  const L0: P = lp(a.L, b.L, t), d = Math.hypot(L0[0], L0[1]) || 1;
  return {L: [L0[0] / d, L0[1] / d], key: mix(a.key, b.key, t), shade: mix(a.shade, b.shade, t), k: lerp(a.k, b.k, t), rim: mix(a.rim, b.rim, t), rimA: lerp(a.rimA, b.rimA, t)};
};

/* the falling vine leaf (shared opening) */
const leafAt = (f: number): {p: P; r: number; o: number} => {
  const t = seg(f, 0, 46, E.lin);
  const p: P = [lerp(318, 352, t) + Math.sin(t * 9) * 16 * (1 - t), lerp(-300, -104, E.sine(t))];
  return {p, r: Math.sin(t * 7) * 60 + t * 200, o: 1 - seg(f, 64, 74)};
};
const Leaf: React.FC<{f: number}> = ({f}) => {
  const l = leafAt(f);
  if (l.o <= 0) return null;
  return <path d="M 0 0 c 5 -7 15 -5 16 2 c -3 7 -11 9 -16 -2 z M 0 0 L 13 1" transform={`translate(${l.p[0]} ${l.p[1]}) rotate(${l.r})`} fill="#B98A2E" stroke="#5a3d10" strokeWidth={0.6} opacity={l.o} />;
};
const sharedCam = (f: number): Cam => ({x: 300, y: lerp(-222, -150, seg(f, 0, 48, E.sine)), z: lerp(1.1, 1.0, seg(f, 0, 52)), r: 0});
const sharedMom = (f: number): Mom => {
  const pt = seg(f, 10, 28);
  return {...MOM0, head: 10 * pt, eyes: f > 12 ? 'up' : 'open', armN: lp([46, -96], [62, -196], pt), handN: pt > 0.5 ? 'point' : 'rest', mouth: f > 8 && f < 58 ? 'talk' : 'closed', talk: talkAmt(f, 8, 60)};
};

/* ---------- panel frame ---------- */
const Panel: React.FC<{y: number; children: React.ReactNode}> = ({y, children}) => (
  <div style={{position: 'absolute', left: 0, top: y, width: PW, height: PH, overflow: 'hidden', background: '#05070c'}}>{children}</div>
);
const Vignette: React.FC<{a?: number}> = ({a = 0.55}) => (
  <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 78% 74% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,${a}) 100%)`}} />
);
const Tag: React.FC<{at: P; text: string; c?: string; o?: number}> = ({at, text, c = '#F4F1EA', o = 1}) => (
  <div style={{position: 'absolute', left: clamp(at[0], 110, PW - 110), top: clamp(at[1], 30, PH - 30), transform: 'translate(-50%,-50%)', opacity: o, fontFamily: MONO, fontWeight: 700, fontSize: 25,
    letterSpacing: '0.14em', color: c, background: 'rgba(4,5,8,.72)', padding: '6px 12px 5px', whiteSpace: 'nowrap'}}>{text}</div>
);

/* ================= TOP: CHOSE MONEY ================= */
const topState = (f: number) => {
  /* chair */
  let cx = 300;
  if (f >= 150 && f < 250) cx = f < 204 ? lerp(300, 392, seg(f, 152, 204, E.sine)) : lerp(392, 300, seg(f, 206, 238, E.in));
  if (f >= 752) cx = lerp(300, 2620, seg(f, 752, 985, E.sine));
  const pl = place(cx);
  /* mother */
  let mom: Mom | null = sharedMom(Math.min(f, 61));
  if (f >= 62) {
    const down = seg(f, 82, 112);
    mom = mixMom({...sharedMom(61), eyes: 'open'}, {...MOM0, head: -6, eyes: 'half', mouth: 'sad', tear: 0.6}, down);
    if (f >= 150 && f < 250) {
      const on = seg(f, 146, 160) * (1 - seg(f, 238, 250));
      const push = Math.sin(seg(f, 152, 204, E.lin) * Math.PI * 4) * 4;
      mom = mixMom(mom, {...mom, lean: 10, head: 4, eyes: 'up', mouth: 'sad', armN: [20 + push, -78], armF: [22 + push, -79], handN: 'hold'}, on);
    }
    if (f >= 250) {
      const s = seg(f, 250, 420, E.lin);
      mom = {...MOM0, sick: s, lean: lerp(0, 9, s), head: lerp(-4, -14, s), eyes: 'half', mouth: 'sad', tear: 0, armN: [46, -94], armF: [50, -96]};
    }
    if (f >= 420) mom = {...MOM0, sick: 1, lean: 12, head: -20, eyes: 'closed', mouth: 'closed', armN: [44, -94], armF: [50, -96]};
    if (f >= 512) mom = null;
  }
  /* son */
  let son: Son | null = pushPose(place(300), 300, 34, 1, -4);
  let suitcase = false, bq: {p: P; a: number} | null = null, bag: P | null = null, sonBehind = false;
  if (f >= 62 && f < 250) {
    const hx = f < 72 ? lerp(209, 196, seg(f, 62, 72)) : 196 - 7.4 * (f - 72);
    const turn = f >= 69;
    const ft = feet(hx, 196, -1, 36, f < 72 ? 1 : 1 - seg(f, 72, 80));
    const hip: P = [hx, -124 - ft.bob];
    const walk: Son = {hip, lean: 6, head: -2, face: -1, hN: [hx + 34, -100], hF: [hx - 10 + Math.sin(f * 0.27) * 14, -78], fN: ft.fN, fF: ft.fF, liftN: ft.liftN, liftF: ft.liftF,
      handN: 'grip', handF: 'open', outfit: 'base', eyes: 'open', mouth: f > 66 && f < 124 ? 'talk' : 'closed', talk: talkAmt(f, 66, 128), brow: 0.2};
    son = turn ? walk : mixSon(pushPose(place(300), 300, 34, 1, -4), {...walk, face: 1, hN: [hx + 20, -120], hF: [hx + 10, -116]}, seg(f, 62, 69));
    suitcase = turn;
    if (hx < -1100) son = null;
  }
  if (f >= 250 && f < 555) son = null;
  if (f >= 555) {
    const hx = f < 668 ? lerp(-720, 182, (f - 555) / 113) : 182;
    const ft = feet(hx, -720, 1, 38, seg(f, 656, 670));
    const nearH: P = [hx + 20, -150];
    let s: Son = {hip: [hx, -124 - ft.bob], lean: 3, head: f > 668 ? -8 : 2, face: 1, hN: nearH, hF: [hx - 2 + Math.sin(f * 0.25) * 8 * (f < 668 ? 1 : 0), -72],
      fN: ft.fN, fF: ft.fF, liftN: ft.liftN, liftF: ft.liftF, handN: 'grip', handF: 'grip', outfit: 'suit', eyes: f > 672 ? 'down' : 'open',
      mouth: f > 588 && f < 652 ? 'talk' : f > 672 ? 'sad' : 'smile', talk: talkAmt(f, 588, 655), brow: f > 672 ? 1 : 0};
    if (f >= 690) s = {...s, hN: lp(nearH, [hx + 10, -84], seg(f, 690, 700)), handN: 'open', hF: lp(s.hF, [hx - 4, -84], seg(f, 692, 702)), handF: 'open'};
    if (f >= 704) {
      const k = seg(f, 704, 726);
      const kn = kneelPose(place(300), {outfit: 'suit', eyes: 'down', mouth: 'sad', brow: 1, head: -12, lean: 22, hN: [262, -96], hF: [258, -98], handN: 'open', handF: 'open'});
      s = mixSon(s, kn, k);
    }
    if (f >= 735) {
      const up = seg(f, 735, 752);
      const pp = pushPose(pl, 300, 46, f < 752 ? 1 : 1 - seg(f, 752, 764), 14, {outfit: 'suit', eyes: 'squint', mouth: 'strain', brow: 1, head: -6});
      s = mixSon(kneelPose(place(300), {outfit: 'suit', eyes: 'down', mouth: 'sad', brow: 1, head: -12, lean: 22, hN: [262, -96], hF: [258, -98], handN: 'open', handF: 'open'}), pp, up);
      if (f >= 985) {
        const end = seg(f, 985, 1015);
        const kn = kneelPose(pl, {outfit: 'suit', lean: 34, head: -26, eyes: 'closed', mouth: 'sad', brow: 1, tear: 1});
        s = mixSon(pp, {...kn, hip: [kn.hip[0] + 8, kn.hip[1] + 4]}, end);
        s = {...s, eyes: end > 0.5 ? 'closed' : 'squint', tear: end};
      }
    }
    son = s;
    /* bouquet */
    if (f < 690) {
      const j = joints(s);
      bq = {p: [j.wN[0] + 2, j.wN[1] + 2], a: -58};
    } else {
      const t = seg(f, 690, 703, E.in);
      const p0: P = [hx + 12, -152];
      bq = {p: [lerp(p0[0], hx + 26, t), lerp(p0[1], -8, t) - Math.sin(seg(f, 703, 712, E.lin) * Math.PI) * 6], a: lerp(-58, -8, seg(f, 690, 706))};
    }
    bag = f < 694 ? (() => { const j = joints(s); return [j.wF[0], j.wF[1] + 4] as P; })() : [lerp(hx - 4, hx - 14, seg(f, 694, 704)), lerp(-84, -38, seg(f, 694, 704, E.in))];
  }
  void sonBehind;
  return {pl, mom, son, suitcase, bq, bag, cx};
};

const flashes = [440, 466, 492, 517];
const flick = (f: number) => {
  let lit = 0, step = -1;
  flashes.forEach((c, i) => {
    if (f >= c - 3) step = i;
    const d = (f - c) / 5;
    const e = Math.exp(-d * d) * (0.65 + 0.35 * (Math.sin(f * 2.9 + i) > 0 ? 1 : 0.3));
    lit = Math.max(lit, e);
  });
  const pop = f >= 528 && f < 532 ? 1.25 : 0;
  return {lit: Math.max(lit, pop), step, dead: f >= 532};
};

const topLook = (f: number): Look => {
  if (f < 250) return {...NIGHT, city: lerp(0.22, 0.4, seg(f, 160, 250, E.lin)), leaves: 1};
  if (f < 420) {
    const p = ((f - 250) / 170) * 8;
    const n = 0.5 + 0.5 * Math.cos(p * Math.PI * 2);
    const DAY: Look = {...NIGHT, top: '#5A6E8C', mid: '#8A9AB2', hor: '#B9C2CE', stars: 0, moon: 0, bulb: 0, win: 0.1, cityLit: 0.15, amb: '#6E7C96', wallTint: '#9AA6BA', sea: '#56708f'};
    const lk = mixLook(DAY, NIGHT, n);
    return {...lk, city: lerp(0.4, 1, seg(f, 250, 420, E.lin)), leaves: 1 - seg(f, 260, 320, E.lin), snow: seg(f, 300, 318) * (1 - seg(f, 372, 392))};
  }
  if (f < 555) {
    const fl = flick(f);
    return {...NIGHT, city: 1, cityLit: 1, leaves: 0, bulb: fl.lit, win: 0, moon: 0.4, stars: 0.6};
  }
  if (f < 735) return {...NIGHT, city: 1, cityLit: 1, leaves: 0, bulb: 0, win: 0, amb: '#22345E', wallTint: '#5E74A8'};
  const g = seg(f, 735, 1000, E.lin);
  const GREY: Look = {...NIGHT, top: '#384050', mid: '#59616F', hor: '#7B828E', stars: 0, moon: 0, bulb: 0, win: 0, city: 1, cityLit: 0.3, sea: '#4C5664', amb: '#5A6272', wallTint: '#7C8696', leaves: 0, poppyOpen: 0};
  return mixLook({...NIGHT, city: 1, cityLit: 1, leaves: 0, bulb: 0, win: 0, amb: '#22345E', wallTint: '#5E74A8'}, GREY, g);
};
const topLight = (f: number, st: ReturnType<typeof topState>): Lt => {
  const at: P = [st.pl.x - 20, st.pl.y - 120];
  if (f < 420) {
    const n = f < 250 ? 1 : 0.5 + 0.5 * Math.cos((((f - 250) / 170) * 8) * Math.PI * 2);
    return lerpLt({L: [0.2, -0.98], key: '#DDE4EE', shade: '#4a5266', k: 0.45, rim: '#EEF2F8', rimA: 0.35}, nightLt(at), n);
  }
  if (f < 555) return {...nightLt(at, 1), rimA: 0.9 * flick(f).lit};
  if (f < 735) return {L: [0.42, -0.9], key: '#BFD0F0', shade: '#0C1226', k: 0.7, rim: '#CFE0FF', rimA: 0.6};
  return lerpLt({L: [0.42, -0.9], key: '#BFD0F0', shade: '#0C1226', k: 0.7, rim: '#CFE0FF', rimA: 0.6}, {L: [0.1, -1], key: '#D0D5DD', shade: '#2a3040', k: 0.42, rim: '#E6EAF0', rimA: 0.3}, seg(f, 735, 960, E.lin));
};

/* spring-tether follow for T5, integrated from 735 */
const tetherCam = (() => {
  const cache: Cam[] = [];
  return (f: number, startCam: Cam): Cam => {
    if (cache.length === 0) {
      let x = startCam.x, y = startCam.y, vx = 0, vy = 0;
      for (let k = 735; k <= SUN_DUR; k++) {
        const st = topState(k);
        const j = st.son ? joints(st.son) : null;
        const end = seg(k, 960, 1010);
        const tx = lerp(j ? j.HP[0] + 150 : st.pl.x, st.pl.x + 30, end), ty = lerp(j ? j.HP[1] + 70 : st.pl.y - 140, st.pl.y - 120, end);
        vx = vx * 0.86 + (tx - x) * 0.018;
        vy = vy * 0.86 + (ty - y) * 0.018;
        x += vx; y += vy;
        cache.push({x, y, z: lerp(lerp(1.25, 0.86, seg(k, 735, 790)), 1.18, end), r: 0});
      }
    }
    return cache[Math.max(0, Math.min(cache.length - 1, f - 735))];
  };
})();

const topCam = (f: number, st: ReturnType<typeof topState>): Cam => {
  if (f < 62) return sharedCam(f);
  if (f < 150) {
    const s = st.son ? joints(st.son).wN : ([-300, -100] as P);
    const z = lerp(1.0, 0.64, seg(f, 70, 150));
    return mixCam(sharedCam(61), {x: s[0] + 250 / z, y: -190, z, r: 0}, seg(f, 64, 92));
  }
  if (f < 420) {
    const t1: Cam = {x: -353 + 7.4 * 0 + 250 / 0.64 - 2.4, y: -190, z: 0.64, r: 0};
    const base = mixCam(t1, {x: 130, y: -215, z: 0.68, r: 0}, seg(f, 150, 196));
    return {...base, r: -4.5 * Math.sin((Math.PI * (f - 150)) / 270)};
  }
  if (f < 555) {
    const fl = flick(f);
    const S: Cam[] = [{x: 130, y: -215, z: 0.68, r: 0}, {x: 255, y: -178, z: 0.95, r: 0}, {x: 285, y: -160, z: 1.3, r: 0}, {x: 302, y: -150, z: 1.75, r: 0}, {x: 314, y: -138, z: 2.35, r: 0}];
    return S[fl.step + 1];
  }
  if (f < 735) {
    const b = st.bq ? st.bq.p : ([0, -150] as P);
    const z = lerp(1.0, 1.25, seg(f, 690, 712));
    const lock: Cam = {x: b[0] + 80, y: b[1] - 80 * (1 / z) - lerp(0, 40, seg(f, 690, 712)), z, r: 0};
    const settle = Math.sin(seg(f, 703, 726, E.lin) * Math.PI) * 6 * (1 - seg(f, 703, 726));
    return {...lock, y: lock.y + settle};
  }
  return tetherCam(f, topCam(734, topState(734)));
};

const TopPanel: React.FC<{f: number}> = ({f}) => {
  const st = topState(f);
  const lk = topLook(f);
  const lt = topLight(f, st);
  const cam = topCam(f, st);
  const half = PW / 2 / cam.z + 200;
  const fl = flick(f);
  const dark = f >= 420 && f < 555 ? (fl.dead ? 1 : clamp(0.93 - fl.lit * 0.85)) : 0;
  const nightN = f >= 250 && f < 420 ? 0.5 + 0.5 * Math.cos((((f - 250) / 170) * 8) * Math.PI * 2) : 1;
  const nights = f < 250 ? 1 : Math.round(1 + 1094 * Math.pow(seg(f, 250, 420, E.lin), 1.6));
  const money = Math.round(lerp(3200, 4800000, Math.pow(seg(f, 160, 420, E.lin), 2.2)) / 100) * 100;
  const momHead = st.mom ? cw(st.pl, momHeadAt(st.mom).p) : null;
  const sonHead = st.son ? joints(st.son).HP : null;
  return (
    <Panel y={TOP_Y}>
      <svg width={PW} height={PH} style={{position: 'absolute', inset: 0}}>
        <Sky lk={lk} id="tS" f={f} />
        <g transform={camT(cam)}>
          <World lk={lk} id="tW" f={f} vx0={cam.x - half} vx1={cam.x + half} grey={f > 735 ? 0.8 : 0} />
          {st.suitcase && st.son && <Suitcase W={joints(st.son).wN} face={-1} lt={lt} id="tsc" />}
          {f < 512 || st.mom === null ? (
            <g transform={`translate(${st.pl.x} ${st.pl.y}) rotate(${st.pl.a})`}>
              <Chair id="tc" lt={lt} wheel={wheelA(st.cx)} mom={st.mom} folded={st.mom === null} />
            </g>
          ) : null}
          {f < 74 && <Leaf f={f} />}
          {st.bag && <GiftBag W={st.bag} />}
          {st.son && <SonFig s={st.son} lt={lt} id="ts" />}
          {st.bq && <Bouquet p={st.bq.p} a={st.bq.a} s={1.15} />}
        </g>
        <Snow f={f} a={lk.snow} />
        <Rain f={f} a={f > 735 ? 0.75 : 0} />
      </svg>
      <div style={{position: 'absolute', inset: 0, background: 'rgba(30,40,80,.10)', mixBlendMode: 'multiply'}} />
      <Vignette />
      {momHead && <Bubble text="ONE LAST SUNRISE?" at={[toScreen(momHead, cam)[0] + 40, toScreen(momHead, cam)[1] - 60]} t={(f - 8) / 56} />}
      {sonHead && f >= 66 && f < 132 && <Bubble text={"NO TIME, MOM.\nMONEY WON'T WAIT."} at={[toScreen(sonHead, cam)[0] - 20, toScreen(sonHead, cam)[1] - 60]} t={(f - 66) / 66} />}
      {sonHead && f >= 588 && f < 656 && <Bubble text={"MOM! I'M HOME!\nWE'RE RICH!"} at={[toScreen(sonHead, cam)[0] + 30, toScreen(sonHead, cam)[1] - 60]} t={(f - 588) / 68} />}
      {f >= 160 && f < 424 && <Tag at={toScreen([-960, -330], cam)} text={`$${money.toLocaleString('en-US')}`} c="#9BF0B4" o={seg(f, 160, 176) * (1 - seg(f, 414, 424))} />}
      {f >= 152 && f < 424 && <Tag at={toScreen([212, -380], cam)} text={`NIGHT ${nights.toLocaleString('en-US')}`} c={mix('#C9D4E8', '#FFD38A', nightN)} o={seg(f, 152, 166) * (1 - seg(f, 414, 424))} />}
      {dark > 0 && <div style={{position: 'absolute', inset: 0, background: '#000', opacity: dark}} />}
      {f >= 420 && f < 555 && fl.lit > 0.05 && <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 30% 20%, rgba(255,190,110,.18), rgba(0,0,0,0) 60%)', opacity: fl.lit}} />}
      {f < 6 && <div style={{position: 'absolute', inset: 0, background: '#000', opacity: 1 - f / 6}} />}
    </Panel>
  );
};

/* ================= BOTTOM: CHOSE MOTHER ================= */
const botChairX = (f: number) => {
  if (f < 76) return 300;
  if (f < 250) return lerp(300, 880, seg(f, 76, 250, (t) => (t < 0.2 ? 2.5 * t * t : t - 0.1)) / 0.9);
  if (f < 262) return lerp(880, 846, seg(f, 250, 262, E.out));
  if (f < 400) return 846;
  return lerp(846, 2560, seg(f, 400, 770, (t) => E.sine(t) * 0.4 + t * 0.6));
};
const botState = (f: number) => {
  const cx = botChairX(f);
  const pl = place(cx);
  let mom: Mom = sharedMom(Math.min(f, 61));
  if (f >= 62) {
    mom = mixMom(sharedMom(61), {...MOM0, head: 8, eyes: 'up', mouth: 'smile', armN: [46, -96]}, seg(f, 66, 96));
    if (f >= 250) mom = {...mom, eyes: 'open', mouth: 'talk', talk: f < 262 ? 0.6 : 0, head: 2};
    if (f >= 280) mom = {...MOM0, head: -6, lean: 4, eyes: 'half', mouth: f > 288 && f < 350 ? 'talk' : 'sad', talk: talkAmt(f, 288, 352), tear: seg(f, 300, 360)};
    if (f >= 360) mom = {...mom, mouth: 'sad', eyes: f > 430 ? 'up' : 'half', head: lerp(-6, 8, seg(f, 430, 470)), tear: 1};
    if (f >= 470) mom = {...MOM0, head: 8, eyes: 'up', mouth: 'smile', tear: 1 - seg(f, 470, 560)};
    if (f >= 596) {
      const r = seg(f, 600, 628);
      mom = mixMom(mom, {...mom, armN: [-22, -152], handN: 'cup', head: 4}, r);
      if (f >= 770) mom = mixMom({...mom, armN: [-22, -152], handN: 'cup'}, {...MOM0, head: 10, eyes: 'up', mouth: 'smile'}, seg(f, 770, 790));
    }
    if (f >= 790) {
      const lean = seg(f, 905, 960);
      mom = {...MOM0, head: lerp(12, 22, lean), lean: lerp(0, -6, lean), eyes: f > 920 && f < 990 ? 'closed' : 'up', mouth: 'smile', tear: seg(f, 860, 900), armN: [46, -96]};
    }
  }
  let son: Son = pushPose(place(300), 300, 34, 1, -4);
  let behind = false;
  if (f >= 62) {
    const g = seg(f, 62, 80);
    son = mixSon(son, pushPose(pl, 300, 34, f < 80 ? 1 : 0, 6, {mouth: f > 66 && f < 108 ? 'talk' : 'strain', talk: talkAmt(f, 66, 110), brow: 0.4}), g);
  }
  if (f >= 80) son = pushPose(pl, 300, 34, 0, 6 + Math.abs(pl.a) * 0.3, {mouth: f > 66 && f < 108 ? 'talk' : 'strain', talk: talkAmt(f, 66, 110), eyes: 'squint', brow: 0.5});
  if (f >= 250) {
    const slip = seg(f, 250, 272);
    const kn = kneelPose(pl, {eyes: 'open', mouth: 'strain', brow: 0.8});
    son = mixSon(pushPose(place(880), 300, 34, 1, 18, {eyes: 'squint', mouth: 'strain'}), kn, slip);
    if (f >= 272) son = kn;
    if (f >= 352) son = {...kn, head: 16, eyes: 'open', mouth: f > 360 && f < 436 ? 'talk' : 'sad', talk: talkAmt(f, 360, 440), brow: 1, tear: seg(f, 380, 420)};
    if (f >= 398) son = mixSon({...kn, head: 16, mouth: 'sad', brow: 1}, pushPose(pl, 846, 38, f < 420 ? 1 : 0, 14, {eyes: 'open', mouth: 'closed', brow: 0.6, head: 10}), seg(f, 398, 422));
    if (f >= 422) son = pushPose(pl, 846, 38, f > 760 ? seg(f, 760, 778) : 0, 14 + Math.abs(pl.a) * 0.25, {eyes: f > 600 ? 'open' : 'squint', mouth: f > 640 ? 'smile' : 'strain', brow: f > 640 ? 0 : 0.7, head: 10});
  }
  if (f >= 850) {
    const stand = pushPose(place(2560), 846, 38, 1, 0, {eyes: 'open', mouth: 'smile', head: 12});
    const kx = 2548;
    const crouch: Son = {...stand, hip: [kx, G(kx) - 74], lean: 4, head: 14, hN: [kx + 30, -640 - 150], hF: [kx + 28, -640 - 146], fN: [kx - 34, G(kx) - 9], fF: [kx + 34, G(kx) - 9], handN: 'open', handF: 'open', eyes: f > 920 && f < 990 ? 'closed' : 'open', mouth: 'smile', brow: 0.3, tear: seg(f, 900, 940)};
    const mv = seg(f, 868, 930);
    son = mixSon(stand, crouch, mv);
    behind = f >= 868;
  }
  return {pl, mom, son, behind, cx};
};

const botLook = (f: number): Look => {
  if (f < 540) return {...NIGHT, city: 0.3};
  const BLUE: Look = {...NIGHT, top: '#16223F', mid: '#2C3C68', hor: '#6A5C80', stars: 0.4, moon: 0.4, bulb: 0, win: 0.4, sea: '#2a3a62', amb: '#3A4670', wallTint: '#7A82A8'};
  const GOLD: Look = {...NIGHT, top: '#2F4C7E', mid: '#C9805E', hor: '#FFC172', stars: 0, moon: 0, bulb: 0, win: 0, sea: '#6E7FA6', amb: '#C08A6A', wallTint: '#F0B888', sunA: 0.5, poppyOpen: 0};
  if (f < 780) return f < 640 ? mixLook(NIGHT, BLUE, seg(f, 540, 640, E.lin)) : mixLook(BLUE, GOLD, seg(f, 640, 780, E.lin));
  const SUN: Look = {...GOLD, top: '#3E6496', mid: '#E39A62', hor: '#FFD27E', sunA: 1, amb: '#D49A70', wallTint: '#FFD0A0', sea: '#8A90B0'};
  return {...mixLook(GOLD, SUN, seg(f, 780, 900, E.lin)), sun: seg(f, 790, 1080, E.lin), poppyOpen: seg(f, 800, 900)};
};
const botLight = (f: number, st: ReturnType<typeof botState>): Lt => {
  const at: P = [st.pl.x - 20, st.pl.y - 120];
  const night = nightLt(at, 0.85);
  const dawn: Lt = {L: [0.86, -0.5], key: '#FFD3A0', shade: '#3A2E52', k: 0.75, rim: '#FFC27A', rimA: 0.9};
  const sun: Lt = {L: [0.95, -0.3], key: '#FFC27A', shade: '#4a2e40', k: 0.85, rim: '#FFE0A8', rimA: 1};
  if (f < 540) return night;
  if (f < 780) return lerpLt(night, dawn, seg(f, 540, 700, E.lin));
  return lerpLt(dawn, sun, seg(f, 780, 880, E.lin));
};
const shadowOf = (cx: number) => {
  const sx = cx + 0.42 * (cx - BULB[0]) + 70;
  const s = 1.1 + 0.3 * clamp((cx - 300) / 900);
  return {x: sx, y: G(sx) - 24, s};
};
const botCam = (f: number, st: ReturnType<typeof botState>): Cam => {
  if (f < 62) return sharedCam(f);
  const sh = shadowOf(st.cx);
  const gc: P = [st.cx - 30, G(st.cx) - 130], sc: P = [sh.x, sh.y - 140 * sh.s];
  const c = lp(gc, sc, 0.6);
  const lock: Cam = {x: c[0], y: c[1], z: clamp(1000 / (Math.abs(sc[0] - gc[0]) + 660), 0.64, 0.98), r: 0};
  if (f < 540) return mixCam(sharedCam(61), lock, seg(f, 62, 104));
  if (f < 784) {
    const w = joints(st.son).wN;
    return mixCam(lock, {x: w[0] + 46, y: w[1] + 6, z: 1.72, r: 0}, seg(f, 540, 578));
  }
  return {x: lerp(2668, 2650, seg(f, 784, 1080, E.lin)), y: -772, z: lerp(1.04, 1.14, seg(f, 800, 1080, E.sine)), r: 0};
};

/** a closed poppy passes the lens, then opens with the sun (panel space) */
const PoppyBloom: React.FC<{f: number}> = ({f}) => {
  if (f < 764 || f > 884) return null;
  const enter = seg(f, 764, 782, E.out), open = seg(f, 798, 878, E.io);
  const x = lerp(PW * 1.15, PW / 2, enter);
  const glow = 0.6 + 0.4 * seg(f, 782, 800);
  return (
    <svg width={PW} height={PH} style={{position: 'absolute', inset: 0}}>
      <defs>
        <radialGradient id="pet" cx="50%" cy="85%" r="95%">
          <stop offset="0" stopColor="#FFB070" stopOpacity={0.98} />
          <stop offset="0.35" stopColor="#F03A22" stopOpacity={0.96} />
          <stop offset="1" stopColor="#8A0C0E" stopOpacity={0.97} />
        </radialGradient>
      </defs>
      <g transform={`translate(${x} ${PH / 2})`}>
        {[0, 90, 180, 270].map((a, i) => {
          const ang = a + 45 + open * (i % 2 ? 70 : -70);
          const d = open * 760;
          const rad = ((a + 45) * Math.PI) / 180;
          return (
            <g key={a} transform={`translate(${Math.cos(rad) * d} ${Math.sin(rad) * d}) rotate(${ang}) scale(${1 + open * 0.6})`} opacity={1 - seg(f, 860, 884)}>
              <path d="M 0 0 C -260 -120 -520 -60 -640 -320 C -520 -620 -160 -660 0 -560 C 160 -660 520 -620 640 -320 C 520 -60 260 -120 0 0 Z" fill="url(#pet)" opacity={glow} transform="rotate(180) translate(0 -20)" />
              {Array.from({length: 9}).map((_, k) => <path key={k} d={`M 0 20 Q ${(k - 4) * 60} 300 ${(k - 4) * 130} 560`} stroke="rgba(120,10,10,.35)" strokeWidth={3} fill="none" />)}
            </g>
          );
        })}
        <circle r={60 * (1 - open)} fill="#1a1010" opacity={1 - open} />
      </g>
    </svg>
  );
};

const BotPanel: React.FC<{f: number}> = ({f}) => {
  const st = botState(f);
  const lk = botLook(f);
  const lt = botLight(f, st);
  const cam = botCam(f, st);
  const half = PW / 2 / cam.z + 200;
  const sunW: P = [3230, -770 - st.cx * 0 - lerp(-30, 150, lk.sun)];
  const sunScr = toScreen(sunW, cam);
  const sh = shadowOf(st.cx);
  const mem = seg(f, 380, 404) * (1 - seg(f, 516, 540));
  const shA = (1 - seg(f, 540, 610)) * seg(f, 66, 100);
  const blurM = 1.2 + Math.sin(seg(f, 380, 404, E.lin) * Math.PI) * 6 + Math.sin(seg(f, 516, 540, E.lin) * Math.PI) * 6;
  const momHead = cw(st.pl, momHeadAt(st.mom).p);
  const sonHead = joints(st.son).HP;
  const chairEl = (
    <g transform={`translate(${st.pl.x} ${st.pl.y}) rotate(${st.pl.a})`}>
      <Chair id="bc" lt={lt} wheel={wheelA(st.cx)} mom={st.mom} />
    </g>
  );
  const group = (
    <>
      {st.behind && <SonFig s={st.son} lt={lt} id="bs" />}
      {chairEl}
      {!st.behind && <SonFig s={st.son} lt={lt} id="bs" />}
    </>
  );
  const wallLight = (
    <g>
      <defs>
        <radialGradient id="bwl" cx={BULB[0]} cy={BULB[1]} r={1500} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFB863" stopOpacity={0.5} />
          <stop offset="0.6" stopColor="#FF9A50" stopOpacity={0.16} />
          <stop offset="1" stopColor="#FF9A50" stopOpacity={0} />
        </radialGradient>
        <clipPath id="bwc"><path d={wallPath()} /></clipPath>
        <filter id="shf" x="-20%" y="-20%" width="140%" height="140%">
          <feColorMatrix type="matrix" values="0 0 0 0 0.11  0 0 0 0 0.07  0 0 0 0 0.05  0 0 0 1 0" />
          <feGaussianBlur stdDeviation={blurM} />
        </filter>
      </defs>
      <path d={wallPath()} fill="url(#bwl)" opacity={1 - seg(f, 540, 640)} />
      {shA > 0.01 && (
        <g clipPath="url(#bwc)" opacity={0.62 * shA}>
          {mem < 0.99 && (
            <g filter="url(#shf)" opacity={1 - mem} transform={`translate(${sh.x} ${sh.y}) scale(${sh.s}) translate(${-st.cx} ${-G(st.cx)})`}>
              {group}
            </g>
          )}
          {mem > 0.01 && (
            <g filter="url(#shf)" opacity={mem} transform={`translate(${sh.x - 40} ${sh.y}) scale(${sh.s * 1.08}) rotate(${st.pl.a * 0.6})`}>
              <MemoryShadow ph={(st.cx - 846) / 150 + f * 0.004} c="#000" />
            </g>
          )}
        </g>
      )}
    </g>
  );
  return (
    <Panel y={BOT_Y}>
      <svg width={PW} height={PH} style={{position: 'absolute', inset: 0}}>
        <Sky lk={lk} id="bS" f={f} sunScr={sunScr} />
        <g transform={camT(cam)}>
          {lk.sunA > 0.01 && (
            <g opacity={lk.sunA}>
              <circle cx={sunW[0]} cy={sunW[1]} r={46} fill="#FFF3C8" />
              <circle cx={sunW[0]} cy={sunW[1]} r={62} fill="#FFE2A0" opacity={0.35} />
            </g>
          )}
          <World lk={lk} id="bW" f={f} vx0={cam.x - half} vx1={cam.x + half} light={wallLight} />
          {f < 74 && <Leaf f={f} />}
          {group}
        </g>
      </svg>
      <div style={{position: 'absolute', inset: 0, background: `linear-gradient(270deg, rgba(255,170,90,${(0.22 * seg(f, 640, 900)).toFixed(3)}) 0%, rgba(255,170,90,0) 70%)`, mixBlendMode: 'screen'}} />
      <Vignette a={0.5} />
      <PoppyBloom f={f} />
      <Bubble text="ONE LAST SUNRISE?" at={[toScreen(momHead, cam)[0] + 40, toScreen(momHead, cam)[1] - 60]} t={(f - 8) / 56} />
      {f >= 66 && f < 112 && <Bubble text="HOLD ON TIGHT." at={[toScreen(sonHead, cam)[0] - 10, toScreen(sonHead, cam)[1] - 60]} t={(f - 66) / 46} />}
      {f >= 288 && f < 354 && <Bubble text={"LEAVE ME.\nI'M TOO HEAVY."} at={[toScreen(momHead, cam)[0] + 50, toScreen(momHead, cam)[1] - 60]} t={(f - 288) / 66} />}
      {f >= 360 && f < 442 && <Bubble text="YOU CARRIED ME FIRST." at={[toScreen(sonHead, cam)[0] + 20, toScreen(sonHead, cam)[1] - 70]} t={(f - 360) / 82} />}
      {f < 6 && <div style={{position: 'absolute', inset: 0, background: '#000', opacity: 1 - f / 6}} />}
    </Panel>
  );
};

/* ================= the frame ================= */
const Label: React.FC<{y: number; text: string; c: string}> = ({y, text, c}) => (
  <div style={{position: 'absolute', left: 0, width: PW, top: y, textAlign: 'center', fontFamily: MONO, fontWeight: 700, fontSize: 38, letterSpacing: '0.34em', color: '#F4F1EA', textShadow: `0 0 18px ${c}`}}>
    {text}
    <div style={{width: 64, height: 3, background: c, margin: '10px auto 0', boxShadow: `0 0 12px ${c}`}} />
  </div>
);

export const OneLastSunrise: React.FC = () => {
  const f = useCurrentFrame();
  const endT = seg(f, 1002, 1040, E.lin), endT2 = seg(f, 1030, 1060, E.lin);
  const l1 = 'MONEY WILL WAIT.', l2 = "SHE WON'T.";
  return (
    <AbsoluteFill style={{background: '#030406'}}>
      <style>{`@font-face { font-family: '${MONO}'; src: url('${staticFile('fonts/mono700.woff2')}') format('woff2'); font-weight: 700; }`}</style>
      <Label y={218} text="CHOSE MONEY" c="#E0443A" />
      <TopPanel f={f} />
      <div style={{position: 'absolute', left: 0, top: 950, width: PW, height: 2, background: 'rgba(255,255,255,.55)', boxShadow: '0 0 10px rgba(255,255,255,.4)'}} />
      <Label y={962 - 4} text="CHOSE MOTHER" c="#F2B54A" />
      <BotPanel f={f} />
      {f >= 1000 && (
        <div style={{position: 'absolute', left: 0, width: PW, top: 64, textAlign: 'center', fontFamily: MONO, fontWeight: 700, letterSpacing: '0.12em'}}>
          <div style={{fontSize: 50, color: '#F4F1EA'}}>{l1.slice(0, Math.round(l1.length * endT))}<span style={{opacity: 0}}>{l1.slice(Math.round(l1.length * endT))}</span></div>
          <div style={{fontSize: 50, color: '#F2B54A', marginTop: 8, textShadow: '0 0 18px rgba(242,181,74,.55)'}}>{l2.slice(0, Math.round(l2.length * endT2))}<span style={{opacity: 0}}>{l2.slice(Math.round(l2.length * endT2))}</span></div>
        </div>
      )}
      {f >= 1000 && <div style={{position: 'absolute', left: 0, top: 0, width: PW, height: 210, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,0))'}} />}
    </AbsoluteFill>
  );
};
void rnd; void SL;
