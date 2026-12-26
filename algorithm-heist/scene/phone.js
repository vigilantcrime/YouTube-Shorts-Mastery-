// The object: a titanium phone with a vault dial machined into its back. Units are centimetres.
import * as T from 'three';
import {outline,circle,knurl,profile,sweep,cap,ring,TAU} from './shape.js';
export const W=7.2,H=15.24,Z=.41,DW=6.84,DH=6.84*2576/1186;
const rnd=(s=>()=>((s=Math.imul(s^s>>>15,1|s))^(s+=Math.imul(s^s>>>7,61|s)),((s^s>>>14)>>>0)/4294967296))(7);
function grain(n,make,rx,ry){const d=new Uint8Array(n*n*4),h=make(n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const at=(i,j)=>h[((j+n)%n)*n+(i+n)%n],k=(y*n+x)*4,dx=at(x-1,y)-at(x+1,y),dy=at(x,y-1)-at(x,y+1),l=Math.hypot(dx,dy,1);d[k]=(dx/l*.5+.5)*255;d[k+1]=(dy/l*.5+.5)*255;d[k+2]=(1/l*.5+.5)*255;d[k+3]=255}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;return t}
const streak=n=>{const h=new Float32Array(n*n);for(let y=0;y<n;y++){const base=rnd();let v=base;for(let x=0;x<n;x++){if(rnd()<.012)v=base*.5+rnd()*.5;h[y*n+x]=v}}return h};
const blast=n=>{const h=new Float32Array(n*n);for(let i=0;i<n*n;i++)h[i]=rnd();const g=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){let s=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++)s+=h[((y+j+n)%n)*n+(x+i+n)%n];g[y*n+x]=s/9*1.6}return g};
export function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=16;return t}
const P=(o)=>new T.MeshPhysicalMaterial(o);
// a limit on how bright a reflection can get, so the light never hides what is on the screen
const rein=(m,k)=>{const f=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{f.call(m,s,r);s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','{vec3 rf=max(outgoingLight-totalEmissiveRadiance,0.);outgoingLight=totalEmissiveRadiance+rf/(1.+rf*'+k.toFixed(2)+');}\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'rein'+k+(m.emissiveMap?'s':'');return m};
export function build(blank){
  const phone=new T.Group(),mesh=(g,m,p=phone)=>{const x=new T.Mesh(g,m);p.add(x);return x};
  const brushed=grain(512,streak,.55,3.2),fine=grain(256,blast,1.4,1.4);
  const M={
    side:P({color:0xb9b2a8,metalness:1,roughness:.34,normalMap:brushed,normalScale:new T.Vector2(.16,.16),anisotropy:.55}),
    edge:P({color:0xd9d3ca,metalness:1,roughness:.10}),
    back:P({color:0xb4ada3,metalness:1,roughness:.44,normalMap:fine,normalScale:new T.Vector2(.22,.22)}),
    glass:P({color:0x020203,metalness:0,roughness:.045,ior:1.52,clearcoat:1,clearcoatRoughness:.02}),
    gap:P({color:0x010101,metalness:0,roughness:.9}),
    band:P({color:0x6d6862,metalness:.1,roughness:.55}),
    gold:P({color:0xffc552,metalness:1,roughness:.36,emissive:0x3d2300,normalMap:brushed,normalScale:new T.Vector2(.08,.08)}),
    steel:P({color:0xdedfe2,metalness:1,roughness:.2,normalMap:brushed,normalScale:new T.Vector2(.10,.10)}),
    polish:P({color:0xe9eaec,metalness:1,roughness:.055}),
    dlc:P({color:0x15151a,metalness:.9,roughness:.36}),
    lens:P({color:0x030308,metalness:0,roughness:.015,ior:1.7,clearcoat:1,clearcoatRoughness:0,iridescence:1,iridescenceIOR:1.9,iridescenceThicknessMinimum:300,iridescenceThicknessMaximum:300}),
  };
  const O=outline(W,H,1.24,2.45);
  // ---- body
  const body=new T.Group();phone.add(body);
  mesh(sweep(O,profile([[0,.30],[0,-.30]])),M.side,body);
  mesh(sweep(O,profile([[-.20,.385],[-.105,.4,.012],[-.07,.4,.02],[0,.325,.03],[0,.30]],6)),M.edge,body);
  mesh(sweep(O,profile([[0,-.30],[0,-.325,.03],[-.07,-.4,.02],[-.105,-.4,.012],[-.20,-.385]],6)),M.edge,body);
  mesh(sweep(O,profile([[-.20,-.385],[-.20,.385]])),P({color:0x24221f,metalness:1,roughness:.45,side:T.DoubleSide}),body);
  // aerial breaks
  const near=(tx,ty)=>{let b=0,bd=1e9;O.forEach((q,i)=>{const d=Math.hypot(q.x-tx,q.y-ty);if(d<bd){bd=d;b=i}});return b};
  const strap=(x,y,ax)=>{const g=new T.BoxGeometry(ax?.075:.012,ax?.012:.075,.655);const m=mesh(g,M.band,body);m.position.set(x,y,0)};
  strap(W/2-.0035,H/2-1.95,0);strap(-W/2+.0035,H/2-1.95,0);strap(W/2-.0035,-H/2+1.95,0);strap(-W/2+.0035,-H/2+1.95,0);strap(1.9,-H/2+.0035,1);strap(-1.9,H/2-.0035,1);
  // buttons: a pill in a dark slot
  const pill=(len,wid,rise,m)=>{const g=new T.Group(),o=outline(wid,len,wid/2-.001,2,14),q=outline(wid+.05,len+.05,(wid+.05)/2-.001,2,14);mesh(cap(q,0,.003),M.gap,g);mesh(sweep(o,profile([[-.05,rise],[0,rise,.035],[0,0]],6)),m,g);mesh(cap(o,-.05,rise),m===M.edge?M.side:m,g);return g};
  const put=(g,x,y,r)=>{g.position.set(x,y,0);g.rotation.y=r;body.add(g)};
  put(pill(1.75,.34,.055,M.gold),W/2,2.35,Math.PI/2);put(pill(1.05,.34,.055,M.edge),-W/2,3.1,-Math.PI/2);put(pill(1.05,.34,.055,M.edge),-W/2,1.75,-Math.PI/2);put(pill(.62,.34,.055,M.edge),-W/2,4.45,-Math.PI/2);
  {const g=new T.Group();g.rotation.x=Math.PI/2;g.position.y=-H/2;body.add(g);const o=outline(.92,.32,.159,2,12);mesh(cap(o,0,.004),M.gap,g);mesh(sweep(o,profile([[0,.004],[.03,.006,.01],[.035,0]])),M.edge,g);for(const s of[-1,1])for(let i=0;i<5;i++){const c=mesh(cap(circle(.055,20),0,.004),M.gap,g);c.position.x=s*(.95+i*.21)}}
  // ---- front glass and display
  const front=new T.Group();phone.add(front);const G=outline(W-.22,H-.22,1.135,2.45);
  mesh(sweep(G,profile([[-.12,.428],[-.02,.424,.05],[0,.385,.03],[0,.37]],7)),M.glass,front);mesh(sweep(G,profile([[-.235,.4279],[-.12,.428]])),M.glass,front);mesh(cap(G,-.01,.372,true),M.gap,front);
  const D=outline(DW,DH,1.0,2.45),u={sA:{value:blank},sB:{value:blank},wipe:{value:0},beam:{value:new T.Color(1,.16,.08)},gain:{value:1}};
  const scr=P({color:0,metalness:0,roughness:.05,ior:1.5,emissive:0xffffff,emissiveMap:blank,toneMapped:false,envMapIntensity:.7});
  scr.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
uniform sampler2D sA,sB;uniform float wipe,gain;uniform vec3 beam;`).replace('#include <emissivemap_fragment>',`float yy=1.-vEmissiveMapUv.y;vec3 e=yy<wipe?texture2D(sB,vEmissiveMapUv).rgb:texture2D(sA,vEmissiveMapUv).rgb;float on=step(.0002,wipe)*step(wipe,.9998),dd=abs(yy-wipe);
totalEmissiveRadiance=e*gain+on*(beam*(1.-smoothstep(.0008,.0032,dd))*4.+beam*exp(-dd*70.)*.55);`)};
  rein(scr,34);scr.customProgramCacheKey=()=>'screen';const face=mesh(cap(D,.004,.4285),scr,front);const hole=mesh(cap(circle(.15,40),0,.436),rein(P({color:0x020204,roughness:.08,clearcoat:1}),34),front);hole.position.y=DH/2-.42;const eye=mesh(cap(circle(.06,30),0,.442),M.lens,front);eye.position.y=DH/2-.42;
  // ---- back: blasted titanium with the vault dial
  const back=new T.Group();back.rotation.y=Math.PI;phone.add(back);
  mesh(sweep(G,profile([[-.10,.418],[-.015,.415,.04],[0,.385,.02],[0,.37]],7)),M.back,back);{const g=cap(G,-.10,.418),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*7,uv.getY(i)*15);mesh(g,M.back,back)}mesh(cap(G,-.01,.372,true),M.gap,back);
  const seat=new T.Group();seat.position.set(0,2.55,.418);back.add(seat);const C=(r,p,m,g=seat,s=5)=>mesh(sweep(circle(r,200),profile(p,s)),m,g);
  C(3.0,[[-.10,.008],[0,.006,.02],[.0,-.01]],M.gap);
  C(2.95,[[-.24,.02],[-.24,.13,.012],[-.17,.165,.03],[-.07,.165,.03],[0,.09,.03],[0,0]],M.polish,seat,7);
  const idx=mesh(sweep(outline(.12,.24,.03,2,5),profile([[-.02,.20],[0,.19,.01],[0,.15]])),M.gold,seat);idx.position.y=2.80;{const c=mesh(cap(outline(.12,.24,.03,2,5),-.02,.20),M.gold,seat);c.position.y=2.80}
  const dial=new T.Group();seat.add(dial);
  const face2=canvas(2048,2048,(g,w)=>{g.fillStyle='#0d0d10';g.fillRect(0,0,w,w);g.translate(w/2,w/2);const R=w/2;for(let i=0;i<100;i++){g.save();g.rotate(i/100*TAU);const b=i%10===0,m=i%5===0;g.fillStyle=b?'#fff':'#d8d8da';g.fillRect(-(b?5:2.6),-R*.968,b?10:5.2,b?R*.105:m?R*.085:R*.055);if(b){g.font='600 104px Archivo';g.textAlign='center';g.textBaseline='middle';g.fillText(i,0,-R*.785)}g.restore()}});
  mesh(ring(1.55,2.69,.055),P({map:face2,color:0xffffff,metalness:.35,roughness:.42,clearcoat:.35,clearcoatRoughness:.35}),dial);
  C(2.69,[[-.02,.055],[0,.05,.01],[0,0]],M.dlc,dial);C(1.62,[[-.14,.075],[-.03,.075,.01],[0,.055]],M.gold,dial);
  const K=knurl(1.5,90,.055);mesh(sweep(K,profile([[-.012,.535],[0,.52,.006],[0,.10]],3)),M.steel,dial);mesh(ring(1.38,1.478,.533),M.steel,dial);C(1.445,[[-.09,.60],[-.045,.60,.02],[0,.555,.02],[0,.53]],M.polish,dial,6);
  {const t=new T.Group();dial.add(t);const top=mesh(ring(1.0,1.36,.60,1440),P({color:0xe2e3e6,metalness:1,roughness:.24,anisotropy:.9}),t);
    // circular brushing: turn the uvs into polar ones so the grain runs round
    const p=top.geometry.attributes.position,uv=top.geometry.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,Math.floor(i/2)/1440*9,Math.hypot(p.getX(i),p.getY(i)))}
  const mark=mesh(cap(outline(.07,.26,.034,2,6),0,.603),M.gold,dial);mark.position.y=1.21;
  C(1.0,[[0,.60],[-.03,.585,.02],[-.05,.50]],M.polish,dial);C(.95,[[0,.52],[-.10,.50,.02],[-.12,.42,.02],[-.24,.40,.02],[-.28,.30]],M.dlc,dial);
  const lens=mesh(new T.SphereGeometry(1.35,64,24,0,TAU,0,.56),M.lens,dial);lens.rotation.x=Math.PI/2;lens.position.z=-.62-.18;
  mesh(cap(circle(1.02,60),0,.27),M.gap,dial);{const t=mesh(sweep(circle(.992,160),profile([[0,.575],[0,.05]])),P({color:0x0a0a0c,metalness:.6,roughness:.32,side:T.DoubleSide}),dial);t.castShadow=false;mesh(sweep(circle(1.0,200),profile([[0,.60],[-.03,.585,.02],[-.05,.50]],5)),P({color:0xe9eaec,metalness:1,roughness:.08,side:T.BackSide}),dial)}
  // engraving
  const tag=canvas(2048,512,(g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle='#fff';g.textAlign='center';g.font='600 118px Archivo';g.fillText('The Algorithm Heist',w/2,150);g.font='500 86px Archivo';g.fillText('445,425,272',w/2,330)});
  const eng=mesh(new T.PlaneGeometry(4.4,1.1),P({color:0x1d1b19,metalness:.8,roughness:.6,alphaMap:tag,transparent:true,depthWrite:false}),back);eng.position.set(0,-4.7,.4195);
  const led=mesh(cap(circle(.24,40),0,.4192),P({color:0xf5ecd2,roughness:.25,clearcoat:1,emissive:0x332e22}),back);led.position.set(2.72,6.55,0);const lr=mesh(sweep(circle(.27,60),profile([[-.03,.43],[0,.425,.008],[0,.41]])),M.polish,back);lr.position.set(2.72,6.55,0);
  const plates=[];const PO=outline(W-.34,H-.34,1.07,2.45),rim=sweep(PO,profile([[-.03,.07],[0,.04,.02],[0,-.04,.02],[-.03,-.07]],5)),bk=cap(PO,-.03,-.07,true),fc=cap(PO,-.03,.07);
  for(let i=0;i<4;i++){const g=new T.Group();g.visible=false;phone.add(g);const m=rein(P({color:0,metalness:0,roughness:.06,ior:1.5,emissive:0xffffff,emissiveMap:blank,toneMapped:false,envMapIntensity:.6}),34);mesh(rim,M.edge,g);mesh(bk,M.dlc,g);mesh(fc,m,g);g.userData.m=m;plates.push(g)}
  rein(M.glass,34);rein(M.back,.55);rein(M.side,.35);
  phone.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});face.castShadow=false;
  return{plates,phone,body,front,back,dial,u,scr,M,O,G};
}
