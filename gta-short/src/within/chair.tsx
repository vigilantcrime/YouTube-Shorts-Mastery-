/* The wheelchair and the mother who sits in it. Everything is in chair-local units: origin = rear wheel's ground
   contact, facing +x, y down. The panel places the group with translate + rotate (the lane's slope). */
import React from 'react';
import {P, Lt, Limb, DirGrad, RimFilter, add, bend, lerp, mix, clamp, rot} from './kit';

export const CH = {R: 45, axle: [0, -45] as P, caster: [76, -11] as P, grip: [-27, -150] as P, seatY: -80};

export type Mom = {
  lean: number; head: number; armN: P; armF: P; handN: 'rest' | 'point' | 'hold' | 'cup';
  eyes: 'open' | 'half' | 'closed' | 'up'; mouth: 'closed' | 'talk' | 'smile' | 'sad'; talk: number; tear: number; sick: number;
};
export const MOM0: Mom = {lean: 0, head: 0, armN: [46, -96], armF: [50, -98], handN: 'rest', eyes: 'open', mouth: 'closed', talk: 0, tear: 0, sick: 0};

const STEEL = '#AEB4BB', STEELD = '#5F666E', TIRE = '#17181B';

const Tube: React.FC<{d: string; w?: number; c?: string}> = ({d, w = 3.4, c = STEEL}) => (
  <>
    <path d={d} fill="none" stroke={mix(c, '#000000', 0.45)} strokeWidth={w + 1.2} strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    <path d={d} fill="none" stroke="#F2F5F7" strokeWidth={w * 0.28} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} transform="translate(0 -0.8)" />
  </>
);

const Wheel: React.FC<{a: number; dark?: number}> = ({a, dark = 0}) => {
  const sp: string[] = [];
  for (let i = 0; i < 24; i++) {
    const t0 = ((i * 15 + a) * Math.PI) / 180, t1 = t0 + ((i % 2 ? 1 : -1) * 22 * Math.PI) / 180;
    sp.push(`M${(Math.cos(t0) * 5.5).toFixed(2)} ${(Math.sin(t0) * 5.5).toFixed(2)} L${(Math.cos(t1) * 39.5).toFixed(2)} ${(Math.sin(t1) * 39.5).toFixed(2)}`);
  }
  const va = (a * Math.PI) / 180;
  return (
    <g opacity={1 - dark * 0.35}>
      <circle r={43} fill="none" stroke={TIRE} strokeWidth={5.8} />
      <circle r={45.4} fill="none" stroke="#2c2e33" strokeWidth={0.8} strokeDasharray="2 2.4" transform={`rotate(${a})`} />
      <path d="M -30 -32 A 44 44 0 0 1 22 -38" fill="none" stroke="#5a5e66" strokeWidth={1.1} opacity={0.6} />
      <circle r={40} fill="none" stroke="#7B828A" strokeWidth={2.4} />
      <path d={sp.join(' ')} stroke="#D3D8DD" strokeWidth={0.62} opacity={0.9} />
      <circle r={37.2} fill="none" stroke="#C7CCD2" strokeWidth={2.3} />
      <circle r={37.2} fill="none" stroke="#FFFFFF" strokeWidth={0.6} opacity={0.55} transform="translate(-0.4 -0.6)" />
      {[0, 120, 240].map((k) => (
        <circle key={k} cx={Math.cos(va + (k * Math.PI) / 180) * 38.6} cy={Math.sin(va + (k * Math.PI) / 180) * 38.6} r={1.1} fill="#9aa1a8" />
      ))}
      <rect x={-1.2} y={-41.5} width={2.4} height={3.4} fill="#1b1b1e" transform={`rotate(${a + 40})`} />
      <circle r={7} fill="#8F969E" stroke="#4d535a" strokeWidth={0.8} />
      <circle r={2.6} fill="#3a3e44" />
      <circle r={1} cx={-1} cy={-1.4} fill="#e6eaee" opacity={0.7} />
    </g>
  );
};

const Caster: React.FC<{a: number}> = ({a}) => (
  <g>
    <path d="M 70 -40 L 71 -28 Q 72 -17 76 -11" fill="none" stroke={STEELD} strokeWidth={3} strokeLinecap="round" />
    <path d="M 70 -40 L 71 -28 Q 72 -17 76 -11" fill="none" stroke={STEEL} strokeWidth={1.6} strokeLinecap="round" />
    <g transform={`translate(${CH.caster[0]} ${CH.caster[1]}) rotate(${a})`}>
      <circle r={10.6} fill="#202226" stroke="#0d0e10" strokeWidth={1} />
      <circle r={6.4} fill="#4b5058" />
      <path d="M -6 0 L 6 0 M 0 -6 L 0 6" stroke="#8b9198" strokeWidth={0.9} />
      <circle r={1.8} fill="#c4c9cf" />
    </g>
    <rect x={66.5} y={-56} width={7} height={17} rx={2.5} fill={STEELD} />
    <rect x={67.6} y={-55} width={2} height={15} fill="#cfd4d9" opacity={0.6} />
  </g>
);

/** O2 cylinder in its black carry bag, hung behind the backrest */
const O2Bag: React.FC<{lt: Lt; id: string}> = ({lt, id}) => (
  <g>
    <defs><DirGrad id={id + 'bag'} c={[-26, -112]} r={24} base="#23252A" lt={lt} /></defs>
    <path d="M -21 -150 L -20 -158 Q -27 -162 -34 -158 L -33 -150 Z" fill="#3F7A50" stroke="#1d3d27" strokeWidth={0.7} />
    <rect x={-30.5} y={-166} width={7} height={8} rx={1.4} fill="#C8CDD3" stroke="#6b7178" strokeWidth={0.6} />
    <circle cx={-27} cy={-170} r={3.6} fill="#E9ECEF" stroke="#6b7178" strokeWidth={0.6} />
    <path d="M -27 -172.4 L -25.8 -170" stroke="#c0392b" strokeWidth={0.6} />
    <path d="M -38 -150 Q -39.5 -112 -36 -86 Q -27 -80 -16 -86 Q -14 -116 -16 -150 Q -27 -154 -38 -150 Z" fill={`url(#${id}bag)`} stroke="#0c0d0f" strokeWidth={0.8} />
    <path d="M -36.5 -132 Q -27 -128 -17 -132" fill="none" stroke="#3a3d44" strokeWidth={0.8} strokeDasharray="1.4 1.2" />
    <rect x={-33} y={-122} width={12} height={7} rx={1} fill="#2b2e34" stroke="#111" strokeWidth={0.5} />
    <path d="M -38 -150 L -30 -150" stroke="#111" strokeWidth={1.6} />
  </g>
);

/* ---------- the mother ---------- */
const SKIN = '#D8A68C', SKIN_SICK = '#E2CFC4', CARD = '#6C4762', BLAN = '#D6C3A0', SCARF = '#7C2333';

const MomHand: React.FC<{W: P; a: number; kind: Mom['handN']; skin: string; band?: boolean}> = ({W, a, kind, skin, band}) => (
  <g transform={`translate(${W[0]} ${W[1]}) rotate(${a})`}>
    {kind === 'point' ? (
      <path d="M 0 -3.2 C 4 -4.4 8 -4.2 10 -3 L 17.5 -2.6 C 18.8 -2.3 18.8 -0.9 17.4 -0.7 L 10.5 -0.4 C 10.8 1.6 9.8 3.6 7.4 4.1 C 4.4 4.6 1.6 3.9 0 3 Z" fill={skin} stroke="rgba(70,40,30,.55)" strokeWidth={0.55} />
    ) : kind === 'hold' || kind === 'cup' ? (
      <path d="M 0 -3.4 C 5 -5 11 -4.8 13.6 -2.4 C 15.4 -0.4 15 3 12.6 4.4 C 9 6.2 4 5.6 0 3.4 Z" fill={skin} stroke="rgba(70,40,30,.55)" strokeWidth={0.55} />
    ) : (
      <path d="M 0 -3 C 5 -4 10.5 -3.6 13.5 -1.4 C 15.6 0.4 15.4 2.6 13.4 3.4 C 10.4 4.8 5.6 4.6 0 3.2 Z" fill={skin} stroke="rgba(70,40,30,.55)" strokeWidth={0.55} />
    )}
    <path d="M 6 -1.6 L 11.5 -0.9 M 6.4 0.6 L 11.8 1.4" stroke="rgba(90,50,40,.4)" strokeWidth={0.45} />
    <path d="M 5 -3.1 Q 6 -2.2 7 -3.3" stroke="rgba(120,80,70,.4)" strokeWidth={0.4} fill="none" />
    <circle cx={9.6} cy={1.9} r={0.85} fill="#E2B64C" stroke="#8a6a1e" strokeWidth={0.3} />
    {band && <rect x={-2.6} y={-4} width={3.2} height={8} rx={0.8} fill="#F4F4F0" stroke="#9aa" strokeWidth={0.4} />}
  </g>
);

export const MomHead: React.FC<{m: Mom; skin: string; id: string}> = ({m, skin, id}) => {
  const up = m.eyes === 'up';
  return (
    <g>
      <defs>
        <pattern id={id + 'sc'} width={6.2} height={6.2} patternUnits="userSpaceOnUse" patternTransform="rotate(24)">
          <rect width={6.2} height={6.2} fill={SCARF} />
          <circle cx={1.6} cy={1.6} r={0.55} fill="#F1E2C4" />
          {[0, 72, 144, 216, 288].map((k) => <circle key={k} cx={1.6 + Math.cos((k * Math.PI) / 180) * 0.95} cy={1.6 + Math.sin((k * Math.PI) / 180) * 0.95} r={0.5} fill="#EBD6B4" />)}
          <ellipse cx={4.6} cy={4.4} rx={1.1} ry={0.45} fill="#5E7A44" transform="rotate(-30 4.6 4.4)" />
          <circle cx={4.9} cy={1.4} r={0.35} fill="#d98c5f" />
        </pattern>
        <radialGradient id={id + 'fc'} cx="62%" cy="42%" r="70%">
          <stop offset="0" stopColor={mix(skin, '#FFF2E8', 0.25)} />
          <stop offset="1" stopColor={mix(skin, '#6E3E33', 0.32)} />
        </radialGradient>
      </defs>
      {/* scarf tails behind the neck */}
      <path d="M -13 5 C -17 12 -21 22 -24 33 L -17 35 C -15 25 -12 16 -9 8 Z" fill={`url(#${id}sc)`} stroke="#3e1018" strokeWidth={0.6} />
      <path d="M -11 6 C -12 16 -14 26 -14 37 L -8 36 C -8 26 -7 16 -6 8 Z" fill={`url(#${id}sc)`} stroke="#3e1018" strokeWidth={0.6} />
      {/* neck */}
      <path d="M -6 2 C -6 9 -7 15 -8 22 L 7 22 C 6 15 6 10 8 5 Z" fill={mix(skin, '#7a4a3c', 0.15)} stroke="rgba(70,40,30,.5)" strokeWidth={0.5} />
      <path d="M 6 9 Q 3 12 4 18 M 2 11 Q 0 14 1 19" stroke="rgba(110,70,60,.35)" strokeWidth={0.5} fill="none" />
      {/* face */}
      <path d="M -7 6 C -12 1 -15 -8 -14 -18 C -13 -28 -5 -33 3 -33 C 10 -33 14 -28 14.6 -22 C 15 -19.5 15.4 -17.5 15.6 -16.2 C 15 -15 14.8 -14 15.2 -12.8 C 16.8 -10.2 18.9 -7.4 19.1 -5.8 C 19.2 -4.6 18 -4 16.8 -4.2 C 16.2 -4.1 15.9 -3.8 16 -3.2 C 16.3 -2.4 16.8 -1.8 16.6 -1.1 C 16 -0.8 15.4 -0.6 15.2 -0.3 C 15.8 0.3 16 1 15.6 1.7 C 15 2.3 14.6 2.6 15 3.6 C 15.3 5.6 14.2 7.6 11.6 8.4 C 8.2 9.6 4 8.8 1.2 6 C -0.6 4.4 -3 3.6 -4 4.2 Z" fill={`url(#${id}fc)`} stroke="rgba(70,40,30,.6)" strokeWidth={0.6} />
      <ellipse cx={10.6} cy={-7} rx={3.4} ry={2.3} fill="#D9786A" opacity={0.2} />
      {/* age lines */}
      <path d="M 15.1 -4.4 Q 13.2 -2.2 13.2 0.8" stroke="rgba(120,70,60,.5)" strokeWidth={0.55} fill="none" />
      <path d="M 12.6 7.4 Q 9 8.9 5.4 7.4 M 13.6 4.2 Q 12.6 5 11.4 4.6" stroke="rgba(120,80,70,.35)" strokeWidth={0.5} fill="none" />
      <path d="M 9.6 -15.2 L 8.2 -15.9 M 9.4 -13.6 L 7.8 -13.6 M 9.6 -12.2 L 8.3 -11.4" stroke="rgba(120,80,70,.45)" strokeWidth={0.45} />
      <path d="M 11 -11.8 Q 12.7 -10.8 14.3 -11.7" stroke="rgba(120,80,70,.4)" strokeWidth={0.5} fill="none" />
      {/* eye */}
      {m.eyes === 'closed' ? (
        <path d="M 10.8 -13.4 Q 12.7 -12.2 14.6 -13.4 M 11.6 -12.8 L 11.2 -11.9 M 13 -12.5 L 12.9 -11.6" stroke="#3a2a22" strokeWidth={0.75} fill="none" strokeLinecap="round" />
      ) : (
        <>
          <path d="M 10.9 -14 Q 12.6 -15.5 14.5 -13.9 Q 12.9 -12.5 11 -13.3 Z" fill="#EFE8E1" />
          <circle cx={up ? 13.6 : 13.2} cy={up ? -14.3 : -13.8} r={1.3} fill="#4A3224" />
          <circle cx={up ? 13.7 : 13.3} cy={up ? -14.3 : -13.8} r={0.62} fill="#120b07" />
          <circle cx={up ? 14 : 13.6} cy={up ? -14.8 : -14.3} r={0.38} fill="#FFFFFF" />
          {m.eyes === 'half' && <path d="M 10.7 -14.3 Q 12.7 -16 14.7 -14 Q 12.8 -13.4 10.9 -13.4 Z" fill={mix(skin, '#8a5a4a', 0.15)} />}
          <path d="M 10.6 -14.1 Q 12.7 -15.9 14.8 -14" stroke="#3a2a22" strokeWidth={0.85} fill="none" strokeLinecap="round" />
          <path d="M 14.2 -14.5 L 15.1 -15.2 M 13.4 -15 L 14 -15.8" stroke="#3a2a22" strokeWidth={0.45} />
          {m.tear > 0 && <path d="M 11.2 -13.1 Q 12.8 -12.4 14.3 -13.2" stroke="#ffffff" strokeWidth={0.5} opacity={0.6 * m.tear} fill="none" />}
        </>
      )}
      <path d="M 10.8 -15.6 Q 12.8 -17 14.6 -15.5" stroke="rgba(90,55,45,.45)" strokeWidth={0.55} fill="none" />
      <path d="M 10.2 -17.6 Q 12.8 -18.9 15.3 -17.7" stroke="#8a7466" strokeWidth={1} fill="none" strokeLinecap="round" />
      {/* mouth */}
      {m.mouth === 'talk' && m.talk > 0.05 ? (
        <path d={`M 13.4 -0.6 Q 15 ${-0.9 - m.talk * 0.2} 15.9 -0.4 Q 15.2 ${0.4 + m.talk * 1.6} 13.6 ${0.2 + m.talk * 0.8} Z`} fill="#3b1814" stroke="#7a4a42" strokeWidth={0.5} />
      ) : m.mouth === 'smile' ? (
        <path d="M 12.9 -1.4 Q 14.4 0.4 15.8 -0.4" stroke="#7a4140" strokeWidth={0.85} fill="none" strokeLinecap="round" />
      ) : m.mouth === 'sad' ? (
        <path d="M 13.1 0.6 Q 14.3 -0.6 15.6 -0.3" stroke="#7a4140" strokeWidth={0.85} fill="none" strokeLinecap="round" />
      ) : (
        <path d="M 13.4 -0.4 Q 14.6 -0.1 15.4 -0.3" stroke="#7a4140" strokeWidth={0.8} fill="none" strokeLinecap="round" />
      )}
      <path d="M 15.3 0.6 Q 15.7 1.3 15.3 1.9" stroke="rgba(150,80,75,.5)" strokeWidth={0.7} fill="none" />
      {/* tear */}
      {m.tear > 0 && (
        <g opacity={clamp(m.tear * 1.5)}>
          <path d={`M 13.8 -11.6 Q 13.3 ${-9 + m.tear * 2} 13.6 ${-6 + m.tear * 4}`} stroke="rgba(255,255,255,.55)" strokeWidth={0.6} fill="none" />
          <ellipse cx={13.6} cy={-6 + m.tear * 4} rx={0.75} ry={1.05} fill="rgba(235,245,255,.85)" stroke="rgba(120,140,160,.5)" strokeWidth={0.25} />
          <circle cx={13.4} cy={-6.3 + m.tear * 4} r={0.28} fill="#fff" />
        </g>
      )}
      {/* cannula */}
      <path d="M 16.6 -4.4 C 13 -5.2 8 -6 3.4 -9.6" stroke="#EEF3F6" strokeWidth={0.75} fill="none" opacity={0.92} />
      <path d="M 16.6 -4.4 C 13 -5.2 8 -6 3.4 -9.6" stroke="#9fb6c4" strokeWidth={0.25} fill="none" transform="translate(0 0.35)" />
      <path d="M 1.6 2 C 3.6 7 4 12 3.4 20" stroke="#EEF3F6" strokeWidth={0.75} fill="none" opacity={0.9} />
      {/* grey hair at the temple */}
      <path d="M 6 -18.4 Q 8 -16 7.4 -12.6 M 7.4 -18.8 Q 9 -16.6 8.6 -14.2 M 5 -17.6 Q 6.6 -15.4 6 -12.4" stroke="#CFCBC6" strokeWidth={0.45} fill="none" />
      {/* scarf over the head */}
      <path d="M 14.8 -21 C 14 -31 5 -37.5 -5 -36.5 C -14.5 -35 -19.5 -25 -19 -13 C -18.6 -4 -16 3 -12 7 L -8 7.5 C -5 5 -2.2 1 -0.6 -4 C 0.6 -9 2.4 -14 5 -17.6 C 8 -20.6 12 -21.6 14.8 -21 Z" fill={`url(#${id}sc)`} stroke="#3e1018" strokeWidth={0.7} />
      <path d="M 14.8 -21 C 14 -31 5 -37.5 -5 -36.5 C -14.5 -35 -19.5 -25 -19 -13 C -18.6 -4 -16 3 -12 7" fill="none" stroke="rgba(255,220,200,.18)" strokeWidth={1.2} />
      <path d="M -10 -31 Q -2 -26 1 -14 M -15 -20 Q -8 -14 -6 -3 M 6 -32 Q 4 -26 6 -21" stroke="rgba(40,5,12,.45)" strokeWidth={0.8} fill="none" />
      <path d="M 14.8 -21 C 12 -21.6 8 -20.6 5 -17.6 C 2.4 -14 0.6 -9 -0.6 -4 C -2.2 1 -5 5 -8 7.5" fill="none" stroke="#F3E6CF" strokeWidth={0.8} strokeDasharray="0.9 0.7" opacity={0.85} />
      <ellipse cx={-14.5} cy={7.5} rx={4.6} ry={3.2} fill={`url(#${id}sc)`} stroke="#3e1018" strokeWidth={0.6} />
      {/* glasses */}
      <path d="M 15.2 -14.9 L 3.6 -15.6" stroke="#C9A45C" strokeWidth={0.7} />
      <ellipse cx={16.4} cy={-13.4} rx={1.35} ry={4.4} fill="rgba(220,235,255,.14)" stroke="#C9A45C" strokeWidth={0.75} />
      <path d="M 16.9 -16.6 L 16.5 -12" stroke="rgba(255,255,255,.65)" strokeWidth={0.4} />
    </g>
  );
};

export const MomBody: React.FC<{m: Mom; lt: Lt; id: string; part: 'back' | 'front'}> = ({m, lt, id, part}) => {
  const skin = mix(SKIN, SKIN_SICK, m.sick * 0.75);
  const hip: P = [12, -90];
  const tt = 186 - m.lean;
  const N = add(hip, tt, 64), S = add(hip, tt, 54);
  const fwd: P = [-Math.cos(((tt - 180) * Math.PI) / 180) * -1, 0];
  void fwd;
  const sp = [Math.sin((tt * Math.PI) / 180), Math.cos((tt * Math.PI) / 180)] as P; // spine dir
  const fw: P = [-sp[1], sp[0]]; // forward (right-facing)
  const T = (u: number, v: number): P => [hip[0] + sp[0] * u * 64 + fw[0] * v, hip[1] + sp[1] * u * 64 + fw[1] * v];
  const torso = [[0, -18], [0.3, -17.5], [0.62, -18], [0.82, -16], [1, -8], [1, 8], [0.84, 15.5], [0.62, 18], [0.36, 16.5], [0.08, 15.5], [-0.05, 14]]
    .map(([u, v], i) => (i === 0 ? 'M' : 'L') + T(u, v).map((q) => q.toFixed(2)).join(' ')).join(' ') + 'Z';
  const arm = (W: P, far: boolean) => {
    const [E2, W2] = bend(S, W, 42, 38, [-0.5, 1]);
    const c = far ? mix(CARD, '#1a0f18', 0.3) : CARD;
    const a = (Math.atan2(W2[1] - E2[1], W2[0] - E2[0]) * 180) / Math.PI;
    return (
      <g>
        <Limb id={id + (far ? 'uaF' : 'uaN')} A={S} B={E2} ra={8.6} rb={7.2} bp={1} c={c} lt={lt} />
        <Limb id={id + (far ? 'faF' : 'faN')} A={E2} B={W2} ra={7.2} rb={5.6} bm={0.8} c={c} lt={lt}>
          {[0.25, 0.5, 0.75].map((k) => {
            const p = [lerp(E2[0], W2[0], k), lerp(E2[1], W2[1], k)];
            return <path key={k} d={`M${p[0] - 3} ${p[1] - 2} l6 4`} stroke="rgba(30,10,25,.25)" strokeWidth={0.5} />;
          })}
        </Limb>
        <path d={`M${W2[0] - 4} ${W2[1] - 5} l8 10`} stroke={mix(CARD, '#000', 0.35)} strokeWidth={2.2} strokeLinecap="round" />
        <MomHand W={W2} a={a} kind={far ? 'rest' : m.handN} skin={far ? mix(skin, '#5a3a30', 0.2) : skin} band={!far} />
      </g>
    );
  };
  if (part === 'back') {
    return (
      <g>
        {arm(m.armF, true)}
        <defs><DirGrad id={id + 'tor'} c={T(0.5, 0)} r={30} base={CARD} lt={lt} /></defs>
        <path d={torso} fill={`url(#${id}tor)`} stroke="rgba(25,12,22,.6)" strokeWidth={0.7} />
        {[-11, -5, 1, 7].map((v) => {
          const a = T(0.02, v), b = T(0.9, v * 0.85);
          return <path key={v} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="rgba(25,10,22,.22)" strokeWidth={0.55} />;
        })}
        <path d={`M${T(0.95, 6).join(' ')} L${T(0.05, 14).join(' ')}`} stroke="rgba(255,230,240,.25)" strokeWidth={0.8} />
        {[0.25, 0.48, 0.7].map((u) => {
          const p = T(u, u > 0.6 ? 16.4 : 15.4);
          return <circle key={u} cx={p[0]} cy={p[1]} r={1.5} fill="#A9855E" stroke="#5c4328" strokeWidth={0.4} />;
        })}
        <path d={`M${T(1, 7.5).join(' ')} Q ${T(0.9, 12).join(' ')} ${T(0.86, 4).join(' ')} Q ${T(0.92, 0).join(' ')} ${T(1, -1).join(' ')} Z`} fill="#EEE6D8" stroke="#a99" strokeWidth={0.4} />
        {/* blanket over the lap */}
        <defs>
          <DirGrad id={id + 'bl'} c={[44, -80]} r={44} base={BLAN} lt={lt} amt={0.8} />
          <clipPath id={id + 'blc'}><path d="M 0 -101 C 20 -106 46 -108 62 -107 C 74 -107 82 -100 83 -88 C 85 -70 86 -56 86 -45 L 54 -43 C 42 -52 25 -70 6 -80 Z" /></clipPath>
        </defs>
        <path d="M 0 -101 C 20 -106 46 -108 62 -107 C 74 -107 82 -100 83 -88 C 85 -70 86 -56 86 -45 L 54 -43 C 42 -52 25 -70 6 -80 Z" fill={`url(#${id}bl)`} stroke="rgba(80,60,40,.6)" strokeWidth={0.7} />
        <g clipPath={`url(#${id}blc)`}>
          {Array.from({length: 9}).map((_, i) => {
            const x = 6 + i * 9.5;
            return <path key={i} d={`M ${x} -112 q 2.4 6 0 12 q -2.4 6 0 12 q 2.4 6 0 12 q -2.4 6 0 12 q 2.4 6 0 12 q -2.4 6 0 12 q 2.4 6 0 12`} stroke="rgba(120,95,60,.45)" strokeWidth={1.1} fill="none" />;
          })}
          {Array.from({length: 8}).map((_, i) => <path key={i} d={`M ${54 + i * 4.4} -52 l 2.2 -4 l 2.2 4 l -2.2 4 Z`} fill="rgba(140,110,70,.35)" />)}
          <path d="M 70 -104 C 78 -98 80 -80 79 -60 M 62 -106 C 70 -96 72 -76 70 -52" stroke="rgba(90,70,45,.4)" strokeWidth={1} fill="none" />
        </g>
        {Array.from({length: 9}).map((_, i) => <path key={i} d={`M ${55 + i * 3.8} ${-43.6 + i * 0.05} l ${0.5} 5`} stroke="#C2AD86" strokeWidth={1} strokeLinecap="round" />)}
        {/* shins and slippers */}
        <path d="M 74 -44 L 76 -30 L 82 -30 L 82 -44 Z" fill="#7d6e66" stroke="rgba(40,30,25,.6)" strokeWidth={0.5} />
        <path d="M 72 -31 C 72 -35 80 -36 86 -33 C 92 -31 98 -29 98 -26 C 98 -23.6 94 -23.2 86 -23.4 L 73 -23.6 C 71 -24 71 -28 72 -31 Z" fill="#C78C8C" stroke="rgba(80,40,40,.6)" strokeWidth={0.6} />
        <circle cx={91} cy={-31} r={3.4} fill="#F2DCDC" stroke="rgba(150,110,110,.6)" strokeWidth={0.4} />
      </g>
    );
  }
  return <g>{arm(m.armN, false)}</g>;
};

/** neck-top pivot and head rotation for the mother, in chair-local units */
export const momHeadAt = (m: Mom): {p: P; r: number} => {
  const hip: P = [12, -90], tt = 186 - m.lean;
  const N = add(hip, tt, 64);
  return {p: add(N, tt, 7), r: (180 - tt) * 0.8 - m.head};
};

export const Chair: React.FC<{id: string; lt: Lt; wheel: number; caster?: number; mom?: Mom | null; folded?: boolean; noRim?: boolean}> = ({id, lt, wheel, caster = 0, mom, folded, noRim}) => {
  const h = mom ? momHeadAt(mom) : null;
  const skin = mom ? mix(SKIN, SKIN_SICK, mom.sick * 0.75) : SKIN;
  return (
    <g filter={noRim ? undefined : `url(#${id}rim)`}>
      <defs><RimFilter id={id + 'rim'} lt={lt} /></defs>
      {/* far side */}
      <g transform="translate(3 -2.5)" opacity={0.85}>
        <g transform={`translate(${CH.axle[0]} ${CH.axle[1]})`}><Wheel a={wheel + 7} dark={1} /></g>
        <Caster a={caster * 1.1} />
      </g>
      <Tube d="M -8 -40 L -36 -20" w={2.6} c={STEELD} />
      <circle cx={-37} cy={-19} r={3} fill="#1c1d20" />
      <Tube d="M -3 -80 L -12 -150 L -31 -150" w={3.4} c={mix(STEEL, '#30343a', 0.35)} />
      <path d="M -4 -84 C -7 -104 -9 -126 -11 -146 L -5 -146 C -3 -126 -1 -104 1 -84 Z" fill="#222327" stroke="#0b0b0d" strokeWidth={0.6} />
      <O2Bag lt={lt} id={id} />
      {mom && (
        <>
          <MomBody m={mom} lt={lt} id={id + 'm'} part="back" />
          {h && (
            <g transform={`translate(${h.p[0]} ${h.p[1]}) rotate(${h.r})`}>
              <MomHead m={mom} skin={skin} id={id + 'mh'} />
            </g>
          )}
          {h && (() => {
            const c = rot([h.p[0] + 3.4, h.p[1] + 20], h.p, h.r);
            return <path d={`M ${c[0]} ${c[1]} C ${c[0] - 4} ${c[1] + 18} -24 -150 -27 -166`} stroke="#EEF3F6" strokeWidth={0.8} fill="none" opacity={0.85} />;
          })()}
        </>
      )}
      {!mom && folded && (
        <g>
          <path d="M -3 -97 L 50 -99 Q 55 -98 55 -93 L 55 -84 L -4 -82 Z" fill={BLAN} stroke="rgba(80,60,40,.6)" strokeWidth={0.7} />
          <path d="M -3 -91 L 54 -92.5 M -3 -87 L 54 -88" stroke="rgba(110,85,55,.45)" strokeWidth={0.8} />
          {Array.from({length: 6}).map((_, i) => <path key={i} d={`M ${4 + i * 9} -99 q 1.6 4 0 8 q -1.6 4 0 8`} stroke="rgba(120,95,60,.35)" strokeWidth={0.9} fill="none" />)}
          <path d="M 20 -99 C 26 -104 36 -104 40 -99" stroke="#EEF3F6" strokeWidth={0.8} fill="none" />
          <path d="M 40 -99 C 30 -112 -10 -140 -27 -166" stroke="#EEF3F6" strokeWidth={0.8} fill="none" opacity={0.8} />
        </g>
      )}
      {/* seat sling and near frame */}
      <path d="M -5 -82 C 15 -76 40 -76 60 -81 L 60 -77 C 40 -72 15 -72 -5 -78 Z" fill="#1d1e22" />
      <Tube d="M -5 -80 L 62 -80 L 70 -42 L 77 -24" w={3.4} />
      <Tube d="M -5 -80 L -6 -42 L 70 -42" w={3} />
      <Tube d="M -5 -80 L -14 -150 L -33 -150" w={3.6} />
      <rect x={-37} y={-153.4} width={17} height={6.8} rx={3.2} fill="#26272B" stroke="#0c0c0e" strokeWidth={0.6} />
      <path d="M -35 -152 L -22 -152" stroke="#55575d" strokeWidth={0.6} />
      <g transform={`translate(${CH.axle[0]} ${CH.axle[1]})`}><Wheel a={wheel} /></g>
      <Caster a={caster} />
      <rect x={70} y={-26} width={28} height={5} rx={1.2} fill="#3c4148" stroke="#1a1c20" strokeWidth={0.6} />
      <path d="M 71 -25 L 97 -25" stroke="#9aa1a8" strokeWidth={0.6} />
      {mom && (() => {
        const sl = mom;
        void sl;
        return null;
      })()}
      <Tube d="M 4 -80 L 4 -104 M 44 -80 L 44 -104" w={2.6} />
      <rect x={0} y={-112} width={50} height={8.4} rx={3.4} fill="#1f2024" stroke="#09090b" strokeWidth={0.6} />
      <path d="M 3 -110.6 L 47 -110.6" stroke="#4a4c52" strokeWidth={0.8} />
      {mom && <MomBody m={mom} lt={lt} id={id + 'm'} part="front" />}
      {mom && mom.armN && null}
      {mom && skin && null}
    </g>
  );
};
