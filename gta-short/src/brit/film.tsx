/* The film: a list of shots (each starts at a video frame and runs to the next one). */
import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {C, Grain, useBritFonts, seg, W} from './kit';
import {TOTAL_F} from './timeline';

/** every texture the shots use as a CSS background. Remotion waits for <Img> loads but not for CSS backgrounds,
    so without this a tab's first frame of a new scene could be captured before its texture had arrived. */
const TEXTURES = ['brick', 'ceiling', 'coir', 'floor', 'grain0', 'grain1', 'grain2', 'grain3', 'lincrusta', 'mould_field', 'paper', 'slabs', 'tarmac', 'wallpaper'];
const Preload: React.FC = () => (
  <div style={{position: 'absolute', left: 0, top: 0, width: 2, height: 2, overflow: 'hidden', opacity: 0.001, pointerEvents: 'none'}}>
    {TEXTURES.map((t) => <Img key={t} src={staticFile(`tex/${t}.png`)} style={{width: 2, height: 2}} />)}
  </div>
);

export type Shot = {id: string; at: number; el: (f: number, d: number, g: number) => React.ReactNode; grain?: number};

export const makeFilm = (shots: Shot[], overlay?: (g: number) => React.ReactNode) => {
  const S = [...shots].sort((a, b) => a.at - b.at);
  const Film: React.FC = () => {
    const g = useCurrentFrame();
    const ok = useBritFonts();
    if (!ok) return null;
    let i = 0;
    for (let k = 0; k < S.length; k++) if (S[k].at <= g) i = k;
    const s = S[i], end = i + 1 < S.length ? S[i + 1].at : TOTAL_F;
    return (
      <AbsoluteFill style={{background: C.night, overflow: 'hidden'}}>
        {s.el(g - s.at, end - s.at, g)}
        <Grain op={s.grain ?? 0.07} />
        {overlay?.(g)}
        <Preload />
      </AbsoluteFill>
    );
  };
  return Film;
};

/** quiet content note for the first seconds */
export const ContentNote: React.FC<{g: number}> = ({g}) => {
  const op = seg(g, 6, 18) * (1 - seg(g, 150, 170));
  if (op <= 0) return null;
  return (
    <div style={{position: 'absolute', left: 64, top: 1010, width: W - 128, fontFamily: 'Sans', fontSize: 17, letterSpacing: '0.06em', color: 'rgba(245,240,230,.78)', opacity: op, textShadow: '0 1px 4px rgba(0,0,0,.8)'}}>
      This film discusses suicide and the deaths of a child and a woman. If you need to talk, Samaritans: 116 123 (free, UK &amp; ROI).
    </div>
  );
};
