import React from 'react';
import {useCurrentFrame} from 'remotion';
import {Fig, Floor, Frame, Crowd, AF, crawl, KNEEL, LIE, PRONE, SIT, P, walk} from './kit';
export const NvPoses: React.FC = () => {
  const f = useCurrentFrame();
  const figs: Fig[] = [
    {key: 'a', x: 120, gy: 1000, h: 240, face: 1, pose: AF()},
    {key: 'b', x: 420, gy: 1000, h: 240, face: 1, pose: crawl(f / 30)},
    {key: 'c', x: 720, gy: 1000, h: 240, face: 1, pose: KNEEL()},
    {key: 'd', x: 160, gy: 1272, h: 240, face: 1, rot: -90, pose: LIE()},
    {key: 'e', x: 520, gy: 1272, h: 240, face: 1, rot: 90, pose: PRONE()},
    {key: 'g', x: 850, gy: 1272, h: 240, face: 1, pose: SIT()},
    {key: 'w', x: 700, gy: 760, h: 240, face: 1, pose: walk(f / 30)},
    {key: 'r', x: 300, gy: 760, h: 240, face: 1, pose: P({shN: 175, elN: 0, shF: 150, head: -40})},
  ];
  return <Frame f={f} dur={60} lines={[]}><Floor /><Crowd figs={figs} f={f} /></Frame>;
};
