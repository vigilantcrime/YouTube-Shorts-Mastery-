import {BB} from '../../src/goat/bb';
console.log(JSON.stringify(BB.map((s) => ({dur: s.dur, title: s.title, sfx: s.sfx, end: s.end}))));
