# Cartridge contract

The five slots are defined in `cabinet/catalog.js`. Phase I ships their metadata, art and cabinet screen previews. The gallery does not request game modules.

A future launch flow can import a bundled module when its slot is selected. In that module, register the installed implementation using the existing metadata as the starting point.

```js
const { cartridgeById, registerCartridge } = globalThis.ThunderBucket;

registerCartridge({
  ...cartridgeById("bucket-panic"),
  installed: true,
  create(context) {
    // Return the cartridge's mount, start, pause, resume and stop methods.
  },
});
```

The registry accepts one installed implementation per slot. IDs use 1–48 lowercase letters, digits or hyphens. `inspectCartridge(id)` checks readiness without constructing a session. `loadCartridge(id, context)` returns a session or one of `missing`, `not-installed` and `busy`. One session can be active in a cabinet at a time. `releaseActive()` stops the session on close, minimize, and page or app backgrounding.

The cartridge context is the interface to cabinet services.

- `cartridgeId` and `reducedMotion`
- `input.held`, `input.pointer`, and `input.subscribe(listener)`
- `audio.play(name)` for the cabinet sound bank
- `scoring.submit(score, initials)` and `scoring.markPlayed()`
- `time.now()` and `onPause(listener)`

Mount within the supplied host element. Release timers, event listeners, audio and rendering resources in `stop()`. The cabinet owns saves and scores. Extend `cabinet/sprites.js` to register new pixel art.
