// The page works without the 3D. The 3D is added on top when the browser can draw it.
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
let heist=null;import('./main.js').then(async m=>{await m.start();heist=m}).catch(e=>{console.warn('3D off:',e&&e.message);const h=document.documentElement,fit=()=>h.classList.toggle('tall',innerWidth/innerHeight<.92);h.classList.remove('gl');h.classList.add('flatgl');fit();addEventListener('resize',fit)});
// ---- buying
const dlg=$('#dlg'),say=(h,p)=>{$('#dh').textContent=h;$('#dp').textContent=p;dlg.showModal()};let busy=false;
$$('[data-buy]').forEach(b=>b.addEventListener('click',async()=>{if(busy)return;busy=true;b.setAttribute('aria-busy','true');
  try{const r=await fetch('api/checkout',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}),j=await r.json().catch(()=>({}));
    if(r.ok&&/^https:\/\//.test(j.url||'')){location.assign(j.url);return}
    if(r.status>=500&&r.status!==503)say('Checkout didn’t start','Nothing has been charged. Try again in a minute, or email me.');else say('Checkout isn’t open yet','Nothing has been charged. Email me and I’ll tell you when it opens.')}
  catch{const off=navigator.onLine===false;say(off?'You’re offline':'Checkout isn’t open yet',off?'Nothing has been charged. Reconnect and try again.':'Nothing has been charged. Email me and I’ll tell you when it opens.')}
  finally{busy=false;b.removeAttribute('aria-busy')}}));
addEventListener('pageshow',()=>{busy=false;$$('[aria-busy]').forEach(b=>b.removeAttribute('aria-busy'))});
// ---- the three StickMax formats
$$('[data-pick]').forEach(b=>b.addEventListener('click',()=>{$$('[data-pick]').forEach(x=>x.setAttribute('aria-pressed',x===b));heist?.choose(+b.dataset.pick)}));
// ---- the working prompt
const put=()=>{for(const[k,i,d]of[['idea','#ni','your idea'],['audience','#au','your viewers'],['voice','#vo','how you sound']])$$(`mark[data-k="${k}"]`).forEach(m=>m.textContent=$(i).value.trim()||'['+d+']')};
$('#ni').addEventListener('input',put);$('#au').addEventListener('input',put);$('#vo').addEventListener('input',put);put();
$('#cp').addEventListener('click',async e=>{const t=e.currentTarget,s=$('#pr').textContent;let ok=true;try{await navigator.clipboard.writeText(s)}catch{const g=getSelection(),r=document.createRange();r.selectNodeContents($('#pr'));g.removeAllRanges();g.addRange(r);ok=false;try{ok=document.execCommand('copy')}catch{}}t.textContent=ok?'Copied. Paste it into Claude or ChatGPT':'Selected. Press copy';setTimeout(()=>t.textContent='Copy this prompt',2600)});
// ---- the strips that slide sideways on a phone can be reached and moved from a keyboard; laid out flat, they are not a stop
const rails=()=>document.querySelectorAll('[data-rail]').forEach(e=>{const on=e.scrollWidth>e.clientWidth+2;on?(e.tabIndex=0,e.setAttribute('role','group'),e.setAttribute('aria-label',e.dataset.rail)):['tabindex','role','aria-label'].forEach(a=>e.removeAttribute(a))});rails();addEventListener('resize',rails);
// ---- lasers: each one is struck once, when you reach it
const io=new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('on');io.unobserve(x.target)}}),{rootMargin:'0px 0px -12% 0px'});$$('.lz li').forEach(l=>io.observe(l));
// ---- the header. Each flat section gets a copy in its own colours; the section's edge cuts it, so nothing flips
const bar=$('.bar'),flats=$$('#flat>section,footer'),bars=[bar,...flats.map(f=>{const c=bar.cloneNode(true);c.setAttribute('aria-hidden','true');c.classList.add(f.classList.contains('g')?'on-g':'on-b');c.querySelectorAll('a,button').forEach(x=>x.tabIndex=-1);c.querySelector('[data-buy]')?.addEventListener('click',()=>$('[data-buy]',bar).click());f.append(c);return c})];document.documentElement.classList.add('hd');
// its button steps aside while a bigger one is on screen
const big=$$('.act .buy,.price .buy:not(.sm)');const bo=new IntersectionObserver(es=>{es.forEach(x=>x.target._v=x.isIntersecting);const on=big.some(b=>b._v&&!(document.documentElement.classList.contains('gl')&&b.closest('.sc')));bars.forEach(b=>b.classList.toggle('calm',on))},{threshold:.6});big.forEach(b=>bo.observe(b));
// the first header sits underneath; it only comes forward, in the right colours, for someone using the keyboard
let tick=0;const tone=()=>{tick=0;const e=flats.find(f=>{const b=f.getBoundingClientRect();return b.top<30&&b.bottom>30}),g=!!e?.classList.contains('g');bar.classList.toggle('on-g',g);bar.classList.toggle('on-b',!!e&&!g)};addEventListener('scroll',()=>{if(!tick)tick=requestAnimationFrame(tone)},{passive:true});tone();
