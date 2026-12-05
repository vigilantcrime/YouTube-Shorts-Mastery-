import React from 'react';
import {Reel1, DUR1} from './r1'; import {Reel2, DUR2} from './r2'; import {Reel3, DUR3} from './r3'; import {Reel4, DUR4} from './r4'; import {Reel5, DUR5} from './r5';
import {Reel6, DUR6} from './r6'; import {Reel7, DUR7} from './r7'; import {Reel8, DUR8} from './r8'; import {Reel9, DUR9} from './r9'; import {Reel10, DUR10} from './r10';
export const FAM: {Comp: React.FC; dur: number; name: string}[] = [
  {Comp: Reel1, dur: DUR1, name: 'fam01_piggyback'}, {Comp: Reel2, dur: DUR2, name: 'fam02_phone'}, {Comp: Reel3, dur: DUR3, name: 'fam03_briefcase'}, {Comp: Reel4, dur: DUR4, name: 'fam04_umbrella'}, {Comp: Reel5, dur: DUR5, name: 'fam05_door'},
  {Comp: Reel6, dur: DUR6, name: 'fam06_seesaw'}, {Comp: Reel7, dur: DUR7, name: 'fam07_ladder'}, {Comp: Reel8, dur: DUR8, name: 'fam08_lantern'}, {Comp: Reel9, dur: DUR9, name: 'fam09_bridge'}, {Comp: Reel10, dur: DUR10, name: 'fam10_apple'},
];
