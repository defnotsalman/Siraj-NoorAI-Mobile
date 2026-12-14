// Bundle version shipped inside the APK / published as an OTA update.
// Bump this (and package.json "version") for every OTA release.
// The update manifest on the server offers a version; the app only
// downloads it when it is strictly newer than this value.
export const BUNDLE_VERSION = '1.2.0';
