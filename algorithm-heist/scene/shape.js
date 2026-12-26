// Machined shapes: an outline, and a cross-section run around it. Every edge has a real radius, so every edge catches light.
import * as T from 'three';
export const TAU = Math.PI * 2;
export function outline(w, h, R, n = 2.5, seg = 22) {
  const P = [],
    cx = w / 2 - R,
    cy = h / 2 - R;
  for (let k = 0; k < 4; k++)
    for (let i = 0; i <= seg; i++) {
      const a = (k * Math.PI) / 2 + ((i / seg) * Math.PI) / 2;
      let c = Math.cos(a),
        s = Math.sin(a);
      if (Math.abs(c) < 1e-9) c = 0;
      if (Math.abs(s) < 1e-9) s = 0;
      const sx = k === 0 || k === 3 ? 1 : -1,
        sy = k < 2 ? 1 : -1,
        p = (v, e) => Math.sign(v) * Math.abs(v) ** e;
      let nx = p(c, 2 - 2 / n),
        ny = p(s, 2 - 2 / n);
      const l = Math.hypot(nx, ny);
      P.push({ x: sx * cx + R * p(c, 2 / n), y: sy * cy + R * p(s, 2 / n), nx: nx / l, ny: ny / l });
    }
  return arc(P);
}
export function circle(R, seg = 160) {
  const P = [];
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * TAU;
    P.push({ x: R * Math.cos(a), y: R * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) });
  }
  return arc(P);
}
export function knurl(R, teeth, depth) {
  const Q = [];
  for (let i = 0; i < teeth; i++)
    for (const [f, r] of [
      [0, R - depth],
      [0.2, R - depth * 0.55],
      [0.36, R],
      [0.64, R],
      [0.8, R - depth * 0.55],
    ]) {
      const a = ((i + f) / teeth) * TAU;
      Q.push([r * Math.cos(a), r * Math.sin(a)]);
    }
  const m = Q.length,
    P = Q.map((q, i) => {
      const a = Q[(i + m - 1) % m],
        b = Q[(i + 1) % m];
      let nx = b[1] - a[1],
        ny = a[0] - b[0];
      const l = Math.hypot(nx, ny);
      return { x: q[0], y: q[1], nx: nx / l, ny: ny / l };
    });
  return arc(P);
}
function arc(P) {
  let u = 0;
  const m = P.length;
  for (let i = 0; i < m; i++) {
    P[i].u = u;
    const b = P[(i + 1) % m];
    u += Math.hypot(b.x - P[i].x, b.y - P[i].y);
  }
  P.len = u;
  return P;
}
/** points [out,z,radius] from front to back, with each corner rounded and exact normals */
export function profile(pts, seg = 5) {
  const O = [];
  const dir = (a, b) => {
    const x = b[0] - a[0],
      y = b[1] - a[1],
      l = Math.hypot(x, y) || 1;
    return [x / l, y / l, l];
  };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (i === 0 || i === pts.length - 1) {
      const d = i ? dir(pts[i - 1], p) : dir(p, pts[1]);
      O.push({ o: p[0], z: p[1], no: -d[1], nz: d[0] });
      continue;
    }
    const a = dir(pts[i - 1], p),
      b = dir(p, pts[i + 1]),
      n1 = [-a[1], a[0]],
      n2 = [-b[1], b[0]],
      dot = Math.max(-1, Math.min(1, n1[0] * n2[0] + n1[1] * n2[1])),
      th = Math.acos(dot);
    if (th < 0.01) {
      O.push({ o: p[0], z: p[1], no: n1[0], nz: n1[1] });
      continue;
    }
    const r = Math.min(p[2] ?? 0.01, (0.49 * Math.min(a[2], b[2])) / Math.tan(th / 2)),
      t = r * Math.tan(th / 2),
      A = [p[0] - a[0] * t, p[1] - a[1] * t],
      sg = n1[0] * n2[1] - n1[1] * n2[0] > 0 ? 1 : -1;
    // centre lies on the inner side of the turn
    const s = sg < 0 ? -1 : 1,
      C = s < 0 ? [A[0] - n1[0] * r, A[1] - n1[1] * r] : [A[0] + n1[0] * r, A[1] + n1[1] * r];
    for (let k = 0; k <= seg; k++) {
      const f = ((th * k) / seg) * s,
        c = Math.cos(f),
        q = Math.sin(f),
        n = [n1[0] * c - n1[1] * q, n1[0] * q + n1[1] * c];
      O.push({
        o: s < 0 ? C[0] + n[0] * r : C[0] - n[0] * r,
        z: s < 0 ? C[1] + n[1] * r : C[1] - n[1] * r,
        no: n[0],
        nz: n[1],
      });
    }
  }
  let v = 0;
  O.forEach((p, i) => {
    if (i) v += Math.hypot(p.o - O[i - 1].o, p.z - O[i - 1].z);
    p.v = v;
  });
  return O;
}
export function sweep(out, prof, { from = 0, to = out.length, uv = 1 } = {}) {
  const closed = to - from === out.length,
    m = to - from + (closed ? 1 : 0),
    k = prof.length,
    pos = [],
    nor = [],
    tex = [],
    idx = [];
  for (let i = 0; i < m; i++) {
    const q = out[(from + i) % out.length],
      u = closed && i === m - 1 ? out.len : q.u;
    for (const p of prof) {
      pos.push(q.x + q.nx * p.o, q.y + q.ny * p.o, p.z);
      nor.push(q.nx * p.no, q.ny * p.no, p.nz);
      tex.push(u * uv, p.v * uv);
    }
  }
  for (let i = 0; i < m - 1; i++)
    for (let j = 0; j < k - 1; j++) {
      const a = i * k + j,
        b = a + k,
        c = a + 1,
        d = b + 1;
      idx.push(a, c, b, b, c, d);
    }
  return geo(pos, nor, tex, idx);
}
export function cap(out, o, z, flip = false) {
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  const Q = out.map((q) => [q.x + q.nx * o, q.y + q.ny * o]);
  for (const [x, y] of Q) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  const pos = [],
    nor = [],
    tex = [],
    idx = [],
    s = flip ? -1 : 1,
    add = (x, y) => {
      pos.push(x, y, z);
      nor.push(0, 0, s);
      tex.push((x - x0) / (x1 - x0), (y - y0) / (y1 - y0));
    };
  add((x0 + x1) / 2, (y0 + y1) / 2);
  Q.forEach((q) => add(...q));
  for (let i = 0; i < Q.length; i++) {
    const a = 1 + i,
      b = 1 + ((i + 1) % Q.length);
    flip ? idx.push(0, b, a) : idx.push(0, a, b);
  }
  return geo(pos, nor, tex, idx);
}
export function ring(ri, ro, z, seg = 200) {
  const pos = [],
    nor = [],
    tex = [],
    idx = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU,
      c = Math.cos(a),
      s = Math.sin(a);
    for (const r of [ri, ro]) {
      pos.push(r * c, r * s, z);
      nor.push(0, 0, 1);
      tex.push(0.5 + ((0.5 * r) / ro) * c, 0.5 + ((0.5 * r) / ro) * s);
    }
    if (i < seg) {
      const k = i * 2;
      idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  return geo(pos, nor, tex, idx);
}
/** a fluted ring, cut the way a watch bezel is: flat polished facets, ridge and valley in turn */
export function flute(r0, z0, r1, z1, n, depth) {
  const pos = [],
    nor = [],
    tex = [],
    idx = [],
    l = Math.hypot(r1 - r0, z1 - z0),
    nr = (z0 - z1) / l,
    nz = (r1 - r0) / l,
    at = (r, z, a, k) => [(r + nr * k) * Math.cos(a), (r + nr * k) * Math.sin(a), z + nz * k];
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU,
      b = ((i + 1) / (n * 2)) * TAU,
      p = i % 2 ? depth : 0,
      q = i % 2 ? 0 : depth,
      A = at(r0, z0, a, p * (r0 / r1)),
      B = at(r1, z1, a, p),
      C = at(r0, z0, b, q * (r0 / r1)),
      D = at(r1, z1, b, q),
      u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]],
      v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const m = Math.hypot(...N) * (N[2] < 0 ? -1 : 1),
      k = pos.length / 3;
    N = N.map((x) => x / m);
    // each facet is very slightly hollow, so the light runs along it as a line
    const am = (a + b) / 2,
      S = [nr * Math.cos(am), nr * Math.sin(am), nz];
    [A, B, C, D].forEach((P, j) => {
      const f = (j < 2 ? p : q) > 0 ? 0.32 : -0.32,
        V = N.map((x, e) => x + S[e] * f),
        w = Math.hypot(...V);
      pos.push(...P);
      nor.push(...V.map((x) => x / w));
      tex.push(0, 0);
    });
    idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
  }
  return geo(pos, nor, tex, idx);
}
function geo(p, n, t, i) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(t, 2));
  g.setIndex(i);
  return g;
}
