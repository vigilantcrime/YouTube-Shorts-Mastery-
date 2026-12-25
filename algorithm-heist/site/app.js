(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
/* date-aware words: true before and after the change */
const LOCK=Date.UTC(2027,1,1),left=Math.ceil((LOCK-Date.now())/864e5),after=left<=0;
$$('[data-before]').forEach(e=>e.textContent=e.dataset[after?'after':'before']);
if(!after){const c=$('#clock');c.textContent=left===1?'One day left on the old terms.':left+' days left on the old terms.';c.hidden=false}
/* ---------- one film behind the whole page */
const world=$('#world'),stage=$('#stage'),cv=$('#cv'),film=$('#film'),g=cv.getContext?.('2d',{alpha:false}),still=matchMedia('(prefers-reduced-motion:reduce)').matches||!g;
const PLATE=226,WALL=166,HI=new Set([0,24,31,40,60,72,96,132,142,152,166,188,200,211,218,236]),MARKS=JSON.parse($('#marks').textContent),port=matchMedia('(max-aspect-ratio: 1/1)'),fine=matchMedia('(hover:hover) and (pointer:fine)'),P=MARKS.pos||Array.from({length:237},(_,i)=>i),K=P.length;
const segs=$$('.seg',world).map(el=>({el,map:(el.dataset.map||'').split(' ').filter(Boolean).map(p=>p.split(':')),acts:$$('.act',el)})),tags=$$('.tags li'),keys=$$('.keys button');
let fx=()=>{},pick=()=>{},ring=null,U=8,cur=0,tgt=0,F=0;
if(still)root.classList.add('still');
else{
 /* scroll position, in hundredths of a screen, to a frame of film; speed never jumps */
 let X=[],Y=[],M=[];
 function chart(){U=$('.hold').clientHeight/100;const w=world.getBoundingClientRect().top;X=[];Y=[];for(const s of segs){const r=s.el.getBoundingClientRect();s.at=(r.top-w)/U;s.len=r.height/U;for(const[a,f]of s.map){const x=s.at+(a[0]==='-'?s.len+ +a:+a);if(!X.length||x>X[X.length-1]+.01){X.push(x);Y.push(+f)}}}
  const n=X.length,h=[],d=[];for(let i=0;i<n-1;i++){h[i]=X[i+1]-X[i];d[i]=(Y[i+1]-Y[i])/h[i]}M=Array(n).fill(0);for(let i=1;i<n-1;i++)if(d[i-1]*d[i]>0){const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];M[i]=(a+b)/(a/d[i-1]+b/d[i])}}
 function at(x){const n=X.length;if(x<=X[0])return Y[0];if(x>=X[n-1])return Y[n-1];let i=0;while(x>X[i+1])i++;const h=X[i+1]-X[i],t=(x-X[i])/h,q=1-t;return(1+2*t)*q*q*Y[i]+t*q*q*h*M[i]+t*t*(3-2*t)*Y[i+1]+t*t*(t-1)*h*M[i+1]}
 /* pictures: rough pass first, then finer, always nearest the reader first */
 let kind='',img=[],fl=[],bmp=new Map,busy=0,W=0,H=0,raf=0,ext={};const asked=new Set,lazy=navigator.connection?.saveData;
 const name=k=>P[k]%1?P[k].toFixed(2).padStart(6,'0'):String(P[k]).padStart(3,'0'),lev=P.map(p=>p%1?5:p%16===0?0:p%8===0?1:p%4===0?2:p%2===0?3:4),seat=f=>{let a=0,b=K-1;while(a<b){const m=(a+b+1)>>1;P[m]<=f?a=m:b=m-1}return a};
 function next(){if(busy>=6)return;let best=-1,bs=1e9;for(let i=0;i<K;i++)if(!asked.has(i)){const d=P[i]-F,l=lev[i];if(lazy&&l>3||l>2&&(d>64||d<-26))continue;const v=l*22+(d<0?-d*1.7:d);if(v<bs){bs=v;best=i}}if(best<0)return;asked.add(best);busy++;const mine=img,near=()=>mine===img&&Math.abs(P[best]-F)<17&&kick(),im=new Image,done=()=>{busy--;next()};im.decoding='async';im.onload=()=>{mine[best]=im;near();done()};im.onerror=done;im.src=`film/${kind}/${name(best)}.webp`;
  /* and with it, a small map of where every point in the picture goes next */
  if(best<K-1&&gl!==null&&MARKS[kind].flow){const m=new Image,f=fl;m.onload=()=>{f[best]=m;near()};m.src=`film/flow/${kind}/${name(best)}.webp`}next()}
 const pic=src=>{if(!ext[src]){const im=ext[src]=new Image;im.decoding='async';im.onload=()=>{im.ok=1;kick()};im.src='film/'+src}return ext[src].ok?ext[src]:null};
 function load(k){if(k===kind)return;kind=k;img=[];fl=[];tex.clear();asked.clear();busy=0;bmp.forEach(b=>b.close?.());bmp.clear();ext={};next()}
 /* a small window of decoded frames either side of the reader, so nothing stutters and memory stays low */
 function decode(){const c=seat(F);for(const[i,b]of bmp)if(Math.abs(i-c)>14){b.close?.();bmp.delete(i)}if(!window.createImageBitmap)return;for(let d=0;d<9;d++)for(const i of[c+d,c-d])if(img[i]&&!bmp.has(i)){const mine=img;bmp.set(i,img[i]);createImageBitmap(img[i]).then(b=>{if(mine===img&&bmp.has(i))bmp.set(i,b);else b.close()}).catch(()=>{})}}
 const near=i=>{for(let d=0;d<K;d++){if(img[i-d])return i-d;if(img[i+d])return i+d}return -1},A=()=>kind==='port'?648/1152:16/9;
 const box=()=>{const a=A(),w=Math.max(W,H*a),h=w/a;return[(W-w)/2,(H-h)/2,w,h]};
 const put=(im,a)=>{const[x,y,w,h]=box();g.globalAlpha=a;g.drawImage(im,x,y,w,h);g.globalAlpha=1};
 /* between two pictures, every point is carried along its own path, so movement is continuous and nothing ghosts */
 let gl,glc,U_={},tex={clear(){this.m?.forEach(t=>gl?.deleteTexture(t));this.m=new Map},m:new Map};
 function start(){try{glc=document.createElement('canvas');gl=glc.getContext('webgl',{alpha:false,antialias:false,depth:false,failIfMajorPerformanceCaveat:true,powerPreference:'high-performance'});if(!gl||!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT).precision){gl=null;return}
  const pr=gl.createProgram(),sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);gl.attachShader(pr,o)};
  sh(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x,1.-a.y);gl_Position=vec4(a*2.-1.,0.,1.);}');
  sh(gl.FRAGMENT_SHADER,`precision highp float;varying vec2 p;uniform sampler2D A,B,M;uniform vec2 g,e;uniform float t;uniform vec2 w;
vec2 f(vec2 q,float o){q=clamp(q,e,1.-e);vec2 u=vec2(q.x*.5,q.y*.5+o);return(vec2(texture2D(M,u).r,texture2D(M,u+vec2(.5,0.)).r)*255.-128.)/127.*g;}
vec3 go(float k,float o){vec2 q=p;for(int i=0;i<5;i++)q=p-k*f(q,o);vec2 r=(p-q-k*f(q,o))*w;vec2 z=max(max(-q,q-1.),vec2(0.))*w*2.;return vec3(q,length(r)+z.x+z.y);}
void main(){vec3 a=go(t,0.),b=go(1.-t,.5);float x=(1.-t)*(exp(-a.z*a.z/6.25)+1e-4),y=t*(exp(-b.z*b.z/6.25)+1e-4);gl_FragColor=vec4((texture2D(A,a.xy).rgb*x+texture2D(B,b.xy).rgb*y)/(x+y),1.);}`);
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){gl=null;return}gl.useProgram(pr);for(const n of['A','B','M','g','e','t','w'])U_[n]=gl.getUniformLocation(pr,n);gl.uniform1i(U_.A,0);gl.uniform1i(U_.B,1);gl.uniform1i(U_.M,2);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);glc.addEventListener('webglcontextlost',()=>{gl=null;kick()})}catch(e){gl=null}}
 function bind(unit,key,src){gl.activeTexture(gl.TEXTURE0+unit);let t=tex.m.get(key);if(t){tex.m.delete(key);tex.m.set(key,t);gl.bindTexture(gl.TEXTURE_2D,t);return}t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,k,v);const f=unit===2?gl.LUMINANCE:gl.RGB;gl.texImage2D(gl.TEXTURE_2D,0,f,f,gl.UNSIGNED_BYTE,src);tex.m.set(key,t);if(tex.m.size>10){const[k,o]=tex.m.entries().next().value;gl.deleteTexture(o);tex.m.delete(k)}}
 function warp(k,t){const m=fl[k];if(!gl||!m)return null;const a=bmp.get(k)||img[k],w=a.width||a.naturalWidth,h=a.height||a.naturalHeight,s=MARKS[kind].flow[k];if(glc.width!==w||glc.height!==h){glc.width=w;glc.height=h}gl.viewport(0,0,w,h);bind(0,k,a);bind(1,k+1,bmp.get(k+1)||img[k+1]);bind(2,'m'+k,m);gl.uniform2f(U_.g,s[0],s[1]*w/h);gl.uniform2f(U_.e,1/m.naturalWidth,1/m.naturalHeight);gl.uniform1f(U_.t,t);gl.uniform2f(U_.w,1440,1440*h/w);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);return glc}
 start();
 let slow=0,did=false,hold=0,nudge=0,beat=0,beatAt=0,door=-1,phase=0,want=-1,lx=.7,ly=.4,tx=.7,ty=.4,lamp=0,lampT=0,last=0;
 const rest={v:72*(Math.log10(4e6)-4),s:60*(Math.log10(1200)-1)},dial={v:rest.v,s:rest.s,tv:rest.v,ts:rest.s};
 function draw(){
  const k=seat(F),r=k<K-1?(F-P[k])/(P[k+1]-P[k]):0,near1=Math.round(F),onPlate=clamp(1-Math.abs(F-PLATE)*1.6);
  if(img[k]&&(r<.004||img[k+1])){const c=r<.004?null:warp(k,r);did=!!c;put(c||bmp.get(k)||img[k],1);if(!c&&r>=.004)put(bmp.get(k+1)||img[k+1],r)}else{const i=near(k);if(i<0)return;put(bmp.get(i)||img[i],1)}
  if(hold>.01&&HI.has(near1)&&Math.abs(F-near1)<.02){const h=pic(`hi/${kind}/${String(near1).padStart(3,'0')}.webp`);if(h)put(h,h.a=Math.min(1,(h.a||0)+.07))}
  /* the movement: one tooth a second, in step with the countdown */
  if(Math.abs(F-236)<.02&&MARKS[kind].tick){const n=(beat*6+Math.min(5,Math.floor((performance.now()-beatAt)/34)))%24;let ok=1;for(let k=0;k<24;k++)if(!pic(`tick/${kind}/${String(k).padStart(2,'0')}.webp`))ok=0;const m=ok&&pic(`tick/${kind}/${String((n+19)%24).padStart(2,'0')}.webp`),R=MARKS[kind].tick;if(m){const[x,y,w,h]=box();g.drawImage(m,x+R[0]*w,y+R[1]*h,(R[2]-R[0])*w,(R[3]-R[1])*h)}}
  /* the box that is open */
  if(door>=0&&phase>0){const q=clamp(1-Math.abs(F-WALL)*1.4),n=Math.min(4,Math.ceil(phase)-1),s=pic(`box/${kind}/${door}${n}.webp`),R=MARKS[kind].door[door];if(s&&q>0){const[x,y,w,h]=box();g.globalAlpha=q;g.drawImage(s,x+R[0]*w,y+R[1]*h,(R[2]-R[0])*w,(R[3]-R[1])*h);g.globalAlpha=1}}
  /* the lock: a photographed plate, with rings that turn under still light */
  if(onPlate>0){const p=pic(`dial/${kind}/plate.webp`),v=pic(`dial/${kind}/views.webp`),s=pic(`dial/${kind}/subs.webp`);if(p&&v&&s){put(p,onPlate);const[x,y,w,h]=box(),d=MARKS[kind].dial,cx=x+d.c[0]*w,cy=y+d.c[1]*h;for(const[im,deg]of[[v,dial.v],[s,dial.s]]){g.save();g.globalAlpha=onPlate;g.translate(cx,cy);g.rotate(-deg*Math.PI/180);g.drawImage(im,x-cx,y-cy,w,h);g.restore()}}}
  /* the reader's own lamp: metal answers it, black glass does not */
  if(lamp>.01){const R=Math.max(W,H)*.34,G=g.createRadialGradient(lx*W,ly*H,0,lx*W,ly*H,R),k=Math.round(lamp*92);G.addColorStop(0,`rgb(${k},${Math.round(k*.9)},${Math.round(k*.72)})`);G.addColorStop(.5,`rgb(${Math.round(k*.35)},${Math.round(k*.31)},${Math.round(k*.24)})`);G.addColorStop(1,'#000');g.globalCompositeOperation='color-dodge';g.fillStyle=G;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over'}
  cv.style.visibility='visible'}
 const tray=$('.act.tray');function words(){let on=0;for(const s of segs){const x=cur-s.at;for(const a of s.acts){const v=x>=+a.dataset.in&&x<+a.dataset.out;a.classList.toggle('on',v);if(v)on=1}}
  const flow=port.matches?0:Math.max(clamp(1-Math.abs(F-PLATE)*.5),F>231?clamp((F-231)/4):0);stage.classList.toggle('deep',tray.classList.contains('on'));stage.style.setProperty('--veil',on?1:Math.max(.3,flow));
  const f=F-97,T=MARKS[kind].towers,up=clamp((f-39)/4)*clamp((58-f)/2.5);if(up>0){const i=clamp(Math.floor(f),35,61),q=clamp(f-i),A0=T[i],B0=T[i+1],[x,y,w,h]=box(),d=W/cv.clientWidth,people=f>50,fade=clamp(Math.abs(f-50)/1.6);tags.forEach((t,k)=>{const px=(x+(A0[k][0]+(B0[k][0]-A0[k][0])*q)*w)/d,py=(y+(A0[k][1]+(B0[k][1]-A0[k][1])*q)*h)/d;t.style.transform=`translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-100%)`;t.style.opacity=up*fade;if(t.p!==people){t.p=people;t.firstChild.textContent=people?t.dataset.s:t.dataset.v}t.classList.toggle('win',people?k===3:k===0)})}else if(tags[0].style.opacity!=='0')tags.forEach(t=>t.style.opacity=0);
  const wall=Math.abs(F-WALL)<.3;if(wall!==keys.live||keys.kind!==kind+W+H){keys.live=wall;keys.kind=kind+W+H;const[x,y,w,h]=box(),d=W/cv.clientWidth;keys.forEach((k,i)=>{const R=MARKS[kind].boxes[i];k.style.cssText=`left:${(x+R[0]*w)/d}px;top:${(y+R[1]*h)/d}px;width:${(R[2]-R[0])*w/d}px;height:${(R[3]-R[1])*h/d}px;pointer-events:${wall?'auto':'none'}`})}
  const e=segs[2],x=cur-e.at;want=wall&&x>164&&x<334?pick.now??1:-1}
 function frame(now){raf=0;const real=now-last,dt=Math.min(.05,real/1e3||.016);last=now;let go=false;if(did&&real<400){slow+=(real-slow)*.08;if(slow>42)gl=null}did=false;
  const d=tgt-cur;cur=Math.abs(d)<.02?tgt:cur+d*(1-Math.exp(-dt*9.5));if(cur!==tgt)go=true;const f0=at(cur);hold=cur===tgt?1:0;let aim=0;if(hold){let n=Math.round(f0);for(const h of HI)if(Math.abs(h-f0)<1.3)n=h;aim=n-f0}nudge+=(aim-nudge)*(1-Math.exp(-dt*(hold?3.2:14)));if(Math.abs(aim-nudge)<.004)nudge=aim;else go=true;F=f0+nudge;
  words();
  if(door!==want){if(phase>0){phase=Math.max(0,phase-dt*17);go=true}else{door=want;if(door>=0){fx('open');go=true}}}else if(door>=0&&phase<5){phase=Math.min(5,phase+dt*11);go=true}
  if(ring?.step(dt,dial,rest))go=true;
  lampT=fine.matches&&lampOn?1:0;lamp+=(lampT-lamp)*(1-Math.exp(-dt*5));lx+=(tx-lx)*(1-Math.exp(-dt*9));ly+=(ty-ly)*(1-Math.exp(-dt*9));if(Math.abs(lampT-lamp)>.01||Math.abs(tx-lx)+Math.abs(ty-ly)>.002)go=true;
  draw();if(Math.abs(F-236)<.02&&performance.now()-beatAt<210)go=true;const h=ext[`hi/${kind}/${String(Math.round(F)).padStart(3,'0')}.webp`];if(hold&&h?.ok&&h.a<1)go=true;if(!hold)for(const k in ext)if(k.startsWith('hi/'))ext[k].a=0;
  decode();sound(F);if(go)kick()}
 function kick(){if(!raf)raf=requestAnimationFrame(frame)}
 const faq=$('#faq'),read=()=>{const w=world.getBoundingClientRect();tgt=Math.max(0,-w.top/U);stage.style.setProperty('--dim',(clamp(1-faq.getBoundingClientRect().top/innerHeight)*.9).toFixed(3));kick()};
 function size(){U=$('.hold').clientHeight/100;const d=Math.min(2,devicePixelRatio||1,2560/cv.clientWidth);$$('.flow .sit').forEach(s=>s.style.setProperty('--over',Math.min(0,U*100-s.offsetHeight)+'px'));W=cv.width=Math.round(cv.clientWidth*d);H=cv.height=Math.round(cv.clientHeight*d);g.imageSmoothingQuality='high';load(port.matches?'port':'land');chart();read()}
 let lampOn=false;cv.style.visibility='hidden';addEventListener('scroll',read,{passive:true});const ro=new ResizeObserver(size);ro.observe(stage);ro.observe(world);size();cur=tgt;F=at(cur);words();
 addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;tx=e.clientX/innerWidth;ty=e.clientY/innerHeight;lampOn=stage.getBoundingClientRect().bottom>innerHeight*.5;kick()},{passive:true});document.addEventListener('mouseleave',()=>{lampOn=false;kick()});
 setInterval(()=>next(),700);
 /* ---------- sound: made in the browser, off until asked for */
 const btn=$('#snd');let ac=null,on=false,was=null,hum=null;
 const D=[[.17,0],[.225,103],[.255,103],[.305,30],[.335,30],[.395,190],[.42,190]],ez=x=>x*x*x*(x*(6*x-15)+10);
 const turnOf=t=>{if(t<=.17)return 0;for(let i=1;i<D.length;i++)if(t<=D[i][0]){const[a,b]=D[i-1],[c,d]=D[i];return b+(d-b)*ez((t-a)/(c-a))}return 190};
 const env=(node,v,len)=>{const e=ac.createGain(),n=ac.currentTime;e.gain.setValueAtTime(v,n);e.gain.exponentialRampToValueAtTime(.0001,n+len);node.connect(e).connect(ac.destination);return n};
 function noise(len){const b=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3;const s=ac.createBufferSource();s.buffer=b;return s}
 const tick=v=>{const s=noise(.03),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=3200+Math.random()*500;f.Q.value=5;s.connect(f);env(f,v,.04);s.start()};
 const thud=(hz,v,len)=>{const o=ac.createOscillator(),n=env(o,v,len);o.frequency.setValueAtTime(hz,n);o.frequency.exponentialRampToValueAtTime(hz*.42,n+len);o.start();o.stop(n+len);const s=noise(.12),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=700;s.connect(f);env(f,v*.7,.14);s.start()};
 const page=()=>{const s=noise(.42),f=ac.createBiquadFilter(),n=ac.currentTime;f.type='bandpass';f.Q.value=.8;f.frequency.setValueAtTime(900,n);f.frequency.linearRampToValueAtTime(3600,n+.3);s.connect(f);env(f,.22,.4);s.start()};
 let lt=0;const CUE=[[24,'k'],[31,'k'],[39,'k'],[51,'b'],[63,'b'],[116,'b'],[168,'k'],[173,'b'],[191,'p'],[197,'p'],[226,'k']];
 function sound(f){if(!on){was=null;return}const n=ac.currentTime,t=f/96,v=turnOf(t);if(was){if(Math.floor(v/2)!==Math.floor(was.v/2)&&n-lt>.022){tick(.5);lt=n}
  if(((t>.43&&t<.53)||(f>143&&f<151)||(f>153&&f<158))&&Math.floor(f*1.7)!==Math.floor(was.f*1.7)&&n-lt>.05){tick(.3);thud(120,.16,.09);lt=n}
  for(const[p,k]of CUE)if((was.f<p)!==(f<p))k==='k'?thud(190,.35,.18):k==='b'?thud(60,.8,.7):page()}
  was={f,v};hum.gain.setTargetAtTime((f>67&&f<86)||(f>99&&f<115)?.035:0,n,.12)}
 btn.addEventListener('click',()=>{if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C){btn.hidden=true;return}ac=new C;hum=ac.createGain();hum.gain.value=0;for(const h of[110,110.7,220.4]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=h;o.connect(hum);o.start()}const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;hum.connect(f).connect(ac.destination)}
  on=!on;ac[on?'resume':'suspend']();btn.setAttribute('aria-pressed',on);btn.textContent=on?'Sound on':'Sound off';if(on){was=null;thud(190,.35,.18)}});
 fx=k=>{if(k!=='second'&&navigator.vibrate&&matchMedia('(pointer:coarse)').matches&&navigator.userActivation?.hasBeenActive)navigator.vibrate(k==='tick'?4:14);if(!on)return;const n=ac.currentTime;if(k==='second')tick(.28);else if(k==='tick'){if(n-lt>.03){tick(.5);lt=n}}else if(k==='open'){tick(.6);thud(170,.3,.16);setTimeout(()=>on&&thud(64,.45,.5),260)}else thud(120,.4,.2)};
 /* ---------- the lock you turn yourself */
 const grab=$('#grab'),vS=$('#gv'),sS=$('#gs'),two=n=>{const p=10**Math.max(0,Math.floor(Math.log10(n))-1);return Math.round(n/p)*p};let held=null,spin={v:0,s:0},touched=false,note={v:0,s:0};
 const where=e=>{const[x,y,w,h]=box(),d=W/cv.clientWidth,k=MARKS[kind].dial,r=grab.getBoundingClientRect(),px=(e.clientX-r.left)*d-x-k.c[0]*w,py=(e.clientY-r.top)*d-y-k.c[1]*h;return{r:Math.hypot(px,py)/w,a:Math.atan2(py,px)*180/Math.PI,k}},which=p=>p.r>p.k.edge*1.08||p.r<p.k.inner*.9?null:p.r>p.k.subs*1.02?'v':'s';
 const lim={v:[0,324],s:[0,330]},write=k=>{const n=k==='v'?10**(dial.tv/72+4):10**(dial.ts/60+1),i=k==='v'?vS:sS;i.value=two(n);i.dispatchEvent(new Event('input'))};
 grab.addEventListener('pointerdown',e=>{if(Math.abs(F-PLATE)>.2)return;const p=where(e),k=which(p);if(!k)return;held={k,a:p.a,id:e.pointerId};spin[k]=0;grab.setPointerCapture(e.pointerId);grab.classList.add('on')});
 grab.addEventListener('pointermove',e=>{const p=where(e);if(!held){grab.style.cursor=Math.abs(F-PLATE)<.2&&which(p)?'grab':'';return}let d=p.a-held.a;d=((d+540)%360)-180;held.a=p.a;const K='t'+held.k;dial[K]=clamp(dial[K]-d,...lim[held.k]);spin[held.k]=-d*30;touched=true;write(held.k);kick()});
 const drop=()=>{held=null;grab.classList.remove('on')};grab.addEventListener('pointerup',drop);grab.addEventListener('pointercancel',drop);
 for(const[i,k]of[[vS,'v'],[sS,'s']])i.addEventListener('input',e=>{if(!e.isTrusted)return;const n=+i.value;if(n>0){dial['t'+k]=clamp(k==='v'?72*(Math.log10(n)-4):60*(Math.log10(n)-1),...lim[k]);spin[k]=0;touched=true;kick()}});
 ring={step(dt,d,r){let go=false;const s=segs[4],x=cur-s.at,home=clamp(Math.min((x-50)/10,(s.len-62-x)/14));for(const k of['v','s']){const T='t'+k;if(!held&&Math.abs(spin[k])>4){d[T]=clamp(d[T]+spin[k]*dt,...lim[k]);spin[k]*=Math.exp(-dt*4.2);write(k);go=true}const to=touched?r[k]+(d[T]-r[k])*home:r[k],q=to-d[k];if(Math.abs(q)>.02){d[k]+=q*(1-Math.exp(-dt*16));go=true}else d[k]=to;const c=Math.floor(d[k]/3.6);if(c!==note[k]){note[k]=c;if(home>0)fx('tick')}}return go}};
 pick.kick=kick;pick.beat=()=>{if(Math.abs(F-236)>.02||document.hidden)return;beat++;beatAt=performance.now();fx('second');kick()};
}
/* ---------- jumps land on the scene, not on the join before it */
const jump=(id,b)=>{const e=document.getElementById(id);if(!e||still||!e.dataset.land)return false;scrollTo({top:scrollY+e.getBoundingClientRect().top+e.dataset.land*U,behavior:b});return true};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&jump(a.hash.slice(1),'auto')){e.preventDefault();history.replaceState(null,'',a.hash)}});if(location.hash)addEventListener('load',()=>setTimeout(()=>jump(location.hash.slice(1),'instant'),60));
/* ---------- header and buy bar */
const bar=$('#bar'),top=$('#top'),flows=$$('.flow .sit');const chrome=()=>{const past=film.getBoundingClientRect().bottom<innerHeight*.4,b=$('#buy').getBoundingClientRect(),atBuy=b.top<innerHeight*.4&&b.bottom>innerHeight*.4,v=past&&!atBuy;bar.classList.toggle('on',v);bar.inert=!v;
 const over=e=>{const r=e.getBoundingClientRect();return r.top+parseFloat(getComputedStyle(e).paddingTop)<76&&r.bottom>76};top.classList.toggle('solid',over($('#faq'))||$('footer').getBoundingClientRect().top<76||port.matches&&flows.some(over))};addEventListener('scroll',chrome,{passive:true});chrome();
/* ---------- light follows the pointer across every gold plate */
addEventListener('pointermove',e=>{const b=e.target.closest?.('.btn');if(!b)return;const r=b.getBoundingClientRect();b.style.setProperty('--bx',e.clientX-r.left+'px');b.style.setProperty('--by',e.clientY-r.top+'px')},{passive:true});
/* ---------- the boxes */
{const panel=$('#panel'),gift=$('#gift'),eight=$('#eight');keys.forEach((k,i)=>k.addEventListener('click',()=>{pick.now=i;keys.forEach((o,n)=>o.setAttribute('aria-expanded',n===i));panel.innerHTML=$('#x'+i).innerHTML;gift.hidden=i!==1;if(!still){const x=cur-segs[2].at;if(x<172)scrollTo({top:scrollY+eight.getBoundingClientRect().top+200*U,behavior:'smooth'});pick.kick()}}))}
/* ---------- the name, cast in gold: move the pointer and the light moves */
{const box=$('#plate'),c=$('canvas',box),x=c.getContext?.('2d'),K=12;if(x&&!still){const im=[];let p=.3,q=.3,raf=0,vis=false;const paint=()=>{raf=0;p+=(q-p)*.12;const f=p*(K-1),a=Math.floor(f),A=im[a],B=im[Math.min(K-1,a+1)];if(A?.ok){const w=c.width=Math.round(c.clientWidth*Math.min(2,devicePixelRatio||1)),h=c.height=Math.round(w*A.naturalHeight/A.naturalWidth);x.drawImage(A,0,0,w,h);if(B?.ok){x.globalAlpha=f-a;x.drawImage(B,0,0,w,h);x.globalAlpha=1}box.classList.add('cast')}if(Math.abs(q-p)>.002)raf=requestAnimationFrame(paint)},go=()=>{if(vis&&!raf)raf=requestAnimationFrame(paint)};
 new IntersectionObserver(e=>{vis=e[0].isIntersecting;if(vis&&!im.length)for(let i=0;i<K;i++){const m=im[i]=new Image;m.onload=()=>{m.ok=1;go()};m.src=`film/name/${String(i).padStart(2,'0')}.webp`}go()},{rootMargin:'60%'}).observe(box);
 addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){q=clamp(e.clientX/innerWidth);go()}},{passive:true});addEventListener('scroll',()=>{if(!fine.matches){const r=box.getBoundingClientRect();q=clamp(1-(r.top+r.height/2)/innerHeight);go()}},{passive:true});addEventListener('resize',go)}}
/* ---------- the countdown */
const count=$('#count');if(!after){count.hidden=false;const c=k=>$(`[data-c=${k}]`,count),tickC=()=>{const s=Math.max(0,Math.floor((LOCK-Date.now())/1e3));c('d').textContent=Math.floor(s/86400);c('h').textContent=pad2(s/3600%24);c('m').textContent=pad2(s/60%60);c('s').textContent=pad2(s%60)},pad2=n=>String(Math.floor(n)).padStart(2,'0');tickC();setInterval(()=>{tickC();pick.beat?.()},1000)}
/* ---------- one answer always showing */
const wide=matchMedia('(min-width:900px)');$$('.faq details').forEach(d=>$('summary',d).addEventListener('click',e=>{if(d.open&&wide.matches)e.preventDefault()}));
/* ---------- the gate */
const gs=$('#gs'),gv=$('#gv'),nf=n=>Math.ceil(n).toLocaleString('en-GB');const rules={a:[1e3,1e7],b:[1e3,2e7],c:[0,1e7]},orig={};$$('#gr dd').forEach(d=>orig[d.dataset.r]=d.textContent);
const gate=()=>{const has=gs.value!==''&&gv.value!=='',s=+gs.value||0,v=+gv.value||0;for(const k in rules){const d=$(`#gr [data-r=${k}]`),[a,b]=rules[k],m=[];if(s<a)m.push(nf(a-s)+' more subscribers');if(v<b)m.push(nf(b-v)+' more views');d.classList.toggle('y',has&&!m.length);d.textContent=!has?orig[k]:m.length?m.join(' and '):k==='a'&&after?'This date has passed':'You’re over the line'}const d=$('#gr [data-r=d]');d.classList.toggle('y',has);d.textContent=has?'You can start today':orig.d};[gs,gv].forEach(i=>i.addEventListener('input',gate));
/* ---------- copy, toast, buy */
let tt;const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2200)};
$('#cpy').addEventListener('click',async()=>{const t=$('#inv');try{await navigator.clipboard.writeText(t.value);toast('Copied')}catch{t.hidden=false;t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.hidden=true;toast(ok?'Copied':'Copy was blocked. Use the download.')}});
const dlg=$('#dlg');$('#dc').addEventListener('click',()=>dlg.close());dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
const say=(h,p)=>{$('#dh').textContent=h;$('#dp').textContent=p;dlg.showModal()};let busy=false;
$$('[data-buy]').forEach(b=>b.addEventListener('click',async()=>{if(busy)return;busy=true;b.setAttribute('aria-busy','true');try{const r=await fetch('api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}),j=await r.json().catch(()=>({}));if(r.ok&&/^https:\/\//.test(j.url||'')){location.assign(j.url);return}if(r.status>=500&&r.status!==503)say('Checkout didn’t start','Nothing has been charged. Try again in a minute, or email us.');else say('Checkout isn’t open yet','Nothing has been charged. Email us and we’ll tell you when it opens.')}catch{say(navigator.onLine===false?'You’re offline':'Checkout isn’t open yet',navigator.onLine===false?'Nothing has been charged. Reconnect and try again.':'Nothing has been charged. Email us and we’ll tell you when it opens.')}finally{busy=false;b.removeAttribute('aria-busy')}}));
addEventListener('pageshow',()=>{busy=false;$$('[aria-busy]').forEach(b=>b.removeAttribute('aria-busy'))});
})();
