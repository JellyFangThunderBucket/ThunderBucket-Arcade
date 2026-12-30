# Street Riot compatibility report

The cartridge uses local Canvas 2D artwork, standard pointer events, keyboard events, the Gamepad API, and local audio. A classic script bundles the authored modules for file-backed cabinet and extension use. The gallery loads no fighter art, stage art, music, or Street Riot code until the cartridge starts.

Verification covers the fixed-step simulation and the cabinet's development preview. A Linux Playwright WebKit browser with an iPhone 13 viewport is an emulation of the web surface. Physical iPhone touch latency, thermal performance, and native haptics require device testing. Fullscreen availability depends on the browser. Landscape uses on-stage touch controls. Portrait sizes the camera independently and puts the controls below the arena.

## Repeat the browser checks

With an existing Playwright installation and a local static preview of `cabinet/` on port 3000, run:

```sh
node tests/browser/street-riot.cjs chromium desktop
node tests/browser/street-riot.cjs webkit landscape
node tests/browser/street-riot.cjs webkit portrait
node tests/browser/street-riot-replay.cjs
```

The script accepts `STREET_RIOT_URL`, `STREET_RIOT_PLAYWRIGHT`, `STREET_RIOT_CHROMIUM`, and `STREET_RIOT_SCREENSHOTS` to use a different host, Playwright installation, Chromium binary, or screenshot directory. Browser tooling is for verification only.

The checks enter from the cabinet, test lazy loading, select Versus, land an attack with keyboard or concurrent direction and attack pointers, verify pause and resume, run a Training super demonstration and resize the mobile playfield. The desktop scenario exercises a two-controller mapping and reconnection with injected standard Gamepad API objects. Measurements report animation frame intervals on the test machine. They do not establish a physical-device frame-rate guarantee.

## Verification results

- Chromium desktop completed the interaction and controller checks. A separate accelerated-clock browser run won two rounds through controller inputs, saved the replay locally, and played it back to completion.
- WebKit passed the landscape and portrait touch checks on 844 × 390 and 390 × 844 CSS-pixel viewports. Median measured frame intervals were 18 ms in landscape and 17 ms in portrait.
- The Node suite includes 29 tests across the cabinet and all seven cartridges. A seeded combat run cleared the Arcade route, won the rival bout and final, and verified saved unlocks.
