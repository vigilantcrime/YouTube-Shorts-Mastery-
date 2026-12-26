// One object, held still in the middle of the page. Scroll turns it, lights it and opens it.
import * as T from 'three';
import { build, REIN, W, H, DW, DH } from './phone.js';
import { studio, light } from './studio.js';
import word from './word.json';
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)],
  root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
  FOV = 24,
  TAN = Math.tan((FOV * Math.PI) / 360),
  PI = Math.PI;
const lerp = (a, b, t) => a + (b - a) * t,
  cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// each scene has a light: its colour, and the deeper colour it falls away into
const GOLD = [0xff7410, 0xc81200],
  RED = [0xff2a10, 0xa8002c],
  BLUE = [0x2f7dff, 0x1c12ff],
  PINK = [0xff2a78, 0x7a10ff],
  VIOLET = [0x8c4dff, 0x3a08ff];
// x and y are fractions of half the view, h is the phone's height as a fraction of the view. L: wide screens, P: phones.
// vis: how much of the phone, from its top, has to stay in sight above the words on a phone screen
const SC = [
  { id: 'top', scr: 0, acc: GOLD, glow: 1, word: 1, vis: 0.69, L: { x: 0.42, y: -0.05, h: 0.84, rx: 0.05, ry: -0.44, rz: 0 }, P: { x: 0, rx: 0.05, ry: -0.36, rz: 0 }, dr: 0.2 },
  { id: 'meal', scr: 1, acc: RED, glow: 1, vis: 0.68, L: { x: 0.45, y: -0.45, h: 1.2, rx: 0.02, ry: -0.32, rz: 0.02 }, P: { x: 0, rx: 0.02, ry: -0.26, rz: 0 }, dr: 0.34 },
  { id: 'police', scr: 2, acc: BLUE, glow: 1, vis: 0.66, L: { x: -0.46, y: -0.45, h: 1.2, rx: 0.02, ry: 0.36, rz: -0.02 }, P: { x: 0, rx: 0.02, ry: 0.28, rz: 0 }, dr: -0.34 },
  { id: 'insta', scr: 3, acc: PINK, glow: 1, vis: 0.56, L: { x: 0.45, y: -0.45, h: 1.2, rx: 0.03, ry: -0.36, rz: 0.02 }, P: { x: 0, rx: 0.03, ry: -0.28, rz: 0 }, dr: 0.34 },
  { id: 'lock', scr: 7, acc: GOLD, glow: 1, L: { x: 0.92, y: -0.04, h: 1.62, rx: 0.1, ry: PI + 0.42, rz: -PI / 2 }, P: { x: 0.9, y: 0.36, h: 1.0, rx: 0.08, ry: PI + 0.32, rz: -PI / 2 }, dr: -0.3 },
  { id: 'inside', scr: 7, acc: GOLD, glow: 1.9, L: { x: 0.0, y: -0.19, h: 0.55, rx: 0.1, ry: 2 * PI - 0.92, rz: 0 }, P: { x: 0.0, y: 0.3, h: 0.32, rx: 0.1, ry: 2 * PI - 0.92, rz: 0 }, dr: 0.12, ex: 1 },
  { id: 'stick', scr: 4, acc: VIOLET, glow: 1, vis: 0.72, L: { x: -0.42, y: -0.07, h: 0.84, rx: 0.03, ry: 2 * PI + 0.34, rz: 0 }, P: { x: 0, rx: 0.03, ry: 2 * PI + 0.26, rz: 0 }, dr: -0.24 },
  { id: 'close', scr: 0, acc: GOLD, glow: 1, word: 1, vis: 0.69, L: { x: 0.42, y: -0.05, h: 0.84, rx: 0.05, ry: 2 * PI - 0.44, rz: 0 }, P: { x: 0, rx: 0.05, ry: 2 * PI - 0.36, rz: 0 }, dr: 0.2 },
];
// ---- the combination. The dial's mark lands on each of the four results: 44.5, 59.8, 10.7, 37.6
const TURN = [0, 0.445, -0.402, 0.107, -0.624],
  STEP = 4.3;
const crack = (f) => {
  const x = cl(f) * STEP,
    i = Math.min(3, Math.floor(x));
  return lerp(TURN[i], TURN[i + 1], ease(cl((x - i) / 0.72)));
};
const cracked = (f) => [0, 1, 2, 3].filter((i) => cl(f) * STEP >= i + 0.6).length;
const SCR = ['hero', 'meal', 'police', 'insta', 'sm1', 'sm2', 'sm3', 'cr-prompts'],
  PL = ['cr-formats', 'cr-job', 'cr-skills', 'cr-beams'];
let r,
  s,
  cam,
  ph,
  back,
  floor,
  shade,
  wd,
  wm,
  key,
  veil,
  portrait = false,
  vw = 1,
  vh = 1,
  sv = 1,
  wordY = 0,
  keys = [],
  calls = [],
  tex = [],
  blank;
function glyphs() {
  const G = [];
  for (const g of word.g) {
    const sp = new T.ShapePath();
    for (const [op, a] of g) {
      if (op === 'm') sp.moveTo(...a[0]);
      else if (op === 'l') sp.lineTo(...a[0]);
      else if (op === 'q') {
        for (let i = 0; i < a.length - 1; i++) {
          const q = a[i],
            e = i === a.length - 2 ? a[i + 1] : [(q[0] + a[i + 1][0]) / 2, (q[1] + a[i + 1][1]) / 2];
          sp.quadraticCurveTo(...q, ...e);
        }
      } else if (op === 'c' && a.length) sp.bezierCurveTo(...a[0], ...a[1], ...a[2]);
    }
    G.push(...sp.toShapes());
  }
  const g = new T.ShapeGeometry(G, 24);
  g.translate(-word.w / 2, -word.h / 2, 0);
  return g;
}
const NOISE = 'float n21(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
function stage() {
  s = new T.Scene();
  s.background = new T.Color(0);
  s.environment = studio(r);
  cam = new T.PerspectiveCamera(FOV, 1, 5, 420);
  const V = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  back = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      depthWrite: false,
      uniforms: { c: { value: new T.Color() }, e: { value: new T.Color() }, k: { value: 1 }, a: { value: new T.Vector2(1, 1) } },
      vertexShader: V,
      fragmentShader:
        NOISE +
        'uniform vec3 c,e;uniform float k;uniform vec2 a;varying vec2 v;void main(){vec2 q=(v-.5)*a;float d=dot(q*vec2(1.,.8),q*vec2(1.,.8));vec3 o=(c*exp(-d*21.)*.50+mix(c,e,.7)*exp(-d*7.5)*.13+e*exp(-d*2.6)*.03)*k;o=o/(1.+o*.55);o=pow(o,vec3(.4545));o+=(n21(gl_FragCoord.xy)-.5)/170.;gl_FragColor=vec4(o,1.);}',
    }),
  );
  back.renderOrder = -10;
  s.add(back);
  const pool = (c, p) =>
    new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { c: { value: new T.Color(c) }, e: { value: new T.Color(c) }, k: { value: 1 } },
        vertexShader: V,
        fragmentShader:
          NOISE +
          `uniform vec3 c,e;uniform float k;varying vec2 v;void main(){float d=length(v-.5)*2.;float g=pow(max(0.,1.-d),${p});gl_FragColor=vec4(pow(mix(e,c,smoothstep(0.,.55,g)),vec3(.4545)),clamp(g*k+(n21(gl_FragCoord.xy)-.5)/120.*step(.004,g),0.,1.));}`,
      }),
    );
  floor = pool(0xffffff, '2.1');
  shade = pool(0, '1.3');
  s.add(floor, shade);
  floor.renderOrder = -6;
  shade.renderOrder = -5;
  wm = new T.ShaderMaterial({
    depthWrite: false,
    uniforms: { c: { value: new T.Color() }, lit: { value: 0 }, px: { value: 0 } },
    vertexShader:
      'varying vec2 p;varying vec4 w;void main(){p=position.xy;w=modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform vec3 c;uniform float lit,px;varying vec2 p;varying vec4 w;void main(){float x=p.x/${word.w.toFixed(3)}+.5,y=p.y/${word.h.toFixed(3)}+.5;float on=smoothstep(x-.002,x+.002,lit*1.01);
vec3 o=mix(vec3(.30,.010,.0),vec3(.86,.075,.002),smoothstep(0.,.42,x));o=mix(o,vec3(1.,.27,.012),smoothstep(.3,.72,x));o=mix(o,vec3(1.,.56,.09),smoothstep(.66,1.,x));o*=mix(.5,1.12,smoothstep(0.,1.,y));
float sh=1.-.55*exp(-pow((w.x-px)/3.8,2.));o*=sh;float edge=exp(-abs(x-lit*1.01)*90.)*step(lit,.999);gl_FragColor=vec4(pow(clamp(o*on+vec3(1.,.5,.2)*edge*on,0.,1.),vec3(.4545)),1.);}`,
  });
  wd = new T.Mesh(glyphs(), wm);
  wd.renderOrder = -8;
  s.add(wd);
  veil = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: { c: { value: new T.Color() }, y: { value: -2 }, s: { value: 0.2 } },
      vertexShader: 'varying float h;void main(){h=position.y;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:
        NOISE +
        'uniform vec3 c;uniform float y,s;varying float h;void main(){float a=1.-smoothstep(y+s*.3,y+s,h);gl_FragColor=vec4(pow(c,vec3(.4545))+(n21(gl_FragCoord.xy)-.5)/170.,a);}',
    }),
  );
  veil.frustumCulled = false;
  veil.renderOrder = 50;
  s.add(veil);
  key = new T.DirectionalLight(0xffffff, 1.7);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 44 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  s.add(key, key.target);
  ph = build(blank);
  s.add(ph.phone);
}
// the 4K screens go to large displays; a phone gets the size it can actually show
const big = () => (portrait ? vw * pr * 0.8 > 1200 : Math.max(vw, vh) * pr > 1900) && (navigator.deviceMemory || 8) >= 8;
const load = (f, hi) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.decoding = 'async';
    i.onload = () =>
      i
        .decode()
        .catch(() => {})
        .then(() => {
          const t = new T.Texture(i);
          t.colorSpace = T.SRGBColorSpace;
          t.anisotropy = Math.min(16, r.capabilities.getMaxAnisotropy());
          t.needsUpdate = true;
          ok(t);
        });
    i.onerror = no;
    i.src = 'scr/' + f + (hi ? '-4k' : '') + '.webp';
  });
// ---- layout: where each scene starts and stops holding still
function measure() {
  // the tall and short heights of the window, so a phone's address bar can come and go without moving anything
  const q = $('#rule').children;
  vw = root.clientWidth;
  vh = q[0].offsetHeight;
  sv = q[1].offsetHeight;
  portrait = vw / sv < 0.92;
  root.classList.toggle('tall', portrait);
  const y = scrollY;
  keys = [];
  for (const c of SC) {
    const e = document.getElementById(c.id);
    if (!e) continue;
    const b = e.getBoundingClientRect(),
      t = b.top + y,
      P = { ...(portrait ? c.P : c.L) };
    if (portrait) {
      const cp = $('.copy', e),
        top = sv - parseFloat(getComputedStyle(cp.parentNode).paddingBottom) - cp.offsetHeight,
        wh = ((vw * 0.9) / word.w) * word.h,
        r1 = top - 30;
      let r0 = 70;
      if (c.word) {
        wordY = 1 - (2 * (74 + wh / 2)) / vh;
        r0 = 74 + wh * 0.62;
      }
      let hp = Math.min((r1 - r0) * 0.96, vw * 1.3),
        mid = (r0 + r1) / 2;
      P.v = -1.4;
      if (c.vis) {
        // as large as it can be with the part that matters above the words; the rest goes down into the dark
        hp = Math.min((r1 - r0) / c.vis, ((vw * 0.8) / W) * H);
        mid = Math.max(r0, r1 - hp * 0.93) + hp / 2;
        P.v = 1 - (2 * (r1 + 26)) / vh;
      }
      if (c.id === 'lock') {
        hp = (Math.min((r1 - r0) * 0.92, vw * 1.02) / W) * H;
        P.x = ((2.5 / H) * hp * Math.cos(0.32)) / (vw / 2);
      }
      if (c.ex) hp = Math.min((r1 - r0) * 0.9, vw * 1.02);
      P.h = hp / vh;
      P.y = 1 - (2 * mid) / vh;
    } else if (c.id === 'lock') {
      P.h = Math.min(1.5, (0.8 * vw) / vh);
      P.x = 0.07 + ((P.h * vh) / vw) * 0.94;
    } else if (c.word && vw / vh < 1.45) {
      P.h *= 0.84; // a squarer window: keep the word readable behind the phone
      P.x += 0.05;
    }
    if (!portrait && vh < 480 && !c.ex) {
      P.h *= c.vis ? 0.86 : 0.92; // a phone on its side: stay clear of the header
      P.y -= c.vis ? 0.1 : 0.06;
    }
    P.v ??= -1.4;
    keys.push({ c, a: Math.max(0, t), b: Math.max(0, t + b.height - sv), P });
  }
  const f = $('#flat').getBoundingClientRect();
  flat = [f.top + y, f.bottom + y];
  if (r) {
    r.setSize(vw, vh, false);
    cam.aspect = vw / vh;
    cam.updateProjectionMatrix();
  }
  want = true;
}
let flat = [0, 0],
  want = true,
  cur = 0,
  goal = 0,
  last = 0,
  mx = 0,
  my = 0,
  tx = 0,
  ty = 0,
  intro = still ? 1 : 0,
  t0 = 0,
  pick = 0,
  pickFrom = 0,
  pickT = 1,
  pr = 1,
  slow = 0,
  frames = 0,
  booted = false;
const col = new T.Color(),
  deep = new T.Color(),
  rimC = new T.Color(),
  KEYC = new T.Color(1, 0.965, 0.92),
  FILL = new T.Color(0.8, 0.9, 1),
  c2 = new T.Color();
function pose(y) {
  let i = 0;
  while (i < keys.length - 1 && y > keys[i].b) i++;
  let A,
    B,
    t = 0,
    hold = 0;
  if (y >= keys[i].a || i === 0) {
    A = B = keys[i];
    hold = keys[i].b > keys[i].a ? cl((y - keys[i].a) / (keys[i].b - keys[i].a)) : 0.5;
  } else {
    A = keys[i - 1];
    B = keys[i];
    t = cl((y - A.b) / (B.a - A.b));
  }
  const e = still ? +(t >= 0.5) : ease(t),
    a = A.P,
    b = B.P,
    L = (k) => lerp(a[k], b[k], e),
    q = (o, k, d) => o.c[k] ?? d;
  const o = {};
  for (const k of ['x', 'y', 'rx', 'rz', 'v']) o[k] = L(k);
  o.h = Math.exp(lerp(Math.log(a.h), Math.log(b.h), e));
  const hA = still ? 0 : A === B ? hold - 0.5 : 0.5,
    hB = still ? 0 : A === B ? hold - 0.5 : -0.5;
  o.ry = lerp(a.ry + A.c.dr * hA, b.ry + B.c.dr * hB, e);
  const lk = (K, h) => (K.c.id === 'lock' ? crack(still ? 1 : h + 0.5) : keys.indexOf(K) > LOCK() ? TURN[4] : 0);
  o.dial = lerp(lk(A, hA), lk(B, hB), e);
  o.open = A.c.id === 'lock' ? (still ? 4 : cracked(hA + 0.5)) : keys.indexOf(A) > LOCK() ? 4 : 0;
  o.ex = lerp(q(A, 'ex', 0), q(B, 'ex', 0), A.c.id === 'lock' && !still ? ease(cl((t - 0.3) / 0.7)) : e);
  o.glow = lerp(A.c.glow, B.c.glow, e);
  col.set(A.c.acc[0]).lerp(c2.set(B.c.acc[0]), e);
  deep.set(A.c.acc[1]).lerp(c2.set(B.c.acc[1]), e);
  o.sa = A.c.scr;
  o.sb = B.c.scr;
  o.wipe = A === B ? 0 : still ? +(t >= 0.5) : cl((t - 0.3) / 0.4);
  o.word = A === B ? A.c.word : 0;
  o.wordShift = 0;
  // the word belongs to the page: it leaves with it
  const w = A.c.word && A !== B ? A : B.c.word && A !== B ? B : A.c.word ? A : null;
  o.w = w ? 1 : 0;
  if (w) o.wordShift = ((y < w.a ? y - w.a : y > w.b ? y - w.b : 0) / vh) * 2;
  o.i = A === B ? i : t < 0.5 ? i - 1 : i;
  o.k = i;
  o.hold = hold;
  o.on = A === B;
  o.t = t;
  return o;
}
const LOCK = () => keys.findIndex((k) => k.c.id === 'lock');
const v3 = new T.Vector3();
function draw(now) {
  const o = pose(cur),
    I = intro,
    k = ease(I),
    d = H / (o.h * 2 * TAN),
    hh = d * TAN,
    hw = hh * cam.aspect;
  const px = o.x * hw,
    py = o.y * hh;
  cam.position.set(tx * 0.9, ty * 0.6 + 0.4, d);
  cam.lookAt(0, 0, 0);
  ph.phone.position.set(px, py, 0);
  ph.phone.rotation.set(o.rx + ty * 0.03, o.ry + tx * 0.06 - (1 - k) * 1.15, o.rz);
  ph.dial.rotation.z = o.dial * 2 * PI;
  // open it up: front, four pages, frame, back
  const ex = o.ex,
    G = portrait ? 2.2 : 5.4;
  ph.front.position.z = ex * G * 2.5;
  ph.plates.forEach((p, i) => {
    p.visible = ex > 0.02;
    p.position.z = ex * G * (1.5 - i);
  });
  ph.body.position.z = -ex * G * 1.0 * 0.0 - ex * G * 2.5;
  ph.back.position.z = -ex * G * 2.5;
  const S = o.sa,
    Q = o.sb;
  let sa = tex[S] || blank,
    sb = tex[Q] || blank,
    wi = o.wipe;
  const P4 = (j) => tex[4 + j] || blank;
  if (S === 4) sa = P4(pick);
  if (Q === 4) sb = P4(pick);
  if (S === 4 && Q === 4 && pickT < 1) {
    sa = P4(pickFrom);
    sb = P4(pick);
    wi = ease(pickT);
  }
  ph.u.sA.value = sa;
  ph.u.sB.value = sb;
  ph.u.wipe.value = wi;
  ph.u.beam.value.copy(col).multiplyScalar(1.3).addScalar(0.1);
  ph.u.gain.value = cl(I * 5);
  back.position.set(px * 0.55, py * 0.4, -14);
  const bh = (d + 14) * TAN * 2.6,
    bw = bh * Math.max(1, cam.aspect);
  back.scale.set(bw, bh, 1);
  {
    const z = portrait ? 1.7 : 1.3;
    back.material.uniforms.a.value.set((bw / bh) * z, z);
  }
  back.material.uniforms.c.value.copy(col);
  back.material.uniforms.e.value.copy(deep);
  back.material.uniforms.k.value = o.glow * cl((I - 0.15) * 2);
  veil.material.uniforms.y.value = o.v;
  veil.material.uniforms.s.value = 190 / vh;
  veil.material.uniforms.c.value.copy(deep).multiplyScalar(0.012 * o.glow);
  const fy = py - (Math.abs(Math.cos(o.rz)) * H) / 2 - (Math.abs(Math.sin(o.rz)) * W) / 2 - 1.0,
    op = 1 - ex * 0.35;
  // the pool of light and the shadow lie behind the object, so they never cut into it
  const fk = (d + 13.8) / d;
  floor.position.set(px * fk, fy * fk, -13.8);
  floor.scale.set(lerp(27, 40, ex) * fk, 5.2 * fk, 1);
  floor.material.uniforms.c.value.copy(col);
  floor.material.uniforms.e.value.copy(deep);
  floor.material.uniforms.k.value = 0.72 * o.glow * cl((I - 0.15) * 2) * op;
  shade.position.set(px * fk, (fy + 0.05) * fk, -13.7);
  shade.scale.set(lerp(lerp(9.5, 21, Math.abs(Math.sin(o.rz))), 30, ex) * fk, 1.15 * fk, 1);
  shade.material.uniforms.k.value = 0.95;
  wd.visible = !!o.w && (portrait || vh >= 480);
  if (o.w) {
    const D = d + 6,
      ww = 2 * D * TAN * cam.aspect * 0.9,
      sc = portrait ? ww / word.w : Math.min(ww / word.w, (2 * D * TAN * 0.36) / word.h);
    wd.scale.setScalar(sc);
    const top = portrait ? wordY : 0.5;
    wd.position.set(0, D * TAN * (top + o.wordShift), -6);
    wm.uniforms.lit.value = cl((I - 0.25) / 0.55);
    wm.uniforms.px.value = px;
    wm.uniforms.c.value.copy(col);
  }
  key.position.set(px - 6, py + 11, 10);
  key.target.position.set(px, py, 0);
  key.intensity = 1.7 * cl((I - 0.1) * 3);
  s.environmentIntensity = cl((I - 0.1) * 2.2);
  s.environmentRotation.y = tx * 0.12 - (1 - k) * 0.9;
  light(KEYC, FILL, rimC.copy(col).multiplyScalar(0.62));
  // opened out, the pages are read at an angle: hold the reflections back further
  REIN.value = lerp(20, 120, ex);
  r.render(s, cam);
  labels(o);
  words(o);
  const lit = still || o.i > 2 ? 4 : o.i + 1;
  if (lit !== litN) root.dataset.lit = litN = lit;
  if (o.open !== openN) root.dataset.open = openN = o.open;
  window.__tri = r.info.render.triangles;
  return o;
}
// ---- callouts: a dot on the object, a line, a few words
function labels(o) {
  ph.phone.updateMatrixWorld();
  const id = keys[o.i]?.c.id;
  for (const c of calls) {
    const on = c.sec === id && (o.on || (c.sec === 'inside' ? o.t > 0.93 : false)) && !portrait && intro >= 1;
    if (on !== c.on) {
      c.on = on;
      c.el.classList.toggle('on', on);
    }
    if (!on && !c.was) continue;
    c.was = on;
    const p =
      c.part === 'scr'
        ? v3.set((c.u - 0.5) * DW, (0.5 - c.v) * DH, 0.45).applyMatrix4(ph.front.matrixWorld)
        : c.part === 'front'
          ? v3.set(0, H / 2 - 0.1, 0.4).applyMatrix4(ph.front.matrixWorld)
          : c.part === 'back'
            ? v3
                .set(0, H / 2 - 0.1, -0.4)
                .applyMatrix4(ph.phone.matrixWorld)
                .setZ(0)
            : v3.set(0, H / 2 - 0.2, 0).applyMatrix4(ph.plates[c.n].matrixWorld);
    if (c.part === 'back') {
      v3.set(0, H / 2, 0.4).applyMatrix4(ph.back.matrixWorld);
    }
    v3.project(cam);
    c.el.style.transform = `translate3d(${((v3.x * 0.5 + 0.5) * vw).toFixed(1)}px,${((0.5 - v3.y * 0.5) * vh).toFixed(1)}px,0)`;
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1e3 || 0.016);
  last = now;
  goal = scrollY;
  if (document.hidden) return;
  if (intro < 1) {
    if (!t0) t0 = now;
    intro = cl((now - t0) / 1500);
    want = true;
  }
  if (pickT < 1) {
    pickT = cl(pickT + dt / 0.55);
    want = true;
  }
  const g = still ? 1 : 1 - Math.exp(-dt * 13);
  if (Math.abs(goal - cur) > 0.15) {
    cur += (goal - cur) * g;
    want = true;
  } else if (cur !== goal) {
    cur = goal;
    want = true;
  }
  if (Math.abs(mx - tx) + Math.abs(my - ty) > 0.0015) {
    tx += (mx - tx) * (1 - Math.exp(-dt * 6));
    ty += (my - ty) * (1 - Math.exp(-dt * 6));
    want = true;
  }
  if (!want) return;
  if (cur > flat[0] && cur + vh < flat[1]) {
    want = false;
    words(null);
    return;
  }
  want = false;
  draw(now);
  // keep it smooth: give up a little sharpness before giving up a frame
  if (booted) {
    frames++;
    if (dt > 0.024) slow++;
    if (frames >= 24) {
      if (slow > 10 && pr > 1) {
        pr = Math.max(1, pr - 0.25);
        r.setPixelRatio(pr);
        r.setSize(vw, vh, false);
      }
      frames = slow = 0;
    }
  }
}
// ---- the words. Each block stands still; its lines are drawn up into place and drawn out again, in step with the object.
// Nothing scrolls past anything else, and nothing fades.
let sets = [],
  litN = -1,
  openN = -1,
  scene = null;
function collect() {
  sets = keys.map((k) => {
    const cp = $('#' + k.c.id + ' .copy'),
      n = $('[data-n]', cp);
    return { cp, ch: [...cp.children], s: [], n: n && { e: n, to: +n.dataset.n, pre: n.dataset.p || '', v: null } };
  });
}
// p: -1 not here yet, 0 in place, 1 gone
function put(S, p) {
  const m = S.ch.length;
  S.ch.forEach((e, i) => {
    let q = p;
    if (p < 0) q = -(1 - ease(cl((1 + p) * (1 + 0.16 * (m - 1)) - i * 0.16)));
    else if (p > 0) q = ease(cl(p * (1 + 0.1 * (m - 1)) - i * 0.1));
    q = Math.round(q * 1e4) / 1e4;
    if (S.s[i] === q) return;
    S.s[i] = q;
    const a = (Math.abs(q) * 108).toFixed(2);
    e.style.clipPath = q === 0 ? '' : q < 0 ? `inset(-6% -4% ${a}% -4%)` : `inset(${a}% -4% -6% -4%)`;
    e.style.transform = q === 0 ? '' : `translate3d(0,${(-q * 108).toFixed(2)}%,0)`;
  });
  const on = p === 0;
  if (S.on !== on) {
    S.on = on;
    S.cp.classList.toggle('on', on);
  }
}
function words(o) {
  let id = '';
  sets.forEach((S, i) => {
    let p = i === (o ? o.k : -9) ? 0 : 1,
      c = 1;
    if (o && !o.on) {
      const t = o.t,
        far = keys[o.k].a - keys[o.k - 1].b > vh * 2.5;
      if (i === o.k - 1) p = still || far ? +(t > 0.5) : cl(t / (portrait ? 0.42 : 0.36));
      else if (i === o.k) {
        p = still || far ? -(t <= 0.5) : cl((t - (portrait ? 0.38 : 0.55)) / (portrait ? 0.5 : 0.42)) - 1;
        c = still || far ? 1 : cl((t - (portrait ? 0.4 : 0.56)) / 0.38);
      } else p = 1;
    }
    if (p === 0) id = keys[i].c.id;
    put(S, p);
    if (S.n) {
      const v = S.n.pre + Math.round(S.n.to * (1 - Math.pow(1 - c, 3))).toLocaleString('en-GB');
      if (v !== S.n.v) {
        S.n.v = v;
        S.n.e.textContent = v;
      }
    }
  });
  if (id !== scene) {
    scene = id;
    root.dataset.scene = id;
  }
}
export async function start() {
  const cv = $('#stage');
  blank = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;
  r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
  if (!r.capabilities.isWebGL2) throw Error('no webgl2');
  // drawn at the screen's own sharpness, up to the size of a 4K picture
  pr = Math.min(3, Math.max(1.5, devicePixelRatio || 1), Math.max(1, Math.sqrt(8.9e6 / (root.clientWidth * innerHeight))));
  r.setPixelRatio(pr);
  r.toneMapping = T.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFShadowMap;
  await document.fonts.load('600 40px Archivo');
  stage();
  calls = $$('.call').map((el) => ({
    el,
    sec: el.dataset.sec,
    part: el.dataset.part,
    n: +el.dataset.n || 0,
    u: +el.dataset.u || 0,
    v: +el.dataset.v || 0,
    on: false,
  }));
  measure();
  collect();
  cur = goal = scrollY;
  if (cur > vh * 0.5) intro = 1;
  tex[0] = await load(SCR[0], big());
  r.initTexture(tex[0]);
  if (r.compileAsync) await r.compileAsync(s, cam);
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(document.body);
  document.fonts.ready.then(measure);
  if (matchMedia('(hover:hover)').matches && !still)
    addEventListener(
      'pointermove',
      (e) => {
        mx = (e.clientX / vw) * 2 - 1;
        my = -((e.clientY / vh) * 2 - 1);
      },
      { passive: true },
    );
  cv.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    root.classList.add('flatgl');
  });
  root.classList.add('gl');
  measure();
  // a link reached by keyboard brings its own scene with it
  $('main')?.addEventListener('focusin', (e) => {
    const i = sets.findIndex((S) => S.cp.contains(e.target));
    if (i >= 0 && !sets[i].on) scrollTo(0, keys[i].c.id === 'close' ? keys[i].a : (keys[i].a + keys[i].b) / 2);
  });
  requestAnimationFrame(frame);
  // the rest of the screens arrive in the order they are needed
  for (let i = 1; i < SCR.length; i++)
    try {
      tex[i] = await load(SCR[i], big());
      r.initTexture(tex[i]);
      want = true;
    } catch (e) {}
  for (let i = 0; i < 4; i++)
    try {
      const t = await load(PL[i]);
      ph.plates[i].userData.m.emissiveMap = t;
      r.initTexture(t);
      want = true;
    } catch (e) {}
  booted = true;
  root.dataset.ready = '1';
}
export function choose(i) {
  if (i === pick) return;
  pickFrom = pick;
  pick = i;
  pickT = still ? 1 : 0;
  want = true;
}
if (typeof STILL !== 'undefined' && STILL)
  ((window.__still = (c, textures) => {
    keys = [{ c, a: 0, b: 0, P: c.P }];
    cur = 0;
    intro = 1;
    tx = ty = 0;
    if (textures) textures.forEach(([i, t]) => (tex[i] = t));
    draw(0);
  }),
    (window.__tex = load),
    (window.__dbg = () => ({ s, ph, T, r, cam })));
window.__heist = {
  go: (y) => {
    scrollTo(0, y);
    cur = goal = scrollY;
    intro = 1;
    want = true;
    tx = ty = mx = my = 0;
    return draw(0).i;
  },
  keys: () => keys.map((k) => [k.c.id, k.a, k.b]),
  pick: choose,
  intro: (v) => {
    intro = v;
    draw(0);
  },
};
