// Bundle version shipped inside the APK / published as an OTA update.
// Bump this (and package.json "version") for every OTA release.
// Also bump Android versionName to match + versionCode (1.2.10 -> 1210)
// in android/app/build.gradle, or the APK keeps showing the old version.
// The update manifest on the server offers a version; the app only
// downloads it when it is strictly newer than this value.
export const BUNDLE_VERSION = '1.2.14';
