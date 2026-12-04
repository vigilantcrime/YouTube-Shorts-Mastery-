/* Shared pieces for the countdown entries: the entry card's back, the arriving two-sided card,
   and helpers for the hall shots that open and close each entry. */
import React from 'react';
import {C, Obj, Paper, clamp, seg, E} from './kit';
import {Light, landing, fallPose, FloorShadow} from './hall';
import {CARD_IDX, TITLES, STAMP_COL, QUIET} from './mail';
import {PC_W, PC_H, PostBack, Postmark, Stamp, Write} from './postal';

/** postmark place/date per entry (the date is the date the fact refers to) */
export const POSTMARK: Record<number, [string, string]> = {
  10: ['London', '21 DEC 2025'], 9: ['Village', 'APR 2021'], 8: ['Britain', '2026'], 7: ['Britain', '2024/25'], 6: ['England', 'SEP 2026'],
  5: ['England', 'JUN 2026'], 4: ['Rochdale', 'DEC 2020'], 3: ['UK', '2024/25'], 2: ['UK', '2026'], 1: ['Wood Green', 'JAN 2006'],
};
/** the source, printed up the divider like a publisher's credit */
export const CREDIT: Record<number, string> = {
  10: 'Sunrise/sunset: timeanddate.com · SAD: NHS',
  9: 'CCRC · Post Office Horizon IT Inquiry · BBC',
  8: 'Joseph Rowntree Foundation, UK Poverty 2026',
  7: 'Trussell, end-of-year stats 2024/25',
  6: 'NHS England, RTT waiting times, Sep 2026',
  5: 'MHCLG, temporary accommodation, Jun 2026',
  4: 'Coroner’s report, Nov 2022 · Awaab’s Law',
  3: 'DWP, HBAI 2023/24 and 2024/25',
  2: 'ONS · CALM · Samaritans 116 123',
  1: 'Dreams of a Life (2011) · press reports, 2006',
};

/** the back of entry e's card; p = write-on progress of the handwritten title */
export const EntryBack: React.FC<{e: number; p?: number}> = ({e, p = 1}) => (
  <PostBack
    message={<Write text={`No. ${e}\n${e === 8 ? TITLES[e].replace(', and ', ',\nand ') : TITLES[e]}`} p={p} size={QUIET.has(e) ? 38 : 42} lh={1.04} color={C.inkBlue} />}
    stamp={<Stamp value={String(e)} color={STAMP_COL[e]} />}
    postmark={<Postmark place={POSTMARK[e][0]} date={POSTMARK[e][1]} seed={e + 20} />}
    address={['The Occupier', 'No. 14', 'Britain']}
    credit={CREDIT[e]}
  />
);

/** a two-sided card (front art inside the white border; back = EntryBack). flip 0 = front up, 1 = back up.
    Flips about the card's long axis. dim darkens both faces for the hall's light. */
export const TwoSided: React.FC<{front?: React.ReactNode; back: React.ReactNode; flip: number; dim?: number; gloss?: number}> = ({front, back, flip, dim = 0, gloss = 0}) => {
  const ang = flip * 180, edge = Math.abs(Math.sin((ang * Math.PI) / 180)) * 0.3;
  const shade = `rgba(8,6,4,${clamp(dim + edge).toFixed(3)})`;
  return (
    <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: `rotateX(${ang}deg)`}}>
      <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden'}}>
        <Paper w={PC_W} h={PC_H} color={C.ivory} radius={6} shadow={0.6} texOp={0.55} gloss={gloss}>
          <div style={{position: 'absolute', inset: 14, overflow: 'hidden', borderRadius: 2}}>{front}</div>
          <div style={{position: 'absolute', inset: 0, background: shade}} />
        </Paper>
      </div>
      <div style={{position: 'absolute', inset: 0, backfaceVisibility: 'hidden', transform: 'rotateX(180deg)'}}>
        <Paper w={PC_W} h={PC_H} color={C.card} radius={6} shadow={0.6} texOp={0.95}>
          {back}
          <div style={{position: 'absolute', inset: 0, background: shade}} />
        </Paper>
      </div>
    </div>
  );
};

/** entry e's card falling through the letterbox to its landing spot.
    t: fall progress 0..1; flip: 0 front visible .. 1 back visible (quiet entries stay back-up); titleP: write-on */
export const ArrivingCard: React.FC<{e: number; t: number; L: Light; front?: React.ReactNode; flip?: number; titleP?: number; gloss?: number}> =
  ({e, t, L, front, flip, titleP = 1, gloss = 0}) => {
  if (t <= 0) return null;
  const i = CARD_IDX[e], P = fallPose(t, landing(i), i);
  const fl = QUIET.has(e) ? 1 : flip ?? 1;
  const dim = clamp(0.5 - L.amb * 0.8 - L.bulb * 0.1, 0, 0.45);
  return (
    <>
      <FloorShadow x={P.x} y={P.y} z={P.z} w={PC_W} h={PC_H} rot={P.rz} k={clamp(1.2 - P.z / 4000)} />
      <Obj p={[P.x, P.y, P.z + 4]} r={[P.rx, 0, P.rz]} w={PC_W} h={PC_H}>
        <TwoSided front={front} back={<EntryBack e={e} p={titleP} />} flip={fl} dim={dim} gloss={gloss} />
      </Obj>
    </>
  );
};

/** where entry e's card ends up on the mat */
export const cardRest = (e: number) => landing(CARD_IDX[e]);

/** quick helpers used by several shots */
export const fadeIn = (f: number, a = 0, b = 8) => seg(f, a, b, E.lin);
