/* Postcard fronts for the countdown entries: the sell, drawn as original chromolithograph-style art
   (572 x 372 inside the white border). No real logos, no monarch's head, no real places' trademarks. */
import React from 'react';
import {C} from './kit';
import {Print} from './art';

const Title: React.FC<{x: number; y: number; text: string; size?: number; fill?: string; stroke?: string; anchor?: 'start' | 'middle' | 'end'}> =
  ({x, y, text, size = 44, fill = '#1E2B4A', stroke = '#FBF3DE', anchor = 'start'}) => (
  <text x={x} y={y} textAnchor={anchor} fontFamily="Script" fontSize={size} fill={fill} stroke={stroke} strokeWidth={5} paintOrder="stroke" strokeLinejoin="round">{text}</text>
);

/* #10 · "Long Summer Evenings": a promenade at golden hour */
export const SummerFront: React.FC = () => (
  <Print bg="#F6C57E">
    <defs>
      <linearGradient id="sum_sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#E9774A" /><stop offset="0.55" stopColor="#F7B567" /><stop offset="1" stopColor="#FFE2A0" />
      </linearGradient>
    </defs>
    <rect width={572} height={214} fill="url(#sum_sky)" />
    <circle cx={404} cy={196} r={74} fill="#FFF1C4" opacity={0.3} />
    <circle cx={404} cy={196} r={40} fill="#FFF3CC" />
    {/* headland */}
    <path d="M0 214 L0 178 C40 170 90 176 130 186 C170 194 210 200 250 214Z" fill="#8C5E84" opacity={0.85} />
    {/* sea + glitter */}
    <rect y={212} width={572} height={52} fill="#2E6B93" />
    {Array.from({length: 9}).map((_, i) => <rect key={i} x={404 - (60 - i * 5)} y={216 + i * 5} width={(60 - i * 5) * 2} height={2.2} fill="#FFE3A2" opacity={0.85 - i * 0.07} />)}
    {/* pier */}
    <rect x={452} y={226} width={120} height={6} fill="#3A2A3E" />
    {[460, 480, 500, 520, 540, 560].map((x) => <rect key={x} x={x} y={232} width={3} height={30} fill="#3A2A3E" />)}
    <rect x={506} y={204} width={44} height={22} fill="#3A2A3E" />
    <path d="M506 204 Q528 176 550 204Z" fill="#3A2A3E" />
    <rect x={526} y={176} width={3} height={10} fill="#3A2A3E" />
    {/* sand */}
    <rect y={262} width={572} height={44} fill="#E8C68C" />
    {/* beach huts */}
    {[['#C4122F', 22], ['#2E6F95', 70], ['#E2B33C', 118], ['#5C8A3C', 166], ['#C4122F', 214]].map(([col, x], i) => (
      <g key={i} transform={`translate(${x} 256)`}>
        <path d="M-2 14 L21 0 L44 14Z" fill="#F7F0E0" stroke="#1E2B4A" strokeWidth={1.6} />
        <rect x={0} y={14} width={42} height={34} fill="#F7F0E0" stroke="#1E2B4A" strokeWidth={1.6} />
        {[0, 1, 2, 3].map((k) => <rect key={k} x={2 + k * 10.5} y={16} width={5} height={30} fill={col as string} />)}
        <rect x={14} y={26} width={14} height={22} fill="#1E2B4A" opacity={0.85} />
      </g>
    ))}
    {/* strollers with long shadows */}
    <path d="M322 300 L250 306 L250 309 L324 304Z" fill="#7A5432" opacity={0.45} />
    <path d="M342 300 L268 308 L268 311 L344 304Z" fill="#7A5432" opacity={0.45} />
    <g fill="#2B2236"><circle cx={322} cy={270} r={5} /><rect x={318} y={275} width={8} height={18} rx={3} /><rect x={318} y={292} width={3} height={9} /><rect x={323} y={292} width={3} height={9} /></g>
    <g fill="#2B2236"><circle cx={342} cy={272} r={4.5} /><path d="M337 277 L347 277 L350 296 L334 296Z" /><rect x={339} y={296} width={2.6} height={6} /><rect x={343} y={296} width={2.6} height={6} /></g>
    {/* promenade + railing */}
    <rect y={306} width={572} height={66} fill="#EFE3C8" />
    <rect y={306} width={572} height={5} fill="#1E2B4A" />
    <rect y={324} width={572} height={2.4} fill="#1E2B4A" />
    {Array.from({length: 20}).map((_, i) => <rect key={i} x={i * 30 + 4} y={306} width={3} height={30} fill="#1E2B4A" />)}
    {/* deckchair */}
    <g transform="translate(470 330)">
      <path d="M0 40 L22 0 M40 40 L22 0 M6 30 L44 30" stroke="#6B4A2A" strokeWidth={3} />
      <path d="M10 4 L36 4 L44 30 L18 30Z" fill="#F7F0E0" />
      {[0, 1, 2].map((k) => <path key={k} d={`M${14 + k * 9} 4 L${18 + k * 9} 4 L${26 + k * 9} 30 L${22 + k * 9} 30Z`} fill={C.red} />)}
    </g>
    <path d="M512 368 L440 372 L520 372Z" fill="#7A5432" opacity={0.3} />
    <Title x={24} y={58} text="Long Summer Evenings" size={46} />
  </Print>
);

/* #9 · "Your Village Post Office": a cottage shop on a green, bunting, a red pillar box (no cypher) */
export const VillageFront: React.FC = () => (
  <Print bg="#CFE3F0">
    <defs>
      <linearGradient id="vil_sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8FBCE0" /><stop offset="1" stopColor="#E9F2F6" /></linearGradient>
    </defs>
    <rect width={572} height={240} fill="url(#vil_sky)" />
    {[[70, 40, 60], [200, 58, 44], [470, 34, 54]].map(([x, y, r], i) => <g key={i} fill="#FFFFFF" opacity={0.9}><circle cx={x} cy={y} r={r * 0.4} /><circle cx={x + r * 0.4} cy={y - 6} r={r * 0.5} /><circle cx={x + r * 0.9} cy={y} r={r * 0.38} /></g>)}
    <path d="M0 214 C80 176 160 182 250 204 C330 186 430 170 572 200 L572 260 L0 260Z" fill="#7FAE5A" />
    <path d="M480 196 L486 120 L492 196Z" fill="#6E7F8C" /><rect x={474} y={176} width={24} height={30} fill="#8A97A2" />
    <rect y={250} width={572} height={122} fill="#8DBB62" />
    {/* the shop */}
    <path d="M120 128 L260 70 L400 128Z" fill="#4A5462" stroke="#1E2B4A" strokeWidth={2} />
    <rect x={330} y={70} width={22} height={40} fill="#8A5A3C" stroke="#1E2B4A" strokeWidth={2} />
    <rect x={128} y={126} width={264} height={150} fill="#F4E8CC" stroke="#1E2B4A" strokeWidth={2} />
    {[0, 1, 2].map((k) => <rect key={k} x={150 + k * 82} y={140} width={56} height={44} fill="#9CC3DD" stroke="#1E2B4A" strokeWidth={2} />)}
    <rect x={142} y={196} width={236} height={24} fill="#1F5A3A" />
    <text x={260} y={213} textAnchor="middle" fontFamily="Sans" fontWeight={700} fontSize={13} letterSpacing="2" fill="#F4E8CC">VILLAGE STORES &amp; POST</text>
    <path d="M146 232 L226 232 L234 272 L138 272Z" fill="#CFE3EE" stroke="#1E2B4A" strokeWidth={2} />
    {[0, 1, 2, 3].map((k) => <circle key={k} cx={158 + k * 20} cy={262} r={6} fill={['#E2B33C', '#C4122F', '#5C8A3C', '#E58A3A'][k]} />)}
    <rect x={292} y={226} width={46} height={50} fill="#1F5A3A" stroke="#1E2B4A" strokeWidth={2} /><circle cx={330} cy={252} r={2.5} fill="#E9C46A" />
    {/* bunting along the eaves */}
    <path d="M128 128 Q260 146 392 128" fill="none" stroke="#1E2B4A" strokeWidth={1.4} />
    {Array.from({length: 11}).map((_, k) => { const x = 136 + k * 24, y = 129 + Math.sin((k / 10) * Math.PI) * 15; return <path key={k} d={`M${x} ${y} L${x + 16} ${y} L${x + 8} ${y + 14}Z`} fill={[C.red, '#F7F0E0', '#2E6F95'][k % 3]} />; })}
    {/* pillar box */}
    <g transform="translate(452 232)"><rect x={-16} y={0} width={32} height={58} fill={C.red} stroke="#3B0610" strokeWidth={2} /><path d="M-18 2 Q0 -20 18 2Z" fill={C.red} stroke="#3B0610" strokeWidth={2} /><rect x={-10} y={10} width={20} height={4} fill="#3B0610" /><rect x={-20} y={56} width={40} height={6} fill="#3B0610" /></g>
    {/* bicycle */}
    <g transform="translate(64 262)" stroke="#1E2B4A" strokeWidth={2.4} fill="none"><circle cx={0} cy={0} r={13} /><circle cx={42} cy={0} r={13} /><path d="M0 0 L16 -20 L36 -20 L42 0 M16 -20 L22 0 L0 0 M36 -20 L34 -28" /><rect x={30} y={-36} width={14} height={9} fill="#C9A877" /></g>
    <path d="M0 300 C120 290 240 306 360 296 C440 290 520 300 572 296 L572 372 L0 372Z" fill="#E8DFC7" />
    <Title x={286} y={346} text="Your Village Post Office" size={42} anchor="middle" />
  </Print>
);

/* #8 · "Hard Work Pays": the Victorian emblem of industry, a straw skep in a sunlit cottage garden */
const Skep: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-74 0 C-80 -62 -46 -104 0 -106 C46 -104 80 -62 74 0Z" fill="#D9A441" stroke="#5A3B0E" strokeWidth={3} />
    {[-92, -78, -62, -46, -30, -14].map((yy, k) => {
      const hw = 74 * Math.sqrt(Math.max(0, 1 - Math.pow((yy + 4) / 108, 2)));
      return <path key={k} d={`M${-hw} ${yy} Q0 ${yy + 9} ${hw} ${yy}`} fill="none" stroke="#9C6A1E" strokeWidth={3} />;
    })}
    <path d="M-38 -100 Q0 -112 38 -100" fill="none" stroke="#F4D58A" strokeWidth={3} opacity={0.8} />
    <path d="M-60 -40 Q-66 -70 -40 -92" fill="none" stroke="#F7E2A6" strokeWidth={4} opacity={0.6} strokeLinecap="round" />
    <path d="M-14 0 Q0 -18 14 0Z" fill="#2A1A08" />
  </g>
);
const Bee: React.FC<{x: number; y: number; r?: number}> = ({x, y, r = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${r})`}>
    <ellipse cx={-2} cy={-6} rx={5} ry={7} fill="#FFFFFF" opacity={0.75} stroke="#1E2B4A" strokeWidth={0.8} transform="rotate(-25)" />
    <ellipse cx={3} cy={-6} rx={5} ry={7} fill="#FFFFFF" opacity={0.75} stroke="#1E2B4A" strokeWidth={0.8} transform="rotate(25)" />
    <ellipse cx={0} cy={0} rx={7} ry={4.6} fill="#E8B53A" stroke="#1E2B4A" strokeWidth={1.2} />
    <path d="M-2 -4.2 V4.2 M2.4 -4 V4" stroke="#1E2B4A" strokeWidth={1.8} />
  </g>
);
const Hollyhock: React.FC<{x: number; y: number; h: number; c: string}> = ({x, y, h, c}) => (
  <g>
    <path d={`M${x} ${y} L${x + 2} ${y - h}`} stroke="#3F6B34" strokeWidth={3} />
    {Array.from({length: Math.floor(h / 16)}).map((_, k) => {
      const yy = y - 18 - k * 16, r = 9 - k * 0.5;
      return <g key={k}><circle cx={x + (k % 2 ? 7 : -7)} cy={yy} r={r} fill={c} stroke="#5A1A2A" strokeWidth={1} /><circle cx={x + (k % 2 ? 7 : -7)} cy={yy} r={2.4} fill="#F7E2A6" /></g>;
    })}
    {[0.2, 0.5].map((k) => <path key={k} d={`M${x} ${y - h * k} q-16 -4 -20 -14 q14 0 20 14Z`} fill="#4F7F3E" />)}
  </g>
);
export const WorkFront: React.FC = () => (
  <Print bg="#F6D58C">
    <defs>
      <linearGradient id="hw_sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F0A04B" /><stop offset="0.6" stopColor="#F8CF7C" /><stop offset="1" stopColor="#FFEFC2" /></linearGradient>
    </defs>
    <rect width={572} height={236} fill="url(#hw_sky)" />
    {/* sunburst behind the hill */}
    {Array.from({length: 18}).map((_, k) => {
      const a0 = Math.PI + (k / 18) * Math.PI, a1 = a0 + Math.PI / 36, R = 420;
      return <path key={k} d={`M400 214 L${400 + R * Math.cos(a0)} ${214 + R * Math.sin(a0)} L${400 + R * Math.cos(a1)} ${214 + R * Math.sin(a1)}Z`} fill="#FFF3CC" opacity={0.35} />;
    })}
    <circle cx={400} cy={214} r={52} fill="#FFF6D6" />
    <circle cx={400} cy={214} r={36} fill="#FFFBEA" />
    {/* hills, hedgerow, cottage */}
    <path d="M0 196 C90 170 170 176 250 198 C330 178 460 168 572 190 L572 260 L0 260Z" fill="#8DB25C" />
    <path d="M0 222 C120 206 250 214 572 206 L572 260 L0 260Z" fill="#6E9A48" />
    <g transform="translate(476 196)"><path d="M-30 0 L0 -26 L30 0Z" fill="#8A3B2A" stroke="#1E2B4A" strokeWidth={1.6} /><rect x={-26} y={0} width={52} height={30} fill="#F4E8CC" stroke="#1E2B4A" strokeWidth={1.6} /><rect x={-6} y={12} width={12} height={18} fill="#2E6F95" /><rect x={-20} y={6} width={9} height={9} fill="#F2B25C" /><rect x={11} y={6} width={9} height={9} fill="#F2B25C" /></g>
    {/* garden: picket fence, flowers, the bench and the skep */}
    <rect y={256} width={572} height={116} fill="#7FA94F" />
    {Array.from({length: 24}).map((_, k) => <path key={k} d={`M${k * 24 + 4} 284 v-34 l6 -8 l6 8 v34Z`} fill="#FBF3DE" stroke="#1E2B4A" strokeWidth={1.2} />)}
    <rect y={256} width={572} height={5} fill="#FBF3DE" stroke="#1E2B4A" strokeWidth={1} />
    <rect y={272} width={572} height={5} fill="#FBF3DE" stroke="#1E2B4A" strokeWidth={1} />
    <Hollyhock x={40} y={300} h={150} c="#D9455F" />
    <Hollyhock x={74} y={306} h={120} c="#F2A0B8" />
    <Hollyhock x={524} y={304} h={140} c="#C4122F" />
    <Hollyhock x={550} y={310} h={110} c="#F2A0B8" />
    <rect x={186} y={262} width={200} height={14} rx={3} fill="#8A5A30" stroke="#3A2410" strokeWidth={2} />
    <rect x={200} y={276} width={12} height={34} fill="#6B4422" /><rect x={360} y={276} width={12} height={34} fill="#6B4422" />
    <Skep x={286} y={262} s={1.02} />
    <g transform="translate(372 248)"><path d="M-14 0 C-16 -22 16 -22 14 0Z" fill="#F2C14E" stroke="#5A3B0E" strokeWidth={2} /><rect x={-16} y={-24} width={32} height={6} rx={2} fill="#F7F0E0" stroke="#5A3B0E" strokeWidth={1.5} /></g>
    {/* bees on their dotted rounds */}
    <path d="M300 176 C340 120 420 150 410 200 M260 190 C220 140 160 170 170 214 M330 236 C380 236 400 262 380 280" fill="none" stroke="#1E2B4A" strokeWidth={1.4} strokeDasharray="2 6" strokeLinecap="round" opacity={0.7} />
    <Bee x={350} y={128} r={20} /><Bee x={176} y={174} r={-30} /><Bee x={410} y={196} r={60} /><Bee x={232} y={146} r={-10} /><Bee x={384} y={276} r={140} />
    {/* motto ribbon */}
    <path d="M70 318 L40 340 L72 354 L60 372 L130 352Z" fill="#9E1B2E" stroke="#1E2B4A" strokeWidth={2} />
    <path d="M502 318 L532 340 L500 354 L512 372 L442 352Z" fill="#9E1B2E" stroke="#1E2B4A" strokeWidth={2} />
    <path d="M86 304 Q286 286 486 304 L486 352 Q286 334 86 352Z" fill="#C4122F" stroke="#1E2B4A" strokeWidth={2.4} />
    <text x={286} y={338} textAnchor="middle" fontFamily="Script" fontSize={44} fill="#FBF3DE" stroke="#5A0A16" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">Hard Work Pays</text>
  </Print>
);

/* #7 · "A Land of Plenty": a harvest-festival horn of plenty over patchwork fields */
const Apple: React.FC<{x: number; y: number; r?: number; c?: string}> = ({x, y, r = 22, c = '#C4122F'}) => (
  <g transform={`translate(${x} ${y})`}>
    <path d={`M0 ${-r * 0.72} C${r * 0.9} ${-r * 1.18} ${r * 1.28} ${-r * 0.1} ${r * 0.86} ${r * 0.62} C${r * 0.55} ${r * 1.08} ${r * 0.14} ${r * 0.98} 0 ${r * 0.86} C${-r * 0.14} ${r * 0.98} ${-r * 0.55} ${r * 1.08} ${-r * 0.86} ${r * 0.62} C${-r * 1.28} ${-r * 0.1} ${-r * 0.9} ${-r * 1.18} 0 ${-r * 0.72}Z`} fill={c} stroke="#1E2B4A" strokeWidth={1.8} />
    <path d={`M${-r * 0.5} ${-r * 0.2} q${r * 0.1} ${-r * 0.4} ${r * 0.42} ${-r * 0.42}`} fill="none" stroke="#FFF3DA" strokeWidth={r * 0.16} strokeLinecap="round" opacity={0.75} />
    <path d={`M0 ${-r * 0.7} q${r * 0.08} ${-r * 0.36} ${r * 0.24} ${-r * 0.5}`} fill="none" stroke="#4A2E16" strokeWidth={2.2} strokeLinecap="round" />
    <path d={`M${r * 0.12} ${-r * 0.98} c${r * 0.3} ${-r * 0.3} ${r * 0.74} ${-r * 0.2} ${r * 0.8} ${-r * 0.02} c${-r * 0.3} ${r * 0.2} ${-r * 0.62} ${r * 0.2} ${-r * 0.8} ${r * 0.02}Z`} fill="#5E8C3A" stroke="#1E2B4A" strokeWidth={1.2} />
  </g>
);
const Pear: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M0 -34 C10 -34 12 -20 14 -10 C26 0 28 26 0 30 C-28 26 -26 0 -14 -10 C-12 -20 -10 -34 0 -34Z" fill="#C9C24A" stroke="#1E2B4A" strokeWidth={1.8} />
    <path d="M-12 4 q2 -10 10 -12" fill="none" stroke="#FFF7C8" strokeWidth={4} strokeLinecap="round" opacity={0.7} />
    <path d="M0 -33 q2 -8 6 -12" fill="none" stroke="#4A2E16" strokeWidth={2.2} strokeLinecap="round" />
  </g>
);
const Grapes: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[[0, 0], [-12, -2], [12, -2], [-6, 11], [6, 11], [0, 22], [-18, -12], [18, -12], [-6, -12], [6, -12], [0, -22], [-12, 22], [12, 22], [-6, 33], [6, 33], [0, 44]].map(([gx, gy], i) => (
      <circle key={i} cx={gx} cy={gy} r={7.4} fill={i % 3 ? '#5B2C6F' : '#6E3A86'} stroke="#1E2B4A" strokeWidth={1.2} />
    ))}
    <path d="M0 -26 q-2 -12 8 -18" fill="none" stroke="#4A2E16" strokeWidth={2.4} strokeLinecap="round" />
    <path d="M6 -40 c14 -10 30 -2 30 10 c-14 4 -26 0 -30 -10Z" fill="#5E8C3A" stroke="#1E2B4A" strokeWidth={1.2} />
  </g>
);
const Wheat: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M0 0 L0 -70" stroke="#B8862E" strokeWidth={2.4} />
    {Array.from({length: 7}).map((_, k) => (
      <g key={k}>
        <ellipse cx={-5} cy={-62 + k * 8} rx={4} ry={7} transform={`rotate(-24 -5 ${-62 + k * 8})`} fill="#E8B84A" stroke="#7A5418" strokeWidth={1} />
        <ellipse cx={5} cy={-58 + k * 8} rx={4} ry={7} transform={`rotate(24 5 ${-58 + k * 8})`} fill="#E8B84A" stroke="#7A5418" strokeWidth={1} />
      </g>
    ))}
    <ellipse cx={0} cy={-72} rx={3.6} ry={7} fill="#E8B84A" stroke="#7A5418" strokeWidth={1} />
  </g>
);
export const PlentyFront: React.FC = () => (
  <Print bg="#F4DFA8">
    <defs>
      <linearGradient id="lp_sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F3B866" /><stop offset="0.55" stopColor="#F9DA9A" /><stop offset="1" stopColor="#FFF1CF" /></linearGradient>
      <clipPath id="lp_horn"><path d="M96 70 C70 92 78 132 110 150 C150 176 196 200 236 232 C262 252 286 268 312 276 C330 250 336 214 326 184 C296 182 262 170 228 150 C184 124 150 96 134 70 C126 56 108 58 96 70Z" /></clipPath>
    </defs>
    <rect width={572} height={240} fill="url(#lp_sky)" />
    {/* harvest sun with soft rays */}
    {Array.from({length: 16}).map((_, k) => {
      const a0 = Math.PI + (k / 16) * Math.PI, a1 = a0 + Math.PI / 32, R = 400;
      return <path key={k} d={`M470 186 L${470 + R * Math.cos(a0)} ${186 + R * Math.sin(a0)} L${470 + R * Math.cos(a1)} ${186 + R * Math.sin(a1)}Z`} fill="#FFF4D0" opacity={0.32} />;
    })}
    <circle cx={470} cy={186} r={44} fill="#FFF3CF" />
    {/* patchwork fields, hedgerows, a spire */}
    <path d="M0 176 C100 160 200 168 300 182 C380 168 480 162 572 172 L572 372 L0 372Z" fill="#B9C46A" />
    <path d="M0 200 L180 186 L260 214 L0 236Z" fill="#E1C25A" /><path d="M260 214 L420 190 L572 200 L572 230 L330 240Z" fill="#8FB25C" />
    <path d="M0 236 L330 240 L572 230 L572 270 L0 280Z" fill="#D9A94A" />
    {Array.from({length: 22}).map((_, k) => <path key={k} d={`M${k * 27} ${262 - (k % 3) * 2} l9 -16 l9 16`} fill="none" stroke="#B3822E" strokeWidth={1.4} opacity={0.6} />)}
    <path d="M0 200 L180 186 L260 214 L420 190 L572 200 M0 236 L330 240 L572 230" fill="none" stroke="#5E7A34" strokeWidth={4} strokeLinecap="round" />
    <g transform="translate(404 168)"><path d="M-14 10 L-14 -14 L0 -48 L14 -14 L14 10Z" fill="#E9DEC4" stroke="#1E2B4A" strokeWidth={1.6} /><rect x={-24} y={0} width={60} height={14} fill="#E9DEC4" stroke="#1E2B4A" strokeWidth={1.6} /><rect x={-4} y={-10} width={8} height={10} fill="#1E2B4A" /></g>
    <Wheat x={36} y={300} s={1.25} rot={-10} /><Wheat x={52} y={302} s={1.1} rot={4} /><Wheat x={22} y={304} s={1} rot={-22} />
    <Wheat x={540} y={300} s={1.25} rot={10} /><Wheat x={524} y={302} s={1.1} rot={-4} /><Wheat x={552} y={304} s={1} rot={22} />
    {/* the wicker horn: a fat curl with its mouth to the right, spilling the harvest */}
    <g transform="translate(14 -6)">
      <defs><clipPath id="lp_horn2"><path d="M70 96 C60 70 84 50 104 62 C120 72 112 92 100 92 C150 118 214 128 268 140 C298 146 318 160 322 176 C330 214 326 262 304 300 C276 296 236 282 196 256 C150 226 104 184 82 140 C74 124 70 110 70 96Z" /></clipPath></defs>
      <path d="M70 96 C60 70 84 50 104 62 C120 72 112 92 100 92 C150 118 214 128 268 140 C298 146 318 160 322 176 C330 214 326 262 304 300 C276 296 236 282 196 256 C150 226 104 184 82 140 C74 124 70 110 70 96Z" fill="#C98E46" stroke="#1E2B4A" strokeWidth={2.4} />
      <g clipPath="url(#lp_horn2)">
        {Array.from({length: 34}).map((_, k) => <path key={`a${k}`} d={`M${20 + k * 11} 40 l-110 300`} stroke="#9A6224" strokeWidth={3.2} opacity={0.5} />)}
        {Array.from({length: 34}).map((_, k) => <path key={`b${k}`} d={`M${-90 + k * 11} 40 l110 300`} stroke="#EBBE7E" strokeWidth={2} opacity={0.45} />)}
        {[0.2, 0.38, 0.56, 0.74, 0.9].map((u, k) => <path key={`r${k}`} d={`M${84 + u * 236} ${96 + u * 70} q${-4 - u * 30} ${40 + u * 50} ${-10 - u * 40} ${70 + u * 70}`} fill="none" stroke="#6E3E14" strokeWidth={3} opacity={0.55} />)}
        <path d="M70 96 C110 180 190 250 304 300 L340 300 L340 60 L60 60Z" fill="#000" opacity={0.12} />
      </g>
      <ellipse cx={314} cy={238} rx={30} ry={66} transform="rotate(-6 314 238)" fill="#5A3210" stroke="#1E2B4A" strokeWidth={2.4} />
    </g>
    {/* the plenty, back to front */}
    <Wheat x={300} y={196} s={1.5} rot={38} /><Wheat x={312} y={204} s={1.4} rot={56} /><Wheat x={292} y={206} s={1.3} rot={20} />
    <g transform="translate(468 214)"><ellipse cx={0} cy={0} rx={50} ry={36} fill="#E8892E" stroke="#1E2B4A" strokeWidth={2} />{[-30, -12, 12, 30].map((x) => <path key={x} d={`M${x} -34 Q${x * 1.25} 0 ${x} 34`} fill="none" stroke="#B65E1A" strokeWidth={2} />)}<path d="M-2 -36 q2 -10 10 -14" stroke="#4E6A2A" strokeWidth={4} strokeLinecap="round" fill="none" /></g>
    <g transform="translate(404 278)"><ellipse cx={0} cy={0} rx={70} ry={22} transform="rotate(-6)" fill="#6E9A48" stroke="#1E2B4A" strokeWidth={2} />{[0, 1, 2, 3, 4].map((k) => <path key={k} d={`M${-52 + k * 24} ${-6 + k * -1} q14 6 24 4`} fill="none" stroke="#3E6A2A" strokeWidth={3} opacity={0.7} />)}</g>
    <g transform="translate(516 276)"><ellipse cx={0} cy={0} rx={44} ry={26} fill="#D9A05A" stroke="#1E2B4A" strokeWidth={2} /><ellipse cx={0} cy={-26} rx={26} ry={17} fill="#E2AE68" stroke="#1E2B4A" strokeWidth={2} /><path d="M-26 -4 q26 10 52 0 M-14 -30 q14 6 28 0" fill="none" stroke="#9A6224" strokeWidth={2} /></g>
    <g transform="translate(456 300)"><path d="M-36 8 L-36 -10 L30 -24 L30 -6Z" fill="#F6D778" stroke="#1E2B4A" strokeWidth={1.8} /><path d="M-36 -10 L30 -24 L42 -16 L-24 -2Z" fill="#FBE79C" stroke="#1E2B4A" strokeWidth={1.8} />{[[-20, -4], [4, -10], [18, -14]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={3} fill="#E3B84A" />)}</g>
    <Grapes x={352} y={176} s={1.35} />
    <Apple x={392} y={226} r={27} /><Apple x={432} y={196} r={22} c="#8FB23C" /><Apple x={354} y={258} r={25} c="#D9455F" />
    <Apple x={424} y={250} r={21} c="#C4122F" /><Apple x={300} y={292} r={20} c="#8FB23C" />
    <Pear x={470} y={262} s={1.05} rot={16} /><Pear x={330} y={232} s={0.95} rot={-24} />
    {[[372, 300], [386, 292], [360, 296]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r={9} fill="#5B2C6F" stroke="#1E2B4A" strokeWidth={1.3} />)}
    {[0, 1, 2].map((k) => <g key={k} transform={`translate(${520 + k * 14} ${236 - k * 4}) rotate(${-70 + k * 16})`}><path d="M0 0 L7 -52 L14 0Z" fill="#E8782A" stroke="#1E2B4A" strokeWidth={1.4} /><path d="M7 -52 l-9 -13 M7 -52 l2 -15 M7 -52 l10 -12" stroke="#4E8A2E" strokeWidth={2.6} strokeLinecap="round" /></g>)}
    {/* motto ribbon */}
    <path d="M70 318 L40 340 L72 354 L60 372 L130 352Z" fill="#2E5A30" stroke="#1E2B4A" strokeWidth={2} />
    <path d="M502 318 L532 340 L500 354 L512 372 L442 352Z" fill="#2E5A30" stroke="#1E2B4A" strokeWidth={2} />
    <path d="M86 304 Q286 286 486 304 L486 352 Q286 334 86 352Z" fill="#3E7A3E" stroke="#1E2B4A" strokeWidth={2.4} />
    <text x={286} y={338} textAnchor="middle" fontFamily="Script" fontSize={44} fill="#FBF3DE" stroke="#163A1C" strokeWidth={4} paintOrder="stroke" strokeLinejoin="round">A Land of Plenty</text>
  </Print>
);
