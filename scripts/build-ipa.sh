#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != Darwin ]] || ! command -v xcodebuild >/dev/null; then
  printf '%s\n' "The device IPA build requires macOS and Xcode." >&2
  exit 1
fi

cd "$(dirname "$0")/.."
root="$PWD"
build="$root/build"
project="$root/apple/ThunderBucketArcade.xcodeproj"
scheme="ThunderBucketArcade"
stage=$(mktemp -d "${TMPDIR:-/tmp}/thunderbucket-ipa.XXXXXX")
trap 'rm -rf "$stage"' EXIT
mkdir -p "$build" "$stage/Payload"

xcodebuild -version
xcodebuild build -project "$project" -scheme "$scheme" -configuration Release \
  -sdk iphoneos -destination 'generic/platform=iOS' -derivedDataPath "$stage/DerivedData" \
  ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO \
  OTHER_LDFLAGS='$(inherited) -Wl,-no_adhoc_codesign'

app="$stage/Payload/$scheme.app"
ditto "$stage/DerivedData/Build/Products/Release-iphoneos/$scheme.app" "$app"
extension="$app/PlugIns/ThunderBucketSafari.appex"
plist=/usr/libexec/PlistBuddy
app_id=$("$plist" -c 'Print :CFBundleIdentifier' "$app/Info.plist")
extension_id=$("$plist" -c 'Print :CFBundleIdentifier' "$extension/Info.plist")
[[ "$extension_id" == "$app_id".* ]]
[[ $("$plist" -c 'Print :NSExtension:NSExtensionPointIdentifier' "$extension/Info.plist") == com.apple.Safari.web-extension ]]

for bundle in "$app" "$extension"; do
  executable=$("$plist" -c 'Print :CFBundleExecutable' "$bundle/Info.plist")
  [[ $(xcrun lipo -archs "$bundle/$executable") == arm64 ]]
  [[ $("$plist" -c 'Print :CFBundleSupportedPlatforms:0' "$bundle/Info.plist") == iPhoneOS ]]
  diff -qr "$root/cabinet" "$bundle/cabinet"
done
for resource in manifest.json popup.html popup.js popup.css; do
  cmp "$root/apple/Extension/$resource" "$extension/$resource"
done
diff -qr "$root/apple/Extension/icons" "$extension/icons"
test -f "$app/PrivacyInfo.xcprivacy"

ditto -c -k --norsrc --keepParent "$stage/Payload" "$stage/ThunderBucketArcade.ipa"
unzip -tq "$stage/ThunderBucketArcade.ipa"
mv "$stage/ThunderBucketArcade.ipa" "$build/ThunderBucketArcade.ipa"
(cd "$build" && shasum -a 256 ThunderBucketArcade.ipa > ThunderBucketArcade.ipa.sha256)
printf 'Unsigned device IPA and checksum are in %s\n' "$build"
