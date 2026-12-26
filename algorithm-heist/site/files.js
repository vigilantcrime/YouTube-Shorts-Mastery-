// checks the order, then opens the downloads
(()=>{const id=new URLSearchParams(location.search).get('session_id')||'',$=i=>document.getElementById(i),say=(h,p)=>{$('h').textContent=h;$('p').textContent=p};
const keep=(k,v)=>{try{v===null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch{}};
const M={404:['I can’t find that order','Check that you’ve got the whole link. If you’ve lost it, I can send it again.'],403:['This order was refunded','The files are closed. If that’s wrong, email me.']};
let n=0;const look=async()=>{if(!id)return say(...M[404]);
try{const r=await fetch('api/deliver?session_id='+encodeURIComponent(id));
if(r.ok){document.querySelectorAll('[data-f]').forEach(a=>a.href='api/deliver?file='+a.dataset.f+'&session_id='+encodeURIComponent(id));$('ok').hidden=false;keep('heist-owned',id);keep('heist-press',null);return say('It’s yours','Thank you. Everything’s below.')}
// some banks take a few minutes, so keep asking for a while
if(r.status===402){say('Your payment hasn’t cleared yet','Some banks take a few minutes. This page checks again by itself, and you’ll get an email when it’s done.');if(n++<40)setTimeout(look,15e3);return}
if(r.status===403||r.status===404){let o;try{o=localStorage.getItem('heist-owned')}catch{}if(o===id)keep('heist-owned',null);return say(...M[r.status])}
say('Your files didn’t open','Your payment’s safe. Refresh in a minute, or email me.')}
catch{say('The server didn’t answer','Your payment’s safe. Check your connection and refresh.')}};look();
$('cp').addEventListener('click',async e=>{try{await navigator.clipboard.writeText(location.href);e.target.textContent='Copied'}catch{e.target.textContent='Copy it from the address bar'}})})();
