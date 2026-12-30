# Street Riot

Open ThunderBucket Arcade, power it on, and select **Street Riot → Play**. Select **Start** to reach Arcade, local Versus, Training, Survival, Fighter Guide, Options, and the last match replay after one has been recorded.

## Playing

| Input | Player 1 | Touch |
| --- | --- | --- |
| Move, crouch, jump | WASD | Direction pad |
| Light, medium, heavy | J, K, L | Light, Medium, Heavy |
| Special | U | Special |
| Super | I | Super |
| Guard | O | Guard |
| Throw or escape a throw | H or Light + Medium | Light + Medium |
| Pause | Escape | Pause |

Tap forward or back twice to dash. Hold down with Guard to block a low strike. Press Special with forward or down for a variation. Enter down, down-forward, forward with Special for a motion technique. With simplified inputs enabled, Guard + Special calls that motion technique. Glacier’s Perimeter uses a back charge when simplified inputs are off. A full super meter powers the fighter's signature super. Try Light → Medium → Special at close range and press the next button as the current attack connects.

Local Versus offers a second keyboard layout with arrow keys and the numeric keypad, two browser-compatible controllers, and mixed controls. The controller's left stick or D-pad handles movement. Start pauses. Options lets you rebind both keyboard layouts and controller buttons. The cabinet touch buttons support simultaneous directions, guard, and attacks. Rotate your phone for the widest view.

In Training, use the Training button for dummy movement, defense, counterhit pressure, meter, position reset, and command demonstration. Select a move name in the training table to see it performed. Enable the frame overlay in Training or press F2 in a match to show geometry, current attack phase, recent directional inputs, velocity, combo scaling, and the CPU’s current decision.

Clear Arcade to unlock Codex and The Founder. A clear earns that fighter’s alternate color palette for Arcade. Versus and Training always offer both palettes for available fighters. Survival uses single-round opponents, partial health restoration, and a record for defeats, combo, damage, and active time.

## Source layout

| File | Responsibility |
| --- | --- |
| `fighters.mjs` | Eight fighter kits, move data, stage catalog, and shared input bits |
| `combat.mjs`, `commands.mjs` | 60 Hz game rules, collision, damage, round flow, input history, buffered commands |
| `ai.mjs`, `input.mjs` | Delayed-observation CPU, dummy, keyboard, pointer, and gamepad input |
| `sprites.mjs`, `render.mjs` | Authored animation poses rasterized to sprite atlases, stage layers, impacts, and camera |
| `app.mjs`, `street-riot.css` | Cabinet session lifecycle, menus, HUD, training and match screens |
| `progress.mjs` | Campaign route, versioned save, unlocks, and run-length encoded input playback |
| `audio.mjs`, `media/` | Local music and announcer samples, synthesized impacts and ambience, volume settings |

Source is under `cabinet/games/street-riot/`. Run `node scripts/build-street-riot.mjs` after editing a module. It makes the classic script the cabinet loads on demand and regenerates the [combat frame reference](STREET-RIOT-FRAME-DATA.md). Neither playing nor bundling needs installed packages. The classic entry point supports the static cabinet, extension resources, and the native container's file-backed WebView.

Simulation state lives entirely in the combat module. The renderer interpolates prior and current positions. Visual RNG, browser input, and audio never feed combat outcomes. A match replay keeps fighter and stage selections, palette, options, initial health and meter, seed and simulation version, plus both players' resolved input bits. It records the CPU as a sequence of inputs, so playback doesn't depend on rerunning the AI. The cabinet keeps the last completed match. Increment the simulation version when changing combat outcomes.

The Street Riot save sits under `thunderbucket.street-riot` on the current cabinet origin. It tracks fighter clears, roster unlocks, survival maxima, options, and the last replay. Version 1 completion flags migrate to the current unlock list. Future versions are protected from overwrite. The ThunderBucket cabinet separately retains its coin, Fang, and high-score records.

## Adding content

**Fighters.** Add a definition to `FIGHTERS` with a unique ID, a physics profile, colors, rival, dialogue, and the four special command slots plus a super. Define a corresponding costume in `sprites.mjs` and put a `fighter-ID.webp` in `media/`. Reuse animation poses for similar attacks or add new keys to the animation table and atlas sequence. The optional `team` field identifies ThunderBucket development-team fighters. Use a roster unlock ID and award it in `progress.mjs` when adding another unlockable fighter.

**Moves.** Set startup, active and recovery frames and local hitbox dimensions in `fighters.mjs`. Positive local X points forward and local Y points down from the planted foot. Specify hit level, stun, push, meter, cancel choices, animation and sound. A projectile move supplies a speed and omits the melee hitbox. For new command sequences add input recognition and a guide label. Test on both sides of the opponent, standing and crouching, at the edge of the hitbox, with and without hit-stop.

**Stages.** Add a cosmetic stage entry and `stage-ID.webp` plus `music-ID.mp3`. Add a weather handler in `render.mjs` for new moving elements. Match bounds and floors live in the shared combat module. Foreground debris and environmental reactions stay outside hit detection.

**Audio and artwork.** The combat sprites use hand-authored poses, costume palettes, contour shapes and a runtime atlas. The portraits and arena panoramas are original generated artwork prepared for this cartridge. The instrumental tracks and announcer were generated for Street Riot with Sound. Audio cues were cut from the dry announcer take, and tracks were crossfaded into loops. Impacts, movement, UI cues, and environmental audio are synthesized locally. See `media/ASSETS.md` for provenance.

## Testing

Run `node --test tests/*.test.mjs`. The suites cover deterministic replay, an eight-fighter roster, the full Arcade route and final boss, meter, hitboxes, blocking, throw breaks, frame transitions, buffered inputs, scaling, save migration, simultaneous touch input, and the other six cartridges.

See the [compatibility report](STREET-RIOT-COMPATIBILITY.md) for browser and device coverage.
