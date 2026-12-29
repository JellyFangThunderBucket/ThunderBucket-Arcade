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

## Verification

The ported Node tests cover sprite data, the cartridge catalog, save validation, high scores, achievements and session cleanup. Desktop and mobile Chromium smoke checks covered boot, cartridge and chrome previews, credits, score and stamp screens, themes, the volume control, the launcher, backup round trips, reload and reset. The original drawer handshake and isolation passed with a simulated extension API. The corner launcher now replaces the adjustable drawer. The Xcode project structure and extension resource paths were checked on Linux. Managed Chromium blocked extension installation and direct local-file navigation. Native compilation, installation, Safari permissions and physical haptics require the device checks in the [Safari guide](SAFARI.md).
