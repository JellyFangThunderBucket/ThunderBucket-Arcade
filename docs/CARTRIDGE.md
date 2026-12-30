# Cartridge contract

The six cartridges are listed in `cabinet/catalog.js`. The cabinet loads the matching script from `cabinet/games/` on first play; no remote requests or installation are needed.

```js
const A = globalThis.ThunderBucket;
A.registerCartridge({
  ...A.cartridgeById("your-game-id"),
  installed: true,
  create(ctx) {
    return A.makeGame(game => {
      return {
        step(dt) { /* update state in seconds */ },
        draw() { /* draw original pixel artwork */ },
      };
    }, ctx);
  },
});
```

Add metadata, control labels and a script allowlist entry in cabinet.js for additional games. The shared engine owns one 224×256 canvas, a fixed 60 Hz simulation, input handling, pause/resume, local score checkpoints, sound effects and the HUD. The cabinet owns the scoreboards, credits, settings and stamps.

Engine API: `W`, `H`, `P` (palette), `held`, `ptr`, `action`, `swipe`, `stage`, `score`, `lives`, `add(points)`, `damage()`, `next()`, `award(id)`, `notice(text)`, `sound(name)`, `finish()`, `rect()`, `text()`, `sprite()`, `bg()`, `random()`, `clamp()`, and `hit()`.

The session exposes `mount(host)`, `start()`, `pause()`, `resume()`, `stop()`, `score` and `finished`. The runtime accepts a single active cartridge. Pause cancels its animation frame and clears held controls. Stop also releases listeners and removes its canvas. The cabinet calls `finish` once per completed or ended run; closing the drawer saves the current score. High scores are checkpointed as soon as they increase.

Do not add dependencies, fetched assets, server calls, tracking or third-party game artwork.

## Fighting 31

The cartridge loads its original 48×48 Melix animation cells, deck illustrations, and effects from local JavaScript. The eight layouts are in `cabinet/games/fighting-31-decks.js`. Its optional platformer configuration supplies a responsive canvas, jump and climbing controls, and nine lives. The other cartridges use the original fixed-size viewport and input layout.

Move with the arrows or touch controls and climb at ladders with up and down. Hold Space or JUMP for a higher jump. Down plus jump drops through a grating. Use X or LIGHT / TOSS to light and throw a charge. Use the same control near a loose charge to kick it. Clear the marked targets to open each hatch and watch for lockers behind optional wreckage.

The gameplay harness follows a route through all eight decks, including the crane catwalk jump, hangar lift and both bosses. It exercises the ending, jump height, fuse preparation and secret pickups.
