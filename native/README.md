# XURVYNA — Native Android Application

This is the independently bundled React Native Android application. It is not a website wrapper.

## Included native modules

- Home catalogue, Movies, Search, Short Drama discovery, title details and watchlist.
- Native navigation stack for Details, Player and playback screens.
- Embedded playback providers and HLS Live TV path.
- Downloads queue backed by Android background transfer tasks.
- Progress, pause, resume, cancel, retry and removal controls.
- App-managed downloaded-file list and local playback.
- Device storage information and Android notification permission request.

## Build

The canonical build workflow is `.github/workflows/native-android.yml`. It runs automatically for changes under `native/` on `main` and supports manual release dispatch.

1. Open GitHub → Actions → **Build XURVYNA Standalone Android APK**.
2. Select **Run workflow** on the release branch.
3. Wait for typecheck, Expo prebuild and Gradle release build to finish.
4. Download the `XURVYNA-STANDALONE-ANDROID-APK` artifact.
5. Install and test on a physical Android device.

The workflow compiles against Android SDK Platform 37.0 and Build Tools 37.0.0-rc2 (Android 17 preview channel), with target SDK 36 and Java 17. It bundles the JavaScript into the release APK; Metro is not required at runtime.

## Downloads — important boundaries

- Only HTTPS sources are accepted by the native transfer queue.
- The source must be a direct media file or be positively identified as video/attachment content.
- A provider may block, expire, geo-restrict or change a URL after discovery.
- Background execution, notifications, battery optimisation and storage behaviour vary by Android version and device manufacturer.
- Downloads are stored in the app-managed XURVYNA documents folder. The Saved Files screen lists completed files managed by this app; it is not a full device-wide MediaStore browser.
- Only download content the user is authorized to save.

## Runtime configuration

The native app reads `EXPO_PUBLIC_API_BASE_URL` at build time. Set this GitHub Actions repository variable to the buyer deployment URL before building. If unset, the workflow defaults to the original XURVYNA production API. This value is public configuration, not a secret.

## Real-device acceptance tests

- Install APK on Android 10+ and the current target Android version.
- Cold launch, navigation, hardware back, rotation and process restart.
- Movies, series details and playback with buyer-configured providers.
- Live TV HLS playback.
- Start, pause, resume, cancel, retry and remove a download.
- Background a download, lock screen, return to app and verify state restoration.
- Complete a download, play it offline, delete it and verify storage is reclaimed.
- Deny and grant notification permission and confirm graceful behaviour.

No device test is considered passed until it is performed and recorded on actual hardware.
