import { byId, FIGHTERS, STAGES } from "./fighters.mjs";
import { SIM_VERSION } from "./combat.mjs";

export const SAVE_KEY = "thunderbucket.street-riot";
const VERSION = 2;
export const P1 = {
  left: "KeyA",
  right: "KeyD",
  up: "KeyW",
  down: "KeyS",
  light: "KeyJ",
  medium: "KeyK",
  heavy: "KeyL",
  special: "KeyU",
  super: "KeyI",
  guard: "KeyO",
  throw: "KeyH",
};
export const P2 = {
  left: "ArrowLeft",
  right: "ArrowRight",
  up: "ArrowUp",
  down: "ArrowDown",
  light: "Numpad1",
  medium: "Numpad2",
  heavy: "Numpad3",
  special: "Numpad4",
  super: "Numpad5",
  guard: "Numpad6",
  throw: "Numpad0",
};
export const GAMEPAD = {
  light: 0,
  medium: 2,
  heavy: 3,
  special: 1,
  super: 5,
  guard: 4,
  throw: 6,
};
export const DEFAULTS = {
  difficulty: 1,
  effects: 1,
  motion: false,
  shake: true,
  flashes: true,
  contrast: false,
  visibility: 1,
  music: 0.48,
  effectsVolume: 0.66,
  announcer: 0.72,
  simplified: true,
  leftHand: false,
  opacity: 0.9,
  size: 1,
  sensitivity: 0.21,
  touchSide: 0,
  touchBottom: 0,
  deadzone: 0.24,
  bindings: [P1, P2],
  pad: GAMEPAD,
};
const object = (value) =>
  value && typeof value === "object" && !Array.isArray(value);
function bound(value, fallback, min, max) {
  return Number.isFinite(value)
    ? Math.max(min, Math.min(max, value))
    : fallback;
}

export function normalize(raw) {
  const data = object(raw) ? raw : {};
  const prefs = object(data.prefs) ? data.prefs : {};
  const settings = { ...DEFAULTS };
  const bounds = {
    difficulty: [0, 4],
    effects: [0, 1],
    visibility: [0.8, 1.35],
    music: [0, 1],
    effectsVolume: [0, 1],
    announcer: [0, 1],
    opacity: [0.25, 1],
    size: [0.75, 1.35],
    sensitivity: [0.12, 0.54],
    touchSide: [0, 32],
    touchBottom: [0, 30],
    deadzone: [0.1, 0.7],
  };
  for (const [k, [min, max]] of Object.entries(bounds))
    settings[k] = bound(prefs[k], settings[k], min, max);
  for (const k of [
    "motion",
    "shake",
    "flashes",
    "contrast",
    "simplified",
    "leftHand",
  ])
    if (typeof prefs[k] === "boolean") settings[k] = prefs[k];
  settings.difficulty = Math.round(settings.difficulty);
  settings.bindings = [P1, P2].map((defaultMap, i) =>
    Object.fromEntries(
      Object.entries(defaultMap).map(([key, fallback]) => {
        const val = prefs.bindings?.[i]?.[key];
        return [
          key,
          typeof val === "string" &&
          /^[A-Za-z0-9]{2,20}$/.test(val) &&
          val !== "Escape"
            ? val
            : fallback,
        ];
      }),
    ),
  );
  settings.pad = Object.fromEntries(
    Object.entries(GAMEPAD).map(([k, v]) => [
      k,
      Math.round(bound(prefs.pad?.[k], v, 0, 31)),
    ]),
  );
  const completions = Object.fromEntries(
    Object.entries(object(data.completions) ? data.completions : {})
      .filter(([k]) => Object.hasOwn(byId, k))
      .map(([k, v]) => [k, Math.round(bound(v, 0, 0, 999))]),
  );
  const survival = object(data.survival) ? data.survival : {};
  const survivalRecord = {};
  for (const k of ["wins", "combo", "damage", "ticks"])
    survivalRecord[k] = Math.max(
      0,
      Math.round(bound(survival[k], 0, 0, 99999999)),
    );
  const unlocks = Array.isArray(data.unlocks)
    ? data.unlocks.filter((k) => k === "codex" || k === "founder")
    : [];
  if (data.version === 1 && data.cleared) unlocks.push("founder", "codex");
  return {
    version: VERSION,
    prefs: settings,
    completions,
    survival: survivalRecord,
    unlocks: [...new Set(unlocks)],
    replay: validReplay(data.replay) ? data.replay : null,
  };
}
export function readSave(storage) {
  try {
    const src = JSON.parse(storage.getItem(SAVE_KEY) ?? "null");
    return {
      data: normalize(src?.version > VERSION ? null : src),
      write: !(src?.version > VERSION),
    };
  } catch {
    return { data: normalize(null), write: true };
  }
}
export function saveGame(storage, session) {
  if (!session.write) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(session.data));
    return true;
  } catch {
    return false;
  }
}
export function campaign(fighter, stage) {
  const common = FIGHTERS.filter(
    (f) => !f.unlock && f.id !== fighter.id && f.id !== fighter.rival,
  );
  const opponents = common.map((f, i) => ({
    opponent: f.id,
    stage: STAGES[(stage + i) % 5].id,
  }));
  if (fighter.rival !== "founder")
    opponents.push({
      opponent: fighter.rival,
      stage: STAGES[4].id,
      rival: true,
    });
  opponents.push({ opponent: "founder", stage: "underground", boss: true });
  return opponents;
}
export function awardVictory(save, fighter) {
  save.completions[fighter] = (save.completions[fighter] ?? 0) + 1;
  for (const unlock of ["codex", "founder"])
    if (!save.unlocks.includes(unlock)) save.unlocks.push(unlock);
}
export function validReplay(replay) {
  if (
    !object(replay) ||
    replay.version !== SIM_VERSION ||
    !object(replay.config) ||
    !Object.hasOwn(byId, replay.config.p1) ||
    !Object.hasOwn(byId, replay.config.p2) ||
    !STAGES.some((stage) => stage.id === replay.config.stage) ||
    !Array.isArray(replay.frames) ||
    replay.frames.length > 22000
  )
    return false;
  const { colors, seed, mode, rounds, intro, startHP, startMeter } =
    replay.config;
  if (
    colors !== undefined &&
    (!Array.isArray(colors) ||
      colors.length !== 2 ||
      colors.some((n) => n !== 0 && n !== 1))
  )
    return false;
  if (
    seed !== undefined &&
    (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
  )
    return false;
  if (mode !== undefined && !["versus", "arcade", "survival"].includes(mode))
    return false;
  if (rounds !== undefined && rounds !== 1 && rounds !== 2) return false;
  if (
    intro !== undefined &&
    (!Number.isInteger(intro) || intro < 0 || intro > 200)
  )
    return false;
  if (
    startHP != null &&
    (!Number.isInteger(startHP) ||
      startHP < 1 ||
      startHP > byId[replay.config.p1].health)
  )
    return false;
  if (
    startMeter !== undefined &&
    (!Number.isInteger(startMeter) || startMeter < 0 || startMeter > 100)
  )
    return false;
  let ticks = 0;
  return (
    replay.frames.length > 0 &&
    replay.frames.every(
      (row) =>
        Array.isArray(row) &&
        row.length === 3 &&
        row.every(Number.isInteger) &&
        row[0] > 0 &&
        row[0] <= 32767 &&
        row[1] >= 0 &&
        row[1] <= 2047 &&
        row[2] >= 0 &&
        row[2] <= 2047 &&
        (ticks += row[0]) <= 65000,
    )
  );
}
export function recorder(config) {
  const data = {
    version: SIM_VERSION,
    config: JSON.parse(JSON.stringify(config)),
    frames: [],
  };
  let overflow = false;
  return {
    push(a, b) {
      if (overflow) return;
      const prev = data.frames.at(-1);
      if (prev && prev[1] === a && prev[2] === b && prev[0] < 32767) prev[0]++;
      else if (data.frames.length < 22000) data.frames.push([1, a, b]);
      else overflow = true;
    },
    result: () => (overflow ? null : data),
  };
}
export function playback(replay) {
  let at = 0,
    used = 0;
  return () => {
    const row = replay.frames[at];
    if (!row) return null;
    if (++used >= row[0]) {
      at++;
      used = 0;
    }
    return [row[1], row[2]];
  };
}
