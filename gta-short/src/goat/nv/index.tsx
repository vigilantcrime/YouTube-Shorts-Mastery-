import React from 'react';
import {Reel1, DUR1} from './r1';
import {Reel2, DUR2} from './r2';
import {Reel3, DUR3} from './r3';
import {Reel4, DUR4} from './r4';
import {Reel5, DUR5} from './r5';
export type NvStory = {Comp: React.FC; dur: number; name: string};
export const NV: NvStory[] = [
  {Comp: Reel1, dur: DUR1, name: 'nv1_bucket'},
  {Comp: Reel2, dur: DUR2, name: 'nv2_line'},
  {Comp: Reel3, dur: DUR3, name: 'nv3_wheel'},
  {Comp: Reel4, dur: DUR4, name: 'nv4_strings'},
  {Comp: Reel5, dur: DUR5, name: 'nv5_river'},
];
