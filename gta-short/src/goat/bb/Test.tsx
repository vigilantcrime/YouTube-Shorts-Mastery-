import React from 'react';
import {useCurrentFrame} from 'remotion';
import {BRO, Bean, Crowd, Frame, Scene3, Sun, YOU, camAt, useBBFonts, Counters, walkPose, Vignette, Overlay2D, V3} from './kit';
export const BBTest: React.FC = () => {
  const ok = useBBFonts(); const f = useCurrentFrame(); if (!ok) return null;
  const c = camAt(f, [{t: 0, pos: [0, 16, 9], look: [0, 0, -2], fov: 40, kind: 'overhead'}, {t: 60, pos: [1.5, 1.6, 3.2], look: [0, 0.8, 0], fov: 38, kind: 'close'}]);
  const crowd = Array.from({length: 150}).map((_, i) => { const t = ((i * 0.37 + f * 0.01) % 1); const lane = (i % 6) - 2.5; return {p: [2 + lane * 0.45 + t * 3, 0, 6 - t * 18] as V3, ry: 3.4, ...walkPose(f + i * 7)}; });
  const you: V3 = [-0.5, 0, 0], bro: V3 = [0.5, 0, 0];
  return (
    <Frame>
      <Scene3 c={c} bg="#07080C" fog={['#07080C', 18, 40]} env={0.35} exp={1.05}>
        <ambientLight intensity={0.25} />
        <Sun pos={[-6, 14, 6]} i={2.6} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><meshStandardMaterial color="#D8D4CA" roughness={0.9} /></mesh>
        <Crowd members={crowd} />
        <Bean look={YOU} pose={{p: you, ry: 0.3, face: {eyes: 'open', brow: 0.3, mouth: 'o'}, armR: [0.35, 0.7, 0.2]}} />
        <Bean look={BRO} pose={{p: bro, ry: -0.3, face: {eyes: 'happy', mouth: 'grin'}, armL: [-0.5, 0.9, 0.2], armR: [0.4, 0.8, 0.1]}} />
      </Scene3>
      <Vignette />
      <Counters f={f} items={[{label: 'LEFT', value: '0', x: 270}, {label: 'RIGHT', value: '66', x: 810}]} />
      <Overlay2D f={f} c={c} tags={[{from: 0, to: 99, who: () => [-0.5, -0.1, 0.4], text: 'YOU'}, {from: 0, to: 99, who: () => [0.5, -0.1, 0.4], text: 'BRO'}]} bubbles={[{from: 10, to: 99, who: () => [0.5, 1.4, 0], text: 'TRUST ME, BRO.'}]} />
    </Frame>
  );
};
