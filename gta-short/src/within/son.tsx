/* The son: a rigged, drawn figure (side view). World units, y down. IK hands and feet. Two outfits. */
import React from 'react';
import {P, Lt, Limb, DirGrad, RimFilter, add, bend, lerp, mix, clamp, G} from './kit';

export type Son = {
  hip: P; lean: number; head: number; face: 1 | -1;
  hN: P; hF: P; fN: P; fF: P; liftN?: number; liftF?: number;
  handN: 'grip' | 'open' | 'fist'; handF: 'grip' | 'open' | 'fist';
  outfit: 'base' | 'suit'; eyes: 'open' | 'closed' | 'squint' | 'down'; mouth: 'closed' | 'talk' | 'strain' | 'smile' | 'sad'; talk: number; brow: number; tear?: number;
};
export const L = {torso: 80, ua: 52, fa: 46, th: 64, sh: 62, ank: 9};

const SKIN = '#C68C68';
const COL = {
  base: {coat: '#5A5D39', coatD: '#34361f', legs: '#2E3C57', shoe: '#EDECE6', hood: '#8B8D92'},
  suit: {coat: '#B48D5C', coatD: '#5e4528', legs: '#2C2D33', shoe: '#141416', hood: '#F1F1EE'},
};

export const joints = (s: Son) => {
  const t = 180 - s.face * s.lean;
  const N = add(s.hip, t, L.torso);
  const S0 = add(s.hip, t, L.torso - 9);
  const S: P = [S0[0] - s.face * 2, S0[1]];
  const HP = add(N, t - s.face * 10, 10);
  const tilt = 180 - t;
  const headRot = tilt * 0.55 - s.face * s.head;
  const Hj: P = [s.hip[0] + s.face * 3, s.hip[1] + 2];
  const [kN, aN] = bend(Hj, s.fN, L.th, L.sh, [s.face, -0.15]);
  const [kF, aF] = bend(Hj, s.fF, L.th, L.sh, [s.face, -0.15]);
  const [eN, wN] = bend(S, s.hN, L.ua, L.fa, [-s.face, 1]);
  const [eF, wF] = bend(S, s.hF, L.ua, L.fa, [-s.face, 1]);
  return {t, N, S, HP, headRot, Hj, kN, aN, kF, aF, eN, wN, eF, wF};
};

const Hand: React.FC<{W: P; a: number; kind: Son['handN']; face: number; skin: string; watch?: boolean}> = ({W, a, kind, face, skin, watch}) => (
  <g transform={`translate(${W[0].toFixed(2)} ${W[1].toFixed(2)}) rotate(${a.toFixed(2)}) scale(1 ${face})`}>
    {kind === 'open' ? (
      <>
        <path d="M 0 -4.8 C 6 -6.2 13 -5.8 19 -3.6 C 21.6 -2.6 21.4 0.6 19.2 1.2 L 12.4 2.4 C 10.4 4.8 6 5.8 0 4.8 Z" fill={skin} stroke="rgba(60,32,22,.6)" strokeWidth={0.6} />
        <path d="M 8 -2.6 L 18.6 -2 M 8.4 -0.4 L 18.4 0.2" stroke="rgba(90,50,35,.4)" strokeWidth={0.45} />
        <path d="M 4 -4.4 C 7 -8 11 -8.6 13 -7" stroke="rgba(60,32,22,.6)" fill={skin} strokeWidth={0.6} />
      </>
    ) : (
      <>
        <path d="M 0 -5.2 C 5 -7.2 12 -7.6 15.8 -4.8 C 18.6 -2.4 18.4 2.6 15.6 5 C 12 7.8 5.6 7.6 0 5.2 Z" fill={skin} stroke="rgba(60,32,22,.6)" strokeWidth={0.6} />
        <path d="M 11 -6.2 Q 13 -3 12.6 0.8 M 14.6 -5.2 Q 16.4 -1.6 15.6 2.6 M 8 -6.6 Q 9.4 -3.4 9.2 0" stroke="rgba(90,50,35,.4)" strokeWidth={0.5} fill="none" />
        <path d="M 4 -5.4 C 7 -8.6 12 -8.8 14 -6.2 C 12 -4.6 8 -3.8 5 -3.2 Z" fill={mix(skin, '#ffffff', 0.08)} stroke="rgba(60,32,22,.55)" strokeWidth={0.5} />
        <path d="M 13.2 -5.4 L 14.4 -4.6" stroke="#f3e5dc" strokeWidth={0.6} opacity={0.7} />
      </>
    )}
    {watch && <rect x={-3.4} y={-5.4} width={4.2} height={10.8} rx={1.2} fill="#D4A84A" stroke="#7a5a1a" strokeWidth={0.5} />}
  </g>
);

const Shoe: React.FC<{A: P; a: number; face: number; c: string; suit: boolean}> = ({A, a, face, c, suit}) => (
  <g transform={`translate(${A[0].toFixed(2)} ${A[1].toFixed(2)}) scale(${face} 1) rotate(${a.toFixed(2)})`}>
    {suit ? (
      <>
        <path d="M -9 -5 C -10 2 -9.4 7 -8 8.6 L 22 8.6 C 27 8.6 28 5.4 26 3 C 23 0 16 -2 10 -3.4 C 6 -4.6 3 -7.4 0 -7.6 C -4 -7.8 -8 -7.4 -9 -5 Z" fill={c} stroke="#000" strokeWidth={0.6} />
        <path d="M 8 -2.6 C 14 -1.2 20 0.6 24 3.4" stroke="#6a6a72" strokeWidth={0.9} fill="none" opacity={0.8} />
        <path d="M -8 8.6 L 24 8.6" stroke="#3a2a20" strokeWidth={1.6} />
      </>
    ) : (
      <>
        <path d="M -9.4 -4.4 C -10.4 2 -9.8 6.4 -8.4 7.6 L 23 7.6 C 27 7.6 28 4.4 26.4 2.2 C 24.2 -0.8 17 -2.6 11 -3.8 C 7 -4.8 3.2 -8.2 0 -8.6 C -4.4 -8.8 -8.4 -7.4 -9.4 -4.4 Z" fill={c} stroke="rgba(40,40,45,.7)" strokeWidth={0.6} />
        <path d="M -9.6 4.4 L 26.6 4.4 L 26.4 7.4 Q 26 9.6 22 9.6 L -8 9.6 Q -10 9.4 -9.6 7 Z" fill="#DEDAD1" stroke="rgba(60,60,60,.6)" strokeWidth={0.5} />
        <path d="M -9.4 6.8 L 26 6.8" stroke="#9c978c" strokeWidth={0.5} />
        <path d="M 6 -3.6 L 8 -1.4 M 9 -3 L 11 -0.8 M 12 -2.4 L 14 -0.2" stroke="#9b9ba4" strokeWidth={0.8} />
        <path d="M -2 -2 C 4 0 12 1.4 20 2.6" stroke="#b7b3ab" strokeWidth={0.6} fill="none" strokeDasharray="1.2 1" />
        <path d="M -7.6 -4 Q -6 -8.6 -2 -8" stroke="#c4c0b8" strokeWidth={1.2} fill="none" />
      </>
    )}
  </g>
);

const SonHead: React.FC<{s: Son; id: string}> = ({s, id}) => {
  const suit = s.outfit === 'suit';
  const br = s.brow;
  return (
    <g>
      <defs>
        <radialGradient id={id + 'fc'} cx="64%" cy="40%" r="72%">
          <stop offset="0" stopColor={mix(SKIN, '#FFE6D2', 0.22)} />
          <stop offset="1" stopColor={mix(SKIN, '#5a2e1e', 0.3)} />
        </radialGradient>
      </defs>
      <path d="M -7 2 C -7 10 -8 16 -9 24 L 9 24 C 8 16 8 11 9.6 5 Z" fill={mix(SKIN, '#6a3a28', 0.18)} stroke="rgba(60,32,22,.55)" strokeWidth={0.5} />
      <path d="M 9 7 Q 6 9 5.4 14" stroke="rgba(90,50,35,.35)" strokeWidth={0.6} fill="none" />
      <path d="M -6 6 C -12 2 -16 -8 -15 -18 C -14 -28 -6 -34 3 -34 C 10 -34 14 -29 15 -23 C 15.6 -20 16 -18 16.4 -16.5 C 15.4 -15 15.2 -14 15.6 -12.6 C 17 -10 19.2 -7.4 19.6 -5.8 C 19.8 -4.6 18.6 -3.8 17.2 -4 C 16.6 -3.9 16.3 -3.6 16.4 -3 C 16.7 -2.2 17.4 -1.6 17.2 -0.8 C 16.6 -0.4 16 -0.3 15.8 0 C 16.4 0.5 16.8 1.2 16.4 2 C 15.6 2.6 15.2 3 15.6 3.8 C 16.2 5.2 15.8 7.4 13.4 8.2 C 10 9.2 4.6 8.2 1.6 5.4 C 0 4 -2.6 3 -4 3.6 Z" fill={`url(#${id}fc)`} stroke="rgba(60,32,22,.6)" strokeWidth={0.6} />
      {!suit && <path d="M 1.6 5.4 C 4.6 8.2 10 9.2 13.4 8.2 C 15.8 7.4 16.2 5.2 15.6 3.8 C 15.2 3 15.6 2.6 16.4 2 L 16 0.4 L 15 -1 L 16.8 -2.6 L 16.4 -3.4 C 15 -3 13 -2 12.4 0 C 11 3 6 4 2 1 C 0 -1 -2 -2 -3 -2 Z" fill="#2a1d16" opacity={0.2} />}
      <path d="M 16.6 -5.6 Q 18 -4.4 17.6 -4.1" stroke="rgba(90,50,35,.5)" strokeWidth={0.5} fill="none" />
      <ellipse cx={11} cy={-7} rx={3.4} ry={2.4} fill="#C9604A" opacity={0.15} />
      {/* ear */}
      <path d="M -1 -15.6 C -6.4 -17 -8 -12 -7 -8.6 C -6.4 -6 -4.2 -4.6 -2 -5.2 C -0.8 -7.2 -1.2 -10.6 -0.4 -12.4 Z" fill={mix(SKIN, '#7a3a2a', 0.12)} stroke="rgba(60,32,22,.6)" strokeWidth={0.55} />
      <path d="M -2.6 -13.6 C -5.4 -13.6 -5.6 -10 -4.4 -8.4" stroke="rgba(80,40,30,.55)" strokeWidth={0.55} fill="none" />
      {/* eye */}
      {s.eyes === 'closed' ? (
        <path d="M 11.6 -13.2 Q 13.4 -12.2 15.2 -13.4" stroke="#2a1a14" strokeWidth={0.8} fill="none" strokeLinecap="round" />
      ) : (
        <>
          <path d="M 11.5 -13.9 Q 13.4 -15.5 15.1 -13.7 Q 13.6 -12.5 11.7 -13.1 Z" fill="#F1ECE6" />
          <circle cx={s.eyes === 'down' ? 13.7 : 13.9} cy={s.eyes === 'down' ? -13.2 : -13.8} r={1.25} fill="#3b2416" />
          <circle cx={s.eyes === 'down' ? 13.8 : 14} cy={s.eyes === 'down' ? -13.2 : -13.8} r={0.6} fill="#0d0806" />
          <circle cx={14.3} cy={-14.3} r={0.36} fill="#fff" />
          {s.eyes === 'squint' && <path d="M 11.3 -14.2 Q 13.4 -15.8 15.3 -13.8 Q 13.4 -13.3 11.4 -13.4 Z" fill={mix(SKIN, '#7a3a2a', 0.1)} />}
          <path d="M 11.2 -14 Q 13.4 -15.9 15.4 -13.8" stroke="#1c120d" strokeWidth={0.95} fill="none" strokeLinecap="round" />
          <path d="M 14.9 -14.3 L 15.9 -15" stroke="#1c120d" strokeWidth={0.5} />
          {s.tear ? <path d="M 12 -12.9 Q 13.6 -12.3 15 -13" stroke="#fff" strokeWidth={0.5} opacity={0.7 * s.tear} fill="none" /> : null}
        </>
      )}
      <path d="M 11.4 -15.5 Q 13.4 -16.8 15.2 -15.3" stroke="rgba(80,40,30,.45)" strokeWidth={0.5} fill="none" />
      <path d={`M 10.2 ${-17.4 - br * 0.9} Q 13.2 ${-18.8 + br * 0.2} 16 ${-17.4 + br * 0.6}`} stroke="#22160f" strokeWidth={1.7} fill="none" strokeLinecap="round" />
      {/* mouth */}
      {s.mouth === 'talk' && s.talk > 0.05 ? (
        <path d={`M 14.6 -0.4 Q 16 -0.7 16.8 -0.3 Q 16.2 ${0.6 + s.talk * 1.7} 14.8 ${0.3 + s.talk * 0.9} Z`} fill="#3a1410" stroke="#6e3a30" strokeWidth={0.5} />
      ) : s.mouth === 'strain' ? (
        <>
          <path d="M 14 -0.6 L 16.8 -0.5 L 16.8 0.7 L 14.1 0.6 Z" fill="#efe9e0" stroke="#6e3a30" strokeWidth={0.5} />
          <path d="M 14.4 0 L 16.7 0.1" stroke="#a99" strokeWidth={0.3} />
        </>
      ) : s.mouth === 'smile' ? (
        <path d="M 13.6 -1.2 Q 15.2 0.6 16.8 -0.2" stroke="#6e3a30" strokeWidth={0.85} fill="none" strokeLinecap="round" />
      ) : s.mouth === 'sad' ? (
        <path d="M 13.8 0.6 Q 15.2 -0.6 16.7 -0.2" stroke="#6e3a30" strokeWidth={0.85} fill="none" strokeLinecap="round" />
      ) : (
        <path d="M 14.2 -0.3 Q 15.5 0 16.6 -0.2" stroke="#6e3a30" strokeWidth={0.8} fill="none" strokeLinecap="round" />
      )}
      {/* hair */}
      {suit ? (
        <>
          <path d="M -15.6 -14 C -17.4 -27 -9 -37 3 -36.4 C 12 -36 17.2 -31 16 -24.6 C 13.4 -26.4 8 -27.6 3 -26.6 C 0 -24.6 -0.6 -21 -1.6 -17.6 L -4.4 -16.8 L -4.8 -12.4 C -9 -11 -13 -10 -15.6 -14 Z" fill="#1d1511" stroke="#0a0705" strokeWidth={0.6} />
          <path d="M -13 -26 C -6 -33 6 -34 14 -29 M -14 -21 C -7 -29 4 -31 12 -27.5 M -14.4 -16 C -9 -23 0 -26 8 -26" stroke="#4a3a30" strokeWidth={0.6} fill="none" opacity={0.8} />
        </>
      ) : (
        <>
          <path d="M -15.6 -14 C -17.6 -26 -10 -37.4 2 -37 C 6 -38.6 10 -37.6 12 -36 C 15.6 -34 17.6 -29 15.8 -24.8 C 13 -27.2 9.6 -27.6 6.4 -26.6 C 3 -24.6 1 -22 -0.6 -18.6 L -4.4 -16.8 L -4.8 -12.2 C -8.6 -11.2 -12.8 -9.6 -15.6 -14 Z" fill="#241913" stroke="#0a0705" strokeWidth={0.6} />
          {[[-12, -30, -4, -37.6], [-7, -32, 2, -38.6], [-2, -32, 7, -38], [3, -31, 12, -36.6], [8, -30, 15.6, -31.4], [-14, -24, -10, -33], [11, -28.4, 16.6, -27]].map(([a, b, c, d], i) => (
            <path key={i} d={`M ${a} ${b} Q ${(a + c) / 2 + 1} ${(b + d) / 2 - 2} ${c} ${d}`} stroke="#5a4334" strokeWidth={0.7} fill="none" strokeLinecap="round" />
          ))}
        </>
      )}
    </g>
  );
};

export const SonFig: React.FC<{s: Son; lt: Lt; id: string; prop?: React.ReactNode; propFar?: React.ReactNode; noRim?: boolean}> = ({s, lt, id, prop, propFar, noRim}) => {
  const j = joints(s);
  const C = COL[s.outfit];
  const suit = s.outfit === 'suit';
  const face = s.face;
  const sp: P = [Math.sin((j.t * Math.PI) / 180), Math.cos((j.t * Math.PI) / 180)];
  const fw: P = [-sp[1] * face, sp[0] * face];
  const T = (u: number, v: number): P => [s.hip[0] + sp[0] * u * L.torso + fw[0] * v, s.hip[1] + sp[1] * u * L.torso + fw[1] * v];
  const hem = suit ? -0.5 : -0.14;
  const prof: [number, number][] = [[hem, -22], [0.1, -20.5], [0.4, -19.5], [0.7, -21.5], [0.9, -18.5], [1.0, -11], [1.0, 10], [0.86, 21], [0.6, 20.5], [0.35, 18], [0.1, 18.5], [hem, 20.5]];
  const torso = prof.map(([u, v], i) => (i === 0 ? 'M' : 'L') + T(u, v).map((q) => q.toFixed(2)).join(' ')).join(' ') + 'Z';
  const ang = (a: P, b: P) => (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
  const footA = (A: P, lift: number) => {
    const g = (Math.atan2(G(A[0] + 10) - G(A[0] - 10), 20) * 180) / Math.PI;
    return face * g + lift * 28;
  };
  const leg = (H: P, K: P, A: P, far: boolean, lift: number) => {
    const c = far ? mix(C.legs, '#05070c', 0.35) : C.legs;
    return (
      <g>
        <Limb id={id + (far ? 'thF' : 'thN')} A={H} B={K} ra={14.5} rb={10.5} bp={1.6} bm={1.6} c={c} lt={lt}>
          <path d={`M ${lerp(H[0], K[0], 0.15)} ${lerp(H[1], K[1], 0.15)} L ${K[0]} ${K[1]}`} stroke="rgba(170,150,110,.35)" strokeWidth={0.6} strokeDasharray="1.6 1.2" />
        </Limb>
        <Limb id={id + (far ? 'shF' : 'shN')} A={K} B={A} ra={10.5} rb={8} bp={1.2} bm={1.2} c={c} lt={lt}>
          <path d={`M ${K[0] - 4} ${K[1] + 1} q 4 3 8 0 M ${K[0] - 3} ${K[1] + 5} q 3 2 6 0`} stroke="rgba(0,0,0,.25)" strokeWidth={0.6} fill="none" />
        </Limb>
        <Shoe A={A} a={footA(A, lift)} face={face} c={far ? mix(C.shoe, '#3a3a40', 0.4) : C.shoe} suit={suit} />
        <path d={`M ${A[0] - 8.6} ${A[1] - 5} L ${A[0] + 8.6} ${A[1] - 5}`} stroke={mix(c, '#000', 0.25)} strokeWidth={3} strokeLinecap="round" />
      </g>
    );
  };
  const arm = (E2: P, W: P, far: boolean, kind: Son['handN'], prp?: React.ReactNode) => {
    const c = far ? mix(C.coat, '#000000', 0.35) : C.coat;
    return (
      <g>
        <Limb id={id + (far ? 'uaF' : 'uaN')} A={j.S} B={E2} ra={11.5} rb={9.4} bp={1.2} bm={1.2} c={c} lt={lt}>
          <path d={`M ${E2[0] - 5} ${E2[1] - 4} q 4 3 9 1 M ${E2[0] - 4} ${E2[1] + 1} q 4 2 8 0`} stroke="rgba(0,0,0,.28)" strokeWidth={0.7} fill="none" />
        </Limb>
        <Limb id={id + (far ? 'faF' : 'faN')} A={E2} B={W} ra={9.4} rb={7.6} bp={0.8} bm={0.8} c={c} lt={lt} />
        <path d={`M ${lerp(E2[0], W[0], 0.9)} ${lerp(E2[1], W[1], 0.9)} L ${W[0]} ${W[1]}`} stroke={suit ? '#efeee8' : mix(c, '#000', 0.3)} strokeWidth={suit ? 3 : 15} strokeLinecap="butt" opacity={suit ? 0.9 : 0.35} />
        {prp}
        <Hand W={W} a={ang(E2, W)} kind={kind} face={face} skin={far ? mix(SKIN, '#3a2016', 0.25) : SKIN} watch={suit && !far} />
      </g>
    );
  };
  return (
    <g filter={noRim ? undefined : `url(#${id}rim)`}>
      <defs>
        <RimFilter id={id + 'rim'} lt={lt} />
        <DirGrad id={id + 'tor'} c={T(0.45, 0)} r={36} base={C.coat} lt={lt} />
      </defs>
      {arm(j.eF, j.wF, true, s.handF, propFar)}
      {leg(j.Hj, j.kF, j.aF, true, s.liftF ?? 0)}
      <path d={torso} fill={`url(#${id}tor)`} stroke="rgba(20,16,10,.65)" strokeWidth={0.8} />
      {suit ? (
        <>
          <path d={`M ${T(0.98, 9).join(' ')} L ${T(0.62, 19.5).join(' ')} L ${T(0.98, 15).join(' ')} Z`} fill="#F1F1EE" />
          <path d={`M ${T(0.97, 13).join(' ')} L ${T(0.66, 18.4).join(' ')} L ${T(0.72, 19.6).join(' ')} L ${T(0.98, 15).join(' ')} Z`} fill="#3A1F2A" />
          <path d={`M ${T(1.0, 9).join(' ')} L ${T(0.55, 20).join(' ')} L ${T(0.7, 12).join(' ')} Z`} fill={mix(C.coat, '#000', 0.2)} stroke="rgba(0,0,0,.3)" strokeWidth={0.5} />
          {[0.4, 0.15, -0.1].map((u) => { const p = T(u, 17.5); return <circle key={u} cx={p[0]} cy={p[1]} r={1.7} fill="#3b2a1a" />; })}
          <path d={`M ${T(-0.45, 19).join(' ')} L ${T(0.5, 19.6).join(' ')}`} stroke="rgba(0,0,0,.25)" strokeWidth={0.7} />
          <path d={`M ${T(0.05, 2).join(' ')} L ${T(0.12, 14).join(' ')}`} stroke="rgba(0,0,0,.4)" strokeWidth={1.2} />
        </>
      ) : (
        <>
          <ellipse cx={T(1.01, -11)[0]} cy={T(1.01, -11)[1]} rx={10} ry={6.5} fill={C.hood} stroke="rgba(0,0,0,.35)" strokeWidth={0.5} />
          <path d={`M ${T(1.08, -13).join(' ')} L ${T(0.94, -14).join(' ')} L ${T(0.93, 9).join(' ')} L ${T(1.06, 11).join(' ')} Z`} fill={mix(C.coat, '#000', 0.18)} stroke="rgba(0,0,0,.4)" strokeWidth={0.5} />
          <path d={`M ${T(-0.12, 18.5).join(' ')} L ${T(0.93, 15).join(' ')}`} stroke="#B9AB7E" strokeWidth={0.8} strokeDasharray="1 0.8" />
          <path d={`M ${T(0.63, 5).join(' ')} L ${T(0.7, 5).join(' ')} L ${T(0.7, 16).join(' ')} L ${T(0.63, 16).join(' ')} Z`} fill={mix(C.coat, '#000', 0.15)} stroke="rgba(0,0,0,.35)" strokeWidth={0.5} />
          <circle cx={T(0.66, 10.5)[0]} cy={T(0.66, 10.5)[1]} r={1.1} fill="#2b2a1a" />
          <path d={`M ${T(-0.08, -21).join(' ')} L ${T(-0.08, 19.5).join(' ')}`} stroke="rgba(185,171,126,.55)" strokeWidth={0.6} strokeDasharray="1.2 1" />
          <path d={`M ${T(0.05, 4).join(' ')} L ${T(0.2, 7).join(' ')} L ${T(0.2, 16).join(' ')}`} stroke="rgba(0,0,0,.35)" strokeWidth={0.8} fill="none" />
          <path d={`M ${T(0.5, -19).join(' ')} Q ${T(0.6, -10).join(' ')} ${T(0.75, -19).join(' ')}`} stroke="rgba(0,0,0,.2)" strokeWidth={0.8} fill="none" />
        </>
      )}
      {leg(j.Hj, j.kN, j.aN, false, s.liftN ?? 0)}
      <g transform={`translate(${j.HP[0].toFixed(2)} ${j.HP[1].toFixed(2)}) rotate(${j.headRot.toFixed(2)}) scale(${face} 1)`}>
        <SonHead s={s} id={id + 'h'} />
      </g>
      {arm(j.eN, j.wN, false, s.handN, prop)}
    </g>
  );
};

/* ---------- walking ---------- */
export const footAt = (x0: number, d: number, face: number, stride: number, o: number) => {
  const u = d / (2 * stride) + o, k = Math.floor(u), fr = u - k;
  const X = (kk: number) => x0 + face * 2 * stride * (kk + 0.3 - o);
  if (fr < 0.6) return {x: X(k), lift: 0};
  const s = (fr - 0.6) / 0.4, e = 0.5 - 0.5 * Math.cos(Math.PI * s);
  return {x: lerp(X(k), X(k + 1), e), lift: Math.sin(Math.PI * s)};
};
/** ankle targets for a walk; still = 0..1 blends both feet to a standing stance under the hip */
export const feet = (hipX: number, x0: number, face: number, stride: number, still = 0, lift = 13) => {
  const d = Math.abs(hipX - x0);
  const a = footAt(x0, d, face, stride, 0), b = footAt(x0, d, face, stride, 0.5);
  const sa = hipX + face * 9, sb = hipX - face * 9;
  const nx = lerp(a.x, sa, still), fx = lerp(b.x, sb, still), la = a.lift * (1 - still), lb = b.lift * (1 - still);
  return {fN: [nx, G(nx) - L.ank - la * lift] as P, fF: [fx, G(fx) - L.ank - lb * lift] as P, liftN: la, liftF: lb, bob: (Math.cos((d / stride) * Math.PI * 2) * 0.5 + 0.5) * 3 * (1 - still)};
};

/* ---------- props ---------- */
export const Suitcase: React.FC<{W: P; face: number; lt: Lt; id: string}> = ({W, face, lt, id}) => {
  const len = 118, dy = G(W[0] - face * 60) - W[1];
  const dx = Math.sqrt(Math.max(1, len * len - dy * dy));
  const C: P = [W[0] - face * dx, W[1] + dy];
  const a = (Math.atan2(W[1] - C[1], W[0] - C[0]) * 180) / Math.PI;
  return (
    <g transform={`translate(${C[0]} ${C[1]}) rotate(${a})`}>
      <defs><DirGrad id={id + 'sc'} c={[38, 0]} r={30} base="#3A4048" lt={lt} /></defs>
      <path d="M 70 -2 L 118 -2 M 70 2 L 118 2" stroke="#9aa1a8" strokeWidth={1.6} />
      <rect x={112} y={-5} width={9} height={10} rx={2.4} fill="#222" />
      <rect x={4} y={-24} width={72} height={48} rx={7} fill={`url(#${id}sc)`} stroke="#121418" strokeWidth={0.9} />
      {[16, 28, 40, 52, 64].map((x) => <path key={x} d={`M ${x} -22 L ${x} 22`} stroke="rgba(255,255,255,.12)" strokeWidth={1.2} />)}
      <path d="M 8 -20 L 72 -20" stroke="rgba(255,255,255,.25)" strokeWidth={0.8} />
      <circle cx={2} cy={-16} r={4.4} fill="#161718" /><circle cx={2} cy={16} r={4.4} fill="#161718" />
    </g>
  );
};

export const Bouquet: React.FC<{p: P; a: number; s?: number}> = ({p, a, s = 1}) => (
  <g transform={`translate(${p[0]} ${p[1]}) rotate(${a}) scale(${s})`}>
    <path d="M -4 0 L 34 -30 L 46 -12 L 6 8 Z" fill="#C9A577" stroke="#7a5c36" strokeWidth={0.8} />
    <path d="M 4 -2 L 38 -22" stroke="#a8875c" strokeWidth={0.6} />
    {[[30, -34, '#6E8A62'], [44, -26, '#7E9A70'], [38, -40, '#5E7A54'], [50, -18, '#6E8A62']].map(([x, y, c], i) => (
      <ellipse key={i} cx={x as number} cy={y as number} rx={7} ry={3} fill={c as string} transform={`rotate(${-40 + i * 25} ${x} ${y})`} />
    ))}
    {[[36, -30], [46, -22], [40, -38], [52, -30], [30, -24]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y})`}>
        <circle r={5.6} fill="#A3192B" stroke="#5c0d18" strokeWidth={0.6} />
        <path d="M -3 -1 Q 0 -4 3 -1 Q 1 2 -1 0.6 Q -2 -2 0 -2" stroke="#d6485a" strokeWidth={0.8} fill="none" />
      </g>
    ))}
    {[[46, -38], [56, -24]].map(([x, y], i) => (
      <g key={i} transform={`translate(${x} ${y}) rotate(${i * 30})`}>
        {[0, 60, 120, 180, 240, 300].map((k) => <ellipse key={k} cx={4} cy={0} rx={4.4} ry={1.5} fill="#F7F3EA" stroke="#c9c1b0" strokeWidth={0.3} transform={`rotate(${k})`} />)}
        <circle r={1.2} fill="#d9a441" />
      </g>
    ))}
    <path d="M 2 4 C -3 9 -6 6 -2 2" stroke="#8B1E2E" strokeWidth={2} fill="none" />
  </g>
);

export const GiftBag: React.FC<{W: P}> = ({W}) => (
  <g transform={`translate(${W[0]} ${W[1]})`}>
    <path d="M -8 2 Q 0 -10 8 2" stroke="#D4A84A" strokeWidth={1.2} fill="none" />
    <rect x={-14} y={2} width={28} height={34} fill="#141416" stroke="#000" strokeWidth={0.6} />
    <path d="M -12 4 L -12 34" stroke="rgba(255,255,255,.25)" strokeWidth={1} />
    <rect x={-14} y={14} width={28} height={3} fill="#D4A84A" />
  </g>
);

/* ---------- the memory: a young mother carrying a small boy on her back (drawn as one shadow shape) ---------- */
export const MemoryShadow: React.FC<{ph: number; c: string}> = ({ph, c}) => {
  const sw = Math.sin(ph * Math.PI * 2), sw2 = Math.sin(ph * Math.PI * 2 + Math.PI);
  const hip: P = [0, -118], lean = 14;
  const leg = (s: number) => {
    const ft: P = [s * 26, -8 - Math.max(0, -s) * 10];
    const [k, a] = bend(hip, ft, 60, 58, [1, -0.1]);
    return <path d={`M ${hip[0]} ${hip[1]} L ${k[0]} ${k[1]} L ${a[0]} ${a[1]} L ${a[0] + 20} ${a[1] + 4}`} stroke={c} strokeWidth={13} strokeLinejoin="round" strokeLinecap="round" fill="none" />;
  };
  const N = add(hip, 180 - lean, 74), Hd = add(N, 180 - lean - 6, 20);
  return (
    <g>
      {leg(sw)}
      {leg(sw2)}
      <path d={`M ${hip[0] - 22} ${hip[1] - 8} L ${hip[0] + 24} ${hip[1] - 6} L ${hip[0] + 40 + sw * 4} ${hip[1] + 78} L ${hip[0] - 34 + sw2 * 4} ${hip[1] + 76} Z`} fill={c} />
      <path d={`M ${hip[0] - 18} ${hip[1]} C ${hip[0] - 20} ${hip[1] - 40} ${N[0] - 18} ${N[1] + 14} ${N[0] - 8} ${N[1]} L ${N[0] + 10} ${N[1] + 2} C ${N[0] + 18} ${N[1] + 30} ${hip[0] + 22} ${hip[1] - 26} ${hip[0] + 18} ${hip[1]} Z`} fill={c} />
      <circle cx={Hd[0]} cy={Hd[1]} r={17} fill={c} />
      <path d={`M ${Hd[0] - 14} ${Hd[1] - 12} C ${Hd[0] - 30} ${Hd[1] + 6} ${Hd[0] - 30} ${Hd[1] + 30} ${Hd[0] - 40} ${Hd[1] + 50} L ${Hd[0] - 22} ${Hd[1] + 46} C ${Hd[0] - 16} ${Hd[1] + 26} ${Hd[0] - 10} ${Hd[1] + 14} ${Hd[0] - 4} ${Hd[1] + 12} Z`} fill={c} />
      <path d={`M ${Hd[0] + 12} ${Hd[1] - 4} L ${Hd[0] + 19} ${Hd[1] + 3} L ${Hd[0] + 12} ${Hd[1] + 9} Z`} fill={c} />
      {/* the boy on her back */}
      <circle cx={N[0] - 26} cy={N[1] - 18} r={13} fill={c} />
      <path d={`M ${N[0] - 38} ${N[1] - 6} C ${N[0] - 50} ${N[1] + 20} ${N[0] - 46} ${N[1] + 44} ${N[0] - 30} ${N[1] + 58} L ${N[0] - 12} ${N[1] + 50} C ${N[0] - 16} ${N[1] + 30} ${N[0] - 14} ${N[1] + 10} ${N[0] - 14} ${N[1] - 4} Z`} fill={c} />
      <path d={`M ${N[0] - 20} ${N[1] - 2} C ${N[0] - 4} ${N[1] + 4} ${N[0] + 8} ${N[1] + 6} ${N[0] + 16} ${N[1] + 16}`} stroke={c} strokeWidth={8} strokeLinecap="round" fill="none" />
      <path d={`M ${N[0] - 28} ${N[1] + 52} C ${N[0] - 8} ${N[1] + 60} ${N[0] + 10} ${N[1] + 62} ${N[0] + 18 + sw * 3} ${N[1] + 76}`} stroke={c} strokeWidth={9} strokeLinecap="round" fill="none" />
      <path d={`M ${N[0] + 6} ${N[1] + 10} C ${N[0] + 24} ${N[1] + 40} ${N[0] + 10} ${N[1] + 60} ${N[0] - 14} ${N[1] + 66}`} stroke={c} strokeWidth={10} strokeLinecap="round" fill="none" />
    </g>
  );
};
export {clamp};
