/* The post on the mat: one deterministic sequence of items, so the pile is identical in every shot and
   grows across the video. Lightweight drawings (they are many and often small). */
import React from 'react';
import {C, Obj, clamp, rnd} from './kit';
import {landing, fallPose, FloorShadow, Light, rgba} from './hall';

export type MailKind = 'card' | 'env' | 'brown' | 'flyer' | 'final' | 'paper' | 'greet';
export type Mail = {kind: MailKind; entry?: number; seed: number};
export const TITLES: Record<number, string> = {
  10: 'The darkness itself', 9: 'The Post Office scandal', 8: 'Working, and still poor', 7: 'The food bank queue', 6: 'Waiting to be seen',
  5: 'Growing up in one room', 4: 'The mould that kills', 3: 'The children who go without', 2: "The men who don't talk", 1: 'Dying alone, and nobody noticing',
};
export const STAMP_COL: Record<number, string> = {10: '#1F3A6B', 9: '#8E0E22', 8: '#3E5C3A', 7: '#A0682A', 6: '#24546B', 5: '#6B3A5E', 4: '#46503C', 3: '#B0452E', 2: '#2E3A4E', 1: '#1E1E24'};
export const QUIET = new Set([4, 2, 1]);                 // cards that arrive face-down (no cheerful front)

const FILL: Record<number, MailKind[]> = {
  10: ['env', 'flyer'], 9: ['brown', 'env', 'paper'], 8: ['brown', 'final', 'brown', 'flyer'], 7: ['flyer', 'env', 'brown'], 6: ['env', 'brown', 'flyer'],
  5: ['brown', 'paper', 'env'], 4: ['final', 'brown', 'env'], 3: ['flyer', 'brown', 'env', 'paper'], 2: ['env', 'final', 'brown'], 1: ['brown', 'final', 'flyer', 'env', 'final'],
};
export const MAIL: Mail[] = [{kind: 'greet', seed: 0}];
export const CARD_IDX: Record<number, number> = {};
for (const e of [10, 9, 8, 7, 6, 5, 4, 3, 2, 1]) {
  for (const k of FILL[e]) MAIL.push({kind: k, seed: MAIL.length});
  CARD_IDX[e] = MAIL.length; MAIL.push({kind: 'card', entry: e, seed: MAIL.length});
}
export const YEARS_START = MAIL.length;                  // two years of post for the #1 time-lapse
for (let i = 0; i < 48; i++) MAIL.push({kind: (['brown', 'final', 'flyer', 'env', 'paper', 'final', 'brown', 'env'] as MailKind[])[i % 8], seed: MAIL.length});
/** items already on the mat when entry e's card is about to arrive */
export const before = (e: number) => CARD_IDX[e];

export const SIZE: Record<MailKind, [number, number]> = {
  card: [600, 400], greet: [600, 400], env: [880, 440], brown: [916, 648], flyer: [592, 840], final: [880, 440], paper: [1000, 760],
};

/** lite back of a countdown card (as it lies in the pile) */
export const PileCard: React.FC<{e: number}> = ({e}) => (
  <div style={{position: 'absolute', inset: 0, background: '#F3EDE0', borderRadius: 6, boxShadow: 'inset 0 0 0 1px rgba(60,45,25,.15)'}}>
    <div style={{position: 'absolute', left: 333, top: 56, bottom: 26, width: 1.5, background: 'rgba(40,40,45,.5)'}} />
    <div style={{position: 'absolute', left: 34, top: 62, width: 280, fontFamily: 'Hand', fontWeight: 600, fontSize: 34, lineHeight: 1.08, color: C.inkBlue}}>No. {e}<br />{TITLES[e]}</div>
    <div style={{position: 'absolute', right: 26, top: 26, width: 96, height: 116, background: '#FBF7EE', padding: 7, boxSizing: 'border-box'}}>
      <div style={{width: '100%', height: '100%', background: STAMP_COL[e], display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'CaslonD', fontSize: 46, color: '#FBF7EE'}}>{e}</div>
    </div>
    <div style={{position: 'absolute', right: 92, top: 34, width: 96, height: 96, borderRadius: '50%', border: '2.5px solid rgba(37,37,44,.6)'}} />
    {[0, 1, 2].map((i) => <div key={i} style={{position: 'absolute', left: 362, right: 30, top: 230 + i * 44, height: 1.2, background: 'rgba(40,40,45,.4)'}} />)}
  </div>
);

const Lines: React.FC<{x: number; y: number; n: number; w: number; gap?: number; c?: string; h?: number}> = ({x, y, n, w, gap = 30, c = 'rgba(30,30,34,.55)', h = 9}) => (
  <>{Array.from({length: n}).map((_, i) => <div key={i} style={{position: 'absolute', left: x, top: y + i * gap, width: w * (i === n - 1 ? 0.6 : 1), height: h, background: c, borderRadius: 2}} />)}</>
);

/** one item's face */
export const MailFace: React.FC<{m: Mail}> = ({m}) => {
  const [w, h] = SIZE[m.kind];
  const s = m.seed;
  switch (m.kind) {
    case 'card': return <PileCard e={m.entry!} />;
    case 'greet': return (
      <div style={{position: 'absolute', inset: 0, background: '#F3EDE0', borderRadius: 6}}>
        <div style={{position: 'absolute', left: 333, top: 56, bottom: 26, width: 1.5, background: 'rgba(40,40,45,.5)'}} />
        <div style={{position: 'absolute', left: 34, top: 80, fontFamily: 'Hand', fontWeight: 600, fontSize: 40, lineHeight: 1.05, color: C.inkBlue}}>Not on the<br />postcard.</div>
        <div style={{position: 'absolute', right: 26, top: 26, width: 96, height: 116, background: '#FBF7EE', padding: 7, boxSizing: 'border-box'}}><div style={{width: '100%', height: '100%', background: C.red}} /></div>
      </div>
    );
    case 'env': case 'final': return (
      <div style={{position: 'absolute', inset: 0, background: m.kind === 'final' ? '#F7F5EF' : '#EFEBE2', borderRadius: 4, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.08)'}}>
        {m.kind === 'final' && <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 70, background: '#B3121F', borderRadius: '4px 4px 0 0', color: '#fff', fontFamily: 'Sans', fontWeight: 700, fontSize: 40, letterSpacing: '0.12em', lineHeight: '70px', paddingLeft: 40}}>FINAL NOTICE</div>}
        <div style={{position: 'absolute', left: 330, top: 190, width: 420, height: 160, background: 'rgba(255,255,255,.6)', border: '2px solid rgba(0,0,0,.1)'}} />
        <Lines x={350} y={212} n={4} w={300 + rnd(s, 1) * 60} />
        <div style={{position: 'absolute', right: 40, top: m.kind === 'final' ? 100 : 36, width: 120, height: 70, border: '3px solid rgba(40,40,50,.45)', borderRadius: 4}} />
      </div>
    );
    case 'brown': return (
      <div style={{position: 'absolute', inset: 0, background: '#B8935E', borderRadius: 4, boxShadow: 'inset 0 0 0 1px rgba(0,0,0,.15)'}}>
        <div style={{position: 'absolute', left: 70, top: 300, width: 460, height: 200, background: 'rgba(240,236,228,.85)', border: '2px solid rgba(0,0,0,.12)'}} />
        <Lines x={92} y={326} n={4} w={360} c="rgba(20,20,24,.6)" />
        <div style={{position: 'absolute', left: 60, top: 60, fontFamily: 'Sans', fontWeight: 700, fontSize: 34, letterSpacing: '0.06em', color: 'rgba(30,24,16,.75)'}}>{rnd(s, 2) > 0.5 ? 'IMPORTANT · OPEN NOW' : 'PRIVATE & CONFIDENTIAL'}</div>
      </div>
    );
    case 'flyer': {
      const hue = (['#E8C547', '#D9452F', '#3D7BB8', '#5BA35B'])[Math.floor(rnd(s, 5) * 4)];
      const word = (['MENU', 'SALE', 'FREE QUOTE', 'CLEARANCE', 'OPEN LATE'])[Math.floor(rnd(s, 6) * 5)];
      return (
        <div style={{position: 'absolute', inset: 0, background: hue, borderRadius: 3}}>
          <div style={{position: 'absolute', left: 40, right: 40, top: 60, fontFamily: 'Sans', fontWeight: 700, fontSize: word.length > 6 ? 84 : 120, lineHeight: 1, color: '#fff', textAlign: 'center'}}>{word}</div>
          <div style={{position: 'absolute', left: 60, right: 60, top: 330, height: 280, background: 'rgba(255,255,255,.85)', borderRadius: 8}} />
          <Lines x={90} y={370} n={6} w={400} />
        </div>
      );
    }
    case 'paper': return (
      <div style={{position: 'absolute', inset: 0, background: '#E6E1D6', borderRadius: 2}}>
        <div style={{position: 'absolute', left: 40, top: 30, fontFamily: 'CaslonD', fontSize: 92, color: '#222'}}>The Weekly</div>
        <div style={{position: 'absolute', left: 40, right: 40, top: 150, height: 4, background: '#222'}} />
        {[0, 1, 2].map((c) => <Lines key={c} x={40 + c * 310} y={190} n={16} w={280} gap={30} c="rgba(30,30,30,.35)" h={8} />)}
      </div>
    );
  }
  void w; void h; return null;
};

/** the pile: items [0, n) at rest; optionally item `arrive` falling (t 0..1) */
export const Pile: React.FC<{n: number; L: Light; arrive?: {i: number; t: number; face?: React.ReactNode}; from?: number}> = ({n, L, arrive, from = 0}) => {
  const dim = 0.28 + L.amb * 0.62;
  const items: React.ReactNode[] = [];
  for (let i = from; i < Math.min(n, MAIL.length); i++) {
    const m = MAIL[i]; const [w, h] = SIZE[m.kind]; const P = landing(i);
    items.push(
      <React.Fragment key={i}>
        <FloorShadow x={P.x} y={P.y} z={2} w={w} h={h} rot={P.rot} k={0.8} />
        <Obj p={[P.x, P.y, P.z]} r={[0, 0, P.rot]} w={w} h={h} flat>
          <MailFace m={m} />
          <div style={{position: 'absolute', inset: 0, background: `rgba(8,6,4,${(1 - dim).toFixed(3)})`, borderRadius: 4}} />
          <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${rgba(L.sky, 0.14 * L.glass)}, rgba(0,0,0,0) 70%)`}} />
        </Obj>
      </React.Fragment>,
    );
  }
  if (arrive && arrive.t > 0) {
    const m = MAIL[arrive.i]; const [w, h] = SIZE[m.kind]; const P = fallPose(arrive.t, landing(arrive.i), arrive.i);
    items.push(
      <React.Fragment key="arr">
        <FloorShadow x={P.x} y={P.y} z={P.z} w={w} h={h} rot={P.rz} k={clamp(1 - P.z / 4000)} />
        <Obj p={[P.x, P.y, P.z + 4]} r={[P.rx, 0, P.rz]} w={w} h={h} flat>{arrive.face ?? <MailFace m={m} />}</Obj>
      </React.Fragment>,
    );
  }
  return <>{items}</>;
};
