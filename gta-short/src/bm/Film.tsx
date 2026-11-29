/* VIGILANT CRIME · THE BRINK'S-MAT ROBBERY — the full film (1920×1080, 30 fps), timed to the v2 voiceover via cues.json.
   One continuous Case Map; pop-up cards carry their status tag (ARCHIVE / RECONSTRUCTION / ILLUSTRATIVE / RECORD). */
import React from 'react';
import {AbsoluteFill, Easing, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {useFonts} from '../vc/kit';
import CUES from './cues.json';
import {BM, Cam, Highlight, Key, KENT_LL, ESSEX_LL, MapCanvas, camAt, hexA, projLL, H, W} from './map';
import {Arc, Card, Chip, Chrome, Count, Dossier, Enter, FONT, Finish, Photo, Pin, Silhouette, Stamp, TagChip, Tiles, gbp, inOut, pop, rp} from './ui';
import {RenderFrame} from './renders';

export const BM_FPS = 30;
export const BM_DUR = 347.6;
const Q = CUES as Record<string, number>;
const c = (id: string) => { const v = Q[id]; if (v === undefined) throw new Error('cue ' + id); return v; };

/* ---------- verified places (precision per the brief's map plan) ---------- */
const EST: [number, number] = [-0.4106, 51.4677];          // Heathrow International Trading Estate (estate level)
const LHR: [number, number] = [-0.4532, 51.4710];          // Heathrow Airport
const BAILEY: [number, number] = [-0.1019, 51.5155];
const BOE: [number, number] = [-0.0885, 51.5142];
const MARYLEBONE: [number, number] = [-0.1512, 51.5205];
const BERMONDSEY: [number, number] = [-0.0670, 51.4980];
const SWANLEY: [number, number] = [0.1753, 51.3905];
const MARBELLA: [number, number] = [-4.883, 36.510];
const ZURICH: [number, number] = [8.54, 47.37];
const VADUZ: [number, number] = [9.52, 47.14];
const HK: [number, number] = [114.17, 22.32];
const KENT = KENT_LL as [number, number], ESSEX = ESSEX_LL as [number, number];
const cam = (ll: [number, number], z: number, pitch: number, bear: number): Cam => ({lon: ll[0], lat: ll[1], z, pitch, bear});

/* ---------- camera path ---------- */
const KEYS: Key[] = [
  {t: 0, c: cam([-0.28, 51.505], 8.7, 28, -14)},
  {t: 6.4, c: cam([-0.43, 51.468], 10.2, 47, -4), e: 'io'},
  {t: 11.4, c: cam([-0.43, 51.469], 10.35, 50, 6), e: 'lin'},
  {t: 27.8, c: cam([-0.43, 51.469], 10.0, 44, 14), e: 'lin'},
  {t: 30.6, c: cam([-0.43, 51.469], 9.8, 42, 14), e: 'lin'},
  {t: 32.8, c: cam([-2.4, 44.5], 4.5, 14, 0)},
  {t: 37.6, c: cam([-2.4, 44.6], 4.58, 14, 0), e: 'lin'},
  {t: 44.4, c: cam([-0.425, 51.4685], 10.4, 52, 12)},
  {t: 56.8, c: cam([-0.425, 51.4685], 10.6, 52, 24), e: 'lin'},
  {t: 59.0, c: cam([56, 40], 2.25, 12, 0)},
  {t: 60.9, c: cam([56, 40], 2.3, 12, 0), e: 'lin'},
  {t: 63.4, c: cam([-0.425, 51.469], 10.2, 46, -6)},
  {t: 99.0, c: cam([-0.38, 51.47], 9.8, 44, 26), e: 'lin'},
  {t: 118.5, c: cam([-0.25, 51.49], 9.2, 40, 10), e: 'lin'},
  {t: 122.4, c: cam(BAILEY, 10.9, 50, -16)},
  {t: 128.0, c: cam(BAILEY, 10.8, 50, -24), e: 'lin'},
  {t: 131.0, c: cam([-0.2, 51.5], 9.0, 36, -10)},
  {t: 145.5, c: cam([-0.15, 51.49], 8.7, 34, 0), e: 'lin'},
  {t: 147.6, c: cam([KENT[0], KENT[1] + 0.05], 8.0, 40, 0)},
  {t: 168.4, c: cam([KENT[0] - 0.3, KENT[1] + 0.1], 8.2, 42, 12), e: 'lin'},
  {t: 171.0, c: cam([4.6, 49.2], 5.2, 30, 0)},
  {t: 176.2, c: cam([4.9, 49.0], 5.3, 30, 4), e: 'lin'},
  {t: 178.4, c: cam([-0.12, 51.5], 10.0, 46, 18)},
  {t: 184.0, c: cam([-0.12, 51.5], 10.2, 46, 26), e: 'lin'},
  {t: 186.4, c: cam([KENT[0], KENT[1] + 0.03], 8.5, 55, -8)},
  {t: 221.4, c: cam([KENT[0] - 0.15, KENT[1] + 0.05], 8.7, 55, 6), e: 'lin'},
  {t: 223.8, c: cam([-0.05, 51.5], 8.55, 44, 0)},
  {t: 227.2, c: cam(SWANLEY, 10.2, 50, 24)},
  {t: 230.2, c: cam(SWANLEY, 10.4, 52, 30), e: 'lin'},
  {t: 233.2, c: cam([-2.4, 44.5], 4.5, 14, 0)},
  {t: 238.3, c: cam([-2.4, 44.6], 4.58, 14, 0), e: 'lin'},
  {t: 240.4, c: cam([-4.7, 37.0], 7.2, 44, 8)},
  {t: 244.6, c: cam([-4.75, 36.9], 7.4, 46, 14), e: 'lin'},
  {t: 247.0, c: cam([-0.12, 51.508], 10.4, 48, -10)},
  {t: 262.0, c: cam([-0.1, 51.51], 10.3, 48, 6), e: 'lin'},
  {t: 264.2, c: cam([ESSEX[0], ESSEX[1]], 8.3, 44, 0)},
  {t: 269.6, c: cam([ESSEX[0], ESSEX[1]], 8.4, 44, 8), e: 'lin'},
  {t: 272.4, c: cam([-2.4, 44.5], 4.5, 14, 0)},
  {t: 280.4, c: cam([-2.4, 44.6], 4.6, 14, 0), e: 'lin'},
  {t: 282.6, c: cam(BOE, 10.9, 52, 30)},
  {t: 290.8, c: cam(BOE, 11.0, 52, 40), e: 'lin'},
  {t: 293.4, c: cam([-0.425, 51.469], 10.1, 44, -10)},
  {t: 322.4, c: cam([-0.425, 51.469], 9.9, 40, 10), e: 'lin'},
  {t: 330.5, c: cam([-2.2, 53.3], 5.7, 26, 0)},
  {t: 347.6, c: cam([-2.2, 53.3], 5.85, 26, 0), e: 'lin'},
];

/* ---------- chapters ---------- */
const CHAPTERS: [number, string][] = [[c('title'), 'THE RAID'], [c('press'), 'THE INSIDE MAN'], [c('noye'), 'THE SMELTER'], [c('money'), 'THE MONEY'],
  [c('jan85'), 'THE OFFICER'], [c('turns'), 'THE CURSE'], [c('y43'), 'THE VERDICT']];
const chapterAt = (t: number) => { let n: string | undefined; for (const [a, s] of CHAPTERS) if (t >= a) n = s; return t < c('title') + 2.4 ? undefined : n; };

/* ---------- render windows ---------- */
export const RW: Record<'r1' | 'r2' | 'r3', number[]> = {r1: [c('estate') - 0.1, c('unit7') - 0.6], r2: [c('vaultopen') - 0.1, c('van') - 0.1], r3: [c('melted') - 0.1, c('market')]};
/* the three renders are pre-rendered at 1080p (BmR composition) and placed here as video clips */
export const rFrames = (k: 'r1' | 'r2' | 'r3') => Math.round((RW[k][1] - RW[k][0]) * BM_FPS);
const Clip: React.FC<{k: 'r1' | 'r2' | 'r3'}> = ({k}) => (
  <Sequence from={Math.round(RW[k][0] * BM_FPS)} durationInFrames={rFrames(k)} layout="none"><OffthreadVideo src={staticFile(`bm/${k}.mp4`)} muted style={{position: 'absolute', inset: 0, width: '100%', height: '100%'}} /></Sequence>
);
const inR = (t: number) => (t > RW.r1[0] + 0.4 && t < RW.r1[1] - 0.4) || (t > RW.r2[0] + 0.4 && t < RW.r2[1] - 0.4) || (t > RW.r3[0] + 0.4 && t < RW.r3[1] - 0.4);

/* ---------- small icons ---------- */
const KeyIcon: React.FC<{s?: number; c?: string}> = ({s = 60, c: col = BM.gold}) => (
  <svg width={s} height={s} viewBox="0 0 64 64"><circle cx={20} cy={32} r={12} fill="none" stroke={col} strokeWidth={6} /><path d="M32 32h26M48 32v10M56 32v7" stroke={col} strokeWidth={6} strokeLinecap="round" /></svg>
);
const VanIcon: React.FC<{s?: number}> = ({s = 80}) => (
  <svg width={s} height={s * 0.6} viewBox="0 0 100 60"><rect x={4} y={8} width={60} height={36} rx={4} fill={BM.ink} /><path d="M64 18h18l12 14v12H64z" fill={BM.ink} /><rect x={70} y={22} width={12} height={9} fill={BM.void} />
    <circle cx={22} cy={48} r={8} fill={BM.void} stroke={BM.ink} strokeWidth={4} /><circle cx={78} cy={48} r={8} fill={BM.void} stroke={BM.ink} strokeWidth={4} /></svg>
);
const RingIcon: React.FC<{s?: number}> = ({s = 110}) => (
  <svg width={s} height={s} viewBox="0 0 100 100"><ellipse cx={50} cy={60} rx={32} ry={30} fill="none" stroke={BM.gold} strokeWidth={9} /><ellipse cx={50} cy={60} rx={32} ry={30} fill="none" stroke={BM.goldHi} strokeWidth={2} opacity={0.7} />
    <path d="M38 26l12-14 12 14-12 10z" fill="#cfe6ff" stroke="#fff" strokeWidth={1.5} /></svg>
);
const Cross: React.FC<{w: number; h: number; k: number}> = ({w, h, k}) => (
  <svg width={w} height={h} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}><line x1={0} y1={h} x2={w * k} y2={h - h * k} stroke={BM.red} strokeWidth={7} strokeLinecap="round" /></svg>
);

/* ---------- vault door (graphic): spins its wheel, then swings open onto the gold ---------- */
const VaultDoor: React.FC<{t: number; t0: number; t1: number}> = ({t, t0, t1}) => {
  const a = inOut(t, t0, t1, 0.2, 0.35); const spin = rp(t, t0 + 0.15, t0 + 1.4, 0, 1, Easing.inOut(Easing.cubic)) * 300;
  const open = rp(t, t0 + 1.4, t1 - 0.1, 0, 1, Easing.in(Easing.cubic)); const R0 = 330;
  return (
    <div style={{position: 'absolute', inset: 0, opacity: a, perspective: 1600}}>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 52%, rgba(212,168,74,0.35), rgba(5,11,26,0.95) 45%)', opacity: open}} />
      <div style={{position: 'absolute', left: 960 - R0, top: 560 - R0, width: R0 * 2, height: R0 * 2, transformOrigin: '0% 50%', transform: `rotateY(${-100 * open}deg)`}}>
        <svg width={R0 * 2} height={R0 * 2} viewBox="-340 -340 680 680" style={{overflow: 'visible'}}>
          <defs><radialGradient id="vd" cx="40%" cy="35%"><stop offset="0" stopColor="#3a5583" /><stop offset="1" stopColor="#0d1d3c" /></radialGradient></defs>
          <circle r={330} fill="url(#vd)" stroke={BM.blueHi} strokeOpacity={0.5} strokeWidth={4} />
          <circle r={290} fill="none" stroke="rgba(143,193,255,0.25)" strokeWidth={2} />
          {Array.from({length: 16}).map((_, i) => { const q = (i / 16) * Math.PI * 2; return <circle key={i} cx={Math.cos(q) * 310} cy={Math.sin(q) * 310} r={9} fill="#9fb5d8" />; })}
          <g transform={`rotate(${spin})`}>
            <circle r={120} fill="none" stroke={BM.ink} strokeWidth={14} />
            {[0, 60, 120].map((d) => <rect key={d} x={-170} y={-9} width={340} height={18} rx={9} fill={BM.ink} transform={`rotate(${d})`} />)}
            <circle r={36} fill={BM.gold} />
          </g>
        </svg>
      </div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 140, textAlign: 'center', fontFamily: FONT.display, fontSize: 84, color: BM.ink, letterSpacing: '0.04em', opacity: 1 - open}}>THE VAULT</div>
    </div>
  );
};

/* ---------- crew board: six robbers (no faces) ---------- */
type SlotState = {label: string; tag?: string; tagC?: string; hot?: boolean};
const CrewBoard: React.FC<{t: number; slots: SlotState[]; title?: string; spot?: number}> = ({t, slots, title = 'THE CREW · 6 ARMED MEN', spot}) => (
  <Card w={760} tag="ILLUSTRATIVE" title={title} src="No photographs used · silhouettes are illustrative">
    <div style={{display: 'flex', gap: 14, marginBottom: 34}}>
      {slots.map((s, i) => (
        <div key={i} style={{width: 108, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, opacity: spot !== undefined && spot !== i ? 0.35 : 1,
          transform: `translateY(${(1 - rp(t, 0.06 * i, 0.06 * i + 0.4)) * 20}px)`}}>
          <div style={{position: 'relative', filter: s.hot ? `drop-shadow(0 0 14px ${s.tagC ?? BM.red})` : undefined}}><Silhouette size={100} color={s.hot ? hexA(s.tagC ?? BM.red, 0.55) : 'rgba(143,193,255,0.32)'} /></div>
          <div style={{fontFamily: FONT.mono, fontSize: 14, letterSpacing: '0.1em', color: BM.ink, whiteSpace: 'nowrap'}}>{s.label}</div>
          {s.tag && <div style={{fontFamily: FONT.mono, fontSize: 12, letterSpacing: '0.06em', padding: '4px 6px', borderRadius: 4, color: '#fff', background: s.tagC ?? BM.red, maxWidth: 100, textAlign: 'center', lineHeight: 1.25}}>{s.tag}</div>}
        </div>
      ))}
    </div>
  </Card>
);

/* ---------- illustrative bar with a serial stamp + magnifier ---------- */
const BarGraphic: React.FC<{t: number; t0: number}> = ({t, t0}) => {
  const m = rp(t, t0, t0 + 0.7, 0, 1, Easing.out(Easing.back(1.3)));
  return (
    <div style={{position: 'relative', width: 760, height: 380}}>
      <svg width={760} height={380} viewBox="0 0 760 380">
        <defs><linearGradient id="bg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F7D27A" /><stop offset="0.5" stopColor="#D4A84A" /><stop offset="1" stopColor="#8a6420" /></linearGradient>
          <linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFE7A8" /><stop offset="1" stopColor="#C8963A" /></linearGradient></defs>
        <path d="M80 300 L680 300 L620 120 L140 120 Z" fill="url(#bg1)" />
        <path d="M140 120 L620 120 L600 70 L160 70 Z" fill="url(#bg2)" />
        <rect x={250} y={160} width={260} height={110} rx={8} fill="none" stroke="#7a5518" strokeWidth={3} />
        <text x={380} y={198} textAnchor="middle" fontFamily="Mono" fontSize={26} fill="#5a3c0c">999.9</text>
        <text x={380} y={228} textAnchor="middle" fontFamily="Mono" fontSize={18} fill="#5a3c0c">FINE GOLD</text>
        <text x={380} y={258} textAnchor="middle" fontFamily="Mono" fontSize={18} fill="#5a3c0c">No. 000000</text>
      </svg>
      <div style={{position: 'absolute', left: 300 + 40 * (1 - m), top: 150, width: 230, height: 230, borderRadius: 999, border: `6px solid ${BM.ink}`, overflow: 'hidden', opacity: m,
        background: 'radial-gradient(circle at 40% 35%, #FFE7A8, #C8963A)', transform: `scale(${0.6 + 0.4 * m})`, boxShadow: '0 20px 60px rgba(0,0,0,0.6)'}}>
        <div style={{position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontFamily: 'Mono', fontSize: 34, color: '#4a3008'}}>No. 000000</div>
        <div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', fontFamily: 'Mono', fontSize: 15, color: '#4a3008', letterSpacing: '0.1em'}}>SERIAL · TRACEABLE</div>
      </div>
      <div style={{position: 'absolute', left: 512, top: 352, width: 16, height: 90, background: BM.ink, transform: 'rotate(-40deg)', transformOrigin: 'top', opacity: m, borderRadius: 6}} />
    </div>
  );
};

/* ---------- flow diagram: BAR → MELT → RECAST → MARKET → JEWELLERY ---------- */
const FLOW = ['GOLD BAR', 'MELTED', 'RECAST', '+ COPPER', 'MARKET', 'JEWELLERY'];
const Flow: React.FC<{t: number; t0: number; step: number}> = ({t, t0, step}) => (
  <div style={{display: 'flex', alignItems: 'center', gap: 0}}>
    {FLOW.map((s, i) => {
      const on = i <= step; const k = rp(t, t0 + i * 0.12, t0 + i * 0.12 + 0.35);
      return (
        <React.Fragment key={s}>
          {i > 0 && <div style={{width: 46, height: 4, background: on ? BM.gold : 'rgba(143,193,255,0.25)', boxShadow: on ? `0 0 12px ${BM.gold}` : undefined, opacity: k}} />}
          <div style={{padding: '18px 20px', borderRadius: 10, border: `2px solid ${on ? BM.gold : 'rgba(143,193,255,0.35)'}`, background: on ? 'rgba(40,30,8,0.92)' : 'rgba(5,11,26,0.85)',
            fontFamily: FONT.display, fontSize: 30, letterSpacing: '0.04em', color: on ? BM.goldHi : BM.mute, opacity: k, transform: `translateY(${(1 - k) * 18}px)`, whiteSpace: 'nowrap'}}>{s}</div>
        </React.Fragment>
      );
    })}
  </div>
);

/* ---------- raid timeline ---------- */
const RAID: [string, string][] = [['morning', '06:40 · INSIDE'], ['tied', 'GUARDS TIED'], ['combos', 'COMBINATIONS'], ['petrol', 'THREAT'], ['vaultopen', 'VAULT OPEN']];
const RaidLine: React.FC<{t: number}> = ({t}) => {
  const x0 = 0, x1 = 1360; const nodes = RAID.map(([id], i) => ({t: c(id), x: x0 + (x1 - x0) * (i / (RAID.length - 1))}));
  let px = 0; for (let i = 0; i < nodes.length - 1; i++) if (t >= nodes[i].t) px = nodes[i].x + (nodes[i + 1].x - nodes[i].x) * rp(t, nodes[i].t, nodes[i + 1].t, 0, 1, (v) => v);
  if (t >= nodes[nodes.length - 1].t) px = x1;
  return (
    <div style={{position: 'relative', width: 1360, height: 150}}>
      <div style={{position: 'absolute', left: 0, top: 60, width: 1360, height: 4, background: 'rgba(143,193,255,0.22)'}} />
      <div style={{position: 'absolute', left: 0, top: 60, width: px, height: 4, background: BM.red, boxShadow: `0 0 14px ${BM.red}`}} />
      {RAID.map(([, l], i) => { const on = t >= nodes[i].t; const p = pop(t, nodes[i].t); return (
        <div key={l} style={{position: 'absolute', left: nodes[i].x, top: 62, transform: 'translate(-50%,-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
          <div style={{width: 26, height: 26, borderRadius: 99, background: on ? BM.red : BM.void, border: `3px solid ${on ? '#fff' : 'rgba(143,193,255,0.4)'}`, transform: `scale(${on ? 0.7 + 0.3 * p : 0.7})`}} />
          <div style={{position: 'absolute', top: 40, fontFamily: FONT.mono, fontSize: 19, letterSpacing: '0.14em', color: on ? BM.ink : BM.mute, whiteSpace: 'nowrap'}}>{l}</div>
        </div>); })}
      <div style={{position: 'absolute', left: px, top: 62, width: 14, height: 14, borderRadius: 99, background: '#fff', transform: 'translate(-50%,-50%)', boxShadow: '0 0 18px #fff'}} />
    </div>
  );
};

/* ---------- big type ---------- */
const Big: React.FC<{text: string; size?: number; color?: string; sub?: string; glow?: string}> = ({text, size = 110, color = BM.ink, sub, glow}) => (
  <div style={{textAlign: 'center'}}>
    <div style={{fontFamily: FONT.display, fontSize: size, color, lineHeight: 0.95, letterSpacing: '0.01em', textShadow: `0 0 50px ${glow ?? 'rgba(0,0,0,0.6)'}, 0 6px 30px rgba(0,0,0,0.7)`, whiteSpace: 'nowrap'}}>{text}</div>
    {sub && <div style={{fontFamily: FONT.mono, fontSize: size * 0.2, letterSpacing: '0.24em', color: BM.mute, marginTop: size * 0.14}}>{sub}</div>}
  </div>
);

/* ---------- the Gold Trail: rises from the estate pin and frays into specks (never a route) ---------- */
const GoldTrail: React.FC<{t: number; at: [number, number]; t0: number; fray: number; a: number}> = ({t, at, t0, fray, a}) => {
  if (a <= 0 || t < t0) return null;
  const k = rp(t, t0, t0 + 1.6, 0, 1, Easing.inOut(Easing.cubic)); const fk = rp(t, fray, fray + 1.4);
  const pts: [number, number][] = []; for (let i = 0; i <= 40; i++) { const u = i / 40; pts.push([at[0] + u * 220 + Math.sin(u * 5 + t * 0.6) * 18 * u, at[1] - u * 300]); }
  const n = Math.max(2, Math.floor(41 * k)); const solid = Math.floor(n * (1 - 0.6 * fk));
  const d = pts.slice(0, solid).map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('');
  return (
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: a, overflow: 'visible'}}>
      <path d={d} fill="none" stroke={BM.gold} strokeWidth={9} opacity={0.22} /><path d={d} fill="none" stroke={BM.goldHi} strokeWidth={3} />
      {pts.slice(solid, n).map((p, i) => <circle key={i} cx={p[0] + Math.sin(i * 3.1) * 14 * fk} cy={p[1] + Math.cos(i * 2.3) * 10 * fk} r={3.2 - i * 0.05} fill={BM.goldHi} opacity={0.9 - i * 0.03} />)}
      {fk > 0.3 && <text x={pts[40][0] + 18} y={pts[40][1] - 10} fontFamily="Anton" fontSize={92} fill={BM.goldHi} opacity={rp(fk, 0.3, 0.8)}>?</text>}
    </svg>
  );
};

/* ================================================================== */
export const BmFilm: React.FC = () => {
  const ok = useFonts();
  const t = useCurrentFrame() / BM_FPS;
  if (!ok) return <AbsoluteFill style={{background: BM.void}} />;
  const cm = camAt(KEYS, t);
  const P = (ll: [number, number]) => projLL(cm, ll[0], ll[1]);
  const win = (a: number, b: number) => t >= a - 0.05 && t <= b + 0.45;

  /* map state */
  const hl: Highlight[] = [
    {kind: 'london', a: inOut(t, c('dec84'), c('whohad'), 0.8, 0.8) * 0.6},
    {kind: 'hk', a: inOut(t, c('hk'), c('didntknow') + 1.4, 0.6, 0.6), color: BM.blue},
    {kind: 'kent', a: Math.max(inOut(t, c('noye'), c('money'), 0.8, 0.8), inOut(t, c('jan85'), c('roadrage') + 2, 0.8, 0.8)), color: BM.blue},
    {kind: 'ch', a: inOut(t, c('swiss') - 0.2, c('property'), 0.5, 0.5), color: BM.gold},
    {kind: 'li', a: inOut(t, c('swiss') + 0.3, c('property'), 0.5, 0.5), color: BM.gold},
    {kind: 'm25', a: inOut(t, c('roadrage') + 0.4, c('turns'), 0.6, 0.6), color: BM.red},
    {kind: 'essex', a: inOut(t, c('palmer'), c('different') + 1.5, 0.6, 0.6), color: BM.red},
  ];
  const night = Math.max(rp(t, 0, 0.1) * (1 - rp(t, 4, 9)), inOut(t, c('jan85'), c('trial'), 1.2, 1.2));
  const dimCard = (a: number, b: number, d = 0.45) => inOut(t, a, b, 0.4, 0.5) * d;
  const dim = Math.max(
    1 - rp(t, 0.2, 2.4),
    dimCard(c('vault') - 0.2, c('m26'), 0.55), dimCard(c('title') - 0.1, c('estate'), 0.7), dimCard(c('black'), c('press'), 0.5), dimCard(c('press'), c('dec84'), 0.5),
    dimCard(c('shop'), c('noye'), 0.55), dimCard(c('market'), c('money'), 0.55), dimCard(c('fordham'), c('roadrage'), 0.6), dimCard(c('y43'), c('somewhere'), 0.55),
    dimCard(c('check'), BM_DUR, 0.55),
  );
  const chapter = chapterAt(t);
  const mapSrc = 'MAP DATA: NATURAL EARTH (PUBLIC DOMAIN)';
  let src = mapSrc;
  if (win(c('gold'), c('m26'))) src = 'PHOTO: "GOLD BULLION BARS" · WIKIMEDIA COMMONS · CC0';

  /* screen anchors */
  const pE = P(EST);
  const crewSlots = (mode: 'blank' | 'prison' | 'named' | 'four'): SlotState[] => Array.from({length: 6}).map((_, i) => {
    const named = mode !== 'blank' && i < 2 ? (i === 0 ? 'ROBINSON' : 'McAVOY') : `ROBBER ${i + 1}`;
    if (mode === 'prison' && i < 2) return {label: named, tag: 'PRISON', hot: true};
    if (mode === 'named' && i < 2) return {label: named, tag: '25 YEARS', hot: true};
    if (mode === 'four') return i < 2 ? {label: named, tag: '25 YEARS'} : {label: named, tag: 'NEVER CONVICTED', tagC: '#5a6a88', hot: true};
    return {label: mode === 'prison' ? `ROBBER ${i + 1}` : named};
  });

  return (
    <AbsoluteFill style={{background: BM.void, overflow: 'hidden'}}>
      {!inR(t) && <MapCanvas cam={cm} t={t} hl={hl} dim={dim} night={night} />}

      {/* ============ S01 cold open ============ */}
      {win(0, c('six') + 0.2) && <>
        <Enter t={t} t0={0.35} t1={c('six')} x={120} y={150} anchor="tl" from="left"><Tiles t={t} t0={0.35} text="06:40" size={92} /></Enter>
        <Enter t={t} t0={c('date')} t1={c('six')} x={120} y={272} anchor="tl" from="left"><Tiles t={t} t0={c('date')} text="26 · 11 · 1983" size={62} stagger={0.05} /></Enter>
      </>}
      <Pin t={t} t0={c('warehouse')} t1={c('vault') - 0.3} x={pE[0]} y={pE[1]} k={pE[2]} label="HEATHROW INTERNATIONAL TRADING ESTATE" sub="Next to Heathrow Airport · Hounslow, west London" lead={150} area={46} />
      {win(c('heathrow') - 0.3, c('six')) && (() => { const p = P(LHR); return <Pin t={t} t0={c('heathrow')} t1={c('six') + 0.6} x={p[0]} y={p[1]} k={p[2]} label="HEATHROW AIRPORT" v="dark" color={BM.blueHi} side={-1} lead={110} />; })()}

      {/* ============ S02 the crew ============ */}
      <Enter t={t} t0={c('six')} t1={c('vault') - 0.1} x={90} y={170} anchor="tl" from="left"><CrewBoard t={t - c('six')} slots={crewSlots('blank')} /></Enter>
      <Enter t={t} t0={c('million')} t1={c('vault') - 0.1} x={1420} y={330} from="right">
        <Card w={460} tag="RECORD" title="WHAT THEY CAME FOR"><Count t={t} t0={c('million')} to={1000000} fmt={(v) => '≈' + gbp(v)} size={74} /><div style={{fontFamily: FONT.mono, fontSize: 20, color: BM.mute, letterSpacing: '0.2em', marginTop: 10, marginBottom: 26}}>IN CASH</div></Card>
      </Enter>

      {/* ============ S03 vault → gold ============ */}
      {win(c('vault') - 0.1, c('gold')) && <VaultDoor t={t} t0={c('vault')} t1={c('gold')} />}
      <Enter t={t} t0={c('gold')} t1={c('m26')} x={560} y={560} from="pop" tilt={8}>
        <Card w={820} tag="ILLUSTRATIVE" title="GOLD BULLION · NOT THE STOLEN BARS" accent={BM.gold} src='Image: "Gold bullion bars", Wikimedia Commons, CC0 (public domain dedication)'>
          <Photo file="bm/gold_cc0.jpg" w={776} h={470} t={t} t0={c('gold')} /><div style={{height: 26}} />
        </Card>
      </Enter>
      <Enter t={t} t0={c('n6800')} t1={c('m26')} x={1500} y={380} from="right"><Count t={t} t0={c('n6800')} to={6800} fmt={(v) => Math.round(v).toLocaleString('en-GB')} size={150} color={BM.goldHi} /><div style={{fontFamily: FONT.mono, fontSize: 26, letterSpacing: '0.3em', color: BM.gold, textAlign: 'center'}}>BARS</div></Enter>
      <Enter t={t} t0={c('t3')} t1={c('m26')} x={1500} y={640} from="right"><Big text="3 TONNES" size={110} color={BM.ink} /></Enter>
      <Enter t={t} t0={c('takeall')} t1={c('m26')} x={1500} y={790} from="pop"><Chip text="THEY TOOK ALL OF IT" v="gold" size={26} /></Enter>

      {/* ============ S04 value + prison ============ */}
      <Enter t={t} t0={c('m26')} t1={c('notfound')} x={960} y={300} from="up">
        <div style={{textAlign: 'center'}}><Count t={t} t0={c('m26')} dur={1.4} to={26000000} fmt={gbp} size={150} color={BM.goldHi} />
          <div style={{fontFamily: FONT.mono, fontSize: 24, letterSpacing: '0.3em', color: BM.mute, marginTop: 8}}>VALUE IN 1983</div></div>
      </Enter>
      <Enter t={t} t0={c('today')} t1={c('notfound')} x={960} y={470} from="pop"><Chip text="AT TODAY'S GOLD PRICES: HUNDREDS OF MILLIONS" v="gold" size={26} /></Enter>
      <Enter t={t} t0={c('twoprison')} t1={c('notfound') + 0.2} x={960} y={650} from="up"><CrewBoard t={t - c('twoprison')} slots={crewSlots('prison')} title="TWO OF THE ROBBERS WENT TO PRISON" /></Enter>

      {/* ============ S05 never found + curse preview ============ */}
      <GoldTrail t={t} at={[pE[0], pE[1]]} t0={c('takeall') + 0.3} fray={c('notfound')} a={inOut(t, c('notfound') - 0.4, c('decades') + 0.2, 0.3, 0.4)} />
      <Enter t={t} t0={c('notfound')} t1={c('decades') + 0.2} x={pE[0] - 40} y={pE[1] + 110} from="pop"><Chip text="MOST OF THE GOLD: NEVER FOUND" v="gold" size={28} /></Enter>
      {win(c('decades') + 1.6, c('title')) && [MARBELLA, MARYLEBONE, BERMONDSEY, ESSEX, [-1.6, 52.2] as [number, number]].map((ll, i) => {
        const p = P(ll as [number, number]); const t0 = c('decades') + 2.0 + i * 0.32; const ph = ((t - t0) % 1.2) / 1.2;
        return t >= t0 ? <svg key={i} width={W} height={H} style={{position: 'absolute', inset: 0, opacity: inOut(t, t0, c('title'), 0.15, 0.25)}}>
          <circle cx={p[0] + (i === 4 ? 30 : 0)} cy={p[1]} r={8 + 26 * ph} fill="none" stroke={BM.red} strokeWidth={3} opacity={1 - ph} /><circle cx={p[0] + (i === 4 ? 30 : 0)} cy={p[1]} r={7} fill={BM.red} /></svg> : null;
      })}
      <Enter t={t} t0={c('dead')} t1={c('title')} x={960} y={200} from="pop"><Big text="MAN AFTER MAN" size={96} color={BM.red} sub="ENDED UP DEAD" /></Enter>

      {/* ============ S06 title ============ */}
      {win(c('title'), c('estate')) && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: inOut(t, c('title'), c('estate'), 0.1, 0.35)}}>
        <div style={{fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.5em', color: BM.gold, marginBottom: 18, opacity: rp(t, c('title') + 0.1, c('title') + 0.5)}}>CASE VC-007 · 26.11.1983</div>
        <div style={{fontFamily: FONT.display, fontSize: 170, color: BM.ink, lineHeight: 0.92, letterSpacing: '0.01em', transform: `scale(${1.25 - 0.25 * rp(t, c('title'), c('title') + 0.35, 0, 1, Easing.out(Easing.cubic))})`, textShadow: '0 10px 60px rgba(0,0,0,0.8)'}}>THE BRINK'S-MAT</div>
        <div style={{fontFamily: FONT.display, fontSize: 170, color: BM.goldHi, lineHeight: 0.92, transform: `scale(${1.25 - 0.25 * rp(t, c('title') + 0.12, c('title') + 0.47)})`, opacity: rp(t, c('title') + 0.12, c('title') + 0.3), textShadow: `0 0 60px ${hexA(BM.gold, 0.5)}`}}>ROBBERY</div>
        <div style={{display: 'flex', gap: 12, marginTop: 44}}>
          {CHAPTERS.map(([, s], i) => <div key={s} style={{opacity: rp(t, c('title') + 0.7 + i * 0.12, c('title') + 1.0 + i * 0.12), transform: `translateY(${(1 - rp(t, c('title') + 0.7 + i * 0.12, c('title') + 1.0 + i * 0.12)) * 16}px)`}}>
            <Chip text={`${String(i + 1).padStart(2, '0')} ${s.replace('THE ', '')}`} v="dark" size={17} /></div>)}
        </div>
      </AbsoluteFill>}

      {/* ============ S07–S08 estate + Unit 7 ============ */}
      {win(RW.r1[0], RW.r1[1]) && <RenderFrame t={t} t0={RW.r1[0]} t1={RW.r1[1]} label="R1 · UNIT 7 · PRE-DAWN"><Clip k="r1" /></RenderFrame>}
      {win(c('estate') + 1.0, RW.r1[1]) && <Enter t={t} t0={c('rows')} t1={RW.r1[1] - 0.3} x={960} y={905} from="up"><Chip text="ROWS OF GREY WAREHOUSES · NEXT TO THE RUNWAYS" v="dark" size={22} /></Enter>}
      <Pin t={t} t0={c('unit7') - 0.4} t1={c('hk') - 0.2} x={pE[0]} y={pE[1]} k={pE[2]} label="UNIT 7 · BRINK'S-MAT" sub="Heathrow International Trading Estate" v="blue" lead={170} area={70} />
      <Enter t={t} t0={c('secco')} t1={c('hk') - 0.2} x={120} y={640} anchor="tl" from="left">
        <Card w={600} tag="RECORD" title="WHO RAN UNIT 7"><div style={{fontFamily: FONT.hero, fontSize: 44, color: BM.ink, lineHeight: 1.05}}>BRINK'S-MAT</div>
          <div style={{fontFamily: FONT.ui, fontSize: 23, color: '#C8D2E6', marginTop: 10, marginBottom: 10, lineHeight: 1.3}}>A security company storing valuables on their way in and out of the country</div></Card>
      </Enter>
      <Enter t={t} t0={c('weekend')} t1={c('hk') - 0.2} x={1490} y={640} from="right"><Chip text="THAT WEEKEND: GOLD BULLION" v="gold" size={26} dot /></Enter>
      <Enter t={t} t0={c('jm')} t1={c('hk') - 0.2} x={1490} y={780} from="right">
        <Card w={520} tag="RECORD" title="OWNER OF THE GOLD" accent={BM.gold}><div style={{fontFamily: FONT.hero, fontSize: 40, color: BM.goldHi, lineHeight: 1.05, marginBottom: 8}}>JOHNSON MATTHEY BANKERS</div></Card>
      </Enter>

      {/* ============ S09 Hong Kong ============ */}
      {win(c('hk'), c('didntknow') + 1.2) && (() => { const a = P(EST), b = P(HK); return <>
        <Arc t={t} t0={c('hk') + 1.7} t1={c('didntknow') + 1.0} a={[a[0], a[1]]} b={[b[0], b[1]]} color={BM.blueHi} lift={0.28} dash label="PLANNED FLIGHT · NEVER LEFT" dur={1.0} plane />
        <Pin t={t} t0={c('hk') + 2.2} t1={c('didntknow') + 1.0} x={b[0]} y={b[1]} k={1} label="HONG KONG" sub="Where the gold was due to be flown" side={-1} lead={90} />
        <Pin t={t} t0={c('hk') + 1.6} t1={c('didntknow') + 1.0} x={a[0]} y={a[1]} k={1} label="LONDON" v="dark" lead={80} />
      </>; })()}

      {/* ============ S10 cash, inside man ============ */}
      <Enter t={t} t0={c('didntknow') + 1.0} t1={c('black')} x={1400} y={330} from="right">
        <Card w={520} tag="RECORD" title="WHAT THE GANG KNEW">
          <div style={{display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 8}}>
            <div style={{fontFamily: FONT.hero, fontSize: 44, color: BM.ink, opacity: rp(t, c('cash'), c('cash') + 0.3)}}>CASH ✓</div>
            <div style={{position: 'relative', fontFamily: FONT.hero, fontSize: 44, color: BM.goldHi, width: 'fit-content'}}>THE GOLD<Cross w={250} h={44} k={rp(t, c('didntknow') + 1.3, c('didntknow') + 1.7)} /></div>
          </div></Card>
      </Enter>
      <Enter t={t} t0={c('inside')} t1={c('black')} x={90} y={170} anchor="tl" from="left"><CrewBoard t={t - c('inside')} slots={[...crewSlots('blank')]} title="SIX ROBBERS · ONE MAN ON THE INSIDE" spot={-1} /></Enter>
      <Enter t={t} t0={c('inside') + 0.4} t1={c('black')} x={480} y={560} from="pop"><Chip text="+ A MAN ON THE INSIDE" v="red" size={30} dot /></Enter>

      {/* ============ S11 Anthony Black ============ */}
      <Enter t={t} t0={c('black')} t1={c('morning')} x={110} y={200} anchor="tl" from="left">
        <Dossier name="ANTHONY BLACK" role="SECURITY GUARD · THE INSIDE MAN" id="FILE 01" lines={['Guard at the Unit 7 warehouse', ...(t > c('letin') ? ['Let the gang in'] : []), ...(t > c('keys') ? ['Gave them copies of the keys'] : []), ...(t > c('secworked') ? ['Told them how the security worked'] : [])]} w={640} />
      </Enter>
      {win(c('keys'), c('morning')) && [0, 1, 2].map((i) => <Enter key={i} t={t} t0={c('keys') + 0.15 * i} t1={c('bil')} x={300 + i * 90} y={600} from="pop"><KeyIcon s={70} /></Enter>)}
      {win(c('bil'), c('morning')) && <>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}><path d="M760 330 C 900 330, 980 520, 1150 520" fill="none" stroke={BM.red} strokeWidth={3} pathLength={1} strokeDasharray={`${rp(t, c('bil'), c('bil') + 0.6)} 1`} /></svg>
        <Enter t={t} t0={c('bil') + 0.2} t1={c('morning')} x={940} y={400} from="pop"><Chip text="BROTHER-IN-LAW" v="red" size={20} /></Enter>
        <Enter t={t} t0={c('robinson') - 0.2} t1={c('morning')} x={1150} y={430} anchor="tl" from="right"><Dossier name="BRIAN ROBINSON" role="ONE OF THE ROBBERS" id="FILE 02" lines={t > c('colonel') ? ['Known as "the Colonel"'] : []} w={620} accent={BM.red} /></Enter>
      </>}

      {/* ============ S12 raid timeline ============ */}
      {win(c('morning'), c('vaultopen')) && <Enter t={t} t0={c('morning')} t1={c('vaultopen') - 0.1} x={960} y={760} from="up"><RaidLine t={t} /></Enter>}
      <Enter t={t} t0={c('morning')} t1={c('vaultopen') - 0.1} x={960} y={250} from="pop"><Big text="THAT MORNING" size={84} sub="WHAT HAPPENED INSIDE UNIT 7" /></Enter>
      <Enter t={t} t0={c('petrol')} t1={c('vaultopen') - 0.1} x={960} y={500} from="pop">
        <Card w={900} tag="RECORD" title="THE THREAT · TEXT ONLY" accent={BM.red}><div style={{fontFamily: FONT.hero, fontSize: 50, color: BM.ink, lineHeight: 1.1, marginBottom: 10}}>Petrol poured over the guards. A threat to set them alight.</div></Card>
      </Enter>

      {/* ============ S13 vault render, van ============ */}
      {win(RW.r2[0], RW.r2[1]) && <RenderFrame t={t} t0={RW.r2[0]} t1={RW.r2[1]} label="R2 · THE VAULT"><Clip k="r2" />
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 170, display: 'flex', justifyContent: 'center', gap: 16}}>
          {t > c('inside3') && <Chip text="3 TONNES OF GOLD" v="gold" size={24} />}{t > c('diamonds') && <Chip text="+ DIAMONDS" v="dark" size={24} />}{t > c('diamonds') + 0.5 && <Chip text="+ PLATINUM" v="dark" size={24} />}
        </div></RenderFrame>}
      {win(c('van'), c('press') + 0.4) && (() => { const k = rp(t, c('van') + 0.2, c('press'), 0, 1, Easing.in(Easing.quad)); return (
        <div style={{position: 'absolute', left: pE[0] - 40 + k * 200, top: pE[1] - 70 - k * 40, opacity: 1 - k, transform: `scale(${1 - 0.4 * k})`}}><VanIcon s={90} /></div>); })()}
      <Pin t={t} t0={c('van') - 0.1} t1={c('press')} x={pE[0]} y={pE[1]} k={pE[2]} v="dark" />
      <Enter t={t} t0={c('droveoff')} t1={c('press')} x={pE[0]} y={pE[1] + 110} from="pop"><Chip text="NO ROUTE SHOWN · THE GETAWAY IS NOT ON RECORD" v="dark" size={17} /></Enter>

      {/* ============ S14 headline ============ */}
      <Enter t={t} t0={c('press')} t1={c('police')} x={960} y={520} from="pop" tilt={-6}>
        <div style={{width: 1100, padding: '40px 50px', background: '#efe9dc', borderRadius: 6, boxShadow: '0 40px 90px rgba(0,0,0,0.6)', transform: 'rotate(-1.5deg)'}}>
          <div style={{display: 'flex', justifyContent: 'space-between', fontFamily: FONT.mono, fontSize: 16, color: '#555', letterSpacing: '0.2em', borderBottom: '2px solid #222', paddingBottom: 10}}><span>TYPOGRAPHIC · NOT A REAL FRONT PAGE</span><span>NOV 1983</span></div>
          <div style={{fontFamily: FONT.display, fontSize: 118, color: '#111', lineHeight: 1, marginTop: 20, textAlign: 'center'}}>"CRIME OF THE CENTURY"</div>
          <div style={{fontFamily: FONT.uiR, fontSize: 24, color: '#333', textAlign: 'center', marginTop: 14}}>What the press called it</div>
        </div>
      </Enter>

      {/* ============ S15 police, confession ============ */}
      <Enter t={t} t0={c('howknow')} t1={c('holdup') - 0.35} x={960} y={260} from="pop"><Big text="HOW DID THEY KNOW?" size={92} /></Enter>
      <Enter t={t} t0={c('answer')} t1={c('holdup') - 0.35} x={960} y={420} from="pop"><Chip text="→ THE ANSWER POINTED AT THE GUARDS" v="blue" size={26} /></Enter>
      <Enter t={t} t0={c('holdup') - 0.3} t1={c('dec84')} x={110} y={210} anchor="tl" from="left">
        <div style={{position: 'relative'}}><Dossier name="ANTHONY BLACK" role="THE INSIDE MAN" id="FILE 01" lines={['Didn\'t hold up', ...(t > c('names') ? ['Named names'] : [])]} w={640} />
          <div style={{position: 'absolute', right: -40, top: 205}}><Stamp t={t} t0={c('confessed')} text="CONFESSED" size={58} /></div>
          <div style={{position: 'absolute', left: 20, top: 300}}><Stamp t={t} t0={c('blackjail')} text="JAILED · 6 YEARS" size={44} rot={4} color={BM.amber} /></div></div>
      </Enter>
      {win(c('names'), c('dec84')) && <>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          <path d="M760 330 C 950 330, 1000 260, 1160 250" fill="none" stroke={BM.red} strokeWidth={3} pathLength={1} strokeDasharray={`${rp(t, c('names'), c('names') + 0.5)} 1`} />
          <path d="M760 360 C 950 380, 1000 620, 1160 640" fill="none" stroke={BM.red} strokeWidth={3} pathLength={1} strokeDasharray={`${rp(t, c('mcavoy') - 0.3, c('mcavoy') + 0.2)} 1`} />
        </svg>
        <Enter t={t} t0={c('names') + 0.3} t1={c('dec84')} x={1160} y={120} anchor="tl" from="right"><Dossier name="BRIAN ROBINSON" role="NAMED BY BLACK" id="FILE 02" w={600} accent={BM.red} /></Enter>
        <Enter t={t} t0={c('mcavoy')} t1={c('dec84')} x={1160} y={510} anchor="tl" from="right"><Dossier name="MICKY McAVOY" role="NAMED BY BLACK" id="FILE 03" w={600} accent={BM.red} /></Enter>
      </>}

      {/* ============ S16 Old Bailey ============ */}
      {win(c('dec84'), c('heresthing')) && (() => { const p = P(BAILEY); return <>
        <Pin t={t} t0={c('dec84') + 1.2} t1={c('heresthing')} x={p[0]} y={p[1]} k={p[2]} label="OLD BAILEY · DEC 1984" sub="Central Criminal Court, City of London" lead={160} />
        <Enter t={t} t0={c('oldbailey')} t1={c('heresthing')} x={330} y={330} from="left"><div style={{display: 'flex', flexDirection: 'column', gap: 26, alignItems: 'center'}}>
          <Chip text="ROBINSON" v="dark" size={22} /><Stamp t={t} t0={c('y25')} text="25 YEARS" size={64} /></div></Enter>
        <Enter t={t} t0={c('oldbailey')} t1={c('heresthing')} x={330} y={640} from="left"><div style={{display: 'flex', flexDirection: 'column', gap: 26, alignItems: 'center'}}>
          <Chip text="McAVOY" v="dark" size={22} /><Stamp t={t} t0={c('y25') + 0.35} text="25 YEARS" size={64} rot={5} /></div></Enter>
      </>; })()}
      <Enter t={t} t0={c('sixrob')} t1={c('shop')} x={960} y={420} from="up"><CrewBoard t={t - c('sixrob')} slots={t > c('onlytwo') ? crewSlots('named') : crewSlots('blank')} title={t > c('onlytwo') ? 'SIX ROBBERS · ONLY TWO CONVICTED' : 'SIX ROBBERS'} /></Enter>
      <Enter t={t} t0={c('gone')} t1={c('shop')} x={960} y={760} from="pop"><Chip text="THE GOLD: GONE" v="gold" size={30} /></Enter>
      <Enter t={t} t0={c('whohad')} t1={c('shop')} x={960} y={870} from="pop"><Big text="SO WHO HAD IT?" size={70} color={BM.goldHi} /></Enter>

      {/* ============ S17 serial numbers ============ */}
      <Enter t={t} t0={c('shop')} t1={c('noye')} x={700} y={520} from="pop"><Card w={820} tag="ILLUSTRATIVE" title="A STANDARD BAR · GENERIC STAMP" accent={BM.gold}><BarGraphic t={t} t0={c('serial')} /><div style={{height: 20}} /></Card></Enter>
      <Enter t={t} t0={c('serial') + 0.4} t1={c('noye')} x={1460} y={330} from="right"><Chip text="SERIAL NUMBER = TRACEABLE" v="blue" size={24} /></Enter>
      <Enter t={t} t0={c('impossible')} t1={c('noye')} x={1460} y={470} from="right"><div style={{position: 'relative'}}><Big text="3 TONNES" size={86} sub="ALMOST IMPOSSIBLE TO SELL AS BARS" /></div></Enter>
      <Enter t={t} t0={c('change')} t1={c('noye')} x={1460} y={660} from="pop"><Chip text="UNLESS YOU CHANGE WHAT IT IS" v="gold" size={26} /></Enter>

      {/* ============ S18 Noye, Kent, smelter ============ */}
      {win(c('noye'), c('melted')) && (() => { const p = P(KENT); return <>
        <Pin t={t} t0={c('noye') + 1.4} t1={c('melted')} x={p[0]} y={p[1]} k={p[2]} label="KENT" sub="County level · no address shown" v="dark" lead={120} side={-1} />
        <Enter t={t} t0={c('noye') + 0.2} t1={c('melted')} x={1180} y={210} anchor="tl" from="right"><Dossier name="KENNETH NOYE" role="BUSINESSMAN · KENT" id="FILE 04" lines={['Melted the gold down and recast it']} w={640} /></Enter>
      </>; })()}
      {win(RW.r3[0], RW.r3[1]) && <RenderFrame t={t} t0={RW.r3[0]} t1={RW.r3[1]} label="R3 · THE SMELTER"><Clip k="r3" />
        <div style={{position: 'absolute', left: 0, right: 0, bottom: 170, display: 'flex', justifyContent: 'center', gap: 16}}>
          {t > c('melted') + 0.6 && <Chip text="MELTED · RECAST" v="gold" size={24} />}{t > c('copper') + 0.4 && <Chip text="+ COPPER COINS MIXED IN" v="dark" size={24} />}</div></RenderFrame>}

      {/* ============ S19 flow → jewellery ============ */}
      <Enter t={t} t0={c('market')} t1={c('money')} x={960} y={380} from="up"><Flow t={t} t0={c('market')} step={t > c('jewellery') ? 5 : 4} /></Enter>
      <Enter t={t} t0={c('market') + 0.5} t1={c('jewellery')} x={960} y={540} from="pop"><Chip text="BACK INTO THE MARKET · LOOKING LIKE ORDINARY GOLD" v="dark" size={22} /></Enter>
      <Enter t={t} t0={c('jewellery')} t1={c('money')} x={960} y={640} from="pop"><RingIcon s={150} /></Enter>
      <Enter t={t} t0={c('jewellery') + 0.6} t1={c('money')} x={960} y={800} from="pop"><Chip text="OFTEN SAID · IMPOSSIBLE TO PROVE" v="gold" size={24} sub="Gold jewellery bought in Britain after 1983" /></Enter>

      {/* ============ S20 money ============ */}
      {win(c('swiss') - 0.4, c('property')) && (() => { const a = P(EST), z = P(ZURICH), v = P(VADUZ); return <>
        <Arc t={t} t0={c('swiss') - 0.2} t1={c('property')} a={[a[0], a[1]]} b={[z[0], z[1]]} color={BM.gold} lift={0.3} label="BANK ACCOUNTS" />
        <Arc t={t} t0={c('swiss') + 0.5} t1={c('property')} a={[a[0], a[1]]} b={[v[0], v[1]]} color={BM.gold} lift={0.45} />
        <Pin t={t} t0={c('swiss') + 0.4} t1={c('property')} x={z[0]} y={z[1]} k={1} label="SWITZERLAND" v="gold" color={BM.gold} side={-1} lead={100} />
        <Pin t={t} t0={c('swiss') + 1.1} t1={c('property')} x={v[0]} y={v[1]} k={1} label="LIECHTENSTEIN" v="gold" color={BM.gold} lead={70} />
        <Enter t={t} t0={c('money') + 0.3} t1={c('property')} x={960} y={190} from="up"><Chip text="MILLIONS THROUGH BANK ACCOUNTS ABROAD" v="gold" size={24} /></Enter>
      </>; })()}
      <Enter t={t} t0={c('property') + 0.4} t1={c('jan85')} x={1380} y={330} from="right">
        <Card w={560} tag="RECORD" title="WHERE IT CAME BACK" accent={BM.gold}><div style={{fontFamily: FONT.hero, fontSize: 52, color: BM.goldHi, lineHeight: 1.05, marginBottom: 8}}>LONDON PROPERTY</div>
          <div style={{fontFamily: FONT.uiR, fontSize: 21, color: BM.mute, marginBottom: 6}}>No specific site is pinned: not verified</div></Card>
      </Enter>
      <Enter t={t} t0={c('relton')} t1={c('jan85')} x={110} y={330} anchor="tl" from="left">
        <div style={{position: 'relative'}}><Dossier name="MICHAEL RELTON" role="SOLICITOR" id="FILE 05" lines={['Helped launder the money']} w={620} />
          <div style={{position: 'absolute', right: 26, top: 150}}><Stamp t={t} t0={c('twelve')} text="12 YEARS" size={58} /></div></div>
      </Enter>

      {/* ============ S21 DC Fordham ============ */}
      {win(c('jan85'), c('trial')) && <>
        <Enter t={t} t0={c('jan85')} t1={c('fordham')} x={120} y={250} anchor="tl" from="left"><Tiles t={t} t0={c('jan85')} text="26 · 01 · 1985" size={70} stagger={0.05} /></Enter>
        {(() => { const p = P(KENT); return <Pin t={t} t0={c('watching')} t1={c('fordham')} x={p[0]} y={p[1]} k={p[2]} label="KENT · NOYE'S HOME" sub="Under police watch · no address shown" v="dark" side={-1} lead={130} />; })()}
        <Enter t={t} t0={c('fordham')} t1={c('trial') - 0.2} x={960} y={520} from="none">
          <div style={{width: 980, padding: '44px 56px', borderRadius: 12, background: 'rgba(5,11,26,0.92)', border: '1.5px solid rgba(243,239,230,0.35)', textAlign: 'center'}}>
            <div style={{fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.3em', color: BM.mute}}>IN MEMORY</div>
            <div style={{fontFamily: FONT.hero, fontSize: 76, color: BM.ink, marginTop: 14, lineHeight: 1}}>DC JOHN FORDHAM</div>
            <div style={{fontFamily: FONT.uiR, fontSize: 26, color: '#C8D2E6', marginTop: 16}}>Detective Constable · Metropolitan Police</div>
            <div style={{fontFamily: FONT.mono, fontSize: 20, letterSpacing: '0.2em', color: BM.mute, marginTop: 26, opacity: rp(t, c('died'), c('died') + 0.6)}}>DIED 26 JANUARY 1985</div>
          </div>
        </Enter>
      </>}

      {/* ============ S22 trial, verdicts ============ */}
      <Enter t={t} t0={c('trial')} t1={c('y86')} x={560} y={430} from="left">
        <Card w={620} tag="RECORD" title="NOYE AT TRIAL · 1985"><div style={{fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.2em', color: BM.mute}}>CLAIM</div>
          <div style={{fontFamily: FONT.hero, fontSize: 56, color: BM.ink, marginTop: 6, marginBottom: 12}}>SELF-DEFENCE</div>
          {t > c('believed') && <Chip text="THE JURY BELIEVED HIM" v="dark" size={18} />}<div style={{height: 14}} /></Card>
      </Enter>
      <Enter t={t} t0={c('notguilty') - 0.1} t1={c('y86')} x={1360} y={430} from="none"><Stamp t={t} t0={c('notguilty')} text="NOT GUILTY" sub="OF MURDER" size={96} color={BM.blue} /></Enter>
      <Enter t={t} t0={c('clean')} t1={c('y86')} x={960} y={760} from="pop"><Chip text="BUT HE DIDN'T WALK AWAY CLEAN" v="red" size={26} /></Enter>
      <Enter t={t} t0={c('y86')} t1={c('roadrage')} x={960} y={280} from="up"><Tiles t={t} t0={c('y86')} text="1986" size={110} /></Enter>
      <Enter t={t} t0={c('y86') + 0.5} t1={c('roadrage')} x={960} y={540} from="none"><Stamp t={t} t0={c('y86') + 1.4} text="GUILTY" sub="CONSPIRING TO HANDLE THE GOLD" size={100} /></Enter>
      <Enter t={t} t0={c('y14')} t1={c('roadrage')} x={960} y={790} from="pop"><Big text="14 YEARS" size={90} color={BM.red} /></Enter>

      {/* ============ S23 M25 ============ */}
      {win(c('roadrage'), c('turns')) && (() => { const p = P(SWANLEY); return <>
        <Enter t={t} t0={c('roadrage')} t1={c('m25') - 0.6} x={960} y={220} from="up"><Chip text="YEARS LATER · A DIFFERENT KILLING" v="red" size={26} /></Enter>
        <Pin t={t} t0={c('m25')} t1={c('turns')} x={p[0]} y={p[1]} k={p[2]} label="M25 SLIP ROAD · NEAR SWANLEY, KENT" sub="Road-rage attack · 19 May 1996" color={BM.red} v="red" lead={150} />
        <Enter t={t} t0={c('cameron')} t1={c('turns')} x={110} y={230} anchor="tl" from="left">
          <Card w={560} tag="RECORD" title="VICTIM"><div style={{fontFamily: FONT.hero, fontSize: 50, color: BM.ink}}>STEPHEN CAMERON</div><div style={{fontFamily: FONT.ui, fontSize: 24, color: '#C8D2E6', marginTop: 6, marginBottom: 10}}>Aged 21</div></Card>
        </Enter>
        <Enter t={t} t0={c('m25') + 0.8} t1={c('turns')} x={1420} y={830} from="none"><Stamp t={t} t0={c('m25') + 0.9} text="CONVICTED · MURDER" sub="NOYE · 2000" size={60} /></Enter>
      </>; })()}

      {/* ============ S24 the curse map ============ */}
      <Enter t={t} t0={c('turns')} t1={c('wilson') - 0.2} x={960} y={330} from="pop"><Big text="ONE BY ONE" size={100} color={BM.red} sub="MEN LINKED TO THE MONEY TURNED UP DEAD" /></Enter>
      {win(c('wilson'), c('bank')) && (() => {
        const items: {t0: number; ll: [number, number]; label: string; sub: string; side: 1 | -1}[] = [
          {t0: c('wilson'), ll: MARBELLA, label: 'CHARLIE WILSON · 1990', sub: 'Shot dead at his home in Spain · Marbella area', side: 1},
          {t0: c('urq'), ll: MARYLEBONE, label: 'DONALD URQUHART · 1993', sub: 'Shot dead in London · Marylebone', side: -1},
          {t0: c('francis'), ll: BERMONDSEY, label: 'GEORGE FRANCIS · 2003', sub: 'Shot dead outside his business · Bermondsey', side: 1},
          {t0: c('palmer'), ll: ESSEX, label: 'JOHN PALMER · 2015', sub: 'Shot dead near his home in Essex', side: 1},
        ];
        return items.map((it, i) => { const p = P(it.ll); const overview = t > c('different') - 0.2; return (
          <Pin key={i} t={t} t0={it.t0 + 0.3} t1={c('bank') - 0.2} x={p[0]} y={p[1]} k={Math.max(0.6, p[2])} label={overview ? it.label.split(' · ')[1] : it.label} sub={overview ? undefined : it.sub}
            v="red" color={BM.red} side={it.side} lead={overview ? 60 + i * 26 : 150} />); });
      })()}
      <Enter t={t} t0={c('perry')} t1={c('francis') - 0.2} x={1400} y={300} from="right">
        <Card w={560} tag="RECORD" title="NO PIN · PLACE NOT VERIFIED" accent={BM.red}><div style={{fontFamily: FONT.hero, fontSize: 46, color: BM.ink}}>BRIAN PERRY · 2001</div>
          <div style={{fontFamily: FONT.ui, fontSize: 22, color: '#C8D2E6', marginTop: 8, marginBottom: 10, lineHeight: 1.3}}>Jailed over the gold. Shot dead.</div></Card>
      </Enter>
      <Enter t={t} t0={c('palmer') + 1.4} t1={c('different') - 0.2} x={1420} y={760} from="right"><Chip text="HAD BEEN ACQUITTED OF HANDLING THE BULLION" v="dark" size={18} sub="John Palmer, gold dealer" /></Enter>
      <Enter t={t} t0={c('notproven')} t1={c('bank') - 0.2} x={1420} y={640} from="pop"><Chip text="NOT EVERY DEATH PROVEN TO BE ABOUT THE GOLD" v="dark" size={24} /></Enter>
      <Enter t={t} t0={c('cursename') - 1.0} t1={c('bank') + 0.6} x={960} y={880} from="none"><Stamp t={t} t0={c('cursename') - 0.95} text="THE BRINK'S-MAT CURSE" size={92} rot={-4} /></Enter>

      {/* ============ S25 the bank ============ */}
      {win(c('bank'), c('y43')) && (() => { const p = P(BOE); return <>
        <Enter t={t} t0={c('bank') + 0.3} t1={c('y43')} x={110} y={250} anchor="tl" from="left">
          <Card w={600} tag="RECORD" title="THE OWNER OF THE GOLD" accent={BM.gold}><div style={{fontFamily: FONT.hero, fontSize: 44, color: BM.goldHi, lineHeight: 1.05}}>JOHNSON MATTHEY BANKERS</div>
            <div style={{fontFamily: FONT.ui, fontSize: 23, color: '#C8D2E6', marginTop: 10, marginBottom: 12}}>Collapsed over bad loans, less than a year after the robbery</div></Card>
        </Enter>
        <Enter t={t} t0={c('collapsed')} t1={c('y43')} x={420} y={600} from="none"><Stamp t={t} t0={c('collapsed') + 0.05} text="COLLAPSED · 1984" size={60} /></Enter>
        <Pin t={t} t0={c('boe')} t1={c('y43')} x={p[0]} y={p[1]} k={p[2]} label="BANK OF ENGLAND" sub="Stepped in to rescue it" v="gold" color={BM.gold} lead={150} />
      </>; })()}

      {/* ============ S26 the verdict ============ */}
      <Enter t={t} t0={c('y43')} t1={c('insurers')} x={960} y={420} from="up">
        <div style={{display: 'flex', alignItems: 'center', gap: 30}}>
          <Big text="1983" size={110} /><div style={{width: 360, height: 4, background: BM.gold, position: 'relative'}}><div style={{position: 'absolute', left: '50%', top: -56, transform: 'translateX(-50%)', fontFamily: FONT.mono, fontSize: 24, letterSpacing: '0.3em', color: BM.goldHi, whiteSpace: 'nowrap'}}>43 YEARS</div></div><Big text="2026" size={110} color={BM.goldHi} />
        </div>
      </Enter>
      <Enter t={t} t0={c('insurers')} t1={c('neverrec')} x={560} y={480} from="left">
        <Card w={640} tag="RECORD" title="RECOVERED BY INSURERS · BY THE MID-1990s" accent={BM.blue}><Count t={t} t0={c('m16') - 0.3} to={16000000} fmt={(v) => '≈' + gbp(v)} size={86} color={BM.ink} />
          <div style={{fontFamily: FONT.ui, fontSize: 22, color: '#C8D2E6', marginTop: 10, marginBottom: 10}}>Much of it by freezing and seizing assets</div></Card>
      </Enter>
      <Enter t={t} t0={c('highcourt')} t1={c('neverrec')} x={1380} y={480} from="right">
        <Card w={640} tag="RECORD" title="HIGH COURT ORDER · MICKY McAVOY" accent={BM.red}><Count t={t} t0={c('m27') - 0.3} to={27000000} fmt={(v) => gbp(v) + '+'} size={86} color={BM.ink} />
          <div style={{fontFamily: FONT.ui, fontSize: 22, color: '#C8D2E6', marginTop: 10, marginBottom: 10}}>Ordered to repay more than £27 million</div></Card>
      </Enter>
      <Enter t={t} t0={c('neverrec')} t1={c('four')} x={960} y={300} from="pop"><Big text="MOST OF THE GOLD" size={96} color={BM.goldHi} sub="NEVER RECOVERED" /></Enter>
      <Enter t={t} t0={c('recast')} t1={c('four')} x={960} y={620} from="up"><Flow t={t} t0={c('recast')} step={4} /></Enter>
      <Enter t={t} t0={c('recast') + 0.6} t1={c('four')} x={960} y={760} from="pop"><Chip text="THOUGHT TO HAVE BEEN MELTED, RECAST AND QUIETLY SOLD" v="dark" size={22} /></Enter>
      <Enter t={t} t0={c('four')} t1={c('somewhere')} x={960} y={500} from="up"><CrewBoard t={t - c('four')} slots={crewSlots('four')} title="FOUR OF THE SIX · NEVER CONVICTED" /></Enter>

      {/* ============ S27 somewhere out there ============ */}
      {win(c('somewhere'), c('check')) && (() => {
        const a = inOut(t, c('somewhere'), c('check'), 1.2, 0.6);
        return <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: a}}>
          {Array.from({length: 240}).map((_, i) => { const r1 = Math.sin(i * 12.99) * 43758.5; const r2 = Math.sin(i * 78.23) * 12345.6; const u = r1 - Math.floor(r1), v = r2 - Math.floor(r2);
            const ll: [number, number] = [-5.5 + u * 7.3, 50.3 + v * 5.2]; const p = P(ll); const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
            return t > c('somewhere') + (i / 240) * 3 ? <circle key={i} cx={p[0]} cy={p[1]} r={2.1} fill={BM.goldHi} opacity={tw * 0.8} /> : null; })}
        </svg>;
      })()}
      <Enter t={t} t0={c('rings')} t1={c('stolenfrom')} x={960} y={230} from="pop">
        <div style={{display: 'flex', gap: 16}}>{['IN RINGS', 'IN CHAINS', 'IN A SAFE-DEPOSIT BOX?'].map((s, i) => <div key={s} style={{opacity: rp(t, c('rings') + i * 0.5, c('rings') + i * 0.5 + 0.3)}}><Chip text={s} v="gold" size={24} /></div>)}</div>
      </Enter>
      {win(c('stolenfrom'), c('check')) && (() => { const p = P(EST); return <Pin t={t} t0={c('stolenfrom')} t1={c('check')} x={p[0]} y={p[1]} k={Math.max(0.6, p[2])} label="HEATHROW · 26 NOV 1983" v="gold" color={BM.gold} lead={110} />; })()}
      <Enter t={t} t0={c('rich')} t1={c('check')} x={960} y={860} from="up">
        <div style={{display: 'flex', gap: 22}}>
          <div style={{opacity: rp(t, c('rich'), c('rich') + 0.3)}}><Chip text="RICH" v="gold" size={36} /></div>
          <div style={{opacity: rp(t, c('prison'), c('prison') + 0.3)}}><Chip text="PRISON" v="blue" size={36} /></div>
          <div style={{opacity: rp(t, c('others') + 0.9, c('others') + 1.2)}}><Chip text="DEAD" v="red" size={36} /></div>
        </div>
      </Enter>

      {/* ============ S28 comments + end plate ============ */}
      <Enter t={t} t0={c('check')} t1={BM_DUR} x={960} y={300} from="pop"><Big text="CHECK YOUR JEWELLERY BOX" size={84} color={BM.goldHi} /></Enter>
      <Enter t={t} t0={c('comments')} t1={BM_DUR} x={960} y={570} from="up">
        <div style={{width: 1000, padding: '28px 34px', borderRadius: 16, background: 'rgba(16,34,68,0.96)', border: `1.5px solid ${hexA(BM.blue, 0.7)}`, boxShadow: '0 30px 80px rgba(0,0,0,0.6)'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 16}}>
            <div style={{width: 56, height: 56, borderRadius: 99, background: BM.red, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.display, fontSize: 28, color: '#fff'}}>VC</div>
            <div style={{fontFamily: FONT.uiB, fontSize: 24, color: BM.ink}}>Vigilant Crime <span style={{fontFamily: FONT.uiR, color: BM.mute, fontSize: 20}}>· pinned</span></div>
          </div>
          <div style={{fontFamily: FONT.hero, fontSize: 52, color: BM.ink, marginTop: 18, lineHeight: 1.1}}>
            {'Who do you think had the rest of the gold?'.slice(0, Math.floor(rp(t, c('question') - 0.4, c('question') + 1.6, 0, 1, (v) => v) * 42))}<span style={{opacity: Math.floor(t * 2) % 2 ? 1 : 0, color: BM.gold}}>|</span>
          </div>
        </div>
      </Enter>
      <Enter t={t} t0={c('end') + 0.2} t1={BM_DUR + 1} x={960} y={880} from="up">
        <div style={{display: 'flex', alignItems: 'center', gap: 20}}>
          <div style={{fontFamily: FONT.display, fontSize: 54, color: BM.ink, letterSpacing: '0.04em'}}>VIGILANT <span style={{color: BM.red}}>CRIME</span></div>
          <Chip text="SOURCES IN THE DESCRIPTION" v="dark" size={18} />
        </div>
      </Enter>

      {/* ============ chrome + finish ============ */}
      {!inR(t) && t > 2.2 && <Chrome t={t} chapter={chapter} src={src} a={rp(t, 2.2, 3) * (1 - inOut(t, c('title') - 0.1, c('estate'), 0.1, 0.2))} />}
      {CHAPTERS.slice(1).map(([a, s]) => win(a, a + 1.9) ? (
        <div key={s} style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, pointerEvents: 'none', opacity: inOut(t, a, a + 1.9, 0.2, 0.4)}}>
          <div style={{position: 'absolute', left: 0, right: 0, top: 120, display: 'flex', justifyContent: 'center'}}>
            <div style={{display: 'flex', alignItems: 'center', gap: 18, padding: '12px 26px', background: 'rgba(5,11,26,0.85)', border: `1.5px solid ${BM.gold}`, borderRadius: 8}}>
              <TagChip tag="RECORD" /><span style={{fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.3em', color: BM.gold}}>FILE {String(CHAPTERS.findIndex((x) => x[1] === s) + 1).padStart(2, '0')}</span>
              <span style={{fontFamily: FONT.display, fontSize: 40, color: BM.ink, letterSpacing: '0.04em'}}>{s}</span></div></div></div>) : null)}
      <Finish t={t} />
      {/* hard black frame before the title (4 frames) */}
      {t >= c('title') - 0.14 && t < c('title') && <AbsoluteFill style={{background: '#000'}} />}
    </AbsoluteFill>
  );
};
