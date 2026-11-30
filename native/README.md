# ZXH OFFICIAL — Native Android App

This folder is the standalone React Native application. It does **not** load the website as its app interface.

## Native app features
- React Native screens and Android bottom-tab navigation
- Home catalogue, Movies, Search, title details and watchlist
- Native Android back-stack behaviour for Details and Player screens
- Embedded playback providers inside a native player screen
- HLS Live TV playback using the device video player
- Downloads queue, device file picker and local download storage
- ZXH OFFICIAL launcher/adaptive icon and native splash screen

The existing Next.js website remains the web product and continues to provide the TMDB/Youtube/Server 7 API routes. The Android UI is independently bundled into the APK.

## Build

The Android CI installs the Android 17 API 37.0 SDK and creates the `android-37` SDK alias required by Gradle on Ubuntu runners.

The repository workflow `.github/workflows/native-android.yml` generates the launcher PNGs from the SVG artwork, runs Expo prebuild, builds `assembleDebug`, and uploads the installable APK as a GitHub Actions artifact.
