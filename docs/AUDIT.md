# ThunderBucket Arcade audit

GitHub commit `28ee5b4` supplied the project README and logo. The attached `TB-arcade.zip` supplied the cabinet source, assets, tests and reference screenshots. The ZIP included scaffold files for features the cabinet itself did not use.

| Existing implementation | Phase I port |
| --- | --- |
| React 19, TanStack Start and Router, Vite, Tailwind and Nitro SSR | Static HTML entry point, cabinet CSS and browser JavaScript. A single source directory ships in both Apple targets. |
| Grok preview bridge, install chrome, environment scripts, generated Vercel output | Omitted from the port. The extension uses Safari’s extension menu, and Xcode embeds it in the containing app. |
| Auth, SQL migrations, app-data connectors and server helpers | Removed from the deliverable. Credits, achievements, settings and scores operate on local saves. |
| Pixel sprites, cabinet artwork, Press Start 2P, five themes and viewport-fitted drawer | Preserved the supplied art, locally bundled font, CSS palette, cabinet chrome and animations. |
| Web Audio cues, vibration patterns and visual pulses | Preserved the browser synthesis and visual effects. The native container translates named patterns to UIKit haptics. |
| Five cartridge metadata slots, scoring helpers and one-session runtime | Preserved the slot data, scores, stamps, and pause, game-over and record previews. The registry can now attach an installed cartridge to a reserved slot. |
| Schema 1 local save and JSON backup | Preserved the save key, schema, quarantine and import format. Safari uses extension-local storage across its surfaces. The iOS cabinet persists through a native bridge. |

The web, Safari extension and native app each have their own storage boundary. Use a JSON backup to transfer an old save from another origin or between the native app and the extension. A newer schema is left in place until the user explicitly imports a replacement or resets the cabinet.

## Phase I verification (previous port)

The ported Node tests cover sprite data, the cartridge catalog, save validation, high scores, achievements and session cleanup. Desktop and mobile Chromium smoke checks covered boot, cartridge and chrome previews, credits, score and stamp screens, themes, the volume control, the launcher, backup round trips, reload and reset. The original drawer handshake and isolation passed with a simulated extension API. The corner launcher now replaces the adjustable drawer. The Xcode project structure and extension resource paths were checked on Linux. Managed Chromium blocked extension installation and direct local-file navigation. Native compilation, installation, Safari permissions and physical haptics require the device checks in the [Safari guide](SAFARI.md).


## 1.0.0 integration audit

The audit used the uploaded release with all five playable cartridges. Its visual assets, five game modules, palette, sound presets, achievements, save schema, and complimentary credit rules carry forward.

| Area | Integration fixes |
| --- | --- |
| Launch and lifecycle | Charge and count a run after the canvas mounts and the session starts. A failed launch returns to the cartridge. Cancelled or hidden loading releases the pending launch, and closing the drawer or leaving the page finishes an active run once. A backgrounded cabinet pauses and resumes on a deliberate input. |
| Touch and keyboard | Buffer short directional taps for one frame, clear stale inputs on blur, isolate pointer cancellation by touch ID, and keep controls usable when a stamp notification appears. Fit the existing landscape control layout inside the shorter Safari drawer. |
| Persistence | Store score, credit and settings edits against the latest save with serialized writes and browser locking where available. Keep the top-ten and recent runs, preserve tied entries, and protect newer saves or backups from unintentional replacement. Hard termination can preserve the last checkpoint even when there is no time to write a finished run. |
| Apple packaging | Added a macOS workflow and a local IPA builder. The build checks the device architecture, extension point, bundle ID relationship, shared cabinet contents, and extension assets before packaging an unsigned IPA. |

Verified all five launches, touch controls, pause/resume, end-run and durable scoreboards with mobile Chromium and Playwright WebKit. Portrait and landscape drawer checks covered 320×568 and 844×390 viewports. Tested complimentary zero-credit play, bypass, failed mounting without a charge, overlapping edits in two browser tabs, and backup export and restore in WebKit. A simulated extension API shared a save between a cross-origin drawer and a cabinet tab. WebKit also loaded a cartridge directly from a file with a simulated native save bridge. The Node suite covers engine behavior, maze reachability, save transactions, scores and stamps.

WebKit results are browser-engine checks. iOS Safari’s extension permissions, the native WKWebView file bridge, signing, installation, and physical-device audio and haptics require the [device checklist](SAFARI.md).

## Fighting 31 integration

Fighting 31 was added as the sixth cartridge from the supplied catalog entry, cartridge script, cabinet control labels, and bomb artwork. The existing five games, cabinet chrome, save schema, and zero-dependency static cabinet were left in place.

`node --test tests/*.test.mjs` covers the six-slot catalog, the supplied 12-wide bomb mark, shared cartridge lifecycle, a scripted bilge clear into the engine room, and the earlier Jelly Escape maze check. Chromium checks covered boot, the six-cartridge gallery, Fighting 31 launch, LIGHT / TOSS, pause/resume, end-run, a scoring toss that saved a local record, Bucket Panic launch, scores, stamps, Gear, and the corner launcher on desktop and a 390×844 portrait viewport.

A Chromium 844×390 landscape check launched Fighting 31 with LIGHT / TOSS and no horizontal overflow. The follow-up checked all six games in mobile WebKit, including Fighting 31 touch control, pause and save on drawer close in landscape. The victory regressions cover clearing the flight deck, continuing from the ending by tap or timeout, and showing Mission Complete for a win below the saved best score.

The six-cartridge [macOS build](https://github.com/JellyFangThunderBucket/ThunderBucket-Arcade/actions/runs/52648167403) produced an unsigned IPA. The published v1.0.0 IPA contains five cartridges. Safari extension permissions, native WKWebView, signing, installation, and physical audio and haptics still require a device check for this cartridge.
