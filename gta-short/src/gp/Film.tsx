/* GTA 6 PLAYERS WOULDN'T SURVIVE BRITISH POLICE — "THE CONTROL ROOM".
   The whole film is one unbroken camera inside a police control room: a curved wall of 12 monitors that switch on one by one
   as Britain's advantage grows, a split-flap scoreboard above it, and a dispatch-log caption strip. Timed to the VO via cues.json. */
import React from 'react';
import {AbsoluteFill, Easing, useCurrentFrame} from 'remotion';
import {useFonts} from '../vc/kit';
import CUES from './cues.json';
import CAPS from './caps.json';
import {ANPR_U, Canvas, CamOpts, FONT, K, LinkChart, MH, MW, Tactics, clamp01, clock, drawCam, drawMap, k01, routeAt, sm} from './feeds';

export const GP_FPS = 30;
export const GP_DUR = 667.2;
const Q = CUES as Record<string, number>;
const c = (k: string) => { const v = Q[k]; if (v === undefined) throw new Error('cue ' + k); return v; };
const W = 1920, H = 1080, P = 1800;
const io = Easing.inOut(Easing.cubic);
const inOut = (t: number, a: number, b: number, fi = 0.3, fo = 0.3) => Math.min(k01(t, a, a + fi), 1 - k01(t, b - fo, b));
const pop = (t: number, t0: number) => (t < t0 ? 0 : 1 - Math.exp(-9 * (t - t0)) * Math.cos(12 * (t - t0)));

/* ---------- world: curved monitor wall ---------- */
const R = 4200, GX = 64, GY = 58;
const monPos = (i: number) => { const col = i % 4, row = Math.floor(i / 4); const a = ((col - 1.5) * (MW + GX)) / R; return {x: R * Math.sin(a), y: (row - 1) * (MH + GY), z: R * (1 - Math.cos(a)), a}; };
const BOARD = {x: 0, y: -(1.5 * MH + GY) - 300, z: 0};
type View = {x: number; y: number; z: number; yaw: number; d: number};
const viewOf = (v: number | 'wide' | 'board' | 'dive' | {m: number; dive?: boolean; d?: number}): View => {
  if (v === 'wide') return {x: 0, y: -300, z: 200, yaw: 0, d: -2650};
  if (v === 'board') return {x: 0, y: BOARD.y + 40, z: 0, yaw: 0, d: 380};
  const m = typeof v === 'number' ? v : (v as {m: number}).m; const p = monPos(m); const dive = typeof v === 'object' && (v as {dive?: boolean}).dive;
  const d = typeof v === 'object' && (v as {d?: number}).d !== undefined ? (v as {d: number}).d : dive ? 960 : 790;
  return {x: p.x, y: p.y - (dive ? 0 : 26), z: p.z, yaw: (p.a * 180) / Math.PI, d};
};
type KeyV = [number, Parameters<typeof viewOf>[0]];
const KEYS: KeyV[] = [
  [0, 5], [c('question') - 0.1, 'wide'], [c('score0') - 0.2, 'board'], [c('r1') - 0.4, 5],
  [c('informant') - 0.4, 0], [c('reallife') - 0.3, 4], [c('different1') - 0.2, 'wide'], [c('camera1') - 0.4, 1], [c('v1') - 0.3, 'board'],
  [c('r2') - 0.2, 5], [c('gotcaught') - 0.3, 4], [c('anpr') - 0.3, 8], [c('dpia') - 0.2, 6], [c('meaning') - 0.3, 4], [c('fullbeam') - 1.2, 0], [c('told') - 0.2, 4], [c('tworounds') - 0.2, 'board'],
  [c('r3') - 0.3, 5], [c('motorway') - 0.3, 7], [c('onestar') - 0.3, 5], [c('ram') - 0.3, 7], [c('notauto') - 0.3, 6], [c('dontchase') - 0.3, 4], [c('trained') - 0.3, 6], [c('stinger') - 0.3, 9],
  [c('v3') - 0.2, 'board'], [c('r4') - 0.3, 5], [c('famously') - 0.3, 10], [c('v4') - 0.2, 'board'],
  [c('r5') - 0.3, 5], [c('escalate') - 0.3, 10], [c('quieter') - 0.3, 'wide'], [c('v5') - 0.2, 'board'], [c('crashed') - 0.2, 'wide'], [c('software') - 0.2, 11],
  [c('r6') - 0.3, 5], [c('palantir') - 0.3, 11], [c('deal') - 0.3, 6], [c('mean') - 0.2, 'wide'], [c('sits') - 0.3, 11], [c('fair') - 0.3, 6], [c('v6') - 0.2, 'board'],
  [c('r7') - 0.3, 5], [c('twist') - 0.3, 3], [c('v7') - 0.2, 'board'], [c('addup') - 0.2, 'wide'], [c('final') - 0.3, 'board'], [c('realistic') - 0.3, 'wide'],
  [c('wayout') - 0.4, 0], [c('alley') - 0.5, {m: 0, dive: true}], [c('subscribe') - 0.4, 'wide'],
];
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const camAt = (t: number): View => {
  let i = 0; while (i + 1 < KEYS.length && KEYS[i + 1][0] <= t) i++;
  const cur = viewOf(KEYS[i][1]); if (i === 0) return cur;
  const prev = viewOf(KEYS[i - 1][1]); const dur = Math.min(1.5, Math.max(0.6, (KEYS[i + 1]?.[0] ?? 1e9) - KEYS[i][0] - 0.1));
  const k = io(clamp01((t - KEYS[i][0]) / dur)); const far = Math.hypot(cur.x - prev.x, cur.y - prev.y);
  const lift = far > 400 ? Math.sin(Math.PI * k) * Math.min(900, far * 0.45) : 0; // swing back along the wall on long moves
  return {x: lerp(prev.x, cur.x, k), y: lerp(prev.y, cur.y, k), z: lerp(prev.z, cur.z, k), yaw: lerp(prev.yaw, cur.yaw, k), d: lerp(prev.d, cur.d, k) - lift};
};
const project = (v: View, p: {x: number; y: number; z: number}) => {
  const b = (v.yaw * Math.PI) / 180; const dx = p.x - v.x, dy = p.y - v.y, dz = p.z - v.z;
  const qx = dx * Math.cos(b) + dz * Math.sin(b), qz = -dx * Math.sin(b) + dz * Math.cos(b) + v.d; const s = P / (P - qz);
  return {x: W / 2 + qx * s, y: H / 2 + dy * s, s};
};

/* ---------- schedule: when each monitor powers on ---------- */
const ON = [c('informant') - 0.2, c('doorbell'), c('bus'), c('shop'), c('britain'), 0.4, c('dpia'), c('motorway'), c('anpr'), c('tpac'), c('famously') - 0.4, c('software')];
const LABEL = ['CAM 01 · HIGH ST (COUNCIL)', 'CAM 02 · DOORBELL', 'CAM 03 · BUS FRONT', 'CAM 04 · SHOP', 'TACTICAL MAP', 'GAME LOGIC', 'INTEL', 'CAM 05 · M-WAY', 'ANPR · LIVE READS', 'TPAC', 'FIREARMS', 'LINK ANALYSIS'];

/* ---------- monitor contents ---------- */
const NoSignal: React.FC<{i: number; t: number}> = ({i, t}) => (
  <div style={{position: 'absolute', inset: 0, background: '#05070c', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 10}}>
    <div style={{fontFamily: FONT.mono, fontSize: 28, letterSpacing: '0.3em', color: `rgba(125,138,163,${0.35 + 0.1 * Math.sin(t * 2 + i)})`}}>NO SIGNAL</div>
    <div style={{fontFamily: FONT.mono, fontSize: 18, color: 'rgba(125,138,163,0.3)'}}>CH {String(i + 1).padStart(2, '0')}</div>
  </div>
);
const Cam: React.FC<{t: number; o: CamOpts}> = ({t, o}) => <Canvas dep={t} draw={(g, w, h) => drawCam(g, w, h, t, o)} />;

const mapState = (t: number) => {
  let u = -1; let stolen = 0;
  if (t >= c('britain')) u = 0.02;
  if (t >= c('reallife')) u = 0.02 + 0.2 * k01(t, c('reallife'), c('v1'));
  if (t >= c('r2')) u = 0.22 + 0.08 * k01(t, c('swap'), c('icon'));
  if (t >= c('stolen')) { stolen = 1; u = 0.3 + 0.62 * k01(t, c('stolen'), c('tworounds')); }
  if (t >= c('r3')) { stolen = 1; u = 0.92 + 0.06 * k01(t, c('r3'), c('wait')); }
  if (t >= c('v3')) u = 0.98;
  return {u, stolen, swapAt: c('icon'), anpr: k01(t, c('anpr'), c('anpr') + 0.8), trail: k01(t, c('trail'), c('trail') + 1), units: k01(t, c('wait'), c('wait') + 0.6) * (1 - k01(t, c('v3'), c('v3') + 1)),
    cams: [{kind: 'doorbell', t0: c('doorbell')}, {kind: 'shop', t0: c('shop')}, {kind: 'bus', t0: c('bus')}, {kind: 'dash', t0: c('dash')}, {kind: 'council', t0: c('council')}]};
};

const Neon: React.FC<{children: React.ReactNode; size?: number; col?: string}> = ({children, size = 64, col = K.mag}) => (
  <div style={{fontFamily: FONT.display, fontSize: size, lineHeight: 1.02, color: '#fff', textShadow: `0 0 18px ${col}, 0 0 42px ${col}`, letterSpacing: '0.02em'}}>{children}</div>
);
const Star: React.FC<{on: number; col?: string; s?: number}> = ({on, col = K.mag, s = 46}) => (
  <svg width={s} height={s} viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.8-6.2 3.8 1.6-7L2 9.2l7.1-.6z" fill={on ? col : 'none'} stroke={col} strokeWidth={1.4} opacity={0.35 + 0.65 * on} /></svg>
);
const GameRule: React.FC<{t: number}> = ({t}) => {
  const rules: [number, string, React.ReactNode][] = [
    [0, 'THE GAME\'S POLICE KNOW', <div key="f" style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginTop: 26}}>
      {[['YOUR FACE', 'face'], ['YOUR CLOTHES', 'clothes'], ['YOUR CAR', 'car'], ['YOUR PARTNER', 'partner']].map(([l, k]) => <div key={l} style={{padding: '16px 18px', border: `2px solid ${t > c(k) ? K.cyan : 'rgba(43,245,255,0.25)'}`, borderRadius: 10, fontFamily: FONT.mono, fontSize: 26, color: t > c(k) ? '#fff' : 'rgba(255,255,255,0.3)', boxShadow: t > c(k) ? `0 0 18px ${K.cyan}` : 'none'}}>{t > c(k) ? '■ ' : '□ '}{l}</div>)}</div>],
    [c('r1'), 'RULE 01 · NO WITNESS, NO REPORT', <div key="r1" style={{fontFamily: FONT.ui, fontSize: 30, color: '#e9e2ff', marginTop: 22, lineHeight: 1.3}}>Someone has to <b style={{color: K.cyan}}>see the crime</b>, or an <b style={{color: K.cyan}}>alarm</b> has to go off.
      <div style={{marginTop: 22, fontFamily: FONT.mono, fontSize: 20, color: 'rgba(255,255,255,0.65)', opacity: k01(t, c('gta5'), c('gta5') + 0.4)}}>GTA 5: one shot in an empty alley → police appear from nowhere</div>
      <div style={{marginTop: 10, fontFamily: FONT.mono, fontSize: 17, color: 'rgba(255,255,255,0.45)'}}>Rob Nelson, Rockstar North · IGN</div></div>],
    [c('r2'), 'RULE 02 · NEW CAR, NEW YOU', <div key="r2" style={{fontFamily: FONT.ui, fontSize: 30, color: '#e9e2ff', marginTop: 22, lineHeight: 1.3}}>Switch vehicles → the car icon on your wanted HUD <b style={{color: K.cyan}}>disappears</b>. Police drive straight past.</div>],
    [c('r3'), 'RULE 03 · OUTRUN THEM', <div key="r3" style={{marginTop: 22}}>
      {[[1, 'GET AWAY FAIRLY EASILY', c('onestar')], [3, 'ESCAPING BY CAR IS HARD', c('threestar')]].map(([n, l, t0]) => <div key={String(l)} style={{display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12, opacity: k01(t, Number(t0), Number(t0) + 0.4)}}>
        {Array.from({length: 6}).map((_, i) => <Star key={i} on={i < Number(n) ? 1 : 0} s={36} />)}<span style={{fontFamily: FONT.mono, fontSize: 22, color: '#fff', marginLeft: 10}}>{l}</span></div>)}
      <div style={{fontFamily: FONT.mono, fontSize: 22, color: K.cyan, opacity: k01(t, c('onfoot'), c('onfoot') + 0.4)}}>TIP: DITCH THE CAR → ON FOOT THROUGH THE ALLEYS</div></div>],
    [c('r4'), 'RULE 04 · EVERY COP CARRIES A GUN', <div key="r4" style={{fontFamily: FONT.ui, fontSize: 30, color: '#e9e2ff', marginTop: 22}}>A few stars and it turns into a <b style={{color: K.cyan}}>war</b>.</div>],
    [c('r5'), 'RULE 05 · SIX-STAR WANTED LEVEL', <div key="r5" style={{marginTop: 28}}><div style={{display: 'flex', gap: 12}}>{Array.from({length: 6}).map((_, i) => <Star key={i} on={k01(t, c('r5') + 0.4 + i * 0.35, c('r5') + 0.6 + i * 0.35)} s={78} />)}</div>
      <div style={{marginTop: 22, fontFamily: FONT.mono, fontSize: 22, color: 'rgba(255,255,255,0.7)', opacity: k01(t, c('stars5'), c('stars5') + 0.4)}}>GTA 5 STOPPED AT FIVE</div>
      </div>],
    [c('r6'), 'RULE 06 · BREAK CONTACT, THEY FORGET', <div key="r6" style={{marginTop: 28}}><div style={{display: 'flex', gap: 12}}>{Array.from({length: 4}).map((_, i) => <Star key={i} on={1 - k01(t, c('forgets'), c('forgets') + 2)} col={t > c('red') ? '#ff3b6b' : '#ffffff'} s={70} />)}</div>
      <div style={{fontFamily: FONT.mono, fontSize: 22, color: '#fff', marginTop: 20}}>{t < c('red') ? 'WHITE STARS · IN CONTACT' : t < c('forgets') ? 'RED STARS · STILL HUNTING' : 'GONE · THE GAME FORGETS'}</div></div>],
    [c('r7'), 'RULE 07 · CHANGE OUTFIT, SPLIT UP', <div key="r7" style={{fontFamily: FONT.ui, fontSize: 30, color: '#e9e2ff', marginTop: 22, lineHeight: 1.3}}>New clothes throw the police off. Splitting from your partner <b style={{color: K.cyan}}>lowers what they know</b>.</div>],
    [c('addup'), 'FINAL TALLY', <div key="f2" style={{fontFamily: FONT.display, fontSize: 120, color: '#fff', marginTop: 10, textShadow: `0 0 30px ${K.mag}`}}>1 TRICK WORKED</div>],
  ];
  let cur = rules[0]; for (const r of rules) if (t >= r[0]) cur = r;
  const g = (t * 40) % 60;
  return (
    <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#12001f 0%,#2a0038 55%,#05000a 100%)', overflow: 'hidden'}}>
      <svg width={MW} height={MH} style={{position: 'absolute', inset: 0, opacity: 0.55}}>
        {Array.from({length: 14}).map((_, i) => <line key={i} x1={MW / 2} y1={MH * 0.56} x2={MW / 2 + (i - 6.5) * 260} y2={MH} stroke={K.mag} strokeWidth={1.2} />)}
        {Array.from({length: 8}).map((_, i) => { const y = MH * 0.56 + Math.pow((i * 60 + g) / 480, 2) * MH * 0.44; return <line key={'h' + i} x1={0} y1={y} x2={MW} y2={y} stroke={K.mag} strokeWidth={1} />; })}
      </svg>
      <div style={{position: 'absolute', left: 48, top: 34, fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.3em', color: K.cyan}}>▶ GAME LOGIC · AS DESCRIBED BY ROCKSTAR</div>
      <div style={{position: 'absolute', left: 48, right: 48, top: 82}}><Neon size={58}>{cur[1]}</Neon>{cur[2]}</div>
    </div>
  );
};

const Card: React.FC<{title: string; src?: string; children: React.ReactNode; accent?: string}> = ({title, src, children, accent = K.bat}) => (
  <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg,#0b1222,#060a14)', padding: '30px 40px', boxSizing: 'border-box'}}>
    <div style={{display: 'flex', alignItems: 'center', gap: 14}}><div style={{width: 14, height: 14, background: accent}} /><div style={{fontFamily: FONT.mono, fontSize: 19, letterSpacing: '0.24em', color: accent}}>{title}</div></div>
    <div style={{marginTop: 20}}>{children}</div>
    {src && <div style={{position: 'absolute', left: 40, bottom: 22, fontFamily: FONT.mono, fontSize: 15, color: K.mute}}>SOURCE: {src}</div>}
  </div>
);
const Big: React.FC<{v: string; l: string; on: number; col?: string}> = ({v, l, on, col = K.ink}) => (
  <div style={{opacity: on, transform: `translateY(${(1 - on) * 14}px)`, marginBottom: 14}}><div style={{fontFamily: FONT.display, fontSize: 74, color: col, lineHeight: 1}}>{v}</div><div style={{fontFamily: FONT.mono, fontSize: 19, color: K.mute, letterSpacing: '0.1em'}}>{l}</div></div>
);
const countUp = (t: number, t0: number, to: number, dur = 1.6) => Math.round(to * Easing.out(Easing.cubic)(k01(t, t0, t0 + dur))).toLocaleString('en-GB');
const Intel: React.FC<{t: number}> = ({t}) => {
  if (t < c('notauto')) return <Card title="NATIONAL ANPR SERVICE" src="HOME OFFICE · NATIONAL ANPR SERVICE DPIA">
    <Big v={countUp(t, c('fixed'), 12076)} l="FIXED CAMERA SETS" on={k01(t, c('fixed'), c('fixed') + 0.3)} />
    <Big v={countUp(t, c('mobile'), 1878)} l="MOBILE ANPR CAMERAS" on={k01(t, c('mobile'), c('mobile') + 0.3)} />
    <Big v={countUp(t, c('reads'), 100000000, 2.4) + '+'} l="NUMBERPLATE READS · EVERY DAY" on={k01(t, c('reads'), c('reads') + 0.3)} col={K.bat} />
  </Card>;
  if (t < c('trained')) return <Card title="POLICE PURSUIT POLICY" src={t > c('kent') ? 'KENT POLICE · POLICY R06' : 'COLLEGE OF POLICING · PURSUIT GUIDANCE'}>
    <div style={{fontFamily: FONT.ui, fontSize: 34, color: K.ink, lineHeight: 1.3, opacity: k01(t, c('notauto'), c('notauto') + 0.4)}}>A pursuit is <b style={{color: K.bat}}>not automatic</b>. Officers keep weighing whether it's <b style={{color: K.bat}}>safe and proportionate</b>, the whole way through.</div>
    <div style={{marginTop: 26, padding: '18px 22px', borderLeft: `5px solid ${K.bat}`, fontFamily: FONT.uiR, fontSize: 28, color: '#d8e2f5', lineHeight: 1.35, opacity: k01(t, c('kent'), c('kent') + 0.4)}}>"Wherever possible, trying to prevent a pursuit from taking place must be a primary consideration."</div>
  </Card>;
  if (t < c('deal') - 0.5) return <Card title="WHO TURNS UP" src="POLICE PURSUIT POLICIES">
    <div style={{fontFamily: FONT.display, fontSize: 96, color: K.bat, lineHeight: 1}}>TPAC</div>
    <div style={{fontFamily: FONT.mono, fontSize: 26, color: K.ink, marginTop: 8, opacity: k01(t, c('tpac'), c('tpac') + 0.4)}}>TACTICAL PURSUIT AND CONTAINMENT</div>
    <div style={{display: 'flex', gap: 14, marginTop: 30}}>{['STINGER', 'THE BOX', 'STATIC STOP'].map((s, i) => <div key={s} style={{padding: '12px 18px', border: `2px solid ${K.bat}`, borderRadius: 8, fontFamily: FONT.mono, fontSize: 22, color: K.ink, opacity: k01(t, c('threemoves') + i * 0.3, c('threemoves') + 0.3 + i * 0.3)}}>{String(i + 1).padStart(2, '0')} {s}</div>)}</div>
  </Card>;
  if (t < c('contract') - 0.4) return <Card title="BIGGEST KNOWN POLICE DEAL IN ENGLAND SO FAR" src="THE REGISTER, 13 NOV 2026">
    <div style={{fontFamily: FONT.display, fontSize: 130, color: K.ink, lineHeight: 1, opacity: k01(t, c('deal'), c('deal') + 0.4)}}>PALANTIR</div>
    <div style={{fontFamily: FONT.mono, fontSize: 24, color: K.bat, marginTop: 14, opacity: k01(t, c('forces'), c('forces') + 0.4)}}>BEDFORDSHIRE · CAMBRIDGESHIRE · HERTFORDSHIRE</div>
    <div style={{fontFamily: FONT.mono, fontSize: 18, color: K.mute, marginTop: 6, opacity: k01(t, c('forces'), c('forces') + 0.4)}}>LED BY CAMBRIDGESHIRE CONSTABULARY</div>
  </Card>;
  if (t < c('nectar')) return <Card title="CONTRACT AWARD" src="THE REGISTER, 13 NOV 2026">
    <div style={{display: 'flex', alignItems: 'baseline', gap: 26}}><div style={{fontFamily: FONT.display, fontSize: 110, color: K.ink, lineHeight: 1}}>£{(10.1 * Easing.out(Easing.cubic)(k01(t, c('m101'), c('m101') + 1.2))).toFixed(1)}M</div><div style={{fontFamily: FONT.mono, fontSize: 24, color: K.bat}}>5 YEARS · TO OCT 2031</div></div>
    <div style={{fontFamily: FONT.mono, fontSize: 24, color: K.ink, marginTop: 12, opacity: k01(t, c('forces'), c('forces') + 0.4)}}>BEDFORDSHIRE · CAMBRIDGESHIRE · HERTFORDSHIRE</div>
    <div style={{fontFamily: FONT.mono, fontSize: 18, color: K.mute, marginTop: 6, opacity: k01(t, c('forces'), c('forces') + 0.4)}}>LED BY CAMBRIDGESHIRE CONSTABULARY · SUPPLIER: PALANTIR</div>
    <div style={{marginTop: 22, display: 'flex', gap: 14, alignItems: 'center', opacity: k01(t, c('clear'), c('clear') + 0.4)}}><div style={{padding: '10px 16px', background: K.bat, color: '#000', fontFamily: FONT.mono, fontSize: 20}}>POLICE → PAY → PALANTIR</div><div style={{fontFamily: FONT.mono, fontSize: 18, color: K.mute}}>not an investment in the police</div></div>
    <div style={{marginTop: 18, fontFamily: FONT.uiR, fontSize: 24, color: '#d8e2f5', opacity: k01(t, c('integration'), c('integration') + 0.4)}}>"an enterprise-wide data integration and analytics capability"{t > c('plain') && <span style={{color: K.bat}}> = many police systems, one place</span>}</div>
  </Card>;
  if (t < c('fair')) return <Card title="HOW WE GOT HERE" src="THE REGISTER · PRESS REPORTS, 2026">
    {[[c('nectar'), 'PROJECT NECTAR', 'These forces were already trialling Palantir software'], [c('met'), 'MET POLICE · £50M DEAL', 'Agreed with Palantir, then blocked by London mayor Sadiq Khan over how it was awarded'], [c('sued'), 'PALANTIR SUES', 'Legal challenge over the blocked contract'], [c('settled'), 'SETTLED · OCTOBER 2026', 'The case is settled']].map(([t0, h, d]) =>
      <div key={String(h)} style={{display: 'flex', gap: 18, marginBottom: 18, opacity: k01(t, Number(t0), Number(t0) + 0.4)}}><div style={{width: 16, height: 16, borderRadius: 99, background: K.bat, marginTop: 8}} /><div><div style={{fontFamily: FONT.mono, fontSize: 22, color: K.ink}}>{h}</div><div style={{fontFamily: FONT.uiR, fontSize: 21, color: '#aeb9cf'}}>{d}</div></div></div>)}
  </Card>;
  return <Card title="THE DEBATE" src="PRESS REPORTS, 2026">
    {[[c('supporters'), 'SUPPORTERS', 'Helps police solve serious cases faster', K.green], [c('critics'), 'CRITICS · INCLUDING MPs', 'Relying on US tech suppliers creates lock-in and a point of weakness', K.red], [c('campaigners'), 'PRIVACY CAMPAIGNERS', 'Have raised concerns too', K.amber]].map(([t0, h, d, col]) =>
      <div key={String(h)} style={{marginBottom: 20, paddingLeft: 18, borderLeft: `5px solid ${col}`, opacity: k01(t, Number(t0), Number(t0) + 0.4)}}><div style={{fontFamily: FONT.mono, fontSize: 22, color: String(col)}}>{h}</div><div style={{fontFamily: FONT.uiR, fontSize: 26, color: K.ink}}>{d}</div></div>)}
  </Card>;
};
const AnprLog: React.FC<{t: number}> = ({t}) => {
  const n = Math.floor((t - c('anpr')) / 0.55); const rows: {s: string; hit: boolean}[] = [];
  const roads = ['A-ROAD NB', 'RING RD E', 'HIGH ST W', 'M-WAY J4', 'A-ROAD SB', 'RING RD N'];
  for (let i = Math.max(0, n - 10); i <= n; i++) { const hit = t > c('flags') && i >= Math.floor((c('flags') - c('anpr')) / 0.55) && i % 3 === 0;
    rows.push({s: `${clock(c('anpr') + i * 0.55)}  ${hit ? 'LV26' : String.fromCharCode(65 + (i * 7) % 26) + String.fromCharCode(65 + (i * 11) % 26) + (10 + (i * 13) % 60)} ▮▮▮  ${roads[i % 6]}`, hit}); }
  return (
    <div style={{position: 'absolute', inset: 0, background: '#03070a', padding: '26px 34px', boxSizing: 'border-box'}}>
      <div style={{fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.24em', color: K.green, marginBottom: 14}}>AUTOMATIC NUMBERPLATE RECOGNITION · LIVE</div>
      {rows.map((r, i) => <div key={i} style={{fontFamily: FONT.mono, fontSize: 25, lineHeight: 1.45, color: r.hit ? '#fff' : 'rgba(92,255,168,0.8)', background: r.hit ? 'rgba(255,59,48,0.85)' : 'transparent', paddingLeft: 8}}>{r.s}{r.hit ? '   HIT · STOLEN' : ''}</div>)}
      {t > c('alert') && t < c('trail') + 4 && <div style={{position: 'absolute', right: 30, bottom: 26, padding: '14px 20px', border: `3px solid ${K.red}`, background: 'rgba(40,0,0,0.85)', fontFamily: FONT.mono, fontSize: 24, color: '#fff', opacity: Math.floor(t * 3) % 2 ? 1 : 0.6}}>ALERT SENT · LOCATION + DIRECTION</div>}
    </div>
  );
};
const Officer: React.FC<{lit: boolean; s?: number}> = ({lit, s = 64}) => (
  <svg width={s} height={s * 1.3} viewBox="0 0 40 52"><circle cx={20} cy={11} r={8} fill={lit ? K.bat : '#4c5870'} /><path d="M6 50 Q6 24 20 22 Q34 24 34 50 Z" fill={lit ? K.bat : '#4c5870'} /><rect x={11} y={2} width={18} height={5} rx={2} fill={lit ? '#000' : '#2b3446'} /></svg>
);
const Firearms: React.FC<{t: number}> = ({t}) => {
  if (t < c('arv')) return <Card title="HOW MANY OFFICERS ARE ARMED?" src="FULL FACT, 2018 · HOME OFFICE FIREARMS STATISTICS">
    <div style={{display: 'flex', gap: 34, alignItems: 'center'}}>
      <div style={{display: 'grid', gridTemplateColumns: 'repeat(5, 64px)', gap: 8}}>{Array.from({length: 20}).map((_, i) => <Officer key={i} lit={i === 12 && t > c('pct')} />)}</div>
      <div><Big v="≈5%" l="FIREARMS AUTHORISED" on={k01(t, c('pct'), c('pct') + 0.3)} col={K.bat} /><Big v="1 IN 20" l="ENGLAND & WALES" on={k01(t, c('onein20'), c('onein20') + 0.3)} /></div>
    </div>
  </Card>;
  if (t < c('escalate')) return <Card title="ARMED RESPONSE VEHICLE" src="POLICE FIREARMS COMMAND STRUCTURE">
    <div style={{fontFamily: FONT.display, fontSize: 92, color: K.ink, lineHeight: 1}}>ARV</div>
    <div style={{fontFamily: FONT.uiR, fontSize: 30, color: '#d8e2f5', marginTop: 12, lineHeight: 1.3}}>Cars of highly trained firearms officers whose job is to reach dangerous incidents <b style={{color: K.bat}}>fast</b>.</div>
    <div style={{display: 'flex', gap: 30, marginTop: 30, opacity: k01(t, c('specialists'), c('specialists') + 0.4)}}><div style={{fontFamily: FONT.mono, fontSize: 22, color: K.mute}}>GAME: EVERY COP · AVERAGE AIM</div><div style={{fontFamily: FONT.mono, fontSize: 22, color: K.bat}}>BRITAIN: FEW · SPECIALISTS</div></div>
  </Card>;
  const steps: [string, string][] = [['response', 'RESPONSE OFFICERS'], ['roads', 'ROADS POLICING'], ['heli', 'POLICE HELICOPTER'], ['armed', 'ARMED RESPONSE'], ['sfo', 'SPECIALIST FIREARMS TEAMS']];
  return <Card title="NO STARS ON SCREEN · STILL ESCALATING">
    {steps.map(([k, l], i) => <div key={k} style={{display: 'flex', alignItems: 'center', gap: 16, marginBottom: 12, marginLeft: i * 34, opacity: 0.25 + 0.75 * k01(t, c(k), c(k) + 0.3)}}>
      <div style={{width: 46, height: 46, borderRadius: 8, background: t > c(k) ? K.bat : '#1b2433', fontFamily: FONT.display, fontSize: 28, color: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>{i + 1}</div>
      <div style={{fontFamily: FONT.mono, fontSize: 28, color: K.ink}}>{l}</div></div>)}
  </Card>;
};
const TpacStandby: React.FC<{t: number}> = ({t}) => <Card title="TPAC · STANDBY"><div style={{fontFamily: FONT.display, fontSize: 110, color: Math.floor(t * 2) % 2 ? K.bat : '#7a6400'}}>STANDBY</div></Card>;

const content = (i: number, t: number): React.ReactNode => {
  switch (i) {
    case 0: if (t > c('wayout') - 0.5) return <Cam t={t} o={{kind: 'alley', label: 'CAM 12 · REAR ALLEY', seed: 31, runner: (tt) => (tt > c('alley') - 0.2 ? Math.min(0.85, (tt - c('alley') + 0.2) * 0.12) : null)}} />;
      return <Cam t={t} o={{kind: 'street', label: LABEL[0], seed: 11, peds: 7, phones: t > c('filming') ? 3 : 0, car: (tt) => (tt > c('fullbeam') - 3 && tt < c('trail') ? {z: 0.25 + 0.55 * k01(tt, c('fullbeam') - 3, c('trail')), lane: 0, beam: k01(tt, c('fullbeam') - 0.2, c('fullbeam') + 0.4), stolen: true, col: '#5a2a2a'} : {z: ((tt * 0.05) % 1) * 0.8 + 0.1, lane: 1})}} />;
    case 1: return <Cam t={t} o={{kind: 'doorbell', label: LABEL[1], seed: 22, peds: 2, car: (tt) => ({z: ((tt * 0.08) % 1), lane: 0})}} />;
    case 2: return <Cam t={t} o={{kind: 'bus', label: LABEL[2], seed: 33, peds: 3, car: (tt) => ({z: 0.35 + 0.1 * Math.sin(tt * 0.4), lane: -0.6})}} />;
    case 3: return <Cam t={t} o={{kind: 'shop', label: LABEL[3], seed: 44, outfit: (tt) => {
      if (tt > c('twist') && tt < c('cctv7') + 2) return {x: 0.5 - 0.16 * k01(tt, c('twist'), c('twist') + 4), coat: '#8a2b2b', s: 2.8};
      if (tt >= c('cctv7') + 2 && tt < c('v7') + 2) return {x: 0.34 + 0.16 * k01(tt, c('cctv7') + 2, c('v7')), coat: '#2b4f8a', s: 2.8};
      return {x: 0.3 + 0.4 * ((tt * 0.03) % 1), coat: '#4a5058', s: 1.6}; },
      tags: [{t0: c('twist') + 4.2, text: `IN ${clock(c('twist') + 4)}`, x: 330, y: 300}, {t0: c('cctv7') + 3, text: `OUT ${clock(c('cctv7') + 3)}`, x: 480, y: 300}]}} />;
    case 4: return <Canvas dep={t} draw={(g, w, h) => drawMap(g, w, h, t, mapState(t))} />;
    case 5: return <GameRule t={t} />;
    case 6: return <Intel t={t} />;
    case 7: return <Cam t={t} o={{kind: 'motorway', label: LABEL[7], seed: 55, chase: t > c('motorway') && t < c('different3') + 4 ? 1 : 0}} />;
    case 8: return <AnprLog t={t} />;
    case 9: return t < c('stinger') - 0.3 ? <TpacStandby t={t} /> : <Tactics t={t} t1={c('stinger')} t2={c('box')} t3={c('static')} />;
    case 10: return <Firearms t={t} />;
    case 11: return <LinkChart t={t} t0={c('software') + 0.8} t1={c('sits')} />;
  }
  return null;
};

const Monitor: React.FC<{i: number; t: number; v: View}> = ({i, t, v}) => {
  const p = monPos(i); const pr = project(v, p); const half = (MW / 2 + 40) * pr.s;
  const visible = pr.x + half > -40 && pr.x - half < W + 40 && pr.y + (MH / 2 + 60) * pr.s > -40 && pr.y - (MH / 2 + 60) * pr.s < H + 40;
  const on = t >= ON[i]; const boot = k01(t, ON[i], ON[i] + 0.35); const fresh = t - ON[i];
  return (
    <div style={{position: 'absolute', left: -MW / 2 - 16, top: -MH / 2 - 16, width: MW + 32, height: MH + 32, transform: `translate3d(${p.x}px,${p.y}px,${p.z}px) rotateY(${(-p.a * 180) / Math.PI}deg)`,
      background: 'linear-gradient(180deg,#16181d,#0b0c0f)', borderRadius: 10, boxShadow: on ? `0 0 60px rgba(120,170,255,${0.10 + 0.05 * Math.sin(t + i)})` : 'none'}}>
      <div style={{position: 'absolute', left: 16, top: 16, width: MW, height: MH, overflow: 'hidden', background: '#000'}}>
        {visible && (on ? <div style={{position: 'absolute', inset: 0, transform: `scaleY(${fresh < 0.35 ? Math.max(0.01, sm(boot)) : 1})`, filter: fresh < 0.6 ? `brightness(${1 + 1.6 * (1 - k01(t, ON[i], ON[i] + 0.6))})` : undefined}}>{content(i, t)}</div> : <NoSignal i={i} t={t} />)}
        <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(125deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0) 35%)', pointerEvents: 'none'}} />
      </div>
      <div style={{position: 'absolute', left: 16, bottom: -34, fontFamily: FONT.mono, fontSize: 18, letterSpacing: '0.18em', color: on ? 'rgba(234,242,255,0.75)' : 'rgba(125,138,163,0.4)'}}><span style={{color: on ? K.green : '#444'}}>●</span> {LABEL[i]}</div>
    </div>
  );
};

/* ---------- scoreboard (split-flap) ---------- */
const VERDICTS: [string, string, 'B' | 'G'][] = [['v1', 'HARDER IN BRITAIN', 'B'], ['tworounds', 'THE CAR SWAP FAILS', 'B'], ['v3', 'DIFFERENT STYLE. SAME RESULT.', 'B'], ['v4', 'FEWER GUNS. SHARPER SPECIALISTS.', 'B'], ['v5', 'NO STARS ON SCREEN. SAME HEAT.', 'B'], ['v6', "JOINED-UP DATA DOESN'T FORGET", 'B'], ['v7', 'HALF WORKS · POINT TO THE GAME', 'G']];
const scoreAt = (t: number) => { let g = 0, b = 0; for (const [k, , w] of VERDICTS) if (t >= c(k) + 1.6) { if (w === 'B') b++; else g++; } return {g, b}; };
const Flap: React.FC<{v: number; t: number; changedAt: number; col: string}> = ({v, t, changedAt, col}) => {
  const k = k01(t, changedAt, changedAt + 0.45); const shown = k < 0.5 ? v - 1 : v; const fl = Math.abs(Math.cos(k * Math.PI));
  return (
    <div style={{width: 190, height: 250, position: 'relative', background: '#0d0f13', borderRadius: 14, boxShadow: 'inset 0 0 0 3px #22262e', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT.display, fontSize: 210, color: col, transform: `scaleY(${k > 0 && k < 1 ? Math.max(0.05, fl) : 1})`}}>{Math.max(0, shown)}</div>
      <div style={{position: 'absolute', left: 0, right: 0, top: 124, height: 3, background: '#000'}} />
    </div>
  );
};
const Board: React.FC<{t: number}> = ({t}) => {
  const s = scoreAt(t); const lastB = [...VERDICTS].filter(([k, , w]) => w === 'B' && t >= c(k) + 1.6).pop(); const lastG = [...VERDICTS].filter(([k, , w]) => w === 'G' && t >= c(k) + 1.6).pop();
  const a = k01(t, c('score0') - 0.6, c('score0'));
  return (
    <div style={{position: 'absolute', left: -800, top: -190, width: 1600, height: 380, transform: `translate3d(${BOARD.x}px,${BOARD.y}px,${BOARD.z}px)`, opacity: a,
      background: 'linear-gradient(180deg,#121419,#07080a)', borderRadius: 18, boxShadow: '0 0 80px rgba(242,196,0,0.12), inset 0 0 0 3px #262a31', display: 'flex', alignItems: 'center', justifyContent: 'space-around'}}>
      <div style={{textAlign: 'center'}}><div style={{fontFamily: FONT.mono, fontSize: 34, letterSpacing: '0.3em', color: K.mag, marginBottom: 12}}>THE GAME</div><Flap v={s.g} t={t} changedAt={lastG ? c(lastG[0]) + 1.6 : -9} col="#fff" /></div>
      <div style={{fontFamily: FONT.display, fontSize: 120, color: '#3a3f48'}}>—</div>
      <div style={{textAlign: 'center'}}><div style={{fontFamily: FONT.mono, fontSize: 34, letterSpacing: '0.3em', color: K.bat, marginBottom: 12}}>BRITAIN</div><Flap v={s.b} t={t} changedAt={lastB ? c(lastB[0]) + 1.6 : -9} col={K.bat} /></div>
    </div>
  );
};

/* ---------- screen-space overlays ---------- */
const BattStrip: React.FC<{w: number; h?: number}> = ({w, h = 18}) => (
  <div style={{width: w, height: h, display: 'flex'}}>{Array.from({length: Math.ceil(w / h)}).map((_, i) => <div key={i} style={{width: h, height: h, background: i % 2 ? K.bat : K.blue}} />)}</div>
);
const ROUNDS: [string, string][] = [['r1', 'GETTING REPORTED'], ['r2', 'THE CAR SWAP'], ['r3', 'THE CHASE'], ['r4', 'THE GUNS'], ['r5', 'SIX STARS'], ['r6', 'POLICE MEMORY'], ['r7', 'THE OUTFIT']];
const roundAt = (t: number) => { let r = -1; ROUNDS.forEach(([k], i) => { if (t >= c(k) - 0.3) r = i; }); return t > c('addup') ? -1 : r; };
const Slate: React.FC<{t: number}> = ({t}) => {
  const r = roundAt(t); if (r < 0) return null; const t0 = c(ROUNDS[r][0]) - 0.3; const a = inOut(t, t0, t0 + 3.4, 0.25, 0.4); if (a <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 70, display: 'flex', justifyContent: 'center', opacity: a, transform: `translateY(${(1 - a) * -20}px)`}}>
      <div style={{background: 'rgba(4,6,10,0.9)', padding: '18px 34px 20px', borderRadius: 8, boxShadow: '0 20px 60px rgba(0,0,0,0.6)'}}>
        <BattStrip w={640} h={16} />
        <div style={{display: 'flex', alignItems: 'baseline', gap: 22, marginTop: 14}}><div style={{fontFamily: FONT.mono, fontSize: 24, letterSpacing: '0.3em', color: K.bat}}>ROUND {r + 1}/7</div><div style={{fontFamily: FONT.display, fontSize: 64, color: K.ink, lineHeight: 1}}>{ROUNDS[r][1]}</div></div>
      </div>
    </div>
  );
};
const Verdict: React.FC<{t: number}> = ({t}) => {
  const v = VERDICTS.find(([k]) => t >= c(k) - 0.1 && t < c(k) + 3.6); if (!v) return null; const t0 = c(v[0]) - 0.1; const a = inOut(t, t0, t0 + 3.7, 0.12, 0.4); const k = pop(t, t0);
  const col = v[2] === 'B' ? K.bat : K.mag;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 210, display: 'flex', justifyContent: 'center', opacity: a}}>
      <div style={{transform: `scale(${1.6 - 0.6 * Math.min(1, k)}) rotate(-2deg)`, background: 'rgba(4,6,10,0.94)', border: `6px solid ${col}`, borderRadius: 10, padding: '16px 40px 20px', textAlign: 'center', boxShadow: `0 0 60px ${col}55`}}>
        <div style={{fontFamily: FONT.mono, fontSize: 24, letterSpacing: '0.4em', color: col}}>VERDICT</div>
        <div style={{fontFamily: FONT.display, fontSize: 76, color: K.ink, lineHeight: 1.05, whiteSpace: 'nowrap'}}>{v[1]}</div>
        <div style={{fontFamily: FONT.mono, fontSize: 22, color: col, marginTop: 6}}>{v[2] === 'B' ? '+1 BRITAIN' : '+1 THE GAME'}</div>
      </div>
    </div>
  );
};
const Captions: React.FC<{t: number}> = ({t}) => {
  const caps = CAPS as {t0: number; t1: number; text: string; w: number[]}[]; let i = -1; for (let j = 0; j < caps.length; j++) if (caps[j].t0 <= t + 0.05) i = j; if (i < 0) return null;
  const cur = caps[i]; const shown = cur.w.filter((x) => x <= t + 0.08).length; const words = cur.text.split(' '); const idle = t > cur.t1 + 1.6;
  const prev = caps.slice(Math.max(0, i - 2), i);
  return (
    <div style={{position: 'absolute', left: 240, right: 240, bottom: 34, background: 'rgba(3,5,8,0.82)', borderRadius: 6, padding: '12px 24px 14px', boxShadow: '0 0 0 1.5px rgba(92,255,168,0.25)', opacity: idle ? 0.55 : 1}}>
      {prev.map((p, j) => <div key={j} style={{fontFamily: FONT.mono, fontSize: 21, color: 'rgba(92,255,168,0.35)', whiteSpace: 'nowrap', overflow: 'hidden'}}>{clock(p.t0)}  CTRL › {p.text.toUpperCase()}</div>)}
      <div style={{fontFamily: FONT.mono, fontSize: 30, color: '#eafff2', whiteSpace: 'nowrap', overflow: 'hidden'}}><span style={{color: K.green}}>{clock(cur.t0)}  CTRL › </span>{words.slice(0, Math.max(1, Math.round((shown / cur.w.length) * words.length))).join(' ').toUpperCase()}<span style={{opacity: Math.floor(t * 3) % 2}}>▌</span></div>
    </div>
  );
};
const Recap: React.FC<{t: number}> = ({t}) => {
  const a = inOut(t, c('addup'), c('final') - 0.3, 0.3, 0.3); if (a <= 0) return null;
  const rows: [string, string, 'B' | 'G' | 'H'][] = [['s1', 'GETTING REPORTED · HARDER IN BRITAIN', 'B'], ['s2', 'THE CAR SWAP · FAILS', 'B'], ['s3', "THE CHASE · YOU'RE GETTING BOXED IN", 'B'], ['s4', 'THE GUNS · FEWER, SHARPER SPECIALISTS', 'B'], ['s5', 'SIX STARS · NO HUD, SAME HEAT', 'B'], ['s6', "PALANTIR · DATA THAT DOESN'T FORGET", 'B'], ['s7', 'CHANGING CLOTHES · HALF A CHANCE', 'G']];
  return (
    <div style={{position: 'absolute', left: 300, right: 300, top: 120, opacity: a, background: 'rgba(4,6,10,0.93)', borderRadius: 10, padding: '26px 40px', boxShadow: '0 30px 90px rgba(0,0,0,0.7)'}}>
      <BattStrip w={1240} h={14} />
      <div style={{fontFamily: FONT.display, fontSize: 52, color: K.ink, margin: '14px 0 10px'}}>THE CASE FILE</div>
      {rows.map(([k, l, w]) => <div key={k} style={{display: 'flex', alignItems: 'center', gap: 20, padding: '9px 0', borderTop: '1px solid #1d2330', opacity: k01(t, c(k) - 0.1, c(k) + 0.25)}}>
        <div style={{width: 150, fontFamily: FONT.mono, fontSize: 22, color: w === 'G' ? K.mag : K.bat}}>{w === 'G' ? 'GAME +1' : 'BRITAIN +1'}</div><div style={{fontFamily: FONT.mono, fontSize: 26, color: K.ink}}>{l}</div></div>)}
    </div>
  );
};
const Title: React.FC<{t: number}> = ({t}) => {
  const a = inOut(t, c('britain') - 0.2, c('score0') - 0.6, 0.3, 0.4); if (a <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 300, paddingTop: 60, paddingBottom: 60, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: a, background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(2,3,6,0.85), rgba(2,3,6,0))'}}>
      <BattStrip w={900} h={20} />
      <div style={{fontFamily: FONT.display, fontSize: 118, color: K.ink, lineHeight: 0.98, marginTop: 20, textAlign: 'center', textShadow: '0 10px 50px rgba(0,0,0,0.9)'}}>GTA 6 PLAYERS<br /><span style={{color: K.bat}}>VS BRITISH POLICE</span></div>
      <div style={{fontFamily: FONT.mono, fontSize: 26, letterSpacing: '0.3em', color: K.ink, marginTop: 18, opacity: k01(t, c('verdict0'), c('verdict0') + 0.4)}}>7 TRICKS · 7 VERDICTS · 1 SCORE</div>
    </div>
  );
};
const EndCard: React.FC<{t: number}> = ({t}) => {
  const a = k01(t, c('subscribe') + 0.4, c('subscribe') + 1); if (a <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 0, right: 0, top: 230, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: a}}>
      <div style={{width: 1180, background: 'rgba(8,12,22,0.95)', borderRadius: 16, padding: '30px 36px', boxShadow: `0 0 0 2px ${K.bat}55, 0 30px 90px rgba(0,0,0,0.7)`}}>
        <div style={{fontFamily: FONT.mono, fontSize: 22, letterSpacing: '0.25em', color: K.bat}}>DROP A COMMENT</div>
        <div style={{fontFamily: FONT.hero, fontSize: 58, color: K.ink, marginTop: 12, lineHeight: 1.1}}>{'Which GTA 6 trick would actually work in Britain?'.slice(0, Math.floor(k01(t, c('q2') - 0.3, c('q2') + 2.4) * 49))}<span style={{color: K.bat, opacity: Math.floor(t * 2) % 2}}>|</span></div>
      </div>
      <div style={{marginTop: 34, padding: '18px 46px', background: '#e62117', borderRadius: 10, fontFamily: FONT.uiB, fontSize: 40, color: '#fff', transform: `scale(${1 + 0.04 * Math.sin(t * 4)})`}}>SUBSCRIBE</div>
    </div>
  );
};

/* ---------- the room ---------- */
export const GpFilm: React.FC = () => {
  const ok = useFonts(); const t = useCurrentFrame() / GP_FPS;
  if (!ok) return <AbsoluteFill style={{background: K.bg}} />;
  const v0 = camAt(t); const sway = {x: Math.sin(t * 0.31) * 10, y: Math.sin(t * 0.23) * 6};
  const v = {...v0, x: v0.x + sway.x, y: v0.y + sway.y};
  const wide = clamp01(-v.d / 2300); const s = scoreAt(t); const r = roundAt(t);
  const dive = k01(t, c('alley') - 0.5, c('alley') + 1.0); const fade = k01(t, c('subscribe') - 1.2, c('subscribe') - 0.2) * (1 - k01(t, c('subscribe') + 0.2, c('subscribe') + 1.4));
  const blackout = k01(t, GP_DUR - 1.6, GP_DUR - 0.2);
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse 120% 80% at 50% 40%, #0b1220 0%, #04060a 60%, #020305 100%)', overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0, perspective: P, perspectiveOrigin: '50% 50%'}}>
        <div style={{position: 'absolute', left: W / 2, top: H / 2, width: 0, height: 0, transformStyle: 'preserve-3d', transform: `translateZ(${v.d}px) rotateY(${v.yaw}deg) translate3d(${-v.x}px,${-v.y}px,${-v.z}px)`}}>
          <Board t={t} />
          {Array.from({length: 12}).map((_, i) => <Monitor key={i} i={i} t={t} v={v} />)}
        </div>
      </div>
      {/* desk console in the foreground: visible on wide shots */}
      <div style={{position: 'absolute', left: -40, right: -40, bottom: -200 + 200 * wide, height: 190, background: 'linear-gradient(180deg,#0d1017,#050608)', borderTop: '2px solid #1e2430', opacity: wide}}>
        {Array.from({length: 22}).map((_, i) => <div key={i} style={{position: 'absolute', left: 80 + i * 86, top: 26, width: 8, height: 8, borderRadius: 9, background: i % 5 === 0 ? K.red : i % 3 === 0 ? K.bat : K.green, opacity: 0.4 + 0.6 * ((Math.floor(t * 2 + i) % 3) / 2)}} />)}
        <div style={{position: 'absolute', left: 620, top: 60, width: 680, height: 46, borderRadius: 8, background: 'linear-gradient(180deg,#171b24,#0c0e13)', boxShadow: '0 0 30px rgba(92,255,168,0.08)'}} />
      </div>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.6) 100%)'}} />
      {/* HUD: round + score */}
      {t > c('score0') + 1 && t < c('subscribe') && <div style={{position: 'absolute', right: 40, top: 32, display: 'flex', alignItems: 'center', gap: 14, background: 'rgba(4,6,10,0.8)', padding: '10px 18px', borderRadius: 8}}>
        <span style={{fontFamily: FONT.mono, fontSize: 20, color: K.mag}}>GAME {s.g}</span><span style={{fontFamily: FONT.mono, fontSize: 20, color: '#555'}}>·</span><span style={{fontFamily: FONT.mono, fontSize: 20, color: K.bat}}>BRITAIN {s.b}</span></div>}
      {r >= 0 && <div style={{position: 'absolute', left: 40, top: 32, fontFamily: FONT.mono, fontSize: 20, letterSpacing: '0.2em', color: 'rgba(234,242,255,0.8)', background: 'rgba(4,6,10,0.8)', padding: '10px 18px', borderRadius: 8}}><span style={{color: K.red}}>●</span> ROUND {r + 1}/7 · {ROUNDS[r][1]}</div>}
      {t < 9 && <div style={{position: 'absolute', left: 40, top: 34, fontFamily: FONT.mono, fontSize: 16, color: 'rgba(234,242,255,0.55)', opacity: inOut(t, 0.5, 9)}}>NOT AFFILIATED WITH ROCKSTAR GAMES · ALL VISUALS ILLUSTRATIVE</div>}
      <Title t={t} /><Slate t={t} /><Verdict t={t} /><Recap t={t} />
      {dive > 0 && <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${0.25 * dive})`}} />}
      <div style={{position: 'absolute', inset: 0, background: '#000', opacity: fade * 0.85}} />
      <EndCard t={t} />
      {t < c('subscribe') && <Captions t={t} />}
      <div style={{position: 'absolute', inset: 0, background: '#000', opacity: Math.max(1 - k01(t, 0, 0.8), blackout)}} />
    </AbsoluteFill>
  );
};
void ANPR_U; void routeAt;
