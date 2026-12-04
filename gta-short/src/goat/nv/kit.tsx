// GOAT "escape the matrix" series: 2D stick-figure engine reverse-engineered from the Neuron Visuals cliff reel.
// Black void, glossy floor with reflections, rows in depth (smaller, greyer, softer), one red control object, a glowing awake hero,
// two typed mono caption lines, one continuous shot. Everything is SVG so a frame renders in ~100 ms.
import React from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile} from 'remotion';

export const W = 1080, H = 1920, FPS = 30;
export const MONO = 'NVMono';
export const RED = '#E3262E', LIME = '#D4FF1E';
const DEG = Math.PI / 180;

// ---------- maths ----------
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const sm = (x: number) => { const t = clamp(x); return t * t * (3 - 2 * t); };
export const lin = (x: number) => clamp(x);
export const eout = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const ein = (x: number) => Math.pow(clamp(x), 2.2);
export const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
export const seg = (f: number, a: number, b: number, e = sm) => e((f - a) / (b - a));
/** keyframed number: pts = [[frame, value], ...] eased between keys */
export const kv = (f: number, pts: [number, number][], e = sm) => {
  if (f <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (f <= pts[i][0]) return mixN(pts[i - 1][1], pts[i][1], e((f - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0])));
  return pts[pts.length - 1][1];
};
export const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const hexMix = (a: string, b: string, t: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(mixN(v, B[i], t)).toString(16).padStart(2, '0')).join('');
};
export {hexMix};

// ---------- poses ----------
// Angles in degrees. Limbs: 0 = straight down, + = swung forward (the way the figure faces). Torso lean: 0 = upright, + = forward.
// Knee + bends the shin backwards; elbow + bends the forearm forwards. F = far side (drawn behind), N = near side.
export type Pose = {lean: number; head: number; hipF: number; kneeF: number; hipN: number; kneeN: number; shF: number; elF: number; shN: number; elN: number};
export const STAND: Pose = {lean: 2, head: 0, hipF: -4, kneeF: 4, hipN: 4, kneeN: 4, shF: -6, elF: 12, shN: 6, elN: 12};
export const P = (o: Partial<Pose> = {}): Pose => ({...STAND, ...o});
export const lerpPose = (a: Pose, b: Pose, t: number): Pose => {
  const o = {} as Pose; (Object.keys(a) as (keyof Pose)[]).forEach((k) => { o[k] = mixN(a[k], b[k], t); }); return o;
};
/** keyframed pose track */
export const kp = (f: number, keys: [number, Pose][], e = sm): Pose => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (f <= keys[i][0]) return lerpPose(keys[i - 1][1], keys[i][1], e((f - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])));
  return keys[keys.length - 1][1];
};
/** walk cycle, phase in cycles (1 = one full stride pair) */
export const walk = (ph: number, s = 1, o: Partial<Pose> = {}): Pose => {
  const a = ph * 2 * Math.PI, sn = Math.sin(a), cs = Math.cos(a);
  return {lean: 5, head: 0, hipN: 24 * s * sn, hipF: -24 * s * sn, kneeN: 5 + 44 * s * Math.max(0, cs), kneeF: 5 + 44 * s * Math.max(0, -cs),
    shN: -22 * s * sn, shF: 22 * s * sn, elN: 16 + 10 * s * Math.max(0, -sn), elF: 16 + 10 * s * Math.max(0, sn), ...o};
};
export const run = (ph: number, s = 1, o: Partial<Pose> = {}): Pose => {
  const a = ph * 2 * Math.PI, sn = Math.sin(a), cs = Math.cos(a);
  return {lean: 16, head: -8, hipN: 38 * s * sn + 8, hipF: -38 * s * sn + 8, kneeN: 20 + 80 * s * Math.max(0, cs), kneeF: 20 + 80 * s * Math.max(0, -cs),
    shN: -45 * s * sn, shF: 45 * s * sn, elN: 80, elF: 80, ...o};
};
/** flailing limbs for a falling body */
export const flail = (t: number, sd: number, k = 1): Pose => ({
  lean: 10 * Math.sin(t * 3 + sd), head: 20 * Math.sin(t * 5 + sd * 2) * k,
  hipF: 30 + 35 * Math.sin(t * 6.1 + sd) * k, kneeF: 40 + 30 * Math.sin(t * 7 + sd * 3) * k, hipN: -10 + 40 * Math.sin(t * 5.3 + sd * 1.7) * k, kneeN: 50 + 30 * Math.sin(t * 6.4 + sd) * k,
  shF: 120 + 50 * Math.sin(t * 7.2 + sd * 2.3) * k, elF: 20 + 30 * Math.sin(t * 8 + sd), shN: 150 + 50 * Math.sin(t * 6.6 + sd * 0.7) * k, elN: 30 + 30 * Math.sin(t * 7.7 + sd * 1.3),
});

// ---------- skeleton ----------
type V = [number, number];
export type Joints = {hip: V; sh: V; neck: V; head: V; kF: V; fF: V; kN: V; fN: V; eF: V; hF: V; eN: V; hN: V; r: number; sw: number; ang: number};
const U = (a: number, face: number): V => [Math.sin(a * DEG) * face, -Math.cos(a * DEG)];
const Dn = (a: number, face: number): V => [Math.sin(a * DEG) * face, Math.cos(a * DEG)];
const add = (p: V, d: V, l: number): V => [p[0] + d[0] * l, p[1] + d[1] * l];
export const skel = (p: Pose, h: number, face: number, rot = 0): Joints => {
  const hip: V = [0, 0];
  const sh = add(hip, U(p.lean, face), 0.33 * h);
  const head = add(sh, U(p.lean + p.head, face), 0.128 * h);
  const neck = add(sh, U(p.lean + p.head, face), 0.045 * h);
  const kF = add(hip, Dn(p.hipF, face), 0.245 * h), fF = add(kF, Dn(p.hipF - p.kneeF, face), 0.245 * h);
  const kN = add(hip, Dn(p.hipN, face), 0.245 * h), fN = add(kN, Dn(p.hipN - p.kneeN, face), 0.245 * h);
  const eF = add(sh, Dn(p.shF, face), 0.17 * h), hF = add(eF, Dn(p.shF + p.elF, face), 0.16 * h);
  const eN = add(sh, Dn(p.shN, face), 0.17 * h), hN = add(eN, Dn(p.shN + p.elN, face), 0.16 * h);
  const J: Joints = {hip, sh, neck, head, kF, fF, kN, fN, eF, hF, eN, hN, r: 0.088 * h, sw: 0.064 * h, ang: (p.lean + p.head) * face + rot};
  if (rot) { const c = Math.cos(rot * DEG), s = Math.sin(rot * DEG); (['sh', 'neck', 'head', 'kF', 'fF', 'kN', 'fN', 'eF', 'hF', 'eN', 'hN'] as const).forEach((k) => { const [x, y] = J[k]; J[k] = [x * c - y * s, x * s + y * c]; }); }
  return J;
};
const shift = (J: Joints, dx: number, dy: number): Joints => {
  const o = {...J}; (['hip', 'sh', 'neck', 'head', 'kF', 'fF', 'kN', 'fN', 'eF', 'hF', 'eN', 'hN'] as const).forEach((k) => { o[k] = [J[k][0] + dx, J[k][1] + dy]; }); return o;
};

// ---------- figure spec ----------
export type Acc = {blind?: number; collar?: number; badge?: number; ticket?: number; buds?: number; badgeSwing?: number; band?: number; plug?: number; plugTop?: number; tint?: string; tintA?: number};
export type Fig = {
  x: number; gy: number; h: number; face: number; pose: Pose; rot?: number;
  /** explicit hip y; otherwise the lowest point of the body rests on gy */
  hy?: number; col?: string; blur?: number; mblur?: number; op?: number; glow?: number; acc?: Acc; refl?: boolean; key?: string; z?: number;
};
export const place = (s: Fig): Joints => {
  const J = skel(s.pose, s.h, s.face, s.rot ?? 0);
  if (s.hy !== undefined) return shift(J, s.x, s.hy);
  const lows = [J.fF[1], J.fN[1], J.kF[1], J.kN[1], J.hF[1], J.hN[1], J.head[1] + J.r - J.sw / 2, J.sh[1], 0];
  const low = Math.max(...lows) + J.sw / 2;
  return shift(J, s.x, s.gy - low);
};

const Limbs: React.FC<{J: Joints; c: string; cf: string; w: number}> = ({J, c, cf, w}) => {
  const pl = (pts: V[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
  const st = {fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, strokeWidth: w};
  return (
    <>
      <path d={pl([J.hip, J.kF, J.fF])} stroke={cf} {...st} />
      <path d={pl([J.sh, J.eF, J.hF])} stroke={cf} {...st} />
      <path d={pl([J.hip, J.sh])} stroke={c} {...st} strokeWidth={w * 1.08} />
      <path d={pl([J.hip, J.kN, J.fN])} stroke={c} {...st} />
      <circle cx={J.head[0]} cy={J.head[1]} r={J.r + (w - J.sw) / 2} fill={c} />
      <path d={pl([J.sh, J.eN, J.hN])} stroke={c} {...st} />
    </>
  );
};

export const AccDraw: React.FC<{J: Joints; a: Acc; face: number; h: number; f?: number}> = ({J, a, face, h, f = 0}) => {
  const out: React.ReactNode[] = [];
  if (a.blind) {
    const [x, y] = J.head; const r = J.r;
    out.push(<g key="bl" opacity={a.blind} transform={`translate(${x} ${y}) rotate(${J.ang})`}>
      <rect x={-r * 1.04} y={-r * 0.36} width={r * 2.08} height={r * 0.5} rx={r * 0.12} fill={RED} />
      <path d={`M${-face * r * 0.9} ${-r * 0.1} q ${-face * r * 0.6} ${r * 0.1 + Math.sin(f * 0.3) * r * 0.15} ${-face * r * 1.05} ${r * 0.5}`} stroke={RED} strokeWidth={r * 0.2} fill="none" strokeLinecap="round" />
    </g>);
  }
  if (a.collar) {
    const n = J.neck; out.push(<ellipse key="co" opacity={a.collar} cx={n[0]} cy={n[1]} rx={h * 0.062} ry={h * 0.026} transform={`rotate(${J.ang} ${n[0]} ${n[1]})`} fill={RED} />);
  }
  if (a.badge) {
    const n = J.neck; const ch: V = [mixN(J.sh[0], J.hip[0], 0.42), mixN(J.sh[1], J.hip[1], 0.42)];
    const sw = a.badgeSwing ?? 0; const cx = ch[0] + face * h * 0.04 + sw * h * 0.05, cy = ch[1];
    out.push(<g key="bd" opacity={a.badge}>
      <path d={`M${n[0] - h * 0.03} ${n[1]} L${cx} ${cy} L${n[0] + h * 0.03} ${n[1]}`} stroke={RED} strokeWidth={h * 0.012} fill="none" />
      <rect x={cx - h * 0.035} y={cy} width={h * 0.07} height={h * 0.09} rx={h * 0.008} fill={RED} transform={`rotate(${sw * 25} ${cx} ${cy})`} />
      <rect x={cx - h * 0.022} y={cy + h * 0.018} width={h * 0.044} height={h * 0.012} fill="#fff" opacity={0.8} transform={`rotate(${sw * 25} ${cx} ${cy})`} />
    </g>);
  }
  if (a.ticket) {
    const [x, y] = J.hN; out.push(<g key="tk" opacity={a.ticket} transform={`translate(${x} ${y}) rotate(${-12 * face})`}>
      <rect x={-h * 0.012} y={-h * 0.03} width={h * 0.085} height={h * 0.052} rx={h * 0.006} fill={RED} transform={face < 0 ? 'scale(-1 1)' : undefined} />
    </g>);
  }
  if (a.buds) {
    const [x, y] = J.head; const ex = x - face * J.r * 0.1, ey = y + J.r * 0.15; const c = J.sh;
    out.push(<g key="bu" opacity={a.buds}>
      <path d={`M${ex} ${ey} Q ${ex - face * J.r * 0.6} ${(ey + c[1]) / 2 + J.r} ${c[0] + face * h * 0.02} ${c[1] + h * 0.07}`} stroke={RED} strokeWidth={h * 0.008} fill="none" />
      <circle cx={ex} cy={ey} r={J.r * 0.34} fill={RED} />
    </g>);
  }
  if (a.band) {
    const m: V = [mixN(J.sh[0], J.eN[0], 0.55), mixN(J.sh[1], J.eN[1], 0.55)]; const ang = Math.atan2(J.eN[1] - J.sh[1], J.eN[0] - J.sh[0]) / DEG;
    out.push(<rect key="ba" opacity={a.band} x={-h * 0.026} y={-h * 0.045} width={h * 0.052} height={h * 0.09} rx={h * 0.01} fill={RED} transform={`translate(${m[0]} ${m[1]}) rotate(${ang - 90})`} />);
  }
  if (a.plug) {
    const n = J.neck; const top = a.plugTop ?? -400; const bx = n[0] - face * h * 0.03;
    out.push(<path key="pl" opacity={a.plug} d={`M${bx} ${n[1]} C ${bx - face * h * 0.12} ${n[1] - h * 0.25}, ${bx - face * h * 0.05} ${(n[1] + top) / 2}, ${bx - face * h * 0.08} ${top}`} stroke={RED} strokeWidth={h * 0.016} fill="none" strokeLinecap="round" />);
    out.push(<circle key="pc" opacity={a.plug} cx={bx} cy={n[1]} r={h * 0.02} fill={RED} />);
  }
  return <>{out}</>;
};

/** draws a figure (glow, body, accessories). Returns the placed joints via the callback if needed. */
export const FigView: React.FC<{s: Fig; f?: number; noAcc?: boolean}> = ({s, f = 0, noAcc}) => {
  const J = place(s); const c0 = s.col ?? '#e6e6e6'; const c = s.acc?.tint ? hexMix(c0, s.acc.tint, s.acc.tintA ?? 0) : c0; const cf = hexMix(c, '#000000', 0.2);
  const filt = s.mblur ? `url(#mb${Math.min(12, Math.round(s.mblur))})` : s.blur ? `url(#bl${Math.min(16, Math.round(s.blur * 2))})` : undefined;
  return (
    <g opacity={s.op ?? 1} filter={filt}>
      {s.glow ? <g opacity={s.glow} filter="url(#glow)"><Limbs J={J} c="#F4FFD0" cf="#F4FFD0" w={J.sw * 2.1} /></g> : null}
      <Limbs J={J} c={c} cf={s.glow ? hexMix(cf, '#ffffff', s.glow) : cf} w={J.sw} />
      {!noAcc && s.acc ? <AccDraw J={J} a={s.acc} face={s.face} h={s.h} f={f} /> : null}
    </g>
  );
};
/** floor reflection of a figure: mirrored about its own ground line */
export const FigRefl: React.FC<{s: Fig; f?: number; o?: number}> = ({s, f = 0, o = 0.2}) => (
  <g transform={`translate(0 ${2 * s.gy}) scale(1 -1)`} opacity={o * (s.op ?? 1)}>
    <FigView s={{...s, blur: (s.blur ?? 0) + 2.5, mblur: undefined, glow: s.glow ? s.glow * 0.6 : 0}} f={f} />
  </g>
);

// ---------- depth rows ----------
export type Row = {gy: number; h: number; col: string; blur: number; z: number};
/** z = 0 front row … 4 back row. gy is the feet line, the floor front edge sits at 1318. */
export const row = (z: number): Row => ({
  z, gy: mixN(1272, 968, z / 4), h: mixN(300, 182, z / 4), col: hexMix('#ececec', '#5f5f5f', Math.pow(z / 4, 0.85)), blur: z * 0.55,
});

// ---------- defs: blur / motion blur / glow ----------
export const Defs: React.FC = () => (
  <defs>
    {Array.from({length: 17}, (_, i) => <filter key={i} id={`bl${i}`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation={i / 2} /></filter>)}
    {Array.from({length: 13}, (_, i) => <filter key={i} id={`mb${i}`} x="-40%" y="-60%" width="180%" height="220%"><feGaussianBlur stdDeviation={`${1 + i * 0.25} ${i * 1.6}`} /></filter>)}
    <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="16" /></filter>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40" /></filter>
    <radialGradient id="pool" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor="#ffffff" stopOpacity="0.55" /><stop offset="100%" stopColor="#ffffff" stopOpacity="0" /></radialGradient>
    <radialGradient id="poolL" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor={LIME} stopOpacity="0.35" /><stop offset="100%" stopColor={LIME} stopOpacity="0" /></radialGradient>
    <linearGradient id="floorG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#000000" /><stop offset="30%" stopColor="#242424" /><stop offset="70%" stopColor="#333333" /><stop offset="100%" stopColor="#2a2a2a" />
    </linearGradient>
    <linearGradient id="faceG" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor="#1f1f1f" /><stop offset="55%" stopColor="#121212" /><stop offset="100%" stopColor="#030303" />
    </linearGradient>
  </defs>
);

/** a jagged vertical edge (cliff / waterfall lip) from y0 to y1 around x */
export const jag = (x: number, y0: number, y1: number, sd: number, amp = 9, step = 22): V[] => {
  const pts: V[] = []; let i = 0; for (let y = y0; y <= y1; y += step) { pts.push([x + (i % 2 ? amp : -amp * 0.4) * (0.6 + rnd(sd + i) * 0.8), y]); i++; }
  pts.push([x, y1]); return pts;
};
export const path = (pts: V[], close = false) => pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ') + (close ? ' Z' : '');

/** the stage: glossy floor (x0..x1 at the front edge) + dark face with the watermark */
export const Floor: React.FC<{x0?: number; x1?: number; top?: number; front?: number; jagR?: boolean; jagL?: boolean; mark?: boolean; faceTo?: number}> = ({x0 = -200, x1 = W + 200, top = 760, front = 1318, jagR, jagL, mark = true, faceTo = 1980}) => {
  const right = jagR ? jag(x1, front, faceTo, 3, 10, 26) : [[x1, front], [x1, faceTo]] as V[];
  const left = jagL ? jag(x0, front, faceTo, 9, -10, 26).reverse() : [[x0, faceTo], [x0, front]] as V[];
  return (
    <g>
      <rect x={x0} y={top} width={x1 - x0} height={front - top} fill="url(#floorG)" />
      <path d={path([[x0, front], ...right, ...left], true)} fill="url(#faceG)" />
      <line x1={x0} y1={front} x2={x1} y2={front} stroke="#8d8d8d" strokeWidth={2.2} opacity={0.75} />
      {mark ? <text x={(Math.max(x0, 0) + Math.min(x1, W)) / 2} y={front + 300} textAnchor="middle" fill="#3b3b3b" fontFamily={MONO} fontSize={21} letterSpacing="0.62em">GOATOFUGC</text> : null}
    </g>
  );
};

// ---------- caption, vignette, fades ----------
export type Line = {text: string; at: number};
export const Caption: React.FC<{f: number; lines: Line[]; y?: number; cps?: number}> = ({f, lines, y = 392, cps = 1.35}) => (
  <>{lines.map((l, i) => {
    const n = Math.floor(clamp((f - l.at) * cps, 0, l.text.length)); if (n <= 0) return null;
    return <div key={i} style={{position: 'absolute', left: 0, width: W, top: y + i * 50, textAlign: 'center', fontFamily: MONO, fontSize: 37, letterSpacing: '0.13em', color: '#F3F3F3', textShadow: '0 0 14px rgba(0,0,0,0.9)', whiteSpace: 'pre'}}>
      {l.text.slice(0, n)}<span style={{opacity: 0}}>{l.text.slice(n)}</span>
    </div>;
  })}</>
);
export const Finish: React.FC<{f: number; dur: number; fin?: number; fout?: number}> = ({f, dur, fin = 6, fout = 12}) => (
  <>
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 70% at 50% 52%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.55) 100%)'}} />
    <AbsoluteFill style={{background: '#000', opacity: Math.max(1 - f / fin, (f - (dur - fout)) / fout, 0)}} />
  </>
);
export const useNvFonts = () => {
  const [h] = React.useState(() => delayRender('nv-fonts')); const [ok, setOk] = React.useState(false);
  React.useEffect(() => { new FontFace(MONO, `url(${staticFile('pt/sharetech.woff2')})`).load().then((x) => { document.fonts.add(x); setOk(true); continueRender(h); }); }, [h]);
  return ok;
};
/** full frame wrapper: black void, world svg (camera transform), caption on top */
export const Frame: React.FC<{f: number; dur: number; cam?: {x?: number; y?: number; s?: number; r?: number}; lines: Line[]; children: React.ReactNode; capY?: number}> = ({f, dur, cam = {}, lines, children, capY}) => {
  const ok = useNvFonts();
  const {x = 0, y = 0, s = 1, r = 0} = cam;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
        <Defs />
        <g transform={`translate(${W / 2} ${H / 2}) rotate(${r}) scale(${s}) translate(${-W / 2 + x} ${-H / 2 + y})`}>{children}</g>
      </svg>
      {ok ? <Caption f={f} lines={lines} y={capY} /> : null}
      <Finish f={f} dur={dur} />
    </AbsoluteFill>
  );
};
/** ground light pool under an awake figure */
export const Pool: React.FC<{x: number; y: number; w: number; o: number; lime?: boolean}> = ({x, y, w, o, lime}) => o > 0.01 ? (
  <g opacity={o}><ellipse cx={x} cy={y} rx={w} ry={w * 0.16} fill="url(#pool)" />{lime ? <ellipse cx={x} cy={y} rx={w * 1.5} ry={w * 0.24} fill="url(#poolL)" /> : null}</g>
) : null;
/** draw a sorted figure list with reflections clipped to the floor band */
export const Crowd: React.FC<{figs: Fig[]; f: number; floorTop?: number; floorFront?: number; reflO?: number}> = ({figs, f, floorTop = 800, floorFront = 1318, reflO = 0.2}) => {
  const sorted = [...figs].sort((a, b) => (b.z ?? 0) - (a.z ?? 0) || a.gy - b.gy);
  return (
    <>
      <clipPath id="floorClip"><rect x={-400} y={floorTop} width={W + 800} height={floorFront - floorTop} /></clipPath>
      <g clipPath="url(#floorClip)">{sorted.filter((s) => s.refl !== false && (s.hy === undefined || Math.abs((s.hy ?? 0) - s.gy) < s.h)).map((s, i) => <FigRefl key={'r' + (s.key ?? i)} s={s} f={f} o={reflO} />)}</g>
      {sorted.map((s, i) => <FigView key={s.key ?? i} s={s} f={f} />)}
    </>
  );
};

/** two-bone arm IK: returns the pose with the near (or far) arm reaching for target (world px). Works for any body rot. */
export const ikArm = (s: Fig, near: boolean, target: V, bend = 1): Pose => {
  const J = place(s); const rot = (s.rot ?? 0) * DEG; let dx = target[0] - J.sh[0], dy = target[1] - J.sh[1];
  const c = Math.cos(-rot), sn = Math.sin(-rot); [dx, dy] = [dx * c - dy * sn, dx * sn + dy * c];
  const l1 = 0.17 * s.h, l2 = 0.16 * s.h; const L = Math.min(l1 + l2 - 0.5, Math.max(Math.abs(l1 - l2) + 0.5, Math.hypot(dx, dy)));
  const ad = Math.atan2(dx * s.face, dy) / DEG; const al = Math.acos(clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1)) / DEG;
  const be = Math.acos(clamp((l1 * l1 + l2 * l2 - L * L) / (2 * l1 * l2), -1, 1)) / DEG;
  const sh = ad - al * bend, el = (180 - be) * bend;
  return near ? {...s.pose, shN: sh, elN: el} : {...s.pose, shF: sh, elF: el};
};
/** hip y of a figure resting on its ground line in this pose */
export const restHip = (s: Fig) => place({...s, hy: undefined}).hip[1];
export type {V};

// ---------- pose library ----------
/** on all fours, facing forward */
export const AF = (o: Partial<Pose> = {}): Pose => P({lean: 80, head: -12, shN: 26, elN: 0, shF: 20, elF: 0, hipN: 2, kneeN: 92, hipF: -2, kneeF: 92, ...o});
/** crawl cycle on all fours */
export const crawl = (ph: number, o: Partial<Pose> = {}): Pose => { const a = ph * 2 * Math.PI, s = Math.sin(a), c = Math.cos(a);
  return AF({shN: 26 + 22 * s, elN: 8 + 10 * Math.max(0, c), shF: 20 - 22 * s, elF: 8 + 10 * Math.max(0, -c), hipN: 2 - 18 * s, kneeN: 92 + 10 * c, hipF: -2 + 18 * s, kneeF: 92 - 10 * c, ...o}); };
export const KNEEL = (o: Partial<Pose> = {}): Pose => P({lean: 4, head: 0, hipN: 0, kneeN: 92, hipF: -2, kneeF: 92, shN: 8, elN: 14, shF: -8, elF: 14, ...o});
/** lying on the back (use rot -90 with face 1: head left) */
export const LIE = (o: Partial<Pose> = {}): Pose => P({lean: 0, head: 8, hipN: 12, kneeN: 24, hipF: -4, kneeF: 10, shN: 50, elN: 20, shF: -24, elF: 12, ...o});
/** lying face down (use rot 90 with face 1: head right) */
export const PRONE = (o: Partial<Pose> = {}): Pose => P({lean: 0, head: -8, hipN: -6, kneeN: 20, hipF: 4, kneeF: 6, shN: 160, elN: 10, shF: 140, elF: 20, ...o});
export const SIT = (o: Partial<Pose> = {}): Pose => P({lean: -6, head: 6, hipN: 88, kneeN: 70, hipF: 82, kneeF: 92, shN: -36, elN: 16, shF: -46, elF: 16, ...o});
/** tween a body from one placed state to another along an arc (for falls/tumbles) */
export const tumble = (a: Fig, b: Fig, t: number, arc = 80, spin = 0): Fig => {
  const ha = a.hy ?? place(a).hip[1], hb = b.hy ?? place(b).hip[1]; const u = clamp(t);
  return {...b, x: mixN(a.x, b.x, u), hy: mixN(ha, hb, u * u) - Math.sin(u * Math.PI) * arc * (1 - u * 0.3), rot: mixN(a.rot ?? 0, (b.rot ?? 0) + spin, sm(u)), pose: lerpPose(a.pose, b.pose, sm(u)), face: u < 0.5 ? a.face : b.face};
};
