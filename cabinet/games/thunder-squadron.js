(() => {
 const A=globalThis.ThunderBucket;
 A.registerCartridge({...A.cartridgeById("thunder-squadron"),installed:true,create(ctx){return A.makeGame(a=>{
  const {W,H,P,clamp,random,hit,rect,text,sprite}=a;
  let x=W/2,t=0,spawn=.3,fire=0,waveHits=0,cleared=0,touched=false,inv=0,tight=false,enemy=[],shots=[],rain=[];
  const craft=["..b..",".bbb.","bbgbb","b.b.b","..y.."], drone=[".rrr.","rwrwr","rrrrr",".r.r."];
  function step(dt){
    t+=dt;inv=Math.max(0,inv-dt);
    const move=+a.held.has("right")-+a.held.has("left");if(move)x+=move*155*dt;else if(a.ptr.down)x+=(a.ptr.x-x)*Math.min(1,dt*24);
    const span=tight?9:17;x=clamp(x,span+7,W-span-7);if(a.action){tight=!tight;a.sound("bounce");}
    fire-=dt;if(fire<=0){fire=tight?.19:.27;for(const n of [-1,0,1])shots.push({x:x+n*span,y:H-29,vx:tight?0:n*30});}
    spawn-=dt;if(spawn<=0){const bx=random(20,W-20);enemy.push({x:bx,base:bx,y:-13,p:random(0,7),hp:a.stage>2&&Math.random()<.25?2:1,age:0,fired:false});spawn=Math.max(.31,.78-a.stage*.055);}
    for(let i=shots.length-1;i>=0;i--){const s=shots[i];s.y-=210*dt;s.x+=s.vx*dt;if(s.y<0||s.x<0||s.x>W)shots.splice(i,1);}
    for(let i=enemy.length-1;i>=0;i--){const e=enemy[i];e.age+=dt;e.y+=(30+a.stage*4)*dt;e.x=clamp(e.base+Math.sin(e.age*2+e.p)*22,8,W-8);
      if(!e.fired&&e.y>60){e.fired=true;rain.push({x:e.x,y:e.y,vx:clamp((x-e.x)*.3,-35,35)});}
      let dead=false;for(let j=shots.length-1;j>=0;j--){let s=shots[j];if(Math.abs(e.x-s.x)<10&&Math.abs(e.y-s.y)<8){shots.splice(j,1);if(--e.hp<=0){enemy.splice(i,1);a.add(tight?30:20);a.sound("pickup");waveHits++;dead=true;break;}a.sound("bounce");}}
      if(dead)continue;
      if(e.y>H+12){enemy.splice(i,1);continue;}
      if(!inv&&e.y>H-39&&e.y<H-12&&Math.abs(e.x-x)<span+7){enemy.splice(i,1);inv=1.4;touched=true;a.damage();}
    }
    for(let i=rain.length-1;i>=0;i--){const r=rain[i];r.x+=r.vx*dt;r.y+=(95+a.stage*7)*dt;if(r.y>H+5){rain.splice(i,1);continue;}if(!inv&&r.y>H-30&&r.y<H-10&&[-1,0,1].some(n=>Math.abs(x+n*span-r.x)<7)){rain.splice(i,1);inv=1.4;touched=true;a.damage();}}
    if(waveHits>=12){waveHits-=12;cleared++;a.add(100);if(!touched)a.award("thunder-squadron-clear");if(cleared>=3)a.award("thunder-squadron-ace");touched=false;a.next();}
  }
  function draw(){a.bg("#17243b");for(let i=0;i<48;i++){const sx=(i*73)%W,sy=(i*47+t*(8+i%3*4))%H;rect(sx,sy,1+i%2,1+i%2,i%4===0?P.blue:"#425571");}
    for(const s of shots)rect(s.x-1,s.y,2,7,P.gold);
    for(const r of rain){rect(r.x-2,r.y-4,4,8,P.red);rect(r.x-1,r.y-3,2,2,P.cream);}
    for(const e of enemy){sprite(drone,e.x-7,e.y-6,3,{r:e.hp>1?P.purple:P.red,w:P.cream});}
    if(!inv||Math.floor(inv*10)%2||ctx.reducedMotion)for(const n of [-1,0,1])sprite(craft,x+n*(tight?9:17)-5,H-28,2,{b:P.blue,g:P.cream,y:P.gold});
    text("WAVE "+a.stage+"  "+waveHits+"/12",6,12);text(tight?"FOCUS":"WIDE",W-6,12,P.gold,9,"right");
  }
  return {step,draw};
 },ctx);}});
})();
