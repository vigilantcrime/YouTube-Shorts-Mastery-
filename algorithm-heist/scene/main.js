// One object, held still in the middle of the page. Scroll turns it, lights it and opens it.
import * as T from 'three';import {build,W,H,DW,DH} from './phone.js';import {studio} from './studio.js';import word from './word.json';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
const still=matchMedia('(prefers-reduced-motion:reduce)').matches,FOV=24,TAN=Math.tan(FOV*Math.PI/360),PI=Math.PI;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ease=t=>t*t*t*(t*(t*6-15)+10);
const GOLD=0xff9a1f,RED=0xff2d12,WHITE=0xc9d4ea,BLUE=0x2f6bff,PINK=0xff2f7d;
// x and y are fractions of half the view, h is the phone's height as a fraction of the view. L: wide screens, P: phones.
const SC=[
 {id:'top',env:0.05,   scr:0,acc:GOLD, glow:1,  word:1, L:{x:.40,y:.0,h:.80,rx:.05,ry:-.46,rz:0},P:{x:.0,y:.27,h:.43,rx:.05,ry:-.42,rz:0},dr:.20},
 {id:'meal',env:0.42,  scr:1,acc:RED,  glow:.85,word:0, L:{x:.45,y:-.075,h:.855,rx:.02,ry:-.30,rz:.02},P:{x:0,y:.36,h:.46,rx:.02,ry:-.26,rz:0},dr:.34},
 {id:'police',env:0.8,scr:2,acc:WHITE,glow:.55,word:0, L:{x:-.46,y:-.075,h:.855,rx:.02,ry:.36,rz:-.02},P:{x:0,y:.36,h:.46,rx:.02,ry:.30,rz:0},dr:-.34},
 {id:'insta',env:1.19, scr:3,acc:PINK, glow:.6, word:0, L:{x:.45,y:-.075,h:.855,rx:.04,ry:-.38,rz:.03},P:{x:0,y:.36,h:.46,rx:.04,ry:-.30,rz:0},dr:.34},
 {id:'stick',env:1.57, scr:4,acc:BLUE, glow:1,  word:0, L:{x:-.42,y:-.06,h:.80,rx:.03,ry:.34,rz:0},P:{x:0,y:.37,h:.45,rx:.03,ry:.28,rz:0},dr:-.24},
 {id:'lock',env:2.0,  scr:7,acc:GOLD, glow:.8, word:0, L:{x:.92,y:-.07,h:1.62,rx:.10,ry:PI+.40,rz:-PI/2},P:{x:.9,y:.36,h:1.0,rx:.08,ry:PI+.34,rz:-PI/2},dr:-.4,dial:2.4},
 {id:'inside',env:2.5,scr:7,acc:WHITE,glow:.8, word:0, L:{x:.0,y:-.20,h:.57,rx:.10,ry:2*PI-.92,rz:0},P:{x:.0,y:.30,h:.32,rx:.10,ry:2*PI-.92,rz:0},dr:.12,dial:2.4,ex:1},
 {id:'close',env:0.05, scr:0,acc:GOLD, glow:1,  word:1, L:{x:.40,y:.0,h:.80,rx:.05,ry:2*PI-.46,rz:0},P:{x:.0,y:.27,h:.43,rx:.05,ry:2*PI-.42,rz:0},dr:.20,dial:0},
];
const SCR=['hero','meal','police','insta','sm1','sm2','sm3','cr-prompts'],PL=['cr-formats','cr-job','cr-skills','cr-beams'];
let r,s,cam,ph,back,floor,shade,wd,wm,key,portrait=false,vw=1,vh=1,sv=1,wordY=0,keys=[],calls=[],tex=[],blank;
function glyphs(){const G=[];for(const g of word.g){const sp=new T.ShapePath();for(const[op,a]of g){if(op==='m')sp.moveTo(...a[0]);else if(op==='l')sp.lineTo(...a[0]);else if(op==='q'){for(let i=0;i<a.length-1;i++){const q=a[i],e=i===a.length-2?a[i+1]:[(q[0]+a[i+1][0])/2,(q[1]+a[i+1][1])/2];sp.quadraticCurveTo(...q,...e)}}else if(op==='c'&&a.length)sp.bezierCurveTo(...a[0],...a[1],...a[2])}G.push(...sp.toShapes())}const g=new T.ShapeGeometry(G,24);g.translate(-word.w/2,-word.h/2,0);return g}
const NOISE='float n21(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';
function stage(){
  s=new T.Scene();s.background=new T.Color(0);s.environment=studio(r);cam=new T.PerspectiveCamera(FOV,1,5,420);
  const V='varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  back=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({depthWrite:false,uniforms:{c:{value:new T.Color()},k:{value:1},a:{value:new T.Vector2(1,1)}},vertexShader:V,fragmentShader:NOISE+'uniform vec3 c;uniform float k;uniform vec2 a;varying vec2 v;void main(){vec2 q=(v-.5)*a;float d=length(q*vec2(1.,.82));float g=exp(-d*d*13.)*.085+exp(-d*d*4.2)*.018;vec3 o=c*g*k;o=pow(o,vec3(.4545));o+=(n21(gl_FragCoord.xy)-.5)/200.;gl_FragColor=vec4(o,1.);}'}));back.renderOrder=-10;s.add(back);
  const pool=(c,p)=>new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{c:{value:new T.Color(c)},k:{value:1}},vertexShader:V,fragmentShader:NOISE+`uniform vec3 c;uniform float k;varying vec2 v;void main(){float d=length(v-.5)*2.;float g=pow(max(0.,1.-d),${p});gl_FragColor=vec4(pow(c,vec3(.4545)),clamp(g*k+(n21(gl_FragCoord.xy)-.5)/120.*step(.004,g),0.,1.));}`}));
  floor=pool(GOLD,'2.1');shade=pool(0,'1.3');s.add(floor,shade);floor.renderOrder=-6;shade.renderOrder=-5;
  wm=new T.ShaderMaterial({depthWrite:false,uniforms:{c:{value:new T.Color()},lit:{value:0},px:{value:0}},vertexShader:'varying vec2 p;varying vec4 w;void main(){p=position.xy;w=modelMatrix*vec4(position,1.);gl_Position=projectionMatrix*viewMatrix*w;}',fragmentShader:`uniform vec3 c;uniform float lit,px;varying vec2 p;varying vec4 w;void main(){float x=p.x/${word.w.toFixed(3)}+.5,y=p.y/${word.h.toFixed(3)}+.5;float on=smoothstep(x-.002,x+.002,lit*1.01);float h=smoothstep(.40,.80,x);h*=h;vec3 dark=mix(vec3(.020,.020,.023),vec3(.050,.048,.050),y);vec3 hot=mix(c*vec3(.80,.66,.5),c*1.05+vec3(.06,.10,.01),smoothstep(.0,1.,y*.6+x*.5));vec3 o=mix(dark,hot,h);float sh=1.-.62*exp(-pow((w.x-px)/3.6,2.));o*=mix(1.,sh,.9);float edge=exp(-abs(x-lit*1.01)*90.)*step(lit,.999);gl_FragColor=vec4(pow(max(o*on+vec3(1.,.5,.2)*edge*on,0.),vec3(.4545)),1.);}`});
  wd=new T.Mesh(glyphs(),wm);wd.renderOrder=-8;s.add(wd);
  key=new T.DirectionalLight(0xffffff,1.7);key.castShadow=true;key.shadow.mapSize.set(2048,2048);Object.assign(key.shadow.camera,{left:-10,right:10,top:10,bottom:-10,near:1,far:44});key.shadow.bias=-.0004;key.shadow.normalBias=.012;key.shadow.radius=3;s.add(key,key.target);
  ph=build(blank);s.add(ph.phone);
}
const load=(f)=>new Promise((ok,no)=>{const i=new Image();i.decoding='async';i.onload=()=>i.decode().catch(()=>{}).then(()=>{const t=new T.Texture(i);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(16,r.capabilities.getMaxAnisotropy());t.needsUpdate=true;ok(t)});i.onerror=no;i.src='scr/'+f+'.webp'});
// ---- layout: where each scene starts and stops holding still
function measure(){
  // the tall and short heights of the window, so a phone's address bar can come and go without moving anything
  const q=$('#rule').children;vw=root.clientWidth;vh=q[0].offsetHeight;sv=q[1].offsetHeight;portrait=vw/sv<.92;root.classList.toggle('tall',portrait);const y=scrollY;keys=[];
  for(const c of SC){const e=document.getElementById(c.id);if(!e)continue;const b=e.getBoundingClientRect(),t=b.top+y,P={...(portrait?c.P:c.L)};
    if(portrait){const cp=$('.copy',e),top=sv-parseFloat(getComputedStyle(cp.parentNode).paddingBottom)-cp.offsetHeight,wh=vw*.90/word.w*word.h,r1=top-30;let r0=70;if(c.word){wordY=1-2*(74+wh/2)/vh;r0=74+wh*.62}
      let hp=Math.min((r1-r0)*.96,vw*1.3);if(c.id==='lock'){hp=Math.min((r1-r0)*.92,vw*1.02)/W*H;P.x=2.55/H*hp*Math.cos(.34)/(vw/2)}if(c.ex)hp=Math.min((r1-r0)*.84,vw*.86);P.h=hp/vh;P.y=1-(r0+r1)/vh}
    else if(c.id==='lock'){P.h=Math.min(1.5,.80*vw/vh);P.x=.07+P.h*vh/vw*.94}
    keys.push({c,a:Math.max(0,t),b:Math.max(0,t+b.height-sv),P})}
  const f=$('#flat').getBoundingClientRect();flat=[f.top+y,f.bottom+y];
  if(r){r.setSize(vw,vh,false);cam.aspect=vw/vh;cam.updateProjectionMatrix()}want=true;
}
let flat=[0,0],want=true,cur=0,goal=0,last=0,mx=0,my=0,tx=0,ty=0,intro=still?1:0,t0=0,pick=0,pickFrom=0,pickT=1,pr=1,slow=0,frames=0,booted=false;
const WARM=new T.Color(1,.74,.62),col=new T.Color(),c2=new T.Color();
function pose(y){
  let i=0;while(i<keys.length-1&&y>keys[i].b)i++;let A,B,t=0,hold=0;
  if(y>=keys[i].a||i===0){A=B=keys[i];hold=keys[i].b>keys[i].a?cl((y-keys[i].a)/(keys[i].b-keys[i].a)):.5}else{A=keys[i-1];B=keys[i];t=cl((y-A.b)/(B.a-A.b))}
  const e=still?+(t>=.5):ease(t),a=A.P,b=B.P,L=k=>lerp(a[k],b[k],e),q=(o,k,d)=>o.c[k]??d;const o={};
  for(const k of['x','y','rx','rz'])o[k]=L(k);o.h=Math.exp(lerp(Math.log(a.h),Math.log(b.h),e));
  const hA=still?0:A===B?hold-.5:.5,hB=still?0:A===B?hold-.5:-.5;o.ry=lerp(a.ry+A.c.dr*hA,b.ry+B.c.dr*hB,e);o.env=lerp(A.c.env+.17*hA,B.c.env+.17*hB,e);
  o.dial=lerp(q(A,'dial',0)*(A.c.id==='lock'?hA+.5:1),q(B,'dial',0)*(B.c.id==='lock'?hB+.5:1),e);o.ex=lerp(q(A,'ex',0),q(B,'ex',0),A.c.id==='lock'&&!still?ease(cl((t-.30)/.70)):e);
  o.glow=lerp(A.c.glow,B.c.glow,e);col.set(A.c.acc).lerp(c2.set(B.c.acc),e);
  o.sa=A.c.scr;o.sb=B.c.scr;o.wipe=A===B?0:still?+(t>=.5):cl((t-.30)/.40);o.word=A===B?A.c.word:0;o.wordShift=0;
  // the word belongs to the page: it leaves with it
  const w=A.c.word&&A!==B?A:B.c.word&&A!==B?B:A.c.word?A:null;o.w=w?1:0;if(w)o.wordShift=(y<w.a?y-w.a:y>w.b?y-w.b:0)/vh*2;
  o.i=A===B?i:t<.5?i-1:i;o.k=i;o.hold=hold;o.on=A===B;o.t=t;return o;
}
const v3=new T.Vector3();
function draw(now){
  const o=pose(cur),I=intro,k=ease(I),d=H/(o.h*2*TAN),hh=d*TAN,hw=hh*cam.aspect;
  const px=o.x*hw,py=o.y*hh;cam.position.set(tx*.9,ty*.6+.4,d);cam.lookAt(0,0,0);
  ph.phone.position.set(px,py,0);ph.phone.rotation.set(o.rx+ty*.03,o.ry+tx*.06-(1-k)*1.15,o.rz);
  ph.dial.rotation.z=-o.dial*2*PI;
  // open it up: front, four pages, frame, back
  const ex=o.ex,G=portrait?2.2:5.4;ph.front.position.z=ex*G*2.5;ph.plates.forEach((p,i)=>{p.visible=ex>.02;p.position.z=ex*G*(1.5-i)});ph.body.position.z=-ex*G*1.0*.0-ex*G*2.5;ph.back.position.z=-ex*G*2.5;
  const S=o.sa,Q=o.sb;let sa=tex[S]||blank,sb=tex[Q]||blank,wi=o.wipe;const P4=j=>tex[4+j]||blank;
  if(S===4)sa=P4(pick);if(Q===4)sb=P4(pick);if(S===4&&Q===4&&pickT<1){sa=P4(pickFrom);sb=P4(pick);wi=ease(pickT)}
  ph.u.sA.value=sa;ph.u.sB.value=sb;ph.u.wipe.value=wi;ph.u.beam.value.copy(col).multiplyScalar(1.3).addScalar(.1);ph.u.gain.value=cl(I*5);
  back.position.set(px*.55,py*.4,-14);const bh=(d+14)*TAN*2.6,bw=bh*Math.max(1,cam.aspect);back.scale.set(bw,bh,1);{const z=portrait?1.7:1.3;back.material.uniforms.a.value.set(bw/bh*z,z)};back.material.uniforms.c.value.copy(col).multiply(WARM);back.material.uniforms.k.value=o.glow*cl((I-.15)*2)*.9;
  const fy=py-Math.abs(Math.cos(o.rz))*H/2-Math.abs(Math.sin(o.rz))*W/2-1.0,op=1-ex*.35;floor.position.set(px,fy,0);floor.scale.set(lerp(27,40,ex),5.2,1);floor.material.uniforms.c.value.copy(col).multiply(WARM);floor.material.uniforms.k.value=.5*o.glow*cl((I-.15)*2)*op;shade.position.set(px,fy+.05,.1);shade.scale.set(lerp(9.5,30,ex),1.15,1);shade.material.uniforms.k.value=.95;
  wd.visible=!!o.w;if(o.w){const D=d+6,ww=2*D*TAN*cam.aspect*.90,sc=portrait?ww/word.w:Math.min(ww/word.w,2*D*TAN*.36/word.h);wd.scale.setScalar(sc);const top=portrait?wordY:.50;wd.position.set(0,D*TAN*(top+o.wordShift),-6);wm.uniforms.lit.value=cl((I-.25)/.55);wm.uniforms.px.value=px;wm.uniforms.c.value.copy(col)}
  key.position.set(px-6,py+11,10);key.target.position.set(px,py,0);key.intensity=1.7*cl((I-.1)*3);s.environmentIntensity=1.45*cl((I-.1)*2.2);s.environmentRotation.y=o.env+tx*.12-(1-k)*.9;
  r.render(s,cam);labels(o);words(o);window.__tri=r.info.render.triangles;return o;
}
// ---- callouts: a dot on the object, a line, a few words
function labels(o){
  ph.phone.updateMatrixWorld();const id=keys[o.i]?.c.id;
  for(const c of calls){const on=c.sec===id&&(o.on||(c.sec==='inside'?o.t>.93:false))&&!portrait&&intro>=1;if(on!==c.on){c.on=on;c.el.classList.toggle('on',on)}if(!on&&!c.was)continue;c.was=on;
    const p=c.part==='scr'?v3.set((c.u-.5)*DW,(.5-c.v)*DH,.45).applyMatrix4(ph.front.matrixWorld):c.part==='front'?v3.set(0,H/2-.1,.4).applyMatrix4(ph.front.matrixWorld):c.part==='back'?v3.set(0,H/2-.1,-.4).applyMatrix4(ph.phone.matrixWorld).setZ(0):v3.set(0,H/2-.2,0).applyMatrix4(ph.plates[c.n].matrixWorld);
    if(c.part==='back'){v3.set(0,H/2,.4).applyMatrix4(ph.back.matrixWorld)}
    v3.project(cam);c.el.style.transform=`translate3d(${((v3.x*.5+.5)*vw).toFixed(1)}px,${((.5-v3.y*.5)*vh).toFixed(1)}px,0)`}
}
function frame(now){
  requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1e3||.016);last=now;goal=scrollY;
  if(document.hidden)return;
  if(intro<1){if(!t0)t0=now;intro=cl((now-t0)/1500);want=true}
  if(pickT<1){pickT=cl(pickT+dt/.55);want=true}
  const g=still?1:1-Math.exp(-dt*13);if(Math.abs(goal-cur)>.15){cur+=(goal-cur)*g;want=true}else if(cur!==goal){cur=goal;want=true}
  if(Math.abs(mx-tx)+Math.abs(my-ty)>.0015){tx+=(mx-tx)*(1-Math.exp(-dt*6));ty+=(my-ty)*(1-Math.exp(-dt*6));want=true}
  if(!want)return;if(cur>flat[0]&&cur+vh<flat[1]){want=false;words(null);return}
  want=false;draw(now);
  // keep it smooth: give up a little sharpness before giving up a frame
  if(booted&&intro>=1){frames++;if(dt>.024)slow++;if(frames>=50){if(slow>22&&pr>1){pr=Math.max(1,pr-.25);r.setPixelRatio(pr);r.setSize(vw,vh,false)}frames=slow=0}}
}
// ---- the words. Each block stands still; its lines are drawn up into place and drawn out again, in step with the object.
// Nothing scrolls past anything else, and nothing fades.
let sets=[],scene=null;
function collect(){sets=keys.map(k=>{const cp=$('#'+k.c.id+' .copy'),n=$('[data-n]',cp);return{cp,ch:[...cp.children],s:[],n:n&&{e:n,to:+n.dataset.n,pre:n.dataset.p||'',v:null}}})}
// p: -1 not here yet, 0 in place, 1 gone
function put(S,p){const m=S.ch.length;S.ch.forEach((e,i)=>{let q=p;if(p<0)q=-(1-ease(cl(((1+p)*(1+.16*(m-1))-i*.16))));else if(p>0)q=ease(cl(p*(1+.10*(m-1))-i*.10));
    q=Math.round(q*1e4)/1e4;if(S.s[i]===q)return;S.s[i]=q;const a=(Math.abs(q)*108).toFixed(2);
    e.style.clipPath=q===0?'':q<0?`inset(-6% -4% ${a}% -4%)`:`inset(${a}% -4% -6% -4%)`;e.style.transform=q===0?'':`translate3d(0,${(-q*108).toFixed(2)}%,0)`});
  const on=p===0;if(S.on!==on){S.on=on;S.cp.classList.toggle('on',on)}}
function words(o){
  let id='';sets.forEach((S,i)=>{let p=i===(o?o.k:-9)?0:1,c=1;
    if(o&&!o.on){const t=o.t,far=keys[o.k].a-keys[o.k-1].b>vh*2.5;if(i===o.k-1)p=still||far?+(t>.5):cl(t/(portrait?.42:.36));else if(i===o.k){p=still||far?-(t<=.5):cl((t-(portrait?.5:.6))/(portrait?.5:.4))-1;c=still||far?1:cl((t-.58)/.34)}else p=1}
    if(p===0)id=keys[i].c.id;put(S,p);
    if(S.n){const v=S.n.pre+Math.round(S.n.to*(1-Math.pow(1-c,3))).toLocaleString('en-GB');if(v!==S.n.v){S.n.v=v;S.n.e.textContent=v}}});
  if(id!==scene){scene=id;root.dataset.scene=id}
}
export async function start(){
  const cv=$('#stage');blank=new T.DataTexture(new Uint8Array([0,0,0,255]),1,1);blank.needsUpdate=true;
  r=new T.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});if(!r.capabilities.isWebGL2)throw Error('no webgl2');
  const best=Math.min(2,Math.max(1.5,devicePixelRatio||1));pr=best;r.setPixelRatio(pr);r.toneMapping=T.NeutralToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;
  await document.fonts.load('600 40px Archivo');stage();
  calls=$$('.call').map(el=>({el,sec:el.dataset.sec,part:el.dataset.part,n:+el.dataset.n||0,u:+el.dataset.u||0,v:+el.dataset.v||0,on:false}));
  measure();collect();cur=goal=scrollY;if(cur>vh*.5)intro=1;tex[0]=await load(SCR[0]);r.initTexture(tex[0]);
  if(r.compileAsync)await r.compileAsync(s,cam);
  addEventListener('resize',measure);new ResizeObserver(measure).observe(document.body);document.fonts.ready.then(measure);
  if(matchMedia('(hover:hover)').matches&&!still)addEventListener('pointermove',e=>{mx=e.clientX/vw*2-1;my=-(e.clientY/vh*2-1)},{passive:true});
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();root.classList.add('flatgl')});
  root.classList.add('gl');measure();
  // a link reached by keyboard brings its own scene with it
  $('main')?.addEventListener('focusin',e=>{const i=sets.findIndex(S=>S.cp.contains(e.target));if(i>=0&&!sets[i].on)scrollTo(0,keys[i].c.id==='close'?keys[i].a:(keys[i].a+keys[i].b)/2)});
  requestAnimationFrame(frame);
  // the rest of the screens arrive in the order they are needed
  for(let i=1;i<SCR.length;i++)try{tex[i]=await load(SCR[i]);r.initTexture(tex[i]);want=true}catch(e){}
  for(let i=0;i<4;i++)try{const t=await load(PL[i]);ph.plates[i].userData.m.emissiveMap=t;r.initTexture(t);want=true}catch(e){}
  booted=true;root.dataset.ready='1';
}
export function choose(i){if(i===pick)return;pickFrom=pick;pick=i;pickT=still?1:0;want=true}
if(typeof STILL!=='undefined'&&STILL)window.__still=(c,textures)=>{keys=[{c,a:0,b:0,P:c.P}];cur=0;intro=1;tx=ty=0;if(textures)textures.forEach(([i,t])=>tex[i]=t);draw(0)},window.__tex=load;
window.__heist={go:(y)=>{scrollTo(0,y);cur=goal=scrollY;intro=1;want=true;tx=ty=mx=my=0;return draw(0).i},keys:()=>keys.map(k=>[k.c.id,k.a,k.b]),pick:choose,intro:v=>{intro=v;draw(0)}};
