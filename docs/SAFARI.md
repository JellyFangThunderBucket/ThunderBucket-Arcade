# Safari Web Extension and iOS app

The Xcode project contains the `ThunderBucketArcade` iOS app target and its embedded `ThunderBucketSafari` Web Extension. Both package the same files directly from `cabinet/`. The app opens the cabinet in a WKWebView and includes Safari setup instructions.

## Build and install

1. Open `apple/ThunderBucketArcade.xcodeproj` in Xcode on a Mac and use the shared **ThunderBucketArcade** scheme. The deployment target is iOS and iPadOS 16.4.
2. Select a signing team for both targets. The default bundle IDs are `com.jellyfangthunderbucket.arcade` and `com.jellyfangthunderbucket.arcade.safari`. If the team needs different IDs, change both and retain the app ID as the extension ID’s prefix.
3. Run the app target on an iPhone or iPad. In Safari, use the page menu’s **Manage Extensions** to turn on ThunderBucket Arcade. Choose it from the page menu, then select **Open drawer** or **Open cabinet**. Grant current-page access if prompted. The cabinet tab is available for pages that disallow the drawer.

The Manifest V3 extension uses `activeTab` and `scripting` for a user-initiated drawer and `storage` for its local save. The cabinet runs in an extension iframe inside a shadow root. The drawer script changes the iframe rectangle and the cabinet handles its own UI. No host permissions or persistent content scripts are declared.

The native app uses UIKit feedback generators, UserDefaults for its cabinet save, and the system share sheet for backup export. Safari surfaces use browser storage and support browser or visual feedback. Each app surface uses the same schema and backup file format.

## Device checks

- Build both targets, install the app, enable the extension and open both Safari surfaces.
- Test a permitted page and a restricted page. Minimize, reopen and resize the drawer in portrait and landscape, then try Fill this view and Fullscreen where Safari supports it.
- Test startup and shutdown audio, mute and volume, the silent switch and backgrounding. Verify haptics in the native app on a physical iPhone.
- Check save survival after a restart, extension save sharing across surfaces, and JSON export/import through Files and the native share sheet.

The project is source-ready. Building, signing, and these Safari and hardware checks require macOS, Xcode and a device.
