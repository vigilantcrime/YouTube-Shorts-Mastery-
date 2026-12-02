/* GOAT OF UGC — Reel 1 "Environment" (1080×1920, 30 fps, 24.5 s).
   Glowing stick-figure allegory on a black void, one accent colour (lime = growth, red = the evil eye).
   Six scenes, six settings, six lights, six camera moves (none used before, none repeated):
   S1 bokeh resolve · S2 spotlight-iris sweep · S3 heartbeat pulse + RGB split · S4 clock-hand pivot · S5 tilt-shift sweep · S6 barn-door reveal */
import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {useFonts} from '../../vc/kit';
import {Mark} from '../kit';
import {FIG_LIME, FIG_RED, Fig, PROUD, PULL, REACH_DOWN, Reflect, SLUMP, SLUMP_REACH, STAND, clap, k01, laugh, mix, type, walk} from './stick';

export const R1_DUR = 735;
const W = 1080, H = 1920;
const LIME = FIG_LIME, RED = FIG_RED;
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const lin = (f: number, a: number, b: number, x: number, y: number) => interpolate(f, [a, b], [x, y], cl);

/* scene table: [start, end] */
export const S = {s1: [0, 105], s2: [105, 225], s3: [225, 330], s4: [330, 435], s5: [435, 555], s6: [555, 735]} as const;
export const CAPS: [number, number, string][] = [
  [8, 105, 'HE STARTED MAKING MONEY ONLINE.'],
  [114, 225, 'HIS FRIENDS STARTED WATCHING.\nNOT SUPPORTING.'],
  [232, 330, "HE COULDN'T EVEN GET MONETISED."],
  [338, 435, 'HE ALMOST QUIT.'],
  [442, 555, 'UNTIL ONE PERSON BELIEVED IN HIM.'],
  [570, 735, 'SOMETIMES YOUR ENVIRONMENT\nIS EVERYTHING.'],
];

/* ---------- shared set pieces ---------- */
export const Floor: React.FC<{y: number; tint?: string; edge?: number; mark?: boolean}> = ({y, tint = '#141416', edge = 0.22, mark = true}) => (
  <>
    <defs>
      <linearGradient id={`fl${y}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={tint} /><stop offset="1" stopColor="#050505" /></linearGradient>
    </defs>
    <rect x={-400} y={y} width={W + 800} height={H - y + 400} fill={`url(#fl${y})`} />
    <line x1={-400} y1={y} x2={W + 400} y2={y} stroke="#fff" strokeOpacity={edge} strokeWidth={2} />
    {mark && <text x={W / 2} y={y + 330} textAnchor="middle" fontFamily="Mono" fontSize={22} letterSpacing="0.5em" fill="#fff" opacity={0.13}>GOATOFUGC</text>}
  </>
);
export const Laptop: React.FC<{x: number; y: number; open?: number; glow?: number; s?: number}> = ({x, y, open = 1, glow = 1, s = 1}) => {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {glow > 0 && <path d="M-6 -30 L -200 -170 L -210 30 Z" fill={LIME} opacity={0.12 * glow} style={{filter: 'blur(16px)'}} />}
      <line x1={-70} y1={0} x2={0} y2={0} stroke="#E9E9E4" strokeWidth={9} strokeLinecap="round" />
      <g transform={`rotate(${-90 + 105 * open} 0 0)`}>
        <line x1={0} y1={0} x2={0} y2={-66} stroke={glow > 0 ? LIME : '#5A5A58'} strokeWidth={9} strokeLinecap="round" style={{filter: glow > 0 ? `drop-shadow(0 0 ${14 * glow}px ${LIME})` : undefined}} />
      </g>
    </g>
  );
};
export const Ticks: React.FC<{f: number; x: number; y: number; every?: number; n?: number}> = ({f, x, y, every = 14, n = 6}) => (
  <>
    {Array.from({length: n}).map((_, i) => {
      const t0 = i * every; const lf = f - t0; if (lf < 0 || lf > 40) return null;
      const v = [12, 40, 85, 26, 150, 64, 210, 90][i % 8];
      return <text key={i} x={x + ((i * 37) % 70) - 20} y={y - lf * 3.2} fontFamily="Anton" fontSize={44} fill={LIME} opacity={lin(lf, 0, 6, 0, 1) * lin(lf, 26, 40, 1, 0)} style={{filter: `drop-shadow(0 0 10px ${LIME})`}}>+£{v}</text>;
    })}
  </>
);
export const Card: React.FC<{subs: number; hours: number; state: 'no' | 'yes' | 'none'; stamp?: number; s?: number}> = ({subs, hours, state, stamp = 0, s = 1}) => {
  const Bar: React.FC<{l: string; v: number; max: number; y: number}> = ({l, v, max, y}) => (
    <g transform={`translate(0 ${y})`}>
      <text x={0} y={0} fontFamily="Mono" fontSize={24} letterSpacing="0.12em" fill="#fff" opacity={0.75}>{l}</text>
      <text x={560} y={0} textAnchor="end" fontFamily="Mono" fontSize={24} fill="#fff">{Math.round(v).toLocaleString('en-GB')} / {max.toLocaleString('en-GB')}</text>
      <rect x={0} y={18} width={560} height={18} rx={9} fill="#2A2A2C" />
      <rect x={0} y={18} width={560 * Math.min(1, v / max)} height={18} rx={9} fill={v >= max ? LIME : '#F4F4F0'} />
    </g>
  );
  return (
    <g transform={`scale(${s})`}>
      <rect x={-40} y={-80} width={640} height={300} rx={28} fill="#101012" stroke="#fff" strokeOpacity={0.18} strokeWidth={2} />
      <text x={0} y={-30} fontFamily="Anton" fontSize={40} fill="#fff" letterSpacing="0.04em">MONETISATION</text>
      <Bar l="SUBSCRIBERS" v={subs} max={1000} y={30} />
      <Bar l="WATCH HOURS" v={hours} max={4000} y={110} />
      {state !== 'none' && stamp > 0 && (
        <g transform={`translate(300 230) rotate(-7) scale(${1 + (1 - stamp) * 1.6})`} opacity={stamp}>
          <rect x={-190} y={-44} width={380} height={80} rx={12} fill="none" stroke={state === 'no' ? RED : LIME} strokeWidth={7} />
          <text x={0} y={18} textAnchor="middle" fontFamily="Anton" fontSize={52} fill={state === 'no' ? RED : LIME} letterSpacing="0.06em">{state === 'no' ? 'NOT ELIGIBLE' : 'MONETISED ✓'}</text>
        </g>
      )}
    </g>
  );
};
export const Svg: React.FC<{children: React.ReactNode; style?: React.CSSProperties; z?: number; py?: number}> = ({children, style, z = 1, py = 1250}) => (
  <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute', inset: 0, overflow: 'visible', ...style}}><g transform={`translate(540 ${py}) scale(${z}) translate(-540 ${-py})`}>{children}</g></svg>
);

/* ---------- S1: the grind — a dark bedroom, one lime laptop glow. Move: BOKEH RESOLVE ---------- */
const S1: React.FC<{f: number}> = ({f}) => {
  const blur = lin(f, 0, 42, 26, 0);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', inset: 0, filter: `blur(${blur}px)`}}>
        <Svg z={1.3} py={1180}>
          <rect x={740} y={700} width={170} height={200} fill="#9DB4FF" opacity={0.07} />
          <line x1={825} y1={700} x2={825} y2={900} stroke="#000" strokeWidth={8} /><line x1={740} y1={800} x2={910} y2={800} stroke="#000" strokeWidth={8} />
          <Floor y={1180} tint="#101012" />
          <Reflect floorY={1180}><Fig x={470} y={1180} pose={type(f)} s={1.45} grounded="hip" /><Laptop x={600} y={1176} s={1.45} /></Reflect>
          <Fig x={470} y={1180} pose={type(f)} s={1.45} grounded="hip" />
          <Laptop x={600} y={1176} s={1.45} />
          <Ticks f={f - 30} x={640} y={1010} />
        </Svg>
      </div>
      {blur > 1 && <Svg>{[[600, 1080, 70], [380, 940, 40], [760, 1200, 55], [520, 1300, 30], [300, 1150, 48]].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill={LIME} opacity={0.22 * (blur / 26)} style={{filter: 'blur(6px)'}} />)}</Svg>}
    </AbsoluteFill>
  );
};

/* ---------- S2: the friends — a cold hall of five, overhead strips. Move: SPOTLIGHT-IRIS SWEEP ---------- */
const FR = [[560, 1.02], [690, 0.92], [800, 0.84], [900, 0.77], [990, 0.71]] as const;
const S2: React.FC<{f: number}> = ({f}) => {
  const ix = lin(f, 0, 70, 1180, 470); // iris travels right → left
  const ignite = (x: number) => k01(f, (1180 - x) / 710 * 70 - 2, (1180 - x) / 710 * 70 + 10);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <Svg z={1.18} py={1220}>
        {FR.map(([x], i) => <rect key={i} x={x - 40} y={760 - i * 12} width={80} height={6} fill="#CFE3FF" opacity={0.25 * ignite(x)} style={{filter: 'blur(2px)'}} />)}
        <Floor y={1220} tint="#0E1014" />
        <Reflect floorY={1220}>{FR.map(([x, s], i) => <Fig key={i} x={x} y={1220 - (1 - s) * 260} pose={{...STAND, h: 168}} s={1.25 * s} flip color="#C9C9C6" />)}</Reflect>
        {FR.map(([x, s], i) => <Fig key={i} x={x} y={1220 - (1 - s) * 260} pose={{...STAND, h: 168 + 4 * Math.sin(f * 0.05 + i)}} s={1.25 * s} flip color={`rgb(${215 - i * 18},${215 - i * 18},${212 - i * 18})`} eye={ignite(x)} glow={0.6} />)}
        <Fig x={230} y={1300} pose={type(f)} s={1.25} grounded="hip" />
        <Laptop x={342} y={1296} s={1.25} />
      </Svg>
      {/* iris: everything dark except a soft circle, which stays open on the friends after the pass */}
      <AbsoluteFill style={{background: `radial-gradient(circle at ${ix}px 1050px, transparent ${lin(f, 70, 110, 220, 900)}px, rgba(0,0,0,${lin(f, 70, 120, 0.94, 0.55)}) ${lin(f, 70, 110, 330, 1200)}px)`}} />
    </AbsoluteFill>
  );
};

/* ---------- S3: the rejection — red backlight, a card in the foreground. Move: HEARTBEAT PULSE ---------- */
const BEATS = [14, 24, 52, 62, 88, 98];
const S3: React.FC<{f: number}> = ({f}) => {
  let p = 0; BEATS.forEach((b) => { const d = f - b; if (d >= 0 && d < 9) p = Math.max(p, Math.exp(-d * 0.45)); });
  const sc = 1 + 0.045 * p, rgb = 9 * p;
  const stamp = k01(f, 30, 40);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', inset: 0, transform: `scale(${sc})`, filter: `drop-shadow(${rgb}px 0 0 rgba(255,30,60,0.65)) drop-shadow(${-rgb}px 0 0 rgba(0,220,255,0.5))`}}>
        <Svg>
          <ellipse cx={600} cy={1180} rx={520} ry={260} fill={RED} opacity={0.16} style={{filter: 'blur(60px)'}} />
          <Floor y={1300} tint="#160A0C" />
          {[[400, 0.9], [560, 1], [720, 0.95], [860, 0.86]].map(([x, s], i) => <Fig key={i} x={x} y={1300} pose={laugh(f + i * 7)} s={1.15 * s} flip={i < 2 ? false : true} color="#B9B4B4" eye={1} glow={0.4} opacity={0.8} />)}
        </Svg>
        <div style={{position: 'absolute', left: 230, top: 1290}}>
          <Svg style={{left: 0, top: 0}}><g transform="translate(0 0)"><Card subs={lin(f, 0, 30, 380, 612)} hours={lin(f, 0, 30, 600, 1240)} state="no" stamp={stamp} /></g></Svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- S4: alone — a void, one cold cone. Move: CLOCK-HAND PIVOT (world turns about the bottom-left corner) ---------- */
const S4: React.FC<{f: number}> = ({f}) => {
  const rot = lin(f, 0, 105, 0, -7);
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', inset: 0, transform: `rotate(${rot}deg)`, transformOrigin: '0px 1920px'}}>
        <Svg z={1.3} py={1240}>
          <polygon points="420,380 640,380 820,1240 240,1240" fill="#CFE3FF" opacity={0.07} style={{filter: 'blur(10px)'}} />
          <Floor y={1240} tint="#0C0D10" />
          <ellipse cx={530} cy={1244} rx={230} ry={26} fill="#CFE3FF" opacity={0.1} />
          {[0, 1, 2, 3].map((i) => { const x = 700 + i * 70 + f * (3.2 + i * 0.6); const o = lin(x, 900, 1200, 1, 0); return <Fig key={i} x={x} y={1240 - i * 30} pose={walk(f * 0.32 + i)} s={1.05 - i * 0.08} color="#8A8A88" eye={o} glow={0.2} opacity={0.75 * o} />; })}
          <Reflect floorY={1240}><Fig x={500} y={1240} pose={SLUMP} s={1.35} grounded="hip" /></Reflect>
          <Fig x={500} y={1240} pose={SLUMP} s={1.35} grounded="hip" />
          <Laptop x={640} y={1236} s={1.35} open={0.06} glow={0} />
        </Svg>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- S5: support — lime rim light from the left. Move: TILT-SHIFT SWEEP (sharp band travels down) ---------- */
const S5World: React.FC<{f: number}> = ({f}) => {
  const walkIn = lin(f, 0, 40, -150, 360);
  const reach = k01(f, 38, 58), grab = k01(f, 60, 72), lift = k01(f, 74, 104);
  const sup = f < 40 ? walk(f * 0.34) : lift > 0 ? mix(REACH_DOWN, PULL, lift) : mix(STAND, REACH_DOWN, reach);
  const guy = lift > 0 ? mix(SLUMP_REACH, PROUD, lift) : mix(SLUMP, SLUMP_REACH, grab);
  return (
    <Svg z={1.3} py={1240}>
      <ellipse cx={120} cy={980} rx={420} ry={620} fill={LIME} opacity={0.12} style={{filter: 'blur(80px)'}} />
      <Floor y={1240} tint="#0F120A" />
      <Reflect floorY={1240}><Fig x={walkIn} y={1240} pose={sup} s={1.4} horns={1} /><Fig x={610} y={1240} pose={guy} s={1.35} flip grounded={lift > 0.5 ? 'feet' : 'hip'} /></Reflect>
      <Fig x={walkIn} y={1240} pose={sup} s={1.4} horns={1} />
      <Fig x={610} y={1240} pose={guy} s={1.35} flip grounded={lift > 0.5 ? 'feet' : 'hip'} />
      <Laptop x={760} y={1236} s={1.35} open={0.06} glow={0} />
    </Svg>
  );
};
const S5: React.FC<{f: number}> = ({f}) => {
  const band = lin(f, 0, 120, 760, 1260);
  const mask = (inv: boolean) => `linear-gradient(to bottom, ${inv ? 'black' : 'transparent'} ${band - 170}px, ${inv ? 'transparent' : 'black'} ${band - 60}px, ${inv ? 'transparent' : 'black'} ${band + 60}px, ${inv ? 'black' : 'transparent'} ${band + 170}px)`;
  return (
    <AbsoluteFill style={{background: '#000'}}>
      <div style={{position: 'absolute', inset: 0, filter: 'blur(9px) saturate(1.3)', WebkitMaskImage: mask(true)}}><S5World f={f} /></div>
      <div style={{position: 'absolute', inset: 0, WebkitMaskImage: mask(false)}}><S5World f={f} /></div>
    </AbsoluteFill>
  );
};

/* ---------- S6: the new environment — lime-lit floor, supporters. Move: BARN-DOOR REVEAL ---------- */
const S6: React.FC<{f: number}> = ({f}) => {
  const door = k01(f, 6, 40);
  const fill = k01(f, 30, 70);
  return (
    <AbsoluteFill style={{background: '#050603'}}>
      <Svg>
        <ellipse cx={540} cy={1240} rx={700} ry={300} fill={LIME} opacity={0.16} style={{filter: 'blur(70px)'}} />
        <Floor y={1280} tint="#1B2106" edge={0.5} />
        {Array.from({length: 13}).map((_, i) => <line key={i} x1={540} y1={1280} x2={-900 + i * 240} y2={1920} stroke={LIME} strokeOpacity={0.22} strokeWidth={2} />)}
        {[1340, 1420, 1530, 1680, 1880].map((y) => <line key={y} x1={-400} y1={y} x2={1480} y2={y} stroke={LIME} strokeOpacity={0.18} strokeWidth={2} />)}
        {[[180, 0.92, 0], [320, 1, 1], [760, 1, 0], [900, 0.92, 1]].map(([x, s, h], i) => <Fig key={i} x={x} y={1280 - (1 - s) * 200} pose={clap(f + i * 9)} s={1.15 * s} flip={x > 540} horns={h} color="#EDEDE8" glow={0.8} />)}
        <Reflect floorY={1280} o={0.22}><Fig x={540} y={1280} pose={PROUD} s={1.45} /></Reflect>
        <Fig x={540} y={1280} pose={PROUD} s={1.45} glow={1.4} />
        <Ticks f={f - 50} x={560} y={1060} every={11} n={8} />
        <g transform="translate(250 1500)"><Card subs={lin(f, 30, 70, 612, 1000)} hours={lin(f, 30, 70, 1240, 4000)} state="yes" stamp={k01(f, 72, 84)} s={0.95} /></g>
      </Svg>
      {/* end mark */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 1816, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14, opacity: k01(f, 120, 140)}}>
        <div style={{width: 54, height: 54, borderRadius: 27, background: LIME, display: 'flex', alignItems: 'center', justifyContent: 'center'}}><Mark size={46} /></div>
        <div style={{fontFamily: 'Mono', fontSize: 28, letterSpacing: '0.3em', color: '#fff'}}>@GOATOFUGC</div>
      </div>
      {/* the doors */}
      <div style={{position: 'absolute', top: 0, bottom: 0, left: 0, width: W / 2, background: '#000', transform: `translateX(${-door * W / 2}px)`, borderRight: `3px solid rgba(212,255,30,${0.8 * (1 - door)})`}} />
      <div style={{position: 'absolute', top: 0, bottom: 0, right: 0, width: W / 2, background: '#000', transform: `translateX(${door * W / 2}px)`, borderLeft: `3px solid rgba(212,255,30,${0.8 * (1 - door)})`}} />
    </AbsoluteFill>
  );
};

/* ---------- captions: tracked mono, typed on, upper third ---------- */
const Caption: React.FC<{f: number}> = ({f}) => {
  const c = CAPS.find(([a, b]) => f >= a && f < b); if (!c) return null;
  const [a, b, text] = c; const n = Math.floor((f - a) * 1.6); const shown = text.slice(0, n);
  const o = lin(f, b - 8, b, 1, 0);
  return (
    <div style={{position: 'absolute', left: 60, right: 60, top: 560, textAlign: 'center', fontFamily: 'Mono', fontSize: 38, lineHeight: 1.5, letterSpacing: '0.16em', color: '#fff', whiteSpace: 'pre-line', opacity: o, textShadow: '0 0 18px rgba(255,255,255,0.35)'}}>
      {shown.split('\n').map((line, i) => <div key={i}>{line.split(' ').map((w, j) => /MONEY|MONETISED|ENVIRONMENT|BELIEVED/.test(w) ? <span key={j} style={{color: LIME}}>{w} </span> : /WATCHING|NOT|QUIT/.test(w) ? <span key={j} style={{color: RED}}>{w} </span> : <span key={j}>{w} </span>)}</div>)}
    </div>
  );
};

export const GoatReel1: React.FC = () => {
  const ok = useFonts(); const f = useCurrentFrame();
  if (!ok) return null;
  const sc = (k: keyof typeof S) => f >= S[k][0] && f < S[k][1];
  const lf = (k: keyof typeof S) => f - S[k][0];
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      {sc('s1') && <S1 f={lf('s1')} />}
      {sc('s2') && <S2 f={lf('s2')} />}
      {sc('s3') && <S3 f={lf('s3')} />}
      {sc('s4') && <S4 f={lf('s4')} />}
      {sc('s5') && <S5 f={lf('s5')} />}
      {sc('s6') && <S6 f={lf('s6')} />}
      <Caption f={f} />
      {/* soft vignette + grain */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 55%, transparent 55%, rgba(0,0,0,0.7) 100%)', pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
