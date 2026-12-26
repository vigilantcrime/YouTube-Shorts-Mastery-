// The light. One picture of a studio, holding three kinds of lamp in its red, green and blue:
// white keys, cool fill, and the coloured rims. LIT mixes them, so every scene can colour its own light.
import * as T from 'three';
export const LIT = { value: new T.Matrix3() };
const C = T.ShaderChunk;
C.envmap_physical_pars_fragment =
  'uniform mat3 LIT;\n' + C.envmap_physical_pars_fragment.replaceAll('envMapColor.rgb * envMapIntensity', '( LIT * envMapColor.rgb ) * envMapIntensity');
/** key, fill and rim colours (three.js colours, already multiplied by their strength) */
export const light = (k, f, a) => LIT.value.set(k.r, f.r, a.r, k.g, f.g, a.g, k.b, f.b, a.b);
// azimuth from the camera's side (0) round to the right, elevation, width, height, roll (degrees), softness, [key, fill, rim]
const LAMPS = [
  [-50, 19, 40, 34, 26, 0.6, [6.5, 0, 0]], // the big window the glass picks up
  [36, 30, 60, 30, -14, 0.9, [1.5, 1.2, 0]], // broad front fill
  [0, 82, 70, 44, 0, 0.7, [9, 0, 0]], // overhead bank
  [132, 7, 20, 30, 0, 0.95, [17, 0, 0]], // behind right: runs down the frame
  [-134, 7, 20, 30, 0, 0.95, [15, 0, 0]], // behind left
  [104, -8, 26, 74, 4, 0.9, [0, 0, 13]], // coloured rims, both sides
  [-106, -8, 26, 74, -4, 0.9, [0, 0, 13]],
  [168, 20, 40, 40, 0, 1, [0, 2.4, 3]],
  [-168, 20, 40, 40, 0, 1, [0, 2.4, 3]],
  [0, -64, 110, 40, 0, 1, [0, 0, 2.2]], // the colour thrown back up by the floor
  [74, 26, 9, 46, 10, 0.5, [15, 0, 0]], // thin strips: the sparkle on turned metal
  [-78, 22, 7, 52, -8, 0.5, [15, 0, 0]],
  [14, 44, 5, 34, 74, 0.5, [9, 0, 0]],
  [-46, -34, 5, 40, 38, 0.5, [8, 0, 3]], // and low ones, so gold in shadow still glints
  [40, -38, 5, 40, -34, 0.5, [6, 0, 4]],
  [-14, -52, 4, 30, 70, 0.5, [7, 0, 2]],
];
export function studio(r) {
  const rad = Math.PI / 180,
    s = new T.Scene(),
    v = (x) => (Number.isInteger(x) ? x + '.' : String(x)),
    f3 = (a) => `vec3(${a.map((x) => v(+x.toFixed(5))).join(',')})`,
    body = LAMPS.map(([az, el, w, h, roll, soft, c]) => {
      const d = new T.Vector3(Math.sin(az * rad) * Math.cos(el * rad), Math.sin(el * rad), Math.cos(az * rad) * Math.cos(el * rad)),
        up = Math.abs(d.y) > 0.98 ? new T.Vector3(0, 0, -1) : new T.Vector3(0, 1, 0),
        x = new T.Vector3().crossVectors(up, d).normalize(),
        y = new T.Vector3().crossVectors(d, x);
      x.applyAxisAngle(d, roll * rad);
      y.applyAxisAngle(d, roll * rad);
      return `o+=lamp(p,${f3(d.toArray())},${f3(x.toArray())},${f3(y.toArray())},vec2(${v(+Math.tan((w * rad) / 2).toFixed(5))},${v(+Math.tan((h * rad) / 2).toFixed(5))}),${v(soft)})*${f3(c)};`;
    }).join('\n');
  s.add(
    new T.Mesh(
      new T.SphereGeometry(20, 96, 64),
      new T.ShaderMaterial({
        side: T.BackSide,
        vertexShader: 'varying vec3 q;void main(){q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 q;float lamp(vec3 p,vec3 d,vec3 x,vec3 y,vec2 h,float s){float f=dot(p,d);if(f<=.02)return 0.;vec2 u=abs(vec2(dot(p,x),dot(p,y))/f/h);vec2 e=1.-smoothstep(vec2(1.-s),vec2(1.),u);float c=e.x*e.y;return c*(1.-.35*dot(u,u)*.5);}
void main(){vec3 p=normalize(q),o=vec3(.05,.06,.012)+vec3(.03,.05,0.)*max(p.y,0.);${body}gl_FragColor=vec4(o,1.);}`,
      }),
    ),
  );
  const g = new T.PMREMGenerator(r),
    t = g.fromScene(s, 0, 0.1, 100, { size: 512 }).texture;
  g.dispose();
  return t;
}
