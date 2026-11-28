/* The three cinematic reconstructions (built in three.js, labelled RECONSTRUCTION on screen).
   R1 Unit 7 at pre-dawn (jib swing) · R2 the vault (pedestal lift between racking) · R3 the smelter (pour-follow). */
import React, {useMemo} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useThree} from '@react-three/fiber';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {Easing} from 'remotion';
import {W, H, BM} from './map';

const io = Easing.inOut(Easing.cubic);
const k01 = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const rnd = (i: number) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

const tex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep?: [number, number]) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
};
const glowTex = (() => { let t: THREE.Texture | null = null; return () => t ?? (t = tex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,0.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128); })); })();
const Glow: React.FC<{p: [number, number, number]; s: number; c: string; o?: number}> = ({p, s, c, o = 1}) => (
  <sprite position={p} scale={[s, s, 1]}><spriteMaterial map={glowTex()} color={c} transparent opacity={o} blending={THREE.AdditiveBlending} depthWrite={false} /></sprite>
);
const Rig: React.FC<{pos: number[]; look: number[]; fov: number; roll?: number}> = ({pos, look, fov, roll = 0}) => {
  const {camera} = useThree(); const pc = camera as THREE.PerspectiveCamera;
  pc.position.set(pos[0], pos[1], pos[2]); pc.up.set(Math.sin(roll), Math.cos(roll), 0); pc.lookAt(look[0], look[1], look[2]);
  pc.fov = fov; pc.near = 0.05; pc.far = 600; pc.updateProjectionMatrix(); return null;
};
const Spot: React.FC<{pos: [number, number, number]; to: [number, number, number]; angle: number; pen: number; i: number; d: number; c: string}> = ({pos, to, angle, pen, i, d, c}) => {
  const tg = useMemo(() => new THREE.Object3D(), []); tg.position.set(to[0], to[1], to[2]); tg.updateMatrixWorld();
  return <><primitive object={tg} /><spotLight position={pos} target={tg} angle={angle} penumbra={pen} intensity={i} distance={d} decay={1.6} color={c} /></>;
};
const Env: React.FC<{i?: number}> = ({i = 1}) => {
  const {gl, scene} = useThree();
  useMemo(() => { const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; pm.dispose(); }, [gl, scene]);
  (scene as unknown as {environmentIntensity: number}).environmentIntensity = i;
  return null;
};
const Canvas3: React.FC<{children: React.ReactNode; bg: string; fog?: [string, number, number]; exp?: number; env?: number}> = ({children, bg, fog, exp = 1, env = 1}) => (
  <ThreeCanvas width={W} height={H} camera={{fov: 40, position: [0, 2, 8]}} gl={{antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: exp}}>
    <color attach="background" args={[bg]} />
    {fog && <fog attach="fog" args={fog} />}
    <Env i={env} />
    {children}
  </ThreeCanvas>
);

/* ================= R1 · UNIT 7, PRE-DAWN ================= */
const cladTex = () => tex(512, 256, (g) => {
  g.fillStyle = '#5d6672'; g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x, 0, 3, 256); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 5, 0, 2, 256); }
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(20,20,20,${0.05 + rnd(i) * 0.08})`; g.fillRect(rnd(i + 1) * 512, rnd(i + 2) * 256, 30 + rnd(i + 3) * 60, 4 + rnd(i + 4) * 40); }
}, [4, 1]);
const shutterTex = () => tex(256, 256, (g) => {
  g.fillStyle = '#7b828c'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 9) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, 256, 2); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y + 3, 256, 1); }
});
const signTex = (txt: string) => tex(512, 192, (g) => {
  g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, 512, 192); g.strokeStyle = '#1a1a1a'; g.lineWidth = 8; g.strokeRect(8, 8, 496, 176);
  g.fillStyle = '#16181c'; g.font = '120px HeroBlack, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 256, 102);
});
const tarmacTex = () => tex(512, 512, (g) => {
  g.fillStyle = '#1b1e24'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) { const v = 20 + rnd(i) * 30; g.fillStyle = `rgba(${v},${v + 2},${v + 6},0.5)`; g.fillRect(rnd(i * 3) * 512, rnd(i * 7) * 512, 2, 2); }
  for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(8,10,14,0.5)'; g.beginPath(); g.ellipse(rnd(i + 50) * 512, rnd(i + 80) * 512, 30 + rnd(i) * 60, 10 + rnd(i + 9) * 20, rnd(i + 5) * 3, 0, 7); g.fill(); }
}, [30, 30]);
const skyTex = (stops: [number, string][]) => tex(16, 512, (g) => { const r = g.createLinearGradient(0, 0, 0, 512); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, 16, 512); });

const Shed: React.FC<{x: number; z: number; w: number; d: number; h: number; clad: THREE.Texture; shut: THREE.Texture; sign?: THREE.Texture; lit?: boolean}> = ({x, z, w, d, h, clad, shut, sign, lit}) => (
  <group position={[x, 0, z]}>
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow><boxGeometry args={[w, h, d]} /><meshStandardMaterial map={clad} roughness={0.7} metalness={0.35} color="#9aa3ae" /></mesh>
    {/* shallow pitched roof */}
    <mesh position={[0, h + 0.35, 0]} rotation={[0, 0, 0]}><boxGeometry args={[w + 0.3, 0.12, d + 0.3]} /><meshStandardMaterial color="#1c2129" roughness={0.75} metalness={0.4} /></mesh>
    <mesh position={[0, h + 0.18, d / 2 + 0.16]}><boxGeometry args={[w + 0.3, 0.36, 0.06]} /><meshStandardMaterial color="#2b3038" roughness={0.5} metalness={0.5} /></mesh>
    {/* two roller shutters + pedestrian door on the front (+z) */}
    {[-w * 0.24, w * 0.18].map((sx, i) => <mesh key={i} position={[sx, 2.1, d / 2 + 0.02]}><planeGeometry args={[w * 0.3, 4.2]} /><meshStandardMaterial map={shut} roughness={0.55} metalness={0.6} color="#aeb4bd" /></mesh>)}
    <mesh position={[w * 0.42, 1.1, d / 2 + 0.02]}><planeGeometry args={[0.9, 2.2]} /><meshStandardMaterial color="#2a3a52" roughness={0.4} metalness={0.3} /></mesh>
    {sign && <mesh position={[w * 0.42, 3.6, d / 2 + 0.04]}><planeGeometry args={[1.9, 0.72]} /><meshStandardMaterial map={sign} roughness={0.5} emissive="#ffffff" emissiveIntensity={0.08} emissiveMap={sign} /></mesh>}
    {/* bulkhead lamp over the door */}
    <mesh position={[w * 0.42, 2.55, d / 2 + 0.12]}><boxGeometry args={[0.35, 0.18, 0.18]} /><meshStandardMaterial color="#222" emissive={lit ? '#ffd9a0' : '#5a4a30'} emissiveIntensity={lit ? 3 : 0.6} /></mesh>
    {lit && <Glow p={[w * 0.42, 2.55, d / 2 + 0.3]} s={1.6} c="#ffcf8a" o={0.85} />}
  </group>
);

export const R1: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const T = useMemo(() => ({clad: cladTex(), shut: shutterTex(), sign: signTex('UNIT 7'), tar: tarmacTex(), sky: skyTex([[0, '#03060f'], [0.55, '#0a1834'], [0.8, '#1d3a5c'], [0.9, '#3b5670'], [1, '#6a6a68']])}), []);
  const k = io(k01(lt, 0, dur));
  // JIB SWING: pivot behind the lens, boom swings 70° from the runway side over the roofline and drops to Unit 7's frontage
  const ang = (-1.05 + 1.25 * k); const boom = 15; const pivot: [number, number, number] = [6, 0, 34];
  const pos = [pivot[0] + Math.sin(ang) * boom, 13.5 - 7.5 * k, pivot[2] - Math.cos(ang) * boom * 0.55];
  const look = [6 - 4 * k, 2.6 + 1.6 * (1 - k), 0 - 2 * (1 - k)];
  const strobe = (i: number) => (Math.floor(lt * 2.2 * 8 - i) % 8 === 0 ? 1 : 0.12);
  const units = [-30, -15, 0, 15, 30];
  return (
    <Canvas3 bg="#050a16" fog={['#0b1528', 26, 160]} exp={1.1} env={0.07}>
      <Rig pos={pos} look={look} fov={38 - 6 * k} />
      <mesh scale={[400, 400, 400]}><sphereGeometry args={[1, 32, 16]} /><meshBasicMaterial map={T.sky} side={THREE.BackSide} fog={false} /></mesh>
      <ambientLight intensity={0.06} color="#6d86b8" />
      <hemisphereLight args={['#2a4a78', '#05070c', 0.35]} />
      <directionalLight position={[-60, 30, -80]} intensity={0.35} color="#7fa0d0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[500, 500]} /><meshStandardMaterial map={T.tar} roughness={0.18} metalness={0.55} color="#6a7286" /></mesh>
      {/* front row and a second row behind */}
      {units.map((x, i) => <Shed key={i} x={x} z={0} w={13.4} d={18} h={7.2} clad={T.clad} shut={T.shut} sign={i === 2 ? T.sign : undefined} lit={i === 2 || i === 4} />)}
      {units.map((x, i) => <Shed key={'b' + i} x={x + 7} z={-24} w={13.4} d={18} h={8} clad={T.clad} shut={T.shut} />)}
      {/* service road kerb lines */}
      {[-1, 1].map((s) => <mesh key={s} position={[0, 0.02, 14 + s * 5]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[120, 0.14]} /><meshStandardMaterial color="#c9c2a8" emissive="#3a3528" roughness={0.6} /></mesh>)}
      {/* sodium lamp posts */}
      {[-24, -8, 8, 24].map((x, i) => (
        <group key={i} position={[x, 0, 11]}>
          <mesh position={[0, 4, 0]}><cylinderGeometry args={[0.08, 0.1, 8, 8]} /><meshStandardMaterial color="#2a2d33" metalness={0.6} roughness={0.5} /></mesh>
          <mesh position={[0, 8, 0.6]}><boxGeometry args={[0.5, 0.18, 1.4]} /><meshStandardMaterial color="#111" emissive="#ff9a3c" emissiveIntensity={2.4} /></mesh>
          <pointLight position={[0, 7.6, 0.8]} intensity={140} distance={30} decay={1.6} color="#ff9440" />
          <Glow p={[0, 7.8, 0.9]} s={3.4} c="#ff9440" o={0.9} />
        </group>
      ))}
      <pointLight position={[6.6, 2.7, 9.6]} intensity={22} distance={10} color="#ffd29a" />
      {/* a box van parked on the service road (silhouette only) */}
      <group position={[-6, 0, 16]} rotation={[0, 0.2, 0]}>
        <mesh position={[0, 1.55, 0]}><boxGeometry args={[5.2, 2.5, 2.2]} /><meshStandardMaterial color="#c8ccd2" roughness={0.45} metalness={0.4} /></mesh>
        <mesh position={[3.3, 1.05, 0]}><boxGeometry args={[1.6, 1.6, 2.1]} /><meshStandardMaterial color="#b9bec6" roughness={0.35} metalness={0.5} /></mesh>
        <mesh position={[3.85, 1.4, 0]}><boxGeometry args={[0.6, 0.7, 1.9]} /><meshStandardMaterial color="#0a0f18" roughness={0.1} metalness={0.9} /></mesh>
        {[-1.6, 1.6, 3.3].map((x) => [-1.05, 1.05].map((z) => <mesh key={x + ':' + z} position={[x, 0.42, z]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.42, 0.42, 0.3, 16]} /><meshStandardMaterial color="#0c0c0c" roughness={0.8} /></mesh>))}
      </group>
      {/* perimeter fence */}
      {Array.from({length: 40}).map((_, i) => <mesh key={i} position={[-60 + i * 3, 1.3, 26]}><cylinderGeometry args={[0.04, 0.04, 2.6, 5]} /><meshStandardMaterial color="#4a5058" metalness={0.7} roughness={0.4} /></mesh>)}
      <mesh position={[0, 1.4, 26]}><planeGeometry args={[120, 2.4]} /><meshStandardMaterial color="#8a939e" transparent opacity={0.12} side={THREE.DoubleSide} /></mesh>
      {/* runway approach + edge lights beyond the estate */}
      {Array.from({length: 26}).map((_, i) => <Glow key={'e' + i} p={[-90 + i * 7.5, 0.4, -70]} s={1.4} c="#ffffff" o={0.75} />)}
      {Array.from({length: 26}).map((_, i) => <Glow key={'f' + i} p={[-90 + i * 7.5, 0.4, -86]} s={1.4} c="#ffffff" o={0.75} />)}
      {Array.from({length: 8}).map((_, i) => <Glow key={'s' + i} p={[100 + i * 6, 0.6, -78]} s={2.6 * strobe(i) + 0.6} c="#e8f2ff" o={0.9} />)}
      {Array.from({length: 30}).map((_, i) => <Glow key={'g' + i} p={[-90 + i * 6.5, 0.3, -78]} s={0.9} c="#59c06a" o={0.6} />)}
    </Canvas3>
  );
};

/* ================= R2 · THE VAULT ================= */
const barGeo = () => {
  const g = new THREE.BoxGeometry(1, 0.17, 0.3); const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * 0.86); p.setZ(i, p.getZ(i) * 0.78); }
  g.computeVertexNormals(); return g;
};
const concreteTex = () => tex(512, 512, (g) => {
  g.fillStyle = '#4b4d50'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) { const v = 55 + rnd(i) * 40; g.fillStyle = `rgba(${v},${v},${v + 3},0.35)`; g.fillRect(rnd(i * 5) * 512, rnd(i * 11) * 512, 2, 2); }
  g.strokeStyle = 'rgba(20,20,20,0.45)'; g.lineWidth = 3; for (let x = 0; x <= 512; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.moveTo(0, x); g.lineTo(512, x); g.stroke(); }
}, [8, 8]);
const meshTex = () => tex(256, 256, (g) => {
  g.clearRect(0, 0, 256, 256); g.strokeStyle = '#9aa2ac'; g.lineWidth = 3;
  for (let i = -256; i < 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); }
}, [10, 3]);
const Stack: React.FC<{x: number; z: number; layers: number; geo: THREE.BufferGeometry; mat: THREE.Material; seed: number}> = ({x, z, layers, geo, mat, seed}) => {
  const ref = useMemo(() => {
    const per = 5, mats: THREE.Matrix4[] = []; const o = new THREE.Object3D();
    for (let L = 0; L < layers; L++) {
      const cross = L % 2 === 1; const y = 0.13 + L * 0.175;
      if (!cross) for (let r = 0; r < 3; r++) for (let c = 0; c < per; c++) {
        const j = (rnd(seed + L * 31 + r * 7 + c) - 0.5) * 0.03; o.position.set(x + (r - 1) * 1.02 + j, y, z + (c - 2) * 0.32); o.rotation.set(0, j, 0); o.updateMatrix(); mats.push(o.matrix.clone());
      } else for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) {
        const j = (rnd(seed + L * 17 + r * 5 + c) - 0.5) * 0.03; o.position.set(x + (c - 4) * 0.34, y, z + (r - 0.5) * 0.78 + j); o.rotation.set(0, Math.PI / 2 + j, 0); o.updateMatrix(); mats.push(o.matrix.clone());
      }
    }
    const im = new THREE.InstancedMesh(geo, mat, mats.length); mats.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; return im;
  }, [x, z, layers, geo, mat, seed]);
  return (
    <group>
      <primitive object={ref} />
      <mesh position={[x, 0.05, z]}><boxGeometry args={[3.3, 0.1, 1.7]} /><meshStandardMaterial color="#6b5236" roughness={0.9} /></mesh>
    </group>
  );
};
export const R2: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const A = useMemo(() => ({geo: barGeo(), gold: new THREE.MeshStandardMaterial({color: '#d9a443', metalness: 1, roughness: 0.3, envMapIntensity: 1.2}), con: concreteTex(), mesh: meshTex()}), []);
  const k = io(k01(lt, 0, dur));
  // PEDESTAL LIFT: pure vertical rise; the lens stays level, the gold rises into frame from below
  const pos = [0.35, 0.35 + 2.9 * k, 7.2]; const look = [0.35 + 0.0, 0.25 + 2.2 * k - 0.9 * k, 0];
  const sweep = Math.sin(lt * 0.9) * 0.9;
  const stacks: [number, number, number][] = [[-3.6, -0.6, 9], [0, -1.2, 11], [3.6, -0.6, 8], [-1.8, -4, 12], [1.8, -4, 10], [-5.4, -4.2, 7], [5.4, -4.2, 9]];
  return (
    <Canvas3 bg="#020306" fog={['#020306', 9, 22]} exp={0.95} env={0.3}>
      <Rig pos={pos} look={look} fov={34} />
      <ambientLight intensity={0.05} />
      <Spot pos={[2.5 + sweep, 5.5, 6]} to={[sweep * 2, 0.5, -1.5]} angle={0.34} pen={0.85} i={75} d={30} c="#f4f7ff" />
      <Spot pos={[-4, 6, 2]} to={[0, 0.5, -1]} angle={0.5} pen={0.8} i={90} d={26} c="#ffd9a0" />
      <pointLight position={[0, 4.6, -2]} intensity={14} distance={12} color="#ffe2b0" />
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[60, 60]} /><meshStandardMaterial map={A.con} roughness={0.4} metalness={0.2} color="#5a5c60" /></mesh>
      {/* back wall + cage mesh */}
      <mesh position={[0, 4, -7.5]}><planeGeometry args={[30, 8]} /><meshStandardMaterial map={A.con} color="#5a5a5e" roughness={0.9} /></mesh>
      <mesh position={[0, 2.4, -6.6]}><planeGeometry args={[24, 4.8]} /><meshStandardMaterial map={A.mesh} transparent alphaTest={0.3} metalness={0.8} roughness={0.35} color="#b8c0ca" side={THREE.DoubleSide} /></mesh>
      {stacks.map(([x, z, L], i) => <Stack key={i} x={x} z={z} layers={L} geo={A.geo} mat={A.gold} seed={i * 101} />)}
      {/* dust in the beam */}
      {Array.from({length: 70}).map((_, i) => <Glow key={i} p={[(rnd(i) - 0.5) * 7 + sweep, 0.5 + rnd(i + 3) * 4.5 + Math.sin(lt * 0.6 + i) * 0.1, (rnd(i + 7) - 0.5) * 6]} s={0.05 + rnd(i + 9) * 0.05} c="#ffffff" o={0.5} />)}
    </Canvas3>
  );
};

/* ================= R3 · THE SMELTER ================= */
const steelTex = () => tex(512, 256, (g) => {
  g.fillStyle = '#3c4046'; g.fillRect(0, 0, 512, 256);
  for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${150 + rnd(i) * 60},${150 + rnd(i) * 60},${160 + rnd(i) * 60},0.06)`; g.beginPath(); const y = rnd(i * 3) * 256; g.moveTo(0, y); g.lineTo(512, y + (rnd(i) - 0.5) * 6); g.stroke(); }
  for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(10,8,6,0.25)'; g.beginPath(); g.arc(rnd(i + 5) * 512, rnd(i + 8) * 256, 4 + rnd(i) * 20, 0, 7); g.fill(); }
}, [3, 2]);
export const R3: React.FC<{lt: number; dur: number}> = ({lt, dur}) => {
  const A = useMemo(() => ({steel: steelTex(), copper: new THREE.MeshStandardMaterial({color: '#c0673a', metalness: 1, roughness: 0.34, envMapIntensity: 1.1}),
    coinGeo: new THREE.CylinderGeometry(0.1, 0.1, 0.018, 28), mould: new THREE.MeshStandardMaterial({color: '#25272b', metalness: 0.8, roughness: 0.55})}), []);
  const coins = useMemo(() => {
    const im = new THREE.InstancedMesh(A.coinGeo, A.copper, 160); const o = new THREE.Object3D();
    for (let i = 0; i < 160; i++) {
      const pile = i < 90; const a = rnd(i) * Math.PI * 2, r = pile ? Math.sqrt(rnd(i + 1)) * 0.55 : 0.4 + rnd(i + 1) * 1.3;
      o.position.set(-1.6 + Math.cos(a) * r, 0.92 + (pile ? rnd(i + 2) * 0.12 * (1 - r) : 0.01), 0.9 + Math.sin(a) * r * 0.7);
      o.rotation.set((rnd(i + 3) - 0.5) * (pile ? 0.9 : 0.12), rnd(i + 4) * 6, (rnd(i + 5) - 0.5) * (pile ? 0.9 : 0.12)); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    }
    im.instanceMatrix.needsUpdate = true; return im;
  }, [A]);
  const k = io(k01(lt, 0, dur));
  // POUR-FOLLOW: the target is locked to the falling stream's leading edge; the lens drifts down with it and slides over the coin pile
  const pourStart = 0.6, fill = k01(lt, pourStart + 0.7, dur - 0.6);
  const streamLen = Math.min(1, k01(lt, pourStart, pourStart + 0.7)) * 1.35; const tilt = 0.32 * k01(lt, 0, pourStart + 0.4);
  const lip: [number, number, number] = [0.15, 2.45, 0.2];
  const edgeY = lip[1] - streamLen;
  const pos = [1.9 - 2.4 * k, 2.85 - 1.2 * k, 3.4 - 0.4 * k]; const look = [0.15 - 0.6 * k, Math.max(edgeY, 1.15), 0.1 + 0.3 * k];
  const flick = 1 + Math.sin(lt * 23) * 0.06 + Math.sin(lt * 37) * 0.04;
  return (
    <Canvas3 bg="#070302" fog={['#0a0503', 5, 16]} exp={1.0} env={0.22}>
      <Rig pos={pos} look={look} fov={36 - 6 * k} />
      <ambientLight intensity={0.06} color="#ffb070" />
      <pointLight position={[0.2, 1.6, 0.3]} intensity={60 * flick} distance={9} decay={1.7} color="#ff8a2a" />
      <pointLight position={[0.4, 3.2, 0.6]} intensity={40 * flick} distance={8} decay={1.7} color="#ffb14a" />
      <Spot pos={[-4, 5, 3]} to={[0, 1, 0.5]} angle={0.5} pen={0.9} i={40} d={20} c="#8fb0ff" />
      {/* bench */}
      <mesh position={[0, 0.86, 0.6]}><boxGeometry args={[6, 0.12, 2.6]} /><meshStandardMaterial map={A.steel} metalness={0.85} roughness={0.42} /></mesh>
      {[-2.8, 2.8].map((x) => [-0.5, 1.7].map((z) => <mesh key={x + ':' + z} position={[x, 0.4, z]}><boxGeometry args={[0.12, 0.8, 0.12]} /><meshStandardMaterial color="#222" metalness={0.7} /></mesh>))}
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#1a1512" roughness={0.9} /></mesh>
      <mesh position={[0, 3, -2.4]}><planeGeometry args={[20, 6]} /><meshStandardMaterial color="#120d0a" roughness={0.95} /></mesh>
      {/* crucible held in tongs, tipped */}
      <group position={[lip[0] - 0.42, lip[1] - 0.1, lip[2]]} rotation={[0, 0, -0.9 * tilt - 0.15]}>
        <mesh><cylinderGeometry args={[0.36, 0.26, 0.7, 32, 1, true]} /><meshStandardMaterial color="#1c1a19" roughness={0.85} metalness={0.2} side={THREE.DoubleSide} emissive="#ff4a08" emissiveIntensity={0.12} /></mesh>
        <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[0.33, 32]} /><meshStandardMaterial color="#ffb040" emissive="#ffa030" emissiveIntensity={4} /></mesh>
        <mesh position={[0.8, 0.1, 0]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.035, 0.035, 1.6, 8]} /><meshStandardMaterial color="#2a2c30" metalness={0.9} roughness={0.35} /></mesh>
      </group>
      {/* the stream */}
      {streamLen > 0 && fill < 0.98 && <mesh position={[lip[0], lip[1] - streamLen / 2, lip[2]]}><cylinderGeometry args={[0.045, 0.03, streamLen, 12]} /><meshStandardMaterial color="#ffcf60" emissive="#ffb030" emissiveIntensity={5} /></mesh>}
      <Glow p={[lip[0], lip[1] - streamLen * 0.5, lip[2] + 0.05]} s={0.9 + streamLen * 0.6} c="#ff9a2a" o={streamLen > 0 && fill < 0.98 ? 0.8 : 0} />
      {/* ingot mould filling */}
      <group position={[lip[0], 0.98, lip[2]]}>
        <mesh><boxGeometry args={[0.9, 0.16, 0.38]} /><primitive object={A.mould} attach="material" /></mesh>
        <mesh position={[0, 0.0805, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[0.8, 0.29]} /><meshStandardMaterial color="#0b0b0c" roughness={0.9} /></mesh>
        <mesh position={[0, 0.082, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.25 + 0.75 * fill, 1, 1]}><planeGeometry args={[0.78, 0.27]} /><meshStandardMaterial color="#ffc050" emissive="#ff9020" emissiveIntensity={3.6 * (0.3 + 0.7 * fill)} metalness={0.6} roughness={0.25} /></mesh>
        <Glow p={[0, 0.2, 0.05]} s={0.6 + fill * 0.9} c="#ffa030" o={0.7 * fill} />
      </group>
      {/* earlier bars cooling beside it */}
      {[1.15, 1.55].map((x, i) => <mesh key={x} position={[x, 1.01, 0.25]} rotation={[0, 0.08 * (i ? -1 : 1), 0]}><boxGeometry args={[0.72, 0.1, 0.25]} /><meshStandardMaterial color="#d9a443" metalness={1} roughness={0.28} emissive="#6a2a00" emissiveIntensity={0.25 * (1 - i * 0.6)} /></mesh>)}
      <primitive object={coins} />
      {/* sparks */}
      {Array.from({length: 40}).map((_, i) => {
        const ph = ((lt * 0.9 + rnd(i)) % 1); const a = rnd(i + 11) * Math.PI * 2;
        return <Glow key={i} p={[lip[0] + Math.cos(a) * ph * 0.7, 1.06 + ph * (0.9 - ph) * 1.6, lip[2] + Math.sin(a) * ph * 0.5]} s={0.06} c="#ffd080" o={streamLen > 0.5 && fill < 0.98 ? (1 - ph) : 0} />;
      })}
    </Canvas3>
  );
};

/* ---------- frame: letterbox, tag, disclaimer ---------- */
export const RenderFrame: React.FC<{t: number; t0: number; t1: number; label: string; children: React.ReactNode}> = ({t, t0, t1, label, children}) => {
  const a = Math.min(k01(t, t0, t0 + 0.35), 1 - k01(t, t1 - 0.35, t1)); const bar = 140 * k01(t, t0, t0 + 0.6);
  return (
    <div style={{position: 'absolute', inset: 0, opacity: a}}>
      {children}
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: bar, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: bar, background: '#000'}} />
      <div style={{position: 'absolute', left: 56, top: 44 + Math.max(0, bar - 120), display: 'flex', gap: 14, alignItems: 'center', fontFamily: 'Mono', fontSize: 18, letterSpacing: '0.22em', color: BM.amber}}>
        <span style={{padding: '6px 12px', border: `1.5px solid ${BM.amber}`, borderRadius: 5, background: 'rgba(0,0,0,0.6)'}}>● RECONSTRUCTION</span>
        <span style={{color: 'rgba(243,239,230,0.75)'}}>{label}</span>
      </div>
      <div style={{position: 'absolute', right: 56, bottom: 46, fontFamily: 'Mono', fontSize: 15, letterSpacing: '0.12em', color: 'rgba(243,239,230,0.6)'}}>NOT ACTUAL FOOTAGE · LAYOUT ILLUSTRATIVE</div>
    </div>
  );
};
