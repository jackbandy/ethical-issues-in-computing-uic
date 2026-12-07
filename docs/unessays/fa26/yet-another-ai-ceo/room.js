/* The office is drawn at its native pixel resolution. Each run builds its own
   scenery, so the skyline is stable when the player leaves the desk and returns. */
(() => {
  'use strict';
  const W = 640, H = 360, CW = 458, CH = 204;
  const spot = (id, label, x, y, w, h) => ({id,label,x:x/W*100,y:y/H*100,w:w/W*100,h:h/H*100});
  const hotspots = [
    spot('window','Look through the window',111,28,435,98),
    spot('bookshelf','Browse the bookshelf',2,64,81,67),
    spot('plant','Water the plant',30,145,86,98),
    spot('photo','Look at the founding photo',144,189,46,42),
    spot('calendar','Check the calendar',580,74,43,59),
    spot('radio','Tune the radio',486,192,67,44),
    spot('cat','Pet the office cat',498,245,86,44),
    spot('mug','Pick up the coffee mug',421,238,45,39),
    spot('computer','Open the computer',247,135,157,125)
  ];
  // These three streets recur across a run. The same history lookup drives their
  // buildings, the activity outside them and the observations available at the sill.
  const cityChanges = [
    {at:3, choices:[
      ['quay-chutes', 'Parcel chutes open on West Quay', 'On the left, parcels run from the blue sorting shed straight to the loading dock. A clerk checks the receipts after the carts leave.'],
      ['quay-inspection', 'West Quay opens an inspection booth', 'On the left, a parcel waits beneath the amber gantry. A worker in the glass booth checks it before the barrier lifts.'],
      ['quay-lanes', 'Two lanes open on West Quay', 'On the left, the parcel shed has two doors. One sends crates straight through. The other routes them past a waiting inspector.']
    ]},
    {at:7, choices:[
      ['mills-freight', 'The mills add an automatic freight lift', 'At the center of the skyline, a yellow freight cage moves between the mill floors. The arrivals board counts each finished order.'],
      ['mills-training', 'The mills open an evening training room', 'In the middle, desks glow beneath the sawtooth roof. A trainer moves from one workbench to the next as the evening shift learns the new tools.'],
      ['mills-tenants', 'Three workshops share the old mills', 'In the middle, glass bridges link three different workshops. One tenant has installed a packing belt. Another still works at benches by the windows.']
    ]},
    {at:11, choices:[
      ['junction-dispatch', 'Central dispatch takes over the east junction', 'On the right, one mast links the signals over the crossing. The lights turn together, and pairs of buses pass beneath them.'],
      ['junction-cabin', 'Operators take the east signal cabin', 'On the right, an operator watches the striped crossing from a glass cabin. A bus waits at the stop line while people cross.'],
      ['junction-agencies', 'Two agencies share the east junction', 'On the right, the grid station and tram office exchange updates along a suspended cable. Each building keeps its own signal board.']
    ]}
  ];
  function choiceAt(history, at) {
    const entry = Array.isArray(history) ? history[at-1] : null;
    const id = typeof entry === 'number' ? entry : entry?.id ?? entry?.optionId;
    return Number.isInteger(id) && id >= 1 && id <= 3 ? id : 0;
  }
  function cityUpdates(history) {
    const updates = [];
    for (const {at, choices} of cityChanges) {
      const selected = choiceAt(history, at);
      if (!selected) continue;
      const [id, title, text] = choices[selected-1];
      updates.push({id, title, text, at});
    }
    return updates;
  }
  const glyphs = {
    A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',
    E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',
    I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',
    M:'101111111101101',N:'101111111111101',O:'010101101101010',P:'110101110100100',
    Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',
    U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',
    Y:'101101010010010',Z:'111001010100111','0':'111101101101111','1':'010110010010111',
    '2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110',
    '6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110',
    '-':'000000111000000','.':'000000000000010','/':'001001010100100',' ':'000000000000000'
  };
  function rng(seed) {
    return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  }
  function mix(a,b,t) {
    const color = s => [1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
    const aa=color(a), bb=color(b);
    return '#'+aa.map((v,i)=>Math.round(v+(bb[i]-v)*t).toString(16).padStart(2,'0')).join('');
  }
  function surface(w,h) {
    const canvas=document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    const ctx=canvas.getContext('2d');
    ctx.imageSmoothingEnabled=false;
    return {canvas,ctx,p:pen(ctx)};
  }
  function pen(ctx) {
    const r=(x,y,w,h,c)=>{if(w<=0||h<=0)return;ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
    const poly=(pts,c)=>{
      let min = Math.min(...pts.map(a=>a[1])), max = Math.max(...pts.map(a=>a[1]));
      ctx.fillStyle=c;
      for(let y=Math.ceil(min);y<max;y++){
        const hit=[];
        for(let i=0,j=pts.length-1;i<pts.length;j=i++){
          let [ax,ay]=pts[j],[bx,by]=pts[i];
          if ((ay<=y+.5 && by>y+.5)||(by<=y+.5&&ay>y+.5))
            hit.push(ax+(y+.5-ay)*(bx-ax)/(by-ay));
        }
        hit.sort((a,b)=>a-b);
        for(let i=0;i+1<hit.length;i+=2)ctx.fillRect(Math.round(hit[i]),y,Math.round(hit[i+1])-Math.round(hit[i]),1);
      }
    };
    const line=(x,y,ex,ey,c,w=1)=>{
      x=Math.round(x);y=Math.round(y);ex=Math.round(ex);ey=Math.round(ey);
      const dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1;
      let e=dx+dy; for(;;){r(x,y,w,w,c);if(x===ex&&y===ey)break;const f=2*e;if(f>=dy){e+=dy;x+=sx;}if(f<=dx){e+=dx;y+=sy;}}
    };
    const ellipse=(x,y,rx,ry,c)=>{
      for(let j=-ry;j<=ry;j++){let hw=Math.round(rx*Math.sqrt(1-(j/ry)**2));r(x-hw,y+j,2*hw+1,1,c);}
    };
    const txt=(x,y,str,c,scale=1)=>{
      Array.from(String(str).toUpperCase()).forEach((ch,i)=>{
        let g=glyphs[ch]??glyphs[' '];
        for(let k=0;k<15;k++)if(g[k]==='1')r(x+i*4*scale+(k%3)*scale,y+Math.floor(k/3)*scale,scale,scale,c);
      });
    };
    return {r,poly,line,ellipse,txt};
  }
  const cityPalettes = {
    ordinary:['#534e79','#c7839c','#f1b18b','#ffde9f','#bb899d','#927a91','#6c617d','#4c4c66','#35394e','#282c40'],
    together:['#666c96','#aa92af','#edb898','#ffdfa7','#c5a6a7','#8b849b','#616b82','#465c69','#32484c','#283c40'],
    obsolete:['#484a6d','#997d92','#d89c87','#ecc08e','#a9919a','#7d7c93','#5f657e','#464c67','#363b50','#282f3a'],
    bubble:['#484d63','#697283','#979194','#b7a59c','#909099','#747a88','#5b6575','#454e62','#343d4c','#25313e'],
    last:['#364862','#5f7a93','#94a5ab','#c2c1ad','#8192a1','#627d90','#4a647d','#3b526c','#2d4159','#263747'],
    behind:['#59557b','#aa839e','#e5b092','#f9cd98','#bea0a8','#8c8197','#65677f','#4b536c','#343d52','#293544']
  };
  function drawSky(p, pal, end) {
    const {r,ellipse,line,poly}=p;
    const rand=rng(43217);
    const half=67;
    for(let y=0;y<155;y++){
      const idx=y<half?0:1, t=y<half?y/half:Math.min(1,(y-half)/58);
      r(0,y,CW,1,mix(pal[idx],pal[idx+1],Math.floor(t*25)/25));
    }
    r(0,155,CW,49,pal[2]);
    if(end!=='bubble'){
      // The setting sun catches the roofs below the high cloud deck.
      ellipse(307,62,32,32,'rgba(255,201,144,.065)');
      ellipse(307,62,27,27,'rgba(255,221,155,.08)');
      for(let j=-23;j<=23;j++){
        const w=Math.round(23*Math.sqrt(1-(j/23)**2)); const c=mix('#ffe8b7',pal[3],(j+23)/46);
        if(j>7 && (j===10 || j===15 || j===20))continue;
        r(307-w,62+j,w*2,1,c);
      }
    }
    function cloud(x,y,w,h,light) {
      const col=mix(pal[0],pal[1],light?.67:.38);
      const lower=mix(pal[1],pal[3],light?.60:.28);
      let xx=x, yy=y+h*.4;
      while(xx<x+w){
        let a=Math.min(w-(xx-x),5+Math.floor(rand()*17));
        let center=(xx-x)/w;
        let top=y+Math.floor(Math.abs(.46-center)*h*1.35+rand()*h*.28);
        let base=Math.round(yy+h*.39+rand()*h*.13);
        r(xx,top,a,base-top,col);r(xx,base-2,a,2,lower);xx+=a;
      }
      r(x-w*.08,y+h*.79,w*.40,1,lower);r(x+w*.51,y+h*.91,w*.58,2,lower);
    }
    cloud(-32,2,161,17,false);cloud(16,23,95,9,true);cloud(85,10,105,8,false);
    cloud(179,19,136,13,false);cloud(256,30,60,6,true);cloud(343,4,138,15,false);
    cloud(1,58,81,8,true);cloud(135,52,111,9,true);cloud(306,66,58,5,true);
    cloud(365,43,113,8,true);
    for(const [cx,cy,cw] of [[3,73,56],[74,68,33],[182,61,55],[287,83,44],[354,69,84],[329,76,27]]){
      r(cx,cy,cw,1,mix(pal[1],pal[3],.48));r(cx+9,cy-1,Math.floor(cw*.64),1,mix(pal[1],pal[3],.38));
    }
    for(let i=0;i<62;i++){
      let x=rand()*CW,y=31+rand()*76;
      if(i%4===0)r(x,y,2+rand()*10,1,mix(pal[1],pal[2],.48));
      else if(y<50&&i%3===0)r(x,y,1,1,'#efc2b1');
    }
    // A low coastal ridge gives the towers a horizon behind their foundations.
    const ridge=[[0,144],[0,119],[24,113],[47,115],[67,107],[93,110],[118,101],[145,108],[182,99],[213,105],[249,95],[293,104],[327,98],[361,104],[394,96],[421,99],[458,86],[458,144]];
    poly(ridge,pal[4]);
    for(let i=0;i<15;i++){let x=rand()*CW;line(x,112+rand()*3,x+11,109+rand()*3,mix(pal[4],pal[2],.34));}
  }
  function building(p,x,ground,w,h,base,face,rim,windowLit,wear,n) {
    const {r,line}=p,top=ground-h;
    const fl=Math.max(3,Math.floor(w*.22));
    const roofKind=n%7;
    r(x,top,w,h,base);r(x+w-fl,top+3,fl,h-3,face);r(x,top,w-fl,1,rim);
    if(roofKind===0||roofKind===2){r(x+3,top-3,w*.49,3,base);r(x+4,top-3,w*.44,1,rim);}
    if(roofKind===1){r(x+3,top-5,w-8,5,base);r(x+7,top-8,w*.34,4,base);}
    if(roofKind===3||roofKind===1){r(x+Math.floor(w*.49),top-12,1,13,rim);r(x+Math.floor(w*.49)+1,top-10,1,11,face);}
    if(roofKind===4)r(x+3,top-4,5,4,face);
    if(w<10)return;
    const random=rng(n*811+174);
    const bands = n%4===0, cStep=w>25?6:4, yStep=bands?7:6;
    if(bands){
      for(let y=top+6;y<ground-2;y+=yStep){
        r(x+1,y,w-fl-1,2,face);
        if(random()>.45)r(x+2,y,w*.32,1,rim);
      }
    }
    for(let y=top+5;y<ground-2;y+=yStep){
      for(let i=3;i<w-fl-1;i+=cStep) {
        let v=random();
        if(v<(wear?.10:.25))r(x+i,y,cStep>4?3:2,2,windowLit);
        else if(v<.65)r(x+i,y,2,2,rim);
      }
    }
    if(w>26){for(let yy=top+7;yy<ground;yy+=8)r(x+w-fl+2,yy,2,2,rim);}
    if(n%4===3)line(x+2,top+2,x+2,ground-1,rim);
  }
  function crane(p,x,y,h,col,edge) {
    const {r,line}=p; r(x,y-h,2,h,col);r(x+5,y-h,1,h,col);
    for(let yy=y-h;yy<y-4;yy+=7){line(x+1,yy,x+5,yy+5,col);line(x+5,yy+5,x+1,yy+7,col);}
    r(x-11,y-h-1,46,2,edge);r(x-13,y-h+1,7,3,col);
    line(x+2,y-h-8,x+34,y-h-1,col);line(x+2,y-h-8,x-10,y-h-1,col);r(x+29,y-h,1,18,col);
    r(x+28,y-h+17,3,2,col);
  }
  function tree(p,x,y,scale=1) {
    const {r,ellipse}=p;
    r(x,y-10*scale,2*scale,11*scale,'#554951');
    ellipse(x,y-10*scale,5*scale,4*scale,'#3f5c5b');
    ellipse(x+2*scale,y-12*scale,4*scale,4*scale,'#687d65');
    r(x-2*scale,y-14*scale,4*scale,scale,'#a0a77b');
  }
  function shop(p,x,y,w,sign,colors,closed=false){
    const {r,txt,line}=p;
    r(x,y,w,23,colors[0]);r(x,y,w,2,colors[1]);r(x+2,y+4,w-4,6,colors[1]);
    if(sign)txt(x+4,y+4,sign.slice(0,Math.floor((w-5)/4)),colors[2]);
    for(let ix=3;ix<w-5;ix+=11){
      r(x+ix,y+12,8,10,'#35394a');r(x+ix+1,y+13,6,8,closed?'#73717d':colors[2]);
      if(closed){for(let a=14;a<22;a+=2)r(x+ix+1,y+a,6,1,'#454856');}
      else{line(x+ix+2,y+16,x+ix+4,y+14,'#f6ce93');r(x+ix+4,y+15,1,6,'#67626a');}
    }
  }
  function billboard(p,x,y,w,text,back,ink){
    const {r,txt}=p;
    r(x+4,y+11,2,12,'#34384a');r(x+w-6,y+11,2,12,'#34384a');
    r(x,y,w,12,'#383a4c');r(x+1,y+1,w-2,9,back);r(x+2,y+2,w-4,1,ink);
    txt(x+Math.max(3,Math.floor((w-text.length*4)/2)),y+4,text,ink);
  }
  function parcel(p,x,y,size=5) {
    const {r}=p;
    r(x,y,size+1,size,'#8f6d58');r(x,y,size-1,size-1,'#d6a477');
    r(x+Math.floor(size/2),y,1,size-1,'#f1cc91');r(x,y+size-1,size+1,1,'#685651');
  }
  function streetSign(p,x,y,label,back,ink) {
    const width=label.length*4+5;
    p.r(x,y,width,9,'#3e424e');p.r(x+1,y+1,width-2,7,back);
    p.txt(x+3,y+2,label,ink);
  }
  function quay(p,choice) {
    const {r,poly,line}=p;
    if(choice===1) {
      // A cantilevered sorting shed and an exposed series of rollers.
      poly([[14,133],[21,112],[63,112],[72,121],[72,176],[14,176]],'#597379');
      poly([[13,132],[20,110],[63,110],[74,118],[72,121],[59,116],[22,116],[17,133]],'#849b90');
      r(19,134,50,36,'#435f67');r(21,137,12,29,'#344b56');
      for(let x=38;x<68;x+=9){r(x,136,6,17,'#738f89');r(x,138,2,13,'#a0b1a0');}
      streetSign(p,21,120,'DISPATCH','#496a6b','#efdb9f');
      poly([[32,151],[39,147],[88,161],[100,160],[100,165],[87,167],[37,154],[32,155]],'#ba9972');
      line(39,152,88,165,'#5f615f',2);
      for(let x=42;x<89;x+=6)r(x,153+Math.floor((x-42)/4),2,2,'#dec28c');
      for(const x of [51,71,94]){r(x,164,2,12,'#526166');line(x,174,x+6,166,'#727c76');}
      r(15,172,88,4,'#6c7172');r(17,170,85,2,'#b3afa0');
      r(83,151,18,2,'#e1ac78');r(85,153,2,8,'#675e5d');r(98,153,2,8,'#675e5d');
      r(90,154,6,4,'#c2ad87');
    } else if(choice===2) {
      // A clock-shaped inspection light dominates a manned checkpoint.
      r(15,170,86,6,'#737377');r(15,169,86,2,'#bbac95');
      for(const x of [23,86]){r(x,124,5,47,'#a47f65');r(x,124,1,47,'#e0bd8c');}
      r(19,120,75,6,'#ac8266');r(18,120,78,2,'#e6bd87');
      line(25,125,35,132,'#986d5d',2);line(86,125,76,132,'#986d5d',2);
      p.ellipse(56,112,11,11,'#555b5e');p.ellipse(56,112,9,9,'#d3a069');
      p.ellipse(56,112,6,6,'#efd299');line(56,108,56,113,'#786955');line(56,112,60,114,'#786955');
      streetSign(p,30,127,'INSPECTION','#655e5c','#ffdfa1');
      r(59,142,28,27,'#8c8275');r(57,140,32,3,'#cfad83');
      r(61,145,23,14,'#526d73');r(63,147,18,9,'#a1b3aa');r(70,145,2,13,'#687b78');
      r(62,161,22,2,'#a79e86');r(28,156,28,5,'#515862');r(30,155,23,2,'#beae8a');
      for(let x=29;x<55;x+=6)r(x,157,2,2,'#949f90');
      parcel(p,39,148,7);person(p,78,156,2,false);
    } else if(choice===3) {
      // An unmistakable fork and two differently equipped loading doors.
      poly([[13,143],[13,134],[32,119],[50,134],[70,113],[94,132],[94,175],[14,175]],'#81796e');
      poly([[12,134],[32,116],[53,133],[49,136],[32,123],[16,137]],'#c19b7a');
      poly([[48,133],[70,111],[98,132],[94,135],[70,118],[53,137]],'#82a398');
      r(21,140,27,31,'#6c6965');r(58,138,27,33,'#4b666c');r(24,150,20,20,'#494f5c');
      r(62,148,20,22,'#334c56');r(65,151,12,11,'#6a8c88');
      streetSign(p,21,138,'AUTO','#726656','#ffdfa8');streetSign(p,54,136,'REVIEW','#52696a','#d9e9c3');
      poly([[49,172],[34,158],[37,156],[52,168],[66,156],[70,158],[55,174]],'#cda277');
      r(50,170,5,6,'#edc78e');r(17,174,80,3,'#958a7c');
      person(p,78,166,4,false);r(73,165,12,2,'#a59379');
    }
  }
  function mills(p,choice) {
    const {r,poly,line}=p;
    if(choice===1) {
      // A freight tower. The lift cage moves in the exposed shaft at its right.
      poly([[202,169],[202,83],[210,77],[210,68],[248,68],[258,77],[258,166]],'#5b6c76');
      r(208,81,42,84,'#697d83');r(208,80,43,2,'#bdd0b0');r(215,69,28,3,'#97a393');
      for(let y=85;y<156;y+=11){
        r(207,y,41,4,'#3f5864');r(210,y+1,12,1,'#adc8ac');r(229,y+1,16,1,'#839f96');
      }
      r(253,86,17,83,'#394d59');
      for(const x of [251,269]){r(x,72,3,97,'#b79775');r(x,72,1,97,'#e2be8a');}
      line(251,73,270,72,'#c4a277',3);r(254,69,12,3,'#9e967e');
      for(let y=86;y<164;y+=12)line(267,y,254,y+10,'#6e7a78');
      streetSign(p,204,93,'COMPLETED','#4b666a','#f1d89b');
      r(199,151,54,17,'#57676c');r(199,151,54,2,'#a6aa95');
      for(let x=203;x<249;x+=12){r(x,156,9,10,'#3e505a');r(x,157,8,2,'#91998b');}
    } else if(choice===2) {
      // Warm evening workbenches and a sawtooth daylight roof at the old mill.
      r(193,101,94,65,'#876d66');
      for(let x=191;x<283;x+=23){
        poly([[x,103],[x+20,81],[x+23,81],[x+23,104]],'#a18471');
        poly([[x+3,100],[x+18,84],[x+19,100]],'#acc0b0');
        line(x+2,99,x+18,84,'#e1cba4',2);r(x+21,82,2,21,'#5b6466');
      }
      r(193,103,95,3,'#c2a78b');streetSign(p,208,108,'EVENING LAB','#715b5b','#ffe5aa');
      for(let x=198;x<285;x+=17){
        r(x,120,13,26,'#504f56');r(x+1,122,11,21,'#cfaa7f');
        r(x+1,125,10,2,'#e9c896');r(x+8,128,2,7,'#dabb90');
        r(x+1,139,11,2,'#78665f');r(x+7,135,3,4,'#858574');
      }
      r(192,149,96,4,'#ab8b76');
      for(let x=198;x<282;x+=20){r(x,156,13,10,'#62636a');r(x+2,157,9,6,'#a49a85');}
      r(283,91,6,10,'#796362');r(282,88,8,4,'#ae8c76');
    } else if(choice===3) {
      // Three tenants share infrastructure, with distinct rooflines and interiors.
      r(194,97,23,70,'#887f75');poly([[192,98],[204,86],[219,98]],'#c49e7e');
      for(let y=107;y<160;y+=11){r(197,y,16,5,'#615f65');r(198,y+1,9,2,'#d3b18a');}
      r(228,79,26,88,'#718890');r(231,74,20,5,'#8a9f9e');r(235,70,12,4,'#b0bba6');
      for(let y=86;y<158;y+=8){r(230,y,22,4,'#506d78');r(231,y+1,14,1,'#b6c6b0');}
      r(266,108,23,60,'#927978');r(263,106,29,3,'#b49883');r(271,102,16,4,'#806b70');
      for(let y=114;y<157;y+=9){r(269,y,7,4,'#d8af86');r(278,y,7,4,'#676878');}
      for(const [x,y] of [[215,124],[253,138]]){
        r(x,y,15,8,'#6b8385');r(x,y,15,1,'#d1c6a1');r(x,y+7,15,2,'#465961');
        for(let a=3;a<15;a+=4)r(x+a,y+1,1,6,'#9dab9d');
      }
      streetSign(p,195,98,'01','#726557','#f1d29f');streetSign(p,232,80,'02','#546d72','#d7e1bd');
      streetSign(p,273,109,'03','#735f64','#f0c3a2');
    }
  }
  function junction(p,choice) {
    const {r,line,poly,ellipse}=p;
    if(choice===1) {
      // A single broadcast mast supplies all the signal gantries below it.
      poly([[385,151],[393,104],[398,84],[402,84],[407,106],[416,151]],'#64818a');
      r(398,70,3,61,'#d6bb91');
      for(let i=0;i<4;i++){r(394-i*2,87+i*12,12+i*4,2,'#c4bea0');}
      for(let y=100;y<137;y+=9){line(395,y,403,y+8,'#a8b6a6');line(403,y,395,y+8,'#a8b6a6');}
      ellipse(399,77,8,4,'#79999d');r(393,76,13,1,'#cee2c1');r(397,67,5,3,'#f1c58b');
      r(366,140,73,32,'#596f78');r(364,139,77,3,'#9faaa0');
      streetSign(p,381,146,'DISPATCH','#4e656d','#d8e7bb');
      r(355,160,95,3,'#8b9690');r(356,162,2,16,'#5f6c71');r(447,162,2,16,'#5f6c71');
      for(const x of [367,399,431]){r(x,162,6,9,'#3e4c58');r(x+2,165,2,3,'#b3d2a3');}
    } else if(choice===2) {
      // A staffed control cabin on stilts, a striped crossing and a road gate.
      r(383,134,44,6,'#826b64');
      for(const x of [386,419]){r(x,140,4,31,'#7a6966');line(x,162,x+4,150,'#ae937c');}
      poly([[374,123],[381,110],[419,106],[436,117],[435,121],[380,127]],'#8ba497');
      line(381,111,419,107,'#c8c9a9',2);r(381,123,46,22,'#bf9b7f');
      r(384,124,39,12,'#637e82');r(386,126,34,8,'#bccbb1');
      for(let x=391;x<423;x+=10)r(x,124,2,12,'#7e8178');
      person(p,413,134,2,false);r(385,135,39,2,'#e2bb94');
      streetSign(p,383,143,'CONTROL','#6f605d','#ffe0a5');
      line(421,171,433,148,'#b3a18b',2);for(let y=151;y<170;y+=4)r(431-(y-151)/2,y,4,1,'#9e897b');
      for(let x=374;x<=402;x+=6)poly([[x,183],[x+3,183],[x-3,195],[x-6,195]],'#c0b6a4');
      r(361,167,4,11,'#88877c');ellipse(363,166,4,4,'#c39475');
    } else if(choice===3) {
      // Grid and transit keep separate local boards, connected by a high data cable.
      r(357,131,35,42,'#947e6a');r(354,128,41,4,'#c5a47e');
      poly([[358,127],[366,113],[381,112],[389,127]],'#748b88');
      for(let x=360;x<386;x+=6)line(x,126,x+5,117,'#afbd9e');
      r(371,104,2,13,'#999c89');r(369,102,6,3,'#d4bd90');
      streetSign(p,362,135,'GRID','#776c5d','#ffe2ad');
      for(let x=361;x<389;x+=7){r(x,149,5,13,'#666765');r(x+1,151,3,7,'#a8a489');}
      r(411,115,33,57,'#69848b');r(414,110,27,5,'#8baba8');r(419,106,18,4,'#afbfaa');
      r(424,96,2,12,'#a0a89b');r(422,94,6,3,'#bfd0b1');
      streetSign(p,417,121,'TRAM','#536a71','#d8e7bf');
      for(let x=415;x<441;x+=8){r(x,136,5,26,'#4a626d');r(x+1,139,3,13,'#a8bcaa');}
      line(372,105,392,114,'#d8c4a3');line(392,114,404,113,'#d8c4a3');line(404,113,425,98,'#d8c4a3');
      r(361,168,29,3,'#ab9980');r(412,166,30,3,'#899f97');
    }
  }
  function cityBase(city,opts) {
    const p=city.p,{r,line,poly,txt,ellipse}=p;
    const end=opts.ending, pal=cityPalettes[end]||cityPalettes.ordinary;
    drawSky(p,pal,end);
    const year=Number(opts.year)||2026;
    const phase=Array.isArray(opts.history) ? opts.changes.filter(Boolean).length
      : Math.max(0,Math.min(3,Math.floor((year-2026)/3)));
    let random=rng(1924), x=-7,i=0;
    while(x<CW){let w=5+Math.floor(random()*11),hh=15+random()*28+(i%6===1?9:0);
      building(p,x,140,w,Math.round(hh),pal[5],pal[5],pal[4],pal[4],true,i++);
      x+=w+1+Math.floor(random()*4);
    }
    random=rng(419); x=-20;i=0;
    while(x<CW){let w=12+Math.floor(random()*21), hh=20+Math.floor(random()*44)+((i===2||i===11)?21:0);
      building(p,x,151,w,hh,pal[6],pal[7],mix(pal[6],pal[4],.37),mix(pal[3],pal[5],.3),end==='bubble',11+i++);
      x+=w+1+Math.floor(random()*8);
    }
    if(end!=='last'&&end!=='bubble'){
      // An old stepped broadcasting tower anchors the more recent glass blocks.
      const tx=173, edge=mix(pal[5],pal[3],.33);
      poly([[tx-13,144],[tx-13,92],[tx-9,92],[tx-9,84],[tx-6,84],[tx-6,79],[tx-3,79],[tx-3,72],[tx,65],[tx+3,72],[tx+3,79],[tx+6,79],[tx+6,84],[tx+9,84],[tx+9,92],[tx+13,92],[tx+13,144]],pal[6]);
      line(tx,61,tx,81,edge);r(tx-5,83,11,1,edge);r(tx-8,88,16,1,edge);
      for(let k=-8;k<=6;k+=4)r(tx+k,95,1,43,pal[5]);
      r(tx+6,93,6,48,pal[7]);r(tx-5,94,1,39,edge);
      for(let yy=99;yy<139;yy+=6)r(tx+5,yy,3,1,edge);
    }
    r(0,147,CW,27,pal[7]);
    if(end==='last'){
      // Identical actuator towers, linked by overhead infrastructure, replace organic infill.
      for(let k=0;k<6;k++){
        const bx=-9+84*k;
        poly([[bx,153],[bx,81],[bx+6,77],[bx+6,72],[bx+30,72],[bx+30,77],[bx+38,81],[bx+38,153]],pal[8]);
        r(bx+9,76,19,68,pal[7]);r(bx+10,76,1,63,'#91b5b4');
        for(let z=84;z<143;z+=8){r(bx+3,z,32,1,'#708f9c');r(bx+14,z+2,7,2,'#c8d7c3');}
        r(bx+16,61,2,12,'#697e91');r(bx+15,60,4,2,'#c8d5af');
        if(k<5){r(bx+38,104,46,1,'#718d9b');r(bx+38,107,46,3,pal[8]);}
      }
    }else{
      random=rng(392);x=-16;i=0;
      while(x<CW){
        const w=19+Math.floor(random()*27),hh=22+Math.floor(random()*26)+(i%5===1?27:0);
        building(p,x,163,w,hh,pal[7],pal[8],mix(pal[6],pal[7],.5),mix(pal[3],pal[4],.26),end==='bubble',44+i++);
        x+=w+4+Math.floor(random()*14);
      }
    }
    if(end!=='last'){
      // Rooftop water tank, access ladder and a row of surviving chimney pots.
      r(56,103,16,12,pal[7]);poly([[54,103],[63,97],[74,103]],pal[6]);r(56,103,16,1,pal[5]);
      r(58,115,2,8,pal[8]);r(68,115,2,8,pal[8]);r(57,112,14,1,pal[6]);
      r(73,107,1,16,pal[7]);for(let j=108;j<122;j+=3)r(71,j,3,1,pal[6]);
    }
    if(!end && phase>0)crane(p,262,137,phase===1?45:58,pal[7],pal[5]);
    if(!end && phase>=2)building(p,376,159,28,100,pal[7],pal[8],pal[6],pal[3],false,38);
    if(!end && phase>=3){billboard(p,25,110,35,'CLOD','#795e79','#f3b79e');building(p,115,155,23,92,pal[6],pal[7],pal[5],pal[3],false,36);}
    if(end==='bubble'){
      // A stalled concrete skeleton keeps its open floors and abandoned gantry crane.
      for(let floor=0;floor<8;floor++) {
        let yy=145-floor*8;r(244,yy,67,3,pal[8]);
        for(let a=245;a<311;a+=15)r(a,yy-8,3,8,pal[7]);
      }
      crane(p,314,154,85,pal[8],pal[6]);crane(p,49,155,44,pal[7],pal[6]);
    }
    if(end==='together'){
      // A stepped library with a roof garden and a glass reading room.
      r(93,135,46,27,'#667e7c');r(101,122,30,17,'#768c82');r(106,113,19,12,'#81988c');
      for(let rx=96;rx<137;rx+=6)r(rx,141,3,11,'#bdba92');
      for(let rx=104;rx<130;rx+=7)r(rx,126,4,7,'#bbbc97');
      r(93,135,46,2,'#a0ab82');r(101,121,30,2,'#b5b795');
      for(let i=0;i<6;i++){
        const x=94+i*8,y=i===0||i===5?134:120;
        r(x,y-3,2,4,'#666e5a');ellipse(x,y-5,4,3,'#78936f');r(x-1,y-7,3,1,'#a2aa7c');
      }
      // A pedestrian skybridge links the library to its workshop annex.
      r(139,141,43,2,'#929c89');r(139,145,43,3,'#697c78');
      for(let z=141;z<180;z+=7)r(z,142,1,3,'#9ca792');
      r(142,148,2,13,pal[7]);r(176,148,2,12,pal[7]);
      for(let v=0;v<2;v++){
        const wx=316+v*17,wy=83+v*7;
        line(wx,wy,wx,wy+22,'#8b9395');
        line(wx,wy,wx-5,wy-6,'#bcc0aa');line(wx,wy,wx+7,wy-1,'#c3c1a8');line(wx,wy,wx-2,wy+6,'#b6bba5');
      }
    }
    if(end==='obsolete'){
      building(p,76,164,43,103,pal[7],pal[8],pal[6],pal[3],false,77);
      building(p,336,162,45,115,pal[7],pal[8],pal[6],pal[3],false,116);
      billboard(p,338,83,42,'LOGISTICS','#4b576b','#fec28c');
    }
    if(end==='behind'){
      building(p,25,161,45,90,pal[7],pal[8],pal[6],pal[3],false,32);
      billboard(p,24,82,49,'ONEPAI','#95627c','#ffd1ac');
      billboard(p,205,111,43,'CLOD','#586b84','#f3cea9');
      billboard(p,361,78,52,'CHATGTP','#c78278','#ffdda9');
      for(let y=105;y<145;y+=6)r(367,y,42,2,pal[8]);
    }
    // Low commercial street and two decks of transport give the city human scale.
    r(0,158,CW,25,pal[8]);
    if(end==='last'){
      for(let k=0;k<6;k++)shop(p,k*79-2,154,76,'CONTROL',['#586c78','#354b5f','#bdd0ba']);
    }else if(end==='together'){
      shop(p,-5,153,57,'BAKERY',['#8c7774','#5b665e','#e6be88']);
      shop(p,69,155,61,'BOOKS',['#92777b','#6c7274','#f0c8a0']);
      shop(p,167,151,73,'WORKSHOP',['#776c6b','#546d68','#efd19a']);
      shop(p,280,153,70,'STUDIOS',['#8c7774','#5b665e','#f2c493']);
      shop(p,393,152,64,'MARKET',['#926c69','#6a595e','#f0c991']);
      for(const bx of [52,137,153,250,265,364,382])tree(p,bx,178,1);
      for(let bx of [16,88,191,295,407]){r(bx,164,19,3,'#b87977');for(let a=0;a<19;a+=5)r(bx+a,164,2,3,'#edb994');}
    }else{
      const defs=end==='obsolete'?['LEASE','JOBS','CLOSED','LEASE','DEPOT']:
        end==='bubble'?['TO LET','CAFE','RENT','STORAGE','LEASE']:['CAFE','STUDIO','DELI','BOOKS','MARKET'];
      for(let k=0;k<5;k++){
        const sx=k*93-5; const closed=(end==='obsolete'&&k!==1)||(end==='bubble'&&k%2===0);
        shop(p,sx,153+(k%2)*2,58+(k%3)*5,defs[k],closed?[pal[7],pal[8],pal[5]]:[pal[6],pal[7],mix(pal[3],pal[5],.28)],closed);
        if(!closed)tree(p,sx+72,177,1);
      }
    }
    r(0,177,CW,6,mix(pal[5],pal[7],.45));r(0,182,CW,2,pal[8]);r(0,184,CW,20,pal[9]);
    for(let a=-5;a<CW;a+=44){r(a,192,14,1,mix(pal[6],pal[8],.45));}
    if(end==='together'){
      // A glazed public conservatory fills the gap between the existing shops.
      poly([[238,165],[239,158],[246,153],[255,153],[261,159],[261,165]],'#90a799');
      for(let k of [242,249,256])line(k,165,k+1,156,'#4c6668');
      r(238,165,25,2,'#9a976e');r(240,167,2,8,'#5d726e');r(259,167,2,8,'#5d726e');
      for(const bx of [57,146,368]){r(bx,151,1,26,'#596e71');r(bx-2,150,6,2,'#dac7a2');}
    }
    if(end==='last'){r(0,186,CW,1,'#8fa9a8');r(0,197,CW,1,'#8fa9a8');for(let x=18;x<CW;x+=54){r(x,172,1,8,pal[8]);r(x-1,169,3,4,'#c5cfb4');}}
    if(end==='together'){
      r(0,185,458,1,'#afad92');r(0,198,458,1,'#797f78');
      for(let a=0;a<6;a++){poly([[249+a*6,184],[252+a*6,184],[247+a*6,198],[243+a*6,198]],'#92938a');}
      r(247,173,18,2,'#624e53');r(249,175,2,3,'#494a52');r(261,175,2,3,'#494a52');
    }
    if(end==='bubble'){
      for(let a=9;a<458;a+=57)r(a,195,8+(a%12),1,'#5d6977');
      for(let a=260;a<329;a+=7){r(a,166,2,12,'#716c73');line(a,167,a+6,175,'#6a6973');}
    }
    if(!end){ // A metal railway curves along a lower embankment.
      r(0,198,CW,2,pal[6]);r(0,201,CW,3,pal[9]);
      for(let x=0;x<CW;x+=14)r(x,197,3,1,pal[8]);
      const [west,center,east]=opts.changes;
      quay(p,west);mills(p,center);junction(p,east);
    }
  }
  function person(p,x,y,n,walking){
    const {r}=p; const coats=['#805f70','#736564','#7f7c77','#4c6972','#b07e72'];
    const skin=['#d2a587','#b9917e','#ab8273','#d7ae91'];
    r(x,y-6,2,2,skin[n%4]);r(x,y-6,2,1,'#4f4653');r(x-1,y-4,3,3,coats[n%5]);
    r(x-1,y-1,1,2,'#494952');r(x+(walking?2:1),y,1,1,'#454851');
  }
  function cargoCart(p,x,y) {
    p.r(x,y,13,5,'#739092');p.r(x+2,y-3,8,3,'#d9b487');
    p.r(x+1,y+5,3,2,'#363e4b');p.r(x+10,y+5,2,2,'#363e4b');p.r(x+11,y+1,2,1,'#f3d59e');
  }
  function localBus(p,x,y,body) {
    const {r}=p;
    r(x,y+2,24,7,body);r(x+2,y,19,2,body);r(x+3,y+2,18,3,'#405a65');
    for(let dx=6;dx<19;dx+=5)r(x+dx,y+2,1,3,body);
    r(x+2,y+8,4,2,'#343c4b');r(x+18,y+8,4,2,'#343c4b');r(x+22,y+5,2,1,'#f2d9a7');
  }
  function streetActivity(p,t,changes) {
    const [west,center,east]=changes;
    const {r,line}=p;
    if(west===1) {
      for(let k=0;k<3;k++){
        const offset=Math.floor((k*16+t*5)%49);
        parcel(p,39+offset,145+Math.floor(offset*.27),5);
      }
      cargoCart(p,18+(t*5+47)%77,174);person(p,93,160,1,false);r(90,159,7,2,'#bba78a');
    } else if(west===2) {
      const lift=Math.max(0,Math.sin(t*.92));
      line(57,158,40,158-Math.round(lift*12),'#e5bd85',2);
      for(let k=0;k<3;k++){const w=2+k*5;r(56-w,158-Math.round(lift*w*.7),2,2,'#a76c62');}
      person(p,33,168,0,Math.floor(t)%2);r(75,159,7,2,'#625d5b');
    } else if(west===3) {
      const phase=t%6;
      const x=phase<3?48-phase*4:54+(phase-3)*4;
      parcel(p,x,165-Math.floor(Math.abs(x-50)*.7),5);
      cargoCart(p,20+(t*2+5)%29,175);
    }
    if(center===1) {
      const height=113+Math.round(Math.sin(t*.55)*22);
      r(257,76,1,height-76,'#79908d');r(254,height,13,10,'#d4a06f');
      r(256,height+2,9,5,'#645d5d');parcel(p,258,height+3,4);r(254,height+9,13,2,'#a9a483');
      r(215,103,27,10,'#46565d');p.txt(217,106,String(51+Math.floor(t/3)%49),'#eac78d');
    } else if(center===2) {
      for(const [idx,x] of [204,221,256,273].entries()){
        person(p,x,138,idx,false);r(x-2,139,7,2,'#9c8770');
      }
      const trainer=232+Math.round((Math.sin(t*.50)+1)*6);
      person(p,trainer,139,2,Math.floor(t*2)%2);r(trainer+2,135,3,1,'#aec1ac');
    } else if(center===3) {
      r(196,150,18,2,'#9a9c86');parcel(p,197+(t*2+6)%12,146,3);
      person(p,275,146,3,false);r(271,147,8,2,'#bdac8b');
      const messenger=215+Math.floor((t*1.5+5)%13);person(p,messenger,132,1,Math.floor(t*2)%2);
    }
    if(east===1) {
      for(const x of [367,399,431]){
        const upper=Math.floor(t/4)%2===1;
        r(x+2,upper?163:167,2,2,upper?'#ebbb82':'#c5dfac');
      }
      // Same speed and spacing make this pair read as coordinated.
      const x=340+Math.floor((t*4+9)%57);
      localBus(p,x,184,'#a1b8a5');localBus(p,x+29,184,'#a1b8a5');
    } else if(east===2) {
      const cycle=t%9,paused=cycle<5;
      const nose=paused?369:369+(cycle-5)*20;
      localBus(p,nose-24,183,'#d0a682');
      if(paused){
        person(p,383,187+Math.round(cycle),1,Math.floor(t*2)%2);
        person(p,393,191-Math.round(cycle),2,Math.floor(t*2+1)%2);
      }
      line(364,166,paused?382:368,paused?167:151,'#e4c38b',2);
      for(let i=1;i<4;i++){
        const dx=paused?i*4:i,dy=paused?0:-i*4;
        r(364+dx,166+dy,2,2,'#ab7766');
      }
    } else if(east===3) {
      const travel=Math.floor((t*6+9)%54),x=372+travel;
      const y=travel<20?105+travel*.45:travel<32?114-(travel-20)/12:113-(travel-32)*.72;
      r(x,y-1,3,2,'#f3d5a1');
      const leftOn=Math.floor(t/4)%2===0,rightOn=Math.floor((t+3)/7)%2===0;
      r(362,160,7,3,leftOn?'#eed198':'#bfa181');r(423,156,8,3,rightOn?'#bdd9b0':'#7b9b98');
    }
  }
  function cityLife(p,t,opts){
    const {r,line,ellipse}=p, end=opts.ending, drive=end==='last'?18:11;
    if(end==='together'||end==='last'){
      const x=Math.floor((t*drive+100)%570)-77;
      const col=end==='last'?'#96b0ad':'#cfaa79';
      r(x,183,62,8,col);r(x+2,181,54,2,col);r(x+4,185,52,3,'#566672');
      for(let j=9;j<54;j+=9)r(x+j,185,1,3,col);
      r(x+4,191,5,1,'#272f41');r(x+48,191,6,1,'#272f41');r(x+58,189,3,1,'#ffdda8');
      if(end==='last'){
        for(let i=0;i<5;i++){const v=Math.floor((92*i+t*drive+29)%510)-22;r(v,193,16,4,'#719397');r(v+3,191,10,2,'#94aba7');r(v+1,197,3,1,'#293c50');}
      }
    }else{
      const count=end==='bubble'?2:end==='obsolete'?4:5;
      for(let i=0;i<count;i++){
        const v=Math.floor((i*109+t*(8+i%3*2))%510)-25;
        const colors=['#b18e87','#84929b','#ac9d88','#b5908c','#8f8b97'];
        r(v,187+i%2*7,13,3,colors[i]);r(v+2,185+i%2*7,7,2,colors[i]);r(v+3,185+i%2*7,5,2,'#55566c');
        r(v+1,190+i%2*7,3,1,'#282e41');r(v+12,187+i%2*7,2,1,'#f0c99b');
      }
    }
    if(end==='obsolete'){
      for(let i=0;i<12;i++)person(p,90+i*4,178+(i%3===0?1:0),i,false);
      for(const n of [0,1,2]){const x=(50+n*140+t*8)%CW;line(x-3,133+n*3,x+5,133+n*3,'#43475e');r(x-1,135+n*3,3,2,'#d7ab81');r(x+3,135+n*3,2,1,'#8992a2');}
    }else{
      const n=end==='together'?25:end==='last'?6:end==='bubble'?5:12;
      for(let i=0;i<n;i++){
        const v=Math.floor((14+i*67+(i%2? t*2:-t*1.5)+CW*100)%CW);
        person(p,v,178+(i%3===0?2:0),i,Math.floor(t*2+i)%2);
      }
    }
    if(!end)streetActivity(p,t,opts.changes);
    if(end==='bubble'){
      for(let i=0;i<30;i++){let x=(i*41+Math.floor(t*7))%CW;let y=(i*27+Math.floor(t*28))%CH;line(x,y,x-2,y+4,'#9aa1aa');}
    }else if(end!=='last'){
      for(let i=0;i<3;i++){
        const x=Math.floor((41+i*6+t*2)%CW), y=43+i%2*3+(Math.floor(t)%3===0?1:0);
        p.r(x,y,1,1,'#665d79');p.r(x+1,y+1,1,1,'#665d79');p.r(x+2,y,1,1,'#665d79');
      }
    }
  }
  function books(p,x,y,w,heights,cols) {
    const {r,line}=p;
    let xx=x;
    heights.forEach((h,i)=>{
      const bw=w[i%w.length],c=cols[i%cols.length];
      r(xx,y-h,bw,h,c);r(xx,y-h,bw,1,mix(c,'#ffce92',.37));
      r(xx+bw-2,y-h+1,2,h-1,mix(c,'#302836',.42));r(xx+1,y-h+3,bw-3,1,mix(c,'#e3b491',.51));
      if(i%3!==1)r(xx+1,y-5,bw-3,1,mix(c,'#e4bc9e',.49));
      if(i%2===0)r(xx+2,y-h+7,1,6,mix(c,'#e4bc9e',.38));xx+=bw+1;
    });
  }
  function wall(p,opts){
    const {r,poly,line}=p;
    r(0,0,W,H,'#302f3d');
    // Crooked plaster blocks and warm timber support the steel window casement.
    const rand=rng(582);
    for(let y=0;y<247;y+=13){
      for(let x=(Math.floor(y/13)%2?-27:0);x<640;x+=44){
        if(x>98&&x<546)continue;
        let cs=['#353340','#383541','#36343e','#393643','#33333e'];
        r(x+1,y+1,42,11,cs[Math.floor(rand()*cs.length)]);
        r(x+2,y+1,39,1,'#3c3843');
      }
    }
    poly([[0,0],[640,0],[640,9],[559,18],[95,18],[0,8]],'#242835');
    r(102,10,454,6,'#4e414a');r(103,13,454,2,'#79605b');
    poly([[0,8],[97,14],[97,20],[0,15]],'#514149');
    line(0,9,97,16,'#796059');line(0,16,98,22,'#211f2d',2);
    poly([[565,13],[640,7],[640,14],[565,20]],'#55454b');line(566,15,639,9,'#79615b');
    // Left bookcase disappears beyond the edge of the room.
    r(0,37,86,103,'#292b36');r(0,39,78,95,'#443842');r(0,45,78,40,'#39303d');
    for(let ix=3;ix<82;ix+=11)r(ix,44,1,82,'#40343f');
    r(0,35,88,4,'#846453');r(0,39,86,4,'#4f3d43');r(80,43,5,95,'#554149');
    books(p,-3,82,[5,8,6,4,9],[22,26,26,20,29,25,22],['#86665e','#a77760','#5b7574','#6e5969','#8d715c','#52656b']);
    poly([[55,77],[63,54],[68,56],[61,80]],'#815f63');line(63,55,57,77,'#ab8879');
    r(68,74,10,6,'#646864');r(69,71,8,3,'#7c7969');
    r(0,82,86,4,'#9b7560');r(0,85,86,4,'#54434a');r(0,89,78,3,'#2c2b36');
    books(p,6,124,[5,6,8,4],[21,23,22,18],['#697774','#8c665f','#6c5967','#a7806b']);
    r(40,118,26,5,'#927865');r(42,116,24,2,'#c29c79');r(39,113,22,3,'#6e5861');r(42,110,20,3,'#aa826c');
    r(-1,125,88,4,'#9b7562');r(0,129,86,6,'#503e43');
    r(2,135,4,7,'#272a35');r(72,135,5,8,'#272a35');
    // Right-side pine wall rail and a paper calendar with torn ring binding.
    r(570,46,58,6,'#2a2b38');r(571,46,57,2,'#6b5552');
    r(580,79,45,54,'#292b38');r(578,77,45,53,'#876659');
    r(579,77,42,50,'#d2b594');r(579,77,42,10,'#a76664');
    r(581,77,38,2,'#ce8580');r(583,73,2,7,'#4c4650');r(612,73,2,7,'#4c4650');
    const yr=String(Number(opts.year)||2026);
    p.txt(592,89,yr,'#6a5a59');
    for(let iy=0;iy<4;iy++)for(let ix=0;ix<7;ix++)r(583+ix*5,100+iy*5,2,2,ix===6?'#9f6c66':'#998272');
    r(602,109,6,1,'#ab655b');r(601,110,1,3,'#ab655b');r(607,110,1,3,'#ab655b');r(602,113,5,1,'#ab655b');
    r(580,125,41,1,'#ab8b76');r(582,128,38,1,'#997c70');
    // Evening light grazing the rest of the wall.
    poly([[559,139],[640,165],[640,190],[559,161]],'#514047');
    poly([[559,172],[640,197],[640,202],[559,176]],'#473a43');
    r(621,155,7,12,'#6a5657');r(623,157,2,7,'#9c7b68');
  }
  function windowTrim(p,large=false){
    const {r,line,poly}=p;
    const x=large?23:95,y=large?9:14,w=large?594:469,h=large?305:215;
    // Deep inside bevel and two thin mullions; open central pane keeps the horizon legible.
    r(x-4,y-3,w+8,4,'#242733');r(x-4,y-2,4,h+4,'#332f39');r(x+w,y-2,5,h+4,'#312d38');
    r(x,y,w,4,'#967565');r(x,y+4,w,3,'#493e47');
    r(x,y,7,h,'#5d4b4d');r(x+4,y+6,3,h-6,'#7b6058');r(x+7,y+6,2,h-7,'#393540');
    r(x+w-6,y,6,h,'#514149');r(x+w-7,y+5,2,h-6,'#b1886e');
    const positions=large?[x+153,x+443]:[x+116,x+346];
    positions.forEach(mx=>{r(mx,y+7,5,h-8,'#4c4049');r(mx,y+7,1,h-7,'#796156');r(mx+4,y+7,2,h-6,'#332f3b');});
    // Glass reflections are four restrained glints rather than an opaque wash.
    if(!large){
      poly([[108,27],[141,27],[105,57],[105,54]],'rgba(250,224,196,.09)');
      poly([[145,27],[151,27],[112,62],[106,62]],'rgba(250,224,196,.10)');
      poly([[470,30],[497,30],[448,73],[448,57]],'rgba(250,224,196,.055)');
    }
    r(x,y+h-7,w,5,'#493b44');r(x,y+h-3,w,4,'#76584f');
    r(x-7,y+h,w+14,4,'#b38b70');r(x-8,y+h+4,w+16,4,'#795b52');r(x-5,y+h+8,w+10,3,'#463942');
    r(x+5,y+h+1,w*.56,1,'#d0a685');
  }
  function plant(p,watered){
    const {r,poly,line,ellipse}=p;
    // Rubber-plant leaves have individually lit lobes and a separate central vein.
    const shoots=[
      [76,210,55,177,29,153],[75,210,64,171,57,136],[76,209,79,158,86,132],
      [76,210,90,164,107,151],[76,209,91,184,122,168],[75,208,59,192,30,180],
      [75,207,70,176,45,163],[75,209,83,188,100,178],[77,207,86,196,110,192]
    ];
    const greens=[['#405b50','#607856','#87936a'],['#4c6958','#728c65','#9ca373'],['#38564c','#526f54','#7d8c63'],['#536b54','#748b60','#a29e72']];
    shoots.forEach((s,i)=>{
      let [sx,sy,mx,my,tx,ty]=s;const g=greens[i%4];
      if(watered)ty-=i%3;
      line(sx,sy,mx,my,'#777b59',2);line(sx,sy,mx,my,'#52644f');
      const dx=tx-mx, dy=ty-my, len=Math.sqrt(dx*dx+dy*dy), px=-dy/len,py=dx/len;
      const lw=i%2?6:8, a=[mx+dx*.52+px*lw,my+dy*.52+py*lw],b=[mx+dx*.68-px*lw,my+dy*.68-py*lw];
      poly([[mx,my],[mx+dx*.22+px*4,my+dy*.22+py*4],a,[tx,ty],b,[mx+dx*.27-px*4,my+dy*.27-py*4]],g[0]);
      poly([[mx,my],a,[tx,ty],[mx+dx*.54,my+dy*.54]],g[1]);
      line(mx,my,tx,ty,g[2]);if(i%2===0)line(mx+dx*.5,my+dy*.5,a[0]-1,a[1],g[1]);
    });
    ellipse(75,240,23,3,'#493d41');
    poly([[54,208],[96,208],[91,237],[86,241],[64,241],[60,237]],'#a76354');
    poly([[56,210],[65,211],[68,237],[64,239],[60,233]],'#cf8563');
    poly([[86,211],[95,210],[90,236],[85,240],[81,240]],'#794d49');
    r(52,203,46,9,'#a56454');r(53,202,44,3,'#d4906f');r(55,202,38,1,'#ecc398');
    r(53,206,6,4,'#c88364');r(54,211,41,2,'#724b48');r(63,236,22,2,'#bf7961');
    for(let k=0;k<8;k++)r(65+(k*7)%19,215+(k*3)%16,1,1,'#b5725a');
    if(watered){r(107,184,1,2,'#b7c3a3');r(58,141,2,1,'#bbc4a2');}
  }
  function foundingPhoto(p){
    const {r,poly,txt}=p;
    poly([[146,191],[185,188],[189,226],[149,229]],'#463841');
    poly([[144,188],[183,185],[187,223],[148,227]],'#be9471');
    poly([[147,191],[180,188],[183,216],[151,219]],'#756a72');
    poly([[149,194],[179,191],[181,203],[150,204]],'#b29f91');
    poly([[149,204],[161,196],[172,201],[180,197],[182,208],[150,210]],'#807d78');
    for(const [x,y,c] of [[155,201,'#8d6761'],[163,199,'#5b6266'],[171,201,'#987a6a']]){
      r(x,y,4,4,'#c8a588');r(x,y,4,1,'#64565b');r(x-1,y+4,6,7,c);
    }
    p.line(153,222,180,220,'#856d62');r(152,224,10,1,'#e0ba94');
  }
  function radio(p){
    const {r,line,ellipse,txt}=p;
    line(506,210,527,181,'#333443',2);line(506,209,527,181,'#b5a9a3');
    r(492,206,59,26,'#352e39');r(490,204,58,26,'#8b695a');r(491,203,54,2,'#d5aa83');
    r(492,206,53,21,'#b18d73');r(494,208,25,17,'#615858');
    for(let yy=210;yy<225;yy+=3)for(let xx=496;xx<518;xx+=3)r(xx+(yy%2),yy,1,1,'#b5a084');
    r(522,208,19,7,'#574b50');r(523,209,17,4,'#a8abb0');
    for(let k=0;k<7;k++)r(524+2*k,210,1,2,'#767584');
    r(532,208,1,5,'#e4a36e');
    ellipse(526,220,3,3,'#6b5c5b');r(525,218,3,1,'#c5ad92');
    ellipse(536,220,3,3,'#6b5c5b');r(535,218,3,1,'#c5ad92');
    r(495,230,5,2,'#3c3540');r(539,230,4,2,'#3c3540');
  }
  function desk(p){
    const {r,line,poly,ellipse}=p;
    // Fairly large, readable planes keep all the little objects from looking flat.
    r(0,236,640,124,'#332c36');
    poly([[0,243],[136,225],[458,225],[640,245],[640,316],[0,340]],'#765149');
    poly([[0,253],[147,229],[458,228],[640,246],[640,254],[0,277]],'#936957');
    poly([[0,278],[640,254],[640,276],[0,306]],'#8a6153');
    poly([[0,307],[640,277],[640,303],[0,331]],'#84594e');
    poly([[0,332],[640,304],[640,318],[0,347]],'#795248');
    const rand=rng(204);
    for(let i=0;i<170;i++){
      const x=Math.floor(rand()*657)-10,y=237+Math.floor(rand()*94);
      if(y<252-(x/640)*8 ||y>341-x*.043)continue;
      const len=3+Math.floor(rand()**2*54);
      line(x,y,x+len,y-Math.round(len*.042),['#9c715d','#9b6e59','#785448','#9e725c','#775147'][i%5]);
    }
    // Plank boundaries and lipped apron.
    line(0,277,639,252,'#664a44');line(0,279,639,254,'#a27560');
    line(0,305,639,275,'#6e4f46');line(0,307,639,277,'#a4775f');
    line(0,331,639,302,'#6e4e43');line(0,332,639,303,'#9c6f59');
    poly([[0,342],[640,313],[640,324],[0,354]],'#785145');
    line(0,342,639,313,'#c08d69',2);line(0,347,639,318,'#91644e');
    line(0,353,639,324,'#3e3036',3);
    poly([[47,352],[86,350],[82,360],[53,360]],'#554047');
    poly([[429,335],[619,326],[617,360],[431,360]],'#4f3d40');
    line(432,346,615,338,'#6a4d46');line(496,349,554,347,'#292933',2);
    line(498,349,551,347,'#99725b');
    // A quiet pool of lamplight on the wood.
    poly([[34,273],[124,250],[209,243],[291,253],[210,265],[90,278]],'rgba(244,180,107,.12)');
    ellipse(180,260,45,3,'#91674f');
  }
  function lamp(p){
    const {r,poly,line,ellipse}=p;
    ellipse(199,254,24,5,'#5f4542');ellipse(195,251,24,5,'#393c42');
    ellipse(195,248,21,4,'#667366');ellipse(196,247,16,2,'#88917a');
    poly([[191,247],[194,245],[212,193],[208,193]],'#555e57');
    line(194,245,210,194,'#a9a38a',2);line(189,244,205,194,'#394547',2);
    line(207,191,190,158,'#424b4b',3);line(211,190,194,157,'#9ba08a',2);
    ellipse(209,191,5,5,'#414c4b');ellipse(209,191,3,3,'#828c78');r(209,190,1,2,'#d8bc8b');
    ellipse(191,157,5,5,'#415552');ellipse(191,157,3,3,'#959882');
    poly([[191,152],[184,148],[175,150],[163,159],[157,170],[158,175],[190,167],[196,163],[195,155]],'#3d514f');
    poly([[189,152],[183,150],[175,153],[165,160],[159,169],[162,171],[191,163],[193,159]],'#718979');
    line(178,153,168,160,'#a6ac8c',2);line(162,167,158,172,'#9a9e80');
    poly([[157,172],[190,162],[196,162],[197,165],[161,177],[156,176]],'#9a8d70');
    poly([[159,173],[192,163],[195,164],[161,175]],'#ffe2a0');
    poly([[157,177],[192,167],[222,245],[62,270]],'rgba(255,206,128,.057)');
  }
  function monitor(p,opts){
    const {r,poly,line,ellipse,txt}=p, improved=Number(opts.cash)>=95 || Number(opts.share)>=180;
    const dark='#423d45', shadow='#615753', side='#928372', mid='#bead91', lit='#e1cbaa',hi='#f3dcba';
    ellipse(332,257,77,8,'#664b44');
    // Side and stand are visible below the CRT's heavy cabinet.
    poly([[273,249],[347,242],[391,247],[395,255],[387,261],[282,265],[265,259]],'#695d57');
    poly([[271,251],[360,246],[390,249],[387,254],[280,259],[267,256]],'#b9ac90');
    poly([[291,243],[361,241],[358,250],[347,254],[287,255]],'#827b6a');
    poly([[251,139],[265,132],[364,131],[398,139],[407,155],[405,225],[398,241],[379,249],[256,251],[244,244],[240,154]],dark);
    poly([[250,140],[264,134],[364,133],[396,141],[401,148],[374,153],[255,152]],lit);
    line(262,136,362,135,hi,2);
    poly([[375,145],[396,141],[404,153],[402,223],[396,238],[376,245]],side);
    poly([[396,146],[401,152],[400,222],[396,234],[394,220]],'#7e7366');
    for(let j=0;j<10;j++){const yy=162+j*5;line(382,yy,396,yy-4,'#615d57',2);line(383,yy+2,395,yy-1,'#a79a80');}
    poly([[250,143],[368,141],[377,146],[380,155],[379,234],[373,243],[364,247],[258,249],[248,246],[244,238],[243,157]],mid);
    poly([[250,144],[368,142],[374,146],[375,150],[255,151],[248,157],[247,237],[244,236],[244,156]],lit);
    r(253,145,108,2,hi);r(247,157,2,72,lit);
    poly([[255,155],[362,153],[369,157],[372,162],[371,220],[367,227],[259,230],[251,226],[249,221],[249,164]],'#928574');
    poly([[258,157],[361,155],[368,158],[369,162],[368,220],[365,224],[259,226],[253,222],[252,216],[252,164]],'#4e5050');
    poly([[261,159],[358,157],[365,160],[366,165],[365,217],[362,222],[259,223],[255,221],[254,214],[255,165]],'#203d42');
    const screen=opts.ending==='bubble'?['#3d4b4c','#3e4e4d','#454f4a']:['#315956','#416e62','#527c66'];
    poly([[260,161],[358,159],[362,162],[363,167],[362,215],[358,219],[261,221],[257,218],[256,211],[257,166]],screen[0]);
    for(let j=0;j<26;j++){const y=165+j*2;r(259,y,101,1,j<6?screen[1]:mix(screen[0],screen[1],.65));}
    // Small menu bar, desktop glyphs, and a gently embossed mail window.
    if(opts.ending==='bubble'){
      txt(273,188,'SUSPENDED','#8b9a87');r(272,198,40,1,'#657769');
    }else{
      r(260,164,99,4,'#739881');r(262,165,4,2,'#3c625c');
      r(270,165,12,1,'#4f7369');r(286,165,10,1,'#4f7369');r(352,165,4,1,'#41665f');
      for(let k=0;k<3;k++){r(263,173+k*13,6,5,'#9bb29a');r(265,172+k*13,3,1,'#9bb29a');r(262,180+k*13,8,1,'#7d9d89');}
      r(280,178,63,33,'#294b49');r(278,176,63,32,'#9dab8e');r(279,177,61,5,'#608577');
      r(281,178,7,2,'#b6c6a1');r(335,178,3,2,'#b6c6a1');
      r(283,187,19,12,'#42695f');r(284,188,17,9,'#bbca9f');line(284,188,292,194,'#4f7164');line(292,194,300,188,'#4f7164');
      r(307,188,26,2,'#4b7064');r(307,193,22,2,'#678673');r(307,197,15,1,'#678673');
      r(282,203,49,1,'#7b997f');r(333,202,3,2,'#799681');
      r(261,215,45,1,'#648474');
      if(improved){r(342,204,12,8,'#527a6b');r(344,209,2,2,'#b7cca1');r(347,207,2,4,'#b7cca1');r(350,205,2,6,'#b7cca1');}
    }
    r(261,232,15,4,'#9c917b');r(262,233,9,1,'#675f5c');
    for(let ix=0;ix<7;ix++)r(282+ix*3,234,1,4,'#8b806f');
    r(342,231,7,3,'#8a806f');r(343,231,5,1,lit);r(355,230,10,6,'#8f8470');r(356,230,8,4,lit);
    r(353,240,3,2,opts.ending==='bubble'?'#746c63':'#cedba0');
    line(257,244,365,241,'#dcc5a3');line(261,247,363,244,'#978a76');
    if(improved){
      poly([[373,216],[381,213],[382,226],[374,230]],'#b39872');
      line(375,220,380,218,'#f1d89c');line(376,223,379,222,'#685b55');
    }
  }
  function desktopObjects(p,opts){
    const {r,line,poly,ellipse,txt}=p;
    // Faded green blotter slipped under the keyboard and mouse.
    poly([[237,266],[379,255],[427,273],[425,285],[241,301],[218,290]],'#625950');
    poly([[237,265],[379,254],[426,272],[421,283],[242,298],[218,288]],'#687066');
    line(221,288,242,296,'#8c8d76');line(243,296,420,281,'#8a8b75');
    // Coiled mouse lead and a thick keyboard with individually stepped keys.
    line(371,246,389,246,'#513e40',2);line(388,246,401,253,'#513e40',2);
    line(401,253,399,261,'#513e40',2);line(399,261,407,266,'#513e40',2);
    poly([[254,269],[365,261],[391,275],[389,282],[246,293],[234,286],[235,280]],'#5b4c47');
    poly([[252,267],[364,260],[390,273],[389,278],[247,289],[234,284],[235,279]],'#c2b196');
    line(251,268,364,261,'#f0d3af',2);
    for(let row=0;row<4;row++){
      for(let col=0;col<17;col++){
        const x=251+col*6-row*2,y=270+row*3-Math.round(col*.40);
        const accent=col===0||col>=14;
        r(x,y,5,3,accent?'#847e72':'#9e9480');r(x,y,4,1,accent?'#b2a48c':'#decaab');
      }
    }
    line(260,282,316,278,'#746e64',2);line(260,281,316,277,'#d7c4a8',2);
    for(let a=0;a<3;a++)r(367+a*4,266,2,1,a===2?'#94a282':'#625d55');
    poly([[400,266],[407,263],[413,265],[419,271],[417,275],[409,276],[402,273]],'#64554c');
    poly([[400,265],[406,262],[412,263],[417,268],[417,271],[412,273],[405,271]],'#c9b698');
    line(405,263,410,267,'#998c76');r(408,263,2,2,'#837969');line(403,269,410,272,'#e9cfaa');
    // Coffee and a ring left by yesterday's cup.
    ellipse(443,271,20,4,'#694c43');ellipse(441,269,18,4,'#aa795e');
    ellipse(441,267,17,4,'#c18d68');ellipse(441,265,14,3,'#9e735c');
    r(450,243,10,4,'#a7755e');r(457,245,4,10,'#bd8c72');r(451,254,8,3,'#be8e73');r(451,247,3,7,'#805e51');
    poly([[425,243],[451,242],[449,262],[446,265],[430,266],[427,262]],'#c28b70');
    r(427,245,4,14,'#dfa88a');r(431,247,1,12,'#eabd98');
    poly([[444,244],[450,244],[448,261],[444,264],[442,264]],'#a67160');
    ellipse(438,242,13,4,'#e7b394');ellipse(438,242,10,2,'#5d4242');r(432,242,6,1,'#9b6f58');
    // Stack of notebooks, a clipped memo, and pencils near the front edge.
    poly([[78,286],[127,277],[163,286],[162,291],[110,302],[75,291]],'#584447');
    poly([[75,284],[126,275],[162,284],[160,288],[108,297],[75,289]],'#b99b82');
    poly([[75,283],[128,273],[161,282],[108,294]],'#6a7975');line(79,285,109,291,'#89998b');
    poly([[81,278],[127,270],[150,277],[106,286]],'#cba98a');line(91,278,124,273,'#a18877');line(100,279,132,274,'#b79b82');
    poly([[146,282],[152,282],[189,272],[193,270],[187,269]],'#ba875c');
    line(151,283,187,273,'#5b4545');line(153,281,187,271,'#edb978');r(188,270,4,1,'#e0bc92');
    // A few worn annual reports at the near corner, with an abandoned pencil.
    poly([[-8,293],[25,286],[58,297],[58,304],[21,315],[-8,308]],'#5b4645');
    poly([[-7,292],[25,285],[58,296],[57,299],[19,310],[-8,304]],'#ae8e74');
    poly([[-8,289],[24,282],[58,294],[18,305],[-8,299]],'#84665c');
    line(0,288,23,283,'#b69478');line(3,291,26,286,'#d5b191');line(10,294,32,288,'#b89477');
    // A spare disk reserves the diagonal foreground without obscuring other props.
    poly([[37,303],[59,298],[72,304],[70,310],[46,315],[34,309]],'#48454b');
    poly([[38,303],[59,299],[69,304],[46,310]],'#66696a');poly([[42,304],[56,301],[61,303],[47,306]],'#a69b8b');
    // Small memo sheet and a yellow sticky at the display bezel.
    poly([[214,265],[231,261],[241,265],[222,271]],'#ccae8c');line(219,265,230,263,'#998474');
    poly([[366,218],[385,217],[385,229],[381,233],[368,234]],'#d4b779');line(370,220,381,219,'#9c885f');line(370,223,377,222,'#ad9566');
    if(opts.ending==='behind')movingBox(p,513,225);
  }
  function cat(p,t){
    const {r,ellipse,poly,line}=p;
    // An office cat asleep inside the warm patch on the desk.
    ellipse(537,281,40,5,'#725048');
    const idle=Math.floor(t/2)%2;
    // Tail curled along the back; its pale tip shifts by a single pixel.
    poly([[539,275],[556,274],[565,267],[568,256],[570,252+idle],[573,253+idle],[573,262],[570,269],[564,275],[553,280]],'#a66c51');
    line(570,257+idle,572,253+idle,'#e7b98a',2);
    for(let yy=259;yy<268;yy+=4)r(568,yy,4,2,'#875744');
    poly([[509,265],[510,258],[518,252],[525,249],[539,248],[550,251],[557,256],[559,264],[556,272],[547,278],[525,280],[510,277]],'#ad7658');
    poly([[513,263],[517,256],[525,252],[540,251],[550,254],[554,259],[552,264],[538,269],[519,269]],'#c48a62');
    poly([[525,252],[533,249],[542,250],[549,253],[552,256],[543,257],[538,254],[535,258],[529,259]],'#dfab79');
    poly([[517,265],[526,264],[536,270],[544,268],[550,269],[548,275],[539,279],[521,278]],'#dbaf84');
    // Triangular ears, shut eyes and white muzzle.
    poly([[500,267],[499,252],[505,253],[511,259],[519,258],[526,253],[525,265],[527,269],[526,274],[519,278],[508,278],[501,274]],'#d0986d');
    poly([[501,255],[505,257],[509,261],[502,262]],'#a6766b');
    poly([[520,260],[525,255],[524,262]],'#a57569');
    poly([[506,268],[513,267],[517,270],[524,269],[522,274],[517,277],[509,275]],'#eaca9f');
    r(503,268,2,1,'#6f504a');r(505,269,3,1,'#6f504a');r(519,268,3,1,'#6f504a');r(522,267,1,1,'#6f504a');
    r(512,271,3,1,'#a47264');r(513,272,1,1,'#875f59');
    line(499,271,506,272,'#e5c299');line(500,275,506,274,'#d8b88f');
    for(let d=0;d<3;d++)line(530+d*5,251,533+d*5,255,'#a67556',2);
    ellipse(512,278,8,2,'#e3b994');r(507,278,1,1,'#ba9477');r(510,279,1,1,'#ba9477');
  }
  function movingBox(p,x,y){
    const {poly,line,r,txt}=p;
    poly([[x,y+8],[x+35,y],[x+60,y+7],[x+60,y+35],[x+21,y+45],[x,y+34]],'#a88164');
    poly([[x,y+8],[x+35,y],[x+60,y+7],[x+21,y+16]],'#c29c75');
    poly([[x+21,y+16],[x+60,y+7],[x+60,y+35],[x+21,y+45]],'#ba8f67');
    line(x+21,y+16,x+21,y+43,'#81654f');line(x+12,y+6,x+35,y+12,'#e0ba87',3);
    r(x+30,y+21,13,7,'#dac09b');txt(x+32,y+22,'HQ','#786753');
  }
  function foreground(fg,opts){
    const p=fg.p;
    windowTrim(p);desk(p);
    foundingPhoto(p);radio(p);plant(p,opts.watered);lamp(p);monitor(p,opts);desktopObjects(p,opts);
    // Oblique sunset light catches the furthest right edge of the desk.
    p.poly([[564,237],[567,237],[640,266],[640,272]],'rgba(252,205,145,.09)');
    // Framing elements at the edges, including a narrow desk drawer and power cable.
    p.poly([[611,229],[640,226],[640,250],[609,246]],'#4b3c43');
    p.poly([[610,229],[638,226],[640,230],[612,234]],'#a27c65');
    books(p,611,226,[6,7,8],[22,18,23],['#796365','#687b74','#937361']);
  }
  function endingForeground(fg,opts){
    const p=fg.p,{r,line,poly}=p;
    windowTrim(p,true);
    r(0,327,640,33,'#39343a');
    poly([[0,333],[185,326],[526,325],[640,331],[640,360],[0,360]],'#684e48');
    line(0,333,639,329,'#9e7b60',2);
    if(opts.ending==='behind')movingBox(p,551,290);
    else if(opts.ending==='bubble'){poly([[0,337],[77,329],[116,339],[115,347],[28,356],[0,347]],'#4f4c4c');line(7,338,72,332,'#756d65');}
    else if(opts.ending==='together'){r(24,322,3,8,'#425a4e');p.ellipse(22,320,8,3,'#687d59');p.ellipse(31,318,5,3,'#83915f');}
    else if(opts.ending==='last'){r(506,328,61,4,'#3f4c56');r(512,329,12,1,'#91ae9d');r(531,329,6,1,'#91ae9d');}
  }
  function interiorLife(p,t,opts){
    const {r}=p;
    cat(p,t);
    // Steam curls rise in two independent, slowly drifting strands.
    for(let i=0;i<2;i++){
      const phase=(t*.47+i*.54)%1;
      const y=237-Math.floor(phase*17),x=434+i*7+Math.round(Math.sin(phase*6.3+i)*2);
      r(x,y,1,3,'rgba(246,219,184,.45)');r(x+1,y-2,1,2,'rgba(246,219,184,.32)');
      r(x,y-4,1,2,'rgba(246,219,184,.22)');
    }
    if(Math.floor(t*1.1)%3!==2)r(353,240,3,2,'#dce7a6');
  }
  function mount(canvas,options={}){
    const opts={year:2026,idx:0,cash:50,share:24,ending:null,reduced:false,watered:false,closeup:false,...options};
    opts.changes=cityChanges.map(({at})=>choiceAt(opts.history,at));
    const atWindow=Boolean(opts.ending || opts.closeup);
    canvas.width=W;canvas.height=H;
    canvas.style.imageRendering='pixelated';
    const ctx=canvas.getContext('2d'),p=pen(ctx);
    ctx.imageSmoothingEnabled=false;
    const base=surface(W,H),city=surface(CW,CH),street=surface(CW,CH),front=surface(W,H);
    wall(base.p,opts);cityBase(city,opts);
    if(atWindow)endingForeground(front,opts);else foreground(front,opts);
    const zone=atWindow?[29,15,583,291]:[101,20,CW,CH];
    let frame=0,last=-Infinity,stopped=false,elapsed=0,previous=null;
    const render=(sec)=>{
      // Frame the same window from the sill when the CEO finally looks up.
      ctx.drawImage(base.canvas,0,0);
      street.ctx.clearRect(0,0,CW,CH);
      street.ctx.drawImage(city.canvas,0,0);
      cityLife(street.p,sec,opts);
      ctx.drawImage(street.canvas,...zone);
      ctx.drawImage(front.canvas,0,0);
      if(!atWindow)interiorLife(p,sec,opts);
    };
    const tick=(now)=>{
      if(stopped)return;
      if(previous!==null)elapsed+=Math.min(250,now-previous);
      previous=now;
      if(now-last>=125){render(elapsed/1000);last=now;}
      frame=requestAnimationFrame(tick);
    };
    render(0);
    if(!opts.reduced)frame=requestAnimationFrame(tick);
    return ()=>{stopped=true;if(frame)cancelAnimationFrame(frame);};
  }
  window.RoomArt={mount,hotspots,cityUpdates};
})();
