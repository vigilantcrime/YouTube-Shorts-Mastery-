import React from 'react';

export type P = [number, number];
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const lp = (a: P, b: P, t: number): P => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const E = {
  lin: (t: number) => t,
  io: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  out: (t: number) => 1 - Math.pow(1 - t, 3),
  in: (t: number) => t * t * t,
  sine: (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t),
};
export const seg = (f: number, a: number, b: number, e = E.io) => e(clamp((f - a) / (b - a)));
/** piecewise keys [frame, value]; easing per segment */
export const kf = (f: number, keys: [number, number][], e = E.io) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++)
    if (f <= keys[i][0]) {
      const [a, va] = keys[i - 1], [b, vb] = keys[i];
      return lerp(va, vb, e((f - a) / (b - a || 1)));
    }
  return keys[keys.length - 1][1];
};
export const rnd = (i: number, s = 0) => {
  const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const d2r = Math.PI / 180;
/** 0 = down, 90 = +x, 180 = up */
export const dir = (a: number): P => [Math.sin(a * d2r), Math.cos(a * d2r)];
export const add = (p: P, a: number, l: number): P => {
  const [dx, dy] = dir(a);
  return [p[0] + dx * l, p[1] + dy * l];
};
export const rot = (p: P, c: P, deg: number): P => {
  const a = deg * d2r, cs = Math.cos(a), sn = Math.sin(a), x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * cs - y * sn, c[1] + x * sn + y * cs];
};
export const dist = (a: P, b: P) => Math.hypot(b[0] - a[0], b[1] - a[1]);

const hx = (c: string) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
export const mix = (a: string, b: string, t: number) => {
  const A = hx(a), B = hx(b), k = clamp(t);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], k)).toString(16).padStart(2, '0')).join('');
};

/* ---------- light ---------- */
export type Lt = {L: P; key: string; shade: string; k: number; rim: string; rimA: number};
export const shadeCols = (base: string, n: P, lt: Lt): [string, string] => {
  const s = n[0] * lt.L[0] + n[1] * lt.L[1];
  const lit = mix(base, lt.key, 0.14 + 0.26 * lt.k * Math.abs(s));
  const dk = mix(base, lt.shade, 0.22 + 0.4 * lt.k);
  return s >= 0 ? [lit, dk] : [dk, lit];
};

/** tapered capsule from A to B; bp / bm bulge the +n / -n sides */
export const limbPath = (A: P, B: P, ra: number, rb: number, bp = 0, bm = 0) => {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const a1: P = [A[0] + nx * ra, A[1] + ny * ra], b1: P = [B[0] + nx * rb, B[1] + ny * rb];
  const a2: P = [A[0] - nx * ra, A[1] - ny * ra], b2: P = [B[0] - nx * rb, B[1] - ny * rb];
  const c = (p: P, q: P, t: number, s: number): string => `${(lerp(p[0], q[0], t) + nx * s).toFixed(2)} ${(lerp(p[1], q[1], t) + ny * s).toFixed(2)}`;
  const f = (p: P) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;
  return `M${f(a1)} C${c(a1, b1, 0.33, bp)} ${c(a1, b1, 0.67, bp)} ${f(b1)} A${rb.toFixed(2)} ${rb.toFixed(2)} 0 0 0 ${f(b2)} C${c(b2, a2, 0.33, -bm)} ${c(b2, a2, 0.67, -bm)} ${f(a2)} A${ra.toFixed(2)} ${ra.toFixed(2)} 0 0 0 ${f(a1)}Z`;
};

export const Limb: React.FC<{id: string; A: P; B: P; ra: number; rb: number; bp?: number; bm?: number; c: string; lt: Lt; ol?: string; children?: React.ReactNode}> = ({id, A, B, ra, rb, bp = 0, bm = 0, c, lt, ol, children}) => {
  const d = limbPath(A, B, ra, rb, bp, bm);
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, n: P = [-dy / L, dx / L];
  const m: P = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], r = Math.max(ra, rb) + 1;
  const [c0, c1] = shadeCols(c, n, lt);
  return (
    <>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={m[0] + n[0] * r} y1={m[1] + n[1] * r} x2={m[0] - n[0] * r} y2={m[1] - n[1] * r}>
          <stop offset="0" stopColor={c0} />
          <stop offset="0.5" stopColor={mix(c0, c1, 0.4)} />
          <stop offset="1" stopColor={c1} />
        </linearGradient>
      </defs>
      <path d={d} fill={`url(#${id})`} stroke={ol ?? 'rgba(22,15,12,.5)'} strokeWidth={0.7} />
      {children}
    </>
  );
};

/** directional gradient for an arbitrary shape: lit side toward the light */
export const DirGrad: React.FC<{id: string; c: P; r: number; base: string; lt: Lt; amt?: number}> = ({id, c, r, base, lt, amt = 1}) => {
  const lit = mix(base, lt.key, (0.12 + 0.28 * lt.k) * amt), dk = mix(base, lt.shade, (0.2 + 0.38 * lt.k) * amt);
  return (
    <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={c[0] + lt.L[0] * r} y1={c[1] + lt.L[1] * r} x2={c[0] - lt.L[0] * r} y2={c[1] - lt.L[1] * r}>
      <stop offset="0" stopColor={lit} />
      <stop offset="0.55" stopColor={mix(lit, dk, 0.5)} />
      <stop offset="1" stopColor={dk} />
    </linearGradient>
  );
};

/** rim light + soft form shadow on a whole character, from its silhouette */
export const RimFilter: React.FC<{id: string; lt: Lt; w?: number}> = ({id, lt, w = 2.6}) => (
  <filter id={id} x="-30%" y="-30%" width="160%" height="160%" colorInterpolationFilters="sRGB">
    <feOffset in="SourceAlpha" dx={-lt.L[0] * w} dy={-lt.L[1] * w} result="o" />
    <feComposite in="SourceAlpha" in2="o" operator="out" result="e" />
    <feGaussianBlur in="e" stdDeviation={w * 0.32} result="eb" />
    <feFlood floodColor={lt.rim} floodOpacity={lt.rimA} />
    <feComposite in2="eb" operator="in" result="r" />
    <feOffset in="SourceAlpha" dx={lt.L[0] * w * 2.2} dy={lt.L[1] * w * 2.2} result="o2" />
    <feComposite in="SourceAlpha" in2="o2" operator="out" result="e2" />
    <feGaussianBlur in="e2" stdDeviation={w * 1.2} result="eb2" />
    <feFlood floodColor="#0b0710" floodOpacity={0.35} />
    <feComposite in2="eb2" operator="in" result="sh" />
    <feComposite in="sh" in2="SourceAlpha" operator="in" result="sh2" />
    <feMerge>
      <feMergeNode in="SourceGraphic" />
      <feMergeNode in="sh2" />
      <feMergeNode in="r" />
    </feMerge>
  </filter>
);

/* ---------- 2-bone IK ---------- */
export const bend = (a: P, b: P, l1: number, l2: number, hint: P): [P, P] => {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  let d = Math.hypot(dx, dy);
  const ux = dx / (d || 1), uy = dy / (d || 1);
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.01);
  const end: P = [a[0] + ux * d, a[1] + uy * d];
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  let px = -uy, py = ux;
  if (px * hint[0] + py * hint[1] < 0) { px = -px; py = -py; }
  return [[a[0] + ux * x + px * h, a[1] + uy * x + py * h], end];
};

/* ---------- camera ---------- */
export const PW = 1080, PH = 640;
export type Cam = {x: number; y: number; z: number; r: number};
export const camT = (c: Cam) => `translate(${PW / 2} ${PH / 2}) rotate(${c.r.toFixed(3)}) scale(${c.z.toFixed(4)}) translate(${(-c.x).toFixed(2)} ${(-c.y).toFixed(2)})`;
export const toScreen = (p: P, c: Cam): P => {
  const x = (p[0] - c.x) * c.z, y = (p[1] - c.y) * c.z, a = c.r * d2r;
  return [PW / 2 + x * Math.cos(a) - y * Math.sin(a), PH / 2 + x * Math.sin(a) + y * Math.cos(a)];
};
export const mixCam = (a: Cam, b: Cam, t: number): Cam => ({x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: Math.exp(lerp(Math.log(a.z), Math.log(b.z), t)), r: lerp(a.r, b.r, t)});

/* ---------- ground ---------- */
export const LANE0 = 360, CREST = 2300, HTOP = 640;
export const G = (x: number) => {
  if (x <= LANE0) return 0;
  if (x >= CREST) return -HTOP;
  const t = (x - LANE0) / (CREST - LANE0);
  return -HTOP * t * t * (3 - 2 * t);
};
export const slope = (x: number, span = 74) => (Math.atan2(G(x + span) - G(x), span) * 180) / Math.PI;

/* ---------- text ---------- */
export const MONO = 'OverpassMono';
export const Bubble: React.FC<{text: string; at: P; t: number; w?: number; size?: number; below?: boolean}> = ({text, at, t, size = 27, below}) => {
  if (t <= 0 || t >= 1) return null;
  const inn = clamp(t * 9), out = clamp((1 - t) * 10), o = Math.min(inn, out);
  const s = 0.86 + 0.14 * E.out(inn);
  const x = clamp(at[0], 170, PW - 170), y = clamp(at[1], 70, PH - 40);
  const chars = Math.floor(text.length * clamp(t * 7.5));
  return (
    <div style={{position: 'absolute', left: x, top: y, transform: `translate(-50%, ${below ? '10%' : '-100%'}) scale(${s})`, transformOrigin: below ? '50% 0%' : '50% 100%', opacity: o,
      background: 'rgba(6,6,8,.92)', color: '#F4F1EA', fontFamily: MONO, fontWeight: 700, fontSize: size, letterSpacing: '0.12em', lineHeight: 1.25,
      padding: '9px 16px 8px', whiteSpace: 'pre', textAlign: 'center', boxShadow: '0 4px 18px rgba(0,0,0,.45)', border: '1px solid rgba(255,255,255,.14)'}}>
      <span>{text.slice(0, chars)}</span>
      <span style={{opacity: 0}}>{text.slice(chars)}</span>
    </div>
  );
};
