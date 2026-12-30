(() => {
 const A=globalThis.ThunderBucket;
 A.registerCartridge({...A.cartridgeById("fighting-31"),installed:true,create(ctx){return A.makeGame(a=>{
  const {W,H,P,clamp,rect,text,sprite}=a;
  const DECK=H-30,FUSE=3,GRAV=430;
  // wreck entries are [x, hit points]; fuel is seconds
  const LEVELS=[
    {name:"THE BILGE",tip:"WATER SLOWS YOUR PAWS",bg:"#14262b",floor:"#35504f",fuel:45,w:[[90,1],[150,1],[195,1]],water:1},
    {name:"ENGINE ROOM",tip:"WAIT OUT THE STEAM",bg:"#2a1d22",floor:"#5a4549",fuel:45,w:[[80,1],[135,2],[195,1]],steam:[108,166]},
    {name:"CARGO HOLD",tip:"WATCH THE SHADOWS",bg:"#282219",floor:"#66543b",fuel:44,w:[[75,2],[120,1],[160,2],[200,1]],crates:1},
    {name:"VEHICLE BAY",tip:"STOP THAT FORKLIFT",bg:"#1d232c",floor:"#4a5264",fuel:60,w:[],boss:"lift",hp:5},
    {name:"THE GALLEY",tip:"SLIPPERY WHEN SOUPY",bg:"#27343a",floor:"#8d9690",fuel:42,w:[[80,1],[125,2],[170,2],[205,1]],slick:1},
    {name:"BERTHING",tip:"LIGHTS OUT. FUSE IN.",bg:"#1b1c33",floor:"#45476a",fuel:48,w:[[85,2],[135,2],[190,3]],dark:1},
    {name:"HANGAR BAY",tip:"THE SHIP IS ROLLING",bg:"#202a35",floor:"#596371",fuel:45,w:[[75,2],[115,3],[160,2],[202,3]],roll:1},
    {name:"FLIGHT DECK",tip:"THAT IS HIS DECK. TAKE IT.",bg:"#111a30",floor:"#3f4757",fuel:75,w:[],boss:"gull",hp:6,wind:1},
  ];
  const cat=["o....o....","oo..oo....","oooooo....","onoono....","oowwoo...o",".yyyy....o",".yyyyoooo.",".oooooo...",".o....o..."];
  let L,x,y,vx,vy,face,t=0,time,inv,fuel,wrecks,bomb,blasts,crates,boss,clear,end=0,cleared=false,press=true,shake=0;
  function load(){
    L=LEVELS[Math.min(a.stage,8)-1];
    x=24;y=DECK;vx=vy=time=clear=0;face=1;inv=2;fuel=L.fuel;bomb=null;blasts=[];crates=[];
    wrecks=L.w.map(([wx,hp])=>({x:wx,hp,full:hp,flash:0}));
    boss=L.boss?{type:L.boss,x:180,y:L.boss==="gull"?70:DECK,v:-58,hp:L.hp,stun:0}:null;
    a.notice(L.name);
  }
  function hurt(){if(inv>0)return;inv=1.8;shake=.25;a.damage();}
  function explode(){
    const b=bomb;bomb=null;
    // Strength is locked at release. Flight and bounce time add nothing.
    const power=clamp(b.released/FUSE,0,1),r=22+power*28,dmg=power>=.55?2:1;
    blasts.push({x:b.x,y:b.y,r,t:.35});shake=.2;a.sound("zap");
    if(b.held){hurt();return;}
    for(let i=wrecks.length-1;i>=0;i--){const w=wrecks[i];if(Math.hypot(w.x-b.x,DECK-8-b.y)>r+8)continue;
      w.hp-=dmg;w.flash=.2;
      if(w.hp<=0){wrecks.splice(i,1);a.add(50*w.full+Math.round(power*50));a.sound("bonus");if(b.released>FUSE-.6)a.award("fighting-31-nerve");}else a.add(10);
    }
    if(boss&&!boss.stun&&Math.hypot(boss.x-b.x,(boss.type==="gull"?boss.y:DECK-10)-b.y)<r+11){
      boss.hp-=dmg;boss.stun=1.6;a.add(100*dmg);a.sound("bonus");
      if(boss.hp<=0){a.add(500);a.notice(boss.type==="gull"?"THE GULL YIELDS":"FORKLIFT PARKED");boss=null;}
    }
    if(Math.hypot(x-b.x,y-8-b.y)<r){vy=-150-power*80;a.sound("jump");}
  }
  load();
  function step(dt){
    t+=dt;shake=Math.max(0,shake-dt);
    const fresh=a.action||(a.ptr.down&&!press);press=a.ptr.down;
    if(end){
      end+=dt;
      if(end>12||(end>10&&fresh))a.finish();
      return;
    }
    for(const q of blasts)q.t-=dt;blasts=blasts.filter(q=>q.t>0);
    if(clear){clear+=dt;if(clear>2){if(cleared){end=.01;}else{a.next();load();}}return;}
    time+=dt;inv=Math.max(0,inv-dt);
    const speed=L.water?78:108,ox=x;
    let want=(+a.held.has("right")-+a.held.has("left"))*speed;
    if(!want&&a.ptr.down)want=clamp((a.ptr.x-x)*9,-speed,speed);
    vx+=(want-vx)*Math.min(1,dt*(L.slick?2.5:20));
    x+=vx*dt;if(L.roll)x+=Math.sin(time*1.3)*30*dt;
    if(Math.abs(want)>4)face=Math.sign(want);
    x=clamp(x,10,W-10);
    vy+=GRAV*dt;y+=vy*dt;if(y>=DECK){y=DECK;vy=0;}
    for(const w of wrecks){w.flash=Math.max(0,w.flash-dt);if(y>DECK-18&&Math.abs(x-w.x)<13){x=ox<w.x?w.x-13:w.x+13;vx=0;}}
    if(a.action){
      if(!bomb){bomb={held:true,age:0,released:FUSE,x,y,vx:0,vy:0};a.sound("pickup");}
      else if(bomb.held){bomb.held=false;bomb.released=bomb.age;bomb.vx=face*92;bomb.vy=-150;a.sound("jump");}
    }
    if(bomb){
      const b=bomb;b.age+=dt;
      if(b.held){b.x=x+face*9;b.y=y-10;}
      else{
        b.vy+=GRAV*dt;if(L.wind)b.vx+=Math.sin(time*.8)*45*dt;if(L.roll)b.vx+=Math.sin(time*1.3)*60*dt;
        b.x+=b.vx*dt;b.y+=b.vy*dt;
        if(b.x<5||b.x>W-5){b.x=clamp(b.x,5,W-5);b.vx*=-.6;}
        if(b.y>DECK-5){b.y=DECK-5;if(b.vy>45)a.sound("bounce");b.vy*=-.42;b.vx*=L.water?.4:.72;}
        for(const w of wrecks)if(Math.abs(b.x-w.x)<12&&b.y>DECK-20){b.x=w.x+(b.vx>0?-12:12);b.vx*=-.35;}
        if(b.age-b.released>.3&&Math.abs(b.x-x)<9&&Math.abs(b.y-(y-5))<9&&Math.abs(vx)>30){b.vx=face*140;b.vy=-70;a.sound("bounce");}
      }
      if(b.age>=FUSE)explode();
    }
    if(L.steam)L.steam.forEach((sx,i)=>{if((time+i*1.5)%3>2&&Math.abs(x-sx)<8&&y>DECK-34)hurt();});
    if(L.crates){
      if(Math.floor((time-dt)/2.6)!==Math.floor(time/2.6))crates.push({x:clamp(x,20,W-20),y:-30,warn:1});
      for(const c of crates){if(c.warn>0)c.warn-=dt;else{c.y+=190*dt;if(Math.abs(c.x-x)<12&&Math.abs(c.y-(y-9))<12)hurt();}}
      crates=crates.filter(c=>c.y<DECK-6);
    }
    if(boss){const e=boss,rage=e.hp<=2?1.35:1;e.stun=Math.max(0,e.stun-dt);
      if(!e.stun){e.x+=e.v*rage*dt;if(e.x<16||e.x>W-16){e.x=clamp(e.x,16,W-16);e.v*=-1;}
        if(e.type==="gull"){const dive=Math.max(0,Math.sin(time*1.6*rage));e.y=70+dive*(DECK-80);}
        if(Math.abs(e.x-x)<14&&Math.abs((e.type==="gull"?e.y:DECK-9)-(y-9))<12)hurt();}
    }
    if(!wrecks.length&&!boss){
      clear=.01;
      bomb=null;
      cleared=a.stage===LEVELS.length;
      a.add(200+Math.floor(fuel)*5);
      if(fuel>=L.fuel/2)a.award("fighting-31-fuel");
      if(cleared)a.award("fighting-31-home");
      a.notice(cleared?"DECK IS CLEAR":"HATCH OPEN. CLIMB!");
      a.sound("bonus");
      return;
    }
    fuel-=dt;if(fuel<=0){a.damage();fuel=L.fuel;inv=2;a.notice("WAVE OFF! GO AGAIN");}
  }
  const drawCat=(cx,cy,flip)=>sprite(flip?cat.map(r=>[...r].reverse().join("")):cat,Math.round(cx-10),Math.round(cy-18),2,{o:"#d9853f",n:P.navy,w:P.cream,y:P.gold});
  function jet(jx,jy){rect(jx-22,jy,44,7,"#aeb8c8");rect(jx-30,jy+3,9,3,"#aeb8c8");rect(jx+12,jy-11,7,11,"#aeb8c8");rect(jx-6,jy+7,18,3,"#8793ad");rect(jx-14,jy-3,8,4,P.blue);}
  function bombArt(bx,by,hot){rect(bx-4,by-5,8,10,"#05070c");rect(bx-5,by-4,10,8,"#05070c");rect(bx-2,by-3,2,2,"#8793ad");rect(bx,by-8,2,3,P.cream);rect(bx-1+Math.floor(t*20)%3,by-11,3,3,hot?P.red:P.gold);}
  function ending(){
    a.bg("#1d2942");for(let i=0;i<30;i++)rect((i*67)%W,12+(i*41)%110,1,1,P.cream);
    rect(0,DECK,W,30,"#3f4757");rect(0,DECK,W,2,"#8a93a5");
    const k=Math.min(1,end/2.5);jet(250-k*105,50+k*(DECK-62));
    if(end>3){const px=Math.max(78,140-(end-3)*40);rect(px-4,DECK-24,9,15,"#6f8058");rect(px-4,DECK-33,9,9,P.cream);rect(px-3,DECK-9,3,9,P.navy);rect(px+2,DECK-9,3,9,P.navy);if(end>4.6&&end<6.5){rect(px-13,DECK-17+Math.floor(t*8)%2*2,10,3,P.cream);text("good cat.",px,DECK-42,P.cream,8,"center");}}
    for(let i=0;i<3;i++)rect(38+i*4,DECK-4-i*3,44-i*8,3,"#c9ae7c");
    if(end<6.8)drawCat(60,DECK-9,false);
    else{rect(47,DECK-19,24,10,"#d9853f");rect(44,DECK-23,11,10,"#d9853f");rect(45,DECK-26,3,3,"#d9853f");rect(52,DECK-26,3,3,"#d9853f");rect(47,DECK-18,4,1,P.navy);text("z",66+Math.sin(t)*3,DECK-32,P.cream,9);}
    if(end>8.5){bombArt(38,DECK-14,true);text("ssss",30,DECK-32,P.gold,8,"center");}
    if(end>10){text("FIGHTING 31",W/2,70,P.gold,16,"center");if(Math.floor(t*2)%2||ctx.reducedMotion)text("TAP TO CONTINUE",W/2,94,P.cream,10,"center");}
  }
  function draw(){
    if(end){ending();return;}
    const s=shake&&!ctx.reducedMotion?Math.round(Math.sin(t*90)*2):0,n=Math.min(a.stage,8);
    a.bg(L.bg);
    if(n<8){for(let i=0;i<W;i+=32){rect(i,18,3,DECK-18,L.floor);rect(i+10,40+(n*17+i)%60,12,8,"#0d121d");}for(let i=0;i<3;i++)rect(0,46+i*52+n*3,W,3,L.floor);}
    else{for(let i=0;i<50;i++)rect((i*47+t*40)%W,(i*31+t*190)%DECK,1,5,"#53648c");rect(8,DECK-70,26,70,"#3f4b63");rect(19,DECK-96,2,26,"#3f4b63");}
    rect(0,DECK,W,30,L.floor);rect(0,DECK,W,2,"#aeb8c8");for(let i=0;i<9;i++)rect(i*28+4+s,DECK+13,14,2,"#0d121d");
    for(const w of wrecks){const c=w.flash?P.cream:["#8c96a8","#a57c60","#9c5358"][w.hp-1],wx=w.x+s;rect(wx-11,DECK-9,22,9,"#05070c");rect(wx-10,DECK-8,20,7,c);rect(wx-7,DECK-17,13,9,"#05070c");rect(wx-6,DECK-16,11,7,c);rect(wx+2,DECK-21,3,6,c);}
    if(L.steam)L.steam.forEach((sx,i)=>{const p=(time+i*1.5)%3;rect(sx-6,DECK-3,12,3,p>1.4?P.gold:"#111");if(p>2)for(let k=0;k<6;k++)rect(sx-5+Math.sin(t*20+k)*3,DECK-9-k*5,9,4,"#d5dde2");});
    for(const c of crates){if(c.warn>0)rect(c.x-10,DECK-2,20,3,P.red);else{rect(c.x-9,c.y-9,18,18,"#9a7449");rect(c.x-9,c.y-1,18,2,"#5c4038");}}
    if(boss){const e=boss,ex=e.x+s;if(!e.stun||Math.floor(t*12)%2||ctx.reducedMotion){
      if(e.type==="lift"){rect(ex-14,DECK-20,28,15,P.gold);rect(ex-8,DECK-32,14,12,"#05070c");rect(ex-5,DECK-29,8,6,P.red);rect(ex+(e.v<0?-22:14),DECK-7,8,3,P.cream);rect(ex-12,DECK-7,8,7,"#05070c");rect(ex+4,DECK-7,8,7,"#05070c");}
      else{const f=Math.sin(t*14)*6;rect(ex-9,e.y-4,18,9,P.cream);rect(ex-20,e.y-3-f,12,3,"#aeb8c8");rect(ex+8,e.y-3-f,12,3,"#aeb8c8");rect(ex+(e.v>0?8:-14),e.y-1,6,3,P.gold);rect(ex+(e.v>0?4:-6),e.y-3,2,2,P.red);}}}
    if(!inv||Math.floor(inv*12)%2||ctx.reducedMotion)drawCat(x,y,face>0);
    if(L.water){rect(0,DECK-6,W,2,"#6fb0b8");for(let i=0;i<14;i++)rect((i*19+t*14)%W,DECK-3+i%2*3,9,1,"#6fb0b8");}
    if(L.dark){const lights=[[x,y-9,34]];if(bomb)lights.push([bomb.x,bomb.y,24]);for(const q of blasts)lights.push([q.x,q.y,80]);
      for(let gy=17;gy<H;gy+=8)for(let gx=0;gx<W;gx+=8)if(!lights.some(([lx,ly,r])=>Math.hypot(gx+4-lx,gy+4-ly)<r))rect(gx,gy,8,8,"#05070c");}
    if(bomb){bombArt(bomb.x+s,bomb.y,FUSE-bomb.age<.8);
      if(bomb.held){rect(x-13,y-28,26,5,"#05070c");rect(x-12,y-27,24*Math.min(1,bomb.age/FUSE),3,bomb.age>=FUSE*.55?P.red:P.gold);rect(x+1,y-29,1,7,P.cream);}}
    for(const q of blasts){const r=q.r*(1-q.t/.5);for(let i=0;i<12;i++){const an=i*Math.PI/6;rect(q.x+Math.cos(an)*r-3,q.y+Math.sin(an)*r-3,6,6,i%2?P.gold:P.red);}}
    if(clear&&n===8){const k=Math.min(1,clear/2);jet(W+30-k*90,50+k*40);}
    rect(0,0,W,17,"#05070c");text("DECK "+n+"/8",5,12);text("FUEL",112,12,P.cream,8,"right");rect(117,5,101,7,"#4a5264");rect(118,6,99*Math.max(0,fuel)/L.fuel,5,fuel<8?P.red:P.mint);
    if(boss){text(boss.type==="gull"?"SEAGULL":"FORKLIFT",5,29,P.cream,8);for(let i=0;i<boss.hp;i++)rect(58+i*9,23,7,5,P.red);}
    if(time<3.5&&!clear){text(L.name,W/2,45,P.gold,12,"center");text(L.tip,W/2,59,P.cream,8,"center");if(n===1)text("TAP TO LIGHT, TAP TO TOSS",W/2,73,P.cream,8,"center");}
  }
  return {step,draw,get cleared(){return cleared;}};
 },ctx);}});
})();
