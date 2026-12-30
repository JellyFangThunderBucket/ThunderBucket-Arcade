import assert from "node:assert/strict";
import {test} from "node:test";
import "../cabinet/catalog.js";
import "../cabinet/runtime.js";
import "../cabinet/game-engine.js";
import "../cabinet/games/bucket-panic.js";
import "../cabinet/games/thunder-squadron.js";
import "../cabinet/games/brickfang.js";
import "../cabinet/games/jelly-escape.js";
import "../cabinet/games/timber-trouble.js";
import "../cabinet/games/fighting-31.js";
const A=globalThis.ThunderBucket;
class Node {
  constructor(tag){this.tag=tag;this.children=[];this.events=new Map();this.textContent="";this.hidden=false;}
  addEventListener(type,fn){if(!this.events.has(type))this.events.set(type,new Set());this.events.get(type).add(fn);}
  removeEventListener(type,fn){this.events.get(type)?.delete(fn);}
  emit(type,props={}){for(const fn of [...(this.events.get(type)||[])])fn({target:this,preventDefault(){},stopPropagation(){},...props});}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  get lastChild(){return this.children.at(-1);}
  setAttribute(){}
  focus(){}
  matches(){return false;}
  getContext(){return {fillRect(...args){assert.ok(args.every(Number.isFinite));},fillText(s,x,y){assert.ok(Number.isFinite(x)&&Number.isFinite(y));}};}
}
test("all six modules register, render, accept input, score safely, finish, and clean up",()=>{
  let seed=23681;
  const originalRandom=Math.random;
  Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  const callbacks=new Map();let nextId=0,now=0;
  globalThis.requestAnimationFrame=fn=>{callbacks.set(++nextId,fn);return nextId;};
  globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
  globalThis.document={createElement:tag=>new Node(tag)};
  globalThis.window=new Node("window");
  function frame(){now+=1000/60;const batch=[...callbacks.values()];callbacks.clear();for(const fn of batch)fn(now);}
  try{
    for(const game of A.CARTRIDGES){
      let submitted=[],checkpoint=0,awards=[];
      const host=new Node("host");
      const result=A.loadCartridge(game.id,{title:game.title,best:0,reducedMotion:true,controls:game.id==="jelly-escape"?"maze":undefined,actionLabel:"ACTION",audio:{play(){},stop(){},unlock(){}},feedback(){},scoring:{checkpoint(n){assert.ok(Number.isFinite(n)&&n>=checkpoint);checkpoint=n;},award(id){assert.ok(game.achievements.some(a=>a.id===id));awards.push(id);}},finish:n=>submitted.push(n)});
      assert.equal(result.ok,true,game.id);const session=result.session;
      session.mount(host);session.start();
      for(let k=0;k<60;k++)frame();
      session.pause();assert.equal(callbacks.size,0,game.id);
      session.resume();assert.equal(callbacks.size,1,game.id);
      for(let k=0;k<60*240&&!session.finished;k++){
        const timer=k%180;
        if(timer===0)window.emit("keydown",{key:"ArrowLeft"});
        if(timer===45)window.emit("keyup",{key:"ArrowLeft"});
        if(timer===60)window.emit("keydown",{key:"ArrowRight"});
        if(timer===105)window.emit("keyup",{key:"ArrowRight"});
        if(timer===110)window.emit("keydown",{key:"ArrowUp"});
        if(timer===155)window.emit("keyup",{key:"ArrowUp"});
        if(k%140===0)window.emit("keydown",{key:" "});
        if(k%140===1)window.emit("keyup",{key:" "});
        frame();
      }
      if(!session.finished){const end=host.children[3].children[1];end.emit("click");}
      assert.equal(submitted.length,1,game.id);
      assert.equal(submitted[0],session.score,game.id);
      assert.equal(checkpoint,session.score,game.id);
      if(game.id!=="jelly-escape")assert.ok(session.score>0,game.id+" should earn points during automated play");
      assert.equal(callbacks.size,0,game.id);
      A.releaseActive();
      assert.equal(host.children.length,0,game.id);
      assert.ok([...window.events.values()].every(s=>s.size===0),game.id+" leaks input");
      console.log(game.title,JSON.stringify({score:session.score,awards,finished:session.finished}));
    }
  }finally{A.releaseActive();Math.random=originalRandom;delete globalThis.window;delete globalThis.document;delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame;}
});

test("Jelly Escape generates reachable keys and can clear a maze by following routes",()=>{
  const originalMake=A.makeGame, originalRandom=Math.random;
  let seed=111, stage=1, score=0, damages=0, awards=[],walls,keys,exit,player;
  Math.random=()=>((seed=(seed*1664525+1013904223)>>>0)/4294967296);
  const P=A.gameMath.P, N=15;
  const tile=(x,y)=>Math.floor((y-32)/14)*N+Math.floor((x-7)/14);
  const api={...A.gameMath,held:new Set(),swipe:null,get stage(){return stage;},
    rect(x,y,w,h,c){
      if(w===14&&h===14&&c===P.navy)walls.add(tile(x,y));
      if(w===5&&h===5&&c===P.gold)keys.add(tile(x,y));
      if(w===12&&h===12)exit=tile(x,y);
    },
    sprite(rows,x,y){if(rows[0]===".ppp.")player=tile(x,y);},
    text(){},bg(){},sound(){},notice(){},add(n){score+=n;},
    damage(){damages++;},next(){stage++;},award(id){awards.push(id);}
  };
  A.makeGame=(factory)=>factory(api);
  function read(model){walls=new Set();keys=new Set();model.draw();}
  const steps=[["left",-1,0],["right",1,0],["up",0,-1],["down",0,1]];
  function route(from,targets){
    const seen=new Set([from]),q=[[from,null]];
    for(let i=0;i<q.length;i++){
      const [k,first]=q[i];if(targets.has(k))return first;
      for(const [dir,dx,dy] of steps){
        const x=k%N+dx,y=Math.floor(k/N)+dy,n=y*N+x;
        if(x>=0&&x<N&&y>=0&&y<N&&!walls.has(n)&&!seen.has(n)){seen.add(n);q.push([n,first||dir]);}
      }
    }
    return null;
  }
  try{
    const model=A.inspectCartridge("jelly-escape").cartridge.create({reducedMotion:true});
    for(let i=0;i<450&&stage===1;i++){
      read(model);
      for(const target of [...keys,exit])assert.ok(player===target||route(player,new Set([target])),"collectible unreachable");
      const dir=route(player,keys.size?keys:new Set([exit]));
      assert.ok(dir,"no path to target");
      api.held=new Set([dir]);model.step(.13);
    }
    assert.equal(stage,2);assert.ok(score>=375);assert.ok(damages<3);
    console.log("Jelly Escape maze cleared", {score,damages,awards});
  }finally{A.makeGame=originalMake;Math.random=originalRandom;}
});

test("Fighting 31 can clear the bilge and climb to the engine room",()=>{
  const originalMake=A.makeGame;
  let stage=1, score=0, damages=0, awards=[], player=null, wrecks=[], texts=[];
  const api={...A.gameMath,held:new Set(),ptr:{x:112,y:128,down:false},action:false,
    get stage(){return stage;},get score(){return score;},
    rect(x,y,w,h){if(w===20&&h===7&&y===218)wrecks.push(x+10);},
    sprite(rows,x){if(rows[0]==="o....o...."||rows[0]==="....o....o")player=x+10;},
    text(s){texts.push(String(s));},bg(){},sound(){},notice(){},
    add(n){score+=n;},damage(){damages++;},next(){stage++;},award(id){awards.push(id);},finish(){}
  };
  A.makeGame=(factory)=>factory(api);
  function read(){wrecks=[];texts=[];player=null;api.action=false;model.draw();}
  function tap(){api.action=true;model.step(1/60);api.action=false;}
  try{
    var model=A.inspectCartridge("fighting-31").cartridge.create({reducedMotion:true});
    read();
    assert.deepEqual(wrecks,[90,150,195]);
    assert.ok(texts.includes("THE BILGE"));
    let phase="seek",hold=0;
    for(let i=0;i<60*50&&stage===1;i++){
      read();
      const target=wrecks[0];
      if(target==null){api.held=new Set();model.step(1/60);continue;}
      const stand=target-28;
      if(phase==="seek"){
        api.held=new Set();
        if(player<stand-4)api.held.add("right");
        else if(player>stand+4)api.held.add("left");
        if(player!=null&&Math.abs(player-stand)<6){api.held=new Set(["right"]);tap();phase="cook";hold=0;continue;}
        model.step(1/60);
      }else if(phase==="cook"){
        api.held=new Set();hold++;
        if(hold>140){tap();phase="wait";hold=0;continue;}
        model.step(1/60);
      }else{
        api.held=new Set();hold++;
        if(hold>50)phase="seek";
        model.step(1/60);
      }
    }
    assert.equal(stage,2);
    assert.equal(damages,0);
    assert.ok(score>=600);
    assert.ok(awards.includes("fighting-31-fuel"));
    read();
    assert.ok(texts.includes("ENGINE ROOM"));
    console.log("Fighting 31 bilge cleared",{score,damages,awards});
  }finally{A.makeGame=originalMake;}
});

test("Fighting 31 marks the last deck as cleared and finishes the ending with or without input", () => {
  const create = A.inspectCartridge("fighting-31").cartridge.create;
  const originalMake = A.makeGame;
  try {
    for (const continueEarly of [false, true]) {
      let frame = 0, gullX, finishingFrame, promptFrame;
      let score = 0, damage = 0, finishes = 0;
      const awards = [];
      const api = {
        ...A.gameMath,
        stage: 8,
        held: new Set(),
        ptr: { x: 112, down: true },
        action: false,
        rect(x, _y, w, h) { if (w === 18 && h === 9) gullX = x + 9; },
        text(text) { if (text === "TAP TO CONTINUE") promptFrame ??= frame; },
        bg() {}, sound() {}, notice() {}, sprite() {},
        add(points) { score += points; },
        damage() { damage++; },
        award(stamp) { awards.push(stamp); },
        finish() { finishes++; finishingFrame = frame; },
      };
      A.makeGame = factory => factory(api);
      const model = create({ reducedMotion: true });
      assert.equal(model.cleared, false);
      let phase = "light", started = 0;
      // Follow the gull's position and play the final deck at the normal tick rate.
      while (frame < 60 * 60 && !finishes) {
        gullX = undefined;
        model.draw();
        api.action = false;
        if (model.cleared) {
          assert.ok(awards.includes("fighting-31-home"));
          if (promptFrame != null && continueEarly) api.action = true;
        } else {
          api.ptr.x = Math.max(20, Math.min(204, (gullX ?? 112) - 28));
          const elapsed = (frame - started) / 60;
          if (phase === "light" || (phase === "toss" && elapsed > 2.3)) {
            api.action = true;
            phase = phase === "light" ? "toss" : "wait";
            started = frame + 1;
          } else if (phase === "wait" && elapsed > 1.03) {
            phase = "light";
            continue;
          }
        }
        model.step(1 / 60);
        frame++;
      }
      assert.equal(finishes, 1);
      assert.equal(model.cleared, true);
      assert.ok(promptFrame != null);
      assert.equal(finishingFrame === promptFrame, continueEarly);
      assert.equal(awards.filter(stamp => stamp === "fighting-31-home").length, 1);
      assert.ok(score >= 1000);
      assert.ok(damage < 3);
    }
  } finally {
    A.makeGame = originalMake;
  }
});

test("quick directional taps are consumed once and blur cancels pending moves", () => {
  const callbacks = new Map();
  let id = 0, time = 0, moves = 0;
  globalThis.requestAnimationFrame = callback => {
    callbacks.set(++id, callback);
    return id;
  };
  globalThis.cancelAnimationFrame = handle => callbacks.delete(handle);
  globalThis.document = { createElement: tag => new Node(tag) };
  globalThis.window = new Node("window");
  const frame = () => {
    time += 20;
    const batch = [...callbacks.values()];
    callbacks.clear();
    for (const callback of batch) callback(time);
  };
  const session = A.makeGame(api => ({
    draw() {},
    step() { if (api.held.has("left")) moves++; },
  }), { title: "Input test", audio: { play() {} }, scoring: {} });
  try {
    const host = new Node("host");
    session.mount(host);
    session.start();
    const [left] = host.children[2].children;
    left.emit("pointerdown", {pointerId: 1});
    left.emit("pointerup", {pointerId: 1});
    frame();
    frame();
    frame();
    assert.equal(moves, 1);
    left.emit("pointerdown", {pointerId: 2});
    window.emit("blur");
    frame();
    assert.equal(moves, 1);
  } finally {
    session.stop();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  }
});
