# Battle Ground AR

A landscape-first camera game prototype with an original local PvE training loop. The launcher/app branding uses the logo image supplied by the project owner. Gameplay and interface remain distinct; Light Wars AR branding, screens, models and assets are not used.

## Current increment: Phase 02 — Local PvE

- Android opens in an immersive, landscape-locked game lobby with a mode selector and a direct training mission entry.
- The local mission projects original, high-detail rendered scout-drone and armored-boss sprites into a 360° bearing field. Targets occupy several virtual altitudes and bob through the sky as the player turns and tilts the phone; they are not pinned to room surfaces.
- A directional cue points toward the nearest off-screen target and the compass radar shows all bearings. `AIM` narrows the view; a forgiving reticle-assist radius highlights a lock before `FIRE`. The original on-screen energy carbine has muzzle flash, recoil, tracer and impact feedback. Tapping a visible target remains available.
- HUD includes player/enemy health, medkits, wave/level, timer, score, eliminations, aim-sensor status and a 360° bearing radar (not a scanned room map).
- Camera permission is requested only after the player selects the camera check. The mission requires a separate safe-space confirmation. Video remains on-device; the app does not upload or record it.
- PWA/browser still has a responsive web shell; the Android APK uses the dedicated landscape lobby and camera HUD.

## Important limits

This is a motion-aim camera overlay, not full ARCore/world-tracked AR. Target bearings are projected from device-orientation sensors, so turning the phone brings targets into and out of view. It does not track translation, pin drones to furniture, build a room mesh, estimate depth, or occlude targets behind real objects; stay in one spot and do not walk while playing. The bearing radar is schematic, not a scanned room map. The app does **not** identify real people or objects as enemies or make real-world hit claims. ARCore anchors, scene understanding, weapon/loadout progression and multiplayer are not implemented. Physical Android sensor/camera tuning and device testing remain necessary.

The installable APK is a Capacitor app with a bundled React/WebView screen. It has a native Android shell and game-style controls, but it is not a Unity or fully native 3D game engine.

## Incremental roadmap

1. **Phase 01 — Foundation:** original identity, Android shell, safe-space acknowledgement, device preview.
2. **Phase 02 — Local PvE (current):** virtual drone/boss waves, pulse shots, health, medkits, levels, kill counter and schematic radar.
3. **Phase 03 — True AR evaluation:** investigate supported AR runtimes, stable room anchors, occlusion and a safe non-AR fallback; keep fictional targets separate from people.
4. **Phase 04 — Squad play:** private/local multiplayer, connection handling and fair match rules, after local gameplay is validated.
5. **Phase 05 — Release QA:** physical-device testing, accessibility and safety review, compatibility matrix, then a signed store release if approved.

## Android compatibility

The Android wrapper targets API 30 (Android 11) and compiles against API 36. Camera video uses WebView `getUserMedia`; it should be treated as an on-device background for game-created overlays, not a scene-understanding system. AR and motion support vary across phones. No physical handset test is claimed until one is completed.

## Run the browser prototype

```sh
npm ci
npm run dev
```

Run the aim/projection unit tests and build the production web app with:

```sh
npm test
npm run build
```

For a local production preview:

```sh
npm run preview
```

## Build Android APKs

For a local debug/test APK, install Node.js 22+, Java 21 and Android SDK platform/build-tools 36, then run:

```sh
npm ci
npm run android:debug-apk
```

The debug APK is written to `android/app/build/outputs/apk/debug/app-debug.apk` and uses Android's debug signing key.

The GitHub Actions workflow builds a **signed release APK** using these repository Actions secrets:

- `KEYSTORE_BASE64` — base64-encoded JKS/PKCS12 keystore file
- `KEYSTORE_PASSWORD` — keystore password
- `KEY_ALIAS` — signing key alias
- `KEY_PASSWORD` — signing key password

The workflow decodes the keystore into the runner's temporary directory, passes the signing settings to Gradle without printing their values, removes the temporary keystore after assembly, and uploads `battle-ground-ar-android11plus-signed-release`. Never commit the keystore or share secret values in chat. The release APK is a test/installable build; Play Store publishing and release QA are separate steps.
