import {makeFilm, ContentNote} from './film';
import {INTRO} from './s_intro';
import {E10_SHOTS} from './s_10';
import {E9_SHOTS} from './s_9';
import {E8_SHOTS} from './s_8';

export const BritFilm = makeFilm([...INTRO, ...E10_SHOTS, ...E9_SHOTS, ...E8_SHOTS], (g) => <ContentNote g={g} />);
