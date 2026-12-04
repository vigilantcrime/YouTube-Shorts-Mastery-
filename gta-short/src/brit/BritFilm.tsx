import {makeFilm, ContentNote} from './film';
import {INTRO} from './s_intro';
import {E10_SHOTS} from './s_10';
import {E9_SHOTS} from './s_9';

export const BritFilm = makeFilm([...INTRO, ...E10_SHOTS, ...E9_SHOTS], (g) => <ContentNote g={g} />);
