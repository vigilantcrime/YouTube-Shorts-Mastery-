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
  VIOLET = [0x8c4dff, 0x3a08ff];
// x and y are fractions of half the view, h is the phone's height as a fraction of the view. L: wide screens, P: phones.
// vis: how much of the phone, from its top, has to stay in sight above the words on a phone screen
const SC = [
  { id: 'top', word: 1, vis: 0.69, L: { x: 0.42, y: -0.05, h: 0.84, rx: 0.05, ry: -0.44, rz: 0 }, P: { x: 0, rx: 0.05, ry: -0.36, rz: 0 }, dr: 0.2 },
  { id: 'compare', vis: 0.62, L: { x: 0.47, y: -0.2, h: 1.0, rx: 0.02, ry: -0.3, rz: 0.015 }, P: { x: 0, rx: 0.02, ry: -0.24, rz: 0 }, dr: 0.3 },
  { id: 'lock', L: { x: 0.92, y: -0.04, h: 1.62, rx: 0.1, ry: PI + 0.42, rz: -PI / 2 }, P: { x: 0.9, y: 0.36, h: 1.0, rx: 0.08, ry: PI + 0.32, rz: -PI / 2 }, dr: -0.22 },
  { id: 'inside', glow: 1.9, L: { x: 0.0, y: -0.19, h: 0.55, rx: 0.1, ry: 2 * PI - 0.92, rz: 0 }, P: { x: 0.0, y: 0.3, h: 0.32, rx: 0.1, ry: 2 * PI - 0.92, rz: 0 }, dr: 0.12, ex: 1 },
  { id: 'stick', vis: 0.72, L: { x: -0.42, y: -0.07, h: 0.84, rx: 0.03, ry: 2 * PI + 0.34, rz: 0 }, P: { x: 0, rx: 0.03, ry: 2 * PI + 0.26, rz: 0 }, dr: -0.24 },
  { id: 'close', word: 1, vis: 0.69, L: { x: 0.42, y: -0.05, h: 0.84, rx: 0.05, ry: 2 * PI - 0.44, rz: 0 }, P: { x: 0, rx: 0.05, ry: 2 * PI - 0.36, rz: 0 }, dr: 0.2 },
];
// what is on the screen in each scene, and the light each picture brings with it
const show = { top: 'hero', compare: 'vida', lock: 'cr-prompts', inside: 'cr-prompts', stick: 'sm1', close: 'hero' },
  TINT = { vida: RED, meal: RED, vidb: BLUE, police: BLUE, sm1: VIOLET, sm2: [0xff2a78, 0x7a10ff], sm3: [0xffa51e, 0xb84a00] },
  tint = (n) => TINT[n] || GOLD;
// ---- the combination. The dial's mark lands on each of the four results: 55.0, 59.8, 10.7, 37.6
const NUM = [55, 59.8, 10.7, 37.6],
  TURN = [0, 0.55, -0.402, 0.107, -0.624],
  STEP = 4.3;
const crack = (f) => {
  const x = cl(f) * STEP,
    i = Math.min(3, Math.floor(x));
  return lerp(TURN[i], TURN[i + 1], ease(cl((x - i) / 0.72)));
};
const cracked = (f) => [0, 1, 2, 3].filter((i) => cl(f) * STEP >= i + 0.6).length;
const PL = ['cr-formats', 'cr-job', 'cr-skills', 'cr-beams'];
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
  tex = {},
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
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.autoUpdate = false;
  Object.assign(key.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 44 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  s.add(key, key.target);
  ph = build(blank);
  s.add(ph.phone);
}
// ---- the pictures on the screens. Decoded away from the main thread, handed to the graphics chip only when nothing is moving,
// and let go again when the part of the page that uses them is far away.
const FULL = 3824, // the 4K pictures
  HALF = 2390;
// a scene gets the 4K picture only where the display has the pixels to show it
const hi = (h) => h * vh * prRest > HALF * 1.04 && (navigator.deviceMemory || 8) >= 8;
const dress = (t) => {
  t.flipY = false;
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
  t.needsUpdate = true;
  return t;
};
const load = async (f, k4) => {
  const b = await (await fetch('scr/' + f + (k4 ? '-4k' : '') + '.webp')).blob(),
    i = await createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  return dress(new T.Texture(i));
};
// hands a picture to the graphics chip a strip at a time, one strip a frame, so no frame waits for a whole picture.
// The pictures queue: however many are wanted at once, a frame only ever cuts and sends one strip.
const tick1 = () => new Promise((ok) => (document.hidden ? setTimeout(ok, 16) : requestAnimationFrame(ok)));
const STRIP = 3e5;
let line = Promise.resolve();
const strips = (t) => {
  const p = line.then(() => send(t));
  line = p.catch(() => {});
  return p;
};
async function send(t) {
  const img = t.image,
    w = img.width,
    h = img.height,
    n = Math.ceil((w * h) / STRIP),
    step = Math.ceil(h / n);
  const cut = (i) => createImageBitmap(img, 0, i * step, w, Math.min(step, h - i * step), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  let next = cut(0);
  t.source.dataReady = false;
  r.initTexture(t);
  t.generateMipmaps = false;
  const at = new T.Vector2();
  for (let i = 0; i < n; i++) {
    await tick1();
    const part = await next;
    if (i === n - 1) t.generateMipmaps = true;
    r.copyTextureToTexture(new T.Texture(part), t, null, at.set(0, i * step));
    part.close();
    if (i < n - 1) next = cut(i + 1);
  }
  t.source.dataReady = true;
  img.close();
}
const busy = {},
  low = {}, // a small copy of every picture, there from the start, so a screen is never blank
  LOW = ['hero', 'vida', 'vidb', 'meal', 'police', 'cr-prompts', 'cr-formats', 'cr-job', 'cr-skills', 'cr-beams', 'sm1', 'sm2', 'sm3'];
async function lows() {
  const b = await (await fetch('scr/all.webp')).blob();
  await Promise.all(
    LOW.map(async (n, i) => {
      const t = new T.Texture(await createImageBitmap(b, 176 * i, 0, 176, 382, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }));
      t.flipY = false;
      t.colorSpace = T.SRGBColorSpace;
      t.needsUpdate = true;
      low[n] = t;
      const pl = PL.indexOf(n);
      if (pl >= 0 && !tex[n]) ph.plates[pl].userData.m.emissiveMap = t;
    }),
  );
  want = true;
}
let moved = 0;
async function get(n, h = 0.84, now) {
  if (tex[n]) return tex[n];
  if (busy[n]) return busy[n];
  return (busy[n] = (async () => {
    try {
      const t = await load(n, hi(h) && !n.startsWith('cr-'));
      if (now) r.initTexture(t);
      else await strips(t);
      tex[n] = t;
      const pl = PL.indexOf(n);
      if (pl >= 0) ph.plates[pl].userData.m.emissiveMap = t;
      want = true;
      return t;
    } finally {
      delete busy[n];
    }
  })());
}
const USES = {
  top: ['hero'],
  compare: ['vida', 'vidb', 'meal', 'police'],
  lock: ['cr-prompts'],
  inside: ['cr-prompts', ...PL],
  stick: ['sm1', 'sm2', 'sm3'],
  close: ['hero'],
};
let feeding = false;
async function feed() {
  if (feeding) return;
  feeding = true;
  try {
    for (;;) {
      // the scene on screen first, then its neighbours, then nothing: what is far away stays on disk
      const y = scrollY,
        near = keys
          .map((k) => ({ k, d: y < k.a ? k.a - y : y > k.b ? y - k.b : 0 }))
          .filter((x) => x.d < vh * 4.5 || (x.k.c.id === 'top' && x.d < vh * 9))
          .sort((a, b) => a.d - b.d),
        names = near.flatMap((x) => USES[x.k.c.id].map((n) => [n, x.k.P.h, x.d]));
      const next = names.find(([n]) => !tex[n]);
      if (navigator.deviceMemory < 8 || portrait)
        for (const n of Object.keys(tex))
          if (n !== 'hero' && !names.some((x) => x[0] === n) && covered) {
            const pl = PL.indexOf(n);
            if (pl >= 0) ph.plates[pl].userData.m.emissiveMap = low[n] || blank;
            tex[n].dispose();
            delete tex[n];
          }
      if (!next) break;
      await get(next[0], next[1]);
    }
  } catch (e) {}
  feeding = false;
}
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
  morph = null;
  keys = [];
  for (const c of SC) {
    const e = document.getElementById(c.id);
    if (!e) continue;
    const b = e.getBoundingClientRect(),
      t = b.top + y,
      P = { ...(portrait ? c.P : c.L) };
    if (portrait) {
      const cp = $('.copy', e),
        // where two blocks take turns, the phone makes room for the one that is showing
        box = $('.two>:not([hidden])', cp) || cp,
        top = sv - parseFloat(getComputedStyle(cp.parentNode).paddingBottom) - box.offsetHeight,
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
        hp = Math.max((Math.min(vw * 0.6, 200) / W) * H, Math.min((r1 - r0) / c.vis, ((vw * 0.8) / W) * H));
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
  flats = $$('.flat').map((e) => {
    const f = e.getBoundingClientRect();
    return [f.top + y, f.bottom + y];
  });
  // two scenes with flat page between them never meet: nothing travels from one to the other
  keys.forEach((k, i) => (k.far = i > 0 && flats.some((f) => f[0] >= keys[i - 1].a && f[1] <= k.b + vh)));
  if (r) {
    prRest = Math.min(3, Math.max(1.5, devicePixelRatio || 1), Math.max(1, Math.sqrt(8.9e6 / (vw * vh))));
    if (window.__pr) prRest = window.__pr;
    prMove = Math.min(prRest, prMax);
    pr = prRest;
    r.setPixelRatio(pr);
    r.setSize(vw, vh, false);
    cam.aspect = vw / vh;
    cam.updateProjectionMatrix();
  }
  want = true;
}
let flats = [],
  covered = false,
  want = true,
  cur = 0,
  last = 0,
  mx = 0,
  my = 0,
  tx = 0,
  ty = 0,
  intro = still ? 1 : 0,
  t0 = 0,
  morph = null, // the phone moving to make room for different words
  swap = null, // the picture on the screen being changed: { id, from, to, t }
  hand = 0, // how far the dial has been turned by hand, in turns
  spin = 0, // and how fast it is still going, in turns a second
  held = false,
  glide = null, // the dial being sent to a number: { from, to, t, len }
  pr = 1,
  prRest = 1, // sharpness when nothing moves
  prMove = 1, // and while it does, if this graphics chip needs the help
  prMax = 9;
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
  const far = A !== B && B.far,
    e = still || far ? +(t >= 0.5) : ease(t),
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
  o.far = far;
  o.ex = lerp(q(A, 'ex', 0), q(B, 'ex', 0), A.c.id === 'lock' && !still ? ease(cl((t - 0.3) / 0.7)) : e);
  o.glow = lerp(q(A, 'glow', 1), q(B, 'glow', 1), e);
  o.sa = show[A.c.id];
  o.sb = show[B.c.id];
  o.wipe = A === B ? 0 : still || far ? +(t >= 0.5) : cl((t - 0.3) / 0.4);
  let ta = tint(o.sa),
    tb = tint(o.sb),
    te = e;
  if (swap && (far ? (t < 0.5 ? A : B) : A).c.id === swap.id && (A === B || far)) {
    o.sa = swap.from;
    o.sb = swap.to;
    o.wipe = ease(swap.t);
    ta = tint(swap.from);
    tb = tint(swap.to);
    te = o.wipe;
  }
  col.set(ta[0]).lerp(c2.set(tb[0]), te);
  deep.set(ta[1]).lerp(c2.set(tb[1]), te);
  o.wordShift = 0;
  // the word belongs to the page: it leaves with it
  const w = far ? ((t < 0.5 ? A : B).c.word ? (t < 0.5 ? A : B) : null) : A.c.word && A !== B ? A : B.c.word && A !== B ? B : A.c.word ? A : null;
  o.w = w ? 1 : 0;
  if (w && !far) o.wordShift = ((y < w.a ? y - w.a : y > w.b ? y - w.b : 0) / vh) * 2;
  o.i = A === B ? i : t < 0.5 ? i - 1 : i;
  o.k = i;
  o.hold = hold;
  o.on = A === B;
  o.t = t;
  return o;
}
// away and back again, starting and ending at rest
const nod = (t) => (t <= 0 || t >= 1 ? 0 : Math.sin(PI * ease(Math.pow(t, 0.8))));
const LOCK = () => keys.findIndex((k) => k.c.id === 'lock');
const v3 = new T.Vector3();
function draw(now) {
  const o = pose(cur),
    I = intro,
    d = H / (o.h * 2 * TAN),
    hh = d * TAN,
    hw = hh * cam.aspect;
  const px = o.x * hw,
    py = o.y * hh;
  cam.position.set(tx * 0.9, ty * 0.6 + 0.4, d);
  cam.lookAt(0, 0, 0);
  ph.phone.position.set(px, py, 0);
  ph.phone.rotation.set(o.rx + ty * 0.03, o.ry + tx * 0.06 + nod(I) * -0.42, o.rz);
  ph.dial.rotation.z = (o.dial + hand) * 2 * PI;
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
  ph.u.sA.value = tex[o.sa] || low[o.sa] || blank;
  ph.u.sB.value = tex[o.sb] || low[o.sb] || blank;
  ph.u.wipe.value = o.wipe;
  // the side that faces away is not drawn, and the moving shadows only where there is a dial to cast them
  const face = Math.cos(ph.phone.rotation.y);
  ph.front.visible = ex > 0.01 || face > -0.12;
  ph.back.visible = ex > 0.01 || face < 0.12;
  key.shadow.intensity = ph.back.visible ? 1 : 0;
  key.shadow.needsUpdate = ph.back.visible;
  ph.u.beam.value.copy(col).multiplyScalar(1.3).addScalar(0.1);
  ph.u.gain.value = 1;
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
  back.material.uniforms.k.value = o.glow;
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
  floor.material.uniforms.k.value = 0.72 * o.glow * op;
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
    wm.uniforms.lit.value = 1;
    wm.uniforms.px.value = px;
    wm.uniforms.c.value.copy(col);
  }
  key.position.set(px - 6, py + 11, 10);
  key.target.position.set(px, py, 0);
  key.intensity = 1.7;
  s.environmentIntensity = 1;
  s.environmentRotation.y = tx * 0.12;
  light(KEYC, FILL, rimC.copy(col).multiplyScalar(0.62));
  // opened out, the pages are read at an angle: hold the reflections back further
  REIN.value = lerp(20, 120, ex);
  r.render(s, cam);
  labels(o);
  words(o);
  if (o.open !== openN) {
    openN = o.open;
    for (let i = 0; i < o.open; i++) find(i);
  }
  grab(o);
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
  if (document.hidden) return;
  if (intro < 1) {
    if (!t0) t0 = now;
    intro = cl((now - t0) / 1700);
    want = true;
  }
  if (swap) {
    swap.t = cl(swap.t + dt / 0.42);
    if (swap.t >= 1) swap = null;
    want = true;
  }
  if (morph) {
    morph.t = cl(morph.t + dt / 0.42);
    const e = ease(morph.t);
    for (const k of ['x', 'y', 'h', 'v']) morph.k.P[k] = lerp(morph.f[k], morph.to[k], e);
    if (morph.t >= 1) morph = null;
    want = true;
  }
  // the picture is always where the page is: no easing, no catching up
  const y = scrollY;
  if (y !== cur) {
    if (hand && !held && !glide) hand *= Math.exp(-Math.abs(y - cur) / 90);
    if (Math.abs(hand) < 0.0005) hand = 0;
    cur = y;
    moved = now;
    want = true;
    feed();
  }
  turn(dt);
  if (Math.abs(mx - tx) + Math.abs(my - ty) > 0.0015) {
    const g = 1 - Math.exp(-dt * 16);
    tx += (mx - tx) * g;
    ty += (my - ty) * g;
    moved = now;
    want = true;
  }
  covered = flats.some((f) => cur > f[0] && cur + vh < f[1]);
  if (!want) {
    // at rest: one last picture at full sharpness
    if (pr < prRest && now - moved > 220 && !covered) size(prRest);
    else return;
  } else if (pr > prMove && intro >= 1 && now - moved < 60) size(prMove);
  want = false;
  if (covered) return words(null);
  draw(now);
}
const size = (v) => {
  pr = v;
  r.setPixelRatio(v);
  r.setSize(vw, vh, false);
  want = true;
};
// ---- how sharp this graphics chip can draw while it moves: timed once, before anything is shown, so it never has to change its mind mid-scroll
function gauge() {
  if (window.__pr) return;
  const g = r.getContext(),
    px = new Uint8Array(4),
    k = intro;
  intro = 1;
  const go = () => {
    draw(0);
    g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px);
  };
  go();
  const t = performance.now();
  go();
  go();
  const ms = (performance.now() - t) / 2;
  intro = k;
  // half of a 120 Hz frame where it can, never softer than 1.5
  prMax = ms <= 6 ? 9 : Math.max(1.5, pr * Math.sqrt(6 / ms));
  prMove = Math.min(prRest, prMax);
  root.dataset.ms = ms.toFixed(1);
}
// ---- the dial. It has weight: it follows the hand exactly, runs on when let go, and slows down.
const found = [false, false, false, false];
let hear = null,
  mark = 0,
  onFind = null;
const base = () => pose(cur).dial;
const reads = (t) => (((t % 1) + 1) % 1) * 100;
export function find(i, quietly) {
  if (found[i]) return;
  found[i] = true;
  root.classList.add('f' + (i + 1));
  if (!quietly) hear?.('stop');
  onFind?.(found.filter(Boolean).length, i);
}
function turn(dt) {
  if (glide) {
    glide.t = cl(glide.t + dt / glide.len);
    const t = glide.t,
      // away gently, home firmly, with the small give of a stop
      e = t < 1 ? ease(Math.min(1, t * 1.08)) + Math.sin(cl((t - 0.9) / 0.1) * PI) * 0.0022 : 1;
    hand = lerp(glide.from, glide.to, e);
    if (t >= 1) {
      const g = glide;
      glide = null;
      find(g.n);
      g.done?.();
    }
    want = true;
  } else if (!held && Math.abs(spin) > 0.002) {
    hand += spin * dt;
    spin *= Math.exp(-dt * 2.1);
    if (Math.abs(spin) < 0.012) spin = 0;
    want = true;
  }
  if (!held && !spin && !glide) return;
  const now = reads(base() + hand),
    m = Math.floor(now);
  if (m !== mark) {
    mark = m;
    hear?.('tick', Math.min(1, Math.abs(held ? 0.4 : spin) + 0.25));
  }
  // passing a number slowly by hand counts as finding it
  if (!glide && Math.abs(spin) < 0.35)
    NUM.forEach((n, i) => {
      if (Math.abs(now - n) < 0.7) find(i);
    });
}
export const dial = {
  hold() {
    held = true;
    glide = null;
    spin = 0;
  },
  by(t, dt) {
    hand += t;
    if (dt > 0) spin = lerp(spin, cl(t / dt, -3, 3), 0.5);
    want = true;
  },
  drop(idle) {
    held = false;
    if (idle > 0.08) spin = 0;
  },
  // send it to a number the way a hand would: one way, then the other
  to(i, done) {
    const at = base() + hand,
      need = (((NUM[i] / 100 - at) % 1) + 1) % 1,
      go = i % 2 ? need - 1 : need;
    if (still) {
      hand += go;
      want = true;
      find(i);
      return done?.();
    }
    spin = 0;
    glide = { n: i, from: hand, to: hand + go, t: 0, len: 0.55 + Math.abs(go) * 0.75, done };
    want = true;
  },
  sound: (f) => (hear = f),
  found: (f) => {
    onFind = f;
    f(found.filter(Boolean).length);
  },
};
// the round, invisible handle that lies over the dial
let ring;
function grab(o) {
  ring ??= $('#grab');
  if (!ring) return;
  const on = keys[o.i]?.c.id === 'lock' && (o.t < 0.2 || o.t > 0.98);
  if (ring._on !== on) {
    ring._on = on;
    ring.hidden = !on;
  }
  if (!on) return;
  ph.dial.updateWorldMatrix(true, false);
  v3.set(0, 0, 0.3).applyMatrix4(ph.dial.matrixWorld).project(cam);
  const R = ((2.95 / H) * o.h * vh) | 0,
    k = `translate3d(${(((v3.x * 0.5 + 0.5) * vw - R) | 0)}px,${(((0.5 - v3.y * 0.5) * vh - R) | 0)}px,0)`;
  if (ring._k !== k + R) {
    ring._k = k + R;
    ring.style.transform = k;
    ring.style.width = ring.style.height = 2 * R + 'px';
  }
}
// ---- the words. Each block stands still; its lines are drawn up into place and drawn out again, in step with the object.
// Nothing scrolls past anything else, and nothing fades.
let sets = [],
  openN = -1,
  scene = null;
function collect() {
  sets = keys.map((k) => {
    const cp = $('#' + k.c.id + ' .copy'),
      ch = [...cp.children];
    return { cp, ch, s: [] };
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
    let p = i === (o ? o.k : -9) ? 0 : 1;
    if (o && !o.on) {
      const t = o.t,
        far = keys[o.k].far;
      if (i === o.k - 1) p = still || far ? +(t > 0.5) : cl(t / (portrait ? 0.42 : 0.36));
      else if (i === o.k) {
        p = still || far ? -(t <= 0.5) : cl((t - (portrait ? 0.38 : 0.55)) / (portrait ? 0.5 : 0.42)) - 1;
      } else p = 1;
    }
    if (p === 0) id = keys[i].c.id;
    put(S, p);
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
  r = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance', alpha: typeof STILL !== 'undefined' && STILL });
  if (!r.capabilities.isWebGL2) throw Error('no webgl2');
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
  cur = scrollY;
  if (cur > vh * 0.5) intro = 1;
  const first = show[keys[pose(cur).i].c.id];
  await Promise.all([get(first, 0.84, true), lows().catch(() => {})]);
  if (r.compileAsync) await r.compileAsync(s, cam);
  // draw every part once, unseen, so nothing has to be made ready in the middle of a scroll
  draw(0);
  ph.front.visible = ph.back.visible = true;
  ph.plates.forEach((p) => (p.visible = true));
  key.shadow.intensity = 1;
  key.shadow.needsUpdate = true;
  r.render(s, cam);
  draw(0);
  gauge();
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
    root.classList.remove('gl');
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
  // the page can use the phone from here on; the other pictures follow as they are needed
  feed().then(() => (root.dataset.ready = '1'));
}
// change what the phone is showing in a scene. The old picture stays until the new one is ready to be shown.
export async function screen(id, n) {
  if (show[id] === n) return;
  const from = show[id],
    k = keys.find((k) => k.c.id === id);
  show[id] = n;
  screen.next = n;
  if (!tex[n]) {
    const got = get(n, k?.P.h).catch(() => {});
    if (!low[n]) await got;
    if (screen.next !== n) return;
  }
  if (portrait && !still) {
    const f = { ...k?.P };
    measure();
    const m = keys.find((k) => k.c.id === id);
    if (m && Math.abs(m.P.h - f.h) + Math.abs(m.P.y - f.y) > 0.004) (morph = { k: m, f, to: { ...m.P }, t: 0 }), Object.assign(m.P, f);
  } else measure();
  if (!still) swap = { id, from, to: n, t: 0 };
  want = true;
}
if (typeof STILL !== 'undefined' && STILL)
  ((window.__still = (c, textures) => {
    keys = [{ c, a: 0, b: 0, P: c.P }];
    vh = innerHeight;
    vw = innerWidth;
    cur = 0;
    intro = 1;
    tx = ty = 0;
    if (textures) textures.forEach(([i, t]) => (tex[i] = t));
    if (c.scr) show[c.id] = c.scr;
    draw(0);
  }),
    (window.__tex = load),
    (window.__dbg = () => ({ s, ph, T, r, cam })));
window.__heist = {
  go: (y) => {
    scrollTo(0, y);
    cur = scrollY;
    feed();
    hand = spin = 0;
    intro = 1;
    want = true;
    tx = ty = mx = my = 0;
    return draw(0).i;
  },
  keys: () => keys.map((k) => [k.c.id, k.a, k.b]),
  show: screen,
  now: () => ({ show: { ...show }, tex: Object.keys(tex), pr, prMove, prRest, hand, found: [...found] }),
  dial,
  intro: (v) => {
    intro = v;
    draw(0);
  },
};
