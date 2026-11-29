import React from 'react';
import {AbsoluteFill} from 'remotion';
import {useFonts} from '../vc/kit';
/* Thumbnail v2 (1280×720): neon "game" sunset on the left, grey British drizzle on the right; a getaway car crosses the split
   straight into the beam of a giant CCTV camera. Two words: NO ESCAPE. All original artwork, no game assets. */
const BAT = '#F2C400', BLUE = '#0B3D91';
export const GpThumb2: React.FC = () => {
  const ok = useFonts(); if (!ok) return null;
  return (
    <AbsoluteFill style={{background: '#000', overflow: 'hidden'}}>
      <svg width={1280} height={720} viewBox="0 0 1280 720" style={{position: 'absolute', inset: 0}}>
        <defs>
          <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a0050" /><stop offset="0.45" stopColor="#ff2bd6" /><stop offset="0.75" stopColor="#ff8a3d" /><stop offset="1" stopColor="#ffd166" /></linearGradient>
          <linearGradient id="uk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b4450" /><stop offset="1" stopColor="#1a1f26" /></linearGradient>
          <radialGradient id="beam" cx="0.5" cy="0" r="1"><stop offset="0" stopColor="#fff6c8" stopOpacity="0.95" /><stop offset="1" stopColor="#fff6c8" stopOpacity="0" /></radialGradient>
          <radialGradient id="blue" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#2b6bff" stopOpacity="0.9" /><stop offset="1" stopColor="#2b6bff" stopOpacity="0" /></radialGradient>
          <clipPath id="left"><polygon points="0,0 560,0 380,720 0,720" /></clipPath>
          <clipPath id="right"><polygon points="560,0 1280,0 1280,720 380,720" /></clipPath>
        </defs>
        {/* LEFT: the game's neon sunset */}
        <g clipPath="url(#left)">
          <rect width={1280} height={720} fill="url(#sun)" />
          <circle cx={250} cy={360} r={150} fill="#ffe29a" opacity={0.9} />
          {Array.from({length: 7}).map((_, i) => <rect key={i} x={80} y={330 + i * 22} width={340} height={8 + i * 1.5} fill="#ff5fae" />)}
          <rect x={0} y={470} width={600} height={250} fill="#1b0030" />
          {Array.from({length: 12}).map((_, i) => <line key={i} x1={250} y1={470} x2={-300 + i * 90} y2={720} stroke="#ff2bd6" strokeWidth={2} />)}
          {[500, 540, 590, 650, 720].map((y) => <line key={y} x1={0} y1={y} x2={600} y2={y} stroke="#ff2bd6" strokeWidth={2} />)}
          {[[70, 470, 1], [170, 470, 0.8]].map(([x, y, s], i) => <g key={i} transform={`translate(${x} ${y}) scale(${s})`} fill="#14001f"><rect x={-6} y={-210} width={12} height={210} /><path d="M0-210 q-80 10-120 60 q60-40 120-50 M0-210 q80 10 120 60 q-60-40-120-50 M0-210 q-40-50-110-55 q60 20 110 55 M0-210 q40-50 110-55 q-60 20-110 55" stroke="#14001f" strokeWidth={14} fill="none" /></g>)}
        </g>
        {/* RIGHT: grey British street, drizzle, brick terraces */}
        <g clipPath="url(#right)">
          <rect width={1280} height={720} fill="url(#uk)" />
          {Array.from({length: 6}).map((_, i) => <g key={i}><rect x={560 + i * 130} y={250 - (i % 2) * 20} width={124} height={300} fill={i % 2 ? '#5a3a33' : '#4e332d'} /><path d={`M${560 + i * 130} ${250 - (i % 2) * 20} l62 -50 l62 50 z`} fill="#2c2f35" />
            {[0, 1].map((r) => [0, 1].map((c) => <rect key={r + ':' + c} x={575 + i * 130 + c * 56} y={290 - (i % 2) * 20 + r * 90} width={36} height={52} fill={(i + r + c) % 3 ? '#f4d79a' : '#2a2f36'} opacity={0.85} />))}</g>)}
          <rect x={380} y={540} width={900} height={180} fill="#202329" />
          {Array.from({length: 70}).map((_, i) => <line key={i} x1={400 + ((i * 97) % 880)} y1={(i * 53) % 700} x2={392 + ((i * 97) % 880)} y2={(i * 53) % 700 + 34} stroke="#c9d3df" strokeWidth={1.6} opacity={0.35} />)}
          <circle cx={1180} cy={110} r={180} fill="url(#blue)" opacity={0.55} />
        </g>
        {/* the split seam: Battenburg band */}
        <g transform="rotate(14 470 360)">{Array.from({length: 26}).map((_, i) => <rect key={i} x={455} y={-60 + i * 32} width={30} height={32} fill={i % 2 ? BAT : BLUE} />)}</g>
        {/* the CCTV camera + beam */}
        <polygon points="885,240 400,705 1010,705" fill="url(#beam)" opacity={0.8} />
        <g transform="translate(1070 140) rotate(-28)">
          <rect x={-150} y={-46} width={250} height={96} rx={14} fill="#e9edf2" stroke="#111" strokeWidth={6} />
          <rect x={-190} y={-38} width={50} height={80} rx={10} fill="#1a1d22" stroke="#111" strokeWidth={6} />
          <circle cx={-165} cy={2} r={22} fill="#0b0d10" /><circle cx={-165} cy={2} r={11} fill="#3a7bff" />
          <circle cx={60} cy={-18} r={10} fill="#ff2d2d" /><rect x={30} y={-150} width={24} height={106} fill="#c9ced6" stroke="#111" strokeWidth={5} />
        </g>
        {/* the getaway car, caught in the beam */}
        <g transform="translate(700 590)">
          <ellipse cx={0} cy={70} rx={250} ry={22} fill="#000" opacity={0.45} />
          <path d="M-230 40 Q-220 -10 -150 -20 L-80 -70 Q0 -95 90 -70 L160 -22 Q235 -12 240 40 L240 60 L-230 60 Z" fill="#e8173c" stroke="#111" strokeWidth={6} />
          <path d="M-60 -62 Q10 -84 80 -62 L120 -26 L-110 -26 Z" fill="#9fd8ff" stroke="#111" strokeWidth={5} />
          <circle cx={-140} cy={62} r={38} fill="#111" /><circle cx={-140} cy={62} r={16} fill="#888" /><circle cx={150} cy={62} r={38} fill="#111" /><circle cx={150} cy={62} r={16} fill="#888" />
          <rect x={205} y={10} width={30} height={14} rx={4} fill="#fff7c2" />
        </g>
        {/* red target box on the car */}
        <g stroke="#ff2d2d" strokeWidth={7} fill="none"><path d="M440 470 h50 M440 470 v50 M960 470 h-50 M960 470 v50 M440 690 h50 M440 690 v-50 M960 690 h-50 M960 690 v-50" /></g>
        <rect x={720} y={432} width={240} height={36} fill="#ff2d2d" /><text x={840} y={459} textAnchor="middle" fontFamily="Mono" fontSize={22} fill="#fff">ANPR · MATCH</text>
      </svg>
      {/* two words */}
      <div style={{position: 'absolute', left: 34, top: 26, fontFamily: 'Anton', fontSize: 168, lineHeight: 0.86, color: BAT, letterSpacing: '0.01em', WebkitTextStroke: '6px #000', paintOrder: 'stroke fill', textShadow: '0 10px 0 #000, 0 0 40px rgba(0,0,0,0.6)'}}>NO<br />ESCAPE</div>
      <div style={{position: 'absolute', left: 40, top: 330, padding: '8px 16px', background: '#000', fontFamily: 'Mono', fontSize: 30, letterSpacing: '0.12em', color: '#fff'}}>GTA 6 <span style={{color: '#ff2bd6'}}>vs</span> <span style={{color: BAT}}>UK POLICE</span></div>
    </AbsoluteFill>
  );
};
