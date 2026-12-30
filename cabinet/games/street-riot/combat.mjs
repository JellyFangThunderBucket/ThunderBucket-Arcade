import { byId, BUTTON as B, METER } from "./fighters.mjs";
import { readInput, resolveCommand } from "./commands.mjs";

export const SIM_VERSION = 1;
export const TICK = 1 / 60;
export const LEFT = 30;
export const RIGHT = 914;
const MAX_AIR_HITS = 3;
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const approach = (n, goal, by) =>
  n < goal ? Math.min(goal, n + by) : Math.max(goal, n - by);

export function rect(f, box) {
  if (!box) return null;
  const [x, y, w, h] = box;
  return {
    l: f.x + (f.face === 1 ? x : -x - w),
    t: f.y + y,
    r: f.x + (f.face === 1 ? x + w : -x),
    b: f.y + y + h,
  };
}
export function overlap(a, b) {
  return !!(a && b && a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t);
}
export function hitbox(f) {
  const a = f.attack;
  return a && a.age >= a.move.startup && a.age < a.move.startup + a.move.active
    ? rect(f, a.move.hitbox)
    : null;
}
export function hurtboxes(f) {
  if (
    f.inv > 0 ||
    f.state === "down" ||
    f.state === "ko" ||
    (f.attack?.move.evade && f.attack.age <= f.attack.move.evade)
  )
    return [];
  const w = f.def.width,
    h = f.def.height;
  const seated = f.crouch && !f.air;
  const body = seated
    ? [-w - 1, -h * 0.63, 2 * w + 2, h * 0.36]
    : [-w, -h * 0.86, 2 * w, h * 0.63];
  const feet = [-w - 3, -h * 0.33, 2 * w + 6, h * 0.33];
  const head = seated
    ? [-w + 1, -h * 0.72, w * 1.68, h * 0.2]
    : [-w * 0.69, -h, w * 1.4, h * 0.22];
  const active = hitbox(f);
  return [
    rect(f, body),
    rect(f, feet),
    rect(f, head),
    ...(f.attack?.move.hurt === "extend" &&
    active &&
    f.attack.move.level !== "throw"
      ? [
          rect(f, [
            9,
            f.attack.move.hitbox[1] + 5,
            Math.max(6, f.attack.move.hitbox[2] - 9),
            12,
          ]),
        ]
      : []),
  ];
}

function body(id, x, face, color, hp, meter) {
  const def = byId[id];
  if (!def) throw new RangeError("Unknown Street Riot fighter");
  return {
    def,
    x,
    y: 0,
    px: x,
    py: 0,
    vx: 0,
    vy: 0,
    face,
    color,
    hp: hp ?? def.health,
    meter: meter ?? 0,
    state: "idle",
    stateTime: 0,
    attack: null,
    input: 0,
    buffer: null,
    directions: [],
    crouch: false,
    air: false,
    stun: 0,
    down: 0,
    inv: 0,
    heat: 0,
    heatTime: 0,
    combo: 0,
    comboDamage: 0,
    scale: 1,
    highestCombo: 0,
    totalDamage: 0,
    airHits: 0,
    lastAdvantage: 0,
    techUntil: -1,
    charge: 0,
    chargeUntil: -1,
    wake: 0,
    recovery: 0,
  };
}

function show(s, name, f, flavor = null) {
  s.events.push({ type: "text", name, x: f?.x, y: f?.y, flavor, tick: s.tick });
}

export function match(config = {}) {
  const settings = {
    p1: config.p1 ?? "cody",
    p2: config.p2 ?? "rook",
    colors: config.colors ?? [0, 0],
    stage: config.stage ?? "foundry",
    seed: (config.seed ?? 84391) >>> 0,
    mode: config.mode ?? "versus",
    simplified: config.simplified ?? true,
    rounds: config.rounds ?? 2,
    intro: config.intro ?? 106,
    startHP: config.startHP ?? null,
    startMeter: config.startMeter ?? 0,
    training: { meter: false, counter: false, ...config.training },
  };
  const s = {
    version: SIM_VERSION,
    settings,
    tick: 0,
    fightTicks: 0,
    round: 1,
    wins: [0, 0],
    phase: settings.intro > 0 ? "intro" : "fight",
    phaseTime: settings.intro,
    timer: 99 * 60,
    winner: null,
    roundWinner: null,
    freeze: 0,
    shots: [],
    events: [],
    first: false,
    fighters: [
      body(
        settings.p1,
        375,
        1,
        settings.colors[0],
        settings.startHP,
        settings.startMeter,
      ),
      body(settings.p2, 567, -1, settings.colors[1], null, settings.startMeter),
    ],
  };
  if (s.phase === "intro") show(s, "ROUND ONE");
  return s;
}

function state(f, name) {
  if (name === f.state) return;
  f.state = name;
  f.stateTime = 0;
}
function begin(s, f, id) {
  const move = f.def.moves[id];
  if (
    !move ||
    move.cost > f.meter ||
    ((move.level === "throw" || id === "super") && f.air)
  )
    return false;
  f.attack = {
    id,
    move,
    age: 0,
    spent: false,
    connected: false,
    pulse: 0,
    armor: move.armor ?? 0,
  };
  f.crouch = id.startsWith("low");
  f.buffer = null;
  f.meter -= move.cost ?? 0;
  f.recovery = 0;
  state(f, "attack");
  if (f.wake > 0) show(s, "REVERSAL", f);
  s.events.push({ type: "sound", name: "swish", strength: move.effect });
  if (move.cost) {
    s.freeze = Math.max(s.freeze, 13);
    s.events.push({
      type: "super",
      name: move.name,
      x: f.x,
      y: f.y - 48,
      color: f.color ? f.def.alt : f.def.color,
      style: move.sequence,
      face: f.face,
    });
  }
  if (move.reset) f.meter = Math.min(METER, f.meter + 11);
  return true;
}

function advance(s, f, opponent) {
  f.stateTime++;
  if (f.inv > 0) f.inv--;
  if (f.wake > 0) f.wake--;
  if (f.heatTime > 0) f.heatTime--;
  else f.heat = 0;
  if (f.stun > 0) f.stun--;
  if (f.recovery > 0) f.recovery--;
  if (f.state === "wake" && f.recovery === 0) state(f, "idle");
  if (f.down > 0 && !f.air && --f.down === 0 && f.state === "down") {
    f.inv = 13;
    f.wake = 18;
    f.recovery = 8;
    f.vx = 0;
    state(f, "wake");
  }
  if (opponent.stun === 0 && !opponent.down && !opponent.air && f.combo) {
    f.combo = 0;
    f.comboDamage = 0;
    f.scale = 1;
  }
  if (
    f.attack &&
    ++f.attack.age >=
      f.attack.move.startup + f.attack.move.active + f.attack.move.recovery
  ) {
    f.attack = null;
    state(f, f.air ? "fall" : "idle");
  }
  if (f.stun || f.down || f.recovery) {
    f.vx = approach(f.vx, 0, 0.21);
    return;
  }
  if (f.state === "hit" || f.state === "block")
    state(f, f.air ? "fall" : "idle");
  if (
    !f.attack &&
    !f.air &&
    f.state !== "dash" &&
    f.state !== "backdash" &&
    f.state !== "jumpStart"
  ) {
    f.face = f.x < opponent.x ? 1 : -1;
  }
  const id = resolveCommand(f, s.tick, s.settings.simplified);
  if (id) {
    const from = f.attack;
    const target = id.startsWith("low") ? id.slice(3).toLowerCase() : id;
    const throwChord =
      id === "throw" &&
      from?.age <= 2 &&
      ["light", "medium", "lowLight", "lowMedium"].includes(from.id);
    if (
      (!from ||
        throwChord ||
        (from.connected &&
          from.move.cancel.includes(target) &&
          from.id !== id)) &&
      f.state !== "jumpStart" &&
      begin(s, f, id)
    )
      return;
  }
  if (f.attack) {
    const a = f.attack;
    const nextPulse = a.move.pulses?.[a.pulse + 1];
    if (nextPulse !== undefined && a.age >= a.move.startup + nextPulse) {
      a.spent = false;
      a.pulse++;
    }
    if (a.age === a.move.startup && a.move.shot) {
      s.shots.push({
        x: f.x + f.face * 20,
        y: f.y - 48,
        vx: f.face * a.move.shot,
        life: 145,
        move: a.move,
        owner: f,
        power: a.move.cost ? 16 : 10,
      });
      s.events.push({ type: "sound", name: "projectile" });
    }
    if (!f.air)
      f.vx =
        a.age < a.move.startup + a.move.active && a.move.travel
          ? a.move.travel * f.face
          : approach(f.vx, 0, 0.55);
    return;
  }
  const raw = f.input;
  const dx = Number(Boolean(raw & B.right)) - Number(Boolean(raw & B.left));
  if (f.state === "jumpStart") {
    if (f.stateTime >= 4) {
      f.vy = -f.def.jump;
      f.vx = dx * (f.def.walk + 1.08);
      f.air = true;
      f.crouch = false;
      state(f, "rise");
      s.events.push({ type: "sound", name: "jump" });
    }
    return;
  }
  if (f.air) {
    f.vx = clamp(f.vx + dx * 0.11, -4.6, 4.6);
    state(f, f.vy < 0 ? "rise" : "fall");
    return;
  }
  f.crouch = !!(raw & B.down);
  if (raw & B.up && !(raw & B.guard)) {
    f.vx *= 0.55;
    state(f, "jumpStart");
    return;
  }
  if (f.state === "dash" || f.state === "backdash") {
    if (f.stateTime < (f.state === "dash" ? 14 : 15)) {
      f.vx *= 0.955;
      return;
    }
    state(f, "idle");
  }
  if (f.requestDash?.until >= s.tick && !(raw & (B.guard | B.down))) {
    const dash = f.requestDash.dir === 6;
    f.vx = f.face * (dash ? f.def.dash : -f.def.dash * 0.88);
    f.requestDash = null;
    if (!dash) f.inv = 5;
    state(f, dash ? "dash" : "backdash");
    return;
  }
  if (raw & B.guard) {
    f.vx = approach(f.vx, 0, 0.65);
    state(f, f.crouch ? "lowGuard" : "guard");
    return;
  }
  f.vx = approach(
    f.vx,
    f.crouch ? 0 : dx * f.def.walk * (dx === f.face ? 1 : 0.76),
    dx ? f.def.accel : 0.67,
  );
  state(
    f,
    f.crouch ? "crouch" : dx ? (dx === f.face ? "walk" : "back") : "idle",
  );
}

function physics(s, f) {
  f.x = clamp(f.x + f.vx, LEFT + f.def.width, RIGHT - f.def.width);
  if (!f.air) {
    const cadence = f.state === "dash" ? 7 : 17;
    if (
      ["walk", "back", "dash", "backdash"].includes(f.state) &&
      Math.abs(f.vx) > 1 &&
      f.stateTime % cadence === 4
    )
      s.events.push({ type: "foot", x: f.x, y: 0, face: f.face });
    return;
  }
  f.y += f.vy;
  f.vy += 0.51 * Math.sqrt(f.def.mass);
  if (f.y >= 0) {
    f.y = f.vy = 0;
    f.air = false;
    f.airHits = 0;
    if (f.state === "ko") f.vx *= 0.4;
    else if (f.down) state(f, "down");
    else if (f.stun) state(f, "hit");
    else {
      f.attack = null;
      f.recovery = 4;
      state(f, "land");
    }
    s.events.push({
      type: "land",
      x: f.x,
      y: 0,
      face: f.face,
      heavy: !!f.down,
    });
  }
}
function separate(a, b) {
  if (Math.abs(a.y - b.y) > 58) return;
  const sign = a.x <= b.x ? 1 : -1;
  let gap = a.def.width + b.def.width - Math.abs(a.x - b.x) - 2;
  if (gap <= 0) return;
  const ax = a.x;
  a.x = clamp(a.x - (sign * gap) / 2, LEFT + a.def.width, RIGHT - a.def.width);
  b.x = clamp(
    b.x + sign * (gap - Math.abs(ax - a.x)),
    LEFT + b.def.width,
    RIGHT - b.def.width,
  );
  gap = a.def.width + b.def.width - Math.abs(a.x - b.x) - 2;
  if (gap > 0)
    a.x = clamp(a.x - sign * gap, LEFT + a.def.width, RIGHT - a.def.width);
}

function defensiveState(s, src, dst, move) {
  if (move.level === "throw") return dst.techUntil >= s.tick ? "tech" : null;
  const defense = dst.attack?.move;
  if (
    ((defense?.stance && hitboxReady(dst)) ||
      (defense?.counter &&
        dst.attack.age < defense.startup &&
        dst.attack.age >= 3)) &&
    dst.y === 0
  )
    return "parry";
  if (dst.attack?.armor > 0) return "armor";
  if (dst.attack || dst.air || (dst.stun && dst.state === "hit")) return null;
  const back = src.x > dst.x ? B.left : B.right;
  if (!(dst.input & (B.guard | back)) && dst.state !== "block") return null;
  if (
    (move.level === "low" && !dst.crouch) ||
    (move.level === "high" && dst.crouch)
  )
    return null;
  return "block";
}
function hitboxReady(f) {
  return (
    f.attack.age >= f.attack.move.startup &&
    f.attack.age < f.attack.move.startup + f.attack.move.active
  );
}
function impact(s, src, dst, move, effect, x, y) {
  s.events.push({
    type: "impact",
    effect,
    x,
    y,
    face: src.x <= dst.x ? 1 : -1,
    color: src.color ? src.def.alt : src.def.color,
    sound: move.sound,
    attack: move.effect,
    style: move.sequence,
  });
}
function points(s, dst, amount) {
  if (s.settings.mode === "training") return;
  dst.hp = Math.max(0, dst.hp - amount);
}
function strike(s, { src, dst, move, attack, box }) {
  if (attack) attack.spent = true;
  const sign = src.x <= dst.x ? 1 : -1;
  const x = dst.x - sign * dst.def.width * 0.58;
  const y = Math.min(
    dst.y - 8,
    Math.max(dst.y - dst.def.height, (box.t + box.b) / 2),
  );
  const def = defensiveState(s, src, dst, move);
  if (def === "tech") {
    src.attack = dst.attack = null;
    src.stun = dst.stun = 13;
    src.vx = -sign * 3.8;
    dst.vx = sign * 3.8;
    state(src, "block");
    state(dst, "block");
    show(s, "THROW ESCAPE", dst);
    impact(s, src, dst, move, "block", x, y);
    return;
  }
  if (def === "parry") {
    const isCody = dst.def.id === "cody";
    dst.meter = clamp(dst.meter + (isCody ? 35 : 20), 0, METER);
    src.attack = dst.attack = null;
    src.stun = 23;
    src.vx = -sign * 3.5;
    state(src, "hit");
    dst.inv = 5;
    state(dst, "idle");
    show(s, "REVERSAL", dst);
    impact(s, src, dst, move, "counter", x, y);
    s.freeze = Math.max(s.freeze, 7);
    return;
  }
  if (def === "block") {
    if (attack) attack.connected = true;
    dst.attack = null;
    dst.stun = move.blockstun;
    dst.vx = sign * move.push * 0.65;
    if (move.shot || move.cost || move.travel)
      points(
        s,
        dst,
        Math.min(Math.max(0, dst.hp - 1), Math.floor(move.damage * 0.06)),
      );
    state(dst, "block");
    dst.lastAdvantage =
      (attack ? move.startup + move.active + move.recovery - attack.age : 0) -
      move.blockstun;
    src.lastAdvantage = -dst.lastAdvantage;
    dst.meter = Math.min(METER, dst.meter + 5);
    src.meter = Math.min(METER, src.meter + 4);
    impact(s, src, dst, move, "block", x, y);
    s.freeze = Math.max(s.freeze, 4);
    return;
  }
  if (def === "armor") {
    dst.attack.armor--;
    points(s, dst, Math.round(move.damage * 0.45));
    impact(s, src, dst, move, "armor", x, y);
    return;
  }
  if (dst.air && dst.airHits >= MAX_AIR_HITS) return;
  if (attack) attack.connected = true;
  const counter =
    s.settings.training.counter ||
    (dst.attack && dst.attack.age < dst.attack.move.startup);
  const punish =
    !counter &&
    dst.attack &&
    dst.attack.age >= dst.attack.move.startup + dst.attack.move.active;
  src.scale = Math.max(0.27, 1 - src.combo * 0.145);
  const tip = move.tip && Math.abs(src.x - dst.x) >= 52 ? 1.22 : 1;
  const heat =
    src.def.id === "ember" && (move.travel || move.cost)
      ? 1 + src.heat * 0.07
      : 1;
  const amount = Math.round(
    move.damage * src.scale * tip * heat * (counter ? 1.11 : 1),
  );
  points(s, dst, amount);
  src.combo++;
  src.comboDamage += amount;
  src.totalDamage += amount;
  src.highestCombo = Math.max(src.highestCombo, src.combo);
  src.meter = Math.min(
    METER,
    src.meter +
      (move.cost ? 0 : move.meter) +
      (counter && src.def.id === "cody" ? 9 : 0),
  );
  dst.meter = Math.min(METER, dst.meter + 4 + Math.floor(amount / 16));
  if (src.def.id === "ember") {
    src.heat = Math.min(4, src.heat + 1);
    src.heatTime = 125;
  }
  if (!s.first) {
    s.first = true;
    show(s, "FIRST STRIKE", src);
  }
  if (counter) show(s, "COUNTER", src);
  else if (punish) show(s, "PUNISH", src);
  dst.attack = null;
  dst.stun = move.hitstun + (counter ? 4 : 0);
  dst.lastAdvantage =
    (attack ? move.startup + move.active + move.recovery - attack.age : 0) -
    dst.stun;
  src.lastAdvantage = -dst.lastAdvantage;
  dst.recovery = 0;
  const push = move.push / dst.def.mass;
  dst.vx = sign * push;
  if (dst.x <= LEFT + dst.def.width || dst.x >= RIGHT - dst.def.width)
    src.vx = -sign * push * 0.48;
  state(dst, "hit");
  if (move.knockdown || dst.air) {
    dst.airHits += Number(dst.air);
    dst.vy = move.cost ? -7 : move.knockdown ? -4.7 : -3.5;
    dst.y = Math.min(-1, dst.y);
    dst.air = true;
    dst.down = Math.max(
      dst.down,
      move.knockdown ?? (dst.airHits >= MAX_AIR_HITS ? 20 : 0),
    );
  }
  impact(
    s,
    src,
    dst,
    move,
    counter && move.effect !== "super" ? "counter" : move.effect,
    x,
    y,
  );
  s.freeze = Math.max(s.freeze, move.stop + (counter ? 2 : 0));
}

function recognize(s) {
  const [a, b] = s.fighters;
  const attempts = [];
  for (const [src, dst] of [
    [a, b],
    [b, a],
  ]) {
    const attack = src.attack,
      box = hitbox(src);
    if (
      attack?.spent ||
      !box ||
      (attack.move.level === "throw" &&
        (dst.air || (dst.stun > 0 && dst.state === "hit")))
    )
      continue;
    if (hurtboxes(dst).some((h) => overlap(h, box))) {
      const move = attack.move;
      const early = move.pulses && attack.pulse < move.pulses.length - 1;
      const hit = move.pulses
        ? {
            ...move,
            damage: Math.round(move.damage * (early ? 0.225 : 0.72)),
            ...(early
              ? {
                  push: 0.4,
                  knockdown: 0,
                  hitstun: 17,
                  stop: 5,
                  effect: "heavy",
                  sound: "strike",
                }
              : {}),
          }
        : move;
      attempts.push({ src, dst, move: hit, attack, box });
    }
  }
  for (const projectile of s.shots) {
    if (!projectile.life) continue;
    projectile.x += projectile.vx;
    if (--projectile.life <= 0 || projectile.x < LEFT || projectile.x > RIGHT) {
      projectile.life = 0;
      continue;
    }
    const src = projectile.owner,
      dst = src === a ? b : a,
      power = projectile.power;
    const box = {
      l: projectile.x - power,
      r: projectile.x + power,
      t: projectile.y - power,
      b: projectile.y + power,
    };
    if (hurtboxes(dst).some((h) => overlap(h, box))) {
      projectile.life = 0;
      attempts.push({ src, dst, move: projectile.move, box });
    }
  }
  if (s.shots.length > 1) {
    for (let i = 0; i < s.shots.length; i++)
      for (let j = i + 1; j < s.shots.length; j++) {
        const p = s.shots[i],
          q = s.shots[j];
        if (
          !p.life ||
          !q.life ||
          p.owner === q.owner ||
          Math.abs(p.x - q.x) > p.power + q.power
        )
          continue;
        p.life = q.life = 0;
        impact(s, p.owner, q.owner, p.move, "block", (p.x + q.x) * 0.5, p.y);
      }
  }
  if (s.shots.some((p) => !p.life)) s.shots = s.shots.filter((p) => p.life);
  for (const hit of attempts) strike(s, hit);
}

function endRound(s) {
  const [a, b] = s.fighters;
  const left = s.timer ? a.hp : a.hp / a.def.health;
  const right = s.timer ? b.hp : b.hp / b.def.health;
  const winner = left === right ? -1 : left > right ? 0 : 1;
  s.roundWinner = winner;
  s.phase = "roundEnd";
  s.phaseTime = 117;
  if (winner >= 0) {
    s.wins[winner]++;
    const champion = s.fighters[winner],
      loser = s.fighters[1 - winner];
    state(champion, "victory");
    state(loser, "ko");
    show(s, s.timer ? "KNOCKOUT" : "TIME UP", loser);
    if (champion.hp === champion.def.health) show(s, "PERFECT", champion);
  } else show(s, "DRAW");
}
function newRound(s) {
  const [a, b] = s.fighters;
  const settings = s.settings;
  s.round++;
  s.phase = "intro";
  s.phaseTime = settings.intro || 65;
  s.first = false;
  s.timer = 99 * 60;
  s.roundWinner = null;
  s.shots = [];
  s.fighters = [
    body(a.def.id, 375, 1, a.color, null, a.meter),
    body(b.def.id, 567, -1, b.color, null, b.meter),
  ];
  s.fighters.forEach((f, i) => {
    f.highestCombo = [a, b][i].highestCombo;
    f.totalDamage = [a, b][i].totalDamage;
  });
  show(
    s,
    s.round === 2 && Math.max(...s.wins) < settings.rounds - 1
      ? "ROUND TWO"
      : s.round === 2 && s.wins[0] !== s.wins[1] && settings.rounds === 2
        ? "ROUND TWO"
        : "FINAL ROUND",
  );
}

export function step(s, left = 0, right = 0) {
  s.tick++;
  s.events.length = 0;
  const [a, b] = s.fighters;
  if (s.phase === "done") return s.events;
  a.px = a.x;
  a.py = a.y;
  b.px = b.x;
  b.py = b.y;
  if (s.phase === "intro") {
    a.stateTime++;
    b.stateTime++;
    if (--s.phaseTime <= 0) {
      s.phase = "fight";
      show(s, "FIGHT");
    }
    return s.events;
  }
  if (s.freeze > 0) {
    readInput(a, left, s.tick);
    readInput(b, right, s.tick);
    for (const f of s.fighters) if (f.buffer) f.buffer.tick++;
    s.freeze--;
    return s.events;
  }
  if (s.phase === "roundEnd") {
    physics(s, a);
    physics(s, b);
    a.vx *= 0.77;
    b.vx *= 0.77;
    a.stateTime++;
    b.stateTime++;
    if (--s.phaseTime <= 0) {
      if (Math.max(...s.wins) >= s.settings.rounds) {
        s.phase = "done";
        s.winner = s.wins[0] > s.wins[1] ? 0 : 1;
        show(s, s.winner === 0 ? "YOU WIN" : "YOU LOSE", s.fighters[s.winner]);
      } else newRound(s);
    }
    return s.events;
  }
  s.fightTicks++;
  if (s.settings.mode !== "training") s.timer--;
  else if (s.settings.training.meter) a.meter = b.meter = METER;
  if (!a.air && !a.attack && !a.stun && a.x !== b.x)
    a.face = a.x < b.x ? 1 : -1;
  if (!b.air && !b.attack && !b.stun && a.x !== b.x)
    b.face = b.x < a.x ? 1 : -1;
  readInput(a, left, s.tick);
  readInput(b, right, s.tick);
  advance(s, a, b);
  advance(s, b, a);
  physics(s, a);
  physics(s, b);
  separate(a, b);
  recognize(s);
  if (a.hp === 0 || b.hp === 0 || s.timer <= 0) endRound(s);
  return s.events;
}

export function resetTraining(s) {
  const { p1, p2, colors, startMeter } = s.settings;
  s.fighters = [
    body(p1, 421, 1, colors[0], null, startMeter),
    body(p2, 522, -1, colors[1], null, startMeter),
  ];
  s.freeze = 0;
  s.shots = [];
  s.first = false;
}
