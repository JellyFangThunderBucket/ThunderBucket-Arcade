# Safari Web Extension and iOS app

The Xcode project contains the `ThunderBucketArcade` iOS app target and its embedded `ThunderBucketSafari` Web Extension. Both package the same files directly from `cabinet/`. The app opens the cabinet in a WKWebView and includes Safari setup instructions.

## Build an IPA without local Xcode

Open **Actions → Build iOS IPA → Run workflow** on the branch containing this project. The macOS runner runs the cabinet tests, compiles the iOS Simulator scheme, and builds the arm64 device app plus its embedded Safari extension. Download the **ThunderBucketArcade-unsigned** artifact containing the IPA and its SHA-256 checksum. The build checks that both bundles target real devices and include the cabinet, all seven games, and the extension resources.

On a Mac, run `./scripts/build-ipa.sh` to make the same unsigned IPA in `build/`. Verify the downloaded ZIP’s extracted IPA with `shasum -a 256 -c ThunderBucketArcade.ipa.sha256` from the directory containing both files.

## Sign and sideload

1. Sign the device IPA with a sideloading setup that supports signing both the containing app and the embedded Safari Web Extension. The unsigned GitHub artifact cannot be installed directly. If your setup rewrites IDs, keep the extension ID under the containing app’s ID and sign both with the same team. Keep the same signing identity and IDs for updates that should retain local saves.
2. Install the signed package on iOS or iPadOS 16.4 or newer. For development signing, enable Developer Mode if the device prompts for it. If the app installs but ThunderBucket is absent from Safari's extension list, check that the signing setup retained and provisioned the embedded extension.
3. In Safari, use the page menu’s **Manage Extensions** to turn on ThunderBucket Arcade. Choose it from the page menu, then select **Show launcher** or **Open cabinet**. Grant current-page access if prompted. Tap the bucket to toggle the drawer. **Gear → Launcher** switches corners. The separate cabinet tab is available for pages that disallow the drawer.

For direct device testing in Xcode, open `apple/ThunderBucketArcade.xcodeproj`, select a signing team for both targets, and run the **ThunderBucketArcade** scheme on your device. The default IDs are `com.jellyfangthunderbucket.arcade` and `com.jellyfangthunderbucket.arcade.safari`.

The Manifest V3 extension uses `activeTab` and `scripting` for a user-initiated drawer and `storage` for its local save. The cabinet runs in an extension iframe inside a shadow root. The launcher places the bucket and a fixed-size drawer that fits the available viewport. The same launcher runs at `cabinet/launcher.html` for browser testing. No host permissions or persistent content scripts are declared.

The native app uses UIKit feedback generators, UserDefaults for its cabinet save, and the system share sheet for backup export. Safari surfaces use browser storage and support browser or visual feedback. Each app surface uses the same schema and backup file format.

## Device checks

- Build both targets, install the app, enable the extension and open both Safari surfaces.
- Test a permitted page and a restricted page. Toggle the drawer from both corners in portrait and landscape. Check that closing the drawer during a run shows the saved result on reopening. Try Fullscreen from the standalone cabinet tab where supported.
- Test startup and shutdown audio, mute and volume, the silent switch and backgrounding. Verify haptics in the native app on a physical iPhone.
- Play every cartridge with touch controls, test record and retry screens, pause during backgrounding, and check that closing the drawer saves the current run.
- Check save survival after a restart, extension save sharing across surfaces, and JSON export/import through Files and the native share sheet.

The browser checks use WebKit with touch and iPhone-sized viewports. The signed extension, Safari permissions, physical audio and haptics still need an iPhone or iPad check.
