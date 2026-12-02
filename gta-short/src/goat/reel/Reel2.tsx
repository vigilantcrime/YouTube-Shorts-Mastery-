/* GOAT OF UGC — Reel 2 "Leeches wait for you to fall" (1080×1920, 30 fps, 28.5 s).
   Same glowing stick-figure world as Reel 1. Eight scenes, eight settings, eight lights, eight camera moves,
   none used in any earlier video and none repeated here:
   S1 shatter drop · S2 odometer roll · S3 autofocus hunt · S4 elastic squash-stretch · S5 vignette choke ·
   S6 seasick sway (settles) · S7 accordion fold-out · S8 aperture-shutter close */
import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {Mark} from '../kit';
import {Floor, Laptop, Svg, lin} from './Reel1';
import {FIG_LIME, FIG_RED, Fig, LOOK_UP, PROUD, SHUSH, STAND, k01, mix, point, reachIn, typeChair, walk} from './stick';

export const R2_DUR = 855;
const W = 1080, H = 1920, LIME = FIG_LIME, RED = FIG_RED;
const SC = {s1: [0, 105], s2: [105, 210], s3: [210, 330], s4: [330, 435], s5: [435, 540], s6: [540, 645], s7: [645, 750], s8: [750, 855]} as const;
const CAPS: [number, number, string][] = [
  [6, 105, 'HE LOST A 700K PAGE.'],
  [112, 210, 'SO HE STARTED AGAIN.\nFROM ZERO.'],
  [216, 330, 'HIS FRIENDS CALLED HIM BROKE.\nTHEN THEY LEFT.'],
  [336, 435, 'HE NEVER GAVE UP.\n100,000 SUBSCRIBERS.'],
  [440, 540, 'THEN HE GOT DEMONETISED.\nAND THEY CAME BACK.'],
  [545, 645, 'LEECHES WAIT FOR YOU TO FALL.\nHE DIDN\'T CARE.'],
  [650, 750, 'ONE DEAL.\n£70,000.'],
  [756, 855, 'AND HE KEPT HIS MOUTH SHUT.'],
];
const GOOD = /^(700K|AGAIN\.|ZERO\.|100,000|SUBSCRIBERS\.|£70,000\.|SHUT\.|DEAL\.)$/;
const BAD = /^(LOST|BROKE\.|LEFT\.|DEMONETISED\.|BACK\.|LEECHES|FALL\.)$/;

/* ---------- S1: the lost page — a floating profile card over a lone figure. Move: SHATTER DROP ---------- */
const PageCard: React.FC<{f: number}> = ({f}) => {
  const crack = k01(f, 34, 52), dead = k01(f, 48, 60);
  return (
    <g transform="translate(240 690)">
      <rect x={0} y={0} width={600} height={330} rx={30} fill="#111113" stroke={dead > 0.5 ? RED : '#fff'} strokeOpacity={0.35 + 0.4 * dead} strokeWidth={3} />
      <circle cx={95} cy={95} r={58} fill="none" stroke="#fff" strokeWidth={6} opacity={1 - 0.6 * dead} />
      <text x={95} y={112} textAnchor="middle" fontFamily="Anton" fontSize={46} fill="#fff" opacity={1 - 0.6 * dead}>UK</text>
      <text x={185} y={82} fontFamily="Anton" fontSize={84} fill={dead > 0.5 ? '#666' : LIME} style={{filter: dead > 0.5 ? undefined : `drop-shadow(0 0 14px ${LIME})`}}>700K</text>
      <text x={188} y={126} fontFamily="Mono" fontSize={24} letterSpacing="0.16em" fill="#fff" opacity={0.7}>FOLLOWERS</text>
      {Array.from({length: 6}).map((_, i) => <rect key={i} x={30 + i * 92} y={180} width={84} height={84} rx={8} fill="#2A2A2C" opacity={1 - 0.7 * dead} />)}
      <g opacity={crack}><path d="M300 0 L 280 90 L 330 150 L 270 240 L 300 330 M280 90 L 180 120 M330 150 L 450 130 L 520 200 M270 240 L 150 280" stroke={RED} strokeWidth={4} fill="none" style={{filter: `drop-shadow(0 0 8px ${RED})`}} /></g>
      <g opacity={dead} transform={`translate(300 300) scale(${1 + (1 - dead) * 1.5})`}>
        <rect x={-170} y={-38} width={340} height={70} rx={10} fill="#000" stroke={RED} strokeWidth={5} />
        <text x={0} y={14} textAnchor="middle" fontFamily="Anton" fontSize={44} letterSpacing="0.08em" fill={RED}>ACCOUNT LOST</text>
      </g>
    </g>
  );
};
const S1World: React.FC<{f: number}> = ({f}) => (
  <AbsoluteFill style={{background: '#000'}}>
    <Svg z={1.15} py={1300}>
      <ellipse cx={540} cy={860} rx={420} ry={260} fill={k01(f, 48, 60) > 0.5 ? RED : LIME} opacity={0.08} style={{filter: 'blur(60px)'}} />
      <PageCard f={f} />
      <Floor y={1300} tint="#0F0F11" />
      <Fig x={540} y={1300} pose={mix(LOOK_UP, {...LOOK_UP, h: 150, t: 172}, k01(f, 55, 75))} s={1.12} />
    </Svg>
  </AbsoluteFill>
);
const SHARDS: number[][] = [[0, 0, 420, 0, 300, 520, 0, 700], [420, 0, 1080, 0, 1080, 300, 620, 520, 300, 520], [1080, 300, 1080, 900, 700, 980, 620, 520], [0, 700, 300, 520, 620, 520, 700, 980, 380, 1150, 0, 1060], [0, 1060, 380, 1150, 420, 1500, 0, 1600], [380, 1150, 700, 980, 1080, 900, 1080, 1400, 760, 1460, 420, 1500], [0, 1600, 420, 1500, 760, 1460, 600, 1920, 0, 1920], [760, 1460, 1080, 1400, 1080, 1920, 600, 1920]];
const S1: React.FC<{f: number}> = ({f}) => {
  const br = f - 78; // shatter starts
  if (br < 0) return <S1World f={f} />;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      {SHARDS.map((p, i) => {
        const pts = []; for (let k = 0; k < p.length; k += 2) pts.push(`${p[k]}px ${p[k + 1]}px`);
        const dly = (i % 4) * 2; const t = Math.max(0, br - dly);
        const dy = 0.9 * t * t, rot = (i % 2 ? 1 : -1) * t * (0.6 + (i % 3) * 0.3), dx = (i % 3 - 1) * t * 2.2;
        return <div key={i} style={{position: 'absolute', inset: 0, clipPath: `polygon(${pts.join(',')})`, transform: `translate(${dx}px ${dy}px) rotate(${rot}deg)`, opacity: lin(t, 14, 26, 1, 0)}}><S1World f={f} /></div>;
      })}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>{br < 4 && SHARDS.map((p, i) => <polygon key={i} points={p.join(' ')} fill="none" stroke="#fff" strokeOpacity={0.5} strokeWidth={2} />)}</svg>
    </AbsoluteFill>
  );
};

/* ---------- S2: from zero — a desk under one hanging bulb. Move: ODOMETER ROLL (frame rolls up a notch per tick) ---------- */
const TICKS = [0, 3, 18, 64, 129, 287, 512, 846, 1247];
const S2: React.FC<{f: number}> = ({f}) => {
  const step = Math.min(TICKS.length - 1, Math.floor(f / 11)); const lf = f - step * 11;
  const roll = step === 0 ? 0 : lin(lf, 0, 6, 70, 0); const mb = step === 0 ? 0 : lin(lf, 0, 6, 6, 0);
  const v = TICKS[step].toLocaleString('en-GB');
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', inset: 0, transform: `translateY(${roll}px)`, filter: `blur(${mb}px)`}}>
        <Svg z={1.25} py={1300}>
          <line x1={500} y1={0} x2={500} y2={830} stroke="#555" strokeWidth={3} />
          <circle cx={500} cy={850} r={22} fill="#FFF6D8" style={{filter: 'drop-shadow(0 0 30px #FFF6D8)'}} />
          <polygon points="500,860 260,1300 740,1300" fill="#FFF6D8" opacity={0.06} style={{filter: 'blur(8px)'}} />
          <Floor y={1300} tint="#100F0D" />
          {/* chair + desk */}
          <path d="M360 1210 h70 M368 1210 v90 M424 1210 v90 M360 1210 v-90" stroke="#9A9A96" strokeWidth={7} strokeLinecap="round" fill="none" />
          <path d="M470 1180 h220 M480 1180 v120 M680 1180 v120" stroke="#9A9A96" strokeWidth={7} strokeLinecap="round" fill="none" />
          <Fig x={420} y={1300} pose={typeChair(f)} s={1.25} />
          <Laptop x={620} y={1176} s={1.2} />
        </Svg>
        <div style={{position: 'absolute', left: 0, right: 0, top: 820, textAlign: 'center'}}>
          <div style={{fontFamily: 'Anton', fontSize: 150, color: step === 0 ? '#fff' : LIME, lineHeight: 1, textShadow: step ? `0 0 24px ${LIME}` : 'none'}}>{v}</div>
          <div style={{fontFamily: 'Mono', fontSize: 26, letterSpacing: '0.3em', color: '#fff', opacity: 0.7, marginTop: 6}}>SUBSCRIBERS</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- S3: the taunts — a bench under a streetlamp. Move: AUTOFOCUS HUNT (blur searches on every insult) ---------- */
const TAUNTS: [number, string, number, number][] = [[10, 'BROKE', 250, 900], [26, 'FLOP', 800, 860], [42, 'GET A REAL JOB', 300, 1020], [58, 'NOBODY WATCHES', 760, 1000]];
const FRIENDS3 = [[230, 1], [380, 0.95], [700, 0.95], [850, 1]] as const;
const S3: React.FC<{f: number}> = ({f}) => {
  let b = 0; TAUNTS.forEach(([t]) => { const d = f - t; if (d >= 0 && d < 12) b = Math.max(b, Math.sin((d / 12) * Math.PI) * 7 * Math.exp(-d * 0.08)); });
  const leave = k01(f, 74, 118);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', inset: 0, filter: `blur(${b}px)`}}>
        <Svg z={1.12} py={1300}>
          <path d="M880 1300 V 760 q0 -30 -40 -30 h-60" stroke="#666" strokeWidth={10} fill="none" />
          <polygon points="770,740 560,1300 1000,1300" fill="#FFD9A0" opacity={0.07} style={{filter: 'blur(10px)'}} />
          <circle cx={772} cy={742} r={14} fill="#FFE2B5" style={{filter: 'drop-shadow(0 0 20px #FFD9A0)'}} />
          <Floor y={1300} tint="#100E0C" />
          <path d="M430 1215 h220 M440 1215 v85 M640 1215 v85" stroke="#9A9A96" strokeWidth={8} strokeLinecap="round" fill="none" />
          <Fig x={540} y={1215} pose={{...STAND, t: 168, h: 140, lt: 92, ls: 4, rt: 88, rs: -2, lu: 40, lf: 20, ru: 30, rf: 10}} s={1.2} grounded="hip" />
          {FRIENDS3.map(([x, s], i) => {
            const dirn = x < 540 ? -1 : 1; const xx = x + dirn * leave * 520;
            return <Fig key={i} x={xx} y={1300} pose={leave > 0.02 ? walk(f * 0.35 + i) : point(f + i * 9)} s={1.15 * s} flip={leave > 0.02 ? dirn < 0 : x > 540} color="#BDBDB9" eye={1} glow={0.4} opacity={1 - leave * 0.8} />;
          })}
        </Svg>
        <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          {TAUNTS.map(([t, txt, x, y], i) => {
            const lf = f - t; if (lf < 0) return null; const sc = lf < 6 ? 0.5 + lf / 12 + Math.sin(lf) * 0.05 : 1; const o = lin(f, 70, 84, 1, 0);
            const w = txt.length * 26 + 60;
            return <g key={i} transform={`translate(${x} ${y}) scale(${sc}) rotate(${i % 2 ? 4 : -4})`} opacity={o}>
              <rect x={-w / 2} y={-40} width={w} height={74} rx={37} fill={RED} />
              <path d={`M${i % 2 ? 20 : -20} 30 l ${i % 2 ? 18 : -18} 26 l ${i % 2 ? -2 : 2} -26 z`} fill={RED} />
              <text x={0} y={12} textAnchor="middle" fontFamily="Anton" fontSize={40} fill="#fff" letterSpacing="0.04em">{txt}</text>
            </g>;
          })}
        </svg>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- S4: never gave up — he rises on a stack of lime milestone blocks. Move: ELASTIC SQUASH-STRETCH per milestone ---------- */
const MS: [number, string][] = [[6, '1K'], [26, '10K'], [46, '25K'], [64, '50K'], [82, '100K']];
const S4: React.FC<{f: number}> = ({f}) => {
  let sq = 0; MS.forEach(([t]) => { const d = f - t; if (d >= 0 && d < 14) sq = Math.max(sq, Math.exp(-d * 0.3) * Math.cos(d * 0.9)); });
  const n = MS.filter(([t]) => f >= t).length; const lastT = n ? MS[n - 1][0] : 0; const grow = n ? k01(f, lastT, lastT + 6) : 0;
  const stackH = (n - 1 + grow) * 90; const top = 1340 - Math.max(0, stackH) - (n ? 0 : 0);
  const cnt = Math.round(lin(f, 0, 86, 1247, 100000));
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${1 + 0.05 * sq}, ${1 - 0.05 * sq})`, transformOrigin: '540px 1340px'}}>
        <Svg z={1.0} py={1340}>
          <ellipse cx={540} cy={1100} rx={420} ry={420} fill={LIME} opacity={0.08 + 0.03 * n} style={{filter: 'blur(70px)'}} />
          <Floor y={1340} tint="#0E1108" />
          {[[150, 0.62], [930, 0.62]].map(([x, s], i) => <Fig key={i} x={x} y={1340 - 120} pose={{...STAND, h: i ? 196 : 164}} s={0.95 * s} flip={i === 1} color="#6A6A68" eye={0.9} glow={0.15} opacity={0.6} />)}
          {MS.slice(0, n).map(([, l], i) => {
            const isLast = i === n - 1; const h = isLast ? 90 * grow : 90;
            return <g key={i}><rect x={400} y={1340 - i * 90 - h} width={280} height={h - 6} rx={10} fill={i === MS.length - 1 ? LIME : '#1C2208'} stroke={LIME} strokeWidth={3} style={{filter: `drop-shadow(0 0 ${i === n - 1 ? 18 : 6}px ${LIME})`}} />
              {h > 50 && <text x={540} y={1340 - i * 90 - h / 2 + 14} textAnchor="middle" fontFamily="Anton" fontSize={40} fill={i === MS.length - 1 ? '#0B0B0C' : LIME}>{l}</text>}</g>;
          })}
          <Fig x={540} y={top} pose={f > 82 ? PROUD : walk(f * 0.4)} s={1.15} glow={1.2} />
        </Svg>
        <div style={{position: 'absolute', left: 0, right: 0, top: 1440, textAlign: 'center', fontFamily: 'Anton', fontSize: 150, color: LIME, textShadow: `0 0 24px ${LIME}`, opacity: k01(f, 0, 8)}}>{cnt.toLocaleString('en-GB')}</div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- S5: demonetised — red under-glow, they return. Move: VIGNETTE CHOKE (dark edges close in) ---------- */
const S5: React.FC<{f: number}> = ({f}) => {
  const ch = lin(f, 0, 105, 900, 360);
  const stamp = k01(f, 8, 18);
  const ret = k01(f, 30, 95);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Svg z={1.15} py={1300}>
        <ellipse cx={540} cy={1330} rx={600} ry={160} fill={RED} opacity={0.18 + 0.08 * Math.sin(f * 0.4)} style={{filter: 'blur(50px)'}} />
        <Floor y={1300} tint="#140708" />
        {[[-140, 1], [-60, 0.8], [1220, 1], [1140, 0.8]].map(([x0, s], i) => {
          const tx = x0 < 540 ? 330 - i * 40 : 750 + (i - 2) * 40; const x = x0 + (tx - x0) * ret;
          return <Fig key={i} x={x} y={1300 - (1 - s) * 160} pose={ret < 0.98 ? walk(f * 0.33 + i) : STAND} s={1.15 * s} flip={x0 > 540} color="#A9A6A6" eye={1} glow={0.35} />;
        })}
        <Fig x={540} y={1300} pose={{...STAND, h: 168, t: 176}} s={1.25} />
      </Svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 830, display: 'flex', justifyContent: 'center', opacity: stamp}}>
        <div style={{transform: `rotate(-6deg) scale(${1 + (1 - stamp) * 1.4})`, border: `7px solid ${RED}`, borderRadius: 14, padding: '10px 30px 6px', fontFamily: 'Anton', fontSize: 84, color: RED, letterSpacing: '0.06em', textShadow: `0 0 20px ${RED}`}}>DEMONETISED</div>
      </div>
      <AbsoluteFill style={{background: `radial-gradient(ellipse ${ch}px ${ch * 1.5}px at 540px 1150px, transparent 55%, #000 100%)`}} />
    </AbsoluteFill>
  );
};

/* ---------- S6: the leeches close in; he walks out. Move: SEASICK SWAY that settles when he moves ---------- */
const S6: React.FC<{f: number}> = ({f}) => {
  const go = k01(f, 50, 100); const amp = 1 - go;
  const rot = Math.sin(f * 0.13) * 3.2 * amp, tx = Math.sin(f * 0.09) * 26 * amp, ty = Math.cos(f * 0.11) * 14 * amp;
  const ring = [[330, 1], [420, 0.82], [660, 0.82], [750, 1], [540, 0.7]] as const;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', inset: 0, transform: `translate(${tx}px, ${ty}px) rotate(${rot}deg)`}}>
        <Svg z={1.2} py={1300}>
          <ellipse cx={540} cy={1250} rx={360} ry={90} fill={RED} opacity={0.12 * amp + 0.03} style={{filter: 'blur(40px)'}} />
          <Floor y={1300} tint="#0D0B0C" />
          {ring.map(([x, s], i) => <Fig key={i} x={x} y={1300 - (1 - s) * 170} pose={reachIn(f, i)} s={1.12 * s} flip={x > 540} color="#9E9A9A" eye={1} glow={0.3} opacity={0.9} />)}
          <Fig x={540 + go * 520} y={1300 + go * 30} pose={go > 0.02 ? walk(f * 0.36) : STAND} s={1.25 + go * 0.05} glow={1.1} />
        </Svg>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- S7: the deal — a bright white void, a handshake, the payment. Move: ACCORDION FOLD-OUT ---------- */
const S7World: React.FC<{f: number}> = ({f}) => {
  const shake = k01(f, 20, 34); const pay = k01(f, 44, 58);
  const amt = Math.round(lin(f, 46, 70, 0, 70000));
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 60%, #1D2209 0%, #050603 70%)'}}>
      <Svg z={1.15} py={1300}>
        <Floor y={1300} tint="#151A07" edge={0.4} />
        <Fig x={400} y={1300} pose={mix(STAND, {...STAND, ru: 80, rf: 88}, shake)} s={1.25} glow={1.2} />
        <Fig x={680} y={1300} pose={mix(STAND, {...STAND, ru: 80, rf: 88}, shake)} s={1.25} flip color="#E8E8E2" />
        <rect x={700} y={1180} width={70} height={50} rx={6} fill="none" stroke="#E8E8E2" strokeWidth={7} />
      </Svg>
      <div style={{position: 'absolute', left: 140, right: 140, top: 1420, background: '#0E0F0A', border: `3px solid ${LIME}`, borderRadius: 28, padding: '28px 34px', transform: `translateY(${(1 - pay) * 60}px)`, opacity: pay, boxShadow: `0 0 40px rgba(212,255,30,0.25)`}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
          <div style={{width: 46, height: 46, borderRadius: 23, background: LIME, color: '#0B0B0C', fontFamily: 'UIBold', fontSize: 30, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>✓</div>
          <div style={{fontFamily: 'Mono', fontSize: 26, letterSpacing: '0.16em', color: '#fff'}}>PAYMENT RECEIVED</div>
        </div>
        <div style={{fontFamily: 'Anton', fontSize: 140, color: LIME, lineHeight: 1.05, marginTop: 10, textShadow: `0 0 24px ${LIME}`}}>£{amt.toLocaleString('en-GB')}</div>
        <div style={{fontFamily: 'Mono', fontSize: 24, letterSpacing: '0.14em', color: '#fff', opacity: 0.7}}>ONE BRAND DEAL</div>
      </div>
    </AbsoluteFill>
  );
};
const S7: React.FC<{f: number}> = ({f}) => {
  const bands = 4; const bh = H / bands;
  return (
    <AbsoluteFill style={{background: '#000', perspective: 1600}}>
      {Array.from({length: bands}).map((_, i) => {
        const k = k01(f, i * 5, i * 5 + 16); const ang = (1 - k) * (i % 2 ? -90 : 90);
        return <div key={i} style={{position: 'absolute', left: 0, top: i * bh, width: W, height: bh, overflow: 'hidden', transform: `rotateX(${ang}deg)`, transformOrigin: i % 2 ? '50% 0%' : '50% 100%', filter: `brightness(${0.4 + 0.6 * k})`}}>
          <div style={{position: 'absolute', left: 0, top: -i * bh, width: W, height: H}}><S7World f={f} /></div>
        </div>;
      })}
    </AbsoluteFill>
  );
};

/* ---------- S8: silence — backlit alone, finger to lips. Move: APERTURE-SHUTTER CLOSE ---------- */
const S8: React.FC<{f: number}> = ({f}) => {
  const sh = k01(f, 66, 96); const fin = k01(f, 6, 22);
  const blades = 7;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Svg z={1.3} py={1300}>
        <ellipse cx={540} cy={1060} rx={260} ry={420} fill={LIME} opacity={0.22} style={{filter: 'blur(60px)'}} />
        <Floor y={1300} tint="#0B0D06" />
        {[[110, 0.5], [980, 0.5], [200, 0.42], [900, 0.42]].map(([x, s], i) => <Fig key={i} x={x} y={1300 - 210 - i * 10} pose={STAND} s={s} color="#444" eye={1} glow={0} opacity={0.6} />)}
        <g style={{filter: `drop-shadow(0 0 3px ${LIME}) drop-shadow(0 0 14px ${LIME})`}}><Fig x={540} y={1300} pose={mix(STAND, SHUSH, fin)} s={1.35} finger={fin} color="#0B0B0C" glow={0} /></g>
      </Svg>
      {sh > 0 && (() => {
        const r = (1 - sh) * 1500, cx = 540, cy = 1050, rot = sh * 60;
        const pts = Array.from({length: blades}).map((_, i) => { const a = ((i / blades) * 360 + rot) * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
        const hole = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('') + 'Z';
        return <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
          <path d={`M0 0H${W}V${H}H0Z ${hole}`} fill="#060606" fillRule="evenodd" />
          {pts.map(([x, y], i) => { const [x2, y2] = pts[(i + 1) % blades]; const dx = x2 - x, dy = y2 - y; return <line key={i} x1={x} y1={y} x2={x + dx * 6} y2={y + dy * 6} stroke="#2A2A2A" strokeWidth={3} />; })}
        </svg>;
      })()}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1000, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, opacity: k01(f, 92, 102)}}>
        <div style={{width: 120, height: 120, borderRadius: 60, background: LIME, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Mark size={100} /></div>
        <div style={{fontFamily: 'Mono', fontSize: 30, letterSpacing: '0.3em', color: '#fff'}}>@GOATOFUGC</div>
      </div>
    </AbsoluteFill>
  );
};

const Caption: React.FC<{f: number}> = ({f}) => {
  const c = CAPS.find(([a, b]) => f >= a && f < b); if (!c) return null;
  const [a, b, text] = c; const shown = text.slice(0, Math.floor((f - a) * 1.7));
  return (
    <div style={{position: 'absolute', left: 50, right: 50, top: 470, textAlign: 'center', fontFamily: 'Mono', fontSize: 38, lineHeight: 1.5, letterSpacing: '0.16em', color: '#fff', opacity: lin(f, b - 8, b, 1, 0), textShadow: '0 0 18px rgba(255,255,255,0.35)'}}>
      {shown.split('\n').map((line, i) => <div key={i}>{line.split(' ').map((w, j) => <span key={j} style={{color: GOOD.test(w) ? LIME : BAD.test(w) ? RED : '#fff'}}>{w} </span>)}</div>)}
    </div>
  );
};

export const GoatReel2: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const on = (k: keyof typeof SC) => f >= SC[k][0] && f < SC[k][1];
  const lf = (k: keyof typeof SC) => f - SC[k][0];
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      {on('s1') && <S1 f={lf('s1')} />}
      {on('s2') && <S2 f={lf('s2')} />}
      {on('s3') && <S3 f={lf('s3')} />}
      {on('s4') && <S4 f={lf('s4')} />}
      {on('s5') && <S5 f={lf('s5')} />}
      {on('s6') && <S6 f={lf('s6')} />}
      {on('s7') && <S7 f={lf('s7')} />}
      {on('s8') && <S8 f={lf('s8')} />}
      <Caption f={f} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, transparent 55%, rgba(0,0,0,0.7) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
