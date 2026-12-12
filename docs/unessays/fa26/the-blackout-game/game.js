
const ACTIONS={
 cut:{loud:true,dC:12,dA:22,dK:0},
 platform:{loud:true,dC:5,dA:10,dK:0},
 police:{loud:true,dC:10,dA:18,dK:0},
 ignore:{loud:false,dC:null,dA:-8,dK:0},
 flood:{loud:false,dC:null,dA:-4,dK:-18},
 distract:{loud:false,dC:-1,dA:-14,dK:0},
 target:{loud:false,dC:null,dA:0,dK:0},
 fake:{loud:false,dC:-2,dA:-5,dK:-10}
};
const START={C:40,A:55,K:80,day:0};
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function step(s,id,prev){
  const a=ACTIONS[id],f=(prev===id)?0.5:1;
  let dC=a.dC,dA=a.dA,dK=a.dK;
  const K2=clamp(s.K+Math.round(dK*f),0,80);
  if(id==='ignore')dC=s.A>=45?8:-2;
  if(id==='flood')dC=-(2+Math.round((80-K2)/6));
  if(id==='target')dC=s.A<45?-12:-2;
  if(id==='distract')dA=-(8+Math.round((80-K2)/4));
  let C=s.C+Math.round(dC*f), A=clamp(s.A+Math.round(dA*f),0,100);
  const drift=Math.round((A-40)/4);
  C=clamp(C+drift,0,100); A=clamp(A-4,0,100); const K=clamp(K2+3,0,80);
  return {C,A,K,day:s.day+1,drift,dC:C-s.C,dA:A-s.A,dK:K-s.K};
}


const INFO={
 cut:{name:'Cut the internet',pitch:'Shut it all down. If nobody can post, nobody can organize.',
  head:'The blackout backfires',
  game:()=> 'Offline, families cannot reach relatives, so they walk to the square. Reporters who lost their sources write about the blackout itself.',
  book:'Egypt, January 2011: the shutdown signaled how serious the protest was and pushed worried families into Tahrir Square. Journalists who lost their Twitter contacts wrote about it. Protesters even walked video clips to a house on the one internet provider still running. (pp. 226–228)'},
 platform:{name:'Block one platform',pitch:'Ban the app they use most. Leave everything else running.',
  head:'People find the workaround',
  game:()=> 'The ban becomes the story. Supporters of the protest share ways around it, and curiosity sends more people to look.',
  book:'Turkey, 2014: the prime minister said he would "eradicate Twitter." As a block, Tufekci notes it backfired, with more tweets and easy workarounds, though its real aim may have been to turn his own supporters against the medium. (pp. 241–244)'},
 police:{name:'Send in the riot police',pitch:'Clear the square with tear gas and batons.',
  head:'The images spread faster than the crowd',
  game:()=> 'Phones record everything. The footage travels faster than any statement from your ministry, and bystanders join.',
  book:'Tufekci notes that tear gas sometimes "rejuvenates" protesters’ spirits (p. 231), and that images of police force, like pepper spray at Occupy, can bring a movement together (p. 233).'},
 ignore:{name:'Wait it out',pitch:'Do nothing visible. Let them get bored.',
  head:(s)=>s.A>=45?'Waiting lets it grow':'Waiting works, slowly',
  game:(s)=>s.A>=45?'The world is still watching, so the crowd keeps growing. Silence only works once attention has faded.':'Attention has faded. With nothing to react to, people drift home.',
  book:'Hong Kong, 2014: authorities mostly watched from a distance, with "tactical patience and deliberate shunning of attention" (pp. 233–234). Tufekci also warns that ignoring a protest can let it become an avalanche (pp. 231–232).'},
 flood:{name:'Flood the zone',pitch:'Pump out rumors and competing claims until nobody can tell what is true.',
  head:'Nobody knows what to believe',
  game:()=> 'Every claim gets a counterclaim. People spend the day arguing about what is real instead of showing up. Each flood makes the next one stronger.',
  book:'Sweden’s NATO debate was flooded with false and alarming claims. Tufekci quotes the RAND term "firehose of falsehood," meant "to confuse and overwhelm." The goal is resignation, not belief. (pp. 238–240)'},
 distract:{name:'Change the subject',pitch:'Have thousands of accounts post about anything but the protest.',
  head:'Look behind you',
  game:(s)=>s.K<70?'With people already confused, the noise lands harder and attention slips away fast.':'Feeds fill with sports, celebrity gossip and cheerleading. The protest slides off the front page.',
  book:'China’s "50 Cent Party" does not argue with critics. It posts about unrelated topics at sensitive moments, like yelling "Look behind you" in the middle of a fight. (p. 237)'},
 target:{name:'Remove only the organizing posts',pitch:'Leave the criticism up. Delete posts that call people to a place and time.',
  head:(s)=>s.A<45?'The crowd stops growing':'People notice the deletions',
  game:(s)=>s.A<45?'Insults and complaints stay online, so nobody feels silenced. But posts that say "meet here at noon" vanish within hours.':'With the world watching, deletions get screenshotted and shared. The cuts barely help. This tactic works best once attention is low.',
  book:'In Harvard researchers’ study of Chinese censorship, scathing criticism of the government was not censored more. Posts with potential for collective action were. (pp. 234–236)'},
 fake:{name:'Call it fake',pitch:'Label the footage faked, foreign or old.',
  head:'Doubt spreads',
  game:()=> 'Some people stop trusting any video, including the real ones. Reporters spend their time verifying instead of reporting.',
  book:'Turkey, 2015–16: during curfews in the southeast, journalists were banned and every viral image was met with claims it was fake. Reporters struggled to verify what they saw. (pp. 244–246)'}
};
const ORDER=['cut','platform','police','ignore','flood','distract','target','fake'];
const $=id=>document.getElementById(id);
let S,prev,log,locked;
const sign=n=>(n>0?'+':'')+n;
function meters(){
  [['C','vC'],['A','vA'],['K','vK']].forEach(([k,v])=>{
    const max=k==='K'?80:100;
    $(v).textContent=S[k];
    $('m'+k).querySelector('.fill').style.width=(S[k]/max*100)+'%';
  });
  $('day').textContent=Math.min(locked?S.day:S.day+1,7)+' / 7';
}
function briefLine(){
  const c=S.C,a=S.A,k=S.K;
  let t=`<b>Day ${S.day+1}.</b> `;
  t+=c>=70?'The square is packed and spilling into side streets. ':c>=40?'A large crowd holds the square. ':c>20?'The crowd is thinning but still there. ':'Only a few hundred people remain. ';
  t+=a>=70?'Foreign cameras are everywhere. ':a>=40?'International media are watching. ':'Few outlets are still covering it. ';
  t+=k<50?'Nobody trusts what they read. ':'';
  t+='Choose one tactic.';
  return t;
}
function renderCards(){
  const ul=$('cards');ul.innerHTML='';ul.classList.remove('revealed');
  ORDER.forEach(id=>{
    const li=document.createElement('li');
    li.innerHTML=`<button class="card" type="button" data-id="${id}"><span class="tag ${ACTIONS[id].loud?'loud':'quiet'}">${ACTIONS[id].loud?'Loud':'Quiet'}</span><h3>${INFO[id].name}</h3><p>${INFO[id].pitch}</p></button>`;
    ul.appendChild(li);
  });
}
function start(){
  S={...START};prev=null;log=[];locked=false;
  $('end').hidden=true;$('result').hidden=true;$('play').hidden=false;$('hud-sec').hidden=false;
  renderCards();meters();$('brief').innerHTML=briefLine();
}
function pick(id){
  if(locked)return;locked=true;
  const before={...S},r=step(S,id,prev);
  const info=INFO[id];
  const head=typeof info.head==='function'?info.head(before):info.head;
  S={C:r.C,A:r.A,K:r.K,day:r.day};
  log.push({day:r.day,id,C:r.C});
  meters();
  const ul=$('cards');ul.classList.add('revealed');
  ul.querySelectorAll('.card').forEach(b=>{b.disabled=true;if(b.dataset.id===id)b.classList.add('picked');});
  const rep=prev===id?'<div class="note"><b>Repeated tactic</b>People expected it this time, so it had half the effect.</div>':'';
  const d=(l,n,badUp)=>`<span class="delta ${n>0&&badUp?'up':''}">${l} ${sign(n)}</span>`;
  const over=S.C>=100||S.day>=7;
  $('result').hidden=false;
  $('result').innerHTML=`<div class="slug">Day ${r.day} result</div><h2>${head}</h2>
   <div class="deltas">${d('Crowd',r.dC,true)}${d('Attention',r.dA,false)}${d('Clarity',r.dK,false)}</div>
   <div class="note"><b>In the game</b>${info.game(before)}</div>
   <div class="note book"><b>In the book</b>${info.book}</div>${rep}
   <button class="next" id="next" type="button">${over?'See how it ended':'Next day'}</button>`;
  $('next').addEventListener('click',()=>{over?finish():nextDay();});
  $('next').focus({preventScroll:true});
}
function nextDay(){locked=false;prev=log[log.length-1].id;$('result').hidden=true;renderCards();$('brief').innerHTML=briefLine();$('play').scrollIntoView({behavior:'smooth'});}
function finish(){
  const won=S.C<100&&S.C<=20;
  const loud=log.filter(l=>ACTIONS[l.id].loud).length;
  $('play').hidden=true;$('end').hidden=false;
  $('endSlug').textContent=won?'Mission accomplished':S.C>=100?'Regime change':'Not enough';
  $('endH').textContent=won?'The square is empty':S.C>=100?'The square is full':'The crowd stayed';
  $('endP').textContent=won
    ?`Crowd at ${S.C}. No tanks on the news and no famous blackout. You never had to hide that the protest happened. You made it harder to pay attention, to believe, or to gather.`
    :S.C>=100
    ?`Day ${S.day}: the crowd passed 100. ${loud} of your ${log.length} moves were loud, and each one handed the protest what it needed most: the world's attention.`
    :`Crowd at ${S.C} after seven days. The quiet tactics only work in the right order: lower attention first, then remove the organizing posts, and keep clarity low.`;
  $('log').innerHTML=log.map(l=>`<li><span class="d">Day ${l.day}</span><span>${INFO[l.id].name}</span><span class="t ${ACTIONS[l.id].loud?'loud':'quiet'}">${ACTIONS[l.id].loud?'Loud':'Quiet'} · crowd ${l.C}</span></li>`).join('');
  $('endMore').innerHTML=(won
    ?`<div class="quote">“Challengers need attention and authority to persuade people to mobilize, while those in power merely need to keep them from acting. Muddying the waters is often good enough for the powerful.”<span>Tufekci, p. 273</span></div>
       <p>That is the shift the book describes. Old censorship tried to stop information. Tufekci calls the new kind "denial of attention, focus, and credibility" (p. 228). Next time a protest floods your feed with noise, ask who benefits. Noise can have innocent causes too, so the question is a start, not a verdict.</p>`
    :`<div class="quote">“Attention, not information per se, is the most crucial resource.”<span>Tufekci, p. 227</span></div>
       <p>Loud tactics tell the world the protest matters. In the book, Mubarak’s shutdown did exactly that. Try again with moves that give the protest nothing to react to.</p>`);
  $('end').scrollIntoView({behavior:'smooth'});
}
$('cards').addEventListener('click',e=>{const b=e.target.closest('.card');if(b)pick(b.dataset.id);});
$('again').addEventListener('click',()=>{start();window.scrollTo({top:0,behavior:'smooth'});});
start();
