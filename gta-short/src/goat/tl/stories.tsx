/* The ten GOAT night-shift stories (data only; the engine is Night.tsx). */
import React from 'react';
import {NIGHT_DUR, NightReel, Story} from './Night';

export const STORIES: Story[] = [
  {
    t1: ["Everyone's scrolling...", '...except the creator.'], t3: ['Now he sleeps.', "His content doesn't."], t4: ['Same night. Same 7 AM.', 'Different life.'],
    end: ['He posted while they scrolled.', "That's why he's the GOAT."],
    rooms: ['THE SCROLLER', 'THE 9–5', 'THE CREATOR'], win1: 'BRAND DEAL #1 +£150', board: ['GOAT CO.', 'DAY 1 – just me'],
    low: ['KLARNA -£35', 'TEMU -£40', 'UBER EATS -£22', 'SCREEN TIME 6H'], lowBank: '£0', mid: [1200, 1250, 1300, 1350],
    win: ['UGC ORDER +£450', 'AD REVENUE +£340', 'BRAND DEAL +£2,000', 'SPOTIFY +£96'], bank: [3200, 113600, 169700, 494000], final: 2400000,
    bubbles: ['HOW?!', 'WHAT?!'], sign: 'GOAT CO.',
  },
];
export const NightComp = (i: number): React.FC => () => <NightReel s={STORIES[i]} />;
export {NIGHT_DUR};
