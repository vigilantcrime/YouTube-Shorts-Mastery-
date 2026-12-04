/* Cut-paper toy-theatre pieces: a Victorian terrace, street lamps, sky drops, ground planes.
   Diorama units are free (a house is 1200 wide); every piece is flat paper standing in 3D. */
import React from 'react';
import {Obj, clamp, rnd, tex, mixHex} from './kit';

/** paper fibre overlay (multiply) */
export const Fibre: React.FC<{op?: number; size?: number}> = ({op = 0.55, size = 384}) => (
  <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex('paper.png')})`, backgroundSize: `${size}px ${size}px`, mixBlendMode: 'multiply', opacity: op, pointerEvents: 'none'}} />
);

/** a standing paper flat: w x h at p (bottom-centre on the ground plane z = 0 unless lifted), facing +y */
export const Flat: React.FC<{x: number; y: number; z?: number; w: number; h: number; yaw?: number; children?: React.ReactNode; op?: number; q?: number}> = ({x, y, z = 0, w, h, yaw = 0, children, op, q = 1}) => (
  <Obj p={[x, y, z + h / 2]} r={[-90, 0, yaw]} w={w / q} h={h / q} s={q} flat op={op}>{children}</Obj>
);

export type HouseLook = {door: string; lit: [number, number, number]; tv?: boolean; curtain?: string};
const DOORS = ['#8E1B24', '#1F2F55', '#1F3B2F', '#151515', '#C9A13B', '#5B2B4E', '#2E5E6E'];
export const houseLook = (i: number, seed = 0, litP = 0.55): HouseLook => ({
  door: DOORS[Math.floor(rnd(i, 40 + seed) * DOORS.length)],
  lit: [rnd(i, 41 + seed) < litP ? 1 : 0, rnd(i, 42 + seed) < litP ? 1 : 0, rnd(i, 43 + seed) < litP * 1.1 ? 1 : 0],
  tv: rnd(i, 44 + seed) < 0.25, curtain: rnd(i, 45 + seed) < 0.5 ? '#7A3A2A' : '#3A4A6A',
});

/** one window (sash): lit 0..1 warm, tv flicker, dark otherwise */
const Sash: React.FC<{x: number; y: number; w: number; h: number; lit: number; tv?: number; curtain?: string; night: number}> = ({x, y, w, h, lit, tv = 0, curtain = '#7A3A2A', night}) => {
  const glass = lit > 0 ? mixHex('#2A3448', '#F2B25C', lit) : tv > 0 ? mixHex('#1A2238', '#7FA6E8', tv) : mixHex('#9DB4C8', '#121826', night);
  return (
    <g>
      <rect x={x - 14} y={y - 30} width={w + 28} height={24} fill="#E9E2D0" />
      <rect x={x - 10} y={y + h} width={w + 20} height={18} fill="#D9D0BC" />
      <rect x={x} y={y} width={w} height={h} fill="#F1EADB" />
      <rect x={x + 12} y={y + 12} width={w - 24} height={h - 24} fill={glass} />
      {lit > 0 && <><rect x={x + 12} y={y + 12} width={(w - 24) * 0.22} height={h - 24} fill={curtain} opacity={0.85} /><rect x={x + w - 12 - (w - 24) * 0.22} y={y + 12} width={(w - 24) * 0.22} height={h - 24} fill={curtain} opacity={0.85} /></>}
      <rect x={x + 12} y={y + h / 2 - 6} width={w - 24} height={12} fill="#F1EADB" />
      <rect x={x + w / 2 - 5} y={y + 12} width={10} height={h - 24} fill="#F1EADB" />
    </g>
  );
};

/** a row of Victorian terraced houses as one paper flat (n houses, each 1200 x 1900, chimneys above) */
export const Terrace: React.FC<{n: number; looks: HouseLook[]; night?: number; tvFlicker?: number; numbers?: number; hw?: number}> = ({n, looks, night = 1, tvFlicker = 0.6, numbers, hw = 1200}) => {
  const HH = 1900, W = n * hw, top = 300;
  return (
    <svg width="100%" height="100%" viewBox={`0 ${-top} ${W} ${HH + top}`} preserveAspectRatio="none" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <defs>
        <pattern id="brk" width={256} height={256} patternUnits="userSpaceOnUse"><image href={tex('brick.png')} width={256} height={256} /></pattern>
      </defs>
      {Array.from({length: n}).map((_, i) => {
        const x0 = i * hw, L = looks[i % looks.length];
        return (
          <g key={i}>
            {/* chimney stack on the party wall */}
            <rect x={x0 - 90} y={-230} width={180} height={300} fill="url(#brk)" />
            <rect x={x0 - 90} y={-230} width={180} height={300} fill="#000" opacity={0.25 + night * 0.35} />
            {[-55, 0, 55].map((dx) => <rect key={dx} x={x0 + dx - 18} y={-290} width={36} height={64} rx={6} fill="#8A5A3C" />)}
            {/* roof */}
            <path d={`M${x0} 180 L${x0 + 60} 0 L${x0 + hw - 60} 0 L${x0 + hw} 180Z`} fill={mixHex('#56606C', '#1C222C', night)} />
            {/* facade */}
            <rect x={x0} y={180} width={hw} height={HH - 180} fill="url(#brk)" />
            <rect x={x0} y={180} width={hw} height={HH - 180} fill="#0A0F1C" opacity={night * 0.55} />
            <rect x={x0} y={172} width={hw} height={22} fill="#2A2E36" />
            <Sash x={x0 + 200} y={420} w={330} h={470} lit={L.lit[0]} night={night} curtain={L.curtain} />
            <Sash x={x0 + 670} y={420} w={330} h={470} lit={L.lit[1]} night={night} curtain={L.curtain} />
            <Sash x={x0 + 640} y={1150} w={400} h={520} lit={L.lit[2]} tv={L.tv && !L.lit[2] ? tvFlicker : 0} night={night} curtain={L.curtain} />
            {/* door with fanlight */}
            <rect x={x0 + 160} y={1030} width={330} height={HH - 1030} fill="#E9E2D0" />
            <rect x={x0 + 185} y={1060} width={280} height={90} fill={L.lit[2] ? '#E8B35A' : mixHex('#8AA0B4', '#1A2030', night)} />
            <rect x={x0 + 185} y={1160} width={280} height={HH - 1160} fill={L.door} />
            <rect x={x0 + 210} y={1190} width={100} height={250} fill="#000" opacity={0.12} />
            <rect x={x0 + 340} y={1190} width={100} height={250} fill="#000" opacity={0.12} />
            <rect x={x0 + 250} y={1500} width={150} height={26} rx={4} fill="#C9A14A" />
            {numbers !== undefined && <text x={x0 + 325} y={1128} textAnchor="middle" fontFamily="CaslonD" fontSize={64} fill="#2A2418">{numbers + i * 2}</text>}
            {/* party-wall line + step */}
            <rect x={x0 - 3} y={180} width={6} height={HH - 180} fill="#000" opacity={0.25} />
            <rect x={x0 + 150} y={HH - 40} width={350} height={40} fill="#B8B0A0" />
          </g>
        );
      })}
    </svg>
  );
};

/** cast-iron street lamp with a sodium lantern (on = 0..1). Drawn 260 wide x 2400 tall, base at the bottom */
export const LampPost: React.FC<{on?: number}> = ({on = 1}) => (
  <div style={{position: 'absolute', inset: 0}}>
    {on > 0 && <div style={{position: 'absolute', left: -620, top: -540, width: 1500, height: 1500, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,170,70,${0.42 * on}) 0%, rgba(232,137,42,${0.16 * on}) 35%, rgba(0,0,0,0) 68%)`}} />}
    <svg width={260} height={2400} viewBox="0 0 260 2400" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
      <path d="M118 2400 L112 2220 L100 2190 L160 2190 L148 2220 L142 2400Z" fill="#14171C" />
      <rect x={120} y={260} width={20} height={1940} fill="#1A1D22" />
      <rect x={108} y={900} width={44} height={30} fill="#14171C" />
      <path d="M60 250 L200 250 L184 70 L76 70Z" fill={on > 0.05 ? mixHex('#3A2A18', '#FFC067', on) : '#2A2C30'} stroke="#111" strokeWidth={10} />
      <path d="M40 74 L220 74 L130 0Z" fill="#14171C" />
      <rect x={70} y={250} width={120} height={20} fill="#14171C" />
    </svg>
  </div>
);

/** night sky drop with faint stars and a hazy moon */
export const NightSky: React.FC<{w: number; h: number; moon?: [number, number]; top?: string; bottom?: string}> = ({w, h, moon, top = '#05070E', bottom = '#1E2740'}) => (
  <div style={{position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${top} 0%, ${bottom} 100%)`}}>
    <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" style={{position: 'absolute', inset: 0}}>
      {Array.from({length: 90}).map((_, i) => <circle key={i} cx={rnd(i, 70) * w} cy={rnd(i, 71) * h * 0.6} r={1.5 + rnd(i, 72) * 2.5} fill="#E8EEF8" opacity={0.15 + rnd(i, 73) * 0.45} />)}
      {moon && <><circle cx={moon[0]} cy={moon[1]} r={260} fill="#DCE3EE" opacity={0.06} /><circle cx={moon[0]} cy={moon[1]} r={90} fill="#E9EDF2" opacity={0.85} /></>}
    </svg>
  </div>
);

/** ground plane strip with a texture */
export const Ground: React.FC<{x: number; y: number; w: number; h: number; t: string; size?: number; dim?: number; z?: number; q?: number; children?: React.ReactNode}> = ({x, y, w, h, t, size = 512, dim = 0.5, z = 0, q = 4, children}) => (
  <Obj p={[x, y, z]} w={w / q} h={h / q} s={q} flat>
    <div style={{position: 'absolute', inset: 0, backgroundImage: `url(${tex(t)})`, backgroundSize: `${size / q}px ${size / q}px`, filter: `brightness(${dim})`}} />
    {children}
  </Obj>
);
void clamp;
