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
