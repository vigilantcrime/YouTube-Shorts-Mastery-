/* GOAT "brick by brick" 3D kit — reverse-engineered from a viral clay-figure fork-in-the-road short.
   Real 3D (three.js): bell-bodied clay figures, instanced crowds, soft shadows, keyframed camera,
   2D overlay projected from 3D (bubbles, name tags), serif counters that can crack, end card with a TAG CTA.
   Every story must pass assertViral() or it refuses to render. */
import React, {useMemo} from 'react';
import {AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';

export const W = 1080, H = 1920, FPS = 30, LIME = '#D4FF1E', RED = '#FF3B3B', CREAM = '#F1ECDD';
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const ease = (x: number) => { const t = clamp01(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const outE = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
export const inE = (x: number) => Math.pow(clamp01(x), 2.2);
export const kk = (f: number, a: number, b: number, e: (x: number) => number = ease) => e((f - a) / Math.max(1e-6, b - a));
export const lv = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
export const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
export const keysV = (f: number, ks: [number, V3][], e = ease): V3 => {
  if (f <= ks[0][0]) return ks[0][1];
  for (let i = 0; i < ks.length - 1; i++) { const [a, A] = ks[i], [b, B] = ks[i + 1]; if (f <= b) return lv(A, B, e((f - a) / Math.max(1, b - a))); }
  return ks[ks.length - 1][1];
};
export const keysN = (f: number, ks: [number, number][], e = ease) => keysV(f, ks.map(([t, n]) => [t, [n, 0, 0] as V3]), e)[0];

/* ---------- camera ---------- */
export type ShotKind = 'overhead' | 'wide' | 'close' | 'low' | 'side' | 'pov' | 'crane' | 'track' | 'orbit' | 'tilt' | 'roll' | 'whip' | 'dolly' | 'topdown';
export type Shot = {t: number; pos: V3; look: V3; fov?: number; roll?: number; kind: ShotKind};
export type Cam = {pos: V3; look: V3; fov: number; roll?: number};
export const camAt = (f: number, shots: Shot[], shake: [number, number, number][] = [], cut = new Set<number>()): Cam => {
  let i = 0; while (i + 1 < shots.length && f >= shots[i + 1].t) i++;
  const a = shots[i], b = shots[Math.min(i + 1, shots.length - 1)];
  let pos = a.pos, look = a.look, fov = a.fov ?? 40, roll = a.roll ?? 0;
  if (b !== a && !cut.has(b.t)) { const k = ease((f - a.t) / Math.max(1, b.t - a.t)); pos = lv(a.pos, b.pos, k); look = lv(a.look, b.look, k); fov = lerp(a.fov ?? 40, b.fov ?? 40, k); roll = lerp(a.roll ?? 0, b.roll ?? 0, k); }
  for (const [t0, dur, amp] of shake) { if (f >= t0 && f < t0 + dur) { const q = (1 - (f - t0) / dur) * amp; pos = [pos[0] + Math.sin(f * 2.3) * q, pos[1] + Math.cos(f * 2.9) * q, pos[2]]; } }
  return {pos, look, fov, roll};
};
/* keyframes along a circular arc round a centre (orbit moves without cutting through the subject) */
export const orbit = (t0: number, t1: number, c: V3, r: number, h: number, a0: number, a1: number, look: V3, fov: number, n = 4, kind: ShotKind = 'orbit'): Shot[] =>
  Array.from({length: n + 1}).map((_, i) => { const a = lerp(a0, a1, i / n); return {t: Math.round(lerp(t0, t1, i / n)), pos: [c[0] + Math.sin(a) * r, h, c[2] + Math.cos(a) * r] as V3, look, fov, kind}; });
const CamRig: React.FC<{c: Cam}> = ({c}) => {
  const {camera} = useThree(); const pc = camera as THREE.PerspectiveCamera;
  pc.position.set(...c.pos); pc.up.set(0, 1, 0); pc.lookAt(...c.look); if (c.roll) pc.rotateZ(c.roll); pc.fov = c.fov; pc.aspect = W / H; pc.near = 0.05; pc.far = 400; pc.updateProjectionMatrix();
  return null;
};
/* world → screen for the 2D overlay */
const projCam = new THREE.PerspectiveCamera(40, W / H, 0.05, 400);
export const project = (c: Cam, p: V3): [number, number, boolean] => {
  projCam.position.set(...c.pos); projCam.up.set(0, 1, 0); projCam.lookAt(...c.look); if (c.roll) projCam.rotateZ(c.roll); projCam.fov = c.fov; projCam.aspect = W / H; projCam.updateProjectionMatrix(); projCam.updateMatrixWorld();
  const v = new THREE.Vector3(...p).project(projCam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H, v.z < 1];
};

/* ---------- scene shell ---------- */
const Env: React.FC<{i: number}> = ({i}) => {
  const {gl, scene} = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }, [gl, scene]);
  (scene as unknown as {environmentIntensity: number}).environmentIntensity = i;
  return null;
};
export const Scene3: React.FC<{c: Cam; bg: string; fog?: [string, number, number]; env?: number; exp?: number; children: React.ReactNode}> = ({c, bg, fog, env = 0.5, exp = 1, children}) => (
  <ThreeCanvas width={W} height={H} shadows camera={{fov: 40, position: [0, 5, 10]}} gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exp}}>
    <color attach="background" args={[bg]} />
    {fog && <fog attach="fog" args={fog} />}
    <Env i={env} />
    <CamRig c={c} />
    {children}
  </ThreeCanvas>
);
export const Sun: React.FC<{pos: V3; i?: number; c?: string; size?: number; target?: V3}> = ({pos, i = 2.2, c = '#FFF4E0', size = 30, target = [0, 0, 0]}) => {
  const tg = useMemo(() => new THREE.Object3D(), []); tg.position.set(...target); tg.updateMatrixWorld();
  return (<><primitive object={tg} />
    <directionalLight position={pos} target={tg} intensity={i} color={c} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004}
      shadow-camera-left={-size} shadow-camera-right={size} shadow-camera-top={size} shadow-camera-bottom={-size} shadow-camera-near={0.5} shadow-camera-far={200} /></>);
};
export const Spot: React.FC<{pos: V3; to: V3; angle?: number; pen?: number; i?: number; c?: string; shadow?: boolean}> = ({pos, to, angle = 0.5, pen = 0.6, i = 40, c = '#FFF1D6', shadow}) => {
  const tg = useMemo(() => new THREE.Object3D(), []); tg.position.set(...to); tg.updateMatrixWorld();
  return <><primitive object={tg} /><spotLight position={pos} target={tg} angle={angle} penumbra={pen} intensity={i} distance={0} decay={1.3} color={c} castShadow={shadow} shadow-mapSize-width={1024} shadow-mapSize-height={1024} /></>;
};
export const M: React.FC<{c: string; r?: number; m?: number; e?: number; ec?: string; o?: number; side?: THREE.Side}> = ({c, r = 0.55, m = 0, e = 0, ec, o = 1, side}) =>
  <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ? ec ?? c : '#000'} emissiveIntensity={e} transparent={o < 1} opacity={o} side={side} />;

/* ---------- clay figure ---------- */
const bodyGeo = (() => { let g: THREE.LatheGeometry | null = null; return () => g ?? (g = new THREE.LatheGeometry([
  new THREE.Vector2(0, 0), new THREE.Vector2(0.3, 0.0), new THREE.Vector2(0.33, 0.04), new THREE.Vector2(0.32, 0.12), new THREE.Vector2(0.27, 0.36), new THREE.Vector2(0.23, 0.55),
  new THREE.Vector2(0.2, 0.64), new THREE.Vector2(0.13, 0.7), new THREE.Vector2(0, 0.72)].map((p) => p), 48)); })();
export type Face = {eyes?: 'open' | 'closed' | 'wide' | 'happy' | 'x'; brow?: number; mouth?: 'none' | 'smile' | 'o' | 'grin' | 'frown'};
export type BeanLook = {body: string; hood?: string; face?: string; horns?: boolean; crown?: boolean; cap?: string; shades?: boolean; s?: number};
export type BeanPose = {p: V3; ry?: number; lean?: number; roll?: number; bob?: number; armL?: V3 | null; armR?: V3 | null; face?: Face; squash?: number; look?: number};
const Rod: React.FC<{a: V3; b: V3; r: number; c: string}> = ({a, b, r, c}) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const d = B.clone().sub(A); const len = Math.max(0.001, d.length());
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); const mid = A.clone().add(B).multiplyScalar(0.5);
  return <mesh position={mid.toArray() as V3} quaternion={q} castShadow><capsuleGeometry args={[r, len, 6, 12]} /><M c={c} r={0.5} /></mesh>;
};
/* arm targets are in the figure's local space (x right, y up, z towards camera when ry = 0) */
export const Bean: React.FC<{look: BeanLook; pose: BeanPose}> = ({look, pose}) => {
  const s = look.s ?? 1; const f = pose.face ?? {}; const hood = look.hood ?? look.body; const faceC = look.face ?? '#E9DFCF';
  const eyes = f.eyes ?? 'open'; const brow = f.brow ?? 0; const sq = pose.squash ?? 0;
  const shL: V3 = [-0.2, 0.6, 0], shR: V3 = [0.2, 0.6, 0];
  const armL = pose.armL === undefined ? [-0.3, 0.32, 0.05] as V3 : pose.armL; const armR = pose.armR === undefined ? [0.3, 0.32, 0.05] as V3 : pose.armR;
  return (
    <group position={[pose.p[0], pose.p[1] + (pose.bob ?? 0), pose.p[2]]} rotation={[pose.lean ?? 0, pose.ry ?? 0, pose.roll ?? 0]} scale={[s * (1 + sq * 0.25), s * (1 - sq * 0.3), s * (1 + sq * 0.25)]}>
      <mesh geometry={bodyGeo()} castShadow receiveShadow><M c={look.body} r={0.55} /></mesh>
      {armL && <><Rod a={shL} b={armL} r={0.055} c={look.body} /><mesh position={armL} castShadow><sphereGeometry args={[0.065, 16, 12]} /><M c={look.body} /></mesh></>}
      {armR && <><Rod a={shR} b={armR} r={0.055} c={look.body} /><mesh position={armR} castShadow><sphereGeometry args={[0.065, 16, 12]} /><M c={look.body} /></mesh></>}
      <group position={[0, 0.94, 0]} rotation={[0, pose.look ?? 0, 0]}>
        <mesh castShadow><sphereGeometry args={[0.29, 40, 32]} /><M c={hood} r={0.6} /></mesh>
        {/* face opening */}
        <mesh position={[0, -0.02, 0.2]} scale={[1, 0.88, 0.55]}><sphereGeometry args={[0.2, 32, 24]} /><M c={faceC} r={0.5} /></mesh>
        {/* eyes */}
        {[-1, 1].map((sd) => eyes === 'x' ? <group key={sd} position={[sd * 0.075, 0.0, 0.308]}>{[-1, 1].map((q) => <mesh key={q} rotation={[0, 0, q * 0.8]}><boxGeometry args={[0.07, 0.016, 0.01]} /><M c="#111" /></mesh>)}</group>
          : eyes === 'happy' ? <mesh key={sd} position={[sd * 0.075, -0.005, 0.305]}><torusGeometry args={[0.028, 0.008, 8, 16, Math.PI]} /><M c="#111" /></mesh>
          : eyes === 'closed' ? <mesh key={sd} position={[sd * 0.075, -0.005, 0.308]}><boxGeometry args={[0.06, 0.012, 0.01]} /><M c="#111" /></mesh>
          : <mesh key={sd} position={[sd * 0.075, 0.0, 0.298]} scale={[1, eyes === 'wide' ? 1.45 : 1.15, 0.5]}><sphereGeometry args={[0.03, 16, 12]} /><M c="#141414" r={0.2} /></mesh>)}
        {/* brows */}
        {eyes !== 'happy' && [-1, 1].map((sd) => <mesh key={`b${sd}`} position={[sd * 0.075, 0.075 + (eyes === 'wide' ? 0.015 : 0), 0.296]} rotation={[0, 0, -sd * brow * 0.45]}><boxGeometry args={[0.07, 0.014, 0.01]} /><M c="#1A1A1A" /></mesh>)}
        {f.mouth && f.mouth !== 'none' && (f.mouth === 'o' ? <mesh position={[0, -0.09, 0.298]} scale={[1, 1.3, 0.4]}><sphereGeometry args={[0.025, 16, 12]} /><M c="#141414" /></mesh>
          : <mesh position={[0, f.mouth === 'frown' ? -0.11 : -0.08, 0.3]} rotation={[0, 0, f.mouth === 'frown' ? 0 : Math.PI]}><torusGeometry args={[0.04, 0.009, 8, 16, Math.PI]} /><M c="#141414" /></mesh>)}
        {look.horns && [-1, 1].map((sd) => <mesh key={`h${sd}`} position={[sd * 0.12, 0.24, -0.02]} rotation={[0.3, 0, -sd * 0.55]} castShadow><coneGeometry args={[0.045, 0.2, 16]} /><M c={hood} r={0.45} /></mesh>)}
        {look.crown && [-1, 0, 1].map((sd) => <mesh key={`c${sd}`} position={[sd * 0.08, 0.28, 0]} castShadow><coneGeometry args={[0.035, 0.09, 12]} /><M c={hood} r={0.45} /></mesh>)}
        {look.cap && <group position={[0, 0.12, 0]}><mesh castShadow><sphereGeometry args={[0.3, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} /><M c={look.cap} /></mesh><mesh position={[0, 0.0, 0.25]} rotation={[0.15, 0, 0]}><boxGeometry args={[0.32, 0.02, 0.2]} /><M c={look.cap} /></mesh></group>}
        {look.shades && <mesh position={[0, 0.0, 0.312]}><boxGeometry args={[0.24, 0.06, 0.02]} /><M c="#0B0B0B" r={0.2} m={0.4} /></mesh>}
      </group>
    </group>
  );
};
export const YOU: BeanLook = {body: '#EDEDE8', hood: '#EDEDE8', face: '#E2D8C8'};
export const BRO: BeanLook = {body: '#C9EE2C', hood: '#C9EE2C', face: '#E2D8C8', horns: true};
export const walkPose = (f: number, speed = 1) => ({bob: Math.abs(Math.sin(f * 0.45 * speed)) * 0.05, roll: Math.sin(f * 0.45 * speed) * 0.07});

/* ---------- instanced crowd ---------- */
export type CrowdMember = {p: V3; ry?: number; s?: number; bob?: number; roll?: number; lean?: number};
export const Crowd: React.FC<{members: CrowdMember[]; color?: string; head?: string}> = ({members, color = '#26262B', head}) => {
  const n = Math.max(1, members.length);
  const bodies = useMemo(() => new THREE.InstancedMesh(bodyGeo(), new THREE.MeshStandardMaterial({color, roughness: 0.6}), 400), [color]);
  const heads = useMemo(() => new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 24, 18), new THREE.MeshStandardMaterial({color: head ?? color, roughness: 0.6}), 400), [color, head]);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  members.slice(0, 400).forEach((mm, i) => {
    const s = mm.s ?? 1; e.set(mm.lean ?? 0, mm.ry ?? 0, mm.roll ?? 0); q.setFromEuler(e); sc.set(s, s, s);
    ps.set(mm.p[0], mm.p[1] + (mm.bob ?? 0), mm.p[2]); m.compose(ps, q, sc); bodies.setMatrixAt(i, m);
    const hp = new THREE.Vector3(0, 0.94 * s, 0).applyQuaternion(q).add(ps); m.compose(hp, q, sc); heads.setMatrixAt(i, m);
  });
  bodies.count = Math.min(400, members.length); heads.count = bodies.count; bodies.instanceMatrix.needsUpdate = true; heads.instanceMatrix.needsUpdate = true;
  bodies.castShadow = heads.castShadow = true; bodies.receiveShadow = true;
  void n;
  return <><primitive object={bodies} /><primitive object={heads} /></>;
};

/* ---------- canvas textures (signs, labels on objects) ---------- */
const texCache = new Map<string, THREE.Texture>();
export const textTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const hit = texCache.get(key); if (hit) return hit;
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; texCache.set(key, t); return t;
};
export const Sign: React.FC<{text: string; p: V3; w: number; h: number; ry?: number; rx?: number; bg?: string; fg?: string; font?: string; glow?: number; sub?: string}> = ({text, p, w, h, ry = 0, rx = 0, bg = '#111', fg = '#F2F2F2', font = 'BBMono', glow = 0, sub}) => {
  const t = textTex(`${text}|${sub}|${bg}|${fg}|${font}|${w}x${h}`, 1024, Math.round(1024 * h / w), (g) => {
    const cw = 1024, ch = Math.round(1024 * h / w); g.fillStyle = bg; g.fillRect(0, 0, cw, ch);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = ch * (sub ? 0.42 : 0.6); g.font = `${fs}px ${font}`;
    while (g.measureText(text).width > cw * 0.9 && fs > 10) { fs *= 0.92; g.font = `${fs}px ${font}`; }
    g.fillText(text, cw / 2, sub ? ch * 0.38 : ch / 2);
    if (sub) { let ss = ch * 0.2; g.font = `${ss}px ${font}`; while (g.measureText(sub).width > cw * 0.9 && ss > 8) { ss *= 0.92; g.font = `${ss}px ${font}`; } g.globalAlpha = 0.8; g.fillText(sub, cw / 2, ch * 0.76); }
  });
  return <mesh position={p} rotation={[rx, ry, 0]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={t} emissiveMap={t} emissive={glow ? '#ffffff' : '#000000'} emissiveIntensity={glow} roughness={0.7} /></mesh>;
};

/* ---------- 2D overlay ---------- */
export type BubbleDef = {from: number; to: number; who: () => V3; text: string; color?: string; ink?: string; dy?: number};
export type TagDef = {from: number; to: number; who: () => V3; text: string; color?: string};
const BB_FONT = 'BBMono', SERIF = 'BBSerif';
export const useBBFonts = () => {
  const [h] = React.useState(() => delayRender('bb-fonts')); const [ok, setOk] = React.useState(false);
  React.useEffect(() => { Promise.all([new FontFace(BB_FONT, `url(${staticFile('pt/sharetech.woff2')})`).load(), new FontFace(SERIF, `url(${staticFile('pt/dmserif.woff2')})`).load()])
    .then((fs) => { fs.forEach((x) => document.fonts.add(x)); setOk(true); continueRender(h); }); }, [h]);
  return ok;
};
export const Counters: React.FC<{f: number; items: {label: string; value: string; x: number; color?: string; crack?: number; glitch?: number; hide?: number}[]; o?: number}> = ({f, items, o = 1}) => (
  <><AbsoluteFill style={{background: 'linear-gradient(180deg, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.25) 16%, rgba(0,0,0,0) 26%)', opacity: o, pointerEvents: 'none'}} />{items.map((it, i) => {
    const crack = it.crack ?? 0; const gl = it.glitch ?? 0; const jx = gl > 0 && gl < 1 ? Math.sin(f * 9) * 8 : 0;
    return (
      <div key={i} style={{position: 'absolute', left: it.x - 220, width: 440, top: 150, textAlign: 'center', opacity: o * (1 - (it.hide ?? 0)), transform: `translateX(${jx}px)`}}>
        <div style={{fontFamily: BB_FONT, fontSize: 26, letterSpacing: '0.3em', color: '#EDEDED', marginBottom: 6}}>{it.label}</div>
        <div style={{position: 'relative', display: 'inline-block'}}>
          <div style={{fontFamily: SERIF, fontSize: 150, lineHeight: 1, color: it.color ?? '#F6F3EA', textShadow: '0 4px 24px rgba(0,0,0,0.5)', transform: crack > 0.5 ? `translateY(${(crack - 0.5) * 2 * 1900}px) rotate(${(crack - 0.5) * 80}deg)` : undefined, opacity: crack >= 1 ? 0 : 1}}>{it.value}</div>
          {crack > 0 && crack <= 0.5 && <svg width={300} height={180} style={{position: 'absolute', left: -60, top: -10}} viewBox="0 0 300 180"><path d="M150 10 L 140 60 L 170 90 L 130 120 L 150 170 M140 60 L 90 70 M170 90 L 230 80 M130 120 L 80 150" stroke="#fff" strokeWidth={4} fill="none" opacity={Math.min(1, crack * 4)} /></svg>}
        </div>
      </div>
    );
  })}</>
);
export const Overlay2D: React.FC<{f: number; c: Cam; bubbles: BubbleDef[]; tags: TagDef[]}> = ({f, c, bubbles, tags}) => (
  <>
    {tags.map((t, i) => { if (f < t.from || f >= t.to) return null; const [x0, y, ok] = project(c, t.who()); if (!ok || y < 330 || y > H - 120) return null; const x = Math.max(90, Math.min(W - 90, x0)); const o = Math.min(1, (f - t.from) / 6, (t.to - f) / 6);
      return <div key={`t${i}`} style={{position: 'absolute', left: x - 60, top: y, width: 120, textAlign: 'center', opacity: o}}><span style={{fontFamily: BB_FONT, fontSize: 22, letterSpacing: '0.08em', padding: '3px 12px', borderRadius: 14, background: t.color ?? 'rgba(20,20,22,0.85)', color: t.color ? '#111' : '#F2F2F2'}}>{t.text}</span></div>; })}
    {bubbles.map((b, i) => { if (f < b.from || f >= b.to) return null; const [x0, y0, ok] = project(c, b.who()); if (!ok) return null; const hw = b.text.length * 12.5 + 40; const x = Math.max(hw + 36, Math.min(W - hw - 36, x0)); const y = Math.max(480, Math.min(H - 260, y0)); const lf = f - b.from; const o = Math.min(1, lf / 4, (b.to - f) / 6); const sc = 0.7 + 0.3 * outE(lf / 6);
      return <div key={`b${i}`} style={{position: 'absolute', left: x - 300, width: 600, top: y - 90 + (b.dy ?? 0), textAlign: 'center', opacity: o, transform: `scale(${sc})`, transformOrigin: '50% 100%'}}>
        <span style={{display: 'inline-block', fontFamily: BB_FONT, fontSize: 34, letterSpacing: '0.04em', padding: '10px 22px', borderRadius: 18, background: b.color ?? CREAM, color: b.ink ?? '#141414', boxShadow: '0 8px 24px rgba(0,0,0,0.35)', whiteSpace: 'nowrap'}}>{b.text.slice(0, Math.max(1, Math.floor(lf * 1.6)))}</span>
        <div style={{width: 0, height: 0, margin: '0 auto', borderLeft: '12px solid transparent', borderRight: '12px solid transparent', borderTop: `14px solid ${b.color ?? CREAM}`}} /></div>; })}
  </>
);
export const EndCard: React.FC<{f: number; from: number; line: string; cta: string}> = ({f, from, line, cta}) => {
  const k = kk(f, from, from + 14); if (k <= 0) return null;
  return (
    <AbsoluteFill style={{background: `rgba(0,0,0,${0.62 * k})`, alignItems: 'center', justifyContent: 'center', flexDirection: 'column'}}>
      <div style={{fontFamily: BB_FONT, fontSize: 46, letterSpacing: '0.14em', color: '#F4F1E8', textAlign: 'center', lineHeight: 1.35, maxWidth: 940, opacity: k, whiteSpace: 'pre-line'}}>{line.slice(0, Math.floor((f - from) * 2.2))}</div>
      <div style={{marginTop: 40, fontFamily: BB_FONT, fontSize: 30, letterSpacing: '0.24em', color: LIME, opacity: kk(f, from + 26, from + 36)}}>{cta}</div>
      <div style={{position: 'absolute', bottom: 120, fontFamily: BB_FONT, fontSize: 20, letterSpacing: '0.5em', color: '#fff', opacity: 0.35 * k}}>@GOATOFUGC</div>
    </AbsoluteFill>
  );
};

/* ---------- the virality contract ---------- */
export type ViralSpec = {
  id: string; dur: number; world: string; ending: string;                // each story: its own world and its own kind of ending (enforced)
  hook: {counters: boolean; motionFrom0: boolean; question: string};   // frame 1 must already ask a question
  duo: {you: boolean; bro: boolean};                                     // two named characters → tag-a-friend
  bubbles: number;                                                       // short slang lines
  shots: Shot[];                                                         // ≥ 3 distinct shot kinds, ≥ 1 swoop to close
  twistAt: number;                                                       // subversion between 50% and 85%
  uiBreak: boolean;                                                      // the UI itself reacts (crack/glitch/drop)
  crowdReact: number;                                                    // crowd reaction bubbles
  end: {line: string; cta: string; at: number};                          // CTA must start with TAG
};
const WORLDS = new Map<string, string>(), ENDINGS = new Map<string, string>();
export const assertViral = (v: ViralSpec) => {
  const bad: string[] = [];
  if (!v.hook.counters || !v.hook.motionFrom0 || !v.hook.question) bad.push('hook: counters + motion + a question on frame 1');
  if (!v.duo.you || !v.duo.bro) bad.push('duo: YOU + BRO');
  if (v.bubbles < 3) bad.push('≥3 dialogue bubbles');
  const kinds = new Set(v.shots.map((s) => s.kind)); if (kinds.size < 4) bad.push(`≥4 camera move kinds (has ${[...kinds].join(',')})`);
  if (WORLDS.has(v.world) && WORLDS.get(v.world) !== v.id) bad.push(`world "${v.world}" already used by ${WORLDS.get(v.world)}`); WORLDS.set(v.world, v.id);
  if (ENDINGS.has(v.ending) && ENDINGS.get(v.ending) !== v.id) bad.push(`ending "${v.ending}" already used by ${ENDINGS.get(v.ending)}`); ENDINGS.set(v.ending, v.id);
  if (!v.shots.some((s) => s.kind === 'close')) bad.push('a swoop into a close shot');
  if (v.twistAt < v.dur * 0.5 || v.twistAt > v.dur * 0.85) bad.push(`twist between 50% and 85% (at ${(v.twistAt / v.dur * 100).toFixed(0)}%)`);
  if (!v.uiBreak) bad.push('UI break on the payoff');
  if (v.crowdReact < 2) bad.push('≥2 crowd reaction bubbles');
  if (!/^TAG /.test(v.end.cta)) bad.push('CTA must start with "TAG "');
  if (v.end.at > v.dur - 60) bad.push('end card needs ≥2 s on screen');
  if (v.dur < 18 * FPS || v.dur > 26 * FPS) bad.push('duration 18–26 s');
  if (bad.length) throw new Error(`[${v.id}] fails the virality contract: ${bad.join(' · ')}`);
  return v;
};
export const Frame: React.FC<{children: React.ReactNode; fadeOut?: number}> = ({children, fadeOut = 0}) => (
  <AbsoluteFill style={{background: '#000'}}>{children}<AbsoluteFill style={{background: '#000', opacity: fadeOut, pointerEvents: 'none'}} /></AbsoluteFill>
);
export const Vignette: React.FC = () => <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, transparent 55%, rgba(0,0,0,0.55) 100%)', pointerEvents: 'none'}} />;
export const useF = () => useCurrentFrame();

/* ---------- shared world helpers ---------- */
/* instanced props (holes, mounds, coins, bricks…) */
export type InstItem = {p: V3; s?: V3 | number; r?: V3};
export const Inst: React.FC<{id: string; geo: () => THREE.BufferGeometry; c: string; items: InstItem[]; max?: number; r?: number; m?: number; e?: number; shadow?: boolean}> = ({id, geo, c, items, max = 600, r = 0.6, m = 0, e = 0, shadow = true}) => {
  const mesh = useMemo(() => new THREE.InstancedMesh(geo(), new THREE.MeshStandardMaterial({color: c, roughness: r, metalness: m, emissive: e ? c : '#000', emissiveIntensity: e}), max), [id, c, max, r, m, e]);
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  items.slice(0, max).forEach((it, i) => { const sv = it.s ?? 1; if (typeof sv === 'number') sc.set(sv, sv, sv); else sc.set(...sv); eu.set(...(it.r ?? [0, 0, 0])); q.setFromEuler(eu); ps.set(...it.p); mm.compose(ps, q, sc); mesh.setMatrixAt(i, mm); });
  mesh.count = Math.min(max, items.length); mesh.instanceMatrix.needsUpdate = true; mesh.castShadow = shadow; mesh.receiveShadow = true;
  return <primitive object={mesh} />;
};
export const faceTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
/* local (figure-space) point → world, for props held in hands */
export const toWorld = (p: V3, ry: number, local: V3): V3 => [p[0] + local[0] * Math.cos(ry) + local[2] * Math.sin(ry), p[1] + local[1], p[2] - local[0] * Math.sin(ry) + local[2] * Math.cos(ry)];
export const outBack = (x: number) => { const t = clamp01(x), c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
export const money = (n: number) => '£' + Math.floor(n).toLocaleString('en-GB');

/* choose n members that sit inside a screen box under camera c (for crowd reaction bubbles) */
export const pickOnScreen = (c: Cam, pts: V3[], n: number, box: [number, number, number, number] = [180, 520, 900, 1500]): number[] => {
  const out: number[] = []; const used: [number, number][] = [];
  for (let i = 0; i < pts.length && out.length < n; i++) { const [x, y, ok] = project(c, [pts[i][0], pts[i][1] + 1.4, pts[i][2]]); if (!ok || x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue;
    if (used.some(([ux, uy]) => Math.abs(ux - x) < 260 && Math.abs(uy - y) < 150)) continue; used.push([x, y]); out.push(i); }
  return out;
};
/* flat ribbon along a polyline (roads, paths, rivers) */
export const Ribbon: React.FC<{pts: V3[]; w: number; c: string; y?: number; r?: number}> = ({pts, w, c, y = 0.01, r = 0.85}) => {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const N = 160; const pos: number[] = []; const idx: number[] = [];
    for (let i = 0; i <= N; i++) { const p = curve.getPoint(i / N); const t = curve.getTangent(i / N); const n = new THREE.Vector3(-t.z, 0, t.x).normalize().multiplyScalar(w / 2);
      pos.push(p.x + n.x, y, p.z + n.z, p.x - n.x, y, p.z - n.z); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }, [JSON.stringify(pts), w, y]);
  return <mesh geometry={geo} receiveShadow><meshStandardMaterial color={c} roughness={r} side={THREE.DoubleSide} /></mesh>;
};
export const along = (pts: V3[], t: number): V3 => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const p = c.getPoint(clamp01(t)); return [p.x, p.y, p.z]; };
export const heading = (pts: V3[], t: number) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))); const d = c.getTangent(clamp01(t)); return Math.atan2(d.x, d.z); };
/* burst of particles from a point (confetti, splash, sparks, debris) */
export const Burst3: React.FC<{f: number; t0: number; at: V3; n?: number; c?: string | string[]; speed?: number; up?: number; g?: number; size?: number; dur?: number; box?: boolean; seed?: number}> = ({f, t0, at, n = 40, c = LIME, speed = 0.12, up = 0.18, g = 0.008, size = 0.06, dur = 60, box, seed = 1}) => {
  const lf = f - t0; if (lf < 0 || lf > dur) return null;
  return <group>{Array.from({length: n}).map((_, i) => {
    const a = rnd(i * 3 + seed) * Math.PI * 2, sp = speed * (0.4 + rnd(i * 5 + seed)); const vy = up * (0.5 + rnd(i * 7 + seed));
    const p: V3 = [at[0] + Math.cos(a) * sp * lf, Math.max(0, at[1] + vy * lf - g * lf * lf), at[2] + Math.sin(a) * sp * lf];
    const col = Array.isArray(c) ? c[i % c.length] : c;
    return <mesh key={i} position={p} rotation={[lf * 0.2 + i, lf * 0.3, 0]} castShadow>{box ? <boxGeometry args={[size, size * 0.3, size * 0.7]} /> : <sphereGeometry args={[size * 0.6, 8, 6]} />}<M c={col} /></mesh>; })}</group>;
};
/* animated water surface */
export const Water: React.FC<{f: number; size?: number; seg?: number; c?: string; amp?: number; y?: number; speed?: number; r?: number}> = ({f, size = 80, seg = 80, c = '#2A6E9E', amp = 0.12, y = 0, speed = 1, r = 0.18}) => {
  const geo = useMemo(() => new THREE.PlaneGeometry(size, size, seg, seg), [size, seg]);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), yy = pos.getY(i); pos.setZ(i, (Math.sin(x * 0.6 + f * 0.05 * speed) + Math.sin(yy * 0.45 - f * 0.04 * speed) * 0.7 + Math.sin((x + yy) * 1.3 + f * 0.09 * speed) * 0.25) * amp); }
  pos.needsUpdate = true; geo.computeVertexNormals();
  return <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} position={[0, y, 0]} receiveShadow><meshStandardMaterial color={c} roughness={r} metalness={0.1} /></mesh>;
};
export const Box: React.FC<{p: V3; s: V3; c: string; r?: number; ry?: number; rx?: number; rz?: number; e?: number; m?: number}> = ({p, s, c, r = 0.7, ry = 0, rx = 0, rz = 0, e = 0, m = 0}) =>
  <mesh position={p} rotation={[rx, ry, rz]} castShadow receiveShadow><boxGeometry args={s} /><M c={c} r={r} e={e} m={m} /></mesh>;
