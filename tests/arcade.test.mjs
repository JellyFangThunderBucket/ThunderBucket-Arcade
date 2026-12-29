import assert from "node:assert/strict";
import { describe, it } from "node:test";
import "../cabinet/sprites.js";
import "../cabinet/catalog.js";
import "../cabinet/storage.js";
import "../cabinet/runtime.js";

const {
  CABINET_ACHIEVEMENTS,
  CARTRIDGES,
  ART,
  SWATCH,
  applyAchievements,
  defaultSave,
  exportPayload,
  importPayload,
  sanitize,
  submitScore,
  clearRegistered,
  loadCartridge,
  registerCartridge,
  releaseActive,
} = globalThis.ThunderBucket;

const ctx = {
  cartridgeId: "test",
  reducedMotion: true,
  input: {
    held: new Set(),
    pointer: { x: 0, y: 0, down: false },
    subscribe: () => () => {},
  },
  audio: { play: () => {} },
  scoring: {
    submit: () => ({ rank: null, isRecord: false }),
    markPlayed: () => {},
  },
  time: { now: () => 0 },
  onPause: () => () => {},
};

describe("sprites", () => {
  it("keeps every row on the grid and inside the palette", () => {
    for (const [name, rows] of Object.entries(ART)) {
      const width = rows[0]?.length ?? 0;
      assert.ok(width === 16 || width === 32, name);
      for (const row of rows) {
        assert.equal(row.length, width, name);
        for (const cell of row) {
          assert.ok(cell === "." || cell in SWATCH, `${name} ${cell}`);
        }
      }
    }
  });
});

describe("catalog", () => {
  it("registers five empty phase-one slots with unique ids", () => {
    assert.equal(CARTRIDGES.length, 5);
    const ids = new Set(CARTRIDGES.map((game) => game.id));
    assert.equal(ids.size, 5);
    assert.ok(CARTRIDGES.every((game) => game.installed === false));
    const stamps = CARTRIDGES.flatMap((game) =>
      game.achievements.map((item) => item.id),
    );
    assert.equal(new Set(stamps).size, stamps.length);
    const cabinet = CABINET_ACHIEVEMENTS.map((item) => item.id);
    assert.equal(new Set(cabinet).size, cabinet.length);
  });
});

describe("storage", () => {
  it("round-trips a save and rejects a newer schema without rewriting it", () => {
    const save = { ...defaultSave(), credits: 12, initials: "lz9" };
    const wrapped = exportPayload(save, 1_700_000_000_000);
    const imported = importPayload(wrapped);
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.save.credits, 12);
      assert.equal(imported.save.initials, "LZA");
    }
    const future = sanitize({ schema: 9, credits: 4 });
    assert.equal(future.ok, false);
    const junk = importPayload("{");
    assert.equal(junk.ok, false);
  });

  it("keeps a top-ten board and a personal record", () => {
    let save = defaultSave();
    for (let i = 0; i < 12; i++) {
      save = submitScore(save, "bucket-panic", i * 10, "abc", 1_000 + i).save;
    }
    const board = save.scores["bucket-panic"];
    assert.ok(board);
    assert.equal(board.top.length, 10);
    assert.equal(board.top[0]?.score, 110);
    assert.equal(board.best, 110);
    assert.equal(board.recent.length, 8);
    const again = submitScore(save, "bucket-panic", 50, "zzz", 2_000);
    assert.equal(again.isRecord, false);
    assert.equal(again.rank, 8);
    const first = submitScore(defaultSave(), "bucket-panic", 0, "aaa", 3);
    assert.equal(first.isRecord, false);
  });

  it("stamps a cabinet achievement once", () => {
    const first = applyAchievements({ ...defaultSave(), bootCount: 1 }, 50);
    assert.equal(first.unlocked.length, 1);
    assert.equal(first.save.achievements["power-on"], 50);
    const second = applyAchievements(first.save, 80);
    assert.equal(second.unlocked.length, 0);
  });
});

describe("runtime", () => {
  it("refuses missing and uninstalled cartridges and runs only one session", () => {
    clearRegistered();
    assert.deepEqual(loadCartridge("nope", ctx), {
      ok: false,
      reason: "missing",
    });
    assert.deepEqual(loadCartridge("bucket-panic", ctx), {
      ok: false,
      reason: "not-installed",
    });
    let stopped = 0;
    registerCartridge({
      id: "phase-two-sample",
      version: "0.1.0",
      title: "Sample",
      tagline: "Not shipped",
      description: "Test double",
      artwork: "coin",
      installed: true,
      players: "1",
      controls: [],
      scoring: [],
      achievements: [],
      create: () => ({
        mount() {},
        start() {},
        pause() {},
        resume() {},
        stop() {
          stopped += 1;
        },
      }),
    });
    const loaded = loadCartridge("phase-two-sample", {
      ...ctx,
      cartridgeId: "phase-two-sample",
    });
    assert.equal(loaded.ok, true);
    assert.deepEqual(loadCartridge("phase-two-sample", ctx), {
      ok: false,
      reason: "busy",
    });
    releaseActive();
    assert.equal(stopped, 1);
    clearRegistered();
    assert.throws(() => registerCartridge(CARTRIDGES[0]));
  });

  it("installs a reserved slot once and clears a failed creation", () => {
    const [slot] = CARTRIDGES;
    const installed = {
      ...slot,
      installed: true,
      create() {
        assert.deepEqual(loadCartridge(slot.id, ctx), {
          ok: false,
          reason: "busy",
        });
        throw new Error("Test creation failure");
      },
    };
    registerCartridge(installed);
    try {
      assert.throws(() => registerCartridge(installed), /already registered/);
      assert.throws(() => loadCartridge(slot.id, ctx), /Test creation failure/);
      assert.deepEqual(loadCartridge("missing-slot", ctx), {
        ok: false,
        reason: "missing",
      });
    } finally {
      clearRegistered();
    }
  });
});
