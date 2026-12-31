# Cartridge contract

The seven cartridges are listed in `cabinet/catalog.js`. The cabinet loads the matching script from `cabinet/games/` on first play; no remote requests or installation are needed.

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

Choose `controls: "maze"` for the handheld D-pad, right-thumb vertical buttons, and directional swipes. Set `compactControls: true` for a smaller maze D-pad. Use `controls: "flight"` for a row of four arrows with two-axis pointer steering, or `controls: "action"` for a single action button. Other games get the horizontal controls by default. A game can set `showNotices: false` when its playfield draws its own status messages.
