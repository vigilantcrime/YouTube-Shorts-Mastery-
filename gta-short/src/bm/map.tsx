/* CASE MAP — perspective map renderer (Natural Earth, public domain) with a flying camera.
   Coordinates: Web Mercator 0..1. The same projection drives the canvas and every HTML overlay. */
import React, {useLayoutEffect as useEffect, useRef} from 'react';
import {Easing} from 'remotion';
import MAP from './mapdata.json';

export const W = 1920, H = 1080;
export const BM = {
  void: '#050B1A', navy: '#0a1a3a', land: '#0F213F', land2: '#13284b', water: '#08142A', blue: '#2F7BFF', blueHi: '#8FC1FF',
  red: '#FF2E4A', gold: '#D4A84A', goldHi: '#F7D27A', ink: '#F3EFE6', mute: '#8A9AB8', amber: '#F0A832',
};
type Ring = number[][];
type MapData = {world: {n: string; r: Ring[]}[]; eu: {n: string; a3: string; r: Ring[]}[]; hk: Ring[]; adm1: {n: string; r: Ring[]}[]; london: Ring[];
  roads: {l: string | null; t: number; p: Ring[]}[]; thames: Ring[]; urban: Ring[]; airports: {n: string; p: number[]}[]};
const M = MAP as unknown as MapData;

export const merc = (lon: number, lat: number): [number, number] => {
  const la = Math.max(-85, Math.min(85, lat)) * Math.PI / 180;
  return [(lon + 180) / 360, (1 - Math.log(Math.tan(la) + 1 / Math.cos(la)) / Math.PI) / 2];
};
export type Cam = {lon: number; lat: number; z: number; pitch: number; bear: number};
export const F = 1500, CY = 0.56;
/** project a mercator point to screen; returns [x, y, scale] (scale<=0 → behind camera) */
export const projector = (c: Cam) => {
  const [cx, cy] = merc(c.lon, c.lat); const S = 512 * Math.pow(2, c.z);
  const b = c.bear * Math.PI / 180, p = c.pitch * Math.PI / 180; const cb = Math.cos(b), sb = Math.sin(b), cp = Math.cos(p), sp = Math.sin(p);
  return (x: number, y: number): [number, number, number] => {
    const dx = (x - cx) * S, dy = (y - cy) * S;
    const rx = dx * cb - dy * sb, ry = dx * sb + dy * cb;
    const zz = -ry * sp, yy = ry * cp; const k = F / (F + zz);
    return [W / 2 + rx * k, H * CY + yy * k, k];
  };
};
export const projLL = (c: Cam, lon: number, lat: number) => { const [x, y] = merc(lon, lat); return projector(c)(x, y); };

/* ---------- camera path ---------- */
export type Key = {t: number; c: Cam; e?: 'io' | 'o' | 'lin'};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const camAt = (keys: Key[], t: number): Cam => {
  if (t <= keys[0].t) return keys[0].c;
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (t <= b.t) {
      let k = (t - a.t) / Math.max(b.t - a.t, 1e-6);
      k = b.e === 'lin' ? k : b.e === 'o' ? Easing.out(Easing.cubic)(k) : Easing.inOut(Easing.cubic)(k);
      // fly in mercator space; zoom in log space with a dip on long flights
      const [ax, ay] = merc(a.c.lon, a.c.lat), [bx, by] = merc(b.c.lon, b.c.lat);
      const d = Math.hypot(bx - ax, by - ay) * 512 * Math.pow(2, Math.min(a.c.z, b.c.z));
      const dip = d > 2600 ? Math.min(3.2, Math.log2(d / 1600)) * Math.sin(Math.PI * k) : 0;
      // pan follows zoom: move slower while zoomed in (keeps the flight readable)
      const kp = d > 2600 ? (1 - Math.cos(Math.PI * k)) / 2 : k;
      const x = lerp(ax, bx, kp), y = lerp(ay, by, kp);
      const lon = x * 360 - 180; const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI;
      return {lon, lat, z: lerp(a.c.z, b.c.z, k) - dip, pitch: lerp(a.c.pitch, b.c.pitch, k), bear: lerp(a.c.bear, b.c.bear, k)};
    }
  }
  return keys[keys.length - 1].c;
};

/* ---------- canvas renderer ---------- */
const ringBox = new WeakMap<Ring, number[]>();
const bbox = (r: Ring) => { let b = ringBox.get(r); if (!b) { let x0 = 9, y0 = 9, x1 = -9, y1 = -9; for (const [x, y] of r) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } b = [x0, y0, x1, y1]; ringBox.set(r, b); } return b; };
const KENT = M.adm1.filter((a) => a.n === 'Kent' || a.n === 'Medway');
const ESSEX = M.adm1.filter((a) => a.n === 'Essex' || a.n === 'Southend-on-Sea' || a.n === 'Thurrock');
export const region = {kent: KENT, essex: ESSEX};
const centroid = (as: {r: Ring[]}[]) => { let sx = 0, sy = 0, n = 0; for (const a of as) for (const [x, y] of a.r[0]) { sx += x; sy += y; n++; } return [sx / n, sy / n]; };
const unm = (x: number, y: number) => [x * 360 - 180, Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI];
export const KENT_LL = unm(...(centroid(KENT) as [number, number]));
export const ESSEX_LL = unm(...(centroid(ESSEX) as [number, number]));
export const M25 = M.roads.filter((r) => r.l === 'M25');

export type Highlight = {kind: 'kent' | 'essex' | 'london' | 'hk' | 'ch' | 'li' | 'm25'; a: number; color?: string};

export const MapCanvas: React.FC<{cam: Cam; t: number; hl?: Highlight[]; dim?: number; night?: number}> = ({cam, t, hl = [], dim = 0, night = 0}) => {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!; const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
    const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const P = projector(cam); const S = 512 * Math.pow(2, cam.z);
    const [mx, my] = merc(cam.lon, cam.lat); const R = (3.2 * W) / S / Math.max(0.35, Math.cos(cam.pitch * Math.PI / 180));
    const vis = (r: Ring) => { const b = bbox(r); return !(b[2] < mx - R || b[0] > mx + R || b[3] < my - R * 1.6 || b[1] > my + R); };
    const path = (r: Ring) => { let first = true; for (const [x, y] of r) { const [sx, sy, k] = P(x, y); if (k <= 0.02) { first = true; continue; } if (first) { g.moveTo(sx, sy); first = false; } else g.lineTo(sx, sy); } };
    // void + water plane
    g.fillStyle = BM.water; g.fillRect(0, 0, W, H);
    // survey grid on the plane (every ~120 px at the current zoom)
    const step = Math.pow(2, Math.round(Math.log2(130 / S)));
    g.strokeStyle = 'rgba(47,123,255,0.07)'; g.lineWidth = 1;
    g.beginPath();
    for (let x = Math.floor((mx - 4 * R) / step) * step; x < mx + 4 * R; x += step) { const a = P(x, my - 6 * R), b2 = P(x, my + 3 * R); if (a[2] > 0 && b2[2] > 0) { g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); } }
    for (let y = Math.floor((my - 6 * R) / step) * step; y < my + 3 * R; y += step) { const a = P(mx - 4 * R, y), b2 = P(mx + 4 * R, y); if (a[2] > 0 && b2[2] > 0) { g.moveTo(a[0], a[1]); g.lineTo(b2[0], b2[1]); } }
    g.stroke();
    // land: world (low zoom) or Europe detail
    const det = Math.max(0, Math.min(1, (cam.z - 3.2) / 1.0));
    const landFill = (rings: Ring[][], fill: string) => { g.beginPath(); for (const rs of rings) for (const r of rs) if (vis(r)) path(r); g.fillStyle = fill; g.fill('evenodd'); };
    if (det < 1) { g.globalAlpha = 1; landFill(M.world.map((c) => c.r), BM.land); }
    if (det > 0) { g.globalAlpha = det; landFill(M.eu.map((c) => c.r), BM.land); landFill([M.hk], BM.land); g.globalAlpha = 1; }
    // coastline glow
    g.strokeStyle = 'rgba(143,193,255,0.22)'; g.lineWidth = 1.1;
    g.beginPath(); for (const c of det > 0.5 ? M.eu : M.world) for (const r of c.r) if (vis(r)) path(r); g.stroke();
    // country borders (thin)
    // detail layers (south-east England)
    const sd = Math.max(0, Math.min(1, (cam.z - 7.2) / 1.0));
    if (sd > 0) {
      g.globalAlpha = sd;
      g.beginPath(); for (const r of M.urban) if (vis(r)) path(r); g.fillStyle = BM.land2; g.fill();
      g.beginPath(); for (const r of M.london) path(r); g.fillStyle = 'rgba(47,123,255,0.05)'; g.fill();
      g.strokeStyle = 'rgba(143,193,255,0.10)'; g.lineWidth = 1; g.setLineDash([4, 5]);
      g.beginPath(); for (const a of M.adm1) for (const r of a.r) if (vis(r)) path(r); g.stroke(); g.setLineDash([]);
      g.strokeStyle = 'rgba(47,123,255,0.55)'; g.lineWidth = 2.6;
      g.beginPath(); for (const r of M.thames) path(r); g.stroke();
      for (const rd of M.roads) {
        g.strokeStyle = rd.t === 1 ? 'rgba(143,193,255,0.36)' : 'rgba(47,123,255,0.20)'; g.lineWidth = rd.t === 1 ? 1.8 : 1.1;
        g.beginPath(); for (const r of rd.p) if (vis(r)) path(r); g.stroke();
      }
      // Heathrow's two parallel runways (approximate published threshold positions)
      const rw = Math.max(3.5, 60 / 24.9e6 * S);
      for (const [a, b] of RUNWAYS) { const p1 = P(...merc(a[0], a[1])), p2 = P(...merc(b[0], b[1]));
        g.strokeStyle = 'rgba(143,193,255,0.55)'; g.lineWidth = rw * p1[2]; g.lineCap = 'butt'; g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke();
        g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); g.stroke(); g.setLineDash([]); }
      g.globalAlpha = 1;
    }
    // highlights
    for (const h of hl) {
      if (h.a <= 0) continue;
      const col = h.color ?? BM.blue; g.save(); g.globalAlpha = h.a;
      const shapes: Ring[] = h.kind === 'kent' ? KENT.flatMap((a) => a.r) : h.kind === 'essex' ? ESSEX.flatMap((a) => a.r) : h.kind === 'london' ? M.london
        : h.kind === 'hk' ? M.hk : h.kind === 'ch' ? M.eu.filter((c) => c.a3 === 'CHE').flatMap((c) => c.r) : h.kind === 'li' ? M.eu.filter((c) => c.a3 === 'LIE').flatMap((c) => c.r) : [];
      if (h.kind === 'm25') {
        g.shadowColor = col; g.shadowBlur = 18; g.strokeStyle = col; g.lineWidth = 5;
        g.beginPath(); for (const rd of M25) for (const r of rd.p) path(r); g.stroke();
      } else {
        g.beginPath(); for (const r of shapes) path(r);
        g.fillStyle = col.replace('#', '').length === 6 ? hexA(col, 0.18) : col; g.fill('evenodd');
        g.shadowColor = col; g.shadowBlur = 16; g.strokeStyle = col; g.lineWidth = 2.4; g.stroke();
      }
      g.restore();
    }
    // horizon fog + night
    const fog = g.createLinearGradient(0, 0, 0, H * 0.62);
    fog.addColorStop(0, 'rgba(5,11,26,1)'); fog.addColorStop(0.45, 'rgba(5,11,26,0.55)'); fog.addColorStop(1, 'rgba(5,11,26,0)');
    g.fillStyle = fog; g.globalAlpha = Math.min(1, cam.pitch / 45); g.fillRect(0, 0, W, H * 0.62); g.globalAlpha = 1;
    if (night > 0) { g.fillStyle = `rgba(2,5,14,${0.45 * night})`; g.fillRect(0, 0, W, H); }
    if (dim > 0) { g.fillStyle = `rgba(5,11,26,${dim})`; g.fillRect(0, 0, W, H); }
  });
  return <canvas ref={ref} style={{position: 'absolute', left: 0, top: 0, width: W, height: H}} />;
};
export const RUNWAYS: [number, number][][] = [[[-0.4850, 51.4775], [-0.4332, 51.4776]], [[-0.4823, 51.4648], [-0.4340, 51.4650]]];
export const hexA = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
export const AIRPORTS = M.airports;
