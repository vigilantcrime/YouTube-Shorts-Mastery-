/* No. 8 · Working, and still poor (VO 163.4–235.5). Nine settings, nine lights, nine camera moves:
   long-lens creep (hall) · handheld peel (poster) · boom-over (terrace roofs) · push-through (uniform rail) · top-down crab (jam jars)
   · waterline ride (pier gauge) · threading the projector beam (front room) · camouflage lock + nodal pan (care-home lounge)
   · riding the edge of the fridge light (kitchen). */
import React from 'react';
import {C, E, Obj, Plane3, Stage, Tri3, W, H, camP, clamp, kf, lerp, lookAt, mixHex, rnd, seg, spline, Src, tex, v3} from './kit';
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
/* lettering along the top of the ring (baseline radius 238). Widths are Arimo Bold 46px + 0.04em tracking, measured with
   fontTools: the two fixed pieces stay put on the rubber while the middle word's slot widens from PAY to PANIC */
const RT_L = 2 * Math.PI * 238, RT_W = {left: 267.0, gap: 14.6, pay: 100.1, panic: 152.3, right: 162.5};
const ringText = (panic: number) => {
  const slot = lerp(RT_W.pay, RT_W.panic, panic), total = RT_W.left + RT_W.gap + slot + RT_W.gap + RT_W.right, s0 = RT_L * 0.25 - total / 2;
  const mid = s0 + RT_W.left + RT_W.gap;
  return {left: s0, pay: mid + (slot - RT_W.pay) / 2, panic: mid + (slot - RT_W.panic) / 2, right: mid + slot + RT_W.gap, slotMid: mid + slot / 2};
};
const RingWord: React.FC<{at: number; op?: number; children: string}> = ({at, op = 1, children}) => op <= 0.001 ? null : (
  <text fontFamily="Sans" fontWeight={700} fontSize={46} letterSpacing="0.04em" fill="#FFFFFF" stroke="#7A1A0E" strokeWidth={7} paintOrder="stroke" strokeLinejoin="round" opacity={op}>
    <textPath href="#ringtext8f" startOffset={at.toFixed(2)}>{children}</textPath>
  </text>
);
const LifeRing: React.FC<{panic: number; flake: number}> = ({panic, flake}) => {
  const tx = ringText(panic), payOp = clamp(1 - panic * 2.2), panicOp = clamp(panic * 2 - 0.9);
  /* chips of PAY's white paint, lifting off the word's footprint and floating up */
  const chips = flake > 0 && flake < 1 ? Array.from({length: 18}).map((_, i) => {
    const s = tx.pay + rnd(i, 120) * RT_W.pay, a = s / 238 - Math.PI, r0 = 238 + 6 + rnd(i, 121) * 26;
    const x0 = 300 + Math.cos(a) * r0, y0 = 300 + Math.sin(a) * r0, start = rnd(i, 122) * 0.45, t = clamp((flake - start) / 0.55);
    if (t <= 0) return null;
    const x = x0 + Math.sin(t * 5 + i) * 14 * t + (rnd(i, 123) - 0.5) * 60 * t, y = y0 - t * (90 + rnd(i, 124) * 170), sz = 9 + rnd(i, 125) * 9;
    return <path key={i} d={`M${-sz / 2} ${-sz * 0.3} L${sz * 0.1} ${-sz * 0.55} L${sz / 2} ${sz * 0.05} L${-sz * 0.05} ${sz * 0.5}Z`} fill="#FFFFFF" stroke="#7A1A0E" strokeWidth={2}
      opacity={clamp(1 - t * 1.1) * 0.95} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(rnd(i, 126) * 360 + t * 260).toFixed(1)})`} />;
  }) : null;
  /* the grab-line: festooned outside the rubber, through the four white straps */
  const P = (deg: number, r: number) => `${(300 + Math.cos((deg * Math.PI) / 180) * r).toFixed(1)} ${(300 + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)}`;
  return (
    <svg width={600} height={600} viewBox="0 0 600 600" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs>
        <path id="ringtext8f" d={`M ${300 - 238} 300 A 238 238 0 1 1 ${300 + 238} 300 A 238 238 0 1 1 ${300 - 238} 300`} />
        <radialGradient id="ringshade8f" cx="0.42" cy="0.38" r="0.62"><stop offset="0.55" stopColor="#FFFFFF" stopOpacity="0.18" /><stop offset="1" stopColor="#000000" stopOpacity="0.35" /></radialGradient>
      </defs>
      {[45, 135, 225, 315].map((a) => <g key={'l' + a}>
        <path d={`M${P(a, 298)} Q${P(a + 45, 420)} ${P(a + 90, 298)}`} fill="none" stroke="#B8A57C" strokeWidth={10} strokeLinecap="round" />
        <path d={`M${P(a, 298)} Q${P(a + 45, 420)} ${P(a + 90, 298)}`} fill="none" stroke="#EDE3C4" strokeWidth={4} strokeDasharray="7 6" />
      </g>)}
      <path d={`M300 0 A300 300 0 1 1 299.9 0Z M300 ${300 - RING_IN} A${RING_IN} ${RING_IN} 0 1 0 300.1 ${300 - RING_IN}Z`} fill="#E0472A" fillRule="evenodd" />
      {[45, 135, 225, 315].map((a) => <path key={a} d={`M${P(a - 9, 300)} A300 300 0 0 1 ${P(a + 9, 300)} L${P(a + 9, RING_IN)} A${RING_IN} ${RING_IN} 0 0 0 ${P(a - 9, RING_IN)}Z`} fill="#F2EEE4" />)}
      <path d={`M300 0 A300 300 0 1 1 299.9 0Z M300 ${300 - RING_IN} A${RING_IN} ${RING_IN} 0 1 0 300.1 ${300 - RING_IN}Z`} fill="url(#ringshade8f)" fillRule="evenodd" />
      <RingWord at={tx.left}>BUY NOW ·</RingWord>
      <RingWord at={tx.pay} op={payOp}>PAY</RingWord>
      <RingWord at={tx.panic} op={panicOp}>PANIC</RingWord>
      <RingWord at={tx.right}>LATER</RingWord>
      {chips}
    </svg>
  );
};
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

/* ---------- 8G: a dark front room. A slide projector on a stack of books throws the family slide show onto a bedsheet
   pinned to the wall; the parent's mug of tea (that's their tea) has gone cold beside it. The camera threads the beam:
   over the carousel, past the lens, in through the cone of light and out to the sheet, as the slides clunk on:
   the parent's bowl tipped into the child's, Nan's door, the loan shop, a car with its window down ---------- */
const SCR_Y = -3600, IMG_W = 1800, IMG_H = 1200, IMG_Z = 1400;
const LENS: V = [0, 70, 505];
const IMG_CORNERS: V[] = [[-900, SCR_Y + 14, IMG_Z + 600], [900, SCR_Y + 14, IMG_Z + 600], [900, SCR_Y + 14, IMG_Z - 600], [-900, SCR_Y + 14, IMG_Z - 600]];
const PaperShadow: React.FC<{id: string}> = ({id}) => (
  <filter id={id} x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="5" dy="8" stdDeviation="5" floodColor="#1A0E06" floodOpacity="0.35" /></filter>
);
const SlideTea: React.FC = () => (
  <svg viewBox="0 0 1800 1200" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
    <defs><PaperShadow id="ps8g1" /></defs>
    <rect width="1800" height="1200" fill="#D4843B" />
    {Array.from({length: 8}).map((_, j) => Array.from({length: 12}).map((_, i) => {
      const x = 40 + i * 165 + (j % 2) * 82, y = 60 + j * 150;
      return <g key={`${i}_${j}`}><circle cx={x} cy={y} r={52} fill="#BA632C" /><circle cx={x} cy={y} r={22} fill="#EDB960" /></g>;
    }))}
    <g filter="url(#ps8g1)">
      {/* the sofa */}
      <rect x="-30" y="600" width="1860" height="240" rx="80" fill="#8C562B" />
      <rect x="-30" y="790" width="1860" height="440" fill="#A9692F" />
      <rect x="-30" y="768" width="1860" height="64" rx="32" fill="#C07D39" />
      {/* the child on the sofa, eating */}
      <path d="M452 935 L452 1010 L520 1010 L520 935Z M560 935 L560 1010 L628 1010 L628 935Z" fill="#33385A" />
      <path d="M430 950 Q440 860 448 790 L640 790 Q650 860 652 950Z" fill="#33385A" />
      <path d="M440 800 Q446 650 545 640 Q640 650 648 800Z" fill="#2E6B71" />
      <circle cx="545" cy="560" r="80" fill="#F0C294" />
      <path d="M466 560 Q470 470 548 468 Q628 470 626 556 Q598 520 548 520 Q498 522 466 560Z" fill="#5C3321" />
      <circle cx="590" cy="585" r="11" fill="#E39A86" />
      <path d="M500 745 L700 745 Q690 830 600 836 Q510 830 500 745Z" fill="#F3EFE5" />
      <ellipse cx="600" cy="745" rx="100" ry="20" fill="#E4DDCD" />
      <ellipse cx="600" cy="742" rx="86" ry="14" fill="#E0561F" />
      <path d="M612 700 L586 598" stroke="#C7CDD3" strokeWidth="10" strokeLinecap="round" />
      <ellipse cx="585" cy="592" rx="16" ry="10" fill="#C7CDD3" />
      {/* the parent: leaning in, tipping their own bowl into the child's; their tea in the other hand */}
      <path d="M1010 1220 L1040 520 Q1120 470 1210 520 L1290 1220Z" fill="#5B2C46" />
      <circle cx="1122" cy="408" r="86" fill="#E7B48C" />
      <path d="M1040 412 Q1040 320 1124 316 Q1210 318 1208 400 Q1196 360 1150 356 Q1080 352 1040 412Z" fill="#3C2418" />
      <path d="M1060 560 Q960 600 850 640" stroke="#5B2C46" strokeWidth="62" strokeLinecap="round" fill="none" />
      <circle cx="832" cy="648" r="30" fill="#E7B48C" />
      <g transform="rotate(-128 790 640)"><path d="M720 630 L860 630 Q852 696 790 700 Q728 696 720 630Z" fill="#F3EFE5" /><ellipse cx="790" cy="630" rx="70" ry="15" fill="#E4DDCD" /></g>
      {[[748, 662], [728, 684], [705, 700], [684, 714], [664, 726], [640, 733]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={11} fill="none" stroke="#E0561F" strokeWidth={8} />)}
      <path d="M1190 600 Q1250 640 1236 700" stroke="#5B2C46" strokeWidth="56" strokeLinecap="round" fill="none" />
      <rect x="1196" y="660" width="80" height="94" rx="10" fill="#F3EFE5" />
      <path d="M1276 680 Q1316 690 1312 720 Q1306 744 1276 740" stroke="#F3EFE5" strokeWidth="12" fill="none" />
      <circle cx="1214" cy="700" r="28" fill="#E7B48C" />
    </g>
  </svg>
);
const SlideNan: React.FC = () => (
  <svg viewBox="0 0 1800 1200" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
    <defs>
      <PaperShadow id="ps8g2" />
      <linearGradient id="hall8g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F6CF84" /><stop offset="1" stopColor="#D49A4E" /></linearGradient>
    </defs>
    <rect width="1800" height="1200" fill="#9A4F35" />
    {Array.from({length: 20}).map((_, j) => <g key={j}>
      <rect x="0" y={j * 62} width="1800" height="6" fill="#C9B9A2" opacity="0.55" />
      {Array.from({length: 13}).map((_, i) => <rect key={i} x={(i * 150 + (j % 2) * 75) % 1800} y={j * 62} width="6" height="62" fill="#C9B9A2" opacity="0.5" />)}
    </g>)}
    <rect x="700" y="110" width="560" height="1010" fill="#E5DED0" />
    <rect x="740" y="150" width="480" height="970" fill="url(#hall8g)" />
    <rect x="1220" y="150" width="70" height="970" fill="#244A36" />
    <rect x="640" y="1110" width="680" height="90" fill="#BDB5A8" />
    <rect x="800" y="1060" width="360" height="56" rx="6" fill="#A07A4A" />
    <g filter="url(#ps8g2)">
      {/* Nan in her doorway */}
      <path d="M880 1060 L900 760 L1080 760 L1100 1060Z" fill="#4E5B73" />
      <path d="M866 790 Q872 560 990 540 Q1108 560 1114 790Z" fill="#8E7DB1" />
      <circle cx="990" cy="455" r="78" fill="#EDC3A3" />
      {[[930, 400], [962, 380], [998, 374], [1034, 384], [1060, 410], [918, 438], [1068, 446]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={30} fill="#DADAD6" />)}
      <circle cx="966" cy="462" r="18" fill="none" stroke="#2A2A2A" strokeWidth="5" />
      <circle cx="1016" cy="462" r="18" fill="none" stroke="#2A2A2A" strokeWidth="5" />
      <path d="M900 620 Q780 640 660 660" stroke="#8E7DB1" strokeWidth="54" strokeLinecap="round" fill="none" />
      <circle cx="648" cy="662" r="27" fill="#EDC3A3" />
      <g transform="rotate(-8 600 650)"><rect x="530" y="616" width="150" height="70" rx="4" fill="#BFD7AE" /><rect x="540" y="626" width="130" height="50" rx="3" fill="none" stroke="#7FA070" strokeWidth="3" />
        <text x="605" y="664" textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize="34" fill="#4E6E44">£20</text></g>
      {/* the parent's hand coming in to take it */}
      <path d="M-40 760 Q240 730 470 690" stroke="#5B2C46" strokeWidth="78" strokeLinecap="round" fill="none" />
      <path d="M470 664 Q530 650 560 668 Q540 700 480 716Z" fill="#E7B48C" />
    </g>
  </svg>
);
const SlideShop: React.FC = () => (
  <svg viewBox="0 0 1800 1200" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
    <defs>
      <PaperShadow id="ps8g3" />
      <linearGradient id="dusk8g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#262F5E" /><stop offset="1" stopColor="#6E5B8E" /></linearGradient>
    </defs>
    <rect width="1800" height="1200" fill="url(#dusk8g)" />
    <rect x="60" y="120" width="1680" height="980" fill="#3B3F4E" />
    <g filter="url(#ps8g3)">
      <rect x="110" y="170" width="1580" height="230" fill="#F3C531" />
      <text x="900" y="335" textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize="150" letterSpacing="6" fill="#141414">CASH LOANS</text>
      <rect x="150" y="430" width="1110" height="620" fill="#EAF2F5" />
      <rect x="1300" y="430" width="350" height="660" fill="#D9E6EC" />
      <rect x="1320" y="450" width="310" height="620" fill="none" stroke="#9AA6AE" strokeWidth="8" />
      <rect x="230" y="500" width="430" height="330" fill="#C8202F" />
      <text x="445" y="620" textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize="74" fill="#FFFFFF">APPROVED</text>
      <text x="445" y="720" textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize="56" fill="#FFFFFF">IN MINUTES</text>
      <rect x="720" y="500" width="470" height="330" fill="#F3C531" />
      <text x="955" y="640" textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize="72" fill="#141414">TODAY</text>
      <text x="955" y="740" textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize="58" fill="#141414">NO FUSS</text>
      {/* the parent, small, looking in */}
      <path d="M520 1050 L526 890 L548 890 L552 1050Z M566 1050 L570 890 L592 890 L598 1050Z" fill="#2A1622" />
      <path d="M506 900 Q512 790 559 780 Q606 790 612 900Z" fill="#5B2C46" />
      <circle cx="559" cy="745" r="34" fill="#2A1622" />
    </g>
    <rect x="0" y="1100" width="1800" height="100" fill="#4A4E5C" />
  </svg>
);
const SlideCar: React.FC<{yes: boolean}> = ({yes}) => (
  <svg viewBox="0 0 1800 1200" width="100%" height="100%" style={{position: 'absolute', inset: 0}}>
    <defs>
      <PaperShadow id="ps8g4" />
      <radialGradient id="sodium8g" cx="0.3" cy="0.08" r="0.75"><stop offset="0" stopColor="#F0A64E" stopOpacity="0.85" /><stop offset="0.45" stopColor="#B06A2C" stopOpacity="0.35" /><stop offset="1" stopColor="#101728" stopOpacity="0" /></radialGradient>
      <linearGradient id="carbody8g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6A7486" /><stop offset="0.5" stopColor="#3E4656" /><stop offset="1" stopColor="#262B36" /></linearGradient>
    </defs>
    <rect width="1800" height="1200" fill="#111A2C" />
    <rect width="1800" height="1200" fill="url(#sodium8g)" />
    <rect x="0" y="800" width="1800" height="400" fill="#262B39" />
    <path d="M520 800 L640 1200 L860 1200 L600 800Z" fill="#E9A04A" opacity="0.16" />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${60 + i * 420} 1200 L${210 + i * 420} 820`} stroke="#D9DCE2" strokeWidth="12" opacity="0.45" />)}
    <rect x="530" y="0" width="24" height="800" fill="#2E3240" />
    <path d="M490 96 L640 96 L620 132 L510 132Z" fill="#F6C27A" />
    <g filter="url(#ps8g4)">
      {/* the car faces right, so the driver's window (right-hand drive) is the one towards us */}
      <path d="M820 960 Q830 760 960 700 L1140 560 Q1200 520 1300 520 L1480 524 Q1560 530 1610 600 L1680 700 Q1770 720 1790 800 L1796 960Z" fill="url(#carbody8g)" />
      <path d="M1000 700 L1150 584 Q1196 556 1260 556 L1300 556 L1300 700Z" fill="#0A0E15" />
      <path d="M1330 556 L1470 560 Q1530 566 1570 620 L1610 700 L1330 700Z" fill="#141B26" />
      <rect x="1302" y="556" width="26" height="150" fill="#2C323F" />
      <path d="M840 780 L1790 780" stroke="#8C97AA" strokeWidth="6" opacity="0.6" />
      <circle cx="1000" cy="960" r="84" fill="#0E1015" /><circle cx="1000" cy="960" r="40" fill="#5A606C" />
      <circle cx="1600" cy="960" r="84" fill="#0E1015" /><circle cx="1600" cy="960" r="40" fill="#5A606C" />
      <rect x="1730" y="730" width="56" height="34" rx="8" fill="#F2E6C8" opacity="0.8" />
      {/* an arm out of the open window, holding out a roll of notes */}
      <path d="M1200 650 Q1060 640 950 622" stroke="#15181F" strokeWidth="66" strokeLinecap="round" fill="none" />
      <circle cx="928" cy="618" r="34" fill="#C99A7A" />
      <g transform="rotate(-6 870 610)"><rect x="790" y="580" width="140" height="62" rx="27" fill="#8DBB76" /><rect x="836" y="580" width="18" height="62" fill="#D23A33" /><rect x="790" y="590" width="140" height="8" fill="#B9DBA6" opacity="0.7" /></g>
      {/* the parent, stepping up to take it */}
      <g transform="translate(290 0)">
        <path d="M340 1080 L350 860 L384 860 L392 1080Z M410 1080 L418 860 L450 860 L458 1080Z" fill="#24121C" />
        <path d="M316 880 Q326 720 396 706 Q466 720 476 880Z" fill="#5B2C46" />
        <path d="M440 716 Q470 740 476 880 L452 880 Q450 760 430 724Z" fill="#E9A04A" opacity="0.55" />
        <path d="M450 760 Q500 700 556 668" stroke="#5B2C46" strokeWidth="34" strokeLinecap="round" fill="none" />
        <circle cx="396" cy="660" r="48" fill="#24121C" />
        <path d="M420 618 Q446 636 444 668" stroke="#E9A04A" strokeWidth="7" opacity="0.6" fill="none" />
      </g>
      {yes && <g>
        <path d="M1020 400 Q1020 300 1130 300 L1340 300 Q1450 300 1450 400 Q1450 500 1340 500 L1220 500 L1170 590 L1168 500 L1130 500 Q1020 500 1020 400Z" fill="#F5F2EA" />
        <text x="1235" y="438" textAnchor="middle" fontFamily="Hand" fontWeight={700} fontSize="130" fill="#141414">yes.</text>
      </g>}
    </g>
  </svg>
);
/** slide changes: the frame each new slide starts dropping in (beam dips for 4 frames) */
const CH8G = [133, 169, 209, 246];
const SLIDE_LUM = [1, 0.92, 1, 0.78, 0.8], SLIDE_TINT = ['255,226,192', '226,236,214', '255,240,188', '196,208,236', '196,208,236'];
const FactBlock: React.FC<{f: number; a: number; b: number; label: string; pre?: string; preLine?: boolean; big: string; sub: React.ReactNode; note?: string}> = ({f, a, b, label, pre, preLine, big, sub, note}) => {
  const lab = seg(f, a, a + 10), bg = seg(f, a + 6, a + 20), sb = seg(f, a + 12, a + 26), out = 1 - seg(f, b - 10, b);
  if (out <= 0 || f < a) return null;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: out}}>
      <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: 900, background: 'linear-gradient(90deg, rgba(3,5,10,.74), rgba(3,5,10,.42) 60%, rgba(3,5,10,0))', opacity: Math.max(lab, bg)}} />
      <div style={{position: 'absolute', left: 110, top: 300, width: 740, color: '#F2ECDF'}}>
        <div style={{fontFamily: 'Sans', fontWeight: 700, fontSize: 22, letterSpacing: '0.16em', opacity: lab, transform: `translateY(${(1 - lab) * 10}px)`}}>{label}</div>
        <div style={{height: 2, width: 420 * lab, background: 'rgba(242,236,223,.6)', margin: '18px 0 26px'}} />
        <div style={{opacity: bg, transform: `translateY(${(1 - E.out(bg)) * 16}px)`}}>
          {pre && <span style={{fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 54, color: 'rgba(242,236,223,.85)', display: preLine ? 'block' : 'inline', marginBottom: preLine ? 4 : 0}}>{pre} </span>}
          <span style={{fontFamily: 'CaslonD', fontSize: 150, lineHeight: 1, color: C.amber, whiteSpace: 'nowrap'}}>{big}</span>
        </div>
        <div style={{fontFamily: 'Caslon', fontSize: 44, lineHeight: 1.18, marginTop: 14, opacity: sb, transform: `translateY(${(1 - E.out(sb)) * 12}px)`}}>{sub}</div>
        {note && <div style={{fontFamily: 'Sans', fontSize: 26, letterSpacing: '0.06em', marginTop: 22, color: 'rgba(242,236,223,.8)', opacity: sb}}>{note}</div>}
      </div>
    </div>
  );
};
const G8: Shot['el'] = (f, d) => {
  /* which slide, and the carousel's clunk: beam dips, the new slide drops in a touch high and soft, then settles */
  let k = 0, since = f + 40;
  for (const c of CH8G) if (f >= c + 2) { k++; since = f - (c + 2); }
  let beam = 1;
  CH8G.forEach((c) => { const i = f - c; if (i >= 0 && i < 5) beam = Math.min(beam, [0.3, 0.06, 0.04, 0.3, 0.75][i]); });
  const jolt = 14 * Math.exp(-since / 2.2) * Math.cos(since * 1.5), soft = 3.2 * (1 - seg(since, 0, 9, E.out));
  const lum = SLIDE_LUM[k] * beam, tint = SLIDE_TINT[k];
  const slide = [<SlideTea key="t" />, <SlideNan key="n" />, <SlideShop key="s" />, <SlideCar key="c" yes={false} />, <SlideCar key="y" yes /> ][k];
  /* the camera threads the beam */
  const P: V = [
    spline(f, [[0, -190], [60, -110], [112, 170], [170, -110], [225, -220], [d, -140]]),
    spline(f, [[0, 760], [60, 450], [112, 40], [170, -1250], [225, -1850], [d, -2110]]),
    spline(f, [[0, 660], [60, 700], [112, 660], [170, 900], [225, 1180], [d, 1330]]),
  ];
  const Tg: V = [
    spline(f, [[0, -640], [60, -560], [126, -200], [175, 0], [d, 0]]),
    spline(f, [[0, -3600], [d, -3600]]),
    spline(f, [[0, 1260], [60, 1290], [112, 1320], [175, 1370], [d, 1400]]),
  ];
  const cam = lookAt(P, Tg, {fov: spline(f, [[0, 36], [112, 40], [d, 46]]), roll: Math.sin(f * 0.05) * 0.6});
  const glow = (a: number) => `rgba(${tint},${(a * lum).toFixed(3)})`;
  const beamPaint = (p: number[]) => {
    const R = Math.hypot((p[2] + p[4]) / 2 - p[0], (p[3] + p[5]) / 2 - p[1]);
    return `radial-gradient(circle at ${p[0].toFixed(1)}px ${p[1].toFixed(1)}px, ${glow(0.2)} 0px, ${glow(0.075)} ${(R * 0.25).toFixed(0)}px, ${glow(0.03)} ${(R * 0.6).toFixed(0)}px, ${glow(0.018)} ${R.toFixed(0)}px)`;
  };
  /* the lens barrel: an 8-sided prism along -y */
  const barrel = Array.from({length: 8}).map((_, i) => {
    const th = (i / 8) * Math.PI * 2, ap = 38.8, side = 34.8, u: V = [0, -1, 0], v: V = [-Math.sin(th), 0, Math.cos(th)];
    const o: V = [ap * Math.cos(th) - v[0] * side / 2, 150, 505 + ap * Math.sin(th) - v[2] * side / 2];
    const shade = 0.35 + 0.4 * (Math.sin(th) * 0.5 + 0.5);
    return <Plane3 key={i} o={o} u={u} v={v} w={80} h={side}><div style={{position: 'absolute', inset: 0, background: mixHex('#141210', '#6A6258', shade)}} /></Plane3>;
  });
  const mug = Array.from({length: 10}).map((_, i) => {
    const th = (i / 10) * Math.PI * 2, r = 44, side = 2 * r * Math.tan(Math.PI / 10), u: V = [-Math.sin(th), Math.cos(th), 0], v: V = [0, 0, -1];
    const o: V = [310 + r * Math.cos(th) - u[0] * side / 2, 430 + r * Math.sin(th) - u[1] * side / 2, 432];
    return <Plane3 key={i} o={o} u={u} v={v} w={side} h={100}><div style={{position: 'absolute', inset: 0, background: mixHex('#3A3630', '#B9B2A4', 0.3 + 0.5 * (Math.cos(th - 2.4) * 0.5 + 0.5))}} /></Plane3>;
  });
  const BOOKS = [['#8E2E2A', 330], ['#2B3A5E', 370], ['#3F5E3A', 410]] as const;
  return (
    <>
      <Stage cam={cam} bg="#07080C">
        {/* room: carpet, walls, ceiling, all lit only by what bounces off the sheet */}
        <Obj p={[0, -600, 0]} w={5200} h={6000} flat>
          <div style={{position: 'absolute', inset: 0, background: '#141016'}} />
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('grain3.png')})`, backgroundSize: '160px 160px', opacity: 0.25}} />
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 40% 30% at 50% 8%, ${glow(0.16)}, rgba(0,0,0,0) 100%)`}} />
        </Obj>
        <Obj p={[0, SCR_Y, 1300]} r={[-90, 0, 0]} w={5200} h={2600} flat>
          <div style={{position: 'absolute', inset: 0, background: '#15141A'}} />
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('wallpaper.png')})`, backgroundSize: '140px 140px', opacity: 0.16}} />
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 30% 40% at 50% 54%, ${glow(0.3)}, ${glow(0.06)} 60%, rgba(0,0,0,0) 100%)`}} />
        </Obj>
        <Obj p={[-2600, -600, 1300]} r={[-90, 0, -90]} w={6000} h={2600} flat><div style={{position: 'absolute', inset: 0, background: `linear-gradient(90deg, rgba(0,0,0,0) 40%, ${glow(0.05)}), #0F0E13`}} /></Obj>
        <Obj p={[2600, -600, 1300]} r={[-90, 0, 90]} w={6000} h={2600} flat><div style={{position: 'absolute', inset: 0, background: `linear-gradient(270deg, rgba(0,0,0,0) 40%, ${glow(0.05)}), #0F0E13`}} /></Obj>
        <Obj p={[0, -600, 2600]} r={[180, 0, 0]} w={5200} h={6000} flat><div style={{position: 'absolute', inset: 0, background: '#0C0B10'}} /></Obj>
        {/* drawn curtains on the right wall, the street lamp outside leaking round them; a radiator under the sheet */}
        <Obj p={[2590, -900, 1350]} r={[-90, 0, 90]} w={1500} h={1900} flat>
          <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(90deg, #2A1E22 0 70px, #1C1418 70px 120px)'}} />
          <div style={{position: 'absolute', left: '49.5%', width: 10, top: 0, bottom: 0, background: '#F0A050', opacity: 0.55, boxShadow: '0 0 40px 12px rgba(240,160,80,.25)'}} />
          <div style={{position: 'absolute', left: 0, right: 0, top: -14, height: 18, background: '#F0A050', opacity: 0.35}} />
        </Obj>
        <Obj p={[0, SCR_Y + 40, 330]} r={[-90, 0, 0]} w={1400} h={560} flat>
          <div style={{position: 'absolute', inset: 0, background: 'repeating-linear-gradient(90deg, #26252B 0 46px, #1A191E 46px 60px)', borderRadius: 8}} />
          <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${glow(0.12)}, rgba(0,0,0,0) 60%)`, borderRadius: 8}} />
        </Obj>
        {/* the bedsheet, pinned, and the picture on it */}
        <Obj p={[0, SCR_Y + 8, IMG_Z + 40]} r={[-90, 0, 0]} w={2240} h={1560} flat>
          <div style={{position: 'absolute', inset: 0, background: '#3A3936', boxShadow: '0 10px 30px rgba(0,0,0,.5)'}} />
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 52% 50% at 50% 52%, ${glow(0.35)}, rgba(0,0,0,0) 100%)`}} />
          {[[60, 40], [2160, 40], [60, 1500], [2160, 1500]].map(([x, y], i) => <div key={i} style={{position: 'absolute', left: x - 12, top: y - 12, width: 24, height: 24, borderRadius: 12, background: i % 2 ? '#B8322E' : '#2E5AA8', boxShadow: '0 3px 4px rgba(0,0,0,.5)'}} />)}
        </Obj>
        <Obj p={[0, SCR_Y + 14, IMG_Z]} r={[-90, 0, 0]} w={IMG_W} h={IMG_H} flat>
          <div style={{position: 'absolute', inset: 0, borderRadius: 22, overflow: 'hidden', opacity: lum, transform: `translateY(${jolt.toFixed(2)}px)`, filter: `blur(${(0.7 + soft).toFixed(2)}px) saturate(1.12) contrast(1.04)`,
            boxShadow: `0 0 90px 30px ${glow(0.14)}`}}>
            {slide}
            <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 70% at 50% 50%, rgba(255,246,228,.10) 0%, rgba(0,0,0,0) 45%, rgba(10,6,2,.5) 100%)'}} />
            <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('grain0.png')})`, backgroundSize: '300px 300px', opacity: 0.12}} />
          </div>
          {/* the sheet's folds run across the picture too */}
          {[[18, -6, 0.1], [44, 4, 0.07], [71, -3, 0.09]].map(([l, rot, a], i) => <div key={i} style={{position: 'absolute', left: `${l}%`, top: -60, width: 70, bottom: -60, transform: `rotate(${rot}deg)`,
            background: `linear-gradient(90deg, rgba(0,0,0,0), rgba(0,0,0,${a}) 45%, rgba(255,250,240,${(a * 0.7 * lum).toFixed(3)}) 60%, rgba(0,0,0,0))`}} />)}
        </Obj>
        {/* coffee table, a stack of books, the projector and its carousel, the cold tea */}
        <Obj p={[0, 380, 330]} w={1300} h={720} flat>
          <div style={{position: 'absolute', inset: 0, background: '#4A3122', borderRadius: 6}} />
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('grain1.png')})`, backgroundSize: '220px 220px', opacity: 0.4, borderRadius: 6}} />
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 50% 40% at 50% 0%, ${glow(0.12)}, rgba(0,0,0,0))`}} />
        </Obj>
        {BOOKS.map(([col, z0], i) => <React.Fragment key={i}>
          <Obj p={[6 * i - 6, 300 + 4 * i, z0 + 40]} w={310 - i * 8} h={330 - i * 6} flat><div style={{position: 'absolute', inset: 0, background: '#E9E1CF'}} /><div style={{position: 'absolute', inset: 0, border: `6px solid ${col}`}} /></Obj>
          <Obj p={[6 * i - 6, 300 + 4 * i + (330 - i * 6) / 2, z0 + 20]} r={[-90, 0, 0]} w={310 - i * 8} h={40} flat><div style={{position: 'absolute', inset: 0, background: col, borderTop: '3px solid rgba(255,255,255,.12)'}} /></Obj>
          <Obj p={[6 * i - 6 - (310 - i * 8) / 2, 300 + 4 * i, z0 + 20]} r={[-90, 0, -90]} w={330 - i * 6} h={40} flat><div style={{position: 'absolute', inset: 0, background: `repeating-linear-gradient(0deg, #EDE5D3 0 3px, #CFC6B2 3px 5px)`}} /></Obj>
          <Obj p={[6 * i - 6 + (310 - i * 8) / 2, 300 + 4 * i, z0 + 20]} r={[-90, 0, 90]} w={330 - i * 6} h={40} flat><div style={{position: 'absolute', inset: 0, background: mixHex(col, '#000000', 0.25)}} /></Obj>
        </React.Fragment>)}
        <Obj p={[0, 300, 562]} w={260} h={300} flat><div style={{position: 'absolute', inset: 0, background: '#BBA884', borderRadius: 10, boxShadow: 'inset 0 0 0 6px #A08E6A'}} /></Obj>
        <Obj p={[0, 450, 506]} r={[-90, 0, 0]} w={260} h={112} flat><div style={{position: 'absolute', inset: 0, background: '#8E7C5E'}} />{Array.from({length: 7}).map((_, i) => <div key={i} style={{position: 'absolute', left: 40 + i * 28, top: 30, width: 12, height: 52, borderRadius: 6, background: '#2A1A0E', boxShadow: 'inset 0 0 6px rgba(255,150,60,.9)'}} />)}</Obj>
        <Obj p={[0, 150, 506]} r={[-90, 0, 180]} w={260} h={112} flat><div style={{position: 'absolute', inset: 0, background: '#9C8A6A'}} /></Obj>
        <Obj p={[-130, 300, 506]} r={[-90, 0, 90]} w={300} h={112} flat><div style={{position: 'absolute', inset: 0, background: '#7A6A50'}} /><div style={{position: 'absolute', left: 0, right: 0, top: 70, height: 10, background: '#4E3E2A'}} /></Obj>
        <Obj p={[130, 300, 506]} r={[-90, 0, -90]} w={300} h={112} flat><div style={{position: 'absolute', inset: 0, background: '#A6936E'}} /><div style={{position: 'absolute', left: 0, right: 0, top: 70, height: 10, background: '#5E4C34'}} /></Obj>
        {barrel}
        <Obj p={[0, 70, 505]} r={[-90, 0, 180]} w={84} h={84} flat><div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,252,240,${(0.95 * beam).toFixed(3)}) 0%, rgba(255,240,210,${(0.6 * beam).toFixed(3)}) 45%, #2A2622 72%)`}} /></Obj>
        <Obj p={[0, 300, 566]} w={250} h={250} flat><div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: '#2B2723', boxShadow: 'inset 0 0 0 10px #3A352F'}} /><div style={{position: 'absolute', left: 90, top: 90, width: 70, height: 70, borderRadius: '50%', background: '#4A433C'}} /></Obj>
        {Array.from({length: 16}).map((_, i) => {
          const th = (i / 16) * Math.PI * 2, r = 128, side = 2 * r * Math.tan(Math.PI / 16), u: V = [-Math.sin(th), Math.cos(th), 0];
          return <Plane3 key={'rim' + i} o={[r * Math.cos(th) - u[0] * side / 2, 300 + r * Math.sin(th) - u[1] * side / 2, 602]} u={u} v={[0, 0, -1]} w={side} h={36}>
            <div style={{position: 'absolute', inset: 0, background: mixHex('#1E1B18', '#5E564C', 0.5 + 0.5 * Math.cos(th - 2.2)), borderTop: '3px solid #6E665A'}} /></Plane3>;
        })}
        <Obj p={[0, 300, 600]} w={60} h={60} flat><div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%, #7A7064, #3A342E)'}} /></Obj>
        {Array.from({length: 24}).map((_, i) => {
          const ph = (i / 24) * 360 + 7.5 * seg(f, 0, d), r = 100, x = r * Math.cos((ph * Math.PI) / 180), y = 300 + r * Math.sin((ph * Math.PI) / 180);
          return <Obj key={i} p={[x, y, 592]} r={[-90, 0, ph]} w={46} h={46} flat><div style={{position: 'absolute', inset: 0, background: mixHex('#5E584E', '#8C8476', 0.5 + 0.5 * Math.cos((ph * Math.PI) / 180 - 2.2)), borderRadius: 3}} /><div style={{position: 'absolute', left: 9, top: 11, width: 28, height: 22, background: mixHex('#2A1E18', '#1E2430', rnd(i, 140))}} /></Obj>;
        })}
        {mug}
        <Obj p={[310, 430, 532]} w={88} h={88} flat><div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: '#BDB6A8'}} /><div style={{position: 'absolute', inset: 7, borderRadius: '50%', background: 'radial-gradient(circle at 45% 40%, #6A4426, #3E2614)'}} /><div style={{position: 'absolute', inset: 12, borderRadius: '50%', border: '2px solid rgba(200,170,130,.35)'}} /></Obj>
        <Obj p={[364, 430, 490]} r={[-90, 0, 0]} w={44} h={60} flat><div style={{position: 'absolute', inset: 0, borderRadius: 22, border: '10px solid #A9A295', borderLeft: 'none'}} /></Obj>
        {/* the beam: a cone of light from the lens to the sheet */}
        {IMG_CORNERS.map((c, i) => <Tri3 key={'b' + i} a={LENS} b={c} c={IMG_CORNERS[(i + 1) % 4]} paint={beamPaint} />)}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 72% at 50% 46%, rgba(0,0,0,0) 52%, rgba(0,0,0,.5) 100%)'}} />
      <FactBlock f={f} a={14} b={126} label="PARENTS OF PRIMARY-AGE CHILDREN" pre="nearly" big="1 in 3" sub={<>skipped meals at least once a week<br />so their children could eat.</>} />
      <Src text="Comic Relief & Sainsbury's: Censuswide survey of 2,010 UK parents, May 2026" op={seg(f, 14, 30) * (1 - seg(f, 116, 126))} />
      <FactBlock f={f} a={212} b={d + 30} label="ILLEGAL MONEY LENDERS" pre="an estimated" preLine big="2 million" sub={<>people across the UK<br />are likely borrowing from one.</>} />
      <Src text="Centre for Social Justice, Swimming with Sharks: an update, June 2026" op={seg(f, 214, 230)} />
    </>
  );
};

/* ---------- 8H: a care-home lounge in the evening. The carer is a paper puppet cut from the same floral wallpaper as the
   wall behind her, printed for exactly one viewpoint. She walks in with a cup of tea while the camera arcs round; on
   "invisible" the camera reaches that viewpoint and she is gone: only her shadow, her fob watch and the tea are left, and the
   tea floats on to a resident's side table by itself. Visitors walk straight past while the camera pans on its nodal point,
   so she stays hidden. On "don't even see themselves" the camera breaks away and she shows again, already walking on to the
   next resident ---------- */
const PL8H = {left: -2600, y: 300, w: 4000, h: 1800};           // the plane she moves in: x from -2600, 300 off the wall, z 0..1800
const WALL = {x0: 0, z0: 1300, w: 6400, h: 2600};
const HA: V = [-100, 3000, 1300];                                // the one viewpoint her print is made for
const LAMP8H: V = [-1600, 1300, 1500];                           // standard lamp, out of shot front-left: throws her shadow
const SH8H = LAMP8H[1] / (LAMP8H[1] - PL8H.y);                   // her shadow's scale on the wall
const wallLocal = (x: number, z: number) => [x - (WALL.x0 - WALL.w / 2), WALL.z0 + WALL.h / 2 - z];
/* the puppet. Every piece winds the same way, so one nonzero path is the union of them all */
const f1 = (v: number) => +v.toFixed(1);
const cap8 = (x1: number, y1: number, x2: number, y2: number, r: number) => {
  const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1e-6, nx = (-dy / l) * r, ny = (dx / l) * r;
  return `M${f1(x1 + nx)} ${f1(y1 + ny)}L${f1(x2 + nx)} ${f1(y2 + ny)}A${r} ${r} 0 0 0 ${f1(x2 - nx)} ${f1(y2 - ny)}L${f1(x1 - nx)} ${f1(y1 - ny)}A${r} ${r} 0 0 0 ${f1(x1 + nx)} ${f1(y1 + ny)}Z`;
};
const ell8 = (cx: number, cy: number, rx: number, ry: number) => `M${f1(cx - rx)} ${f1(cy)}A${rx} ${ry} 0 0 0 ${f1(cx + rx)} ${f1(cy)}A${rx} ${ry} 0 0 0 ${f1(cx - rx)} ${f1(cy)}Z`;
/** moves every coordinate pair of an absolute M/L/Q/C path */
const shift8 = (d: string, ox: number, oy: number) => {
  let i = 0;
  return d.replace(/-?\d+(\.\d+)?/g, (n) => String(f1(+n + (i++ % 2 ? oy : ox))));
};
/* her tunic and the top of her trousers, facing +x, feet at y 0 (standing) */
const BODY8H = 'M-40 -1440 C-82 -1430 -106 -1402 -110 -1362 L-122 -1200 Q-120 -1120 -106 -1060 Q-126 -980 -136 -900 L-144 -760 L142 -760 L128 -900 Q114 -980 100 -1060 Q142 -1140 136 -1222 Q130 -1312 96 -1348 Q62 -1384 42 -1436 Z';
const NOSE8H = 'M88 -1566 L88 -1500 L122 -1516 Z';
/** x: where she stands; th: leg swing (rad); sw: arm swing (rad); carry: 1 = both hands out with the cup */
const carer8H = (x: number, th: number, sw: number, carry: number) => {
  const L = 760, drop = L * (1 - Math.cos(th)), ox = x - PL8H.left, oy = PL8H.h;
  const C = (x1: number, y1: number, x2: number, y2: number, r: number) => cap8(ox + x1, oy + y1, ox + x2, oy + y2, r);
  const parts: string[] = [];
  const hip = [-10, -L * Math.cos(th)];
  for (const s of [1, -1]) {
    const a = s * th, ax = hip[0] + 720 * Math.sin(a), ay = hip[1] + 720 * Math.cos(a);
    parts.push(C(hip[0], hip[1], ax, ay, 64), C(ax - 24, -32, ax + 86, -32, 32));
  }
  parts.push(shift8(BODY8H, ox, oy + drop), shift8(NOSE8H, ox, oy + drop), C(0, -1455 + drop, 6, -1395 + drop, 42));
  parts.push(ell8(ox + 12, oy - 1532 + drop, 90, 104), ell8(ox - 84, oy - 1574 + drop, 48, 46));
  let hand: number[] = [0, 0];
  for (const [k, sx, sy, s, ec, hc] of [[0, 8, -1358, 1, [40, -1112], [206, -1090]], [1, -6, -1350, -1, [30, -1104], [196, -1084]]] as const) {
    const au = s * sw, eh = [sx + 250 * Math.sin(au), sy + 250 * Math.cos(au)], af = au + 0.22, hh = [eh[0] + 236 * Math.sin(af), eh[1] + 236 * Math.cos(af)];
    const e = [lerp(eh[0], ec[0], carry), lerp(eh[1], ec[1], carry) + drop], h = [lerp(hh[0], hc[0], carry), lerp(hh[1], hc[1], carry) + drop];
    parts.push(C(sx, sy + drop, e[0], e[1], 44), C(e[0], e[1], h[0], h[1], 38), ell8(ox + h[0], oy + h[1], 40, 36));
    if (k === 0) hand = h;
  }
  return {d: parts.join(''), hand, drop};
};
/** where she is: walks in and stops, stands, then walks on */
const carerX8H = (f: number) => {
  if (f < 24) return -970 + 22 * f;
  if (f < 46) { const u = f - 24; return -442 + 22 * u - 0.5 * u * u; }
  if (f < 194) return -200;
  const u = f - 194;
  return -200 + (u < 14 ? (13 / 28) * u * u : 91 + 13 * (u - 14));
};
const Wallpaper8H: React.FC<{id: string}> = ({id}) => (
  <svg width={WALL.w} height={WALL.h} style={{position: 'absolute', left: 0, top: 0}}>
    <defs>
      <pattern id={id} x="0" y="0" width="240" height="240" patternUnits="userSpaceOnUse">
        <rect width="240" height="240" fill="#EDE2CC" />
        <rect x="0" y="0" width="34" height="240" fill="#CDD5BB" /><rect x="120" y="0" width="34" height="240" fill="#CDD5BB" />
        {[[77, 60], [197, 180]].map(([x, y], i) => <g key={i}>
          <path d={`M${x} ${y + 34} Q${x - 4} ${y + 60} ${x + 6} ${y + 82}`} stroke="#6F8D5C" strokeWidth="4" fill="none" />
          <path d={`M${x} ${y + 50} Q${x - 26} ${y + 40} ${x - 30} ${y + 58} Q${x - 14} ${y + 64} ${x} ${y + 50}Z M${x + 2} ${y + 62} Q${x + 26} ${y + 52} ${x + 32} ${y + 68} Q${x + 14} ${y + 76} ${x + 2} ${y + 62}Z`} fill="#7E9A68" />
          <circle cx={x} cy={y + 18} r="20" fill="#C9788D" /><circle cx={x - 8} cy={y + 12} r="11" fill="#D995A6" /><circle cx={x + 3} cy={y + 20} r="7" fill="#A85570" />
          <circle cx={x - 22} cy={y + 2} r="7" fill="#E3B6C2" /><circle cx={x + 22} cy={y + 4} r="6" fill="#E3B6C2" />
        </g>)}
      </pattern>
    </defs>
    <rect width={WALL.w} height={WALL.h} fill={`url(#${id})`} />
  </svg>
);
/** everything on the back wall, lighting and her shadow included: drawn twice, once as the wall and once (re-projected) as her */
const WallFace8H: React.FC<{id: string; sil: string; sx: number}> = ({id, sil, sx}) => {
  const [dx, dz] = wallLocal(-2350, 1050), [px, pz] = wallLocal(-60, 1540), [wx, wz] = wallLocal(1300, 1500), [ex, ez] = wallLocal(-2350, 2260);
  const [l1x, l1z] = wallLocal(-500, 1350), [l2x, l2z] = wallLocal(-1330, 1150);
  /* her shadow from the standard lamp: her outline scaled about the lamp's projection on the wall */
  const [ax, ay] = wallLocal(LAMP8H[0] + SH8H * (PL8H.left - LAMP8H[0]), LAMP8H[2] + SH8H * (PL8H.h - LAMP8H[2]));
  const bx = sx - PL8H.left - 240, bw = 560, bh = PL8H.h;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: WALL.w, height: WALL.h, overflow: 'hidden'}}>
      <Wallpaper8H id={id} />
      {/* fire door with its wired-glass panel, the green running-man sign above */}
      <div style={{position: 'absolute', left: dx - 520, top: dz - 1050, width: 1040, height: 2100, background: '#B9A27E', boxShadow: 'inset 0 0 0 26px #8E7A5C'}}>
        <div style={{position: 'absolute', left: 330, top: 260, width: 380, height: 620, background: '#2A3242', boxShadow: 'inset 0 0 0 10px #6E6250', backgroundImage: 'repeating-linear-gradient(45deg, rgba(200,210,220,.18) 0 2px, rgba(0,0,0,0) 2px 40px), repeating-linear-gradient(-45deg, rgba(200,210,220,.18) 0 2px, rgba(0,0,0,0) 2px 40px)'}} />
        <div style={{position: 'absolute', left: 120, top: 1080, width: 800, height: 40, background: '#C8C8C4', borderRadius: 8}} />
      </div>
      <div style={{position: 'absolute', left: ex - 300, top: ez - 100, width: 600, height: 200, background: '#18A55A', borderRadius: 8, boxShadow: '0 0 60px 20px rgba(60,220,120,.35)'}}>
        <svg viewBox="0 0 600 200" width="600" height="200"><circle cx="150" cy="44" r="18" fill="#F4FFF6" /><path d="M150 66 L130 120 L96 150 M138 96 L180 110 L200 90 M130 120 L170 160 L160 190 M150 70 L110 80 L100 110" stroke="#F4FFF6" strokeWidth="18" strokeLinecap="round" fill="none" />
          <rect x="250" y="40" width="20" height="120" fill="#F4FFF6" /><path d="M330 100 L520 100 M460 50 L520 100 L460 150" stroke="#F4FFF6" strokeWidth="24" fill="none" /></svg>
      </div>
      {/* a framed seaside print */}
      <div style={{position: 'absolute', left: px - 380, top: pz - 270, width: 760, height: 540, background: '#4A3424', padding: 30, boxSizing: 'border-box', boxShadow: '6px 10px 20px rgba(0,0,0,.35)'}}>
        <div style={{position: 'absolute', inset: 30, background: '#F2EEE2', padding: 40}}>
          <svg viewBox="0 0 620 400" width="100%" height="100%" preserveAspectRatio="none" style={{display: 'block'}}>
            <rect width="620" height="200" fill="#9CC3D9" /><rect y="190" width="620" height="90" fill="#3E7E9A" /><rect y="270" width="620" height="130" fill="#E6CF98" />
            {[[150, 300], [300, 316]].map(([x, y], i) => <g key={i}><path d={`M${x} ${y} L${x + 40} ${y - 70} L${x + 110} ${y - 70} L${x + 80} ${y}Z`} fill={i ? '#D4473A' : '#3A6EA8'} /><path d={`M${x + 20} ${y} L${x + 54} ${y - 62} M${x + 50} ${y} L${x + 86} ${y - 62}`} stroke="#F4F0E6" strokeWidth="10" /></g>)}
            <circle cx="520" cy="70" r="34" fill="#F6E7A8" />
          </svg>
        </div>
      </div>
      {/* the window: evening, net curtains */}
      <div style={{position: 'absolute', left: wx - 420, top: wz - 620, width: 840, height: 1240, background: 'linear-gradient(180deg, #1A2848, #33456E)', boxShadow: 'inset 0 0 0 34px #E6E0D2'}}>
        <div style={{position: 'absolute', inset: 34, backgroundImage: 'radial-gradient(circle, rgba(240,240,236,.32) 2px, rgba(0,0,0,0) 3px)', backgroundSize: '18px 18px'}} />
        <div style={{position: 'absolute', left: 34, right: 34, top: 34, height: 140, background: 'repeating-linear-gradient(90deg, rgba(240,236,226,.7) 0 30px, rgba(220,214,200,.55) 30px 60px)'}} />
        <div style={{position: 'absolute', left: 410, width: 20, top: 34, bottom: 34, background: '#E6E0D2'}} />
      </div>
      {/* her shadow on the wall (soft, from the standard lamp) */}
      <svg viewBox={`${bx} 0 ${bw} ${bh}`} width={bw * SH8H} height={bh * SH8H} style={{position: 'absolute', left: ax + SH8H * bx, top: ay, opacity: 0.3, filter: 'blur(16px)', overflow: 'visible'}}><path d={sil} fill="#1A0E10" /></svg>
      {/* the room's light, as it falls on the wall */}
      <div style={{position: 'absolute', inset: 0, background: 'rgba(14,10,22,.46)'}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle 1700px at ${l1x}px ${l1z}px, rgba(255,196,124,.36), rgba(255,180,110,.12) 50%, rgba(0,0,0,0) 100%)`}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle 650px at ${l2x}px ${l2z}px, rgba(255,206,140,.42), rgba(0,0,0,0) 100%)`}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle 1100px at ${wx}px ${wz}px, rgba(120,150,210,.16), rgba(0,0,0,0) 100%)`}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle 700px at ${ex}px ${ez}px, rgba(60,210,120,.2), rgba(0,0,0,0) 100%)`}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,.4), rgba(0,0,0,0) 28%, rgba(0,0,0,0) 80%, rgba(0,0,0,.25))'}} />
    </div>
  );
};
/** a visitor in profile, walking to the right. ph: stride phase */
const Visitor8H: React.FC<{ph: number; coat: string; legs: string; skin: string; hair: string; grey?: boolean; flowers?: boolean; bag?: boolean}> = ({ph, coat, legs, skin, hair, grey, flowers, bag}) => {
  const s = Math.sin(ph), th = s * 22, drop = 160 * (1 - Math.cos((th * Math.PI) / 180)), hy = 236 + drop, sw = -s * 20;
  const dk = (c: string, k: number) => mixHex(c, '#000000', k);
  const leg = (a: number, c: string) => (
    <g transform={`rotate(${a.toFixed(2)} 100 ${hy.toFixed(2)})`}>
      <path d={`M89 ${hy} L91 ${hy + 150} L111 ${hy + 150} L113 ${hy}Z`} fill={c} />
      <path d={`M87 ${hy + 145} L122 ${hy + 147} Q133 ${hy + 151} 131 ${hy + 160} L87 ${hy + 160}Z`} fill="#18151B" />
    </g>
  );
  const arm = (a: number, c: string, extra?: React.ReactNode) => (
    <g transform={`rotate(${a.toFixed(2)} 104 ${(112 + drop).toFixed(2)})`}>
      <path d={`M97 ${108 + drop} L99 ${212 + drop} L112 ${212 + drop} L112 ${108 + drop}Z`} fill={c} />
      <circle cx="105.5" cy={216 + drop} r="7.5" fill={skin} />
      {extra}
    </g>
  );
  return (
    <svg viewBox="0 0 200 400" width="100%" height="100%" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      {leg(-th, dk(legs, 0.3))}
      {arm(-sw, dk(coat, 0.3))}
      <g transform={`translate(0 ${drop.toFixed(2)})`}>
        <path d="M80 104 Q100 92 122 102 L137 262 L67 262 Z" fill={coat} />
        <path d="M101 96 L113 122 L105 128 L96 104Z" fill={dk(coat, 0.2)} />
        <rect x="96" y="76" width="15" height="26" fill={dk(skin, 0.08)} />
        <path d="M82 48 Q88 31 106 31 Q123 32 127 47 L128 52 L135 63 L128 66 L129 71 L126.5 73.5 L128 76.5 Q127 84 115 85.5 Q104 86 97 80 Q84 74 82 62Z" fill={skin} />
        <circle cx="117.5" cy="52" r="2.5" fill="#2A1E1A" />
        <path d="M122.5 73.8 L126 73.6" stroke={dk(skin, 0.4)} strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="99" cy="60" rx="4" ry="6.5" fill={dk(skin, 0.14)} />
        {grey
          ? <path d="M80 58 Q79 30 104 31 Q125 31 128 47 Q116 40 104 42 Q94 46 93 60 Q89 68 82 68Z" fill={hair} />
          : <path d="M78 68 Q74 30 104 30 Q129 30 128 48 Q113 38 101 46 Q97 64 94 86 Q80 84 78 68Z" fill={hair} />}
      </g>
      {leg(th, legs)}
      {flowers ? (
        <g transform={`translate(0 ${drop.toFixed(2)})`}>
          <path d="M98 108 L104 168 L117 166 L112 106Z" fill={dk(coat, 0.1)} />
          <path d="M105 158 L146 148 L149 161 L109 172Z" fill={dk(coat, 0.1)} />
          <circle cx="149" cy="155" r="7.5" fill={skin} />
          <g transform="translate(150 152) rotate(28)">
            <path d="M0 0 L-8 -52 M0 0 L3 -58 M0 0 L12 -50 M0 0 L-2 -46" stroke="#4E7A3A" strokeWidth="3" />
            <circle cx="-9" cy="-54" r="9" fill="#E8C34A" /><circle cx="4" cy="-60" r="9" fill="#D9627A" /><circle cx="14" cy="-50" r="8" fill="#F2F0EA" /><circle cx="-1" cy="-47" r="7" fill="#9A5AA0" />
            <path d="M-4 4 L4 4 L19 -40 L-19 -40Z" fill="#DCE8EE" opacity="0.9" />
          </g>
        </g>
      ) : arm(sw, dk(coat, 0.1), bag && (
        <g transform={`translate(105.5 ${222 + drop})`}>
          <path d="M-8 0 Q0 -14 8 0" stroke="#BDB6A6" strokeWidth="3" fill="none" />
          <path d="M-15 0 L15 0 L19 48 L-19 48Z" fill="#ECE9E1" /><path d="M-11 14 L11 14" stroke="#4A7A9A" strokeWidth="4" />
        </g>
      ))}
    </svg>
  );
};
const H8: Shot['el'] = (f, d) => {
  /* the camera: an arc in to the one viewpoint (arriving on "invisible"), a nodal pan with the visitors, then off with her */
  const P: V = [
    spline(f, [[0, 1100], [40, 520], [72, HA[0]], [182, HA[0]], [d, 700]]),
    spline(f, [[0, 2500], [40, 2900], [72, HA[1]], [182, HA[1]], [d, 2700]]),
    spline(f, [[0, 1200], [40, 1270], [72, HA[2]], [182, HA[2]], [d, 1350]]),
  ];
  const Tg: V = [
    spline(f, [[0, 120], [72, -100], [110, -80], [182, 420], [d, 560]]),
    0,
    spline(f, [[0, 1050], [72, 1100], [182, 1060], [d, 1050]]),
  ];
  const cam = lookAt(P, Tg, {fov: 40});
  /* her print: the wall re-projected through the viewpoint onto her plane (parallel planes: a uniform scale + offset) */
  const t = HA[1] / (HA[1] - PL8H.y);
  const Ox = HA[0] * (1 - t) + t * PL8H.left - WALL.x0 + WALL.w / 2, Oy = WALL.z0 + WALL.h / 2 - HA[2] * (1 - t) - t * PL8H.h;
  const off = Math.hypot(P[0] - HA[0], P[1] - HA[1], P[2] - HA[2]);
  const edge = clamp(off / 700) * 0.75;
  /* her walk */
  const x = carerX8H(f), speed = carerX8H(f + 0.5) - carerX8H(f - 0.5), amp = clamp(speed / 13);
  const ph = (Math.PI * (x + 970)) / 520, th = amp * 0.34 * Math.sin(ph), sw = -amp * 0.32 * Math.sin(ph);
  const lift = seg(f, 84, 100, E.io);
  const pup = carer8H(x, th, sw, 1 - lift);
  /* the tea: in her hands, then on by itself to the side table */
  const held: V = [x + pup.hand[0], PL8H.y + 44, -pup.hand[1] + 99];
  const at84 = carer8H(carerX8H(84), 0, 0, 1).hand, from: V = [carerX8H(84) + at84[0], PL8H.y + 44, -at84[1] + 99];
  const go = seg(f, 84, 106, E.io);
  const cup: V = f < 84 ? held : [lerp(from[0], 430, go), lerp(from[1], 640, go), lerp(from[2], 690, go) + Math.sin(go * Math.PI) * 110];
  const steam = (i: number) => {
    const sp = (f * 0.9 + i * 23) % 60;
    return <path key={i} d={`M${60 + i * 16} ${70 - sp * 0.9} q ${Math.sin((f + i * 9) * 0.12) * 10} -14 0 -28`} stroke="rgba(240,236,228,.5)" strokeWidth="4" fill="none" opacity={clamp(1 - sp / 60) * 0.8} strokeLinecap="round" />;
  };
  /* her fob watch: the one thing on her that is not wallpaper. It swings as she walks and catches the lamp once she has gone */
  const watch = [x + 100, 0, 1262 - pup.drop], swing = amp * 9 * Math.sin(ph + 0.6);
  const glint = Math.sin(clamp((f - 74) / 18) * Math.PI);
  /* visitors, walking straight past */
  const v1x = -2900 + (f - 78) * 41, v2x = -2900 + (f - 98) * 37.5;
  return (
    <>
      <Stage cam={cam} bg="#0B0A10">
        {/* carpet */}
        <Obj p={[0, 2000, 0]} w={7000} h={4200} flat>
          <svg width="7000" height="4200" style={{position: 'absolute', inset: 0}}>
            <defs><pattern id="carpet8h" width="180" height="180" patternUnits="userSpaceOnUse"><rect width="180" height="180" fill="#5B3446" /><path d="M0 90 Q45 30 90 90 T180 90" stroke="#6E4458" strokeWidth="14" fill="none" /><circle cx="90" cy="150" r="14" fill="#4A2838" /><circle cx="0" cy="20" r="10" fill="#7A5062" /></pattern></defs>
            <rect width="7000" height="4200" fill="url(#carpet8h)" />
          </svg>
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 34% 40% at 34% 30%, rgba(255,190,120,.22), rgba(0,0,0,0) 100%), rgba(10,6,14,.45)'}} />
        </Obj>
        {/* the back wall */}
        <Obj p={[WALL.x0, 0, WALL.z0]} r={[-90, 0, 0]} w={WALL.w} h={WALL.h} flat><WallFace8H id="wp8h_wall" sil={pup.d} sx={x} /></Obj>
        {/* the carer: the wall itself, seen through her outline */}
        <Obj p={[PL8H.left + PL8H.w / 2, PL8H.y, PL8H.h / 2]} r={[-90, 0, 0]} w={PL8H.w} h={PL8H.h} flat>
          <div style={{position: 'absolute', inset: 0, clipPath: `path('${pup.d}')`}}>
            <div style={{position: 'absolute', left: 0, top: 0, width: WALL.w, height: WALL.h, transformOrigin: '0 0', transform: `translate(${(-Ox / t).toFixed(3)}px, ${(-Oy / t).toFixed(3)}px) scale(${(1 / t).toFixed(6)})`}}>
              <WallFace8H id="wp8h_her" sil={pup.d} sx={x} />
            </div>
          </div>
          {edge > 0.01 && <svg width={PL8H.w} height={PL8H.h} style={{position: 'absolute', inset: 0, overflow: 'visible', opacity: edge}}>
            <defs><mask id="m8h_edge" maskUnits="userSpaceOnUse" x={-60} y={-60} width={PL8H.w + 120} height={PL8H.h + 120}>
              <rect x={-60} y={-60} width={PL8H.w + 120} height={PL8H.h + 120} fill="#fff" /><path d={pup.d} fill="#000" />
            </mask></defs>
            <g mask="url(#m8h_edge)">
              <path d={pup.d} fill="none" stroke="rgba(20,10,8,.55)" strokeWidth="18" transform="translate(7 9)" />
              <path d={pup.d} fill="none" stroke="rgba(255,246,228,.9)" strokeWidth="8" />
            </g>
          </svg>}
          {/* her fob watch, pinned on: the one thing on her that is not wallpaper */}
          <svg viewBox="0 0 90 136" width="90" height="136" style={{position: 'absolute', left: watch[0] - PL8H.left - 45, top: PL8H.h - watch[2] - 68, overflow: 'visible'}}>
            <g transform={`rotate(${swing.toFixed(2)} 45 6)`}>
              <path d="M45 6 L45 30" stroke="#B8BCC4" strokeWidth="7" /><circle cx="45" cy="8" r="8" fill="#C9CDD4" />
              <circle cx="45" cy="78" r="40" fill="#3E7FC0" /><circle cx="45" cy="78" r="30" fill="#F6F6F2" />
              <path d="M45 78 L45 56 M45 78 L59 84" stroke="#222" strokeWidth="4" strokeLinecap="round" />
              {glint > 0.01 && <g transform={`translate(74 48) scale(${(glint * 1.5).toFixed(3)})`} opacity={glint}>
                <circle r="30" fill="rgba(255,244,214,.35)" /><path d="M0 -44 L5 -5 L44 0 L5 5 L0 44 L-5 5 L-44 0 L-5 -5Z" fill="#FFFBEE" /><circle r="8" fill="#FFFFFF" />
              </g>}
            </g>
          </svg>
        </Obj>
        {/* resident asleep in a wing-back chair, a crocheted blanket over her knees; the side table the tea goes to */}
        <Obj p={[1000, 760, 640]} r={[-90, 0, 0]} w={760} h={1280} flat>
          <svg viewBox="0 0 760 1280" width="760" height="1280" style={{position: 'absolute', inset: 0}}>
            <path d="M80 1280 L80 300 Q80 120 230 100 L530 100 Q680 120 680 300 L680 1280Z" fill="#6E3B4C" />
            <path d="M20 560 Q20 420 120 420 L150 420 L150 1280 L20 1280Z M740 560 Q740 420 640 420 L610 420 L610 1280 L740 1280Z" fill="#5A2E3E" />
            <path d="M260 560 Q380 520 500 560 L540 900 L220 900Z" fill="#8FA4B8" />
            <path d="M258 562 Q296 546 328 540 L352 900 L220 900Z M502 562 Q464 546 432 540 L408 900 L540 900Z" fill="#B49AC4" />
            <g transform="rotate(-14 372 470)">
              <circle cx="372" cy="470" r="70" fill="#EBC2A4" />
              <path d="M306 452 Q300 384 366 380 Q440 382 440 446 Q420 414 372 412 Q330 414 306 452Z" fill="#E8E8E4" />
              <path d="M336 478 Q348 487 360 478 M384 478 Q396 487 408 478" stroke="#6A4434" strokeWidth="4" fill="none" strokeLinecap="round" />
              <circle cx="348" cy="478" r="18" fill="none" stroke="#8A7A6A" strokeWidth="3" /><circle cx="396" cy="478" r="18" fill="none" stroke="#8A7A6A" strokeWidth="3" /><path d="M366 476 L378 476" stroke="#8A7A6A" strokeWidth="3" />
              <path d="M372 488 Q365 505 376 507" stroke="#C99A80" strokeWidth="3" fill="none" />
              <ellipse cx="372" cy="522" rx="9" ry="6" fill="#8A4A44" />
              <circle cx="336" cy="502" r="11" fill="#E39A8C" opacity="0.35" /><circle cx="408" cy="502" r="11" fill="#E39A8C" opacity="0.35" />
            </g>
            <path d="M160 880 L600 880 L620 1120 L140 1120Z" fill="#D9C46A" />
            {Array.from({length: 12}).map((_, i) => <rect key={i} x={170 + (i % 6) * 72} y={890 + Math.floor(i / 6) * 110} width={62} height={100} fill={['#C9563C', '#3E7A9A', '#E8D8A8', '#6A9A4A', '#9A5AA0', '#D98A3A'][i % 6]} stroke="#F4EDDA" strokeWidth={6} />)}
            <path d="M150 1120 L610 1120 L610 1280 L150 1280Z" fill="#4E2533" />
          </svg>
        </Obj>
        <Obj p={[430, 640, 310]} r={[-90, 0, 0]} w={300} h={620} flat>
          <svg viewBox="0 0 300 620" width="300" height="620"><ellipse cx="150" cy="22" rx="150" ry="22" fill="#6A4A30" /><ellipse cx="150" cy="18" rx="120" ry="14" fill="#F2EEE4" opacity="0.85" /><rect x="138" y="30" width="24" height="560" fill="#5A3C26" /><path d="M60 620 L150 560 L240 620" stroke="#5A3C26" strokeWidth="20" fill="none" /></svg>
        </Obj>
        {/* sideboard with a lamp, left */}
        <Obj p={[-1330, 420, 430]} r={[-90, 0, 0]} w={900} h={860} flat>
          <svg viewBox="0 0 900 860" width="900" height="860"><rect x="0" y="40" width="900" height="820" fill="#4A2E1E" /><rect x="0" y="40" width="900" height="30" fill="#6A4630" />
            <rect x="40" y="120" width="390" height="640" fill="#563624" /><rect x="470" y="120" width="390" height="640" fill="#563624" /><circle cx="410" cy="440" r="12" fill="#C9A35A" /><circle cx="490" cy="440" r="12" fill="#C9A35A" /></svg>
        </Obj>
        <Obj p={[-1330, 430, 1110]} r={[-90, 0, 0]} w={460} h={560} flat>
          <svg viewBox="0 0 460 560" width="460" height="560"><path d="M90 20 L370 20 L430 260 L30 260Z" fill="#F4D9A0" /><path d="M90 20 L370 20 L430 260 L30 260Z" fill="url(#lampglow8h)" /><defs><radialGradient id="lampglow8h" cx="0.5" cy="0.9" r="0.7"><stop offset="0" stopColor="#FFF4D8" /><stop offset="1" stopColor="#E8B868" /></radialGradient></defs>
            <rect x="210" y="260" width="40" height="160" fill="#C9A35A" /><ellipse cx="230" cy="470" rx="90" ry="70" fill="#8A6A3A" /></svg>
          <div style={{position: 'absolute', left: -200, right: -200, top: -150, height: 520, background: 'radial-gradient(ellipse 50% 50% at 50% 40%, rgba(255,214,150,.28), rgba(0,0,0,0) 100%)'}} />
        </Obj>
        {/* the cup of tea, steam rising */}
        <Obj p={cup} r={[-90, 0, 0]} w={170} h={150} flat>
          <svg viewBox="0 0 170 150" width="170" height="150" style={{overflow: 'visible'}}>
            {[0, 1, 2].map(steam)}
            <ellipse cx="85" cy="124" rx="80" ry="16" fill="#F2EEE6" /><ellipse cx="85" cy="120" rx="64" ry="10" fill="#D8D2C6" />
            <path d="M40 66 L130 66 Q126 118 85 122 Q44 118 40 66Z" fill="#F6F2EA" /><ellipse cx="85" cy="66" rx="45" ry="9" fill="#8A5A34" /><path d="M48 80 Q85 90 122 80" stroke="#5E8BC0" strokeWidth="4" fill="none" />
            <path d="M128 76 Q152 78 150 94 Q148 108 124 106" stroke="#F6F2EA" strokeWidth="8" fill="none" />
          </svg>
        </Obj>
        {Math.abs(v1x) < 4200 && <Obj p={[v1x, 1350, 850]} r={[-90, 0, 0]} w={850} h={1700} flat>
          <Visitor8H ph={(Math.PI * (v1x + 2900)) / 509} coat="#B23A3A" legs="#2A2630" skin="#E2B08A" hair="#3A2418" flowers />
        </Obj>}
        {Math.abs(v2x) < 4200 && <Obj p={[v2x, 1550, 800]} r={[-90, 0, 0]} w={800} h={1600} flat>
          <Visitor8H ph={(Math.PI * (v2x + 2900)) / 480} coat="#A0845E" legs="#3A3540" skin="#D9A884" hair="#8E8C88" grey bag />
        </Obj>}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 72% at 50% 46%, rgba(0,0,0,0) 55%, rgba(0,0,0,.42) 100%)'}} />
    </>
  );
};

/* ---------- 8I: a kitchen at night, lit only by the streetlight through a blind. The fridge door swings open and the camera
   rides the edge of the fridge light as it sweeps over the lino, rising with it into the fridge: empty. It crosses to the
   meter cupboard, where the prepay meter is flashing EMERGENCY, and comes back as the door swings shut by itself, to the
   magnetic letters on the door: PAYDAY IN 9 DAYS ---------- */
const HINGE8I: [number, number] = [-300, 652];
const DOOR8I = {w: 600, h: 950, t: 56, z0: 800};
/** door angle (deg): opens on "fridge", settles, swings shut by itself */
const doorA8I = (f: number) => {
  if (f < 10) return 0;
  if (f < 36) return 102 * E.sine(clamp((f - 10) / 26));
  if (f < 46) return 102 - 4 * E.io(clamp((f - 36) / 10));
  if (f < 100) return 98;
  if (f < 121) return 98 * (1 - E.in(clamp((f - 100) / 21)));
  if (f < 127) return 1.8 * Math.sin(((f - 121) / 6) * Math.PI);
  return 0;
};
const LETTER_COL = ['#E23A3A', '#F2C230', '#2E7BD6', '#3BA55C', '#F08A24', '#8E4FC9'];
const Magnet: React.FC<{ch: string; x: number; y: number; size: number; col: string; rot: number}> = ({ch, x, y, size, col, rot}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`} fontFamily="Sans" fontWeight="700" fontSize={size} textAnchor="middle">
    <text y={size * 0.36 + 7} x={4} fill="rgba(0,0,0,.45)" stroke="rgba(0,0,0,.45)" strokeWidth={size * 0.2} strokeLinejoin="round">{ch}</text>
    <text y={size * 0.36 + 4} fill={mixHex(col, '#000000', 0.38)} stroke={mixHex(col, '#000000', 0.38)} strokeWidth={size * 0.2} strokeLinejoin="round">{ch}</text>
    <text y={size * 0.36} fill={col} stroke={col} strokeWidth={size * 0.2} strokeLinejoin="round">{ch}</text>
    <text y={size * 0.36} x={-2} fill={mixHex(col, '#FFFFFF', 0.35)} opacity={0.5} fontSize={size * 0.98}>{ch}</text>
  </g>
);
/** the outside of the fridge door: magnetic letters, a child's drawing, the handle. light: 0..1 general level */
const DoorFront8I: React.FC<{red: number; bars: number}> = ({red, bars}) => {
  const row1 = 'PAYDAY'.split(''), row2: [string, number][] = [['I', 62], ['N', 116], ['9', 214], ['D', 310], ['A', 372], ['Y', 434], ['S', 496]];
  return (
    <div style={{position: 'absolute', inset: 0, background: '#E9E7E1', borderRadius: 10, overflow: 'hidden'}}>
      <svg width={600} height={950} style={{position: 'absolute', inset: 0}}>
        <rect x="572" y="240" width="18" height="460" rx="9" fill="#C9C8C2" /><rect x="576" y="250" width="6" height="440" rx="3" fill="#F4F3EE" />
        {/* a child's drawing, held up by an apple magnet */}
        <g transform="translate(200 712) rotate(-3)">
          <rect x="-132" y="-150" width="264" height="300" fill="#FBFAF4" />
          <path d="M-90 40 L-90 -30 L-30 -30 L-30 40Z M-100 -28 L-60 -70 L-20 -28" stroke="#C2463A" strokeWidth="5" fill="none" strokeLinejoin="round" />
          <path d="M-66 40 L-66 8 L-52 8 L-52 40" stroke="#5A6ED0" strokeWidth="4" fill="none" />
          <circle cx="88" cy="-104" r="22" fill="none" stroke="#F0B62A" strokeWidth="6" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => <path key={k} d={`M${88 + 30 * Math.cos(k * 0.785)} ${-104 + 30 * Math.sin(k * 0.785)} L${88 + 42 * Math.cos(k * 0.785)} ${-104 + 42 * Math.sin(k * 0.785)}`} stroke="#F0B62A" strokeWidth="4" />)}
          {[[10, 0, 1.15], [52, 0, 0.8], [84, 0, 0.72]].map(([x, , s], k) => <g key={k} transform={`translate(${x} 62) scale(${s})`} stroke={['#7A3FA0', '#2E8A4A', '#E0602E'][k]} strokeWidth={5 / s} fill="none" strokeLinecap="round">
            <circle cx="0" cy="-58" r="12" /><path d="M0 -46 L0 -10 M0 -10 L-12 14 M0 -10 L12 14 M-16 -34 L16 -34" />
          </g>)}
          <path d="M-128 92 Q-60 82 0 92 T128 90" stroke="#4CA04A" strokeWidth="6" fill="none" />
          <text x="0" y="132" fontFamily="Hand" fontWeight="700" fontSize="30" textAnchor="middle" fill="#2E5FB8">my family</text>
          <g transform="translate(0 -148)"><circle r="17" fill="#D8332E" /><path d="M0 -15 Q4 -26 12 -28" stroke="#5A3A1E" strokeWidth="4" fill="none" /><ellipse cx="-6" cy="-6" rx="5" ry="7" fill="#F07A70" opacity="0.7" /></g>
        </g>
        {row1.map((ch, i) => <Magnet key={i} ch={ch} x={86 + i * 80} y={318} size={88} col={LETTER_COL[i % 6]} rot={(rnd(i, 81) - 0.5) * 14} />)}
        {row2.map(([ch, x], i) => <Magnet key={i} ch={ch} x={x} y={462} size={ch === '9' ? 104 : 74} col={ch === '9' ? '#E23A3A' : LETTER_COL[(i + 2) % 6]} rot={(rnd(i, 82) - 0.5) * 16} />)}
      </svg>
      {/* night: the streetlight through the blind falls across the door in bars; the meter's red pulse from the right */}
      <div style={{position: 'absolute', inset: 0, background: 'rgba(14,16,34,.56)'}} />
      <div style={{position: 'absolute', inset: -200, opacity: bars, background: 'repeating-linear-gradient(-24deg, rgba(0,0,0,0) 0 46px, rgba(255,166,72,.34) 58px 100px, rgba(0,0,0,0) 112px 150px)', maskImage: 'linear-gradient(90deg, #000 0%, #000 60%, rgba(0,0,0,.35) 100%)', WebkitMaskImage: 'linear-gradient(90deg, #000 0%, #000 60%, rgba(0,0,0,.35) 100%)'}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 70% 80% at 108% 40%, rgba(255,40,30,${(0.42 * red).toFixed(3)}), rgba(255,40,30,0) 70%)`}} />
    </div>
  );
};
const Lino8I: React.FC<{wedge: string; lit: number}> = ({wedge, lit}) => (
  <svg width={5200} height={3400} style={{position: 'absolute', inset: 0}}>
    <defs>
      <pattern id="lino8i" width="300" height="300" patternUnits="userSpaceOnUse">
        <rect width="300" height="300" fill="#CFC5A6" /><rect width="150" height="150" fill="#8FA08A" /><rect x="150" y="150" width="150" height="150" fill="#8FA08A" />
        <circle cx="150" cy="150" r="22" fill="#B8A57C" /><circle cx="0" cy="0" r="22" fill="#B8A57C" />
      </pattern>
      <radialGradient id="wedge8i" gradientUnits="userSpaceOnUse" cx="2600" cy="954" r="2600"><stop offset="0" stopColor="#FFFFFF" /><stop offset="0.5" stopColor="#8A8A8A" /><stop offset="1" stopColor="#000000" /></radialGradient>
      <filter id="soft8i" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14" /></filter>
      <mask id="wmask8i" maskUnits="userSpaceOnUse" x="0" y="0" width="5200" height="3400"><path d={wedge} fill="url(#wedge8i)" filter="url(#soft8i)" /></mask>
    </defs>
    <rect width="5200" height="3400" fill="url(#lino8i)" />
    <rect width="5200" height="3400" fill="rgba(10,12,28,.74)" />
    {/* the blind's bars on the floor by the window */}
    <g opacity="0.55">{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${300 + k * 150} 1300 L${420 + k * 150} 1300 L${900 + k * 150} 2500 L${780 + k * 150} 2500Z`} fill="rgba(255,160,70,.32)" filter="url(#soft8i)" />)}</g>
    {lit > 0 && <g mask="url(#wmask8i)" opacity={lit}><rect width="5200" height="3400" fill="url(#lino8i)" /><rect width="5200" height="3400" fill="rgba(200,222,255,.22)" /></g>}
  </svg>
);
const Meter8I: React.FC<{led: boolean; lcd: boolean; text: string}> = ({led, lcd, text}) => (
  <svg viewBox="0 0 280 360" width="280" height="360">
    <rect x="0" y="0" width="280" height="360" rx="16" fill="#AEB2AF" /><rect x="0" y="250" width="280" height="110" rx="12" fill="#8E928F" />
    <rect x="34" y="40" width="212" height="86" rx="6" fill="#2A2E2A" />
    <rect x="42" y="48" width="196" height="70" rx="3" fill={lcd ? '#A6E0A0' : '#4A5A48'} />
    <text x="140" y="94" textAnchor="middle" fontFamily="Sans" fontWeight="700" fontSize="27" letterSpacing="1" fill={lcd ? '#17301A' : '#2E3A2C'}>{text}</text>
    <circle cx="232" cy="164" r="13" fill={led ? '#FF3B2E' : '#5A1A16'} />{led && <circle cx="232" cy="164" r="26" fill="rgba(255,60,40,.35)" />}
    <text x="40" y="170" fontFamily="Sans" fontWeight="700" fontSize="16" fill="#4A4E4B" letterSpacing="2">ELECTRICITY</text>
    <text x="40" y="198" fontFamily="Sans" fontSize="15" fill="#5A5E5B">kWh · PREPAYMENT</text>
    <rect x="96" y="276" width="88" height="22" rx="4" fill="#3A3E3B" />
    <path d="M112 280 L168 280 L172 262 L184 262 L184 236 L96 236 L96 262 L108 262Z" fill="#2E73C8" /><rect x="118" y="244" width="44" height="10" rx="3" fill="#5E9AE0" />
  </svg>
);
const I8: Shot['el'] = (f, d) => {
  const al = doorA8I(f), ar = (al * Math.PI) / 180, ca = Math.cos(ar), sa = Math.sin(ar);
  /* the fridge light: pops on as the seal breaks (a small stutter), off when the door shuts */
  const lit = al > 0.4 ? (f < 16 ? [1, 0.35, 1, 1][Math.max(0, Math.min(3, Math.floor(f - 12)))] : 1) : 0;
  /* the wedge of light on the floor (top view): bounded by the ray past the cabinet's right edge and the ray past the door's edge */
  const L8 = [0, 350], Ex = HINGE8I[0] + DOOR8I.w * ca, Ey = HINGE8I[1] + DOOR8I.w * sa;
  const k = Ex / Math.max(1, Ey - L8[1]);
  const fx = (x: number) => x + 2600;
  const wedge = `M${fx(k * 604)} 954 L${fx(604)} 954 L${fx(3050)} 3400 L${fx(k * 3050)} 3400 Z`;
  /* the meter: a slow blink, then on "flashing" the backlight and the LED flash fast */
  const fast = f >= 79;
  const led = fast ? Math.floor((f - 79) / 4) % 2 === 0 : f % 30 < 4;
  const lcd = fast ? Math.floor((f - 79) / 4) % 2 === 0 : true;
  const lcdText = fast && Math.floor((f - 79) / 16) % 2 === 1 ? 'CREDIT 0.43' : 'EMERGENCY';
  const red = led ? 1 : 0;
  const P: V = [
    spline(f, [[0, 1020], [10, 1000], [15, 820], [20, 480], [25, 230], [31, 90], [40, 60], [50, 40], [62, 20], [86, 640], [100, 650], [128, 50], [d, -60]]),
    spline(f, [[0, 2150], [10, 2140], [20, 2060], [31, 1900], [40, 1640], [50, 1470], [62, 1420], [86, 950], [100, 950], [128, 1640], [d, 1580]]),
    spline(f, [[0, 940], [10, 930], [20, 900], [31, 860], [40, 880], [50, 980], [62, 1030], [86, 1380], [100, 1380], [128, 1260], [d, 1250]]),
  ];
  const Tg: V = [
    spline(f, [[0, 960], [10, 940], [15, 720], [20, 330], [25, 0], [31, -240], [40, -120], [48, 0], [62, 0], [86, 950], [100, 950], [128, 20], [d, 10]]),
    spline(f, [[0, 1330], [10, 1330], [31, 1300], [40, 900], [48, 320], [62, 300], [86, 0], [100, 0], [128, 650], [d, 650]]),
    spline(f, [[0, 0], [10, 0], [31, 0], [40, 560], [48, 1160], [62, 1180], [86, 1530], [100, 1530], [128, 1240], [d, 1240]]),
  ];
  const cam = lookAt(P, Tg, {fov: 42, roll: Math.sin(f * 0.045) * 0.5});
  const inner = (c: string, k2 = 1) => mixHex('#0E1020', c, clamp(0.12 + 0.88 * lit * k2));
  const nOut: [number, number] = [-sa, ca];
  const doorMid = (off: number): V => [HINGE8I[0] + 300 * ca + off * nOut[0], HINGE8I[1] + 300 * sa + off * nOut[1], DOOR8I.z0 + DOOR8I.h / 2];
  const glowWall = led ? 0.5 : 0.08;
  return (
    <>
      <Stage cam={cam} bg="#06070E">
        {/* lino */}
        <Obj p={[0, 1700, 0]} w={5200} h={3400} flat><Lino8I wedge={wedge} lit={lit} /></Obj>
        {/* back wall: paint, splashback tiles, the streetlight bars to the left of the fridge, the meter's red glow */}
        <Obj p={[0, 0, 1300]} r={[-90, 0, 0]} w={5200} h={2600} flat>
          <div style={{position: 'absolute', inset: 0, background: '#7E8F7C'}} />
          <div style={{position: 'absolute', left: 2930, top: 1350, width: 1470, height: 350, backgroundColor: '#E8E6DE', backgroundImage: 'linear-gradient(90deg, rgba(120,120,110,.5) 3px, rgba(0,0,0,0) 3px), linear-gradient(rgba(120,120,110,.5) 3px, rgba(0,0,0,0) 3px)', backgroundSize: '98px 98px'}} />
          <div style={{position: 'absolute', inset: 0, background: 'rgba(10,12,30,.72)'}} />
          <div style={{position: 'absolute', left: 300, top: 300, width: 2100, height: 1900, background: 'repeating-linear-gradient(-24deg, rgba(0,0,0,0) 0 60px, rgba(255,160,70,.2) 74px 120px, rgba(0,0,0,0) 134px 180px)', maskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 40%, rgba(0,0,0,0) 100%)', WebkitMaskImage: 'radial-gradient(ellipse 50% 50% at 50% 50%, #000 40%, rgba(0,0,0,0) 100%)'}} />
          <div style={{position: 'absolute', left: 3550 - 700, top: 1070 - 700, width: 1400, height: 1400, background: `radial-gradient(circle, rgba(255,50,36,${glowWall * 0.55}), rgba(255,50,36,0) 70%)`}} />
          <div style={{position: 'absolute', left: 3550 - 500, top: 1070 - 500, width: 1000, height: 1000, background: `radial-gradient(circle, rgba(150,230,160,${lcd ? 0.16 : 0.03}), rgba(0,0,0,0) 70%)`}} />
          {lit > 0 && <div style={{position: 'absolute', left: 2600 - 900, top: 2600 - 1900, width: 1800, height: 1700, opacity: lit, background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(220,235,255,.16), rgba(0,0,0,0) 100%)'}} />}
        </Obj>
        {/* left wall with the window: the blind glows sodium orange from the street */}
        <Obj p={[-1500, 1700, 1300]} r={[-90, 0, -90]} w={3400} h={2600} flat>
          <div style={{position: 'absolute', inset: 0, background: '#5E6C5C'}} />
          <div style={{position: 'absolute', inset: 0, background: 'rgba(10,12,30,.74)'}} />
          <div style={{position: 'absolute', left: 3400 - 1700, top: 2600 - 2000, width: 800, height: 1000, background: '#2A1C14', boxShadow: '0 0 120px 40px rgba(255,150,60,.16)'}}>
            {Array.from({length: 14}).map((_, i) => <div key={i} style={{position: 'absolute', left: 20, right: 20, top: 20 + i * 69, height: 50, background: 'linear-gradient(180deg, #F2A55A, #C77434)', opacity: 0.85}} />)}
          </div>
        </Obj>
        {/* right wall */}
        <Obj p={[1900, 1700, 1300]} r={[-90, 0, 90]} w={3400} h={2600} flat><div style={{position: 'absolute', inset: 0, background: '#141824'}} /></Obj>
        {/* base units and worktop, right of the fridge */}
        <Obj p={[1075, 600, 435]} r={[-90, 0, 0]} w={1450} h={870} flat>
          <svg width={1450} height={870} style={{position: 'absolute', inset: 0}}>
            <rect width="1450" height="870" fill="#3E5A6E" />
            {[0, 1, 2].map((k) => <g key={k}><rect x={20 + k * 476} y={20} width={456} height={740} fill="#456478" /><rect x={k * 476 + 220} y={60} width={60} height={14} rx="7" fill="#B8BCC0" /></g>)}
            <rect y="780" width="1450" height="90" fill="#1E2832" />
          </svg>
          <div style={{position: 'absolute', inset: 0, background: 'rgba(8,10,24,.62)'}} />
        </Obj>
        <Obj p={[1075, 310, 900]} w={1460} h={620} flat><div style={{position: 'absolute', inset: 0, background: '#5A5048'}} /><div style={{position: 'absolute', inset: 0, background: 'rgba(8,10,24,.6)'}} /></Obj>
        <Obj p={[1075, 620, 885]} r={[-90, 0, 0]} w={1460} h={30} flat><div style={{position: 'absolute', inset: 0, background: '#8A7E70', opacity: 0.5}} /></Obj>
        {/* kettle and a mug on the worktop */}
        <Obj p={[560, 330, 1040]} r={[-90, 0, 0]} w={260} h={280} flat>
          <svg viewBox="0 0 260 280" width="260" height="280"><path d="M60 270 L70 80 Q130 50 190 80 L200 270Z" fill="#3C4048" /><path d="M190 110 Q250 120 240 200 L200 220" stroke="#2A2E34" strokeWidth="18" fill="none" /><path d="M70 90 L20 60 L30 50 L80 80Z" fill="#3C4048" /><rect x="100" y="56" width="60" height="16" rx="8" fill="#2A2E34" /></svg>
        </Obj>
        <Obj p={[780, 330, 960]} r={[-90, 0, 0]} w={130} h={120} flat>
          <svg viewBox="0 0 130 120" width="130" height="120"><path d="M14 10 L96 10 L90 116 L20 116Z" fill="#5E4A6A" /><path d="M96 30 Q126 34 122 64 Q118 90 92 88" stroke="#5E4A6A" strokeWidth="12" fill="none" /><path d="M70 10 L70 -10 M64 -10 L76 -10 L76 4 L64 4Z" stroke="#D8D2C2" strokeWidth="3" fill="#D8D2C2" /></svg>
        </Obj>
        {/* the meter cupboard: a box on the wall, its door swung open */}
        <Obj p={[750, 150, 1530]} r={[-90, 0, 90]} w={300} h={460} flat><div style={{position: 'absolute', inset: 0, background: mixHex('#2A2422', '#7A2A22', glowWall * 0.6)}} /></Obj>
        <Obj p={[1150, 150, 1530]} r={[-90, 0, -90]} w={300} h={460} flat><div style={{position: 'absolute', inset: 0, background: mixHex('#2A2422', '#7A2A22', glowWall * 0.45)}} /></Obj>
        <Obj p={[950, 150, 1300]} r={[180, 0, 0]} w={400} h={300} flat><div style={{position: 'absolute', inset: 0, background: '#1C1816'}} /></Obj>
        <Obj p={[950, 1, 1530]} r={[-90, 0, 0]} w={400} h={460} flat><div style={{position: 'absolute', inset: 0, background: mixHex('#26201E', '#5A1E18', glowWall * 0.7)}} /></Obj>
        <Obj p={[1150 - 200 * Math.cos((115 * Math.PI) / 180), 300 + 200 * Math.sin((115 * Math.PI) / 180), 1530]} r={[-90, 0, 65]} w={400} h={460} flat>
          <div style={{position: 'absolute', inset: 0, background: '#4A3A30', boxShadow: 'inset 0 0 0 14px #3A2C24'}} /><div style={{position: 'absolute', inset: 0, background: `rgba(10,10,24,${led ? 0.5 : 0.72})`}} />
        </Obj>
        <Obj p={[950, 40, 1530]} r={[-90, 0, 0]} w={280} h={360} flat>
          <Meter8I led={led} lcd={lcd} text={lcdText} />
          <div style={{position: 'absolute', inset: 0, background: `rgba(10,10,24,${lcd ? 0.12 : 0.3})`, borderRadius: 16}} />
        </Obj>
        {/* the fridge-freezer: cabinet sides and top */}
        <Obj p={[-300, 325, 875]} r={[-90, 0, 90]} w={650} h={1750} flat><div style={{position: 'absolute', inset: 0, background: '#262A34'}} /></Obj>
        <Obj p={[300, 325, 875]} r={[-90, 0, -90]} w={650} h={1750} flat><div style={{position: 'absolute', inset: 0, background: '#2A2E3A'}} /><div style={{position: 'absolute', inset: 0, opacity: lit, background: 'linear-gradient(270deg, rgba(220,236,255,.18), rgba(0,0,0,0) 40%)'}} /></Obj>
        <Obj p={[0, 325, 1750]} w={600} h={650} flat><div style={{position: 'absolute', inset: 0, background: '#30343E'}} /></Obj>
        {/* the cabinet's front frame round the fridge opening */}
        <Obj p={[0, 651, 1275]} r={[-90, 0, 0]} w={600} h={950} flat>
          <svg width={600} height={950} style={{position: 'absolute', inset: 0}}><path d="M0 0 H600 V950 H0Z M30 30 V920 H570 V30Z" fillRule="evenodd" fill={inner('#D3D6D6', 0.7)} /></svg>
        </Obj>
        {/* freezer door */}
        <Obj p={[0, 708, 395]} r={[-90, 0, 0]} w={600} h={790} flat>
          <div style={{position: 'absolute', inset: 0, background: '#E9E7E1', borderRadius: 10}} />
          <div style={{position: 'absolute', left: 60, right: 60, top: 26, height: 22, borderRadius: 11, background: '#C9C8C2'}} />
          <div style={{position: 'absolute', inset: 0, background: 'rgba(14,16,34,.66)', borderRadius: 10}} />
          <div style={{position: 'absolute', inset: 0, opacity: lit * 0.6, background: 'linear-gradient(180deg, rgba(220,236,255,.22), rgba(0,0,0,0) 30%)', borderRadius: 10}} />
        </Obj>
        <Obj p={[0, 680, 800]} w={600} h={56} flat><div style={{position: 'absolute', inset: 0, background: inner('#D8DADA', 0.5)}} /></Obj>
        {/* the fridge's inside: back, sides, roof, floor, two glass shelves, the salad drawer, a milk bottle with a splash left */}
        {al > 0.3 && <>
          <Obj p={[0, 30, 1275]} r={[-90, 0, 0]} w={540} h={890} flat>
            <div style={{position: 'absolute', inset: 0, background: inner('#E4EAEC')}} />
            <div style={{position: 'absolute', inset: 0, opacity: lit, background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(40,58,70,.32) 100%)'}} />
            {[370, 640].map((y) => <div key={y} style={{position: 'absolute', left: 0, right: 0, top: y, height: 90, opacity: lit, background: 'linear-gradient(180deg, rgba(30,46,58,.3), rgba(0,0,0,0))'}} />)}
            <div style={{position: 'absolute', inset: 0, opacity: lit, background: 'radial-gradient(ellipse 60% 40% at 50% 4%, rgba(255,255,255,.9), rgba(255,255,255,0) 100%)'}} />
            <div style={{position: 'absolute', left: 230, width: 80, top: 14, height: 30, borderRadius: 8, background: lit ? '#FFFFFF' : '#556', boxShadow: lit ? '0 0 40px 18px rgba(255,255,255,.8)' : undefined}} />
          </Obj>
          <Obj p={[-270, 340, 1275]} r={[-90, 0, -90]} w={620} h={890} flat><div style={{position: 'absolute', inset: 0, background: inner('#CDD4D6', 0.9)}} /><div style={{position: 'absolute', inset: 0, opacity: lit, background: 'linear-gradient(180deg, rgba(0,0,0,0) 10%, rgba(30,46,58,.34) 100%), linear-gradient(270deg, rgba(0,0,0,0) 40%, rgba(30,46,58,.2) 100%)'}} /></Obj>
          <Obj p={[270, 340, 1275]} r={[-90, 0, 90]} w={620} h={890} flat><div style={{position: 'absolute', inset: 0, background: inner('#D6DCDE', 0.95)}} /><div style={{position: 'absolute', inset: 0, opacity: lit, background: 'linear-gradient(180deg, rgba(0,0,0,0) 10%, rgba(30,46,58,.3) 100%), linear-gradient(90deg, rgba(0,0,0,0) 40%, rgba(30,46,58,.2) 100%)'}} /></Obj>
          <Obj p={[0, 340, 1720]} r={[180, 0, 0]} w={540} h={620} flat><div style={{position: 'absolute', inset: 0, background: inner('#F2F6F6')}} /></Obj>
          <Obj p={[0, 340, 830]} w={540} h={620} flat><div style={{position: 'absolute', inset: 0, background: inner('#BFC6C8', 0.8)}} /></Obj>
          {[1080, 1350].map((z) => <React.Fragment key={z}>
            <Obj p={[0, 330, z]} w={540} h={600} flat><div style={{position: 'absolute', inset: 0, background: `rgba(225,240,248,${(0.25 * lit + 0.05).toFixed(3)})`}} /></Obj>
            <Obj p={[0, 631, z - 5]} r={[-90, 0, 0]} w={540} h={12} flat><div style={{position: 'absolute', inset: 0, background: inner('#FFFFFF')}} /></Obj>
          </React.Fragment>)}
          <Obj p={[0, 600, 925]} r={[-90, 0, 0]} w={520} h={170} flat><div style={{position: 'absolute', inset: 0, borderRadius: 10, background: `rgba(225,240,248,${(0.3 * lit + 0.04).toFixed(3)})`, boxShadow: 'inset 0 0 0 6px rgba(255,255,255,.35)'}} /></Obj>
          <Obj p={[-140, 420, 1080 + 128]} r={[-90, 0, 0]} w={104} h={256} flat>
            <svg viewBox="0 0 104 256" width="104" height="256" style={{opacity: 0.35 + 0.65 * lit}}>
              <path d="M30 6 L74 6 L74 30 Q100 50 100 90 L100 244 Q100 254 90 254 L14 254 Q4 254 4 244 L4 90 Q4 50 30 30Z" fill="rgba(240,246,248,.55)" stroke="rgba(255,255,255,.8)" strokeWidth="3" />
              <rect x="30" y="0" width="44" height="18" rx="4" fill="#2E9A4A" />
              <path d="M6 222 Q52 214 98 222 L98 244 Q98 252 90 252 L14 252 Q6 252 6 244Z" fill="#F6F6F2" />
              <rect x="6" y="120" width="92" height="46" fill="rgba(46,154,74,.55)" /><path d="M4 90 L4 244" stroke="rgba(120,140,150,.5)" strokeWidth="3" />
            </svg>
          </Obj>
        </>}
        {/* the door: inner face (one egg in the egg tray), its edge, and the outer face with the magnets */}
        {al > 0.3 && <Obj p={doorMid(-1)} r={[-90, 0, al + 180]} w={DOOR8I.w} h={DOOR8I.h} flat>
          <div style={{position: 'absolute', inset: 0, background: inner('#D7DADB', 0.85), borderRadius: 10, boxShadow: `inset 0 0 0 22px ${inner('#9AA0A2', 0.7)}`}} />
          {[150, 420, 700].map((y) => <div key={y} style={{position: 'absolute', left: 50, right: 50, top: y, height: 120, borderRadius: 8, background: `rgba(235,244,248,${(0.22 * lit + 0.04).toFixed(3)})`, borderBottom: `10px solid ${inner('#F4F7F8', 0.9)}`}} />)}
          <svg width={600} height={950} style={{position: 'absolute', inset: 0}}>
            {[0, 1, 2, 3, 4, 5].map((i) => <ellipse key={i} cx={110 + i * 76} cy={252} rx={30} ry={14} fill={inner('#B8C0C2', 0.85)} />)}
            <ellipse cx={414} cy={222} rx={28} ry={36} fill={inner('#F2E4CC', 0.9)} />
          </svg>
        </Obj>}
        <Obj p={[HINGE8I[0] + 600 * ca + 28 * nOut[0], HINGE8I[1] + 600 * sa + 28 * nOut[1], 1275]} r={[-90, 0, al - 90]} w={DOOR8I.t} h={DOOR8I.h} flat>
          <div style={{position: 'absolute', inset: 0, background: '#BDBFBE'}} /><div style={{position: 'absolute', inset: 0, background: 'rgba(14,16,34,.5)'}} />
        </Obj>
        <Obj p={doorMid(DOOR8I.t)} r={[-90, 0, al]} w={DOOR8I.w} h={DOOR8I.h} flat><DoorFront8I red={red} bars={1} /></Obj>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 78% 74% at 50% 48%, rgba(0,0,0,0) 52%, rgba(0,0,0,.5) 100%)'}} />
    </>
  );
};


export const E8_SHOTS: Shot[] = [{id: '8A', at: T.a, el: A8}, {id: '8B', at: T.b, el: B8}, {id: '8C', at: T.c, el: C8}, {id: '8D', at: T.d, el: D8}, {id: '8E', at: T.e, el: E8}, {id: '8F', at: T.f, el: F8}, {id: '8G', at: T.g, el: G8}, {id: '8H', at: T.h, el: H8}, {id: '8I', at: T.i, el: I8}];
void H; void W; void mixHex; void rnd; void Src; void NightSky; void PaperPerson; void DOOR;
