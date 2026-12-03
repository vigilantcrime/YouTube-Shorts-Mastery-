/* the ten GOAT "brick by brick" 3D stories — each its own world */
import React from 'react';
import {B01, B01_META, B01_SFX} from './s/b01';
import {B02, B02_META, B02_SFX} from './s/b02';
import {B03, B03_META, B03_SFX} from './s/b03';
import {B04, B04_META, B04_SFX} from './s/b04';
import {B05, B05_META, B05_SFX} from './s/b05';
import {B06, B06_META, B06_SFX} from './s/b06';
import {B07, B07_META, B07_SFX} from './s/b07';
import {B08, B08_META, B08_SFX} from './s/b08';
import {B09, B09_META, B09_SFX} from './s/b09';
import {B10, B10_META, B10_SFX} from './s/b10';

export type BBEntry = {Comp: React.FC; dur: number; title: string; sfx: [number, string][]; end: {line: string; cta: string; at: number}};
export const BB: BBEntry[] = [
  {Comp: B01, sfx: B01_SFX, ...B01_META},
  {Comp: B02, sfx: B02_SFX, ...B02_META},
  {Comp: B03, sfx: B03_SFX, ...B03_META},
  {Comp: B04, sfx: B04_SFX, ...B04_META},
  {Comp: B05, sfx: B05_SFX, ...B05_META},
  {Comp: B06, sfx: B06_SFX, ...B06_META},
  {Comp: B07, sfx: B07_SFX, ...B07_META},
  {Comp: B08, sfx: B08_SFX, ...B08_META},
  {Comp: B09, sfx: B09_SFX, ...B09_META},
  {Comp: B10, sfx: B10_SFX, ...B10_META},
];
