/* "The Down Escalator" kit: articulated 3D suited stick men (nested joint groups, auto-grounded feet),
   instanced extras, escalator/stair helpers. Builds on the GOAT brick-by-brick 3D shell. */
import React, {useMemo} from 'react';
import * as THREE from 'three';
import {M, V3, lerp, clamp01, textTex} from '../goat/bb/kit';

export const D2R = Math.PI / 180;
export type Pose = {lean: number; twist: number; side: number; headP: number; headY: number;
  hipL: number; kneeL: number; hipR: number; kneeR: number; outL: number; outR: number;
  shL: number; elL: number; shR: number; elR: number; aoL: number; aoR: number};
export const STAND: Pose = {lean: 2, twist: 0, side: 0, headP: 0, headY: 0, hipL: 0, kneeL: 3, hipR: 0, kneeR: 3, outL: 0, outR: 0, shL: 4, elL: 10, shR: 4, elR: 10, aoL: 6, aoR: 6};
export const P = (o: Partial<Pose> = {}): Pose => ({...STAND, ...o});
export const mixP = (a: Pose, b: Pose, t: number): Pose => { const k = clamp01(t); const o = {} as Pose; (Object.keys(a) as (keyof Pose)[]).forEach((x) => { o[x] = lerp(a[x], b[x], k); }); return o; };
export const keyP = (f: number, ks: [number, Pose][], e = (x: number) => x * x * (3 - 2 * x)): Pose => {
  if (f <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) { const [a, A] = ks[i], [b, B] = ks[i + 1]; if (f <= b) return mixP(A, B, e(clamp01((f - a) / Math.max(1, b - a)))); }
  return ks[ks.length - 1][1];
};
/* gait cycles. ph in cycles (1 = full stride, both feet) */
export const walkP = (ph: number, o: Partial<Pose> = {}, amp = 1): Pose => { const a = ph * 2 * Math.PI, s = Math.sin(a);
  return P({hipL: 26 * s * amp, hipR: -26 * s * amp, kneeL: 6 + 34 * Math.max(0, Math.sin(a + 2.2)) * amp, kneeR: 6 + 34 * Math.max(0, Math.sin(a + 2.2 + Math.PI)) * amp,
    shL: -20 * s * amp, shR: 20 * s * amp, elL: 14, elR: 14, lean: 4, ...o}); };
export const runP = (ph: number, o: Partial<Pose> = {}, amp = 1): Pose => { const a = ph * 2 * Math.PI, s = Math.sin(a);
  return P({hipL: 42 * s * amp, hipR: -42 * s * amp, kneeL: 20 + 80 * Math.max(0, Math.sin(a + 2.0)) * amp, kneeR: 20 + 80 * Math.max(0, Math.sin(a + 2.0 + Math.PI)) * amp,
    shL: -48 * s * amp, shR: 48 * s * amp, elL: 88, elR: 88, lean: 14, aoL: 10, aoR: 10, ...o}); };
/* climbing steps: high knees, forward lean */
export const climbP = (ph: number, o: Partial<Pose> = {}, amp = 1): Pose => { const a = ph * 2 * Math.PI, s = Math.sin(a);
  return P({hipL: 22 + 38 * s * amp, hipR: 22 - 38 * s * amp, kneeL: 30 + 60 * Math.max(0, Math.sin(a + 1.6)) * amp, kneeR: 30 + 60 * Math.max(0, Math.sin(a + 1.6 + Math.PI)) * amp,
    shL: -40 * s * amp, shR: 40 * s * amp, elL: 80, elR: 80, lean: 22, headP: -10, ...o}); };
export const SITP = P({lean: 18, hipL: 88, hipR: 84, kneeL: 92, kneeR: 98, shL: 30, shR: 26, elL: 60, elR: 64, headP: 26, aoL: 14, aoR: 14});
export const CROUCH = P({lean: 30, hipL: 70, hipR: 60, kneeL: 110, kneeR: 100, shL: 40, shR: 50, elL: 40, elR: 40});
export const FALLEN = P({lean: 4, hipL: 10, hipR: 30, kneeL: 20, kneeR: 50, shL: 150, shR: 120, elL: 20, elR: 40, aoL: 20, aoR: 30, headP: -10});

export type Look = {suit: string; skin?: string; badge?: string; shirt?: string; dust?: number; plaster?: number; tie?: string};
export type Face = {eyeX?: number; eyeY?: number; blink?: number; brow?: number; wide?: number; mouth?: 'none' | 'flat' | 'smile' | 'o' | 'frown'};
export type FigS = {look: Look; pose: Pose; p: V3; ry?: number; rx?: number; rz?: number; face?: Face; badgeOff?: boolean; ground?: boolean; s?: number; sq?: number; stamp?: number; tieOff?: boolean; ank?: [number, number]};

const TH = 0.45, SH = 0.45, UA = 0.3, FA = 0.29;
/* pelvis height needed for the lower foot to touch y=0 */
export const pelvisY = (p: Pose) => { const l = (h: number, k: number) => TH * Math.cos(h * D2R) + SH * Math.cos((h - k) * D2R) + 0.07; const a = l(p.hipL, p.kneeL), b = l(p.hipR, p.kneeR), K = 30; const m = Math.max(a, b); return m + Math.log(Math.exp(K * (a - m)) + Math.exp(K * (b - m))) / K - Math.log(2) / K; };

const Limb: React.FC<{len: number; r: number; c: string; rr?: number}> = ({len, r, c, rr = 0.6}) => (
  <mesh position={[0, -len / 2, 0]} castShadow><capsuleGeometry args={[r, len, 6, 12]} /><M c={c} r={rr} /></mesh>);

const dustTex = () => textTex('nr-dust', 256, 256, (g) => { g.clearRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * 256, y = (Math.sin(i * 37.3 + 1) * 0.5 + 0.5) * 256, r = 6 + (Math.sin(i * 13.1) * 0.5 + 0.5) * 22;
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(70,52,38,0.75)'); gr.addColorStop(1, 'rgba(70,52,38,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  g.strokeStyle = 'rgba(25,20,18,0.8)'; g.lineWidth = 3; for (let i = 0; i < 7; i++) { const x = 30 + i * 33, y = 40 + (i * 53) % 170; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 14, y + 10); g.lineTo(x + 4, y + 22); g.stroke(); } });

export const stampTex = () => textTex('nr-stamp', 512, 230, (g) => { g.clearRect(0, 0, 512, 230); g.strokeStyle = 'rgba(206,28,36,0.92)'; g.lineWidth = 16; g.strokeRect(14, 14, 484, 202); g.fillStyle = 'rgba(206,28,36,0.92)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '150px NRDisplay'; g.fillText('PAID', 256, 122); });
export const Suit: React.FC<{s: FigS}> = ({s}) => {
  const p = s.pose, L = s.look, fc = s.face ?? {}; const skin = L.skin ?? '#F2F0EA', suit = L.suit, sc = s.s ?? 1;
  const py = s.ground === false ? 0.95 : pelvisY(p); const dust = L.dust ?? 0;
  const ankA = (side: number, hip: number, knee: number) => (s.ank ? s.ank[side < 0 ? 0 : 1] : (-hip + knee) * 0.4);
  const leg = (side: number, hip: number, knee: number, out: number) => (
    <group key={`l${side}`} position={[side * 0.105, 0, 0]} rotation={[-hip * D2R, 0, side * out * D2R]}>
      <Limb len={TH} r={0.058} c={suit} />
      <group position={[0, -TH, 0]} rotation={[knee * D2R, 0, 0]}>
        <Limb len={SH} r={0.05} c={suit} />
        <group position={[0, -SH, 0]} rotation={[ankA(side, hip, knee) * D2R, 0, 0]}>
          <mesh position={[0, -0.035, 0.06]} rotation={[Math.PI / 2, 0, 0]} castShadow><capsuleGeometry args={[0.048, 0.13, 6, 12]} /><M c="#111114" r={0.35} /></mesh>
        </group>
      </group>
    </group>);
  const arm = (side: number, sh: number, el: number, ao: number) => (
    <group key={`a${side}`} position={[side * 0.25, 0.56, 0]} rotation={[-sh * D2R, 0, side * ao * D2R]}>
      <Limb len={UA} r={0.05} c={suit} />
      <group position={[0, -UA, 0]} rotation={[-el * D2R, 0, 0]}>
        <Limb len={FA} r={0.044} c={suit} />
        <mesh position={[0, -FA - 0.02, 0]} castShadow><sphereGeometry args={[0.058, 16, 12]} /><M c={skin} r={0.5} /></mesh>
      </group>
    </group>);
  const eyeH = 0.034 * (1 - (fc.blink ?? 0) * 0.85) * (1 + (fc.wide ?? 0) * 0.5);
  return (
    <group position={s.p} rotation={[s.rx ?? 0, s.ry ?? 0, s.rz ?? 0]} scale={[sc * (1 + (s.sq ?? 0) * 0.5), sc * (1 - (s.sq ?? 0)), sc * (1 + (s.sq ?? 0) * 0.5)]}>
      <group position={[0, py, 0]}>
        {leg(-1, p.hipL, p.kneeL, p.outL)}{leg(1, p.hipR, p.kneeR, p.outR)}
        <group rotation={[p.lean * D2R, p.twist * D2R, p.side * D2R]}>
          {/* jacket: tapered box with rounded shoulders */}
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow><boxGeometry args={[0.46, 0.6, 0.27]} /><M c={suit} r={0.62} /></mesh>
          {[-1, 1].map((sd) => <mesh key={sd} position={[sd * 0.2, 0.55, 0]} castShadow><sphereGeometry args={[0.085, 16, 12]} /><M c={suit} r={0.62} /></mesh>)}
          {dust > 0 && <mesh position={[0, 0.3, 0.137]}><planeGeometry args={[0.44, 0.58]} /><meshStandardMaterial map={dustTex()} transparent opacity={dust} depthWrite={false} /></mesh>}
          {/* shirt V + collar */}
          <mesh position={[0, 0.5, 0.137]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 0.8, 1]}><circleGeometry args={[0.1, 3]} /><M c={L.shirt ?? '#F4F2EC'} r={0.7} /></mesh>
          {/* tie */}
          {L.tie && !s.tieOff && <group>
            <mesh position={[0, 0.53, 0.142]}><boxGeometry args={[0.05, 0.045, 0.02]} /><M c={L.tie} r={0.5} /></mesh>
            <mesh position={[0, 0.36, 0.142]}><boxGeometry args={[0.06, 0.3, 0.012]} /><M c={L.tie} r={0.5} /></mesh>
            <mesh position={[0, 0.205, 0.142]} rotation={[0, 0, Math.PI / 4]}><boxGeometry args={[0.042, 0.042, 0.012]} /><M c={L.tie} r={0.5} /></mesh>
          </group>}
          {/* buttons */}
          {[0.24, 0.13].map((y) => <mesh key={y} position={[0.0, y, 0.138]}><circleGeometry args={[0.014, 12]} /><M c="#111" /></mesh>)}
          {/* ID badge on a lanyard */}
          {!s.badgeOff && L.badge && <group position={[0.11, 0.3, 0.142]}>
            <mesh><planeGeometry args={[0.09, 0.12]} /><M c={L.badge} r={0.4} e={0.15} /></mesh>
            <mesh position={[0, 0.02, 0.001]}><planeGeometry args={[0.06, 0.025]} /><M c="#1B1B1B" /></mesh>
            <mesh position={[-0.05, 0.13, -0.005]} rotation={[0, 0, 0.45]}><planeGeometry args={[0.012, 0.22]} /><M c={L.badge} /></mesh>
          </group>}
          {arm(-1, p.shL, p.elL, p.aoL)}{arm(1, p.shR, p.elR, p.aoR)}
          {/* neck + head */}
          <mesh position={[0, 0.63, 0]}><cylinderGeometry args={[0.045, 0.05, 0.08, 12]} /><M c={skin} /></mesh>
          <group position={[0, 0.67, 0]} rotation={[p.headP * D2R, p.headY * D2R, 0]}>
            <mesh position={[0, 0.19, 0]} castShadow><sphereGeometry args={[0.2, 40, 30]} /><M c={skin} r={0.42} /></mesh>
            {[-1, 1].map((sd) => <group key={sd}>
              <mesh position={[sd * 0.065 + (fc.eyeX ?? 0) * 0.025, 0.215 + (fc.eyeY ?? 0) * 0.02, 0.188]} scale={[1, eyeH / 0.034, 0.45]}><sphereGeometry args={[0.03, 16, 12]} /><M c="#121212" r={0.25} /></mesh>
              <mesh position={[sd * 0.068, 0.272 + (fc.wide ?? 0) * 0.012, 0.18]} rotation={[-0.3, 0, -sd * (fc.brow ?? 0) * 0.5]}><boxGeometry args={[0.065, 0.013, 0.01]} /><M c="#2A2A2A" /></mesh>
            </group>)}
            {fc.mouth && fc.mouth !== 'none' && (fc.mouth === 'o' ? <mesh position={[0, 0.13, 0.19]} scale={[1, 1.3, 0.4]}><sphereGeometry args={[0.022, 12, 10]} /><M c="#1A1A1A" /></mesh>
              : fc.mouth === 'flat' ? <mesh position={[0, 0.135, 0.193]}><boxGeometry args={[0.06, 0.01, 0.01]} /><M c="#1A1A1A" /></mesh>
              : <mesh position={[0, fc.mouth === 'frown' ? 0.115 : 0.145, 0.19]} rotation={[-0.2, 0, fc.mouth === 'frown' ? 0 : Math.PI]}><torusGeometry args={[0.035, 0.008, 8, 16, Math.PI]} /><M c="#1A1A1A" /></mesh>)}
            {(s.stamp ?? 0) > 0 && <mesh position={[0, 0.335, 0.158]} rotation={[-0.72, 0, 0.1]}><planeGeometry args={[0.17, 0.075]} /><meshStandardMaterial map={stampTex()} transparent opacity={s.stamp} depthWrite={false} polygonOffset polygonOffsetFactor={-2} /></mesh>}
            {(L.plaster ?? 0) > 0 && <group position={[0.08, 0.33, 0.12]} rotation={[-0.6, 0.4, 0.6]}><mesh><boxGeometry args={[0.11, 0.035, 0.012]} /><M c="#E8C7A8" /></mesh>
              <mesh position={[0, 0, 0.007]}><boxGeometry args={[0.035, 0.03, 0.004]} /><M c="#C7A080" /></mesh></group>}
          </group>
        </group>
      </group>
    </group>
  );
};

/* world-space contact points of a Suit (sphere centre + radius), matching the geometry above exactly */
export const suitPoints = (s: FigS): {c: THREE.Vector3; r: number}[] => {
  const p = s.pose, sc = s.s ?? 1, sq = s.sq ?? 0; const out: {c: THREE.Vector3; r: number}[] = [];
  const M4 = (pos: [number, number, number], rot: [number, number, number] = [0, 0, 0]) => new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
  const root = new THREE.Matrix4().compose(new THREE.Vector3(...s.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(s.rx ?? 0, s.ry ?? 0, s.rz ?? 0)), new THREE.Vector3(sc * (1 + sq * 0.5), sc * (1 - sq), sc * (1 + sq * 0.5)));
  const py = s.ground === false ? 0.95 : pelvisY(p); const pel = root.clone().multiply(M4([0, py, 0]));
  const put = (m: THREE.Matrix4, l: [number, number, number], r: number) => out.push({c: new THREE.Vector3(...l).applyMatrix4(m), r: r * sc});
  ([[-1, p.hipL, p.kneeL, p.outL], [1, p.hipR, p.kneeR, p.outR]] as const).forEach(([sd, hip, knee, o]) => {
    const th = pel.clone().multiply(M4([sd * 0.105, 0, 0], [-hip * D2R, 0, sd * o * D2R])); const kn = th.clone().multiply(M4([0, -TH, 0], [knee * D2R, 0, 0]));
    const an = kn.clone().multiply(M4([0, -SH, 0], [(s.ank ? s.ank[sd < 0 ? 0 : 1] : (-hip + knee) * 0.4) * D2R, 0, 0]));
    put(kn, [0, 0, 0], 0.058); put(kn, [0, -SH / 2, 0], 0.05); put(an, [0, -0.035, 0.06 + 0.065], 0.048); put(an, [0, -0.035, 0.06 - 0.065], 0.048); put(an, [0, -0.035, 0.06], 0.048);
  });
  const to = pel.clone().multiply(M4([0, 0, 0], [p.lean * D2R, p.twist * D2R, p.side * D2R]));
  for (const x of [-0.23, 0.23]) for (const y of [0, 0.3, 0.6]) for (const z of [-0.135, 0.135]) put(to, [x, y, z], 0.0);
  ([[-1, p.shL, p.elL, p.aoL], [1, p.shR, p.elR, p.aoR]] as const).forEach(([sd, sh, el, ao]) => {
    const ua = to.clone().multiply(M4([sd * 0.25, 0.56, 0], [-sh * D2R, 0, sd * ao * D2R])); const fa = ua.clone().multiply(M4([0, -UA, 0], [-el * D2R, 0, 0]));
    put(fa, [0, 0, 0], 0.05); put(fa, [0, -FA - 0.02, 0], 0.058);
  });
  const hd = to.clone().multiply(M4([0, 0.67, 0], [p.headP * D2R, p.headY * D2R, 0])); put(hd, [0, 0.19, 0], 0.2);
  return out;
};

/* ---------- instanced extras: hundreds of identical suits (standing) ---------- */
export type Extra = {p: V3; ry?: number; bob?: number; lean?: number; s?: number; arm?: number; leg?: number};
export const Extras: React.FC<{items: Extra[]; suit?: string; skin?: string; badge?: string; max?: number; tie?: string; id?: string}> = ({items, suit = '#4A4E55', skin = '#E9E6DE', badge = '#8C9196', max = 700, tie}) => {
  const parts = useMemo(() => {
    const mat = (c: string, r = 0.6, e = 0) => new THREE.MeshStandardMaterial({color: c, roughness: r, emissive: e ? c : '#000', emissiveIntensity: e});
    const mk = (g: THREE.BufferGeometry, m: THREE.Material) => { const x = new THREE.InstancedMesh(g, m, max); x.castShadow = true; x.receiveShadow = true; return x; };
    return {
      torso: mk(new THREE.BoxGeometry(0.46, 0.6, 0.27), mat(suit)),
      head: mk(new THREE.SphereGeometry(0.2, 24, 18), mat(skin, 0.45)),
      legL: mk(new THREE.CapsuleGeometry(0.055, 0.86, 4, 8), mat(suit)),
      legR: mk(new THREE.CapsuleGeometry(0.055, 0.86, 4, 8), mat(suit)),
      armL: mk(new THREE.CapsuleGeometry(0.046, 0.56, 4, 8), mat(suit)),
      armR: mk(new THREE.CapsuleGeometry(0.046, 0.56, 4, 8), mat(suit)),
      eyes: mk(new THREE.BoxGeometry(0.17, 0.035, 0.02), mat('#141414', 0.3)),
      badge: mk(new THREE.PlaneGeometry(tie ? 0.06 : 0.09, tie ? 0.34 : 0.12), mat(tie ?? badge, 0.4, tie ? 0 : 0.2)),
    };
  }, [suit, skin, badge, max, tie]);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const put = (mesh: THREE.InstancedMesh, i: number, base: THREE.Matrix4, local: V3, rx = 0) => { e.set(rx, 0, 0); q.setFromEuler(e); v.set(...local); m4.compose(v, q, one); m4.premultiply(base); mesh.setMatrixAt(i, m4); };
  const base = new THREE.Matrix4(), bq = new THREE.Quaternion(), be = new THREE.Euler(), bp = new THREE.Vector3(), bs = new THREE.Vector3();
  const n = Math.min(max, items.length);
  items.slice(0, n).forEach((it, i) => {
    be.set(0, it.ry ?? 0, 0); bq.setFromEuler(be); bp.set(it.p[0], it.p[1] + (it.bob ?? 0), it.p[2]); const s = it.s ?? 1; bs.set(s, s, s); base.compose(bp, bq, bs);
    const a = it.arm ?? 0;
    put(parts.torso, i, base, [0, 1.25, 0]); put(parts.head, i, base, [0, 1.81, 0]); put(parts.eyes, i, base, [0, 1.84, 0.18]);
    put(parts.legL, i, base, [-0.105, 0.5, 0], it.leg ?? 0); put(parts.legR, i, base, [0.105, 0.5, 0], -(it.leg ?? 0));
    put(parts.armL, i, base, [-0.27, 1.22, 0], a); put(parts.armR, i, base, [0.27, 1.22, 0], -a); put(parts.badge, i, base, tie ? [0, 1.36, 0.137] : [0.11, 1.25, 0.137]);
  });
  Object.values(parts).forEach((x) => { x.count = n; x.instanceMatrix.needsUpdate = true; });
  return <>{Object.values(parts).map((x, i) => <primitive key={i} object={x} />)}</>;
};

/* text slab: a rounded 3D block with a word on its faces */
export const wordTex = (word: string, bg: string, fg: string, font = 'NRDisplay', ratio = 2.4) => textTex(`w|${word}|${bg}|${fg}|${font}|${ratio}`, 1024, Math.round(1024 / ratio), (g) => {
  const w = 1024, h = Math.round(1024 / ratio); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = h * 0.62; g.font = `${fs}px ${font}`; while (g.measureText(word).width > w * 0.86) { fs *= 0.94; g.font = `${fs}px ${font}`; } g.fillText(word, w / 2, h * 0.54); });
export const Block: React.FC<{p: V3; r?: V3; size: V3; word: string; bg: string; fg: string; e?: number}> = ({p, r = [0, 0, 0], size, word, bg, fg, e = 0}) => {
  const t = wordTex(word, bg, fg, 'NRDisplay', size[0] / size[1]);
  return (<group position={p} rotation={r}>
    <mesh castShadow receiveShadow><boxGeometry args={size} /><M c={bg} r={0.55} e={e} /></mesh>
    {[1, -1].map((sd) => <mesh key={sd} position={[0, 0, sd * (size[2] / 2 + 0.002)]} rotation={[0, sd < 0 ? Math.PI : 0, 0]}><planeGeometry args={[size[0], size[1]]} /><meshStandardMaterial map={t} roughness={0.55} emissiveMap={t} emissive={e ? '#ffffff' : '#000'} emissiveIntensity={e * 0.6} /></mesh>)}
  </group>);
};
