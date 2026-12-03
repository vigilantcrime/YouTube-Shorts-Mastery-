import {OF_STORIES} from '../../src/goat/of';
console.log(JSON.stringify(OF_STORIES.map((s) => ({id: s.id, dur: s.dur, title: s.title, sfx: s.sfx}))));
