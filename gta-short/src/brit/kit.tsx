/* "NOT ON THE POSTCARD" — paper-world engine for the Britain long-form (16:9).
   One continuous paper world: a hallway doormat where Britain's post piles up, postcards whose
   fronts are the sell and whose backs are the truth, and cut-paper dioramas lit like a toy theatre.
   Everything is drawn in code (no photos, no AI imagery). */
import React from 'react';
import {continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import WORDS from './words.json';

export const W = 1920, H = 1080, FPS = 30;

/* ---------------- maths ---------------- */
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const E = {
  lin: (t: number) => t,
  io: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  io2: (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  out5: (t: number) => 1 - Math.pow(1 - t, 5),
  in: (t: number) => t * t * t,
  sine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
  back: (t: number) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
};
export type Ease = (t: number) => number;
/** 0→1 progress between frames a and b */
export const seg = (f: number, a: number, b: number, e: Ease = E.io) => e(clamp((f - a) / Math.max(1e-6, b - a)));
/** keyframed value: keys = [frame, value][] (sorted) */
export const kf = (f: number, keys: [number, number][], e: Ease = E.io) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) { const [a, va] = keys[i - 1], [b, vb] = keys[i]; return lerp(va, vb, e(clamp((f - a) / Math.max(1e-6, b - a)))); }
  return keys[keys.length - 1][1];
};
/** smooth monotone path through keys (Fritsch–Carlson cubic): continuous speed, no stop at each key */
export const spline = (f: number, K: [number, number][]) => {
  const n = K.length;
  if (f <= K[0][0]) return K[0][1];
  if (f >= K[n - 1][0]) return K[n - 1][1];
  const dx: number[] = [], dy: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) { dx.push(K[i + 1][0] - K[i][0]); dy.push((K[i + 1][1] - K[i][1]) / dx[i]); }
  m.push(dy[0]);
  for (let i = 1; i < n - 1; i++) m.push(dy[i - 1] * dy[i] <= 0 ? 0 : (dy[i - 1] + dy[i]) / 2);
  m.push(dy[n - 2]);
  for (let i = 0; i < n - 1; i++) {
    if (dy[i] === 0) { m[i] = 0; m[i + 1] = 0; continue; }
    const a = m[i] / dy[i], b = m[i + 1] / dy[i], h = a * a + b * b;
    if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * dy[i]; m[i + 1] = t * b * dy[i]; }
  }
  let i = 0; while (f > K[i + 1][0]) i++;
  const h = dx[i], t = (f - K[i][0]) / h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * K[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (-2 * t3 + 3 * t2) * K[i + 1][1] + (t3 - t2) * h * m[i + 1];
};
export const rnd = (i: number, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7 + 74.7) * 43758.5453; return x - Math.floor(x); };
export const mixHex = (a: string, b: string, t: number) => {
  const pa = [1, 3, 5].map((k) => parseInt(a.slice(k, k + 2), 16)), pb = [1, 3, 5].map((k) => parseInt(b.slice(k, k + 2), 16));
  return '#' + pa.map((v, i) => Math.round(lerp(v, pb[i], clamp(t))).toString(16).padStart(2, '0')).join('');
};

/* ---------------- voice-over anchors ---------------- */
type Wd = {w: string; t: number};
export const VO = WORDS as Wd[];
const nrm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, '');
/** time (s) of the nth occurrence of a phrase at/after `after` seconds; throws if missing */
export const at = (phrase: string, after = 0, nth = 0): number => {
  const p = phrase.split(/\s+/).map(nrm).filter(Boolean); let found = 0;
  for (let i = 0; i + p.length <= VO.length; i++) {
    if (VO[i].t < after) continue;
    let ok = true; for (let j = 0; j < p.length; j++) if (nrm(VO[i + j].w) !== p[j]) { ok = false; break; }
    if (ok) { if (found === nth) return VO[i].t; found++; }
  }
  throw new Error(`VO anchor not found: "${phrase}" after ${after}`);
};
export const F = (s: number) => Math.round(s * FPS);

/* ---------------- palette ---------------- */
export const C = {
  cream: '#F2ECDF', card: '#F6F1E6', ivory: '#FBF8F1', kraft: '#C9A877', brown: '#8A6440',
  ink: '#1C2230', inkBlue: '#23346F', pencil: '#4A4A4A',
  red: '#C4122F', redDeep: '#8E0E22', amber: '#F2A33A', sodium: '#E8892A', gold: '#C9A14A',
  night: '#0D131F', navy: '#172038', slate: '#3A4656', fog: '#9AA5B1', damp: '#1F2A22', mould: '#121A12',
  sky: '#8FB8D8', sea: '#2E6F95', grass: '#5C8A3C',
};

/* ---------------- fonts ---------------- */
const FONTS: [string, string, FontFaceDescriptors?][] = [
  ['CaslonD', 'fonts/libre-caslon-display-latin-400-normal.woff2'],
  ['Caslon', 'fonts/libre-caslon-text-latin-400-normal.woff2'],
  ['Caslon', 'fonts/libre-caslon-text-latin-400-italic.woff2', {style: 'italic'}],
  ['Caslon', 'fonts/libre-caslon-text-latin-700-normal.woff2', {weight: '700'}],
  ['Hand', 'fonts/caveat-latin-400-normal.woff2'],
  ['Hand', 'fonts/caveat-latin-600-normal.woff2', {weight: '600'}],
  ['Hand', 'fonts/caveat-latin-700-normal.woff2', {weight: '700'}],
  ['Type', 'fonts/courier-prime-latin-400-normal.woff2'],
  ['Type', 'fonts/courier-prime-latin-700-normal.woff2', {weight: '700'}],
  ['Sans', 'fonts/arimo-latin-400-normal.woff2'],
  ['Sans', 'fonts/arimo-latin-700-normal.woff2', {weight: '700'}],
  ['Script', 'fonts/yesteryear-latin-400-normal.woff2'],
  ['Elite', 'fonts/special-elite-latin-400-normal.woff2'],
  ['Apple', 'fonts/homemade-apple-latin-400-normal.woff2'],
];
export const useBritFonts = () => {
  const [h] = React.useState(() => delayRender('brit-fonts'));
  const [ok, setOk] = React.useState(false);
  React.useEffect(() => {
    Promise.all(FONTS.map(([n, p, d]) => new FontFace(n, `url(${staticFile(p)})`, d).load()))
      .then((fs) => { fs.forEach((x) => document.fonts.add(x)); setOk(true); continueRender(h); })
      .catch((e) => { console.error(e); continueRender(h); });
  }, [h]);
  return ok;
};
export const tex = (n: string) => staticFile(`tex/${n}`);

/* ---------------- 3D stage (CSS) ----------------
   World axes: x right, y down, z towards the default camera. Default camera looks down -z,
   so a flat object in the XY plane is seen face-on (top-down for the doormat, face-on for dioramas). */
export type Cam = {x: number; y: number; z: number; yaw?: number; pitch?: number; roll?: number; fov?: number};
export const camP = (fov = 40) => (H / 2) / Math.tan((fov * Math.PI) / 360);
const CamCtx = React.createContext<{cam: Cam; P: number}>({cam: {x: 0, y: 0, z: 1000}, P: camP()});
export const useCam = () => React.useContext(CamCtx);

/** world-space point → camera-space depth (distance along the view axis).
    Camera conventions: pitch 0 = looking straight down (-z) with the door (-y) at the top of frame;
    pitch +90 = looking horizontally towards the door (-y). yaw spins about the world vertical (z). roll about the view axis. */
export const depthOf = (cam: Cam, p: [number, number, number]) => {
  const dx = p[0] - cam.x, dy = p[1] - cam.y, dz = p[2] - cam.z;
  const yw = (-(cam.yaw ?? 0) * Math.PI) / 180, pt = ((cam.pitch ?? 0) * Math.PI) / 180;
  const y1 = dx * Math.sin(yw) + dy * Math.cos(yw);
  const z2 = y1 * Math.sin(pt) + dz * Math.cos(pt);
  return -z2;
};

/** where a world point lands on the 1920x1080 frame for a camera (null when behind or too near the lens) */
export const screenOf = (cam: Cam, p: [number, number, number]): [number, number] | null => {
  const P = camP(cam.fov ?? 40);
  const dx = p[0] - cam.x, dy = p[1] - cam.y, dz = p[2] - cam.z;
  const yw = (-(cam.yaw ?? 0) * Math.PI) / 180, pt = ((cam.pitch ?? 0) * Math.PI) / 180, r = (-(cam.roll ?? 0) * Math.PI) / 180;
  const x1 = dx * Math.cos(yw) - dy * Math.sin(yw), y1 = dx * Math.sin(yw) + dy * Math.cos(yw);
  const y2 = y1 * Math.cos(pt) - dz * Math.sin(pt), z2 = y1 * Math.sin(pt) + dz * Math.cos(pt);
  if (-z2 < 20) return null;
  const x3 = x1 * Math.cos(r) - y2 * Math.sin(r), y3 = x1 * Math.sin(r) + y2 * Math.cos(r);
  return [W / 2 + (x3 * P) / -z2, H / 2 + (y3 * P) / -z2];
};

/** camera at `from` looking at `to` (pitch 0 = straight down, 90 = level, >90 = looking up) */
export const lookAt = (from: [number, number, number], to: [number, number, number], o: {roll?: number; fov?: number; yaw?: number} = {}): Cam => {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], hl = Math.hypot(dx, dy);
  const pitch = (Math.atan2(hl, -dz) * 180) / Math.PI;
  const yaw = hl < 1e-3 ? (o.yaw ?? 0) : (Math.atan2(dx, -dy) * 180) / Math.PI;
  return {x: from[0], y: from[1], z: from[2], pitch, yaw, roll: o.roll ?? 0, fov: o.fov ?? 40};
};
/** interpolate between two 3-vectors */
export const v3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export const Stage: React.FC<{cam: Cam; children: React.ReactNode; bg?: string; style?: React.CSSProperties}> = ({cam, children, bg, style}) => {
  const P = camP(cam.fov ?? 40);
  const tf = `translateZ(${P}px) rotateZ(${-(cam.roll ?? 0)}deg) rotateX(${cam.pitch ?? 0}deg) rotateZ(${-(cam.yaw ?? 0)}deg) translate3d(${-cam.x}px, ${-cam.y}px, ${-cam.z}px)`;
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', perspective: `${P}px`, perspectiveOrigin: '50% 50%', background: bg, ...style}}>
      <div style={{position: 'absolute', left: W / 2, top: H / 2, width: 0, height: 0, transformStyle: 'preserve-3d', transform: tf}}>
        <CamCtx.Provider value={{cam, P}}>{children}</CamCtx.Provider>
      </div>
    </div>
  );
};

/** places children (centred on their own w×h box) at a world position with rotations (deg).
    dof: blur from depth relative to focus distance */
export const Obj: React.FC<{p: [number, number, number]; r?: [number, number, number]; w: number; h: number; s?: number; children?: React.ReactNode;
  focus?: number; dof?: number; op?: number; style?: React.CSSProperties; flat?: boolean}> = ({p, r = [0, 0, 0], w, h, s = 1, children, focus, dof = 0, op = 1, style, flat}) => {
  const {cam} = useCam();
  let blur = 0;
  if (focus !== undefined && dof > 0) { const d = depthOf(cam, p); blur = Math.min(18, (dof * Math.abs(d - focus)) / Math.max(200, d)); }
  return (
    <div style={{position: 'absolute', left: -w / 2, top: -h / 2, width: w, height: h, opacity: op,
      transformStyle: flat || blur > 0.25 ? 'flat' : 'preserve-3d',
      transform: `translate3d(${p[0]}px, ${p[1]}px, ${p[2]}px) rotateZ(${r[2]}deg) rotateY(${r[1]}deg) rotateX(${r[0]}deg) scale(${s})`,
      filter: blur > 0.25 ? `blur(${blur.toFixed(2)}px)` : undefined, ...style}}>
      {children}
    </div>
  );
};

/* ---------------- arbitrary planes ---------------- */
type V3 = [number, number, number];
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
/** an element laid on any plane: its local (x, y) px land at world o + u·x + v·y (u, v orthonormal) */
export const Plane3: React.FC<{o: V3; u: V3; v: V3; w: number; h: number; children?: React.ReactNode; style?: React.CSSProperties}> = ({o, u, v, w, h, children, style}) => {
  const n = cross3(u, v), m = [...u, 0, ...v, 0, ...n, 0, ...o, 1].map((x) => +x.toFixed(6)).join(',');
  return <div style={{position: 'absolute', left: 0, top: 0, width: w, height: h, transformOrigin: '0 0', transform: `matrix3d(${m})`, ...style}}>{children}</div>;
};
/** a triangle a-b-c in world space; `paint(ax, ay, bx, by, cx, cy)` returns the CSS background in the triangle's own px frame */
export const Tri3: React.FC<{a: V3; b: V3; c: V3; paint: (p: number[]) => string; op?: number}> = ({a, b, c, paint, op = 1}) => {
  const ab = sub3(b, a), ac = sub3(c, a), L = Math.hypot(...ab), u = norm3(ab);
  const cx = dot3(ac, u), v = norm3(sub3(ac, [u[0] * cx, u[1] * cx, u[2] * cx])), cy = dot3(ac, v);
  const x0 = Math.min(0, cx), w = Math.max(L, cx) - x0, o: V3 = [a[0] + u[0] * x0, a[1] + u[1] * x0, a[2] + u[2] * x0];
  const p = [-x0, 0, L - x0, 0, cx - x0, cy];
  return (
    <Plane3 o={o} u={u} v={v} w={w} h={cy} style={{opacity: op}}>
      <div style={{position: 'absolute', inset: 0, background: paint(p), clipPath: `polygon(${p[0]}px ${p[1]}px, ${p[2]}px ${p[3]}px, ${p[4]}px ${p[5]}px)`}} />
    </Plane3>
  );
};

/* ---------------- paper primitives ---------------- */
/** sheet of paper / card with fibre texture, lit edge and soft contact shadow */
export const Paper: React.FC<{w: number; h: number; color?: string; children?: React.ReactNode; radius?: number; shadow?: number; light?: number; gloss?: number;
  texOp?: number; style?: React.CSSProperties; edge?: boolean}> = ({w, h, color = C.card, children, radius = 4, shadow = 1, light = 0, gloss = 0, texOp = 0.9, style, edge = true}) => (
  <div style={{position: 'absolute', left: 0, top: 0, width: w, height: h, borderRadius: radius, background: color, overflow: 'hidden',
    boxShadow: shadow > 0 ? `0 ${2 * shadow}px ${3 * shadow}px rgba(10,8,5,${0.28 * Math.min(1, shadow)}), 0 ${10 * shadow}px ${26 * shadow}px rgba(10,8,5,${0.32 * Math.min(1, shadow)})` : undefined, ...style}}>
    {children}
    <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '384px 384px', mixBlendMode: 'multiply', opacity: texOp, pointerEvents: 'none'}} />
    {edge && <div style={{position: 'absolute', inset: 0, borderRadius: radius, boxShadow: 'inset 0 0 0 1px rgba(60,45,25,.10), inset 0 0 18px rgba(120,95,60,.10)', pointerEvents: 'none'}} />}
    {light !== 0 && <div style={{position: 'absolute', inset: 0, background: `linear-gradient(${135}deg, rgba(255,250,235,${Math.max(0, light) * 0.35}) 0%, rgba(0,0,0,0) 55%, rgba(0,0,0,${Math.max(0, -light) * 0.35 + 0.06}) 100%)`, pointerEvents: 'none'}} />}
    {gloss > 0 && <div style={{position: 'absolute', inset: '-40%', background: 'linear-gradient(115deg, rgba(255,255,255,0) 40%, rgba(255,255,255,.55) 50%, rgba(255,255,255,0) 60%)', transform: `translateX(${(gloss - 0.5) * 140}%)`, mixBlendMode: 'screen', pointerEvents: 'none'}} />}
  </div>
);

/** animated film grain + vignette over everything */
export const Grain: React.FC<{op?: number; vig?: number}> = ({op = 0.07, vig = 0.55}) => {
  const f = useCurrentFrame();
  const k = f % 4, ox = (rnd(f, 1) * 200) | 0, oy = (rnd(f, 2) * 200) | 0;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex(`grain${k}.png`)})`, backgroundSize: '960px 540px', backgroundPosition: `${ox}px ${oy}px`, mixBlendMode: 'overlay', opacity: op, pointerEvents: 'none'}} />
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,${vig}) 100%)`, pointerEvents: 'none'}} />
    </>
  );
};

/* ---------------- typography ---------------- */
/** hero caption: words appear on their VO onset (seconds, global), 1–4 words, one accent */
export const Cap: React.FC<{f: number; words: [string, number, boolean?][]; x?: number; y?: number; size?: number; color?: string; accent?: string; align?: 'left' | 'center' | 'right'; font?: string; italicAccent?: boolean; out?: number; shadow?: boolean}> =
  ({f, words, x = W / 2, y = 860, size = 92, color = C.ivory, accent = C.amber, align = 'center', font = 'CaslonD', italicAccent = true, out, shadow = true}) => {
  const t = f / FPS;
  const fadeOut = out !== undefined ? 1 - seg(f, F(out) - 6, F(out) + 4) : 1;
  return (
    <div style={{position: 'absolute', left: align === 'left' ? x : align === 'right' ? undefined : x - 900, right: align === 'right' ? W - x : undefined, width: align === 'center' ? 1800 : undefined,
      top: y - size, textAlign: align, fontFamily: font, fontSize: size, lineHeight: 1.05, color, opacity: fadeOut, whiteSpace: 'nowrap',
      textShadow: shadow ? '0 3px 18px rgba(0,0,0,.55), 0 1px 3px rgba(0,0,0,.5)' : undefined}}>
      {words.map(([w, s, acc], i) => {
        const a = clamp((t - s + 0.02) / 0.24);
        return (
          <span key={i} style={{display: 'inline-block', marginRight: '0.24em', opacity: a, filter: `blur(${(1 - a) * 8}px)`, transform: `translateY(${(1 - E.out(a)) * 14}px)`,
            color: acc ? accent : undefined, fontFamily: acc && italicAccent ? 'Caslon' : undefined, fontStyle: acc && italicAccent ? 'italic' : undefined}}>{w}</span>
        );
      })}
    </div>
  );
};

/** small printed source line (every number carries one) */
export const Src: React.FC<{text: string; x?: number; y?: number; op?: number; color?: string; align?: 'left' | 'center' | 'right'}> = ({text, x = 64, y = 1032, op = 1, color = 'rgba(245,240,230,.72)', align = 'left'}) => (
  <div style={{position: 'absolute', left: align === 'left' ? x : align === 'center' ? x - 800 : undefined, right: align === 'right' ? W - x : undefined, width: align === 'center' ? 1600 : undefined, textAlign: align, top: y,
    fontFamily: 'Sans', fontSize: 17, letterSpacing: '0.12em', textTransform: 'uppercase', color, opacity: op, textShadow: '0 1px 4px rgba(0,0,0,.6)'}}>{text}</div>
);

/** eased counter text */
export const count = (f: number, a: number, b: number, from: number, to: number, e: Ease = E.out5) => Math.round(lerp(from, to, seg(f, a, b, e)));
export const fmt = (n: number) => n.toLocaleString('en-GB');
