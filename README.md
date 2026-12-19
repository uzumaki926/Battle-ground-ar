# Riftline — Room-scale signal tag

An original camera-first room-tag game prototype with its own name, interface, visual language and signal-themed artwork. It does not include Light Wars AR branding, screens, models or other assets.

## Current increment: Phase 01

- The Android APK opens into a **landscape-locked, immersive game lobby** with a protocol selector, device-check entry point and full-screen camera-preview HUD—not the browser landing page.
- Android launch uses a custom app icon and splash screen; the loading placeholder and production bundle are packaged locally, so the first screen is designed to work offline.
- Capacitor Android shell with **minimum Android API 30 (Android 11)**.
- Device setup requests camera permission only after the player taps the camera check. It also offers a device-motion check and an optional WebXR capability check.
- Local camera preview with a decorative reticle. It does **not** implement room tracking, target recognition, hit detection, accounts or multiplayer yet.
- Browser/PWA still has its responsive web home screen, manifest and offline app-shell service worker.

## Incremental roadmap

1. **Foundation (current):** original identity, landscape Android shell, game-style lobby, mode selection, safe-space acknowledgement and device preview.
2. **Local gameplay:** sensor calibration, stable room anchors where supported, original signal targets, local scoring and a non-AR fallback.
3. **Squad play:** nearby/private room flow, connection handling and fair match rules.
4. **Progression:** original loadouts, cosmetic customization and saved stats.
5. **Release QA:** test on physical Android 11+ devices and publish a verified compatibility matrix before a signed store release.

## Android compatibility approach

The native wrapper is set to `minSdkVersion 30` (Android 11) and `targetSdkVersion 36`. The regular home screen is bundled locally and does not depend on network access. Camera preview uses Android WebView's `getUserMedia`; immersive AR is optional because AR services, WebView versions and sensors vary by device. If immersive AR or motion readings are unavailable, the experience should degrade gracefully rather than block the app. This prototype does not claim true AR on every Android 11 device, and the new landscape launch flow still needs a physical-phone test.

**Implementation note:** the installable APK is a Capacitor app with a bundled React/WebView screen styled and controlled like a landscape game lobby. It is not yet a Unity or fully native 3D game engine.

## Run the browser prototype

```sh
npm ci
npm run dev
```

Camera permission requires HTTPS or a secure local context. For a production web build:

```sh
npm run build
npm run preview
```

## Build the Android debug APK

Install Node.js 22+, Java 21 and Android SDK platform/build-tools 36, then run:

```sh
npm ci
npm run android:debug-apk
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk`. It is for testing, not a signed Play Store release. The GitHub Actions workflow also builds this APK on a qualifying push or manual run and uploads it as the artifact `riftline-android11plus-debug`.
