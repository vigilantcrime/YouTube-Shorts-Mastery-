/* THE HALLWAY (home base). A narrow terraced-house hall seen from inside; the camera never leaves it.
   World: floor = XY plane (z = 0), x right, y into the hall (door at y = DOOR.y), z up. Scale 4 px per mm. */
import React from 'react';
import {Obj, clamp, lerp, rnd, tex, E, mixHex} from './kit';

export const HW = 2000;                                  // walls at x = ±HW (1 m wide hall)
export const CEIL = 9600;                                // 2.4 m ceiling
export const HALL_L = 12000;                             // the hall runs from the door to y = HALL_L
export const DOOR = {w: 3360, h: 8000, y: -1350};        // 840 x 2000 mm door; inside face at y = DOOR.y
export const OPEN = {hx: 1700, h: 8060};                 // door opening half-width / height
export const LB = {w: 1080, h: 190, z: 3900};            // letterbox (270 x 47 mm) ~ 975 mm high
export const MAT = {w: 3400, h: 2100, y: -180};          // coir mat, centre y

/* ---------- light states (each hall visit has its own) ---------- */
export type Light = {sky: string; glass: number; patch: number; patchY: number; sun: string; bulb: number; amb: number; decay: number};
export const LIGHT: Record<string, Light> = {
  morning:  {sky: '#FFE2A8', glass: 0.95, patch: 0.85, patchY: 2600, sun: '#FFC873', bulb: 0, amb: 0.55, decay: 0},
  dawn:     {sky: '#8FB2D8', glass: 0.55, patch: 0.15, patchY: 2000, sun: '#9DB9DA', bulb: 0, amb: 0.3, decay: 0.02},
  dec740:   {sky: '#4E6E9C', glass: 0.38, patch: 0.05, patchY: 1800, sun: '#6F8DB8', bulb: 0, amb: 0.2, decay: 0.05},
  midday:   {sky: '#E4E8EC', glass: 0.9, patch: 0.35, patchY: 1400, sun: '#F2F1EA', bulb: 0, amb: 0.6, decay: 0.1},
  evening:  {sky: '#2B3550', glass: 0.25, patch: 0, patchY: 1800, sun: '#2B3550', bulb: 1, amb: 0.45, decay: 0.16},
  drizzle:  {sky: '#B5C0CB', glass: 0.7, patch: 0.08, patchY: 1600, sun: '#C9D2DB', bulb: 0, amb: 0.42, decay: 0.22},
  afternoon:{sky: '#FFD08A', glass: 0.9, patch: 0.75, patchY: 3600, sun: '#FFB45E', bulb: 0, amb: 0.5, decay: 0.3},
  dusk:     {sky: '#9C86B8', glass: 0.55, patch: 0.25, patchY: 4200, sun: '#C29AC8', bulb: 0, amb: 0.33, decay: 0.38},
  damp:     {sky: '#A3AFA2', glass: 0.5, patch: 0.05, patchY: 1600, sun: '#B4BFB0', bulb: 0, amb: 0.3, decay: 0.55},
  bright:   {sky: '#FFF4DA', glass: 1, patch: 0.7, patchY: 2200, sun: '#FFE7B0', bulb: 0, amb: 0.62, decay: 0.6},
  sodium:   {sky: '#F08A2C', glass: 0.65, patch: 0.4, patchY: 1500, sun: '#E8892A', bulb: 0, amb: 0.22, decay: 0.7},
  winter:   {sky: '#33476B', glass: 0.3, patch: 0.06, patchY: 1700, sun: '#46608C', bulb: 0, amb: 0.14, decay: 0.85},
  sunrise:  {sky: '#FFD9A0', glass: 1, patch: 0.95, patchY: 3000, sun: '#FFC27A', bulb: 0, amb: 0.6, decay: 0.85},
};
export const mixLight = (a: Light, b: Light, t: number): Light => ({
  sky: mixHex(a.sky, b.sky, t), sun: mixHex(a.sun, b.sun, t), glass: lerp(a.glass, b.glass, t), patch: lerp(a.patch, b.patch, t),
  patchY: lerp(a.patchY, b.patchY, t), bulb: lerp(a.bulb, b.bulb, t), amb: lerp(a.amb, b.amb, t), decay: lerp(a.decay, b.decay, t),
});
export const rgba = (hex: string, a: number) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${clamp(a).toFixed(3)})`;

/** a big world plane drawn at 1/q CSS size and scaled up (keeps raster cost down); children work in local px (world/q) */
export const Plane: React.FC<{p: [number, number, number]; r?: [number, number, number]; w: number; h: number; q?: number; children?: React.ReactNode; style?: React.CSSProperties}> =
  ({p, r, w, h, q = 2, children, style}) => (
  <Obj p={p} r={r} w={w / q} h={h / q} s={q} flat style={style}>{children}</Obj>
);

/* ---------- floor, mat, walls, ceiling ---------- */
export const Floor: React.FC<{L: Light; open?: number}> = ({L, open = 0}) => {
  const len = HALL_L - DOOR.y, q = 4;
  const doorGlow = (0.18 + L.glass * 0.45) * (1 - L.bulb * 0.4);
  return (
    <>
      <Plane p={[0, (DOOR.y + HALL_L) / 2, 0]} w={HW * 2} h={len} q={q}>
        <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('floor.png')})`, backgroundSize: `${2900 / q}px ${1930 / q}px`, filter: `brightness(${0.42 + L.amb * 0.5})`}} />
        <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 70% 22% at 50% 0%, ${rgba(L.sky, doorGlow)} 0%, rgba(0,0,0,0) 100%)`}} />
        {L.patch > 0.01 && <div style={{position: 'absolute', left: '22%', width: '56%', top: `${((L.patchY - DOOR.y) / len) * 100 - 6}%`, height: '14%',
          background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${rgba(L.sun, L.patch * 0.55)} 0%, ${rgba(L.sun, L.patch * 0.3)} 45%, rgba(0,0,0,0) 72%)`}} />}
        {open > 0 && <div style={{position: 'absolute', left: '8%', width: '84%', top: 0, height: '55%', background: `linear-gradient(180deg, rgba(255,248,232,${0.75 * open}) 0%, rgba(255,240,215,${0.35 * open}) 40%, rgba(0,0,0,0) 100%)`}} />}
        {L.bulb > 0 && <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 60% 22% at 50% ${((3600 - DOOR.y) / len) * 100}%, rgba(255,196,120,${0.32 * L.bulb}) 0%, rgba(0,0,0,0) 100%)`}} />}
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0) 30%, rgba(5,4,3,.75) 80%, rgba(5,4,3,.92) 100%)'}} />
      </Plane>
      <Obj p={[0, MAT.y, 1]} w={MAT.w} h={MAT.h} flat>
        <div style={{position: 'absolute', inset: 0, borderRadius: 26, background: '#1b1714', boxShadow: '0 18px 40px rgba(0,0,0,.55)'}} />
        <div style={{position: 'absolute', inset: 44, borderRadius: 10, backgroundImage: `url(${tex('coir.png')})`, backgroundSize: '1400px 1400px',
          filter: `brightness(${0.5 + L.amb * 0.55})`, boxShadow: 'inset 0 0 60px rgba(0,0,0,.55)'}} />
        <div style={{position: 'absolute', inset: 44, borderRadius: 10, background: `radial-gradient(ellipse 70% 60% at 50% 0%, ${rgba(L.sky, 0.1 + L.glass * 0.22)}, rgba(0,0,0,0) 85%)`}} />
        {L.patch > 0.01 && L.patchY < 2400 && <div style={{position: 'absolute', inset: 44, borderRadius: 10, background: `radial-gradient(ellipse 45% 40% at 50% ${clamp((L.patchY - MAT.y + MAT.h / 2) / MAT.h) * 100}%, ${rgba(L.sun, L.patch * 0.4)}, rgba(0,0,0,0) 80%)`}} />}
        {open > 0 && <div style={{position: 'absolute', inset: 44, borderRadius: 10, background: `rgba(255,244,222,${0.42 * open})`}} />}
      </Obj>
    </>
  );
};

/** one side wall (side = -1 left, +1 right): wallpaper above a dado rail, embossed cream below, skirting */
export const Wall: React.FC<{L: Light; side: -1 | 1}> = ({L, side}) => {
  const len = HALL_L - DOOR.y, q = 4, lw = len / q;
  const z = (mm: number) => (CEIL - mm * 4) / q;
  const bright = 0.38 + L.amb * 0.55, lift = L.decay;
  return (
    <Plane p={[side * HW, (DOOR.y + HALL_L) / 2, CEIL / 2]} r={[-90, 0, side < 0 ? -90 : 90]} w={len} h={CEIL} q={q}>
      <div style={{position: 'absolute', inset: 0, transform: side < 0 ? 'scaleX(-1)' : undefined}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: z(900), backgroundImage: `url(${tex('wallpaper.png')})`, backgroundSize: '150px 150px', filter: `brightness(${bright}) saturate(${0.85 - lift * 0.3})`}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: z(900), bottom: 0, backgroundImage: `url(${tex('lincrusta.png')})`, backgroundSize: '65px 65px', filter: `brightness(${bright * 0.92})`}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: z(915), height: 15, background: 'linear-gradient(180deg, #EFE6D2, #A89C84)', filter: `brightness(${bright})`}} />
        <div style={{position: 'absolute', left: 0, right: 0, top: z(180), bottom: 0, background: 'linear-gradient(180deg, #F2ECDD 0%, #DCD3C0 18%, #CFC5B0 100%)', filter: `brightness(${bright})`, boxShadow: 'inset 0 6px 6px rgba(0,0,0,.25)'}} />
        {lift > 0.15 && <div style={{position: 'absolute', left: (side < 0 ? 0.16 : 0.2) * lw, width: 6, top: 0, height: z(900) * (0.3 + lift * 0.4), background: 'rgba(250,245,230,.5)', transform: `skewX(${-3 * lift}deg)`, boxShadow: '4px 0 6px rgba(0,0,0,.35)'}} />}
        {lift > 0.3 && <div style={{position: 'absolute', left: (side < 0 ? 0.02 : 0.05) * lw, width: lw * (0.12 + lift * 0.1), top: z(220 + lift * 380), height: lift * 380, borderRadius: '50% 50% 0 0',
          background: `radial-gradient(ellipse 60% 80% at 50% 100%, rgba(60,58,38,${0.45 * lift}) 0%, rgba(60,58,38,${0.2 * lift}) 55%, rgba(0,0,0,0) 75%)`}} />}
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(90deg, ${rgba(L.sky, 0.1 + L.glass * 0.22)} 0%, rgba(0,0,0,0) 22%, rgba(0,0,0,.18) 45%, rgba(4,3,2,.82) 85%, rgba(4,3,2,.95) 100%)`}} />
        {L.patch > 0.01 && <div style={{position: 'absolute', left: `${((L.patchY - DOOR.y) / len) * 100 - 9}%`, width: '18%', bottom: 0, height: '22%', background: `radial-gradient(ellipse 50% 80% at 50% 100%, ${rgba(L.sun, L.patch * 0.35)}, rgba(0,0,0,0) 75%)`}} />}
        {L.bulb > 0 && <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 30% 70% at ${((3600 - DOOR.y) / len) * 100}% 0%, rgba(255,200,130,${0.3 * L.bulb}), rgba(0,0,0,0) 100%)`}} />}
        <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: '12%', background: 'linear-gradient(180deg, rgba(0,0,0,.35), rgba(0,0,0,0))'}} />
      </div>
    </Plane>
  );
};

export const Ceiling: React.FC<{L: Light; bulbOn?: number; sway?: number}> = ({L, bulbOn, sway = 0}) => {
  const len = HALL_L - DOOR.y, q = 4, b = bulbOn ?? L.bulb;
  return (
    <>
      <Plane p={[0, (DOOR.y + HALL_L) / 2, CEIL]} r={[180, 0, 0]} w={HW * 2} h={len} q={q}>
        <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('ceiling.png')})`, backgroundSize: '400px 400px', filter: `brightness(${0.3 + L.amb * 0.45})`}} />
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(0deg, ${rgba(L.sky, 0.06 + L.glass * 0.12)} 0%, rgba(0,0,0,0) 25%, rgba(4,3,2,.85) 90%)`}} />
        {b > 0 && <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 40% 14% at 50% ${100 - ((3600 - DOOR.y) / len) * 100}%, rgba(255,205,140,${0.55 * b}), rgba(0,0,0,0) 100%)`}} />}
      </Plane>
      <Obj p={[sway * 60, 3600, CEIL - 900]} r={[-90, 0, 0]} w={14} h={1800} flat><div style={{position: 'absolute', inset: 0, background: '#1a1714'}} /></Obj>
      <Obj p={[sway * 120, 3600, CEIL - 1860]} r={[-90, 0, 0]} w={170} h={240} flat>
        <div style={{position: 'absolute', left: 50, top: 0, width: 70, height: 60, background: '#2a2622', borderRadius: 6}} />
        <div style={{position: 'absolute', left: 10, top: 50, width: 150, height: 180, borderRadius: '50% 50% 46% 46%',
          background: b > 0.05 ? `radial-gradient(circle at 50% 45%, #FFFBEA 0%, #FFE2A0 ${30 + b * 20}%, rgba(255,190,110,${0.5 * b}) 70%)` : 'radial-gradient(circle at 40% 35%, rgba(255,255,255,.5), rgba(200,200,190,.25) 60%)',
          boxShadow: b > 0.05 ? `0 0 ${80 * b}px ${30 * b}px rgba(255,200,120,${0.6 * b})` : 'none'}} />
      </Obj>
    </>
  );
};

/* ---------- the door wall, the door, the fanlight ---------- */
const LeadGlass: React.FC<{L: Light; w: number; h: number; flicker?: number}> = ({L, w, h, flicker = 0}) => {
  const g = clamp(L.glass + flicker);
  return (
    <div style={{position: 'absolute', inset: 0, borderRadius: 4, background: `radial-gradient(ellipse 80% 90% at 50% 45%, ${mixHex(L.sky, '#FFFFFF', 0.25 * g)} 0%, ${L.sky} 55%, ${mixHex(L.sky, '#000000', 0.45)} 110%)`,
      filter: `brightness(${0.35 + g * 0.85})`, boxShadow: 'inset 0 0 0 10px rgba(30,26,22,.9)', overflow: 'hidden'}}>
      <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{position: 'absolute', inset: 0}}>
        {Array.from({length: 9}).map((_, i) => <line key={`a${i}`} x1={(i - 2) * w / 5} y1={0} x2={(i + 2) * w / 5} y2={h} stroke="rgba(25,22,18,.85)" strokeWidth={9} />)}
        {Array.from({length: 9}).map((_, i) => <line key={`b${i}`} x1={(i + 2) * w / 5} y1={0} x2={(i - 2) * w / 5} y2={h} stroke="rgba(25,22,18,.85)" strokeWidth={9} />)}
        <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.16} fill={rgba('#C4122F', 0.35 * g + 0.1)} stroke="rgba(25,22,18,.9)" strokeWidth={10} />
      </svg>
      <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '160px 160px', opacity: 0.25}} />
    </div>
  );
};

export const DoorWall: React.FC<{L: Light}> = ({L}) => {
  const q = 2, side = HW - OPEN.hx, bright = 0.36 + L.amb * 0.5;
  const plaster = <><div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('wallpaper.png')})`, backgroundSize: '150px 150px', filter: `brightness(${bright * 0.9})`}} /><div style={{position: 'absolute', inset: 0, background: 'rgba(0,0,0,.2)'}} /></>;
  return (
    <>
      {[-1, 1].map((s) => <Plane key={s} p={[s * (OPEN.hx + side / 2), DOOR.y - 2, CEIL / 2]} r={[-90, 0, 0]} w={side} h={CEIL} q={q}>{plaster}</Plane>)}
      <Plane p={[0, DOOR.y - 2, (OPEN.h + CEIL) / 2]} r={[-90, 0, 0]} w={OPEN.hx * 2} h={CEIL - OPEN.h} q={q}>{plaster}</Plane>
      {/* fanlight with the house number gilded on the outside (reads mirrored from in here) */}
      <Obj p={[0, DOOR.y + 4, OPEN.h + 640]} r={[-90, 0, 0]} w={2900} h={900} flat>
        <LeadGlass L={L} w={2900} h={900} />
        <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: 'scaleX(-1)', fontFamily: 'CaslonD', fontSize: 560, color: '#E0B65A', opacity: 0.85}}>14</div>
        <div style={{position: 'absolute', left: '50%', top: 0, bottom: 0, width: 16, marginLeft: -8, background: 'rgba(30,26,22,.92)'}} />
      </Obj>
      {[-1, 1].map((s) => (
        <Obj key={s} p={[s * (OPEN.hx + 120), DOOR.y + 16, OPEN.h / 2 + 60]} r={[-90, 0, 0]} w={240} h={OPEN.h + 120} flat>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #CFC6B2, #F4EEDF 40%, #BDB39E)', filter: `brightness(${bright * 1.1})`, boxShadow: '0 0 30px rgba(0,0,0,.5)'}} />
        </Obj>
      ))}
      <Obj p={[0, DOOR.y + 16, OPEN.h + 120]} r={[-90, 0, 0]} w={OPEN.hx * 2 + 480} h={240} flat>
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #F4EEDF, #CFC6B2)', filter: `brightness(${bright * 1.1})`}} />
      </Obj>
    </>
  );
};

/** the front door. flap: letterbox flap 0..1; open: door swing 0..1 (inwards, hinged on the left) */
export const Door: React.FC<{L: Light; flap?: number; open?: number; paint?: string; flicker?: number}> = ({L, flap = 0, open = 0, paint = '#1F3B2F', flicker = 0}) => {
  const {w, h, y} = DOOR;
  const bright = 0.26 + L.amb * 0.55;
  const theta = E.io(clamp(open)) * 78;
  return (
    <>
      <Obj p={[0, y + 6, h / 2]} r={[-90, 0, theta]} w={w} h={h} flat style={{transformOrigin: '0% 50%'}}>
        <div style={{position: 'absolute', inset: 0, background: paint, filter: `brightness(${bright})`}} />
        {[[0.1, 0.46, 0.04, 0.3], [0.54, 0.9, 0.04, 0.3], [0.1, 0.46, 0.56, 0.93], [0.54, 0.9, 0.56, 0.93]].map(([x0, x1, y0, y1], i) => (
          <div key={i} style={{position: 'absolute', left: `${x0 * 100}%`, width: `${(x1 - x0) * 100}%`, top: `${y0 * 100}%`, height: `${(y1 - y0) * 100}%`, borderRadius: 6,
            boxShadow: 'inset 14px 14px 20px rgba(255,255,255,.07), inset -16px -16px 24px rgba(0,0,0,.5), 0 0 0 12px rgba(0,0,0,.14)'}} />
        ))}
        {[0.1, 0.54].map((x0, i) => (
          <div key={i} style={{position: 'absolute', left: `${(x0 + 0.03) * 100}%`, width: '30%', top: '6%', height: '22%'}}>
            <LeadGlass L={L} w={w * 0.3} h={h * 0.22} flicker={flicker} />
          </div>
        ))}
        <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('floor.png')})`, backgroundSize: '1800px 5000px', opacity: 0.18}} />
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(0deg, rgba(0,0,0,.5), rgba(0,0,0,0) 30%, rgba(0,0,0,0) 75%, rgba(0,0,0,.3))'}} />
        <div style={{position: 'absolute', left: (w - LB.w - 260) / 2, width: LB.w + 260, top: h - LB.z - LB.h / 2 - 110, height: LB.h + 220, borderRadius: 30,
          background: 'linear-gradient(180deg, #E9C877 0%, #B88A35 45%, #8A6524 100%)', filter: `brightness(${0.55 + L.amb * 0.6})`, boxShadow: '0 12px 28px rgba(0,0,0,.6), inset 0 4px 0 rgba(255,240,200,.6)'}} />
        <div style={{position: 'absolute', left: (w - LB.w) / 2, width: LB.w, top: h - LB.z - LB.h / 2, height: LB.h, borderRadius: 10,
          background: flap > 0.02 ? mixHex('#0A0A0C', L.sky, clamp(flap * 1.4) * L.glass) : '#0A0A0C', boxShadow: 'inset 0 8px 20px rgba(0,0,0,.8)'}} />
        <div style={{position: 'absolute', right: '7%', top: '52%', width: 150, height: 150, borderRadius: '50%', background: 'radial-gradient(circle at 35% 30%, #F6DE9A, #A47A2A 60%, #5A4214)', boxShadow: '0 12px 24px rgba(0,0,0,.6)'}} />
      </Obj>
      {open < 0.01 && (
        <Obj p={[0, y + 10 + (LB.h + 50) / 2, LB.z + LB.h / 2 + 10]} r={[-90 + flap * 72, 0, 0]} w={LB.w + 40} h={LB.h + 50} flat style={{transformOrigin: '50% 0%'}}>
          <div style={{position: 'absolute', inset: 0, borderRadius: 12, background: 'linear-gradient(180deg, #F3D791, #A57A2C)', filter: `brightness(${0.5 + L.amb * 0.6})`, boxShadow: '0 10px 24px rgba(0,0,0,.55)'}} />
        </Obj>
      )}
    </>
  );
};

/** outside, seen only through the open door: a bright, washed-out street (we never go out there) */
export const Outside: React.FC<{op?: number; sky?: string}> = ({op = 1, sky = '#EEF1F2'}) => (
  <Obj p={[0, DOOR.y - 2600, 4600]} r={[-90, 0, 0]} w={9000} h={9600} flat op={op}>
    <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${sky} 0%, #F7F3EA 60%, #D9D4C8 100%)`}} />
    <svg width={9000} height={9600} style={{position: 'absolute', inset: 0}}>
      <path d="M0 5200 L700 5200 L700 4300 L1300 3800 L1900 4300 L1900 5200 L3100 5200 L3100 4100 L3700 3600 L4300 4100 L4300 5200 L5600 5200 L5600 4200 L6200 3700 L6800 4200 L6800 5200 L9000 5200 L9000 9600 L0 9600Z" fill="#C9C3B7" opacity={0.55} />
      <rect x={0} y={7600} width={9000} height={2000} fill="#BDB6A8" opacity={0.6} />
    </svg>
  </Obj>
);

/** the whole room in one go */
export const Hall: React.FC<{L: Light; flap?: number; open?: number; bulbOn?: number; sway?: number; flicker?: number; ceiling?: boolean; children?: React.ReactNode}> =
  ({L, flap = 0, open = 0, bulbOn, sway = 0, flicker = 0, ceiling = true, children}) => (
  <>
    {open > 0 && <Outside op={clamp(open * 3)} />}
    <Floor L={L} open={open} />
    <Wall L={L} side={-1} />
    <Wall L={L} side={1} />
    {ceiling && <Ceiling L={L} bulbOn={bulbOn} sway={sway} />}
    <DoorWall L={L} />
    <Door L={L} flap={flap} open={open} flicker={flicker} />
    {children}
  </>
);

/* ---------- the post ---------- */
export type Landing = {x: number; y: number; rot: number; z: number};
/** where piece i of the post lands; deterministic, heaped towards the door */
export const landing = (i: number): Landing => {
  if (i === 0) return {x: -260, y: DOOR.y + 1250, rot: -7, z: 2};      // the intro card
  const a = rnd(i, 11), b = rnd(i, 12), c = rnd(i, 13);
  const spread = lerp(1, 0.72, clamp(i / 50));
  return {x: (a - 0.5) * MAT.w * 0.8 * spread, y: DOOR.y + 420 + Math.pow(b, 1.4) * 1450 * spread, rot: (c - 0.5) * 80, z: 2 + i * 1.3};
};
/** falling motion from the letterbox to a landing spot; t 0..1 */
export const fallPose = (t: number, L: Landing, seed: number) => {
  const tt = clamp(t);
  const slide = E.out(clamp(tt / 0.2));
  const drop = E.in(clamp((tt - 0.12) / 0.68));
  const settle = E.out(clamp((tt - 0.8) / 0.2));
  const x0 = (rnd(seed, 3) - 0.5) * 200;
  const fl = Math.sin(tt * 8 + seed) * (1 - tt) * 160;
  const x = lerp(x0, L.x - 30, drop) + fl * (tt < 0.8 ? 1 : 0) + 30 * settle;
  const y = lerp(DOOR.y + 40 + slide * 260, L.y - 80, drop) + 80 * settle;
  const z = tt < 0.8 ? lerp(LB.z, L.z + 6, drop) : L.z + 6 * (1 - settle);
  const rx = lerp(-80, 0, E.out(clamp((tt - 0.1) / 0.75))) + Math.sin(tt * 7 + seed) * 18 * (1 - tt);
  const rz = lerp((rnd(seed, 4) - 0.5) * 30, L.rot, E.io(clamp(tt / 0.95)));
  return {x, y, z, rx, rz};
};

/** contact shadow (no blur filter: a soft radial gradient) */
export const FloorShadow: React.FC<{x: number; y: number; z: number; w: number; h: number; rot: number; k?: number}> = ({x, y, z, w, h, rot, k = 1}) => {
  const op = clamp(0.5 - z / 9000) * k, spread = 1 + z / 3000;
  return (
    <Obj p={[x + z * 0.1, y + z * 0.16, 1.5]} r={[0, 0, rot]} w={w * spread} h={h * spread} flat>
      <div style={{position: 'absolute', inset: '-12%', background: `radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0,0,0,${op}) 55%, rgba(0,0,0,0) 100%)`}} />
    </Obj>
  );
};
