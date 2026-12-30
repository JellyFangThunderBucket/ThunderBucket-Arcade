import { BUTTON as B } from "./fighters.mjs";

export const DIFFICULTIES = [
  "Rookie",
  "Contender",
  "Professional",
  "Veteran",
  "Unyielding",
];
const PROFILES = [
  { delay: 24, block: 0.18, opening: 0.37, chain: 0.13, errors: 0.32 },
  { delay: 18, block: 0.33, opening: 0.48, chain: 0.3, errors: 0.24 },
  { delay: 14, block: 0.46, opening: 0.62, chain: 0.52, errors: 0.16 },
  { delay: 10, block: 0.62, opening: 0.72, chain: 0.71, errors: 0.11 },
  { delay: 8, block: 0.75, opening: 0.8, chain: 0.82, errors: 0.075 },
];

function chance(cpu) {
  let n = cpu.seed;
  n ^= n << 13;
  n ^= n >>> 17;
  n ^= n << 5;
  cpu.seed = n >>> 0;
  return cpu.seed / 4294967296;
}

export function createAI(difficulty, seed) {
  return {
    profile: PROFILES[Math.min(4, Math.max(0, difficulty))],
    seed: seed || 1,
    observations: [],
    until: 0,
    choice: 0,
    pulse: 0,
    label: "SCOUT",
    habits: { rush: 0, projectile: 0 },
  };
}

export function think(s, index, cpu) {
  if (s.phase !== "fight") return 0;
  const me = s.fighters[index],
    enemy = s.fighters[1 - index];
  const forward = me.face === 1 ? B.right : B.left,
    back = me.face === 1 ? B.left : B.right;
  const projectile = s.shots.some(
    (p) =>
      p.owner === enemy &&
      Math.abs(p.x - me.x) < 180 &&
      (me.x - p.x) * p.vx > 0,
  );
  cpu.observations.push({
    x: enemy.x,
    air: enemy.air,
    crouch: enemy.crouch,
    guarding:
      enemy.state.includes("Guard") ||
      enemy.state === "guard" ||
      enemy.state === "block",
    attack: enemy.attack?.move ?? null,
    age: enemy.attack?.age ?? 0,
    stun: enemy.stun,
    projectile,
  });
  const delay = cpu.profile.delay;
  if (cpu.observations.length <= delay) return 0;
  const view = cpu.observations.shift();
  if (s.tick < cpu.until) {
    const pressed = cpu.pulse;
    cpu.pulse = 0;
    return cpu.choice | pressed;
  }
  const { block, opening, chain, errors } = cpu.profile;
  const dist = Math.abs(me.x - view.x),
    kind = me.def.tendency;
  const near = dist < me.def.moves.light.hitbox[2] + me.def.width + 10;
  const mid = dist < me.def.moves.medium.hitbox[2] + 24;
  const wall = me.x < 112 || me.x > 815;
  const press = chance(cpu),
    decision = chance(cpu),
    opportunity = chance(cpu);
  const danger =
    view.attack &&
    view.age < view.attack.startup + view.attack.active &&
    dist < 130;
  const punish =
    view.attack && view.age >= view.attack.startup + view.attack.active;
  cpu.habits.rush = cpu.habits.rush * 0.91 + (danger ? 0.09 : 0);
  cpu.habits.projectile =
    cpu.habits.projectile * 0.91 + (view.projectile ? 0.09 : 0);
  cpu.until = s.tick + 5 + Math.floor(chance(cpu) * 10 + delay * 0.28);
  cpu.choice = 0;
  cpu.pulse = 0;
  function decide(label, mask, pressButton = 0) {
    cpu.label = label;
    cpu.choice = mask;
    cpu.pulse = pressButton;
  }
  if (me.attack?.connected && decision < chain) {
    const next = me.attack.move.cancel;
    if (me.meter >= 100 && next.includes("super") && press < 0.55)
      decide("SUPER CANCEL", 0, B.super);
    else if (
      next.includes("special") &&
      (mid || kind === "zone") &&
      press < 0.7
    )
      decide("SPECIAL CANCEL", forward, B.special);
    else if (next.includes("heavy") && mid) decide("HEAVY LINK", 0, B.heavy);
    else if (next.includes("medium") && near)
      decide("MEDIUM LINK", 0, B.medium);
  } else if (me.stun || me.down)
    decide("RECOVER", B.guard | (view.attack?.level === "low" ? B.down : 0));
  else if (view.projectile && decision < block + 0.15) {
    if (kind === "rush" || kind === "adapt")
      decide("JUMP SHOT", forward | B.up);
    else decide("GUARD PROJECTILE", B.guard);
  } else if (
    danger &&
    decision <
      block +
        (kind === "counter"
          ? 0.16
          : kind === "adapt"
            ? cpu.habits.rush * 0.2
            : 0)
  ) {
    if (
      (kind === "counter" || kind === "adapt") &&
      !view.air &&
      press < 0.36 &&
      mid &&
      view.age < view.attack.startup
    )
      decide("REVERSAL", B.down, B.special);
    else if (view.attack.level === "throw" && press < 0.5)
      decide("BREAK THROW", back, B.throw);
    else
      decide(
        "READ GUARD",
        B.guard | (view.attack.level === "low" ? B.down : 0),
      );
  } else if (me.air && dist < 86 && decision < opening)
    decide("AIR CHECK", forward, press < 0.58 ? B.heavy : B.medium);
  else if (press < errors) decide("RESET SPACE", wall ? forward : back);
  else if (
    me.meter >= 100 &&
    mid &&
    (punish || view.stun > 0 || decision < 0.22)
  )
    decide("SUPER PUNISH", 0, B.super);
  else if (kind === "zone" && dist > 100 && decision < opening)
    decide("HOLD PERIMETER", 0, B.special);
  else if (near && view.guarding && decision < opening + 0.15)
    decide("THROW GUARD", 0, kind === "grapple" ? B.special : B.throw);
  else if (near && kind === "grapple" && decision < 0.63)
    decide("CLINCH", 0, B.special);
  else if (mid && decision < opening + (punish ? 0.23 : 0)) {
    if (kind === "spacing")
      decide("TIP PUNISH", 0, press < 0.6 ? B.special : B.medium);
    else if (kind === "pressure" || kind === "rush")
      decide(
        "KEEP PRESSURE",
        forward,
        press < 0.42 ? B.special : near ? B.light : B.medium,
      );
    else
      decide(
        punish ? "PUNISH" : "CHECK",
        press < 0.18 ? B.down : 0,
        press < 0.3 ? B.heavy : near ? B.light : B.medium,
      );
  } else if (dist < 82 && !wall && (kind === "zone" || kind === "spacing"))
    decide("BACK TO RANGE", back);
  else if (
    dist > 120 &&
    dist < 280 &&
    (kind === "rush" || kind === "adapt") &&
    opportunity < 0.21 + cpu.habits.projectile * 0.1
  )
    decide("ANGLE IN", forward | B.up);
  else decide("ADVANCE", forward);
  const pressed = cpu.pulse;
  cpu.pulse = 0;
  return cpu.choice | pressed;
}

export function dummy(s, config) {
  const [player, target] = s.fighters;
  const toward = target.x > player.x ? B.left : B.right;
  const away = toward === B.left ? B.right : B.left;
  let movement = 0;
  if (config.motion === "approach") movement = toward;
  if (config.motion === "retreat") movement = away;
  if (config.motion === "jump")
    movement = B.up | (s.fightTicks % 150 < 75 ? toward : away);
  if (config.motion === "jab" && s.fightTicks % 52 === 3) movement = B.light;
  if (config.guard === "high" || (config.guard === "after" && target.stun > 0))
    movement |= B.guard;
  if (config.guard === "low") movement |= B.guard | B.down;
  return movement;
}
