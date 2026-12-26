// The light: soft boxes round the object, the way a watch is photographed.
import * as T from 'three';
export function studio(r){
  const s=new T.Scene();s.background=new T.Color(0x0c0c0e);
  const box=(w,h,p,pow,col=0xffffff,soft=.18,at=[0,0,0])=>{const m=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{c:{value:new T.Color(col).multiplyScalar(pow)},s:{value:soft},a:{value:w/h}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;uniform float s,a;varying vec2 v;void main(){vec2 e=min(v,1.-v)*vec2(a,1.);float k=smoothstep(0.,s,min(e.x/min(a,1.),e.y));vec2 q=v-.5;gl_FragColor=vec4(c*k*(1.-.75*dot(q,q)*2.)+vec3(.02),1.);}'});const x=new T.Mesh(new T.PlaneGeometry(w,h),m);x.position.set(...p);x.lookAt(...at);s.add(x)};
  box(9,5,[0,9,2.5],9,0xfff6ea);            // big overhead bank
  box(2.0,11,[-9,1.5,3.5],15,0xffffff,.3);     // left strip
  box(1.5,11,[9.5,1,1.5],13,0xeaf0ff,.3);      // right strip
  box(11,8,[5,5.5,10],2.6,0xfff8f0,1.);       // soft front fill
  box(1.3,9,[6,2,-9],16,0xffffff,.35);        // rims behind
  box(1.3,9,[-6,1,-9],12,0xfff0e0,.35);
  box(1.5,7,[8,3.6,-6],13,0xfff4e6,.5);box(1.5,7,[-7.4,3.6,-7],13,0xffffff,.5); // the frame catches these and lets them go as it turns
  box(12,5,[0,-8,2],.7,0xffffff,.5);         // floor bounce
  const g=new T.PMREMGenerator(r),t=g.fromScene(s,.004,.1,100,{size:512}).texture;g.dispose();return t;
}
