import { BUTTON as B, ATTACK, DIR } from "./fighters.mjs";

export function direction(mask, facing) {
  const x =
    (Number(Boolean(mask & B.right)) - Number(Boolean(mask & B.left))) * facing;
  const y = Number(Boolean(mask & B.up)) - Number(Boolean(mask & B.down));
  return 5 + x + y * 3;
}

export function readInput(f, mask, tick) {
  const pressed = mask & ~f.input;
  f.input = mask;
  const dir = direction(mask, f.face);
  const prev = f.directions.at(-1);
  if (!prev || prev.dir !== dir) f.directions.push({ dir, tick });
  if (f.directions.length > 24) f.directions.shift();
  f.charge = dir === 4 || dir === 1 ? f.charge + 1 : 0;
  if (f.charge >= 27) f.chargeUntil = tick + 10;
  if (pressed & DIR && (dir === 4 || dir === 6)) {
    const prior = f.lastTap;
    if (prior?.dir === dir && tick - prior.tick < 16)
      f.requestDash = { dir, until: tick + 6 };
    f.lastTap = { dir, tick };
  }
  if (pressed & ATTACK) {
    const tech = (mask & (B.light | B.medium)) === (B.light | B.medium);
    const order = [
      [B.super, "super"],
      [B.throw, "throw"],
      [B.special, "special"],
      [B.heavy, "heavy"],
      [B.medium, "medium"],
      [B.light, "light"],
    ];
    f.buffer = {
      id:
        tech && !(pressed & (B.super | B.special | B.heavy))
          ? "throw"
          : order.find(([bit]) => (pressed & bit) !== 0)[1],
      dir,
      tick,
      guard: !!(mask & B.guard),
    };
    if (f.buffer.id === "throw") f.techUntil = tick + 7;
  }
}

export function motion(history, tick, seq, window = 21) {
  let expected = seq.length - 1;
  for (let i = history.length - 1; i >= 0; i--) {
    const item = history[i];
    if (tick - item.tick > window) break;
    if (item.dir === seq[expected] && --expected < 0) return true;
  }
  return false;
}

export function resolveCommand(f, tick, simplified) {
  const input = f.buffer;
  if (!input || tick - input.tick > 9) return null;
  const { id, dir } = input;
  if (id === "special") {
    if (f.y < -4) return "airHeavy";
    if (
      (simplified && input.guard) ||
      motion(f.directions, input.tick, [2, 3, 6])
    )
      return "motion";
    if ([1, 2, 3].includes(dir)) return "stance";
    if (
      [6, 9].includes(dir) &&
      (f.def.moves.forward.motion !== "charge" ||
        simplified ||
        tick <= f.chargeUntil)
    )
      return "forward";
    return "special";
  }
  if (["light", "medium", "heavy"].includes(id)) {
    if (f.y < -4) return "air" + id[0].toUpperCase() + id.slice(1);
    if (dir <= 3) return "low" + id[0].toUpperCase() + id.slice(1);
  }
  return id;
}
