import assert from "node:assert/strict";
import { test } from "node:test";
import "../cabinet/catalog.js";
import "../cabinet/runtime.js";
import "../cabinet/game-engine.js";
import "../cabinet/games/fuse-trail.js";
import "../cabinet/games/bolt-stack.js";
import "../cabinet/games/thunder-squadron.js";

const A = globalThis.ThunderBucket;

function harness(id, random = (lo, hi) => (lo + hi) / 2) {
  const draw = [],
    awards = new Set();
  let stage = 1,
    lives = 3,
    score = 0,
    finished = false;
  const a = {
    ...A.gameMath,
    held: new Set(),
    ptr: { x: 112, y: 221, down: false },
    random,
    action: false,
    swipe: null,
    get stage() {
      return stage;
    },
    get lives() {
      return lives;
    },
    add(points) {
      score += points;
    },
    damage() {
      if (--lives === 0) finished = true;
    },
    next() {
      stage++;
    },
    award(id) {
      awards.add(id);
    },
    finish() {
      finished = true;
    },
    sound() {},
    feedback() {},
    bg() {},
    rect(...item) {
      draw.push(["rect", ...item]);
    },
    sprite(...item) {
      draw.push(["sprite", ...item]);
    },
    text(...item) {
      draw.push(["text", ...item]);
    },
  };
  const make = A.makeGame;
  let model;
  try {
    A.makeGame = (factory) => factory(a);
    model = A.inspectCartridge(id).cartridge.create({ reducedMotion: true });
  } finally {
    A.makeGame = make;
  }

  function ticks(n) {
    for (let i = 0; i < n && !finished; i++) {
      model.step(1 / 60);
      a.action = false;
      a.swipe = null;
    }
  }
  function scene() {
    draw.length = 0;
    model.draw();
    return draw;
  }
  return {
    a,
    ticks,
    scene,
    awards,
    get score() {
      return score;
    },
    get finished() {
      return finished;
    },
  };
}

test("Fuse Trail accepts swipes, rejects reverse moves, grows, and speeds up after five sparks", () => {
  // Place successive sparks in front of the starting fuse on row seven.
  const g = harness("fuse-trail", () => 103);
  g.a.swipe = "right";
  g.ticks(1);
  g.a.swipe = "left";
  g.ticks(1);
  g.ticks(58);
  assert.equal(g.a.stage, 2);
  assert.equal(g.score, 75);
  assert.ok(
    g.scene().some(([kind, text]) => kind === "text" && text === "LONGEST 8"),
  );
  g.ticks(24);
  assert.equal(g.a.lives, 2);
  g.ticks(35);
  assert.equal(g.a.stage, 2);
  assert.ok(
    g
      .scene()
      .some(
        ([kind, text]) => kind === "text" && text === "SWIPE OR PRESS AN ARROW",
      ),
  );
  g.a.swipe = "left";
  g.ticks(13);
  const head = g
    .scene()
    .find(
      ([kind, , , w, h, color]) =>
        kind === "rect" && w === 10 && h === 10 && color === "#b6f2ac",
    );
  assert.equal(head[1], 14 + 6 * 14 + 2);
});

test("Bolt Stack trims overhang, rewards an aligned streak, and keeps the tower after a miss", () => {
  const g = harness("bolt-stack");
  function current() {
    return g
      .scene()
      .find(
        ([kind, , y, , , color]) =>
          kind === "rect" && y === 39 && color === "#a7b6bf",
      );
  }
  function placeAt(x) {
    for (let i = 0; i < 480; i++) {
      const hook = current();
      if (hook && Math.abs(hook[1] + 1 - x) < 1.15) {
        g.a.action = true;
        g.ticks(1);
        return;
      }
      g.ticks(1);
    }
    assert.fail("moving beam never reached the chosen position");
  }

  const [kind, , , , , color] = current();
  assert.equal(kind, "rect");
  assert.equal(color, "#a7b6bf");
  // First beam drops too far left and keeps only the overlapping portion.
  g.a.action = true;
  g.ticks(1);
  assert.equal(g.score, 30);
  assert.ok(
    g
      .scene()
      .some(
        ([type, x, y, w, h]) =>
          type === "rect" && x === 58 && y === 213 && w === 65 && h === 12,
      ),
  );
  // The narrower beam can miss the platform entirely on the far right.
  placeAt(175);
  assert.equal(g.score, 30);
  assert.equal(g.a.lives, 2);
  for (let j = 0; j < 4; j++) placeAt(90.5);
  assert.equal(g.a.stage, 2);
  assert.equal(g.score, 380);
  assert.ok(g.awards.has("bolt-stack-three"));
});

test("Thunder Squadron steers in two axes, including pointer drag, and shoots from the new position", () => {
  const g = harness("thunder-squadron");
  function center() {
    const sprites = g
      .scene()
      .filter(([type, , , , , colors]) => type === "sprite" && colors.a);
    return sprites[1].slice(2, 4);
  }
  const [x, y] = center();
  g.a.held.add("up");
  g.a.held.add("right");
  g.ticks(20);
  const [movedX, movedY] = center();
  assert.ok(movedX > x && movedY < y);
  g.a.held.clear();
  Object.assign(g.a.ptr, { x: 61, y: 81, down: true });
  g.ticks(63);
  const [dragX, dragY] = center();
  assert.ok(Math.abs(dragX - (61 - 7)) < 1 && Math.abs(dragY - (81 - 7)) < 1);
  g.ticks(9);
  const bolts = g
    .scene()
    .filter(
      ([type, , , width, height, color]) =>
        type === "rect" && width === 2 && height === 6 && color === "#9dbce7",
    );
  assert.ok(bolts.some(([, , y]) => y < 81));
});

test("Thunder Squadron clears waves and upgrades both the airframe and weapon", () => {
  const g = harness("thunder-squadron");
  g.a.action = true;
  for (const [stage, airframe, shotColor, length] of [
    [2, "KESTREL", "#8bdec2", 9],
    [3, "INTERCEPTOR", "#c9a9f2", 11],
    [4, "THUNDERWING", "#f4cb72", 13],
  ]) {
    for (let i = 0; i < 6400 && g.a.stage < stage && !g.finished; i++)
      g.ticks(1);
    assert.equal(g.a.stage, stage);
    g.ticks(9);
    const canvas = g.scene();
    assert.ok(
      canvas.some(
        ([type, value]) => type === "text" && value.startsWith(airframe),
      ),
    );
    assert.ok(
      canvas.some(
        ([type, , , , , colors]) => type === "sprite" && colors.a === shotColor,
      ),
    );
    assert.ok(
      canvas.some(
        ([type, , , , h, color]) =>
          type === "rect" && h === length && color === shotColor,
      ),
    );
  }
  assert.ok(g.awards.has("thunder-squadron-ace"));
  assert.ok(g.a.lives > 0);
});

test("Thunder Squadron's collisions follow the fleet vertically", () => {
  const g = harness("thunder-squadron", (lo, hi) => lo + (hi - lo) * 0.46);
  Object.assign(g.a.ptr, { x: 27, y: 105, down: true });
  g.ticks(86);
  // Intercept the oldest visible drone from the side, slightly above it so
  // the fleet's upward-pointing guns cannot clear it before contact.
  for (let i = 0; i < 280 && g.a.lives === 3; i++) {
    const drone = g
      .scene()
      .find(([kind, , , , , colors]) => kind === "sprite" && colors.r);
    if (drone && drone[3] >= 88) {
      g.a.ptr.x = drone[2] + 7;
      g.a.ptr.y = Math.min(130, drone[3] + 1);
    }
    g.ticks(1);
  }
  assert.ok(g.a.lives < 3);
});
