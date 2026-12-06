/* Flat "explainer" engine for the second half of the film (from 7B on). Owner's call: no more toy-theatre 3D. This is the
   GTA long-form overlay formula (floating cards with a slight 3D tilt, pills on the spoken nouns, animated numbers,
   highlighter sweeps, rubber stamps, 1–3-word captions) dressed in the film's postcard palette and type. */
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, E, seg, clamp, lerp, rnd, W, H, VO, count, fmt, tex} from './kit';
import {vf} from './timeline';
import type {Shot} from './film';
import {Postcard, PC_W, PC_H} from './postal';
import {EntryBack} from './entry';
import {QUIET} from './mail';

export const HUE: Record<string, [string, string]> = {
  7: ['#3E4E44', '#0E1416'], 6: ['#2D5C73', '#0A1522'], 5: ['#6E4C30', '#150E0F'], 4: ['#3B4838', '#0B0F0B'],
  3: ['#7C4C2A', '#18110F'], 2: ['#6C4519', '#110B07'], 1: ['#27314B', '#06080E'], O: ['#B9824C', '#161826'],
};
const enter = (g: number, t0: number) => seg(g, t0, t0 + 10, E.out);

/** background: entry hue, faint ruled paper lines, slow dust, big faded entry number */
const Bg: React.FC<{k: string; g: number}> = ({k, g}) => {
  const [a, b] = HUE[k];
  return (
    <AbsoluteFill style={{background: `radial-gradient(ellipse 90% 80% at 50% 18%, ${a} 0%, ${b} 78%)`}}>
      <AbsoluteFill style={{backgroundImage: 'repeating-linear-gradient(0deg, rgba(255,255,255,.035) 0 1px, transparent 1px 54px)', transform: `translateY(${(g * 0.25) % 54}px)`}} />
      {k !== 'O' && <div style={{position: 'absolute', right: -40, top: -120, fontFamily: 'CaslonD', fontSize: 760, lineHeight: 1, color: 'rgba(255,255,255,.045)'}}>{k}</div>}
      {Array.from({length: 26}).map((_, i) => {
        const x = (rnd(i, 3) * W + g * (0.2 + rnd(i, 4) * 0.5)) % W, y = (rnd(i, 5) * H - g * (0.15 + rnd(i, 6) * 0.3) + H * 4) % H;
        return <div key={i} style={{position: 'absolute', left: x, top: y, width: 3 + rnd(i, 7) * 4, height: 3 + rnd(i, 7) * 4, borderRadius: 9, background: 'rgba(255,240,215,.22)', filter: 'blur(1px)'}} />;
      })}
    </AbsoluteFill>
  );
};

/** floating element: springs up out of a blur, tilts slightly in 3D, breathes; fades at t1 */
export const Pop: React.FC<{g: number; t0: number; t1?: number; x: number; y: number; tilt?: number; children: React.ReactNode; z?: number; from?: 'up' | 'left' | 'right' | 'drop'}> = ({g, t0, t1, x, y, tilt = -6, children, z = 0, from = 'up'}) => {
  if (g < t0 - 1) return null;
  const s = g - t0, k = s < 0 ? 0 : 1 - Math.exp(-s / 4.2) * Math.cos(s / 3.4);
  const out = t1 !== undefined ? seg(g, t1 - 8, t1) : 0;
  const o = clamp(s / 6) * (1 - out);
  if (o <= 0) return null;
  const off = (1 - k) * 70, dx = from === 'left' ? -off : from === 'right' ? off : 0, dy = from === 'up' ? off : from === 'drop' ? -off * 1.4 : 0;
  const fl = Math.sin((g + x) * 0.035) * 6;
  return (
    <div style={{position: 'absolute', left: x, top: y, zIndex: z, opacity: o, filter: s < 8 ? `blur(${(1 - clamp(s / 8)) * 10}px)` : undefined,
      transform: `perspective(1400px) translate(${dx}px, ${dy + fl - out * 30}px) rotateY(${tilt + Math.sin(g * 0.02 + x) * 1.5}deg) scale(${0.9 + 0.1 * clamp(k)})`, transformOrigin: '0 0'}}>
      {children}
    </div>
  );
};
export const Card: React.FC<{w: number; children: React.ReactNode; pad?: number; dark?: boolean; style?: React.CSSProperties}> = ({w, children, pad = 34, dark, style}) => (
  <div style={{width: w, padding: pad, borderRadius: 16, background: dark ? 'rgba(14,18,28,.86)' : C.ivory, color: dark ? C.ivory : C.ink, border: dark ? '2px solid rgba(255,255,255,.18)' : '3px solid #FFFFFF',
    boxShadow: '0 30px 60px rgba(0,0,0,.45), 0 6px 14px rgba(0,0,0,.3)', backgroundImage: dark ? undefined : `url(${tex('paper.png')})`, backgroundSize: '600px', backgroundBlendMode: 'multiply', ...style}}>{children}</div>
);
export const Kick: React.FC<{children: React.ReactNode; color?: string}> = ({children, color = C.red}) => <div style={{fontFamily: 'Sans', fontWeight: 700, fontSize: 22, letterSpacing: '0.2em', textTransform: 'uppercase', color, marginBottom: 12}}>{children}</div>;
export const Head: React.FC<{children: React.ReactNode; size?: number; color?: string}> = ({children, size = 64, color}) => <div style={{fontFamily: 'CaslonD', fontSize: size, lineHeight: 1.06, color}}>{children}</div>;
export const Note: React.FC<{children: React.ReactNode; color?: string}> = ({children, color = 'rgba(28,34,48,.62)'}) => <div style={{fontFamily: 'Sans', fontSize: 17, letterSpacing: '0.1em', textTransform: 'uppercase', color, marginTop: 16}}>{children}</div>;
/** animated number */
export const Num: React.FC<{g: number; t0: number; to: number; dec?: number; pre?: string; suf?: string; size?: number; color?: string; dur?: number}> = ({g, t0, to, dec = 0, pre = '', suf = '', size = 150, color = C.red, dur = 34}) => {
  const v = lerp(0, to, seg(g, t0, t0 + dur, E.out5));
  return <div style={{fontFamily: 'CaslonD', fontSize: size, lineHeight: 1, color, fontVariantNumeric: 'tabular-nums'}}>{pre}{dec ? v.toFixed(dec) : fmt(Math.round(v))}{suf}</div>;
};
/** highlighter sweep behind words */
export const Hi: React.FC<{g: number; t0: number; children: React.ReactNode; color?: string}> = ({g, t0, children, color = 'rgba(242,163,58,.75)'}) => {
  const p = seg(g, t0, t0 + 12, E.out);
  return <span style={{backgroundImage: `linear-gradient(${color}, ${color})`, backgroundRepeat: 'no-repeat', backgroundSize: `${p * 100}% 42%`, backgroundPosition: '0 88%', padding: '0 4px'}}>{children}</span>;
};
export const Pill: React.FC<{g: number; t0: number; text: string; v?: 'dark' | 'red' | 'cream'; strike?: number; size?: number}> = ({g, t0, text, v = 'dark', strike, size = 30}) => {
  const k = enter(g, t0); if (g < t0) return null;
  const bg = v === 'red' ? C.red : v === 'cream' ? C.ivory : 'rgba(10,14,22,.82)', fg = v === 'cream' ? C.ink : C.ivory;
  const st = strike !== undefined ? seg(g, strike, strike + 8, E.out) : 0;
  return (
    <div style={{display: 'inline-flex', alignItems: 'center', gap: 12, margin: '0 14px 16px 0', padding: '12px 24px', borderRadius: 999, background: bg, color: fg, border: '2px solid rgba(255,255,255,.22)',
      fontFamily: 'Sans', fontWeight: 700, fontSize: size, letterSpacing: '0.04em', textTransform: 'uppercase', boxShadow: '0 10px 24px rgba(0,0,0,.35)', position: 'relative',
      opacity: k, transform: `translateY(${(1 - k) * 26}px) scale(${0.85 + 0.15 * k})`}}>
      <span style={{width: 12, height: 12, borderRadius: 9, background: v === 'red' ? C.ivory : C.amber}} />{text}
      {st > 0 && <div style={{position: 'absolute', left: 16, top: '50%', height: 5, width: `calc(${st * 100}% - 32px)`, background: C.red, borderRadius: 3}} />}
    </div>
  );
};
export const Rubber: React.FC<{g: number; t0: number; text: string; x: number; y: number; rot?: number; size?: number; color?: string}> = ({g, t0, text, x, y, rot = -8, size = 64, color = C.red}) => {
  if (g < t0) return null; const k = seg(g, t0, t0 + 6, E.out);
  return <div style={{position: 'absolute', left: x, top: y, transform: `rotate(${rot}deg) scale(${lerp(1.8, 1, k)})`, opacity: k * 0.92, border: `6px solid ${color}`, borderRadius: 10, padding: '6px 22px',
    fontFamily: 'Sans', fontWeight: 700, fontSize: size, letterSpacing: '0.08em', color, mixBlendMode: 'multiply', whiteSpace: 'nowrap'}}>{text}</div>;
};
export const Line: React.FC<{text: string; op?: number}> = ({text, op = 1}) => (
  <div style={{position: 'absolute', left: 64, top: 1028, fontFamily: 'Sans', fontSize: 17, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'rgba(245,240,230,.72)', opacity: op}}>Source: {text}</div>
);

/* ---------- captions: 1–3 words, hard swap on the spoken word, one amber key word ---------- */
const FIX: Record<string, string> = {trustle: 'Trussell', awab: 'Awaab', ishaq: 'Ishak', mold: 'mould', renterears: 'rent arrears', nhs: 'NHS', uk: 'UK', gp: 'GP', britain: 'Britain', british: 'British',
  london: 'London', england: 'England', rochdale: 'Rochdale', joyce: 'Joyce', vincent: 'Vincent', ireland: 'Ireland', samaritans: 'Samaritans', december: 'December', january: 'January', neighbors: 'neighbours', "neighbor's": "neighbour's", gray: 'grey', i: 'I', "i'm": "I'm", "i'll": "I'll", weight: 'wait', dampened: 'damp and', too: 'two', "wahb's": "Awaab's"};
const KEY = /\d|million|thousand|hundred|nhs|richest|queue|trolleys|ambulances|temporary|hostels|mould|mold|law|poverty|hungry|suicide|killer|cancer|samaritans|alone|years|months|disappear|answer|subscribe|childhood|kettle|stranger|pride|cry|pub|mate|crack|bins|bills|smell|presents|sofa|television/i;
type Chunk = {t: number; end: number; words: string[]; key: number};
const CHUNKS: Chunk[] = (() => {
  const out: Chunk[] = []; const ws = VO.filter((w) => w.t >= 239);
  let cur: {t: number; ws: string[]} | null = null;
  const push = (endT: number) => { if (!cur) return; let key = cur.ws.findIndex((w) => KEY.test(w)); out.push({t: cur.t, end: endT, words: cur.ws, key}); cur = null; };
  for (let i = 0; i < ws.length; i++) {
    let w = ws[i].w; if (w === 'a' && ws[i + 1]?.w === "wahb's") continue; if (w === 'thirty' && ws[i + 1]?.w === 's') { w = 'thirties'; i++; }
    const fixed = FIX[w] ?? w;
    if (cur && (cur.ws.length >= 3 || ws[i].t - ws[i - 1].t > 0.55)) push(ws[i].t);
    if (!cur) cur = {t: ws[i].t, ws: []};
    cur.ws.push(fixed);
  }
  push(VO[VO.length - 1].t + 0.6);
  for (const c of out) c.end = Math.min(c.end, c.t + 1.4);
  return out;
})();
export const Caps: React.FC<{g: number}> = ({g}) => {
  let c: Chunk | null = null;
  for (const k of CHUNKS) { const a = vf(k.t) - 1; if (a <= g) c = k; else break; }
  if (!c || g > vf(c.end)) return null;
  return (
    <div style={{position: 'absolute', left: 0, width: W, top: 924, textAlign: 'center', fontFamily: 'Sans', fontWeight: 700, fontSize: 50, letterSpacing: '0.02em', textTransform: 'uppercase', color: '#FFFFFF',
      textShadow: '0 4px 14px rgba(0,0,0,.85), 0 0 2px rgba(0,0,0,.9)'}}>
      {c.words.map((w, i) => <span key={i} style={{color: i === c!.key ? C.amber : undefined, marginRight: '0.28em'}}>{w}</span>)}
    </div>
  );
};

/** one beat of the flat film: entry background, the content (whips in from the right on the cut), captions */
export const beat = (id: string, at: number, k: string, body: (g: number) => React.ReactNode, caps = true): Shot => ({id, at, grain: 0.05, el: (f, d, g) => {
  const w = 1 - seg(f, 0, 8, E.out);
  return (
    <AbsoluteFill>
      <Bg k={k} g={g} />
      <AbsoluteFill style={{transform: `translateX(${w * 160}px)`, filter: w > 0.02 ? `blur(${w * 12}px)` : undefined}}>{body(g)}</AbsoluteFill>
      {caps && <Caps g={g} />}
    </AbsoluteFill>
  );
}});

/** text-only vintage front for the cards that still pretend (6, 5, 3) */
export const TextFront: React.FC<{title: string; sub: string; a: string; b: string}> = ({title, sub, a, b}) => (
  <div style={{position: 'absolute', inset: 0, background: `linear-gradient(160deg, ${a}, ${b})`}}>
    <div style={{position: 'absolute', inset: 18, border: '2px solid rgba(255,250,235,.7)', borderRadius: 4}} />
    <div style={{position: 'absolute', left: 0, right: 0, top: 70, textAlign: 'center', fontFamily: 'Caslon', fontStyle: 'italic', fontSize: 26, color: 'rgba(255,250,235,.9)'}}>{sub}</div>
    <div style={{position: 'absolute', left: 20, right: 20, top: 120, textAlign: 'center', fontFamily: 'Script', fontSize: 74, lineHeight: 1.05, color: '#FFF8E8', textShadow: '0 3px 0 rgba(0,0,0,.25)'}}>{title}</div>
  </div>
);
/** entry bumper on the doormat: the card drops in, turns over, the handwritten title writes on (quiet entries arrive face-down) */
export const bumper = (e: number, at: number, front?: React.ReactNode): Shot => ({id: `${e}A`, at, grain: 0.06, el: (f) => {
  const drop = seg(f, 0, 12, E.out), quiet = QUIET.has(e) || !front;
  const flip = quiet ? 1 : seg(f, 20, 36, E.io), p = seg(f, quiet ? 12 : 36, quiet ? 46 : 68, E.lin);
  const s = 1.55 + 0.06 * seg(f, 0, 120, E.lin);
  return (
    <AbsoluteFill style={{background: '#2A2118'}}>
      <AbsoluteFill style={{backgroundImage: `url(${tex('coir.png')})`, backgroundSize: '700px', opacity: 0.85, filter: `brightness(${quiet ? 0.55 : 0.8})`}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 55% at 50% 50%, rgba(0,0,0,0) 30%, rgba(0,0,0,.65) 100%)'}} />
      <div style={{position: 'absolute', left: W / 2 - PC_W / 2, top: H / 2 - PC_H / 2 - 20, width: PC_W, height: PC_H, perspective: 1600,
        transform: `translateY(${(1 - drop) * -700}px) rotate(${(1 - drop) * 14 - 3}deg) scale(${s})`}}>
        <Postcard front={front ?? <div />} back={<EntryBack e={e} p={p} />} flip={flip} shadow={1.2} />
      </div>
    </AbsoluteFill>
  );
}});
