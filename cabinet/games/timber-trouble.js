(() => {
 const A=globalThis.ThunderBucket;
 A.registerCartridge({...A.cartridgeById("timber-trouble"),installed:true,create(ctx){return A.makeGame(a=>{
  const {W,H,P,clamp,random,hit,rect,text}=a;
  const ys=H-36,lanes=[48,112,176];
  let x=112,t=0,dist=0,lastPoint=0,spawn=.3,rows=[],jump=0,inv=0,clean=0,hops=0,lastStage=0;
  function step(dt){
    t+=dt;inv=Math.max(0,inv-dt);jump=Math.max(0,jump-dt);
    const dir=+a.held.has("right")-+a.held.has("left");if(dir)x+=dir*160*dt;else if(a.ptr.down)x+=(clamp(a.ptr.x,48,176)-x)*Math.min(1,dt*24);x=clamp(x,31,193);
    if(a.action&&!jump){jump=.66;a.sound("jump");}
    const speed=66+Math.min(95,(a.stage-1)*11);dist+=speed*dt/5;if(Math.floor(dist/5)>lastPoint){a.add((Math.floor(dist/5)-lastPoint)*5);lastPoint=Math.floor(dist/5);}
    spawn-=dt;if(spawn<=0){let safe=Math.floor(random(0,3)), obstacle=(safe+1+Math.floor(random(0,2)))%3;rows.push({y:-20,lane:obstacle,kind:Math.random()<.58?"log":"rock",pass:false});if(a.stage>=2&&Math.random()<.55)rows.push({y:-20,lane:3-safe-obstacle,kind:"log",pass:false});rows.push({y:-20,lane:safe,kind:"acorn",pass:false});spawn=Math.max(.65,1.3-a.stage*.045);}
    for(let i=rows.length-1;i>=0;i--){const r=rows[i],prev=r.y;r.y+=speed*dt;
      if(!r.pass&&prev<ys+5&&r.y>=ys-8&&Math.abs(x-lanes[r.lane])<24){if(r.kind==="acorn"){r.pass=true;a.add(25);a.sound("pickup");rows.splice(i,1);continue;}else if(jump>.10&&r.kind==="log"){r.pass=true;hops++;a.add(30+Math.min(30,hops*2));a.sound("bonus");}else if(!inv){r.pass=true;clean=0;hops=0;inv=1.4;a.damage();}}
      if(r.y>H+16)rows.splice(i,1);
    }
    clean+=dt;if(clean>=25)a.award("timber-trouble-dry");if(dist>=1609)a.award("timber-trouble-mile");
    if(Math.floor(dist/160)>lastStage){lastStage=Math.floor(dist/160);a.next();}
  }
  function draw(){
    a.bg("#a9cbd1");rect(0,0,17,H,"#527b65");rect(W-17,0,17,H,"#527b65");rect(17,0,4,H,"#dbce99");rect(W-21,0,4,H,"#dbce99");
    for(let i=0;i<12;i++){let y=(i*29+dist*5)%H;rect(3,y,10,8,P.mint);rect(W-13,y+5,9,6,P.mint);rect(32+(i*61)%160,y,12,2,"#d6e8e6");}
    for(const r of rows){let cx=lanes[r.lane],y=r.y;if(r.kind==="acorn"){rect(cx-4,y-3,8,9,P.gold);rect(cx-5,y-6,10,4,"#7b5b45");rect(cx,y-9,2,3,P.navy);}else if(r.kind==="rock"){rect(cx-18,y-5,36,11,P.navy);rect(cx-12,y-12,24,12,"#73849a");rect(cx-6,y-10,9,3,P.blue);}else{rect(cx-23,y-6,46,12,"#5c4038");rect(cx-20,y-5,40,9,"#bd916d");rect(cx-20,y-3,36,2,"#e6c7a1");rect(cx+15,y-5,6,9,"#805b4a");}}
    const lift=jump?Math.sin(jump/.66*Math.PI)*17:0;rect(x-12,ys+12,24,4,"#71969e");if(!inv||Math.floor(inv*10)%2||ctx.reducedMotion){rect(x-13,ys-7-lift,26,16,P.navy);rect(x-11,ys-7-lift,22,12,"#b88c65");rect(x-9,ys-5-lift,18,4,"#e8c798");rect(x+4,ys-6-lift,5,10,"#77503e");rect(x-5,ys-14-lift,10,10,P.navy);rect(x-3,ys-13-lift,6,6,P.cream);rect(x-5,ys-17-lift,10,4,P.red);}
    rect(0,0,W,17,P.navy);text(Math.floor(dist)+"m",6,12);text("HOPS "+hops,W-6,12,P.gold,9,"right");
  }
  return {step,draw};
 },ctx);}});
})();
