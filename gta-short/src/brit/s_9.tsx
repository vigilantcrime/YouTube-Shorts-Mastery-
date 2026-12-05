/* No. 9 · The Post Office scandal (VO 92.5–163.2). */
import React from 'react';
import {C, E, Obj, Stage, W, clamp, kf, lerp, lookAt, mixHex, rnd, seg, spline, Src, tex} from './kit';
import {A} from './timeline';
import {Hall, LIGHT, DOOR, LB, landing, fallPose, mixLight} from './hall';
import {Pile, before, CARD_IDX} from './mail';
import {ArrivingCard, cardRest} from './entry';
import {VillageFront} from './fronts';
import {Flat, Fibre} from './paper';
import {Box, PaperPerson} from './props';
import type {Shot} from './film';

const T = {
  a: A('number nine', 92) - 6, b: A('between', 95) - 6, c: A('these were', 104) - 4, d: A('because a computer', 115) - 4, e: A('prison', 126) - 4,
  f: A('some died', 139) - 4, g: A('decades', 146) - 4, h: A('one of the biggest', 155) - 4,
};
const rel = (start: number, phrase: string, after: number) => A(phrase, after) - start;

/* ---------- 9A: the camera falls with the card, letterbox to mat (flat midday light) ---------- */
const A9: Shot['el'] = (f, d) => {
  const L = LIGHT.midday;
  const i = CARD_IDX[9], R = landing(i), rz = (R.rot * Math.PI) / 180;
  const t = seg(f, 8, 64, E.lin);
  const flap = kf(f, [[0, 0], [6, 0.55], [16, 0.6], [20, 0.05], [23, 0.14], [27, 0]], E.out);
  const P = fallPose(Math.max(0.001, t), R, i);
  const flip = seg(t, 0.28, 0.72, E.io);
  const titleP = seg(f, 44, rel(T.a, 'scandal', 94) + 16, E.lin);
  const land = seg(f, 58, 94, E.io);
  const ox = -Math.sin(rz), oy = Math.cos(rz);
  const fallFrom: [number, number, number] = [lerp(140, R.x + 120, t), lerp(DOOR.y + 1700, R.y + 1500, t), P.z + 380];
  const restFrom: [number, number, number] = [R.x + ox * 760, R.y + oy * 760, 1020];
  const from: [number, number, number] = [lerp(fallFrom[0], restFrom[0], land), lerp(fallFrom[1], restFrom[1], land), lerp(fallFrom[2], restFrom[2], land)];
  const to: [number, number, number] = [lerp(lerp(0, P.x, seg(t, 0, 0.3)), R.x, land), lerp(lerp(DOOR.y, P.y, seg(t, 0, 0.3)), R.y, land), lerp(f < 8 ? LB.z : P.z, 0, land)];
  const cam = lookAt(from, to, {fov: 44, roll: lerp(4, 0, land)});
  return (
    <>
      <Stage cam={cam} bg="#06070a">
        <Hall L={L} flap={flap} ceiling={false} />
        <Pile n={before(9)} L={L} />
        <ArrivingCard e={9} t={t} L={L} front={<VillageFront />} flip={flip} titleP={titleP} />
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 65% at 50% 52%, rgba(0,0,0,0) 50%, rgba(0,0,0,.45) 100%)'}} />
    </>
  );
};

/* ---------- 9B: a ledger of tallies; dolly zoom, the archive looming behind ---------- */
const GATES = 180;
const Tally: React.FC<{n: number}> = ({n}) => {
  const out: React.ReactNode[] = [];
  for (let g = 0; g < Math.min(GATES, Math.ceil(n / 5)); g++) {
    const row = Math.floor(g / 10), col = g % 10, x0 = 30 + col * 70, y0 = 40 + row * 52;
    const k = Math.min(5, n - g * 5);
    for (let s = 0; s < k; s++) {
      const j = (rnd(g * 5 + s, 3) - 0.5) * 4;
      out.push(s < 4
        ? <line key={`${g}-${s}`} x1={x0 + s * 11 + j} y1={y0 + j * 0.5} x2={x0 + s * 11 - 2 + j} y2={y0 + 38} stroke="#1D2A55" strokeWidth={3.2} strokeLinecap="round" />
        : <line key={`${g}-${s}`} x1={x0 - 8} y1={y0 + 30} x2={x0 + 44} y2={y0 + 6} stroke="#1D2A55" strokeWidth={3.2} strokeLinecap="round" />);
    }
  }
  return <svg width={760} height={1000} style={{position: 'absolute', left: 0, top: 70}}>{out}</svg>;
};
const Lamp: React.FC = () => (
  <svg width="100%" height="100%" viewBox="0 0 500 700" style={{position: 'absolute', inset: 0}}>
    <ellipse cx={250} cy={680} rx={170} ry={20} fill="#2A2016" />
    <rect x={238} y={300} width={24} height={380} fill="#C9A14A" />
    <path d="M40 330 Q250 170 460 330 L430 360 L70 360Z" fill="#1F5A3A" stroke="#123A24" strokeWidth={6} />
    <rect x={70} y={352} width={360} height={14} fill="#FFE7B0" />
  </svg>
);
const B9: Shot['el'] = (f, d) => {
  const k900 = rel(T.b, 'nine hundred', 101);
  const n = Math.round(lerp(0, 900, seg(f, 8, k900 - 4, (x) => x * 0.6 + E.io(x) * 0.4)));
  /* dolly zoom: the camera backs away while the lens narrows, so the ledger holds its size and the archive behind swells */
  const dz = seg(f, 0, d, E.io2);
  const D = lerp(1700, 5600, dz), half = 1000, fov = (2 * Math.atan(half / D) * 180) / Math.PI;
  const el = (24 * Math.PI) / 180, az = (lerp(-7, 5, dz) * Math.PI) / 180;
  const c: [number, number, number] = [0, 0, 1000];
  const cam = lookAt([c[0] + D * Math.sin(az) * Math.cos(el), c[1] + D * Math.cos(az) * Math.cos(el), c[2] + D * Math.sin(el)], c, {fov, roll: lerp(-1.5, 1, dz)});
  const more = seg(f, k900, k900 + 10, E.out);
  return (
    <>
      <Stage cam={cam} bg="#070806">
        <Obj p={[0, -2600, -2]} w={14000} h={12000} flat><div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 30% 30% at 50% 70%, #3A3020, #1C1710 60%, #0B0907)'}} /></Obj>
        {[0, 1, 2, 3, 4].map((r) => (
          <React.Fragment key={r}>
            {[-1, 1].map((s2) => (
              <Flat key={s2} x={s2 * (2300 + r * 500)} y={-2200 - r * 1500} z={0} w={1500} h={3800} yaw={s2 * 14} q={2}>
                <div style={{position: 'absolute', inset: 0, background: '#2A2218', filter: `brightness(${1 - r * 0.15})`}}>
                  {[0, 1, 2, 3, 4].map((sh) => (
                    <div key={sh} style={{position: 'absolute', left: 20, right: 20, top: 40 + sh * 370, height: 320, display: 'flex', gap: 8, borderBottom: '24px solid #4A3A26'}}>
                      {Array.from({length: 7}).map((_, bx) => <div key={bx} style={{flex: 1, background: ['#7A5A34', '#8C6A40', '#5E4A30', '#9C7A4A'][(bx + sh + r) % 4], borderRadius: 4, boxShadow: 'inset 0 -20px 0 rgba(0,0,0,.2)'}}><div style={{margin: '40px 12px 0', height: 40, background: 'rgba(240,230,210,.7)'}} /></div>)}
                    </div>
                  ))}
                </div>
              </Flat>
            ))}
          </React.Fragment>
        ))}
        <Flat x={0} y={-9000} z={0} w={5200} h={3800} q={2}><div style={{position: 'absolute', inset: 0, background: '#16120C'}}>{[0, 1, 2, 3, 4].map((sh) => <div key={sh} style={{position: 'absolute', left: 20, right: 20, top: 40 + sh * 370, height: 320, background: 'repeating-linear-gradient(90deg, #5A4228 0 100px, #6E5232 100px 108px)', borderBottom: '24px solid #2E2418'}} />)}</div></Flat>
        <Box p={[0, 300, 0]} s={[3600, 2200, 440]} col="#3E2C1C" top={<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 45% 50% at 50% 45%, #6A4E30, #3E2C1C)'}} />} />
        <Flat x={1500} y={700} z={440} w={500} h={700}><Lamp /></Flat>
        <Obj p={[0, -20, 988]} r={[-60, 0, 0]} w={1800} h={1260} flat><div style={{position: 'absolute', inset: 0, background: '#24201C', borderRadius: 10}} /></Obj>
        <Flat x={0} y={330} z={440} w={1860} h={60}><div style={{position: 'absolute', inset: 0, background: '#2E2924', borderRadius: 6}} /></Flat>
        <Obj p={[0, 0, 1000]} r={[-60, 0, 0]} w={1700} h={1180} flat>
          <div style={{position: 'absolute', inset: -30, background: '#3A1E14', borderRadius: 12, boxShadow: '0 24px 50px rgba(0,0,0,.7)'}} />
          {[0, 1].map((pg) => (
            <div key={pg} style={{position: 'absolute', left: pg * 850, top: 0, width: 850, height: 1180, background: 'linear-gradient(90deg, #EDE3CB, #F4ECD8 80%, #D8CCB0)', transform: pg ? 'scaleX(-1)' : undefined}}>
              {Array.from({length: 22}).map((_, l) => <div key={l} style={{position: 'absolute', left: 40, right: 40, top: 110 + l * 48, height: 1.5, background: 'rgba(80,110,160,.35)'}} />)}
              <div style={{position: 'absolute', left: 90, top: 0, bottom: 0, width: 2, background: 'rgba(170,40,40,.4)'}} />
              <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '384px 384px', mixBlendMode: 'multiply', opacity: 0.6}} />
            </div>
          ))}
          <div style={{position: 'absolute', left: 70, top: 120, width: 700, fontFamily: 'Caslon', fontSize: 50, lineHeight: 1.15, color: '#2A2418'}}>Sub-postmasters<br />prosecuted</div>
          <div style={{position: 'absolute', left: 70, top: 300, fontFamily: 'Hand', fontWeight: 700, fontSize: 96, color: '#1D2A55'}}>1999 – 2015</div>
          <div style={{position: 'absolute', left: 74, top: 470, width: 660, fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 34, lineHeight: 1.3, color: '#4A4234'}}>One mark for each person prosecuted.<br />No names are shown.</div>
          <div style={{position: 'absolute', left: 70, top: 800, fontFamily: 'Hand', fontWeight: 700, fontSize: 118, color: C.redDeep, opacity: more, transform: `rotate(-4deg) scale(${1 + (1 - more) * 0.3})`}}>more than 900</div>
          <div style={{position: 'absolute', left: 860, top: 0, width: 800, height: 1180}}><Tally n={n} /></div>
          <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 80% at 70% 20%, rgba(255,236,180,.22), rgba(0,0,0,0) 70%)'}} />
        </Obj>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 65% 65% at 50% 52%, rgba(0,0,0,0) 45%, rgba(0,0,0,.55) 100%)'}} />
      <Src text="More than 900 sub-postmasters prosecuted, 1999–2015; more than 700 of them by the Post Office itself · CCRC; ICO" op={seg(f, k900 - 10, k900 + 6)} />
    </>
  );
};

/* ---------- 9C: the village counter, seen past the brass grille; then the charges ---------- */
const Counter9: React.FC<{cold: number}> = ({cold}) => (
  <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #8A5A34, #6A4226)', boxShadow: 'inset 0 18px 0 #A8784A'}}>
    {[0, 1, 2, 3].map((k) => <div key={k} style={{position: 'absolute', left: 60 + k * 360, top: 90, width: 300, height: 300, boxShadow: 'inset 6px 6px 10px rgba(255,220,170,.18), inset -8px -8px 14px rgba(0,0,0,.35)', borderRadius: 6}} />)}
    <div style={{position: 'absolute', inset: 0, background: `rgba(40,60,90,${0.35 * cold})`}} />
  </div>
);
const Shelves9: React.FC = () => (
  <div style={{position: 'absolute', inset: 0, background: '#E9DFC6'}}>
    {[0, 1, 2].map((sh) => (
      <div key={sh} style={{position: 'absolute', left: 120, right: 1100, top: 120 + sh * 300, height: 260, borderBottom: '20px solid #8A6440', display: 'flex', alignItems: 'flex-end', gap: 10, padding: '0 10px'}}>
        {Array.from({length: 9}).map((_, b) => <div key={b} style={{flex: 1, height: 120 + rnd(b + sh * 9, 2) * 120, background: ['#C4122F', '#2E6F95', '#E2B33C', '#5C8A3C', '#F3EDE0', '#8E5A9E'][(b + sh * 2) % 6], borderRadius: b % 3 === 0 ? '40% 40% 6px 6px' : 4, boxShadow: 'inset -8px 0 0 rgba(0,0,0,.15)'}} />)}
      </div>
    ))}
    <div style={{position: 'absolute', right: 140, top: 100, width: 860, height: 640, background: '#A9825A', borderRadius: 8, boxShadow: '0 10px 20px rgba(0,0,0,.35)'}}>
      {[['Church fete', 'Sat 2pm, all welcome'], ['Lost cat', 'ginger, answers to Bramble'], ['Bowls club', 'AGM Thursday'], ['Lifts to town', 'ask at the counter'], ['Choir', 'new voices wanted']].map(([h, b], k) => (
        <div key={k} style={{position: 'absolute', left: 40 + (k % 3) * 270, top: 40 + Math.floor(k / 3) * 300, width: 230, height: 230, background: k % 2 ? '#FFF8E2' : '#F3F0FA', transform: `rotate(${(rnd(k, 7) - 0.5) * 8}deg)`, padding: 18, boxSizing: 'border-box', boxShadow: '0 6px 10px rgba(0,0,0,.3)'}}>
          <div style={{fontFamily: 'Hand', fontWeight: 700, fontSize: 46, lineHeight: 1, color: '#23346F'}}>{h}</div>
          <div style={{fontFamily: 'Hand', fontSize: 34, lineHeight: 1.05, color: '#3A3A44', marginTop: 10}}>{b}</div>
        </div>
      ))}
    </div>
    <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: '384px 384px', mixBlendMode: 'multiply', opacity: 0.5}} />
  </div>
);
const CHARGES: [string, string, number][] = [['THEFT', 'theft', 112], ['FRAUD', 'fraud', 113], ['FALSE ACCOUNTING', 'false', 114]];
const C9: Shot['el'] = (f, d) => {
  const kAcc = rel(T.c, 'accused', 111);
  const cold = seg(f, kAcc - 6, kAcc + 20, E.io);
  const stop = seg(f, 0, kAcc + 10, E.io);
  const x = lerp(-1250, 380, stop) + Math.sin(f * 0.03) * 20;
  const cam = lookAt([x, 3000, 1350], [x * 0.55 + 60, -400, 1200], {fov: 40, roll: lerp(-1, 0.5, stop)});
  const warm = mixHex('#FFD9A0', '#9DB2CC', cold);
  const WIN = [[-520, -40], [700, 1000]];          // two serving windows (x ranges) with no bars
  const bars: number[] = [];
  for (let bx = -1760; bx <= 1760; bx += 120) if (!WIN.some(([a0, a1]) => bx > a0 && bx < a1)) bars.push(bx);
  return (
    <>
      <Stage cam={cam} bg="#0d0a08">
        <Flat x={0} y={-1100} z={-300} w={4400} h={2600} q={2}><Shelves9 /></Flat>
        <Flat x={-280} y={-640} z={0} w={700} h={1700}><PaperPerson c="#2A2A33" coat={mixHex('#7A4E7A', '#4A3A52', cold)} hair="#8A8478" slump={cold * 0.6} /></Flat>
        <Flat x={0} y={-300} z={0} w={3600} h={1000} q={2}><Counter9 cold={cold} /></Flat>
        <Obj p={[0, -150, 1000]} w={3600} h={320} flat><div style={{position: 'absolute', inset: 0, background: '#B8885A', boxShadow: 'inset 0 -10px 0 rgba(0,0,0,.25)'}} /></Obj>
        {bars.map((bx) => <Flat key={bx} x={bx} y={-200} z={1000} w={22} h={900}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #5A4416, #E2C47A 45%, #7A5E22)', borderRadius: 11}} /></Flat>)}
        <Flat x={0} y={-200} z={1880} w={3600} h={40}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #E2C47A, #7A5E22)'}} /></Flat>
        {WIN.map(([a0, a1], k) => <Flat key={k} x={(a0 + a1) / 2} y={-200} z={1000} w={a1 - a0} h={30}><div style={{position: 'absolute', inset: 0, background: '#C9A14A'}} /></Flat>)}
        <Flat x={-900} y={-120} z={1000} w={240} h={300}><div style={{position: 'absolute', inset: 0, borderRadius: '40% 40% 12px 12px', background: 'radial-gradient(circle at 40% 35%, rgba(255,255,255,.7), rgba(200,220,235,.35) 60%)', border: '6px solid rgba(220,230,240,.6)'}}>{Array.from({length: 14}).map((_, k) => <div key={k} style={{position: 'absolute', left: 30 + rnd(k, 3) * 150, top: 80 + rnd(k, 4) * 180, width: 34, height: 34, borderRadius: '50%', background: ['#C4122F', '#E2B33C', '#5C8A3C', '#2E6F95'][k % 4]}} />)}</div></Flat>
        <Flat x={850} y={-120} z={1000} w={300} h={180}><div style={{position: 'absolute', inset: 0}}><div style={{position: 'absolute', left: 20, right: 20, bottom: 0, height: 34, background: '#8A6A2A', borderRadius: 6}} /><div style={{position: 'absolute', left: 60, right: 60, bottom: 34, height: 100, background: 'linear-gradient(90deg, #8A6A2A, #E6CC7A, #8A6A2A)', borderRadius: '50% 50% 0 0'}} /></div></Flat>
        <Flat x={1500} y={500} z={0} w={680} h={1640}><PaperPerson c="#3A3226" coat="#4E6E8E" bag /></Flat>
        <Flat x={2150} y={850} z={0} w={660} h={1560}><PaperPerson c="#3A3226" coat="#8E3A2E" hair="#D8D2C4" skirt stick /></Flat>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: `radial-gradient(ellipse 60% 55% at 45% 40%, ${warm}33, rgba(0,0,0,0) 70%), radial-gradient(ellipse 70% 65% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.55) 100%)`}} />
      <div style={{position: 'absolute', inset: 0, background: `rgba(30,50,80,${0.22 * cold})`}} />
      {CHARGES.map(([w, ph, after], k) => {
        const kk = rel(T.c, ph, after), o = seg(f, kk - 2, kk + 2, E.lin);
        return o > 0 ? (
          <div key={w} style={{position: 'absolute', left: 150 + k * 470, top: 760 + (k % 2) * 50, padding: '10px 28px', border: `7px solid ${C.red}`, borderRadius: 10, fontFamily: 'Type', fontWeight: 700, fontSize: k === 2 ? 60 : 76, letterSpacing: '0.06em', color: C.red,
            opacity: o * 0.95, transform: `rotate(${[-5, 3, -2][k]}deg) scale(${1 + (1 - seg(f, kk - 2, kk + 5, E.out)) * 0.5})`, background: 'rgba(250,240,225,.82)', boxShadow: '0 6px 18px rgba(0,0,0,.45)'}}>{w}</div>
        ) : null;
      })}
      <Src text="Charges brought against sub-postmasters: theft, fraud and false accounting · CCRC" op={seg(f, kAcc, kAcc + 14)} />
    </>
  );
};

/* ---------- 9D: an orbit round the terminal: the screen says money is missing; the drawer says not ---------- */
const Screen9: React.FC<{f: number; glitch: number; showSys: number}> = ({f, glitch, showSys}) => {
  const g = glitch > 0 ? Math.floor(f / 2) : 0;
  const scr = (s: string) => glitch > 0 ? s.split('').map((c, i) => (rnd(i + g * 13, 5) < glitch * 0.5 && c !== ' ' ? '#%&?/0189'[Math.floor(rnd(i, g) * 9)] : c)).join('') : s;
  return (
    <div style={{position: 'absolute', inset: 0, background: '#061206', borderRadius: 40, overflow: 'hidden', boxShadow: 'inset 0 0 80px rgba(0,0,0,.9)'}}>
      <div style={{position: 'absolute', left: 60, top: 50, right: 40, fontFamily: 'Type', fontWeight: 700, fontSize: 40, lineHeight: 1.5, color: '#7CFF8A', textShadow: '0 0 12px rgba(120,255,140,.7)', whiteSpace: 'pre'}}>
        {scr('HORIZON   BRANCH TRADING')}{'\n'}{scr('------------------------')}{'\n'}
        {scr('CASH ON SYSTEM  £12,480.00')}{'\n'}{scr('CASH COUNTED     £8,158.33')}{'\n'}
        <span style={{color: '#FF6A5A', opacity: showSys}}>{scr('DISCREPANCY    -£4,321.67')}</span>{'\n'}
        <span style={{opacity: showSys * (0.6 + 0.4 * Math.sin(f * 0.5))}}>{scr('>> MAKE GOOD THE LOSS')}</span>
      </div>
      {glitch > 0 && Array.from({length: 6}).map((_, k) => <div key={k} style={{position: 'absolute', left: 0, right: 0, top: `${rnd(k, g) * 100}%`, height: 8 + rnd(k, g + 1) * 30, background: 'rgba(124,255,138,.25)', transform: `translateX(${(rnd(k, g + 2) - 0.5) * 80}px)`}} />)}
      <div style={{position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(0deg, rgba(0,0,0,.35) 0 2px, rgba(0,0,0,0) 2px 5px)'}} />
    </div>
  );
};
const D9: Shot['el'] = (f, d) => {
  const kMissing = rel(T.d, 'missing', 118), kWasnt = rel(T.d, "wasn't", 121), kFaulty = rel(T.d, 'faulty', 123);
  const orb = lerp(-44, 34, seg(f, 0, d, E.io));
  const look = seg(f, kMissing + 10, kWasnt + 6, E.io) * (1 - seg(f, kFaulty - 12, kFaulty + 4, E.io));
  const a = (orb * Math.PI) / 180, R = lerp(2300, 1850, look);
  const focus: [number, number, number] = [lerp(0, 900, look), lerp(-80, 560, look), lerp(520, 150, look)];
  const cam = lookAt([focus[0] + Math.sin(a) * R, focus[1] + Math.cos(a) * R, 1100], focus, {fov: 40, roll: Math.sin(a) * -2});
  const glitch = seg(f, kFaulty - 4, kFaulty + 30, E.lin) * (f > kFaulty - 4 ? 1 : 0);
  const sys = seg(f, kMissing - 14, kMissing - 4, E.lin);
  const ok = seg(f, kWasnt - 6, kWasnt + 6, E.out);
  return (
    <>
      <Stage cam={cam} bg="#0b0c0a">
        <Obj p={[300, 0, 0]} w={7000} h={6000} flat><div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 25% 25% at 50% 50%, #8A6A48, #4A3622 60%, #1A130C)'}} /></Obj>
        <Flat x={0} y={-2200} z={-500} w={9000} h={4000} q={4}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #1C1E1A, #2E2A22)'}} /></Flat>
        <Box p={[0, -120, 0]} s={[1100, 900, 980]} col="#D8CFB4" front={<div style={{position: 'absolute', left: 90, top: 80, right: 90, bottom: 150}}><Screen9 f={f} glitch={glitch} showSys={sys} /></div>} />
        <Obj p={[0, 520, 8]} w={1100} h={360} flat><div style={{position: 'absolute', inset: 0, background: '#CFC6AC', borderRadius: 14, boxShadow: '0 10px 20px rgba(0,0,0,.4)'}}>{Array.from({length: 48}).map((_, k) => <div key={k} style={{position: 'absolute', left: 30 + (k % 12) * 86, top: 30 + Math.floor(k / 12) * 78, width: 70, height: 62, background: '#EDE6D2', borderRadius: 8, boxShadow: '0 4px 0 #A9A08A'}} />)}</div></Obj>
        <Obj p={[1050, 260, 10]} w={760} h={620} flat>
          <div style={{position: 'absolute', inset: 0, background: '#2A2A2E', borderRadius: 10, boxShadow: '0 14px 24px rgba(0,0,0,.6)'}} />
          {[0, 1, 2, 3].map((k) => <div key={k} style={{position: 'absolute', left: 20 + k * 180, top: 20, width: 160, height: 300, background: '#3A3A40', borderRadius: 6}}>{Array.from({length: 9}).map((_, n) => <div key={n} style={{position: 'absolute', left: 14, right: 14, top: 250 - n * 22, height: 18, background: ['#8E7AB0', '#5E9A6A', '#C9A25E', '#B06A5A'][k], borderRadius: 2, boxShadow: 'inset 0 -3px 0 rgba(0,0,0,.25)'}} />)}</div>)}
          {[0, 1, 2, 3, 4, 5].map((k) => <div key={k} style={{position: 'absolute', left: 30 + k * 118, top: 360, width: 96, height: 230, background: '#3A3A40', borderRadius: 6}}>{Array.from({length: 4}).map((_, n) => <div key={n} style={{position: 'absolute', left: 12, top: 150 - n * 18, width: 70, height: 70, borderRadius: '50%', background: k < 3 ? '#B89A5A' : '#C9C9CF', boxShadow: '0 4px 0 rgba(0,0,0,.4)'}} />)}</div>)}
        </Obj>
        <Obj p={[1080, 780, 14]} r={[0, 0, -8]} w={640} h={380} flat>
          <div style={{position: 'absolute', inset: 0, background: '#F6F0E0', boxShadow: '0 8px 14px rgba(0,0,0,.45)', padding: '26px 36px', boxSizing: 'border-box', fontFamily: 'Hand', fontWeight: 700, color: '#23346F'}}>
            <div style={{fontSize: 56, lineHeight: 1}}>Counted in the till:</div>
            <div style={{fontSize: 84, lineHeight: 1.2}}>£8,158.33</div>
            <div style={{fontSize: 56, lineHeight: 1, color: '#2E7D32', opacity: ok}}>nothing missing ✓</div>
          </div>
        </Obj>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 60% 60% at 40% 45%, rgba(120,255,140,.07), rgba(0,0,0,0) 60%), radial-gradient(ellipse 70% 70% at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,.55) 100%)'}} />
      {glitch > 0 && <div style={{position: 'absolute', left: 0, right: 0, top: 150, textAlign: 'center', opacity: seg(f, kFaulty, kFaulty + 10)}}>
        <div style={{display: 'inline-block', fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 64, color: '#F6EBD0', textShadow: '0 3px 18px rgba(0,0,0,.9)'}}>&ldquo;bugs, errors and defects&rdquo;</div>
      </div>}
      <Src text={glitch > 0 ? "Horizon contained “bugs, errors and defects”: Bates v Post Office (No 6), High Court, 16 Dec 2019 · figures on screen illustrative" : 'Figures on screen are illustrative'} op={seg(f, 10, 24)} />
    </>
  );
};

/* ---------- 9E: a close worm's-eye arc along a mantelpiece as a life is taken apart, one object per phrase ---------- */
const E9: Shot['el'] = (f, d) => {
  const kPrison = rel(T.e, 'prison', 126), kThou = rel(T.e, 'thousands', 127), kRemort = rel(T.e, 'remortgaging', 129), kMarr = rel(T.e, 'marriages', 132), kRep = rel(T.e, 'reputations', 134), kServed = rel(T.e, 'served', 137);
  const cx = spline(f, [[0, -1560], [kThou - 4, -1180], [kThou + 16, -780], [kRemort + 14, 240], [kMarr + 8, 1000], [kRep + 10, 1600], [kServed + 4, 2160], [d, 2320]]);
  const ang = lerp(-30, 24, seg(f, 0, d, E.sine)), a = (ang * Math.PI) / 180, Rr = 1300;
  const cam = lookAt([cx + Math.sin(a) * Rr, 330 + Math.cos(a) * Rr, 1160], [cx, 330, 1720], {fov: 42, roll: lerp(-3, 2, seg(f, 0, d, E.sine))});
  const bars = seg(f, kPrison - 4, kPrison + 16, E.out) * (1 - seg(f, kThou + 6, kThou + 36));
  const jar = 1 - seg(f, kThou - 2, kThou + 30, E.io);
  const env = seg(f, kThou + 4, kThou + 14, E.out);
  const tag = seg(f, kRemort + 2, kRemort + 12, E.out);
  const fall = seg(f, kMarr + 2, kMarr + 16, E.in);
  const stain = seg(f, kRep, kRep + 26, E.io);
  const topple = seg(f, kServed - 2, kServed + 14, E.in);
  const cold = seg(f, kMarr, d, E.io) * 0.65;
  return (
    <>
      <Stage cam={cam} bg="#0b0908">
        <Flat x={400} y={-160} z={-200} w={9000} h={4600} q={3}>
          <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('wallpaper.png')})`, backgroundSize: '100px 100px', filter: `brightness(${0.7 - cold * 0.3}) sepia(.25)`}} />
          {bars > 0 && <div style={{position: 'absolute', left: 120, top: 380, width: 900, height: 700, background: `repeating-linear-gradient(90deg, rgba(0,0,0,${0.6 * bars}) 0 34px, rgba(0,0,0,0) 34px 110px)`, transform: `skewX(-10deg) translateX(${(1 - bars) * -200}px)`, filter: 'blur(3px)'}} />}
        </Flat>
        <Flat x={400} y={-60} z={0} w={5200} h={1420} q={2}><div style={{position: 'absolute', inset: 0, background: '#E8E0CC'}} /></Flat>
        <Obj p={[400, 140, 1500]} w={5400} h={600} flat><div style={{position: 'absolute', inset: 0, background: '#D9D0BA'}} /></Obj>
        <Flat x={400} y={440} z={1420} w={5400} h={80}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #F4EEDE, #B8AE96)'}} /></Flat>
        {/* prison: a visiting order */}
        <Flat x={-1560} y={330} z={1500} w={460} h={320} yaw={-6}><div style={{position: 'absolute', inset: 0, background: '#E3D3A8', boxShadow: '0 8px 14px rgba(0,0,0,.4)', padding: 24, boxSizing: 'border-box', fontFamily: 'Type', fontWeight: 700, color: '#2A2418'}}><div style={{fontSize: 38}}>VISITING ORDER</div><div style={{fontSize: 24, marginTop: 16, lineHeight: 1.45}}>ONE VISIT PER FORTNIGHT<br />BRING THIS ORDER<br />AND PHOTO ID</div></div></Flat>
        {/* thousands repaid: the rainy-day jar drains; the repayment letter arrives */}
        <Flat x={-1020} y={320} z={1500} w={300} h={400}>
          <div style={{position: 'absolute', left: 30, right: 30, top: 54, bottom: 0, borderRadius: '30px 30px 20px 20px', background: 'rgba(200,220,230,.35)', border: '6px solid rgba(230,240,245,.7)', overflow: 'hidden'}}>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: `${jar * 82}%`, background: 'repeating-radial-gradient(circle at 30% 30%, #D8B25A 0 18px, #A8823A 18px 22px)'}} />
          </div>
          <div style={{position: 'absolute', left: 50, right: 50, top: 22, height: 40, background: '#8A6A3A', borderRadius: 6}} />
          <div style={{position: 'absolute', left: 46, top: 210, width: 208, background: '#F3EBD8', fontFamily: 'Hand', fontWeight: 700, fontSize: 38, textAlign: 'center', color: '#23346F', transform: 'rotate(-3deg)'}}>rainy day</div>
        </Flat>
        <Flat x={-640} y={360} z={1500} w={400} h={250} yaw={5} op={env}><div style={{position: 'absolute', inset: 0, background: '#EDE6D6', boxShadow: '0 6px 12px rgba(0,0,0,.4)', fontFamily: 'Type', fontWeight: 700, fontSize: 30, lineHeight: 1.25, padding: '34px 26px', boxSizing: 'border-box', color: '#222'}}>SHORTFALL<br />REPAYMENT<br /><span style={{fontSize: 22, fontWeight: 400}}>AMOUNT DUE: SEE OVER</span></div></Flat>
        {/* remortgaging: a paper house and its keys */}
        <Flat x={120} y={330} z={1500} w={440} h={440}>
          <svg width="100%" height="100%" viewBox="0 0 420 420" style={{position: 'absolute', inset: 0}}>
            <path d="M40 200 L210 60 L380 200Z" fill="#8E4A3A" /><rect x={70} y={200} width={280} height={220} fill="#F0E4C8" />
            <rect x={110} y={240} width={70} height={60} fill="#9CC3DD" /><rect x={240} y={240} width={70} height={60} fill="#9CC3DD" /><rect x={180} y={320} width={60} height={100} fill="#1F3B2F" />
          </svg>
        </Flat>
        <Flat x={540} y={360} z={1500} w={320} h={400}>
          <div style={{position: 'absolute', left: 150, top: 0, width: 10, height: 130, background: '#8A6A2A'}} />
          <div style={{position: 'absolute', left: 110, top: 120, width: 90, height: 90, borderRadius: '50%', border: '12px solid #C9A14A'}} />
          <div style={{position: 'absolute', left: 130, top: 200, width: 24, height: 130, background: '#C9A14A'}} />
          <div style={{position: 'absolute', left: 6, top: 236, padding: '10px 14px', background: C.red, color: '#fff', fontFamily: 'Sans', fontWeight: 700, fontSize: 34, letterSpacing: '0.05em', transform: `rotate(${-10 + (1 - tag) * 30}deg) scale(${tag})`, transformOrigin: '100% 0', boxShadow: '0 6px 10px rgba(0,0,0,.4)'}}>REMORTGAGED</div>
        </Flat>
        {/* marriages: the wedding photograph falls forward, face-down, about its bottom edge */}
        <Obj p={[1000, 80, 1500]} r={[-fall * 90, 0, 3]} w={0} h={0}>
          <Obj p={[0, 0, 170]} r={[-90, 0, 0]} w={260} h={340} flat style={{backfaceVisibility: 'hidden'}}>
            <div style={{position: 'absolute', inset: 0, background: '#C9A14A', padding: 22, boxSizing: 'border-box', boxShadow: '0 10px 20px rgba(0,0,0,.5)'}}>
              <div style={{position: 'absolute', inset: 22, background: 'linear-gradient(180deg, #D8D2C4, #A9A396)'}}>
                <div style={{position: 'absolute', left: 30, bottom: 0, width: 80, height: 230}}><PaperPerson c="#2A2A33" coat="#2A2A33" /></div>
                <div style={{position: 'absolute', right: 30, bottom: 0, width: 80, height: 220}}><PaperPerson c="#2A2A33" coat="#F6F2EA" skirt hair="#2A2A33" /></div>
              </div>
            </div>
          </Obj>
          <Obj p={[0, 0, 170]} r={[-90, 0, 180]} w={260} h={340} flat style={{backfaceVisibility: 'hidden'}}><div style={{position: 'absolute', inset: 0, background: '#6A4E2E', border: '10px solid #C9A14A', boxSizing: 'border-box'}} /></Obj>
        </Obj>
        {/* reputations: the parish paper, stained */}
        <Flat x={1600} y={340} z={1500} w={460} h={330} yaw={-5}><div style={{position: 'absolute', inset: 0, background: '#F2ECDF', boxShadow: '0 8px 14px rgba(0,0,0,.4)', padding: 22, boxSizing: 'border-box'}}>
          <div style={{fontFamily: 'Sans', fontWeight: 700, fontSize: 22, letterSpacing: '0.14em', color: '#555'}}>PARISH NEWS</div>
          <div style={{fontFamily: 'Caslon', fontWeight: 700, fontSize: 44, lineHeight: 1.04, color: '#111', marginTop: 8}}>Village shop owner in court</div>
          {Array.from({length: 3}).map((_, k) => <div key={k} style={{height: 8, background: 'rgba(0,0,0,.25)', margin: '12px 0'}} />)}
          <div style={{position: 'absolute', inset: 0, background: `radial-gradient(circle at 60% 45%, rgba(70,45,20,${0.55 * stain}) 0%, rgba(70,45,20,${0.28 * stain}) 42%, rgba(0,0,0,0) 70%)`}} />
        </div></Flat>
        {/* communities: the village's thank-you card topples backwards, out of sight */}
        <Obj p={[2200, 340, 1500]} r={[topple * 88, 0, -4]} w={0} h={0}>
          <Obj p={[0, 0, 165]} r={[-90, 0, 0]} w={380} h={330} flat>
            <div style={{position: 'absolute', inset: 0, background: '#FBF6EA', boxShadow: '0 8px 14px rgba(0,0,0,.4)', padding: 20, boxSizing: 'border-box', fontFamily: 'Hand', fontWeight: 700, color: '#23346F', textAlign: 'center'}}>
              <div style={{fontSize: 56, lineHeight: 1}}>Thank you</div><div style={{fontSize: 36, lineHeight: 1.1, marginTop: 12}}>for 20 years<br />from all of us<br />in the village</div>
            </div>
          </Obj>
        </Obj>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(255,200,130,${0.1 * (1 - cold)}), rgba(40,60,90,${0.2 * cold}))`}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 72% 72% at 50% 45%, rgba(0,0,0,0) 50%, rgba(0,0,0,.6) 100%)'}} />
    </>
  );
};

/* ---------- 9F: the shop at dusk; the sign turns, the lights go out (slow pull-back) ---------- */
const F9: Shot['el'] = (f, d) => {
  const kCleared = rel(T.f, 'cleared', 142), kTook = rel(T.f, 'some took', 143);
  const back = seg(f, 0, d, E.io2);
  const cam = lookAt([lerp(120, -260, back), lerp(1900, 4600, back), lerp(1250, 1500, back)], [0, -200, lerp(1150, 1250, back)], {fov: 40, roll: 0.5});
  // the door sign turns on its cord (14 frames), then swings to rest; it never goes fully edge-on (a sliver stays)
  const turn = seg(f, kCleared - 5, kCleared + 9, E.io);
  const swing = f > kCleared + 9 ? 16 * Math.exp(-(f - kCleared - 9) / 9) * Math.sin(((f - kCleared - 9) / 11) * Math.PI * 2) : 0;
  const signA = turn * 180 + swing, signC = Math.cos((signA * Math.PI) / 180);
  const out = (k: number) => 1 - seg(f, kCleared + 12 + k * 9, kCleared + 16 + k * 9, E.lin);
  const sky = seg(f, 0, d, E.lin);
  return (
    <>
      <Stage cam={cam} bg="#070810">
        <Flat x={0} y={-1400} z={-800} w={12000} h={6000} q={6}><div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${mixHex('#3A4E7A', '#141C34', sky)} 0%, ${mixHex('#C9846A', '#3A3050', sky)} 70%)`}} /></Flat>
        <Flat x={0} y={-300} z={0} w={3200} h={2600} q={2}>
          <svg width="100%" height="100%" viewBox="0 0 3200 2600" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
            <rect x={2440} y={190} width={200} height={360} fill="#5A3A2C" /><rect x={2470} y={140} width={60} height={70} fill="#8A5A3C" /><rect x={2550} y={150} width={60} height={60} fill="#8A5A3C" />
            <path d="M0 700 L1600 120 L3200 700Z" fill="#2A2E38" />
            {Array.from({length: 9}).map((_, k) => <path key={k} d={`M${180 + k * 160} ${700 - (k < 5 ? k : 9 - k) * 6} l${1500 - k * 160} 0`} stroke="#1E222A" strokeWidth={4} opacity={0.5} />)}
            <rect x={60} y={700} width={3080} height={1900} fill="#D7CCB0" />
            <rect x={60} y={700} width={3080} height={1900} fill="#0A0E1C" opacity={0.42} />
            <rect x={200} y={960} width={2800} height={200} fill="#1F4A32" stroke="#C9A14A" strokeWidth={8} />
            <text x={1600} y={1100} textAnchor="middle" fontFamily="CaslonD" fontSize={116} fill="#E9DFC6">VILLAGE STORES &amp; POST</text>
            {[0, 1, 2].map((k) => <g key={k}><rect x={220 + k * 640} y={2070} width={600} height={50} fill="#E2D8C2" /><rect x={240 + k * 640} y={2120} width={560} height={90} fill="#4A6A3A" />
              {Array.from({length: 9}).map((_, j) => <circle key={j} cx={270 + k * 640 + j * 62} cy={2110} r={24} fill={['#C4122F', '#F2A6B8', '#F6E3A0'][j % 3]} />)}</g>)}
            <path d="M2180 1240 A320 170 0 0 1 2860 1240Z" fill="#2A2218" />
            <rect x={2140} y={2560} width={760} height={40} fill="#8A8478" />
            <g transform="translate(3020 2040)"><rect x={-60} y={0} width={120} height={540} fill={C.red} /><path d="M-70 4 Q0 -70 70 4Z" fill={C.red} /><rect x={-40} y={110} width={80} height={14} fill="#3B0610" /><rect x={-76} y={520} width={152} height={30} fill="#3B0610" /></g>
          </svg>
          {[0, 1, 2].map((k) => {
            const o = out(k);
            return (
              <div key={k} style={{position: 'absolute', left: (240 + k * 640) / 2, top: 1240 / 2, width: 560 / 2, height: 820 / 2, background: `rgba(255,${200 - k * 10},120,${0.88 * o})`, boxShadow: `0 0 ${60 * o}px rgba(255,190,110,${0.5 * o}), inset 0 0 0 9px #2A2218`, overflow: 'hidden'}}>
                {[0, 1].map((sh) => <div key={sh} style={{position: 'absolute', left: 9, right: 9, top: 120 + sh * 130, height: 8, background: `rgba(90,50,20,${0.6 * o + 0.2})`}} />)}
                {Array.from({length: 10}).map((_, j) => <div key={j} style={{position: 'absolute', left: 16 + (j % 5) * 52, top: 70 + Math.floor(j / 5) * 130, width: 30, height: 50, borderRadius: j % 2 ? 4 : '40% 40% 4px 4px', background: `rgba(120,60,30,${0.5 * o + 0.15})`}} />)}
                <div style={{position: 'absolute', inset: 0, background: `rgba(10,12,20,${0.88 * (1 - o)})`}} />
                {[1, 2].map((g) => <div key={g} style={{position: 'absolute', top: 0, bottom: 0, left: `${(g * 100) / 3}%`, width: 6, marginLeft: -3, background: '#E9DFC6'}} />)}
                {[1, 2].map((g) => <div key={g} style={{position: 'absolute', left: 0, right: 0, top: `${(g * 100) / 3}%`, height: 6, marginTop: -3, background: '#E9DFC6'}} />)}
              </div>
            );
          })}
          <div style={{position: 'absolute', left: 2200 / 2, top: 1240 / 2, width: 640 / 2, height: 1320 / 2, background: '#1F3B2F', boxShadow: 'inset 0 0 0 10px #2A2218'}}>
            {[0, 1].map((k) => <div key={k} style={{position: 'absolute', left: 30, right: 30, top: 300 + k * 170, height: 140, boxShadow: 'inset 4px 4px 8px rgba(255,255,255,.08), inset -6px -6px 10px rgba(0,0,0,.35)'}} />)}
            <div style={{position: 'absolute', right: 34, top: 330, width: 18, height: 18, borderRadius: '50%', background: '#C9A14A'}} />
            <div style={{position: 'absolute', left: 60, top: 60, width: 200, height: 120, background: '#3A2E20', borderRadius: 4, transform: `scaleX(${Math.max(Math.abs(signC), 0.045).toFixed(4)})`, filter: `brightness(${(0.62 + 0.38 * Math.abs(signC)).toFixed(3)})`}}>
              {signC >= 0
                ? <div style={{position: 'absolute', inset: 6, background: '#F2ECDF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Sans', fontWeight: 700, fontSize: 40, color: '#2E7D32', opacity: clamp((Math.abs(signC) - 0.06) / 0.1)}}>OPEN</div>
                : <div style={{position: 'absolute', inset: 6, background: '#F2ECDF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Sans', fontWeight: 700, fontSize: 36, color: C.red, opacity: clamp((Math.abs(signC) - 0.06) / 0.1)}}>CLOSED</div>}
            </div>
          </div>
        </Flat>
        <Obj p={[0, 1800, 0]} w={12000} h={5000} flat><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(0deg, #0C0E14, #23252C)'}} /></Obj>
        <Flat x={-2100} y={600} z={0} w={160} h={2800}><div style={{position: 'absolute', left: 70, width: 20, top: 200, bottom: 0, background: '#0C0E12'}}><div style={{position: 'absolute', left: -50, top: -100, width: 120, height: 120, background: '#FFC56E', borderRadius: 10, boxShadow: '0 0 160px 60px rgba(255,170,80,.25)'}} /></div></Flat>
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 70% at 50% 45%, rgba(0,0,0,0) 45%, rgba(0,0,0,.6) 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 330, background: 'linear-gradient(180deg, rgba(0,0,0,0), rgba(0,0,0,.72) 55%)', opacity: seg(f, kTook - 4, kTook + 12) * (1 - seg(f, d - 8, d))}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 860, textAlign: 'center', opacity: seg(f, kTook - 4, kTook + 12) * (1 - seg(f, d - 8, d)) }}>
        <div style={{fontFamily: 'Caslon', fontSize: 40, color: '#F2ECDF', textShadow: '0 2px 10px rgba(0,0,0,.9)'}}>At least 13 people may have taken their own lives.</div>
        <div style={{fontFamily: 'Sans', fontSize: 18, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(242,236,223,.75)', marginTop: 10}}>Post Office Horizon IT Inquiry, Volume 1, 8 July 2025</div>
        <div style={{fontFamily: 'Sans', fontWeight: 700, fontSize: 24, color: '#F2ECDF', marginTop: 16}}>If you&rsquo;re struggling, Samaritans: 116 123, free, any time (UK &amp; ROI)</div>
      </div>
    </>
  );
};

/* ---------- 9G: village bunting; the camera follows the string as pennants turn into dates ---------- */
const DATES: [string, string][] = [
  ['2009', 'Campaign group formed'], ['2019', 'High Court: Horizon had “bugs, errors and defects”'], ['2020', 'Public inquiry set up'],
  ['2021', '39 convictions quashed'], ['JAN 2024', 'TV drama airs'], ['MAY 2024', 'Law quashes convictions'],
];
const PEN_X = (k: number) => -1900 + k * 760;
const sagZ = (x: number) => 2180 - (1 - Math.pow(x / 3900, 2)) * 300;
const Village: React.FC = () => (
  <svg width="100%" height="100%" viewBox="0 0 16000 2600" preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
    <path d="M0 1500 C1600 1200 3200 1320 4800 1420 C6600 1220 8600 1300 10200 1460 C12000 1240 14000 1330 16000 1420 L16000 2600 L0 2600Z" fill="#9DBB7E" />
    <path d="M0 1800 C2000 1600 4000 1700 6000 1760 C8000 1620 10000 1700 12000 1780 C13600 1700 15000 1740 16000 1760 L16000 2600 L0 2600Z" fill="#7FA35E" />
    {Array.from({length: 9}).map((_, k) => {
      const x = 3400 + k * 1150, h = 520 + (k % 3) * 60, wall = ['#EFE3C8', '#E8D7B4', '#F2EADA'][k % 3], roof = ['#5A4A44', '#7A5240', '#4A505A'][k % 3];
      return (
        <g key={k} transform={`translate(${x} ${1980 - h})`}>
          <path d={`M-40 ${h * 0.42} L460 ${h * 0.42} L360 0 L60 0Z`} fill={roof} />
          <rect x={300} y={-90} width={60} height={110} fill="#6A4A3A" />
          <rect x={0} y={h * 0.42} width={420} height={h * 0.58} fill={wall} />
          <rect x={60} y={h * 0.55} width={80} height={70} fill="#7FA6C2" /><rect x={280} y={h * 0.55} width={80} height={70} fill="#7FA6C2" />
          <rect x={180} y={h * 0.62} width={60} height={h * 0.38} fill={['#1F3B2F', '#6A2A2A', '#2A3E6A'][k % 3]} />
        </g>
      );
    })}
    <path d="M2300 1980 L2300 900 L2420 560 L2540 900 L2540 1980Z" fill="#9AA2AA" /><path d="M2380 600 L2420 160 L2460 600Z" fill="#9AA2AA" />
    {Array.from({length: 16}).map((_, k) => <circle key={k} cx={200 + k * 1000 + rnd(k, 2) * 300} cy={1820 + rnd(k, 3) * 160} r={220 + rnd(k, 4) * 140} fill={['#5E8A4A', '#4E7A3E', '#6E9A56'][k % 3]} />)}
    <rect y={2060} width={16000} height={540} fill="#86B35C" />
  </svg>
);
const G9: Shot['el'] = (f, d) => {
  const flips = [rel(T.g, 'campaigning', 147), rel(T.g, 'campaigning', 147) + 20, rel(T.g, 'inquiry', 149), rel(T.g, 'inquiry', 149) + 18, rel(T.g, 'tv', 150) + 2, rel(T.g, 'twenty', 151) + 4];
  const CX = [-1150, -700, -250, 150, 450, 1000];                       // frame centre as each pennant turns (it sits right of centre)
  const c = spline(f, [[0, -1500], ...flips.map((fk, k) => [fk, CX[k]] as [number, number]), [flips[5] + 58, 1250], [d, 1300]]);
  const cam = lookAt([c - 350, 2050, 760], [c, 0, 1450], {fov: 44, roll: Math.sin(f * 0.035) * 1});
  const flags: React.ReactNode[] = [];
  const slots = [-3400, -2900, -2400, ...DATES.map((_, k) => PEN_X(k)), 2400, 2900, 3400];
  for (const px of slots) {
    const di = DATES.findIndex((_, k) => PEN_X(k) === px);
    const date = di >= 0 ? DATES[di] : null;
    const fl = date ? seg(f, flips[di] - 6, flips[di] + 10, E.io) : 0;
    const sw = Math.sin(f * 0.07 + px * 0.01) * (date ? 3 : 6);
    const w = date ? 680 : 320, h = date ? 680 : 360, col = [C.red, '#F6F1E6', '#2E6F95'][((Math.round(px / 500) % 3) + 3) % 3];
    flags.push(
      <Obj key={px} p={[px, 0, sagZ(px)]} r={[sw, 0, 0]} w={0} h={0}>
        <Obj p={[0, 0, -h / 2]} r={[-90, 0, 0]} w={w} h={h}>
          <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateY(${fl * 180}deg)`}}>
            <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', clipPath: date ? 'polygon(0 0, 100% 0, 100% 100%, 50% 84%, 0 100%)' : 'polygon(0 0, 100% 0, 50% 100%)', background: date ? '#C4122F' : col}}>
              {!date && col === '#F6F1E6' && <div style={{position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(#C4122F 18%, transparent 20%)', backgroundSize: '50px 50px'}} />}
              {date && <div style={{position: 'absolute', inset: 0, backgroundImage: 'repeating-linear-gradient(90deg, rgba(255,255,255,.0) 0 60px, rgba(255,255,255,.18) 60px 120px)'}} />}
            </div>
            {date && (
              <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateY(180deg)', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 84%, 0 100%)', background: '#F8F3E8', textAlign: 'center', paddingTop: 40, boxSizing: 'border-box'}}>
                <div style={{fontFamily: 'CaslonD', fontSize: date[0].length > 4 ? 104 : 140, lineHeight: 1, color: '#1E2B4A'}}>{date[0]}</div>
                <div style={{fontFamily: 'Sans', fontWeight: 700, fontSize: date[1].length > 30 ? 44 : 54, lineHeight: 1.1, color: '#2A2A30', margin: '22px 40px 0'}}>{date[1]}</div>
              </div>
            )}
          </div>
        </Obj>
      </Obj>,
    );
  }
  const string: React.ReactNode[] = [];
  for (let sx = -3900; sx < 3900; sx += 200) {
    const z0 = sagZ(sx), z1 = sagZ(sx + 200), len = Math.hypot(200, z1 - z0), sl = (Math.atan2(z1 - z0, 200) * 180) / Math.PI;
    string.push(<Obj key={sx} p={[sx + 100, 0, (z0 + z1) / 2 + 4]} r={[-90, -sl, 0]} w={len + 2} h={10} flat><div style={{position: 'absolute', inset: 0, background: '#3A3530'}} /></Obj>);
  }
  return (
    <>
      <Stage cam={cam} bg="#8FB8D8">
        <Flat x={0} y={-6000} z={-1200} w={24000} h={11000} q={10}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(180deg, #6E9CC6 0%, #A9C8E0 45%, #DCE8EE 75%)'}}>
          {Array.from({length: 9}).map((_, k) => <div key={k} style={{position: 'absolute', left: `${4 + k * 11}%`, top: `${14 + rnd(k, 5) * 22}%`, width: 160 + rnd(k, 6) * 120, height: 44 + rnd(k, 7) * 20, borderRadius: 40, background: 'rgba(255,255,255,.75)', boxShadow: '40px -16px 0 rgba(255,255,255,.65), -30px -8px 0 rgba(255,255,255,.55)'}} />)}
        </div></Flat>
        <Flat x={0} y={-4200} z={-300} w={16000} h={2600} q={6}><Village /></Flat>
        <Obj p={[0, -800, -2]} w={20000} h={9000} flat><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(0deg, #8DBB62, #79A852)'}} /></Obj>
        {[-3900, 3900].map((px) => <Flat key={px} x={px} y={0} z={0} w={70} h={2300}><div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, #CFC6B0, #F2ECDF, #B8AE96)'}} /></Flat>)}
        {string}
        {flags}
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 90% 85% at 50% 45%, rgba(0,0,0,0) 65%, rgba(0,0,0,.2) 100%)'}} />
      <Src text="JFSA; Bates v Post Office (No 6), High Court 2019; Post Office Horizon IT Inquiry; Court of Appeal, Apr 2021; Post Office (Horizon System) Offences Act 2024" op={seg(f, 14, 30)} />
    </>
  );
};

/* ---------- 9H: back in the hall at dusk; the camera rolls level over the post; nobody comes ---------- */
const H9: Shot['el'] = (f, d) => {
  const kList = rel(T.h, 'listening', 161);
  const L = mixLight(LIGHT.dusk, LIGHT.afternoon, 0.3);
  const t = seg(f, 0, d - 24, E.io);
  /* square on to the door, the post in the foreground: the frame rolls level as the line lands */
  const cam = lookAt([lerp(900, 500, t), lerp(3600, 3000, t), lerp(820, 1000, t)], [lerp(-250, -150, t), DOOR.y, lerp(1500, 1150, t)], {fov: 50, roll: lerp(-18, 0, t)});
  const q = seg(f, 10, 30) * (1 - seg(f, kList - 34, kList - 8));
  return (
    <>
      <Stage cam={cam} bg="#050507">
        <Hall L={L} ceiling={false} />
        <Pile n={CARD_IDX[9] + 1} L={L} />
      </Stage>
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 65% at 50% 55%, rgba(0,0,0,0) 45%, rgba(0,0,0,.55) 100%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 200, height: 420, background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(0,0,0,.5), rgba(0,0,0,0))', opacity: q}} />
      <div style={{position: 'absolute', left: W / 2 - 760, width: 1520, top: 300, textAlign: 'center', opacity: q}}>
        <div style={{fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 62, lineHeight: 1.2, color: '#F2ECDF', textShadow: '0 3px 20px rgba(0,0,0,.9)'}}>&ldquo;The most widespread miscarriage of justice<br />it has ever investigated.&rdquo;</div>
        <div style={{fontFamily: 'Sans', fontWeight: 700, fontSize: 21, letterSpacing: '0.16em', color: 'rgba(242,236,223,.88)', marginTop: 22, textShadow: '0 2px 8px rgba(0,0,0,.9)'}}>THE CRIMINAL CASES REVIEW COMMISSION, ON THE HORIZON CASES</div>
      </div>
    </>
  );
};

export const E9_SHOTS: Shot[] = [
  {id: '9A', at: T.a, el: A9}, {id: '9B', at: T.b, el: B9}, {id: '9C', at: T.c, el: C9}, {id: '9D', at: T.d, el: D9},
  {id: '9E', at: T.e, el: E9}, {id: '9F', at: T.f, el: F9}, {id: '9G', at: T.g, el: G9}, {id: '9H', at: T.h, el: H9},
];
void clamp; void W;
