// the two help forms: a lost link, and a refund
(()=>{const to=document.currentScript.dataset.to,refund=to.endsWith('refund'),$=i=>document.getElementById(i),f=$('f'),b=f.querySelector('button'),mail=document.querySelector('a[href^=mailto]').textContent;let busy=false;
let own='';try{own=localStorage.getItem('heist-owned')||''}catch{}
const say=(h,p,link)=>{$('h').textContent=h;const e=$('p');e.textContent=p;if(link){const a=document.createElement('a');a.href=link;a.textContent=mail;e.append(' ',a,'.')}$('h').focus()};
const write=()=>'mailto:'+mail+'?subject='+encodeURIComponent(refund?'Refund for The Algorithm Heist':'Lost my link to The Algorithm Heist')+'&body='+encodeURIComponent((refund?'I’d like a refund. I paid with ':'Please send my link again. I paid with ')+f.email.value.trim()+(refund&&f.why.value.trim()?'\n\n'+f.why.value.trim():''));
f.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;b.setAttribute('aria-busy','true');b.textContent='Sending';const email=f.email.value.trim();
try{const r=await fetch(to,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,...(refund&&{why:f.why.value,order:own})})});
if(r.ok){f.hidden=true;say(refund?'Your request’s been sent':'Check your email',refund?`If you paid with ${email}, an email confirming it is on its way. If it isn’t there in ten minutes, write to`:`If ${email} has an order, the link is on its way to it. If it isn’t there in ten minutes, write to`,write())}
else if(r.status===400)say('Check that address','It doesn’t look like a full email address.');
else if(r.status===429)say('Give it ten minutes','That’s a lot of tries in a row. If it’s urgent, write to',write());
else say('That didn’t send',refund?'Nothing’s been lost, but this form isn’t working right now. Email me instead, and the date on your email is the date that counts:':'This form isn’t working right now. Email me from the address you paid with and I’ll send it myself:',write())}
catch{say(navigator.onLine===false?'You’re offline':'That didn’t send',navigator.onLine===false?'Reconnect and press the button again, or write later to':'I couldn’t reach the server. Try again, or write to',write())}
finally{busy=false;b.removeAttribute('aria-busy');b.textContent=refund?'Ask for a refund':'Send my link'}})})();
