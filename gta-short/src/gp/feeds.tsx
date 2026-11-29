/* THE CONTROL ROOM — monitor feeds. Every feed is drawn procedurally (no footage, no game assets).
   Canvas feeds render at 2× (1920×1080 backing) so they stay sharp when the camera flies into a screen. */
import React, {useLayoutEffect, useMemo, useRef} from 'react';

export const MW = 960, MH = 540;
export const K = {
  bg: '#04060a', ink: '#EAF2FF', mute: '#7D8AA3', amber: '#FFB547', red: '#FF3B30', green: '#5CFFA8',
  bat: '#F2C400', blue: '#0B3D91', blueHi: '#4C8DFF', mag: '#FF2BD6', cyan: '#2BF5FF',
};
export const FONT = {display: 'Anton', hero: 'HeroBlack', ui: 'In5', uiR: 'In4', uiB: 'UIBold', mono: 'Mono'};
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const k01 = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const sm = (v: number) => v * v * (3 - 2 * v);
const rng = (seed: number) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };
export const clock = (t: number) => { const s = Math.floor(23 * 3600 + 41 * 60 + 3 + t); return [Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].map((v) => String(v).padStart(2, '0')).join(':'); };

/* ---------- shared canvas plumbing ---------- */
let NOISE: HTMLCanvasElement | null = null;
const noise = () => {
  if (NOISE) return NOISE;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d')!; const im = g.createImageData(512, 512); const r = rng(7);
  for (let i = 0; i < im.data.length; i += 4) { const v = Math.floor(r() * 255); im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
  g.putImageData(im, 0, 0); NOISE = c; return c;
};
export const Canvas: React.FC<{draw: (g: CanvasRenderingContext2D, w: number, h: number) => void; dep: unknown}> = ({draw, dep}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const c = ref.current!; if (c.width !== MW * 2) { c.width = MW * 2; c.height = MH * 2; }
    const g = c.getContext('2d')!; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, MW, MH); draw(g, MW, MH);
  });
  void dep;
  return <canvas ref={ref} style={{position: 'absolute', inset: 0, width: MW, height: MH}} />;
};
const cctvFinish = (g: CanvasRenderingContext2D, w: number, h: number, t: number, label: string, tint = 'rgba(150,255,190,0.07)') => {
  g.save(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.22; const n = noise(); const ox = Math.floor((t * 977) % 512), oy = Math.floor((t * 613) % 512);
  for (let x = -ox; x < w; x += 512) for (let y = -oy; y < h; y += 512) g.drawImage(n, x, y);
  g.restore();
  g.fillStyle = tint; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(0,0,0,0.18)'; for (let y = 0; y < h; y += 3) g.fillRect(0, y, w, 1);
  const vg = g.createRadialGradient(w / 2, h / 2, h * 0.3, w / 2, h / 2, h * 0.85); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.65)'); g.fillStyle = vg; g.fillRect(0, 0, w, h);
  g.font = '22px Mono'; g.fillStyle = 'rgba(235,255,240,0.92)'; g.textBaseline = 'top';
  g.fillText(label, 22, 18); const ts = `29-11-2026 ${clock(t)}`; g.fillText(ts, w - 22 - g.measureText(ts).width, 18);
  if (Math.floor(t * 2) % 2 === 0) { g.fillStyle = '#ff3b30'; g.beginPath(); g.arc(w - 30, 58, 7, 0, 7); g.fill(); g.fillStyle = 'rgba(235,255,240,0.92)'; g.fillText('REC', w - 92, 47); }
};

/* ---------- CCTV scenes ---------- */
type Car = {z: number; lane: number; beam?: number; stolen?: boolean; police?: boolean; col?: string} | null;
const drawCar = (g: CanvasRenderingContext2D, x: number, y: number, s: number, c: NonNullable<Car>, t: number) => {
  const W = 120 * s, Hh = 60 * s;
  if (c.beam) { const r = g.createRadialGradient(x, y + Hh * 0.2, 0, x, y + Hh * 0.2, 420 * s * (0.6 + c.beam)); r.addColorStop(0, `rgba(255,255,235,${0.75 * c.beam})`); r.addColorStop(1, 'rgba(255,255,235,0)'); g.fillStyle = r; g.fillRect(x - 600 * s, y - 400 * s, 1200 * s, 900 * s); }
  g.fillStyle = c.col ?? '#2a2f36'; g.beginPath(); g.roundRect(x - W / 2, y - Hh * 0.35, W, Hh * 0.75, 8 * s); g.fill();
  g.fillStyle = c.col ? 'rgba(0,0,0,0.25)' : '#1b1f25'; g.beginPath(); g.roundRect(x - W * 0.36, y - Hh * 0.78, W * 0.72, Hh * 0.5, 10 * s); g.fill();
  g.fillStyle = 'rgba(180,200,220,0.35)'; g.fillRect(x - W * 0.3, y - Hh * 0.7, W * 0.6, Hh * 0.32);
  g.fillStyle = c.beam ? '#fffbe0' : '#e8e6d0'; g.fillRect(x - W * 0.46, y - Hh * 0.08, W * 0.14, Hh * 0.13); g.fillRect(x + W * 0.32, y - Hh * 0.08, W * 0.14, Hh * 0.13);
  g.fillStyle = '#c9cfd8'; g.fillRect(x - W * 0.16, y + Hh * 0.12, W * 0.32, Hh * 0.14); // plate
  if (c.police) { const on = Math.floor(t * 6) % 2; g.fillStyle = on ? '#2b6bff' : '#9ec0ff'; g.fillRect(x - W * 0.2, y - Hh * 0.92, W * 0.18, Hh * 0.12); g.fillStyle = on ? '#9ec0ff' : '#2b6bff'; g.fillRect(x + W * 0.02, y - Hh * 0.92, W * 0.18, Hh * 0.12); }
  g.fillStyle = '#0c0d10'; g.fillRect(x - W * 0.44, y + Hh * 0.38, W * 0.18, Hh * 0.12); g.fillRect(x + W * 0.26, y + Hh * 0.38, W * 0.18, Hh * 0.12);
};
const person = (g: CanvasRenderingContext2D, x: number, y: number, s: number, t: number, phase: number, coat = '#4a5058', phone = false) => {
  const b = Math.sin(t * 7 + phase) * 3 * s;
  g.fillStyle = coat; g.beginPath(); g.roundRect(x - 9 * s, y - 52 * s + b, 18 * s, 34 * s, 6 * s); g.fill();
  g.fillStyle = '#8a8f96'; g.beginPath(); g.arc(x, y - 60 * s + b, 7 * s, 0, 7); g.fill();
  g.fillStyle = '#30343a'; g.fillRect(x - 7 * s + Math.sin(t * 7 + phase) * 4 * s, y - 20 * s, 5 * s, 20 * s); g.fillRect(x + 2 * s - Math.sin(t * 7 + phase) * 4 * s, y - 20 * s, 5 * s, 20 * s);
  if (phone) { g.fillStyle = 'rgba(200,235,255,0.95)'; g.fillRect(x + 8 * s, y - 50 * s + b, 6 * s, 9 * s); const r = g.createRadialGradient(x + 11 * s, y - 46 * s, 0, x + 11 * s, y - 46 * s, 24 * s); r.addColorStop(0, 'rgba(200,235,255,0.5)'); r.addColorStop(1, 'rgba(200,235,255,0)'); g.fillStyle = r; g.fillRect(x - 20 * s, y - 80 * s, 60 * s, 60 * s); }
};
const facades = (g: CanvasRenderingContext2D, vx: number, vy: number, side: -1 | 1, w: number, h: number, seed: number, t: number) => {
  const r = rng(seed); const x0 = side < 0 ? 0 : w;
  for (let i = 0; i < 9; i++) {
    const a = i / 9, b = (i + 1) / 9; const xa = x0 + (vx - x0) * a, xb = x0 + (vx - x0) * b;
    const top = (k: number) => vy - (h * 0.95) * (1 - k) * (0.5 + r() * 0.1); const bot = (k: number) => vy + (h * 0.62) * (1 - k);
    const sh = 26 + r() * 30; g.fillStyle = `rgb(${sh},${sh + 2},${sh + 6})`;
    g.beginPath(); g.moveTo(xa, top(a)); g.lineTo(xb, top(b)); g.lineTo(xb, bot(b)); g.lineTo(xa, bot(a)); g.closePath(); g.fill();
    for (let f = 0; f < 3; f++) { const lit = r() > 0.55; const fy = 0.25 + f * 0.22; const ya = top(a) + (bot(a) - top(a)) * fy, yb = top(b) + (bot(b) - top(b)) * fy;
      g.fillStyle = lit ? `rgba(255,236,190,${0.35 + 0.1 * Math.sin(t + i)})` : 'rgba(10,12,16,0.8)'; const m = (xb - xa) * 0.25;
      g.beginPath(); g.moveTo(xa + m, ya); g.lineTo(xb - m, yb); g.lineTo(xb - m, yb + (bot(b) - top(b)) * 0.1); g.lineTo(xa + m, ya + (bot(a) - top(a)) * 0.1); g.closePath(); g.fill(); }
  }
};
export type CamKind = 'street' | 'doorbell' | 'bus' | 'shop' | 'motorway' | 'alley';
export type CamOpts = {kind: CamKind; label: string; seed: number; car?: (t: number) => Car; peds?: number; phones?: number; outfit?: (t: number) => {x: number; coat: string; s: number} | null; runner?: (t: number) => number | null; chase?: number; tags?: {t0: number; text: string; x: number; y: number}[]};
export const drawCam = (g: CanvasRenderingContext2D, w: number, h: number, t: number, o: CamOpts) => {
  const r = rng(o.seed);
  g.fillStyle = '#101317'; g.fillRect(0, 0, w, h);
  if (o.kind === 'street' || o.kind === 'bus' || o.kind === 'doorbell') {
    const vx = w * (o.kind === 'bus' ? 0.5 : 0.56), vy = h * (o.kind === 'doorbell' ? 0.5 : 0.4);
    const sky = g.createLinearGradient(0, 0, 0, vy); sky.addColorStop(0, '#0b0d11'); sky.addColorStop(1, '#22262c'); g.fillStyle = sky; g.fillRect(0, 0, w, vy);
    facades(g, vx, vy, -1, w, h, o.seed, t); facades(g, vx, vy, 1, w, h, o.seed + 9, t);
    g.fillStyle = '#1a1d22'; g.beginPath(); g.moveTo(w * 0.12, h); g.lineTo(vx - 6, vy); g.lineTo(vx + 6, vy); g.lineTo(w * 1.02, h); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(220,220,200,0.35)'; g.lineWidth = 3; g.setLineDash([26, 30]); g.beginPath(); g.moveTo(w * 0.57, h); g.lineTo(vx, vy); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 6; i++) { const k = 1 - i / 6; const x = vx + (w * 0.95 - vx) * k, y = vy + (h * 0.95 - vy) * k; g.strokeStyle = '#3a3e44'; g.lineWidth = 4 * k + 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 260 * k); g.stroke();
      const lg = g.createRadialGradient(x - 12 * k, y - 260 * k, 0, x - 12 * k, y - 260 * k, 90 * k + 8); lg.addColorStop(0, 'rgba(255,220,150,0.55)'); lg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = lg; g.fillRect(x - 120, y - 360 * k - 40, 240, 240); }
    const peds = o.peds ?? 0; for (let i = 0; i < peds; i++) { const k = 0.35 + r() * 0.6; const ph = r() * 9; const walk = ((t * 0.035 + r()) % 1);
      const side = r() > 0.5 ? 1 : -1; const kk = k * (0.85 + 0.3 * walk); const px = vx + side * (w * 0.5) * kk * (0.75 + r() * 0.1), py = vy + (h * 0.62) * kk;
      person(g, px, py, kk * 1.5, t, ph, ['#4a5058', '#5c4a44', '#3d4a5c', '#55524a'][i % 4], i < (o.phones ?? 0)); }
    const c = o.car?.(t); if (c) { const k = c.z; const x = vx + (w * (0.62 + c.lane * 0.12) - vx) * k, y = vy + (h * 0.98 - vy) * k; drawCar(g, x, y, k * 2.2, c, t); }
    if (o.kind === 'bus') { g.fillStyle = '#0a0b0d'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, h * 0.82); g.quadraticCurveTo(w / 2, h * 0.74, w, h * 0.82); g.lineTo(w, h); g.fill(); }
    if (o.kind === 'doorbell') { const rg = g.createRadialGradient(w / 2, h / 2, h * 0.32, w / 2, h / 2, h * 0.75); rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(0,0,0,0.95)'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
      g.fillStyle = '#16181b'; g.fillRect(0, 0, w * 0.12, h); g.fillStyle = '#2a2d31'; g.fillRect(w * 0.12, 0, 10, h); }
  } else if (o.kind === 'motorway') {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.3); sky.addColorStop(0, '#0b0d11'); sky.addColorStop(1, '#1d2026'); g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.3);
    g.fillStyle = '#17191d'; g.beginPath(); g.moveTo(w * -0.3, h); g.lineTo(w * 0.42, h * 0.28); g.lineTo(w * 0.6, h * 0.28); g.lineTo(w * 1.3, h); g.fill();
    g.strokeStyle = 'rgba(230,230,210,0.4)'; g.lineWidth = 3; for (const f of [1 / 3, 2 / 3]) { g.setLineDash([22, 26]); g.lineDashOffset = -t * 160; g.beginPath(); g.moveTo(w * (-0.3 + 1.6 * f), h); g.lineTo(w * (0.42 + 0.18 * f), h * 0.28); g.stroke(); } g.setLineDash([]);
    g.strokeStyle = '#c9b25a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * -0.3, h); g.lineTo(w * 0.42, h * 0.28); g.moveTo(w * 1.3, h); g.lineTo(w * 0.6, h * 0.28); g.stroke();
    const P = (lane: number, z: number) => { const xa = -0.3 + 1.6 * (lane + 0.5) / 3, xb = 0.42 + 0.18 * (lane + 0.5) / 3; return [w * (xb + (xa - xb) * z), h * (0.28 + 0.72 * z)]; };
    for (let i = 0; i < 7; i++) { const lane = i % 3; const z = ((t * 0.09 + r()) % 1); const [x, y] = P(lane, z); drawCar(g, x, y, 0.3 + z * 1.4, {z, lane, col: ['#3a3f47', '#4b4641', '#2f3a48'][i % 3]}, t); }
    if (o.chase) { const z = 0.25 + 0.5 * ((t * 0.07) % 1); const [x, y] = P(1, z); drawCar(g, x, y, 0.3 + z * 1.4, {z, lane: 1, col: '#6b2a2a'}, t); const [px, py] = P(1, Math.min(1, z + 0.22)); drawCar(g, px, py, 0.3 + (z + 0.22) * 1.4, {z, lane: 1, police: true, col: '#d8dde4'}, t); }
  } else if (o.kind === 'shop') {
    g.fillStyle = '#1b1e22'; g.fillRect(0, 0, w, h); g.fillStyle = '#2a2e33'; g.fillRect(0, h * 0.72, w, h * 0.28);
    for (let i = 0; i < 4; i++) { g.fillStyle = '#23272c'; g.fillRect(40 + i * 60, h * 0.18, 44, h * 0.6); g.fillRect(w - 84 - i * 60, h * 0.18, 44, h * 0.6);
      for (let s = 0; s < 5; s++) { g.fillStyle = `rgba(${120 + s * 20},${110 + i * 10},${90},0.35)`; g.fillRect(44 + i * 60, h * 0.2 + s * 60, 36, 20); g.fillRect(w - 80 - i * 60, h * 0.2 + s * 60, 36, 20); } }
    g.fillStyle = '#5a6068'; g.fillRect(w * 0.38, h * 0.16, w * 0.24, h * 0.58); const dg = g.createLinearGradient(0, h * 0.16, 0, h * 0.74); dg.addColorStop(0, '#8c939c'); dg.addColorStop(1, '#3f444a'); g.fillStyle = dg; g.fillRect(w * 0.395, h * 0.18, w * 0.21, h * 0.55);
    const f = o.outfit?.(t); if (f) person(g, w * f.x, h * 0.78, f.s, t, 0, f.coat);
  } else if (o.kind === 'alley') {
    g.fillStyle = '#0d0f12'; g.fillRect(0, 0, w, h); const vx = w * 0.5, vy = h * 0.42;
    g.fillStyle = '#1c1f23'; g.beginPath(); g.moveTo(0, 0); g.lineTo(vx - 60, vy - 80); g.lineTo(vx - 60, vy + 60); g.lineTo(0, h); g.fill(); g.beginPath(); g.moveTo(w, 0); g.lineTo(vx + 60, vy - 80); g.lineTo(vx + 60, vy + 60); g.lineTo(w, h); g.fill();
    g.fillStyle = '#25282d'; g.beginPath(); g.moveTo(0, h); g.lineTo(vx - 60, vy + 60); g.lineTo(vx + 60, vy + 60); g.lineTo(w, h); g.fill();
    for (let i = 0; i < 10; i++) { const k = 1 - i / 10; g.strokeStyle = 'rgba(60,64,70,0.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(vx - 60 - (vx - 60) * k, vy - 80 - (vy - 80) * k * 0.0 + (h - vy - 60) * 0); g.stroke(); }
    const lg = g.createRadialGradient(vx, vy - 40, 0, vx, vy - 40, 160); lg.addColorStop(0, 'rgba(255,214,150,0.7)'); lg.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = lg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,214,150,0.9)'; g.fillRect(vx - 8, vy - 46, 16, 8);
    const k = o.runner?.(t); if (k !== null && k !== undefined) { person(g, vx + (k - 0.5) * 30, vy + 60 + (h * 0.5) * k, 0.8 + 3.6 * k, t * 1.8, 0, '#3d4552'); }
  }
  for (const tg of o.tags ?? []) if (t >= tg.t0) { const a = Math.min(1, (t - tg.t0) / 0.3); g.globalAlpha = a; g.strokeStyle = '#ffd34d'; g.lineWidth = 3; g.strokeRect(tg.x - 70, tg.y - 70, 140, 140); g.font = '20px Mono'; g.fillStyle = '#ffd34d'; g.fillText(tg.text, tg.x - 70, tg.y + 78); g.globalAlpha = 1; }
  cctvFinish(g, w, h, t, o.label);
};

/* ---------- top-down town map (original layout) ---------- */
type Pt = [number, number];
export const ROUTE: Pt[] = [[0.08, 0.6], [0.3, 0.6], [0.46, 0.6], [0.5, 0.56], [0.5, 0.42], [0.52, 0.36], [0.62, 0.3], [0.74, 0.24], [0.8, 0.16], [0.9, 0.12], [1.02, 0.12]];
const segLen = ROUTE.slice(1).map((p, i) => Math.hypot(p[0] - ROUTE[i][0], p[1] - ROUTE[i][1])); const totLen = segLen.reduce((a, b) => a + b, 0);
export const routeAt = (u: number): Pt => { let d = clamp01(u) * totLen; for (let i = 0; i < segLen.length; i++) { if (d <= segLen[i]) { const k = d / segLen[i]; return [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * k, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * k]; } d -= segLen[i]; } return ROUTE[ROUTE.length - 1]; };
export const ANPR_U = [0.33, 0.43, 0.52, 0.6, 0.68, 0.76, 0.86, 0.94];
export type MapState = {u: number; stolen: number; cams: {kind: string; t0: number}[]; anpr: number; trail: number; units: number; swapAt?: number};
export const CAM_SPOTS: Record<string, Pt[]> = {
  doorbell: [[0.18, 0.56], [0.26, 0.645], [0.36, 0.565], [0.42, 0.645], [0.22, 0.52]], shop: [[0.31, 0.555], [0.4, 0.555], [0.28, 0.645]],
  bus: [[0.24, 0.6], [0.47, 0.5]], dash: [[0.5, 0.48], [0.6, 0.32], [0.15, 0.6]], council: [[0.2, 0.6], [0.34, 0.6], [0.5, 0.6], [0.5, 0.38]],
};
const camCol: Record<string, string> = {doorbell: '#5CFFA8', shop: '#FFB547', bus: '#4C8DFF', dash: '#2BF5FF', council: '#FF6B9A'};
export const drawMap = (g: CanvasRenderingContext2D, w: number, h: number, t: number, s: MapState) => {
  const X = (p: Pt) => [p[0] * w, p[1] * h] as const;
  g.fillStyle = '#060b09'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(92,255,168,0.05)'; g.lineWidth = 1; for (let x = 0; x < w; x += 40) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  const r = rng(42); g.fillStyle = 'rgba(92,255,168,0.10)';
  for (let i = 0; i < 260; i++) { const x = r() * w, y = 0.2 * h + r() * 0.78 * h; if (Math.abs(y - 0.6 * h) < 22 || Math.abs(x - 0.5 * w) < 20 || y < 0.2 * h) continue; const bw = 10 + r() * 22, bh = 8 + r() * 14; g.fillRect(x, y, bw, bh); }
  const road = (pts: Pt[], wd: number, col: string) => { g.strokeStyle = col; g.lineWidth = wd; g.lineJoin = 'round'; g.lineCap = 'round'; g.beginPath(); pts.forEach((p, i) => { const [x, y] = X(p); i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke(); };
  road([[0, 0.12], [1, 0.12]], 14, '#2f6b4c'); road([[0, 0.12], [1, 0.12]], 2, '#8fffc4');
  road([[0.74, 0.24], [0.8, 0.16], [0.9, 0.12]], 6, '#2f6b4c');
  g.strokeStyle = '#2f6b4c'; g.lineWidth = 6; g.beginPath(); g.ellipse(0.5 * w, 0.6 * h, 0.33 * w, 0.28 * h, 0, 0, 7); g.stroke();
  road([[0.02, 0.6], [0.98, 0.6]], 8, '#3d8a62'); road([[0.5, 0.3], [0.5, 0.95]], 6, '#2f6b4c'); road([[0.5, 0.42], [0.52, 0.36], [0.62, 0.3], [0.74, 0.24]], 6, '#2f6b4c');
  road([[0.2, 0.3], [0.3, 0.9]], 4, '#24543b'); road([[0.8, 0.3], [0.72, 0.92]], 4, '#24543b');
  for (const p of [[0.5, 0.6], [0.5, 0.42], [0.74, 0.24]] as Pt[]) { const [x, y] = X(p); g.strokeStyle = '#3d8a62'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 13, 0, 7); g.stroke(); }
  g.font = '15px Mono'; g.fillStyle = 'rgba(143,255,196,0.75)'; g.fillText('M-WAY', 18, 0.12 * h - 12); g.fillText('HIGH ST', 0.1 * w, 0.6 * h - 12); g.fillText('RING RD', 0.8 * w, 0.42 * h); g.fillText('A-ROAD', 0.53 * w, 0.45 * h);
  // cameras
  for (const c of s.cams) { if (t < c.t0) continue; const a = clamp01((t - c.t0) / 0.4); for (const p of CAM_SPOTS[c.kind] ?? []) { const [x, y] = X(p); g.globalAlpha = a; g.fillStyle = camCol[c.kind] + '33'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 34, -0.5 + (p[0] * 9) % 6, 0.5 + (p[0] * 9) % 6); g.closePath(); g.fill(); g.fillStyle = camCol[c.kind]; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); g.globalAlpha = 1; } }
  // ANPR gates
  if (s.anpr > 0) for (const u of ANPR_U) { const [px, py] = routeAt(u); const [x, y] = [px * w, py * h]; const hit = s.stolen > 0 && s.u >= u; g.globalAlpha = s.anpr; g.strokeStyle = hit ? K.red : '#ffd34d'; g.lineWidth = 4; g.beginPath(); g.moveTo(x - 12, y - 12); g.lineTo(x + 12, y + 12); g.stroke();
    g.fillStyle = hit ? K.red : '#ffd34d'; g.font = '13px Mono'; g.fillText('ANPR', x + 10, y - 10); if (hit) { const ph = ((t * 1.4) % 1); g.strokeStyle = `rgba(255,59,48,${1 - ph})`; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 10 + 40 * ph, 0, 7); g.stroke(); } g.globalAlpha = 1; }
  // trail with timestamps
  if (s.trail > 0) { g.globalAlpha = s.trail; g.setLineDash([3, 7]); g.strokeStyle = K.red; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 60; k++) { const u = (s.u * k) / 60; const [px, py] = routeAt(u); k ? g.lineTo(px * w, py * h) : g.moveTo(px * w, py * h); } g.stroke(); g.setLineDash([]);
    g.font = '13px Mono'; g.fillStyle = '#ffb0aa'; ANPR_U.filter((u) => u <= s.u).forEach((u, i) => { const [px, py] = routeAt(u); g.fillText(clock(100 + i * 47).slice(0, 8), px * w - 30, py * h + 24); }); g.globalAlpha = 1; }
  // waiting units ahead
  if (s.units > 0) for (const p of [[0.82, 0.12], [0.96, 0.12], [0.74, 0.24]] as Pt[]) { const [x, y] = X(p); g.globalAlpha = s.units; const on = Math.floor(t * 4) % 2; g.fillStyle = on ? '#2b6bff' : '#9ec0ff'; g.fillRect(x - 9, y - 6, 18, 12); g.strokeStyle = '#9ec0ff'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 18 + 4 * Math.sin(t * 4), 0, 7); g.stroke(); g.globalAlpha = 1; }
  // the car
  if (s.u >= 0) { const [px, py] = routeAt(s.u); const [x, y] = [px * w, py * h]; const pulse = 10 + 6 * Math.sin(t * 6);
    g.fillStyle = s.stolen > 0 ? K.red : K.ink; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); g.strokeStyle = s.stolen > 0 ? 'rgba(255,59,48,0.6)' : 'rgba(234,242,255,0.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, pulse, 0, 7); g.stroke();
    g.font = '15px Mono'; g.fillStyle = s.stolen > 0 ? '#ff8f88' : K.ink; g.fillText(s.stolen > 0 ? 'LV26 ▮▮▮ · REPORTED STOLEN' : 'SUBJECT VEHICLE', x + 14, y - 12); }
  if (s.swapAt !== undefined && t > s.swapAt) { const [px, py] = routeAt(0.3); g.fillStyle = 'rgba(234,242,255,0.35)'; g.beginPath(); g.arc(px * w, py * h, 6, 0, 7); g.fill(); g.font = '13px Mono'; g.fillText('ABANDONED', px * w - 30, py * h + 22); }
  g.font = '18px Mono'; g.fillStyle = 'rgba(143,255,196,0.9)'; g.fillText('TACTICAL MAP · ILLUSTRATIVE TOWN', 18, h - 22); g.fillText(clock(t), w - 110, h - 22);
};

/* ---------- top-down tactics board (stinger / box / static stop) ---------- */
const Batt: React.FC<{w: number; h: number; x: number; y: number; rot?: number; lights?: boolean; t: number}> = ({w, h, x, y, rot = 0, lights = true, t}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={8} fill="#E8EDF2" />
    {Array.from({length: 12}).map((_, j) => { const i = Math.floor(j / 2), c = j % 2; return <rect key={j} x={-w / 2 + c * w / 2} y={-h / 2 + 10 + i * ((h - 20) / 6)} width={w / 2} height={(h - 20) / 6} fill={(i + c) % 2 ? K.bat : K.blue} opacity={0.95} />; })}
    <rect x={-w / 2 + 6} y={-h / 2 + h * 0.3} width={w - 12} height={h * 0.18} rx={3} fill="#1b2633" />
    {lights && <><rect x={-w / 2 + 6} y={-6} width={w / 2 - 8} height={10} rx={3} fill={Math.floor(t * 6) % 2 ? '#2b6bff' : '#a9c6ff'} /><rect x={2} y={-6} width={w / 2 - 8} height={10} rx={3} fill={Math.floor(t * 6) % 2 ? '#a9c6ff' : '#2b6bff'} /></>}
  </g>
);
export const Tactics: React.FC<{t: number; t1: number; t2: number; t3: number}> = ({t, t1, t2, t3}) => {
  const phase = t < t2 ? 0 : t < t3 ? 1 : 2; const lt = t - [t1, t2, t3][phase];
  const speed = phase === 0 ? (lt < 3.5 ? 1 : Math.max(0.25, 1 - (lt - 3.5) * 0.25)) : phase === 1 ? Math.max(0, 1 - Math.max(0, lt - 6) * 0.22) : Math.max(0, 1 - Math.max(0, lt - 4) * 0.35);
  const off = (t * 420 * (phase === 0 && lt > 3.5 ? 0.6 : 1)) % 80; const cx = MW / 2, cy = MH * 0.62;
  const title = ['MOVE 01 · THE STINGER', 'MOVE 02 · THE BOX', 'MOVE 03 · THE STATIC STOP'][phase];
  const target = <g transform={`translate(${cx} ${cy})`}><rect x={-26} y={-46} width={52} height={92} rx={10} fill="#7a2626" /><rect x={-20} y={-28} width={40} height={24} rx={4} fill="#2a1414" /><text x={0} y={70} textAnchor="middle" fontFamily="Mono" fontSize={14} fill="#ff9d97">SUBJECT</text></g>;
  return (
    <svg width={MW} height={MH} viewBox={`0 0 ${MW} ${MH}`} style={{position: 'absolute', inset: 0}}>
      <rect width={MW} height={MH} fill="#0a0d12" />
      <rect x={cx - 210} y={0} width={420} height={MH} fill="#1a1e24" />
      {[cx - 210, cx + 210].map((x) => <rect key={x} x={x - 3} y={0} width={6} height={MH} fill="#c9b25a" />)}
      {[cx - 70, cx + 70].map((x) => Array.from({length: 9}).map((_, i) => <rect key={x + ':' + i} x={x - 3} y={-80 + i * 80 + (speed > 0 ? off : 0)} width={6} height={40} fill="rgba(230,230,210,0.55)" />))}
      {phase === 0 && (() => { const sy = -60 + Math.min(1, lt / 3.5) * (cy - 40 + 60); const passed = lt > 3.5; return <>
        <g opacity={lt < 0.6 ? lt / 0.6 : 1}><rect x={cx - 210} y={sy} width={420} height={14} fill="#c0c4c9" />{Array.from({length: 28}).map((_, i) => <path key={i} d={`M${cx - 205 + i * 15} ${sy} l6 -9 l6 9 z`} fill="#e7e9ec" />)}</g>
        <Batt w={56} h={96} x={cx + 290} y={sy - 20} t={t} />
        <text x={cx + 290} y={sy + 50} textAnchor="middle" fontFamily="Mono" fontSize={13} fill="#ffe28a">STINGER DEPLOYED</text>
        {target}
        {passed && <><circle cx={cx - 26} cy={cy + 30} r={10 + (lt - 3.5) * 6} fill="none" stroke="#e7e9ec" opacity={Math.max(0, 1 - (lt - 3.5) / 2)} /><circle cx={cx + 26} cy={cy + 30} r={10 + (lt - 3.5) * 6} fill="none" stroke="#e7e9ec" opacity={Math.max(0, 1 - (lt - 3.5) / 2)} /></>}
        <g transform={`translate(70 ${MH - 120})`}><text fontFamily="Mono" fontSize={16} fill={K.mute}>TYRE PRESSURE</text><rect y={12} width={220} height={16} rx={8} fill="#222831" /><rect y={12} width={220 * (passed ? Math.max(0.12, 1 - (lt - 3.5) * 0.12) : 1)} height={16} rx={8} fill={passed ? K.red : K.green} /></g>
      </>; })()}
      {phase === 1 && (() => { const k = sm(clamp01(lt / 4)); const pos: [number, number, number][] = [[0, -130, 0], [0, 130, 0], [-120, 0, 0], [120, 0, 0]];
        const from: [number, number][] = [[0, -420], [0, 420], [-420, 120], [420, -120]];
        return <>{pos.map(([x, y], i) => <Batt key={i} w={56} h={96} x={cx + from[i][0] + (x - from[i][0]) * k} y={cy + from[i][1] + (y - from[i][1]) * k} t={t} />)}{target}
          {k > 0.95 && <rect x={cx - 175} y={cy - 200} width={350} height={400} rx={18} fill="none" stroke="#ffe28a" strokeWidth={3} strokeDasharray="10 8" opacity={0.8} />}
          <g transform={`translate(70 ${MH - 120})`}><text fontFamily="Mono" fontSize={16} fill={K.mute}>FORMATION SPEED</text><text y={44} fontFamily="Anton" fontSize={40} fill={K.ink}>{Math.round(70 * speed)} MPH</text></g></>; })()}
      {phase === 2 && (() => { const k = sm(clamp01(lt / 2.5)); const by = cy - 220 + (1 - speed) * 70; return <>
        {[-140, 0, 140].map((x, i) => <Batt key={i} w={56} h={96} x={cx + x} y={-120 + (by + 120) * k} rot={90} t={t} />)}
        <g transform={`translate(0 ${-(1 - speed) * 0})`}>{target}</g>
        <g transform={`translate(70 ${MH - 120})`}><text fontFamily="Mono" fontSize={16} fill={K.mute}>CONTROLLED HALT</text><text y={44} fontFamily="Anton" fontSize={40} fill={speed < 0.05 ? K.green : K.ink}>{speed < 0.05 ? 'STOPPED' : `${Math.round(60 * speed)} MPH`}</text></g></>; })()}
      <rect x={0} y={0} width={MW} height={64} fill="rgba(4,6,10,0.85)" />
      <text x={24} y={42} fontFamily="Anton" fontSize={32} fill={K.bat} letterSpacing={1}>TPAC</text>
      <text x={120} y={42} fontFamily="Mono" fontSize={20} fill={K.ink}>{title}</text>
      <text x={MW - 24} y={42} textAnchor="end" fontFamily="Mono" fontSize={16} fill={K.mute}>DIAGRAM · ILLUSTRATIVE</text>
    </svg>
  );
};

/* ---------- link analysis (joined-up data) ---------- */
export const LINK_NODES: {id: string; x: number; y: number}[] = [
  {id: 'FACE', x: 0.2, y: 0.25}, {id: 'CLOTHES', x: 0.18, y: 0.62}, {id: 'CAR', x: 0.42, y: 0.82}, {id: 'PARTNER', x: 0.78, y: 0.22}, {id: 'PLATE / ANPR', x: 0.72, y: 0.8}, {id: 'CCTV', x: 0.86, y: 0.52}, {id: '999 CALLS', x: 0.45, y: 0.14},
];
export const LinkChart: React.FC<{t: number; t0: number; t1: number}> = ({t, t0, t1}) => {
  const c = {x: MW / 2, y: MH * 0.5}; const a = (i: number) => k01(t, t0 + i * 0.45, t0 + i * 0.45 + 0.6); const cross = k01(t, t1, t1 + 2.5);
  return (
    <svg width={MW} height={MH} style={{position: 'absolute', inset: 0}}>
      <rect width={MW} height={MH} fill="#07080c" />
      {LINK_NODES.map((n, i) => <line key={n.id} x1={c.x} y1={c.y} x2={c.x + (n.x * MW - c.x) * a(i)} y2={c.y + (n.y * MH - c.y) * a(i)} stroke={K.blueHi} strokeWidth={2.5} opacity={0.8} />)}
      {LINK_NODES.map((n, i) => LINK_NODES.slice(i + 1).map((m, j) => <line key={n.id + m.id} x1={n.x * MW} y1={n.y * MH} x2={n.x * MW + (m.x * MW - n.x * MW) * cross} y2={n.y * MH + (m.y * MH - n.y * MH) * cross} stroke={K.bat} strokeWidth={1.2} opacity={0.45 * ((i + j) % 2 ? 1 : 0.7)} />))}
      <circle cx={c.x} cy={c.y} r={46} fill="#0b1222" stroke={K.blueHi} strokeWidth={3} />
      <text x={c.x} y={c.y + 7} textAnchor="middle" fontFamily="Mono" fontSize={18} fill={K.ink}>SUBJECT</text>
      {LINK_NODES.map((n, i) => <g key={n.id} opacity={a(i)}><rect x={n.x * MW - 74} y={n.y * MH - 20} width={148} height={40} rx={8} fill="#0b1222" stroke={K.bat} strokeWidth={2} /><text x={n.x * MW} y={n.y * MH + 6} textAnchor="middle" fontFamily="Mono" fontSize={15} fill={K.ink}>{n.id}</text></g>)}
      <text x={24} y={40} fontFamily="Mono" fontSize={18} fill={K.mute}>LINK ANALYSIS · ILLUSTRATIVE</text>
    </svg>
  );
};

export const useOnce = <T,>(f: () => T) => useMemo(f, []); // eslint-disable-line react-hooks/exhaustive-deps
