/* Video time vs VO time. The VO (three ElevenLabs parts, 709.22 s) is laid out with small breaths
   inserted at the entry boundaries, so the countdown has clean natural breaks (mid-roll friendly). */
import {at, FPS} from './kit';

/** [VO second where silence is inserted, seconds inserted]. Picked inside measured silences. */
export const CUTS: [number, number][] = [
  [92.0, 0.6], [162.8, 0.5], [236.0424, 0.8], [297.3, 0.5], [357.2, 0.5],
  [408.3, 0.4], [467.35, 0.8], [532.0, 0.5], [597.9, 2.4], [672.6, 1.0],
];
export const VO_END = 709.2245;
export const TAIL = 4;                       // music tail after the last word (end screen sits over the CTA + tail)
export const warp = (s: number) => { let o = 0; for (const [c, a] of CUTS) if (s >= c) o += a; return s + o; };
export const TOTAL_S = warp(VO_END) + TAIL;
export const TOTAL_F = Math.ceil(TOTAL_S * FPS);
/** video frame of a VO second */
export const vf = (s: number) => Math.round(warp(s) * FPS);
/** video frame of a VO phrase (2-frame lead so pictures land with the syllable) */
export const A = (phrase: string, after = 0, nth = 0) => vf(at(phrase, after, nth)) - 2;
