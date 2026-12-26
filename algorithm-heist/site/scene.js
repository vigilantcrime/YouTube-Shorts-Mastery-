/* The room itself. The page holds the true shape of the building, moves the real camera through it, and paints the
   photographed frames on to every surface from where they were taken. Each part has its own matrix, so whatever moves,
   moves exactly; the two nearest photographs only supply the light. */
window.Heist=cv=>{'use strict';
const gl=cv.getContext('webgl2',{alpha:false,antialias:true,depth:true,stencil:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:!window.__soft,preserveDrawingBuffer:!!window.__soft});
if(!gl||!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float')))return null;
const HEAD='#version 300 es\nprecision highp float;precision highp sampler2D;\n';
const LIGHT=`uniform vec2 cvs,box;uniform vec4 lamp;uniform float tone;
vec3 finish(vec3 c){vec2 s=(gl_FragCoord.xy-.5*cvs)/box;if(tone>0.){c*=1.-.84*pow(clamp(length(s)-.36,0.,1.),1.25);c=clamp(c,0.,1.);c+=(c*c*(3.-2.*c)-c)*.22;}
 if(lamp.z>0.){float d=distance(gl_FragCoord.xy,lamp.xy)/lamp.w;float k=d<.5?mix(1.,.34,d*2.):mix(.34,0.,min(1.,d*2.-1.));c=min(vec3(1.),c/(1.-min(.9,k*lamp.z)*vec3(1.,.9,.72)));}return c;}`;
const VMAIN=`layout(location=0)in vec3 p;layout(location=1)in vec4 m0;layout(location=2)in vec4 m1;layout(location=3)in vec4 m2;layout(location=4)in float g;
uniform sampler2D G;uniform mat4 V,VA,VB;uniform vec2 crop;uniform vec3 sa,sb;uniform vec4 lim;out vec3 a,b,c0,c1;out vec2 l;flat out float inked;
vec4 at(int c,vec3 q){int r=int(g+.5)&127;vec4 h=vec4(q,1.);return vec4(dot(texelFetch(G,ivec2(c,r),0),h),dot(texelFetch(G,ivec2(c+1,r),0),h),dot(texelFetch(G,ivec2(c+2,r),0),h),1.);}
void main(){vec4 h=vec4(p,1.);vec3 q=vec3(dot(m0,h),dot(m1,h),dot(m2,h));inked=step(127.5,g);vec4 now=at(0,q),c=V*now;c0=(VA*now).xyw;c1=(VB*now).xyw;gl_Position=vec4(c.xy*crop,c.zw);a=(VA*at(3,q+sa)).xyw;b=(VB*at(6,q+sb)).xyw;l=lim.w>0.?vec2(dot(q+sa,lim.xyz),dot(q+sb,lim.xyz))-lim.w:vec2(0.);}`;
const VPAGE=`layout(location=0)in vec3 p;layout(location=1)in vec3 pa;layout(location=2)in vec3 pb;uniform mat4 V,VA,VB;uniform vec2 crop;out vec3 a,b,c0,c1;out vec2 l;flat out float inked;void main(){inked=0.;vec4 c=V*vec4(p,1.);gl_Position=vec4(c.xy*crop,c.zw);a=(VA*vec4(pa,1.)).xyw;b=(VB*vec4(pb,1.)).xyw;c0=a;c1=b;l=vec2(0.);}`;
/* a photograph may only colour a point it can see: compare the point's distance with what the camera saw there */
const FMAIN=`centroid in vec3 a,b,c0,c1;in vec2 l;flat in float inked;uniform sampler2D A,B,DA,DB,PA,PB;uniform vec4 ra,rb;uniform float t,half_,lod,wide;`+LIGHT+`out vec4 o;
float sees(sampler2D D,vec3 q,vec2 uv,float lm){if(q.z<.02||abs(lm)>half_&&half_>0.)return 0.;vec2 e=min(uv,1.-uv);if(min(e.x,e.y)<0.)return 0.;ivec2 z=textureSize(D,0)-1;vec2 px=uv*vec2(z+1);
 float s=(abs(dFdx(q.z))+abs(dFdy(q.z)))/max(.25,.5*(length(dFdx(px))+length(dFdy(px)))),w=.0035*q.z+.004+1.6*s;px-=.5;ivec2 i=ivec2(floor(px));vec2 f=px-vec2(i);vec4 v;float open=1.;
 if(wide>0.){/* near an edge that hid something, hand over gently to the photograph that could see it */float n=0.;for(int k=0;k<20;k++){float r=wide*sqrt((float(k)+.5)/20.),h=float(k)*2.39996;ivec2 j=ivec2((uv+r*vec2(cos(h),sin(h)*box.x/box.y))*vec2(z+1));n+=step(q.z-texelFetch(D,clamp(j,ivec2(0),z),0).g,w*2.+.03*q.z);}open=smoothstep(.5,.98,n/20.);}
 for(int k=0;k<4;k++){vec2 d=texelFetch(D,clamp(i+ivec2(k&1,k>>1),ivec2(0),z),0).rg;v[k]=(1.-smoothstep(w,1.8*w,q.z-d.r))*(1.-smoothstep(w*1.5,2.6*w,d.g-q.z));}
 return mix(mix(v.x,v.y,f.x),mix(v.z,v.w,f.x),f.y)*max(open,.02);}
float rim(vec2 u){vec2 e=min(u,1.-u);return smoothstep(-.002,.09,min(e.x,e.y));}
/* where neither photograph could see, look along the line of travel for the nearest thing just as far away */
vec4 beside(sampler2D S,sampler2D D,vec2 u,float z,vec2 way){vec2 n=vec2(textureSize(D,0));vec4 r=vec4(0.);for(int k=1;k<13;k++)for(int j=-1;j<2;j+=2){vec2 q=u+way*float(j*k)*.0055;if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))<.002)continue;float d=texelFetch(D,ivec2(q*n),0).r;if(d>z*.997){vec3 c=textureLod(S,vec2(q.x,1.-q.y),0.).rgb;float w=exp(-7.*dot(c,vec3(.3,.6,.1)))/float(k*k);r+=vec4(c*w,w);}}
 /* nothing on that line: look all round, then settle for shadow, never for the colour of whatever stood in the way */if(r.a<=0.)for(int k=1;k<33;k++){float h=float(k)*2.39996,e=.0042*float(k);vec2 q=u+e*vec2(cos(h)*box.y/box.x,sin(h));if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))<.002)continue;if(texelFetch(D,ivec2(q*n),0).r>z*.997){vec3 c=textureLod(S,vec2(q.x,1.-q.y),0.).rgb;float w=exp(-7.*dot(c,vec3(.3,.6,.1)))/float(k*k);r+=vec4(c*w,w);}}
 return r.a>0.?vec4(r.rgb/r.a,1.):vec4(vec3(.018,.014,.016),.02);}
/* a sharper or newer print of one part of the photograph, laid over it */
vec3 look(sampler2D S,sampler2D Q,vec4 r,vec2 u){vec3 c=textureLod(S,u,lod).rgb;if(r.z>r.x){vec2 k=(u-r.xy)/(r.zw-r.xy),e=min(k,1.-k)*(r.zw-r.xy);float w=smoothstep(0.,.004,min(e.x,e.y));if(w>0.)c=mix(c,textureLod(Q,k,lod).rgb,w);}return c;}
/* a turning wheel carries its own markings, but the light on it stays put: take the broad light from where the point is now */
const vec3 Y=vec3(.3,.6,.1);vec3 glow(sampler2D S,vec2 u){vec3 m=textureLod(S,u,3.2).rgb;float l=dot(m,Y);for(int i=0;i<6;i++){float k=float(i)*1.0472+.3;vec3 q=textureLod(S,u+vec2(cos(k)*box.y/box.x,sin(k))*.030,3.2).rgb;float n=dot(q,Y),w=smoothstep(-.02,.02,l-n);m=mix(m,q,w);l=mix(l,n,w);}return m;}
/* the broad light on turning metal: the red pointer and the rubies are things, not light, so they are left out, and what is left may brighten or warm the steel but never stain it */
vec3 sheen(sampler2D S,vec2 u){vec4 m=vec4(0.);for(int i=0;i<7;i++){float k=float(i)*1.0472+.2;vec3 q=textureLod(S,i<1?u:u+vec2(cos(k)*box.y/box.x,sin(k))*.0195,3.6).rgb;float w=1.02-smoothstep(0.,.07,q.r*.62-q.g);m+=vec4(q*w,w);}return m.rgb/m.a;}
vec3 clean(vec3 d){float l=dot(d,Y);vec3 c=d-l;return l+c*min(1.,.62*abs(l)/max(length(c),1e-4));}
/* a red reflection on steel belongs to the pointer above it: it stays under the pointer while the steel turns */
float tint(vec3 c){return max(0.,c.r-c.g-.9*max(0.,c.g-c.b));}
/* only the small red patch: steel that is red all over is mirroring the lacquer door and keeps it */
float blush(sampler2D S,vec2 u,vec3 round_){vec3 c=textureLod(S,u,lod).rgb;return max(0.,tint(c)*smoothstep(.35,.6,c.g/max(c.r,.02))-1.5*tint(round_)*dot(c,Y)/max(dot(round_,Y),.02));}
vec4 still(sampler2D S,sampler2D D,vec3 now,vec2 u,out vec3 here,out float red){vec2 w=now.xy/now.z*.5+.5;here=vec3(0.);red=0.;if(distance(w,u)<.0015)return vec4(0.);vec3 from=vec3(0.);if(inked<.5){from=sheen(S,vec2(u.x,1.-u.y));red=blush(S,vec2(u.x,1.-u.y),from);}float v=sees(D,now,w,0.);if(v<=0.)return vec4(0.);here=textureLod(S,vec2(w.x,1.-w.y),2.5).rgb;vec2 p=vec2(w.x,1.-w.y),r=vec2(u.x,1.-u.y);/* metal takes the broad light; the black dial takes the light between its numerals */vec3 d;if(inked>.5)d=glow(S,p)-glow(S,r);else{vec3 to=sheen(S,p);d=clean(to-from)+vec3(blush(S,p,to),0.,0.);}return vec4(d,v);}
void main(){vec2 u=a.xy/a.z*.5+.5,v=b.xy/b.z*.5+.5;float x=sees(DA,a,u,l.x),y=sees(DB,b,v,l.y),none=1.-smoothstep(0.,wide>0.?.012:.35,max(x,y));x=mix(1.,x,min(1.,t*8.));y=mix(1.,y,min(1.,(1.-t)*8.));x=(1.-t)*(x*rim(u)+1e-4);y=t*(y*rim(v)+1e-4);
 vec3 ha=vec3(0.),hb=vec3(0.);vec4 la=vec4(0.),lb=vec4(0.);float ea=0.,eb=0.;if(half_==0.){la=still(A,DA,c0,u,ha,ea);lb=still(B,DB,c1,v,hb,eb);}
 vec3 c=((look(A,PA,ra,vec2(u.x,1.-u.y))+la.rgb*la.a-vec3(ea,0.,0.))*x+(look(B,PB,rb,vec2(v.x,1.-v.y))+lb.rgb*lb.a-vec3(eb,0.,0.))*y)/max(x+y,1e-6);c=max(c,0.);if(inked<.5&&la.a+lb.a+ea+eb>0.)c.r=max(c.r,min(c.g,c.b)*.985);
 if(none>0.&&half_==0.){vec2 h=(gl_FragCoord.xy-.5*cvs)/box+.5;vec4 f=beside(A,DA,u,a.z,normalize(u-h+1e-5)),g=beside(B,DB,v,b.z,normalize(v-h+1e-5));f.a*=1.-t;g.a*=t;float w=none*min(1.,min(t,1.-t)*8.);if(la.a+lb.a>.3)c=mix(c,(ha*la.a*(1.-t)+hb*lb.a*t)/max(la.a*(1.-t)+lb.a*t,1e-4),w);else if(f.a+g.a>0.)c=mix(c,(f.rgb*f.a+g.rgb*g.a)/(f.a+g.a),w);}
 o=vec4(tone<-.5?vec3(none):finish(c),1.);}`;
const FDEP=`out vec4 o;in vec3 a,b;in vec2 l;void main(){o=vec4(1./gl_FragCoord.w,0.,0.,1.);}`;
const VQUAD=`layout(location=0)in vec2 p;out vec2 q;void main(){q=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const FMIN=`uniform sampler2D D;out vec4 o;void main(){ivec2 c=ivec2(gl_FragCoord.xy),z=textureSize(D,0)-1;float n=1e9,m=texelFetch(D,c,0).r,f=m;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){float d=texelFetch(D,clamp(c+ivec2(x,y),ivec2(0),z),0).r;n=min(n,d);f=min(f,d);}o=vec4(n,m,0.,1.);}`;
/* light beams: true ends, true width, drawn in the same space as the building so solid things hide them */
const VBEAM=`layout(location=0)in vec2 p;layout(location=1)in vec4 e0;layout(location=2)in vec4 e1;layout(location=3)in vec3 k;uniform mat4 V;uniform vec2 crop,cvs;uniform float foc,px;out float s,R,H,f,w;out vec3 wp;
void main(){float u=mix(k.x,k.y,p.x);vec3 c=mix(e0.xyz,e1.xyz,u),d=normalize(e1.xyz-e0.xyz);vec4 h=V*vec4(c,1.),j=V*vec4(d,0.);h.xy*=crop;j.xy*=crop;vec2 z=(j.xy*h.w-h.xy*j.w)*cvs;vec2 n=normalize(vec2(-z.y,z.x)+1e-9);R=e0.w*foc/h.w;H=R+px*clamp(R/px*5.,7.,70.);s=p.y*H;f=k.z;w=h.w;wp=c;h.xy+=n*p.y*H*2./cvs*h.w;gl_Position=h;}`;
const FBEAM=`in float s,R,H,f,w;in vec3 wp;uniform float px,power;out vec4 o;
float n3(vec3 p){vec3 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);vec4 a=vec4(0.,57.,21.,78.)+dot(i,vec3(1.,57.,21.));vec4 h0=fract(sin(a)*43758.5453),h1=fract(sin(a+1.)*43758.5453);vec4 m=mix(h0,h1,q.x);vec2 r=mix(m.xz,m.yw,q.y);return mix(r.x,r.y,q.z);}
void main(){float d=abs(s),r=max(R,.75*px),thin=min(1.,R/(.75*px)),core=1.-smoothstep(r-.75*px,r+.75*px,d),x=d/r,hot=exp(-x*x*2.2),dust=.82+.36*n3(wp*7.)*n3(wp*2.3+9.);
 float fall=max(0.,1.-d/H);float glow=(exp(-(d-r*.6)/(r*1.15+1.5*px))*.55+exp(-d/(H*.30))*.16)*fall*fall;glow=min(glow,.7);
 vec3 c=(vec3(1.,.045,.05)*core*.95+vec3(1.,.62,.50)*hot*core*.75+vec3(1.,.02,.03)*glow*(1.-core*.6))*dust*(1.+f*1.6)+vec3(1.,.8,.7)*hot*core*f*.6;float near=smoothstep(.12,.5,w);o=vec4(c*thin*near*power,core*thin*near*.9*power);}`;
const VFLAT=`layout(location=0)in vec2 p;uniform vec4 at;uniform vec3 spin;uniform vec2 cvs,box;out vec2 q;void main(){q=p;vec2 s=mix(at.xy,at.zw,p)*box,c=spin.xy*box;float k=cos(spin.z),n=sin(spin.z);s-=c;s=vec2(s.x*k-s.y*n,s.x*n+s.y*k)+c;s=(s-.5*box)/cvs*2.;gl_Position=vec4(s.x,-s.y,0.,1.);}`;
const FFLAT=`in vec2 q;uniform sampler2D A;uniform float on;`+LIGHT+`out vec4 o;void main(){vec4 c=texture(A,q);o=vec4(finish(c.rgb/max(c.a,1e-4))*c.a,c.a)*on;}`;
let dead=false;
const prog=(v,f)=>{const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,HEAD+s);gl.compileShader(o);gl.attachShader(p,o)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)){if(window.__soft)console.error(gl.getProgramInfoLog(p),gl.getShaderInfoLog(gl.getAttachedShaders(p)[0]),gl.getShaderInfoLog(gl.getAttachedShaders(p)[1]));dead=true;return{}}
 const u={p};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name]=gl.getUniformLocation(p,a.name)}gl.useProgram(p);Object.entries({G:0,A:1,B:2,DA:3,DB:4,D:3,PA:5,PB:6}).forEach(([n,i])=>u[n]&&gl.uniform1i(u[n],i));return u};
const Pm=prog(VMAIN,FMAIN),Pg=prog(VPAGE,FMAIN),Pd=prog(VMAIN,FDEP),Pe=prog(VPAGE,FDEP),Pn=prog(VQUAD,FMIN),Pb=prog(VBEAM,FBEAM),Pf=prog(VFLAT,FFLAT);if(dead)return null;
const buf=(d,t=gl.ARRAY_BUFFER,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b};
const tex=(min=gl.NEAREST)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);for(const[k,v]of[[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,min],[gl.TEXTURE_MAG_FILTER,min]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t};
gl.activeTexture(gl.TEXTURE0);const Gt=tex(),Gm=new Float32Array(36*64);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,9,64,0,gl.RGBA,gl.FLOAT,null);
const quadV=gl.createVertexArray();gl.bindVertexArray(quadV);buf(new Float32Array([0,0,1,0,0,1,1,1]));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
/* ---------- files */
const read=async u=>{const r=await fetch(u);if(!r.ok)throw 0;const b=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),n=new DataView(b).getUint32(0,true),h=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));let o=4+n;o+=(4-o%4)%4;const g={};for(const[k,t,c]of h.arrays){const T={f:Float32Array,H:Uint16Array,h:Int16Array,B:Uint8Array,I:Uint32Array}[t];o+=(4-o%4)%4;g[k]=new T(b,o,c);o+=c*T.BYTES_PER_ELEMENT}g.h=h;return g};
const unshuffle=(a,c,n)=>{/* bytes stored plane by plane, each value as a difference from the one before */const o=new Uint8Array(a.length),m=a.length/4;for(let i=0;i<m;i++)for(let k=0;k<4;k++)o[i*4+k]=a[k*m+i];const w=new Uint32Array(o.buffer);for(let j=0;j<c;j++)for(let i=1;i<n;i++)w[j*n+i]^=w[j*n+i-1];return new Float32Array(o.buffer)};
const counts=a=>{const m=a.length/4,w=new Uint32Array(m);let v=0;for(let i=0;i<m;i++){const z=(a[i]|a[m+i]<<8|a[2*m+i]<<16|a[3*m+i]<<24)>>>0;v+=z&1?-((z+1)/2):z/2;w[i]=v}return w};
const parts=[];let shape=null,beamsV=null,beamI=null,beamN=0,beamD=null,ends=null;
async function shapes(u){const g=await read(u);for(const h of g.h.parts){const q={batches:[]};
  const V=new Float32Array(h.vn*3);for(const[v0,n,x,y,z,sx,sy,sz]of h.boxes)for(let i=v0;i<v0+n;i++){V[i*3]=x+g[h.v][i*3]*sx;V[i*3+1]=y+g[h.v][i*3+1]*sy;V[i*3+2]=z+g[h.v][i*3+2]*sz}
  const vb=buf(V),ib=buf(counts(g[h.t]),gl.ELEMENT_ARRAY_BUFFER),gb=buf(Float32Array.from(g[h.g])),mb=buf(g[h.m]);
  for(const c of h.draws){const a=gl.createVertexArray();gl.bindVertexArray(a);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,c.v*12);
   if(c.n){gl.bindBuffer(gl.ARRAY_BUFFER,mb);for(let k=0;k<4;k++){gl.enableVertexAttribArray(k+1);gl.vertexAttribPointer(k+1,k<3?4:1,gl.FLOAT,false,52,c.i*52+k*16);gl.vertexAttribDivisor(k+1,1)}}else{gl.bindBuffer(gl.ARRAY_BUFFER,gb);gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,1,gl.FLOAT,false,0,c.v*4)}
   q.batches.push({a,...c})}gl.bindVertexArray(null);q.h=h;q.pages=h.pages&&{n:h.pages.n,b:[0,1,2].map(()=>gl.createBuffer()),a:gl.createVertexArray()};
  if(q.pages){const n=h.pages.n,I=[];for(let i=0;i<n-1;i++)I.push(i,i+1,n+i,i+1,n+i+1,n+i);gl.bindVertexArray(q.pages.a);buf(new Uint16Array(I),gl.ELEMENT_ARRAY_BUFFER);q.pages.c=I.length;q.pages.b.forEach((b,k)=>{gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,n*24,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(k);gl.vertexAttribPointer(k,3,gl.FLOAT,false,0,0)});gl.bindVertexArray(null)}
  parts.push(q)}
 ends=g[g.h.beams];beamN=ends.length/7;const S=40,p=[];for(let i=0;i<=S;i++)p.push(i/S,-1,i/S,1);beamsV=gl.createVertexArray();gl.bindVertexArray(beamsV);buf(new Float32Array(p));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);beamD=new Float32Array(beamN*11);for(let i=0;i<beamN;i++){beamD.set(ends.subarray(i*7,i*7+3),i*11);beamD[i*11+3]=ends[i*7+6];beamD.set(ends.subarray(i*7+3,i*7+6),i*11+4)}beamI=buf(beamD,gl.ARRAY_BUFFER,gl.DYNAMIC_DRAW);for(const[l,n,o]of[[1,4,0],[2,4,16],[3,3,32]]){gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,44,o);gl.vertexAttribDivisor(l,1)}gl.bindVertexArray(null);shape=g}
async function moves(u){const g=await read(u);return g.h.parts.map(h=>{const n=h.n,q={...h,cam:unshuffle(g[h.camK],16,n),grp:unshuffle(g[h.grpK],h.groups*12,n),eye:g[h.eyeK],vis:g[h.visK]};if(h.pageK){q.pg=unshuffle(g[h.pageK],h.pageC,h.pageN)}return q})}
/* ---------- one instant inside a step, from five exact ones */
const N5=[0,.25,.5,.75,1],lag=t=>N5.map((a,i)=>N5.reduce((p,b,j)=>j===i?p:p*(t-b)/(a-b),1));
const mix5=(src,c,n,s,w,out,o=0)=>{for(let j=0;j<c;j++){let v=0;const b=j*n+s;for(let i=0;i<5;i++)if(w[i])v+=src[b+i]*w[i];out[o+j]=v}return out};
let mv=null,kind='';
const cams=(m,s,w)=>mix5(m.cam,16,m.n,s,w,new Float32Array(16));
const colMajor=r=>new Float32Array([r[0],r[4],r[8],r[12],r[1],r[5],r[9],r[13],r[2],r[6],r[10],r[14],r[3],r[7],r[11],r[15]]);
const tmp=new Float32Array(64*12);
const groups=(m,s,w,col)=>{mix5(m.grp,m.groups*12,m.n,s,w,tmp);for(let g=0;g<m.groups;g++)Gm.set(tmp.subarray(g*12,g*12+12),g*36+col*4)};
/* parts the visitor moves: a deposit box on its hinge, the wheels of the movement */
const soft=x=>x*x*x*(x*(6*x-15)+10),spin=(c,a,g)=>{const[l,n,p]=a,k=Math.cos(g),r=Math.sin(g),z=1-k,M=[l*l*z+k,l*n*z-p*r,l*p*z+n*r,n*l*z+p*r,n*n*z+k,n*p*z-l*r,p*l*z-n*r,p*n*z+l*r,p*p*z+k],o=[];for(let i=0;i<3;i++)o.push(M[i*3],M[i*3+1],M[i*3+2],c[i]-M[i*3]*c[0]-M[i*3+1]*c[1]-M[i*3+2]*c[2]);return o};
const turn=(g,col,D)=>{const o=g*36+col*4,b=Gm.slice(o,o+12);for(let i=0;i<3;i++)for(let j=0;j<4;j++)Gm[o+i*4+j]=D[i*4]*b[j]+D[i*4+1]*b[4+j]+D[i*4+2]*b[8+j]+(j===3?D[i*4+3]:0)};
const hand=(q,col,P,v)=>{const r=q.h.rig;if(!P||!r)return;if(P.door>=0){const i=P.door,k=soft(Math.min(1,Math.max(0,(v-55)/55)));turn(r.base+2*i,col,spin(r.hinge[i],[0,0,1],-v*Math.PI/180));if(k){const D=spin(r.tray[i],[1,0,0],-9*k*Math.PI/180);D[7]-=.72*k;turn(r.base+2*i+1,col,D)}}else for(const[g,x,y,z,a,b,c,w]of r.ticks)turn(g,col,spin([x,y,z],[a,b,c],w*v))};
const sendG=()=>{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,Gt);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,9,64,gl.RGBA,gl.FLOAT,Gm)};
const seen=(m,s,t)=>(m.vis[t*Math.ceil(m.n/8)+(s>>3)]>>(7-(s&7)))&1;
function solids(q,m,s,u,door=-1){for(const c of q.batches){if(c.d>=0?c.d!==door:!seen(m,s,c.t))continue;gl.bindVertexArray(c.a);if(!c.n){gl.vertexAttrib4f(1,1,0,0,0);gl.vertexAttrib4f(2,0,1,0,0);gl.vertexAttrib4f(3,0,0,1,0)}
  if(c.slide&&u.sa){const d=q.h.slide;gl.uniform3fv(u.sa,d.dir.map(v=>v*sl[0]));gl.uniform3fv(u.sb,d.dir.map(v=>v*sl[1]));gl.uniform4f(u.lim,...d.unit,d.mid);gl.uniform1f(u.half_,d.half)}
  if(c.n)gl.drawElementsInstanced(gl.TRIANGLES,c.c,gl.UNSIGNED_INT,c.o*4,c.n);else gl.drawElements(gl.TRIANGLES,c.c,gl.UNSIGNED_INT,c.o*4);
  if(c.slide&&u.sa){gl.uniform3f(u.sa,0,0,0);gl.uniform3f(u.sb,0,0,0);gl.uniform4f(u.lim,0,0,0,0);gl.uniform1f(u.half_,0)}}}
const sl=[0,0];
/* pages of the book bend as they turn */
const PT=new Float32Array(6*256);
function leaves(q,m,s,w,prg,sA,sB){const G=q.pages;if(!m.pg||!G)return;const n=G.n*6,i0=s-m.page0;if(i0<0||i0+4>=m.pageN&&w[4]||i0>=m.pageN)return;const one=[1,0,0,0,0];gl.useProgram(prg.p);
 for(let k=0;k<m.pages.length;k++){const at=(i,w)=>{const o=new Float32Array(n);for(let j=0;j<n;j++){let v=0;const b=(k*n+j)*m.pageN+i;for(let c=0;c<5;c++)if(w[c])v+=m.pg[b+c]*w[c];o[j]=v}return o};const z=Math.round(i0+4*(w===one?0:N5.reduce((p,a,i)=>p+a*w[i],0)));if(m.pageOn[k][z]!=='1')continue;
  gl.bindVertexArray(G.a);[at(i0,w),at(sA-m.page0,one),at(sB-m.page0,one)].forEach((d,j)=>{gl.bindBuffer(gl.ARRAY_BUFFER,G.b[j]);gl.bufferSubData(gl.ARRAY_BUFFER,0,d)});gl.drawElements(gl.TRIANGLES,G.c,gl.UNSIGNED_SHORT,0)}}
/* ---------- what each photograph could see */
const eyes=new Map;let raw=null,rawF=null,rawD=null,dw=0,dh=0;
function target(w,h){if(raw&&dw===w&&dh===h)return;dw=w;dh=h;eyes.forEach(e=>gl.deleteTexture(e.t));eyes.clear();raw=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.R32F,w,h,0,gl.RED,gl.FLOAT,null);rawD=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,rawD);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,w,h);rawF=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,rawF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,raw,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rawD);
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){gl.bindTexture(gl.TEXTURE_2D,raw);gl.texImage2D(gl.TEXTURE_2D,0,gl.R16F,w,h,0,gl.RED,gl.HALF_FLOAT,null)}}
function depth(k,q,m,s,P,v){let e=eyes.get(k);if(e){eyes.delete(k);eyes.set(k,e);return e.t}
 gl.activeTexture(gl.TEXTURE3);if(eyes.size>=6){const[o,v]=eyes.entries().next().value;eyes.delete(o);e=v}else{const t=tex();gl.texImage2D(gl.TEXTURE_2D,0,gl.RG16F,dw,dh,0,gl.RG,gl.HALF_FLOAT,null);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);e={t,f}}
 const one=[1,0,0,0,0];groups(m,s,one,0);hand(q,0,P,v);sendG();gl.bindFramebuffer(gl.FRAMEBUFFER,rawF);gl.viewport(0,0,dw,dh);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearBufferfv(gl.COLOR,0,[900,0,0,1]);gl.clearBufferfv(gl.DEPTH,0,[1]);const V=colMajor(cams(m,s,one));
 for(const u of[Pd,Pe]){gl.useProgram(u.p);gl.uniformMatrix4fv(u.V,false,V);gl.uniform2f(u.crop,1,1)}gl.useProgram(Pd.p);solids(q,m,s,Pd,P&&v>0?P.door:-1);leaves(q,m,s,one,Pe,s,s);
 gl.bindFramebuffer(gl.FRAMEBUFFER,e.f);gl.disable(gl.DEPTH_TEST);gl.useProgram(Pn.p);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,raw);gl.bindVertexArray(quadV);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);eyes.set(k,e);return e.t}
/* ---------- photographs */
const pics=new Map;function photo(unit,src){let t=pics.get(src);gl.activeTexture(gl.TEXTURE0+unit);if(t){pics.delete(src);pics.set(src,t);gl.bindTexture(gl.TEXTURE_2D,t);return}t=tex(gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.generateMipmap(gl.TEXTURE_2D);pics.set(src,t);if(pics.size>18){const[o,d]=pics.entries().next().value;gl.deleteTexture(d);pics.delete(o)}}
const view=(m,s,T,lean)=>{let V=cams(m,s,T);if(lean&&(lean[0]||lean[1])){/* the reader leans a little; the room turns about the thing being looked at */const e=mix5(m.eye,10,m.n,s,T,new Float32Array(10)),c=[0,1,2].map(i=>e[i]+e[3+i]*e[6]),f=[e[3],e[4],e[5]],r=[e[7],e[8],e[9]],up=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],a=[...spin(c,up,lean[0]),0,0,0,1],b=[...spin(c,r,lean[1]),0,0,0,1],mul=(p,q)=>{const z=new Float32Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)z[i*4+j]+=p[i*4+k]*q[k*4+j];return z};V=mul(V,mul(a,b))}return V};
const api={gl,
 async load(k){if(!shape)await shapes('film/shape.bin');const m=await moves(`film/move-${k}.bin`);mv=m;kind=k;eyes.forEach(e=>{gl.deleteTexture(e.t);gl.deleteFramebuffer(e.f)});eyes.clear();raw=null;return api},
 get kind(){return kind},
 /* where a point in the room lands on the picture, as fractions of the frame */
 spot(part,k,t,p,lean){const m=mv[part],s=Math.min(k*4,m.n-5),c=view(m,s,lag(k*4>s?1:t),lean),q=i=>c[i*4]*p[0]+c[i*4+1]*p[1]+c[i*4+2]*p[2]+c[i*4+3],w=q(3);return[q(0)/w*.5+.5,.5-q(1)/w*.5]},
 beams(part,k,t,lean){/* ends of every beam as fractions of the frame, for touch */const m=mv[part],s=Math.min(k*4,m.n-5),c=view(m,s,lag(k*4>s?1:t),lean),r=[];for(let i=0;i<beamN;i++){const f=u=>{const p=[0,1,2].map(j=>ends[i*7+j]*(1-u)+ends[i*7+3+j]*u);const q=n=>c[n*4]*p[0]+c[n*4+1]*p[1]+c[n*4+2]*p[2]+c[n*4+3];return[q(0),q(1),q(3)]};let a=f(0),b=f(1);if(a[2]<.1&&b[2]<.1){r.push(null);continue}const cut=(a,b)=>{const k=(.1-a[2])/(b[2]-a[2]);return a.map((v,i)=>v+(b[i]-v)*k)};if(a[2]<.1)a=cut(a,b);if(b[2]<.1)b=cut(b,a);r.push([a[0]/a[2]*.5+.5,.5-a[1]/a[2]*.5,b[0]/b[2]*.5+.5,.5-b[1]/b[2]*.5,Math.min(a[2],b[2])])}return r},
 draw(o){/* part, step k and time t inside it; photographs A and B taken at positions ia and ib, mix between them; pa and pb, newer prints of a part; pose, what the visitor has moved */
  const q=parts[o.part],m=mv[o.part],W=cv.width,H=cv.height,[bw,bh]=o.box,s0=Math.min(o.k*4,m.n-5),t=o.k*4>s0?1:o.t,T=lag(t),x=o.mix,B=o.B||o.A,P=o.pose||null,sA=Math.min(m.n-1,o.ia*4),sB=Math.min(m.n-1,o.ib*4);target(o.size[0],o.size[1]);
  const key=(s,v)=>o.part+'/'+s+(P?(P.door>=0?'d'+P.door+'/'+v:'t'+v%P.n):''),da=x<1?depth(key(sA,P?.a),q,m,sA,P,P?.a):null,db=x>0?depth(key(sB,P?.b),q,m,sB,P,P?.b):null;
  const crop=[bw/W,bh/H],one=[1,0,0,0,0],V=view(m,s0,T,o.orbit);
  groups(m,s0,T,0);groups(m,sA,one,3);groups(m,sB,one,6);if(P){hand(q,0,P,P.v);hand(q,3,P,P.a);hand(q,6,P,P.b)}sendG();
  if(m.scr){const c=T.reduce((p,v,i)=>p+v*m.scr[s0+i],0);sl[0]=c-m.scr[sA];sl[1]=c-m.scr[sB]}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,W,H);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearBufferfv(gl.COLOR,0,[.02,.01,.01,1]);gl.clearBufferfv(gl.DEPTH,0,[1]);
  photo(1,o.A);photo(2,B);const pa=o.pa?.src,pb=o.pb?.src;if(pa)photo(5,pa);if(pb)photo(6,pb);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,da);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_2D,db);
  const VA=colMajor(cams(m,sA,one)),VB=colMajor(cams(m,sB,one)),Vt=colMajor(V),L=o.lamp||[0,0,0,1];
  const light=u=>{gl.uniform2f(u.cvs,W,H);gl.uniform2f(u.box,bw,bh);gl.uniform4f(u.lamp,L[0],L[1],L[2],L[3]);gl.uniform1f(u.tone,o.tone??1)};
  for(const u of[Pg,Pm]){gl.useProgram(u.p);gl.uniformMatrix4fv(u.V,false,Vt);gl.uniformMatrix4fv(u.VA,false,VA);gl.uniformMatrix4fv(u.VB,false,VB);gl.uniform2f(u.crop,...crop);gl.uniform1f(u.t,x);gl.uniform1f(u.half_,0);gl.uniform1f(u.wide,P?.door>=0?.028:0);gl.uniform1f(u.lod,Math.max(0,Math.log2(o.A.width/bw)-.3));gl.uniform4f(u.ra,...(pa?o.pa.rect:[0,0,0,0]));gl.uniform4f(u.rb,...(pb?o.pb.rect:[0,0,0,0]));light(u)}
  gl.uniform3f(Pm.sa,0,0,0);gl.uniform3f(Pm.sb,0,0,0);gl.uniform4f(Pm.lim,0,0,0,0);
  solids(q,m,Math.min(m.n-1,s0+Math.round(t*4)),Pm,P?.v>0?P.door:-1);leaves(q,m,s0,T,Pg,sA,sB);
  if(o.beam>0){gl.useProgram(Pb.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);for(let i=0;i<beamN;i++){const z=u=>{let v=V[15];for(let j=0;j<3;j++)v+=V[12+j]*(ends[i*7+j]*(1-u)+ends[i*7+3+j]*u);return v},a=z(0),b=z(1),c=.08;let u0=0,u1=1;if(a<c&&b<c)u1=0;else if(a<c)u0=(c-a)/(b-a);else if(b<c)u1=(c-a)/(b-a);beamD[i*11+8]=u0;beamD[i*11+9]=u1;beamD[i*11+10]=o.flare?.[i]||0}
   gl.bindVertexArray(beamsV);gl.bindBuffer(gl.ARRAY_BUFFER,beamI);gl.bufferSubData(gl.ARRAY_BUFFER,0,beamD);gl.uniformMatrix4fv(Pb.V,false,Vt);gl.uniform2f(Pb.crop,...crop);gl.uniform2f(Pb.cvs,W,H);const f=Math.hypot(V[0],V[1],V[2])*bw/2;gl.uniform1f(Pb.foc,f);gl.uniform1f(Pb.px,Math.max(1,bw/1440));gl.uniform1f(Pb.power,o.beam);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,82,beamN)}
  gl.disable(gl.DEPTH_TEST);gl.depthMask(true);
  if(o.flats?.length){gl.useProgram(Pf.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(quadV);light(Pf);for(const f of o.flats){photo(1,f.src);gl.uniform4f(Pf.at,...f.at);gl.uniform3f(Pf.spin,f.c?.[0]||0,f.c?.[1]||0,f.a||0);gl.uniform1f(Pf.on,1);gl.uniform1f(Pf.tone,f.tone===0?0:1);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}
  gl.bindVertexArray(null)},
 warm(src){if(pics.has(src))return false;photo(7,src);return true},drop(){pics.forEach(t=>gl.deleteTexture(t));pics.clear()}};
return api};
