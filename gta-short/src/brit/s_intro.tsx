/* INTRO: the sell, the scratch, the title, the promise. */
import React from 'react';
import {C, E, Obj, Paper, Stage, clamp, depthOf, kf, lerp, lookAt, rnd, screenOf, seg, v3, Src} from './kit';
import {A, vf} from './timeline';
import {Hall, LIGHT, landing, DOOR, LB, MAT, FloorShadow, mixLight} from './hall';
import {Pile} from './mail';
import {PC_W, PC_H, PostBack, Postmark, Stamp, Write} from './postal';
import {GreetingsFront, NightFront, Coin} from './art';
import type {Shot} from './film';
import {Flat, Ground, LampPost, NightSky, Terrace, houseLook} from './paper';
import {tex} from './kit';
import DOTS from './ukdots.json';
import UK from './uk10m.json';

const P0 = landing(0);
const rotV = (x: number, y: number, deg: number): [number, number] => { const a = (deg * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]; };

/** the card front as printed: white border + art (572 x 372 inside a 600 x 400 card) */
const Front: React.FC<{night?: boolean; scratch?: string; glare?: number}> = ({night, scratch, glare = 0}) => (
  <Paper w={PC_W} h={PC_H} color={C.ivory} radius={6} shadow={0.7} texOp={0.55}>
    <div style={{position: 'absolute', inset: 14, overflow: 'hidden', borderRadius: 2}}>
      <NightFront />
      {!night && (
        <div style={{position: 'absolute', inset: 0}}>
          <GreetingsFront cut={scratch === undefined ? undefined : {d: scratch, w: SW}} />
        </div>
      )}
    </div>
    {glare > 0 && <div style={{position: 'absolute', inset: 0, background: `linear-gradient(118deg, rgba(255,236,190,0) 30%, rgba(255,236,190,${0.42 * glare}) 48%, rgba(255,236,190,0) 62%)`}} />}
  </Paper>
);

/* ---------- I1: grazing focus-hop across the three panels ---------- */
const I1: Shot['el'] = (f, d) => {
  const L = LIGHT.morning;
  const fr = (s: number) => s - A('britain');                               // shot starts at frame 0 of the film
  const k1 = A('royal') - 6 - fr(0), k2 = A('red') - 6 - fr(0);
  const t = f / d;
  const from = v3([P0.x + 330, P0.y + 700, 430], [P0.x + 250, P0.y + 640, 380], E.sine(t));
  const cam = lookAt(from, [P0.x - 20, P0.y - 20, 0], {fov: 36, roll: lerp(-3, -1, t)});
  // slices: tea | crown | kiosk centres along the card's own x axis
  const offs = [-186, 0, 186];
  const centres = offs.map((ox) => { const [dx, dy] = rotV(ox, 0, P0.rot); return [P0.x + dx, P0.y + dy, P0.z + 2] as [number, number, number]; });
  const dep = centres.map((c) => depthOf(cam, c));
  const focus = kf(f, [[0, dep[0]], [k1, dep[0]], [k1 + 9, dep[1]], [k2, dep[1]], [k2 + 9, dep[2]]], E.io);
  const glint = (k: number) => seg(f, k, k + 16, E.lin);
  return (
    <>
      <Stage cam={cam} bg="#0b0907">
        <Hall L={L} ceiling={false} />
        <FloorShadow x={P0.x} y={P0.y} z={2} w={PC_W} h={PC_H} rot={P0.rot} />
        {offs.map((ox, i) => (
          <Obj key={i} p={centres[i]} r={[0, 0, P0.rot]} w={200} h={PC_H} focus={focus} dof={55}>
            <div style={{position: 'absolute', left: -(ox + 200), top: 0, width: PC_W, height: PC_H, clipPath: `inset(0 ${400 - (ox + 200)}px 0 ${ox + 200}px)`}}>
              <Front glare={i === 0 ? glint(fr(0) + 30) : i === 1 ? glint(k1) : glint(k2)} />
            </div>
          </Obj>
        ))}
      </Stage>
      {/* low morning sun streak */}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(112deg, rgba(0,0,0,0) 18%, rgba(255,190,110,.16) 34%, rgba(255,214,150,.24) 41%, rgba(0,0,0,0) 58%)', pointerEvents: 'none'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 60% 55% at 46% 52%, rgba(0,0,0,0) 40%, rgba(0,0,0,.55) 100%)'}} />
    </>
  );
};

/* ---------- I2: a coin scratches the print off ---------- */
const ROWS = 6, ZZ = 34, SW = 24;
const ZPTS: [number, number][][] = Array.from({length: ROWS}, (_, r) => {
  const yc = 372 * (0.08 + (r / (ROWS - 1)) * 0.84), dir = r % 2 ? -1 : 1;
  return Array.from({length: ZZ + 1}, (_, k) => {
    const u = k / ZZ + (rnd(k, r + 20) - 0.5) * 0.02, x = dir > 0 ? lerp(-24, 596, u) : lerp(596, -24, u);
    const amp = 18 + rnd(k, r + 30) * 34;
    return [x + (rnd(k, r) - 0.5) * 22, yc + (k % 2 ? 1 : -1) * amp + (rnd(k, r + 9) - 0.5) * 20] as [number, number];
  });
});
const NSEG = ROWS * ZZ;
const scratchState = (p: number) => {
  const u = clamp(p) * NSEG; let dd = ''; let tip: [number, number] = ZPTS[0][0];
  for (let r = 0; r < ROWS; r++) {
    const done = u - r * ZZ; if (done <= 0) break;
    const pts = ZPTS[r]; dd += `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} `;
    const n = Math.min(ZZ, Math.floor(done));
    for (let k = 1; k <= n; k++) dd += `L${pts[k][0].toFixed(1)} ${pts[k][1].toFixed(1)} `;
    if (n < ZZ) { const fr = done - n; const a = pts[n], b = pts[n + 1]; tip = [lerp(a[0], b[0], fr), lerp(a[1], b[1], fr)]; dd += `L${tip[0].toFixed(1)} ${tip[1].toFixed(1)} `; }
    else tip = pts[ZZ];
  }
  return {dd, tip};
};
const SCRATCH_ALL = scratchState(1).dd;
const scratchTip = (p: number): [number, number, number] => { const {tip} = scratchState(p); return [tip[0], tip[1], 0]; };
const I2: Shot['el'] = (f, d) => {
  const L = LIGHT.morning;
  const p = seg(f, 4, d - 12, E.lin);
  const [lx, ly, lift] = scratchTip(p);
  const [wx, wy] = rotV(lx - 286 + 14 - 14, ly - 186, P0.rot);
  const coinP: [number, number, number] = [P0.x + wx, P0.y + wy, P0.z + 30 + lift * 60];
  const t = f / d;
  // the camera drifts down the card with the scratch's row-by-row progress, eased; it never chases the zigzag tip
  // (the tip jumps a row at a time and the frame would lurch every half-second)
  const [cx, cy] = rotV(0, lerp(30, 342, E.sine(p)) - 186, P0.rot);
  const cam = lookAt([P0.x + lerp(120, 40, t) + cx * 0.2, P0.y + lerp(430, 360, t), lerp(900, 820, t)], [P0.x + cx * 0.3, P0.y + cy * 0.2, 0], {fov: 40, roll: lerp(2, -1, t)});
  const scratch = scratchState(p).dd;
  return (
    <>
      <Stage cam={cam} bg="#0b0907">
        <Hall L={L} ceiling={false} />
        <FloorShadow x={P0.x} y={P0.y} z={2} w={PC_W} h={PC_H} rot={P0.rot} />
        <Obj p={[P0.x, P0.y, P0.z + 2]} r={[0, 0, P0.rot]} w={PC_W} h={PC_H}><Front scratch={scratch} /></Obj>
        <FloorShadow x={coinP[0] + 30} y={coinP[1] + 40} z={coinP[2]} w={140} h={130} rot={0} k={0.9} />
        <Obj p={[coinP[0], coinP[1], coinP[2] + 40]} r={[-42, 0, P0.rot + 12]} w={170} h={170} style={{transformOrigin: '50% 100%'}}><Coin d={170} tilt={1} /></Obj>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(112deg, rgba(0,0,0,0) 22%, rgba(255,190,110,.12) 38%, rgba(255,214,150,.18) 44%, rgba(0,0,0,0) 60%)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 62% 58% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,.5) 100%)'}} />
    </>
  );
};

/* ---------- I3: the card turns over: "Not on the postcard." ---------- */
const TitleBack: React.FC<{p: number}> = ({p}) => (
  <PostBack message={<Write text={'Not on the\npostcard.'} p={p} size={50} lh={1.02} />} stamp={<Stamp value="" caption="BRITAIN" color={C.red} />}
    postmark={<Postmark place="Britain" date="DEC 2026" seed={7} />} address={['To whoever', 'is watching']} credit="Not on the postcard · ten things, counted down" />
);
const I3: Shot['el'] = (f, d) => {
  const L = mixLight(LIGHT.morning, LIGHT.dawn, seg(f, 0, d) * 0.3);
  const lift = kf(f, [[0, 0], [8, 1], [d - 14, 1], [d - 2, 0]], E.io);
  const flip = seg(f, 2, 17, E.io);
  const z = P0.z + 4 + lift * 520;
  const t = f / d;
  const cam = lookAt([P0.x + 40, P0.y + lerp(520, 430, t), lerp(980, 880, t) + lift * 200], [P0.x, P0.y, z * 0.6], {fov: 38, roll: kf(f, [[0, -2], [24, 9], [d, 4]], E.io)});
  return (
    <>
      <Stage cam={cam} bg="#0b0907">
        <Hall L={L} ceiling={false} />
        <FloorShadow x={P0.x} y={P0.y} z={z} w={PC_W} h={PC_H} rot={P0.rot} />
        <Obj p={[P0.x, P0.y, z]} r={[0, 0, P0.rot]} w={PC_W} h={PC_H}>
          <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateX(${flip * 180}deg)`}}>
            <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden'}}><Front scratch={SCRATCH_ALL} /></div>
            <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateX(180deg)'}}>
              <Paper w={PC_W} h={PC_H} color={C.card} radius={6} shadow={0.8} texOp={0.95}><TitleBack p={seg(f, 13, 34, E.lin)} /></Paper>
            </div>
          </div>
        </Obj>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 62% 58% at 50% 50%, rgba(0,0,0,0) 45%, rgba(0,0,0,.5) 100%)'}} />
    </>
  );
};

/* ---------- I7: dawn; pedestal up from the floor to the letterbox; the flap snaps ---------- */
const I7: Shot['el'] = (f, d) => {
  const L = LIGHT.dawn;
  const t = seg(f, 0, d, E.io);
  const flap = kf(f, [[0, 0], [d - 26, 0], [d - 22, 0.42], [d - 12, 0.08], [d - 8, 0.16], [d, 0]], E.out);
  const cam = lookAt([lerp(-500, -180, t), 1300, lerp(360, 3900, t)], [0, DOOR.y, lerp(2200, LB.z, t)], {fov: 44, roll: lerp(2, 0, t)});
  return (
    <Stage cam={cam} bg="#050507">
      <Hall L={L} flap={flap} />
      <Pile n={1} L={L} />
    </Stage>
  );
};

/* ---------- I4: a sheet of ten original stamps, 10 → 1 ---------- */
const ICON: Record<number, React.ReactNode> = {
  10: <g><path d="M22 62 A28 28 0 0 1 78 62Z" fill="#FBF7EE" /><line x1={10} y1={62} x2={90} y2={62} stroke="#FBF7EE" strokeWidth={4} />{[-60, -30, 0, 30, 60].map((a) => <line key={a} x1={50 + Math.sin((a * Math.PI) / 180) * 36} y1={62 - Math.cos((a * Math.PI) / 180) * 36} x2={50 + Math.sin((a * Math.PI) / 180) * 46} y2={62 - Math.cos((a * Math.PI) / 180) * 46} stroke="#FBF7EE" strokeWidth={4} strokeLinecap="round" />)}</g>,
  9: <g fill="none" stroke="#FBF7EE" strokeWidth={4}><rect x={22} y={22} width={56} height={40} rx={4} /><path d="M40 72 L60 72 M50 62 L50 72" /><text x={50} y={50} textAnchor="middle" fontFamily="Caslon" fontSize={24} fill="#FBF7EE" stroke="none">£?</text></g>,
  8: <g fill="none" stroke="#FBF7EE" strokeWidth={4}><circle cx={50} cy={46} r={26} /><path d="M50 20 L46 36 L54 44 L48 72" /><text x={36} y={56} fontFamily="Caslon" fontSize={26} fill="#FBF7EE" stroke="none">£</text></g>,
  7: <g fill="none" stroke="#FBF7EE" strokeWidth={4}><ellipse cx={50} cy={24} rx={22} ry={7} /><path d="M28 24 L28 68 A22 7 0 0 0 72 68 L72 24" /><path d="M28 40 L72 40 M28 54 L72 54" /></g>,
  6: <g fill="none" stroke="#FBF7EE" strokeWidth={4}><path d="M30 18 L70 18 M30 76 L70 76 M34 18 C34 40 66 54 66 76 M66 18 C66 40 34 54 34 76" /><path d="M42 70 L58 70 L50 60Z" fill="#FBF7EE" /></g>,
  5: <g fill="none" stroke="#FBF7EE" strokeWidth={4}><path d="M16 70 L16 34 M16 52 L84 52 L84 70 M16 62 L84 62" /><circle cx={30} cy={44} r={6} /><circle cx={46} cy={44} r={6} /><circle cx={62} cy={44} r={5} /><circle cx={75} cy={45} r={4} /></g>,
  4: <g fill="#FBF7EE"><path d="M30 30 C40 18 62 22 66 34 C78 36 80 54 68 60 C64 72 42 74 36 64 C22 64 18 44 30 30Z" opacity={0.95} />{[[24, 22], [74, 26], [80, 66], [22, 72], [52, 80]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r={3} />)}</g>,
  3: <g fill="none" stroke="#FBF7EE" strokeWidth={4}><path d="M18 64 L18 40 L36 40 C44 52 60 54 78 56 C84 57 86 64 84 68 L18 68Z" /><circle cx={78} cy={63} r={4} fill="#FBF7EE" /></g>,
  2: <g fill="none" stroke="#FBF7EE" strokeWidth={4}><path d="M18 26 L70 26 L70 56 L36 56 L24 68 L26 56 L18 56Z" /><circle cx={34} cy={41} r={3} fill="#FBF7EE" /><circle cx={44} cy={41} r={3} fill="#FBF7EE" /><circle cx={54} cy={41} r={3} fill="#FBF7EE" /></g>,
  1: <g fill="none" stroke="#FBF7EE" strokeWidth={4}><rect x={30} y={14} width={40} height={66} /><rect x={40} y={46} width={20} height={5} fill="#FBF7EE" /><circle cx={63} cy={40} r={2.5} fill="#FBF7EE" /></g>,
};
const SCOL: Record<number, string> = {10: '#1F3A6B', 9: '#8E0E22', 8: '#3E5C3A', 7: '#A0682A', 6: '#24546B', 5: '#6B3A5E', 4: '#46503C', 3: '#B0452E', 2: '#2E3A4E', 1: '#1E1E24'};
const SheetStamp: React.FC<{v: number; w?: number; h?: number}> = ({v, w = 200, h = 240}) => {
  const r = 7, step = 20, holes: React.ReactNode[] = [];
  for (let x = step / 2; x < w; x += step) holes.push(<circle key={`t${x}`} cx={x} cy={0} r={r} />, <circle key={`b${x}`} cx={x} cy={h} r={r} />);
  for (let y = step / 2; y < h; y += step) holes.push(<circle key={`l${y}`} cx={0} cy={y} r={r} />, <circle key={`r${y}`} cx={w} cy={y} r={r} />);
  return (
    <svg width={w} height={h} style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs><mask id={`sh${v}`}><rect width={w} height={h} fill="#fff" /><g fill="#000">{holes}</g></mask></defs>
      <g mask={`url(#sh${v})`}>
        <rect width={w} height={h} fill="#F7F2E6" />
        <rect x={14} y={14} width={w - 28} height={h - 28} fill={SCOL[v]} />
        <g transform={`translate(${w / 2 - 70} 58) scale(1.4)`}>{ICON[v]}</g>
        <text x={26} y={62} fontFamily="CaslonD" fontSize={50} fill="#FBF7EE">{v}</text>
        <text x={w / 2} y={h - 28} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={14} letterSpacing="0.24em" fill="#FBF7EE">BRITAIN</text>
      </g>
    </svg>
  );
};
const I4: Shot['el'] = (f, d) => {
  const kTen = A('ten', 10) - (A('tonight') - 3), kDark = A('darkest', 10) - (A('tonight') - 3);
  const SW_ = 200, SH_ = 240, M = 40, GW = 5 * SW_ + 2 * M, GH = 2 * SH_ + 2 * M + 40;
  // a calm low glide along the sheet, then an eased rise to the whole sheet on "ten" (<= ~60 px/frame anywhere on screen)
  const rig = (g: number) => {
    const rise = seg(g, kTen - 18, kTen + 46, E.io2), track = seg(g, -10, kTen, E.sine);
    const from: [number, number, number] = [lerp(lerp(-440, -180, track), 220, rise), lerp(420, 900, rise), lerp(190, 1000, rise)];
    const to: [number, number, number] = [lerp(-160, 160, track) * (1 - rise), lerp(-160, 10, rise), 0];
    return lookAt(from, to, {fov: 40, roll: lerp(-5, 0, rise)});
  };
  const lamp = 1 - seg(f, kDark, kDark + 40, E.io) * 0.45;
  // time-sampled motion blur over a 360-degree shutter while the rig travels, samples <= 4 px apart on screen:
  // without it the near perforations strobe (they pass at about half a hole-pitch per frame)
  const c0 = rig(f - 0.5), c1 = rig(f + 0.5);
  let px = 0;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 8; j++) {
    const q: [number, number, number] = [lerp(-GW / 2, GW / 2, i / 12), lerp(-GH / 2, GH / 2, j / 8), 1];
    const a = screenOf(c0, q), b = screenOf(c1, q);
    if (!a || !b) continue;
    const on = (s: [number, number]) => s[0] > -80 && s[0] < 2000 && s[1] > -80 && s[1] < 1160;
    if (on(a) || on(b)) px = Math.max(px, Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const K = Math.min(16, Math.max(1, Math.ceil(px / 4)));
  const scene = (
      <>
        <Obj p={[0, 0, -1]} w={4200} h={3200} flat>
          <div style={{position: 'absolute', inset: 0, background: '#1E3328'}} />
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '300px 300px', mixBlendMode: 'multiply', opacity: 0.9}} />
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 48% 42% at 38% 46%, rgba(255,214,150,${0.34 * lamp}) 0%, rgba(0,0,0,0) 70%), radial-gradient(ellipse 80% 80% at 50% 50%, rgba(0,0,0,0) 40%, rgba(0,0,0,.6) 100%)`}} />
        </Obj>
        <Obj p={[0, 0, 1]} w={GW} h={GH} flat>
          <div style={{position: 'absolute', inset: 0, background: '#F4EFE3', boxShadow: '0 14px 30px rgba(0,0,0,.55)', filter: `brightness(${0.55 + 0.45 * lamp})`}}>
            {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((v, i) => (
              <div key={v} style={{position: 'absolute', left: M + (i % 5) * SW_, top: M + Math.floor(i / 5) * SH_, width: SW_, height: SH_}}><SheetStamp v={v} /></div>
            ))}
            <div style={{position: 'absolute', left: M, bottom: 18, fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 22, color: 'rgba(40,36,30,.75)'}}>Ten of the darkest things about British life · counted down</div>
            <div style={{position: 'absolute', right: M, bottom: 18, fontFamily: 'Sans', fontSize: 15, letterSpacing: '0.2em', color: 'rgba(40,36,30,.6)'}}>SHEET 1 OF 1</div>
            <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '384px 384px', mixBlendMode: 'multiply', opacity: 0.5}} />
          </div>
        </Obj>
      </>
  );
  return (
    <>
      {Array.from({length: K}, (_, i) => (
        <div key={i} style={{position: 'absolute', inset: 0, opacity: 1 / (i + 1)}}>
          <Stage cam={rig(K === 1 ? f : f - 0.5 + (i + 0.5) / K)} bg="#0d0b09">{scene}</Stage>
        </div>
      ))}
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(100deg, rgba(255,200,120,.10) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,.35) 100%)'}} />
    </>
  );
};

/* ---------- I5: your own street (kerb-height lateral track; a lamp dies) ---------- */
const LOOKS = Array.from({length: 12}, (_, i) => houseLook(i, 3, 0.5));
const I5: Shot['el'] = (f, d) => {
  const kHeard = A('heard', 15) - (A('some of them') - 4);
  const stop = seg(f, kHeard - 20, d, E.out);
  const x = lerp(-3800, 2600, E.out(clamp(f / d * 0.82 + stop * 0.18)));
  const die = (k: number) => (k === 2 ? 1 - seg(f, kHeard - 4, kHeard + 6, (t) => (t < 0.3 ? t * 2 : t < 0.5 ? 0.3 : t < 0.7 ? 0.9 : 1)) : 1);
  const cam = lookAt([x, 3300, 260], [x + 600, 0, 1150], {fov: 42, roll: lerp(-1.5, 0.5, f / d)});
  return (
    <Stage cam={cam} bg="#05070E">
      <Obj p={[0, -5200, 5200]} r={[-90, 0, 0]} w={2600} h={1200} s={10} flat><NightSky w={26000} h={12000} moon={[17000, 2600]} /></Obj>
      <Flat x={-1200} y={-1700} w={20000} h={2600} q={8}><div style={{position: 'absolute', inset: 0, background: '#0C111C', clipPath: 'polygon(0 30%, 6% 30%, 6% 10%, 9% 10%, 9% 30%, 30% 30%, 30% 15%, 33% 15%, 33% 30%, 55% 30%, 55% 6%, 58% 6%, 58% 30%, 80% 30%, 80% 18%, 83% 18%, 83% 30%, 100% 30%, 100% 100%, 0 100%)'}} /></Flat>
      <Flat x={600} y={0} w={14400} h={2200} q={3}><Terrace n={12} looks={LOOKS} night={1} tvFlicker={0.5 + 0.5 * Math.sin(f * 0.7)} numbers={3} /></Flat>
      <Ground x={600} y={900} w={16000} h={1800} t="tarmac.png" dim={0.3} />
      <Ground x={600} y={2050} w={16000} h={500} t="slabs.png" size={360} dim={0.32} z={40} />
      <Obj p={[600, 1800, 20]} r={[-90, 0, 0]} w={16000} h={40} flat><div style={{position: 'absolute', inset: 0, background: '#55524c'}} /></Obj>
      {[-4800, -2400, 0, 2400, 4800].map((lx, k) => (
        <React.Fragment key={lx}>
          <Obj p={[lx, 1600, 2]} w={475} h={375} s={4} flat><div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(232,137,42,${0.3 * die(k)}) 0%, rgba(0,0,0,0) 70%)`}} /></Obj>
          <Flat x={lx} y={2150} z={40} w={260} h={2400}><LampPost on={die(k)} /></Flat>
        </React.Fragment>
      ))}
    </Stage>
  );
};

/* ---------- I6: nearly seventy million people (horizon-to-ground tilt to one dark dot) ---------- */
const MAPK = 4;
const DOT_SVG = (() => {
  const g = (DOTS as {dots: number[][]}).dots;
  return g;
})();
const I6: Shot['el'] = (f, d) => {
  const wg = UK.cities.WoodGreen as [number, number];
  const tx = (wg[0] - UK.w / 2) * MAPK, ty = (wg[1] - UK.h / 2) * MAPK;
  const tilt = seg(f, 20, d - 20, E.io);
  const cam = lookAt([tx + lerp(-60, 10, tilt), ty + lerp(760, 230, tilt), lerp(170, 600, tilt)], [tx + lerp(-500, 0, tilt), ty + lerp(-3200, 0, tilt), lerp(160, 0, tilt)], {fov: 46, roll: lerp(-4, 0, tilt)});
  const n = Math.round(lerp(2600, 69484, E.out(seg(f, 6, d - 40))) / 1) * 1000;
  const ring = seg(f, d - 40, d - 16, E.out);
  return (
    <>
      <Stage cam={cam} bg="#03050B">
        <Obj p={[0, 0, 0]} w={UK.w * 2} h={UK.h * 2} s={MAPK / 2} flat>
          <svg width={UK.w * 2} height={UK.h * 2} viewBox={`0 0 ${UK.w} ${UK.h}`} style={{position: 'absolute', inset: 0}}>
            <path d={UK.ie} fill="#0B1020" stroke="#18213A" strokeWidth={0.6} />
            <path d={UK.uk} fill="#0D1426" stroke="#2A3A5E" strokeWidth={0.7} />
            {DOT_SVG.map(([x, y, b], i) => b > 0 ? <circle key={i} cx={x} cy={y} r={0.75} fill="#FFD8A0" opacity={(0.45 + b * 0.55) * (0.85 + 0.15 * Math.sin(f * 0.15 + i))} /> : null)}
            <circle cx={wg[0]} cy={wg[1]} r={0.75} fill="#1A1F2C" stroke="#3A4256" strokeWidth={0.2} />
            {ring > 0 && <>
              <circle cx={wg[0]} cy={wg[1]} r={lerp(16, 4.2, ring)} fill="none" stroke="#F2ECDF" strokeWidth={0.55} opacity={ring} />
              <circle cx={wg[0]} cy={wg[1]} r={lerp(16, 4.2, ring) + 1.4} fill="none" stroke="#F2ECDF" strokeWidth={1.6} opacity={ring * 0.12} />
            </>}
          </svg>
        </Obj>
      </Stage>
      <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', opacity: seg(f, 8, 24)}}>
        <div style={{fontFamily: 'CaslonD', fontSize: 120, color: '#F2ECDF', letterSpacing: '0.02em', textShadow: '0 4px 30px rgba(0,0,0,.8)'}}>{(n / 1e6).toFixed(1)} million</div>
        <div style={{fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 40, color: 'rgba(242,236,223,.8)', marginTop: 6}}>people</div>
      </div>
      <Src text="ONS mid-2025 population estimate: 69,484,000 · dots are illustrative" op={seg(f, 14, 30)} />
    </>
  );
};

export const INTRO: Shot[] = [
  {id: 'I1', at: 0, el: I1},
  {id: 'I2', at: A('scratch') - 8, el: I2},
  {id: 'I3', at: A('postcard') - 12, el: I3},
  {id: 'I4', at: A('tonight') - 3, el: I4},
  {id: 'I5', at: A('some of them') - 4, el: I5},
  {id: 'I6', at: A('and number one') - 4, el: I6},
  {id: 'I7', at: A("let's") - 6, el: I7},
];
void vf; void MAT; void Src;
