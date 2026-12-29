(() => {
 const A=globalThis.ThunderBucket;
 A.registerCartridge({...A.cartridgeById("brickfang"),installed:true,create(ctx){return A.makeGame(a=>{
  const {W,H,P,clamp,random,hit,rect,text}=a;
  let paddle=W/2,ball={x:paddle,y:H-29,vx:0,vy:0},bricks=[],served=false,snap=1,used=false,hadFang=false,cleared=0;
  function layout(){bricks=[];used=false;hadFang=false;const rows=Math.min(6,4+Math.floor(a.stage/2));for(let r=0;r<rows;r++)for(let c=0;c<8;c++){if(a.stage>1&&(c+r+a.stage)%7===0)continue;const hp=(r*3+c+a.stage)%5===0?2:1;hadFang||=hp===2;bricks.push({x:9+c*26,y:28+r*16,w:24,h:13,hp,color:[P.blue,P.gold,P.mint,P.purple,P.red][(r+c)%5]});}snap=1;}
  layout();
  function reset(){served=false;ball={x:paddle,y:H-29,vx:0,vy:0};}
  function step(dt){
    const dir=+a.held.has("right")-+a.held.has("left");if(dir)paddle+=dir*165*dt;else if(a.ptr.down)paddle+=(a.ptr.x-paddle)*Math.min(1,dt*24);paddle=clamp(paddle,23,W-23);
    if(!served){ball.x=paddle;ball.y=H-29;if(a.action){served=true;ball.vx=random(-55,55);ball.vy=-130-a.stage*7;a.sound("bounce");}return;}
    if(a.action&&snap){snap=0;used=true;ball.vy=-Math.max(110,Math.abs(ball.vy));ball.vx*=1.15;a.sound("zap");}
    const b=ball;
    // Small substeps protect against tunneling at higher stages.
    for(let k=0;k<3;k++){let oldX=b.x,oldY=b.y;b.x+=b.vx*dt/3;b.y+=b.vy*dt/3;
      if(b.x<4||b.x>W-4){b.x=clamp(b.x,4,W-4);b.vx=-b.vx;}if(b.y<19){b.y=19;b.vy=Math.abs(b.vy);}
      if(b.vy>0&&oldY<=H-20&&b.y>=H-20&&Math.abs(b.x-paddle)<=25){b.y=H-21;const speed=Math.min(228,Math.hypot(b.vx,b.vy)+3);const f=clamp((b.x-paddle)/23,-1,1);b.vx=f*speed*.85;b.vy=-Math.sqrt(speed*speed-b.vx*b.vx);snap=1;a.sound("bounce");}
      for(let i=bricks.length-1;i>=0;i--){const q=bricks[i];if(hit({x:b.x-3,y:b.y-3,w:6,h:6},q)){if(oldY+3<=q.y||oldY-3>=q.y+q.h){b.vy=-b.vy;b.y=oldY;}else{b.vx=-b.vx;b.x=oldX;}if(--q.hp===0){bricks.splice(i,1);a.add(30);a.sound("pickup");}else{a.add(10);a.sound("bounce");}break;}}
      if(b.y>H+6){a.damage();reset();break;}
    }
    if(!bricks.length){a.add(150);cleared++;if(hadFang)a.award("brickfang-clear");if(!used)a.award("brickfang-no-snap");a.next();layout();reset();}
  }
  function draw(){a.bg("#202c43");for(let i=0;i<W;i+=8)rect(i,17,4,1,"#596984");
    for(const b of bricks){rect(b.x,b.y,b.w,b.h,P.navy);rect(b.x+1,b.y+1,b.w-2,b.h-2,b.color);rect(b.x+2,b.y+2,b.w-4,2,P.cream);rect(b.x+2,b.y+b.h-3,b.w-4,2,"#8090a2");if(b.hp===2){rect(b.x+7,b.y+5,3,5,P.navy);rect(b.x+14,b.y+5,3,5,P.navy);}}
    rect(paddle-22,H-17,44,8,P.blue);rect(paddle-20,H-17,40,2,P.cream);rect(paddle-5,H-15,10,3,P.gold);rect(ball.x-3,ball.y-3,6,6,P.gold);rect(ball.x-2,ball.y-2,2,2,P.cream);
    text("BRICKS "+bricks.length,7,11);text(snap?"SNAP READY":"SNAP USED",W-7,11,P.gold,8,"right");if(!served){text("TAP SERVE",W/2,H-48,P.cream,10,"center");}
  }
  return {step,draw};
 },ctx);}});
})();
