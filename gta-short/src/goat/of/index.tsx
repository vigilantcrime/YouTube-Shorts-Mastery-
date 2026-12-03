/* the ten GOAT office-satire stories */
import React from 'react';
import {OfficeReel, StoryDef} from './Office';
import {O01} from './s/o01';
import {O02} from './s/o02';
import {O03} from './s/o03';
import {O04} from './s/o04';
import {O05} from './s/o05';
import {O06} from './s/o06';
import {O07} from './s/o07';
import {O08} from './s/o08';
import {O09} from './s/o09';
import {O10} from './s/o10';

export const OF_STORIES: StoryDef[] = [O01, O02, O03, O04, O05, O06, O07, O08, O09, O10];
export const OfComp = (i: number): React.FC => () => <OfficeReel s={OF_STORIES[i]} />;
