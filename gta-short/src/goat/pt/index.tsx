/* the ten GOAT split-screen stories */
import React from 'react';
import {PT, PTReel, Story} from './Engine';
import {S01} from './s/s01';
import {S02} from './s/s02';
import {S03} from './s/s03';
import {S04} from './s/s04';
import {S05} from './s/s05';
import {S06} from './s/s06';
import {S07} from './s/s07';
import {S08} from './s/s08';
import {S09} from './s/s09';
import {S10} from './s/s10';

export const PT_STORIES: Story[] = [S01, S02, S03, S04, S05, S06, S07, S08, S09, S10];
export const PT_DUR = PT.DUR;
export const PTComp = (i: number): React.FC => () => <PTReel s={PT_STORIES[i]} />;
