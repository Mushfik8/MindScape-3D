# MindScape 3D

A premium, relaxing 3D brain-puzzle game for mobile — built with **React Three Fiber**, **TypeScript**, and **Capacitor**. Tap, swipe, rotate, and drag your way through ten distinct puzzle mechanics spread across handcrafted chapters, a Daily Challenge, an infinitely-scaling Endless Mode, and a timed Rush Mode.

This is a real, working codebase: `npm install && npm run dev` boots a playable game. `npm run build` produces a production bundle (~2 MB before native packaging). `npx cap add android` scaffolds a real Android Studio project from it.

---

## Feature checklist

| Requirement | Status |
|---|---|
| React + Vite + TypeScript + R3F + Zustand + React Spring | ✅ |
| Capacitor (Android/iOS) + PWA (offline-first) | ✅ |
| 60 FPS-oriented rendering (dpr cap, adaptive quality, no real-time shadows, instancable geometry, code-split puzzles) | ✅ |
| Portrait-only, fully responsive | ✅ |
| One-finger controls: tap, swipe, drag, rotate | ✅ |
| 10 puzzle mechanics | ✅ Cube Rotation, Laser Reflection, Pipe Connection, Gravity, Hidden Path, Sliding Block, Color Match, Gear Mechanism, Circuit, Mirror |
| 20+ handcrafted levels | ✅ 20 across 2 chapters (see `docs/ADDING_CONTENT.md`) |
| 500-puzzle framework | ✅ `buildLevelManifest()` — real, callable, generates as many as you ask for |
| Daily Challenge / Endless / Rush | ✅ |
| Hints, stars, coins, XP, achievements, daily login | ✅ |
| Local save (+ documented cloud-save architecture) | ✅ |
| Relaxing audio + vibration feedback | ✅ Fully synthesized (zero audio asset files — see below) |
| APK size budget | ✅ Web bundle is ~2 MB; no bitmap textures, no audio files |

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173 — playable in any modern desktop/mobile browser
```

```bash
npm run build      # type-checks, then builds dist/ (production, PWA-enabled)
npm run preview    # serve the production build locally
```

Open `npm run dev` on your phone (same Wi-Fi, `http://<your-computer-ip>:5173`) for the truest feel — the game is designed for a tall, narrow viewport and touch input.

## Building for Android / iOS

```bash
npm run build:fast          # fast build, skips the standalone tsc pass (build already type-checks)
npx cap add android         # first time only — scaffolds android/ from capacitor.config.ts
npm run cap:android         # build + sync + open Android Studio
```

```bash
npx cap add ios             # first time only (requires Xcode, macOS)
npm run cap:ios
```

See `docs/ANDROID_IOS_BUILD.md` for signing, icons, and Play Store/App Store notes.

---

## Why it's lightweight

- **Zero audio files.** Every sound — taps, swipes, the win fanfare, the ambient pad — is synthesized at runtime with the Web Audio API (`src/game/audio/AudioManager.ts`). No licensing, no loading step, no megabytes of `.mp3`.
- **Zero bitmap textures.** Every material is a flat color or a tiny procedural shader (see `SoftShadow` in `Primitives3D.tsx`). The "soft shadow" under every object is a shader-drawn blob, not a texture or a real-time shadow map.
- **Code-split puzzles.** Each of the 10 puzzle types is its own lazily-loaded chunk (`React.lazy` via the puzzle registry) — a player who only ever plays Pipe Connection never downloads the Gear Mechanism code.
- **Fonts are the only real "asset"** — two type families bundled locally via `@fontsource` (offline-first; no Google Fonts CDN call).

Production web bundle: **~2 MB** total (gzip'd JS+CSS+fonts). Even a bare Capacitor Android shell plus this bundle sits nowhere near the 80 MB budget.

---

## Project structure

```
src/
  game/
    puzzles/                 # the 10 mechanics, one folder each
      <type>/logic.ts         #   pure rules: types, generator, solve-check
      <type>/<Name>Puzzle.tsx #   the R3F component (lazy-loaded)
      utils/                  # shared engines: grid math, BFS solver,
                               # beam simulation, flow simulation, path builder
      levels/
        handcrafted.ts         # the 20 curated campaign levels
        manifest.ts            # the 500-puzzle framework (extends handcrafted → generated)
        dailyChallenge.ts       # deterministic per-date puzzle
      registry.tsx             # PuzzleType -> {Component, generate, meta}
    systems/                  # Progression (stars/XP), Hints, Achievements,
                               # Daily Login, Rush, Endless, Save (local + cloud arch.)
    audio/ , haptics/          # synthesized SFX / native+web vibration
  components/
    canvas/                   # Scene wrapper, camera rig, lighting/postFX,
                               # floating island, shared 3D primitives
    ui/
      screens/                # Main Menu, World Map, Puzzle, Settings, Achievements
      modals/ , hud/ , common/
  store/                      # 4 Zustand stores: player (persisted), settings
                               # (persisted), game/navigation, puzzle runtime
  hooks/                      # swipe/drag gestures, timer, audio convenience
  theme/                      # design tokens (colors, type, radius, shadow)
  types/                      # cross-cutting types
docs/
  ARCHITECTURE.md             # design decisions and why
  ADDING_CONTENT.md           # how to add an 11th puzzle type or more levels
  ANDROID_IOS_BUILD.md        # native packaging, icons, store submission notes
```

## Design language

Soft pastel palette (cool lavender base, periwinkle primary, coral accent — not the cream-and-serif look), rounded geometry everywhere, floating islands as the world's core visual identity (carried into the level-select map itself, which is a real 3D scene you tap directly, not a flat menu). Full token list in `src/theme/theme.ts`.

## Known scope notes (MVP honesty)

- Placeholder app icons are procedurally-drawn SVGs (`public/icons/`) — swap for real art before a store submission.
- Cloud save (`RemoteSaveAdapter` in `SaveSystem.ts`) is a fully-typed architectural placeholder, intentionally not wired in, so the game stays truly offline-first by default.
- The World Map loads 60 levels (6 chapters) by default for snappy startup; raising `LOADED_LEVEL_COUNT` in `WorldMapScreen.tsx` (or calling `buildLevelManifest(500)`) unlocks the full framework — see `docs/ADDING_CONTENT.md`.
