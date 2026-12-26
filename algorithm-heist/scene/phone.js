// The object: a titanium phone with a vault dial set into its back. Units are centimetres.
import * as T from 'three';
import { outline, circle, knurl, profile, sweep, cap, ring, flute, TAU } from './shape.js';
import { LIT } from './studio.js';
export const W = 7.2,
  H = 15.064,
  DW = 6.71,
  DH = (6.71 * 3824) / 1760;
const rnd = ((s) => () => (
  (s = Math.imul(s ^ (s >>> 15), 1 | s)) ^ (s += Math.imul(s ^ (s >>> 7), 61 | s)),
  ((s ^ (s >>> 14)) >>> 0) / 4294967296
))(7);
function grain(n, make, rx, ry) {
  const d = new Uint8Array(n * n * 4),
    h = make(n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const at = (i, j) => h[((j + n) % n) * n + ((i + n) % n)],
        k = (y * n + x) * 4,
        dx = at(x - 1, y) - at(x + 1, y),
        dy = at(x, y - 1) - at(x, y + 1),
        l = Math.hypot(dx, dy, 1);
      d[k] = ((dx / l) * 0.5 + 0.5) * 255;
      d[k + 1] = ((dy / l) * 0.5 + 0.5) * 255;
      d[k + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      d[k + 3] = 255;
    }
  const t = new T.DataTexture(d, n, n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.generateMipmaps = true;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.magFilter = T.LinearFilter;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}
const streak = (n) => {
  const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) {
    const base = rnd();
    let v = base;
    for (let x = 0; x < n; x++) {
      if (rnd() < 0.012) v = base * 0.5 + rnd() * 0.5;
      h[y * n + x] = v;
    }
  }
  return h;
};
const blast = (n) => {
  const h = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) h[i] = rnd();
  const g = new Float32Array(n * n);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let s = 0;
      for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) s += h[((y + j + n) % n) * n + ((x + i + n) % n)];
      g[y * n + x] = (s / 9) * 1.6;
    }
  return g;
};
export function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
// every material answers to the coloured studio light
const P = (o) => {
  const m = new T.MeshPhysicalMaterial(o);
  m.onBeforeCompile = (s) => {
    s.uniforms.LIT = LIT;
  };
  return m;
};
let keyN = 0;
const patch = (m, fn) => {
  const f = m.onBeforeCompile,
    id = 'p' + keyN++ + (m.customProgramCacheKey === T.Material.prototype.customProgramCacheKey ? '' : m.customProgramCacheKey());
  m.onBeforeCompile = (s, r) => {
    f.call(m, s, r);
    fn(s);
  };
  m.customProgramCacheKey = () => id;
  return m;
};
// a limit on how bright a reflection can get, so the light never hides what is on the screen
export const REIN = { value: 20 };
const rein = (m) =>
  patch(m, (s) => {
    s.uniforms.REIN = REIN;
    s.fragmentShader = 'uniform float REIN;\n' + s.fragmentShader;
    s.fragmentShader = s.fragmentShader.replace(
      '#include <opaque_fragment>',
      '{vec3 rf=max(outgoingLight-totalEmissiveRadiance,0.);outgoingLight=totalEmissiveRadiance+rf/(1.+max(rf.r,max(rf.g,rf.b))*REIN);}\n#include <opaque_fragment>',
    );
  });
// a sharper pick of the picture's sizes: the screen is flat, so it can take it
const SHARP = '-.7';
export function build(blank) {
  const phone = new T.Group(),
    mesh = (g, m, p = phone) => {
      const x = new T.Mesh(g, m);
      p.add(x);
      return x;
    };
  const brushed = grain(512, streak, 0.55, 3.2),
    fine = grain(256, blast, 2.2, 2.2);
  const M = {
    side: P({ color: 0x9d968c, metalness: 1, roughness: 0.27, normalMap: brushed, normalScale: new T.Vector2(0.1, 0.1) }),
    back: P({ color: 0x3a3a3c, metalness: 0.7, roughness: 0.4, normalMap: fine, normalScale: new T.Vector2(0.16, 0.16) }),
    glass: P({ color: 0x010102, metalness: 0, roughness: 0.03, ior: 1.5 }),
    gap: P({ color: 0x010101, metalness: 0, roughness: 0.9 }),
    gold: P({ color: 0xffcc72, metalness: 1, roughness: 0.17, normalMap: brushed, normalScale: new T.Vector2(0.03, 0.03) }),
    fluted: P({ color: 0xffcf78, metalness: 1, roughness: 0.11 }),
    steel: P({ color: 0xd6d8dc, metalness: 1, roughness: 0.2, normalMap: brushed, normalScale: new T.Vector2(0.08, 0.08) }),
    polish: P({ color: 0xe9eaec, metalness: 1, roughness: 0.07 }),
    dlc: P({ color: 0x15151a, metalness: 0.9, roughness: 0.34 }),
    lens: P({
      color: 0x030308,
      metalness: 0,
      roughness: 0.015,
      ior: 1.7,
      clearcoat: 1,
      clearcoatRoughness: 0,
      iridescence: 1,
      iridescenceIOR: 1.9,
      iridescenceThicknessMinimum: 300,
      iridescenceThicknessMaximum: 300,
    }),
  };
  // dark surfaces stay dark: a coloured lamp may glance off them, not repaint them
  const dark = (m) =>
    patch(m, (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        '{float d=1.-smoothstep(.1,.5,dot(diffuseColor.rgb,vec3(.333)));float l=dot(outgoingLight,vec3(.3,.5,.2)),x=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));outgoingLight=mix(outgoingLight,mix(vec3(l),outgoingLight,.38)/(1.+x*5.),d);}\n#include <opaque_fragment>',
      );
    });
  dark(M.back);
  // bright metal keeps its colour instead of bleaching out
  for (const m of [M.gold, M.fluted, M.side, M.steel, M.polish])
    patch(m, (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight/=1.+max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))*.5;\n#include <opaque_fragment>',
      );
    });
  for (const m of [M.gold, M.fluted])
    patch(m, (s) => {
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        '{float l=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));l=max(l,.045);outgoingLight=mix(l*vec3(1.,.40,.07)*smoothstep(-.08,.5,l),outgoingLight,smoothstep(.05,1.1,l));}\n#include <opaque_fragment>',
      );
    });
  // the frame: aerial breaks laid into it flush, and a finish that is never perfectly even
  patch(M.side, (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vO;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvO=position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vO;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cloud(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float band(float d){float w=fwidth(d)+.0006;return 1.-smoothstep(.026-w,.026+w,abs(d));}`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
roughnessFactor+=(cloud(vO*vec3(1.3,.8,3.))-.5)*.1;
float bnd=max(band(abs(vO.y)-${(H / 2 - 1.95).toFixed(3)})*step(${(W / 2 - 0.6).toFixed(3)},abs(vO.x)),band(vO.x*sign(-vO.y)-1.9)*step(${(H / 2 - 0.4).toFixed(3)},abs(vO.y)));
metalnessFactor=mix(metalnessFactor,.0,bnd);roughnessFactor=mix(roughnessFactor,.55,bnd);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.098,.09),bnd);`,
      );
  });
  const O = outline(W, H, 1.2, 2.45, 26);
  // ---- body
  const body = new T.Group();
  phone.add(body);
  mesh(
    sweep(
      O,
      profile(
        [
          [-0.142, 0.35],
          [-0.142, 0.379, 0.008],
          [0, 0.379, 0.098],
          [0, -0.379, 0.098],
          [-0.142, -0.379, 0.008],
          [-0.142, -0.35],
        ],
        14,
      ),
    ),
    M.side,
    body,
  );
  mesh(
    sweep(
      O,
      profile([
        [-0.15, -0.36],
        [-0.15, 0.36],
      ]),
    ),
    P({ color: 0x24221f, metalness: 1, roughness: 0.45, side: T.DoubleSide }),
    body,
  );
  // buttons: a pill in a dark slot
  const pill = (len, wid, rise, m) => {
    const g = new T.Group(),
      o = outline(wid, len, wid / 2 - 0.001, 2, 16),
      q = outline(wid + 0.036, len + 0.036, (wid + 0.036) / 2 - 0.001, 2, 16);
    mesh(cap(q, 0, 0.0025), M.gap, g);
    mesh(
      sweep(
        o,
        profile(
          [
            [-0.06, rise],
            [0, rise, 0.045],
            [0, 0],
          ],
          9,
        ),
      ),
      m,
      g,
    );
    mesh(cap(o, -0.06, rise), m, g);
    return g;
  };
  const put = (g, x, y, r) => {
    g.position.set(x, y, 0);
    g.rotation.y = r;
    body.add(g);
  };
  put(pill(1.75, 0.31, 0.05, M.gold), W / 2, 2.35, Math.PI / 2);
  put(pill(1.05, 0.31, 0.05, M.side), -W / 2, 3.1, -Math.PI / 2);
  put(pill(1.05, 0.31, 0.05, M.side), -W / 2, 1.75, -Math.PI / 2);
  put(pill(0.6, 0.31, 0.05, M.side), -W / 2, 4.4, -Math.PI / 2);
  {
    const g = new T.Group();
    g.rotation.x = Math.PI / 2;
    g.position.y = -H / 2;
    body.add(g);
    const o = outline(0.9, 0.3, 0.149, 2, 12);
    mesh(cap(o, 0, 0.004), M.gap, g);
    for (const s of [-1, 1])
      for (let i = 0; i < 5; i++) {
        const c = mesh(cap(circle(0.055, 24), 0, 0.004), M.gap, g);
        c.position.x = s * (0.95 + i * 0.21);
      }
  }
  // ---- front: one sheet of glass, rounded over at its edge, with the display under it
  const front = new T.Group();
  phone.add(front);
  const pane = [
    [-0.32, 0.4105],
    [-0.205, 0.4105, 0.05],
    [-0.151, 0.392, 0.03],
    [-0.148, 0.35],
  ];
  mesh(sweep(O, profile(pane, 9)), M.glass, front);
  mesh(cap(O, -0.15, 0.352, true), M.gap, front);
  const D = outline(DW, DH, 0.955, 2.45, 26),
    u = {
      sA: { value: blank },
      sB: { value: blank },
      wipe: { value: 0 },
      beam: { value: new T.Color(1, 0.16, 0.08) },
      gain: { value: 1 },
    };
  const scr = P({ color: 0x010102, metalness: 0, roughness: 0.03, ior: 1.5, emissive: 0xffffff, emissiveMap: blank, toneMapped: false });
  rein(scr);
  patch(scr, (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D sA,sB;uniform float wipe,gain;uniform vec3 beam;')
      .replace(
        '#include <emissivemap_fragment>',
        `float yy=1.-vEmissiveMapUv.y;vec3 e=yy<wipe?texture2D(sB,vEmissiveMapUv,${SHARP}).rgb:texture2D(sA,vEmissiveMapUv,${SHARP}).rgb;float on=step(.0002,wipe)*step(wipe,.9998),dd=abs(yy-wipe);
totalEmissiveRadiance=e*gain+on*(beam*(1.-smoothstep(.0008,.0032,dd))*4.+beam*exp(-dd*70.)*.55);`,
      );
  });
  const face = mesh(cap(D, 0, 0.4108), scr, front);
  // the camera cut-out
  const isl = new T.Group();
  isl.position.set(0, DH / 2 - (32.5 / 440) * DW, 0);
  front.add(isl);
  const black = rein(P({ color: 0x000000, roughness: 0.03, ior: 1.5 }));
  mesh(cap(outline(1.9, 0.56, 0.279, 2, 30), 0, 0.4116), black, isl);
  {
    const eye = mesh(cap(circle(0.17, 48), 0, 0.4122), rein(P({ color: 0x05060b, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 })), isl);
    eye.position.x = 0.665;
    const iris = mesh(cap(circle(0.085, 40), 0, 0.4128), rein(P({ color: 0x0a1230, metalness: 0.5, roughness: 0.16, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessMinimum: 380, iridescenceThicknessMaximum: 380 })), isl);
    iris.position.x = 0.665;
  }
  // ---- back: dark satin titanium with the vault dial
  const back = new T.Group();
  back.rotation.y = Math.PI;
  phone.add(back);
  mesh(sweep(O, profile(pane, 9)), M.back, back);
  {
    const g = cap(O, -0.32, 0.4105),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 7, uv.getY(i) * 15);
    mesh(g, M.back, back);
  }
  mesh(cap(O, -0.15, 0.352, true), M.gap, back);
  const seat = new T.Group();
  seat.position.set(0, 2.5, 0.4105);
  back.add(seat);
  const C = (r, p, m, g = seat, s = 7) => mesh(sweep(circle(r, 220), profile(p, s)), m, g);
  // the bezel: a seat, sixty flutes, a polished inner lip
  C(
    3.0,
    [
      [-0.1, 0.075],
      [0, 0.06, 0.035],
      [0, -0.01],
    ],
    M.gold,
  );
  mesh(flute(2.62, 0.205, 2.93, 0.08, 96, 0.04), M.fluted, seat);
  C(
    2.64,
    [
      [-0.05, 0.02],
      [-0.05, 0.2, 0.012],
      [-0.02, 0.228, 0.012],
      [0, 0.2],
    ],
    M.gold,
  );
  // the mark the numbers stop at
  {
    const t = new T.Shape();
    t.moveTo(-0.13, 0.2);
    t.lineTo(0.13, 0.2);
    t.lineTo(0, -0.1);
    const m = mesh(new T.ExtrudeGeometry(t, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.018, bevelSegments: 4 }), P({ color: 0xffffff, metalness: 0, roughness: 0.3, clearcoat: 1, emissive: 0x555555 }), seat);
    m.position.set(0, 2.5, 0.2);
  }
  const dial = new T.Group();
  seat.add(dial);
  const polar = (g, seg) => {
    // turn the uvs round the centre, so brushed metal shines in rays
    const p = g.attributes.position,
      uv = g.attributes.uv;
    g.setAttribute('uv1', uv.clone());
    for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.floor(i / 2) / seg) * 9, Math.hypot(p.getX(i), p.getY(i)));
    return g;
  };
  const nums = canvas(2048, 2048, (g, w) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, w);
    g.translate(w / 2, w / 2);
    const R = w / 2;
    g.fillStyle = '#fff';
    for (let i = 0; i < 100; i++) {
      g.save();
      g.rotate((i / 100) * TAU);
      const b = i % 10 === 0,
        m = i % 5 === 0;
      g.fillRect(-(b ? 5.3 : 2.3), -R * 0.975, b ? 10.6 : 4.6, b ? R * 0.115 : m ? R * 0.09 : R * 0.058);
      if (b) {
        g.font = '600 112px Archivo';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(i, 0, -R * 0.775);
      }
      g.restore();
    }
  });
  nums.channel = 1;
  // a sunray dial: black metal brushed outwards from the centre, the numbers in white lacquer over it
  const sun = dark(P({ color: 0x17161a, metalness: 1, roughness: 0.3, anisotropy: 0.86, clearcoat: 0.6, clearcoatRoughness: 0.12, map: nums }));
  patch(sun, (s) => {
    s.fragmentShader = s.fragmentShader
      .replace('#include <map_fragment>', 'float ink=texture2D(map,vMapUv,-.5).r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93),ink);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor*=1.-ink;roughnessFactor=mix(roughnessFactor,.45,ink);');
  });
  mesh(polar(ring(1.5, 2.585, 0.055, 720), 720), sun, dial);
  C(
    1.62,
    [
      [-0.14, 0.09],
      [-0.02, 0.09, 0.016],
      [0, 0.055],
    ],
    M.gold,
    dial,
  );
  const K = knurl(1.5, 90, 0.055);
  mesh(
    sweep(
      K,
      profile(
        [
          [-0.012, 0.535],
          [0, 0.52, 0.006],
          [0, 0.09],
        ],
        3,
      ),
    ),
    M.steel,
    dial,
  );
  mesh(ring(1.38, 1.478, 0.533), M.steel, dial);
  C(
    1.445,
    [
      [-0.09, 0.6],
      [-0.03, 0.6, 0.035],
      [0, 0.555, 0.02],
      [0, 0.53],
    ],
    M.polish,
    dial,
    9,
  );
  mesh(polar(ring(1.0, 1.36, 0.6, 1440), 1440), P({ color: 0xdfe1e5, metalness: 1, roughness: 0.22, anisotropy: 0.9 }), dial);
  const mark = mesh(cap(outline(0.075, 0.27, 0.036, 2, 8), 0, 0.603), P({ color: 0xff7a12, metalness: 0, roughness: 0.35, clearcoat: 1 }), dial);
  mark.position.y = 1.2;
  C(
    0.95,
    [
      [0, 0.52],
      [-0.1, 0.5, 0.02],
      [-0.12, 0.42, 0.02],
      [-0.24, 0.4, 0.02],
      [-0.28, 0.3],
    ],
    M.dlc,
    dial,
  );
  const lens = mesh(new T.SphereGeometry(1.35, 80, 30, 0, TAU, 0, 0.56), M.lens, dial);
  lens.rotation.x = Math.PI / 2;
  lens.position.z = -0.62 - 0.18;
  mesh(cap(circle(1.02, 60), 0, 0.27), M.gap, dial);
  mesh(
    sweep(
      circle(0.992, 160),
      profile([
        [0, 0.575],
        [0, 0.05],
      ]),
    ),
    P({ color: 0x0a0a0c, metalness: 0.6, roughness: 0.32, side: T.DoubleSide }),
    dial,
  );
  mesh(
    sweep(
      circle(1.0, 200),
      profile(
        [
          [0.02, 0.6],
          [-0.03, 0.585, 0.02],
          [-0.05, 0.5],
        ],
        6,
      ),
    ),
    P({ color: 0xe9eaec, metalness: 1, roughness: 0.08, side: T.DoubleSide }),
    dial,
  );
  // engraving
  const cutIn = (name) => (g, w, h) => {
    g.fillStyle = '#000';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    // the name as large as the plate allows; with no name, the maker's line and the number
    let px = name ? 236 : 118;
    g.font = `600 ${px}px Archivo`;
    const top = name || 'The Algorithm Heist',
      over = g.measureText(top).width / (w * 0.94);
    if (over > 1) g.font = `600 ${(px = Math.floor(px / over))}px Archivo`;
    g.fillText(top, w / 2, name ? 150 + px * 0.36 : 150);
    g.font = '500 86px Archivo';
    g.fillText(name ? 'The Algorithm Heist' : '550,105,836', w / 2, name ? 400 : 330);
  };
  const tag = canvas(2048, 512, cutIn(''));
  tag.colorSpace = T.NoColorSpace;
  const eng = mesh(new T.PlaneGeometry(4.4, 1.1), P({ color: 0xb9b2a6, metalness: 0.9, roughness: 0.36, alphaMap: tag, transparent: true, depthWrite: false }), back);
  eng.position.set(0, -4.7, 0.4118);
  // the flash: two amber and two white cells behind a ringed lens
  const lampface = canvas(256, 256, (g) => {
    g.fillStyle = '#8f8676';
    g.fillRect(0, 0, 256, 256);
    [
      [84, 84, '#f6b53a'],
      [172, 172, '#f6b53a'],
      [172, 84, '#fff6df'],
      [84, 172, '#fff6df'],
    ].forEach(([x, y, c]) => {
      const q = g.createRadialGradient(x, y, 6, x, y, 58);
      q.addColorStop(0, c);
      q.addColorStop(0.5, c);
      q.addColorStop(1, c + '00');
      g.fillStyle = q;
      g.fillRect(0, 0, 256, 256);
    });
    for (let i = 14; i < 128; i += 9) {
      g.strokeStyle = i % 2 ? '#0000002e' : '#ffffff3a';
      g.lineWidth = 3;
      g.beginPath();
      g.arc(128, 128, i, 0, 7);
      g.stroke();
    }
  });
  const led = mesh(cap(circle(0.24, 48), 0, 0.4116), P({ color: 0xffffff, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.03, map: lampface }), back);
  led.position.set(2.72, 6.5, 0);
  const lr = mesh(
    sweep(
      circle(0.27, 72),
      profile(
        [
          [-0.03, 0.422],
          [0, 0.418, 0.008],
          [0, 0.405],
        ],
        6,
      ),
    ),
    M.polish,
    back,
  );
  lr.position.set(2.72, 6.5, 0);
  // ---- what is inside: four more screens, each its own thin sheet
  const plates = [],
    PO = outline(W - 0.34, H - 0.34, 1.05, 2.45, 26),
    rim = sweep(
      PO,
      profile(
        [
          [-0.04, 0.06],
          [0, 0.06, 0.03],
          [0, -0.06, 0.03],
          [-0.04, -0.06],
        ],
        8,
      ),
    ),
    bk = cap(PO, -0.04, -0.06, true),
    bz = cap(PO, -0.04, 0.06),
    fc = cap(outline(DW, DH, 0.955, 2.45, 26), 0, 0.0612);
  for (let i = 0; i < 4; i++) {
    const g = new T.Group();
    g.visible = false;
    phone.add(g);
    const m = P({ color: 0x010102, metalness: 0, roughness: 0.03, ior: 1.5, emissive: 0xffffff, emissiveMap: blank, toneMapped: false });
    rein(m);
    patch(m, (s) => {
      s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance=texture2D(emissiveMap,vEmissiveMapUv,${SHARP}).rgb;`);
    });
    mesh(rim, M.side, g);
    mesh(bk, M.dlc, g);
    mesh(bz, M.glass, g);
    mesh(fc, m, g);
    g.userData.m = m;
    plates.push(g);
  }
  rein(M.glass);
  // only the dial needs shadows: it is the only part with real depth
  seat.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = o.material !== M.fluted;
  });
  back.children.forEach((o) => o.isMesh && (o.receiveShadow = true));
  // high: above the dial, where a phone screen has room for it
  const engrave = (name, high) => {
    const up = name && high;
    eng.position.x = up ? -0.62 : 0;
    eng.position.y = up ? 6.12 : -4.7;
    eng.scale.setScalar(up ? 0.94 : name ? 1.22 : 1);
    eng.material.color.set(name ? 0xf1e9da : 0xb9b2a6);
    cutIn(name)(tag.image.getContext('2d'), 2048, 512);
    tag.needsUpdate = true;
  };
  return { plates, phone, body, front, back, dial, u, scr, M, O, engrave };
}
