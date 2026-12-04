/* No. 8 · Working, and still poor (VO 163.4–235.5). Nine settings, nine lights, nine camera moves:
   long-lens creep (hall) · handheld (poster) · boom-over (estate) · push-through (uniforms) · top-down crab (envelopes)
   · hyperlapse (cash machine) · proscenium wrap (shadow play) · snorricam (hi-vis) · fridge POV rack (kitchen). */
import React from 'react';
import {C, E, Obj, Stage, W, H, camP, clamp, kf, lerp, lookAt, mixHex, rnd, seg, spline, Src, tex, v3} from './kit';
import {A} from './timeline';
import {Hall, LIGHT, Light, DOOR, landing, fallPose, FloorShadow} from './hall';
import {Pile, CARD_IDX, MAIL, SIZE, MailFace} from './mail';
import {ArrivingCard} from './entry';
import {WorkFront} from './fronts';
import {Flat, Fibre, LampPost, NightSky} from './paper';
import {PaperPerson} from './props';
import type {Shot} from './film';

type V = [number, number, number];
const T = {
  a: A('number eight', 162) - 6, b: A("we're told", 168) - 4, c: A('research from', 176) - 4, d: A('carers', 187) - 8,
  e: A('and they still', 196) - 4, f: A('payday comes', 200) - 4, g: A('parents skip', 212) - 4, h: A('and because they work', 221) - 4,
  i: A('until the fridge', 230) - 4,
};
const rel = (start: number, phrase: string, after: number) => A(phrase, after) - start;
/** smooth pseudo-random wobble (sum of sines), amplitude ~1 */
const wob = (f: number, s: number) => (Math.sin(f * 0.071 + s * 1.7) * 0.5 + Math.sin(f * 0.193 + s * 4.1) * 0.3 + Math.sin(f * 0.37 + s * 2.3) * 0.2);
const ln = Math.log;
const fovOfMag = (m: number) => (2 * Math.atan(1 / m) * 180) / Math.PI;
const magOfFov = (fov: number) => 1 / Math.tan((fov * Math.PI) / 360);

/* ---------- 8A: evening, the hall bulb on. A wad of post jams through; a long lens high in the far corner creeps,
   snaps onto the falling card, rides it down and creeps in until the back fills the frame ---------- */
const Falling: React.FC<{i: number; t: number; L: Light}> = ({i, t, L}) => {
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
const A8: Shot['el'] = (f, d) => {
  const L = LIGHT.evening;
  const i = CARD_IDX[8], R = landing(i);
  const flap = kf(f, [[0, 0], [4, 0.62], [24, 0.68], [34, 0.62], [40, 0.06], [43, 0.18], [48, 0]], E.out);
  const fills = [8, 9, 10, 11].map((k, j) => ({k, t: seg(f, 6 + j * 5, 6 + j * 5 + 40, E.lin)}));
  const t = seg(f, 21, 78, E.lin);
  const flip = seg(t, 0.56, 0.9, E.io);
  const titleP = seg(f, 68, rel(T.a, 'poor', 166) + 14, E.lin);
  /* the lens: fixed body high in the far corner, focal length does the work */
  const m = Math.exp(spline(f, [[0, ln(magOfFov(50))], [22, ln(magOfFov(44))], [38, ln(magOfFov(12))], [80, ln(magOfFov(9.2))], [d, ln(magOfFov(4.6))]]));
  const P = fallPose(Math.max(0.001, t - 0.05), R, i);
  const onCard = seg(f, 18, 34, E.io), landed = seg(f, 64, 96, E.io);
  const door: V = [-100, -900, 2100];
  const follow: V = [P.x, P.y, P.z];
  const aim = v3(v3(door, follow, onCard), [R.x + 10, R.y, 20], landed);
  const cam = lookAt([900 + wob(f, 1) * 4, 5080, 8910 + wob(f, 2) * 3], aim, {fov: fovOfMag(m)});
  return (
    <>
      <Stage cam={cam} bg="#06070a">
        <Hall L={L} flap={flap} />
        <Pile n={8} L={L} />
        {fills.map(({k, t: tt}) => <Falling key={k} i={k} t={tt} L={L} />)}
        <ArrivingCard e={8} t={t} L={L} front={<WorkFront />} flip={flip} titleP={titleP} />
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 72% 66% at 50% 50%, rgba(0,0,0,0) 48%, rgba(0,0,0,.5) 100%)'}} />
    </>
  );
};

/* ---------- 8B: a fly-posted hoarding under a sodium lamp. Handheld, a passer-by stops to read;
   the slogan's corner lets go and peels back to an older paste-up underneath ---------- */
type P2 = [number, number];
const clipHalf = (poly: P2[], c: P2, dv: P2, s: number, keepGreater: boolean): P2[] => {
  const val = (p: P2) => ((p[0] - c[0]) * dv[0] + (p[1] - c[1]) * dv[1] - s) * (keepGreater ? 1 : -1);
  const out: P2[] = [];
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k], b = poly[(k + 1) % poly.length], va = val(a), vb = val(b);
    if (va >= 0) out.push(a);
    if ((va >= 0) !== (vb >= 0)) { const tt = va / (va - vb); out.push([a[0] + (b[0] - a[0]) * tt, a[1] + (b[1] - a[1]) * tt]); }
  }
  return out;
};
const cssPoly = (pts: P2[]) => (pts.length < 3 ? 'polygon(0 0, 0 0, 0 0)' : `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(', ')})`);
const PW = 2000, PH = 1333;                                   // poster CSS size (world = 1.5x)

/** the poster art: honest = false is the slogan; honest = true is the older paste-up (the ladder stops short) */
const PosterArt: React.FC<{honest?: boolean}> = ({honest}) => {
  const ladderTop = honest ? 700 : 392, rungs = Math.floor((830 - ladderTop) / 38);
  return (
    <svg width={PW} height={PH} viewBox="0 0 1500 1000" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id={`psky${honest ? 1 : 0}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={honest ? '#2B3346' : '#F6B24A'} /><stop offset="1" stopColor={honest ? '#6C6E74' : '#FBE3A0'} />
        </linearGradient>
      </defs>
      <rect width={1500} height={1000} fill={honest ? '#D8D0C0' : '#F3E6C6'} />
      {/* headline band */}
      <rect x={0} y={0} width={1500} height={210} fill={honest ? '#8E5A52' : C.red} />
      {!honest && <text x={750} y={150} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={128} letterSpacing="6" fill="#FBF3DE" transform="translate(750 0) scale(0.86 1) translate(-750 0)">WORK IS THE WAY OUT</text>}
      {/* the picture */}
      <rect x={0} y={210} width={1500} height={640} fill={`url(#psky${honest ? 1 : 0})`} />
      {!honest && <>{Array.from({length: 14}).map((_, k) => { const a0 = Math.PI + (k / 14) * Math.PI, a1 = a0 + Math.PI / 30; return <path key={k} d={`M1130 470 L${1130 + 900 * Math.cos(a0)} ${470 + 900 * Math.sin(a0)} L${1130 + 900 * Math.cos(a1)} ${470 + 900 * Math.sin(a1)}Z`} fill="#FFF3CC" opacity={0.4} />; })}
        <circle cx={1130} cy={470} r={110} fill="#FFF6D6" /></>}
      {honest && <>{Array.from({length: 26}).map((_, k) => <circle key={k} cx={(k * 211) % 1500} cy={240 + ((k * 97) % 190)} r={2.5} fill="#D9DCE4" opacity={0.5} />)}</>}
      {/* ground with the pit */}
      <path d="M0 470 L560 470 L600 500 L860 500 L900 470 L1500 470 L1500 850 L0 850Z" fill={honest ? '#7E7A62' : '#7FA94F'} />
      <path d="M600 500 L860 500 L860 850 L600 850Z" fill={honest ? '#5A5648' : '#2B2A3A'} />
      {honest && <path d="M600 500 L620 500 L620 850 L600 850Z M840 500 L860 500 L860 850 L840 850Z" fill="#3E3B31" />}
      <path d="M600 500 L620 520 L640 505 L665 525 L700 506 L730 522 L770 504 L800 520 L840 506 L860 500" fill="none" stroke={honest ? '#4A473B' : '#4E7A35'} strokeWidth={10} />
      {/* the house in the sun */}
      <g transform="translate(1180 470)"><path d="M-70 0 L0 -70 L70 0Z" fill={honest ? '#6E5A50' : '#9E3B2A'} /><rect x={-60} y={-2} width={120} height={0} /><rect x={-56} y={-2} width={112} height={2} fill="#000" opacity={0.2} /></g>
      <g transform="translate(1180 470)"><rect x={-56} y={-60} width={112} height={60} fill={honest ? '#B8B0A0' : '#F4E8CC'} /><rect x={-12} y={-34} width={24} height={34} fill={honest ? '#55504A' : '#2E6F95'} /><rect x={-44} y={-48} width={20} height={18} fill={honest ? '#8C877C' : '#F2B25C'} /><rect x={24} y={-48} width={20} height={18} fill={honest ? '#8C877C' : '#F2B25C'} /></g>
      {/* the ladder */}
      <rect x={690} y={ladderTop} width={12} height={850 - ladderTop} fill={honest ? '#B08A58' : '#8A5A30'} />
      <rect x={770} y={ladderTop} width={12} height={850 - ladderTop} fill={honest ? '#B08A58' : '#8A5A30'} />
      {Array.from({length: rungs}).map((_, k) => <rect key={k} x={690} y={ladderTop + 18 + k * 38} width={92} height={9} fill={honest ? '#B08A58' : '#8A5A30'} />)}
      {/* the climber: cap, overalls, lunch tin */}
      <g transform={`translate(736 ${honest ? 742 : 436})`} fill={honest ? '#121014' : '#1E2B4A'} stroke={honest ? '#E8DCC0' : 'none'} strokeWidth={honest ? 3 : 0}>
        <circle cx={0} cy={-58} r={17} /><path d="M-18 -70 L16 -76 L22 -66 L-16 -62Z" />
        <path d="M-20 -40 L20 -40 L24 30 L-24 30Z" /><path d="M-20 30 L-8 30 L-10 90 L-24 90Z M8 30 L20 30 L26 90 L12 90Z" />
        <path d="M18 -36 L52 -84 L60 -78 L28 -30Z" /><path d="M-18 -36 L-40 4 L-32 10 L-12 -24Z" />
        <rect x={-46} y={6} width={26} height={18} rx={3} fill={honest ? '#55504A' : '#B8B0A0'} />
      </g>
      {/* strap line */}
      <rect x={0} y={850} width={1500} height={150} fill={honest ? '#CFC6B4' : '#F3E6C6'} />
      {!honest && <text x={750} y={950} textAnchor="middle" fontFamily="Caslon" fontStyle="italic" fontSize={84} fill="#1E2B4A">Get a job and you’ll be fine.</text>}
    </svg>
  );
};
/** paste wrinkles, weather and soot laid over a poster face */
const PosterWear: React.FC<{age: number}> = ({age}) => (
  <>
    <Fibre op={0.5} />
    <div style={{position: 'absolute', inset: 0, background: `repeating-linear-gradient(90deg, rgba(0,0,0,0) 0px, rgba(0,0,0,0) 180px, rgba(0,0,0,${0.05 + age * 0.05}) 184px, rgba(0,0,0,0) 196px)`}} />
    <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 60% 40% at 30% 85%, rgba(60,48,30,${0.12 + age * 0.3}), rgba(0,0,0,0) 70%), radial-gradient(ellipse 40% 30% at 80% 20%, rgba(60,48,30,${age * 0.25}), rgba(0,0,0,0) 70%)`}} />
  </>
);
/** the peeling poster. peel: distance the fold has travelled (CSS px) from the bottom-left corner; lift: fold angle (deg) */
const PeelPoster: React.FC<{peel: number; lift: number}> = ({peel, lift}) => {
  const rect: P2[] = [[0, 0], [PW, 0], [PW, PH], [0, PH]];
  const c: P2 = [0, PH], dl = Math.hypot(PW, PH), dv: P2 = [PW / dl, -PH / dl];
  const stay = clipHalf(rect, c, dv, peel, true), flapP = clipHalf(rect, c, dv, peel, false);
  const o: P2 = [c[0] + dv[0] * peel, c[1] + dv[1] * peel], u: P2 = [-dv[1], dv[0]];
  const th = lift, cs = Math.cos((th * Math.PI) / 180);
  const mirror = flapP.map(([x, y]) => [PW - x, y] as P2);
  const shadowW = 260 * Math.sin((Math.min(th, 120) * Math.PI) / 180);
  return (
    <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d'}}>
      {/* the older paste-up underneath; the lifted flap's shadow lies along the fold on it */}
      <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
        <PosterArt honest />
        <PosterWear age={1} />
        {peel > 2 && shadowW > 4 && <div style={{position: 'absolute', left: o[0] - 2500, top: o[1], width: 5000, height: shadowW, transformOrigin: '2500px 0px',
          transform: `rotate(${(Math.atan2(u[1], u[0]) * 180) / Math.PI}deg)`, background: 'linear-gradient(180deg, rgba(0,0,0,.55), rgba(0,0,0,.2) 40%, rgba(0,0,0,0))'}} />}
      </div>
      {/* what is still stuck down */}
      <div style={{position: 'absolute', inset: 0, clipPath: cssPoly(stay), transform: 'translateZ(1px)'}}>
        <PosterArt />
        <PosterWear age={0.3} />
      </div>
      {/* the flap, folding back over itself about the fold line */}
      {peel > 2 && (
        <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transformOrigin: `${o[0]}px ${o[1]}px`, transform: `translateZ(2px) rotate3d(${u[0]}, ${u[1]}, 0, ${th}deg)`}}>
          <div style={{position: 'absolute', inset: 0, clipPath: cssPoly(flapP), backfaceVisibility: 'hidden'}}>
            <PosterArt />
            <PosterWear age={0.3} />
            <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${(0.12 + 0.3 * (1 - Math.abs(cs))).toFixed(3)})`}} />
          </div>
          <div style={{position: 'absolute', inset: 0, clipPath: cssPoly(mirror), backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', background: '#EDE6D6'}}>
            <div style={{position: 'absolute', inset: 0, transform: 'scaleX(-1)', opacity: 0.16, filter: 'grayscale(1)'}}><PosterArt /></div>
            <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(115deg, rgba(150,130,90,.0) 0px, rgba(150,130,90,.0) 60px, rgba(150,130,90,.22) 70px, rgba(150,130,90,0) 90px)'}} />
            <Fibre op={0.6} />
            <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${(0.1 + 0.25 * Math.max(0, cs + 0.3)).toFixed(3)})`}} />
          </div>
        </div>
      )}
    </div>
  );
};
const B8: Shot['el'] = (f, d) => {
  const kBut = rel(T.b, 'but the reality', 173);
  const lift = kf(f, [[0, 14], [kBut - 14, 18], [kBut + 4, 70], [kBut + 40, 150], [d, 164]], E.io);
  const peel = kf(f, [[0, 70], [kBut - 14, 80], [kBut + 52, 1520], [d, 1640]], E.io);
  /* a passer-by: walks up, stops, reads top to bottom, then leans in to the tear */
  const walk = seg(f, 0, 120, E.out), lean = seg(f, kBut - 4, kBut + 50, E.io);
  const base: V = v3(v3([-1650, 4300, 1500], [-760, 3250, 1520], walk), [-420, 2450, 1380], lean);
  const step = (1 - seg(f, 100, 130)) * Math.abs(Math.sin(f * 0.21)) * 14;
  const from: V = [base[0] + wob(f, 3) * 14, base[1] + wob(f, 5) * 10, base[2] + wob(f, 7) * 10 + step];
  const read = seg(f, 20, 120, E.io);
  const aimRead: V = v3([-150, 0, 2420], [60, 0, 1240], read);
  const aim = v3(aimRead, [-560, 0, 1430], lean);
  const cam = lookAt(from, [aim[0] + wob(f, 11) * 9, aim[1], aim[2] + wob(f, 13) * 8], {fov: 40, roll: wob(f, 17) * 0.7 - 1});
  return (
    <>
      <Stage cam={cam} bg="#0b0906">
        {/* brick wall and pavement */}
        <Obj p={[0, -6, 3000]} r={[-90, 0, 0]} w={10000 / 4} h={6000 / 4} s={4} flat>
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('brick.png')})`, backgroundSize: '160px 160px', filter: 'brightness(.5) sepia(.4)'}} />
          {/* torn remnants of older paste-ups around the hoarding */}
          {[[690, 404, 120, 190, '#2A2A2A', -3], [1640, 380, 140, 120, '#3D7BB8', 4], [700, 1060, 160, 70, '#E8C547', 2], [1690, 980, 90, 160, '#B3121F', -5]].map(([x, y, w, h, col, r], k) => (
            <div key={k} style={{position: 'absolute', left: x as number, top: y as number, width: w as number, height: h as number, background: col as string, transform: `rotate(${r}deg)`, opacity: 0.85,
              clipPath: 'polygon(0 6%, 12% 0, 30% 8%, 52% 1%, 70% 9%, 100% 3%, 96% 30%, 100% 58%, 93% 100%, 66% 93%, 40% 100%, 18% 92%, 0 100%, 5% 60%)'}} />
          ))}
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 55% 75% at 82% 22%, rgba(255,150,60,.42) 0%, rgba(232,137,42,.16) 38%, rgba(0,0,0,.55) 85%)'}} />
        </Obj>
        <Obj p={[0, 3000, 0]} w={10000 / 4} h={6000 / 4} s={4} flat>
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('slabs.png')})`, backgroundSize: '220px 220px', filter: 'brightness(.42) sepia(.5)'}} />
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 40% 40% at 80% 25%, rgba(255,150,60,.35), rgba(0,0,0,.5) 80%)'}} />
        </Obj>
        {/* the poster: 3000 x 2000 world, bottom edge 700 above the pavement */}
        <Obj p={[-200, 0, 1700]} r={[-90, 0, 0]} w={PW} h={PH} s={1.5}>
          <PeelPoster peel={peel} lift={lift} />
        </Obj>
        <Flat x={2500} y={1500} w={260 * 2.3} h={2400 * 2.3} q={2.3}><LampPost on={1} /></Flat>
      </Stage>
      {/* sodium cast over the whole frame, and a street-level vignette */}
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 80% at 80% 20%, rgba(255,140,40,.16), rgba(0,0,0,0) 60%)', mixBlendMode: 'screen'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 62% at 52% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.55) 100%)'}} />
    </>
  );
};

/* ---------- 8C: an estate at night through a ball-court fence. The camera booms up and over the top rail;
   the block's 60 windows become working-age adults in poverty, and two in every three light up with a uniform ---------- */
const COLS = 6, FLOORS = 10;
/** per floor, in each run of three flats one stays dark: exactly two in three, spread evenly */
const darkOf = (r: number, g: number) => Math.floor(rnd(r * 2 + g, 82) * 3);
const isWork = (r: number, c: number) => (c % 3) !== darkOf(r, Math.floor(c / 3));
/** a uniform on a hook seen through a lit window: 0 hi-vis vest, 1 carer's tunic, 2 shop fleece */
const VestIcon: React.FC<{x: number; y: number; s: number; op: number; v: number}> = ({x, y, s, op, v}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} opacity={op}>
    <path d="M0 -34 L0 -27" stroke="#3A3A3A" strokeWidth={3} />
    {v === 0 && <>
      <path d="M-14 -26 Q0 -34 14 -26 L20 -22 L18 30 L-18 30 L-20 -22Z" fill="#E6EE3A" />
      <path d="M-6 -27 L0 -10 L6 -27" fill="#1A1A1A" opacity={0.35} />
      <rect x={-18} y={4} width={36} height={5} fill="#D8DCE0" /><rect x={-18} y={16} width={36} height={5} fill="#D8DCE0" />
    </>}
    {v === 1 && <>
      <path d="M-15 -26 Q0 -32 15 -26 L25 -13 L18 -8 L16 30 L-16 30 L-18 -8 L-25 -13Z" fill="#9A8ED0" />
      <path d="M-7 -27 L0 -15 L7 -27" fill="none" stroke="#F4F1F8" strokeWidth={2.6} />
      <rect x={4} y={-5} width={9} height={5} fill="#F4F1F8" />
    </>}
    {v === 2 && <>
      <path d="M-16 -26 Q0 -32 16 -26 L25 -13 L21 30 L-21 30 L-25 -13Z" fill="#2F7A55" />
      <path d="M0 -26 L0 30" stroke="#1F4A36" strokeWidth={2} />
      <rect x={-14} y={-8} width={11} height={6} fill="#E9C43A" />
    </>}
  </g>
);
const Tower: React.FC<{p0: number; p1: number[]; f: number}> = ({p0, p1, f}) => {
  /* CSS units = world / 4: 1500 x 2350 */
  const bay = 1300 / 6, fl = 190, top = 100, x0 = 100;
  const wins: React.ReactNode[] = [];
  for (let r = 0; r < FLOORS; r++) for (let c = 0; c < COLS; c++) {
    const k = r * COLS + c, x = x0 + c * bay + 32, y = top + r * fl + 40, w = bay - 64, h = 112;
    const n0 = rnd(k, 83), normal = n0 < 0.5 ? '#E9A852' : n0 < 0.65 ? '#6F93D8' : '#1A2132';
    const work = isWork(r, c), lit = work ? p1[k] : 0;
    const base = mixHex(normal, '#2A3346', p0);
    const col = lit > 0 ? mixHex(base, '#F4B862', lit) : base;
    const flick = n0 > 0.5 && n0 < 0.65 && p0 < 0.5 ? 0.85 + 0.15 * Math.sin(f * 0.9 + k) : 1;
    wins.push(
      <g key={k}>
        <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} fill="#1E232B" />
        <rect x={x} y={y} width={w} height={h} fill={col} opacity={flick} />
        {lit > 0 && <VestIcon x={x + w * 0.3} y={y + h * 0.58} s={1.15} op={lit} v={Math.floor(rnd(k, 92) * 3)} />}
        {lit > 0 && <rect x={x} y={y} width={w} height={h} fill="url(#winglow)" opacity={lit * 0.6} />}
        <rect x={x + w / 2 - 2} y={y} width={4} height={h} fill="#1E232B" />
      </g>,
    );
  }
  return (
    <svg width={1500} height={2350} viewBox="0 0 1500 2350" style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="towerfacade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3E4652" /><stop offset="1" stopColor="#5A5E62" /></linearGradient>
        <radialGradient id="winglow" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stopColor="#FFE6B0" stopOpacity="0.7" /><stop offset="1" stopColor="#FFE6B0" stopOpacity="0" /></radialGradient>
      </defs>
      {/* roof plant room, aerials */}
      <rect x={560} y={20} width={300} height={90} fill="#2C323A" />
      <path d="M1100 100 V20 M1080 40 H1120 M1090 60 H1110" stroke="#2C323A" strokeWidth={5} />
      <rect x={60} y={100} width={1380} height={2250} fill="url(#towerfacade)" />
      {/* concrete spandrels and the lit stair column */}
      {Array.from({length: FLOORS + 1}).map((_, r) => <rect key={r} x={60} y={top + r * fl + 168} width={1380} height={22} fill="#6A6E70" opacity={0.7} />)}
      <rect x={1400} y={120} width={40} height={2230} fill="#8FA6B8" opacity={0.35} />
      {wins}
      {/* ground floor: entrance canopy, bin store, a lit lobby */}
      <rect x={60} y={top + FLOORS * fl + 20} width={1380} height={330} fill="#2A2E34" />
      <rect x={640} y={top + FLOORS * fl + 120} width={220} height={230} fill="#C8D8E0" opacity={0.75} />
      <rect x={600} y={top + FLOORS * fl + 96} width={300} height={26} fill="#1A1E24" />
      <rect x={180} y={top + FLOORS * fl + 200} width={260} height={150} fill="#3A4048" />
    </svg>
  );
};
const Mesh: React.FC<{w: number; h: number}> = ({w, h}) => (
  <svg width={w} height={h} style={{position: 'absolute', inset: 0}}>
    <defs>
      <pattern id="chainlink" width={37} height={37} patternUnits="userSpaceOnUse">
        <path d="M0 0 L37 37 M37 0 L0 37" stroke="#56645A" strokeWidth={2.4} />
        <path d="M0 0 L37 37" stroke="#8C9A8E" strokeWidth={0.8} opacity={0.6} />
      </pattern>
    </defs>
    <rect width={w} height={h} fill="url(#chainlink)" />
    {Array.from({length: Math.ceil(w / 1000) + 1}).map((_, k) => <rect key={k} x={k * 1000 - 14} y={0} width={28} height={h} fill="#1F3A2C" />)}
    <rect x={0} y={0} width={w} height={26} fill="#24432F" />
    <rect x={0} y={h - 20} width={w} height={20} fill="#1F3A2C" />
  </svg>
);
const C8: Shot['el'] = (f, d) => {
  const kPov = rel(T.c, 'most people living', 180), kWorks = rel(T.c, 'someone works', 184);
  const p0 = seg(f, kPov - 6, kPov + 14, E.io);
  const order = Array.from({length: COLS * FLOORS}, (_, k) => k).filter((k) => isWork(Math.floor(k / COLS), k % COLS)).sort((a, b) => rnd(a, 84) - rnd(b, 84));
  const p1: number[] = new Array(COLS * FLOORS).fill(0);
  order.forEach((k, j) => { p1[k] = seg(f, kWorks - 6 + j * 0.7, kWorks + 2 + j * 0.7, E.out); });
  const camY = spline(f, [[0, 2050], [110, 1380], [205, 650], [d, 150]]);
  const camZ = spline(f, [[0, 850], [110, 3350], [205, 4350], [d, 4900]]);
  const camX = spline(f, [[0, 900], [d, 380]]);
  const cam = lookAt([camX, camY, camZ], [-2100, -9000, spline(f, [[0, 4700], [205, 5200], [d, 5350]])], {fov: 44});
  const lab = seg(f, kPov - 4, kPov + 10), big = seg(f, kWorks - 2, kWorks + 12), sub = seg(f, kWorks + 8, kWorks + 22);
  return (
    <>
      <Stage cam={cam} bg="#070A12">
        <Obj p={[0, -14000, 6000]} r={[-90, 0, 0]} w={2500} h={1250} s={16} flat>
          <NightSky w={2500} h={1250} top="#04060C" bottom="#26304A" />
          <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: '30%', background: 'linear-gradient(0deg, rgba(200,120,60,.35), rgba(0,0,0,0))'}} />
        </Obj>
        {/* low-rise silhouettes either side of the block */}
        <Obj p={[-9000, -10500, 1600]} r={[-90, 0, 0]} w={1500} h={400} s={8} flat><div style={{position: 'absolute', inset: 0, background: '#0C1018', clipPath: 'polygon(0 100%, 0 40%, 8% 40%, 12% 20%, 16% 40%, 30% 40%, 30% 10%, 42% 10%, 42% 50%, 60% 50%, 64% 30%, 68% 50%, 100% 50%, 100% 100%)'}} /></Obj>
        <Obj p={[9500, -11000, 1600]} r={[-90, 0, 0]} w={1500} h={400} s={8} flat><div style={{position: 'absolute', inset: 0, background: '#0C1018', clipPath: 'polygon(0 100%, 0 30%, 20% 30%, 20% 5%, 34% 5%, 34% 45%, 58% 45%, 62% 25%, 66% 45%, 100% 45%, 100% 100%)'}} /></Obj>
        <Obj p={[0, -9000, 4700]} r={[-90, 0, 0]} w={1500} h={2350} s={4} flat><Tower p0={p0} p1={p1} f={f} /></Obj>
        {/* grass, path, ball court */}
        <Obj p={[0, -3900, 0]} w={4000} h={2600} s={5} flat>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #121A14 0%, #18241A 60%, #1C2A1E 100%)'}} />
          <div style={{position: 'absolute', left: '44%', width: '9%', top: 0, bottom: 0, background: '#2A2E33', transform: 'skewX(-8deg)'}} />
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 18% 22% at 30% 28%, rgba(200,220,255,.18), rgba(0,0,0,0)), radial-gradient(ellipse 18% 22% at 74% 24%, rgba(200,220,255,.18), rgba(0,0,0,0))'}} />
        </Obj>
        <Obj p={[0, 2600, 0]} w={2400} h={800} s={5} flat>
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('tarmac.png')})`, backgroundSize: '200px 200px', filter: 'brightness(.35)'}} />
          <div style={{position: 'absolute', left: '10%', right: '10%', top: '40%', height: 3, background: 'rgba(240,240,230,.5)'}} />
        </Obj>
        {/* LED column lamps along the path */}
        {[[1800, -5600]].map(([x, y], k) => (
          <Flat key={k} x={x} y={y} w={1800} h={5200} q={4}>
            <div style={{position: 'absolute', left: 215, width: 20, top: 40, bottom: 0, background: '#1A1E24'}} />
            <div style={{position: 'absolute', left: 190, width: 70, top: 20, height: 26, borderRadius: 6, background: '#E8F0FF', boxShadow: '0 0 40px 18px rgba(200,220,255,.45)'}} />
          </Flat>
        ))}
        {/* the fence: 9000 wide, 3000 high, at y = 1200 */}
        <Obj p={[0, 1200, 1500]} r={[-90, 0, 0]} w={3000} h={1000} s={3} flat><Mesh w={3000} h={1000} /></Obj>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 70% at 55% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.5) 100%)'}} />
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 900, background: 'linear-gradient(90deg, rgba(3,5,10,.72), rgba(3,5,10,.4) 60%, rgba(3,5,10,0))', opacity: Math.max(lab, big)}} />
      <div style={{position: 'absolute', left: 110, top: 300, width: 720, color: '#F2ECDF'}}>
        <div style={{fontFamily: 'Sans', fontWeight: 700, fontSize: 22, letterSpacing: '0.16em', opacity: lab, transform: `translateY(${(1 - lab) * 10}px)`}}>WORKING-AGE ADULTS IN POVERTY</div>
        <div style={{height: 2, width: 420 * lab, background: 'rgba(242,236,223,.6)', margin: '18px 0 26px'}} />
        <div style={{opacity: big, transform: `translateY(${(1 - E.out(big)) * 16}px)`}}>
          <span style={{fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 54, color: 'rgba(242,236,223,.85)'}}>around </span>
          <span style={{fontFamily: 'CaslonD', fontSize: 150, lineHeight: 1, color: C.amber}}>2 in 3</span>
        </div>
        <div style={{fontFamily: 'Caslon', fontSize: 44, lineHeight: 1.18, marginTop: 14, opacity: sub, transform: `translateY(${(1 - E.out(sub)) * 12}px)`}}>live in a household<br />where someone works.</div>
        <div style={{fontFamily: 'Sans', fontSize: 26, letterSpacing: '0.06em', marginTop: 22, color: 'rgba(242,236,223,.8)', opacity: sub}}>That is 5.4 million people.</div>
      </div>
      <Src text="Joseph Rowntree Foundation, UK Poverty 2026 (2023/24 data)" op={seg(f, 14, 30)} />
    </>
  );
};

/* ---------- 8D: before dawn. Four work uniforms hang one behind another; each swivels on its hanger as the
   camera pushes through to the next. At the window a finger adds a tally mark to the condensation for every
   morning, faster and faster, until the glass is full ---------- */
const GARM = [
  {tag: 'carer', body: '#8F86C6', trim: '#F4F1F8'},
  {tag: 'cleaner', body: '#2C3E66', trim: '#C9D3E6'},
  {tag: 'delivery\ndriver', body: '#DDE83A', trim: '#C8CCD0'},
  {tag: 'shop\nworker', body: '#2F6B4F', trim: '#E9C43A'},
];
const GY = [0, -2000, -4000, -6000];
const GS = 1.3;                                  // garment scale: 845 x 1235 world
const RAIL_Z = 4000, GZ = RAIL_Z - (950 * GS) / 2;
const WIN_Y = -8500, WIN_Z = 3400;
const SW0 = [20, 50, 95, 140];                   // swivel start per garment (rel 8D)
const swivel = (f: number, k: number) =>
  (k % 2 === 0 ? 1 : -1) * kf(f, [[SW0[k], 0], [SW0[k] + 9, 97], [SW0[k] + 14, 86], [SW0[k] + 19, 92], [SW0[k] + 25, 90]]);
const BODY = [
  'M150 90 Q325 60 500 90 L600 210 L540 260 L505 225 L510 880 L140 880 L145 225 L110 260 L50 210Z',
  'M170 90 Q325 60 480 90 L520 240 L510 880 L140 880 L130 240Z',
  'M150 90 Q325 60 500 90 L610 230 L560 600 L515 590 L512 880 L138 880 L135 590 L90 600 L40 230Z',
  'M150 90 Q325 60 500 90 L600 230 L580 880 L510 880 L505 300 L500 880 L150 880 L145 300 L140 880 L70 880 L50 230Z',
];
const Garment: React.FC<{k: number; shade?: number; uid?: string}> = ({k, shade = 0.3, uid = 'f'}) => {
  const g = GARM[k], lines = g.tag.split('\n'), two = lines.length > 1, gid = `gsh${k}${uid}`;
  return (
    <svg width={650} height={950} viewBox="0 0 650 950" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs><linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFD696" stopOpacity="0.16" /><stop offset="0.6" stopColor="#000000" stopOpacity={shade} /><stop offset="1" stopColor="#0A1432" stopOpacity="0.45" /></linearGradient></defs>
      <path d="M325 0 C325 -40 365 -40 365 -14 C365 6 340 10 332 26" fill="none" stroke="#B8BCC2" strokeWidth={8} />
      <path d="M90 92 Q325 18 560 92" fill="none" stroke="#8A5A30" strokeWidth={22} strokeLinecap="round" />
      {k === 0 && <>
        <path d="M150 90 Q325 60 500 90 L600 210 L540 260 L505 225 L510 880 L140 880 L145 225 L110 260 L50 210Z" fill={g.body} />
        <path d="M270 80 L325 170 L380 80" fill="none" stroke={g.trim} strokeWidth={14} />
        <path d="M150 90 L50 210 M500 90 L600 210" stroke={g.trim} strokeWidth={10} />
        <rect x={200} y={500} width={110} height={130} fill="none" stroke={g.trim} strokeWidth={8} /><rect x={350} y={500} width={110} height={130} fill="none" stroke={g.trim} strokeWidth={8} />
        <circle cx={410} cy={300} r={34} fill="#F7F4EC" stroke="#9A8F70" strokeWidth={6} /><path d="M410 300 L410 280 M410 300 L424 306" stroke="#333" strokeWidth={4} /><path d="M410 266 Q420 240 400 228" fill="none" stroke="#B8A060" strokeWidth={4} />
        <rect x={200} y={262} width={130} height={46} rx={6} fill="#FFFFFF" /><text x={265} y={293} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={24} fill="#3A3570">CARER</text>
      </>}
      {k === 1 && <>
        <path d="M170 90 Q325 60 480 90 L520 240 L510 880 L140 880 L130 240Z" fill={g.body} />
        <path d="M250 84 Q325 190 400 84" fill="#1B2742" />
        <path d="M130 520 L60 540 M520 520 L590 540" stroke={g.trim} strokeWidth={10} strokeLinecap="round" />
        <rect x={190} y={560} width={270} height={180} rx={10} fill="#22335A" stroke={g.trim} strokeWidth={6} />
        <rect x={360} y={430} width={52} height={150} rx={10} fill="#4AA0D8" /><rect x={372} y={400} width={28} height={36} fill="#E8EEF2" /><path d="M400 404 L430 396 L430 412Z" fill="#E8EEF2" />
        <path d="M220 560 Q240 500 270 560 Q290 520 310 560Z" fill="#F2C94C" />
        <rect x={190} y={262} width={150} height={46} rx={6} fill="#FFFFFF" /><text x={265} y={293} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={24} fill="#22335A">CLEANER</text>
      </>}
      {k === 2 && <>
        <path d="M150 90 Q325 60 500 90 L610 230 L560 600 L515 590 L512 880 L138 880 L135 590 L90 600 L40 230Z" fill={g.body} />
        <rect x={138} y={520} width={374} height={44} fill={g.trim} /><rect x={138} y={640} width={374} height={44} fill={g.trim} />
        <path d="M205 96 L205 520 M445 96 L445 520" stroke={g.trim} strokeWidth={40} />
        <path d="M325 80 L325 880" stroke="#9AA02A" strokeWidth={6} />
        <rect x={380} y={330} width={70} height={120} rx={10} fill="#202428" /><rect x={392} y={344} width={46} height={50} fill="#5E8FBF" />
        <rect x={190} y={300} width={120} height={46} rx={6} fill="#FFFFFF" /><text x={250} y={331} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={24} fill="#333">DRIVER</text>
      </>}
      {k === 3 && <>
        <path d="M150 90 Q325 60 500 90 L600 230 L580 880 L510 880 L505 300 L500 880 L150 880 L145 300 L140 880 L70 880 L50 230Z" fill={g.body} />
        <path d="M325 86 L325 880" stroke="#1F4A36" strokeWidth={8} /><rect x={318} y={86} width={14} height={40} fill="#D8D8D8" />
        <path d="M260 84 Q325 40 390 84 L380 120 Q325 90 270 120Z" fill="#26573F" />
        <path d="M250 110 L300 380 M400 110 L350 380" stroke="#C4122F" strokeWidth={8} /><rect x={290} y={380} width={70} height={46} rx={6} fill="#F7F4EC" />
        <rect x={380} y={250} width={150} height={60} rx={8} fill={g.trim} /><text x={455} y={278} textAnchor="middle" fontFamily="Hand" fontWeight={700} fontSize={26} fill="#1F3A2C">Happy to</text><text x={455} y={302} textAnchor="middle" fontFamily="Hand" fontWeight={700} fontSize={26} fill="#1F3A2C">help!</text>
      </>}
      <path d={BODY[k]} fill={`url(#${gid})`} />
      {/* the swing tag on the hook */}
      <g transform="translate(372 22) rotate(12)">
        <path d="M0 0 L40 56" stroke="#C8B48A" strokeWidth={3} />
        <rect x={14} y={50} width={236} height={two ? 132 : 90} rx={8} fill="#E3CFA0" stroke="#A88E5C" strokeWidth={3} />
        <circle cx={36} cy={70} r={7} fill="#5A4A30" />
        {lines.map((ln, j) => <text key={j} x={140} y={two ? 106 + j * 48 : 112} textAnchor="middle" fontFamily="Hand" fontWeight={700} fontSize={46} fill="#2A2418">{ln}</text>)}
      </g>
    </svg>
  );
};

/* the window: two panes, fogged with condensation; tally marks wiped through it reveal the street */
const PANE = [[50, 50], [510, 50]] as const, PW8 = 440, PH8 = 760;
type Mark = {x1: number; y1: number; x2: number; y2: number; s: number; e: number; drip: number};
const N_MARKS = 120;
const MARKS: Mark[] = (() => {
  const out: Mark[] = [], first = [174, 186, 196, 205, 213];
  for (let i = 0; i < N_MARKS; i++) {
    const g = Math.floor(i / 5), j = i % 5, pane = g < 12 ? 0 : 1, gi = g % 12, row = Math.floor(gi / 3), col = gi % 3;
    const x0 = PANE[pane][0] + 26 + col * 140, y0 = PANE[pane][1] + 30 + row * 150;
    const jx = (rnd(i, 87) - 0.5) * 6, jy = (rnd(i, 88) - 0.5) * 10, ja = 3 + (rnd(i, 89) - 0.5) * 4;
    const m = j < 4
      ? {x1: x0 + 14 + j * 27 + jx, y1: y0 + 4 + jy, x2: x0 + 14 + j * 27 + jx + ja, y2: y0 + 112 + jy * 0.6}
      : {x1: x0 - 4 + jx, y1: y0 + 96 + jy, x2: x0 + 106 + jx, y2: y0 + 16 + jy};
    let st: number, dur: number;
    if (i < 5) { st = first[i]; dur = 7; } else {
      const v = (i - 4) / (N_MARKS - 5); st = 213 + 73 * Math.sqrt(v);
      const v2 = (i - 3) / (N_MARKS - 5); dur = clamp((213 + 73 * Math.sqrt(v2) - st) * 1.4, 1.2, 6);
    }
    out.push({...m, s: st, e: st + dur, drip: rnd(i, 90) < 0.3 ? 40 + rnd(i, 91) * 90 : 0});
  }
  return out;
})();
const DROPS = Array.from({length: 320}, (_, i) => {
  const pane = i % 2;
  return {x: PANE[pane][0] + rnd(i, 93) * PW8, y: PANE[pane][1] + Math.pow(rnd(i, 94), 0.7) * PH8, r: 1.2 + rnd(i, 95) * 3.2};
});
const Street: React.FC<{dawn: number; f: number}> = ({dawn, f}) => {
  const top = mixHex('#08101F', '#26385E', dawn), mid = mixHex('#1B2A4C', '#4E5F86', dawn), low = mixHex('#3A4260', '#8E8AA8', dawn);
  const lit = [[150, 752, 200], [300, 744, 228], [640, 756, 236], [820, 748, 262], [430, 764, 252]];
  return (
    <g>
      <defs>
        <linearGradient id="sky8d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="0.8" stopColor={mid} /><stop offset="1" stopColor={low} /></linearGradient>
        <radialGradient id="sod8d" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#FFB05A" stopOpacity="0.75" /><stop offset="1" stopColor="#FFB05A" stopOpacity="0" /></radialGradient>
      </defs>
      <rect x={50} y={50} width={900} height={760} fill="url(#sky8d)" />
      {Array.from({length: 18}).map((_, i) => <circle key={i} cx={60 + rnd(i, 96) * 880} cy={60 + rnd(i, 97) * 300} r={1.3 + rnd(i, 98) * 1.4} fill="#E8EEFF" opacity={(1 - dawn) * 0.7} />)}
      {/* the terrace opposite: roofs, chimney pots, a few early lights */}
      <path d="M50 810 L50 728 L120 700 L190 728 L190 722 L270 688 L350 722 L350 728 L420 700 L500 728 L500 718 L580 688 L660 718 L660 728 L740 700 L820 728 L820 722 L890 692 L950 720 L950 810Z" fill="#0A0E18" />
      {[[104, 676], [252, 664], [404, 676], [562, 664], [722, 676], [872, 668]].map(([x, y], i) => <g key={i}><rect x={x} y={y + 14} width={30} height={34} fill="#0A0E18" /><rect x={x + 4} y={y} width={9} height={18} fill="#0A0E18" /><rect x={x + 17} y={y + 4} width={9} height={14} fill="#0A0E18" /></g>)}
      {lit.map(([x, y, on], i) => <rect key={i} x={x} y={y} width={34} height={42} fill="#F2B566" opacity={seg(f, on, on + 3)} />)}
      <circle cx={140} cy={780} r={160} fill="url(#sod8d)" opacity={1 - dawn * 0.6} />
    </g>
  );
};
const TallyWindow: React.FC<{f: number; dawn: number}> = ({f, dawn}) => (
  <svg width={1000} height={860} viewBox="0 0 1000 860" style={{position: 'absolute', inset: 0}}>
    <defs>
      <filter id="fogblur8d" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="7" /></filter>
      <linearGradient id="fog8d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#C6D0E0" stopOpacity="0.58" /><stop offset="1" stopColor="#D2DAE6" stopOpacity="0.8" /></linearGradient>
      <mask id="wipe8d" maskUnits="userSpaceOnUse" x={0} y={0} width={1000} height={860}>
        <rect x={0} y={0} width={1000} height={860} fill="#FFFFFF" />
        {MARKS.map((m, i) => {
          const p = seg(f, m.s, m.e, E.lin);
          if (p <= 0) return null;
          const L = Math.hypot(m.x2 - m.x1, m.y2 - m.y1), dl = m.drip * seg(f, m.e, m.e + 26, E.out);
          const by = Math.max(m.y1, m.y2), bx = m.y2 >= m.y1 ? m.x2 : m.x1;
          return (
            <g key={i}>
              <line x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke="#7A7A7A" strokeWidth={19} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} />
              <line x1={m.x1} y1={m.y1} x2={m.x2} y2={m.y2} stroke="#000000" strokeWidth={12} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - p)} />
              {dl > 0 && <line x1={bx} y1={by} x2={bx + 1} y2={by + dl} stroke="#000000" strokeWidth={4} strokeLinecap="round" />}
            </g>
          );
        })}
      </mask>
    </defs>
    <Street dawn={dawn} f={f} />
    <g mask="url(#wipe8d)">
      <g filter="url(#fogblur8d)"><Street dawn={dawn} f={f} /></g>
      <rect x={50} y={50} width={900} height={760} fill="url(#fog8d)" />
      {DROPS.map((q, i) => <g key={i}><circle cx={q.x + 0.8} cy={q.y + 1} r={q.r} fill="rgba(40,50,70,.28)" /><circle cx={q.x} cy={q.y} r={q.r} fill="rgba(255,255,255,.42)" /></g>)}
    </g>
    {/* drip heads */}
    {MARKS.map((m, i) => {
      const dl = m.drip * seg(f, m.e, m.e + 26, E.out);
      if (dl <= 0) return null;
      const by = Math.max(m.y1, m.y2), bx = m.y2 >= m.y1 ? m.x2 : m.x1;
      return <circle key={i} cx={bx + 1} cy={by + dl + 3} r={4} fill="rgba(235,242,250,.55)" stroke="rgba(30,40,60,.35)" strokeWidth={1.2} />;
    })}
    {/* frame: painted timber, mullion, sill */}
    <path d="M0 0 H1000 V860 H0Z M50 50 V810 H490 V50Z M510 50 V810 H950 V50Z" fill="#D9D4C8" fillRule="evenodd" />
    <rect x={0} y={0} width={1000} height={860} fill="none" stroke="#A8A294" strokeWidth={6} />
    <rect x={44} y={44} width={452} height={772} fill="none" stroke="#B4AE9F" strokeWidth={4} /><rect x={504} y={44} width={452} height={772} fill="none" stroke="#B4AE9F" strokeWidth={4} />
    <rect x={0} y={0} width={1000} height={860} fill="#0A1024" opacity={0.42 - dawn * 0.12} style={{mixBlendMode: 'multiply'}} />
  </svg>
);
const D8: Shot['el'] = (f, d) => {
  const camY = spline(f, [[0, 1700], [14, 1520], [22, 1500], [40, -500], [52, -520], [68, -2500], [96, -2530], [112, -4500], [142, -4530], [178, -6700], [d, -6880]]);
  const camX = spline(f, [[0, -40], [22, 0], [31, 260], [40, 0], [60, -260], [68, 0], [104, 260], [112, 0], [160, -260], [178, 0], [d, 110]]);
  const toWin = seg(f, 142, 176, E.io);
  const aim: V = [lerp(camX * 0.25, lerp(0, 170, seg(f, 190, d, E.io)), toWin), lerp(camY - 1500, WIN_Y, toWin), lerp(GZ + 30, WIN_Z, toWin)];
  const cam = lookAt([camX, camY, 3330 + wob(f, 23) * 6], aim, {fov: 54, roll: wob(f, 21) * 0.6});
  const dawn = seg(f, 170, d, E.io);
  return (
    <>
      <Stage cam={cam} bg="#05070C">
        {/* end wall, curtains, window */}
        <Obj p={[0, WIN_Y, WIN_Z]} r={[-90, 0, 0]} w={2000} h={1400} s={20} flat>
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('wallpaper.png')})`, backgroundSize: '30px 30px', filter: 'brightness(.2) hue-rotate(180deg)'}} />
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 7% 9% at 50% 50%, rgba(70,100,170,.22), rgba(0,0,0,0) 100%), radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0,0,0,0) 20%, rgba(0,0,0,.7) 100%)'}} />
        </Obj>
        <Obj p={[0, WIN_Y + 10, WIN_Z]} r={[-90, 0, 0]} w={1000} h={860} s={2} flat><TallyWindow f={f} dawn={dawn} /></Obj>
        <Obj p={[0, WIN_Y + 120, WIN_Z - 900]} w={1100} h={120} s={2} flat>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #CFC9BC, #A9A394)', borderRadius: 4}} />
        </Obj>
        {[-1, 1].map((sd) => (
          <Obj key={sd} p={[sd * 1250, WIN_Y + 70, WIN_Z + 120]} r={[-90, 0, 0]} w={260} h={1120} s={2} flat>
            <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(90deg, #1E1A2E 0px, #2C2642 22px, #1A1628 44px)', filter: 'brightness(.8)'}} />
            <div style={{position: 'absolute', inset: 0, background: `linear-gradient(${sd < 0 ? 90 : 270}deg, rgba(0,0,0,.5), rgba(90,120,190,.18))`}} />
          </Obj>
        ))}
        {/* floor and rail */}
        <Obj p={[0, -3000, 0]} w={2000} h={2400} s={6} flat><div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 40% 50% at 50% 20%, #1E1C26, #0C0B10 80%)'}} /></Obj>
        <Obj p={[0, -2050, RAIL_Z + 14]} r={[0, 0, 90]} w={9100} h={34} flat><div style={{position: 'absolute', inset: 0, borderRadius: 17, background: 'linear-gradient(180deg, #E8EAEE, #7C8086 55%, #3A3E44)'}} /></Obj>
        {GY.map((y, k) => {
          const ang = swivel(f, k) + wob(f, k + 30) * 1.6 * (1 - seg(f, SW0[k], SW0[k] + 6));
          const shade = 0.3 + Math.abs(Math.sin((ang * Math.PI) / 180)) * 0.35;
          return (
            <Obj key={k} p={[0, y, RAIL_Z]} r={[0, 0, ang]} w={0} h={0}>
              <Obj p={[0, 0, -(950 * GS) / 2]} r={[-90, 0, 0]} w={650} h={950} s={GS}>
                <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden'}}>
                  <Garment k={k} shade={shade} uid="f" />
                </div>
                <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)'}}>
                  <div style={{position: 'absolute', inset: 0, transform: 'scaleX(-1)', filter: 'brightness(.42) saturate(.8)'}}><Garment k={k} shade={0.5} uid="b" /></div>
                </div>
              </Obj>
            </Obj>
          );
        })}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 40% 55% at 6% 30%, rgba(255,190,120,.12), rgba(0,0,0,0) 70%)', mixBlendMode: 'screen'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 65% at 50% 48%, rgba(0,0,0,0) 45%, rgba(0,0,0,.6) 100%)'}} />
    </>
  );
};

/* ---------- 8E: top-down over a formica kitchen table in early sun. Payday cash is dealt into jam jars
   labelled RENT and BILLS; by the FOOD jar there are only coppers. The camera crabs along with a slow
   quarter-twist ---------- */
type NoteKind = {c: string; ink: string; line: string; v: string};
const N20: NoteKind = {c: '#B9A6D6', ink: '#4A3A6A', line: '#8C7CB0', v: '20'};
const N10: NoteKind = {c: '#D9A36A', ink: '#6A3A14', line: '#B07A40', v: '10'};
const Banknote: React.FC<{n: NoteKind; fold: number}> = ({n, fold}) => {
  const w = 340 * (1 - 0.5 * fold);
  return (
    <svg width={340} height={180} viewBox="0 0 340 180" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <g transform={`translate(${(340 - w) / 2} 0)`}>
        <rect width={w} height={180} rx={6} fill={n.c} stroke={n.ink} strokeOpacity={0.4} strokeWidth={3} />
        {Array.from({length: 7}).map((_, k) => <path key={k} d={`M14 ${34 + k * 18} Q${w * 0.3} ${24 + k * 18} ${w * 0.56} ${34 + k * 18}`} fill="none" stroke={n.line} strokeWidth={1.6} opacity={0.7} />)}
        <circle cx={w * 0.78} cy={92} r={40} fill="none" stroke={n.line} strokeWidth={2.5} opacity={0.55 * (1 - fold)} />
        <text x={18} y={160} fontFamily="CaslonD" fontSize={48} fill={n.ink}>£{n.v}</text>
        <text x={w - 22} y={56} textAnchor="end" fontFamily="CaslonD" fontSize={42} fill={n.ink} opacity={clamp(1 - fold * 1.6)}>{n.v}</text>
        {fold > 0 && <rect x={w - 34 * fold} y={0} width={34 * fold} height={180} fill="rgba(0,0,0,.2)" />}
      </g>
    </svg>
  );
};
const JAR_X = [-1000, 0, 1000], JAR_R = 330, JAR_H = 420, STACK: V = [-2060, 150, 0];
const LABEL = ['RENT', 'BILLS', 'FOOD'];
type Deal = {to: number; at: number; n: NoteKind; dx: number; dy: number; rz: number; z: number};
const DEALS: Deal[] = (() => {
  const out: Deal[] = [];
  [6, 14, 22, 30, 38, 46].forEach((at, j) => out.push({to: 0, at, n: j === 4 ? N10 : N20, dx: (rnd(j, 100) - 0.5) * 150, dy: (rnd(j, 101) - 0.5) * 120, rz: (rnd(j, 102) - 0.5) * 140, z: 10 + j * 7}));
  [55, 61, 67, 73].forEach((at, j) => out.push({to: 1, at, n: j === 3 ? N10 : N20, dx: (rnd(j, 103) - 0.5) * 150, dy: (rnd(j, 104) - 0.5) * 120, rz: (rnd(j, 105) - 0.5) * 140, z: 10 + j * 7}));
  return out;
})();
const COPPERS = [{at: 88, dx: -60, dy: 40, big: 0}, {at: 93, dx: 70, dy: -30, big: 1}, {at: 99, dx: 10, dy: 90, big: 0}];
const Coin: React.FC<{big: number}> = ({big}) => (
  <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 36% 30%, #F4C49A, #B86E3A 55%, #6E3A18)', boxShadow: '4px 6px 8px rgba(40,20,5,.45)'}}>
    <div style={{position: 'absolute', inset: big ? 9 : 7, borderRadius: '50%', border: '2.5px solid rgba(90,44,14,.5)'}} />
    <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'CaslonD', fontSize: big ? 40 : 32, color: 'rgba(90,44,14,.65)'}}>{big ? 2 : 1}</div>
  </div>
);
const FLECK = Array.from({length: 700}, (_, i) => ({x: rnd(i, 106) * 1400, y: rnd(i, 107) * 900, r: 0.8 + rnd(i, 108) * 2.2, c: ['#9A8F78', '#C9706A', '#6F8FA8', '#7A7466'][Math.floor(rnd(i, 109) * 4)]}));
const Formica: React.FC = () => (
  <>
    <div style={{position: 'absolute', inset: 0, background: '#E7DCBA'}} />
    <svg width={1400} height={900} style={{position: 'absolute', inset: 0}}>{FLECK.map((q, i) => <circle key={i} cx={q.x} cy={q.y} r={q.r} fill={q.c} opacity={0.55} />)}</svg>
    <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '300px 300px', opacity: 0.35, mixBlendMode: 'multiply'}} />
    {/* low sun through the window: a warm patch and the shadows of the glazing bars */}
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(120deg, rgba(255,214,140,.38) 0%, rgba(255,214,140,.12) 45%, rgba(40,24,8,.32) 100%)'}} />
    <div style={{position: 'absolute', left: '-20%', width: '140%', top: '26%', height: 30, background: 'rgba(50,30,10,.22)', transform: 'rotate(-16deg)', filter: 'blur(8px)'}} />
    <div style={{position: 'absolute', left: '-20%', width: '140%', top: '72%', height: 30, background: 'rgba(50,30,10,.22)', transform: 'rotate(-16deg)', filter: 'blur(8px)'}} />
    <div style={{position: 'absolute', left: '47%', width: 30, top: '-20%', height: '140%', background: 'rgba(50,30,10,.22)', transform: 'rotate(-16deg)', filter: 'blur(8px)'}} />
  </>
);
const Ring: React.FC<{r: number; w: number; c: string}> = ({r, w, c}) => (
  <div style={{position: 'absolute', left: '50%', top: '50%', width: r * 2, height: r * 2, marginLeft: -r, marginTop: -r, borderRadius: '50%', border: `${w}px solid ${c}`, boxSizing: 'border-box'}} />
);
const E8: Shot['el'] = (f, d) => {
  const kRent = rel(T.e, 'rent', 197), kBills = rel(T.e, 'bills', 198), kFood = rel(T.e, 'food', 199);
  const cx = spline(f, [[0, -1550], [kRent, -1000], [kBills, -380], [kFood, 900], [d, 1040]]);
  const yaw = lerp(-14, 5, seg(f, 0, d, E.io));
  const cam = {x: cx, y: -290, z: 2100, pitch: 0, yaw, roll: 0, fov: 46};
  const left = DEALS.filter((q) => f < q.at).length;
  return (
    <>
      <Stage cam={cam} bg="#2A1E12">
        <Obj p={[0, 0, 0]} w={1400} h={900} s={5} flat><Formica /></Obj>
        {/* payslip and what is left of the wages */}
        <Obj p={[-2150, -560, 2]} r={[0, 0, 9]} w={430} h={560} flat>
          <div style={{position: 'absolute', inset: 0, background: '#F7F4EC', boxShadow: '10px 14px 22px rgba(60,40,10,.3)'}} />
          <div style={{position: 'absolute', left: 34, top: 30, fontFamily: 'Type', fontWeight: 700, fontSize: 34, color: '#222'}}>PAYSLIP</div>
          {['Basic pay', 'Tax', 'NI', 'Pension'].map((t, i) => <div key={t} style={{position: 'absolute', left: 34, right: 34, top: 110 + i * 62, height: 40, borderBottom: '2px dotted #BBB', fontFamily: 'Type', fontSize: 26, color: '#555'}}>{t}</div>)}
          <div style={{position: 'absolute', left: 34, right: 34, top: 380, height: 70, background: '#EDE6D2', fontFamily: 'Type', fontWeight: 700, fontSize: 30, color: '#222', padding: '18px 12px', boxSizing: 'border-box'}}>NET PAY</div>
          <Fibre op={0.4} />
        </Obj>
        {Array.from({length: left}).map((_, j) => (
          <Obj key={j} p={[STACK[0] + (rnd(j, 110) - 0.5) * 18, STACK[1] + (rnd(j, 111) - 0.5) * 14, 3 + j * 3]} r={[0, 0, -8 + (rnd(j, 112) - 0.5) * 8]} w={340} h={180} flat>
            <Banknote n={DEALS[DEALS.length - 1 - j].n} fold={0} />
          </Obj>
        ))}
        {/* jars: table shadow with a caustic, lid with a masking-tape label, the glass in rings (rim nearer the lens) */}
        {JAR_X.map((x, k) => (
          <React.Fragment key={k}>
            <Obj p={[x + 150, 190, 1]} w={760} h={760} flat>
              <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 50% 50%, rgba(40,24,8,.34), rgba(40,24,8,.18) 55%, rgba(40,24,8,0) 72%)'}} />
              <div style={{position: 'absolute', left: '44%', top: '42%', width: 150, height: 90, borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(255,236,180,.55), rgba(255,236,180,0))'}} />
            </Obj>
            <Obj p={[x + (k - 1) * 40, -680, 6]} r={[0, 0, [-8, 5, -3][k]]} w={600} h={600} s={0.93} flat>
              <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 38% 34%, #F2DA8A, #C8A040 45%, #8A6A20 100%)', boxShadow: '18px 24px 30px rgba(60,40,10,.35)'}} />
              <div style={{position: 'absolute', inset: 44, borderRadius: '50%', border: '6px solid rgba(110,80,20,.45)'}} />
              <div style={{position: 'absolute', inset: 74, borderRadius: '50%', border: '3px solid rgba(255,240,190,.45)'}} />
              <div style={{position: 'absolute', left: 50, right: 50, top: 226, height: 150, background: '#EADCB4', transform: 'rotate(-5deg)', clipPath: 'polygon(1% 7%, 99% 0, 100% 94%, 0 100%)'}}>
                <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Hand', fontWeight: 700, fontSize: 104, color: '#1C1A18'}}>{LABEL[k]}</div>
              </div>
            </Obj>
            <Obj p={[x, 0, 3]} w={JAR_R * 2} h={JAR_R * 2} flat>
              <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 45% 42%, rgba(225,240,245,.10), rgba(190,215,225,.22) 80%, rgba(170,200,212,.4))'}} />
              <Ring r={JAR_R} w={12} c="rgba(205,228,236,.5)" />
            </Obj>
            {[80, 160, 240, 320, 380].map((z, j) => (
              <Obj key={j} p={[x, 0, z]} w={JAR_R * 2} h={JAR_R * 2} flat><Ring r={z > 360 ? JAR_R - 22 : JAR_R} w={2} c="rgba(222,238,244,.22)" /></Obj>
            ))}
            <Obj p={[x, 0, JAR_H]} w={JAR_R * 2} h={JAR_R * 2} flat>
              <Ring r={JAR_R - 36} w={16} c="rgba(236,246,250,.62)" />
              <Ring r={JAR_R - 58} w={4} c="rgba(205,225,234,.5)" />
              <div style={{position: 'absolute', inset: 40, borderRadius: '50%', borderTop: '7px solid rgba(255,255,255,.75)', transform: 'rotate(-38deg)'}} />
            </Obj>
          </React.Fragment>
        ))}
        {/* notes: from the stack, folding in flight, into their jar */}
        {DEALS.map((q, j) => {
          const t = seg(f, q.at, q.at + 14, E.io);
          if (t <= 0) return null;
          const from: V = [STACK[0], STACK[1], 3 + (DEALS.length - j) * 3];
          const to: V = [JAR_X[q.to] + q.dx, q.dy, q.z];
          const P = v3(from, to, t);
          return (
            <Obj key={j} p={[P[0], P[1], P[2] + Math.sin(t * Math.PI) * 560]} r={[Math.sin(t * Math.PI) * 24, 0, lerp(-8, q.rz, t)]} w={340} h={180} flat>
              <Banknote n={q.n} fold={seg(t, 0.3, 0.8)} />
            </Obj>
          );
        })}
        {COPPERS.map((q, j) => {
          const t = seg(f, q.at, q.at + 14, E.lin);
          if (t <= 0) return null;
          const P = v3([JAR_X[2] + q.dx * 2.2 - 120, q.dy * 2.2 - 260, 0], [JAR_X[2] + q.dx, q.dy, 0], seg(t, 0, 0.7, E.out));
          const z = t < 0.7 ? lerp(1720, 8, Math.pow(t / 0.7, 2)) : 8 + Math.sin(((t - 0.7) / 0.3) * Math.PI) * 55 * (1 - (t - 0.7) / 0.3);
          const sz = q.big ? 92 : 70;
          return <Obj key={j} p={[P[0], P[1], z]} r={[0, 0, t * 600 + j * 40]} w={sz} h={sz} flat><Coin big={q.big} /></Obj>;
        })}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 70% at 45% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.42) 100%)'}} />
    </>
  );
};

/* ---------- 8F: a pier leg with a tide gauge marked in pounds. The camera rides the waterline (lens half under):
   payday's surge, the drain to £0 in days, down into the red to the overdraft line, where it stays and weed grows.
   A "BUY NOW · PAY LATER" lifebuoy is thrown in, sinks like a stone, and PAY peels away to PANIC ---------- */
const KP = 4;                                    // world units per pound on the gauge
const lvlZ = (L: number) => L * KP;
const SEABED = -2600, DECK_Z = 6800, BOARD_W = 420;
const waterLevel = (f: number) => kf(f, [[0, 23], [5, 18], [30, 1310], [38, 1276], [44, 1284.6], [50, 1284.6], [56, 634.6], [60, 634.6], [65, 352.1], [68, 352.1],
  [73, 151.3], [76, 151.3], [80, 38.9], [82, 38.9], [86, 0], [117, 0], [150, -250]], E.io);
const GaugeHalf: React.FC<{top: number; bot: number; blur: number; id: string}> = ({top, bot, blur, id}) => {
  const Hh = (top - bot) * KP, y = (L: number) => (top - L) * KP, els: React.ReactNode[] = [];
  for (let L = Math.ceil(bot / 20) * 20; L <= top; L += 20) {
    const neg = L < 0, major = neg ? L % 50 === 0 : L % 100 === 0, ink = neg ? '#F4EFE6' : '#141414';
    els.push(<rect key={'m' + L} x={22} y={y(L) - 5} width={major ? 130 : 64} height={10} fill={ink} />);
    if (major && L !== 0) els.push(<text key={'t' + L} x={398} y={y(L) + 20} textAnchor="end" fontFamily="Sans" fontWeight={700} fontSize={56} fill={ink}>{L < 0 ? `−£${-L}` : `£${L.toLocaleString('en-GB')}`}</text>);
  }
  return (
    <svg width={BOARD_W} height={Hh} viewBox={`0 0 ${BOARD_W} ${Hh}`} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs><filter id={id} x="-5%" y="-20%" width="110%" height="140%"><feGaussianBlur stdDeviation={`0 ${blur.toFixed(1)}`} /></filter></defs>
      <g filter={blur > 0.6 ? `url(#${id})` : undefined}>
        <rect width={BOARD_W} height={Hh} fill="#ECEAE2" />
        {bot < 0 && <rect x={0} y={y(Math.min(0, top))} width={BOARD_W} height={y(bot) - y(Math.min(0, top))} fill="#B3232A" />}
        <rect x={14} y={0} width={10} height={Hh} fill="#141414" opacity={0.85} />
        {els}
        {top >= 0 && bot <= 0 && <>
          <rect x={0} y={y(0) - 9} width={BOARD_W} height={18} fill="#141414" />
          <text x={398} y={y(0) - 22} textAnchor="end" fontFamily="Sans" fontWeight={700} fontSize={64} fill="#141414">£0</text>
        </>}
        {top >= -250 && bot <= -250 && <>
          <rect x={0} y={y(-250) - 8} width={BOARD_W} height={16} fill="#F4EFE6" />
          <text x={398} y={y(-250) + 64} textAnchor="end" fontFamily="Sans" fontWeight={700} fontSize={30} letterSpacing="0.06em" fill="#F4EFE6">OVERDRAFT LIMIT</text>
        </>}
        {top >= 1284.6 && bot <= 1284.6 && <>
          <rect x={0} y={y(1284.6) - 4} width={BOARD_W} height={8} fill="#B3232A" />
          <path d={`M-60 ${y(1284.6) - 4} L-84 ${y(1284.6) - 30} L-36 ${y(1284.6) - 30}Z`} fill="#B3232A" />
          <rect x={-330} y={y(1284.6) - 124} width={288} height={96} rx={6} fill="#B3232A" />
          <text x={-186} y={y(1284.6) - 84} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={34} letterSpacing="0.08em" fill="#F4EFE6">PAYDAY</text>
          <text x={-186} y={y(1284.6) - 44} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={32} fill="#F4EFE6">£1,284.60</text>
        </>}
      </g>
      {/* rust weeping from the bolts and a little wear */}
      {[0.08, 0.5, 0.92].map((q, i) => <g key={i}><circle cx={BOARD_W / 2} cy={Hh * q} r={10} fill="#5A4A3A" /><rect x={BOARD_W / 2 - 3} y={Hh * q} width={6} height={90} fill="#8A5A30" opacity={0.35} /></g>)}
    </svg>
  );
};
/** a cast-iron pier column, drawn as a billboard that always faces the lens (so its cylinder shading holds) */
const Column: React.FC<{h: number; wet: number}> = ({h, wet}) => (
  <div style={{position: 'absolute', inset: 0}}>
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #0E1714 0%, #2E443A 30%, #48604F 46%, #2B3F35 70%, #0C1411 100%)'}} />
    {Array.from({length: Math.floor(h / 1600)}).map((_, k) => <div key={k} style={{position: 'absolute', left: -26, right: -26, top: 400 + k * 1600, height: 60, background: 'linear-gradient(90deg, #101A16, #4E6656 45%, #101A16)', borderRadius: 6}} />)}
    <div style={{position: 'absolute', left: 0, right: 0, top: `${(1 - wet) * 100}%`, bottom: 0, background: 'linear-gradient(180deg, rgba(40,70,40,.35), rgba(20,40,24,.6) 30%, rgba(14,26,18,.7))'}} />
    <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('grain2.png')})`, backgroundSize: '220px 220px', opacity: 0.35, mixBlendMode: 'overlay'}} />
  </div>
);
const RING_R = 300, RING_IN = 172;
const LifeRing: React.FC<{panic: number; flake: number}> = ({panic, flake}) => (
  <svg width={600} height={600} viewBox="0 0 600 600" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
    <defs>
      <path id="ringtext8f" d={`M ${300 - 238} 300 A 238 238 0 1 1 ${300 + 238} 300 A 238 238 0 1 1 ${300 - 238} 300`} />
      <radialGradient id="ringshade8f" cx="0.42" cy="0.38" r="0.62"><stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0.18" /><stop offset="1" stopColor="#000000" stopOpacity="0.35" /></radialGradient>
    </defs>
    <path d={`M300 0 A300 300 0 1 1 299.9 0Z M300 ${300 - RING_IN} A${RING_IN} ${RING_IN} 0 1 0 300.1 ${300 - RING_IN}Z`} fill="#E0472A" fillRule="evenodd" />
    {[45, 135, 225, 315].map((a) => <path key={a} d={`M${300 + Math.cos(((a - 9) * Math.PI) / 180) * 300} ${300 + Math.sin(((a - 9) * Math.PI) / 180) * 300} A300 300 0 0 1 ${300 + Math.cos(((a + 9) * Math.PI) / 180) * 300} ${300 + Math.sin(((a + 9) * Math.PI) / 180) * 300} L${300 + Math.cos(((a + 9) * Math.PI) / 180) * RING_IN} ${300 + Math.sin(((a + 9) * Math.PI) / 180) * RING_IN} A${RING_IN} ${RING_IN} 0 0 0 ${300 + Math.cos(((a - 9) * Math.PI) / 180) * RING_IN} ${300 + Math.sin(((a - 9) * Math.PI) / 180) * RING_IN}Z`} fill="#F2EEE4" />)}
    <path d={`M300 0 A300 300 0 1 1 299.9 0Z M300 ${300 - RING_IN} A${RING_IN} ${RING_IN} 0 1 0 300.1 ${300 - RING_IN}Z`} fill="url(#ringshade8f)" fillRule="evenodd" />
    <text fontFamily="Sans" fontWeight={700} fontSize={46} letterSpacing="0.04em" fill="#FFFFFF" stroke="#7A1A0E" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round" opacity={1 - panic}><textPath href="#ringtext8f" startOffset="25%" textAnchor="middle">BUY NOW · PAY LATER</textPath></text>
    <text fontFamily="Sans" fontWeight={700} fontSize={46} letterSpacing="0.04em" fill="#FFFFFF" stroke="#7A1A0E" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round" opacity={panic}><textPath href="#ringtext8f" startOffset="25%" textAnchor="middle">BUY NOW · PANIC LATER</textPath></text>
    {flake > 0 && flake < 1 && Array.from({length: 14}).map((_, i) => <rect key={i} x={268 + rnd(i, 120) * 70} y={62 - flake * (80 + rnd(i, 121) * 160)} width={8} height={12} fill="#FFFFFF" opacity={(1 - flake) * 0.9} transform={`rotate(${rnd(i, 122) * 90 + flake * 200} ${268 + rnd(i, 120) * 70} ${62 - flake * 120})`} />)}
    {/* the grab-line looped round it */}
    {[20, 110, 200, 290].map((a) => <path key={'l' + a} d={`M${300 + Math.cos((a * Math.PI) / 180) * 304} ${300 + Math.sin((a * Math.PI) / 180) * 304} Q${300 + Math.cos(((a + 45) * Math.PI) / 180) * 330} ${300 + Math.sin(((a + 45) * Math.PI) / 180) * 330} ${300 + Math.cos(((a + 90) * Math.PI) / 180) * 304} ${300 + Math.sin(((a + 90) * Math.PI) / 180) * 304}`} fill="none" stroke="#D8CBA8" strokeWidth={9} />)}
  </svg>
);
const Weed: React.FC<{g: number; f: number}> = ({g, f}) => (
  <svg width={700} height={500} viewBox="0 0 700 500" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
    {Array.from({length: 22}).map((_, i) => {
      const x = 20 + rnd(i, 123) * 660, len = (60 + rnd(i, 124) * 170) * clamp(g * 1.6 - rnd(i, 125) * 0.6), sway = Math.sin(f * 0.08 + i) * 14;
      return len > 2 ? <path key={i} d={`M${x} 250 Q${x + sway} ${250 - len * 0.5} ${x + sway * 1.6} ${250 - len}`} fill="none" stroke={i % 3 ? '#3E6B34' : '#5C8A3A'} strokeWidth={10 + rnd(i, 126) * 8} strokeLinecap="round" opacity={0.92} /> : null;
    })}
    {Array.from({length: 60}).map((_, i) => {
      const on = clamp(g * 2 - rnd(i, 127) * 1.2);
      return on > 0 ? <circle key={'b' + i} cx={rnd(i, 128) * 700} cy={210 + rnd(i, 129) * 120} r={(5 + rnd(i, 130) * 9) * on} fill="#D9D2C0" stroke="#8C8470" strokeWidth={2} /> : null;
    })}
  </svg>
);
const F8: Shot['el'] = (f, d) => {
  const L = waterLevel(f), wz = lvlZ(L), speed = Math.abs(waterLevel(f + 0.5) - waterLevel(f - 0.5)) * KP;
  const cx = spline(f, [[0, -160], [200, 120], [d, 60]]);
  const cy = spline(f, [[0, 1050], [44, 1100], [117, 1250], [205, 1750], [d, 1620]]);
  const bob = Math.sin(f * 0.21) * 10 + Math.sin(f * 0.53) * 4;
  const look = 1100 * seg(f, 256, 334, E.io);
  const cam = lookAt([cx, cy, wz + bob], [cx * 0.2 + 60, 0, wz + bob - look], {fov: 50, roll: Math.sin(f * 0.17) * 0.8});
  const P = camP(50), theta = ((90 - cam.pitch!) * Math.PI) / 180, horizonY = H / 2 - P * Math.tan(theta);
  const colYaw = (Math.atan2(cx, cy) * 180) / Math.PI;
  /* the lifebuoy: thrown, floats, sinks; PAY flakes off underwater */
  const kThrow = rel(T.f, 'buy now pay later', 207), kBecomes = rel(T.f, 'becomes', 207), kPanic = rel(T.f, 'panic', 207);
  const fly = seg(f, kThrow - 2, kThrow + 13, E.lin), land = kThrow + 13;
  const panic = seg(f, kPanic - 6, kPanic + 16, E.io), flake = seg(f, kPanic - 14, kPanic + 20, E.lin);
  const sink = seg(f, kBecomes, kBecomes + 82, E.io);
  const restZ = SEABED + RING_R - 10;
  let rp: V = [520, 420, wz], rr: V = [-90, 0, -colYaw * 0.4];
  if (fly < 1) {
    rp = [lerp(-1100, 520, fly), lerp(900, 420, fly), lerp(2600, wz, fly) + Math.sin(fly * Math.PI) * 900];
    rr = [-90 + (1 - fly) * 300, (1 - fly) * 160, -colYaw * 0.4];
  } else {
    const fl = f - land, floatZ = wz + Math.sin(fl * 0.24) * 26 * Math.exp(-fl / 40) - 40;
    rp = [520, 420, lerp(floatZ, restZ, sink)];
    rr = [-90 - sink * 8, Math.sin(fl * 0.16) * 5 * (1 - sink), -colYaw * 0.4];
  }
  const splash = seg(f, land, land + 26, E.lin), growth = seg(f, rel(T.f, 'permanent', 205) - 14, rel(T.f, 'permanent', 205) + 30, E.out);
  return (
    <>
      <Stage cam={cam} bg="#AEB9BE">
        {/* sky and the seafront far behind */}
        <Obj p={[0, -60000, 4000]} r={[-90, 0, 0]} w={3000} h={1500} s={60} flat>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #8E9BA6 0%, #B8C2C6 55%, #D6D4CA 100%)'}} />
          {Array.from({length: 9}).map((_, i) => <div key={i} style={{position: 'absolute', left: `${rnd(i, 131) * 90}%`, top: `${10 + rnd(i, 132) * 40}%`, width: `${14 + rnd(i, 133) * 18}%`, height: '5%', borderRadius: '50%', background: 'rgba(240,240,236,.45)', filter: 'blur(6px)'}} />)}
        </Obj>
        <Obj p={[0, -24000, 3000]} r={[-90, 0, 0]} w={3000} h={600} s={30} flat>
          <svg width={3000} height={600} viewBox="0 0 3000 600" style={{position: 'absolute', inset: 0}}>
            <path d="M0 330 L0 200 L120 200 L120 150 L260 150 L260 210 L400 210 L400 120 L470 90 L540 120 L540 210 L760 210 L760 170 L900 170 L900 210 L1100 210 L1100 140 L1180 110 L1260 140 L1260 210 L1500 210 L1500 160 L1640 160 L1640 210 L1880 210 L1880 130 L1960 100 L2040 130 L2040 210 L2300 210 L2300 170 L2460 170 L2460 210 L3000 210 L3000 330Z" fill="#6F7A82" />
            {Array.from({length: 40}).map((_, i) => <rect key={i} x={40 + i * 74} y={160 + (i % 3) * 14} width={18} height={22} fill="#D8DDE0" opacity={0.5} />)}
            <rect x={0} y={226} width={3000} height={10} fill="#5E676E" />
            {Array.from({length: 120}).map((_, i) => <rect key={'r' + i} x={i * 25} y={212} width={3} height={16} fill="#5E676E" />)}
            <rect x={0} y={236} width={3000} height={364} fill="#7E7C72" />
            {Array.from({length: 12}).map((_, j) => <rect key={'c' + j} x={0} y={260 + j * 28} width={3000} height={2} fill="#6A685F" opacity={0.6} />)}
          </svg>
        </Obj>
        {/* pier: deck, far columns, bracing */}
        <Obj p={[-1300, -14000, DECK_Z]} w={340} h={2900} s={10} flat>
          <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(0deg, #2A2320 0px, #2A2320 9px, #1A1512 9px, #1A1512 11px)'}} />
          {Array.from({length: 14}).map((_, k) => <div key={k} style={{position: 'absolute', left: 0, right: 0, top: k * 210, height: 26, background: '#14100E'}} />)}
        </Obj>
        {Array.from({length: 9}).map((_, j) => [0, -2600].map((x) => (j === 0 && x === 0) ? null : (
          <Obj key={`${j}_${x}`} p={[x, -2200 * j, (SEABED + DECK_Z) / 2]} r={[-90, 0, -colYaw * 0.5]} w={520} h={DECK_Z - SEABED} flat><Column h={DECK_Z - SEABED} wet={(5300 - SEABED) / (DECK_Z - SEABED)} /></Obj>
        )))}
        {[0, -2200, -4400].map((y, j) => (
          <Obj key={'x' + j} p={[-1300, y - 30, (SEABED + DECK_Z) / 2]} r={[-90, 0, 0]} w={260} h={830} s={10} flat>
            <svg width={260} height={830} viewBox="0 0 260 830" style={{position: 'absolute', inset: 0}}>
              {[0, 1, 2].map((k) => <g key={k}><path d={`M0 ${40 + k * 260} L260 ${300 + k * 260} M260 ${40 + k * 260} L0 ${300 + k * 260}`} stroke="#1E2C26" strokeWidth={9} /><rect x={0} y={36 + k * 260} width={260} height={8} fill="#1E2C26" /></g>)}
            </svg>
          </Obj>
        ))}
        {/* seabed and the lifebuoys that went down before */}
        <Obj p={[0, -3000, SEABED]} w={1400} h={1000} s={10} flat>
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 50% 40% at 50% 70%, #6E6650, #3E3A2C 70%)'}} />
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('grain1.png')})`, backgroundSize: '90px 90px', opacity: 0.5, mixBlendMode: 'multiply'}} />
        </Obj>
        {[[-420, 160, -24, 70], [980, -380, 18, 62], [180, -900, -8, 80]].map(([x, y, rz, rx], i) => (
          <Obj key={'s' + i} p={[x, y, SEABED + 150]} r={[-90 + rx, 0, rz]} w={600} h={600} flat>
            <div style={{position: 'absolute', inset: 0, filter: 'brightness(.5) saturate(.6)'}}><LifeRing panic={panic} flake={0} /></div>
          </Obj>
        ))}
        {/* our column with the gauge board */}
        <Obj p={[0, 0, (SEABED + DECK_Z) / 2]} r={[-90, 0, -colYaw]} w={520} h={DECK_Z - SEABED} flat><Column h={DECK_Z - SEABED} wet={(5300 - SEABED) / (DECK_Z - SEABED)} /></Obj>
        <Obj p={[0, 262, lvlZ((1425 + 550) / 2)]} r={[-90, 0, 0]} w={BOARD_W} h={(1425 - 550) * KP} flat><GaugeHalf top={1425} bot={550} blur={Math.min(14, speed * 0.05)} id="g8f_a" /></Obj>
        <Obj p={[0, 262, lvlZ((550 - 325) / 2)]} r={[-90, 0, 0]} w={BOARD_W} h={(550 + 325) * KP} flat><GaugeHalf top={550} bot={-325} blur={Math.min(14, speed * 0.05)} id="g8f_b" /></Obj>
        <Obj p={[0, 300, lvlZ(-250) + 60]} r={[-90, 0, 0]} w={700} h={500} flat><Weed g={growth} f={f} /></Obj>
        {/* the lifebuoy and its splash */}
        {fly > 0 && <Obj p={rp} r={rr} w={600} h={600} flat><div style={{position: 'absolute', inset: 0, filter: `brightness(${(1 + sink * 0.55).toFixed(3)})`}}><LifeRing panic={panic} flake={flake} /></div></Obj>}
        {splash > 0 && splash < 1 && Array.from({length: 16}).map((_, i) => {
          const a = (i / 16) * Math.PI * 2, v = 380 + rnd(i, 134) * 420, t = splash;
          return <Obj key={'d' + i} p={[520 + Math.cos(a) * v * t, 420 + Math.sin(a) * 160 * t, wz + (v * 2.2 * t - 2600 * t * t)]} w={28} h={28} flat op={1 - t}><div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: '#F2F6F6'}} /></Obj>;
        })}
      </Stage>
      {/* the lens is half under: below the waterline everything is tinted, murky, flecked */}
      <div style={{position: 'absolute', inset: 0, transform: `rotate(${-(cam.roll ?? 0)}deg)`, transformOrigin: '50% 50%'}}>
        <div style={{position: 'absolute', left: -200, right: -200, top: horizonY, bottom: -300, background: 'linear-gradient(180deg, rgba(36,88,84,.42) 0%, rgba(22,58,56,.6) 45%, rgba(10,28,28,.78) 100%)'}} />
        <svg width={W + 400} height={H + 600} style={{position: 'absolute', left: -200, top: 0}}>
          {Array.from({length: 40}).map((_, i) => <circle key={i} cx={(rnd(i, 135) * (W + 400) + f * (0.6 + rnd(i, 136))) % (W + 400)} cy={horizonY + 30 + ((rnd(i, 137) * 700 - f * (0.3 + rnd(i, 138) * 0.6)) % 700 + 700) % 700} r={1.2 + rnd(i, 139) * 2.4} fill="#CFE3DA" opacity={0.25} />)}
          {Array.from({length: 5}).map((_, i) => <path key={'s' + i} d={`M${300 + i * 380 + Math.sin(f * 0.03 + i) * 40} ${horizonY} L${220 + i * 380 + Math.sin(f * 0.03 + i) * 40} ${horizonY + 700} L${300 + i * 380} ${horizonY + 700}Z`} fill="#BFE0D2" opacity={0.06} />)}
          <rect x={0} y={horizonY - 14} width={W + 400} height={14} fill="#7D9290" opacity={0.85} />
          <path d={`M0 ${horizonY} ${Array.from({length: 49}).map((_, i) => `L${i * 50} ${horizonY + Math.sin(i * 0.9 + f * 0.35) * (4 + speed * 0.03)}`).join(' ')} L${W + 400} ${horizonY}`} fill="none" stroke="#F2F8F6" strokeWidth={4 + Math.min(8, speed * 0.04)} opacity={0.85} />
        </svg>
      </div>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 70% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,.4) 100%)'}} />
      <Src text="Figures illustrative" op={seg(f, 40, 56)} />
    </>
  );
};

export const E8_SHOTS: Shot[] = [{id: '8A', at: T.a, el: A8}, {id: '8B', at: T.b, el: B8}, {id: '8C', at: T.c, el: C8}, {id: '8D', at: T.d, el: D8}, {id: '8E', at: T.e, el: E8}, {id: '8F', at: T.f, el: F8}];
void H; void W; void mixHex; void rnd; void Src; void NightSky; void PaperPerson; void DOOR;
