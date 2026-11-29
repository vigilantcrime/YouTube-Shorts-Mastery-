import React from 'react';
import {AbsoluteFill, Img, staticFile} from 'remotion';
import {useFonts} from '../vc/kit';
import {K} from './feeds';
/* thumbnail 1280×720: the control-room wall behind a giant split-flap 1–6 */
const Flap: React.FC<{v: string; col: string}> = ({v, col}) => (
  <div style={{width: 210, height: 280, background: '#0d0f13', borderRadius: 16, boxShadow: 'inset 0 0 0 4px #2a2f38, 0 20px 50px rgba(0,0,0,0.8)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Anton', fontSize: 240, color: col}}>
    {v}<div style={{position: 'absolute', left: 0, right: 0, top: 138, height: 4, background: '#000'}} /></div>
);
export const GpThumb: React.FC = () => {
  const ok = useFonts(); if (!ok) return null;
  return (
    <AbsoluteFill style={{background: '#04060a', overflow: 'hidden'}}>
      <Img src={staticFile('bm/gp_thumb_bg.jpg')} style={{position: 'absolute', width: 1700, left: -210, top: -260, filter: 'brightness(0.7) saturate(1.2) blur(1.5px)'}} />
      <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 70% 70% at 62% 55%, rgba(4,6,10,0.2), rgba(4,6,10,0.85))'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 260, background: 'linear-gradient(180deg, rgba(4,6,10,0), #04060a 70%)'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: 26, display: 'flex'}}>{Array.from({length: 50}).map((_, i) => <div key={i} style={{width: 26, height: 26, background: i % 2 ? K.bat : K.blue}} />)}</div>
      <div style={{position: 'absolute', left: 50, top: 70, fontFamily: 'Anton', fontSize: 120, lineHeight: 0.95, color: '#fff', textShadow: `0 0 30px ${K.mag}, 0 6px 0 rgba(0,0,0,0.6)`}}>GTA 6</div>
      <div style={{position: 'absolute', left: 54, top: 195, fontFamily: 'Anton', fontSize: 64, color: K.bat, textShadow: '0 5px 0 rgba(0,0,0,0.7)'}}>VS UK POLICE</div>
      <div style={{position: 'absolute', right: 60, top: 220, display: 'flex', alignItems: 'center', gap: 26}}>
        <div style={{textAlign: 'center'}}><div style={{fontFamily: 'Mono', fontSize: 30, letterSpacing: '0.2em', color: K.mag, marginBottom: 10}}>GAME</div><Flap v="1" col="#fff" /></div>
        <div style={{fontFamily: 'Anton', fontSize: 110, color: '#4a505a', marginTop: 40}}>–</div>
        <div style={{textAlign: 'center'}}><div style={{fontFamily: 'Mono', fontSize: 30, letterSpacing: '0.2em', color: K.bat, marginBottom: 10}}>BRITAIN</div><Flap v="6" col={K.bat} /></div>
      </div>
      <div style={{position: 'absolute', left: 50, bottom: 60, padding: '12px 22px', border: `6px solid ${K.red}`, borderRadius: 10, transform: 'rotate(-4deg)', fontFamily: 'Anton', fontSize: 74, color: K.red, background: 'rgba(40,0,0,0.6)', boxShadow: `0 0 30px ${K.red}66`}}>CAUGHT</div>
    </AbsoluteFill>
  );
};
