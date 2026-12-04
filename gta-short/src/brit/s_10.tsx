/* No. 10 · The darkness itself (VO 29.6–92.0). */
import React from 'react';
import {C, E, Obj, Stage, W, H, clamp, kf, lerp, lookAt, mixHex, rnd, seg, Src, tex} from './kit';
import {A} from './timeline';
import {Hall, LIGHT, DOOR, LB, CEIL, mixLight} from './hall';
import {Pile, before, CARD_IDX} from './mail';
import {ArrivingCard, cardRest} from './entry';
import {SummerFront} from './fronts';
import {Flat, Fibre} from './paper';
import type {Shot} from './film';
import UK from './uk10m.json';

const T = {
  a: A('ten', 29) - 6, b: A('in the middle', 33) - 4, c: A('in the north', 39) - 4, d: A('millions', 42) - 4, e: A('for weeks', 49) - 4,
  f: A('seasonal', 56) - 6, g: A('hits', 61) - 6, h: A('add', 72) - 4, r: A("it's the darkest", 82) - 4,
};
/** VO word → frame relative to a shot start */
const rel = (start: number, phrase: string, after: number) => A(phrase, after) - start;

/* ---------- 10A: the card arrives at mat level; lift and tilt onto its back ---------- */
const A10: Shot['el'] = (f, d) => {
  const L = mixLight(LIGHT.dec740, LIGHT.dawn, 0.35);
  const R = cardRest(10), rz = (R.rot * Math.PI) / 180;
  const t = seg(f, 4, 42, E.lin);
  const flap = kf(f, [[0, 0], [3, 0.55], [12, 0.6], [16, 0.05], [19, 0.14], [23, 0]], E.out);
  const flip = seg(t, 0.1, 0.42, E.io);
  const titleP = seg(f, 46, 78, E.lin);
  // mat-level catch: low on the mat looking up at the letterbox, then follow the card down, then lift over it
  const ox = -Math.sin(rz), oy = Math.cos(rz);
  const low: [number, number, number] = [R.x + ox * 1150 + 180, R.y + oy * 1150, 110];
  const high: [number, number, number] = [R.x + ox * 640, R.y + oy * 640, 1080];
  const lift = seg(f, 38, 70, E.io);
  const from: [number, number, number] = [lerp(low[0], high[0], lift), lerp(low[1], high[1], lift), lerp(low[2], high[2], lift) + Math.sin(f * 0.06) * 6];
  const follow = seg(f, 10, 40, E.io);
  const lookIn: [number, number, number] = [0, DOOR.y, LB.z - 300];
  const card: [number, number, number] = [R.x, R.y, 0];
  const to: [number, number, number] = [lerp(lookIn[0], card[0], follow), lerp(lookIn[1], card[1], follow), lerp(lookIn[2], card[2], follow)];
  const cam = lookAt(from, to, {fov: lerp(52, 40, lift), roll: lerp(-6, 0, lift)});
  return (
    <>
      <Stage cam={cam} bg="#04050a">
        <Hall L={L} flap={flap} ceiling={false} />
        <Pile n={before(10)} L={L} />
        <ArrivingCard e={10} t={t} L={L} front={<SummerFront />} flip={flip} titleP={titleP} />
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 65% at 50% 55%, rgba(0,0,0,0) 45%, rgba(0,0,0,.5) 100%)'}} />
    </>
  );
};

/* ---------- 10B: paper rooftops; the sun sinks; the camera descends locked to it ---------- */
type Chim = [number, number];
const roofline = (seed: number, Wd: number, base: number, hMin: number, hMax: number) => {
  let x = -200, d = `M-200 ${base}`, i = 0; const chim: Chim[] = [], wins: [number, number][] = [];
  while (x < Wd + 200) {
    const w = 420 + rnd(i, seed) * 520, h = hMin + rnd(i, seed + 1) * (hMax - hMin), eave = h * 0.7;
    d += ` L${x} ${base - eave}`;
    if (rnd(i, seed + 2) < 0.55) d += ` L${x + w * 0.5} ${base - h} L${x + w} ${base - eave}`;
    else d += ` L${x + w * 0.18} ${base - h} L${x + w * 0.82} ${base - h} L${x + w} ${base - eave}`;
    if (rnd(i, seed + 3) < 0.8) chim.push([x + w * (0.25 + rnd(i, seed + 4) * 0.5), base - h + 30]);
    for (let k = 0; k < 2; k++) if (rnd(i * 3 + k, seed + 5) < 0.6) wins.push([x + w * (0.22 + k * 0.4), base - eave * (0.25 + rnd(i, seed + 6) * 0.35)]);
    x += w; i++;
  }
  return {d: d + ` L${Wd + 200} ${base} Z`, chim, wins};
};
const ROOFS = [roofline(11, 12000, 2600, 1150, 1650), roofline(23, 12000, 2600, 900, 1300), roofline(37, 12000, 2600, 700, 1050)];
const Roofs: React.FC<{k: number; col: string; lit: number; spire?: number; aerial?: boolean}> = ({k, col, lit, spire, aerial}) => {
  const R = ROOFS[k];
  return (
    <svg width="100%" height="100%" viewBox="0 0 12000 2600" preserveAspectRatio="none" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <path d={R.d} fill={col} />
      {spire !== undefined && <path d={`M${spire - 120} 1500 L${spire} 300 L${spire + 120} 1500 L${spire + 180} 1500 L${spire + 180} 2600 L${spire - 180} 2600 L${spire - 180} 1500Z`} fill={col} />}
      {R.chim.map(([x, y], i) => (
        <g key={i} fill={col}>
          <rect x={x - 60} y={y - 210} width={120} height={230} />
          <rect x={x - 70} y={y - 222} width={140} height={22} />
          {[-34, 0, 34].slice(0, 2 + (i % 2)).map((dx) => <rect key={dx} x={x + dx - 14} y={y - 282} width={28} height={64} rx={6} />)}
          {aerial && i % 3 === 0 && <path d={`M${x} ${y - 282} L${x} ${y - 520} M${x - 110} ${y - 470} L${x + 110} ${y - 470} M${x - 80} ${y - 420} L${x + 80} ${y - 420}`} stroke={col} strokeWidth={10} />}
        </g>
      ))}
      {lit > 0 && R.wins.map(([x, y], i) => (rnd(i, 81) < 0.55 ? <rect key={i} x={x} y={y} width={90} height={120} fill="#FFC56E" opacity={lit * (0.55 + rnd(i, 82) * 0.45) * clamp(lit * 3 - rnd(i, 83) * 2)} /> : null))}
    </svg>
  );
};
const fmtH = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60) % 60).padStart(2, '0')}`;
const SR = 8 + 4 / 60, SS = 15 + 53 / 60;
const DayRule: React.FC<{tp: number; op: number}> = ({tp, op}) => {
  const RW = 1480, x0 = (W - RW) / 2, hx = (h: number) => (h / 24) * RW;
  const night = tp > SS;
  return (
    <div style={{position: 'absolute', left: x0, top: 880, width: RW, height: 74, opacity: op, transform: 'rotate(-0.6deg)'}}>
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #E8CB86, #CFAE62)', borderRadius: 3, boxShadow: '0 10px 24px rgba(0,0,0,.55), inset 0 1px 0 rgba(255,250,220,.7)'}} />
      <div style={{position: 'absolute', left: 0, width: hx(SR), top: 0, bottom: 0, background: 'rgba(20,26,48,.72)', borderRadius: '3px 0 0 3px'}} />
      <div style={{position: 'absolute', left: hx(SS), right: 0, top: 0, bottom: 0, background: 'rgba(20,26,48,.72)', borderRadius: '0 3px 3px 0'}} />
      <div style={{position: 'absolute', left: hx(SR), width: hx(SS - SR), top: 0, bottom: 0, background: 'linear-gradient(180deg, rgba(255,226,140,.55), rgba(255,196,90,.35))'}} />
      {Array.from({length: 97}).map((_, i) => <div key={i} style={{position: 'absolute', left: hx(i / 4), top: 0, width: 2, height: i % 4 === 0 ? 26 : i % 2 === 0 ? 16 : 10, background: 'rgba(30,22,10,.8)'}} />)}
      {Array.from({length: 13}).map((_, i) => <div key={i} style={{position: 'absolute', left: hx(i * 2) - 20, width: 40, top: 30, textAlign: 'center', fontFamily: 'Type', fontWeight: 700, fontSize: 20, color: i * 2 > 8 && i * 2 < 16 ? '#3A2A08' : '#E8E2D0'}}>{i * 2}</div>)}
      <div style={{position: 'absolute', left: hx(12) - 9, top: -2, width: 18, height: 78, background: 'linear-gradient(90deg,#8A6A2A,#E6CC7A,#8A6A2A)', borderRadius: 3, opacity: 0.9}} />
      <div style={{position: 'absolute', left: hx(SR) - 90, top: -44, width: 180, textAlign: 'center', fontFamily: 'Sans', fontWeight: 700, fontSize: 19, letterSpacing: '0.12em', color: '#F6EBD0', textShadow: '0 2px 6px rgba(0,0,0,.8)'}}>SUNRISE 08:04</div>
      <div style={{position: 'absolute', left: hx(SS) - 90, top: -44, width: 180, textAlign: 'center', fontFamily: 'Sans', fontWeight: 700, fontSize: 19, letterSpacing: '0.12em', color: night ? '#FFD27A' : '#F6EBD0', textShadow: '0 2px 6px rgba(0,0,0,.8)'}}>SUNSET 15:53</div>
      <div style={{position: 'absolute', left: hx(tp) - 14, top: 78, width: 0, height: 0, borderLeft: '14px solid transparent', borderRight: '14px solid transparent', borderBottom: `20px solid ${night ? '#9DB2E0' : '#FFD45C'}`}} />
      <div style={{position: 'absolute', left: hx(tp) - 60, top: 100, width: 120, textAlign: 'center', fontFamily: 'Type', fontWeight: 700, fontSize: 22, color: '#F6EBD0', textShadow: '0 2px 6px rgba(0,0,0,.9)'}}>{fmtH(tp)}</div>
    </div>
  );
};
const B10: Shot['el'] = (f, d) => {
  const kFour = rel(T.b, 'four', 37);
  const sun = seg(f, 0, kFour + 4, (t) => E.sine(t) * 0.88 + t * 0.12);
  const ss = seg(f, kFour - 40, d, E.sine);
  const sunZ = lerp(3500, 820, sun);
  const camZ = lerp(2900, 940, seg(f, 0, kFour + 20, E.io));
  const cam = lookAt([-260 + f * 1.4, 5200, camZ], [520, -2700, lerp(sunZ, 1400, seg(f, kFour - 10, d, E.io)) * 0.86 + 120], {fov: 40, roll: lerp(1.5, -0.5, f / d)});
  const skyTop = mixHex('#5E86B8', '#0F1630', ss), skyMid = mixHex('#F0A56A', '#3A355E', ss), skyLow = mixHex('#FFD89A', '#B65A48', clamp(ss * 1.3));
  const tp = kf(f, [[0, 12.4], [kFour, SS], [d, 16.35]], E.sine);
  return (
    <>
      <Stage cam={cam} bg="#0b0d16">
        <Flat x={0} y={-3200} z={-2000} w={16000} h={11000} q={10}>
          <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${skyTop} 0%, ${skyMid} 62%, ${skyLow} 80%, ${skyLow} 100%)`}} />
        </Flat>
        <Obj p={[520, -2750, sunZ]} r={[-90, 0, 0]} w={900} h={900} flat>
          <div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,236,170,${0.55 * (1 - ss * 0.6)}) 0%, rgba(255,180,90,${0.25 * (1 - ss)}) 34%, rgba(0,0,0,0) 70%)`}} />
          <div style={{position: 'absolute', left: 270, top: 270, width: 360, height: 360, borderRadius: '50%', background: `radial-gradient(circle at 42% 38%, #FFF7D6, ${mixHex('#FFC15A', '#F0603A', sun)} 70%)`, boxShadow: 'inset -10px -14px 0 rgba(160,60,20,.18)'}} />
        </Obj>
        <Flat x={520} y={-2752} z={-2000} w={18} h={sunZ + 1820} op={0.85}><div style={{position: 'absolute', inset: 0, background: '#2a2018'}} /></Flat>
        {[-2190, -1290, -390].map((y, i) => <Flat key={y} x={0} y={y} z={-2600} w={12000} h={2420} q={8}><div style={{position: 'absolute', inset: 0, background: mixHex(['#8C6E86', '#5A4458', '#3A2A38'][i], ['#262B45', '#171A2E', '#0B0D18'][i], ss)}} /></Flat>)}
        <Flat x={0} y={-2200} z={-200} w={12000} h={2600} q={6}><Roofs k={0} col={mixHex('#8C6E86', '#262B45', ss)} lit={0} spire={7600} /></Flat>
        <Flat x={0} y={-1300} z={-200} w={12000} h={2600} q={6}><Roofs k={1} col={mixHex('#5A4458', '#171A2E', ss)} lit={ss * 0.6} aerial /></Flat>
        <Flat x={0} y={-400} z={-200} w={12000} h={2600} q={6}><Roofs k={2} col={mixHex('#3A2A38', '#0B0D18', ss)} lit={ss} aerial /></Flat>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(4,4,10,${0.5 + ss * 0.2}) 100%)`}} />
      <div style={{position: 'absolute', left: 64, top: 60, fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 40, color: '#F6EBD0', opacity: seg(f, 6, 20), textShadow: '0 2px 12px rgba(0,0,0,.6)'}}>London, 21 December 2025</div>
      <div style={{position: 'absolute', left: 66, top: 112, fontFamily: 'Sans', fontWeight: 700, fontSize: 26, letterSpacing: '0.16em', color: '#F6EBD0', opacity: seg(f, 12, 26), textShadow: '0 2px 10px rgba(0,0,0,.7)'}}>7 H 49 MIN OF DAYLIGHT</div>
      <DayRule tp={tp} op={seg(f, 4, 18)} />
      <Src text="Sunrise and sunset for London, 21 Dec 2025: timeanddate.com" op={seg(f, 10, 24)} />
    </>
  );
};

/* ---------- 10C: a dresser of jars, one per town; the light runs out as you go north ---------- */
const JARS: [string, string][] = [['Cardiff', '16:06'], ['London', '15:53'], ['Belfast', '15:59'], ['Manchester', '15:51'], ['Glasgow', '15:45'], ['Edinburgh', '15:40'], ['Inverness', '15:33'], ['Aberdeen', '15:27'], ['Kirkwall', '15:16'], ['Lerwick', '14:57']];
const SHELF_Z = [300, 980, 1660, 2340, 3020];
const mins = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const Jar: React.FC<{town: string; time: string; f: number}> = ({town, time, f}) => {
  const g = clamp((mins(time) - 14 * 60 - 40) / (16 * 60 + 6 - 14 * 60 - 40));
  const fl = 0.92 + 0.08 * Math.sin(f * 0.21 + town.length);
  return (
    <div style={{position: 'absolute', inset: 0}}>
      <div style={{position: 'absolute', left: 40, right: 40, top: 70, bottom: 0, borderRadius: '46px 46px 30px 30px', background: `radial-gradient(ellipse 60% 55% at 50% 58%, rgba(255,214,120,${0.95 * g * fl}) 0%, rgba(255,160,60,${0.55 * g * fl}) 45%, rgba(60,70,90,.35) 100%)`,
        boxShadow: `0 0 ${90 * g}px ${30 * g}px rgba(255,170,70,${0.35 * g}), inset 0 0 0 6px rgba(220,230,240,.35), inset 18px 0 30px rgba(255,255,255,.18)`}} />
      <div style={{position: 'absolute', left: 70, right: 70, top: 34, height: 52, borderRadius: 8, background: 'linear-gradient(180deg, #C9B07A, #7A6234)', boxShadow: '0 4px 8px rgba(0,0,0,.5)'}} />
      <div style={{position: 'absolute', left: 64, top: 230, width: 300, height: 150, background: '#F3EBD8', transform: 'rotate(-3deg)', boxShadow: '0 6px 12px rgba(0,0,0,.45)', borderRadius: 4, padding: '14px 0', textAlign: 'center'}}>
        <div style={{fontFamily: 'Caslon', fontSize: 46, lineHeight: 1, color: '#22283A'}}>{town}</div>
        <div style={{fontFamily: 'Type', fontWeight: 700, fontSize: 52, lineHeight: 1.2, color: C.redDeep}}>{time}</div>
      </div>
    </div>
  );
};
const C10: Shot['el'] = (f, d) => {
  const t = seg(f, 0, d, E.io);
  const cz = lerp(380, 3520, t);
  const cam = lookAt([lerp(-620, 380, t), 2250, cz], [lerp(-160, 60, t), 0, cz + 140], {fov: 40, roll: lerp(-3, 1, t)});
  return (
    <>
      <Stage cam={cam} bg="#0a0c12">
        <Flat x={0} y={-500} z={-800} w={7000} h={6000} q={5}><div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 50% 60% at 50% 50%, #2A2E3A, #0C0E14)'}} /><Fibre op={0.3} /></Flat>
        <Flat x={0} y={-40} z={-200} w={2300} h={4700} q={2}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #3A2414, #5A3A20 12%, #4A2E18 50%, #5A3A20 88%, #3A2414)', boxShadow: 'inset 0 0 80px rgba(0,0,0,.7)'}} />
          <div style={{position: 'absolute', left: 40, right: 40, top: 30, height: 190, background: 'linear-gradient(180deg, #6A4626, #3A2414)', borderRadius: '50% 50% 0 0 / 40% 40% 0 0', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
            <div style={{fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 52, color: '#E8D4A8', marginTop: 40}}>Sunset · 21 December 2025</div>
          </div>
        </Flat>
        {SHELF_Z.map((z, k) => (
          <React.Fragment key={k}>
            <Obj p={[0, 120, z]} w={2200} h={300} flat><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #2E1C10, #6A4626)'}} /></Obj>
            <Flat x={0} y={270} z={z - 70} w={2200} h={70}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #7A5430, #3A2414)'}} /></Flat>
            {[0, 1].map((j) => {
              const [town, time] = JARS[k * 2 + j];
              return <Flat key={j} x={j ? 470 : -470} y={140} z={z} w={430} h={560}><Jar town={town} time={time} f={f} /></Flat>;
            })}
          </React.Fragment>
        ))}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 70% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.55) 100%)'}} />
      <Src text="Sunset times for 21 Dec 2025: timeanddate.com · the further north, the earlier" op={seg(f, 6, 18)} />
    </>
  );
};

/* ---------- 10D: a moving panorama of one working day, watched from the stalls ---------- */
const PW = 11200, PH = 2000;
const Person: React.FC<{x: number; y: number; s?: number; col?: string; walk?: number; bag?: boolean}> = ({x, y, s = 1, col = '#14161E', walk = 0, bag}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`} fill={col}>
    <circle cx={0} cy={-300} r={46} />
    <path d="M-62 -250 L62 -250 L74 -60 L-74 -60Z" />
    <path d={`M-40 -64 L${-44 + walk * 30} 0 L${-20 + walk * 30} 0 L-8 -64Z M8 -64 L${22 - walk * 30} 0 L${46 - walk * 30} 0 L40 -64Z`} />
    {bag && <rect x={58} y={-170} width={70} height={90} rx={10} />}
  </g>
);
const Panorama: React.FC<{f: number}> = ({f}) => {
  const rain = (x0: number, x1: number) => Array.from({length: 60}).map((_, i) => { const x = x0 + rnd(i, 5) * (x1 - x0), y = ((rnd(i, 6) * PH + f * 38) % PH); return <line key={i} x1={x} y1={y} x2={x - 20} y2={y + 90} stroke="#9FB4D8" strokeWidth={4} opacity={0.35} />; });
  return (
    <svg width="100%" height="100%" viewBox={`0 0 ${PW} ${PH}`} preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
      <defs>
        <linearGradient id="pn_night" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#060A18" /><stop offset="1" stopColor="#1C2644" /></linearGradient>
        <linearGradient id="pn_day" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8EC0E8" /><stop offset="1" stopColor="#DDEBF4" /></linearGradient>
      </defs>
      {/* A: leaving home, 07:30 */}
      <rect x={0} y={0} width={4600} height={PH} fill="url(#pn_night)" />
      {Array.from({length: 40}).map((_, i) => <circle key={i} cx={rnd(i, 1) * 4600} cy={rnd(i, 2) * 700} r={4 + rnd(i, 3) * 4} fill="#E8EEF8" opacity={0.5} />)}
      <circle cx={600} cy={380} r={90} fill="#E9EDF2" opacity={0.85} />
      <rect x={900} y={700} width={1000} height={1300} fill="#3A2A26" />
      <rect x={1180} y={1060} width={440} height={940} fill="#1F3B2F" />
      <path d="M1180 1060 A220 140 0 0 1 1620 1060Z" fill="#FFC56E" />
      <rect x={980} y={820} width={200} height={240} fill="#FFC56E" opacity={0.85} />
      <rect x={1640} y={820} width={200} height={240} fill="#20263A" />
      <rect x={0} y={1820} width={4600} height={180} fill="#151A28" />
      <rect x={2300} y={700} width={26} height={1120} fill="#0C0F16" /><path d="M2250 700 L2376 700 L2350 620 L2276 620Z" fill="#FFB45E" /><circle cx={2313} cy={700} r={260} fill="#FFB45E" opacity={0.18} />
      <Person x={1880} y={1820} bag walk={Math.sin(f * 0.3)} />
      {/* B: bus stop in the rain, 07:45 */}
      <rect x={3000} y={900} width={1200} height={40} fill="#2A3040" />
      <rect x={3000} y={940} width={20} height={880} fill="#2A3040" /><rect x={4180} y={940} width={20} height={880} fill="#2A3040" />
      <rect x={3060} y={980} width={320} height={480} fill="#D8E4F0" opacity={0.9} />
      {[0, 1, 2, 3, 4, 5].map((r) => <rect key={r} x={3090} y={1010 + r * 70} width={260} height={18} fill="#4A5A70" opacity={0.6} />)}
      <Person x={3700} y={1820} bag />
      <Person x={3900} y={1820} s={0.92} />
      {rain(2800, 4600)}
      {/* C: the office, all day under strip lights */}
      <rect x={4600} y={0} width={3400} height={PH} fill="#E8E9E4" />
      <rect x={4700} y={420} width={3200} height={560} fill="url(#pn_day)" />
      <circle cx={4700 + ((f * 12) % 3200)} cy={560} r={70} fill="#FFF1B8" />
      {Array.from({length: 16}).map((_, i) => <rect key={i} x={4700 + i * 200} y={420} width={150} height={560} fill="#C8CCC8" opacity={0.86} />)}
      <rect x={4700} y={420} width={3200} height={560} fill="none" stroke="#9A9E9A" strokeWidth={14} />
      {[0, 1, 2, 3].map((i) => <g key={i}><rect x={4800 + i * 800} y={120} width={560} height={40} fill="#FFFFFF" /><rect x={4800 + i * 800} y={160} width={560} height={14} fill="#B8BCC0" /><rect x={4760 + i * 800} y={174} width={640} height={420} fill="#FFFFFF" opacity={0.12} /></g>)}
      {[0, 1, 2, 3].map((i) => <g key={i}><rect x={4760 + i * 800} y={1420} width={620} height={30} fill="#8A8E92" /><rect x={4900 + i * 800} y={1180} width={260} height={200} fill="#2A2E36" /><rect x={4920 + i * 800} y={1200} width={220} height={150} fill="#7FA6C8" /><rect x={5010 + i * 800} y={1380} width={40} height={40} fill="#2A2E36" /></g>)}
      <rect x={4600} y={1820} width={3400} height={180} fill="#A9A49A" />
      <Person x={5560} y={1800} col="#2A2E3A" />
      <text x={6300} y={360} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={70} letterSpacing="8" fill="#6A7280">DAYLIGHT 08:04 – 15:53</text>
      {/* D: walking home, 17:30 */}
      <rect x={8000} y={0} width={3200} height={PH} fill="url(#pn_night)" />
      <rect x={8400} y={760} width={1300} height={1060} fill="#2E3238" />
      <rect x={8480} y={960} width={1140} height={600} fill="#FFD890" opacity={0.92} />
      {[0, 1, 2, 3].map((i) => <rect key={i} x={8520 + i * 280} y={1220} width={200} height={300} fill="#C77A3A" opacity={0.55} />)}
      <rect x={8400} y={760} width={1300} height={150} fill="#7A1A24" />
      <text x={9050} y={860} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={84} fill="#F6EBD0">OPEN LATE</text>
      <rect x={10000} y={700} width={26} height={1120} fill="#0C0F16" /><path d="M9950 700 L10076 700 L10050 620 L9976 620Z" fill="#FFB45E" /><circle cx={10013} cy={700} r={260} fill="#FFB45E" opacity={0.18} />
      <rect x={8000} y={1820} width={3200} height={180} fill="#151A28" />
      <Person x={9900} y={1820} bag walk={Math.sin(f * 0.3 + 1)} />
      <rect x={10500} y={700} width={700} height={1300} fill="#3A2A26" />
      <rect x={10640} y={1060} width={440} height={940} fill="#1F3B2F" />
      <path d="M10640 1060 A220 140 0 0 1 11080 1060Z" fill="#FFC56E" />
    </svg>
  );
};
const TAGS: [number, string][] = [[1200, '07:30 · DARK'], [3600, '07:45 · DARK'], [6300, '08:30 – 17:00 · INDOORS'], [9300, '17:30 · DARK']];
const D10: Shot['el'] = (f, d) => {
  const t = f / d;
  const kStrip = rel(T.d, 'strip', 45), kHome = rel(T.d, 'home', 47), kAgain = rel(T.d, 'again', 48);
  const cx = kf(f, [[0, 1350], [rel(T.d, 'leave', 43), 1500], [kStrip - 18, 3700], [kStrip + 14, 5600], [kHome - 12, 7300], [kAgain, 9350], [d, 9800]], E.io);
  const WIN = 2800, sway = Math.sin(f * 0.05) * 40;
  const cam = lookAt([lerp(-1500, 1300, E.sine(t)), 4300, 1150 + sway], [lerp(-260, 200, t), 0, 1250], {fov: 40, roll: Math.sin(f * 0.04) * 0.8});
  return (
    <>
      <Stage cam={cam} bg="#07060a">
        <Obj p={[0, 1500, 0]} w={7000} h={3000} flat><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(0deg, #0a0809, #1C1310)'}} /></Obj>
        <Flat x={0} y={-500} z={300} w={WIN} h={PH} q={2}>
          <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#000'}}>
            <div style={{position: 'absolute', left: -(cx - WIN / 2) / 2, top: 0, width: PW / 2, height: PH / 2}}><Panorama f={f} /></div>
            {TAGS.map(([x, s]) => <div key={s} style={{position: 'absolute', left: (x - (cx - WIN / 2)) / 2 - 210, top: 40, width: 420, textAlign: 'center', fontFamily: 'Type', fontWeight: 700, fontSize: 42, color: '#F6EBD0', background: 'rgba(20,16,12,.55)', padding: '6px 0', borderRadius: 4}}>{s}</div>)}
          </div>
        </Flat>
        {[-1, 1].map((s) => <Flat key={s} x={s * 1530} y={-480} z={200} w={260} h={2300}><div style={{position: 'absolute', inset: 0, borderRadius: 120, background: 'linear-gradient(90deg, #2A1A10, #8A6A40 50%, #2A1A10)'}} /></Flat>)}
        <Flat x={0} y={-200} z={0} w={3800} h={2900} q={2}>
          <svg width="100%" height="100%" viewBox="0 0 3800 2900" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
            <path fillRule="evenodd" d="M0 0 H3800 V2900 H0Z M500 2600 V900 Q500 400 1900 400 Q3300 400 3300 900 V2600Z" fill="#5A0E16" />
            <path fillRule="evenodd" d="M440 2640 V880 Q440 340 1900 340 Q3360 340 3360 880 V2640 Z M500 2600 V900 Q500 400 1900 400 Q3300 400 3300 900 V2600Z" fill="#C9A14A" />
            <rect x={1500} y={150} width={800} height={150} rx={20} fill="#C9A14A" />
            <text x={1900} y={252} textAnchor="middle" fontFamily="CaslonD" fontSize={76} fill="#3A0A10">A Day in December</text>
          </svg>
          <div style={{position: 'absolute', left: 250, width: 210, top: 200, bottom: 160, background: 'linear-gradient(90deg, #4A0A12, #8E1B24 40%, #5A0E16)', borderRadius: '0 0 60% 0'}} />
          <div style={{position: 'absolute', right: 250, width: 210, top: 200, bottom: 160, background: 'linear-gradient(270deg, #4A0A12, #8E1B24 40%, #5A0E16)', borderRadius: '0 0 0 60%'}} />
        </Flat>
        {Array.from({length: 11}).map((_, i) => <Obj key={i} p={[-1300 + i * 260, 80, 160]} r={[-90, 0, 0]} w={240} h={240} flat><div style={{position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(circle, rgba(255,210,140,.75) 0%, rgba(255,170,80,.25) 35%, rgba(0,0,0,0) 70%)'}} /></Obj>)}
        {[-900, 300, 1500].map((x, i) => <Flat key={i} x={x + (i - 1) * 200} y={2600} z={0} w={900} h={900}><div style={{position: 'absolute', left: 120, right: 120, top: 120, bottom: 0, borderRadius: '45% 45% 10% 10%', background: '#0b0708'}} /></Flat>)}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 65% 60% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,.6) 100%)'}} />
      <Src text="Illustrative working day · London daylight, 21 Dec 2025: 08:04–15:53 (timeanddate.com)" op={seg(f, 8, 22)} />
    </>
  );
};

/* ---------- 10E: a clock card, tilting down a week with no daylight in it ---------- */
const ROWS: [string, string, string, string][] = [['MON', '07:42', '16:31', '8:49'], ['TUE', '07:38', '16:18', '8:40'], ['WED', '07:45', '16:42', '8:57'], ['THU', '07:40', '16:25', '8:45'], ['FRI', '07:47', '16:36', '8:49']];
const ClockCard: React.FC<{f: number; stampAt: number[]; zeroAt: number; week?: string}> = ({f, stampAt, zeroAt, week = 'Mon 15 – Fri 19 December 2025'}) => (
  <div style={{position: 'absolute', inset: 0, background: '#EFE6CF', boxShadow: '0 20px 40px rgba(0,0,0,.6)', borderRadius: 6, overflow: 'hidden'}}>
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 260, background: '#E3D3AE'}} />
    <div style={{position: 'absolute', left: 50, top: 40, fontFamily: 'Sans', fontWeight: 700, fontSize: 92, letterSpacing: '0.08em', color: '#2A2418'}}>CLOCK CARD</div>
    <div style={{position: 'absolute', left: 54, top: 150, fontFamily: 'Sans', fontSize: 36, color: '#3A3222'}}>Week: {week}</div>
    <div style={{position: 'absolute', left: 430, top: 300, width: 360, transform: 'rotate(-4deg)', fontFamily: 'Hand', fontWeight: 700, fontSize: 46, lineHeight: 1, color: C.red}}>sunrise ~8am<br />sunset ~3.50pm</div>
    {['DAY', 'IN', 'OUT', 'HRS'].map((h, i) => <div key={h} style={{position: 'absolute', left: 50 + i * 190, top: 440, fontFamily: 'Sans', fontWeight: 700, fontSize: 34, color: '#5A5040'}}>{h}</div>)}
    {ROWS.map((r, k) => (
      <React.Fragment key={k}>
        <div style={{position: 'absolute', left: 40, right: 40, top: 500 + k * 220, height: 2, background: 'rgba(60,50,30,.35)'}} />
        <div style={{position: 'absolute', left: 50, top: 560 + k * 220, fontFamily: 'Sans', fontWeight: 700, fontSize: 52, color: '#2A2418'}}>{r[0]}</div>
        {[1, 2, 3].map((c) => {
          const o = seg(f, stampAt[k] + (c - 1) * 5, stampAt[k] + (c - 1) * 5 + 2, E.lin);
          return <div key={c} style={{position: 'absolute', left: 50 + c * 190, top: 556 + k * 220, fontFamily: 'Type', fontWeight: 700, fontSize: 56, color: c === 3 ? '#2A2418' : '#5B2B6E', opacity: o * (0.86 + rnd(k * 3 + c, 9) * 0.14), transform: `rotate(${(rnd(k * 3 + c, 8) - 0.5) * 3}deg) scale(${1 + (1 - o) * 0.2})`}}>{r[c]}</div>;
        })}
        <svg width={70} height={70} style={{position: 'absolute', left: 790, top: 548 + k * 220, opacity: seg(f, stampAt[k] + 4, stampAt[k] + 10)}} viewBox="0 0 70 70">
          <circle cx={35} cy={35} r={12} fill="none" stroke={C.red} strokeWidth={4} />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((a) => <line key={a} x1={35 + Math.cos(a * 0.785) * 18} y1={35 + Math.sin(a * 0.785) * 18} x2={35 + Math.cos(a * 0.785) * 26} y2={35 + Math.sin(a * 0.785) * 26} stroke={C.red} strokeWidth={4} strokeLinecap="round" />)}
          <line x1={8} y1={62} x2={62} y2={8} stroke={C.red} strokeWidth={5} strokeLinecap="round" />
        </svg>
      </React.Fragment>
    ))}
    <div style={{position: 'absolute', left: 40, right: 40, top: 1620, height: 4, background: 'rgba(60,50,30,.6)'}} />
    <div style={{position: 'absolute', left: 50, top: 1650, fontFamily: 'Sans', fontWeight: 700, fontSize: 40, color: '#2A2418'}}>DAYLIGHT SEEN</div>
    <div style={{position: 'absolute', left: 470, top: 1630, padding: '6px 22px', border: `6px solid ${C.red}`, borderRadius: 8, fontFamily: 'Type', fontWeight: 700, fontSize: 76, color: C.red,
      opacity: seg(f, zeroAt, zeroAt + 3, E.lin) * 0.9, transform: `rotate(-6deg) scale(${1 + (1 - seg(f, zeroAt, zeroAt + 4, E.out)) * 0.6})`}}>0:00</div>
    <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '384px 384px', mixBlendMode: 'multiply', opacity: 0.7}} />
  </div>
);
const E10: Shot['el'] = (f, d) => {
  const kDay = rel(T.e, 'daylight', 52);
  const tilt = seg(f, 6, kDay + 2, E.io);
  const wide = seg(f, kDay + 14, d - 10, E.io);
  const z = lerp(2320, 560, tilt);
  const cam = lookAt([lerp(-160, 1500, wide), lerp(1500, 3700, wide), lerp(1450, 1250, wide)], [lerp(-40, 1500, wide), 0, lerp(z, 820, wide)], {fov: 34, roll: lerp(-1.5, 1, f / d)});
  const flick = f > 3 && f < 9 ? (f % 2 ? 0.55 : 1) : 1;
  const stampAt = [0, 1, 2, 3, 4].map((k) => Math.round(lerp(10, kDay - 26, k / 4)));
  return (
    <>
      <Stage cam={cam} bg="#0a0c0c">
        <Flat x={0} y={-200} z={-600} w={6000} h={4400} q={4}>
          <div style={{position: 'absolute', inset: 0, background: '#55625A', filter: `brightness(${0.5 * flick})`}} />
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('brick.png')})`, backgroundSize: '96px 96px', mixBlendMode: 'multiply', opacity: 0.35}} />
        </Flat>
        <Flat x={1500} y={-60} z={-100} w={5400} h={3000} q={2}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #3A3E42, #6A7076 50%, #3A3E42)', borderRadius: 10, boxShadow: '0 30px 50px rgba(0,0,0,.6)'}} /></Flat>
        {['Mon 5 – Fri 9 January 2026', 'Mon 22 – Fri 26 December 2025', 'Mon 8 – Fri 12 December 2025'].map((w, i) => (
          <Flat key={w} x={3100 - i * 1000} y={-20 + i * 16} z={420} w={900} h={1900} yaw={-3 + i * 2.5}><ClockCard f={f + 400} stampAt={[0, 0, 0, 0, 0]} zeroAt={kDay + 400 + 10 + (2 - i) * 7} week={w} /></Flat>
        ))}
        <Flat x={0} y={40} z={420} w={900} h={1900}><ClockCard f={f} stampAt={stampAt} zeroAt={kDay} /></Flat>
        <Flat x={0} y={500} z={2900} w={2400} h={60}><div style={{position: 'absolute', inset: 0, background: '#F4FAFF', boxShadow: `0 0 120px 40px rgba(220,240,255,${0.45 * flick})`, borderRadius: 30}} /></Flat>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(200,230,255,${0.06 * flick}) 0%, rgba(0,0,0,0) 40%, rgba(0,0,0,.35) 100%)`}} />
      <Src text="Illustrative shifts · London in mid-December: sunrise around 8am, sunset before 4pm (timeanddate.com)" op={seg(f, 10, 24)} />
    </>
  );
};

/* ---------- 10F: letterpress; the camera rides with the roller, then the sheet peels ---------- */
const TypeLine: React.FC<{text: string; size: number; ink: number; block?: boolean}> = ({text, size, ink, block = true}) => (
  <div style={{display: 'flex', gap: size * 0.08, justifyContent: 'center'}}>
    {text.split('').map((ch, i) => (
      <div key={i} style={{width: ch === ' ' ? size * 0.35 : size * 0.72, height: size * 1.12, background: block ? 'linear-gradient(135deg, #D7B98A, #A98858)' : 'transparent', borderRadius: 4,
        boxShadow: block ? 'inset -4px -6px 0 rgba(0,0,0,.25), 0 4px 6px rgba(0,0,0,.5)' : undefined, display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'CaslonD', fontSize: size, lineHeight: 1, color: `rgba(16,14,14,${0.3 + ink * 0.7})`}}>{ch === ' ' ? '' : ch}</div>
    ))}
  </div>
);
const F10: Shot['el'] = (f, d) => {
  const BW = 2400, BH = 1500;
  const roll = seg(f, 0, 44, E.io2);
  const rx = lerp(-BW / 2 - 200, BW / 2 + 200, roll);
  const drop = seg(f, 46, 56, E.in);
  const peel = seg(f, 60, 96, E.io);
  const settle = seg(f, 92, d, E.io);
  const camX = roll < 1 ? rx * 0.75 : lerp(BW / 2 * 0.75 + 150, -BW / 2 - 40, seg(f, 44, 96, E.io));
  const PX = -BW / 2 - (BW - 60) / 2 - 30;
  const from: [number, number, number] = [lerp(camX, PX, settle), lerp(1150, 620, settle), lerp(1350, 2350, settle)];
  const to: [number, number, number] = [lerp(camX - 100, PX, settle), lerp(0, -30, settle), 0];
  const cam = lookAt(from, to, {fov: 42, roll: lerp(3, 0, settle)});
  const ink = 1;
  const print = (
    <div style={{position: 'absolute', inset: 0, background: '#F3EDE0'}}>
      <div style={{position: 'absolute', left: 0, right: 0, top: 150}}>
        <div style={{textAlign: 'center', fontFamily: 'CaslonD', fontSize: 168, lineHeight: 1.06, color: '#16120E'}}>SEASONAL<br />AFFECTIVE<br />DISORDER</div>
        <div style={{textAlign: 'center', fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 56, color: '#2A241C', marginTop: 50}}>a type of depression that comes and goes<br />in a seasonal pattern</div>
        <div style={{textAlign: 'center', fontFamily: 'Sans', fontWeight: 700, fontSize: 30, letterSpacing: '0.3em', color: '#5A5040', marginTop: 40}}>NHS</div>
      </div>
      <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '384px 384px', mixBlendMode: 'multiply', opacity: 0.8}} />
    </div>
  );
  return (
    <>
      <Stage cam={cam} bg="#0c0b0a">
        <Obj p={[0, 0, -2]} w={BW + 3000} h={BH + 2400} flat><div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 50% 50% at 50% 50%, #3A3632, #141210)'}} /></Obj>
        <Obj p={[0, 0, 0]} w={BW} h={BH} flat>
          <div style={{position: 'absolute', inset: 0, background: '#24221F', boxShadow: 'inset 0 0 0 30px #3E3A34, 0 20px 40px rgba(0,0,0,.6)'}} />
          <div style={{position: 'absolute', inset: 60, transform: 'scaleX(-1)', paddingTop: 80}}>
            <TypeLine text="SEASONAL" size={150} ink={ink} />
            <div style={{height: 16}} />
            <TypeLine text="AFFECTIVE" size={150} ink={ink} />
            <div style={{height: 16}} />
            <TypeLine text="DISORDER" size={150} ink={ink} />
          </div>
          <div style={{position: 'absolute', left: 0, top: 0, bottom: 0, width: (rx + BW / 2), maxWidth: BW, background: 'linear-gradient(90deg, rgba(0,0,0,0) 80%, rgba(255,255,255,.08))', mixBlendMode: 'screen'}} />
        </Obj>
        {roll < 1 && <Obj p={[rx, 0, 110]} w={220} h={BH + 160} flat><div style={{position: 'absolute', inset: 0, borderRadius: 110, background: 'linear-gradient(90deg, #050505, #3A3A3A 35%, #0C0C0C 60%, #000)', boxShadow: '0 30px 40px rgba(0,0,0,.6)'}} /></Obj>}
        {drop > 0 && (
          <Obj p={[-BW / 2, 0, lerp(700, 6, drop) + peel * 2]} w={0} h={0}>
            <div style={{position: 'absolute', left: 0, top: -BH / 2 + 30, width: BW - 60, height: BH - 60, transformOrigin: '0% 50%', transformStyle: 'preserve-3d', transform: `translateX(30px) rotateY(${-peel * 180}deg)`}}>
              <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', background: '#EDE6D6', boxShadow: '0 10px 30px rgba(0,0,0,.45)'}}>
                <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '384px 384px', mixBlendMode: 'multiply', opacity: 0.7}} />
              </div>
              <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)'}}>{print}</div>
            </div>
          </Obj>
        )}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 70% at 45% 40%, rgba(255,214,150,.12), rgba(0,0,0,0) 60%), radial-gradient(ellipse 70% 70% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.55) 100%)'}} />
      <Src text="Definition: NHS, Seasonal affective disorder (SAD)" op={seg(f, 80, 96)} />
    </>
  );
};

/* ---------- 10G: a steamed-up windowsill in the rain ---------- */
const Fig: React.FC<{c?: string; h?: number; back?: boolean}> = ({c = '#1C2230', h = 1}) => (
  <svg width="100%" height="100%" viewBox="0 0 100 240" preserveAspectRatio="xMidYMax meet" style={{position: 'absolute', inset: 0}}>
    <g fill={c} transform={`translate(50 240) scale(${h})`}><circle cx={0} cy={-205} r={20} /><path d="M-30 -182 L30 -182 L36 -80 L-36 -80Z" /><path d="M-24 -82 L-26 0 L-8 0 L-4 -82Z M4 -82 L8 0 L26 0 L24 -82Z" /></g>
  </svg>
);
const G10: Shot['el'] = (f, d) => {
  const kBlues = rel(T.g, 'the winter blues', 65), kEnergy = rel(T.g, 'energy', 67), kSleep = rel(T.g, 'sleeping', 68), kFriends = rel(T.g, 'friends', 71);
  const cx = kf(f, [[0, -2700], [kBlues - 20, -1150], [kBlues + 28, -700], [kEnergy + 8, 60], [kSleep + 24, 1020], [kFriends - 30, 1760], [d, 2050]], E.io);
  const cam = lookAt([cx - 260, 1500, lerp(520, 400, f / d)], [cx + 160, -60, 190], {fov: 40, roll: lerp(-1.2, 1.2, f / d)});
  const write = seg(f, kBlues - 6, kBlues + 24, E.lin);
  const wind = 1 - seg(f, kEnergy - 30, kEnergy + 14, E.out);
  const toyStep = Math.sin(f * 0.5 * wind) * wind;
  const day = seg(f, kSleep - 20, kSleep + 60, E.lin);
  const drift = seg(f, kFriends - 26, kFriends + 16, E.io);
  return (
    <>
      <Stage cam={cam} bg="#060810">
        <Flat x={0} y={-1600} z={-1500} w={12000} h={5000} q={6}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #05070D, #111829 60%, #1A2236)'}} />
          {Array.from({length: 26}).map((_, i) => <div key={i} style={{position: 'absolute', left: `${rnd(i, 31) * 100}%`, top: `${40 + rnd(i, 32) * 45}%`, width: 30 + rnd(i, 33) * 50, height: 30 + rnd(i, 33) * 50, borderRadius: '50%', background: `radial-gradient(circle, ${['rgba(255,190,110,.55)', 'rgba(255,140,60,.45)', 'rgba(170,200,255,.4)'][i % 3]} 0%, rgba(0,0,0,0) 70%)`}} />)}
        </Flat>
        <Flat x={0} y={-260} z={60} w={7000} h={1500} q={3}>
          <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(200,210,225,.22), rgba(220,226,236,.34))'}} />
          {Array.from({length: 120}).map((_, i) => <div key={i} style={{position: 'absolute', left: `${rnd(i, 41) * 100}%`, top: `${rnd(i, 42) * 100}%`, width: 3 + rnd(i, 43) * 6, height: 4 + rnd(i, 43) * 7, borderRadius: '50%', background: 'rgba(255,255,255,.35)'}} />)}
          {Array.from({length: 14}).map((_, i) => { const x = rnd(i, 51) * 100, y0 = rnd(i, 52) * 60, len = 10 + ((f * (0.4 + rnd(i, 53)) + rnd(i, 54) * 60) % 40); return <div key={`r${i}`} style={{position: 'absolute', left: `${x}%`, top: `${y0}%`, width: 3, height: `${len}%`, background: 'linear-gradient(180deg, rgba(255,255,255,0), rgba(255,255,255,.35))', borderRadius: 2}} />; })}
          <div style={{position: 'absolute', left: (-750 + 3500) / 3 - 190, top: 300, width: 400, fontFamily: 'Hand', fontWeight: 700, fontSize: 84, lineHeight: 1, color: 'rgba(12,16,26,.75)', textShadow: '0 0 6px rgba(255,255,255,.25)',
            WebkitMaskImage: `linear-gradient(90deg, #000 ${write * 100}%, transparent ${write * 100 + 4}%)`, maskImage: `linear-gradient(90deg, #000 ${write * 100}%, transparent ${write * 100 + 4}%)`}}>the winter<br />blues</div>
          {[-3000, -1200, 600, 2400].map((x) => <div key={x} style={{position: 'absolute', left: (x + 3500) / 3 - 14, top: 0, bottom: 0, width: 28, background: '#D8D2C4'}} />)}
        </Flat>
        <Obj p={[0, 120, 60]} w={7000} h={760} flat><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #CFC8B8, #E9E3D4)', boxShadow: 'inset 0 30px 40px rgba(0,0,0,.35)'}} /></Obj>
        <Flat x={0} y={500} z={-400} w={7000} h={460}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #E2DBCB, #8A8476)'}} /></Flat>
        {Array.from({length: 15}).map((_, i) => <Flat key={i} x={-2800 + i * 105 + (rnd(i, 61) - 0.5) * 40} y={-20 + rnd(i, 62) * 160} z={60} w={110} h={240 + rnd(i, 63) * 50}><Fig c={mixHex('#1C2230', '#3A4256', rnd(i, 64))} /></Flat>)}
        {/* wind-up walker */}
        <Flat x={60} y={60} z={60 + Math.abs(toyStep) * 10} w={220} h={300}>
          <svg width="100%" height="100%" viewBox="0 0 220 300" style={{position: 'absolute', inset: 0}}>
            <rect x={60} y={80} width={100} height={130} rx={18} fill="#B8402E" stroke="#3A1A10" strokeWidth={5} />
            <circle cx={110} cy={52} r={34} fill="#D9B48A" stroke="#3A1A10" strokeWidth={5} />
            <circle cx={98} cy={48} r={4} fill="#1A1A1A" /><circle cx={122} cy={48} r={4} fill="#1A1A1A" />
            <path d={`M80 210 L${74 + toyStep * 16} 290 M140 210 L${146 - toyStep * 16} 290`} stroke="#3A1A10" strokeWidth={14} strokeLinecap="round" />
            <g transform={`translate(160 140) rotate(${f * 14 * wind})`}><path d="M0 -26 L0 26 M-20 -20 Q0 -36 20 -20 M-20 20 Q0 36 20 20" stroke="#C9A14A" strokeWidth={7} fill="none" /></g>
          </svg>
        </Flat>
        {/* matchbox bed; a sun-and-moon mobile turns over it */}
        <Obj p={[1020, 60, 66]} w={520} h={300} flat><div style={{position: 'absolute', inset: 0, background: '#D8C9A6', boxShadow: '0 10px 18px rgba(0,0,0,.5)'}}><div style={{position: 'absolute', inset: 18, background: '#E9DFC8'}} /></div></Obj>
        <Flat x={1020} y={140} z={66} w={520} h={170}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #C4122F, #8E0E22)', borderRadius: '50% 50% 6px 6px / 70% 70% 6px 6px'}}><div style={{position: 'absolute', left: 30, top: 20, width: 110, height: 70, borderRadius: '50%', background: '#F3EDE0'}} /></div></Flat>
        <Flat x={1020} y={60} z={330} w={420} h={420}>
          <div style={{position: 'absolute', left: 205, top: 0, width: 4, height: 120, background: '#2a2a2a'}} />
          <div style={{position: 'absolute', left: 10, top: 120, width: 400, height: 4, background: '#2a2a2a', transform: `rotate(${Math.sin(day * Math.PI * 2) * 18}deg)`}} />
          <div style={{position: 'absolute', left: 10 + 200 - Math.cos(day * Math.PI * 2) * 190 - 40, top: 160 - Math.sin(day * Math.PI * 2) * 30, width: 80, height: 80, borderRadius: '50%', background: '#FFD45C'}} />
          <div style={{position: 'absolute', left: 10 + 200 + Math.cos(day * Math.PI * 2) * 190 - 36, top: 164 + Math.sin(day * Math.PI * 2) * 30, width: 72, height: 72, borderRadius: '50%', background: '#E9EDF2', boxShadow: 'inset -18px -6px 0 #A9B6C8'}} />
        </Flat>
        {/* the ring of friends; one drifts away */}
        {Array.from({length: 7}).map((_, i) => {
          const a = (i / 7) * Math.PI * 2 + 0.4, gone = i === 2 ? drift : 0;
          const x = 2100 + Math.cos(a) * 260 + gone * 520, y = 20 + Math.sin(a) * 140 + gone * 380;
          return <Flat key={i} x={x} y={y} z={60} w={120} h={260}><Fig c={i === 2 ? mixHex('#2A3246', '#56627A', drift) : '#1C2230'} /></Flat>;
        })}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 70% at 50% 55%, rgba(0,0,0,0) 50%, rgba(0,0,0,.6) 100%)'}} />
      <Src text="Symptoms of the winter blues and SAD: NHS; Mind" op={seg(f, kEnergy - 10, kEnergy + 6)} />
    </>
  );
};

/* ---------- 10H: wave level; grey months roll in; the country sinks a little ---------- */
const MONTHS = ['OCT', 'NOV', 'DEC', 'JAN', 'FEB', 'MAR', 'APR'];
const Wave: React.FC<{seed: number; col: string; f: number; amp?: number}> = ({seed, col, f, amp = 60}) => {
  let dd = 'M0 400';
  for (let x = 0; x <= 8000; x += 200) dd += ` Q${x + 100} ${300 - amp - Math.sin(x * 0.003 + seed + f * 0.05) * amp} ${x + 200} ${300 + Math.sin((x + 200) * 0.002 + seed * 2 + f * 0.04) * amp * 0.6}`;
  dd += ' L8200 2000 L0 2000Z';
  return <svg width="100%" height="100%" viewBox="0 0 8000 2000" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}><path d={dd} fill={col} /></svg>;
};
const H10: Shot['el'] = (f, d) => {
  const kGray = rel(T.h, 'gray', 72), kOct = rel(T.h, 'october', 75), kApr = rel(T.h, 'april', 76), kSink = rel(T.h, 'sink', 79), kNov = rel(T.h, 'november', 81);
  const sink = seg(f, 0, d, E.lin) * 0.3 + seg(f, kSink - 20, kNov + 10, E.io) * 0.7;
  const grey = seg(f, kGray - 6, kGray + 30, E.io);
  const bob = Math.sin(f * 0.11) * 34, rollB = Math.sin(f * 0.085) * 1.8;
  const cam = lookAt([lerp(-500, 380, f / d), 3400, 210 + bob], [lerp(-120, 120, f / d), -1400, 760 + bob * 0.4], {fov: 40, roll: rollB});
  const UKW = 2300, UKH = UKW * 1.3;
  return (
    <>
      <Stage cam={cam} bg="#2A3036">
        <Flat x={0} y={-4200} z={-1500} w={16000} h={8000} q={8}><div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${mixHex('#6E8CA8', '#4A545E', grey)} 0%, ${mixHex('#C9D4DC', '#8A949C', grey)} 75%)`}} /></Flat>
        {MONTHS.map((m, i) => {
          const inn = seg(f, kGray - 10 + i * 5, kGray + 26 + i * 5, E.out);
          const lab = seg(f, kOct + i * ((kApr - kOct) / 6), kOct + i * ((kApr - kOct) / 6) + 6, E.out);
          const dark = m === 'NOV' ? seg(f, kNov - 6, kNov + 10) : 0;
          return (
            <Flat key={m} x={lerp(9000, -3000 + i * 1000, inn)} y={-3000 + (i % 2) * 300} z={1500 + (i % 3) * 420} w={1700} h={640} q={2}>
              <svg width="100%" height="100%" viewBox="0 0 1700 640" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
                <path d="M60 600 Q0 600 20 520 Q-20 400 140 380 Q160 220 380 250 Q470 80 700 160 Q860 40 1030 170 Q1240 110 1300 300 Q1520 280 1560 430 Q1720 470 1650 600Z" fill={mixHex('#8A939C', '#3E454E', dark)} stroke="#5E666E" strokeWidth={6} />
              </svg>
              <div style={{position: 'absolute', left: 0, right: 0, top: '42%', textAlign: 'center', fontFamily: 'Sans', fontWeight: 700, fontSize: 70, letterSpacing: '0.2em', color: `rgba(246,240,228,${0.9 * lab})`, transform: `scale(${1 + (1 - lab) * 0.3})`}}>{m}</div>
            </Flat>
          );
        })}
        <Flat x={0} y={-1600} z={lerp(-650, -1250, sink)} w={UKW} h={UKH} q={2}>
          <svg width="100%" height="100%" viewBox={`0 0 ${UK.w} ${UK.h}`} preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
            <path d={UK.uk} fill={mixHex('#D6CDA8', '#9C9C8C', grey)} stroke="#4A4636" strokeWidth={3} />
          </svg>
        </Flat>
        {[[-2600, '#3E4C58', 3], [-1300, '#34424E', 2], [-200, '#2A3640', 1], [800, '#212C34', 4], [1900, '#18222A', 5]].map(([y, col, s], i) => (
          <Flat key={i} x={0} y={y as number} z={-1400 + Math.sin(f * 0.07 + i) * 40} w={9000} h={1700 + i * 60} q={4}><Wave seed={s as number} col={col as string} f={f} amp={50 + i * 14} /></Flat>
        ))}
      </Stage>
      <div style={{position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(104deg, rgba(220,228,236,.0) 0px, rgba(220,228,236,.0) 22px, rgba(220,228,236,.22) 23px, rgba(220,228,236,0) 25px)', backgroundSize: '100% 100%', backgroundPosition: `${(f * 9) % 50}px ${(f * 37) % 400}px`, opacity: seg(f, kOct - 30, kOct)}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 75% 70% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.45) 100%)'}} />
    </>
  );
};

/* ---------- 10R: back in the hall; tilt from the post to the bulb, which clicks off ---------- */
const R10: Shot['el'] = (f, d) => {
  const kDark = rel(T.r, 'dark', 87), kWorse = rel(T.r, 'worse', 90);
  const off = f >= kWorse ? 1 : 0;
  const L0 = LIGHT.evening;
  const L = off ? {...L0, bulb: 0, amb: 0.07, glass: 0.12} : L0;
  const R = cardRest(10);
  const tilt = seg(f, kDark - 70, kDark + 70, E.io);
  const to: [number, number, number] = [lerp(R.x, 0, tilt), lerp(R.y, 3600, tilt), lerp(0, CEIL - 1760, tilt)];
  const cam = lookAt([260, 5600, 1500], to, {fov: lerp(13, 12, tilt), roll: lerp(1.5, 0, tilt)});
  return (
    <>
      <Stage cam={cam} bg="#030305">
        <Hall L={L} bulbOn={off ? 0 : 1} sway={Math.sin(f * 0.05) * 0.4} />
        <Pile n={CARD_IDX[10] + 1} L={L} />
      </Stage>
      {off === 1 && <div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${seg(f, kWorse, kWorse + 10, E.out) * 0.55})`}} />}
    </>
  );
};

export const E10_SHOTS: Shot[] = [
  {id: '10A', at: T.a, el: A10}, {id: '10B', at: T.b, el: B10}, {id: '10C', at: T.c, el: C10}, {id: '10D', at: T.d, el: D10}, {id: '10E', at: T.e, el: E10},
  {id: '10F', at: T.f, el: F10}, {id: '10G', at: T.g, el: G10}, {id: '10H', at: T.h, el: H10}, {id: '10R', at: T.r, el: R10},
];
void H;
