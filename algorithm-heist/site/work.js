// The sums and templates behind the working parts of the page. No page, no network: everything here can be run on its own.
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),fmt=n=>n.toLocaleString('en-GB'),up=s=>s.charAt(0).toUpperCase()+s.slice(1);
// "12,400", "12.4K", "1.2m" and " 900 " are all numbers. Empty is null, anything else is NaN
export function num(t){t=String(t??'').trim().replace(/[\s,]/g,'').toLowerCase();if(!t)return null;const m=/^(\d+(?:\.\d+)?|\.\d+)([km])?$/.exec(t);return m?Math.round(+m[1]*({k:1e3,m:1e6}[m[2]]||1)):NaN}
const pct=t=>{t=String(t??'').trim().replace('%','');if(!t)return null;const n=+t;return isFinite(n)&&n>=0&&n<=300?n:NaN};
// ---- subscribers per million views, for two videos
export function sum(v1,s1,v2,s2){
  const n=[v1,s1,v2,s2].map(num),bad=n.map((x,i)=>Number.isNaN(x)||(i%2===0&&x===0)),r=[null,null],p=['',''];
  for(const k of[0,1]){const v=n[k*2],s=n[k*2+1];
    if(Number.isNaN(v)||Number.isNaN(s))p[k]='Use a number, such as 12,400 or 12.4K.';
    else if(v===0)p[k]='It needs at least one view before it can be worked out.';
    else if(v!==null&&s!==null){r[k]=s/v*1e6;p[k]=`<b>${fmt(Math.round(r[k]))}</b> subscribers per million views`}
    else if(v!==null||s!==null)p[k]=v===null?'Add its views.':'Add the subscribers it gained. If it’s none, type 0.'}
  let say='Type four numbers and the answer appears here.';
  if(bad.some(Boolean))say='One of those isn’t a number I can use. It’s marked above.';
  else if(r[0]!==null&&r[1]!==null){const[a,b]=r,S=n[1]+n[3],hi=a>b?0:1,name=['Video one','Video two'],lo=Math.min(a,b),big=Math.max(a,b);
    // would two videos that are really equal give a gap this wide by luck?
    const P=S/(n[0]+n[2]),z=S?Math.abs(a-b)/1e6/Math.sqrt(P*(1/n[0]+1/n[2])):0;
    if(!S)say='Neither of them has brought in a subscriber yet, so there’s nothing to compare. Try your two most viewed.';
    else if(S<10)say=`<b>${name[hi]} is ahead</b>, but on ${S===1?'one subscriber':S+' subscribers'} between them. That’s too few to decide anything. Come back when they’ve brought in ten or more.`;
    else if(z<2)say=`<b>Too close to call.</b> ${name[hi]} is ahead, and a gap this size turns up by luck all the time. Pick whichever you’d enjoy making more, and check again after the follow-up.`;
    else{const t=big/lo,x=t>=10?Math.round(t):t.toFixed(t<2?2:1).replace(/\.?0+$/,''),less=n[hi*2]<n[(1-hi)*2];
      say=`<b>Follow up ${name[hi].toLowerCase()}.</b> ${!lo?'It brought in every subscriber the two of them got.':less?`It had fewer views and brought in ${x} times as many subscribers for each one.`:`It brought in ${x} times as many subscribers for every view.`} One follow-up will tell you whether it was the subject or a one-off.`}}
  return{r,bad,p,say}}
// ---- the Ledger's verdict, for one video at 7 days old
export function verdict(views,mid,stay,usual){const v=num(views),m=num(mid),s=pct(stay),u=pct(usual);
  if([v,m,s,u].some(Number.isNaN))return'One of those isn’t a number.';if(v===null||!m)return'Add its views and your middle video’s views.';
  const x=v/m,t=x>=10?Math.round(x):x.toFixed(1).replace('.0','');
  if(x>=2)return`${t} times your middle video. Make the follow-up this week.`;
  if(x>=.7)return'About normal for you. Change one thing and post again.';
  if(s===null||!u)return'Under your normal. Add both percentages to see where to look first.';
  if(s<u*.9)return'Fewer people stayed than usual. Look at the first three seconds first.';
  return'People stayed as usual, so leave the opening alone. Look at the middle first, then the subject.'}
// ---- day 1: three plain rules, no opinion about the opinion
export function opinion(t){t=t.trim();if(!t)return'Write one and I’ll check three things about it.';const w=t.split(/\s+/).length,side=/\b(better|worse|best|worst|than|beats?|should(n[’']t)?|never|always|nobody|everyone|every|only|most|too|overrated|underrated|ruin\w*|wrong|right|stop|isn[’']t|aren[’']t|don[’']t|doesn[’']t|can[’']t|not|no|more|less|kill\w*|waste|harder|easier|deserve\w*|hate|love)\b/i.test(t),soft=/\b(maybe|perhaps|kind of|sort of|probably|some people|sometimes|might|i think|i feel|in my opinion|arguably|a bit)\b/i.exec(t);
  const L=[[w>=4&&w<=14,w<4?'It needs a few more words before anyone could disagree with it.':w>14?`${w} words is two breaths. Cut it to 14 or fewer.`:`${w} words, so you can say it in one breath.`],[side,side?'It takes a side.':'I can’t find a side in it. Add what’s better, worse, wrong or missing.'],[!soft,soft?`Lose “${esc(soft[0].toLowerCase())}”. It gives people a way out of arguing.`:'You haven’t hedged it.']];
  return L.map(l=>`${l[0]?'✓':'✗'} ${l[1]}`).join('<br>')+(L.every(l=>l[0])?'<br>That’s day 1. Keep it somewhere you’ll see it.':'')}
// ---- the free tool
const SECS={'15 seconds':15,'30 seconds':30,'45 seconds':45,'60 seconds or more':60};
const clean=d=>{const c=(s,x)=>(String(s||'').trim().replace(/[.!?]+$/,'')||x).slice(0,70);const low=s=>/^[A-Z][a-z]/.test(s)&&!/^(I|British|English|Scottish|Welsh|Irish|London|Sunday|Saturday|Friday|Monday|Tuesday|Wednesday|Thursday|Christmas|YouTube|Premier|Formula|Italian|French|Indian|Turkish|Asian|African|American|Muslim|Christian|Jewish)\b/.test(s)?s.charAt(0).toLowerCase()+s.slice(1):s;return{...d,n:low(c(d.niche,'your subject')),a:low(c(d.audience,'the people who watch you')),v:c(d.voice,'the way you talk to a mate')}};
const FRAME={'A phone, on my own':['Your hand, already holding the thing the video’s about, close enough that nothing else is in shot.','Prop the phone at chest height by a window. Film the object first and your face second.'],'A phone and one other person':['The other person’s face, halfway through reacting to something we can’t see yet.','Stand behind the phone and film them. Keep what they’re looking at out of the shot until second 4.'],'Screen recordings and my voice':['One line of the screen, zoomed in until it’s the only thing you can read, with the number that matters in it.','Record the whole screen, then crop hard. Move to a new part of it every three seconds or so.'],'Drawings or animation':['One character on a plain background, with a counter above them already showing a number.','Draw five poses and reuse them. The counter has to change more often than the drawing does.']};
const GOAL={'More subscribers':{end:'Finish on a question the video hasn’t answered, about the next one. “Next week I’ll find out if he was right.” Then stop talking.',m:'Subscribers for every million views. It’s the sum further up this page.',f:'the part people asked about, filmed the same way'},'Sell something I make':{end:'Finish on the thing being used by somebody, with no price and no link in the shot. Say where it is in a pinned comment.',m:'Sales for every 10,000 views, counted 7 days after posting.',f:'the same thing, in the hands of someone who didn’t want it at first'},'Get bookings or enquiries':{end:'Finish on the finished job and the one thing the customer said when they saw it. Your town goes on screen in the last second.',m:'Messages from people who could really book you. Ten thousand views from the wrong country isn’t worth one of those.',f:'the next job of the same kind, starting from the worst part'},'Send people to a shop':{end:'Finish on a hand putting it on the counter, and the name above the door. Leave the address to the caption.',m:'Taps on your link, or people who mention the video at the till. Ask them for a week.',f:'the same counter, a different regular'}};
const PLAT={'YouTube Shorts':['Stayed to watch, in the video’s analytics','Subscribers gained'],'Instagram Reels':['Average watch time, against the video’s length','Follows from this Reel'],'TikTok':['Average watch time, against the video’s length','New followers from this video'],'Snapchat Spotlight':['Average view time, against the video’s length','New followers in the 24 hours after it went up']};
const at=s=>`0:${String(Math.round(s)).padStart(2,'0')}`;
export function ideas(d0){const d=clean(d0),n=esc(d.n),a=esc(d.a),v=esc(d.v),T=SECS[d.length]||30,K=FRAME[d.kit]||FRAME['A phone, on my own'],G=GOAL[d.goal]||GOAL['More subscribers'],M=PLAT[d.platform]||PLAT['YouTube Shorts'],li=x=>`<li><span>${x}</span></li>`;
  const open=[`The most expensive mistake in ${n} costs about four quid.`,`${up(a)}: you’ve done this, and you’ve never told anyone.`,`There’s a rule in ${n} everybody follows and nobody can explain.`,`He’s done it this way for twenty years. Watch his hands.`,`Nobody warned me about this bit of ${n}.`,`We started with ten.`,`I said I’d never do this again. That was Tuesday.`,`This used to be normal in ${n}.`,`She knew before I did.`,`One of these two is lying about ${n}.`];
  const row=(t,x)=>`<li><b>${at(t)}</b><span>${x}</span></li>`,beats=(name,L)=>`<h3>${name}</h3><ul class="tm">${L.map((x,i)=>row([0,.12,.4,.7,.9][i]*T,x)).join('')}</ul>`;
  return[
  `<ol>${open.map(li).join('')}</ol><p>Say them the way you talk: ${v}. Keep the first two that sound like you and throw the rest away.</p>`,
  beats('Small price, huge cost',['The object and what it cost.','The ordinary thing that goes slightly wrong.','The first consequence. Still funny.','The one that isn’t.','The object again. Same price.'])+beats('The running score',[`Two counters. What people in ${n} say they want, and what they get.`,'One thing happens. One number moves.','Three more, quicker. It’s always the same number.','Stop. The other one’s still on zero.','It moves, for something small.'])+beats('One moment, three times',['The whole thing at full speed.','Again. Tell them one thing to watch.','What happened two seconds before it.','Again, and now it means something else.','Hold the frame that settles it.']),
  `<h3>What’s on screen before you speak</h3><p>${K[0]}</p><p>${K[1]}</p><p>Turn the sound off and show it to somebody. If they can’t tell you it’s about ${n}, move closer or put one more thing in the shot.</p>`,
  `<ul class="tm">${row(1,`They can’t tell what they’re looking at. You know it’s about ${n}, and they’ve had one second.`)}${row(Math.max(4,T*.18),'The opening promised something and you’ve gone back to explain it. Cut straight to the next thing that happens.')}${row(T*.5,'They’ve guessed the ending. Tell them something here that makes the guess look wrong.')}${row(T*.92,'You’ve said what the video meant. They already knew. End on the picture.')}</ul><p>These are the places to look first. Only your own retention graph can tell you which one it was.</p>`,
  `<h3>Instead of “follow for more”</h3><p>${G.end}</p><p>Film it as a second take while you’re still set up. It takes a minute, and you can choose between them once you’ve slept.</p>`,
  `<h3>Make it only if the first one earned it</h3><p>Film ${G.f}. Keep the opening shot, the length and the shape. Change what happens.</p><p>It’s earned at 7 days old, if it did at least twice your middle video or brought in more ${d.goal==='More subscribers'?'subscribers per million views than your usual':'of what you made it for than your usual'}. If it did neither, ${a} have told you something useful, and you can go and make something else.</p>`,
  `<ul class="tm wide"><li><b>24 hours</b><span>${M[0]}. Compare it with your other videos when they were 24 hours old, never with what they’ve got today.</span></li><li><b>7 days</b><span>${M[1]}, and views against your middle video.</span></li><li><b>7 days</b><span>${G.m}</span></li></ul><p>Under five videos, write the numbers down and don’t conclude anything. Under ten subscribers, treat every comparison as a hunch.</p>`]}
export function prompt(d0){const d=clean(d0),T=SECS[d.length]||30;return`I make short videos about ${d.n} for ${d.a}. I sound ${d.v}. This one is for ${d.platform||'YouTube Shorts'}, about ${T} seconds long. I’m filming with: ${(d.kit||'a phone, on my own').toLowerCase().replace(' my own',' my own')}. What I want from it: ${(d.goal||'more subscribers').toLowerCase()}.

Before you write anything, ask me for one thing that has really happened to me or in front of me that involves ${d.n}. Use what I tell you. Don’t make up events, quotes or figures.

Then give me:
1. Ten opening lines, 12 words or fewer. Each one starts in the middle of something. No questions, no “did you know”, no greeting.
2. Three ways to tell it in ${T} seconds, as a list of times and what’s on screen. Each one keeps something back until the last fifth.
3. The first frame, described so I could film it, clear to somebody watching with the sound off.
4. The three places a viewer is most likely to leave, with the second and the reason. Say these are guesses.
5. A different ending that doesn’t ask anyone to follow or subscribe.
6. A follow-up, and what the first video would have to do in 7 days to deserve it.
7. What to measure at 24 hours and at 7 days, given what I want from it.

Write it for ${d.a}. If a line would work for any other subject, throw it away and write another. Mark anything I need to check as true with CHECK. Finish by telling me which opening you’d film first and why.`}
