import assert from "node:assert/strict";
import "../cabinet/catalog.js";
import "../cabinet/runtime.js";
import "../cabinet/game-engine.js";
import "../cabinet/games/fighting-31-decks.js";
import "../cabinet/games/fighting-31-art.js";
import "../cabinet/games/fighting-31.js";

import { test } from "node:test";

const A = globalThis.ThunderBucket;

function harness(reducedMotion = true) {
  let stage = 1,
    time = 0,
    lives = 9,
    score = 0,
    finished = false;
  const stamps = new Set();
  const a = {
    ...A.gameMath,
    held: new Set(),
    ptr: { down: false },
    action: false,
    swipe: null,
    get stage() {
      return stage;
    },
    add(n) {
      score += n;
    },
    damage() {
      lives--;
      if (lives <= 0) finished = true;
    },
    sound() {},
    feedback() {},
    next() {
      stage++;
    },
    award(id) {
      stamps.add(id);
    },
    finish() {
      finished = true;
    },
  };
  const originalMake = A.makeGame;
  let m;
  try {
    A.makeGame = (fn) => fn(a);
    m = A.inspectCartridge("fighting-31").cartridge.create({ reducedMotion });
  } finally {
    A.makeGame = originalMake;
  }
  const read = () => m.inspect();
  function ticks(n, held = [], action = false) {
    a.held = new Set(held);
    for (let i = 0; i < n && !finished; i++) {
      a.action = action && i === 0;
      m.step(1 / 60);
      time++;
    }
    a.action = false;
  }
  function wait(max, check, gameInput = []) {
    for (let i = 0; i < max; i++) {
      if (check(read())) return true;
      ticks(1, gameInput);
    }
    return check(read());
  }
  function walk(x) {
    const initialStage = stage;
    let stalled = 0,
      jump = 0,
      last;
    for (let i = 0; i < 430; i++) {
      const p = read();
      if (
        stage !== initialStage ||
        m.cleared ||
        (Math.abs(p.x - x) < 5 && Math.abs(p.vx) < 36)
      )
        return true;
      if (
        last != null &&
        Math.abs(p.x - last) < 0.04 &&
        Math.abs(p.x - x) > 12 &&
        p.grounded
      )
        stalled++;
      else stalled = 0;
      if (stalled === 6) jump = 17;
      last = p.x;
      const input = Math.abs(p.x - x) < 5 ? [] : [p.x < x ? "right" : "left"];
      if (jump > 0) {
        input.push("jump");
        jump--;
      }
      ticks(1, input);
    }
    return false;
  }
  function near(y, py) {
    return Math.abs(y - py) < 7;
  }
  function floor() {
    const v = read();
    if (near(356, v.y) && v.grounded) return true;
    const choices = v.deck.ladders
      .filter((l) => near(v.y, l[1]))
      .sort((x, y) => Math.abs(x[0] - v.x) - Math.abs(y[0] - v.x));
    if (
      choices.length &&
      walk(choices[0][0]) &&
      wait(140, (p) => near(356, p.y) && p.grounded, ["down"])
    )
      return true;
    if (wait(75, (p) => near(356, p.y) && p.grounded)) return true;
    for (let pass = 0; pass < 3; pass++) {
      ticks(2, ["down", "jump"]);
      if (wait(70, (p) => near(356, p.y) && p.grounded)) return true;
    }
    return false;
  }
  function elevatedApproach(x, y) {
    if (stage === 3 && y === 234) {
      if (
        !walk(818) ||
        !wait(150, (p) => near(270, p.y) && p.grounded, ["up"]) ||
        !walk(845)
      )
        return false;
      ticks(24, ["right", "jump"]);
      return (
        wait(48, (p) => near(234, p.y) && p.grounded, ["right"]) && walk(x)
      );
    }
    if (stage === 7 && y === 212) {
      const lift = () => read().platforms.find((p) => p.moving);
      if (!walk(675) || !wait(420, () => lift().y >= 322)) return false;
      ticks(12, ["right", "jump"]);
      if (
        !wait(
          140,
          (p) => p.grounded && near(p.y, lift().y) && p.x > 662 && p.x < 742,
        )
      )
        return false;
      if (!wait(320, (p) => p.y < 229 && p.grounded)) return false;
      ticks(26, ["right", "jump"]);
      return (
        wait(45, (p) => near(212, p.y) && p.grounded, ["right"]) && walk(x)
      );
    }
    return false;
  }
  function reach(x, y) {
    const initialStage = stage;
    if (
      near(y, read().y) &&
      read().grounded &&
      walk(x) &&
      (stage !== initialStage || near(y, read().y))
    )
      return true;
    if (!floor()) return false;
    if (near(356, y)) return walk(x);
    const ladders = read()
      .deck.ladders.filter((v) => near(y, v[1]))
      .sort((a, b) => Math.abs(a[0] - x) - Math.abs(b[0] - x));
    if (!ladders.length) return elevatedApproach(x, y);
    for (const ladder of ladders) {
      if (!walk(ladder[0])) continue;
      if (!wait(155, (p) => near(y, p.y) && p.grounded, ["up"])) continue;
      if (walk(x) && (stage !== initialStage || near(y, read().y))) return true;
    }
    return false;
  }
  function toss(direction = "right", prep = 158) {
    assert.equal(read().bomb, null);
    ticks(1, [direction], true);
    ticks(prep);
    ticks(1, [direction], true);
    ticks(40);
  }
  return {
    m,
    read,
    ticks,
    wait,
    walk,
    reach,
    floor,
    toss,
    stamps,
    get stage() {
      return stage;
    },
    get time() {
      return time;
    },
    get lives() {
      return lives;
    },
    get score() {
      return score;
    },
    get finished() {
      return finished;
    },
  };
}

test("Fighting 31 can clear every deck with its normal controls, defeat both bosses and save the ending", () => {
  const game = harness();
  const { m, read, ticks, walk, reach, floor, toss } = game;
  const visited = [];
  for (let curr = 1; curr <= 8; curr++) {
    assert.equal(game.stage, curr);
    const { deck, objects } = read();
    visited.push(deck.name);
    for (const initial of objects.filter((o) => o.required)) {
      const hits = () =>
        read().objects.find((o) => o.x === initial.x && o.y === initial.y).hp;
      if (hits() <= 0) continue;
      assert.ok(
        reach(initial.x - 61, initial.y),
        `Cannot reach ${deck.name} target at ${initial.x}`,
      );
      toss();
      assert.ok(hits() <= 0, `Target survived on ${deck.name}`);
    }
    if (read().boss) {
      assert.ok(floor());
      assert.ok(walk(deck.arena[0] - 36));
      for (
        let tries = 0;
        tries < 25 && read().boss && !game.finished;
        tries++
      ) {
        const enemy = read().boss;
        walk(
          Math.max(
            deck.arena[0] - 45,
            Math.min(deck.arena[1] + 24, enemy.x - 67),
          ),
        );
        toss();
      }
      assert.equal(
        read().boss,
        null,
        `Could not clear the ${deck.boss} encounter`,
      );
    }
    assert.equal(read().open, true);
    reach(...deck.exit);
    assert.ok(
      game.stage !== curr || m.cleared,
      `Could not reach the ${deck.name} hatch`,
    );
    ticks(6);
  }
  assert.equal(visited.length, 8);
  assert.equal(new Set(visited).size, 8);
  assert.ok(m.cleared && game.lives > 0 && game.score > 8000);
  assert.deepEqual(
    game.stamps,
    new Set(["fighting-31-nerve", "fighting-31-fuel", "fighting-31-home"]),
  );
  assert.equal(game.finished, false);
  ticks(60 * 14);
  assert.equal(game.finished, true);
});

test("Jump height, fuse preparation, and the held-fuse penalty are distinct", () => {
  const short = harness();
  short.ticks(1, ["jump"]);
  short.ticks(19);
  const shortRise = 356 - short.read().y;
  const long = harness();
  long.ticks(20, ["jump"]);
  assert.ok(shortRise > 20 && 356 - long.read().y > shortRise + 5);

  const light = harness();
  light.ticks(1, [], true);
  light.ticks(10);
  light.ticks(1, [], true);
  assert.ok(light.wait(190, (p) => p.shock > 0));
  const heavy = harness();
  heavy.ticks(1, [], true);
  heavy.ticks(158);
  heavy.ticks(1, [], true);
  assert.ok(heavy.wait(90, (p) => p.shock > 0));
  assert.ok(heavy.read().shock > light.read().shock + 25);
  const mistake = harness();
  mistake.ticks(1, [], true);
  mistake.ticks(185);
  assert.equal(mistake.lives, 8);
});

test("An optional wreck conceals a reachable Stowaway Locker", () => {
  const game = harness();
  assert.ok(game.reach(325, 356));
  game.toss();
  assert.ok(game.reach(522, 356));
  game.toss();
  assert.equal(game.read().secrets, 1);
  const item = game.read().pickups[0];
  assert.ok(item);
  assert.ok(game.walk(item.x));
  game.ticks(24, ["jump"]);
  assert.equal(game.read().pickups.length, 0);
});
