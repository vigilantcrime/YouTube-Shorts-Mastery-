/* The set: a whitewashed cottage at the foot of a steep cobbled lane with a long white wall, the city far left,
   the crest with poppies and the sea far right. World units, y down. */
import React from 'react';
import {P, G, CREST, clamp, lerp, mix, rnd, PW, PH} from './kit';

export type Look = {
  top: string; mid: string; hor: string; stars: number; moon: number; bulb: number; win: number; city: number; cityLit: number;
  sun: number; sunA: number; sea: string; amb: string; wallTint: string; poppyOpen: number; leaves: number; snow: number;
};

export const BULB: P = [212, -286];
export const WALL0 = 380, WALL1 = 2290, WALLH = 330, CLIFF = 2960;

/* ---------- sky (panel space) ---------- */
export const Sky: React.FC<{lk: Look; id: string; f: number; sunScr?: P}> = ({lk, id, f, sunScr}) => (
  <g>
    <defs>
      <linearGradient id={id + 'sky'} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={lk.top} />
        <stop offset="0.55" stopColor={lk.mid} />
        <stop offset="1" stopColor={lk.hor} />
      </linearGradient>
      <radialGradient id={id + 'moon'}><stop offset="0" stopColor="#F6F1DE" stopOpacity={0.55} /><stop offset="1" stopColor="#F6F1DE" stopOpacity={0} /></radialGradient>
    </defs>
    <rect width={PW} height={PH} fill={`url(#${id}sky)`} />
    {lk.stars > 0.01 && Array.from({length: 90}).map((_, i) => {
      const x = rnd(i, 1) * PW, y = rnd(i, 2) * PH * 0.75, tw = 0.55 + 0.45 * Math.sin(f * 0.11 + i * 1.7);
      return <circle key={i} cx={x} cy={y} r={0.6 + rnd(i, 3) * 1.1} fill="#FFF8E8" opacity={lk.stars * tw * (0.4 + rnd(i, 4) * 0.6)} />;
    })}
    {lk.moon > 0.01 && (
      <g opacity={lk.moon} transform="translate(820 92)">
        <circle r={80} fill={`url(#${id}moon)`} />
        <path d="M 0 -22 A 22 22 0 1 1 -18 13 A 17 17 0 1 0 0 -22 Z" fill="#F4EFDD" />
      </g>
    )}
    {sunScr && lk.sunA > 0.01 && (
      <g opacity={lk.sunA}>
        <circle cx={sunScr[0]} cy={sunScr[1]} r={420} fill={`url(#${id}sunGlow)`} />
        <defs>
          <radialGradient id={id + 'sunGlow'}>
            <stop offset="0" stopColor="#FFE7A8" stopOpacity={0.95} />
            <stop offset="0.18" stopColor="#FFC46A" stopOpacity={0.55} />
            <stop offset="0.5" stopColor="#F09050" stopOpacity={0.18} />
            <stop offset="1" stopColor="#F09050" stopOpacity={0} />
          </radialGradient>
        </defs>
      </g>
    )}
  </g>
);

/* ---------- city on the far left: grows with g ---------- */
const TOWERS = Array.from({length: 26}).map((_, k) => ({x: -1720 + k * 54 + rnd(k, 7) * 20, w: 26 + rnd(k, 8) * 30, h: 40 + rnd(k, 9) * 230, at: rnd(k, 10)}));
export const City: React.FC<{g: number; lit: number; f: number}> = ({g, lit, f}) => (
  <g opacity={0.92}>
    {TOWERS.map((t, k) => {
      const grow = clamp((g - t.at * 0.75) / 0.25);
      if (grow <= 0) return null;
      const h = t.h * (0.35 + 0.65 * g) * grow + 18;
      const wins: React.ReactNode[] = [];
      for (let yy = 8; yy < h - 6; yy += 9)
        for (let xx = 4; xx < t.w - 4; xx += 7) {
          const r = rnd(k * 97 + xx, yy);
          if (r < 0.55 * lit) wins.push(<rect key={`${xx}-${yy}`} x={t.x + xx} y={-h + yy} width={3} height={4} fill={r < 0.12 ? '#9FD8FF' : '#FFD58A'} opacity={0.75} />);
        }
      return (
        <g key={k}>
          <rect x={t.x} y={-h} width={t.w} height={h + 40} fill={mix('#151a2a', '#24304e', rnd(k, 11))} stroke="#0a0d16" strokeWidth={0.8} />
          {wins}
          {h > 180 && <circle cx={t.x + t.w / 2} cy={-h - 3} r={2.4} fill="#FF3030" opacity={Math.sin(f * 0.21 + k) > 0.2 ? 1 : 0.15} />}
          {g > 0.35 && g < 0.97 && k % 7 === 3 && (
            <g stroke="#E0A030" strokeWidth={1.4} fill="none" opacity={0.85}>
              <path d={`M ${t.x + t.w / 2} ${-h} L ${t.x + t.w / 2} ${-h - 70} M ${t.x - 30} ${-h - 62} L ${t.x + t.w + 40} ${-h - 62} M ${t.x + t.w / 2} ${-h - 70} L ${t.x - 30} ${-h - 62} M ${t.x + t.w / 2} ${-h - 70} L ${t.x + t.w + 40} ${-h - 62}`} />
              <path d={`M ${t.x + t.w + 30} ${-h - 62} L ${t.x + t.w + 30} ${-h - 30}`} strokeWidth={0.6} />
            </g>
          )}
        </g>
      );
    })}
    <rect x={-1800} y={-6} width={1500} height={60} fill="#0c0f18" />
  </g>
);

/* ---------- poppy ---------- */
export const Poppy: React.FC<{x: number; y: number; h: number; open: number; s?: number; lean?: number; grey?: number}> = ({x, y, h, open, s = 1, lean = 0, grey = 0}) => {
  const top: P = [x + lean, y - h];
  const red = mix('#D8231F', '#6b5a5a', grey), dk = mix('#7a0d0b', '#3a3030', grey);
  return (
    <g>
      <path d={`M ${x} ${y} Q ${x + lean * 0.2} ${y - h * 0.5} ${top[0]} ${top[1]}`} stroke="#4E6A35" strokeWidth={1.3 * s} fill="none" />
      <g transform={`translate(${top[0]} ${top[1]}) scale(${s})`}>
        {open < 0.08 ? (
          <>
            <ellipse cx={0} cy={-5} rx={3.2} ry={5.4} fill="#5E7D3E" />
            <path d="M -1.6 -9.4 Q 0 -11.6 1.6 -9.4 Z" fill={red} />
          </>
        ) : (
          <>
            {[-1, 1].map((k) => (
              <path key={k} d={`M 0 -2 C ${k * 4 * open} ${-10 - 2 * open} ${k * (9 * open + 2)} ${-12 * open - 2} ${k * (11 * open + 2)} ${-3 - 4 * open} C ${k * 8 * open} ${1} ${k * 3} 0 0 -2 Z`} fill={red} stroke={dk} strokeWidth={0.4} />
            ))}
            <path d={`M 0 -2 C -4 ${-12 * open - 4} 4 ${-12 * open - 4} 0 -2 Z`} fill={mix(red, '#ff6040', 0.25)} />
            <ellipse cx={0} cy={-3 - 3 * open} rx={2.2 * open + 0.6} ry={1.3} fill="#1a1412" />
          </>
        )}
      </g>
    </g>
  );
};

/* ---------- house ---------- */
const House: React.FC<{lk: Look; id: string; f: number}> = ({lk, id, f}) => {
  const winC = mix('#2a3040', '#FFC877', lk.win);
  return (
    <g>
      <defs>
        <linearGradient id={id + 'hw'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix('#E9E4DA', lk.amb, 0.55)} />
          <stop offset="1" stopColor={mix('#CFC6B8', lk.amb, 0.7)} />
        </linearGradient>
        <radialGradient id={id + 'bulbglow'} cx={BULB[0]} cy={BULB[1]} r={520} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFC066" stopOpacity={0.55 * lk.bulb} />
          <stop offset="0.35" stopColor="#FF9F40" stopOpacity={0.2 * lk.bulb} />
          <stop offset="1" stopColor="#FF9F40" stopOpacity={0} />
        </radialGradient>
      </defs>
      {/* chimney + roof */}
      <rect x={-330} y={-392} width={40} height={70} fill={mix('#D9D2C6', lk.amb, 0.6)} stroke="#2a2622" strokeWidth={1} />
      <path d="M -490 -322 L 372 -322 L 352 -346 L -470 -346 Z" fill={mix('#A9472E', lk.amb, 0.55)} stroke="#2a1410" strokeWidth={1} />
      {Array.from({length: 40}).map((_, i) => <path key={i} d={`M ${-482 + i * 21.4} -322 q 10 -8 20 0`} stroke="rgba(40,10,5,.55)" strokeWidth={1.4} fill="none" />)}
      <rect x={-460} y={-324} width={800} height={324} fill={`url(#${id}hw)`} stroke="#3a342c" strokeWidth={1} />
      {Array.from({length: 18}).map((_, i) => (
        <path key={i} d={`M ${-440 + rnd(i, 21) * 760} ${-300 + rnd(i, 22) * 280} q ${4 + rnd(i, 23) * 10} ${3} ${10 + rnd(i, 24) * 18} ${-2}`} stroke="rgba(120,105,85,.35)" strokeWidth={1} fill="none" />
      ))}
      <rect x={-460} y={-40} width={800} height={40} fill="rgba(90,110,140,.18)" />
      {/* window */}
      <rect x={-330} y={-250} width={190} height={150} fill={winC} stroke="#2d2a26" strokeWidth={2} />
      <path d="M -235 -250 L -235 -100 M -330 -175 L -140 -175" stroke="#e8e2d6" strokeWidth={5} />
      <path d="M -326 -246 Q -300 -200 -318 -104 L -326 -104 Z M -144 -246 Q -170 -200 -152 -104 L -144 -104 Z" fill="rgba(250,245,235,.55)" />
      <rect x={-376} y={-256} width={44} height={162} fill={mix('#2E6E9E', lk.amb, 0.5)} stroke="#1c2c3a" strokeWidth={1.2} />
      <rect x={-138} y={-256} width={44} height={162} fill={mix('#2E6E9E', lk.amb, 0.5)} stroke="#1c2c3a" strokeWidth={1.2} />
      {Array.from({length: 7}).map((_, i) => <path key={i} d={`M -372 ${-246 + i * 21} l 36 6 M -134 ${-246 + i * 21} l 36 6`} stroke="rgba(10,30,50,.45)" strokeWidth={1.2} />)}
      <rect x={-342} y={-100} width={214} height={22} fill={mix('#7A5235', lk.amb, 0.5)} stroke="#2a1a10" strokeWidth={1} />
      {Array.from({length: 9}).map((_, i) => (
        <g key={i}>
          <circle cx={-330 + i * 24} cy={-108 - rnd(i, 30) * 10} r={7 + rnd(i, 31) * 3} fill={mix('#3F6A35', lk.amb, 0.4)} />
          <circle cx={-326 + i * 24} cy={-116 - rnd(i, 32) * 12} r={4.4} fill={mix('#D0283A', lk.amb, 0.35)} />
        </g>
      ))}
      {/* door */}
      <rect x={164} y={-238} width={96} height={238} fill={mix('#2F6FA8', lk.amb, 0.5)} stroke="#132a40" strokeWidth={2} />
      {[[176, -226, 72, 96], [176, -116, 72, 100]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} fill="none" stroke="rgba(10,25,40,.55)" strokeWidth={2.4} />)}
      <circle cx={246} cy={-118} r={4.6} fill="#C9A14A" stroke="#5a4416" strokeWidth={0.8} />
      <rect x={152} y={-6} width={122} height={10} fill={mix('#bdb4a6', lk.amb, 0.6)} stroke="#4a4238" strokeWidth={1} />
      <rect x={110} y={-254} width={24} height={24} rx={2} fill="#2E6E9E" stroke="#e8e2d6" strokeWidth={2} />
      <text x={122} y={-236} fill="#F2EEE4" fontSize={16} fontFamily="OverpassMono" fontWeight={700} textAnchor="middle">7</text>
      {/* pergola + vine */}
      <rect x={110} y={-306} width={250} height={9} fill={mix('#5a3a22', lk.amb, 0.4)} stroke="#1a100a" strokeWidth={1} />
      {Array.from({length: 22 + Math.round(lk.leaves * 0)}).map((_, i) => {
        if (rnd(i, 40) > lk.leaves) return null;
        const x = 118 + rnd(i, 41) * 236, y = -300 + rnd(i, 42) * 22, r = rnd(i, 43) * 60;
        return <path key={i} d={`M ${x} ${y} c 5 -6 13 -4 13 2 c -2 6 -9 8 -13 -2 z`} fill={mix(mix('#4F7A33', '#B5832E', clamp(1 - lk.leaves * 1.2)), lk.amb, 0.35)} transform={`rotate(${r} ${x} ${y})`} />;
      })}
      {/* lamp */}
      <path d={`M ${BULB[0]} -306 L ${BULB[0]} ${BULB[1] - 12}`} stroke="#1c1c1c" strokeWidth={2} />
      <rect x={BULB[0] - 9} y={BULB[1] - 14} width={18} height={6} fill="#2a2620" />
      <circle cx={BULB[0]} cy={BULB[1]} r={9} fill={mix('#6a6458', '#FFF1C8', lk.bulb)} />
      <path d={`M ${BULB[0] - 3} ${BULB[1] + 1} q 3 -6 6 0`} stroke={lk.bulb > 0.3 ? '#FF9A30' : '#3a3530'} strokeWidth={1} fill="none" />
      <path d={`M ${BULB[0] - 10} ${BULB[1] - 8} L ${BULB[0] - 10} ${BULB[1] + 6} Q ${BULB[0]} ${BULB[1] + 16} ${BULB[0] + 10} ${BULB[1] + 6} L ${BULB[0] + 10} ${BULB[1] - 8} M ${BULB[0] - 10} ${BULB[1]} L ${BULB[0] + 10} ${BULB[1]} M ${BULB[0]} ${BULB[1] - 8} L ${BULB[0]} ${BULB[1] + 11}`} stroke="#1a1a1a" strokeWidth={1.4} fill="none" />
      <rect x={-1200} y={-1000} width={2600} height={1200} fill={`url(#${id}bulbglow)`} />
      <circle cx={BULB[0]} cy={BULB[1]} r={26} fill="#FFE3A0" opacity={0.35 * lk.bulb * (0.92 + 0.08 * Math.sin(f * 0.9))} />
    </g>
  );
};

/* ---------- lane, wall, crest ---------- */
const lanePts = (x0: number, x1: number, dy: number, step = 20) => {
  const pts: string[] = [];
  for (let x = x0; x <= x1; x += step) pts.push(`${x.toFixed(1)} ${(G(x) + dy).toFixed(1)}`);
  pts.push(`${x1.toFixed(1)} ${(G(x1) + dy).toFixed(1)}`);
  return pts;
};
export const wallPath = () => {
  const top = lanePts(WALL0, WALL1, -22 - WALLH);
  const bot = lanePts(WALL0, WALL1, -22).reverse();
  return `M ${top.join(' L ')} L ${bot.join(' L ')} Z`;
};
const WALLD = wallPath();

export const World: React.FC<{lk: Look; id: string; f: number; vx0: number; vx1: number; grey?: number; light?: React.ReactNode}> = ({lk, id, f, vx0, vx1, grey = 0, light}) => {
  const x0 = Math.max(-3000, vx0 - 60), x1 = Math.min(5200, vx1 + 60);
  const cobbles: React.ReactNode[] = [];
  for (let i = Math.floor(x0 / 19); i <= Math.ceil(x1 / 19); i++)
    for (let r = 0; r < 2; r++) {
      const x = i * 19 + (r ? 9.5 : 0) + (rnd(i, r) - 0.5) * 5, y = G(x) - 5 - r * 9 - rnd(i, r + 5) * 2;
      cobbles.push(<ellipse key={`${i}-${r}`} cx={x} cy={y} rx={8.4 - r} ry={3.6 - r * 0.6} fill={mix(mix('#7d7366', '#9a8f80', rnd(i, r + 9)), lk.amb, 0.55)} stroke="rgba(20,16,12,.55)" strokeWidth={0.8} />);
    }
  const ground = `M -3200 ${G(-3200)} L ${lanePts(-3200, CLIFF, 0, 25).join(' L ')} L ${CLIFF + 30} 1200 L -3200 1200 Z`;
  const crestPoppies: React.ReactNode[] = [];
  if (vx1 > 2200)
    for (let i = 0; i < 90; i++) {
      const x = 2240 + rnd(i, 50) * 680;
      if (x < x0 - 20 || x > x1 + 20) continue;
      crestPoppies.push(<Poppy key={i} x={x} y={G(x) - 2 - rnd(i, 51) * 14} h={22 + rnd(i, 52) * 30} open={clamp(lk.poppyOpen * 1.4 - rnd(i, 53) * 0.4)} lean={(rnd(i, 54) - 0.5) * 10} grey={grey} />);
    }
  return (
    <g>
      <defs>
        <linearGradient id={id + 'wall'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix('#ECE7DC', lk.wallTint, 0.6)} />
          <stop offset="1" stopColor={mix('#D4CBBD', lk.wallTint, 0.72)} />
        </linearGradient>
        <linearGradient id={id + 'sea'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={mix(lk.sea, '#ffffff', 0.15)} />
          <stop offset="1" stopColor={mix(lk.sea, '#000000', 0.45)} />
        </linearGradient>
      </defs>
      {/* sea and horizon (far right) */}
      {vx1 > 2100 && (
        <g>
          <rect x={2150} y={-760} width={3200} height={900} fill={`url(#${id}sea)`} />
          {Array.from({length: 30}).map((_, i) => (
            <path key={i} d={`M ${2300 + rnd(i, 60) * 2400} ${-750 + rnd(i, 61) * 110} l ${20 + rnd(i, 62) * 50} 0`} stroke={mix(lk.sea, '#ffffff', 0.35 + lk.sunA * 0.4)} strokeWidth={1.2} opacity={0.5} />
          ))}
        </g>
      )}
      {vx0 < -200 && <City g={lk.city} lit={lk.cityLit} f={f} />}
      <path d={ground} fill={mix('#3b352e', lk.amb, 0.5)} />
      <path d={`M ${lanePts(-3200, CLIFF, 0, 25).join(' L ')}`} fill="none" stroke={mix('#5e554a', lk.amb, 0.5)} strokeWidth={3} />
      {Array.from({length: 60}).map((_, i) => {
        const x = -600 + i * 60 + rnd(i, 70) * 30;
        if (x < x0 || x > x1) return null;
        return <rect key={i} x={x} y={G(x) + 14 + rnd(i, 71) * 40} width={26 + rnd(i, 72) * 20} height={12 + rnd(i, 73) * 8} rx={4} fill="rgba(0,0,0,.18)" />;
      })}
      {/* the white wall */}
      {vx1 > WALL0 - 50 && vx0 < WALL1 + 50 && (
        <g>
          <path d={WALLD} fill={`url(#${id}wall)`} stroke="#4a443a" strokeWidth={1.2} />
          {Array.from({length: 26}).map((_, i) => {
            const x = WALL0 + 40 + i * 72 + rnd(i, 80) * 30;
            if (x < x0 || x > x1) return null;
            const y = G(x) - 22 - 40 - rnd(i, 81) * 240;
            return <path key={i} d={`M ${x} ${y} l ${6 + rnd(i, 82) * 10} ${8 + rnd(i, 83) * 12} l ${-4} ${10 + rnd(i, 84) * 14}`} stroke="rgba(90,80,65,.35)" strokeWidth={0.9} fill="none" />;
          })}
          {light}
          <path d={`M ${lanePts(WALL0, WALL1, -22 - WALLH).join(' L ')}`} stroke={mix('#A65233', lk.amb, 0.5)} strokeWidth={11} fill="none" strokeLinejoin="round" />
          <path d={`M ${lanePts(WALL0, WALL1, -22 - WALLH - 4).join(' L ')}`} stroke="rgba(255,200,170,.28)" strokeWidth={2} fill="none" />
          {Array.from({length: 18}).map((_, i) => {
            const x = WALL0 + 70 + i * 108;
            if (x < x0 || x > x1) return null;
            const y = G(x) - 22 - WALLH - 6;
            return (
              <g key={i}>
                <path d={`M ${x - 9} ${y} L ${x + 9} ${y} L ${x + 7} ${y - 16} L ${x - 7} ${y - 16} Z`} fill={mix('#B5653E', lk.amb, 0.45)} stroke="#3a1a0e" strokeWidth={0.8} />
                {[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={x - 8 + k * 4 + rnd(i * 5 + k, 90) * 2} cy={y - 20 - rnd(i * 5 + k, 91) * 9} r={4 + rnd(i * 5 + k, 92) * 2} fill={mix(k % 2 ? '#3F6A35' : '#D0283A', lk.amb, 0.35)} />)}
              </g>
            );
          })}
        </g>
      )}
      {/* lane surface */}
      <path d={`M ${lanePts(x0, x1, -24).join(' L ')} L ${lanePts(x0, x1, 0).reverse().join(' L ')} Z`} fill={mix('#5d554b', lk.amb, 0.55)} />
      {cobbles}
      {/* crest edge + parapet */}
      {vx1 > 2700 && (
        <g>
          <path d={`M ${CLIFF - 70} ${-640} L ${CLIFF} ${-640} L ${CLIFF} ${-682} L ${CLIFF - 70} ${-682} Z`} fill={mix('#9c9284', lk.amb, 0.5)} stroke="#3a342c" strokeWidth={1} />
          {[0, 1, 2, 3].map((k) => <path key={k} d={`M ${CLIFF - 70 + k * 18} -682 l 0 42`} stroke="rgba(40,34,28,.5)" strokeWidth={0.8} />)}
        </g>
      )}
      {crestPoppies}
      {Array.from({length: 120}).map((_, i) => {
        const x = -600 + i * 32 + rnd(i, 100) * 20;
        if (x < x0 || x > x1 || (x > 150 && x < 360)) return null;
        const y = G(x) + 1;
        return <path key={i} d={`M ${x} ${y} q ${-3} ${-9} ${-6} ${-14} M ${x} ${y} q ${1} ${-10} ${2} ${-16} M ${x} ${y} q ${4} ${-8} ${8} ${-11}`} stroke={mix('#5f7a3a', lk.amb, 0.55)} strokeWidth={1.1} fill="none" />;
      })}
      {vx0 < 400 && <House lk={lk} id={id} f={f} />}
    </g>
  );
};

/* ---------- weather (panel space) ---------- */
export const Rain: React.FC<{f: number; a: number}> = ({f, a}) =>
  a <= 0.01 ? null : (
    <g opacity={a} stroke="#CFD8E6" strokeWidth={1.1}>
      {Array.from({length: 120}).map((_, i) => {
        const sp = 26 + rnd(i, 1) * 14, x = (rnd(i, 2) * (PW + 200) + f * 5) % (PW + 200) - 100, y = (rnd(i, 3) * PH + f * sp) % (PH + 60) - 30;
        return <path key={i} d={`M ${x} ${y} l -5 18`} opacity={0.25 + rnd(i, 4) * 0.35} />;
      })}
    </g>
  );
export const Snow: React.FC<{f: number; a: number}> = ({f, a}) =>
  a <= 0.01 ? null : (
    <g opacity={a} fill="#F4F7FB">
      {Array.from({length: 110}).map((_, i) => {
        const x = (rnd(i, 5) * PW + Math.sin(f * 0.05 + i) * 18 + f * 0.6) % PW, y = (rnd(i, 6) * PH + f * (1.6 + rnd(i, 7) * 1.6)) % PH;
        return <circle key={i} cx={x} cy={y} r={1.2 + rnd(i, 8) * 2.2} opacity={0.5 + rnd(i, 9) * 0.5} />;
      })}
    </g>
  );
export {lerp};
