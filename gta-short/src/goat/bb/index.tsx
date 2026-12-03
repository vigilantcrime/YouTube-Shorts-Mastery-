/* the ten GOAT "brick by brick" 3D stories — each its own world */
import React from 'react';
import {B01, B01_META, B01_SFX} from './s/b01';

export type BBEntry = {Comp: React.FC; dur: number; title: string; sfx: [number, string][]; end: {line: string; cta: string; at: number}};
export const BB: BBEntry[] = [
  {Comp: B01, sfx: B01_SFX, ...B01_META},
];
