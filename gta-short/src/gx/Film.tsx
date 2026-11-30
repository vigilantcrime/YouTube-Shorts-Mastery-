/* GTA 6 IS WATCHING YOU — long-form, gameplay-led (PatientGTA overlay formula, Vigilant Crime palette).
   Base layer = the owner's gameplay, cut on VO cues with whip transitions and camera moves; on top: pills, document cards with
   highlighter sweeps, stamps, spotlights, chapter FILE bumpers, a theory ranking board, captions, progress bar. */
import React from 'react';
import {AbsoluteFill, Easing, OffthreadVideo, Sequence, staticFile, useCurrentFrame} from 'remotion';
import {useFonts} from '../vc/kit';
import CUES from './cues.json';
import CAPS from './caps.json';
import {Chip, Enter, Stamp, rp, inOut, pop, FONT} from '../bm/ui';

export const GX_FPS = 30;
export const GX_DUR = 367.6;
const Q = CUES as Record<string, number>;
const c = (k: string) => { const v = Q[k]; if (v === undefined) throw new Error('cue ' + k); return v; };
const W = 1920, H = 1080;
const VC = {navy: '#0A1A3A', ink: '#050B1A', blue: '#2F7BFF', blueL: '#8FC1FF', red: '#FF2E4A', white: '#FFFFFF', mute: '#9DB4D8', tape: '#FFD400', paper: '#F3EFE6'};

/* ---------- gameplay shots: [film start, clip, source in, move] ---------- */
type Move = 'in' | 'out' | 'left' | 'right' | 'rise' | 'drift' | 'roll' | 'still';
const SHOT = (k: string | number, clip: 1 | 2 | 3, src: number, mv: Move): [number, number, number, Move] => [typeof k === 'number' ? k : c(k), clip, src, mv];
const SHOTS: [number, number, number, Move][] = [
  SHOT(0, 1, 0, 'still'), SHOT('parent', 3, 0, 'drift'), SHOT('copies', 3, 30, 'in'), SHOT('tonight', 2, 158, 'rise'),
  SHOT('ch1', 2, 5, 'right'), SHOT('witness', 1, 45, 'in'), SHOT('alarm', 2, 60, 'out'), SHOT('description', 2, 75, 'drift'), SHOT('hat', 2, 85, 'left'), SHOT('outfit', 2, 95, 'roll'),
  SHOT('trunk', 2, 124, 'in'), SHOT('mask', 2, 100, 'out'), SHOT('neverface', 2, 108, 'rise'), SHOT('gpsc', 2, 140, 'right'), SHOT('outrun', 2, 135, 'drift'), SHOT('app', 2, 150, 'in'),
  SHOT('profile', 2, 50, 'out'), SHOT('love', 1, 12, 'left'), SHOT('ankle', 1, 15, 'in'), SHOT('escape', 1, 55, 'drift'), SHOT('question', 2, 165, 'rise'),
  SHOT('whoswatching', 3, 10, 'in'), SHOT('shiny', 3, 20, 'roll'), SHOT('noaccounts', 3, 36, 'out'), SHOT('stolen', 3, 44, 'drift'), SHOT('privacy', 2, 154, 'left'), SHOT('page', 2, 170, 'right'),
  SHOT('told2', 2, 115, 'in'), SHOT('stored', 2, 120, 'out'), SHOT('standard', 1, 60, 'drift'),
  SHOT('strange', 3, 2, 'in'), SHOT('compete', 3, 30, 'drift'), SHOT('think2', 1, 25, 'out'), SHOT(c('think2') + 1.8, 2, 62, 'left'), SHOT(c('think2') + 3.4, 2, 145, 'right'), SHOT('exactly', 3, 40, 'in'),
  SHOT('p2', 2, 112, 'rise'), SHOT('analysis', 2, 30, 'drift'), SHOT('p3', 1, 40, 'in'), SHOT('notproof', 2, 20, 'out'), SHOT('build', 2, 40, 'left'),
  SHOT('together', 2, 128, 'rise'), SHOT('t1', 1, 45, 'in'), SHOT('miners', 3, 12, 'drift'), SHOT('perfect', 1, 114, 'out'), SHOT('t2', 3, 30, 'in'), SHOT('t3', 2, 110, 'left'),
  SHOT('t4', 2, 150, 'drift'), SHOT('dark', 1, 50, 'out'), SHOT('fair', 2, 20, 'rise'), SHOT('ordinary', 1, 62, 'right'), SHOT('borderlands', 3, 48, 'in'), SHOT('limit', 2, 153, 'drift'),
  SHOT('irony', 1, 66, 'in'), SHOT('smart', 2, 165, 'out'), SHOT('comments', 1, 120, 'drift'),
];
/* banned source ranges in clip 1 (Lucia carrying someone over her shoulders) — the build fails if any shot touches them */
const BANNED: [number, number][] = [[73.5, 114], [136.5, 170]];
SHOTS.forEach((s, i) => { const end = (SHOTS[i + 1]?.[0] ?? GX_DUR) - s[0] + s[2]; if (s[1] === 1) for (const [a, b] of BANNED) if (s[2] < b && end > a) throw new Error(`shot ${i} uses banned clip-1 range ${a}-${b}`); if (s[1] === 3 && end > 59.4) throw new Error(`shot ${i} overruns clip 3`); });

/* card-stage windows: gameplay blurs and dims behind explanation cards */
const STAGE: [string, string][] = [['profile', 'love'], ['stolen', 'privacy'], ['guidelines', 'told2'], ['p1', 'compete'], ['p2', 'analysis'], ['segments', 'analysis'], ['ranked', 't1'], ['limit', 'irony'], ['comments', 'end']];
const stageAt = (t: number) => { let a = 0; for (const [s, e] of STAGE) a = Math.max(a, inOut(t, c(s) - 0.1, c(e) + 0.1, 0.35, 0.35)); return a; };

const moveTf = (mv: Move, lt: number, d: number) => {
  const k = Math.min(1, lt / Math.max(1, d)); const e = Easing.inOut(Easing.sin)(k);
  switch (mv) {
    case 'still': return 'none';
    case 'in': return `scale(${1.04 + 0.08 * e})`;
    case 'out': return `scale(${1.13 - 0.08 * e})`;
    case 'left': return `scale(1.1) translateX(${30 - 60 * e}px)`;
    case 'right': return `scale(1.1) translateX(${-30 + 60 * e}px)`;
    case 'rise': return `scale(1.09) translateY(${22 - 44 * e}px)`;
    case 'drift': return `scale(1.08) translate(${Math.sin(lt * 0.7) * 9}px, ${Math.cos(lt * 0.5) * 6}px)`;
    case 'roll': return `scale(1.1) rotate(${-0.8 + 1.6 * e}deg)`;
  }
};
const Gameplay: React.FC<{t: number}> = ({t}) => {
  const st = stageAt(t);
  return (
    <AbsoluteFill style={{filter: `saturate(${0.95 - 0.1 * st}) contrast(1.06) brightness(${1 - 0.28 * st})`}}>
      {SHOTS.map((s, i) => {
        const t0 = s[0], t1 = SHOTS[i + 1]?.[0] ?? GX_DUR; const f0 = Math.round(t0 * GX_FPS), dur = Math.max(1, Math.round(t1 * GX_FPS) - f0);
        if (t < t0 - 0.1 || t > t1 + 0.1) return null; const lt = t - t0; const whip = 1 - rp(lt, 0, 0.17, 0, 1, Easing.out(Easing.quad));
        return (
          <Sequence key={i} from={f0} durationInFrames={dur} layout="none">
            <AbsoluteFill style={{transform: `${moveTf(s[3], lt, t1 - t0)} scale(${1 + 0.06 * whip})`, filter: whip > 0.01 ? `blur(${10 * whip}px)` : undefined}}>
              <OffthreadVideo src={staticFile(`clips/c${s[1]}.mp4`)} startFrom={Math.round(s[2] * GX_FPS)} muted style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            </AbsoluteFill>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(10,26,58,0.18), rgba(5,11,26,0.28))', mixBlendMode: 'multiply'}} />
    </AbsoluteFill>
  );
};
const flashAt = (t: number) => { for (const s of SHOTS) { const d = t - s[0]; if (d >= 0 && d < 1 / 30) return 0.32; } return 0; };

/* ---------- overlay kit ---------- */
const Pill: React.FC<{t: number; t0: number; t1: number; x: number; y: number; text: string; v?: 'blue' | 'red' | 'dark' | 'gold'; icon?: string; size?: number}> = ({t, t0, t1, x, y, text, v = 'dark', icon, size = 30}) => (
  <Enter t={t} t0={t0} t1={t1} x={x} y={y} from="pop"><Chip text={(icon ? icon + '  ' : '') + text} v={v} size={size} mono={false} /></Enter>
);
const Title: React.FC<{text: string; size?: number; red?: boolean}> = ({text, size = 120, red}) => (
  <div style={{fontFamily: FONT.hero, fontSize: size, lineHeight: 0.95, color: '#fff', textAlign: 'center', WebkitTextStroke: `3px ${red ? VC.red : VC.blue}`, paintOrder: 'stroke fill',
    textShadow: `0 0 40px ${red ? 'rgba(255,46,74,0.5)' : 'rgba(47,123,255,0.5)'}, 0 8px 30px rgba(0,0,0,0.8)`, whiteSpace: 'pre-line'}}>{text}</div>
);
/* paper document with highlighter sweeps (patents, policies) */
const Doc: React.FC<{t: number; t0: number; head: string; sub: string; lines: {txt: string; hl?: number}[]; w?: number; stamp?: [number, string]; src?: string}> = ({t, t0, head, sub, lines, w = 980, stamp, src}) => (
  <div style={{width: w, background: VC.paper, borderRadius: 6, padding: '34px 44px 46px', boxShadow: '0 40px 90px rgba(0,0,0,0.65)', position: 'relative', transform: `rotate(${-1.2 + 0.4 * Math.sin(t * 0.3)}deg)`}}>
    <div style={{fontFamily: FONT.mono, fontSize: 20, letterSpacing: '0.2em', color: '#6b6457', borderBottom: '2px solid #222', paddingBottom: 10}}>{sub}</div>
    <div style={{fontFamily: FONT.hero, fontSize: 46, color: '#111', marginTop: 16, lineHeight: 1.08}}>{head}</div>
    {lines.map((l, i) => { const hk = l.hl !== undefined ? rp(t, l.hl, l.hl + 0.6) : 0; return (
      <div key={i} style={{position: 'relative', fontFamily: FONT.uiR, fontSize: 28, color: '#222', marginTop: 14, lineHeight: 1.3, opacity: rp(t, t0 + 0.2 + i * 0.12, t0 + 0.5 + i * 0.12)}}>
        <span style={{backgroundImage: `linear-gradient(90deg, rgba(255,212,0,0.75) ${hk * 100}%, transparent ${hk * 100}%)`, padding: '0 4px'}}>{l.txt}</span></div>); })}
    {stamp && <div style={{position: 'absolute', right: 40, bottom: 34}}><Stamp t={t} t0={stamp[0]} text={stamp[1]} size={56} /></div>}
    {src && <div style={{position: 'absolute', left: 44, bottom: 14, fontFamily: FONT.mono, fontSize: 15, color: '#7a7365'}}>SOURCE: {src}</div>}
  </div>
);
const Panel: React.FC<{title: string; children: React.ReactNode; w?: number; accent?: string; src?: string}> = ({title, children, w = 1100, accent = VC.blue, src}) => (
  <div style={{width: w, background: 'linear-gradient(160deg, rgba(14,37,82,0.96), rgba(5,11,26,0.96))', border: `2px solid ${accent}`, borderRadius: 16, padding: '28px 38px 40px', boxShadow: `0 30px 90px rgba(0,0,0,0.6), 0 0 40px ${accent}33`, position: 'relative'}}>
    <div style={{fontFamily: FONT.mono, fontSize: 20, letterSpacing: '0.26em', color: accent, marginBottom: 18}}>■ {title}</div>
    {children}
    {src && <div style={{position: 'absolute', left: 38, bottom: 12, fontFamily: FONT.mono, fontSize: 15, color: VC.mute}}>SOURCE: {src}</div>}
  </div>
);
const Spot: React.FC<{t: number; t0: number; t1: number; x: number; y: number; rx: number; ry: number; label?: string; lx?: number; ly?: number}> = ({t, t0, t1, x, y, rx, ry, label, lx, ly}) => {
  const a = inOut(t, t0, t1, 0.3, 0.3); if (a <= 0) return null;
  return (
    <AbsoluteFill style={{opacity: a, pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse ${rx}px ${ry}px at ${x}px ${y}px, rgba(0,0,0,0) 85%, rgba(2,6,16,0.78) 100%)`}} />
      <svg width={W} height={H} style={{position: 'absolute'}}><ellipse cx={x} cy={y} rx={rx * 0.92} ry={ry * 0.92} fill="none" stroke={VC.red} strokeWidth={5} strokeDasharray={`${2 * Math.PI * rx * rp(t, t0, t0 + 0.5)} 9999`} /></svg>
      {label && <div style={{position: 'absolute', left: lx ?? x, top: ly ?? y - ry - 70, transform: 'translateX(-50%)'}}><Chip text={label} v="red" size={26} mono={false} /></div>}
    </AbsoluteFill>
  );
};
const CHAPTERS: [string, string, string][] = [['ch1', '01', 'WHAT THE GAME KNOWS'], ['whoswatching', '02', "WHO'S WATCHING YOU"], ['strange', '03', 'THE PATENTS'], ['together', '04', 'FOUR THEORIES'], ['fair', '05', 'WHAT YOU CAN DO']];
const Bumper: React.FC<{t: number}> = ({t}) => {
  const ch = CHAPTERS.find(([k]) => t >= c(k) - 0.2 && t < c(k) + 2.2); if (!ch) return null; const t0 = c(ch[0]) - 0.2; const a = inOut(t, t0, t0 + 2.4, 0.15, 0.4);
  return (
    <AbsoluteFill style={{background: `rgba(5,11,26,${0.55 * a})`, alignItems: 'center', justifyContent: 'center', opacity: a}}>
      <div style={{fontFamily: FONT.mono, fontSize: 30, letterSpacing: '0.5em', color: VC.red}}>FILE {ch[1]}</div>
      <div style={{transform: `scale(${1.25 - 0.25 * rp(t, t0, t0 + 0.4)})`}}><Title text={ch[2]} size={128} /></div>
    </AbsoluteFill>
  );
};
const chapterNow = (t: number) => { let r: [string, string, string] | null = null; for (const ch of CHAPTERS) if (t >= c(ch[0])) r = ch; return r; };
const Captions: React.FC<{t: number}> = ({t}) => {
  const caps = CAPS as {t0: number; t1: number; text: string}[]; const cur = caps.find((x, i) => t >= x.t0 - 0.03 && t < (caps[i + 1]?.t0 ?? x.t1 + 0.6) && t < x.t1 + 0.5); if (!cur) return null;
  const k = pop(t, cur.t0 - 0.03); const words = cur.text.split(' ');
  const key = (w: string) => /^(GTA|Take-Two|Rockstar|ShinyHunters|patent|police|watching|tracker|GPS|you|subpoena|court|emergency|anonymous|spyware|ghost|AI|copies|messages|profile)/i.test(w);
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 88, display: 'flex', justifyContent: 'center', pointerEvents: 'none'}}>
      <div style={{display: 'flex', gap: 14, padding: '10px 22px', background: 'rgba(5,11,26,0.72)', borderRadius: 12, transform: `scale(${0.92 + 0.08 * Math.min(1, k)})`}}>
        {words.map((w, i) => <span key={i} style={{fontFamily: FONT.hero, fontSize: 56, color: key(w) ? VC.white : '#E8EEF8', background: key(w) ? (i % 2 ? VC.red : VC.blue) : 'transparent', padding: key(w) ? '0 10px' : 0, borderRadius: 6, lineHeight: 1.15}}>{w.toUpperCase()}</span>)}
      </div>
    </div>
  );
};
const Phone: React.FC<{t: number; t0: number}> = ({t, t0}) => {
  const scan = rp(t, t0 + 0.4, t0 + 2.4);
  return (
    <div style={{width: 300, height: 600, borderRadius: 44, background: '#0b0d12', border: '6px solid #2a2f3a', padding: 18, boxSizing: 'border-box', boxShadow: '0 30px 80px rgba(0,0,0,0.7)'}}>
      <div style={{fontFamily: FONT.mono, fontSize: 16, color: VC.mute, letterSpacing: '0.2em'}}>TRACKER SCAN</div>
      <svg width={252} height={252} style={{marginTop: 30}}><circle cx={126} cy={126} r={110} fill="none" stroke={VC.blue} strokeWidth={2} opacity={0.5} /><circle cx={126} cy={126} r={70} fill="none" stroke={VC.blue} strokeWidth={2} opacity={0.5} />
        <line x1={126} y1={126} x2={126 + 110 * Math.cos(t * 4)} y2={126 + 110 * Math.sin(t * 4)} stroke={VC.blueL} strokeWidth={3} />{scan > 0.8 && <circle cx={170} cy={90} r={9} fill={VC.red} />}</svg>
      <div style={{marginTop: 30, fontFamily: FONT.hero, fontSize: 30, color: scan > 0.8 ? VC.red : '#fff', textAlign: 'center'}}>{scan > 0.8 ? 'TRACKER FOUND' : `SCANNING ${Math.round(scan * 100)}%`}</div>
      <div style={{marginTop: 10, fontFamily: FONT.mono, fontSize: 13, color: VC.mute, textAlign: 'center'}}>ILLUSTRATION</div>
    </div>
  );
};
const Meter: React.FC<{t: number; t0: number; label: string; up: boolean; col: string}> = ({t, t0, label, up, col}) => { const k = rp(t, t0, t0 + 1.2); return (
  <div style={{width: 640, padding: '24px 30px', background: 'rgba(5,11,26,0.88)', borderRadius: 14, border: `2px solid ${col}`}}>
    <div style={{fontFamily: FONT.hero, fontSize: 46, color: '#fff'}}>{label}</div>
    <div style={{display: 'flex', alignItems: 'center', gap: 16, marginTop: 14}}><div style={{flex: 1, height: 22, background: '#1b2433', borderRadius: 11, overflow: 'hidden'}}><div style={{width: `${(up ? 0.35 + 0.55 * k : 0.6 - 0.45 * k) * 100}%`, height: '100%', background: col}} /></div>
      <div style={{fontFamily: FONT.hero, fontSize: 40, color: col}}>{up ? '▲' : '▼'}</div></div>
    <div style={{fontFamily: FONT.mono, fontSize: 18, color: VC.mute, marginTop: 8}}>CRIMINAL PROFILE</div>
  </div>); };

/* ---------- intro: a police surveillance HUD locks onto Jason and Lucia, then the twist ---------- */
const Bracket: React.FC<{x: number; y: number; w: number; h: number; col: string; k: number; label?: string; sub?: string; dx?: number}> = ({x, y, w, h, col, k, label, sub, dx = 0}) => {
  const s = 1.7 - 0.7 * k; const L = 26;
  return (
    <div style={{position: 'absolute', left: x - (w * s) / 2, top: y - (h * s) / 2, width: w * s, height: h * s, opacity: Math.min(1, k * 2)}}>
      <svg width={w * s} height={h * s} style={{position: 'absolute', overflow: 'visible'}}>{[[0, 0, 1, 1], [w * s, 0, -1, 1], [0, h * s, 1, -1], [w * s, h * s, -1, -1]].map(([px, py, dx, dy], i) =>
        <path key={i} d={`M${px} ${py + dy * L} L${px} ${py} L${px + dx * L} ${py}`} stroke={col} strokeWidth={5} fill="none" />)}</svg>
      {label && k > 0.6 && <div style={{position: 'absolute', left: '50%', bottom: '100%', transform: `translate(calc(-50% + ${dx}px),-10px)`, whiteSpace: 'nowrap', textAlign: 'center'}}>
        <div style={{display: 'inline-block', padding: '6px 12px', background: col, fontFamily: FONT.mono, fontSize: 20, color: '#fff', letterSpacing: '0.1em'}}>{label}</div>
        {sub && <div style={{fontFamily: FONT.mono, fontSize: 16, color: '#fff', marginTop: 4, textShadow: '0 2px 6px #000'}}>{sub}</div>}</div>}
    </div>
  );
};
const IntroHud: React.FC<{t: number}> = ({t}) => {
  const end = c('parent'); if (t > end + 0.4) return null;
  const a = 1 - rp(t, end - 0.2, end + 0.3); const glitch = t > c('unsettling') && t < c('parent') ? (Math.floor(t * 14) % 5 === 0 ? 1 : 0) : 0;
  const hudCol = t > c('unsettling') ? VC.red : '#ffffff'; const scan = ((t * 0.45) % 1) * H;
  const lock = (t0: number) => rp(t, t0, t0 + 0.45, 0, 1, Easing.out(Easing.cubic));
  const rows: [string, string, string][] = [['face', 'FACE', 'MATCHED'], ['car0', 'VEHICLE', 'GPS TRACKER FITTED'], ['scores', 'CRIMINAL PROFILE', 'SCORING…']];
  return (
    <AbsoluteFill style={{opacity: a, transform: glitch ? 'translateX(8px)' : undefined}}>
      <svg width={W} height={H} style={{position: 'absolute'}}>{[[60, 60, 1, 1], [W - 60, 60, -1, 1], [60, H - 60, 1, -1], [W - 60, H - 60, -1, -1]].map(([x, y, dx, dy], i) =>
        <path key={i} d={`M${x} ${y + dy * 70} L${x} ${y} L${x + dx * 70} ${y}`} stroke={hudCol} strokeWidth={4} fill="none" opacity={0.9} />)}
        <rect x={0} y={scan} width={W} height={3} fill={hudCol} opacity={0.25} /></svg>
      <div style={{position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.3em', color: hudCol, textShadow: '0 2px 8px #000'}}>
        <span style={{color: VC.red, opacity: Math.floor(t * 2) % 2 ? 1 : 0.3}}>●</span> LIVE · SUBJECT TRACKING · LEONIDA</div>
      <Bracket x={790} y={450} w={140} h={165} col={VC.red} k={lock(c('face') - 0.3)} label="SUBJECT 01 · FACE MATCH" sub="LUCIA" dx={-120} />
      <Bracket x={1050} y={450} w={140} h={165} col={VC.red} k={lock(c('face') + 0.4)} label="SUBJECT 02 · FACE MATCH" sub="JASON" dx={130} />
      <Bracket x={920} y={760} w={520} h={560} col={VC.blue} k={lock(c('gps'))} />
      <div style={{position: 'absolute', right: 80, top: 190, width: 430, padding: '20px 24px', background: 'rgba(5,11,26,0.72)', border: `2px solid ${hudCol}`, borderRadius: 10, opacity: rp(t, c('face') - 0.2, c('face') + 0.2)}}>
        <div style={{fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.24em', color: VC.blueL, marginBottom: 12}}>SUBJECT FILE</div>
        {rows.map(([k, l, v]) => <div key={k} style={{display: 'flex', justifyContent: 'space-between', gap: 10, padding: '9px 0', borderTop: '1px solid rgba(143,193,255,0.25)', opacity: rp(t, c(k) - 0.1, c(k) + 0.25)}}>
          <span style={{fontFamily: FONT.hero, fontSize: 26, color: '#fff'}}>{l}</span><span style={{fontFamily: FONT.mono, fontSize: 18, color: k === 'scores' ? VC.tape : VC.red, alignSelf: 'center'}}>{v}</span></div>)}
        <div style={{height: 10, background: '#1b2433', borderRadius: 5, marginTop: 10, opacity: rp(t, c('scores'), c('scores') + 0.3)}}><div style={{width: `${30 + 50 * rp(t, c('scores'), c('scores') + 2)}%`, height: '100%', background: VC.tape, borderRadius: 5}} /></div>
      </div>
      {t > c('unsettling') && <div style={{position: 'absolute', left: 0, right: 0, top: 220, display: 'flex', justifyContent: 'center', opacity: rp(t, c('unsettling'), c('unsettling') + 0.25)}}>
        <div style={{padding: '12px 26px', background: VC.red, fontFamily: FONT.mono, fontSize: 26, letterSpacing: '0.18em', color: '#fff'}}>⚠ THE MOST UNSETTLING SURVEILLANCE…</div></div>}
      {t > c('notinside') && <div style={{position: 'absolute', left: 0, right: 0, top: 430, display: 'flex', justifyContent: 'center', transform: `scale(${1.3 - 0.3 * rp(t, c('notinside'), c('notinside') + 0.3)})`}}>
        <div style={{fontFamily: FONT.hero, fontSize: 132, lineHeight: 0.95, color: '#fff', textAlign: 'center', textShadow: `${glitch ? 10 : 4}px 0 0 rgba(255,46,74,0.85), -${glitch ? 10 : 4}px 0 0 rgba(47,123,255,0.85), 0 10px 40px rgba(0,0,0,0.85)`}}>MIGHT NOT BE<br />INSIDE THE GAME</div></div>}
    </AbsoluteFill>
  );
};

/* ---------- the film ---------- */
export const GxFilm: React.FC = () => {
  const ok = useFonts(); const t = useCurrentFrame() / GX_FPS; if (!ok) return <AbsoluteFill style={{background: VC.ink}} />;
  const ch = chapterNow(t); const win = (a: string | number, b: string | number) => { const ta = typeof a === 'number' ? a : c(a), tb = typeof b === 'number' ? b : c(b); return t >= ta - 0.1 && t <= tb + 0.5; };
  const T = (k: string) => c(k);
  return (
    <AbsoluteFill style={{background: VC.ink, overflow: 'hidden'}}>
      <Gameplay t={t} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.5) 100%)'}} />

      {/* ===== HOOK: live surveillance HUD over the beach ===== */}
      <IntroHud t={t} />
      <Enter t={t} t0={T('parent')} t1={T('tonight') - 0.1} x={1390} y={330} from="right"><Panel title="TAKE-TWO · ROCKSTAR'S PARENT COMPANY" w={820} accent={VC.red}>
        <div style={{fontFamily: FONT.hero, fontSize: 46, color: '#fff', lineHeight: 1.1}}>OWNS A PATENT FOR A SYSTEM THAT <span style={{color: VC.red}}>LEARNS HOW YOU PLAY</span></div>
        {t > T('copies') && <div style={{fontFamily: FONT.hero, fontSize: 64, color: VC.tape, marginTop: 10, textShadow: '6px 0 0 rgba(47,123,255,0.6)'}}>…AND COPIES YOU</div>}</Panel></Enter>
      {win('tonight', 'ch1') && <div style={{position: 'absolute', left: 0, right: 0, top: 640, display: 'flex', justifyContent: 'center', gap: 28}}>
        {[['tonight', '01', 'CONFIRMED', VC.blue], ['patented', '02', 'PATENTED', VC.tape], ['theories', '03', 'THEORIES', VC.red]].map(([k, n, l, col]) => { const k0 = T(k); const kk = rp(t, k0, k0 + 0.45, 0, 1, Easing.out(Easing.back(1.4)));
          return <div key={l} style={{width: 360, padding: '20px 0', borderRadius: 16, background: 'rgba(5,11,26,0.82)', border: `3px solid ${col}`, transform: `translateY(${(1 - kk) * 50}px)`, opacity: kk, textAlign: 'center', boxShadow: `0 0 40px ${col}44`}}>
            <div style={{fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.3em', color: col}}>FILE {n}</div><div style={{fontFamily: FONT.hero, fontSize: 56, color: '#fff', marginTop: 6}}>{l}</div></div>; })}
      </div>}

      {/* ===== FILE 01 ===== */}
      <Pill t={t} t0={T('witness')} t1={T('description')} x={1400} y={260} text="A WITNESS SEES IT" icon="👁" v="blue" />
      <Pill t={t} t0={T('alarm')} t1={T('description')} x={1400} y={350} text="OR AN ALARM GOES OFF" icon="🚨" v="red" />
      {win('description', 'hat') && <Enter t={t} t0={T('description')} t1={T('hat')} x={1440} y={360} from="right"><Panel title="POLICE DESCRIPTION" w={620}>
        {['FACE', 'CLOTHES', 'CAR'].map((s, i) => <div key={s} style={{fontFamily: FONT.hero, fontSize: 54, color: '#fff', opacity: rp(t, T('description') + 0.5 + i * 0.5, T('description') + 0.8 + i * 0.5)}}>✓ {s}</div>)}</Panel></Enter>}
      <Pill t={t} t0={T('hat')} t1={T('outfit')} x={960} y={300} text="HAT / SUNGLASSES  ✕" v="dark" size={40} />
      <Enter t={t} t0={T('outfit')} t1={T('trunk') - 0.1} x={960} y={340} from="pop"><Title text={'FULL OUTFIT\nCHANGE'} size={120} /></Enter>
      <Pill t={t} t0={T('trunk') + 0.3} t1={T('mask')} x={960} y={250} text="SPARE CLOTHES IN THE TRUNK" icon="🧳" v="blue" size={38} />
      <Pill t={t} t0={T('mask')} t1={T('gpsc') - 0.1} x={560} y={280} text="MASK ON FOR THE JOB" icon="🎭" v="dark" />
      <Pill t={t} t0={T('neverface')} t1={T('gpsc') - 0.1} x={600} y={370} text="THEY MAY NEVER LEARN YOUR FACE" v="blue" />
      <Spot t={t} t0={T('gpsc') + 0.2} t1={T('app') - 0.1} x={115} y={960} rx={140} ry={95} label="GPS TRACKER · REPORTS YOUR POSITION" lx={460} ly={830} />
      <Pill t={t} t0={T('outrun')} t1={T('app') - 0.1} x={1400} y={300} text="OUTRUN THE SIGNAL · OR DUMP THE CAR" v="red" />
      <Enter t={t} t0={T('app')} t1={T('profile') - 0.1} x={1500} y={520} from="right"><Phone t={t} t0={T('app')} /></Enter>
      {win('profile', 'love') && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 30}}>
        <Enter t={t} t0={T('profile')} t1={T('love')} x={960} y={230} from="up"><Title text="CRIMINAL PROFILE" size={100} /></Enter>
        <Enter t={t} t0={T('clean') - 0.2} t1={T('love')} x={560} y={600} from="left"><Meter t={t} t0={T('clean')} label="CLEAN · PROFESSIONAL" up col="#3FD38A" /></Enter>
        <Enter t={t} t0={T('sloppy') - 0.2} t1={T('love')} x={1360} y={600} from="right"><Meter t={t} t0={T('sloppy')} label="SLOPPY · VIOLENT" up={false} col={VC.red} /></Enter>
      </AbsoluteFill>}
      <Pill t={t} t0={T('ankle') - 0.2} t1={T('escape')} x={600} y={280} text="LUCIA · ANKLE MONITOR" icon="⛓" v="red" size={38} />
      <Enter t={t} t0={T('escape')} t1={T('question') - 0.1} x={960} y={330} from="pop"><Title text={'A SYSTEM THAT\nWATCHES & SCORES'} size={110} /></Enter>
      <Enter t={t} t0={T('question') + 1.5} t1={T('whoswatching') - 0.2} x={960} y={420} from="pop"><Title text={"WHO'S WATCHING\nYOU?"} size={140} red /></Enter>

      {/* ===== FILE 02 ===== */}
      <Enter t={t} t0={T('april')} t1={T('stolen') - 0.1} x={600} y={360} from="left"><Panel title="APRIL 2026 · BREACH" w={760} accent={VC.red} src="HACKREAD · BITDEFENDER · MITIGA">
        <div style={{fontFamily: FONT.hero, fontSize: 60, color: '#fff'}}>SHINYHUNTERS</div>
        <div style={{fontFamily: FONT.uiR, fontSize: 28, color: '#d8e2f5', marginTop: 8, opacity: rp(t, T('thirdparty'), T('thirdparty') + 0.4)}}>Got in through a <b style={{color: VC.tape}}>third-party analytics tool</b></div>
        <div style={{fontFamily: FONT.uiR, fontSize: 26, color: '#d8e2f5', marginTop: 14, marginBottom: 18, opacity: rp(t, T('noaccounts'), T('noaccounts') + 0.4)}}>Rockstar: <b style={{color: '#3FD38A'}}>no impact on players</b></div></Panel></Enter>
      {win('stolen', 'privacy') && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}><Panel title="WHAT REPORTS SAY WAS IN THE LEAK" w={1100} accent={VC.tape} src="PRESS REPORTS ON THE LEAKED ANALYTICS EXPORTS, APRIL 2026">
        <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, marginBottom: 20}}>{['TELEMETRY', 'PLAYER SPENDING ANALYSIS', 'GEOGRAPHIC DATA', 'REVENUE DASHBOARDS'].map((s, i) => <div key={s} style={{padding: '18px 22px', border: `2px solid ${VC.tape}`, borderRadius: 10, fontFamily: FONT.hero, fontSize: 36, color: '#fff', opacity: rp(t, T('telemetry') + i * 0.7, T('telemetry') + 0.3 + i * 0.7)}}>{s}</div>)}</div>
        <div style={{fontFamily: FONT.hero, fontSize: 44, color: VC.tape, opacity: rp(t, T('measures'), T('measures') + 0.4)}}>HOW YOU PLAY · HOW YOU SPEND</div></Panel></AbsoluteFill>}
      <Enter t={t} t0={T('privacy')} t1={T('page') - 0.1} x={960} y={470} from="up"><Doc t={t} t0={T('privacy')} sub="TAKE-TWO PRIVACY POLICY" head="Covers every game Take-Two publishes" lines={[{txt: 'Works with third-party advertisers', hl: T('advertisers')}]} w={900} src="TAKE-TWO PRIVACY POLICY" /></Enter>
      <Pill t={t} t0={T('page')} t1={T('guidelines') - 0.1} x={960} y={300} text="A PAGE MOST PLAYERS HAVE NEVER SEEN" icon="📄" v="dark" size={38} />
      {win('guidelines', 'told2') && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}><Panel title="TAKE-TWO · GUIDELINES FOR LAW ENFORCEMENT" w={1300} src="TAKE2GAMES.COM/LAW-ENFORCEMENT">
        {[['subpoena', 'SUBPOENA', 'Name · email · IP address · recent private messages'], ['court', 'COURT ORDER', 'Friend list · older messages'], ['emergency', 'GENUINE EMERGENCY', 'May disclose without court paperwork']].map(([k, h, d], i) =>
          <div key={k} style={{display: 'flex', alignItems: 'center', gap: 26, padding: '16px 0', borderTop: i ? '1px solid #22324f' : 'none', opacity: rp(t, T(k), T(k) + 0.4)}}>
            <div style={{width: 340, fontFamily: FONT.hero, fontSize: 40, color: i === 2 ? VC.red : VC.blueL}}>{h}</div><div style={{fontFamily: FONT.uiR, fontSize: 32, color: '#fff'}}>{d}</div></div>)}
        <div style={{position: 'absolute', right: 40, top: -30}}><Stamp t={t} t0={T('emergency') + 1.2} text="NO PAPERWORK" size={50} /></div>
      </Panel></AbsoluteFill>}
      <Pill t={t} t0={T('told2')} t1={T('think') - 0.1} x={960} y={300} text="WOULD YOU BE TOLD? · THE PAGE DOESN'T SAY" v="red" size={38} />
      <Enter t={t} t0={T('stored')} t1={T('standard') - 0.1} x={960} y={380} from="pop"><Title text={'IF THEY CAN HAND IT OVER\nIT\'S BEING STORED'} size={86} /></Enter>
      {win('standard', 'strange') && <div style={{position: 'absolute', left: 0, right: 0, top: 260, display: 'flex', justifyContent: 'center', gap: 18}}>{['DISCORD', 'SONY', 'META'].map((s, i) => <div key={s} style={{opacity: rp(t, T('standard') + 0.8 + i * 0.3, T('standard') + 1.1 + i * 0.3)}}><Chip text={s + ' · SAME KIND OF PAGE'} v="dark" size={26} mono={false} /></div>)}</div>}
      {win('anonymous', 'strange') && <div style={{position: 'absolute', left: 0, right: 0, top: 420, display: 'flex', justifyContent: 'center'}}><Stamp t={t} t0={T('anonymous') + 0.2} text="NOT ANONYMOUS" size={110} /></div>}

      {/* ===== FILE 03 ===== */}
      {win('p1', 'compete') && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}><Doc t={t} t0={T('p1')} sub="PATENT 01 · US 10,471,357 · GRANTED 12 NOV 2019 · TAKE-TWO INTERACTIVE" head="Systems and methods for simulating a particular user"
        lines={[{txt: 'Learns and records how a user plays', hl: T('records')}, {txt: 'Plays that behaviour back as a simulated player', hl: T('records') + 1.6}]} stamp={[T('simulates'), 'GRANTED']} src="GOOGLE PATENTS · US10471357B2" /></AbsoluteFill>}
      {win('compete', 'think2') && <><Enter t={t} t0={T('compete')} t1={T('think2')} x={960} y={250} from="pop"><Title text={'OTHER PLAYERS VS\nA SIMULATED YOU'} size={92} /></Enter>
        <Spot t={t} t0={T('compete') + 0.6} t1={T('think2')} x={1400} y={420} rx={260} ry={300} label="SIMULATED PLAYER?" lx={1400} ly={90} /></>}
      {win('think2', 'p2') && <div style={{position: 'absolute', left: 0, right: 0, top: 240, display: 'flex', justifyContent: 'center', gap: 18}}>{[['HOW YOU ROB', 0], ['HOW YOU RUN', 1.8], ['HOW VIOLENT YOU ARE', 3.4]].map(([s, d]) => <div key={String(s)} style={{opacity: rp(t, T('think2') + Number(d), T('think2') + Number(d) + 0.3)}}><Chip text={String(s)} v="red" size={32} mono={false} /></div>)}</div>}
      {win('p2', 'analysis') && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
        {t < T('segments') - 0.2 ? <Doc t={t} t0={T('p2')} sub="PATENT 02 · US 11,738,272 · TAKE-TWO INTERACTIVE" head="Automatically generating custom game content based on player behaviour" lines={[{txt: 'Variants stored on a game server', hl: T('p2') + 3}]} src="VERDICT · GOOGLE PATENTS" />
          : <div style={{display: 'flex', alignItems: 'center', gap: 50}}>
            <div style={{display: 'flex', flexDirection: 'column', gap: 16}}>{['SEGMENT A', 'SEGMENT B', 'SEGMENT C'].map((s, i) => <div key={s} style={{padding: '18px 26px', borderRadius: 12, border: `2px solid ${[VC.blue, VC.tape, VC.red][i]}`, background: 'rgba(5,11,26,0.9)', fontFamily: FONT.hero, fontSize: 40, color: '#fff', opacity: rp(t, T('segments') + i * 0.4, T('segments') + 0.3 + i * 0.4)}}>{s}</div>)}</div>
            <div style={{fontFamily: FONT.hero, fontSize: 80, color: VC.blueL, opacity: rp(t, T('server') - 0.3, T('server'))}}>⟵</div>
            <div style={{padding: '30px 40px', borderRadius: 16, background: 'rgba(14,37,82,0.95)', border: `3px solid ${VC.blue}`, fontFamily: FONT.hero, fontSize: 52, color: '#fff', opacity: rp(t, T('server') - 0.3, T('server'))}}>🖥 GAME SERVER<div style={{fontFamily: FONT.mono, fontSize: 20, color: VC.mute, marginTop: 8}}>A VERSION PER SEGMENT</div></div></div>}
      </AbsoluteFill>}
      <Pill t={t} t0={T('analysis')} t1={T('p3') - 0.1} x={960} y={300} text='ONE PATENT ANALYSIS: "VIDEO GAME MONITORING" · KEY AREA' icon="🔎" v="dark" size={32} />
      {win('p3', 'notproof') && <Enter t={t} t0={T('p3')} t1={T('notproof') - 0.1} x={1340} y={470} from="right"><Doc t={t} t0={T('p3')} w={760} sub="PATENT 03 · US 10,503,963 · TAKE-TWO" head="Capturing a player's likeness on an in-game model at runtime" lines={[{txt: 'Geometry and texture of your face and body', hl: T('likeness') + 1}]} src="JUSTIA PATENTS" /></Enter>}
      {win('notproof', 'together') && <div style={{position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30}}><Stamp t={t} t0={T('notproof') + 0.2} text="A PATENT IS NOT PROOF" size={96} rot={-4} />
        {t > T('build') && <Chip text="BUT IT SHOWS WHAT A COMPANY WANTS TO OWN" v="blue" size={34} mono={false} />}</div>}

      {/* ===== FILE 04 ===== */}
      {win('ranked', 't1') && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}><Panel title="FOUR THEORIES · RANKED BY EVIDENCE" w={1300}>
        {[['1', 'STORY MODE IS A TEST LAB FOR ONLINE', 0.8], ['2', 'A GHOST VERSION OF YOU', 0.6], ['3', 'DIFFERENT PLAYERS, DIFFERENT GAME', 0.4], ['4', 'GETTING YOU USED TO BEING WATCHED', 0.25]].map(([n, s, e], i) =>
          <div key={String(n)} style={{display: 'flex', alignItems: 'center', gap: 22, padding: '12px 0', opacity: rp(t, T('ranked') + 0.3 + i * 0.25, T('ranked') + 0.6 + i * 0.25)}}>
            <div style={{width: 64, height: 64, borderRadius: 12, background: VC.blue, fontFamily: FONT.hero, fontSize: 40, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{n}</div>
            <div style={{flex: 1, fontFamily: FONT.hero, fontSize: 38, color: '#fff'}}>{s}</div>
            <div style={{width: 220, height: 14, background: '#1b2433', borderRadius: 7}}><div style={{width: `${Number(e) * 100 * rp(t, T('ranked') + 0.6 + i * 0.25, T('ranked') + 1.4 + i * 0.25)}%`, height: '100%', background: VC.tape, borderRadius: 7}} /></div></div>)}
      </Panel></AbsoluteFill>}
      {(() => { const TH: [string, string, string][] = [['t1', '1', 'STORY MODE = TEST LAB'], ['t2', '2', 'A GHOST VERSION OF YOU'], ['t3', '3', 'DIFFERENT PLAYERS, DIFFERENT GAME'], ['t4', '4', 'USED TO BEING WATCHED']];
        return TH.map(([k, n, s], i) => <Enter key={k} t={t} t0={T(k)} t1={(TH[i + 1] ? T(TH[i + 1][0]) : T('dark')) - 0.1} x={60} y={150} anchor="tl" from="left"><div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '12px 22px', background: 'rgba(5,11,26,0.9)', border: `2px solid ${VC.tape}`, borderRadius: 12}}><span style={{fontFamily: FONT.mono, fontSize: 22, color: VC.tape, letterSpacing: '0.2em'}}>THEORY {n}</span><span style={{fontFamily: FONT.hero, fontSize: 40, color: '#fff'}}>{s}</span></div></Enter>); })()}
      <Enter t={t} t0={T('miners')} t1={T('perfect') - 0.1} x={1240} y={560} from="right"><Panel title="FOUND IN THE GAME FILES (PRELOAD)" w={780} accent={VC.tape} src="INSIDER GAMING · GAMEREACTOR · PSN METADATA">
        {['"launchMultiplayerActivity"', '"joinSession"', '"launchActivity"'].map((s, i) => <div key={s} style={{fontFamily: FONT.mono, fontSize: 32, color: '#9effc9', marginBottom: 8, opacity: rp(t, T('miners') + 0.4 + i * 0.35, T('miners') + 0.6 + i * 0.35)}}>{s}</div>)}
        <div style={{fontFamily: FONT.uiR, fontSize: 24, color: '#d8e2f5', marginTop: 12, marginBottom: 18, opacity: rp(t, T('online'), T('online') + 0.4)}}>GTA 6 launched single-player only · online mode not dated</div></Panel></Enter>
      <Pill t={t} t0={T('perfect')} t1={T('t2') - 0.1} x={960} y={300} text="MILLIONS OF PLAYERS → BEHAVIOUR DATA" icon="📈" v="blue" size={36} />
      <Spot t={t} t0={T('t2') + 1} t1={T('nosign')} x={1400} y={420} rx={260} ry={300} label="YOUR PLAY STYLE → AI OPPONENT" lx={1300} ly={90} />
      {win('nosign', 't3') && <div style={{position: 'absolute', left: 0, right: 0, top: 380, display: 'flex', justifyContent: 'center'}}><Stamp t={t} t0={T('nosign')} text="NO SIGN OF IT YET" size={90} /></div>}
      {win('spenders', 't4') && <div style={{position: 'absolute', left: 0, right: 0, top: 300, display: 'flex', justifyContent: 'center', gap: 28}}>{[['PLAYER A', '$4.99'], ['PLAYER B', '$9.99'], ['PLAYER C', 'HARDER']].map(([p, v], i) =>
        <div key={p} style={{padding: '20px 28px', borderRadius: 14, background: 'rgba(5,11,26,0.9)', border: `2px solid ${VC.red}`, textAlign: 'center', opacity: rp(t, T('spenders') + i * 0.5, T('spenders') + 0.3 + i * 0.5)}}><div style={{fontFamily: FONT.mono, fontSize: 22, color: VC.mute}}>{p}</div><div style={{fontFamily: FONT.hero, fontSize: 58, color: '#fff'}}>{v}</div></div>)}</div>}
      {win('nobody', 't4') && <div style={{position: 'absolute', left: 0, right: 0, top: 560, display: 'flex', justifyContent: 'center'}}><Stamp t={t} t0={T('nobody') + 0.2} text="NOT SHOWN IN GTA" size={76} /></div>}
      {win('lpr', 'dark') && <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>{[[420, 380], [860, 300], [1300, 420], [1640, 330]].map(([x, y], i) => { const a = rp(t, T('lpr') + i * 0.5, T('lpr') + 0.3 + i * 0.5); const nx = [[860, 300], [1300, 420], [1640, 330]][i];
        return <g key={i} opacity={a}>{nx && t > T('linked') + i * 0.4 && <line x1={x} y1={y} x2={nx[0]} y2={nx[1]} stroke={VC.red} strokeWidth={4} strokeDasharray="10 8" />}<circle cx={x} cy={y} r={34} fill="rgba(5,11,26,0.9)" stroke={VC.red} strokeWidth={4} /><text x={x} y={y + 9} textAnchor="middle" fontFamily="Mono" fontSize={22} fill="#fff">📷</text><text x={x} y={y + 64} textAnchor="middle" fontFamily="Mono" fontSize={18} fill="#fff">SIGHTING {i + 1}</text></g>; })}</svg>}
      <Pill t={t} t0={T('linked')} t1={T('dark') - 0.1} x={960} y={620} text="THE DANGER: BEING LINKED ACROSS SIGHTINGS" v="red" size={34} />
      {win('dark', 'fair') && <>
        <Enter t={t} t0={T('dark')} t1={T('fair')} x={540} y={420} from="left"><Panel title="THE DARK READING" w={700} accent={VC.red}><div style={{fontFamily: FONT.hero, fontSize: 40, color: '#fff', marginBottom: 10}}>Being tracked starts to feel like normal life</div></Panel></Enter>
        <Enter t={t} t0={T('other')} t1={T('fair')} x={1380} y={420} from="right"><Panel title="THE OTHER READING" w={700}><div style={{fontFamily: FONT.hero, fontSize: 40, color: '#fff', marginBottom: 10}}>GTA has always mocked America: this is satire</div></Panel></Enter>
        <Enter t={t} t0={T('decide')} t1={T('fair')} x={960} y={720} from="pop"><Title text="YOU DECIDE" size={110} /></Enter></>}

      {/* ===== FILE 05 ===== */}
      <Enter t={t} t0={T('fair') + 2.3} t1={T('ordinary') - 0.1} x={960} y={380} from="pop"><Title text={'NOTHING HERE PROVES\nROCKSTAR IS SPYING'} size={90} /></Enter>
      {win('ordinary', 'borderlands') && <div style={{position: 'absolute', left: 0, right: 0, top: 280, display: 'flex', justifyContent: 'center', gap: 18}}>{['FIXING BUGS', 'BALANCING MISSIONS', 'CATCHING CHEATERS'].map((s, i) => <div key={s} style={{opacity: rp(t, T('ordinary') + 0.6 + i * 0.6, T('ordinary') + 0.9 + i * 0.6)}}><Chip text={'✓ ' + s} v="blue" size={32} mono={false} /></div>)}</div>}
      <Enter t={t} t0={T('borderlands')} t1={T('limit') - 0.1} x={960} y={460} from="up"><Doc t={t} t0={T('borderlands')} w={1000} sub="GEARBOX (TAKE-TWO STUDIO) · BORDERLANDS 4 · SEPT 2025" head={'"Take-Two does not use spyware in its games."'} lines={[{txt: 'Said in response to spying accusations over the terms of service', hl: T('spyware') + 0.6}]} src="PC GAMER · GAMESRADAR" /></Enter>
      {win('limit', 'irony') && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}><Panel title="LIMIT WHAT YOU SHARE" w={1240} accent="#3FD38A">
        {[['s1', 'Finish the first online setup, then play story mode offline'], ['s2', 'Turn off personalised ads and data sharing (PlayStation / Xbox)'], ['s3', "Submit a data request on Take-Two's website"], ['s4', 'Treat in-game messages as recorded']].map(([k, s], i) =>
          <div key={k} style={{display: 'flex', alignItems: 'center', gap: 20, padding: '12px 0', opacity: rp(t, T(k), T(k) + 0.35)}}>
            <div style={{width: 52, height: 52, borderRadius: 10, border: '3px solid #3FD38A', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.hero, fontSize: 36, color: '#3FD38A'}}>{t > T(k) + 0.6 ? '✓' : i + 1}</div>
            <div style={{fontFamily: FONT.hero, fontSize: 36, color: '#fff'}}>{s}</div></div>)}
      </Panel></AbsoluteFill>}
      <Enter t={t} t0={T('irony')} t1={T('smart') - 0.1} x={960} y={360} from="pop"><Title text={'WHILE YOU PLAY THEM\nYOU MIGHT BE WATCHED TOO'} size={84} /></Enter>
      {win('smart', 'comments') && <div style={{position: 'absolute', left: 0, right: 0, top: 330, display: 'flex', justifyContent: 'center', gap: 40}}>
        {[['SMART GAME DESIGN', VC.blue], ['SOMETHING DARKER', VC.red]].map(([s, col], i) => <div key={s} style={{padding: '30px 44px', borderRadius: 16, background: 'rgba(5,11,26,0.92)', border: `3px solid ${col}`, fontFamily: FONT.hero, fontSize: 58, color: '#fff', opacity: rp(t, T('smart') + i * 0.6, T('smart') + 0.3 + i * 0.6)}}>{s}</div>)}</div>}
      {win('comments', 'end') && <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 36}}>
        <div style={{width: 1180, background: 'rgba(14,37,82,0.96)', border: `2px solid ${VC.blue}`, borderRadius: 18, padding: '30px 38px'}}>
          <div style={{fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.25em', color: VC.blueL}}>💬 TELL ME IN THE COMMENTS</div>
          <div style={{fontFamily: FONT.hero, fontSize: 60, color: '#fff', marginTop: 12}}>{'Smart game design, or something darker?'.slice(0, Math.floor(rp(t, T('comments'), T('comments') + 2.2, 0, 1, (v) => v) * 39))}<span style={{opacity: Math.floor(t * 2) % 2}}>|</span></div></div>
        {t > T('subscribe') - 0.6 && <div style={{padding: '20px 52px', borderRadius: 12, background: '#e62117', fontFamily: FONT.uiB, fontSize: 44, color: '#fff', transform: `scale(${0.6 + 0.4 * Math.min(1, pop(t, T('subscribe') - 0.6))})`}}>SUBSCRIBE</div>}
      </AbsoluteFill>}

      {/* ===== chrome ===== */}
      <Bumper t={t} />
      <div style={{position: 'absolute', left: 44, top: 36, display: 'flex', alignItems: 'center', gap: 12, padding: '10px 18px', borderRadius: 10, background: 'rgba(5,11,26,0.8)'}}>
        <span style={{width: 12, height: 12, borderRadius: 9, background: VC.red, opacity: Math.floor(t * 1.6) % 2 ? 1 : 0.35}} /><span style={{fontFamily: FONT.display, fontSize: 28, color: '#fff', letterSpacing: '0.04em'}}>VIGILANT <span style={{color: VC.red}}>CRIME</span></span></div>
      {ch && t > c(ch[0]) + 2.2 && <div style={{position: 'absolute', right: 44, top: 36, padding: '10px 18px', borderRadius: 10, background: 'rgba(5,11,26,0.8)', fontFamily: FONT.mono, fontSize: 20, letterSpacing: '0.2em', color: '#fff'}}><span style={{color: VC.red}}>FILE {ch[1]}</span> · {ch[2]}</div>}
      <div style={{position: 'absolute', left: 0, bottom: 0, height: 7, width: `${(t / GX_DUR) * 100}%`, background: `linear-gradient(90deg, ${VC.red}, ${VC.blue})`}} />
      {t < 8 && <div style={{position: 'absolute', right: 44, bottom: 30, fontFamily: FONT.mono, fontSize: 15, color: 'rgba(255,255,255,0.6)', opacity: inOut(t, 0.5, 8)}}>GAMEPLAY CAPTURED BY THE CHANNEL · NOT AFFILIATED WITH ROCKSTAR GAMES</div>}
      {!win('comments', 'end') && <Captions t={t} />}
      <AbsoluteFill style={{background: '#fff', opacity: flashAt(t), pointerEvents: 'none'}} />
      <AbsoluteFill style={{background: '#000', opacity: Math.max(1 - rp(t, 0, 0.4), rp(t, GX_DUR - 1.2, GX_DUR - 0.1)), pointerEvents: 'none'}} />
    </AbsoluteFill>
  );
};
