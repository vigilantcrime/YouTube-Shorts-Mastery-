/* Shared diorama props: a 3D box from planes, paper people, small helpers. */
import React from 'react';
import {Obj} from './kit';

/** box of size [w (x), d (y), h (z)] centred on its base at p; faces: front (+y), left (-x), right (+x), top (+z) */
export const Box: React.FC<{p: [number, number, number]; s: [number, number, number]; front?: React.ReactNode; left?: React.ReactNode; right?: React.ReactNode; top?: React.ReactNode; col?: string; shade?: number}> =
  ({p, s, front, left, right, top, col = '#D9CFB6', shade = 0.25}) => {
  const [x, y, z] = p, [w, d, h] = s;
  const face = (c: React.ReactNode, k: number) => <div style={{position: 'absolute', inset: 0, background: col}}>{c}<div style={{position: 'absolute', inset: 0, background: `rgba(0,0,0,${k})`}} /></div>;
  return (
    <>
      <Obj p={[x, y + d / 2, z + h / 2]} r={[-90, 0, 0]} w={w} h={h} flat>{face(front, 0)}</Obj>
      <Obj p={[x - w / 2, y, z + h / 2]} r={[-90, 0, 90]} w={d} h={h} flat>{face(left, shade)}</Obj>
      <Obj p={[x + w / 2, y, z + h / 2]} r={[-90, 0, -90]} w={d} h={h} flat>{face(right, shade * 1.4)}</Obj>
      <Obj p={[x, y, z + h]} w={w} h={d} flat>{face(top, -0.0)}</Obj>
    </>
  );
};

/** a cut-paper person (front view), drawn in a 100 x 240 box, feet at the bottom. pose: 0 standing, 1 slumped */
export const PaperPerson: React.FC<{c?: string; coat?: string; slump?: number; hair?: string; skirt?: boolean; bag?: boolean; stick?: boolean}> =
  ({c = '#1C2230', coat, slump = 0, hair, skirt, bag, stick}) => (
  <svg width="100%" height="100%" viewBox="0 0 100 240" preserveAspectRatio="xMidYMax meet" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>
    <g transform={`translate(50 240)`}>
      <g transform={`rotate(${slump * 8} 0 -90)`}>
        <circle cx={slump * 6} cy={-205 + slump * 14} r={20} fill={c} />
        {hair && <path d={`M${-20 + slump * 6} ${-208 + slump * 14} Q${slump * 6} ${-232 + slump * 14} ${20 + slump * 6} ${-208 + slump * 14}Z`} fill={hair} />}
        <path d={skirt ? 'M-28 -182 L28 -182 L42 -70 L-42 -70Z' : 'M-30 -182 L30 -182 L36 -80 L-36 -80Z'} fill={coat ?? c} />
      </g>
      <path d="M-22 -80 L-24 0 L-8 0 L-4 -80Z M4 -80 L8 0 L24 0 L22 -80Z" fill={c} />
      {bag && <rect x={30} y={-150} width={26} height={34} rx={5} fill={c} />}
      {stick && <path d="M40 -120 L52 0" stroke={c} strokeWidth={5} />}
    </g>
  </svg>
);
