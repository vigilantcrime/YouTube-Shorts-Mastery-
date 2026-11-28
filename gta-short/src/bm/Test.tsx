import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {R1, R2, R3} from './renders';
import {RW} from './Film';
/* pre-render of the three reconstructions (no frame/tag: the film adds those) */
export const BmR: React.FC<{which: 'r1' | 'r2' | 'r3'}> = ({which}) => {
  const t = useCurrentFrame() / 30; const dur = RW[which][1] - RW[which][0];
  const R = {r1: R1, r2: R2, r3: R3}[which];
  return <AbsoluteFill style={{background: '#000'}}><R lt={t} dur={dur} /></AbsoluteFill>;
};
