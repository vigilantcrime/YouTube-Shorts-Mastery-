(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],root=document.documentElement;
/* date-aware words: true before and after the change */
const LOCK=Date.UTC(2027,1,1),left=Math.ceil((LOCK-Date.now())/864e5),after=left<=0;
$$('[data-before]').forEach(e=>e.textContent=e.dataset[after?'after':'before']);
if(!after){const c=$('#clock');c.textContent=left===1?'One day left on the old terms.':left+' days left on the old terms.';c.hidden=false}
/* ---------- the film */
const film=$('#film'),cv=$('#cv'),acts=$$('.act'),still=matchMedia('(prefers-reduced-motion:reduce)').matches||!cv.getContext;
const N=97,port=matchMedia('(max-aspect-ratio: 1/1)'),pad=i=>String(i).padStart(3,'0');
if(still){root.classList.add('still');const k=port.matches?'port':'land';acts.forEach(a=>a.style.setProperty('--bg',`url(film/${k}/${pad(a.dataset.still||0)}.webp)`))}
else{
 const g=cv.getContext('2d',{alpha:false}),K=[[0,0],[.05,0],[.16,.238],[.245,.25],[.3,.308],[.385,.332],[.44,.402],[.54,.418],[.66,.655],[.71,.715],[.83,.795],[.94,.995],[1,1]];
 let set=[],kind='',cur=0,tgt=0,drawn=-1,raf=0,W=0,H=0;
 const map=s=>{for(let i=1;i<K.length;i++)if(s<=K[i][0]){const[a,b]=K[i-1],[c,d]=K[i];return b+(d-b)*(s-a)/(c-a)}return 1};
 const order=[];for(const st of[16,8,4,2,1])for(let i=0;i<N;i+=st)if(!order.includes(i))order.push(i);
 function load(k){if(k===kind)return;kind=k;const mine=set=Array(N);let q=0;const next=()=>{if(mine!==set||q>=N)return;const i=order[q++],im=new Image;im.decoding='async';im.onload=()=>{const done=()=>{mine[i]=im;if(mine===set)kick();next()};im.decode?im.decode().then(done,done):done()};im.onerror=next;im.src=`film/${k}/${pad(i)}.webp`};for(let j=0;j<6;j++)next()}
 const near=i=>{for(let d=0;d<N;d++){if(set[i-d])return i-d;if(set[i+d])return i+d}return -1};
 function put(im,a){const s=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s;g.globalAlpha=a;g.drawImage(im,(W-w)/2,(H-h)/2,w,h)}
 function draw(){const f=map(cur)*(N-1),a=Math.floor(f),b=Math.min(N-1,a+1),r=f-a,i=near(a);if(i<0)return;put(set[i],1);if(i===a&&r>.02&&set[b])put(set[b],r);g.globalAlpha=1;cv.style.visibility='visible'}
 function words(){let on=0;acts.forEach(a=>{const v=cur>=+a.dataset.in&&cur<+a.dataset.out;a.classList.toggle('on',v);if(v)on=1});film.style.setProperty('--veil',on?1:.35)}
 function frame(){raf=0;const d=tgt-cur;cur=Math.abs(d)<.0004?tgt:cur+d*.16;const t=map(cur);draw();words();sound(t);if(cur!==tgt)kick()}
 function kick(){if(!raf)raf=requestAnimationFrame(frame)}
 const read=()=>{const r=film.getBoundingClientRect();tgt=Math.min(1,Math.max(0,-r.top/(r.height-innerHeight)));kick()};
 function size(){const d=Math.min(2,devicePixelRatio||1),r=cv.getBoundingClientRect();W=cv.width=Math.round(r.width*d);H=cv.height=Math.round(r.height*d);g.imageSmoothingQuality='high';load(port.matches?'port':'land');read()}
 cv.style.visibility='hidden';addEventListener('scroll',read,{passive:true});new ResizeObserver(size).observe(cv);size();cur=tgt;words();
 /* ---------- sound: made in the browser, off until asked for */
 const btn=$('#snd');let ac=null,on=false,last=null,hum=null;
 const D=[[.17,0],[.225,103],[.255,103],[.305,30],[.335,30],[.395,190],[.42,190]],ez=x=>x*x*x*(x*(6*x-15)+10);
 const dial=t=>{if(t<=.17)return 0;for(let i=1;i<D.length;i++)if(t<=D[i][0]){const[a,b]=D[i-1],[c,d]=D[i];return b+(d-b)*ez((t-a)/(c-a))}return 190};
 const env=(node,v,len)=>{const e=ac.createGain(),n=ac.currentTime;e.gain.setValueAtTime(v,n);e.gain.exponentialRampToValueAtTime(.0001,n+len);node.connect(e).connect(ac.destination);return n};
 function noise(len){const b=ac.createBuffer(1,ac.sampleRate*len,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**3;const s=ac.createBufferSource();s.buffer=b;return s}
 const tick=v=>{const s=noise(.03),f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=3200+Math.random()*500;f.Q.value=5;s.connect(f);env(f,v,.04);s.start()};
 const thud=(hz,v,len)=>{const o=ac.createOscillator(),n=env(o,v,len);o.frequency.setValueAtTime(hz,n);o.frequency.exponentialRampToValueAtTime(hz*.42,n+len);o.start();o.stop(n+len);const s=noise(.12),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=700;s.connect(f);env(f,v*.7,.14);s.start()};
 let lt=0;
 function sound(t){if(!on){last=null;return}const n=ac.currentTime,v=dial(t);if(last){if(Math.floor(v/2)!==Math.floor(last.v/2)&&n-lt>.022){tick(.5);lt=n}
  if(t>.43&&t<.53&&Math.floor(t*160)!==Math.floor(last.t*160)&&n-lt>.05){tick(.3);thud(120,.16,.09);lt=n}
  for(const[p,h]of[[.25,190],[.32,190],[.41,190],[.53,68],[.655,52]])if((last.t<p)!==(t<p))thud(h,h<100?.8:.35,h<100?.7:.18)}
  last={t,v};hum.gain.setTargetAtTime(t>.7&&t<.9?.035:0,n,.12)}
 btn.addEventListener('click',()=>{if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A){btn.hidden=true;return}ac=new A;hum=ac.createGain();hum.gain.value=0;for(const h of[110,110.7,220.4]){const o=ac.createOscillator();o.type='sawtooth';o.frequency.value=h;o.connect(hum);o.start()}const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;hum.connect(f).connect(ac.destination)}
  on=!on;ac[on?'resume':'suspend']();btn.setAttribute('aria-pressed',on);btn.textContent=on?'Sound on':'Sound off';if(on){last=null;thud(190,.35,.18)}});
 new IntersectionObserver(e=>{const v=e[0].isIntersecting;btn.hidden=!v;if(!v&&on)btn.click()}).observe(film);
}
/* ---------- buy bar on phones */
const bar=$('#bar');let past=false,atBuy=false;const sb=()=>{const v=past&&!atBuy;bar.classList.toggle('on',v);bar.inert=!v;$('#top').classList.toggle('solid',past)};
new IntersectionObserver(e=>{past=!e[0].isIntersecting&&e[0].boundingClientRect.top<0;sb()}).observe(film);new IntersectionObserver(e=>{atBuy=e[0].isIntersecting;sb()},{threshold:.35}).observe($('#buy'));
/* ---------- evidence */
const cap=$('#cap'),bars=$('#bars');$$('.tog button').forEach(b=>b.addEventListener('click',()=>{const s=b.dataset.m==='s';$$('.tog button').forEach(x=>x.setAttribute('aria-pressed',x===b));bars.classList.toggle('s',s);$$('li',bars).forEach(l=>$('em',l).textContent=l.dataset[b.dataset.m]);cap.textContent=s?'The police video wins, with fewer than half the views. That’s the one to make again.':'The £6 meal wins on views. Now switch the bars.'}));
/* ---------- drawers */
const wall=$('#wall'),tray=$('#tray'),drs=$$('.dr');if(tray){const place=d=>{const cols=getComputedStyle(wall).gridTemplateColumns.split(' ').length,i=drs.indexOf(d),end=drs[Math.min(drs.length-1,Math.floor(i/cols)*cols+cols-1)];end.after(tray)};let open=null;
 const show=d=>{const same=open===d;drs.forEach(x=>x.setAttribute('aria-expanded',!same&&x===d));open=same?null:d;tray.hidden=same;if(!same){tray.innerHTML=$('#'+d.dataset.x).innerHTML;place(d)}};drs.forEach(d=>d.addEventListener('click',()=>show(d)));show(drs[0]);addEventListener('resize',()=>open&&place(open))}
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
