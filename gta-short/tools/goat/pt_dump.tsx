import {PT_STORIES} from '../../src/goat/pt';
import {PT, sideFig} from '../../src/goat/pt/Engine';
const out = PT_STORIES.map((s) => {
  const L = sideFig(s.L, true), R = sideFig(s.R, false);
  const side = (sd: typeof s.L, fig: typeof L) => ({arrive: fig.arrive, steps: Math.round((fig.arrive - PT.WALK) / 10), items: sd.items.map((it) => ({at: it.at, kind: it.kind, v: it.v ?? 0, good: !!it.good, until: it.until ?? null}))});
  return {id: s.id, cap: s.cap, L: side(s.L, L), R: side(s.R, R), sfx: s.sfx ?? []};
});
console.log(JSON.stringify({PT, stories: out}));
