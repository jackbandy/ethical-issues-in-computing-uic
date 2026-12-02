
/* All state transitions happen on approval or navigation. Artwork and audio never touch the simulation. */
(() => {
  'use strict';
  const app = document.getElementById('app');
  const $ = id => document.getElementById(id);
  const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const icon = Glyph, prefix = 'byteos.ceo.v1.';
  const memory = new Map();
  let durable = true;
  let tallyFrame = 0;
  function read(key) {
    try {
      const raw = durable ? localStorage.getItem(prefix + key) : memory.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch { return null; }
  }
  function store(key, value) {
    const raw = JSON.stringify(value); memory.set(key,raw);
    try { if(durable)localStorage.setItem(prefix+key,raw); }
    catch { durable=false; }
  }
  try { localStorage.setItem(prefix+'probe','1');localStorage.removeItem(prefix+'probe'); } catch { durable=false; }
  const endingKeys=Object.keys(Story.endings);
  let collection={};
  const prior=read('collection');
  for(const key of endingKeys){
    const record=prior?.[key];
    if(record && typeof record.company==='string' && Engine.restore(record.company,record.ids,record.marketSeed??0)?.ending===key)collection[key]=record;
  }
  const compact=s=>({company:s.company,ids:s.history.map(h=>h.id),marketSeed:s.marketSeed});
  const money=n=>(n<0?'−$':'$')+Math.abs(n)+'M';
  const percent=n=>(n/10).toFixed(1)+'%';
  const dc=n=>(n<0?'−':'+')+'$'+Math.abs(n)+'M';
  const dm=n=>(n<0?'−':'+')+(Math.abs(n)/10).toFixed(1)+' pp';
  const lastOf=a=>a[a.length-1];
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const pages=['home','inbox','finance','product','archive'];
  let muted=read('muted')===true, screen='menu', view='office', tab='home', phase='ready', archiveTab='news';
  let run=null, saved=null, articleRun=null, archivist=false, currentGuide=null, nextGuide=null, watered=false, prop=null, dispose=null, focusTarget='', observed=false, readingHint=true;
  let seen = {finance:0,product:0,archive:0}, looking = false, lastReminder = 0, toastTimer = 0, toastFrame = 0;
  const reminders = {
    2: {app:'finance', text:'The latest market shares are in. See who’s leading.'},
    5: {app:'product', text:'Your new release is ready. See what your model can do.'},
    8: {app:'finance', text:'The market has moved again. Take a look at the standings.'},
    10: {app:'product', text:'Version 6.0 is live. Your release notes are ready.'}
  };
  const phases=['ready','news','approved','system','window'];
  function loadSaved(){
    const d=read('run');if(!d||d.v!==1||typeof d.company!=='string')return null;
    const s=Engine.restore(d.company,d.ids,d.marketSeed??1);if(!s)return null;
    let p=phases.includes(d.phase)?d.phase:'ready';
    if(s.ending&&!['approved','system','window'].includes(p))p='window';
    if(!s.ending)p=s.idx>0&&p==='news'?'news':'ready';
    const visits = {};
    for(const id of ['finance','product','archive']) visits[id] = Math.min(s.idx, Math.max(0, Number(d.seen?.[id])||0));
    return {looking:!!d.looking&&p!=='window'&&p!=='news',seen:visits,lastReminder:Number(d.lastReminder)||0,state:s,view:d.view==='desktop'?'desktop':'office',tab:pages.includes(d.tab)?d.tab:'home',phase:p,watered:!!d.watered,observed:!!d.observed,guide:endingKeys.includes(d.guide)?d.guide:null};
  }
  function save(){
    if(!run)return;
    store('run',{v:1,...compact(run),view,tab,phase,watered,observed,looking,seen:{...seen},lastReminder,guide:currentGuide});
    saved={state:run,view,tab,phase,watered,observed,looking,seen:{...seen},lastReminder,guide:currentGuide};
  }
  saved=loadSaved();
  function announce(text){$('announcer').textContent=text;}
  const radioLine=()=>muted?'The radio clicks off.':'The radio clicks on. A soft melody fills the office.';
  function soundUI(){
    $('sound').innerHTML=icon(muted?'mute':'volume',16)+'<span>Sound '+(muted?'off':'on')+'</span>';
    $('sound').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off');
    $('sound').setAttribute('aria-pressed',String(!muted));
    const radio=app.querySelector('[data-prop="radio"]');
    if(radio)radio.setAttribute('aria-pressed',String(!muted));
    if($('radio-caption'))$('radio-caption').textContent=radioLine();
  }
  function toggleSound(){muted=!muted;store('muted',muted);Sound.set(!muted);soundUI();if(!muted)Sound.fx('open');}
  $('sound').addEventListener('click',toggleSound);
  Sound.init(!muted);soundUI();
  $('fullscreen').innerHTML=icon('expand',16);
  function fullUI(){const on=!!document.fullscreenElement||document.body.classList.contains('presentation');$('fullscreen').setAttribute('aria-label',on?'Exit fullscreen':'Enter fullscreen');$('fullscreen').title=on?'Exit fullscreen':'Enter fullscreen';}
  $('fullscreen').addEventListener('click',async()=>{
    if(document.fullscreenElement){await document.exitFullscreen().catch(()=>{});}
    else if(document.body.classList.contains('presentation'))document.body.classList.remove('presentation');
    else {try{await document.documentElement.requestFullscreen();}catch{document.body.classList.add('presentation');}}
    fullUI();
  });
  document.addEventListener('fullscreenchange',fullUI);
  function button(action,label,g='',cls='sub-action',extra=''){
    return `<button type="button" class="${cls}" data-do="${action}" ${extra}>${g?icon(g,16):''}${label}</button>`;
  }
  const close=(action,label='Close window')=>button(action,'','x','tiny',`aria-label="${label}" title="${label}"`);
  function frame(content){return `<section class="screen-frame">${content}</section>`;}
  function menu(){
    const count=Object.keys(collection).length;
    const main=saved?button('continue','Continue <kbd>ENTER</kbd>','play','big-action'):button('new','New game <kbd>ENTER</kbd>','play','big-action');
    return frame(`<div class="cover"><span class="crt-mark" aria-hidden="true">&gt;<i></i></span><div class="cover-copy">
      <h1 class="game-title" aria-label="Yet Another AI CEO"><span>YET ANOTHER</span><b>AI CEO</b></h1>
      <div class="menu-actions">${main}${saved?button('new','New game','flag','sub-action resume-secondary'):''}
      <div class="menu-pair">${button('endings',`Endings <span class="tile-count">${count}/5</span>`,'trophy') }
      ${button('credits','Credits','file')}</div></div>
      <form id="secret-form" class="secret"><label class="keyline">${icon('key',15)}<input id="secret-code" aria-label="Secret Code" placeholder="Secret Code" autocomplete="off" autocapitalize="characters" spellcheck="false"></label><button type="submit" class="unlock">Unlock</button></form>
      <div class="code-feedback" id="code-feedback" role="status"></div>
      </div></div>`);
  }
  function doc(file,ico,body,wide=false,closeAction='menu'){
    return frame(`<div class="doc-stage"><section class="document${wide?' wide':''}"><div class="doc-top"><span>${icon(ico,16)}${file}</span>${close(closeAction,'Back to menu')}</div><div class="doc-body">${body}</div></section></div>`);
  }
  function setup(){
    return doc('incorporation.frm','file',`<span class="eyebrow">January 2026</span><h1 class="hd">Found your company</h1><p class="text">Investors are pouring billions into the next generation of intelligence. Every company promises to revolutionize everything. And now, you’re joining them.</p><p class="objective">${icon('flag',19)}<span>Become the leading AI company by 2036.</span></p><p class="text">Good luck. Humanity is counting on you. So are your investors.</p><form class="name-form" id="found-form"><label for="company" class="form-label">Company name</label><input class="name-input" id="company" name="company" maxlength="48" placeholder="Yet Another AI" autocomplete="off"><div class="error" id="name-error" role="status"></div><button class="big-action" type="submit">${icon('play',17)}Found company</button></form>`);
  }
  function confirmNew(){
    return doc('session.sav','disk',`<h1 class="hd">Start over?</h1><p class="text">Founding a new company will replace your unfinished run at <strong>${escape(saved?.state.company)}</strong>. Your discovered endings stay in the archive.</p><div class="actions">${button('setup','Start new game','flag','big-action') }${button('menu','Keep current run')}</div>`);
  }
  function credits(){
    return doc('credits.txt','file',`<div class="credits"><span class="eyebrow">Credits</span><h1 class="hd" style="margin:14px 0 19px">Yet Another AI CEO</h1>
      <p class="text">A short interactive story about the future of artificial intelligence.</p>
      <p class="text">Based on <em>Building Human-Centered Generative AI</em> by Tanmoy Hazra, Kushal Anjaria, Rahul Dixit and Nitesh Funde (Springer Nature Switzerland, 2026). <a href="https://doi.org/10.1007/978-3-032-21412-6" target="_blank" rel="noreferrer">Book details</a></p>
      <p class="text">The companies, events, finances and futures in this game are fictional. Parody names represent no actual company’s conduct. The simulation explores ideas about AI and human agency.</p>
      <div class="actions">${button('menu','Back to menu','back')}</div></div>`);
  }
  function endings(){
    const rows=endingKeys.map((id,i)=>{
      const r=collection[id], num=String(i+1).padStart(2,'0');
      return r?button('read-report',`<span><b>${escape(Story.endings[id].title)}</b><small>${escape(Story.endings[id].line)}</small></span><span class="row-index">${num}/05</span>`,'news','collection-row',`data-id="${id}"`)
       :`<div class="collection-row locked">${icon('lock',17)}<span>???<small>Undiscovered</small></span><span class="row-index">${num}/05</span></div>`;
    }).join('');
    return doc('futures.arc','trophy',`<span class="eyebrow">Ending archive</span><h1 class="hd">${Object.keys(collection).length} of 5 futures</h1>${rows}<div class="actions">${button('menu','Back to menu','back')}</div>`);
  }
  function guide(){
    const rows=endingKeys.map(id=>{
      let s=Engine.create('Your company');const steps=[];
      for(const pos of Story.routes[id]){const msg=Engine.decision(s);steps.push(`<li><b>${msg.date} · Option ${pos}</b>${escape(msg.options[pos-1].text)}</li>`);s=Engine.choose(s,pos,s.idx);}
      return `<details class="guide-route"><summary>${Story.endings[id].title}</summary><div style="padding:0 14px 10px"><p class="note">Final capital ${money(s.C)} · ${percent(s.M)} market share</p><div class="actions" style="margin-top:10px">${button('use-guide','Play with this walkthrough','play','sub-action',`data-id="${id}"`)}</div></div><ol>${steps.join('')}</ol></details>`;
    }).join('');
    return doc('walkthroughs.txt','key',`<span class="eyebrow">Access granted</span><h1 class="hd">Route walkthroughs</h1><p class="text">Each number refers to the first, second or third option in an email. Pick a route to see the exact choices, or bring its instructions into your office.</p>${rows}<p class="note">All five listed routes reach the twelfth email. Running out of capital earlier also leads to The Bubble.</p><div class="actions">${button('menu','Back to menu','back')}</div>`,true);
  }
  const props={
    mug:['The only thing scaling faster than AI is your caffeine dependency.','The lettering has worn off. Probably for the best.','“World’s Okayest CEO.” Still warm.'],
    plant:['The plant is growing.','A new leaf.','The leaves reach toward the window.'],
    photo:['Back when everything fit inside a garage.','Someone in that photo still owes you a folding chair.','Look at those optimistic faces.'],
    bookshelf:['How to Run a Startup. The bookmark is still in the preface.','Someone added a copy of How to Survive Your Startup.','The shelf is bowing under a decade of annual reports.'],
    cat:['The cat accepts your proposal to scratch its ears.','A full afternoon booked for a strategic nap.','Your only employee who refuses to adopt AI.']
  };
  const photoCaptions={together:'City desk · Market day on the tram line.',last:'City desk · The coordinated transit district.',obsolete:'City desk · The automated commercial district.',behind:'City desk · Rival platforms on the High Street.',bubble:'City desk · Construction at a standstill.'};
  const endViews={
    together:'A tram lets off a crowd near the street market. A cyclist stops to talk with the person fixing the ticket machine.',
    last:'Every vehicle stops at once. Signals across the district change together. The crossing empties on schedule.',
    bubble:'Rain runs down the glass. A crane hangs motionless above an unfinished data center. The buildings beyond it are dark.',
    obsolete:'Cargo keeps moving between the bright towers. Below, a queue stretches past shops with their shutters drawn.',
    behind:'The streets are busy. Across the skyline, the brightest signs bear the names of your rivals.'
  };
  function dateShown(){return (['news','approved'].includes(phase)||(phase==='system'&&run?.early))&&run?.idx?lastOf(run.history).date:run?.date;}
  function office(final=false){
    const when=final?'December 2036':dateShown();
    const hs=final?'':RoomArt.hotspots.map(h=>`<button type="button" class="hot" data-do="prop" data-prop="${h.id}" ${h.id==='radio'?'aria-pressed="'+String(!muted)+'"':''} aria-label="${escape(h.label)}" style="left:${h.x}%;top:${h.y}%;width:${h.w}%;height:${h.h}%"><span class="hot-label">${escape(h.label)}</span></button>`).join('');
    let speech='';
    if(prop){
      const age=run.idx<4?0:run.idx<8?1:2;
      const label=({window:'City window',bookshelf:'Bookshelf',plant:'Office plant',photo:'Founding photo',calendar:'Desk calendar',radio:'Radio',cat:'Office cat',mug:'Coffee mug'})[prop]||prop;
      const line=prop==='calendar'?when+'. Ten years can change a lot.':prop==='radio'?radioLine():props[prop]?.[age]||'The office quietly hums.';
      speech=`<span><b>${escape(label)}.</b> <span${prop==='radio'?' id="radio-caption"':''}>${escape(line)}</span></span>`;
    }else speech=readingHint?'Click the computer to check your email.':'The office is quiet. The monitor hums.';
    return frame(`<div class="runbar"><div class="where">${icon('home',16)}<span>${escape(run.company)} · Founder’s office · ${escape(when)}</span></div>${button('menu','Menu','grid','control')}</div>
      <div class="office-stage ${final?'reveal':''}"><div class="room-wrap"><canvas class="room-canvas" id="room" role="img" aria-label="${final?escape(endViews[run.ending]):'Pixel-art office with a computer, city window, plant, radio and desk objects.'}"></canvas>${hs}${final?'<span class="calendar-flip" aria-hidden="true">December 2036</span>':''}</div>
      <div class="office-caption"><div class="caption-text">${icon(final?'news':prop?'pointer':'mail',20)}${final?`<div><div class="rowmeta">December 2036 · Outside your window</div><p>${endViews[run.ending]}</p></div>`:speech}</div>
      ${final?button('report','Read the final edition','news','caption-action'):''}</div></div>`);
  }
  function lookout(){
    const update=lastOf(RoomArt.cityUpdates(run.history));
    const caption=update?.text||'People hurry past the café. Above the rooftops, three birds wheel around the old broadcast tower.';
    const goBack=view==='desktop'?'Back to inbox':'Back to office';
    return frame(`<div class="runbar"><div class="where">${icon('window',17)}<span>Office window · ${escape(dateShown())}</span></div></div>
      <div class="office-stage lookout"><div class="room-wrap"><canvas id="room" class="room-canvas" role="img" aria-label="${escape(caption)}"></canvas></div>
      <div class="office-caption"><div class="caption-text">${icon('window',20)}<p>${escape(caption)}</p></div>${button('leave-lookout',goBack,'back','caption-action')}</div></div>`);
  }
  function monogram(name){return Array.from(name.trim().split(/\s+/).map(x=>Array.from(x)[0]).join('').toUpperCase()).slice(0,2).join('');}
  function statStrip(){
    const h=lastOf(run.history), show=h&&['news','approved','system'].includes(phase);
    return `<div class="metric-strip"><div class="stat">${icon('cash',19)}<label>Capital</label><strong>${money(run.C)}</strong>${show?`<span class="delta">${dc(h.dc)}</span>`:''}</div>
      <div class="stat">${icon('chart',19)}<label>Market share</label><strong>${percent(run.M)}</strong>${show?`<span class="delta">${dm(h.dm)}</span>`:''}</div><span class="sdate">${escape(dateShown())}</span></div>`;
  }
  const apps = [
    {id:'inbox',label:'Inbox'}, {id:'finance',label:'Finance'},
    {id:'product',label:'Product'}, {id:'archive',label:'Archive'}
  ];
  function osWindow(title,g,content,cls=''){
    const info=apps.find(a=>a.id===tab);
    return `<section class="os-window app-${tab}"><div class="window-title"><span>${icon(g,17)}${info?.label||escape(title)}</span>${button('app-home','Home','grid','home-control','aria-label="Back to desktop home"')}</div><div class="window-body ${cls}">${content}</div></section>`;
  }
  function appUpdated(id){
    if(id==='inbox')return !observed||phase==='system'||phase==='approved';
    if(id==='product')return [1,2,3,5,7,8,9,10,11,12].some(slot=>slot<=run.idx&&slot>seen.product);
    return run.idx>seen[id];
  }
  function home(){
    const shortcuts=apps.map(a=>{
      const updated=appUpdated(a.id);
      return `<button type="button" data-do="app-${a.id}" class="shortcut app-${a.id}" aria-label="${a.label}${updated?', new activity':''}"><span class="shortcut-art" aria-hidden="true">${updated?'<i class="activity-dot"></i>':''}</span><span>${a.label}</span></button>`;
    }).join('');
    return `<div class="desktop-home"><nav class="launcher" aria-label="Desktop applications">${shortcuts}</nav><div class="wall-brand"><div class="wall-logo">${icon('chip',26)}</div><h1>${escape(run.company)}</h1><p>${Engine.slogan(run)}</p></div></div>`;
  }
  // Format only email text. Both plain fragments and matched names are escaped.
  function emailText(value){
    const text=String(value);
    const names=[...new Set([run.company,...Story.rivals.map(r=>r.name),'WhyAI','DeepPeek','Beta'])].sort((a,b)=>b.length-a.length);
    const quote=name=>Array.from(name,ch=>'\\^$.*+?()[]{}|'.includes(ch)?'\\'+ch:ch).join('');
    const pattern=new RegExp('(?<![\\p{L}\\p{N}_])(?:'+names.map(quote).join('|')+')(?![\\p{L}\\p{N}_])','gu');
    let html='', offset=0;
    for(const match of text.matchAll(pattern)){
      html+=escape(text.slice(offset,match.index))+'<strong class="company-mention">'+escape(match[0])+'</strong>';
      offset=match.index+match[0].length;
    }
    return html+escape(text.slice(offset));
  }
  function latestReceipt(){
    const h=lastOf(run.history);return `<div class="receipt">${icon('check',17)} Decision approved. <span class="delta-chip">${dc(h.dc)}</span><span class="delta-chip">${dm(h.dm)}</span></div>`;
  }
  function inbox(){
    if(phase==='system'){
      const early=run.early, sender=early?'Finance Operations':run.company+' System Administration';
      return osWindow('inbox.msg','mail',`<div class="system-message"><div class="mail-from"><div class="sender">${icon('terminal',21)}<div><span class="small-label">From</span><h2>${emailText(sender)}</h2></div></div><span class="rowmeta">${early?escape(lastOf(run.history).date):'December 2036'}</span></div>
      ${early?`<h2>${Story.suspension.headline}</h2><p class="text">${Story.suspension.body}</p>`:Story.lastMessage.map(x=>`<p class="text">${emailText(x)}</p>`).join('')}
      <button type="button" class="big-action next" data-do="to-window">${early?'Fast-forward to 2036':'Close'}</button></div>`);
    }
    if(phase==='approved'||phase==='news'){
      const h=lastOf(run.history);
      return osWindow('inbox.msg','mail',latestReceipt()+`<p class="text">${emailText(h.text)}</p>${phase==='approved'?button('end-transition','Continue','time','big-action next'):''}`);
    }
    const m=Engine.decision(run);
    return osWindow('inbox.msg','mail',`<div class="mail-from"><div class="sender">${icon('mail',21)}<div><span class="small-label">From</span><h2>${emailText(m.sender)}</h2></div></div><span class="rowmeta">${escape(m.date)}</span></div><p class="story-text">${emailText(m.body)}</p>
      ${currentGuide?`<div class="pinned">${icon('key',12)} Walkthrough · Choose option ${Story.routes[currentGuide][m.idx]} of 3.</div>`:''}
      <div class="choice-list">${m.options.map(o=>button('choose','<span>'+emailText(o.text)+'</span>','','choice',`data-slot="${m.idx}" data-option="${o.id}"`)).join('')}</div>`,'mail');
  }
  function newsPopup(){
    const item=lastOf(run.news);
    return `<dialog id="news-popup" class="news-popup" aria-labelledby="bulletin-head"><div class="wire-head">${icon('news',15)} News flash</div><article class="bulletin"><div class="paper-strip"><strong>The Daily Byte</strong><span>${escape(item.category)}</span></div><h2 id="bulletin-head">${escape(item.headline)}</h2><p>${escape(item.body)}</p></article><div class="popup-foot">${latestReceipt()}${button('next-mail','Next notification <span class="next-date">'+escape(run.date)+'</span>','mail','big-action next','aria-label="Next notification" autofocus')}</div></dialog>`;
  }
  function showReminder(){
    if(screen!=='game'||view!=='desktop'||tab!=='inbox'||phase!=='ready'||lastReminder>=run.idx)return;
    const change=RoomArt.cityUpdates(run.history).find(item=>item.at===run.idx);
    const r=reminders[run.idx];
    if(!change&&(!r||seen[r.app]>=run.idx-1))return;
    const name=change?'Outside your window':apps.find(a=>a.id===r.app).label;
    const text=change?change.title:r.text;
    const action=change?'look-outside':'app-'+r.app;
    const art=change?'<span class="window-symbol">'+icon('window',27)+'</span>':'<span class="shortcut-art" aria-hidden="true"></span>';
    const area=$('reminders');
    area.innerHTML=`<aside class="desktop-toast app-${change?'city':r.app}" aria-label="${name} update"><button type="button" class="toast-open" data-do="${action}">${art}<span><strong>${name}</strong><span>${escape(text)}</span>${change?'<b class="look-link">Look outside</b>':''}</span></button>${close('dismiss-reminder','Dismiss reminder')}<span class="toast-time" aria-hidden="true"></span></aside>`;
    lastReminder=run.idx;save();
    announce(name+'. '+text+(change?' Look outside.':''));
    const lifetime=change?14000:7000, start=performance.now(), line=area.querySelector('.toast-time');
    function updateLine(now){
      const left=Math.max(0,1-(now-start)/lifetime);
      line.style.transform='scaleX('+(reduce.matches?Math.ceil(left*7)/7:left)+')';
      if(left>0)toastFrame=requestAnimationFrame(updateLine);
    }
    toastFrame=requestAnimationFrame(updateLine);
    toastTimer=setTimeout(dismissReminder,lifetime);
  }
  function dismissReminder(){
    clearTimeout(toastTimer);cancelAnimationFrame(toastFrame);
    const area=$('reminders');
    if(area){
      if(area.contains(document.activeElement))app.focus({preventScroll:true});
      area.replaceChildren();
    }
  }
  function finance(){
    const rows=Engine.leaderboard(run);
    const previous=run.idx?Engine.leaderboard({...run,idx:run.idx-1,M:run.M-lastOf(run.history).dm}):[];
    function change(row){
      const prev=previous.find(r=>r.player===row.player&&r.name===row.name);
      if(!prev||!row.rank||prev.rank===row.rank)return '';
      const d=prev.rank-row.rank;
      return `<span class="rank-change ${d>0?'up':'down'}" aria-label="${d>0?'Up':'Down'} ${Math.abs(d)} places">${d>0?'▲':'▼'}${Math.abs(d)}</span>`;
    }
    return osWindow('finance.ledger','chart',`<span class="rowmeta">Market desk · ${escape(dateShown())}</span><h2 class="app-heading">Market standings</h2>${rows.map(row=>`<div class="market-row ${row.player?'your':''}"><span class="rank">${row.rank?'#'+row.rank:'—'}${change(row)}</span><span class="rivalname">${escape(row.name)}<small>${row.player?'Your company':row.aggregate?'Combined market':Story.rivals.find(r=>r.name===row.name).product}</small></span><span class="track"><span style="width:${row.share/6}%"></span></span><span class="pct">${percent(row.share)}</span></div>`).join('')}`);
  }
  function product(){
    const p=Engine.product(run);
    return osWindow('product.log','chip',`<span class="rowmeta">Release record</span><h2 class="app-heading">${escape(run.company)} v${p.version}</h2><ul class="product-list">${p.capabilities.map(x=>`<li>${icon('check',13)}${escape(x)}</li>`).join('')}</ul>`);
  }
  function archive(){
    let items;
    if(archiveTab==='choices')items=run.history.map(h=>({label:h.sender,date:h.date,body:h.body,extra:'Approved: '+h.text+' ('+dc(h.dc)+', '+dm(h.dm)+')'}));
    else if(archiveTab==='memos')items=Story.flavor.filter(f=>run.idx>=f.after).map(f=>({label:f.subject,date:f.sender+' · '+Story.decisions[f.after-1].date,body:f.body}));
    else items=run.news.map(n=>({label:n.headline,date:n.date+' · '+n.category,body:n.body}));
    const format=archiveTab==='news'?escape:emailText;
    const list=items.slice().reverse().map(i=>`<details class="entry"><summary><span class="rowmeta">${escape(i.date)}</span>${format(i.label)}</summary><p>${format(i.body)}</p>${i.extra?`<p>${format(i.extra)}</p>`:''}</details>`).join('');
    return osWindow('archive.dir','folder',`<h2 class="app-heading">Company archive</h2><div class="tabs">${[['news','News'],['choices','Decisions'],['memos','Office mail']].map(([id,label])=>button('archive-tab',label,'','control '+(archiveTab===id?'selected':''),`data-id="${id}" aria-pressed="${archiveTab===id}"`)).join('')}</div><div class="archive-body">${list||'<p class="quiet-text">Nothing filed here yet.</p>'}</div>`);
  }
  function desktop(){
    const content={home,inbox,finance,product,archive}[tab]();
    return frame(`<div class="desk-stage"><div class="desk-head"><div class="desk-company"><span class="company-logo">${escape(monogram(run.company))}</span><div class="company-text"><b>${escape(run.company)}</b><small>ByteOS Desktop</small></div></div>${statStrip()}${tab==='home'?button('office','Office','back','control leave-desktop','aria-label="Back to office"'):''}</div>
      <div id="reminders" class="reminder-area"></div><div class="workspace ${tab==='home'?'desktop-surface':''}">${content}</div>${phase==='news'?newsPopup():''}</div>`);
  }
  function reportPage(){
    const s=articleRun, r=Engine.report(s),played=endingKeys.indexOf(s.ending)+1;
    return frame(`<div class="paper-stage"><article class="paper"><header><div class="mast-paper">The Daily Byte</div><div class="record-info"><span>DECEMBER 2036</span><span>SPECIAL EDITION</span></div></header><h2>${escape(r.headline)}</h2><div class="paper-columns"><figure class="clipping"><canvas id="print-photo" aria-label="Newspaper photograph of the city in 2036" role="img"></canvas><figcaption>${photoCaptions[s.ending]}</figcaption></figure><div class="paper-copy">${r.paragraphs.map(x=>`<p>${escape(x)}</p>`).join('')}</div>
      </div><div class="paper-stats"><strong>${escape(r.metricsLabel)}</strong><span>${money(s.C)} capital</span><span>${percent(s.M)} share</span><span>#${r.rank} in market</span></div>
      <p class="ending-line">${escape(r.line)}</p><div class="ribbon">${icon(s.ending==='together'?'trophy':'news',16)}<span>Ending ${String(played).padStart(2,'0')}/05 · <strong>${r.title}</strong></span></div>
      ${r.status!=='Ending discovered'?`<p class="rowmeta" style="color:#465d44;margin-top:7px">${escape(r.status)}</p>`:''}
      <div class="actions">${archivist?button('endings','Ending archive','trophy'):button('new','Play again','play','big-action') }${button('menu','Main menu','grid')}</div></article></div>`);
  }
  function draw(focus=true){
    if(dispose){dispose();dispose=null;}clearTimeout(toastTimer);cancelAnimationFrame(toastFrame);cancelAnimationFrame(tallyFrame);
    const oldY=window.scrollY;
    const names={menu,setup,confirm:confirmNew,endings,credits,guide,report:reportPage};
    app.innerHTML=screen==='game'?(phase==='window'?office(true):looking?lookout():view==='office'?office():desktop()):names[screen]();
    document.body.dataset.screen=screen;
    if($('news-popup')){
      $('news-popup').showModal();
      $('news-popup').addEventListener('cancel',e=>{e.preventDefault();handle('next-mail');});
    }
    if(screen==='game' && $('room')){
      const final=phase==='window';
      dispose=RoomArt.mount($('room'),{year:Number((final?'December 2036':dateShown()).slice(-4)),idx:run.idx,cash:run.C,share:run.M,ending:final?run.ending:null,history:run.history,closeup:looking,reduced:reduce.matches,watered});
    }
    if(screen==='menu'){
      const cover=document.querySelector('.cover'), mark=cover.querySelector('.crt-mark');
      const positionMark=()=>{
        const w=cover.clientWidth,h=cover.clientHeight,mobile=window.matchMedia('(max-width:540px)').matches;
        const scale=mobile?h*.58/941:Math.max(w/1672,h/941);
        mark.style.left=((w-1672*scale)*(mobile?.7:.5)+1672*scale*.714)+'px';
        mark.style.top=((mobile?0:(h-941*scale)*.53)+941*scale*.483)+'px';
        mark.style.fontSize=Math.max(6,16*scale)+'px';
      };
      positionMark();const ro=new ResizeObserver(positionMark);ro.observe(cover);dispose=()=>ro.disconnect();
    }
    if(screen==='report' && $('print-photo')){
      dispose=RoomArt.mount($('print-photo'),{year:2036,idx:articleRun.idx,cash:articleRun.C,share:articleRun.M,ending:articleRun.ending,reduced:true});
    }
    if(screen==='game' && phase==='window' && !reduce.matches){
      const cell=document.querySelector('.calendar-flip');
      const from=Number(lastOf(run.history).date.slice(-4)), start=performance.now();
      function calendar(now){
        const progress=Math.min(1,(now-start)/850);
        cell.textContent=progress===1?'December 2036':String(Math.floor(from+(2036-from)*progress));
        if(progress<1)tallyFrame=requestAnimationFrame(calendar);
      }
      tallyFrame=requestAnimationFrame(calendar);
    }
    if(focus&&!$('news-popup')){
      const target=focusTarget&&document.querySelector(focusTarget);focusTarget='';
      (target||app).focus({preventScroll:true});
      if(oldY>100)window.scrollTo({top:0,behavior:'instant'});
    }
  }
  function navigate(s){
    if(screen==='menu'&&s!=='menu'){try{history.pushState({byteos:true},'','#session');}catch{}}
    screen=s;prop=null;announce('');
    if(s==='setup')focusTarget='#company';
    if(s==='menu'){nextGuide=null;Sound.scene('');}
    draw();
  }
  function found(name){
    const randomValue=new Uint32Array(1);
    if(window.crypto?.getRandomValues)window.crypto.getRandomValues(randomValue);
    else randomValue[0]=Math.random()*4294967296;
    run=Engine.create(name,randomValue[0]||1);
    seen={finance:0,product:0,archive:0}; looking=false;lastReminder=0;currentGuide=nextGuide;nextGuide=null;view='office';tab='home';phase='ready';watered=false;observed=false;readingHint=true;archivist=false;archiveTab='news';Sound.scene('');save();navigate('game');Sound.fx('mail');
  }
  function beginNew(){navigate(saved?'confirm':'setup');}
  function resume(){
    if(!saved)return;
    run=saved.state;({view,tab,phase,watered,observed,looking,seen,lastReminder}=saved);currentGuide=saved.guide;readingHint=!run.idx;archivist=false;
    if(phase==='window')Sound.scene(run.ending);
    navigate('game');
  }
  function terminal(){
    phase=run.early||run.ending==='last'?'system':'window';view=phase==='window'?'office':'desktop';tab='inbox';
    if(phase==='window')Sound.scene(run.ending);else Sound.fx('mail');save();draw();
  }
  function reveal(){
    phase='window';view='office';Sound.scene(run.ending);Sound.fx('open');save();draw();
  }
  function report(){
    if(!run?.ending)return;
    articleRun=run;archivist=false;collection[run.ending]=compact(run);store('collection',collection);store('run',null);saved=null;
    navigate('report');Sound.fx('unlock');
  }
  function choose(el){
    if(screen!=='game'||view!=='desktop'||tab!=='inbox'||phase!=='ready')return;
    const next=Engine.choose(run,Number(el.dataset.option),Number(el.dataset.slot));if(next===run)return;
    run=next;phase=run.ending?'approved':'news';observed=false;save();draw();const h=lastOf(run.history);
    if(!reduce.matches){
      const stats=[...document.querySelectorAll('.stat strong')];
      stats.forEach(el=>el.classList.add('metric-tick'));
      const start=performance.now();
      function tally(now){
        const f=1-Math.pow(1-Math.min(1,(now-start)/350),3);
        if(stats[0])stats[0].textContent=money(Math.round(run.C-h.dc*(1-f)));
        if(stats[1])stats[1].textContent=percent(Math.round(run.M-h.dm*(1-f)));
        if(f<1)tallyFrame=requestAnimationFrame(tally);
      }
      tallyFrame=requestAnimationFrame(tally);
    }
    announce('Decision approved. '+dc(h.dc)+' capital, '+dm(h.dm)+' market share.');Sound.fx(h.dc<0?'loss':'gain');
  }
  function openApp(id){if(!pages.includes(id))return;view='desktop';tab=id;prop=null;if(id==='inbox')observed=true;else if(id!=='home')seen[id]=run.idx;save();draw();Sound.fx('open');}
  function handle(action,el){
    switch(action){
      case 'menu':if(screen==='game')save();navigate('menu');break;
      case 'new':nextGuide=null;beginNew();break;
      case 'setup':case 'credits':case 'endings':navigate(action);break;
      case 'continue':resume();break;
      case 'use-guide':nextGuide=el.dataset.id;beginNew();break;
      case 'dismiss-reminder':dismissReminder();break;
      case 'look-outside':
        looking=true;prop=null;focusTarget='[data-do="leave-lookout"]';save();draw();break;
      case 'leave-lookout':
        looking=false;focusTarget=view==='office'?'[data-prop="window"]':'.choice';save();draw();break;
      case 'prop':{
        const p=el.dataset.prop;if(p==='window'){handle('look-outside');break;}if(p==='computer'){readingHint=false;openApp('home');break;}
        prop=(prop===p&&p!=='radio')?null:p;
        if(p==='radio')toggleSound();else if(p==='plant')watered=true;else if(p==='cat')Sound.fx('cat');
        save();focusTarget=`[data-prop="${p}"]`;draw();announce(document.querySelector('.caption-text')?.textContent||'');break;
      }
      case 'office':view='office';prop=null;save();draw();break;
      case 'choose':choose(el);break;
      case 'next-mail':
        if(phase!=='news')break;
        tab='inbox';
        phase='ready';observed=true;save();draw();Sound.fx('mail');announce('New notification from '+Engine.decision(run).sender);showReminder();break;
      case 'archive-tab':archiveTab=el.dataset.id;focusTarget=`[data-do="archive-tab"][data-id="${archiveTab}"]`;draw();break;
      case 'end-transition':if(phase==='approved')terminal();break;
      case 'to-window':if(phase==='system')reveal();break;
      case 'report':report();break;
      case 'read-report':{
        const r=collection[el.dataset.id];if(!r)break;articleRun=Engine.restore(r.company,r.ids,r.marketSeed??0);archivist=true;Sound.scene(articleRun.ending);navigate('report');break;
      }
      default:if(action.startsWith('app-'))openApp(action.slice(4));
    }
  }
  app.addEventListener('click',e=>{const el=e.target.closest('[data-do]');if(el&&!el.disabled&&app.contains(el)){if(!['choose','prop','next-mail'].includes(el.dataset.do))Sound.fx('click');handle(el.dataset.do,el);}});
  app.addEventListener('submit',e=>{
    e.preventDefault();
    if(e.target.id==='secret-form'){
      if($('secret-code').value.trim().toUpperCase()==='HCAI'){Sound.fx('unlock');navigate('guide');}
      else {$('code-feedback').textContent='Invalid code.';$('secret-code').focus();}
    }else if(e.target.id==='found-form'){
      const name=$('company').value;
      if(Array.from(name.trim()).length>24){$('name-error').textContent='Use up to 24 characters.';$('company').focus();return;}
      found(name);
    }
  });
  function back(){
    if(screen==='game'){
      if(looking){handle('leave-lookout');return;}
      if(phase==='window'){save();navigate('menu');return;}
      if(view==='desktop'){
        if(phase==='news'){handle('next-mail');return;}
        if(tab!=='home'){openApp('home');return;}
        handle('office');return;
      }
      if(prop){prop=null;draw();return;}save();
    }
    if(screen==='report'&&archivist){navigate('endings');return;}
    if(screen!=='menu')navigate('menu');
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();back();return;}
    if(e.key==='Enter'&&screen==='menu'&&(document.activeElement===document.body||document.activeElement===app)){
      e.preventDefault();if(saved)resume();else beginNew();
    }
  });
  window.addEventListener('popstate',()=>{if(screen==='game')save();if(screen!=='menu')navigate('menu');});
  reduce.addEventListener?.('change',()=>{if(screen==='game'&&$('room'))draw(false);});
  draw(false);
})();

