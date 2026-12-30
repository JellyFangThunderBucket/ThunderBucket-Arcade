(() => {
 const A=globalThis.ThunderBucket;
 A.registerCartridge({...A.cartridgeById("jelly-escape"),installed:true,create(ctx){return A.makeGame(a=>{
  const {W,H,P,rect,text,sprite,clamp}=a,N=15,C=14,OX=7,OY=32;
  const dirs={left:[-1,0],right:[1,0],up:[0,-1],down:[0,1]},steps=Object.values(dirs);
  let map,player,exit,keys,robots,heading=null,wanted=null,moveClock=0,robotClock=0,remaining=60,inv=0,damaged=false,escaped=0;
  const cell=(x,y)=>y*N+x;
  function neighbors(k){let x=k%N,y=Math.floor(k/N);return steps.flatMap(([dx,dy])=>{let u=x+dx,v=y+dy;return u>=0&&u<N&&v>=0&&v<N&&!map[cell(u,v)]?[cell(u,v)]:[];});}
  function distances(from){let d=new Int16Array(N*N).fill(-1),q=[from];d[from]=0;for(let h=0;h<q.length;h++){let n=q[h];for(const k of neighbors(n))if(d[k]===-1){d[k]=d[n]+1;q.push(k);}}return d;}
  function generate(){
    map=new Uint8Array(N*N).fill(1);let stack=[cell(1,1)];map[stack[0]]=0;
    while(stack.length){const k=stack.at(-1),x=k%N,y=Math.floor(k/N);const options=steps.map(([dx,dy])=>[x+dx*2,y+dy*2,x+dx,y+dy]).filter(([nx,ny])=>nx>0&&ny>0&&nx<N-1&&ny<N-1&&map[cell(nx,ny)]);
      if(!options.length){stack.pop();continue;}const [nx,ny,mx,my]=options[Math.floor(Math.random()*options.length)];map[cell(mx,my)]=0;map[cell(nx,ny)]=0;stack.push(cell(nx,ny));}
    // Open a few cross-links so there are multiple routes, not a single corridor.
    for(let i=0;i<16;i++){let x=1+Math.floor(Math.random()*(N-2)),y=1+Math.floor(Math.random()*(N-2));if((x%2)!==(y%2)&&map[cell(x,y)])map[cell(x,y)]=0;}
    player=cell(1,1);let d=distances(player),open=Array.from(d.keys()).filter(k=>d[k]>=0).sort((a,b)=>d[b]-d[a]);exit=open[0];
    keys=new Set();for(let i=0;i<3;i++){const pool=open.filter(k=>d[k]>6&&k!==exit&&![...keys].some(j=>Math.abs(j%N-k%N)+Math.abs(Math.floor(j/N)-Math.floor(k/N))<4));if(pool.length)keys.add(pool[Math.floor(Math.random()*pool.length)]);}
    while(keys.size<3){const k=open.find(k=>k!==exit&&k!==player&&!keys.has(k));keys.add(k);}
    robots=[{pos:open[Math.floor(open.length*.22)],last:-1}];if(a.stage>=3)robots.push({pos:open[Math.floor(open.length*.4)],last:-1});heading=wanted=null;moveClock=0;robotClock=.8;remaining=65;inv=1.5;damaged=false;
  }
  generate();
  function step(dt){
    remaining-=dt;inv=Math.max(0,inv-dt);if(remaining<=0){damaged=true;a.damage();remaining=32;player=cell(1,1);heading=wanted=null;inv=2;}
    for (const key of a.held) if (Object.hasOwn(dirs, key)) wanted = key;
    if (a.swipe) wanted = a.swipe;
    moveClock-=dt;if(moveClock<=0){moveClock=.12;let go=dir=>{if(!dir)return -1;let [dx,dy]=dirs[dir],x=player%N+dx,y=Math.floor(player/N)+dy;return x>=0&&x<N&&y>=0&&y<N&&!map[cell(x,y)]?cell(x,y):-1;};let next=go(wanted);if(next>=0){heading=wanted;player=next;}else if((next=go(heading))>=0)player=next;
      if(keys.delete(player)){a.add(75);a.sound("pickup");if(!keys.size)a.notice("EXIT OPEN");}
      if(!keys.size&&player===exit){escaped++;a.add(150+Math.floor(remaining)*2);if(!damaged)a.award("jelly-escape-clean");if(escaped>=3)a.award("jelly-escape-three");a.next();generate();return;}
    }
    robotClock-=dt;if(robotClock<=0){robotClock=Math.max(.20,.39-a.stage*.018);let d=distances(player);for(const r of robots){let ns=neighbors(r.pos).filter(k=>k!==r.last);if(!ns.length)ns=neighbors(r.pos);if(ns.length){ns.sort((i,j)=>d[i]-d[j]);let next=Math.random()<.22?ns[Math.floor(Math.random()*ns.length)]:ns[0];r.last=r.pos;r.pos=next;}}}
    if(!inv&&robots.some(r=>r.pos===player)){damaged=true;a.damage();player=cell(1,1);heading=wanted=null;inv=2;}
  }
  function draw(){
    a.bg("#e9e6d6");
    for(let y=0;y<N;y++)for(let x=0;x<N;x++){let px=OX+x*C,py=OY+y*C;if(map[cell(x,y)]){rect(px,py,C,C,P.navy);rect(px+1,py+1,C-2,C-3,"#7888a7");rect(px+1,py+1,C-2,2,P.blue);}else{rect(px+6,py+6,2,2,"#d3d1c3");}}
    const at=k=>[OX+k%N*C,OY+Math.floor(k/N)*C];
    let [ex,ey]=at(exit);rect(ex+1,ey+1,12,12,keys.size?P.navy:P.mint);rect(ex+4,ey+3,6,10,keys.size?P.blue:P.gold);
    for(const k of keys){const [x,y]=at(k);rect(x+5,y+2,5,5,P.gold);rect(x+6,y+7,3,5,P.gold);rect(x+9,y+9,3,2,P.red);}
    for(const r of robots){const [x,y]=at(r.pos);sprite([".rrr.","rwrwr","rrrrr",".r.r."],x+2,y+3,2,{r:P.red,w:P.cream});}
    const [x,y]=at(player);if(!inv||Math.floor(inv*10)%2||ctx.reducedMotion)sprite([".ppp.","ppppp","pnpnp","ppppp",".p.p."],x+2,y+2,2,{p:P.purple,n:P.navy});
    text("KEYS "+(3-keys.size)+"/3",7,12,P.navy);text("TIME "+Math.ceil(remaining),W-7,12,P.navy,9,"right");text(keys.size?"FIND ALL THREE KEYS":"ESCAPE THROUGH THE DOOR",W/2,25,P.navy,8,"center");
  }
  return {step,draw};
 },ctx);}});
})();
