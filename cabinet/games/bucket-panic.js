(() => {
 const A=globalThis.ThunderBucket;
 A.registerCartridge({...A.cartridgeById("bucket-panic"),installed:true,create(ctx){return A.makeGame(a=>{
  const {P,W,H,clamp,random,hit,rect,text,sprite}=a;
  let x=W/2, fall=[], spawn=.3, t=0, chain=0, caught=0, charge=0, inv=0, flash=0;
  const bolt=["..yy.","..y..",".yyy.","..y..",".y..."];
  function step(dt){
    t+=dt;inv=Math.max(0,inv-dt);flash=Math.max(0,flash-dt);
    const dir=+a.held.has("right")-+a.held.has("left");
    if(dir)x+=dir*155*dt;else if(a.ptr.down)x+=(a.ptr.x-x)*Math.min(1,dt*26);
    x=clamp(x,17,W-17);
    spawn-=dt;if(spawn<=0){const r=Math.random();fall.push({x:random(9,W-9),y:-10,kind:r<.19?"shard":r<.28?"star":"bolt",v:random(49,83)+Math.min(100,(a.stage-1)*11)});spawn=Math.max(.25,.73-(a.stage-1)*.055)*random(.7,1.25);}
    const bucket={x:x-15,y:H-31,w:30,h:24};
    for(let i=fall.length-1;i>=0;i--){const f=fall[i];f.y+=f.v*dt;
      if(hit(bucket,{x:f.x-5,y:f.y-5,w:10,h:10})){fall.splice(i,1);
        if(f.kind==="shard"){if(!inv){a.damage();chain=0;charge=0;inv=1;flash=.2;}}
        else{chain++;caught++;charge=Math.min(8,charge+1);a.add((f.kind==="star"?50:10)+Math.floor(chain/5)*5);a.sound(f.kind==="star"?"bonus":"pickup");if(charge===8)a.award("bucket-panic-full");if(chain>=25)a.award("bucket-panic-chain");if(caught%18===0)a.next();}
      }else if(f.y>H+8){fall.splice(i,1);if(f.kind!=="shard"){chain=0;charge=0;}}
    }
    if(a.action&&charge>=8){charge=0;a.add(80);a.notice("CHARGE BANKED");a.sound("bonus");}
  }
  function draw(){
    a.bg("#e9e6d6");
    for(let i=0;i<12;i++)for(let j=0;j<13;j++)rect(i*19+5,j*19+5,1,1,"#d8d7cc");
    for(let i=0;i<4;i++){const cx=(i*67+t*3)%260-12;rect(cx,24+i%2*10,40,6,"#b5c2cc");rect(cx+8,18+i%2*10,24,8,"#b5c2cc");}
    rect(0,H-8,W,8,P.navy);rect(0,H-11,W,3,P.blue);
    for(const f of fall){if(f.kind==="bolt")sprite(bolt,f.x-5,f.y-5,2,{y:P.gold});else if(f.kind==="star"){rect(f.x-2,f.y-7,4,14,P.purple);rect(f.x-7,f.y-2,14,4,P.purple);rect(f.x-2,f.y-2,4,4,P.white);}else{rect(f.x-5,f.y-5,10,10,P.red);rect(f.x-2,f.y-2,4,4,P.navy);}}
    if(!(inv>0&&Math.floor(inv*12)%2===0&&!ctx.reducedMotion)){
      rect(x-17,H-34,34,5,P.navy);rect(x-14,H-29,28,23,P.navy);rect(x-10,H-28,20,18,P.blue);rect(x-9,H-10-charge*2,18,charge*2,P.gold);rect(x-7,H-25,3,5,P.navy);rect(x+4,H-25,3,5,P.navy);rect(x-3,H-17,6,2,P.navy);
    }
    text("CHAIN "+chain,7,12,P.navy);text(charge===8?"BANK!":"CHG "+charge+"/8",W-7,12,P.navy,9,"right");
    if(flash>0&&!ctx.reducedMotion)rect(0,0,W,3,P.red);
  }
  return {step,draw};
 },ctx);}});
})();
