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
import "../cabinet/games/fuse-trail.js";
import "../cabinet/games/bolt-stack.js";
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
  getContext(){return {
    fillRect(...args){assert.ok(args.every(Number.isFinite));},
    fillText(s,x,y){assert.ok(Number.isFinite(x)&&Number.isFinite(y));},
    beginPath(){},moveTo(){},lineTo(){},closePath(){},ellipse(){},fill(){},stroke(){},
    bezierCurveTo(){},quadraticCurveTo(){},save(){},restore(){},translate(){},scale(){},rotate(){},drawImage(){},
    createRadialGradient(){return {addColorStop(){}};},
  };}

}
test("all seven cartridges render, accept input, score safely, finish, and clean up",()=>{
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
      const result=A.loadCartridge(game.id,{title:game.title,best:0,reducedMotion:true,controls:["jelly-escape","fuse-trail"].includes(game.id)?"maze":undefined,actionLabel:"ACTION",audio:{play(){},stop(){},unlock(){}},feedback(){},scoring:{checkpoint(n){assert.ok(Number.isFinite(n)&&n>=checkpoint);checkpoint=n;},award(id){assert.ok(game.achievements.some(a=>a.id===id));awards.push(id);}},finish:n=>submitted.push(n)});
      assert.equal(result.ok,true,game.id);const session=result.session;
      session.mount(host);session.start();
      const controls = host.children[2];
      if (game.id === "thunder-squadron") {
        assert.equal(controls.className, "tb-controls directions");
        assert.deepEqual(controls.children.map(button => button.textContent), ["◀", "▲", "▼", "▶", "ACTION"]);
      }
      if (game.id === "fuse-trail") assert.equal(controls.className, "tb-controls handheld compact");
      if (game.id === "jelly-escape") assert.equal(controls.className, "tb-controls handheld");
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
      if(!["jelly-escape","fuse-trail","bolt-stack"].includes(game.id))assert.ok(session.score>0,game.id+" should earn points during automated play");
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

test("the handheld pad and right thumb buttons keep independent contacts", () => {
  const callbacks = new Map();
  const samples = [];
  let id = 0, time = 0;
  globalThis.requestAnimationFrame = callback => {
    callbacks.set(++id, callback);
    return id;
  };
  globalThis.cancelAnimationFrame = handle => callbacks.delete(handle);
  globalThis.document = { createElement: tag => new Node(tag) };
  globalThis.window = new Node("window");
  const frame = () => {
    time += 1000 / 60 + .001;
    const batch = [...callbacks.values()];
    callbacks.clear();
    for (const callback of batch) callback(time);
  };
  const session = A.makeGame(api => ({
    draw() {},
    step() { samples.push([...api.held]); },
  }), { title: "Handheld input test", controls: "maze", audio: { play() {} }, scoring: {} });

  try {
    const host = new Node("host");
    session.mount(host);
    session.start();
    frame();
    const [pad, thumb] = host.children[2].children;
    const [up, down] = thumb.children;
    pad.getBoundingClientRect = () => ({ left: 0, top: 0, width: 132, height: 132 });
    pad.emit("pointerdown", { pointerId: 1, clientX: 22, clientY: 66 });
    up.emit("pointerdown", { pointerId: 2 });
    frame();
    assert.deepEqual(samples.at(-1), ["left", "up"]);

    // Sliding onto Up retains it when the other thumb releases its Up button.
    pad.emit("pointermove", { pointerId: 1, clientX: 66, clientY: 22 });
    up.emit("lostpointercapture", { pointerId: 2 });
    frame();
    assert.deepEqual(samples.at(-1), ["up"]);
    pad.emit("pointerup", { pointerId: 1 });
    frame();
    assert.deepEqual(samples.at(-1), []);

    // One thumb can hold the same direction as an arrow key.
    down.emit("pointerdown", { pointerId: 3 });
    window.emit("keydown", { key: "ArrowDown" });
    down.emit("pointercancel", { pointerId: 3 });
    frame();
    assert.deepEqual(samples.at(-1), ["down"]);
    window.emit("keyup", { key: "ArrowDown" });
    frame();
    assert.deepEqual(samples.at(-1), []);

    pad.emit("pointerdown", { pointerId: 4, clientX: 110, clientY: 66 });
    session.pause();
    session.resume();
    frame();
    frame();
    assert.deepEqual(samples.at(-1), []);
  } finally {
    session.stop();
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  }
});
