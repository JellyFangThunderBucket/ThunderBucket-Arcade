import assert from "node:assert/strict";
import { test } from "node:test";
import { spawnSync } from "node:child_process";
import {
  BUTTON as B,
  FIGHTERS,
  STAGES,
} from "../cabinet/games/street-riot/fighters.mjs";
import {
  match,
  step,
  hitbox,
  hurtboxes,
  overlap,
  resetTraining,
} from "../cabinet/games/street-riot/combat.mjs";
import { motion } from "../cabinet/games/street-riot/commands.mjs";
import { createAI, think } from "../cabinet/games/street-riot/ai.mjs";
import {
  recorder,
  playback,
  validReplay,
  readSave,
  saveGame,
  normalize,
  campaign,
  awardVictory,
} from "../cabinet/games/street-riot/progress.mjs";
import { TouchInputs, stick } from "../cabinet/games/street-riot/input.mjs";

function ticks(s, count, a = 0, b = 0) {
  for (let i = 0; i < count; i++)
    step(
      s,
      typeof a === "function" ? a(i) : a,
      typeof b === "function" ? b(i) : b,
    );
  return s;
}
function near(settings = {}) {
  const s = match({ p1: "cody", p2: "rook", intro: 0, ...settings });
  const [a, b] = s.fighters;
  a.x = a.px = 440;
  b.x = b.px = 481;
  return s;
}
function jab(s, mask = B.light, opponent = 0) {
  step(s, mask, opponent);
  ticks(s, 12, 0, opponent);
  return s;
}
function snapshot(s) {
  return JSON.stringify({
    tick: s.tick,
    phase: s.phase,
    timer: s.timer,
    wins: s.wins,
    score: s.fighters.map((f) => f.totalDamage),
    bodies: s.fighters.map(
      ({
        x,
        y,
        vx,
        vy,
        hp,
        meter,
        state,
        heat,
        totalDamage,
        highestCombo,
      }) => ({
        x,
        y,
        vx,
        vy,
        hp,
        meter,
        state,
        heat,
        totalDamage,
        highestCombo,
      }),
    ),
  });
}

test("all eight fighter kits include authored normals, signature moves and super data", () => {
  assert.equal(new Set(FIGHTERS.map((f) => f.id)).size, 8);
  assert.equal(new Set(STAGES.map((f) => f.id)).size, 6);
  for (const f of FIGHTERS) {
    assert.equal(Object.keys(f.moves).length, 15);
    for (const m of Object.values(f.moves)) {
      assert.ok(m.startup >= 1 && m.active >= 1 && m.recovery >= 1);
      assert.ok(m.hitbox === null || m.hitbox.length === 4);
      assert.ok(m.pose && m.sound && m.effect);
    }
  }
  assert.equal(new Set(FIGHTERS.map((f) => f.moves.special.name)).size, 8);
  assert.equal(
    FIGHTERS.find((f) => f.id === "codex").moves.super.name,
    "MERGE CONFLICT",
  );
});

test("combat streams replay deterministically with a fixed seed and serialized inputs", () => {
  const config = {
    p1: "sable",
    p2: "ember",
    stage: "rain",
    seed: 6249,
    intro: 20,
  };
  const original = match(config),
    tape = recorder(config);
  const ai = [createAI(3, config.seed), createAI(4, config.seed + 3)];
  for (let i = 0; i < 7100 && original.phase !== "done"; i++) {
    const a = think(original, 0, ai[0]),
      b = think(original, 1, ai[1]);
    tape.push(a, b);
    step(original, a, b);
  }
  assert.ok(original.fighters.some((f) => f.totalDamage > 150));
  assert.ok(tape.result().frames.length < original.tick);
  const encoded = JSON.parse(JSON.stringify(tape.result()));
  assert.ok(validReplay(encoded));
  const copy = match(encoded.config),
    read = playback(encoded);
  for (let controls = read(); controls; controls = read())
    step(copy, ...controls);
  assert.equal(snapshot(copy), snapshot(original));
});

test("movement, active attack geometry and damage use the same stage coordinates", () => {
  const distant = match({ intro: 0 });
  jab(distant);
  assert.equal(distant.fighters[1].hp, distant.fighters[1].def.health);
  const s = near(),
    [a, b] = s.fighters;
  step(s, B.light);
  assert.equal(hitbox(a), null);
  for (let i = 0; i < 3; i++) step(s);
  assert.equal(hitbox(a), null);
  step(s);
  assert.ok(hurtboxes(b).some((box) => overlap(box, hitbox(a))));
  assert.ok(b.hp < b.def.health);
  assert.equal(a.attack.spent, true);
  ticks(s, 35);
  assert.equal(a.attack, null);
  assert.equal(a.state, "idle");
});

test("queued attack fires after recovery, but old queued inputs expire", () => {
  const s = match({ intro: 0 }),
    [a] = s.fighters;
  step(s, B.heavy);
  ticks(s, 36);
  step(s, B.light);
  assert.equal(a.attack.id, "heavy");
  ticks(s, 9);
  assert.equal(a.attack.id, "light");
  const stale = match({ intro: 0 });
  step(stale, B.heavy);
  ticks(stale, 9);
  step(stale, B.light);
  ticks(stale, 70);
  assert.equal(stale.fighters[0].attack, null);
});

test("quarter circles are facing-relative and a charged technique requires its held direction", () => {
  const s = near();
  ticks(s, 3, B.down);
  ticks(s, 2, B.down | B.right);
  ticks(s, 2, B.right);
  step(s, B.right | B.special);
  assert.equal(s.fighters[0].attack.id, "motion");
  assert.ok(!motion(s.fighters[0].directions, s.tick + 25, [2, 3, 6]));
  const reversed = near({ p2: "sable" });
  ticks(reversed, 2, 0, B.down);
  ticks(reversed, 3, 0, B.down | B.left);
  ticks(reversed, 2, 0, B.left);
  step(reversed, 0, B.left | B.special);
  assert.equal(reversed.fighters[1].attack.id, "motion");
  const g = near({ p1: "glacier", simplified: false });
  step(g, B.right | B.special);
  assert.equal(g.fighters[0].attack.id, "special");
  const charge = near({ p1: "glacier", simplified: false });
  ticks(charge, 30, B.left);
  step(charge, B.right | B.special);
  assert.equal(charge.fighters[0].attack.id, "forward");
});

test("dedicated guard distinguishes standing and low attacks, applies blockstun and preserves health", () => {
  const stand = near();
  jab(stand, B.light, B.guard);
  const [a, b] = stand.fighters;
  assert.equal(b.hp, b.def.health);
  assert.equal(b.state, "block");
  assert.equal(a.attack.connected, true);
  const low = near();
  jab(low, B.down | B.light, B.guard);
  assert.ok(low.fighters[1].hp < low.fighters[1].def.health);
  const crouch = near();
  jab(crouch, B.down | B.light, B.down | B.guard);
  assert.equal(crouch.fighters[1].hp, crouch.fighters[1].def.health);
  const overhead = near({ p1: "vesper" });
  jab(overhead, B.right | B.special, B.down | B.guard);
  ticks(overhead, 12, 0, B.down | B.guard);
  assert.ok(overhead.fighters[1].hp < overhead.fighters[1].def.health);
});

test("throws beat guard, allow a timed escape and lead to a finite knockdown", () => {
  const a = near();
  jab(a, B.throw, B.guard);
  assert.ok(a.fighters[1].hp < a.fighters[1].def.health);
  assert.ok(a.fighters[1].down > 0);
  ticks(a, 150);
  assert.equal(a.fighters[1].down, 0);
  assert.equal(a.fighters[1].state, "idle");
  const b = near();
  step(b, B.light | B.medium);
  ticks(b, 4);
  step(b, 0, B.throw);
  ticks(b, 9);
  assert.equal(b.fighters[1].hp, b.fighters[1].def.health);
  assert.equal(b.fighters[0].hp, b.fighters[0].def.health);
});

test("confirmed attack cancels scale damage and end cleanly", () => {
  const s = near();
  const [a, b] = s.fighters;
  step(s, B.light);
  ticks(s, 5);
  const afterLight = b.hp;
  assert.equal(a.combo, 1);
  step(s, B.medium);
  ticks(s, 17);
  assert.equal(a.combo, 2);
  assert.ok(afterLight - b.hp < a.def.moves.medium.damage);
  step(s, B.special);
  ticks(s, 22);
  assert.ok(a.highestCombo >= 2);
  ticks(s, 150);
  assert.equal(a.combo, 0);
  assert.equal(a.attack, null);
});

test("supers consume a full meter once, play their sequence and cap normal juggle hits", () => {
  const dry = near();
  step(dry, B.super);
  assert.equal(dry.fighters[0].attack, null);
  const rich = near({ startMeter: 100 });
  step(rich, B.super);
  assert.equal(rich.fighters[0].meter, 0);
  assert.ok(rich.freeze > 0);
  ticks(rich, 70);
  assert.equal(rich.fighters[0].highestCombo, 3);
  assert.ok(rich.fighters[1].hp < rich.fighters[1].def.health - 200);
  const aerial = near(),
    [a, b] = aerial.fighters;
  b.air = true;
  b.airHits = 3;
  b.y = -36;
  b.vy = 0;
  step(aerial, B.medium);
  ticks(aerial, 8);
  assert.equal(b.hp, b.def.health);
  assert.ok(aerial.fighters[0].attack);
});

test("round losses, timeouts, ties, and best-of-three victory resolve", () => {
  const s = near();
  s.fighters[1].hp = 17;
  jab(s);
  assert.equal(s.phase, "roundEnd");
  assert.deepEqual(s.wins, [1, 0]);
  ticks(s, 220);
  assert.equal(s.round, 2);
  s.fighters[0].hp = 40;
  s.timer = 1;
  step(s);
  assert.deepEqual(s.wins, [1, 1]);
  ticks(s, 220);
  assert.equal(s.round, 3);
  s.fighters[1].hp = 17;
  s.fighters[0].x = 433;
  s.fighters[1].x = 478;
  jab(s);
  ticks(s, 140);
  assert.equal(s.phase, "done");
  assert.equal(s.winner, 0);
  const tie = near();
  tie.timer = 1;
  step(tie);
  assert.equal(tie.roundWinner, -1);
  assert.deepEqual(tie.wins, [0, 0]);
});

test("training reset, record migration and future-version write protection", () => {
  const s = near({
    mode: "training",
    training: { meter: true, counter: true },
  });
  jab(s);
  assert.equal(s.fighters[1].hp, s.fighters[1].def.health);
  assert.equal(s.fighters[0].meter, 100);
  resetTraining(s);
  assert.equal(s.fighters[0].attack, null);
  assert.equal(s.fighters[0].combo, 0);
  const old = normalize({
    version: 1,
    cleared: true,
    completions: { cody: 1 },
    prefs: { music: 4, difficulty: 2.49 },
  });
  assert.deepEqual(old.unlocks, ["founder", "codex"]);
  assert.equal(old.prefs.music, 1);
  assert.equal(old.prefs.difficulty, 2);
  const future = readSave({
    getItem() {
      return '{"version":99}';
    },
    setItem() {
      assert.fail("future data overwritten");
    },
  });
  assert.equal(saveGame({}, future), false);
  const data = normalize({});
  awardVictory(data, "cody");
  assert.deepEqual(data.unlocks, ["codex", "founder"]);
  assert.ok(campaign(FIGHTERS[0], 0).some((f) => f.rival));
  assert.equal(campaign(FIGHTERS[0], 0).at(-1).opponent, "founder");
});

test("the arcade route can be won through normal combat inputs, including the rival and Founder", () => {
  const route = campaign(FIGHTERS[0], 0);
  const data = normalize(null);
  for (const [i, bout] of route.entries()) {
    const seed = bout.boss ? 501 : 500;
    const s = match({
      p1: "cody",
      p2: bout.opponent,
      stage: bout.stage,
      intro: 0,
      seed,
      mode: "arcade",
    });
    const player = createAI(4, seed * 31),
      opponent = createAI(
        Math.min(4, Math.max(1, Math.floor(i / 2) + (bout.boss ? 2 : 0))),
        seed,
      );
    for (let n = 0; n < 24000 && s.phase !== "done"; n++)
      step(s, think(s, 0, player), think(s, 1, opponent));
    assert.equal(s.phase, "done", bout.opponent);
    assert.equal(s.winner, 0, bout.opponent);
    assert.ok(s.fighters[0].totalDamage > 1000);
  }
  awardVictory(data, "cody");
  const store = {
    string: "",
    setItem(_key, value) {
      this.string = value;
    },
    getItem() {
      return this.string;
    },
  };
  assert.ok(saveGame(store, { data, write: true }));
  const saved = readSave(store).data;
  assert.equal(saved.completions.cody, 1);
  assert.deepEqual(saved.unlocks, ["codex", "founder"]);
});

test("independent touch pointers, directional sliding and quick attack taps persist for a combat tick", () => {
  const t = new TouchInputs();
  assert.equal(stick(0, 0.04, 0.21), 0);
  assert.equal(stick(0.76, 0.69, 0.21), B.right | B.down);
  t.set(5, B.right);
  assert.equal(t.read(), B.right);
  t.set(8, B.medium);
  t.release(8);
  t.set(5, B.right | B.down);
  assert.equal(t.read(), B.right | B.down | B.medium);
  assert.equal(t.read(), B.right | B.down);
  t.set(6, B.guard);
  assert.equal(t.read(), B.right | B.down | B.guard);
  t.release(5);
  assert.equal(t.read(), B.guard);
  t.clear();
  assert.equal(t.read(), 0);
});

test("the offline cartridge bundle matches the authored modules", () => {
  const check = spawnSync(
    process.execPath,
    ["scripts/build-street-riot.mjs", "--check"],
    { encoding: "utf8" },
  );
  assert.equal(check.status, 0, check.stderr);
});
