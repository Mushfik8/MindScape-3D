# Building for Android & iOS

## Prerequisites

- **Android**: Android Studio (current stable), an Android SDK platform + build-tools install, a JDK (Android Studio bundles one).
- **iOS**: a Mac with Xcode, an Apple Developer account for on-device testing/App Store submission, CocoaPods (`sudo gem install cocoapods` if Xcode's bundled version is missing).

## First-time setup

```bash
npm install
npm run build:fast     # produces dist/ — Capacitor packages this, not your source
npx cap add android
npx cap add ios         # macOS only
```

This creates `android/` and `ios/` — real, standard native project folders (Gradle/Android Studio and Xcode/CocoaPods respectively). They're deliberately **not** part of this repo's source (see `.gitignore`) since they're fully regeneratable from `capacitor.config.ts` plus the web build; committing generated Gradle/Xcode project files is a common source of merge-conflict pain for very little benefit. Run the two commands above once, and they'll exist locally from then on.

## Everyday workflow

Whenever you change web source:

```bash
npm run cap:android   # = npm run build:fast && npx cap sync android && npx cap open android
npm run cap:ios        # = npm run build:fast && npx cap sync ios && npx cap open ios
```

`cap sync` copies the fresh `dist/` into the native project and updates native plugin registrations; `cap open` launches Android Studio / Xcode so you can Run on a device or emulator/simulator.

## App icons & splash screen

`public/icons/*.svg` are placeholder, procedurally-drawn icons — good enough to see the app on a home screen during development, not final art. Before a store submission:

1. Design a real icon (or commission one) at 1024×1024.
2. Use `@capacitor/assets` (`npm install -D @capacitor/assets`, then `npx capacitor-assets generate`) to generate every required Android/iOS resolution from that one source image, including adaptive-icon layers for Android.
3. Re-run `npx cap sync`.

## Android: signing & release build

1. In Android Studio: **Build → Generate Signed Bundle / APK**, create (or point to) a keystore, build a **Bundle (.aab)** for Play Store submission (or an APK for direct/sideload distribution).
2. `capacitor.config.ts`'s `appId` (`com.mindscape.game3d`) is your package name — change it *before* your first release if you want something else; it's difficult to change after publishing.
3. Confirm `android:versionCode` / `versionName` in `android/app/build.gradle` before each release.

## iOS: signing & release build

1. Open the project in Xcode (`npx cap open ios`), select your Team under **Signing & Capabilities**.
2. **Product → Archive**, then use the Organizer window to upload to App Store Connect (requires an active Apple Developer Program membership).
3. `capacitor.config.ts`'s `ios.contentInset: 'always'` keeps web content clear of the notch/Dynamic Island — leave it unless you've specifically designed around `env(safe-area-inset-*)` differently.

## Verifying the "under 80 MB" budget

```bash
npm run build:fast
du -sh dist            # web bundle only — expect ~2 MB
```

The native shell (WebView runtime + Capacitor glue) typically adds a modest fixed cost on top of the web bundle; a Capacitor app with a ~2 MB web bundle and no bitmap/audio assets comfortably lands well under the 80 MB target for both the Android App Bundle and the iOS `.ipa`. If you add real composed audio or bitmap art later (see `README.md`'s "Why it's lightweight"), re-check this number — audio in particular is usually the first thing to eat into the budget.

## PWA / offline install

The game is a fully valid installable PWA independent of Capacitor: `npm run build && npm run preview`, open in Chrome/Edge/Safari, and use "Install app" / "Add to Home Screen." The service worker (via `vite-plugin-pwa`) precaches the entire app shell on first load, so it's playable with the device in airplane mode afterward.
