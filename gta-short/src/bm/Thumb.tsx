import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {useFonts} from '../vc/kit';
import {BM} from './map';
/* YouTube thumbnail 1280×720: vault render, giant gold figure, red CURSED stamp */
export const BmThumb: React.FC = () => {
  const ok = useFonts(); if (!ok) return null;
  return (
    <AbsoluteFill style={{background: BM.void, overflow: 'hidden'}}>
      <Img src={staticFile('bm/thumb_bg.jpg')} style={{position: 'absolute', width: 1500, height: 844, left: -40, top: -70, objectFit: 'cover', filter: 'saturate(1.25) contrast(1.15) brightness(1.05)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(5,11,26,0.96) 0%, rgba(5,11,26,0.85) 38%, rgba(5,11,26,0.1) 70%, rgba(5,11,26,0) 100%)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 90% 80% at 70% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.6) 100%)'}} />
      <div style={{position: 'absolute', left: 54, top: 70, fontFamily: 'Mono', fontSize: 30, letterSpacing: '0.2em', color: BM.ink, display: 'flex', alignItems: 'center', gap: 14}}>
        <span style={{width: 18, height: 18, borderRadius: 9, background: BM.red, boxShadow: `0 0 16px ${BM.red}`}} />HEATHROW · 1983</div>
      <div style={{position: 'absolute', left: 46, top: 120, fontFamily: 'Anton', fontSize: 250, lineHeight: 0.95, letterSpacing: '-0.01em',
        background: 'linear-gradient(180deg, #FFF1C2 0%, #F7D27A 35%, #D4A84A 70%, #9a6d1e 100%)', WebkitBackgroundClip: 'text', color: 'transparent',
        filter: 'drop-shadow(0 8px 0 rgba(0,0,0,0.55)) drop-shadow(0 0 40px rgba(212,168,74,0.45))'}}>£26M</div>
      <div style={{position: 'absolute', left: 52, top: 370, fontFamily: 'Anton', fontSize: 92, color: BM.ink, lineHeight: 1, letterSpacing: '0.01em', textShadow: '0 6px 0 rgba(0,0,0,0.6)'}}>OF GOLD</div>
      <div style={{position: 'absolute', left: 60, top: 500, transform: 'rotate(-7deg)', padding: '6px 26px 10px', border: `9px solid ${BM.red}`, borderRadius: 12, background: 'rgba(60,6,16,0.55)',
        fontFamily: 'Anton', fontSize: 120, lineHeight: 1, color: BM.red, letterSpacing: '0.05em', boxShadow: `0 0 40px rgba(255,46,74,0.45)`, textShadow: '0 0 20px rgba(255,46,74,0.5)'}}>CURSED</div>
    </AbsoluteFill>
  );
};
