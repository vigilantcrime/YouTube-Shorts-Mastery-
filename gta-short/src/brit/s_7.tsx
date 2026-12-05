/* No. 7 · The food bank queue (VO 236.1–297.7). Seven settings, seven lights, seven camera moves, each one a rig
   tied to something in the scene:
   skate-lead (hall, frost) · riding the grocer's balance pan (food bank store room) · a stick rattled along railings (street, noon)
   · from inside a pram hood, through the rain cover (pavement, drizzle) · passed hand to hand with the kettle pack (packing line)
   · lit only by the igniter's sparks (bedsit, dark) · riding a mug of tea slid across a trestle table (church hall, dusk). */
import React from 'react';
import {C, E, Obj, Stage, clamp, kf, lerp, lookAt, rnd, seg, spline, v3} from './kit';
import {A} from './timeline';
import {Hall, Light, landing, fallPose, FloorShadow} from './hall';
import {Pile, CARD_IDX, MAIL, SIZE, MailFace} from './mail';
import {EntryBack, TwoSided} from './entry';
import {PC_W, PC_H} from './postal';
import {PlentyFront} from './fronts';
import type {Shot} from './film';

type V = [number, number, number];
const T = {
  a: A('seven', 230) - 6, b: A('twenty years', 230) - 4, c: A("doesn't count", 245) - 4, d: A('queue', 255) - 10,
  e: A('some banks', 268) - 4, f: A('others', 270) - 4, g: A('this is one', 280) - 4,
};
const rel = (start: number, phrase: string, after: number) => A(phrase, after) - start;
/** smooth pseudo-random wobble (sum of sines), amplitude ~1 */
const wob = (f: number, s: number) => (Math.sin(f * 0.071 + s * 1.7) * 0.5 + Math.sin(f * 0.193 + s * 4.1) * 0.3 + Math.sin(f * 0.37 + s * 2.3) * 0.2);

/* ---------- 7A: a frost-bright morning. Three bits of post drop on the pile, then the card lands and skates across the
   envelopes, front up, towards a lens that glides back ahead of it at pile height; it stops and turns over ---------- */
const FROST: Light = {sky: '#DCEBF7', glass: 0.9, patch: 0.5, patchY: 2300, sun: '#F2F7FC', bulb: 0, amb: 0.5, decay: 0.42};
/** hoar frost on a card that has been outside all night: fern-like crystals from the edges, thinning as it melts (op 0..1) */
const RIME = (() => {
  const out: {d: string; w: number; o: number}[] = [];
  for (let k = 0; k < 46; k++) {
    const side = k % 4, u = rnd(k, 71), len = 30 + rnd(k, 72) * 70;
    const [x0, y0, ang] = side === 0 ? [u * PC_W, 0, 90] : side === 1 ? [PC_W, u * PC_H, 180] : side === 2 ? [u * PC_W, PC_H, 270] : [0, u * PC_H, 0];
    const a = ((ang + (rnd(k, 73) - 0.5) * 70) * Math.PI) / 180, dx = Math.cos(a), dy = Math.sin(a);
    let d = `M${x0.toFixed(1)} ${y0.toFixed(1)} l${(dx * len).toFixed(1)} ${(dy * len).toFixed(1)}`;
    for (let b = 1; b <= 4; b++) {
      const t = b / 5, bx = x0 + dx * len * t, by = y0 + dy * len * t, bl = len * 0.32 * (1 - t * 0.6);
      for (const sg of [-1, 1]) { const ba = a + sg * 1.0; d += ` M${bx.toFixed(1)} ${by.toFixed(1)} l${(Math.cos(ba) * bl).toFixed(1)} ${(Math.sin(ba) * bl).toFixed(1)}`; }
    }
    out.push({d, w: 1 + rnd(k, 74) * 1.6, o: 0.5 + rnd(k, 75) * 0.45});
  }
  return out;
})();
const Rime: React.FC<{op: number; f: number}> = ({op, f}) => op <= 0.01 ? null : (
  <svg width={PC_W} height={PC_H} style={{position: 'absolute', inset: 0, opacity: op}}>
    <defs><radialGradient id="rime7" cx="50%" cy="50%" r="72%"><stop offset="0.55" stopColor="#F4FAFF" stopOpacity={0} /><stop offset="1" stopColor="#F4FAFF" stopOpacity={0.85} /></radialGradient></defs>
    <rect width={PC_W} height={PC_H} rx={6} fill="url(#rime7)" />
    <g stroke="#FBFDFF" strokeLinecap="round" fill="none">{RIME.map((r, i) => <path key={i} d={r.d} strokeWidth={r.w} opacity={r.o} />)}</g>
    {Array.from({length: 14}).map((_, i) => {
      const x = rnd(i, 81) < 0.5 ? rnd(i, 82) * 60 + (rnd(i, 83) < 0.5 ? 0 : PC_W - 60) : rnd(i, 84) * PC_W;
      const y = rnd(i, 85) < 0.5 ? rnd(i, 86) * 50 + (rnd(i, 87) < 0.5 ? 0 : PC_H - 50) : rnd(i, 88) * PC_H;
      const tw = Math.max(0, Math.sin(f * 0.21 + i * 2.3));
      return <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} opacity={tw}><path d="M-7 0 L7 0 M0 -7 L0 7" stroke="#FFFFFF" strokeWidth={1.4} /><circle r={2} fill="#FFFFFF" /></g>;
    })}
  </svg>
);
const Falling7: React.FC<{i: number; t: number; L: Light}> = ({i, t, L}) => {
  if (t <= 0) return null;
  const m = MAIL[i], [w, h] = SIZE[m.kind], P = fallPose(t, landing(i), i), dim = 0.28 + L.amb * 0.62;
  return (
    <>
      <FloorShadow x={P.x} y={P.y} z={P.z} w={w} h={h} rot={P.rz} k={clamp(1 - P.z / 4000)} />
      <Obj p={[P.x, P.y, P.z + 4]} r={[P.rx, 0, P.rz]} w={w} h={h} flat>
        <MailFace m={m} />
        <div style={{position: 'absolute', inset: 0, background: `rgba(8,6,4,${(1 - dim).toFixed(3)})`, borderRadius: 4}} />
      </Obj>
    </>
  );
};
/** the card's path: out of the letterbox, down onto the pile, then a long decelerating skate to its resting place */
const skate7 = (f: number) => {
  const R = landing(CARD_IDX[7]);
  const TD: V = [R.x + 70, R.y - 610, R.z + 6];
  if (f < 20) {
    const t = seg(f, 8, 20, E.lin);
    const x = lerp(-200, TD[0], t), y = lerp(-1310, TD[1], E.out(t)), z = lerp(3900, TD[2], E.in(t) * 0.92 + t * 0.08);
    return {p: [x, y, z] as V, rx: lerp(-84, 0, E.out(t)), rz: lerp(-12, -38, t), air: 1 - t};
  }
  const u = seg(f, 20, 58, E.out5);
  const bump = Math.sin(clamp((f - 20) / 38) * Math.PI * 3) * (1 - u) * 5;
  return {p: [lerp(TD[0], R.x, u), lerp(TD[1], R.y, u), lerp(TD[2], R.z + 4, u) + Math.max(0, bump)] as V, rx: 0, rz: lerp(-38, R.rot, E.out(clamp((f - 20) / 40))), air: 0};
};
const A7: Shot['el'] = (f, d) => {
  const L = FROST;
  const R = landing(CARD_IDX[7]);
  const flap = kf(f, [[0, 0], [3, 0.5], [6, 0.24], [9, 0.7], [13, 0.66], [16, 0.08], [19, 0.18], [23, 0]], E.out);
  const fills = [13, 14, 15].map((k, j) => ({k, t: seg(f, -14 + j * 4, 22 + j * 4, E.lin)}));
  const S = skate7(f);
  const flip = seg(f, 61, 79, E.io);
  const titleP = seg(f, 70, 96, E.lin);
  const melt = 1 - seg(f, 22, 150, E.lin) * 0.7;
  /* the lens leads the card: it waits low over the pile, then glides back as the card comes at it, and lets the card catch up */
  const g = seg(f, 17, 66, E.out);
  const from: V = [lerp(-200, -350, g) + wob(f, 3) * 5, lerp(240, 700, g), lerp(560, 640, g) + wob(f, 5) * 3];
  const aim: V = v3([-330, -1150, 40], [R.x + 4, R.y + 24, 14], seg(f, 12, 60, E.io));
  const cam = lookAt(from, aim, {fov: lerp(44, 27, seg(f, 17, 82, E.io)), roll: lerp(-2.4, -0.5, g)});
  const dim = clamp(0.5 - L.amb * 0.8, 0, 0.45);
  return (
    <>
      <Stage cam={cam} bg="#0a0c10">
        <Hall L={L} flap={flap} />
        <Pile n={CARD_IDX[8] + 1} L={L} />
        {fills.map(({k, t}) => <Falling7 key={k} i={k} t={t} L={L} />)}
        {f >= 8 && (
          <>
            <FloorShadow x={S.p[0]} y={S.p[1]} z={S.p[2]} w={PC_W} h={PC_H} rot={S.rz} k={clamp(1.2 - S.p[2] / 4000)} />
            <Obj p={[S.p[0], S.p[1], S.p[2] + 4]} r={[S.rx, 0, S.rz]} w={PC_W} h={PC_H}>
              <TwoSided front={<><PlentyFront /><Rime op={melt} f={f} /></>} back={<><EntryBack e={7} p={titleP} /><Rime op={melt * 0.8} f={f + 40} /></>} flip={flip} dim={dim} gloss={0.35} />
            </Obj>
          </>
        )}
      </Stage>
      {/* a frost-white morning: cold light pouring down off the door glass, a blue cast in the shadows */}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(214,232,248,.20) 0%, rgba(214,232,248,.06) 45%, rgba(0,0,0,0) 70%)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'rgba(70,110,160,.10)', mixBlendMode: 'multiply'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 74% 70% at 50% 52%, rgba(0,0,0,0) 50%, rgba(0,0,0,.46) 100%)'}} />
    </>
  );
};

export const E7_SHOTS: Shot[] = [{id: '7A', at: T.a, el: A7}];
void C; void spline; void rel;
